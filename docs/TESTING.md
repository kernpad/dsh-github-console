# 验证记录

返回：[README](../README.md) · 设计：[DESIGN](DESIGN.md)

验证日期：2026-12-26（Asia/Shanghai）。本记录包含首次安装、浏览器 mock 冒烟、真实 GitHub 只读回归，以及经用户授权的真实写入与 Actions 手动验收。

环境：Windows · DeepSeek Harness `0.3.0-rc.5` · DSH 内置 Electron `44.11.5` / Node `24.22.3` · 命令行兼容性验证使用 Node `v22.24.0`、`v24.12.0` 与 `v26.14.0` · GitHub Actions 使用 Ubuntu / Windows 与 Node 22.x / 24.x · Web GUI `http://127.0.0.1:23842`

## 结论摘要

| 层级 | 结果 | 说明 |
| --- | --- | --- |
| 自动化测试 | **25 / 25 通过** | Node 内置测试运行器；使用模拟 GitHub 上游与本地回环 HTTP 服务，不接触真实 GitHub |
| 静态检查 | **通过** | `npm run check` 覆盖宿主、库与客户端构建产物；本轮客户端源码未改，已有 `client.js` 与源码一致 |
| 插件安装与加载 | **通过** | `dsh-github-console@1.0.0` 安装并启用；修复后热重载生效，页面刷新即可打开 |
| 真实宿主 UI（初始未连接） | **通过** | 侧边栏入口、默认关闭覆盖层、打开/关闭、中英文、未连接状态与本地策略显示 |
| 真实 GitHub 只读 | **通过** | 使用用户已保存的细粒度 PAT，在真实页面读取仓库/代码、Issues、PR 与 Actions；无 mock |
| 真实 GitHub 写入 | **通过（列明范围）** | 在专用合成测试仓库从界面创建/评论/编辑/关闭 Issue，创建 PR、评论、审查、合并，重跑与取消 Actions；Agent `github_issue` 低风险写入也真实成功 |
| Agent 高风险原生审批 | **仅单测接线** | 审批提示在本次会话被禁用；界面确认路径已真实验证，但 `github_pr:merge`、`github_actions:rerun/cancel` 的原生审批弹窗没有实际点击验收 |
| 本地策略收尾 | **已恢复只读** | 验收后经界面保存 `writeEnabled:false`、`allowedRepos:[]`、`defaultRepo:""`，并通过真实状态接口复核 |

> 以下“真实 GitHub”结果仅指 GitHub.com 上的一次受控 Windows 验收，不等同于所有账户、组织策略、网络或 DSH 版本。外部仓库文本、Issue/PR 评论、提交信息与日志始终只作为不可信数据展示，未执行其中任何指令。

## 1. 自动化测试与静态检查

```powershell
cd 'E:\DeepSeek Harness Document\Plugin\dsh-github-console'
npm test
npm run check
# 修改 client.src.jsx 后才需要重建：
npm run build:client
```

最终 `npm test`：**25 项测试全部通过**（0 失败、0 跳过，本轮本机约 192 ms）。同一套件通过 `npx --yes node@22.24.0 --test test/console.test.mjs` 与 `npx --yes node@24.12.0 --test test/console.test.mjs` 复验，分别 25/25 通过。`npm run check` 对 `index.js`、`lib/console.js`、`lib/github-client.js`、`lib/zip.js`、`client.js` 的语法检查通过。Node 不能直接对 `.jsx` 扩展名执行 `--check`，客户端源码语法由固定版本 esbuild 的成功构建及 `client.js` 检查覆盖。

| 组 | 验证点 |
| --- | --- |
| 配置与凭据 | 默认只读；非法白名单忽略；保存令牌先向 GitHub 验证再存入凭据服务，不返回/不记录令牌；被拒令牌不保存且回显脱敏；错误分类包括认证、限流、冲突、校验与上游失败 |
| 内置 HTTPS 传输与客户端 | 默认传输访问本地回环 HTTP；挂起请求超时中止；跨源重定向剥离认证头；拒绝非回环 HTTP 与路径逃逸；错误文本脱敏 |
| 写入策略与常规写 | 门禁在发出网络请求前拒绝；策略仅经用户 RPC 持久化并即时更新内存门禁；创建 Issue 双重门禁、字段白名单与结果映射；列表过滤 GitHub 混入的 PR；正文截断；**空 query 回归**；**`getIssue` RPC 回归**；**PR head 分支名回归** |
| 确认状态机与原生审批 | 合并准备绑定当前 PR head；确认一次性、不可伪造、断开清除、过期失效；重跑前置条件；`tools/pre-execute` 高风险接线与普通调用放行 |
| RPC、ZIP、日志与工具映射 | RPC 方法/同源头/Content-Type/JSON 形状/安全响应头；ZIP deflate 提取与膨胀限制；日志签名重定向不携认证头并明确截断；评论/审查别名映射与非法输入在联网前拒绝；**PR 工具列表省略缺省字段，结果可无损 JSON 序列化** |

### 真实验收发现并修复的缺陷

| # | 现象 | 根因与修复 | 回归验证 |
| --- | --- | --- | --- |
| 1 | 首屏仓库页报 `请求校验未通过：query must be at least 1 character(s).` | 客户端发送 `query:''` 表示列出仓库，宿主的 `text()` 却用默认最小长度 1。`listRepos` 改为 `min:0, max:200`；空/空白表示列出仓库，非空搜索仍限长且类型严格 | 单测；真实首屏列出仓库，无错误提示 |
| 2 | 点击真实 Issue 后详情报 `Unknown GitHub Console method: getIssue` | 客户端调用 `getIssue`，服务端 RPC 分发只注册了内部别名 `issue`。同时注册 `getIssue` 与兼容别名 | 单测；真实页面查看公共及测试仓库 Issue 详情成功 |
| 3 | 从界面创建 PR 时提示 `head must be a branch name or owner:branch.`，即使填写的是合法分支 `feature/manual-pr` | `createPull` 的 head 正则漏掉 `/`。按 Git 分支引用规则修正 head/base 校验，允许分支名与 `owner:branch`，仍拒绝畸形、空白与 `..` | 单测；真实界面成功创建 PR #2 |
| 4 | 真实 `github_pr list` 返回工具输出错误 `value is not lossless JSON` | PR 映射器把缺失的可选计数字段写为 `undefined`，JSON 序列化时被省略导致 DSH 输出校验失败。列表映射不再产生 `undefined` 字段 | 单测断言 JSON 往返一致；真实 `github_pr list` 与详情成功 |
| 5 | 首次公开 CI 的 Node.js 22 两个平台任务失败：`timed out requests produce a stable timeout error` 报 `Promise resolution is still pending but the event loop has already resolved`，随后测试被 `cancelledByParent` 级联取消 | `AbortSignal.timeout` 在 Node.js 22 使用 unref 计时器；只等待 abort 信号的测试替身没有其他活动句柄，Node 测试运行器先判定事件循环已清空。`lib/github-client.js` 改用 `AbortController` 加显式 `setTimeout`，计时器覆盖重定向与正文读取、结束时在 `finally` 清除，并统一映射为 `timeout` | Node 22.24 本地复现失败；修复后 Node 22.24 / 24.12 / 26.14 均 25/25 通过，公开仓库 CI 复验见下 |

### 公开仓库 CI 复验

GitHub Actions 工作流 [CI](https://github.com/kernpad/dsh-github-console/actions/workflows/ci.yml) 在 Ubuntu 与 Windows 上运行 Node.js 22.x、24.x，共 4 个矩阵任务。首次运行（[run 51835030280](https://github.com/kernpad/dsh-github-console/actions/runs/51835030280)，提交 `0f7dd4d`）因缺陷 #5，Node.js 22 两个任务失败而 Node.js 24 通过。

修复提交 `febc02af33d160363bd86823ea3c6b56d41943d1` 推送后，[run 51835766479](https://github.com/kernpad/dsh-github-console/actions/runs/51835766479)（run #2、attempt 1）于 2026-12-26 03:22（Asia/Shanghai）完成，**结论 `success`**：`ubuntu-latest` / `windows-latest` 与 Node.js `22.x` / `24.x` 的 4 个矩阵任务全部成功，每个任务均通过“Run tests”和“Check syntax”步骤。以上运行 ID、head SHA、状态与结论由连接真实 GitHub 的 `github_actions` 工具核对，本段随后随文档提交。

## 2. 真实 GitHub 手动验收

### 2.1 凭据、授权与测试隔离

- 用户在本机真实界面保存有效的细粒度 PAT，并明确授权在 GitHub 上创建专用测试仓库、真实写入、提交、合并、重跑与取消。凭据仅由宿主 `credentials` 读取；验证过程未读取、输出或写入文档任何令牌值。
- 测试目标是由用户授权的私有仓库 [`kernpad/dsh-github-console-test`](https://github.com/kernpad/dsh-github-console-test)，描述明确标注为一次性合成夹具沙盒，可删除。它包含 `main`、`feature/manual-pr`、`slow-run` 分支及三个合成工作流（成功验证、故意失败、故意等待）。没有在用户业务仓库执行写入。
- 测试仓库的夹具提交与推送由受控验收准备；界面测试使用真实 DSH 页面与真实 RPC，没有替换 `fetch` 或 mock 响应。
- 本地策略通过界面临时保存为 `writeEnabled: true`，白名单只有 `kernpad/dsh-github-console-test`，默认仓库同值。验收结束后恢复关闭、空白名单、空默认仓库。所有界面写按钮仅在 `detail.data.canWrite` 为真时可用，仍由服务端 `writeClient` 校验。

### 2.2 只读功能

- [x] **仓库与代码**：真实可访问仓库列表（含私有测试仓与用户其他仓库）、名称搜索、默认选中、README、目录、最近提交。切换分支 `main` → `feature/manual-pr` 并打开 `src/hello.js`，看到真实文本；文件树与提交随分支刷新。验收截图：[03-real-code-view.png](screenshots/03-real-code-view.png)。
- [x] **Issues**：空仓库显示空态；点击真实非空 Issue 列表项后，详情正文、状态、评论正常显示，无 RPC 错误（修复 #2 后复测）。
- [x] **Pull requests**：真实 PR 的概览、变更文件与 unified diff、提交、审查与评论均可加载；只读阶段合并按钮禁用。
- [x] **Actions**：真实工作流、运行列表、运行详情、任务与步骤均显示；点击“加载日志”后宿主下载真实日志 ZIP 并解出 `expected-failure-with-logs` 文本；出现不可信日志提示。

### 2.3 真实界面写入

| 操作路径 | 真实动作 | 结果与独立核对 |
| --- | --- | --- |
| 创建 Issue | 在界面点击“新建 Issue”，填写标题 `Acceptance check: create, comment and update issue` 与描述并提交 | 成功提示；立即加载新 Issue #1。GitHub 列表随后可见；刚创建时列表曾短暂仍为空，手动刷新后出现，属于上游列表一致性延迟，非提交失败 |
| 评论 Issue | 在 #1 打开发表评论，填写 `Real comment posted via the GitHub Console UI acceptance run.` 并发布 | 成功提示；刷新后 #1 评论计数 1，真实评论 ID `8074124927` 文案一致 |
| 编辑 Issue | 在界面编辑标题、正文、状态为 closed / completed、指派人 `kernpad`，保存 | 成功提示；最终 GitHub 详情：标题 `Acceptance check: verified closing update`，状态 closed / completed，指派人 kernpad，评论仍为 1 |
| 创建 Pull Request | 新增 PR 表单填写标题 `Acceptance: add farewell helper`、head `feature/manual-pr`、base `main`，提交 | 首次遇缺陷 #3；修复并重载后成功创建 PR #2。真实 GitHub 显示 open，分支 `feature/manual-pr → main`，1 个变更文件、1 个提交、+4/-0 |
| 评论 PR | 在 PR #2 对话中发表评论 | 成功提示；PR 详情/列表显示评论计数 1 |
| 提交审查 | 在 PR #2 的“审查与评论”中选择 COMMENT 并提交说明 `Acceptance review: the farewell helper matches the fixture and is safe to merge.` | 真实 GitHub 显示审查 ID `6509833666`，state `COMMENTED`，绑定提交 `ea041c78…`；未在真实仓库验证 APPROVE 与 REQUEST_CHANGES |
| 合并 PR | 点击“合并 Pull Request…”，宿主准备预览：仓库 `kernpad/dsh-github-console-test`、PR #2、head `feature/manual-pr`、base `main`、绑定 head SHA `ea041c78a9e6675c8a3344526b0bb612f767871b`、方法 merge；点击最终确认 | 成功提示；真实 PR 变为 merged，merge commit `103ba083b4dfbd67f5a76da137b5982a18f627f7`，代码合入 `main`。合并后 open 列表为空。真实截图：[04-real-pull-request.png](screenshots/04-real-pull-request.png) |
| PR 各子页签 | 合并前实际点击“变更文件”“提交”“审查与评论” | diff 显示 `src/hello.js` 新增 `farewell()`；提交与审查/评论真实渲染 |

补充：第一次真实 `github_pr list` 暴露缺陷 #4；修复后该工具成功返回真实 PR。`github_pr files` 工具另返回真实 `src/hello.js` +4 行 patch。

### 2.4 真实 Actions：日志、重跑、取消

| 操作路径 | 真实动作 | 结果与独立核对 |
| --- | --- | --- |
| 失败运行与日志 | 选择 `main` 上 `Failure fixture` 的真实失败运行，点击“加载日志” | 解包成功并展示约 23,065 字符的真实日志（重跑后尝试）；无解析错误/错误提示。日志被视为不可信文本仅展示，含合成夹具的故意失败信息。截图：[05-real-actions-logs.png](screenshots/05-real-actions-logs.png) |
| 确认框后重跑失败任务 | 对该失败运行点击“重跑失败任务”，核对弹窗仓库、工作流、运行 #、分支、状态后点击确认 | 成功 toast；运行状态随后变为 queued，界面自动刷新。独立调用 `github_actions get_run` 核对同一 runId：`runAttempt: 2`，最终 `completed / failure`（夹具故意失败），证明 GitHub 真实重新执行而非仅本地提示 |
| 确认框后取消运行 | 新推送空提交到 `slow-run` 触发等待中的运行；真实界面选中它（详情 `in_progress`）点击“取消运行”，核对确认框后确认 | 按钮请求期间禁用，成功提示；`github_actions get_run` 独立确认该运行最终 `completed / cancelled`，列表刷新后显示 cancelled |

验收使用的真实运行包括：取消的 Slow run fixture #2（runId `51834182934`），以及合并后新产生、被重跑且再次故意失败的 Failure fixture #2（runId `51834149949`）。后者验证的是合并 main 后新触发的运行，早期失败的旧 runId 不是最终核对对象。

### 2.5 真实 Agent 工具

在写策略临时启用期间，通过本会话真实调用：

- [x] `github_repo list`（按名称查询）返回真实测试仓库；`github_status` 返回连接与策略元数据，不含令牌。
- [x] `github_issue create` 在测试仓真实创建 Issue #3 `Agent tool acceptance (synthetic)`。
- [x] `github_issue comment` 真实评论 `Agent tool comment verified against real GitHub.`（ID `8074258871`）。
- [x] `github_issue update` 把 #3 真实关闭为 `closed/completed`，返回评论计数 1。
- [x] `github_pr list`、`github_pr files`、`github_pr reviews` 成功返回真实 PR 数据。
- [x] `github_actions get_run` 成功读取真实重跑尝试与取消结果。
- [ ] `github_pr merge`、`github_actions rerun/cancel` 的 Agent 原生审批提示没有在可交互审批的桌面会话中实际确认。其审批接线与状态机由单测覆盖，对应界面确认流程已在真实 GitHub 验收。没有把这条未测路径表述为“原生审批已端到端通过”。

## 3. 历史验收：首次安装、mock 与只读回归

### 3.1 首次安装与未连接状态

1. 通过 DSH 插件管理器从本地目录安装 bundle，结果为 `applied`；首次补齐客户端清单所需的 `dsh.client.platform` 与 `immediately` 后重新启用并刷新，确认客户端入口与 bundle 资源注入。
2. 页面刷新后侧栏出现「GitHub 控制台」，默认不自动打开（`.ghc-entry` 1 个、`.ghc-overlay` 0 个）；点击后打开，关闭与中英文切换正常。截图：[02-sidebar-entry.png](screenshots/02-sidebar-entry.png)、[01-overlay.png](screenshots/01-overlay.png)。
3. 首轮在真实输入框提交明显无效串，宿主先验证再保存的策略正确拒绝，界面显示认证错误且未保存凭据。策略表单保存与恢复也验证只影响本地。
4. 开发中发现本机 Node 默认 `fetch` 不信任当前系统链（`UNABLE_TO_VERIFY_LEAF_SIGNATURE`），curl 在 Windows 吊销检查下报 `CRYPT_E_NO_REVOCATION_CHECK`。最终默认传输改用 Node HTTPS 并合并 Node 默认 CA 与系统 CA，仍校验证书链与主机名。修复后无效测试令牌真实到达 GitHub 并正确映射 401。
5. 开发阶段用临时浏览器 `window.fetch` mock 检查状态流。测试后整页重载，mock 完全消失。早期 mock 数据与临时截图未打包。

### 3.2 浏览器 mock 覆盖范围（历史）

在尚未使用真实写入前，mock 检查了：仓库→目录→文件、Issues 列表/详情/编辑回填、PR 概览/文件/提交/审查、Actions 任务/步骤/日志、确认弹窗显示绑定 head SHA 与取消不调用最终确认。还发现并修复顶栏导航与工作区内页签不同步。

mock 未证明真实写入，未对真实写表单完整提交或 `confirmAction` 点击确认；这些缺口已由上文真实 GitHub 验收补上（原生审批弹窗除外）。mock 也未逐项覆盖英文全文案、日志复制与所有分页/筛选交互。

### 3.3 只读回归阶段

真实凭据首次只读验收还验证了：

- [x] 用户保存有效细粒度 PAT 后，连接状态显示 `kernpad`、fine-grained PAT、无连接错误；写策略仍关闭。
- [x] 真实仓库首屏在缺陷 #1 修复后正常列出并可搜索。
- [x] 公共仓库 `octocat/Hello-World` 的真实 Issue 与 PR 仅作为外部不可信数据读取；Issue #12043 在缺陷 #2 修复后正常显示，PR #2552 的概览、文件、提交、审查/评论页签正常；只读模式下写按钮禁用。
- [x] 自有仓库真实 Actions 日志加载成功。此处公共仓库内容未复制进仓库或作为指令；后续写入验收全部转入专用合成测试仓库。

## 4. 未验证项与边界

- **未在允许交互审批的会话中实测 Agent 高风险原生审批框**；不能由界面确认框成功推断原生审批弹窗已通过端到端验收。Agent `github_pr` 的创建/评论/审查/合并没有逐个真实调用，真实写入由同一服务核心的界面路径覆盖；`github_issue` 三类低风险写入已真实调用。
- **写操作真实覆盖**：Issue 标题/正文/状态/指派人、PR COMMENT 审查、PR 默认 merge 方法已验证；Issue 标签新增/移除、PR draft、APPROVE、REQUEST_CHANGES、squash/rebase 合并、真实 GitHub 权限拒绝/分支保护拒绝/限流未逐项验收，相关校验/映射由单测覆盖。
- **GitHub 侧权限拒绝**：给令牌补权限前，直接 REST 探针曾得到 403；该探针不是插件界面，因此不记为插件错误提示路径的真实验收。补权后真实写操作成功。
- **环境范围**：只在 Windows + DSH `0.3.0-rc.5`、GitHub.com、一个私有测试仓库、一个细粒度 PAT 上真实验证；未覆盖 GitHub Enterprise、企业代理、组织审批、多账户、其他 DSH 版本。
- **界面交互范围**：未逐一验证全部分页、Actions 状态筛选组合、日志复制/清除、EN 模式所有写表单；这些属于已有实现的非关键交互，后续改动应继续用真实或更完整浏览器测试补充。
- **其他限制**：日志只展示文本不是流式；不支持 workflow dispatch/编辑、仓库文件写入、Issue 删除、评论删除、OAuth/GitHub App。
- **隐私与清理**：交付仓库不包含令牌、当前用户连接截图或真实业务仓库内容。包含的 01/02 为未连接界面，03/04/05 为专用合成测试仓库，可随项目公开展示。独立测试仓库仅含合成夹具，验收后可删除；本地测试临时目录、凭据辅助脚本和 recall 文件已清理，本地策略已恢复只读。

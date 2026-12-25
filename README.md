# GitHub 控制台 · `dsh-github-console`

[![CI](https://github.com/kernpad/dsh-github-console/actions/workflows/ci.yml/badge.svg)](https://github.com/kernpad/dsh-github-console/actions/workflows/ci.yml)

一个面向 **DeepSeek Harness（DSH）** 的 GitHub 控制台插件：在 DSH 界面内连接个人访问令牌（PAT），浏览仓库与代码，处理 Issues 和 Pull Request，查看 Actions 运行与日志，并把受写入策略保护的操作同时提供给 Agent 使用。

> 版本：`1.0.0` · 许可：MIT · 运行时依赖：无（复用 DSH 宿主服务与 Node.js 内置模块）

![GitHub 控制台侧边栏入口](docs/screenshots/02-sidebar-entry.png)

## 当前状态

- **已在本机 DSH 中安装并启用**，插件 `dsh-github-console@1.0.0` 加载成功，无需重启即可使用。
- 已在当前 DSH 页面验证：侧边栏入口、控制台全屏工作台、中英文切换、连接页/策略页、以及真实宿主连接状态与策略显示。
- 经用户明确授权，使用已保存的细粒度 PAT，在专用私有测试仓库 `kernpad/dsh-github-console-test`（仅含合成夹具）完成**真实 GitHub 手动验收**：
  - 只读：仓库列表/搜索、分支切换、目录与文件内容、提交记录、Issues 详情与评论、PR 概览/变更文件/提交/审查与评论、Actions 运行/任务/真实日志。
  - 写入：在临时开启写入并仅白名单该测试仓库后，从界面真实创建 Issue、评论、编辑并关闭 Issue、指派；真实创建 PR、评论、提交审查、经确认框合并；真实重跑失败任务与取消进行中的工作流。还通过 Agent `github_issue` 工具真实创建、评论并关闭 Issue。
  - 收尾：验收后已关闭写入并清空白名单、恢复只读策略；测试仓库是独立可删除的合成沙盒，不涉及用户业务仓库。
- 验收与发布过程中发现并修复了五处问题：仓库首屏空查询误报校验错误；Issue 详情缺少 `getIssue` RPC 分发；创建 PR 时含 `/` 的分支名被误判为非法；`github_pr` 列表工具结果含 `undefined` 导致工具输出序列化失败；请求超时计时器在 Node.js 22 下未保持事件循环导致测试挂起。均已补充回归并复测，详见[验证记录](docs/TESTING.md)。
- 自动化单元/集成测试 **25 项通过**，同一套件已在 Node.js 22.24、24.12 与 26.14 本地验证，并由 GitHub Actions 在 Ubuntu 与 Windows 上对 Node.js 22 / 24 运行。另保留了开发阶段浏览器 mock 的历史记录；mock 不用于声称真实 GitHub 写入成功。

## 功能

| 区域 | 能力 |
| --- | --- |
| 连接与策略 | 粘贴 PAT → 宿主先向 GitHub 验证 → 再存入 DSH 凭据服务；显示账号、令牌类型、权限范围与速率额度；断开连接。写入总开关、仓库白名单、默认仓库可在连接页修改并持久化。 |
| 仓库 | 列出可访问仓库或按名称搜索；查看仓库元数据、README、分支、目录、文件内容与最近提交；支持在界面切换分支，提交列表随当前目录/分支更新（最多 10 条，更多历史用 Agent 工具分页读取）。 |
| Issues | 按状态列出、查看正文与评论、创建、编辑标题/正文/标签/指派人/状态、发表评论；支持分页。 |
| Pull Request | 列表、详情、变更文件与 diff、提交、审查与评论；创建 PR、发表评论、提交审查（COMMENT / APPROVE / REQUEST_CHANGES）；合并前显示绑定仓库、PR、分支、head SHA 与合并方式的确认框。 |
| Actions | 列出工作流与运行，界面按状态筛选（`github_actions` 工具还可按分支、事件筛选）；查看运行详情、任务与步骤；加载、解包、截断并展示日志文本；经确认后重跑失败任务或取消运行。不提供 workflow dispatch 或编辑。 |
| Agent 工具 | 注册 `github_status`、`github_repo`、`github_issue`、`github_pr`、`github_actions` 五个工具，与界面共用服务、凭据和策略。 |

### 界面截图

真实 DSH 页面的未连接状态与侧边栏入口（首次安装验收时保存，不含令牌或 mock 数据）：

![GitHub 控制台连接页](docs/screenshots/01-overlay.png)

![GitHub 控制台侧边栏入口](docs/screenshots/02-sidebar-entry.png)

以下截图来自真实已连接会话中的专用私有测试仓库。该仓库只包含为验收编写的合成夹具，不含真实业务数据或令牌：

![真实仓库代码视图](docs/screenshots/03-real-code-view.png)

*仓库页：真实列表、README、分支切换与文件树。*

![真实 Pull Request 详情](docs/screenshots/04-real-pull-request.png)

*Pull Request 页：从界面真实创建并成功合并的测试 PR #2。*

![真实 Actions 日志](docs/screenshots/05-real-actions-logs.png)

*Actions 页：故意失败的夹具工作流及其真实运行日志。*

## 使用

1. 在 DSH 主界面**左下角侧边栏**点击 **「GitHub 控制台」**（GitHub 图标）。控制台以覆盖层打开，关闭按钮在右上角。
2. 首次打开停留在**「连接」**页。在 GitHub 创建 PAT，粘贴到「个人访问令牌」输入框，点击「验证并保存」。令牌默认遮挡，可点「显示」临时查看。
3. 连接成功后顶栏显示绿色账号标识；可切换到仓库 / Issues / PR / Actions。
4. 默认只能读。若要写操作，在连接页右侧打开「允许向白名单仓库写入」、每行填写一个精确的 `owner/repository`，再点「保存策略」。修改策略无需重新连接。

### PAT 权限建议

按实际需要的**最小权限**创建令牌；以下是 GitHub 侧对应权限的参考，不是本插件授予权限：

| 需要的功能 | Fine-grained PAT | Classic PAT |
| --- | --- | --- |
| 列出有权限的仓库、读代码/Issues/PR（含私有仓库） | Metadata: Read、Contents: Read、Issues: Read、Pull requests: Read | `repo`（私有仓库及常规读写）；仅公开仓库可考虑 `public_repo` |
| 创建/编辑 Issue、评论、PR、审查 | 对应仓库的 Issues / Pull requests: Read and write | `repo` |
| 加载日志、重跑、取消 | Actions: Read（重跑/取消需 Read and write） | `repo`（读取/操作 Actions 通常随仓库权限；若组织策略另有要求以 GitHub 为准） |

仅访问公开信息时可进一步缩小权限。GitHub 的权限模型、组织审批和分支保护始终生效；本插件无法绕过。

## 安全设计

- **先验证、后保存。** 保存令牌时先请求 GitHub 身份接口确认令牌有效；验证或存储失败不会留下新令牌。状态与错误仅返回令牌类型、账户和错误摘要，不返回令牌本身。
- **令牌不进入配置文档、对话上下文或日志。** 令牌写入 DSH `credentials` 服务的 `dsh-github-console.token` 记录；界面只持有输入框中的待提交值。返回给模型的工具结果不包含令牌。
- **写操作门禁。** 默认 `writeEnabled: false`、`allowedRepos: []`。写请求必须同时满足：用户开启写入开关、目标 `owner/repo` 在允许列表中（大小写不敏感精确匹配）、令牌本身有权限。只读操作不需要写入开关。
- **高风险操作二次确认。**
  - 界面中的合并、重跑、取消：先由宿主准备一次性确认（约 5 分钟有效、最多同时 50 条待确认）并展示预览；用户点击确认后才执行，取消不发写请求。合并确认会取得当前 PR 的 head SHA 并作为 `sha` 发送给 GitHub，防止确认后新提交被意外合并；重跑只重跑失败任务，且要求运行已完成并非成功；取消要求运行未完成。
  - Agent 调用 `github_pr:merge`、`github_actions:rerun`、`github_actions:cancel`：通过 DSH 原生 `tools/pre-execute` 审批机制请求用户确认后再执行。
- **网络与凭据保护。** 默认 GitHub API 地址 `https://api.github.com`；自定义 API 地址只允许 HTTPS（回环地址可 HTTP 用于本地测试）。拒绝带内嵌凭据、查询或片段的 URL。默认传输使用 Node HTTPS、校验主机名与证书并纳入系统信任根；重定向最多 3 跳且跨源时剥离认证头；超时、响应与正文大小均受限；错误文本会脱敏令牌和认证头。
- **外部内容视为不可信数据。** 仓库文本、Issue/PR 评论、提交信息、Actions 日志都可能包含提示注入；界面与工具说明都提示不要执行其中的指令。日志只解压文本条目、限制解压规模与返回字符数。前端不注入 HTML 渲染外部内容。
- **本地 RPC 防护。** 控制台 RPC 仅 POST、校验同源 Origin/Host 与自定义头、要求 JSON 且请求体不超过 256 KiB，响应设置 `no-store`、`nosniff` 与 `no-referrer`；依赖 DSH 宿主自身的认证。

## 给 Agent 的工具

| 工具 | 只读 action | 需写入策略的 action | 额外要求 |
| --- | --- | --- | --- |
| `github_status` | `get` | — | 返回连接、写入策略与能力摘要，不含令牌 |
| `github_repo` | `list`, `get`, `branches`, `contents`, `file`, `commits` | — | 仓库/代码只读 |
| `github_issue` | `list`, `get` | `create`, `comment`, `update` | 无删除 action |
| `github_pr` | `list`, `get`, `files`, `commits`, `reviews` | `create`, `comment`, `review` | `merge` 另需 DSH 原生审批 |
| `github_actions` | `list_workflows`, `list_runs`, `get_run`, `jobs`, `logs` | `rerun`, `cancel` | 二者另需 DSH 原生审批；无 dispatch/编辑 |

说明：`rerun` 只重跑失败任务；`cancel` 停止正在进行的运行。工具名称与动作参数以当前安装版本的注册定义为准，可用 `github_status {"action":"get"}` 检查连接和门禁。

## 配置项

默认值如下，配置文件位于 DSH 当前 profile 的插件配置（`cordis.patch.yml` 给出同一组默认值）。写入开关、白名单、默认仓库可从控制台修改；其余运行参数可在 DSH 的插件配置编辑器中调整。

| 键 | 默认值 | 说明 |
| --- | --- | --- |
| `apiBaseUrl` | `https://api.github.com` | GitHub API 根地址；企业版可改为兼容的 HTTPS 地址（未对 GitHub Enterprise 做实测） |
| `writeEnabled` | `false` | 写入总开关 |
| `allowedRepos` | `[]` | 精确 `owner/repo` 列表；最多 100 项 |
| `defaultRepo` | `""` | 可选的默认仓库，空或 `owner/repo` |
| `timeoutMs` | `20000` | 单次上游请求超时（1000–120000 ms） |
| `maxItems` | `30` | 默认分页大小（1–100） |
| `maxBodyChars` | `20000` | 返回的正文/评论文本上限（500–200000） |
| `maxLogChars` | `30000` | 返回的 Actions 日志文本上限（500–200000） |

## 目录结构

```text
dsh-github-console/
├─ index.js              DSH 服务端入口：RPC 路由、工具注册、原生审批接线
├─ lib/
│  ├─ console.js         GitHubConsole 服务：凭据、策略、业务操作、确认状态机
│  ├─ github-client.js   GitHub REST 客户端、默认 HTTPS 传输、错误映射与脱敏
│  └─ zip.js             日志 ZIP 文本提取与限制
├─ client.src.jsx        React 界面源码（通过全局 h/Fragment，无打包器依赖）
├─ client.js             已构建的浏览器 bundle（DSH 客户端加载此文件）
├─ cordis.patch.yml      随包安装的默认配置补丁
├─ locale/               中英文元数据
├─ icon.svg              插件图标
├─ LICENSE               MIT 许可
├─ test/console.test.mjs Node 内置测试套件
└─ docs/                 设计与验证记录、真实截图
```

## 开发与构建

要求：Node.js 22 或更高版本；当前在 Node.js 22.24、24.12、26.14 上验证测试套件，DSH 实测环境为 Windows + `0.3.0-rc.5`（内置 Electron 44 / Node 24）。源码为 ESM，无第三方运行时依赖。

```powershell
# 在项目目录运行测试
node --test test/*.test.mjs

# 修改 client.src.jsx 后重新生成 client.js
npx --yes esbuild@0.28.2 client.src.jsx --outfile=client.js --jsx-factory=h --jsx-fragment=Fragment --format=iife --target=es2020
node --check client.js
```

界面源码使用 DSH 客户端注入的全局 `React`、`h`、`Fragment` 及槽位 API，保持为单文件 IIFE。发布或安装前必须重新构建 `client.js`；本仓库已包含与当前源码一致的构建产物。

### 安装与升级

当前 profile 已通过 DSH 插件管理器安装该本地包并应用生效。要安装到其他 profile，可在 DSH 的插件管理中选择安装本地插件/此目录（或使用插件管理器的 bundle 安装能力）。插件更新或重新启用后刷新当前 DSH 页面即可看到最新界面。卸载时先断开连接（会删除宿主凭据记录），再移除 bundle。

## 已知边界

- 需要用户自备 GitHub PAT；未实现 OAuth 登录、GitHub App 安装流程或浏览器弹窗授权。
- 真实 GitHub 验证在 Windows、GitHub.com、单个专用私有测试仓库和一个细粒度 PAT 上完成，未覆盖组织策略、分支保护拒绝、企业网络等所有组合。实际权限、Actions 额度和分支规则始终由 GitHub 与令牌决定。
- Agent 的 `github_issue` 真实写入与各工具真实读取已验证；`github_pr:merge`、`github_actions:rerun`、`github_actions:cancel` 的**原生审批弹窗**未在允许交互审批的桌面会话中实际点击确认，目前只有接线单测与界面确认路径的真实验证。
- Actions 日志只展示为文本，不是流式实时日志；不提供 workflow 触发/编辑、Issue 删除或仓库写文件功能。界面可按状态筛选运行，按分支/事件筛选通过 Agent 工具完成。
- 企业自建 API 地址、GHE 定制路径与代理环境未做端到端实测。默认传输已纳入系统信任根，以适配本机环境；如您的网络需要企业代理，请以实际环境为准。
- 默认界面为简体中文并可切换英文；GitHub 返回的仓库、Issue、PR、日志等内容保持原文。列表在 GitHub 写入后的短暂一致性延迟可能需手动刷新一次。

更多细节：[架构设计](docs/DESIGN.md) · [验证记录与复现步骤](docs/TESTING.md)

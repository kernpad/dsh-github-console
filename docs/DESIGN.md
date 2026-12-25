# 架构设计

返回：[README](../README.md) · 验证：[TESTING](TESTING.md)

## 1. 目标与边界

`dsh-github-console` 是安装到 DSH 的本地 bundle 插件，为同一台 DSH 上的用户界面与 Agent 提供 GitHub 访问能力。它不启动独立服务、不引入独立数据库，也不把扩展代码注入 GitHub 页面。

设计优先级：

1. **默认安全**：无令牌不访问；写入默认关闭且要求精确仓库白名单；高风险操作有确认。
2. **凭据不落地到配置**：PAT 仅存于 DSH 凭据服务，不返回给界面、工具调用方、日志或错误文本。
3. **单一业务核心**：界面和 Agent 工具共用 `GitHubConsole` 与 `GitHubClient`，避免两套权限逻辑漂移。
4. **外部内容只作数据**：仓库内容、评论、PR 文本、日志都是不可信文本，不在前端作为 HTML 注入，也不作为指令执行。

非目标：仓库文件写入、workflow dispatch/编辑、Issue 删除、OAuth/GitHub App 完整登录流程、实时流式日志、离线缓存。

## 2. 组件关系

```text
┌──────────────────────── DSH Web GUI ────────────────────────┐
│ client.js（由 client.src.jsx 构建）                          │
│  侧边栏入口 .ghc-entry → 覆盖层 .ghc-overlay                 │
│  仓库 | Issues | PR | Actions | 连接与设置                    │
│  window.__DSH_CLIENT__ 共享 React/h/Fragment/槽位注入        │
└──────────────────────────────┬──────────────────────────────┘
                               │ POST /dsh-github-console/rpc
                               │ 同源 + 自定义头 + application/json
┌──────────────────────────────▼──────────────────────────────┐
│ index.js（DSH 宿主插件入口）                                 │
│  路由校验/限长 → GitHubConsole.rpc()                         │
│  注册 5 个工具 → GitHubConsole.callTool()                    │
│  tools/pre-execute：merge / rerun / cancel → DSH 原生审批   │
└──────────────────────────────┬──────────────────────────────┘
                ┌──────────────┴───────────────┐
                ▼                              ▼
        DSH credentials / configEditor     lib/console.js
        （PAT 记录 / 策略持久化）          GitHubConsole
                                             │
                                             ▼
                                     lib/github-client.js
                                     GitHubClient + ZIP 日志提取
                                             │ HTTPS（手动重定向）
                                             ▼
                                         GitHub REST API
```

## 3. 宿主入口 `index.js`

- 导出 `name = 'github-console'`、`inject = ['webServer', 'credentials', 'tools']` 和 `apply(ctx, config)`。
- `apply` 读取当前插件 `ctx.fiber.entry` 与 `ctx.get('configEditor')` 形成 `persistPolicy`；无配置编辑器时不谎称保存成功，RPC 返回 `policy_unavailable`。
- 在 `ctx.webServer` 注册前缀路由 `/dsh-github-console/rpc`，认证由宿主路由的 `auth: 'required'` 负责。自定义处理校验：
  - `POST`；同源 `Origin` 与 `Host` 匹配（无 `Origin` 时依赖宿主认证层）；`X-DSH-GitHub-Console: 1`；`Content-Type: application/json`；请求体上限 256 KiB。
  - 请求体形如 `{"method":"listRepos","params":{"query":"demo"}}`；成功 `{"ok":true,"result":…}`；结构化失败 `{"ok":false,"error":{code,message,…}}`。
  - 所有响应设置 `no-store`、`nosniff`、`no-referrer`。未知 method、非法参数与业务拒绝由服务层返回错误码。
- 注册 5 个工具，工具描述内嵌不可信内容提示与写入门禁说明；输出统一为 JSON 文本（超长时截断显示，数据本身已在服务层受控）。
- `ctx.on('tools/pre-execute')` 只针对 `github_pr:merge`、`github_actions:rerun`、`github_actions:cancel` 发起 DSH 原生 `{ kind: 'ask', reason, displayReason }`，不覆盖其他工具调用；工具回调随后才进入服务。界面的人工确认使用另一条一次性确认流程，不伪造原生审批。
- 使用 `ctx.effect` 管理 RPC、工具与 active service 的卸载清理，适配插件重载。

## 4. 业务核心 `lib/console.js`

### 4.1 状态与策略

- `DEFAULTS`：`apiBaseUrl: 'https://api.github.com'`, `writeEnabled: false`, `allowedRepos: []`, `defaultRepo: ''`, `timeoutMs: 20000`, `maxItems: 30`, `maxBodyChars: 20000`, `maxLogChars: 30000`。
- `normalizeConfig` 防御性归一化来自 YAML/profile 的配置：白名单精确 `owner/repo`、去重（大小写不敏感）、最多 100 项；数值范围有界；非法 `writeEnabled` 一律视为关闭。
- 运行中策略通过 `updatePolicy` 修改：仅允许 `writeEnabled`（必须是布尔）、`allowedRepos`、`defaultRepo`（空或精确 slug）；先通过宿主 `configEditor.edit` 将变更合并写回 profile，再更新内存策略；失败抛 `policy_save_failed` / `policy_unavailable`。`getRunLogs` 等运行期设置变更不会关闭已有凭据。
- 写门禁集中在一个方法：`canWrite(owner, repo)` 同时检查 `writeEnabled` 与白名单大小写不敏感精确匹配。各写方法在发网络请求前调用 `writeClient(owner, repo)`；只读方法调用 `readClient()`。

### 4.2 凭据生命周期

1. `saveToken({token})` 校验长度 20–512、无空白、字符集合法。
2. 用该令牌创建 `GitHubClient`，先请求 GitHub 身份接口（`getIdentity`）验证。失败（401/403/限流/网络错误）直接返回结构化错误，**不保存**。
3. 经 `ctx.credentials.modifyRecord('dsh-github-console.token', …)` 写入 `{kind:'api-key', key: token}`（宿主凭据服务管理），随后回读同一记录确认保存；不一致则 `credential_store_failed`。
4. 返回连接元数据（登录名、姓名、令牌类型、scopes、速率额度等）与策略；令牌值不出现在返回值。保存新令牌后清空待确认动作。
5. `storedToken()` 只读取该记录；`status()` 使用已存令牌验证连接并只返回 `connected` / `tokenConfigured` / `connection` / `connectionError` / `policy`；`disconnect()` 删除记录、清空 pending 并重新返回状态。

当前 DSH 运行环境中令牌不会写进 `cordis.patch.yml` 或浏览器存储；插件也不接受“保存到客户端”的写入通道。

### 4.3 读写业务与返回约束

- 读：`listRepos`、`repo`、`branches`、`contents`、`file`、`commits`、`listIssues`、`getIssue`、`listPulls`、`getPull`、`pullFiles`、`pullCommits`、`pullReviews`、`pullComments`、`listWorkflows`、`listRuns`、`getRun`、`listJobs`、`getRunLogs`。
- 写：`createIssue`、`commentIssue`、`updateIssue`、`createPull`、`commentPull`、`reviewPull`，以及受确认保护的 merge/rerun/cancel。
- 输出映射器只挑选界面/工具需要的字段，保留分页信息；缺省的可选字段必须省略而不是写成 `undefined`，使工具结果可被 DSH 无损序列化。正文、评论等按 `maxBodyChars` 截断，PR 文件 patch 最多 4000 字符，提交说明最多 500 字符，并在结果中标记截断；日志归档上限 12 MiB，ZIP 最多 500 条目、单条 1 MiB、解压总计 6 MiB，返回文本受 `maxLogChars` 限制；二进制文件不返回原文；symlink/submodule 只列出不展开；Issue 列表过滤掉 GitHub API 在 `/issues` 中混入的 PR；错误信息与日志经过令牌脱敏。
- 输入校验：仓库、编号、SHA、分支/path、标签/指派人、文本长度、评论与审查条件（REQUEST_CHANGES 需说明）在调用 GitHub 前验证。创建 PR 的 `head` 接受分支名（含 `/`）或 `owner:branch`，`base` 接受分支名；二者都拒绝畸形、空白或 `..` 引用。写接口按允许字段复制参数，避免模型输入把无关字段透传给 GitHub。
- `rerun`：要求运行已完成且非成功；调用 GitHub 重跑失败 jobs 的端点。`cancel`：要求运行不是 completed；调用取消端点并返回 accepted/requestedAt 等结果。UI 按钮是否显示只是体验，不替代服务端前置条件。
- Actions 日志：读取 GitHub 返回的日志归档/重定向；`lib/zip.js` 只提取文本条目并限制解压膨胀；`cleanLogs`/截断遵循 `maxLogChars` 与请求边界。签名日志重定向不携带认证头。

### 4.4 高风险确认状态机（界面）

```text
用户查看 PR / Run
      │ 点击 合并 / 重跑失败任务 / 取消运行
      ▼
RPC prepareAction（再次检查写门禁，并在线读取最新状态）
      │ 成功：pending[id] = { action, expiresAt≈now+5min, args, preview }
      ▼
界面确认框（仓库、PR/运行、分支、headSha/状态等）
      ├── 用户取消 → 丢弃；不调用 confirmAction、不写 GitHub
      └── 用户确认 → RPC confirmAction({confirmationId})
                           │ prune 过期；取 id；立即删除（一次性）
                           ▼
                     执行合并/重跑/取消
```

- ID 为 24 随机字节的十六进制串（至少 16 字符校验）；只能由宿主 `prepareAction` 签发。
- pending 上限 50；过期约 5 分钟；断开连接或保存新令牌时清空；宿主重启自然丢失。
- 合并准备阶段读取当前 PR：必须 open 且未 merged，取 `head.sha` 写入 merge 请求的 `sha` 和预览 `headSha`。确认后由 GitHub 检查该 SHA 仍是可合并的 head，避免在确认后悄悄包含新提交。
- 重跑准备要求 completed 且非 success；取消准备拒绝已 completed；进入执行前会再次检查写门禁与令牌存在。
- 确认消费即删除，失败后不能拿同一 ID 重放；用户需重新预览。此策略偏保守。

## 5. GitHub 客户端 `lib/github-client.js`

- `normalizeBaseUrl`：仅 HTTPS；仅 `localhost`、`127.0.0.1`、`[::1]` 允许 HTTP（本地测试）。拒绝内嵌用户名/密码、查询串或片段，统一尾斜杠。
- 相对 API 路径：拒绝绝对协议、`//` 开头与路径越界；查询参数由调用方结构化传入并编码。
- 默认传输 `systemTrustedFetch`：
  - 使用 Node `http`/`https`，合并 Node 内置默认 CA 与 `tls.getCACertificates('system')`（Node 版本支持时），不关闭 `rejectUnauthorized`；连接保持正常主机名校验。解决当前 Electron/Node 对系统根证书的信任差异（本机验证见 TESTING）。
  - 支持 AbortSignal 超时与 16 MiB 响应缓冲上限；返还标准 `Response` 给上层逻辑。日志等二进制下载另受 12 MiB 上限约束。
  - 允许注入 `fetchImpl` 供单元测试使用。
- 错误：401/403/404/409/422/429/5xx 等映射为 `GitHubError`（带 `kind`、`status`、`retryAfter` 等）。客户端**不会自动重试**任何请求（包括限流与写请求），而是把明确错误交给用户/Agent 决定是否稍后重试；限流错误附 `retryAfter` 提示。
- 认证：`Authorization: Bearer <token>` 与 GitHub API 头仅发往配置的 API origin；重定向最多 3 跳，跨 origin 重定向时剥离认证头，非法协议/主机的重定向直接拒绝。响应读取受上限约束。
- `errorPayload`：给界面/工具统一错误形状；`redact` 清除实际令牌值、常见 GitHub PAT/OAuth/Bearer 模式。

> 传输说明：Node 内置 `fetch` 在当前 Windows/Electron 宿主未采用系统根信任链时可能报 `UNABLE_TO_VERIFY_LEAF_SIGNATURE`；因此默认改为上述 HTTPS 传输。此改动仅扩大信任根来源，不绕过证书验证。

## 6. 浏览器界面 `client.src.jsx` → `client.js`

- 顶层模块 `__dsh_github_console` 注册 DSH 客户端插件；在侧边栏槽位注入 `.ghc-entry` 按钮，点击设置共享 store 的 `open = true` 打开覆盖层。首次加载默认不自动打开。样式由该 bundle 注入，样式类统一 `ghc-` 前缀，不依赖外部字体/CDN。
- 共享 store 保存 `open`、`lang`（默认 zh，可切 en）等少量 UI 状态；插件热重载后同一页面可能保留内存状态，但页面刷新后回到默认关闭。
- 顶栏：品牌、仓库/Issues/PR/Actions/连接五个导航、连接状态胶囊、语言切换、刷新状态、关闭。顶栏选中项传递给工作区；工作区监听 `initialTab` 变化同步内部页签（修复了“顶栏高亮变了但内容没切换”的 bug）。
- 仓库侧栏：可搜索/翻页的仓库列表；首次自动选默认仓库；选中后加载仓库详情/README 与内部 tabs。
- 工作区：
  - 代码：分支选择、面包屑、目录/文件纯文本 `<pre>`、最近提交（随分支/目录更新，最多 10 条，超出提示用工具分页）。
  - Issues：状态筛选/分页、列表 + 详情双栏、创建 Issue、编辑、评论；写按钮在不可写时禁用并解释。
  - PR：状态筛选/分页、列表 + 详情（概览/文件/提交/审查与评论）、创建、评论、审查、合并。合并只能通过服务端确认状态机；请求期间禁用重复提交。
  - Actions：注册工作流展示、运行状态筛选/分页、运行详情、任务、日志（加载/清除/复制），重跑/取消使用统一确认框并显示错误/成功提示。界面不提供按工作流或分支筛选；`github_actions` 工具可按状态、分支、事件筛选运行。
  - 连接与设置：PAT 输入与显隐、验证并保存、断开、创建最小权限 PAT 的折叠说明；策略表单（写入开关、白名单 textarea、默认仓库）、保存/放弃修改/重新载入；只读展示当前运行时设置与连接元数据、速率额度等。保存策略后返回的新策略更新本地 store，不要求重新连接。
- 表单提交有客户端基本校验与服务端权威校验；API/网络错误按错误码本地化展示，保留服务端安全文案；外部链接使用 `noopener noreferrer`。触发写操作后刷新相关详情/列表，并同步顶栏状态计数/策略。
- 可访问性：按钮可读名称、导航选中态、确认框模态遮罩与键盘焦点/取消路径（按浏览器原生 button 行为）。样式兼容 DSH 深浅主题变量与覆盖层尺寸。

## 7. 扩展指引

- 新增只读 RPC：在 `GitHubConsole` 添加受 `readClient()` 保护的方法，在 `rpc` handlers 登记，再在客户端加调用与 UI；若也暴露给 Agent，在 `index.js` 定义 schema 并在 `callTool` 映射。
- 新增写操作：复用 `writeClient()` 并加入异常/结果映射、输入约束、单元测试；破坏性/难以撤销操作应纳入 `HIGH_RISK` 与原生审批以及 prepare/confirm 状态机，而不是直接 RPC 暴露。
- 修改 `client.src.jsx` 后必须用 README 中的 esbuild 命令重建 `client.js`；构建产物需要随插件安装。

## 8. 后续可扩展但不包含在本版

OAuth Device Flow、GitHub Enterprise 专属 API 路径、仓库分支/文件写入、评论编辑/删除、PR review dismiss、workflow dispatch、带取消按钮的实时日志轮询、对 Actions artifact 下载。

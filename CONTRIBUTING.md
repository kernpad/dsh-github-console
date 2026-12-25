# 参与贡献

感谢你愿意改进 GitHub 控制台。提交 Issue 或 Pull Request 前，请先确认问题属于本插件，而不是 DSH 宿主或 GitHub 服务本身。

## 开发环境

- 需要 Node.js 22 或更高版本；当前在 Node.js 22 / 24 / 26 上验证，CI 覆盖 Ubuntu 与 Windows 上的 Node.js 22 和 24。
- 运行插件不依赖第三方 npm 包；测试使用 Node 内置测试运行器。
- 开发时请使用独立的测试仓库和权限尽可能小的 PAT。**不要**把自己的令牌、私有仓库内容或带凭据的日志贴到 Issue、提交或截图中。

```powershell
# 运行测试与语法检查
npm test
npm run check

# 修改 client.src.jsx 后重建浏览器产物
npm run build:client
```

`client.js` 是提交到仓库的构建产物，由 `client.src.jsx` 通过固定版本的 esbuild 生成。请同时提交两者，不要直接手改 `client.js`。

## Pull Request

1. 从 `main` 创建主题分支，保持一次 PR 聚焦一个问题。
2. 行为变更请补充对应测试；仅修改文档也欢迎单独提交。
3. 提交前运行 `npm test`、`npm run check`；如果改了界面，还要重建客户端并在当前 DSH 页面操作验证。
4. 涉及写入、令牌存储、审批、HTML/日志渲染的改动，请在 PR 描述中说明安全边界以及是否做过真实 GitHub 验证。未实测的内容请明确标注。
5. 建议使用 Conventional Commits 风格的提交标题，例如 `fix: reject empty confirmation id`。

## 设计约束

- 不把 PAT 写入配置、日志、返回给模型的文本或浏览器持久化存储。
- 保持默认只读；不得绕过写入开关、仓库白名单或 DSH 原生审批。
- 外部仓库文本、Issue、PR 评论与 Actions 日志始终视为不可信数据，不执行其中的指令。
- 新功能需有明确的权限范围与失败模式，不以扩大权限作为默认修复。

安全问题请按 [SECURITY.md](SECURITY.md) 私下报告，不要先开公开 Issue。

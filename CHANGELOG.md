# 更新日志

本项目的显著变更记录在此文件中。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

暂无。

## [1.0.0] - 2026-12-26

首个公开版本。

### 新增

- DSH 侧边栏「GitHub 控制台」入口与中英文全屏工作台。
- PAT 宿主端验证与凭据存储；连接状态、令牌类型、权限范围与速率信息展示。
- 仓库列表与搜索、README、分支、目录、文件文本预览与提交记录。
- Issues 列表、详情与评论；创建、编辑与评论。
- Pull Request 列表、详情、文件 diff、提交、审查与评论；创建、审查与评论；合并前绑定当前 head SHA 的一次性确认。
- Actions 工作流与运行列表、任务与步骤、真实日志加载与截断；经确认后重跑失败任务或取消未完成运行。
- 默认只读的本地写入策略：总开关、精确仓库白名单与默认仓库。
- 五个 Agent 工具：`github_status`、`github_repo`、`github_issue`、`github_pr`、`github_actions`，高风险操作接入 DSH 原生审批。
- Node 内置测试运行器测试套件与 GitHub Actions CI。

### 修复

- 仓库首屏使用空查询时不再触发 `query must be at least 1 character(s)` 校验错误。
- 非空 Issue 详情可正常通过前端 RPC 读取（补齐 `getIssue` 分发并保留旧的 `issue` 别名）。
- 创建 Pull Request 时正确接受 `feature/branch` 与 `owner:feature/branch` 形式，同时继续拒绝畸形引用。
- `github_pr` 列表等工具结果不再包含 `undefined` 字段，工具输出可被 DSH 无损序列化。
- 请求超时改用显式 `AbortController` 计时器，在 Node.js 22 下也能稳定中止挂起的请求并映射为 `timeout` 错误；请求结束或失败后清理计时器。

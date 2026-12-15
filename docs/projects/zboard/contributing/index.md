# 参与 ZBoard 开发

欢迎为 ZBoard 反馈问题、提交补丁、开发插件或改进文档。

## 反馈 Bug 与建议

请前往 [github.com/zerodenet/zboard/issues](https://github.com/zerodenet/zboard/issues) 提交 Issue，建议附上：

1. ZBoard 版本号（`GET /api/v1/version` 输出）、数据库类型（SQLite / MySQL）与节点 Zero Core 版本号；
2. 清晰的复现步骤、预期结果与实际报错；
3. **脱敏后**的容器日志或任务记录（务必先移除 `ZBOARD_JWT_SECRET`、`ZBOARD_CREDENTIAL_ENCRYPTION_KEY`、数据库密码、Bootstrap 令牌、订阅链接与用户隐私信息）。

## 技术栈与本地开发

ZBoard 仓库由三部分组成（参见 `deploy/docker/Dockerfile`）：
- **后端**：Go (`golang:1.26`)，提供核心 API、节点控制面适配器、计费对账引擎与插件宿主；
- **前端**：Node.js 22 + pnpm 11 + Vue / TypeScript；
- **规则编译器**：Rust (`zrs-compiler`)，负责将 Zero Rule IR 编译为 ZRS 二进制。

本地开发可直接参考仓库根目录的 `README` 与 `deploy/docker/docker-compose.yml` / `docker-compose.development.yml` 启动开发环境。

## 贡献与文档约定

- 代码改动请通过特性分支提交 Pull Request，并确保后端测试、前端类型检查与迁移校验通过；
- ZBoard 的公开使用与运维文档统一维护在 [zerodenet/docs](https://github.com/zerodenet/docs) 的 `docs/projects/zboard/` 目录中，产品仓库仅保留入口 README 与发版说明；涉及用户可见界面或配置变更时，请同步更新本站文档。

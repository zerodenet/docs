# 参与贡献

## 问题反馈

提交至 [zerodenet/zboard/issues](https://github.com/zerodenet/zboard/issues)，附带：

1. `GET /api/v1/version` 输出、数据库类型（SQLite / MySQL）与节点 Zero Core 版本；
2. 最小复现步骤、预期结果与实际报错；
3. 已脱敏日志或任务记录（移除 `ZBOARD_JWT_SECRET`、`ZBOARD_CREDENTIAL_ENCRYPTION_KEY`、数据库密码、Bootstrap 令牌与订阅链接）。

## 技术栈与开发

- **后端**：Go (`golang:1.26`)
- **前端**：Node.js 22 + pnpm 11 + Vue / TypeScript
- **规则编译器**：Rust (`zrs-compiler`)

开发环境见仓库 `deploy/docker/docker-compose.yml` 与 `docker-compose.development.yml`。公开文档统一维护在 [zerodenet/docs](https://github.com/zerodenet/docs) 的 `docs/projects/zboard/` 目录。

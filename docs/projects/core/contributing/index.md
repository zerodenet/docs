# 参与 Zero Core 开发

欢迎为 Zero Core 提交 Bug 报告、协议互操作测试、性能优化或文档改进。

## 问题反馈

请前往 [github.com/zerodenet/core/issues](https://github.com/zerodenet/core/issues) 提交 Issue，并尽量附上：

1. `./zero build-info` 输出（含版本号、编译特性与 Git 提交）。
2. 操作系统与架构。
3. 可稳定复现的**最小脱敏 `config.json`** 以及 `zero validate` / `diagnostics.trace_route` / 日志输出（务必先删除私钥、密码、UUID 与 API Key）。

## 本地开发与验证

Zero Core 使用 **Rust (Edition 2021)**，开源协议为 **MPL-2.0**。

```bash
# 克隆仓库后检查编译与单元测试
cargo check --all-features
cargo test
```

提交 Pull Request 时建议：
- 保持单一 PR 聚焦一个清晰主题；
- 涉及配置字段、路由条件、协议或 `zero.api.v2` 契约变动时，补充对应单元/集成测试，并同步更新 [zerodenet/docs](https://github.com/zerodenet/docs) 文档。

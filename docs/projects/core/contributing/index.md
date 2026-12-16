# 参与贡献

## 问题反馈

提交至 [zerodenet/core/issues](https://github.com/zerodenet/core/issues)，附带：

1. `./zero build-info` 完整输出；
2. 操作系统与架构；
3. 最小脱敏 `config.json` 及 `zero validate` / `diagnostics.trace_route` / 日志输出（移除私钥、密码、UUID 与 API Key）。

## 本地开发

技术栈：**Rust (Edition 2021)**，协议 **MPL-2.0**。

```bash
cargo check --all-features
cargo test
```

涉及配置字段、路由条件、协议或 `zero.api.v2` 契约变更时，补充单元/集成测试并同步更新 [zerodenet/docs](https://github.com/zerodenet/docs)。

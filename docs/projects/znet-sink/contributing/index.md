# 参与贡献

## 问题反馈

提交至 [zerodenet/znet-sink/issues](https://github.com/zerodenet/znet-sink/issues)（Connect 相关问题提交至 [zerodenet/connect/issues](https://github.com/zerodenet/connect/issues)），附带：

1. ZNet Sink、Zero Core 及相关插件完整版本号；
2. 操作系统、CPU 架构与界面模式（简约 / 专业）；
3. 最小复现步骤、预期行为与实际报错；
4. 已脱敏的日志或 **`调试 → IPC 监视器`** 脱敏复制内容（移除订阅 URL、令牌、私钥与个人域名）。

## 源码开发

技术栈：**Tauri v2 + Rust + SvelteKit / Svelte 5**，协议 **MPL-2.0**。

1. 从 [zerodenet/znet-sink](https://github.com/zerodenet/znet-sink) 拉出特性分支开发，遵循仓内工程规范并通过前端类型检查与 Rust 测试。
2. PR 中注明变更范围与实测平台；涉及界面、配置或安装变更时同步更新 [zerodenet/docs](https://github.com/zerodenet/docs)。

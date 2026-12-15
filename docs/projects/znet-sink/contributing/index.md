# 反馈问题与参与贡献

欢迎参与 ZNet Sink 的问题反馈、文档改进与源码贡献。

## 反馈 Bug 或提出建议

请前往官方仓库提交 Issue：[github.com/zerodenet/znet-sink/issues](https://github.com/zerodenet/znet-sink/issues)（若涉及 Connect 插件对接问题，请提交到 [zerodenet/connect/issues](https://github.com/zerodenet/connect/issues)）。

为了帮助维护者快速复现，请在 Issue 中提供：

1. **版本信息**：ZNet Sink 完整版本号、所用 Zero Core 版本号，以及相关插件版本。
2. **运行环境**：操作系统、芯片架构（x86_64 / ARM64）与当前界面模式（简约 / 专业）。
3. **复现步骤**：做了什么操作、预期结果、实际现象。
4. **脱敏日志或最小配置**：可通过 **`日志`** 或 **`调试 → IPC 监视器`** 的脱敏复制功能导出，提交前务必删除订阅 URL、令牌、私钥与个人域名。

## 参与源码开发

ZNet Sink 基于 **Tauri v2 + Rust + SvelteKit / Svelte 5** 构建，开源协议为 **MPL-2.0**。

1. Fork [zerodenet/znet-sink](https://github.com/zerodenet/znet-sink) 并从默认开发分支拉出特性分支。
2. 阅读仓库内的工程规范与架构文档，保持前端类型检查、Rust 编译与单元测试通过。
3. 提交 Pull Request 时说明改动动机、涉及的界面路径以及已验证的平台范围。
4. 如果改动影响了用户界面、配置行为或安装步骤，欢迎同步到 [zerodenet/docs](https://github.com/zerodenet/docs) 更新本套文档。

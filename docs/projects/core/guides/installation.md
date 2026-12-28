# 安装与构建特性

## 官方预编译包（`--all-features`）

发布于 [zerodenet/core/releases](https://github.com/zerodenet/core/releases)，随包附 `.sha256` 校验文件及 **`release-manifest.json`**（`schema_version: 1`）：

| Target | 文件名 | 备注 |
| --- | --- | --- |
| `x86_64-unknown-linux-gnu` | `zero-linux-x86_64.tar.gz` | 常规 Linux |
| `x86_64-unknown-linux-musl` | `zero-linux-x86_64-musl.tar.gz` | 完全静态链接（无 glibc 依赖），适用于容器与 ZBoard 节点分发 |
| `aarch64-apple-darwin` | `zero-darwin-aarch64.tar.gz` | macOS ARM64 |
| `x86_64-apple-darwin` | `zero-darwin-x86_64.tar.gz` | macOS x86_64 |
| `x86_64-pc-windows-msvc` | `zero-windows-x86_64.zip` | 含 `zero.exe` 与匹配版本 `wintun.dll` |

### `release-manifest.json`（v1）完整性校验
Release 清单记录 `version`、`git_commit` 及每个发布包的 `os`/`arch`/`abi`/`features`、压缩包 `sha256` 与解压后可执行文件 `binary_sha256`（纯 SHA-256 内容完整性校验，不使用 Minisign），客户端与 ZBoard 自动用于下载前后的双阶段校验。安装后可执行 `zero build-info --json` 核对运行二进制的 `binary_sha256` 与 `git_commit`。

## Cargo 特性裁剪构建

构建依赖：Rust (Edition 2021)；启用 `grpc-api` 时需安装 `protoc`。配置引用未编译特性时，`validate` 或运行时明确返回 `feature_disabled`。

### 预设组合

| 预设 | 包含特性 |
| --- | --- |
| `default` | `full`, `status-api`, `connector`, `sink-jsonl`, `grpc-api`, `host-network-stats` |
| `full` | 全部 16 项协议与 DNS 特性 |
| `client-lite` | `socks5`, `http`, `mixed`, `vless`, `trojan`, `shadowsocks`, `wireguard`, `tailscale`, `dns`, `status-api`, `host-network-stats` |
| `server-gateway` | `vless`, `trojan`, `shadowsocks`, `hysteria2`, `tuic`, `anytls`, `shadowtls`, `wireguard`, `tailscale`, `dns`, `status-api`, `connector`, `sink-jsonl`, `grpc-api`, `host-network-stats` |

### 独立开关

- **协议 / DNS**：`socks5`, `http`, `mixed`, `vless`, `hysteria2`, `shadowsocks`, `trojan`, `vmess`, `mieru`, `anytls`, `tuic`, `masque`, `shadowtls`, `wireguard`, `tailscale`, `dns`
- **控制面 / 遥测**：`status-api`（HTTP/SSE）、`grpc-api`（gRPC 服务及 `grpcs://` 反向链路）、`connector`（Webhook + WebSocket/gRPC 反向控制链路）、`event-dispatcher`（持久化 outbox + `zero connector state`）、`sink-jsonl`、`host-network-stats`

::: code-group
```bash [默认全特性]
cargo build --release
```

```bash [轻量客户端]
cargo build --release --no-default-features --features client-lite
```

```bash [服务端网关]
cargo build --release --no-default-features --features server-gateway
```
:::

# 安装、平台与自定义构建

本页说明官方预编译发布包覆盖的平台，以及从源码按需裁剪特性（Cargo Features）的构建方式。

## 官方发布包（5 个目标平台）

官方 GitHub Releases（[zerodenet/core/releases](https://github.com/zerodenet/core/releases)）默认开启 **`--all-features`**（包含全部协议、WireGuard/Tailscale、DNS、HTTP/gRPC 控制面与反向控制链路），并提供 `.sha256` 校验文件：

| 平台与架构 | 发布包文件名 | 补充说明 |
| --- | --- | --- |
| **Linux x86_64 (glibc)** | `zero-linux-x86_64.tar.gz` | 适用于常规现代 Linux 发行版 |
| **Linux x86_64 (musl 静态)** | `zero-linux-x86_64-musl.tar.gz` | 完全静态链接（无 glibc 依赖），适合老旧系统、容器及 ZBoard 节点分发 |
| **macOS Apple 芯片** | `zero-darwin-aarch64.tar.gz` | ARM64 原生二进制 |
| **macOS Intel** | `zero-darwin-x86_64.tar.gz` | x86_64 二进制 |
| **Windows x86_64** | `zero-windows-x86_64.zip` | 内含 `zero.exe` 及匹配版本的 `wintun.dll` |

安装后建议执行 `./zero build-info` 核对版本号、`binary_sha256` 以及编译进二进制的特性列表。

## 从源码构建与特性裁剪

需要最小化二进制体积（例如嵌入式设备或极简服务端）时，可通过 Cargo feature 组合进行构建。

### 构建环境要求
- Rust 工具链（Edition 2021）
- 若启用 `grpc-api`，需安装 `protoc`（Protobuf 编译器）

### 预设特性组合

| 预设名 | 包含内容 | 适用场景 |
| --- | --- | --- |
| **`default`**（默认） | `full` + `status-api` + `connector` + `sink-jsonl` + `grpc-api` + `host-network-stats` | 完整功能构建，与官方 Release 一致 |
| **`full`** | 全部 16 项协议/DNS 特性（见下表） | 纯数据面全协议，不含控制面扩展 |
| **`client-lite`** | `socks5`, `http`, `mixed`, `vless`, `trojan`, `shadowsocks`, `wireguard`, `tailscale`, `dns`, `status-api`, `host-network-stats` | 轻量客户端内核 |
| **`server-gateway`** | `vless`, `trojan`, `shadowsocks`, `hysteria2`, `tuic`, `anytls`, `shadowtls`, `wireguard`, `tailscale`, `dns`, `status-api`, `connector`, `sink-jsonl`, `grpc-api`, `host-network-stats` | 服务器代理节点与 ZBoard 受控节点 |

### 独立特性开关

- **协议与解析**：`socks5`、`http`、`mixed`、`vless`、`hysteria2`、`shadowsocks`、`trojan`、`vmess`、`mieru`、`anytls`、`tuic`、`masque`、`shadowtls`、`wireguard`、`tailscale`、`dns`。
- **控制面与遥测**：
  - `status-api`：HTTP / SSE 控制接口；
  - `grpc-api`：gRPC 控制服务（配合 `connector` 同时支持 `grpcs://` 反向控制链路）；
  - `connector`：Webhook 事件投递与 WebSocket / gRPC 反向控制链路（`api.control.connect`）；
  - `event-dispatcher`：持久化 outbox / 队列投递与 `zero connector state`；
  - `sink-jsonl`：本地 JSONL 事件落盘；
  - `host-network-stats`：主机网卡与设备负载统计。

### 常见构建命令示例

::: code-group
```bash [默认全特性发布构建]
cargo build --release
```

```bash [轻量客户端构建]
cargo build --release --no-default-features --features client-lite
```

```bash [服务端网关构建]
cargo build --release --no-default-features --features server-gateway
```
:::

::: info 裁剪后用到未编译的特性会怎样？
如果配置中引用了未编译进当前二进制的协议或接口，Zero Core 会在 `validate` 或运行时明确返回 `feature_disabled` 错误，不会静默忽略。
:::

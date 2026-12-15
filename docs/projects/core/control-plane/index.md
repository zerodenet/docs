# 控制面总览与安全模型

Zero Core 的所有观测、动态操控、事件订阅与运维交接都统一建立在 **`zero.api.v2`** 与 **`zero.event.v2`** 契约之上。不管你用 CLI、GUI 客户端、HTTP/gRPC 还是反向控制链路，底层语义完全一致。

## 五种接入方式，按场景选型

| 接入方式 | 传输协议 | 典型使用者 | 配置入口 |
| --- | --- | --- | --- |
| **本地 IPC** | Unix Socket / Windows Named Pipe（NDJSON） | `zero` CLI、ZNet Sink 桌面客户端 | 默认自动开启，可通过 `--control-socket` 指定路径 |
| **HTTP / SSE** | `GET/POST /api/v1/*` + SSE 事件流 | 运维脚本、Web 控制台、监控探针 | `api.control` 或 `--status-listen` |
| **gRPC** | `zero.api.v1.Control`（承载 v2 JSON 载荷） | 强类型后端服务、跨节点控制面 | `api.control.grpc` |
| **反向控制链路** *(v0.0.3)* | Zero 主动外连 `wss://` / `grpcs://`（支持 `ws://`/`grpc://`） | **ZBoard 免 SSH 节点管理**、NAT 后节点纳管 | `api.control.connect` |
| **事件 Sink / Flow Hook** | HTTP Webhook / 本地 JSONL / IPC Hook | 离线计费对账、实时审计、自定义策略拦截 | `api.event_sinks[]` / `api.hooks[]` |

## 统一响应信封与版本标识

所有传输层返回的 JSON 响应均遵循统一结构，v2 起在顶层附带 **`version`** 字段：

```json
{
  "api_id": "zero.api.v2",
  "version": "0.0.3-dev.202612121159",
  "id": 1,
  "ok": true,
  "result": {}
}
```

- HTTP SSE 额外附带响应头 `X-Zero-Version: <kernel-version>`；
- gRPC 额外附带初始响应元数据 `x-zero-version: <kernel-version>`；
- 稳定错误码共 **8 种**：`not_found`、`invalid_argument`、`permission_denied`、`insufficient_os_privilege`、`feature_disabled`、`conflict`、`unsupported`、`internal`。

## 安全与权限边界

### 1. 监听与认证
- **HTTP 控制面**：优先只监听回环地址 `127.0.0.1`；如需跨机访问，必须配置 `api_key` 或 `api_key_env`（使用 `Authorization: Bearer <token>`），并前置 HTTPS/mTLS 反向代理。
- **gRPC 控制面**：默认开启 `bearer_auth: true` 且拒绝明文远程连接（`allow_insecure_remote: false`），建议配置 `tls.cert_path`、`tls.key_path` 与 `tls.client_ca_cert_path` 启用双向 TLS。
- **反向控制链路**：非回环明文 `ws://` / `grpc://` 默认被拒绝，必须使用 `wss://` / `grpcs://`（仅测试环境可显式设 `allow_insecure: true`）；支持配置 `tls.client_cert_path` / `client_key_path` 并在重连时自动热重载证书。

### 2. 四级权限划分
Zero Core 将所有查询与命令划分为 4 个逻辑权限域：
- **Read**：全部 25 项只读查询（含 `health`、`stats`、`active_flows`、`maintenance.status` 等）；
- **Control**：运行期轻量控制（`flows.close`、`principals.revoke`、`policies.select`、`policies.probe`）；
- **Config**：配置校验与热更新（`config.validate`、`config.apply`、`config.apply_runtime`）；
- **Admin**：系统级运维操作（`mode.set`、`tun.*`、`endpoints.*`、`diagnostics.*`、`stats.reset`、`fakeip.clear`、`maintenance.notify`）。

### 3. 零 RCE 维护交接（`maintenance.notify.v1`）

Zero Core **绝不**通过控制接口执行任意 Shell 命令，也**不会**自我覆盖二进制。免 SSH 内核升级通过文件交接契约解耦完成：

```text
  控制面 (如 ZBoard) ── maintenance.notify ──► Zero Core (校验后仅写入 requests/<op_id>.json)
                                                               │
                                               主机侧 systemd path 监听目录变更
                                                               ▼
                                          独立维护脚本 (校验 SHA-256 / 备份 / 替换 / 回滚 / 写 status)
```

在主机本地配置中显式启用 `api.maintenance` 后，Zero Core 会在 `capabilities` 中宣告 `"maintenance.notify.v1"`：

```json
{
  "api": {
    "maintenance": {
      "enabled": true,
      "handoff_dir": "/var/lib/zero/maintenance",
      "allowed_kinds": ["kernel_update"]
    }
  }
}
```

::: warning 远端不可变安全护栏
`api.maintenance` 在设计上是**远端只读**的：任何通过 `config.apply` 或 `config.apply_runtime` 试图开启、关闭或修改 `handoff_dir` 的请求都会被内核直接拒绝，防止控制面凭据泄露后扩大主机权限。
:::

接下来查阅 [API、反向控制链路与事件参考](./api-and-events) 获取完整的查询、命令、事件目录与配置字段。

# 控制面与安全模型

所有控制传输层统一使用 **`zero.api.v2`** 与 **`zero.event.v2`** 契约。

## 传输方式选型

| 方式 | 传输 | 典型场景 | 配置 |
| --- | --- | --- | --- |
| **本地 IPC** | Unix Socket / Windows Named Pipe（NDJSON） | CLI、ZNet Sink | 默认开启，`--control-socket` 可覆盖 |
| **HTTP / SSE** | `/api/v1/*` + SSE | 运维脚本、监控、Web UI | `api.control` 或 `--status-listen` |
| **gRPC** | `zero.api.v1.Control`（v2 JSON 载荷） | 强类型服务集成 | `api.control.grpc` |
| **反向控制链路** | 主动外连 `wss://` / `grpcs://` | ZBoard 免 SSH 纳管、NAT 后节点 | `api.control.connect` |
| **Event Sinks / Hooks** | Webhook / JSONL / IPC Hook | 计费对账、审计、实时拦截 | `api.event_sinks[]` / `api.hooks[]` |

## 统一响应信封与错误码

```json
{
  "api_id": "zero.api.v2",
  "version": "0.0.3-dev.202612121159",
  "id": 1,
  "ok": true,
  "result": {}
}
```

- HTTP SSE 返回头 `X-Zero-Version`；gRPC 返回初始元数据 `x-zero-version`。
- 稳定错误码（8 种）：`not_found`、`invalid_argument`、`permission_denied`、`insufficient_os_privilege`、`feature_disabled`、`conflict`、`unsupported`、`internal`。

## 认证与权限域

- **HTTP**：默认监听 `127.0.0.1`；跨机访问需设 `api_key` / `api_key_env`（`Authorization: Bearer`）并前置 HTTPS。
- **gRPC**：默认 `bearer_auth: true`、`allow_insecure_remote: false`，建议启用 `tls` 双向认证。
- **反向控制链路**：非回环明文 `ws://`/`grpc://` 需显式 `allow_insecure: true`；支持客户端 mTLS 并在重连时热重载证书。
- **四级权限**：
  - `Read`：全部 25 项只读查询；
  - `Control`：`flows.close`、`principals.revoke`、`policies.select`、`policies.probe`；
  - `Config`：`config.validate`、`config.apply`、`config.apply_runtime`；
  - `Admin`：`mode.set`、`tun.*`、`endpoints.*`、`diagnostics.*`、`stats.reset`、`fakeip.clear`、`maintenance.notify`。

## 零 RCE 维护交接（`maintenance.notify.v1`）

Zero Core 不执行任意 Shell 命令且不自更新。主机本地启用 `api.maintenance` 后，`capabilities.features` 宣告 `"maintenance.notify.v1"`：

```text
  控制面 ── maintenance.notify ──► Zero Core (仅写入 requests/<operation_id>.json)
                                          │ 主机 systemd path 监听目录变更
                                          ▼
                                   外部维护脚本 (验签 / 备份 / 原子替换 / 回滚 / 写 status)
```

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

`api.maintenance` 对远端 `config.apply` / `config.apply_runtime` **强制不可变**。详细目录见 [API、反向链路与事件](./api-and-events)。

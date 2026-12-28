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
  "version": "0.0.3-dev.202612272121",
  "id": 1,
  "ok": true,
  "result": {}
}
```

- HTTP SSE 返回头 `X-Zero-Version`；gRPC 返回初始元数据 `x-zero-version`。
- 稳定错误码（9 种）：`not_found`、`invalid_argument`、`permission_denied`、`insufficient_os_privilege`、`feature_disabled`、`conflict`、`unsupported`、`resource_exhausted`、`internal`。

## 认证与权限域

- **HTTP**：默认监听 `127.0.0.1`；跨机访问需设 `api_key` / `api_key_env`（`Authorization: Bearer`）并前置 HTTPS。
- **gRPC**：默认 `bearer_auth: true`、`allow_insecure_remote: false`，建议启用 `tls` 双向认证。
- **反向控制链路**：非回环明文 `ws://`/`grpc://` 需显式 `allow_insecure: true`；支持客户端 mTLS 并在重连时热重载证书。可通过 `api.control.connect.permissions`（`read`/`control`/`config`/`admin`）收窄权限——缺省时已认证会话为全权限、未认证会话仅 `["read"]`；配置 `"admin"` 必须启用 Bearer 或 mTLS 认证。
- **四级权限**：
  - `Read`：查询（除 `maintenance.status` 外）；
  - `Control`：`flows.close`、`principals.revoke`、`policies.select`、`policies.probe`；
  - `Config`：`config.validate`、`config.apply`、`config.apply_runtime`；
  - `Admin`：`mode.set`、`tun.*`、`endpoints.*`、`probes.*`、`diagnostics.*`、`stats.reset`、`fakeip.clear`、`maintenance.notify`、`maintenance.status`。

## 零 RCE 维护交接（`maintenance.notify.v1`）

Zero Core 不执行任意 Shell 命令且不自更新。维护目录已从配置文件移除，改为**进程级不可变主机启动参数**：

```bash
zero run --maintenance-dir /var/lib/zerodenet/maintenance/v1 /etc/zerodenet/current.json
```

```text
  控制面 (wss:// + Bearer + X-Zero-Source-Id)
      │ 精确匹配 <maintenance-dir>/binding.json
      ▼
  Zero Core (获取 handoff.lock，仅原子写入 request.json)
      │ 主机 systemd path (PathChanged) + timer 触发
      ▼
  外部维护脚本 (拉取制品 / SHA-256 / 备份 / 替换 / 回滚 / 写 receipt.json)
```

安全边界：
- **仅限已认证反向 `wss://` 会话**：本地 IPC、HTTP、gRPC 与明文 `ws://` 调用 `maintenance.notify` / `maintenance.status` 均返回 `permission_denied`；未传 `--maintenance-dir` 时反向 WSS 返回 `feature_disabled`。
- **目录与文件校验**：目录权限 `0700`（属主为当前 UID/GID，root 要求 `0:0`）、文件 `0600`、拒绝符号链接/重解析点；请求帧上限 **1024 字节**、本地交接文件上限 **4096 字节**、单请求超时 **10 秒**，拒绝重复 JSON 键。
- **不可自动覆盖 `rollback_failed`**：仅当当前状态为 `succeeded`、`rolled_back` 或 `failed` 时，严格更大的 `operation_id` 才可替换槽位；`rollback_failed` 为人工恢复终态。超时或会话断开时会中止滞后的 `request.json` 写入。

详细目录见 [API、反向链路与事件](./api-and-events)。

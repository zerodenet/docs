# API、反向控制链路与事件参考

本页是 `zero.api.v2` 与 `zero.event.v2` 的精简速查手册，涵盖 HTTP、本地 IPC、gRPC、反向控制链路、事件目录与 Webhook 持久投递。

## 1. HTTP / SSE 与本地 IPC 入口

### HTTP 路由（前缀 `/api/v1`）
- **快捷只读 `GET`**：`/api/v1/{capabilities, health, config, runtime, stats, principal_flows, principals, sinks, tun_status, endpoints, endpoints/:id, endpoints/:id/details, events, flows, flows/:id, policies, policies/:tag}`
- **实时事件流**：`GET /api/v1/events/stream`（SSE，返回 `X-Zero-Version` 响应头）
- **统一类型化查询**：`POST /api/v1/query`（可访问全部 25 项查询，包括 `maintenance.status`、`device_load`、`recent_dns_queries`、`traffic_stat(s)`、`packet_route(s)`、`diagnostics`、`recent_flows`）
- **统一命令执行**：`POST /api/v1/commands`（执行全部 26 项命令）
- **快捷吊销主体**：`POST /api/v1/principals/:key/revoke`

### 本地 IPC 帧格式（NDJSON）
每行一条 JSON：
- 查询：`{"type": "query", "id": 1, "query": {"health": {}}}`
- 命令：`{"type": "command", "id": 2, "command": {"method": "mode.set", "params": {"type": "rule"}}}`
- 订阅事件：`{"type": "subscribe", "id": 3, "events": ["flow.completed", "stats.device_load_sampled"]}`（留空数组订阅全部事件）
- 保活：`{"type": "ping", "id": 4}`

## 2. 全部 25 项查询与 26 项命令

### 查询目录（25 项，请求体格式 `{"<query_key>": {...}}`）

| 分类 | 查询键（`query_key`） |
| --- | --- |
| **系统与配置** | `capabilities`, `health`, `config`, `runtime`, `diagnostics`, `sinks`, `maintenance.status` |
| **流量与负载** | `stats`, `device_load`, `traffic_stat`, `traffic_stats`, `recent_dns_queries` |
| **连接与主体** | `active_flows`, `recent_flows`, `flow`, `principals`, `principal_flows` |
| **策略、TUN 与端点** | `policies`, `policy`, `tun_status`, `packet_routes`, `packet_route`, `endpoints`, `endpoint`, `endpoint_details` |

### 命令目录（26 项，请求体格式 `{"method": "<method>", "params": {...}}`）

| 权限 | 命令名（`method`） |
| --- | --- |
| **Config** | `config.validate`, `config.apply`, `config.apply_runtime` |
| **Control** | `flows.close`, `principals.revoke`, `policies.select`, `policies.probe` |
| **Admin** | `mode.set`, `stats.reset`, `packet_routes.close`, `fakeip.clear`, `tun.start`, `tun.stop`, `tun.recover`, `endpoints.set_state`, `endpoints.set_directions`, `endpoints.restart`, `endpoints.clear_overrides`, `endpoints.diagnose`, `diagnostics.probe_target`, `diagnostics.probe_outbound`, `diagnostics.dns_lookup`, `diagnostics.dns_cache`, `diagnostics.fakeip_lookup`, `diagnostics.trace_route`, `maintenance.notify` |

## 3. v0.0.3 重点接口载荷说明

### `diagnostics.trace_route`（全上下文路由评估）
```json
{
  "method": "diagnostics.trace_route",
  "params": {
    "target": "api.example.com",
    "port": 443,
    "protocol": "tcp",
    "inbound_tag": "mixed-in",
    "sni": "api.example.com",
    "source_ip": "192.168.1.50",
    "source_mac": "aa:bb:cc:dd:ee:ff",
    "process_uid": 1000,
    "resolved_ips": ["93.184.216.34"]
  }
}
```
还支持可选字段 `source_port`、`app_protocol`、`process_name`、`process_path`、`user`、`principal`。传入 `resolved_ips` 可进行完全确定的离线干跑评估；返回 `effective_mode`、`route_mode`、`route_action` 与 `matched_rule`。

### `diagnostics.dns_lookup`（带归因的 DNS 诊断）
入参 `{ "hostname": "example.com", "record_type": "BOTH" }`（支持 `"A"` / `"AAAA"` / `"BOTH"`）。返回除 `resolved_addresses` 和 `cache_hit` 外，还包含完整的归因证据：`selection_source`、`matched_dispatch_index`、`selected_server`、`effective_outbound`、`fallback_used` 与逐次 `attempts`（含失败原因）。

### `FlowSource` 新增字段
活跃/历史连接中的 `source` 对象现已包含可选 `mac`（`xx:xx:xx:xx:xx:xx`）和 `process_uid`（`u32`）。

### `maintenance.notify` 与 `maintenance.status`
- `maintenance.notify` 参数：`{"operation_id": "10042", "kind": "kernel_update"}`（`operation_id` 必须为 1–64 位无前导零的无符号十进制数字串）。内核原子写入 `<handoff_dir>/requests/<operation_id>.json` 并幂等返回 `accepted`（重复相同请求返回 `deduplicated: true`；并发未结束操作返回 `conflict`）。
- `maintenance.status` 查询合并 `requests/` 与外部执行器写入的 `status/<operation_id>.json`，状态机为：`accepted` → `running` → 终态（`succeeded` / `rolled_back` / `failed` / `rollback_failed`）。

## 4. 反向控制链路（`api.control.connect`）

Zero Core 可主动向控制面板建立长连接，**复用完全相同的 `zero.api.v2` / `zero.event.v2` 帧格式**，支持 `wss://`、`ws://`、`grpcs://`、`grpc://`（gRPC 使用 `zero.api.v1.ReverseControl/Session` 双向流）。

```json
{
  "api": {
    "control": {
      "connect": {
        "urls": ["wss://panel.example.com/api/zero/control/ws"],
        "api_key_env": "ZERO_PANEL_API_KEY",
        "source_id": "node-1",
        "connect_timeout_ms": 15000,
        "heartbeat_interval_ms": 25000,
        "heartbeat_timeout_ms": 10000,
        "reconnect_initial_delay_ms": 1000,
        "reconnect_max_delay_ms": 30000,
        "announce_health_on_connect": true,
        "auto_subscribe_events": ["stats.device_load_sampled", "flow.completed"]
      }
    }
  }
}
```

- **握手元数据 / Header**：Zero 自动发送 `X-Zero-Api-Id`、`X-Zero-Version`、`X-Zero-Core-Instance-Id`，以及可选的 `Authorization: Bearer <token>` 和 `X-Zero-Source-Id`。
- **主动行为**：
  - `announce_health_on_connect: true`：建连/重连后主动推送一条 `id: null` 的 `Health` 快照；
  - `auto_subscribe_events`：`null` 表示等待远端发送 `subscribe`，`[]` 表示自动订阅全部事件，非空数组表示自动订阅指定事件类型。
- **容错与热重载**：支持多 URL 顺序故障转移、带 `[75%, 100%]` 抖动的指数退避重连，并在重连时自动从磁盘热重载 `tls` CA/客户端证书；`health` 查询的 `control_link` 字段会实时暴露当前阶段（`disabled` / `connecting` / `connected` / `backoff` / `stopped`）与统计计数。

## 5. 事件目录（24 项，`zero.event.v2`）

所有事件均使用统一信封：`{ schema_id: "zero.event.v2", event_id, event_type, occurred_at_unix_ms, core_instance_id?, source_id?, sequence?, principal_key?, labels, payload }`。

| 分类 | 事件名（`event_type`） |
| --- | --- |
| **连接与主体** | `flow.started`, `flow.routed`, `flow.updated`, `flow.completed`, `flow.snapshot`, `principal.revoked`, `packet_route.closed` |
| **策略与端点** | `policy.selected`, `policy.probe.completed`, `policy.passive_relay_health.changed`, `endpoint.state_changed`, `endpoint.stats_sampled` |
| **统计与 DNS** | `stats.sampled`, `stats.reset`, `stats.scopes_sampled`, `stats.host_interfaces_sampled`, `stats.device_load_sampled`, `dns.query.completed` |
| **引擎与控制面** | `config.changed`, `engine.started`, `engine.stopped`, `engine.warning`, `ipc.connected`, `ipc.disconnected` |

## 6. Event Sinks、持久化 Outbox 与 Flow Hooks

- **`api.event_sinks[]`**：支持 `"type": "jsonl"`（按大小/文件数轮转）与 `"type": "webhook"`（HTTP/HTTPS POST 推送 `zero.event.v2` JSON）。
- **持久化投递（`api.outbox_path` / `api.dead_letter_path` / `api.dispatcher`）**：支持内存队列上限（默认 4096 条 / 16 MiB）、磁盘剩余空间保护（默认最小剩余 1 GiB 且 5%）、退避重试与耗尽策略（`retry_forever`[默认] / `dead_letter` / `discard`）。可用 `zero connector state CONFIG` 巡检状态。
- **`api.hooks[]`**：支持 `{"type": "ipc", "socket": "...", "timeout_ms": 100}` 接入外部实时 Flow Hook。

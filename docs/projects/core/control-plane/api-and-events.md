# API、反向链路与事件

## 1. HTTP / SSE 与本地 IPC

- **HTTP 只读 `GET`**：`/api/v1/{capabilities, health, config, runtime, stats, principal_flows, principals, sinks, tun_status, endpoints, endpoints/:id, endpoints/:id/details, events, flows, flows/:id, policies, policies/:tag}`
- **HTTP SSE**：`GET /api/v1/events/stream`（含 `X-Zero-Version` 头）
- **HTTP 统一入口**：`POST /api/v1/query`（访问全部 25 项查询）、`POST /api/v1/commands`（执行全部 26 项命令）、`POST /api/v1/principals/:key/revoke`
- **本地 IPC（NDJSON）**：`{"type": "query"|"command"|"subscribe"|"ping", "id"?, ...}`

## 2. 查询（25 项）与命令（26 项）

### 查询（请求体 `{"<query_key>": {...}}`）
- **系统/配置**：`capabilities`, `health`, `config`, `runtime`, `diagnostics`, `sinks`, `maintenance.status`
- **统计/DNS**：`stats`, `device_load`, `traffic_stat`, `traffic_stats`, `recent_dns_queries`
- **连接/主体**：`active_flows`, `recent_flows`, `flow`, `principals`, `principal_flows`
- **策略/TUN/端点**：`policies`, `policy`, `tun_status`, `packet_routes`, `packet_route`, `endpoints`, `endpoint`, `endpoint_details`

### 命令（请求体 `{"method": "<method>", "params": {...}}`）
- **Config**：`config.validate`, `config.apply`, `config.apply_runtime`
- **Control**：`flows.close`, `principals.revoke`, `policies.select`, `policies.probe`
- **Admin**：`mode.set`, `stats.reset`, `packet_routes.close`, `fakeip.clear`, `tun.start`, `tun.stop`, `tun.recover`, `endpoints.set_state`, `endpoints.set_directions`, `endpoints.restart`, `endpoints.clear_overrides`, `endpoints.diagnose`, `diagnostics.probe_target`, `diagnostics.probe_outbound`, `diagnostics.dns_lookup`, `diagnostics.dns_cache`, `diagnostics.fakeip_lookup`, `diagnostics.trace_route`, `maintenance.notify`

## 3. v0.0.3 重点接口载荷

- **`diagnostics.trace_route`**：入参 `target`, `port`, `protocol?` (`tcp`|`udp`|`icmp`), `inbound_tag?`, `sni?`, `source_ip?`, `source_port?`, `source_mac?`, `app_protocol?`, `process_name?`, `process_path?`, `process_uid?`, `user?`, `principal?`, `resolved_ips?`（传入时离线干跑）。返回 `effective_mode`, `route_mode`, `route_action`, `matched_rule`。
- **`diagnostics.dns_lookup`**：入参 `{ "hostname": "example.com", "record_type": "BOTH" }`（`A` | `AAAA` | `BOTH`）。返回归因字段 `query_role`, `record_type`, `terminal_status`, `resolved_addresses`, `cache_hit`, `selection_source`, `matched_dispatch_index`, `selected_server`, `effective_outbound`, `fallback_used`, `attempts[]`。
- **`FlowSource`**：新增可选 `mac` 与 `process_uid`。
- **`maintenance.notify` / `maintenance.status`**：`operation_id` 为 1–64 位无前导零十进制数字串，`kind` 为 `"kernel_update"`。幂等写 `<handoff_dir>/requests/<id>.json`（重复返回 `deduplicated: true`，并发非终态返回 `conflict`）；状态机 `accepted` → `running` → 终态（`succeeded` | `rolled_back` | `failed` | `rollback_failed`）。

## 4. 反向控制链路（`api.control.connect`）

复用 `zero.api.v2` / `zero.event.v2` 帧格式，支持 `wss://`、`ws://`、`grpcs://`、`grpc://`（gRPC 双向流 `zero.api.v1.ReverseControl/Session`）。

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

- **握手头 / 元数据**：`X-Zero-Api-Id`、`X-Zero-Version`、`X-Zero-Core-Instance-Id`、可选 `Authorization: Bearer` 与 `X-Zero-Source-Id`。
- **行为**：`announce_health_on_connect: true` 建连后主动推送 `id: null` `Health`；`auto_subscribe_events` 为 `null` 等待远端订阅、`[]` 订阅全量、非空订阅指定事件；重连采用 `[75%, 100%]` 抖动指数退避并自动热重载 `tls` 证书；运行态见 `HealthSnapshot.control_link`。

## 5. 事件目录（24 项，`zero.event.v2`）

信封：`{ schema_id: "zero.event.v2", event_id, event_type, occurred_at_unix_ms, core_instance_id?, source_id?, sequence?, principal_key?, labels, payload }`。

- **连接/主体**：`flow.started`, `flow.routed`, `flow.updated`, `flow.completed`, `flow.snapshot`, `principal.revoked`, `packet_route.closed`
- **策略/端点**：`policy.selected`, `policy.probe.completed`, `policy.passive_relay_health.changed`, `endpoint.state_changed`, `endpoint.stats_sampled`
- **统计/DNS**：`stats.sampled`, `stats.reset`, `stats.scopes_sampled`, `stats.host_interfaces_sampled`, `stats.device_load_sampled`, `dns.query.completed`
- **引擎/控制面**：`config.changed`, `engine.started`, `engine.stopped`, `engine.warning`, `ipc.connected`, `ipc.disconnected`

## 6. Event Sinks、Outbox 与 Flow Hooks

- `api.event_sinks[]`：`{"type": "jsonl", ...}` 或 `{"type": "webhook", ...}`（POST `zero.event.v2` JSON）。
- `api.outbox_path` / `api.dead_letter_path` / `api.dispatcher`：内存队列默认 4096 条 / 16 MiB、磁盘保护最小剩余 1 GiB 且 5%、耗尽策略 `retry_forever`（默认）| `dead_letter` | `discard`；用 `zero connector state CONFIG` 巡检。
- `api.hooks[]`：`{"type": "ipc", "socket": "...", "timeout_ms": 100}`。

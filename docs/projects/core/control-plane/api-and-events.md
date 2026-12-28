# API、反向链路与事件

## 1. HTTP / SSE 与本地 IPC

- **HTTP 只读 `GET`**：`/api/v1/{capabilities, health, config, runtime, stats, principal_flows, principals, sinks, tun_status, endpoints, endpoints/:id, endpoints/:id/details, events, flows, flows/:id, policies, policies/:tag}`
- **HTTP SSE**：`GET /api/v1/events/stream`（含 `X-Zero-Version` 头）
- **HTTP 统一入口**：`POST /api/v1/query`、`POST /api/v1/commands`、`POST /api/v1/principals/:key/revoke`
- **本地 IPC（NDJSON）**：`{"type": "query"|"command"|"subscribe"|"ping", "id"?, ...}`
  - **前台控制预留**：后台/诊断命令（`diagnostics.*`、`policies.probe`、`probes.run`、`probes.snapshot`、`endpoints.diagnose`、`config.validate`）在总槽位与单连接槽位均保留最后 1 个槽位给前台控制（含 `probes.cancel`）；订阅连接不独占最后连接槽位；`health`、`tun_status`、`ping` 绕过快照门控；快照拥塞返回 `resource_exhausted`，命令满槽返回 `conflict`。
  - **写入阻塞与断流保护**：写操作停滞超过 **2 秒**将断开连接；请求 `id` 仅作关联标识，不具备幂等键语义，断连后需核对 `core_instance_id` 与资源 `generation` / `stats_epoch`。

## 2. 查询（25 项）与命令（29 项）

### 查询（请求体 `{"<query_key>": {...}}`）
- **系统/配置**：`capabilities`, `health`, `config`, `runtime`, `diagnostics`, `sinks`, `maintenance.status`（需 `Admin` 权限且仅限反向 `wss://`）
- **统计/DNS**：`stats`, `device_load`, `traffic_stat`, `traffic_stats`, `recent_dns_queries`
- **连接/主体**：`active_flows`, `recent_flows`, `flow`, `principals`, `principal_flows`
- **策略/TUN/端点**：`policies`, `policy`, `tun_status`, `packet_routes`, `packet_route`, `endpoints`, `endpoint`, `endpoint_details`

### 命令（请求体 `{"method": "<method>", "params": {...}}`）
- **Config**：`config.validate`, `config.apply`, `config.apply_runtime`
- **Control**：`flows.close`, `principals.revoke`, `policies.select`, `policies.probe`
- **Admin**：`mode.set`, `stats.reset`, `packet_routes.close`, `fakeip.clear`, `tun.start`, `tun.stop`, `tun.recover`, `endpoints.set_state`, `endpoints.set_directions`, `endpoints.restart`, `endpoints.clear_overrides`, `endpoints.diagnose`, `probes.run`, `probes.snapshot`, `probes.cancel`, `diagnostics.probe_target`, `diagnostics.probe_outbound`, `diagnostics.dns_lookup`, `diagnostics.dns_cache`, `diagnostics.fakeip_lookup`, `diagnostics.trace_route`, `maintenance.notify`

## 3. v0.0.3 重点接口载荷

- **`diagnostics.trace_route`**：入参 `target`, `port`, `protocol?` (`tcp`|`udp`|`icmp`), `inbound_tag?`, `sni?`, `source_ip?`, `source_port?`, `source_mac?`, `app_protocol?`, `process_name?`, `process_path?`, `process_uid?`, `user?`, `principal?`, `resolved_ips?`（传入时离线干跑）。返回 `effective_mode`, `route_mode`, `route_action`, `matched_rule`。
- **`diagnostics.dns_lookup`**：入参 `{ "hostname": "example.com", "record_type": "BOTH" }`（`A` | `AAAA` | `BOTH`）。返回归因字段 `query_role`, `record_type`, `terminal_status`, `resolved_addresses`, `cache_hit`, `selection_source`, `matched_dispatch_index`, `selected_server`, `effective_outbound`, `fallback_used`, `attempts[]`。
- **`FlowSource`**：新增可选 `mac` 与 `process_uid`。
- **共享测速（`shared_probes_v1`）**：
  - `probes.run`：入参 `target_tags`（1–1024）、`url?`、`operation_id?`、`timeout_ms?`（默认 600000）。按实际解析路径去重（HTTP `HEAD`），自动纳入缺失/过期的当前 URLTest 出口参与比较并触发策略组重评估（不清除业务冷却期）。
  - `probes.snapshot`：入参 `target_tags?`、`url?`、`history?`、`operation_id?`，返回各路径最新/历史样本（每路径保留最近 20 次，上限 2048 键 / 64 操作；重启、重载或 `network_generation` 变化清空）。
  - `probes.cancel`：入参 `{ "operation_id": "..." }`，中止未执行目标且不计失败。
- **`maintenance.notify` / `maintenance.status`**（仅反向 `wss://` + `--maintenance-dir` + `binding.json` 匹配，`id >= 1`）：
  - `operation_id` 为 `1..=18446744073709551615` 无前导零十进制数字串，`kind` 仅允许 `"kernel_update"`。
  - `maintenance.notify` 返回 `{"accepted": true, "result": {"operation_id", "kind", "state", "duplicate"}}`（同 ID 同 kind 返回 `duplicate: true`；不同 kind、更小 ID 或非可替换状态返回 `conflict`）。
  - `maintenance.status` 返回扁平结构 `{"maintenance.status": {"operation_id", "kind", "state"}}`（缺失或不匹配返回 `not_found`）。状态机：`accepted` → `running` → `succeeded` | `rolled_back` | `failed` | `rollback_failed`。

## 4. 健康与诊断快照（`health` / `diagnostics`）

`health`（含 `git_commit`、`binary_sha256`、`target`、`config_generation` 等可执行身份）与 `diagnostics` 统一暴露运行态、配置应用与入站自动恢复字段：

| 字段 | 说明与省略规则 |
| --- | --- |
| `last_config_apply` | 最近一次已结束的配置应用摘要（无记录时省略）：`succeeded`、`stage?`（`prepare`\|`reconcile`\|`rollback`\|`complete`）、`retryable`、`rollback_status?`（`not_needed`\|`restored`\|`failed`\|`unconfirmed`\|`unknown`）、`error?`（脱敏单行）、`recorded_at_unix_ms`。 |
| `config_retryable_now` | 发生过 apply 后输出；仅当无 `pending_cleanup`、无活跃回滚受损态、未关闭且 apply 锁空闲时为 `true`。 |
| `pending_cleanup` / `cleanup_waits` | 存在未确认的组件/入站/控制候选资源清理或实时回滚受损态为 `unconfirmed` 时 `pending_cleanup: true`；`cleanup_waits` 列出各类阻塞阶段（`component` / `inbound` / `control_candidate`）。 |
| `isolated_components` / `isolated_inbounds` / `missing_inbounds` | 被隔离组件数、被隔离入站数、缺失入站数（`0` 时省略；代理运行时路径）。 |
| `metadata_budget` | 全局元数据预算：`occupied_allocations`、`limit_allocations`、`occupied_bytes`、`limit_bytes`、`exhausted`。 |
| `inbound_listeners` | 入站监听准入、故障与自动恢复快照（空时省略）：除准入与失败留存计数外，还含 `protocol`、`transport`、`listen_address`、`listen_port`、`state`（`starting`\|`ready`\|`isolated`\|`recovering`\|`missing`\|`circuit_open`）、`ready`、`isolated`、`missing`、`last_failure`、`recovery`（默认退避 200ms–30s、上限 8 次后进入 `circuit_open`、稳定窗口 60s）。 |

- **实时回滚受损态与就绪判定**：`healthy` 与 `forwarding_ready` 仅基于实时运行态事实，与历史 `last_config_apply` 解耦。活跃 `rollback_impairment`（`failed` / `unconfirmed`）不会被后续 `prepare` / `not_needed` 拒绝清除，仅在一次完整成功的 `config.apply` 或确认全量回滚后清除。
- **`degraded_reasons`**：`metadata_budget_exhausted`、`isolated_components:<N>`、`isolated_inbounds:<N>`、`missing_inbounds:<N>`、`pending_resource_cleanup`、`config_rollback_failed`、`config_rollback_unconfirmed`、`inbound_capacity_waiting:<tag>`。
- **`forwarding_ready`**：元数据预算耗尽、存在活跃回滚受损态、任一入站 `capacity_waiting` 或全部入站不可用时为 `false`；局部隔离或独立异步 `pending_cleanup` 仅使 `healthy: false`，不单独拉低 `forwarding_ready`（裸引擎路径省略 `forwarding_ready`）。
- **单行脱敏**：`error` / `last_error` 限长 256 字符（超 64 KiB 或截断追加 `...`），脱敏 PEM、URL 凭据（含 IPv6）、`Bearer`/`Basic`、Cookie 及敏感键值。

## 5. 反向控制链路（`api.control.connect`）

复用 `zero.api.v2` / `zero.event.v2` 帧格式，支持 `wss://`、`ws://`、`grpcs://`、`grpc://`（gRPC 双向流 `zero.api.v1.ReverseControl/Session`）。

```json
{
  "api": {
    "control": {
      "connect": {
        "urls": ["wss://panel.example.com/api/zero/control/ws"],
        "api_key_env": "ZERO_PANEL_API_KEY",
        "source_id": "node-1",
        "permissions": ["read", "control", "config", "admin"],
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
- **行为**：`announce_health_on_connect: true` 建连后主动推送 `id: null` `Health`；`auto_subscribe_events` 为 `null` 等待远端订阅、`[]` 订阅全量、非空订阅指定事件；重连采用 `[75%, 100%]` 抖动指数退避并热重载 `tls` 证书；运行态见 `HealthSnapshot.control_link`。

## 6. 事件目录（27 项引擎事件 + `ipc.gap`）

信封：`{ schema_id: "zero.event.v2", event_id, event_type, occurred_at_unix_ms, core_instance_id?, source_id?, sequence?, principal_key?, labels, payload }`。

- **连接/主体**：`flow.started`, `flow.routed`, `flow.updated`, `flow.completed`, `flow.snapshot`, `principal.revoked`, `packet_route.closed`
- **策略/测速/端点**：`policy.selected`, `policy.probe.completed`, `policy.evaluated`, `policy.passive_relay_health.changed`, `probe.changed`, `probe.progress`, `endpoint.state_changed`, `endpoint.stats_sampled`
- **统计/DNS**：`stats.sampled`, `stats.reset`, `stats.scopes_sampled`, `stats.host_interfaces_sampled`, `stats.device_load_sampled`, `dns.query.completed`
- **引擎/控制面**：`config.changed`, `engine.started`, `engine.stopped`, `engine.warning`, `ipc.connected`, `ipc.disconnected`
- **IPC 丢事件传输标记（`ipc.gap`）**：当订阅事件因容量被引擎拒绝时，IPC 结束订阅并在可写时发送 `type: "ipc.gap"`（`sequence: null`，`payload: { reason: "subscriber_capacity"|"event_capacity", missed_at_least, resubscribe: true, snapshot_required: true }`）；消费端收到后需核对 `core_instance_id`、重新订阅并刷新快照。

## 7. Event Sinks、Outbox 与 Flow Hooks

- `api.event_sinks[]`：`{"type": "jsonl", ...}` 或 `{"type": "webhook", ...}`（POST `zero.event.v2` JSON）。
- `api.outbox_path` / `api.dead_letter_path` / `api.dispatcher`：内存队列默认 4096 条 / 16 MiB、磁盘保护最小剩余 1 GiB 且 5%、耗尽策略 `retry_forever`（默认）| `dead_letter` | `discard`；用 `zero connector state CONFIG` 巡检。
- `api.hooks[]`：`{"type": "ipc", "socket": "...", "timeout_ms": 100}`。

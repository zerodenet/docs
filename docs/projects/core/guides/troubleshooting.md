# 排障与校验错误

## 常见 `zero validate` 拒绝项

配置反序列化启用 `#[serde(deny_unknown_fields)]`：

1. **`dns` / `tun` / `log` / `network` / `udp` 写在顶层**：必须放在 `runtime` 内；仅 `hosts` 与 `endpoints` 在顶层。
2. **在配置中写入 `api.maintenance`**：该块已从 `RuntimeConfig` 移除，改用主机启动参数 `zero run --maintenance-dir <PATH>`。
3. **缺少 `route.final` 或 `schema_version != 1`**：`route.final` 为必填，`schema_version` 仅接受 `1`。
4. **Tailscale 端点写了 `listen`，或 `doq` DNS 配了 `detour`**：Tailscale 仅支持 `protocol.udp_port`；`doq` 禁止 `detour`。
5. **非 `direct` 出站使用非默认 `dial`**：`interface` / `source_ip` / `routing_mark` 仅允许在 `direct` 出站配置。
6. **入站 mTLS 缺少 `client_ca_paths`**，或 **`api.control.connect.permissions` 包含 `"admin"` 但未启用 Bearer/mTLS 认证**。
7. **控制面请求含 `expected_config_revision` / `expected_intent_revision`**：v2 已移除，改用 `expected_core_instance_id`。

## 运行期排障

| 现象 | 排查项 |
| --- | --- |
| **端口占用启动失败** | 检查 `inbounds[].listen` 与 `api.control.listen` 冲突。 |
| **路由命中不符合预期** | 调用 `diagnostics.trace_route`（传 `target`、`port`、`sni`、`source_mac`、`process_uid`、`resolved_ips`）核对 `effective_mode`、`route_action` 与 `matched_rule`。 |
| **DNS 解析异常** | 调用 `diagnostics.dns_lookup`，检查 `selection_source`、`matched_dispatch_index`、`selected_server`、`fallback_used` 与 `attempts[]`。 |
| **TUN 回环、断联或 UDP 缓冲耗尽** | 检查 `exclude_cidrs`；执行 `zero tun recover`；Windows 确认管理员权限及同目录存在 `wintun.dll`；OS 出现 `ENOBUFS`/`WSAENOBUFS` 时内核自动启用准入退避，保持既有健康 UDP 会话不受影响。 |
| **CLI 连不上运行内核** | 核对 `--socket` 是否匹配启动时的 `--control-socket` 及 Socket 权限；用 `zero health` 快速确认退出码（`0` 健康 / `1` 非健康 / `2` IPC 错误）。 |
| **IPC 订阅收到 `ipc.gap` 或返回 `resource_exhausted`** | `ipc.gap` 表示订阅因容量限制丢失事件并已终止，消费端需核对 `core_instance_id`、重新订阅并刷新快照；`resource_exhausted` 表示快照并发或响应字节预算饱和，稍后重试；写阻塞超 2 秒会断开连接。 |
| **反向控制链路断开** | 查询 `health` 中的 `control_link`（`phase`、`last_error`、`next_backoff_ms`；`last_error` 已做单行脱敏，限 256 字符并替换敏感凭据）；非回环明文 `ws://`/`grpc://` 需设 `allow_insecure: true`。 |
| **热更新后出现 `config_rollback_failed` / `config_rollback_unconfirmed`** | 两者由实时回滚受损态驱动，`forwarding_ready` 为 `false`（`unconfirmed` 伴随 `pending_cleanup: true` 与 `pending_resource_cleanup`）。后续 `prepare` / `not_needed` 拒绝不会清除受损态且 `retryable: false`。核对 `last_config_apply` 与 `config_retryable_now`，修复配置后执行一次完整成功的 `config.apply` 或确认全量回滚即可清除；持续无法恢复时重启内核。 |
| **`health` 降级但 `forwarding_ready` 仍为 `true` / `false`** | 检查 `degraded_reasons`、`metadata_budget`、`inbound_listeners`（含 `state`/`last_failure`/`recovery`）、`isolated_components`、`isolated_inbounds`、`missing_inbounds` 与 `cleanup_waits`（代理运行时输出，裸引擎省略 `forwarding_ready`）。仅局部隔离或独立异步 `pending_cleanup` 只拉低 `healthy`，不单独拉低 `forwarding_ready`；预算耗尽、任一入站 `capacity_waiting`、全部入站不可用或存在活跃回滚受损态时 `forwarding_ready: false`。 |
| **`feature_disabled`** | 执行 `zero build-info --json` 核对编译特性；反向 WSS 维护命令报此错需确认启动时传入 `--maintenance-dir`。 |

## `diagnostics.trace_route` 调用示例

```bash
curl -sS -X POST http://127.0.0.1:9090/api/v1/commands \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "method": "diagnostics.trace_route",
    "params": {
      "target": "api.example.com",
      "port": 443,
      "protocol": "tcp",
      "inbound_tag": "mixed-in"
    }
  }'
```

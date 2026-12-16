# 排障与校验错误

## 常见 `zero validate` 拒绝项

配置反序列化启用 `#[serde(deny_unknown_fields)]`：

1. **`dns` / `tun` / `log` / `network` / `udp` 写在顶层**：必须放在 `runtime` 内；仅 `hosts` 与 `endpoints` 在顶层。
2. **缺少 `route.final` 或 `schema_version != 1`**：`route.final` 为必填，`schema_version` 仅接受 `1`。
3. **Tailscale 端点写了 `listen`，或 `doq` DNS 配了 `detour`**：Tailscale 仅支持 `protocol.udp_port`；`doq` 禁止 `detour`。
4. **非 `direct` 出站使用非默认 `dial`**：`interface` / `source_ip` / `routing_mark` 仅允许在 `direct` 出站配置。
5. **入站 mTLS 缺少 `client_ca_paths`**：启用 `require_client_cert`、`client_crl_paths` 或客户端身份白名单时必填。
6. **控制面请求含 `expected_config_revision` / `expected_intent_revision`**：v2 已移除，改用 `expected_core_instance_id`。

## 运行期排障

| 现象 | 排查项 |
| --- | --- |
| **端口占用启动失败** | 检查 `inbounds[].listen` 与 `api.control.listen` 冲突。 |
| **路由命中不符合预期** | 调用 `diagnostics.trace_route`（传 `target`、`port`、`sni`、`source_mac`、`process_uid`、`resolved_ips`）核对 `effective_mode`、`route_action` 与 `matched_rule`。 |
| **DNS 解析异常** | 调用 `diagnostics.dns_lookup`，检查 `selection_source`、`matched_dispatch_index`、`selected_server`、`fallback_used` 与 `attempts[]`。 |
| **TUN 回环或断联** | 检查 `exclude_cidrs`；执行 `zero tun recover`；Windows 确认管理员权限及同目录存在 `wintun.dll`。 |
| **CLI 连不上运行内核** | 核对 `--socket` 是否匹配启动时的 `--control-socket` 及 Socket 权限。 |
| **反向控制链路断开** | 查询 `health` 中的 `control_link`（`phase`、`last_error`、`next_backoff_ms`）；非回环明文 `ws://`/`grpc://` 需设 `allow_insecure: true`。 |
| **`feature_disabled`** | 执行 `zero build-info` 核对编译特性。 |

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

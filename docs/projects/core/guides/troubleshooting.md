# 故障排查与常见配置错误

这一页按“先看配置校验 → 再看运行态诊断”的思路，帮你快速解决 Zero Core 的启动失败、规则未命中和 DNS 异常问题。

## 常见配置校验失败示例（`zero validate`）

Zero Core 的配置模型严格启用了 **`deny_unknown_fields`**（未知字段直接报错），下面是最常见的踩坑点：

### 1. 把 `dns`、`tun` 或 `log` 写在了顶层

`dns`、`tun`、`log`、`network`、`udp` **必须放在 `runtime` 对象里面**；只有 `hosts` 和 `endpoints` 在顶层。

```json
{
  "schema_version": 1,
  "hosts": {
    "app.internal": "10.0.0.10"
  },
  "runtime": {
    "dns": {
      "servers": { "sys": { "type": "system" } },
      "default_server": "sys"
    },
    "log": { "level": "info" }
  },
  "route": { "final": { "type": "direct" } }
}
```

### 2. 缺少必填字段 `route.final` 或 `schema_version` 无效
- `schema_version` 目前只接受 `1`（缺省默认为 `1`），写成其他整数会直接拒绝。
- `route` 与 `route.final` 为必填项，最小合法值为 `{ "final": { "type": "direct" } }`。

### 3. 给 Tailscale 端点写了 `listen`，或给 DoQ DNS 配了 `detour`
- **Tailscale** 端点不接受 `listen` 字段，监听端口应通过 `protocol.udp_port` 设置（只有 WireGuard 端点接受 `listen`）。
- **DoQ** 类型的 DNS 服务器（`"type": "doq"`）当前不允许配置 `detour`。

### 4. 非 `direct` 出站配置了非默认 `dial`
- `outbounds[].dial`（如 `interface`、`source_ip`、`routing_mark`）目前仅允许在 `direct` 出站上使用非默认值。

### 5. 入站 mTLS 配置缺失 `client_ca_paths`
- 开启 `require_client_cert`、`client_crl_paths` 或客户端身份白名单时，必须提供至少一个 `client_ca_paths`。

### 6. 控制面请求携带已移除的 `config_revision`
- `zero.api.v2` 已移除 `config_revision`、`expected_config_revision`、`intent_revision`、`expected_intent_revision`，继续传这些字段会触发 `invalid_argument`。跨重启保护请改用 `expected_core_instance_id`。

## 按现象排查运行期问题

| 现象 | 排查步骤 |
| --- | --- |
| **启动时报地址已被占用** | 检查 `inbounds[].listen` 或 `api.control.listen` 端口是否被其他进程占用，换端口后重试。 |
| **能连上代理，但命中了错误的出站** | 使用控制面 `diagnostics.trace_route` 命令，带上完整上下文（`target`、`port`、`sni`、`source_mac`、`process_uid`、`resolved_ips`）精确查看命中的规则索引与生效模式。 |
| **域名解析不对或走了错误的上游 DNS** | 调用 `diagnostics.dns_lookup`，响应中的 `selection_source`、`matched_dispatch_index`、`selected_server`、`fallback_used` 与逐次 `attempts` 会清晰还原解析链路。 |
| **开启 TUN 后部分流量断联或回环** | 1. 确认未遗漏 `exclude_cidrs` 绕过本地局域网/服务端出口；<br>2. 执行 `zero tun recover` 审计并修复路由表；<br>3. Windows 确认 `wintun.dll` 与 `zero.exe` 在同目录且具备管理员权限。 |
| **本地 CLI 连不上运行中的内核** | 确认启动时是否用了 `--control-socket`，若是则在 CLI 加 `--socket <路径>`；检查进程是否仍在运行以及 Socket 文件权限。 |
| **反向控制链路连不上面板** | 1. 调用 `health` 查询检查 `control_link.phase`、`last_error` 与 `next_backoff_ms`；<br>2. 非回环地址使用明文 `ws://` / `grpc://` 必须显式设 `allow_insecure: true`；<br>3. 核对 `api_key` / `source_id` 与 TLS 证书路径。 |
| **报 `feature_disabled`** | 运行 `zero build-info` 检查该协议或控制面特性是否已编译进当前二进制。 |

## 使用 `diagnostics.trace_route` 快速定位分流

通过 HTTP API（启用 `api.control` 后）直接模拟一次路由判定：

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

返回结果会直接告诉你 `effective_mode`、`route_mode`、`route_action` 以及命中的 `matched_rule`，省去盲猜配置的时间。

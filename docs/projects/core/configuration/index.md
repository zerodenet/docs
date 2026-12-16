# 配置结构

`RuntimeConfig` 为单一 JSON 对象，严格拒绝未知字段（`deny_unknown_fields`）。

## 顶层字段

```text
config.json
├── schema_version     u32 (默认 1，仅支持 1)
├── mode               rule (默认) | direct | global
├── hosts              顶层静态域名映射（优先级高于 runtime.dns.hosts / Fake-IP / DNS）
├── endpoints[]        双向 L3 端点：wireguard | tailscale
├── inbounds[]         入站监听（17 种协议）
├── outbounds[]        出站节点（17 种协议）
├── outbound_groups[]  策略组：selector | url_test | fallback | load_balance | relay
├── route              (必填) bypass / rule_sets / rules / auto_outbounds / final / url_rewrite
├── runtime            dns / tun / log / network / udp / device_load / 资源预算
└── api                control / event_sinks / hooks / outbox / dead_letter / dispatcher / maintenance
```

## 最小完整示例

```json
{
  "schema_version": 1,
  "mode": { "type": "rule" },
  "hosts": {
    "nas.local": "192.168.1.20",
    "*.corp.internal": ["10.10.0.5", "fd00:10::5"]
  },
  "inbounds": [
    {
      "tag": "mixed-in",
      "listen": { "address": "127.0.0.1", "port": 7890 },
      "protocol": { "type": "mixed" },
      "sniff": true,
      "sniff_override_destination": true
    }
  ],
  "outbounds": [
    {
      "tag": "direct",
      "protocol": { "type": "direct" }
    },
    {
      "tag": "hk-01",
      "protocol": {
        "type": "shadowsocks",
        "server": "hk.example.com",
        "port": 8388,
        "method": "2022-blake3-aes-128-gcm",
        "password": "BASE64_16_BYTE_KEY_HERE"
      }
    }
  ],
  "outbound_groups": [
    {
      "tag": "proxy",
      "type": "selector",
      "outbounds": ["hk-01"],
      "default": "hk-01"
    }
  ],
  "route": {
    "bypass": [
      { "type": "ip_is_private", "value": true }
    ],
    "rules": [
      {
        "condition": { "type": "domain", "values": ["example.com"] },
        "action": { "type": "route", "outbound": "proxy" }
      }
    ],
    "final": { "type": "direct" }
  },
  "runtime": {
    "log": { "level": "info" },
    "dns": {
      "servers": {
        "local": { "type": "udp", "host": "223.5.5.5", "port": 53 },
        "remote": { "type": "doh", "host": "1.1.1.1", "path": "/dns-query", "detour": "proxy" }
      },
      "default_server": "local"
    }
  }
}
```

## 核心块字段速查

- **`mode`**：`{"type": "rule"}` | `{"type": "direct"}` | `{"type": "global", "outbound": "<tag>"}`。
- **`inbounds[]`**：`tag`, `listen: { address, port }`, `protocol`, `udp: { enabled: true }`, `idle_timeout_secs` (300), `sniff` (false), `sniff_override_destination` (true)。
- **`outbounds[]`**：`tag`, `protocol`, `udp: { enabled: true }`, `dial: { address_family, interface, source_ip, routing_mark }`（非默认 `dial` 仅限 `direct`）。
- **`endpoints[]`**：`tag`, `enabled`, `directions: { inbound (false), outbound (true) }`, `protocol`；WireGuard 支持可选 `listen`（`inbound: true` 时必填），Tailscale 禁止 `listen` 并使用 `protocol.udp_port`。
- **`runtime`**：
  - `dns` / `tun`：见 [TUN、DNS 与 Hosts](./tun-dns-hosts)。
  - `log`：`level` (`"info"`), `files: [{ path, level?, max_bytes (10MiB), max_files (5) }]`, `rate_limit: { max_per_second }`。
  - `network`：`mtu` (1500), `happy_eyeballs_delay_ms` (250，`0` 禁用), `udp_receive_queue`。
  - `udp`：`enabled` (true), `udp_upstream_idle_timeout_seconds` (30)。
  - 其他：`device_load_sample_interval_seconds` (30，`0` 禁用)、`latency_test_url`、`principal_quota_state_path`、`event_log_capacity`。

::: details 可选资源预算上限（`runtime`）
默认已设安全上限，按需覆盖：`native_stream_max_originals` (256)、`native_mux_max_carriers` (4)、`packet_route_max_routes` (4096)、`udp_direct_max_sockets` (64)、`event_log_stats_max_bytes` (8 MiB)、`event_subscriber_stats_max_bytes` (1 MiB)、`control_pipe_max_workspace_bytes` (2 MiB)、`event_network_max_tasks` (1024)、`event_network_max_originals` (256)、`event_network_max_lookups` (256)。
:::

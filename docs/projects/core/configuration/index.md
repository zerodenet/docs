# 配置结构与核心字段

Zero Core 采用单一声明式 JSON 配置文件（`RuntimeConfig`），严格校验字段名（`deny_unknown_fields`）。读懂这一页的顶层骨架，你就掌握了 Zero Core 配置的全局地图。

## 顶层结构一览

```text
config.json
├── schema_version     (必填/默认 1)  配置格式版本
├── mode               (可选)         运行模式：rule（默认） / direct / global
├── hosts              (可选)         顶层静态域名映射（优先级最高）
├── endpoints[]        (可选)         双向 L3 端点：wireguard / tailscale
├── inbounds[]         (可选)         入站监听列表（17 种协议）
├── outbounds[]        (可选)         出站节点列表（17 种协议）
├── outbound_groups[]  (可选)         策略组：selector / url_test / fallback / load_balance / relay
├── route              (必填)         分流规则、规则集、bypass 与 final 默认出口
├── runtime            (可选)         dns / tun / log / network / udp / 资源预算
└── api                (可选)         控制面、反向控制链路、事件投递、Hook 与 maintenance
```

## 完整常用配置示例

下面是一份可直接通过 `zero validate` 的典型客户端/网关配置，包含混合入站、远程出站、测速策略组、静态 Hosts、DNS 与分流规则：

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

## 核心顶层块说明

### 1. `mode`（运行模式）
- `{"type": "rule"}`（默认）：按 `route` 规则分流。
- `{"type": "direct"}`：全部直连。
- `{"type": "global", "outbound": "proxy"}`：除 `route.bypass` 外，全部走指定 `outbound`。

### 2. `inbounds[]`（入站通用字段）
每条入站记录包含：
- `tag`（唯一标识）、`listen: { address, port }`、`protocol: { type, ... }`；
- `udp: { enabled: true }`（默认开启 UDP）；
- `idle_timeout_secs`（空闲超时，默认 `300`）；
- `sniff`（首包协议/SNI 嗅探，默认 `false`）、`sniff_override_destination`（嗅探结果覆盖目标域名，默认 `true`）。

### 3. `outbounds[]`（出站通用字段）
- `tag`、`protocol: { type, ... }`、`udp: { enabled: true }`；
- `dial`（目前非默认值仅限 `direct` 出站）：`address_family`（`auto` / `only_ipv4` / `only_ipv6`）、`interface`、`source_ip`、`routing_mark`。

### 4. `endpoints[]`（双向 L3 端点）
用于定义 `wireguard` 与 `tailscale` 双向三层资源，详细配置见 [协议支持与配置示例](../protocols/#wireguard-与-tailscale-端点)：
- `tag`、`enabled`、`directions: { inbound, outbound }`（默认 `inbound: false, outbound: true`）、`protocol`；
- WireGuard 支持可选 `listen: { address, port }`（开启 `inbound: true` 时必填）；Tailscale 不允许 `listen`，改为配置 `protocol.udp_port`。

### 5. `runtime`（运行时子系统）
- `runtime.dns` 与 `runtime.tun`：详见 [TUN、DNS、Fake-IP 与 Hosts](./tun-dns-hosts)。
- `runtime.log`：
  - `level`（默认 `"info"`）；
  - `files`: `[{ path, level?, max_bytes (默认 10MiB), max_files (默认 5) }]`；
  - `rate_limit`: `{ max_per_second }`。
- `runtime.network`：`mtu`（默认 `1500`）、`happy_eyeballs_delay_ms`（默认 `250`，设 `0` 禁用并发竞速）、`udp_receive_queue`。
- `runtime.udp`：`enabled`（默认 `true`）、`udp_upstream_idle_timeout_seconds`（默认 `30`）。
- `runtime.device_load_sample_interval_seconds`：设备负载采样间隔（默认 `30` 秒，设 `0` 禁用）。
- `runtime.latency_test_url`：全局默认节点测速 URL。
- `runtime.principal_quota_state_path`：多用户配额持久化路径。

::: details 进阶：资源与内存预算限制（可选）
`runtime` 还支持一系列可选的内存/队列上限字段（默认均已内置安全上限），例如：`native_stream_max_originals`（默认 256）、`native_mux_max_carriers`（默认 4）、`packet_route_max_routes`（默认 4096）、`udp_direct_max_sockets`（默认 64）、`event_log_stats_max_bytes`（8 MiB）、`control_pipe_max_workspace_bytes`（2 MiB）。除非有大规模网关调优需求，一般保持默认即可。
:::

### 6. `api`（控制面与运维交接）
控制面监听（HTTP / gRPC）、反向控制链路（`api.control.connect`）、事件 Sink（Webhook / JSONL）、IPC Flow Hook 与免 SSH 维护交接（`api.maintenance`）均在此配置，详见 [控制面总览与安全模型](../control-plane/)。

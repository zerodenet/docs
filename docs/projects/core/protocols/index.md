# 协议支持与配置示例

Zero Core 内置 **17 种入站协议**、**17 种出站协议**以及 **2 种原生 L3 双向端点（WireGuard / Tailscale）**，支持多传输层、REALITY、入站 mTLS + X.509 CRL 热重载与每用户配额/限速策略。

## 协议能力总览矩阵

| 协议 (`type`) | 入站 | 出站 | 双向端点 | 传输与核心特性 |
| --- | :---: | :---: | :---: | --- |
| `vless` | ✅ | ✅ | — | TCP/UDP(XUDP)、MUX、Vision (`flow`)、Encryption、Fallbacks、Reverse (`vless_reverse`)；传输支持 TCP/TLS/REALITY/WS/gRPC/H2/HTTPUpgrade/XHTTP(SplitHTTP)/mKCP/QUIC/Hysteria/FinalMask |
| `shadowsocks` | ✅ | ✅ | — | TCP/UDP、AEAD & Shadowsocks 2022 (`identity_password` SIP023)、SIP003/SIP003U、重放保护 |
| `trojan` | ✅ | ✅ | — | TCP/UDP、Mux.Cool；传输支持 TLS / WS / gRPC |
| `vmess` | ✅ | ✅ | — | TCP/UDP、Mux.Cool；默认 `aes-128-gcm`；传输支持 TLS / WS / gRPC |
| `hysteria2` | ✅ | ✅ | — | QUIC (HTTP/3 + Salamander 混淆)、TCP/UDP、伪装 (`masquerade`)、带宽提示 |
| `anytls` | ✅ | ✅ | — | TCP/UDP(UoT v2)、MUX、TLS、自定义 `padding_scheme`、空闲会话池 |
| `tuic` | ✅ | ✅ | — | TUIC v5 over QUIC、TCP/UDP (`native`/`quic`)、0-RTT、拥塞控制 |
| `masque` | ✅ | ✅ | — | RFC 9298/9484 QUIC HTTP/3、CONNECT-UDP & CONNECT-IP |
| `shadowtls` | ✅ | ✅ | — | ShadowTLS v3 TCP over TLS、多用户与按 SNI 握手转发 |
| `mieru` | ✅ | ✅ | — | TCP/UDP 承载、MUX、v3.33 兼容 |
| `wireguard` | ✅ | ✅ | ✅ | 原生 Noise 引擎（`ring` ASM）、前缀树 LPM 路由、多 Peer、`outer_udp_proxy`、网络切换原地重绑 |
| `tailscale` | — | ✅ | ✅ | ts2021 控制面（官方 & Headscale）、DERP v2 容灾、Netcheck、NAT 穿透/端口映射、Exit Node、子网路由、MagicDNS、入站 ICMP 转发 |
| `socks5` / `http` / `mixed` | ✅ | ✅ (`socks5`/`http`) | — | 本地与远程代理入口/出口，支持首包嗅探与 HTTP CONNECT 自定义 Header/TLS |
| `direct` / `block` | ✅ (`direct`) | ✅ | — | 直连/阻断；`direct` 出站支持绑定网卡/源 IP/Routing Mark |
| `tproxy` / `redirect` | ✅ | — | — | Linux 透明代理入站（`tproxy` 支持 `tcp`/`udp`/`both`） |

## 常用协议配置示例

### VLESS + REALITY（出站）

```json
{
  "tag": "vless-reality",
  "protocol": {
    "type": "vless",
    "server": "edge.example.com",
    "port": 443,
    "uuid": "00000000-0000-0000-0000-000000000000",
    "flow": "xtls-rprx-vision",
    "reality": {
      "server_name": "www.example.com",
      "public_key": "REALITY_PUBLIC_KEY",
      "short_id": "0123456789abcdef",
      "client_fingerprint": "chrome"
    }
  }
}
```

### Hysteria2（出站）

```json
{
  "tag": "hy2-out",
  "protocol": {
    "type": "hysteria2",
    "server": "hy2.example.com",
    "port": 443,
    "password": "STRONG_PASSWORD",
    "tls": { "server_name": "hy2.example.com" },
    "up_bps": 100000000,
    "down_bps": 500000000
  }
}
```

### AnyTLS / TUIC v5 / ShadowTLS v3（出站片段）

::: code-group
```json [AnyTLS]
{
  "tag": "anytls-out",
  "protocol": {
    "type": "anytls",
    "server": "any.example.com",
    "port": 443,
    "password": "STRONG_PASSWORD",
    "tls": { "server_name": "any.example.com" }
  }
}
```

```json [TUIC v5]
{
  "tag": "tuic-out",
  "protocol": {
    "type": "tuic",
    "server": "tuic.example.com",
    "port": 443,
    "uuid": "00000000-0000-0000-0000-000000000000",
    "password": "STRONG_PASSWORD",
    "udp_relay_mode": "native",
    "zero_rtt_handshake": true,
    "tls": { "server_name": "tuic.example.com" }
  }
}
```

```json [ShadowTLS v3]
{
  "tag": "stls-out",
  "protocol": {
    "type": "shadowtls",
    "server": "stls.example.com",
    "port": 443,
    "version": 3,
    "password": "STRONG_PASSWORD",
    "sni": "www.example.com",
    "strict_mode": true,
    "client_fingerprint": "chrome"
  }
}
```
:::

## WireGuard 与 Tailscale 端点 {#wireguard-与-tailscale-端点}

在 v0.0.3 中，推荐使用顶层 `endpoints[]` 定义 WireGuard 和 Tailscale，同时管理入站与出站方向：

::: code-group
```json [Tailscale 端点]
{
  "endpoints": [
    {
      "tag": "ts0",
      "enabled": true,
      "directions": { "inbound": true, "outbound": true },
      "protocol": {
        "type": "tailscale",
        "control_url": "https://controlplane.tailscale.com",
        "auth_key": "tskey-auth-REPLACE_ME",
        "accept_routes": true,
        "accept_dns": true,
        "mtu": 1280,
        "udp_port": 0
      }
    }
  ]
}
```

```json [WireGuard 端点]
{
  "endpoints": [
    {
      "tag": "wg0",
      "enabled": true,
      "directions": { "inbound": true, "outbound": true },
      "listen": { "address": "0.0.0.0", "port": 51820 },
      "protocol": {
        "type": "wireguard",
        "private_key": "BASE64_PRIVATE_KEY",
        "local_addresses": ["10.200.0.1/24"],
        "mtu": 1420,
        "peers": [
          {
            "public_key": "BASE64_PEER_PUBLIC_KEY",
            "endpoint": "203.0.113.10:51820",
            "allowed_ips": ["10.200.0.2/32"],
            "persistent_keepalive_secs": 25
          }
        ]
      }
    }
  ]
}
```
:::

::: info Tailscale 端点与 `listen` 的区别
Tailscale 端点使用 `protocol.udp_port` 指定本地 UDP 端口（`0` 表示自动分配），**不要**在 Tailscale 端点上写 `listen` 字段；只有 WireGuard 端点在启用 `directions.inbound: true` 时使用 `listen`。
:::

## 入站 TLS、mTLS 与 X.509 CRL 热重载（v0.0.3）

Zero Core 支持 `auto`（默认）、`rustls` 和 `openssl` 三种 TLS 后端，客户端支持 `client_fingerprint`（`chrome`/`firefox`/`safari`/`ios`/`edge`/`randomized`）、`pinned_peer_cert_sha256` 与 ECH（`ech_config_list`）。

服务端入站 TLS（`tls.options`）支持完整的零信任 **mTLS + CRL 热刷新**：

- `client_ca_paths`：受信任客户端 CA PEM 路径列表；
- `client_crl_paths`：X.509 PEM 证书吊销列表（CRL）路径；
- `require_client_cert`：是否强制要求客户端证书；
- `allowed_spiffe_trust_domains` / `allowed_client_sans`：按 SPIFFE 信任域或 SAN 过滤客户端身份（配合路由规则中的 `principal` / `spiffe_trust_domain` 实现零信任细粒度分流）；
- `reload_interval_secs`：热重载周期（设为 `0` 且未开启 `one_time_loading` 时默认 **3600 秒**），定时原子刷新服务端证书、OCSP、客户端 CA 与 CRL，读取失败时保留旧配置且不断开监听。

## 每用户主体策略（Principal Policies）

`vless`、`vmess`、`trojan`、`shadowsocks`、`hysteria2`、`anytls`、`tuic`、`masque` 与 `shadowtls` 的入站 `users[]` 均支持以下运维字段（常用于 ZBoard 等控制面下发）：

- `principal_key`：用户主体唯一标识（与流量事件、配额、吊销命令对应）；
- `up_bps` / `down_bps`：单用户上下行限速（bps）；
- `device_limit`：并发设备数限制；
- `quota_remaining_bytes`：剩余流量额度；
- `policy_revision`：策略版本号。

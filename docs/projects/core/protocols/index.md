# 协议与 TLS/mTLS

支持 17 种入站协议、17 种出站协议与 2 种原生双向 L3 端点（`wireguard`、`tailscale`）。

## 协议能力矩阵

| `type` | 入站 | 出站 | 端点 | 传输与特性 |
| --- | :---: | :---: | :---: | --- |
| `vless` | ✅ | ✅ | — | TCP/UDP(XUDP)、MUX、Vision (`flow`)、Encryption、Fallbacks、`vless_reverse`；传输：TCP/TLS/REALITY/WS/gRPC/H2/HTTPUpgrade/XHTTP(`split_http`)/mKCP/QUIC/Hysteria/FinalMask |
| `shadowsocks` | ✅ | ✅ | — | TCP/UDP、AEAD & SS-2022 (`identity_password`)、SIP003/SIP003U、重放保护 |
| `trojan` | ✅ | ✅ | — | TCP/UDP、Mux.Cool；TLS / WS / gRPC |
| `vmess` | ✅ | ✅ | — | TCP/UDP、Mux.Cool；默认 `aes-128-gcm`；TLS / WS / gRPC |
| `hysteria2` | ✅ | ✅ | — | QUIC (HTTP/3 + Salamander)、TCP/UDP、`masquerade`、`up_bps`/`down_bps` |
| `anytls` | ✅ | ✅ | — | TCP/UDP(UoT v2)、MUX、TLS、`padding_scheme`、空闲会话池 |
| `tuic` | ✅ | ✅ | — | TUIC v5 over QUIC、TCP/UDP (`native`/`quic`)、0-RTT、拥塞控制 |
| `masque` | ✅ | ✅ | — | RFC 9298/9484 QUIC HTTP/3、CONNECT-UDP & CONNECT-IP |
| `shadowtls` | ✅ | ✅ | — | ShadowTLS v3 TCP over TLS、多用户与按 SNI 握手转发 |
| `mieru` | ✅ | ✅ | — | TCP/UDP 承载、MUX（v3.33 兼容） |
| `wireguard` | ✅ | ✅ | ✅ | 原生 Noise 引擎（`ring` ASM）、前缀树 LPM 路由、多 Peer、3 字节非零 `reserved` 头、每 Peer 退避（10s–60s）与认证恢复、`outer_udp_proxy`、原地重绑 |
| `tailscale` | — | ✅ | ✅ | ts2021 控制面（Tailscale / Headscale）、DERP v2 容灾、Netcheck、`enable_portmap`（默认 `true`，退出自动释放 UPnP/PCP/NAT-PMP 租约）、Exit Node、子网路由、MagicDNS、入站 ICMP、TUN 下 fail-closed 物理出口选择 |
| `socks5` / `http` / `mixed` | ✅ | ✅ (`socks5`/`http`) | — | 首包嗅探、HTTP CONNECT 自定义 Header 与 TLS |
| `direct` / `block` | ✅ (`direct`) | ✅ | — | `direct` 出站支持 `dial` 绑定网卡 / 源 IP / Routing Mark |
| `tproxy` / `redirect` | ✅ | — | — | Linux 透明代理（`tproxy` 支持 `tcp`/`udp`/`both`） |

## 常用协议配置片段

::: code-group
```json [VLESS + REALITY]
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

```json [Hysteria2]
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

- **WireGuard**：启用 `directions.inbound: true` 时必填 `listen`。支持非零 3 字节 `reserved` 头字段（如 Cloudflare WARP）；多 Peer 共享端点在所有失败 Peer 完成认证握手恢复前保持 `Degraded`。
- **Tailscale**：使用 `protocol.udp_port`（`0` 自动分配），禁止配置 `listen`；`enable_portmap` 默认 `true`；状态文件拒绝符号链接/重解析点且限制 ≤ 64 KiB。

::: code-group
```json [Tailscale]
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
        "enable_portmap": true,
        "mtu": 1280,
        "udp_port": 0
      }
    }
  ]
}
```

```json [WireGuard]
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
            "reserved": [1, 2, 3],
            "persistent_keepalive_secs": 25
          }
        ]
      }
    }
  ]
}
```
:::

## 入站 TLS、mTLS 与 CRL 热重载

- **后端**：`options.backend` 支持 `auto`（默认）、`rustls`、`openssl`。客户端支持 `client_fingerprint`、`pinned_peer_cert_sha256`、`ech_config_list`。
- **入站 mTLS / CRL（`tls.options`）**：
  - `client_ca_paths`、`client_crl_paths`（X.509 PEM CRL）、`require_client_cert`、`allowed_spiffe_trust_domains`、`allowed_client_sans`；
  - `reload_interval_secs`：热重载周期（`0` 且非 `one_time_loading` 时默认 `3600` 秒），原子刷新证书、OCSP、客户端 CA 与 CRL，读取失败保留旧存储且不断开监听。

## 每用户主体策略（`users[]`）

`vless`、`vmess`、`trojan`、`shadowsocks`、`hysteria2`、`anytls`、`tuic`、`masque`、`shadowtls` 入站 `users[]` 支持：`principal_key`、`up_bps`、`down_bps`、`device_limit`、`quota_remaining_bytes`、`policy_revision`。

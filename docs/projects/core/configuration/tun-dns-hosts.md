# TUN、DNS 与 Hosts

## 域名解析优先级

```text
  ① 顶层 hosts (覆盖同名 runtime.dns.hosts)
          │
          ▼
  ② Fake-IP 分配 / 反向映射 (answer.type = "fake_ip" 且未命中 exclude_domains)
          │
          ▼
  ③ runtime.dns.cache 本地缓存
          │
          ▼
  ④ runtime.dns.dispatch → 上游 DNS 服务器（含回退链）
```

## 1. 顶层静态 `hosts`

支持精确域名与前导通配符（`*.corp.internal`），值为单 IP 字符串或 IP 数组：

```json
{
  "hosts": {
    "router.home": "192.168.1.1",
    "*.dev.internal": ["10.0.0.10", "fd00::10"]
  }
}
```

## 2. `runtime.dns`

### 服务器类型

| `type` | 字段 | 备注 |
| --- | --- | --- |
| `system` | — | 系统默认解析器 |
| `udp` | `host`, `port?` (53), `detour?` | 明文 UDP |
| `doh` | `host`, `port?`, `path?`, `bootstrap?`, `server_name?`, `detour?` | DNS over HTTPS |
| `dot` | `host`, `port?`, `bootstrap?`, `server_name?`, `detour?` | DNS over TLS |
| `doq` | `host`, `port?`, `bootstrap?`, `server_name?` | DNS over QUIC（不支持 `detour`） |

### 完整配置示例

```json
{
  "runtime": {
    "dns": {
      "servers": {
        "cn": { "type": "udp", "host": "223.5.5.5", "port": 53 },
        "remote": { "type": "doh", "host": "1.1.1.1", "path": "/dns-query", "detour": "proxy" }
      },
      "default_server": "remote",
      "dispatch": [
        { "condition": { "type": "rule_set", "tag": "cn-domains" }, "server": "cn" },
        { "condition": { "type": "domain", "values": ["ads.example.com"] }, "rcode": "nxdomain" }
      ],
      "answer": {
        "type": "fake_ip",
        "cidr": "198.18.0.0/15",
        "ttl_seconds": 86400,
        "exclude_domains": ["localhost", "ntp.aliyun.com"]
      },
      "policy": {
        "timeout_ms": 5000,
        "address_family": "prefer_ipv4",
        "direct_server": "cn",
        "node_server": "cn",
        "fallback_servers": ["cn"],
        "reject_address_cidrs": ["0.0.0.0/8", "127.0.0.0/8"]
      },
      "cache": { "max_entries": 256 },
      "reverse_mapping": { "max_entries": 1024, "max_domains_per_address": 8, "max_ttl_seconds": 300 }
    }
  }
}
```

`policy` 关键项：
- `address_family`：`prefer_ipv4`（默认）| `prefer_ipv6` | `ipv4_only` | `ipv6_only`
- `node_server` / `node_fallback_servers`：解析代理节点自身域名，防止启动死循环
- `direct_server` / `direct_fallback_servers`：直连域名解析
- `reject_address_cidrs`：拒绝落入污染网段的结果并触发回退
- `client_subnet`：可选 RFC 7871 ECS CIDR
- `dispatch[].rcode`：`"noerror"` | `"nxdomain"` | `"refused"`

## 3. `runtime.tun`

配置存在时启动即创建 TUN；省略时可用 `zero tun start` 动态拉起。Windows 需管理员权限及同目录 `wintun.dll`；Linux/macOS 需 `root` 或 `CAP_NET_ADMIN`。

```json
{
  "runtime": {
    "tun": {
      "tag": "tun",
      "addr": "10.66.0.1/30",
      "mask": "255.255.255.0",
      "mtu": 1500,
      "auto_route": true,
      "dual_stack": true,
      "strict_route": true,
      "dns_hijack": true,
      "sniff": true,
      "sniff_override_destination": true,
      "exclude_cidrs": ["192.168.0.0/16", "10.0.0.0/8"]
    }
  }
}
```

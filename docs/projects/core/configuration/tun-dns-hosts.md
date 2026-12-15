# TUN、DNS、Fake-IP 与 Hosts

这一页集中说明 Zero Core 的域名解析（静态 `hosts` + `runtime.dns` + Fake-IP）与系统层流量接管（`runtime.tun`）。

## 域名解析总优先级

```text
  ① 顶层静态 hosts (覆盖同名 runtime.dns.hosts)   ← 最先命中，不走缓存也不走 Fake-IP
              │ 未命中
              ▼
  ② Fake-IP 分配 / 反向映射（当 answer.type = "fake_ip" 且不在 exclude_domains）
              │ 未命中 / Real DNS 模式
              ▼
  ③ DNS 本地缓存 (runtime.dns.cache)
              │ 未命中
              ▼
  ④ DNS 分流 (runtime.dns.dispatch) → 上游 DNS 服务器（含失败回退链）
```

## 1. 顶层静态 `hosts`（v0.0.3 新增）

直接写在配置顶层，支持单 IP 字符串、多 IP 数组以及通配符子域（`*.corp.internal`）。若与旧版 `runtime.dns.hosts` 出现相同规范化域名，以顶层 `hosts` 为准。

```json
{
  "hosts": {
    "router.home": "192.168.1.1",
    "*.dev.internal": ["10.0.0.10", "fd00::10"]
  }
}
```

## 2. DNS 配置（`runtime.dns`）

### 支持的 DNS 服务器类型

| `type` | 常用字段 | 说明 |
| --- | --- | --- |
| `system` | 无 | 使用操作系统默认解析器 |
| `udp` | `host`, `port?` (默认 53), `detour?` | 明文 UDP DNS |
| `doh` | `host`, `port?`, `path?`, `bootstrap?`, `server_name?`, `detour?` | DNS over HTTPS |
| `dot` | `host`, `port?`, `bootstrap?`, `server_name?`, `detour?` | DNS over TLS |
| `doq` | `host`, `port?`, `bootstrap?`, `server_name?` | DNS over QUIC（**不支持 `detour`**） |

### 完整 DNS + Fake-IP 示例

```json
{
  "runtime": {
    "dns": {
      "servers": {
        "cn": { "type": "udp", "host": "223.5.5.5", "port": 53 },
        "remote": {
          "type": "doh",
          "host": "1.1.1.1",
          "path": "/dns-query",
          "detour": "proxy"
        }
      },
      "default_server": "remote",
      "dispatch": [
        {
          "condition": { "type": "rule_set", "tag": "cn-domains" },
          "server": "cn"
        },
        {
          "condition": { "type": "domain", "values": ["ads.example.com"] },
          "rcode": "nxdomain"
        }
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

### 关键策略字段说明（`runtime.dns.policy`）
- `address_family`：`prefer_ipv4`（默认）、`prefer_ipv6`、`ipv4_only`、`ipv6_only`。
- `node_server` / `node_fallback_servers`：专门解析**代理节点自身域名**的 DNS，避免启动代理前陷入“鸡生蛋”死循环。
- `direct_server` / `direct_fallback_servers`：直连流量的解析服务器。
- `reject_address_cidrs`：反污染过滤，拒绝落在指定污染网段的解析结果并触发回退。
- `client_subnet`：可选 RFC 7871 ECS（EDNS Client Subnet）CIDR，优化 CDN 就近解析。
- `dispatch[].rcode`：支持直接返回 `"noerror"`、`"nxdomain"` 或 `"refused"` 实现 DNS 层拦截。

## 3. TUN 流量接管（`runtime.tun`）

在配置中加入 `runtime.tun` 块即会在启动时声明式创建虚拟网卡；也可以省略该块，改用 `zero tun start` 按需动态拉起。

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

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `addr` | 必填 | TUN 网卡 IPv4 地址（支持 CIDR，如 `10.66.0.1/30`）；可配 `secondary_addr` 启用 IPv6 |
| `tag` | `"tun"` | 在路由 `inbound` 条件中引用的入站标签 |
| `auto_route` | `true` | 自动配置系统默认路由接管流量 |
| `dual_stack` | `true` | 同时接管 IPv4 与 IPv6 |
| `strict_route` | `true` | 严格路由防泄漏 |
| `dns_hijack` | `true` | 劫持进入 TUN 的 53 端口 DNS 查询并交给 `runtime.dns` |
| `include_cidrs` / `exclude_cidrs` | `[]` | 精确指定要接管或排除（绕过）的网段 |

::: warning 权限与平台要求
- **Windows**：需要管理员权限，且同目录需存在官方发布包附带的 `wintun.dll`。
- **Linux / macOS**：需要 `root` 或 `CAP_NET_ADMIN` 权限。若异常退出导致路由残留，可执行 `zero tun recover` 恢复。
:::

# 路由与规则集

## 评估顺序

```text
  ① route.bypass          ← 在 rule / global 模式之前生效的直连例外
          │
          ▼
  ② route.rules[]         ← 按数组顺序从上到下匹配
          │
          ▼
  ③ route.auto_outbounds  ← 出站/端点宣告网段的 LPM 最长前缀匹配
          │
          ▼
  ④ route.final           ← 必填兜底动作
```

## 动作与路由模式

每条 `route.rules[]` 为 `{ condition, action, mode? }`：
- **`action`**：`{"type": "direct"}` | `{"type": "reject"}` | `{"type": "route", "outbound": "<tag>"}`
- **`mode`**（及 `route.final_mode`）：`"auto"`（默认）| `"flow"` | `"packet"` | `"translate"`（TCP/UDP 走 Flow，ICMP Echo 走 Packet）

## 30 种匹配条件（`condition.type`）

### 域名、协议与规则集

| `type` | 字段 | 语义 |
| --- | --- | --- |
| `domain` | `values: [string]` | ASCII 大小写不敏感域名后缀（零分配） |
| `domain_exact` | `values: [string]` | 精确域名（不含子域，忽略末尾点） |
| `domain_keyword` | `values: [string]` | ASCII 大小写不敏感子串 |
| `domain_regex` | `values: [string]` | Rust 正则匹配域名 |
| `sni` | `values: [string]` | 嗅探 TLS/QUIC SNI 后缀 |
| `rule_set` | `tag: string` | 引用 `route.rule_sets` 条目 |
| `network` | `values: [string]` | `"tcp"` \| `"udp"` \| `"icmp"` |
| `protocol` | `values: [string]` | 嗅探应用协议（如 `"tls"`, `"http"`, `"quic"`） |

### IP、端口与 GeoIP / ASN

| `type` | 字段 | 语义 |
| --- | --- | --- |
| `ip` | `values: [CIDR]` | 目标 IP CIDR |
| `ip_version` | `values: [4 \| 6]` | 目标 IP 版本 |
| `ip_is_private` | `value: bool` (默认 `true`) | 目标为私有/回环/链路本地/CGNAT/ULA/Fake-IP/保留地址 |
| `geoip` | `values: [ISO]` | 目标 IP 国家代码（需 `route.geoip_database`） |
| `asn` | `values: [u32]` | 目标 IP ASN（需 `route.asn_database`） |
| `port` | `values: [u16 \| "a-b"]` | 目标端口或闭区间（`1..=65535`） |
| `source_ip` | `values: [CIDR]` | 源 IP CIDR |
| `source_ip_is_private` | `value: bool` (默认 `true`) | 源 IP 是否私有/保留 |
| `source_geoip` | `values: [ISO]` | 源 IP 国家代码（复用 `route.geoip_database`） |
| `source_port` | `values: [u16 \| "a-b"]` | 源端口或范围 |

### 入站、MAC、进程与零信任身份

| `type` | 字段 | 语义 |
| --- | --- | --- |
| `inbound` | `values: [string]` | 入站 `tag` 精确匹配 |
| `source_mac` | `values: [string]` | 客户端 MAC（支持 `:` / `-` 分隔，跨平台查邻居表） |
| `process_name` | `values: [string]` | 本机进程基名（大小写不敏感） |
| `process_path` | `values: [string]` | 标准化路径（精确、`dir/` 或 `dir/*` 子树） |
| `process_path_regex` | `values: [string]` | 可执行路径正则 |
| `process_uid` | `values: [u32]` | 本机进程属主 UID（Linux/macOS/Android） |
| `user` | `values: [string]` | 认证用户名精确匹配 |
| `principal` | `values: [string]` | 认证主体（无则回退 `user`；支持精确或段边界 `/*` 前缀） |
| `spiffe_trust_domain` | `values: [string]` | `spiffe://<trust-domain>/<workload>` 信任域 |

### 逻辑组合

- `{"type": "and", "items": [...]}`
- `{"type": "or", "items": [...]}`
- `{"type": "not", "item": {...}}`

## 规则集（`route.rule_sets[]`）与 URL 重写

`route.rule_sets` 由路由规则与 DNS `dispatch` 共享。字段：`tag`, `type` (`"file"` | `"url"`), `path`, `url?`, `update_interval_seconds` (默认 `86400`), `format`：

- `domain_list`：纯文本域名列表
- `cidr_list`：纯文本 CIDR 列表
- `zero_rule_ir`（别名 `zero_ir`）：Zero Rule IR v1 JSON
- `zrs`：ZRS 0.1 二进制索引（FST + mmap），格式与 Golden Vector 见 [规则格式规范](../reference/rule-formats)

```json
{
  "route": {
    "geoip_database": "/var/lib/zero/GeoLite2-Country.mmdb",
    "asn_database": "/var/lib/zero/GeoLite2-ASN.mmdb",
    "rule_sets": [
      {
        "tag": "cn-domains",
        "type": "url",
        "url": "https://panel.example.com/api/v1/rules/cn-domains",
        "path": "/var/lib/zero/rules/cn-domains.zrs",
        "format": "zrs",
        "update_interval_seconds": 86400
      }
    ],
    "rules": [
      {
        "condition": {
          "type": "and",
          "items": [
            { "type": "source_mac", "values": ["aa:bb:cc:dd:ee:ff"] },
            { "type": "ip_is_private", "value": false }
          ]
        },
        "action": { "type": "route", "outbound": "proxy" }
      },
      {
        "condition": { "type": "rule_set", "tag": "cn-domains" },
        "action": { "type": "direct" }
      }
    ],
    "url_rewrite": [
      {
        "from_regex": "^http://old\\.example\\.com/(.*)$",
        "to": "https://new.example.com/$1",
        "status_code": 302
      }
    ],
    "final": { "type": "route", "outbound": "proxy" }
  }
}
```

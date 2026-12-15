# 路由分流与规则集

Zero Core 的路由引擎支持零分配高性能匹配、30 种细粒度条件、多格式规则集以及 URL 重写，能够覆盖从个人翻墙分流到零信任企业内网接入的全部场景。

## 路由匹配顺序

当一条连接进入路由引擎时，按以下顺序逐级判定：

```text
  ① route.bypass          ← 直连例外（在 rule 与 global 模式之前先生效）
          │ 未命中
          ▼
  ② route.rules[]         ← 按数组顺序从上到下依次匹配
          │ 未命中
          ▼
  ③ route.auto_outbounds  ← 由出站/端点自动宣告的目标网段（LPM 最长前缀匹配）
          │ 未命中
          ▼
  ④ route.final           ← 最终兜底动作（必填）
```

## 动作（`action`）与路由模式（`mode`）

每条 `route.rules[]` 包含 `{ condition, action, mode? }`：

- **`action`**：
  - `{"type": "direct"}` — 直连
  - `{"type": "reject"}` — 拒绝
  - `{"type": "route", "outbound": "<出站或策略组或端点 tag>"}` — 路由到指定出口
- **`mode`**（以及 `route.final_mode`）：
  - `"auto"`（默认）：按协议和出站能力自动选择；
  - `"flow"` / `"packet"` / `"translate"`（TCP/UDP 走 Flow，ICMP Echo 走 Packet 适配器）。

## 全部 30 种匹配条件（`condition.type`）

### 域名、协议与规则集

| `type` | 字段 | 匹配说明 |
| --- | --- | --- |
| `domain` | `values: [string]` | 域名后缀匹配（ASCII 大小写不敏感，零分配），`example.com` 匹配自身和 `a.example.com` |
| `domain_exact` | `values: [string]` | 精确域名匹配（不匹配子域名，忽略末尾点） |
| `domain_keyword` | `values: [string]` | 域名子串匹配（ASCII 大小写不敏感） |
| `domain_regex` | `values: [string]` | Rust 正则表达式匹配目标域名 |
| `sni` | `values: [string]` | 嗅探到的 TLS / QUIC SNI 后缀匹配 |
| `rule_set` | `tag: string` | 引用 `route.rule_sets` 中的规则集 |
| `network` | `values: [string]` | 传输层协议：`"tcp"`、`"udp"`、`"icmp"` |
| `protocol` | `values: [string]` | 嗅探到的应用层协议，如 `"tls"`、`"http"`、`"quic"` |

### IP、端口与地理 / ASN

| `type` | 字段 | 匹配说明 |
| --- | --- | --- |
| `ip` | `values: [CIDR]` | 目标 IP（字面量或解析后）CIDR 匹配 |
| `ip_version` | `values: [4 \| 6]` | 目标 IP 版本（`4` 和/或 `6`） |
| `ip_is_private` | `value: bool`（默认 `true`） | 目标是否为私有/回环/链路本地/CGNAT/ULA/Fake-IP/保留地址 |
| `geoip` | `values: [ISO 代码]` | 目标 IP 国家代码（需配置 `route.geoip_database`，如 `GeoLite2-Country.mmdb`） |
| `asn` | `values: [u32]` | 目标 IP ASN 编号（需配置 `route.asn_database`，如 `GeoLite2-ASN.mmdb`） |
| `port` | `values: [u16 \| "start-end"]` | 目标端口或闭区间范围（`1..=65535`） |
| `source_ip` | `values: [CIDR]` | 客户端源 IP CIDR |
| `source_ip_is_private` | `value: bool`（默认 `true`） | 客户端源 IP 是否为私有/保留地址 |
| `source_geoip` | `values: [ISO 代码]` | 客户端源 IP 国家代码（复用 `route.geoip_database`） |
| `source_port` | `values: [u16 \| "start-end"]` | 客户端源端口或范围 |

### 入站、局域网设备、本机进程与零信任身份

| `type` | 字段 | 匹配说明 |
| --- | --- | --- |
| `inbound` | `values: [string]` | 精确匹配入站 `tag` |
| `source_mac` | `values: [string]` | 匹配客户端二层硬件 MAC 地址（支持 `aa:bb:cc:dd:ee:ff` 与 `AA-BB-CC-DD-EE-FF`，跨平台自动查询邻居表） |
| `process_name` | `values: [string]` | 本机进程文件名（大小写不敏感） |
| `process_path` | `values: [string]` | 标准化路径匹配（自动统一 `/` 路径，支持精确路径、`dir/` 与 `dir/*` 子树） |
| `process_path_regex` | `values: [string]` | 可执行文件路径正则匹配 |
| `process_uid` | `values: [u32]` | 本机进程属主 UID（Linux / macOS / Android） |
| `user` | `values: [string]` | 代理认证用户名精确匹配 |
| `principal` | `values: [string]` | 零信任认证主体身份（无 principal 时回退 `user`；支持精确匹配或段边界 `/*` 前缀匹配） |
| `spiffe_trust_domain` | `values: [string]` | 匹配 `spiffe://<trust-domain>/<workload>` 中的信任域（大小写不敏感） |

### 逻辑组合

| `type` | 字段 | 说明 |
| --- | --- | --- |
| `and` | `items: [condition]` | 所有子条件同时满足 |
| `or` | `items: [condition]` | 任一子条件满足 |
| `not` | `item: condition` | 对子条件取反 |

### 组合规则示例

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
      },
      {
        "condition": { "type": "spiffe_trust_domain", "values": ["corp.internal"] },
        "action": { "type": "route", "outbound": "corp-wg" }
      }
    ],
    "final": { "type": "route", "outbound": "proxy" }
  }
}
```

## 规则集格式（`route.rule_sets[]`）

`route.rule_sets` 定义的规则集同时可供**路由规则**和 **DNS `dispatch`** 复用。

| `format` | 说明 | 适用场景 |
| --- | --- | --- |
| `domain_list` | 纯文本域名列表 | 简易自定义域名清单 |
| `cidr_list` | 纯文本 CIDR 列表 | 简易 IP 网段清单 |
| `zero_rule_ir`（别名 `zero_ir`） | Zero Rule IR v1 JSON | 跨工具规则交换源格式 |
| `zrs` | Zero Rule Set v0.1 二进制（FST + mmap 惰性分页） | 超大规模规则集（最高支持 400 万条），低内存、零启动开销 |

完整规范与 Golden Vector 见 [规则格式规范（IR v1 / ZRS 0.1）](../reference/rule-formats)。

## URL 重写（`route.url_rewrite`）

可选配置 HTTP URL 重写或重定向（支持正则捕获组 `$1`、`$2` 与可选 `status_code`）：

```json
{
  "route": {
    "url_rewrite": [
      {
        "from_regex": "^http://old\\.example\\.com/(.*)$",
        "to": "https://new.example.com/$1",
        "status_code": 302
      }
    ],
    "final": { "type": "direct" }
  }
}
```

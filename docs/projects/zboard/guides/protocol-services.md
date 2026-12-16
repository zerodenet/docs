# 节点协议与证书

入口：**`节点 → 节点协议`**（统一 `protocol_endpoints` 模型，原 `/admin/network-entries` 自动重定向至此）。

## 服务形态与列表操作

- **`直接承载`**（`listener`）：落地节点直接监听。
- **`跳板转发` / `外部入口`**（`forward`）：关联已有落地服务，继承协议、认证与计费倍率，并独立计量 **`隧道今日` / `隧道累计`** 入口流量。
- **列表操作**：`按节点分组`、拖拽 **`调整展示顺序`**（修改订阅展示顺序，无需重发节点）、`批量发布` / `批量启用` / `批量停用`、行内改倍率、详情抽屉查发布记录及重置 **`流量统计周期`**。

## 支持协议

| 协议 | 要点 |
| --- | --- |
| **VLESS** | `TCP` / `WebSocket` / `gRPC` / `HTTP/2 (h2)` / `HTTPUpgrade` / `XHTTP (SplitHTTP)`；安全层 `none` / `TLS 证书`（支持 **mTLS + CRL**） / `Reality`（内置密钥生成与目标探测） |
| **VMess / Trojan / Shadowsocks** | 常规多传输与 AEAD / SS-2022 |
| **Hysteria 2** | QUIC 入站；至少存在 1 条有效订阅凭据时启动监听，最后一条过期时停止 |
| **AnyTLS / TUIC v5** | 原生入站支持 |
| **Mieru** | 需 `ZBOARD_ZERO_KERNEL_CONTRACT=native-local-mieru`；与 Hysteria 2 相同按有效凭据启停 |

::: info 入站 mTLS 约束
开启 `require_client_cert`、`client_crl_paths` 或 SPIFFE/SAN 白名单时，必须配置至少一个 `tls.client_ca_paths`。
:::

## 创建流程与节点确认机制

点击 **`创建协议服务`**（3 步向导：`节点与入口` → `服务参数` → `确认保存`；`关联落地服务（可选）` 留空为直接承载，选中已有服务为转发入口）。

发布时 ZBoard 冻结目标快照（`protocol_endpoint_targets`）并下发节点，**仅在目标节点回执匹配的配置 SHA-256 后**，该线路才进入公开订阅输出。

## 供应商、DNS 与证书

- **`节点 → 外部供应商`**：加密保存 DNS/证书商 API 凭据（支持插件扩展）。
- **`节点 → DNS 解析`**：管理节点与协议 A / AAAA / CNAME 记录，支持退网联动清理。
- **`节点 → 免费证书`**：ACME 自动签发续期，协议启用 TLS 时直接绑定并随配置下发刷新。

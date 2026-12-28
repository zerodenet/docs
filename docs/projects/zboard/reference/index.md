# 模块、交付与规则兼容

## 1. 核心模块边界

| 模块 | 职责 |
| --- | --- |
| **节点与控制面** | 服务器台账、单次 HTTPS 引导令牌（`zbt_`）、多内核驱动策略注册表（`KernelRuntimeDriver`，未注册驱动 fail-closed）、WSS 反向控制链路（`/api/zero/control/ws`，兼容 `zero.api.v1`/`v2`）、`maintenance.notify.v1` 维护与 `repair-confirm` 复检、面板发布源下载代理与 512 MiB 已校验制品缓存、独立 `管理连接` 与可选 SSH/跳板 |
| **观测与诊断** | 7 天设备负载、带用户/订阅/线路归因的流查询、证据门控的逐入站运行健康（覆盖 `listener` / `forward` / `port_forward`）、脱敏诊断与不触发重启的可选外部 TCP 探测 |
| **协议与转发** | 统一 `protocol_endpoints`（`listener`/`forward`）、`共享代理池`、独立计量 `端口转发`、节点路由策略（含影响预览）、ACME 证书与 DNS 记录 |
| **业务与订阅** | `权限组`、多组 `套餐 & SKU`、订单、钱包流水、订阅、订阅模板与 6 种内置渲染器 |
| **计量与对账** | Zero Event Spool、写时结算表（`metering_settlement_results`）、三档图表历史（24h/30d/365d）、冷页防重放压实、Fair Use |
| **插件宿主** | `.zbplugin` Ed25519 验签与公钥固定、单实例租约、沙箱页、`config_schema` 表单、加密配置、私有存储迁移、200 行脱敏日志 |

## 2. 节点配置编译与确认状态机

```text
  保存/发布协议
      │
      ▼
  冻结 protocol_endpoint_targets → 编译 Zero JSON 并计算 SHA-256
      │
      ▼
  经反向控制链路（或备用 SSH）推送至节点热加载
      │
      ▼
  节点回执匹配的配置 SHA-256 (node_credential_delivery_states / protocol_deployments)
      │
      ▼
  确认一致后进入公开订阅输出
```

- `Hysteria 2` 与 `Mieru` 无有效订阅凭据时自动停听，有有效凭据时自动拉起。
- 下发 `api.control.connect` 扩展字段与固定代理出口前自动执行内核能力探测。

## 3. 托管规则集客户端兼容矩阵

`交易 → 规则集` 以 Zero Rule IR v1 存储并由 `zrs-compiler` 编译 ZRS（`/api/v1/rules/:tag`）：

| 客户端 | 交付方式 | 说明 |
| --- | --- | --- |
| **Zero (`znet-sink`)** | 直接引用 `.zrs` URL | 完整支持 5 类匹配（`domain_exact`/`domain_suffix`/`domain_keyword`/`ipv4_cidr`/`ipv6_cidr`） |
| **Clash / Mihomo** | `rule-providers` / 内联规则 | 按 Clash 语法映射转换 |
| **sing-box** | sing-box 规则对象 / 规则集 | 映射域名与 CIDR |
| **Shadowrocket / Quantumult X / v2rayN** | 分享链接 / `server_remote` | 仅输出节点列表，分流由客户端侧控制 |

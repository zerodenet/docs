# 核心模块、交付与规则兼容参考

本页面向运维和二次开发/集成人员，简明说明 ZBoard 的核心模块职责、节点配置交付确认链路，以及托管规则集在不同客户端间的兼容规则。

## 1. 核心模块与职责边界

ZBoard 将面板能力拆分为清晰的模块边界，避免核心逻辑膨胀：

| 模块 | 职责说明 |
| --- | --- |
| **节点与控制面适配器** | 维护服务器台账、临时引导令牌（`zbt_`）、WebSocket 反向控制通道（`/api/zero/control/ws`，兼容 `zero.api.v1` & `v2`）、`maintenance.notify.v1` 维护作业与可选 SSH/跳板回退 |
| **协议与转发编译** | 管理统一的 `protocol_endpoints`（直接承载与跳板转发）、`共享代理池`、独立计量 `端口转发`、节点路由策略与 ACME 证书/DNS 记录 |
| **用户、交易与订阅** | 管理 `权限组`、多组 `套餐 & SKU`、`订单`、`钱包流水`、`订阅`、`订阅模板` 与 6 种内置客户端渲染器 |
| **计量与对账引擎** | 处理 Zero 事件文件缓冲（Event Spool）、写时结算表（`metering_settlement_results`）、三档图表历史（24h 分钟 / 30d 小时 / 365d UTC 日）、幂等防重放压实与 Fair Use 观测 |
| **插件宿主** | 管理 `.zbplugin` Ed25519 签名验证与公钥固定、单实例租约、沙箱界面、加密配置、`config_schema` 表单、私有数据迁移与 200 行脱敏日志 |

## 2. 节点配置编译与交付确认链路

在 ZBoard v0.0.3 中，协议变更并不是“写进数据库就立刻暴露给客户端”，而是严格遵循 **编译 → 发布 → 节点确认 → 进入订阅** 的状态机：

```text
  管理员保存/发布协议
          │
          ▼
  冻结 protocol_endpoint_targets 目标快照，编译完整 Zero JSON 配置并计算 SHA-256
          │
          ▼
  优先经由 WebSocket 反向控制链路（或备用 SSH）推送到目标节点并热加载
          │
          ▼
  节点校验生效后回执匹配的配置 SHA-256（更新 node_credential_delivery_states / protocol_deployments）
          │
          ▼
  确认一致后，该线路正式进入用户公开订阅输出
```

- **动态凭据启停**：对于 `Hysteria 2` 与 `Mieru`，若节点当前没有有效订阅凭据，编译出的监听会自动停止，有有效凭据时自动拉起。
- **扩展字段能力探测**：下发 `api.control.connect` 的扩展字段（如 `announce_health_on_connect`、`auto_subscribe_events`）前，ZBoard 会先对目标节点执行探测，确保不会破坏老版本 Zero 内核的 `deny_unknown_fields` 校验。

## 3. 托管规则集与多客户端兼容矩阵

ZBoard 的 **`交易 → 规则集`** 统一保存规范 **Zero Rule IR v1**（`source.json`），由内置 `zrs-compiler` 编译为 **ZRS** 产物并通过 `/api/v1/rules/:tag` 提供分发：

| 目标客户端 | 规则集交付方式 | 兼容要点 |
| --- | --- | --- |
| **Zero (`znet-sink`)** | 直接引用编译好的 `.zrs` 二进制规则集 URL | 完整支持 `domain_exact`、`domain_suffix`、`domain_keyword`、`ipv4_cidr`、`ipv6_cidr` 且零启动解析开销 |
| **Clash / Mihomo** | 生成对应 `rule-providers` / 内联规则映射 | 按 Clash 规则语法转换；不支持的 Zero 特有条件不会错误写入 |
| **sing-box** | 生成对应 sing-box 规则对象 / 规则集引用 | 自动映射域名与 CIDR 规则 |
| **Shadowrocket / Quantumult X / v2rayN** | 主要输出节点分享链接或 `server_remote` 列表 | 规则分流交由客户端本地配置或外部规则决定 |

# 订阅分发与流量对账

## 订阅管理

- **用户前台（`我的服务 → 连接设备`）**：`生成订阅链接`（`/api/v1/client/subscription/:token`）、`重置链接`、`停用链接`、自动续费、流量重置购买、退订退款测算及 **`查看线路运行情况`**；**`我的服务 → 流量记录`** 支持按套餐/SKU/ID 筛选单条或 `全部订阅`。
- **后台（`交易 → 订阅管理`）**：按 ID/邮箱/套餐、`订阅状态`（`有效`/`已到期`/`已取消`/`已结束`）、`配额状态`（`仍有余量`/`已经耗尽`）筛选；抽屉支持调额、凭据迁移、Fair Use 排查与退订。

## 6 种内置客户端订阅渲染器

| 格式 | 渲染内容 |
| --- | --- |
| **Zero (`znet-sink`)** | Zero JSON（含 `outbound_groups`、`mixed`、`dns.dispatch` 与 ZRS 规则集） |
| **Clash / Mihomo (`clash`)** | YAML（`proxies`、`proxy-groups`、`rule-providers`、`rules`） |
| **sing-box (`sing-box`)** | sing-box JSON |
| **Shadowrocket (`shadowrocket`)** | Base64 分享链接（VMess/VLESS/Trojan/SS/Hysteria2/AnyTLS/TUIC） |
| **Quantumult X (`quantumult-x`)** | `server_remote`（SS/VMess/Trojan） |
| **v2rayN (`v2rayn`)** | Base64 分享链接 |

## 订阅模板与托管规则集

- **`交易 → 订阅模板`**：按客户端定制分组、路由与筛选规则。
- **`交易 → 规则集`**：源文件以 **Zero Rule IR v1**（`source.json`）保存在 `ZBOARD_MANAGED_RULE_HOST_DIR`，内置 `zrs-compiler` 自动编译 ZRS 并经 `/api/v1/rules/:tag` 分发；非 Zero 客户端自动按兼容映射渲染。

## 分层流量保留与对账

- **结算与图表解耦**：写入时聚合至 `metering_settlement_results`（配额扣减与 **`节点 → 流量与对账 → 明细与对账`** 均以此为准）；幂等回执与流下界压实至 gzip 冷页（每页最多 512 项 / 256 KiB 未压缩）。
- **三档图表保留窗口**：
  - 分钟级：**24 小时**
  - 小时级：**30 天**
  - 天级（UTC）：**365 天**
  - 超窗迟到上报仍正常扣减配额与结算，不重建已过期图表分桶（`history_resolution=expired`）。
- **Fair Use 观测（`用户 → Fair Use 观测`）**：监控并处置触发套餐公平使用阈值的订阅。

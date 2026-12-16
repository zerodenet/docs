<span id="实现与文档进度"></span>
<span id="版本与使用限制"></span>

# 版本与兼容

本站内容已同步至各仓库 `develop`（`v0.0.3-dev`），同时覆盖正式版通用操作。

<span id="版本术语"></span>
<span id="核对基线"></span>

## 官方发布页与渠道

- 发布页：[ZNet Sink](https://github.com/zerodenet/znet-sink/releases) · [Zero Core](https://github.com/zerodenet/core/releases) · [ZBoard](https://github.com/zerodenet/zboard/releases) · [Connect](https://github.com/zerodenet/connect/releases) · [插件市场](https://plugins.zerodenet.org)
- 渠道：**正式版（Stable）** 用于生产/日常；**候选版（RC）** 用于发布前验证；**开发版（Dev / Nightly）** 含最新实验变更，升级前需备份。

## v0.0.3 主要变更

### Zero Core
- **控制面 v2**：`zero.api.v2` / `zero.event.v2`，移除 `config_revision` / `intent_revision`，所有响应顶层返回 `version`；新增 `diagnostics.trace_route` 全上下文、`diagnostics.dns_lookup` 归因、`FlowSource.mac` 与 `process_uid`。见 [v2 破坏性变更](/projects/core/control-plane/breaking-changes)。
- **反向控制与维护交接**：新增 `api.control.connect`（`wss://` / `grpcs://` 主动外连面板）与 `maintenance.notify.v1` 持久化文件交接（`api.maintenance` 远端不可变）。
- **协议与路由**：顶层静态 `hosts`、顶层 `endpoints`（WireGuard / Tailscale 双向 L3）、30 种路由条件、入站 mTLS + X.509 CRL 热重载、默认全特性构建。

### ZNet Sink & Connect
- **统一配置与双模式**：订阅与本地配置合并为 `配置` 页；`设置备份与迁移` 移至 `设置 → 应用 → 数据与迁移`（简约/专业模式通用）。
- **新增工作区**：`端点`（WireGuard `.conf` 导入导出 / Tailscale DERP·NAT 观测）、`规则`（跨配置共享规则集 + 三层路由 + 19 种可视化条件 + 无损 JSON）、`设置 → 域名解析`（每配置 DNS 来源策略 + 只读挂载 `Hosts`）、新版 `调试` 开发者控制台。
- **桌面体验与插件**：托盘实时速率与状态徽章、流量悬浮球、专业概览 9 组件仪表盘、内核升级中断自动恢复；Connect 新增声明式概览小组件 `Connect 订阅与消息`。

### ZBoard
- **零 SSH 节点控制面**：移除 `zboard-agent` 与过渡 HTTP 轮询，改用原生 WebSocket 反向控制链路（`/api/zero/control/ws`）；新增临时引导令牌（`zbt_`）、一键安装向导与免 SSH 内核升级/回滚/离线上传。
- **协议与转发**：直接承载与跳板转发统一至 `节点协议`，协议变更需节点确认配置 SHA-256 后才进入公开订阅；`转发管理` 新增计量 `端口转发` 与通用 `共享代理池`。
- **运营与观测**：精简 5 域后台导航、多权限组套餐、7 天设备负载历史、面板内联 `trace_route` 与 MAC 一键分流、分层流量历史（24h 分钟 / 30d 小时 / 365d UTC 日）、插件 `config_schema` 自动表单与 200 行脱敏运行日志。

### 插件市场（plugins.zerodenet.org）
- 统一 schema-v3 登记源（`catalogs/plugins.json`）、全自动 Issue 登记与每 3 小时刷新、6 个宿主/渠道静态发现 API。见 [插件市场](/marketplace/)。

## 跨组件兼容约束

| 组合 | 约束 |
| --- | --- |
| **ZNet Sink ↔ Zero Core** | v0.0.3 客户端优先使用 `zero.api.v2`；旧内核下路由诊断、DNS 归因或端点能力会受限或提示升级内核。 |
| **ZBoard ↔ 节点 Zero Core** | ZBoard 兼容 `zero.api.v1` / `v2` 并自动探测扩展字段；免 SSH 内核升级要求节点支持 `maintenance.notify.v1` 且主机配置启用 `api.maintenance`。 |
| **Connect ↔ 宿主** | 需在 ZBoard 与 ZNet Sink 分别安装对应宿主包；概览小组件需要客户端支持 `znet-sink.ui.widget.v1`。 |
| **ZBoard 升级** | 升级时需同步更新 `docker-compose.release.yml` 并重跑 `prepare-host-dirs.sh`（补齐 `kernel-uploads` 等挂载）。 |

## 平台支持边界

- **ZNet Sink**：Windows x64、macOS（ARM64 / x64）、Linux x64（移动端尚未正式发布）。
- **Zero Core**：Linux x64（glibc / musl 静态）、macOS（ARM64 / x64）、Windows x64（含 `wintun.dll`）。
- **ZBoard**：面板镜像 `linux/amd64`；托管节点一键脚本 `Linux x86_64 + systemd`。

<span id="本轮核对范围"></span>

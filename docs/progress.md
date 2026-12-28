<span id="实现与文档进度"></span>
<span id="版本与使用限制"></span>

# 版本与兼容

本站内容已同步至各仓库 `develop` 最新实现（`v0.0.3-dev`，截至 `2026-12-28`），同时覆盖正式版通用操作。

<span id="版本术语"></span>
<span id="核对基线"></span>

## 官方发布页与渠道

- 发布页：[ZNet Sink](https://github.com/zerodenet/znet-sink/releases) · [Zero Core](https://github.com/zerodenet/core/releases) · [ZBoard](https://github.com/zerodenet/zboard/releases) · [Connect](https://github.com/zerodenet/connect/releases) · [插件市场](https://plugins.zerodenet.org)
- 渠道：**正式版（Stable）** 用于生产/日常；**候选版（RC）** 用于发布前验证；**开发版（Dev / Nightly）** 含最新实验变更，升级前需备份。

## v0.0.3 主要变更

### Zero Core
- **控制面 v2**：`zero.api.v2` / `zero.event.v2`，移除 `config_revision` / `intent_revision`，所有响应顶层返回 `version`；新增 `zero health` CLI、共享测速 `probes.*`（`shared_probes_v1`）、`diagnostics.trace_route` 全上下文、`diagnostics.dns_lookup` 归因、`FlowSource.mac`/`process_uid`、`HealthSnapshot`/`Diagnostics` 隔离与入站自动恢复、IPC 前台预留与 `ipc.gap`、`resource_exhausted` 错误码。见 [v2 破坏性变更](/projects/core/control-plane/breaking-changes)。
- **反向控制与冻结维护交接**：`api.control.connect` 支持 `permissions` RBAC；`api.maintenance` 已从配置文件移除，改由进程不可变参数 `zero run --maintenance-dir <PATH>` 启用且仅限匹配 `binding.json` 的反向 `wss://` 会话。
- **协议、路由与校验**：顶层静态 `hosts`、顶层 `endpoints`（WireGuard 非零 3 字节 `reserved` 头与每 Peer 退避；Tailscale `enable_portmap` 与状态文件校验）、30 种路由条件、入站 mTLS + X.509 CRL 热重载、语义级主体授权差量、`release-manifest.json` v1（双阶段 SHA-256 校验，无 Minisign）。

### ZNet Sink & Connect
- **运行健康与可靠接管**：解耦控制 IPC 与运行健康（`转发受限`/`运行降级`/`服务待确认`/`控制未就绪`）；配置失败精细分级并在回滚失败/待确认时自动暂停定时订阅同步；TUN 冷启动意图归零与确认运行态分离；桌面原始日志复制/保存与脱敏导出分离；`release-manifest.json` v1 校验与多内核注册表。
- **统一配置、端点与规则**：合并订阅与本地配置至 `配置` 页；新增 `端点`（WireGuard `reserved`、Tailscale `enable_portmap` 与严格身份校验、`policy.capture_mode` 源地址模式、持续流量聚合与 WireGuard Peer 分组）与 `规则`（共享规则集 + 三层路由 + 19 种可视化条件 + 无损 JSON）；`设置 → 域名解析` 支持每配置 DNS 来源策略与只读挂载 `Hosts`。
- **桌面体验与插件**：共享内核测速与实际出口显示、托盘健康感知与实时速率、流量悬浮球、专业概览 9 组件仪表盘、新版卸载弹窗、Connect 声明式概览小组件 `Connect 订阅与消息`。

### ZBoard
- **零 SSH 节点控制面与恢复闭环**：移除 `zboard-agent` 与过渡 HTTP 轮询，改用原生 WSS 反向控制链路（`/api/zero/control/ws`）；单次 HTTPS Bearer 引导令牌与一键安装向导；`zboard-zero-manage`（`--maintenance-dir`、`zboard-zero-maintenance.timer`、安全 BBR、`repair-confirm` 人工复检闭环、`unknown`/`rollback_failed` 恢复）；多内核驱动注册表；独立面板发布源下载代理与 512 MiB `已校验制品` 缓存。
- **路由/管理分离与证据门控诊断**：节点详情拆出 **`管理连接`**（支持固定代理出口不静默直连与独立 SSH 救援探测）；完整内核版本筛选、时钟偏快告警、用户/订阅/线路流归因、证据门控逐入站运行健康（覆盖落地/转发/端口转发，含不触发重启的可选外部 TCP 探测）。
- **协议、转发与运营**：直接承载与跳板转发统一至 `节点协议`（节点确认 SHA-256 后入订阅）；`转发管理` 新增计量 `端口转发` 与通用 `共享代理池`；精简 5 域后台导航、多权限组套餐、分层流量历史（24h/30d/365d）、插件 `config_schema` 表单与 200 行脱敏运行日志。

### 插件市场（plugins.zerodenet.org）
- 统一 schema-v3 登记源（`catalogs/plugins.json`）、全自动 Issue 登记与每 3 小时刷新、6 个宿主/渠道静态发现 API。见 [插件市场](/marketplace/)。

## 跨组件兼容约束

| 组合 | 约束 |
| --- | --- |
| **ZNet Sink ↔ Zero Core** | v0.0.3 客户端优先使用 `zero.api.v2` 与 `shared_probes_v1`；旧内核下路由诊断、DNS 归因、共享测速或端点目录会降级或提示升级内核。 |
| **ZBoard ↔ 节点 Zero Core** | ZBoard 兼容 `zero.api.v1` / `v2` 并自动探测扩展字段；免 SSH 内核升级要求节点 `zero.service` 启用 `--maintenance-dir` 且实时 `capabilities.features` 宣告 `maintenance.notify.v1`。 |
| **Connect ↔ 宿主** | 需在 ZBoard 与 ZNet Sink 分别安装对应宿主包；概览小组件需要客户端支持 `znet-sink.ui.widget.v1`。 |
| **ZBoard 升级** | 升级时需同步更新 `docker-compose.release.yml` 并重跑 `prepare-host-dirs.sh`（补齐 `kernel-uploads` 等挂载）。 |

## 平台支持边界

- **ZNet Sink**：Windows x64、macOS（ARM64 / x64）、Linux x64（移动端尚未正式发布）。
- **Zero Core**：Linux x64（glibc / musl 静态）、macOS（ARM64 / x64）、Windows x64（含 `wintun.dll`）。
- **ZBoard**：面板镜像 `linux/amd64`；托管节点一键脚本 `Linux x86_64 + systemd`。

<span id="本轮核对范围"></span>

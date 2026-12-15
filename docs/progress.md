<span id="实现与文档进度"></span>
<span id="版本与使用限制"></span>

# 版本、升级与兼容

本文档站已同步至各项目 **`v0.0.3-dev` 最新演进**，同时保留日常正式版的使用指导。遇到“文档里提到的界面或字段在我机器上找不到”时，对照这一页即可快速判断原因。

<span id="版本术语"></span>
<span id="核对基线"></span>

## 发布渠道说明

请始终从官方 GitHub Releases 获取安装包：[ZNet Sink](https://github.com/zerodenet/znet-sink/releases) · [Zero Core](https://github.com/zerodenet/core/releases) · [ZBoard](https://github.com/zerodenet/zboard/releases) · [Connect](https://github.com/zerodenet/connect/releases)。

| 渠道 | 标签示例 | 适用场景 | 升级建议 |
| --- | --- | --- | --- |
| **正式版（Stable）** | `v0.0.2` | 日常稳定使用，自动下载页默认提供 | 按发行说明常规升级 |
| **候选版（RC）** | `v0.0.3-rc.*` | 发布前验证新功能 | 升级前备份配置/数据库 |
| **开发版（Dev / Nightly）** | `v0.0.3-dev.*` | 尝鲜最新特性或协助测试 | 仅建议测试环境或做好完整备份后使用 |

## v0.0.3 核心演进一览

以下是自 v0.0.1 / v0.0.2 以来，各项目最重要的架构与功能更新：

### Zero Core
- **控制面升级至 `zero.api.v2` / `zero.event.v2`**：移除 `config_revision` / `intent_revision`，所有响应统一返回内核 `version` 字段，新增 `diagnostics.trace_route`、`diagnostics.dns_lookup` 完整归因、`FlowSource.mac` 与 `process_uid`。详见[v2 升级与破坏性变更](/projects/core/control-plane/breaking-changes)。
- **反向控制链路与免 SSH 维护交接**：新增 `api.control.connect`（支持 `wss://` / `grpcs://` 主动外连面板、心跳、主动健康上报与 mTLS 热重载）及 `maintenance.notify.v1` 持久化交接契约。
- **原生 L3 双向端点与新路由条件**：WireGuard 与 Tailscale 收敛为顶层 `endpoints`，支持 DERP 容灾、Netcheck、MagicDNS 与路由入站转发；路由规则扩展至 30 种条件（新增 `domain_exact`、`ip_version`、`ip_is_private`、`source_geoip`、`asn`、`source_mac`、`process_path_regex`、`process_uid`、`principal`、`spiffe_trust_domain`）及顶层静态 `hosts`。
- **入站 mTLS + X.509 CRL 热重载**：支持服务端证书、客户端 CA 与吊销列表定时热刷新。
- **默认全特性构建**：官方默认启用完整协议与控制面特性（包含 `AnyTLS`、`TUIC v5`、`MASQUE`、`ShadowTLS v3`、`WireGuard`、`Tailscale` 等）。

### ZNet Sink 与 Connect
- **统一“配置”中心与双模式打磨**：原有订阅与本地配置合并到`配置`标签页；`简约模式`与`专业模式`均可在`设置 → 应用 → 数据与迁移`进行设置备份与恢复。
- **可视化端点与三层规则编辑器**：新增`端点`页（WireGuard `.conf` 导入导出、Tailscale 身份/DERP/NAT 观测）和`规则`页（跨配置共享规则集 + 19 种可视化路由条件 + 无损原生 JSON 编辑）。
- **DNS 与 Hosts 重构**：支持每配置独立 DNS 来源策略、共享规则集分流与只读挂载系统/本地 Hosts 文件。
- **更强的桌面交互与可靠性**：全新`调试`开发者控制台、可定制专业概览仪表盘、跨平台托盘实时速率与状态徽章、流量悬浮球、内核升级中断自动恢复，以及 **Connect 声明式概览小组件**（展示剩余流量、到期时间与未读消息）。

### ZBoard
- **零 SSH 节点运维（重大变化）**：移除独立 `zboard-agent` 与过渡轮询模式，全面采用 Zero 原生 WebSocket 反向控制链路（`/api/zero/control/ws`）；提供**临时引导令牌 + 一键安装向导**与**免 SSH 内核升级/回滚/恢复**。
- **统一协议服务与转发管理**：合并直接承载与跳板转发到`节点协议`，协议变更需**节点确认后才进入公开订阅**；`转发管理`提供通用`共享代理池`与独立的计量`端口转发`。
- **运营与观测升级**：支持多权限组套餐、7 天节点设备负载历史、面板内联 `trace_route` 路由诊断与局域网设备 MAC 一键分流、分层流量历史保留（24h 分钟 / 30d 小时 / 365d 日），以及精简后的 5 域后台导航。

## 跨组件兼容对照

不同组件的版本号**彼此独立**，升级前请留意以下兼容约束：

| 协作场景 | 兼容要点 |
| --- | --- |
| **ZNet Sink ↔ Zero Core** | 客户端 v0.0.3 优先使用 `zero.api.v2`；若本机内核版本过旧，路由诊断、DNS 归因或端点观测等能力会在界面自动降级或提示升级内核。 |
| **ZBoard ↔ 节点 Zero Core** | ZBoard v0.0.3 同时兼容 `zero.api.v1` 与 `v2`，并会在下发反向控制扩展字段前自动探测内核能力；但**免 SSH 内核升级**要求节点内核支持 `maintenance.notify.v1` 且主机启用了 `api.maintenance`。 |
| **Connect ↔ ZNet Sink / ZBoard** | Connect 需分别在 ZBoard（服务端插件）和 ZNet Sink（客户端 `.zspkg` 插件）安装对应宿主包；客户端概览小组件仅在支持 `znet-sink.ui.widget.v1` 的客户端版本中可见。 |
| **ZBoard 容器升级** | 升级版本时请同步更新 `docker-compose.release.yml` 并重新执行 `prepare-host-dirs.sh`，确保新增挂载目录（如 `kernel-uploads`）已就绪。 |

## 平台支持边界

- **ZNet Sink**：正式支持 Windows x64、macOS（Apple 芯片 / Intel）、Linux x64；移动端（Android / iOS）目前处于开发预览阶段，尚未发布公开包。
- **Zero Core**：官方预编译包覆盖 Linux x64（glibc / musl 静态）、macOS（x64 / arm64）、Windows x64（随包附带 `wintun.dll`）。
- **ZBoard**：官方生产镜像面向 `linux/amd64` Docker 环境；托管节点一键脚本面向 `Linux x86_64 + systemd`。

## 反馈问题时建议附上

为了更快定位问题，在[社区反馈入口](/community/#问题反馈)提交 Issue 时建议提供：

1. 项目名称与完整版本号（如 `v0.0.3-dev.20261215`），客户端或面板问题请同时注明所用 Zero Core 版本。
2. 操作系统与芯片架构。
3. 最小复现步骤、预期行为与实际报错/现象。
4. **已脱敏**的日志或最小配置（务必先删除密码、私钥、API Key、订阅链接与用户信息）。

<span id="本轮核对范围"></span>

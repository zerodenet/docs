# 节点接入与免 SSH 维护

v0.0.3 移除独立 `zboard-agent` 及过渡 HTTP 轮询，改由 Zero 原生 **WebSocket 反向控制链路**（`api.control.connect` → `GET /api/zero/control/ws`）与 **`maintenance.notify.v1`** 完成节点管理。

## 反向控制链路与免 SSH 升级原理

```text
  ZBoard (/api/zero/control/ws) ◄══ WSS 长连接 (zero.api.v1 / v2) ══► 节点 Zero (api.control.connect)
     ├─ 下发配置 / 诊断 / 查询状态 / 接收 30s 设备负载                      ├─ 无常驻外部 agent
     └─ maintenance.notify (kernel_update) ─────────────────────────► └─ 写 requests/<op_id>.json
                                                                             │ systemd path (inotify)
                                                                             ▼
                                                                    zboard-zero-manage (独立 cgroup)
                                                                    拉取制品 → SHA-256 → 备份 → 原子替换
                                                                    → 健康校验 (失败自动回滚) → 回调上报
```

- 认证：单节点 Connector Bearer（`ZERO_PANEL_API_KEY`）+ `X-Zero-Source-Id`（`node-<id>`）。
- 能力探测：下发 `connect_timeout_ms`、`announce_health_on_connect`、`auto_subscribe_events` 等扩展字段前，ZBoard 先执行 `config.validate` 探测，兼容旧内核。

## 一键安装向导（`节点 → 服务器管理 → 一键安装命令`）

- **临时引导令牌（`zbt_`）**：库中仅存 SHA-256 哈希，签发时显示一次；可配 `目标版本`、`令牌有效期`（`30 分钟` / `2 小时` / `24 小时`，API 范围 5–1440 分钟）、`最大使用次数`（1/3/5，上限 10）、`安装后自动启用 BBR 网络优化`、`启用反向主动控制链路`。
- **执行方式**（`Linux x86_64 + systemd`，Zero 二进制由面板中转，节点无需访问 GitHub）：
  - 直接执行：`curl -fsSL "<panel>/api/zero/bootstrap/script?node_id=<id>&token=<raw>" | sudo sh`
  - 审阅执行：`curl -fsSL "<panel>/api/zero/bootstrap/script?..." -o zero-install.sh && sudo sh zero-install.sh`
  - 离线独立脚本：弹窗 **`下载独立脚本 (.sh)`**（`zboard-zero-manage.sh`）。
- **节点侧落盘**：`/usr/local/bin/zero`、`/usr/local/sbin/zboard-zero-manage`、`/etc/zerodenet/{current.json,zero.env,panel.env}` 及 systemd 单元 `zero.service`、`zboard-zero-maintenance.path`、`zboard-zero-maintenance.service`。

## 免 SSH 内核生命周期（节点详情 → `内核`）

顶部标识当前 **`维护通道`**：`反向控制（免 SSH）` / `SSH 已验证` / `反向控制（旧版内核）`。

- **在线版本 / 本地上传**：支持选定在线版本或浏览器上传离线二进制（上限 128 MiB，存至 `kernel-uploads`）；列表顶部支持 **`批量检测`** 与 **`批量升级 Zero`**。
- **回滚**：校验失败自动从 `/var/lib/zerodenet/backups/` 回滚，也可手动点 **`回滚上一版本`**。
- **前提**：节点本地已启用 `api.maintenance`（一键脚本默认启用）且内核支持 `maintenance.notify.v1`（`api.maintenance` 远端不可变）。

## 节点观测、路由诊断与局域网设备

列表展示 3 个紧凑图标：**`节点连接`**、**`反向控制通道`**、**`SSH 通道`**；详情抽屉 7 标签：`概览`、`内核`、`连接与设备`、`路由策略`、`代理池`、`协议`、`凭证`。

- **7 天设备负载**：Zero 每 30 秒上报，ZBoard 持久化 1 分钟粒度 **7 天**（`1h`/`6h`/`12h`/`24h` 窗口，CPU/内存/文件系统/分网卡 RX·TX）；仅在内核不支持时回退 SSH `主机资源`。
- **诊断弹窗**：`服务状态`（优先免 SSH 实时查询，含 `control_link` 遥测）与 **`路由诊断 (trace_route)`**（支持 `sni`、`source_mac`、`process_uid`、`principal`、`resolved_ips` 等全上下文演练）。
- **`连接与设备`**：`局域网设备`（按 `FlowSource.mac` 聚合，支持一键下发 `直连`/`拒绝` `source_mac` 策略）、`活跃连接`、`近期连接`。
- **`路由策略`**：配置节点 `api.control.connect` 参数、自定义路由规则（含 `principal`、`spiffe_trust_domain`、`source_mac`、`domain_exact`、`asn`）与节点 DNS 分流。

## SSH 备用、跳板与退网

- **SSH 定位**：反向控制在线后退为 **`备用`**，仅用于网页交互终端（`打开终端`）、老内核升级或应急恢复。连接池自动复用（30s 空闲超时，3m 软上限）。
- **SSH 跳板（`ssh_jump_node_id`）**：可经另一台受管节点跳板访问内网/中转节点。
- **删除节点**：预检依赖后按步清理协议、权限组、托管 DNS、证书/代理池与远端文件，保留历史账单；离线/无 SSH 节点或 DNS 清理异常（支持 **`保留剩余 DNS，继续删除`**）均可完成面板侧退网。

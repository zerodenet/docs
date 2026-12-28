# 节点接入与免 SSH 维护

v0.0.3 移除独立 `zboard-agent` 及过渡 HTTP 轮询，改由 Zero 原生 **WebSocket 反向控制链路**（`api.control.connect` → `GET /api/zero/control/ws`）与冻结契约 **`maintenance.notify.v1`** 完成节点管理。

## 反向控制链路与免 SSH 升级原理

```text
  ZBoard (/api/zero/control/ws) ◄══ WSS 长连接 (zero.api.v1 / v2) ══► 节点 Zero (--maintenance-dir)
     ├─ 下发配置 / 诊断 / 查询状态 / 接收 30s 设备负载                      ├─ 无常驻外部 agent
     └─ maintenance.notify (kernel_update) ─────────────────────────► └─ handoff.lock 原子写 request.json
                                                                             │ systemd path (PathChanged) + timer
                                                                             ▼
                                                                    zboard-zero-manage (独立 cgroup)
                                                                    拉取制品 → SHA-256 → 备份 → 原子替换
                                                                    → 验活校验 (失败自动回滚) → 写 receipt.json & 上报
```

- 认证：单节点 Connector Bearer（`ZERO_PANEL_API_KEY`）+ `X-Zero-Source-Id`（`node-<id>`）。反向控制链路发布配置不再误标 `ssh_verified_at`。
- 能力探测：仅以实时 `capabilities.features` 中的 `maintenance.notify.v1` 为准（不按版本号推断）；下发 `api.control.connect` 扩展字段前先经 `config.validate` 探测兼容旧内核。

## 一键安装向导（单次 HTTPS 引导）

在 **`节点 → 服务器管理 → 一键安装命令`** 操作：

- **安全策略**：令牌（`zbt_`）库中仅存 SHA-256 哈希，**绑定单节点、短期有效、仅支持单次兑换**；仅允许配置的 `https://` `site_url`（回环地址除外）；拉取脚本通过 `Authorization: Bearer` 鉴权（拒绝 `?token=` 查询参数）且不消耗兑换资格，重试需点击 **`重新生成安装命令`**，也可 **`吊销当前令牌`**。
- **执行方式**（`Linux x86_64 + systemd`，Zero 二进制由面板中转）：
  - 推荐直接执行：`curl -fsSL -H 'Authorization: Bearer <token>' "<panel>/api/zero/bootstrap/script?node_id=<id>" | sudo sh`
  - 先下载审查再执行（弹窗同时提供命令）或 **`下载独立脚本 (.sh)`** 获取 `zboard-zero-manage.sh`。
- **节点侧落盘与 systemd 单元**：
  - 二进制与脚本：`/usr/local/bin/zero`、`/usr/local/sbin/zboard-zero-manage`（支持 `install` / `process-handoff` / `maintain` / `flush-reports` / `rollback` / `repair-confirm` / `start|stop|restart` / `uninstall` / `apply-bbr` / `status` / `version`）。
  - 维护目录：`/var/lib/zerodenet/maintenance/v1/`（`0700`、`0:0`、拒符号链接，含 `binding.json`、`handoff.lock`、`request.json`、`receipt.json`）与 `/var/lib/zerodenet/executor/`（`executor.lock`、`pending-report.env`、`repair-audit.log`）。
  - 单元：`zero.service`（自动传 `--maintenance-dir`）、`zboard-zero-maintenance.path`（监听 `PathChanged=.../request.json`）、`zboard-zero-maintenance.service`（oneshot）、**`zboard-zero-maintenance.timer`**（开机 30s / 每 60s 有界重试 `pending-report.env` 与中断恢复）。
  - 安全 BBR（`apply-bbr`）：首次执行自动备份原 `sysctl` 配置到 `/var/lib/zerodenet/bbr-backup.env`，部分失败自动回滚。

## 免 SSH 内核生命周期、发布源代理与恢复（`内核`）

顶部展示 `内核实现`、`已安装版本`、`目标版本`、`运行状态`、`控制通道`、`维护通道`（`反向控制（免 SSH）` / `SSH 已验证` / `反向控制（旧版内核）` / `未注册运行时驱动`）。非 Zero 内核在未注册对应运行时驱动时 fail-closed，不会误走 Zero 流程。

- **3 种制品来源**：**`在线版本`** | **`已校验制品`**（面板内置 512 MiB `release-cache`，命中时复验 SHA-256 与 ELF 架构/ABI）| **`本地上传`**（上限 128 MiB）。下载均按 **`release-manifest.json`（v1）** 校验压缩包 `sha256` 与解压后 `binary_sha256`（纯内容完整性校验，无 Minisign）。
- **面板发布源下载设置**：在 **`内核`** 页可配置独立的面板下载代理（`面板直连` / `HTTP CONNECT 代理` / `SOCKS5 代理`，凭据加密保存，提供 **`测试面板直连`** 与 **`测试当前代理`**），拉取受阻时节点不受影响，可直接切换 **`选用已校验制品`**。
- **异常与恢复控制（fail-closed）**：
  - **`维护结果待核对（unknown）`**：ACK 丢失或断连时保留原 `operation_id` 并阻止重发新单，后台每 30 秒自动核对，也可点 **`核对维护结果`**（`POST /api/v1/nodes/:id/kernel/maintenance/reconcile`）。
  - **`自动回滚未确认，需人工介入修复`（`rollback_failed`）**：禁止纯面板解锁。需在节点执行 `sudo zboard-zero-manage repair-confirm`（验证内核健康、版本、二进制与配置 SHA 并原子更新 `receipt.json` 为 `rolled_back`），再在面板点击 **`确认已修复并复检`**（`acknowledge-repair`）。
  - **`内核当前未运行`**：离线且服务非 `active` 时提示通过 SSH 修复或在节点运行 `sudo zboard-zero-manage start`。

## 业务分流与管理连接分离（8 标签抽屉）

节点详情抽屉包含 8 个标签：**`概览`** | **`内核`** | **`连接与设备`** | **`路由策略`** | **`管理连接`** | **`代理池`** | **`协议`** | **`凭证`**。

- **`路由策略`**：管理节点自定义业务分流规则（提供常用示例预设与 **`发布前影响预览`** `route-policy/preview`）及节点 DNS 分流；顶部明确分离至 **`管理连接`**。
- **`管理连接`**：独立配置节点回连面板的出口策略（`直连面板（默认）` 或 **`固定代理出口（失败不静默直连）`**——可从节点代理池选择或指定出站标签，禁止回退直连或选入本地入站防环）、连接超时/主动健康/自动推事件，以及 **`测试反向控制连接`** 与 **`检查 SSH 救援通道`**（`management-connection/test`）。

## 版本筛选、流归因与证据门控诊断

- **节点列表**：新增 **`内核版本`** 完整构建号筛选；`连接` 列（`节点上报` / `反向控制通道` / `SSH 通道`）与 `版本` 列（区分 `实际运行` / `已安装` / `目标版本`）提供弹窗详情；`最近心跳` 在时钟偏快超 2 分钟时显示 **`时钟偏快`** 告警。
- **`连接与设备`**：支持按 **`用户别名 / 账号 ID`**、**`订阅编号`**、**`入站`**、**`MAC`** 筛选；流记录自动归因 **`用户 / 订阅`**（带 `已轮换凭据` / `已撤销凭据` / `已过期凭据` 标记）与 **`线路`** 跳转；`局域网设备` 支持按 `source_mac` 一键下发 `直连` / `拒绝`。
- **7 天设备负载**：30 秒采样、1 分钟粒度持久化 **7 天**（`1h`/`6h`/`12h`/`24h` 窗口）。
- **证据门控运行诊断（`概览 → 运行监听与转发状态` 与诊断弹窗）**：
  - 覆盖节点全部已发布启用的 `协议落地`、`转发入口` 与 `端口转发`（未发布变更标为待发布，不误报缺失）。
  - 绝不凭在线心跳伪造健康：仅当 **5 分钟内**拿到有效逐入站 `control_health`（或旧内核 SSH `ss` 证据）且无隔离/缺失/降级项时才判定正常；否则标为异常或待确认并保留上次未清除异常。
  - 诊断弹窗支持勾选 **`同时探测外部 TCP 连通性（单独展示，不根据探测失败重启节点）`**（每目标 2s / 总计 6s，绝不触发自动重启），并内置 **`路由诊断 (trace_route)`**；诊断响应自动脱敏宿主机地址、端口、PID 与原始日志。

## SSH 备用、跳板与退网

- **SSH 定位**：反向控制在线后退为 **`备用`**，用于 **`打开终端`**、老内核维护与救援（连接池 30s 空闲复用）。支持 **`SSH 跳板`**（`ssh_jump_node_id`）。
- **删除节点**：预检依赖后按步清理协议、权限组、托管 DNS、证书/代理池与远端文件，保留历史账单；支持离线退网与 **`保留剩余 DNS，继续删除`**。

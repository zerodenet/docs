# 节点接入、免 SSH 维护与生命周期

ZBoard v0.0.3 对节点架构做了彻底革新：**移除独立的 `zboard-agent` 与过渡 HTTP 轮询机制**，全面转向 Zero 内核原生的 **WebSocket 反向控制链路**与 **`maintenance.notify.v1` 免 SSH 内核运维**。

## 一、免 SSH 反向控制链路如何工作？

```text
  ZBoard 面板 (/api/zero/control/ws) ◄══ WSS 双向长连接 ══► 节点 Zero 内核 (api.control.connect)
         │                                                             │
         ├─ 下发配置 / 查询状态 / 路由诊断 (zero.api.v1 & v2)            ├─ 节点定时主动上报设备负载 (30s)
         └─ 发送 maintenance.notify (kernel_update) ──────────────────► └─ 写 requests/<op_id>.json
                                                                               │ systemd path 触发
                                                                               ▼
                                                                      zboard-zero-manage (独立 cgroup)
                                                                      拉取制品 → SHA-256 校验 → 备份
                                                                      → 原子替换 → 失败自动回滚 → 回调上报
```

- **无需开放节点控制端口**：由节点 Zero 主动向面板发起 `wss://` 连接（基于单节点 Connector Bearer 凭据与 `X-Zero-Source-Id` 认证）。
- **无额外常驻进程**：完全复用 Zero 二进制自身能力，服务器零多余内存开销。
- **智能能力探测**：下发扩展字段（如 `announce_health_on_connect`、`auto_subscribe_events`）前，ZBoard 会先探测节点内核是否支持，避免老内核因 `deny_unknown_fields` 报错。

## 二、一键安装向导与自注册

在 **`节点 → 服务器管理`** 新增节点后，点击 **`一键安装命令`**：

1. 配置临时引导令牌（前缀 `zbt_`，数据库仅存 SHA-256 哈希，原文只在签发时显示一次）：
   - **目标版本**：自动匹配最新兼容版本或指定版本；
   - **令牌有效期**：`30 分钟（推荐）` / `2 小时` / `24 小时`（API 支持 5–1440 分钟）；
   - **最大使用次数**：`1 次` / `3 次` / `5 次`（最高 10 次）；
   - 选项：**`安装后自动启用 BBR 网络优化`**、**`启用反向主动控制链路`**。
2. 在目标服务器（`Linux x86_64 + systemd`）执行面板生成的命令：
   - 直接运行：`curl -fsSL "<面板>/api/zero/bootstrap/script?node_id=<id>&token=<token>" | sudo sh`
   - 先审阅再运行：`curl -fsSL "<面板>/api/zero/bootstrap/script?..." -o zero-install.sh && sudo sh zero-install.sh`
   - 也可以点击 **`下载独立脚本 (.sh)`** 离线获取 `zboard-zero-manage.sh`。
3. 节点自动完成兑换注册（Zero 二进制由 ZBoard 面板中转分发，**节点无需直连 GitHub**），并在主机上安装：
   - `/usr/local/bin/zero` 与 `/usr/local/sbin/zboard-zero-manage`
   - `/etc/zerodenet/{current.json, zero.env, panel.env}`
   - systemd 单元：`zero.service`、`zboard-zero-maintenance.path`、`zboard-zero-maintenance.service`

## 三、免 SSH 内核升级、回滚与批量维护

打开节点详情抽屉的 **`内核`** 标签页，顶部会明确显示当前 **`维护通道`**：`反向控制（免 SSH）`、`SSH 已验证` 或 `反向控制（旧版内核）`。

- **在线升级 / 降级**：在 **`在线版本`** 中选定目标版本，点击升级即可通过 `maintenance.notify.v1` 触发节点侧独立 systemd 服务执行原子更新。
- **离线上传内核**：在 **`本地上传`** 中直接通过浏览器上传 Zero 二进制（最大 128 MiB，存储于面板 `kernel-uploads` 目录），再下发给节点安装。
- **一键回滚**：升级后若健康检查失败会自动回滚；你也可以随时点击 **`回滚上一版本`** 从节点 `/var/lib/zerodenet/backups/` 恢复旧内核。
- **批量运维**：在服务器列表顶部支持 **`批量检测`** 与 **`批量升级 Zero`**。

::: info 安全边界说明
因为 Zero 内核强制要求 `api.maintenance` 对远端只读，所以免 SSH 内核升级仅对在主机本地启用了 `api.maintenance`（一键脚本默认已启用）且内核支持 `maintenance.notify.v1` 的节点生效；更早版本内核升级请临时使用 SSH 通道或重新运行一键脚本。
:::

## 四、节点实时观测、路由诊断与局域网设备

在 **`节点 → 服务器管理`** 列表中，每台服务器用三个紧凑信号图标展示 **`节点连接`**（事件上报）、**`反向控制通道`**（实时 WS）与 **`SSH 通道`** 状态；点开详情抽屉包含 7 个标签：`概览`、`内核`、`连接与设备`、`路由策略`、`代理池`、`协议`、`凭证`。

- **7 天设备负载历史**：Zero 每 30 秒上报 CPU、内存、文件系统与各网卡 RX/TX 速率，ZBoard 持久化 1 分钟粒度数据长达 **7 天**，可在 `1h` / `6h` / `12h` / `24h` 窗口下按网卡查看（仅当老内核不支持时才回退 SSH `主机资源`）。
- **服务状态与路由诊断（`trace_route`）**：在诊断弹窗中，优先通过免 SSH 反向控制通道读取实时健康状态（含 `control_link` 指标），并可在 **`路由诊断 (trace_route)`** 标签输入域名、端口、SNI、源 MAC、进程路径/UID、`Principal` 或模拟解析 IP 直接演练节点分流结果。
- **连接与局域网设备（`连接与设备`）**：支持 **`局域网设备`**（按源 MAC 聚合，可一键下发 **`直连`** / **`拒绝`** 的 `source_mac` 路由策略）、**`活跃连接`** 与 **`近期连接`** 实时查询。
- **节点路由策略与 DNS（`路由策略`）**：可为单节点配置 `api.control.connect` 参数、自定义路由规则（含 `principal`、`spiffe_trust_domain`、`source_mac`、`domain_exact`、`asn` 等）及节点 DNS 服务器与分流。

## 五、SSH 备用通道、SSH 跳板与灵活退网

- **什么时候还需要 SSH？** 仅当需要网页交互终端（**`打开终端`**）、管理无反向控制能力的老版本内核，或反向控制通道意外中断需要应急修复时。反向控制在线后，SSH 自动显示为 **`备用`**。
- **SSH 跳板（`ssh_jump_node_id`）**：如果某台内网/中转节点只能通过另一台受管节点跳板访问，可在节点 SSH 设置中指定 **`SSH 跳板`**，ZBoard 会自动复用该跳板隧道（并启用 30 秒空闲复用的连接池）。
- **灵活删除与退网（`删除节点`）**：点击删除后会先执行依赖预检，按步骤持久化清理协议、权限组、托管 DNS 记录、证书/代理池关联以及远端文件，同时**保留历史账单与对账数据**。即使节点已失联、无 SSH 或外部 DNS 清理报错（可选择 **`保留剩余 DNS，继续删除`**），也能干净完成面板侧退网。

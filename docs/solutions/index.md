<span id="使用场景"></span>
<span id="按任务开始"></span>

# 架构与典型组合

ZeroDeNet 把“界面交互”“流量转发”和“节点与用户管理”拆成了彼此解耦的三层。先用满足需求的最小组合跑通，后续随时可以按需叠加。

## 1. 个人桌面代理（最常见）

```text
浏览器 / 桌面应用 ──► ZNet Sink (界面 + 系统代理 / TUN) ──► 本机 Zero Core ──► 远程代理节点
```

- **适用人群**：已经持有订阅链接、Zero JSON 配置，或正在使用支持 Connect 插件的面板服务。
- **核心体验**：
  - 日常使用可选**简约模式**（一键开关、快速切节点）；需要细调规则集、DNS、Hosts、连接排查或 WireGuard/Tailscale 端点时切到**专业模式**。
  - 如果你的服务方启用了 **Connect**，可以在 ZNet Sink 安装 Connect 插件完成一次设备授权，自动同步托管订阅并在概览页展示剩余流量与通知。
- **从这里开始**：[ZNet Sink 第一次连接](/projects/znet-sink/guides/first-connection)

## 2. 独立命令行与服务器节点

```text
客户端 / 内网流量 ──► Zero Core (Inbound / Endpoint → Router + DNS → Outbound) ──► 目标网络
```

- **适用人群**：熟悉 JSON 配置的开发者、自建单机代理用户，或在 Linux 网关 / 服务器上做透明代理（TPROXY / REDIRECT / TUN）的运维人员。
- **核心能力**：
  - 单二进制文件运行，支持 17 种入站协议、17 种出站协议及原生 WireGuard / Tailscale 双向端点。
  - 30 种路由条件（域名、IP、GeoIP、ASN、规则集、源 MAC、进程路径/UID、Zero-Trust Principal 等）与静态 `hosts` / Fake-IP。
- **从这里开始**：[Zero Core 快速上手](/projects/core/guides/quickstart)

## 3. 自建节点与自用 / 团队分享 {#服务运营}

```text
                ┌── 一键引导 & 免 SSH 反向控制链路 ──► 节点 Zero Core（下发配置 / 升级 / 采集负载）
  ZBoard 面板 ──┤
                └── 生成多客户端订阅（Zero / Clash / sing-box / Shadowrocket 等）──► 用户客户端
```

- **适用人群**：拥有一台或多台云服务器，希望统一管理节点、协议、转发入口、用户配额与流量统计的个人或团队。
- **v0.0.3 关键演进**：
  - **免 SSH 节点运维**：在面板生成一次性引导令牌，在节点执行一条命令即可完成自注册并建立反向控制通道；后续配置发布、路由诊断、内核升级与回滚都不再强依赖 SSH。
  - **统一协议与转发**：在同一列表管理直接承载与跳板转发服务，可按需挂载**共享代理池**作为出口，或创建不进入订阅的**计量端口转发**。
  - **插件按需扩展**：核心面板专注节点与基础订阅，第三方登录、支付商业化或 Connect 对接按需安装签名插件。
- **从这里开始**：[ZBoard 快速上手](/projects/zboard/guides/quickstart)

## 4. WireGuard / Tailscale 异地组网

```text
办公电脑 (ZNet Sink / Zero Core) ◄══ WireGuard / Tailscale 双向端点 ══► 内网网关 / 远程服务器
```

- **适用人群**：需要连接公司内网、家庭 NAS、Tailscale / Headscale Tailnet，同时与普通代理规则共存的用户。
- **核心优势**：WireGuard 与 Tailscale 在 Zero Core 中是一等公民（`endpoints`），ZNet Sink 提供可视化表单、`.conf` 导入导出、DERP/NAT 状态观测，并自动从全局绕过规则中扣除端点接管网段，避免路由打架。
- **参考页面**：[ZNet Sink 端点管理](/projects/znet-sink/guides/endpoints) · [Zero Core 协议配置](/projects/core/protocols/)

## 5. 外部程序与自动化集成

```text
自研客户端 / 运维脚本 / 监控系统 ◄── 本地 IPC / HTTP·SSE / gRPC / 反向控制链路 ──► Zero Core
```

Zero Core 提供统一的 `zero.api.v2` 与 `zero.event.v2` 契约，可编程完成配置校验热更、策略组切换、连接管理、路由/DNS 诊断追踪与实时指标订阅。

- **参考页面**：[Zero Core 控制面总览](/projects/core/control-plane/)

## 数据与升级边界

三个组件各自维护独立的状态，互不替代：

| 组件 | 保存的数据 | 升级影响范围 |
| --- | --- | --- |
| **ZNet Sink** | 本机界面设置、本地/订阅配置、客户端维护规则集、已装客户端插件 | 仅更新桌面客户端，不会自动改动远程节点 |
| **Zero Core** | 运行时配置、本地 DNS/Fake-IP 缓存、Tailscale 身份状态 | 桌面端在客户端内升级；服务器端在 ZBoard 或主机上升级 |
| **ZBoard** | 面板数据库、上传文件、托管规则集、面板插件、事件缓冲 | 仅更新面板本身；节点内核通过免 SSH 维护通道或手工单独升级 |

升级前请务必阅读对应项目的备份说明与[版本、升级与兼容](/progress)。

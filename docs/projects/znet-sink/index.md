# ZNet Sink

<ProjectMeta project-id="znet-sink" />

ZNet Sink 是面向 Windows、macOS 和 Linux 的桌面代理客户端。它负责界面操作、配置/订阅管理、可视化规则与端点编辑，以及系统代理和 TUN 接管；实际的网络转发由它管理的本机 Zero 内核完成。

## 两种界面模式，随用随切

在窗口顶部标题栏的 **`简约` / `专业`** 开关，或 **`设置 → 应用 → 界面模式`** 中可随时切换，不会中断当前代理连接：

| 维度 | 简约模式（Lite） | 专业模式（Pro） |
| --- | --- | --- |
| **适合人群** | 只想导入订阅、选节点、一键开关代理 | 需要细调分流规则、WireGuard/Tailscale 端点、TUN/DNS、观测与排障 |
| **顶部导航** | `概览`、`节点`、`配置`、`日志`、`插件`、`设置` | 全部 10 个标签（新增 `端点`、`规则`、`连接`、`调试`，支持自定义隐藏） |
| **概览体验** | 单栏大按钮一键开关、实时速率、快速切模式与配置 | 可编辑的模块化观测仪表盘（9 个内置组件 + 插件声明式组件） |
| **设置备份** | 支持（`设置 → 应用 → 数据与迁移`） | 支持（与简约模式统一入口） |

## 推荐阅读路径

- **第一次使用**：直接跟着 [快速上手：完成第一次连接](./guides/first-connection) 跑通整条链路。
- **管理配置与订阅**：查看 [配置与订阅管理](./guides/profiles)（支持本地 JSON、URL 订阅与插件托管）。
- **日常体验与节点测速**：查看 [节点、代理模式与桌面体验](./guides/proxy-and-nodes)。
- **异地组网与精细分流**：查看 [WireGuard 与 Tailscale 端点](./guides/endpoints) 和 [规则集与路由规则](./guides/rules)。
- **接管更多应用或改解析**：查看 [TUN 接管、DNS 与 Hosts](./guides/tun-and-dns)。
- **对接面板或扩展功能**：查看 [插件与 Connect 集成](./guides/plugins)。
- **遇到问题 / 换机备份**：查看 [诊断、备份迁移与故障排查](./guides/diagnostics-and-troubleshooting)。

<figure class="product-screenshot product-screenshot--wide">
  <img src="/screenshots/znet-sink-overview-demo.png" alt="ZNet Sink 概览界面，展示内核运行状态、代理模式、TUN 和流量" loading="lazy">
  <figcaption>ZNet Sink 概览示意 · 使用脱敏演示数据</figcaption>
</figure>

::: info 客户端、内核与插件独立更新
如果某个按钮灰显或提示“内核不支持”，通常是本机 Zero 内核版本较旧或缺少对应权限。可先查看界面提示，或到 **`设置 → 版本管理`** 升级内核；平台与版本差异见[版本、升级与兼容](/progress)。
:::

# ZNet Sink

<ProjectMeta project-id="znet-sink" />

Windows / macOS / Linux 桌面代理客户端（Tauri v2 + Svelte 5）。负责配置管理、可视化规则与端点编辑、系统代理和 TUN 接管；流量转发由托管的本机 Zero Core 执行。

## 界面模式

通过标题栏 **`简约` / `专业`** 切换开关或 **`设置 → 应用 → 界面模式`** 即时切换，不中断当前连接。

| 项目 | 简约模式（Lite） | 专业模式（Pro） |
| --- | --- | --- |
| **导航标签** | `概览`、`节点`、`配置`、`日志`、`插件`、`设置` | 全部 10 个标签（增加 `端点`、`规则`、`连接`、`调试`，除 `设置` 外可自定义隐藏） |
| **概览页** | 单栏开关、实时速率、模式与配置切换 | 可编辑的观测仪表盘（9 个内置组件 + 插件声明式组件） |
| **设置项** | 隐藏 `流量接管` 与 `高级配置` | 完整 8 项设置 |
| **设置备份** | 支持（`设置 → 应用 → 数据与迁移`） | 支持 |

## 文档索引

- [快速上手](./guides/first-connection) — 下载、装内核、导配置、启用系统代理
- [安装与内核管理](./guides/installation) — 各平台安装包、预检切换与升级中断恢复
- [配置与订阅](./guides/profiles) — `本地配置` / `URL 订阅` / `插件托管`
- [节点、模式与桌面集成](./guides/proxy-and-nodes) — 模式切换、测速、绕过规则、托盘速率、悬浮球与仪表盘
- [WireGuard 与 Tailscale 端点](./guides/endpoints) — `.conf` 导入导出、Tailscale 身份与 DERP/NAT 观测
- [规则集与路由规则](./guides/rules) — 共享规则集、三层路由、19 种可视化条件与无损 JSON
- [TUN、DNS 与 Hosts](./guides/tun-and-dns) — TUN 参数、DNS 来源策略、Fake-IP 与只读挂载 Hosts
- [插件与 Connect](./guides/plugins) — `.zspkg` 签名沙箱、[插件市场](/marketplace/)与 Connect 概览小组件
- [诊断、备份与排障](./guides/diagnostics-and-troubleshooting) — 设置迁移、`连接`/`设备`、开发者控制台与常见排障

<figure class="product-screenshot product-screenshot--wide">
  <img src="/screenshots/znet-sink-overview-demo.png" alt="ZNet Sink 概览界面" loading="lazy">
  <figcaption>ZNet Sink 概览示意（脱敏演示数据）</figcaption>
</figure>

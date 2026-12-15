# Zero Core

<ProjectMeta project-id="core" />

Zero Core 是一个用 Rust 编写的高性能命令行代理与网络转发内核。它通过一份结构化的 JSON 配置文件驱动，既可以作为桌面端和网关的代理引擎，也可以作为远程代理服务器运行。

## 核心工作流一览

```text
  入站流量 (inbounds / runtime.tun / endpoints)
                     │
                     ▼
     ┌───────────────────────────────┐
     │  静态 Hosts / DNS / Fake-IP   │
     └───────────────┬───────────────┘
                     ▼
     ┌───────────────────────────────┐      控制面 (zero.api.v2 / zero.event.v2)
     │  路由引擎 (30 种条件 / 规则集)  │◄───► 本地 IPC · HTTP/SSE · gRPC · 反向控制链路
     └───────────────┬───────────────┘      + maintenance.notify.v1 运维交接
                     ▼
  出站流量 (outbounds / outbound_groups / endpoints)
```

## 什么时候直接使用 Zero Core？

- 想在 **Linux 服务器、软路由或命令行**直接运行代理服务或透明网关；
- 想基于 `zero.api.v2` / `zero.event.v2` 接入自研前端、管理面板或运维脚本；
- 想精细编排多协议（VLESS / REALITY / Shadowsocks 2022 / Hysteria2 / AnyTLS / TUIC v5 / MASQUE / ShadowTLS v3）或 WireGuard / Tailscale 组网。

::: tip 只想在电脑上用图形界面上网？
桌面日常使用请直接在[项目选型](/projects/)中选择 **ZNet Sink**，它内置可视化配置与内核管理，不需要手写 JSON。
:::

## 阅读导航

- **新手入门**：先跟着 [快速上手：运行第一个代理](./guides/quickstart) 在本机跑通，再看 [安装、平台与自定义构建](./guides/installation) 和 [日常运维与热更新](./guides/operations)。
- **编写配置**：
  - [配置结构与核心字段](./configuration/)（全局架构、模式、出站组与运行时参数）
  - [路由分流与规则集](./configuration/routing)（30 种匹配条件与 ZRS / Rule IR）
  - [TUN、DNS、Fake-IP 与 Hosts](./configuration/tun-dns-hosts)
  - [协议支持与配置示例](./protocols/)（17 种入站/出站、WireGuard/Tailscale 端点与 mTLS/CRL）
- **自动化与集成**：查看 [控制面总览与安全模型](./control-plane/)、[API、反向控制链路与事件参考](./control-plane/api-and-events) 和 [CLI 命令速查](./control-plane/cli)。
- **排障与升级**：查看 [故障排查与常见配置错误](./guides/troubleshooting) 和 [v2 升级与破坏性变更](./control-plane/breaking-changes)。

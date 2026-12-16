# ZBoard

<ProjectMeta project-id="zboard" />

面向自用与轻量分享的 Zero 代理管理面板（Go + Vue + Rust `zrs-compiler`）。核心内置节点管理、协议服务、转发池、权限组、多格式订阅与流量对账；第三方登录、支付通道与 Connect 客户端对接按需通过[插件市场](/marketplace/)安装。

## 架构

```text
  Web 控制台 / 用户前台 (HTTPS)
           │
           ▼
   ┌──────────────────┐       WebSocket 反向控制链路 (/api/zero/control/ws)
   │      ZBoard      │◄══════════════════════════════════════════════════► Zero 节点 (Linux systemd)
   │ (SQLite / MySQL) │   • 一键引导自注册 (无常驻 zboard-agent)                 • api.control.connect
   └────────┬─────────┘   • 配置下发 / 路由诊断 / 设备负载 / 流量上报              • maintenance.notify.v1 免 SSH 升级
            │             • SSH 仅作可选备用或跳板
            ▼
   6 种内置订阅格式 (Zero / Clash·Mihomo / sing-box / Shadowrocket / Quantumult X / v2rayN)
```

## 文档索引

- **部署与运维**：[快速上手](./guides/quickstart) · [部署选项与备份](./guides/installation) · [升级、迁移与站点设置](./guides/maintenance)
- **节点与线路**：[节点接入与免 SSH 维护](./guides/node-management) · [节点协议与证书](./guides/protocol-services) · [代理池与端口转发](./guides/network-fronting)
- **用户与订阅**：[用户、套餐与权限组](./guides/users-and-plans) · [订阅分发与流量对账](./guides/subscriptions-and-traffic)
- **扩展与排障**：[插件安装、信任与登录](./plugins/) · [插件开发与治理](./plugins/development) · [模块、交付与规则兼容](./reference/) · [故障排查](./guides/troubleshooting)

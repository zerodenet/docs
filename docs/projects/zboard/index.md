# ZBoard

<ProjectMeta project-id="zboard" />

ZBoard 是面向**自用与轻量分享**的 Zero 代理服务管理面板，专注简洁易用与低资源占用。你可以用一个 Web 控制台统一管理多台服务器、协议服务、转发入口、权限组、用户订阅与流量对账；支付商业化、第三方登录或客户端深度对接（Connect）则按需通过签名插件扩展。

## 工作架构（v0.0.3 免 SSH 反向控制面）

```text
  管理员 / 用户浏览器
           │ HTTPS
           ▼
   ┌──────────────────┐       WebSocket 反向控制链路 (/api/zero/control/ws)
   │  ZBoard 管理面板  │◄══════════════════════════════════════════════════► Zero 节点 (Linux systemd)
   │ (SQLite / MySQL) │   • 一键引导自注册 (无需常驻 zboard-agent)               • 原生 api.control.connect
   └────────┬─────────┘   • 配置下发 / 路由诊断 / 设备负载 / 流量上报              • maintenance.notify.v1 免 SSH 升级
            │             • SSH 仅作可选备用或跳板
            ▼
   多格式订阅链接（Zero / Clash·Mihomo / sing-box / Shadowrocket / Quantumult X / v2rayN）
```

## v0.0.3 值得关注的亮点

- **免 SSH 一键接入与内核维护**：不再需要把服务器 SSH 密钥长期交给面板。生成临时引导令牌，在节点上执行一条命令即可自注册并建立反向控制通道，后续配置下发、内核升级与一键回滚均可免 SSH 完成。
- **统一协议与转发管理**：直接承载与跳板转发统一收口到 **`节点协议`**，新增或变更协议必须等**节点确认生效**后才会进入公开订阅；**`转发管理`** 提供通用 **`共享代理池`** 与独立的计量 **`端口转发`**。
- **精简 5 域后台导航**：管理端按 **`概览` / `用户` / `交易` / `节点` / `系统`** 五大领域组织，常用设置与运行态收归页内标签，操作路径更短。

## 推荐阅读路径

- **第一次部署**：直接跟着 [快速上手：搭建第一条线路](./guides/quickstart)，用 SQLite + Docker 几分钟跑通完整链路。
- **生产部署与备份**：查看 [部署选项、初始化与存储备份](./guides/installation) 与 [升级、数据库迁移与站点设置](./guides/maintenance)。
- **管理服务器与线路**：查看 [节点接入、免 SSH 维护与生命周期](./guides/node-management)、[节点协议服务与证书](./guides/protocol-services) 和 [转发管理：代理池与端口转发](./guides/network-fronting)。
- **管理用户与订阅**：查看 [日常运营：用户、套餐与权限组](./guides/users-and-plans) 与 [订阅分发、规则筛选与流量对账](./guides/subscriptions-and-traffic)。
- **安装或开发插件**：查看 [插件安装、信任与第三方登录](./plugins/) 与 [插件开发、接口与治理参考](./plugins/development)。
- **遇到问题**：直接看 [故障排查](./guides/troubleshooting)。

<span id="使用场景"></span>
<span id="按任务开始"></span>

# 架构与典型组合

## 1. 桌面代理

```text
应用 / 浏览器 ──► ZNet Sink (系统代理 / TUN) ──► 本机 Zero Core ──► 远程节点
```

- 仅需桌面连网时安装 ZNet Sink 即可，无需部署 ZBoard。
- 服务端启用 Connect 插件时，在 ZNet Sink 安装 Connect 插件即可完成设备授权与托管订阅同步。
- 入口：[ZNet Sink 快速上手](/projects/znet-sink/guides/first-connection)

## 2. 独立内核 / 透明网关

```text
客户端 / 局域网 ──► Zero Core (inbounds / TUN / endpoints → router + DNS → outbounds) ──► 目标网络
```

- 单二进制运行，支持 17 种入站、17 种出站、WireGuard / Tailscale 双向端点与 30 种路由条件。
- 入口：[Zero Core 快速上手](/projects/core/guides/quickstart)

## 3. 自建节点与订阅分发 {#服务运营}

```text
                ┌── 一键引导 + WSS 反向控制链路 ──► 节点 Zero Core (配置下发 / 负载 / 免 SSH 升级)
  ZBoard 面板 ──┤
                └── 6 种格式订阅 (Zero / Clash / sing-box / Shadowrocket / QX / v2rayN) ──► 客户端
```

- 节点通过 `api.control.connect` 主动外连面板 `/api/zero/control/ws`，免常驻 agent，免 SSH 升级回滚。
- 第三方登录、支付通道、Connect 桥接通过[插件市场](/marketplace/)按需安装。
- 入口：[ZBoard 快速上手](/projects/zboard/guides/quickstart)

## 4. WireGuard / Tailscale 组网

```text
本机 (ZNet Sink / Zero Core) ◄══ endpoints (WireGuard / Tailscale) ══► 远程网关 / Tailnet
```

- 端点同时支持 `inbound` / `outbound` 方向，与常规代理规则共存；ZNet Sink 自动从全局绕过规则中扣除端点接管网段。
- 入口：[ZNet Sink 端点](/projects/znet-sink/guides/endpoints) · [Zero Core 协议](/projects/core/protocols/)

## 5. 控制面集成

```text
外部程序 / 监控 / 脚本 ◄── IPC / HTTP·SSE / gRPC / 反向控制链路 ──► Zero Core (zero.api.v2 / zero.event.v2)
```

- 入口：[Zero Core 控制面](/projects/core/control-plane/)

## 数据与升级边界

| 组件 | 本地持久化状态 | 升级影响范围 |
| --- | --- | --- |
| **ZNet Sink** | 界面与网络设置、配置/订阅、客户端维护规则集、已装客户端插件 | 仅客户端本身 |
| **Zero Core** | 配置文件、DNS/Fake-IP 缓存、Tailscale 身份、配额/outbox 状态 | 仅当前主机内核 |
| **ZBoard** | 数据库、上传文件、托管规则集、面板插件、Event Spool、离线内核包 | 仅面板本身，节点内核单独升级 |

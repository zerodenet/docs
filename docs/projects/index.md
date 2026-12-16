<span id="项目"></span>

# 选择项目

三个核心项目彼此独立，按需求选择最小组合即可。

| 场景 | 使用项目 | 入口 |
| --- | --- | --- |
| 桌面端导入订阅、本地配置或 WireGuard / Tailscale | **ZNet Sink** | [快速上手 →](/projects/znet-sink/guides/first-connection) |
| 服务器 / 网关 / 命令行运行 JSON 配置的代理内核 | **Zero Core** | [快速上手 →](/projects/core/guides/quickstart) |
| Web 面板集中管理节点、协议、转发、订阅与流量 | **ZBoard** | [快速上手 →](/projects/zboard/guides/quickstart) |
| 为 ZBoard / ZNet Sink 安装或发布签名插件 | **插件市场** | [插件市场说明 →](/marketplace/) |

## 项目目录

<ProjectCatalog />

## 协作关系

```text
  [ 桌面应用 ] ─► ZNet Sink ◄── 插件市场 (Connect 等)
                      │ 本地 IPC
                      ▼
                 Zero Core (本机) ── 代理 / WireGuard / Tailscale ──► Zero Core (节点)
                                                                            ▲
                                                             反向控制链路 (WSS) / 协议下发
                                                                            │
                                                                         ZBoard
```

详细拓扑与数据边界见 [架构与典型组合](/solutions/)，版本兼容见 [版本与兼容](/progress)。

<span id="项目"></span>

# 选择适合你的工具

ZeroDeNet 由三个职责清晰的项目组成。你可以只用其中一个，也可以把它们串成一套完整的自建网络方案。

## 三十秒选型

| 你现在想做什么 | 选这个项目 | 直接开始 |
| --- | --- | --- |
| 已有订阅、配置或 WireGuard / Tailscale，想在电脑上直接用 | **ZNet Sink**（桌面客户端） | [完成第一次连接 →](/projects/znet-sink/guides/first-connection) |
| 在电脑、网关或服务器上用 JSON 配置文件运行代理内核 | **Zero Core**（代理内核） | [运行第一个代理 →](/projects/core/guides/quickstart) |
| 集中管理多台服务器、协议节点、用户订阅与流量 | **ZBoard**（管理面板） | [搭建第一条可用线路 →](/projects/zboard/guides/quickstart) |

::: tip 常见误区
- **只需要上网？** 安装 **ZNet Sink** 即可，它会自动帮你下载和管理本机 Zero 内核，**不需要**部署 ZBoard。
- **只有一两台自用服务器？** 可以直接部署 **Zero Core**；如果你想要 Web 控制台、免 SSH 一键装节点、多协议与订阅生成，再上 **ZBoard**。
:::

## 项目总览

<ProjectCatalog />

## 它们是如何协同工作的？

```text
  [ 你的电脑 / 浏览器 ]
           │
           ▼
     ZNet Sink (桌面界面)  ◄─── 可选安装 Connect 插件对接面板账户
           │ 本地 IPC
           ▼
     Zero Core (本机内核)  ──── 协议转发 / WireGuard / Tailscale ────► [ 远程节点 (Zero Core) ]
                                                                                  ▲
                                                                   免 SSH 反向控制链路 / 协议下发
                                                                                  │
                                                                           ZBoard (管理面板)
```

想了解完整搭配场景和数据边界，请继续阅读[架构与典型组合](/solutions/)；想查看最新 v0.0.3 变动与版本兼容要求，请看[版本、升级与兼容](/progress)。

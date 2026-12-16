# Zero Core

<ProjectMeta project-id="core" />

Rust 实现的声明式 JSON 驱动网络代理内核（MPL-2.0），面向桌面端底层转发、服务器节点、透明网关与受控集成。

## 数据面与控制面架构

```text
  inbounds / runtime.tun / endpoints (L3 双向)
                     │
                     ▼
     ┌───────────────────────────────┐
     │  hosts / runtime.dns / FakeIP │
     └───────────────┬───────────────┘
                     ▼
     ┌───────────────────────────────┐      zero.api.v2 / zero.event.v2
     │  route (30 种条件 / 规则集)     │◄───► IPC · HTTP/SSE · gRPC · 反向控制链路
     └───────────────┬───────────────┘      + maintenance.notify.v1 运维交接
                     ▼
  outbounds / outbound_groups / endpoints
```

## 文档索引

- **上手与运维**：[快速上手](./guides/quickstart) · [安装与构建特性](./guides/installation) · [运维与热更新](./guides/operations) · [排障与校验错误](./guides/troubleshooting)
- **配置与协议**：[配置结构](./configuration/) · [路由与规则集](./configuration/routing) · [TUN、DNS 与 Hosts](./configuration/tun-dns-hosts) · [协议与 TLS/mTLS](./protocols/)
- **控制面与规范**：[控制面与安全模型](./control-plane/) · [API、反向链路与事件](./control-plane/api-and-events) · [CLI 命令速查](./control-plane/cli) · [v2 破坏性变更](./control-plane/breaking-changes) · [规则格式规范](./reference/rule-formats)

::: info 桌面图形客户端
仅需桌面端图形界面管理订阅与系统代理时，请在[项目选型](/projects/)选择 ZNet Sink。
:::

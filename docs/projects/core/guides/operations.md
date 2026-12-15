# 日常运维与热更新

当 Zero Core 在本机或服务器长期运行时，你可以通过本地 CLI、策略组与热更新完成几乎所有日常操作，无需反复重启进程。

## 用 CLI 控制运行中的内核

默认情况下，`zero` CLI 命令会通过本地 IPC 通道（Unix 为 `$HOME/.zero/control.sock`，Windows 为 `\\.\pipe\zero-control`）与运行中的守护进程通信；如果启动时用了 `--control-socket PATH`，查询命令加上 `--socket PATH` 即可。

```bash
# 查看运行状态与实时流量概要
zero status

# 切换运行模式（rule / direct / global）
zero mode rule
zero mode global proxy-group

# 查看并切换策略组节点
zero policies
zero select auto-group hk-01

# 查看活跃连接与订阅实时事件流
zero flows
zero events
```

完整命令与参数表见 [CLI 命令速查](../control-plane/cli)。

## 配置热更新（Hot Reload）

修改 `config.json` 后，推荐始终遵守**“先校验，再热更”**两步：

```bash
# 1. 离线校验新配置（不影响当前运行进程与本地持久化状态）
zero validate new-config.json

# 2. 通过本地 IPC 原子应用新配置
zero reload new-config.json
```

### 热更新时的安全边界

- **失败自动回滚**：如果新配置在校验或重建阶段失败，Zero Core 会保留原有运行状态并报错，不会中断现有转发。
- **连接平滑切换**：未受影响的监听器和 `api.control.connect` 反向控制链路在无关配置变更时会尽量保持连接；反向控制链路自身变更时会等待在途命令排空后再切换。
- **远端不可变字段**：`api.maintenance`（主机维护交接配置）只能由主机本地配置决定，通过远端 `config.apply` / `config.apply_runtime` 尝试修改会被明确拒绝。

## 出站组与自动测速（`outbound_groups`）

Zero Core 支持 5 种出站策略组，可与路由规则和 `zero select` 配合使用：

| 类型（`type`） | 核心字段 | 行为说明 |
| --- | --- | --- |
| `selector` | `outbounds`, `default?`, `selected?` | 手动选择出口，支持通过 CLI / API 动态切换 |
| `url_test` | `outbounds`, `url?`, `interval_seconds` (默认 300), `tolerance_ms` (默认 0) | 定时测速并自动选用延迟最低的节点；差值在 `tolerance_ms` 内不频繁切换 |
| `fallback` | `outbounds` | 按顺序优先使用靠前的可用节点，故障时自动顺延 |
| `load_balance` | `outbounds`, `strategy` (`"round_robin"` 或 `"random"`), `default?` | 在多个出站之间分摊流量 |
| `relay` | `proxies` | 多跳链式代理，按数组顺序依次串联出口 |

```json
{
  "outbound_groups": [
    {
      "tag": "auto",
      "type": "url_test",
      "outbounds": ["hk-01", "sg-01", "jp-01"],
      "url": "http://www.gstatic.com/generate_204",
      "interval_seconds": 300,
      "tolerance_ms": 50
    },
    {
      "tag": "proxy",
      "type": "selector",
      "outbounds": ["auto", "hk-01", "sg-01", "jp-01"],
      "default": "auto"
    }
  ]
}
```

全局默认测速地址也可以在 `runtime.latency_test_url` 中统一指定。

## 动态管理 TUN

除了在配置文件 `runtime.tun` 中声明式开启外，你也可以在运行中按需动态启停或修复 TUN 路由：

```bash
zero tun start --addr 10.66.0.1/30 --tag tun
zero tun status
zero tun recover   # 排查或恢复系统路由表
zero tun stop
```

## 作为 Linux systemd 服务运行

```ini
[Unit]
Description=Zero Core Proxy Service
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=/usr/local/bin/zero run /etc/zerodenet/config.json
Restart=on-failure
RestartSec=3s
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

::: tip 使用 ZBoard 管理节点？
如果你使用 **ZBoard** 管理服务器节点，无需手写 systemd 单元——使用面板的**一键节点安装向导**会自动安装 `zero.service` 以及免 SSH 维护所需的 `zboard-zero-maintenance.path` / `.service`。
:::

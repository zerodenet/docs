# CLI 命令速查

`zero`（Windows 为 `zero.exe`）既用于启动代理守护进程，也内置了连接本地 IPC 的运维子命令。

## 全局可选参数（IPC 客户端帧预算）

在需要处理超大状态/配置响应时，可在子命令前传入：

- `--control-client-max-frame-bytes BYTES`
- `--control-client-total-max-bytes BYTES`

## 子命令一览

| 命令 | 完整用法 | 说明 |
| --- | --- | --- |
| **`run`** | `zero run [--status-listen HOST:PORT] [--control-socket PATH] [--ipc-hook-socket PATH] [--parent-lifetime-stdin] CONFIG` | 启动 Zero Core 守护进程；`--parent-lifetime-stdin` 供桌面客户端托管生命周期 |
| **`validate`** | `zero validate CONFIG` | 离线隔离校验配置，不启动内核，也不触碰 Fake-IP / 配额持久化文件 |
| **`reload`** | `zero reload CONFIG [--socket PATH]` | 通过 IPC 将新配置热应用到运行中的内核 |
| **`status`** | `zero status [--json] [--socket PATH] [CONFIG]` | 不带 `CONFIG` 时通过 IPC 查询运行状态；传入 `CONFIG` 时静态检查配置 |
| **`mode`** | `zero mode <rule\|direct\|global> [outbound] [--socket PATH]` | 切换运行模式；切到 `global` 时必须指定 `outbound` |
| **`policies`** | `zero policies [--socket PATH]` | 查看当前出站策略组及所选节点 |
| **`select`** | `zero select <group> <target> [--socket PATH]` | 切换 `selector` 策略组的当前出口 |
| **`flows`** | `zero flows [--socket PATH]` | 列出当前活跃连接 |
| **`events`** | `zero events [--socket PATH]` | 持续订阅并输出实时 `zero.event.v2` 事件流 |
| **`tun start`** | `zero tun start --addr IP --tag TAG [--name NAME] [--mask MASK] [--secondary-addr CIDR] [--mtu MTU] [--include-cidr CIDR]... [--exclude-cidr CIDR]... [--no-auto-route] [--single-stack] [--no-strict-route] [--no-dns-hijack] [--socket PATH]` | 动态启动 TUN 虚拟网卡（`auto_route`、`dual_stack`、`strict_route`、`dns_hijack` 默认开启） |
| **`tun stop`** | `zero tun stop [--socket PATH]` | 停止运行中的 TUN |
| **`tun status`** | `zero tun status [--socket PATH]` | 查询当前 TUN 状态 |
| **`tun recover`** | `zero tun recover [--socket PATH]` | 审计并恢复 TUN 系统路由 |
| **`connector state`** | `zero connector state [--json] CONFIG` | 检查持久化 outbox / JSONL / 主体配额状态（需启用 `event-dispatcher` 特性） |
| **`build-info`** | `zero build-info`（别名 `build_info`、`version`、`-V`、`--version`） | 输出 `build_id`、特性列表、`protocol_capabilities`、`binary_sha256` 与 Git 信息 |
| **`help`** | `zero help`（别名 `-h`、`--help`） | 输出命令行帮助 |

## 默认本地 IPC 路径

未指定 `--control-socket` / `--socket` 时，默认使用：
- **Linux / macOS**：`$HOME/.zero/control.sock`
- **Windows**：`\\.\pipe\zero-control`

# CLI 命令速查

`zero`（Windows 为 `zero.exe`）用于启动守护进程及通过本地 IPC 操控运行中的内核。

## 全局可选参数（IPC 客户端帧预算）

可在子命令前传入：
- `--control-client-max-frame-bytes BYTES`
- `--control-client-total-max-bytes BYTES`

## 子命令一览

| 命令 | 完整用法 | 说明 |
| --- | --- | --- |
| **`run`** | `zero run [--status-listen HOST:PORT] [--control-socket PATH] [--ipc-hook-socket PATH] [--maintenance-dir PATH] [--parent-lifetime-stdin] CONFIG` | 启动守护进程；`--maintenance-dir` 为主机侧进程不可变维护交接目录；`--parent-lifetime-stdin` 供客户端托管生命周期 |
| **`validate`** | `zero validate CONFIG` | 离线隔离校验配置，不触碰运行态与本地持久化状态 |
| **`reload`** | `zero reload CONFIG [--socket PATH]` | 通过 IPC 原子热应用配置 |
| **`health`** | `zero health [--json] [--socket PATH]` | 通过 IPC 查询实时 `HealthSnapshot` JSON（5 秒超时）；退出码：`0` 健康、`1` 非健康、`2` IPC 连接/超时/解析失败 |
| **`status`** | `zero status [--json] [--socket PATH] [CONFIG]` | 不带 `CONFIG` 时通过 IPC 查询运行状态；传入 `CONFIG` 时静态检查配置 |
| **`mode`** | `zero mode <rule\|direct\|global> [outbound] [--socket PATH]` | 切换运行模式；`global` 必须指定 `outbound` |
| **`policies`** | `zero policies [--socket PATH]` | 查看策略组与当前出口 |
| **`select`** | `zero select <group> <target> [--socket PATH]` | 切换 `selector` 策略组出口 |
| **`flows`** | `zero flows [--socket PATH]` | 列出当前活跃连接 |
| **`events`** | `zero events [--socket PATH]` | 订阅实时 `zero.event.v2` 事件流 |
| **`tun start`** | `zero tun start --addr IP --tag TAG [--name NAME] [--mask MASK] [--secondary-addr CIDR] [--mtu MTU] [--include-cidr CIDR]... [--exclude-cidr CIDR]... [--no-auto-route] [--single-stack] [--no-strict-route] [--no-dns-hijack] [--socket PATH]` | 动态拉起 TUN（`auto_route`、`dual_stack`、`strict_route`、`dns_hijack` 默认开启） |
| **`tun stop`** | `zero tun stop [--socket PATH]` | 停止 TUN |
| **`tun status`** | `zero tun status [--socket PATH]` | 查询 TUN 状态 |
| **`tun recover`** | `zero tun recover [--socket PATH]` | 审计并恢复 TUN 系统路由 |
| **`connector state`** | `zero connector state [--json] CONFIG` | 检查 outbox / JSONL / 主体配额状态（需 `event-dispatcher` 特性） |
| **`build-info`** | `zero build-info [--json]`（别名 `build_info`、`version`、`-V`、`--version`） | 输出 `product`、`version`、`build_id`、`git_commit`、`target`、`os`/`arch`/`abi`、`features`、`protocol_capabilities`、`binary_sha256`（Linux 哈希 `/proc/self/exe`） |
| **`help`** | `zero help`（别名 `-h`、`--help`） | 输出命令行帮助 |

## 默认本地 IPC 路径

- **Linux / macOS**：`$HOME/.zero/control.sock`
- **Windows**：`\\.\pipe\zero-control`

# 故障排查

## 面板启动与升级

| 现象 | 处理 |
| --- | --- |
| **Compose 启动报缺少变量** | 补全 5 项必填变量：`ZBOARD_IMAGE_TAG`、`ZBOARD_EXTERNAL_NETWORK`、`ZBOARD_DATA_SOURCE`、`ZBOARD_JWT_SECRET`、`ZBOARD_CREDENTIAL_ENCRYPTION_KEY`，确认外部网络已创建。 |
| **`/readyz` 返回 `503`** | 检查 `docker compose logs zboard`：核对 MySQL DSN 或 SQLite `./data` 权限，确认已执行 `prepare-host-dirs.sh`。 |
| **升级后上传内核/文件报权限错误** | 同步新版 `deploy/docker/` 并重跑 `sh ./prepare-host-dirs.sh` 补齐 `kernel-uploads` 等挂载。 |
| **重启后节点凭据/插件配置解密失败** | `ZBOARD_CREDENTIAL_ENCRYPTION_KEY` 被更改，需恢复原密钥或配套备份。 |

## 节点接入与免 SSH 维护

| 现象 | 处理 |
| --- | --- |
| **一键安装报令牌无效/过期** | `zbt_` 令牌过期或达到最大次数，重新在 **`一键安装命令`** 签发。 |
| **反向控制通道始终离线** | 1. 核对 **`站点设置`** 的外部 HTTPS Site URL；2. 确认反代放行 `/api/zero/control/ws` 的 WebSocket `Upgrade`/`Connection` 头；3. 节点执行 `journalctl -u zero -n 50`。 |
| **无法免 SSH 升级内核** | 需节点本地配置已开 `api.maintenance` 且内核宣告 `maintenance.notify.v1`；检查 `zboard-zero-maintenance.path` 状态，老节点先用 SSH 升一次或重跑一键脚本。 |
| **免 SSH 升级中途失败** | `zboard-zero-manage` 独立运行，健康校验失败自动从 `/var/lib/zerodenet/backups/` 回滚；也可在 **`内核`** 标签手动点击 **`回滚上一版本`**。 |

## 协议、订阅与流量

| 现象 | 处理 |
| --- | --- |
| **新建协议在订阅中不可见** | 1. 检查协议发布是否已被节点确认 SHA-256；2. 核对协议权限组已加入套餐 **`节点组`**；3. `Hysteria 2`/`Mieru` 需至少 1 条有效凭据才会启动。 |
| **连上节点但无外网** | 在节点诊断弹窗运行 **`路由诊断 (trace_route)`**；若出口指向 **`共享代理池`**，检查 **`节点已下发 RAW`** 与上游可用性。 |
| **流量统计为 0** | 核对 **`节点连接`** / **`反向控制通道`** 在线状态、宿主机 Event Spool 剩余空间及 **`系统 → 运行状态`** 结算任务。 |
| **图表无 24h 前分钟级数据** | 设计如此（保留 24h 分钟 / 30d 小时 / 365d UTC 日）；配额与 **`明细与对账`** 独立于图表保留期。 |

## 插件

| 现象 | 处理 |
| --- | --- |
| **升级插件报签名密钥变化被拒** | 公钥固定保护；核实官方轮换公告与 `trusted_publishers` 配置前勿强行覆盖。 |
| **启用后异常或无响应** | 查看插件详情 **`运行日志`**（最近 200 行）并点 **`测试已保存配置`**；多实例确认当前实例持有插件执行租约。 |
| **关站注册后 OIDC 无法登录** | 预期行为：未绑定账号禁止借 OIDC 自动注册，已绑定账号可正常登录。 |

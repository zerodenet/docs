# 升级、数据库迁移与站点设置

本页说明如何安全升级 ZBoard 容器、使用在线数据库迁移工具、调优事件缓冲（Event Spool），以及配置站点基础信息、邮件与公告。

## 安全升级流程 {#upgrade}

::: warning 不要只改镜像标签！
只修改 `.env.release` 中的 `ZBOARD_IMAGE_TAG` **不会**自动把新版本新增的目录挂载（例如 `kernel-uploads`、`files`、`plugins`）补进旧的 `docker-compose.release.yml`。升级前务必同步最新 Compose 文件并运行 `prepare-host-dirs.sh`。
:::

1. **完整备份**：按 [备份与恢复单元](./installation#备份与恢复单元) 备份数据库、`.env.release` 与宿主机持久目录。
2. **同步新版本部署文件**：拉取目标 Release 标签对应的 `deploy/docker/` 文件（保留你现有的 `.env.release` 中的所有密钥不变）。
3. **更新标签并补齐目录**：将 `.env.release` 中的 `ZBOARD_IMAGE_TAG` 改为新标签，然后执行：
   ```bash
   sh ./prepare-host-dirs.sh
   docker compose -f docker-compose.release.yml --env-file .env.release config --quiet
   docker compose -f docker-compose.release.yml --env-file .env.release pull
   docker compose -f docker-compose.release.yml --env-file .env.release up -d
   ```
   *(SQLite 部署请同时附带 `-f docker-compose.sqlite.yml`。)*
4. **验证**：检查 `curl --fail http://127.0.0.1:8080/readyz`，登录后台核对节点在线状态、订阅下载与流量统计。

## 在线数据库维护与运行状态

在左侧栏进入 **`系统 → 运行状态`**，通过顶部标签页可一站式查看：

- **`运行状态`**（`/admin/runtime-jobs`）：实时查看后台周期任务健康度；
- **`任务记录`**（`/admin/tasks`）：追踪节点发布、证书续期与维护任务执行历史；
- **`系统维护`**（`/admin/maintenance`）：支持在线检查数据库迁移状态与预检（Preflight），用于安全地执行或验证跨库迁移（如 SQLite ↔ MySQL）。

## Zero 事件缓冲（Event Spool）调优

ZBoard 默认使用文件级事件缓冲（`ZBOARD_ZERO_EVENT_SPOOL_MODE=file`，默认启用 `zstd` 压缩与自动压实），在数据库短暂维护或流量尖峰时保证节点上报不丢失。

常用环境变量（均有开箱即用的默认值，仅在大规模节点场景按需调整）：

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `ZBOARD_ZERO_EVENT_SPOOL_COMPRESSION_ENABLED` | `true` | 是否压缩落盘分片 |
| `ZBOARD_ZERO_EVENT_SPOOL_COMPRESSION_ALGORITHM` | `zstd` | 可选 `zstd` / `lz4` / `none` |
| `ZBOARD_ZERO_EVENT_SPOOL_MAX_BYTES` | `5368709120` (5 GiB) | 缓冲目录最大配额 |
| `ZBOARD_ZERO_EVENT_SPOOL_WARNING_RATIO` / `COMPACT_RATIO` / `EMERGENCY_RATIO` | `0.75` / `0.85` / `0.95` | 告警、压实与紧急回收水位 |
| `ZBOARD_ZERO_EVENT_SPOOL_COMPACTION_ENABLED` | `true` | 是否启用流更新与节点统计压实 |

## 站点设置、邮件与公告

v0.0.3 将原本分散的后台配置统一收归到 **`系统 → 系统设置`** 工作区（通过页内顶部标签切换）：

| 标签页 | 主要配置内容 |
| --- | --- |
| **`站点设置`** | 站点名称、品牌 Logo、外部 HTTPS **Site URL**（节点回调与订阅根地址） |
| **`注册设置`** | 是否开放公开注册、邀请码/注册码策略、邮箱验证要求（该策略同样约束第三方 OIDC 登录的新用户注册） |
| **`邮件通知`** | SMTP 服务器、端口、TLS 与发件人信息，用于注册验证、密码重置与重要系统通知 |
| **`服务条款`** | 编辑并发布条款/隐私/退款文档（发布后公开导航会自动显示 **`文档`** 入口，对应 `/terms`、`/privacy`、`/refund`） |
| **`运行参数`** | 面板级运行策略与超时参数 |
| **`菜单管理`** | 调整后台、用户前台与公开页导航可见性 |

- **发布公告**：进入 **`用户 → 站点公告`** 创建或置顶公告，用户会在前台 **`帮助 → 公告`**（以及已安装 Connect 插件的 ZNet Sink 概览小组件中）即时收到提醒。
- **操作审计**：进入 **`系统 → 操作记录`**（含 **`操作记录`** 与 **`管理员操作`** 两个标签）可审计所有敏感后台变更。

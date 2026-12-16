# 升级、迁移与站点设置

## 容器升级流程 {#upgrade}

仅修改 `ZBOARD_IMAGE_TAG` 不会自动补齐新版 Compose 新增的目录挂载（如 `kernel-uploads`、`files`、`plugins`）。按以下顺序升级：

1. 完成 [一致性备份单元](./installation#备份与恢复单元) 备份。
2. 同步目标 Release 标签的 `deploy/docker/` 文件，保留原有 `.env.release` 密钥不变，仅更新 `ZBOARD_IMAGE_TAG`。
3. 补齐目录并重建容器（SQLite 部署附加 `-f docker-compose.sqlite.yml`）：
   ```bash
   sh ./prepare-host-dirs.sh
   docker compose -f docker-compose.release.yml --env-file .env.release config --quiet
   docker compose -f docker-compose.release.yml --env-file .env.release pull
   docker compose -f docker-compose.release.yml --env-file .env.release up -d
   ```
4. 验证 `curl --fail http://127.0.0.1:8080/readyz`、后台登录、节点在线、订阅下载与流量上报。

## 运行状态与在线数据库迁移

左侧栏 **`系统 → 运行状态`** 包含 3 个页内标签：
- **`运行状态`**（`/admin/runtime-jobs`）：周期后台任务健康度；
- **`任务记录`**（`/admin/tasks`）：节点发布、证书续期与维护任务流水；
- **`系统维护`**（`/admin/maintenance`）：在线数据库迁移预检与状态（`/api/v1/admin/database-migrations/{status,preflight}`）。

## Event Spool 参数

默认 `ZBOARD_ZERO_EVENT_SPOOL_MODE=file`（回滚开关 `legacy`），启用 `zstd` 压缩与自动压实：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `ZBOARD_ZERO_EVENT_SPOOL_COMPRESSION_ENABLED` / `_ALGORITHM` | `true` / `zstd` | 可选 `zstd` \| `lz4` \| `none` |
| `ZBOARD_ZERO_EVENT_SPOOL_MAX_BYTES` | `5368709120` (5 GiB) | Spool 容量上限 |
| `..._WARNING_RATIO` / `COMPACT_RATIO` / `EMERGENCY_RATIO` | `0.75` / `0.85` / `0.95` | 告警/压实/紧急水位 |
| `ZBOARD_ZERO_EVENT_SPOOL_COMPACTION_ENABLED` | `true` | 流更新与节点统计压实 |

## 站点设置与公告审计

- **`系统 → 系统设置`**（6 个页内标签）：`站点设置`（名称/Logo/Site URL）、`注册设置`（开关/邀请码/邮箱验证，同步约束第三方 OIDC 注册）、`邮件通知`（SMTP）、`服务条款`（发布后公开导航显示 `文档`，`/terms` `/privacy` `/refund` 自动重定向）、`运行参数`、`菜单管理`。
- **`用户 → 站点公告`**：发布公告至用户前台 **`帮助 → 公告`** 及 Connect 客户端消息。
- **`系统 → 操作记录`**：含 **`操作记录`** 与 **`管理员操作`** 审计日志。

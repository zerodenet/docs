# 部署选项与备份

## Docker Compose 文件（`deploy/docker/`）

| 文件 | 用途 |
| --- | --- |
| `docker-compose.release.yml` | 生产镜像（`ghcr.io/zerodenet/zboard:${ZBOARD_IMAGE_TAG}`，`linux/amd64`），加入外部网络 `${ZBOARD_EXTERNAL_NETWORK}` |
| `docker-compose.sqlite.yml` | SQLite 叠加层（挂载 `./data` → `/var/lib/zboard/data`），与 `release.yml` 组合使用 |
| `docker-compose.blue-green.yml` | 蓝绿模板（`mysql:8.4`、`zboard-blue`、`zboard-green` `standby` profile、`nginx:1.27-alpine`） |
| `docker-compose.yml` | 本地源码构建 |

## 环境变量（`.env.release`）

### 必填（为空时 Compose 拒绝启动）
- `ZBOARD_IMAGE_TAG`
- `ZBOARD_EXTERNAL_NETWORK`
- `ZBOARD_DATA_SOURCE`（MySQL DSN 或 `/var/lib/zboard/data/zboard.db`）
- `ZBOARD_JWT_SECRET`（至少 32 字节，`openssl rand -hex 32`）
- `ZBOARD_CREDENTIAL_ENCRYPTION_KEY`（加密存储的节点/SSH/供应商/插件凭据，**丢失无法解密**）

### 常用可选项

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `ZBOARD_ENVIRONMENT` | `production` | `production` \| `development` \| `test` |
| `ZBOARD_HTTP_BIND` / `ZBOARD_HTTP_PORT` | `127.0.0.1` / `8080` | 监听地址与端口 |
| `ZBOARD_PULL_POLICY` | `always` | 离线 `docker load` 时改 `missing` |
| `ZBOARD_DATABASE_DRIVER` | `mysql` | `mysql` \| `sqlite` |
| `ZBOARD_DATABASE_MAX_OPEN_CONNECTIONS` / `IDLE` | `8` / `2` | SQLite 强制 `1` / `1` |
| `ZBOARD_BOOTSTRAP_ADMIN_EMAIL` / `_PASSWORD` | 空 | 留空走 `/setup`；成对填写，生产密码 ≥ 16 字节，不覆盖已有管理员 |
| `ZBOARD_ZERO_KERNEL_CONTRACT` | `legacy` | `legacy` \| `native-local` \| `native-local-mieru`（原生模式需配 `ZBOARD_ZERO_LOCAL_VERSION`） |
| `ZBOARD_PLUGIN_CATALOG_URL` | 空 | [插件市场](/marketplace/)静态接口 URL（如 `https://plugins.zerodenet.org/api/plugins/zboard/stable.json`） |

## MySQL 部署差异

在 `.env.release` 中设置（启动时**不加** `-f docker-compose.sqlite.yml`）：

```bash
ZBOARD_DATABASE_DRIVER=mysql
ZBOARD_DATA_SOURCE="zboard:PASSWORD@tcp(mysql:3306)/zboard?charset=utf8mb4&parseTime=true&loc=UTC"
```

## 宿主机持久化目录（`prepare-host-dirs.sh`）

首次启动与每次跨版本升级前执行 `sh ./prepare-host-dirs.sh`：

| 环境变量 | 默认路径 & 权限 | 容器挂载点 | 用途 |
| --- | --- | --- | --- |
| `ZBOARD_FILE_HOST_DIR` | `./files` (`0700`) | `/var/lib/zboard/files` (`rw`) | Logo、图标、工单附件 |
| `ZBOARD_PLUGIN_HOST_DIR` | `./plugins` (`0700`) | `/var/lib/zboard/plugins` (`rw`) | 已装 `.zbplugin` |
| `ZBOARD_ZERO_ARTIFACT_HOST_DIR` | `./artifacts` (`0755`) | `/var/lib/zboard/artifacts` (`ro`) | 可信 Zero 二进制与校验文件 |
| `ZBOARD_MANAGED_RULE_HOST_DIR` | `./managed-rules` (`0750`) | `/var/lib/zboard/artifacts/rules` (`rw`) | 托管规则集 IR 与 ZRS |
| `ZBOARD_KERNEL_UPLOAD_HOST_DIR` | `./kernel-uploads` (`0750`) | `/var/lib/zboard/artifacts/kernel-uploads` (`rw`) | 离线上传的内核与维护包 |
| `ZBOARD_ZERO_EVENT_SPOOL_HOST_DIR` | `./zero-events` (`0750`) | `/var/lib/zboard/zero-events` (`rw`) | Zero 事件文件缓冲 |
| `ZBOARD_DATABASE_HOST_DIR` | `./data` (`0750`) | `/var/lib/zboard/data` (`rw`) | 仅 SQLite |

::: warning 多实例 / 蓝绿约束
蓝绿实例可共享 `files`、`plugins`、`artifacts`、`managed-rules`、`kernel-uploads`，但必须隔离 Event Spool（`ZBOARD_ZERO_EVENT_SPOOL_BLUE_HOST_DIR` / `..._GREEN_HOST_DIR`）。同库同时仅一个实例持有插件执行租约（1 分钟心跳）。
:::

## 健康接口与备份单元 {#备份与恢复单元}

- **探针**：`GET /healthz`（存活）、`GET /readyz`（含 DB 检查，Docker healthcheck 使用）、`GET /api/v1/version`。
- **一致性备份单元（6 项同步备份）**：
  1. 数据库（MySQL dump 或 SQLite `ZBOARD_DATABASE_HOST_DIR`）
  2. `.env.release`（含 `ZBOARD_CREDENTIAL_ENCRYPTION_KEY`、`ZBOARD_JWT_SECRET`）
  3. `ZBOARD_FILE_HOST_DIR`
  4. `ZBOARD_MANAGED_RULE_HOST_DIR`
  5. `ZBOARD_PLUGIN_HOST_DIR`
  6. `ZBOARD_ZERO_EVENT_SPOOL_HOST_DIR`（及 `ZBOARD_KERNEL_UPLOAD_HOST_DIR`）

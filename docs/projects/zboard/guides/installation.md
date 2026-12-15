# 部署选项、初始化与存储备份

本页覆盖 ZBoard 的所有生产部署方式（SQLite / MySQL / 蓝绿部署）、完整环境变量、宿主机持久化目录规范以及原子备份与恢复方案。

## Docker Compose 文件选型（`deploy/docker/`）

| 文件 | 用途 | 说明 |
| --- | --- | --- |
| `docker-compose.release.yml` | **生产发布基础文件** | 拉取 `ghcr.io/zerodenet/zboard:${ZBOARD_IMAGE_TAG}`（`linux/amd64`），加入外部网络 `${ZBOARD_EXTERNAL_NETWORK}`，不自动创建数据库容器 |
| `docker-compose.sqlite.yml` | **SQLite 叠加文件** | 挂载 `${ZBOARD_DATABASE_HOST_DIR:-./data}` → `/var/lib/zboard/data`；与 `release.yml` 组合使用 |
| `docker-compose.blue-green.yml` | **蓝绿零停机模板** | 内含 `mysql:8.4`、`zboard-blue`、`zboard-green`（`standby` profile）与 `nginx:1.27-alpine` |
| `docker-compose.yml` | 本地源码构建 | 适合开发自构建 |

## 核心环境变量（`.env.release`）

### 必填变量（为空时 Compose 会拒绝启动）
- `ZBOARD_IMAGE_TAG`：镜像版本标签（如 `v0.0.3-dev.202612110951`）。
- `ZBOARD_EXTERNAL_NETWORK`：已存在的 Docker 外部网络名。
- `ZBOARD_DATA_SOURCE`：数据库连接串（MySQL DSN 或 SQLite 路径 `/var/lib/zboard/data/zboard.db`）。
- `ZBOARD_JWT_SECRET`：JWT 签名密钥（至少 32 字节，使用 `openssl rand -hex 32` 生成）。
- `ZBOARD_CREDENTIAL_ENCRYPTION_KEY`：加密数据库中所有节点凭据、SSH 密钥、外部供应商与插件配置的核心密钥。**一旦丢失，已保存的加密凭据将无法解密！**

### 常用可选变量

| 变量名 | 默认值 / 可选值 | 说明 |
| --- | --- | --- |
| `ZBOARD_ENVIRONMENT` | `production` | `production` / `development` / `test` |
| `ZBOARD_HTTP_BIND` / `ZBOARD_HTTP_PORT` | `127.0.0.1` / `8080` | 宿主机监听地址与端口 |
| `ZBOARD_PULL_POLICY` | `always` | 从仓库拉取用 `always`；离线 `docker load` 后改 `missing` |
| `ZBOARD_DATABASE_DRIVER` | `mysql` | `mysql` 或 `sqlite` |
| `ZBOARD_DATABASE_MAX_OPEN_CONNECTIONS` | `8`（范围 `1..256`） | SQLite 模式强制为 `1` |
| `ZBOARD_DATABASE_MAX_IDLE_CONNECTIONS` | `2` | SQLite 模式强制为 `1` |
| `ZBOARD_BOOTSTRAP_ADMIN_EMAIL` / `..._PASSWORD` | 空 | 留空时走浏览器 `/setup`；若填写则必须成对提供，生产密码不少于 16 字节，且不会覆盖已有管理员 |
| `ZBOARD_ZERO_KERNEL_CONTRACT` | `legacy` | `legacy` / `native-local` / `native-local-mieru`（开启原生本地契约时需配 `ZBOARD_ZERO_LOCAL_VERSION`） |
| `ZBOARD_PLUGIN_CATALOG_URL` | 空 | 插件市场公开 HTTPS 目录地址 |

## MySQL 生产部署示例

如果已有独立的 MySQL 8.x 实例（假设接入同一个外部网络 `zboard_backend`），在 `.env.release` 中设置：

```bash
ZBOARD_DATABASE_DRIVER=mysql
ZBOARD_DATA_SOURCE="zboard:STRONG_DB_PASSWORD@tcp(mysql:3306)/zboard?charset=utf8mb4&parseTime=true&loc=UTC"
```

初始化目录并启动（无需叠加 `docker-compose.sqlite.yml`）：

```bash
sh ./prepare-host-dirs.sh
docker compose -f docker-compose.release.yml --env-file .env.release up -d
```

## 宿主机持久化目录（`prepare-host-dirs.sh`）

首次启动以及每次跨版本升级前，务必执行 `sh ./prepare-host-dirs.sh`。它会按严格权限准备以下目录：

| 宿主机目录（环境变量） | 默认路径 & 权限 | 容器挂载点 | 用途 |
| --- | --- | --- | --- |
| `ZBOARD_FILE_HOST_DIR` | `./files` (`0700`) | `/var/lib/zboard/files` (`rw`) | Logo、图标与工单附件 |
| `ZBOARD_PLUGIN_HOST_DIR` | `./plugins` (`0700`) | `/var/lib/zboard/plugins` (`rw`) | 已安装的 `.zbplugin` 插件包 |
| `ZBOARD_ZERO_ARTIFACT_HOST_DIR` | `./artifacts` (`0755`) | `/var/lib/zboard/artifacts` (**`ro`**) | 可信 Zero 静态二进制与校验文件（只读） |
| `ZBOARD_MANAGED_RULE_HOST_DIR` | `./managed-rules` (`0750`) | `/var/lib/zboard/artifacts/rules` (`rw`) | 托管规则集 Zero Rule IR 与编译后 ZRS |
| `ZBOARD_KERNEL_UPLOAD_HOST_DIR` | `./kernel-uploads` (`0750`) | `/var/lib/zboard/artifacts/kernel-uploads` (`rw`) | 浏览器上传的离线内核包与维护产物 |
| `ZBOARD_ZERO_EVENT_SPOOL_HOST_DIR` | `./zero-events` (`0750`) | `/var/lib/zboard/zero-events` (`rw`) | Zero 事件文件缓冲（Spool） |
| `ZBOARD_DATABASE_HOST_DIR` | `./data` (`0750`) | `/var/lib/zboard/data` (`rw`) | 仅 SQLite 模式使用 |

::: warning 蓝绿部署必须隔离 Event Spool
使用 `docker-compose.blue-green.yml` 时，`files`、`plugins`、`artifacts`、`managed-rules`、`kernel-uploads` 可以在蓝绿实例间共享，但 **Zero Event Spool 必须严格隔离**（分别挂载 `ZBOARD_ZERO_EVENT_SPOOL_BLUE_HOST_DIR` 与 `ZBOARD_ZERO_EVENT_SPOOL_GREEN_HOST_DIR`）。另外，同一数据库在同一时刻只有**一个实例**持有插件执行租约（1 分钟心跳）。
:::

## 健康检查接口

- `GET /healthz`：存活探针（返回 `{"service":"zboard","ready":true}`）。
- `GET /readyz`：就绪探针，检查数据库连通性（就绪返回 `200` `{"service":"zboard","ready":true,"db":true}`，不可用返回 `503`）。
- `GET /api/v1/version`：返回当前面板版本、`zero_kernel_contract` 与 `protocol_capabilities`。

## 备份与恢复单元 {#备份与恢复单元}

请将以下 **6 项作为一个完整一致的恢复单元**同步备份（建议在低峰期或先短暂停服后备份，避免数据库与文件状态错位）：

1. **数据库**：MySQL `mysqldump` 逻辑备份，或 SQLite 的 `ZBOARD_DATABASE_HOST_DIR`；
2. **配置文件与密钥**：`.env.release`（尤其是 `ZBOARD_CREDENTIAL_ENCRYPTION_KEY` 与 `ZBOARD_JWT_SECRET`）；
3. **上传文件**：`ZBOARD_FILE_HOST_DIR`；
4. **托管规则集**：`ZBOARD_MANAGED_RULE_HOST_DIR`；
5. **插件目录**：`ZBOARD_PLUGIN_HOST_DIR`；
6. **事件缓冲与离线内核**：`ZBOARD_ZERO_EVENT_SPOOL_HOST_DIR`（以及若保存了离线内核包的 `ZBOARD_KERNEL_UPLOAD_HOST_DIR`）。

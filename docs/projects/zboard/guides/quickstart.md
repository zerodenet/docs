# 快速上手

使用 Docker Compose + SQLite 完成单机部署、免 SSH 一键接入节点、发布首条协议与订阅验证。需使用 MySQL 或蓝绿部署见 [部署选项与备份](./installation)。

## 前置条件

- **面板主机**：Linux `amd64`，已装 Docker Engine、Docker Compose 插件、Git、OpenSSL，并具备指向 `127.0.0.1:8080` 的 HTTPS 反向代理（需放行 WebSocket 升级头）。
- **代理节点**：`Linux x86_64 + systemd` 服务器（可与面板同机，端口勿冲突）。

## 1. 部署面板（SQLite）

从 [ZBoard Releases](https://github.com/zerodenet/zboard/releases) 选取版本标签并拉取部署文件：

```bash
read -r -p 'Release 标签（如 v0.0.3-dev.202612230740）：' ZBOARD_VERSION
git clone --branch "$ZBOARD_VERSION" --depth 1 https://github.com/zerodenet/zboard.git
cd zboard/deploy/docker
```

生成 `.env.release`、创建外部网络与宿主机目录：

```bash
umask 077
cat > .env.release <<EOF
COMPOSE_PROJECT_NAME=zboard
ZBOARD_IMAGE_TAG=${ZBOARD_VERSION}
ZBOARD_PULL_POLICY=always
ZBOARD_HTTP_BIND=127.0.0.1
ZBOARD_HTTP_PORT=8080
ZBOARD_EXTERNAL_NETWORK=zboard_backend
ZBOARD_DATABASE_DRIVER=sqlite
ZBOARD_DATA_SOURCE=/var/lib/zboard/data/zboard.db
ZBOARD_DATABASE_HOST_DIR=./data
ZBOARD_JWT_SECRET=$(openssl rand -hex 32)
ZBOARD_CREDENTIAL_ENCRYPTION_KEY=$(openssl rand -hex 32)
EOF

docker network inspect zboard_backend >/dev/null 2>&1 || docker network create zboard_backend
ZBOARD_DATABASE_DRIVER=sqlite sh ./prepare-host-dirs.sh
```

启动并检查 `/readyz`：

```bash
docker compose -f docker-compose.release.yml -f docker-compose.sqlite.yml --env-file .env.release config --quiet
docker compose -f docker-compose.release.yml -f docker-compose.sqlite.yml --env-file .env.release pull
docker compose -f docker-compose.release.yml -f docker-compose.sqlite.yml --env-file .env.release up -d
curl --fail http://127.0.0.1:8080/readyz
```

返回 `{"service":"zboard","ready":true,"db":true}` 后，将外部 HTTPS 域名反代至 `http://127.0.0.1:8080`（容器反代同网访问 `http://zboard:8080`）。

## 2. 初始化管理员

1. 访问 `https://<面板域名>/setup` 创建首个管理员账号。
2. 进入 **`系统 → 系统设置 → 站点设置`**，将 **Site URL** 设为真实外部 **`https://`** 地址（引导脚本与反向控制链路强制要求 HTTPS，仅回环地址允许 HTTP）。

## 3. 免 SSH 一键接入节点

1. **`节点 → 服务器管理`** → **`添加服务器`**。
2. 点击节点操作栏 **`一键安装命令`**，勾选 **`启用反向主动控制链路`**（可选 **`安装后自动启用 BBR 网络优化`**），生成单次有效、通过 `Authorization: Bearer` 鉴权的安装命令。
3. 在代理节点执行（Zero 二进制由面板缓存中转，节点无需访问 GitHub；如需重试可点击 **`重新生成安装命令`**）：
   ```bash
   curl -fsSL -H 'Authorization: Bearer zbt_<令牌>' "https://<面板域名>/api/zero/bootstrap/script?node_id=<id>" | sudo sh
   ```
4. 弹窗每 4 秒自动轮询，显示 **`节点已上线并建立反向控制通道`** 即完成。

## 4. 创建权限组与协议服务

1. **`节点 → 权限组`** 新建权限组。
2. **`节点 → 节点协议`** → **`创建协议服务`**（3 步向导）：选定节点（`关联落地服务` 留空）、配置协议/端口与权限组、保存发布。
3. 等待节点回执确认配置 SHA-256（未确认的协议不会暴露到公开订阅）。

## 5. 分配订阅并验证

1. **`交易 → 套餐管理`** 创建套餐，绑定对应 **`节点组`**，新增 SKU 并设为 **`已发布`**。
2. 在 **`交易 → 订单管理`** 为账号分配该套餐（或前台免费开通）。
3. 前台 **`我的服务 → 连接设备`** 点击 **`生成订阅链接`** 导入客户端；连接访问后在 **`节点 → 流量与对账`** 确认流量上报。

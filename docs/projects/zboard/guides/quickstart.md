# 快速上手：搭建第一条可用线路

本页带你完成最小化闭环：**Docker + SQLite 启动面板 → 初始化管理员 → 免 SSH 一键接入第一台节点 → 创建协议服务 → 分配订阅并在客户端验证连接与流量上报**。

## 开始前准备

- **面板主机**：Linux `amd64`，已安装 Docker Engine、Docker Compose 插件、Git 和 OpenSSL，并配置好 HTTPS 反向代理指向本机 `127.0.0.1:8080`。
- **代理节点**：一台 `Linux x86_64 + systemd` 服务器（可与面板同机，注意端口不冲突）。
- **测试客户端**：Zero / ZNet Sink、Clash/Mihomo 或 sing-box 任一客户端。

::: tip 需要复用已有 MySQL 或蓝绿发布？
下面使用零依赖的 **SQLite** 方式上手；生产环境使用 MySQL 请先看 [部署选项、初始化与存储备份](./installation)，启动后回到本页第 2 步继续即可。
:::

## 第 1 步：部署并启动 ZBoard

在 [ZBoard Releases](https://github.com/zerodenet/zboard/releases) 选好要部署的版本标签（如 `v0.0.3-...`），在面板主机终端执行：

```bash
read -r -p '请输入 Release 标签（例如 v0.0.3-dev.202612110951）：' ZBOARD_VERSION
git clone --branch "$ZBOARD_VERSION" --depth 1 https://github.com/zerodenet/zboard.git
cd zboard/deploy/docker
```

生成独立配置 `.env.release` 并初始化宿主机持久目录：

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

拉取镜像、启动容器并验证健康检查：

```bash
docker compose -f docker-compose.release.yml -f docker-compose.sqlite.yml --env-file .env.release config --quiet
docker compose -f docker-compose.release.yml -f docker-compose.sqlite.yml --env-file .env.release pull
docker compose -f docker-compose.release.yml -f docker-compose.sqlite.yml --env-file .env.release up -d
curl --fail http://127.0.0.1:8080/readyz
```

看到 `{"service":"zboard","ready":true,"db":true}` 后，将你的 HTTPS 面板域名反向代理到 `http://127.0.0.1:8080`（若反代也在容器内，通过同一 Docker 网络 `zboard_backend` 访问 `http://zboard:8080`）。

## 第 2 步：初始化管理员与站点地址

1. 浏览器访问 `https://你的面板域名/setup`，创建首个管理员账号并登录后台。
2. 进入 **`系统 → 系统设置 → 站点设置`**，确认 **站点地址（Site URL）** 填写为真实的外部 HTTPS 地址（节点自注册、反向控制链路与订阅链接都依赖此地址）。
3. 自用阶段可在 **`系统 → 系统设置 → 注册设置`** 保持关闭公开注册。

## 第 3 步：免 SSH 一键接入第一台节点（v0.0.3）

1. 在左侧栏进入 **`节点 → 服务器管理`**，点击 **`添加服务器`**，填写节点名称与公网地址。
2. 点击该节点操作栏的 **`一键安装命令`**，打开引导弹窗：
   - 保持 **`启用反向主动控制链路`** 勾选；
   - 按需勾选 **`安装后自动启用 BBR 网络优化`**；
   - 选择令牌有效期（默认 **`30 分钟（推荐）`**）与最大使用次数，生成一次性引导命令。
3. 复制命令到你的代理节点服务器执行（需要 `sudo` 权限，节点本身**无需能访问 GitHub**，ZBoard 会自动缓存并下发 Zero 二进制）：

```bash
curl -fsSL "https://你的面板域名/api/zero/bootstrap/script?node_id=1&token=zbt_你的令牌" | sudo sh
```

4. 保持面板弹窗打开（每 4 秒自动轮询），几十秒内看到 **`节点已上线并建立反向控制通道`** 即接入成功！

## 第 4 步：创建权限组与第一条协议服务

1. 进入 **`节点 → 权限组`**，新建一个权限组（例如 `默认线路`）。
2. 进入 **`节点 → 节点协议`**，点击 **`创建协议服务`**，按 3 步向导完成：
   - **第 1 步（节点与入口）**：选择刚上线的服务器，`关联落地服务（可选）` 留空（创建直接承载服务）。
   - **第 2 步（服务参数）**：选择协议（新手推荐先用 `Shadowsocks` 或 `VLESS + Reality`）、端口与所属权限组。
   - **第 3 步（确认保存）**：保存并发布。
3. 等待发布状态显示节点已确认（ZBoard 会确保节点成功加载配置后再将线路暴露到订阅中）。

## 第 5 步：给自己分配订阅并验证连接

1. 进入 **`交易 → 套餐管理`**，创建一个套餐并绑定刚才的 **`节点组`（权限组）**，新增至少一个 SKU 并设为 **`已发布`**。
2. 进入 **`交易 → 订单管理`** 或 **`用户 → 用户管理`** 为自己的账号分配该套餐（或进入前台 **`购买套餐`** 免费开通）。
3. 切到用户前台 **`我的服务 → 连接设备`**，点击 **`生成订阅链接`** 并复制链接，导入到你的客户端。
4. 在客户端连接该节点并访问外网，回到面板 **`节点 → 流量与对账`** 或用户前台 **`我的服务 → 流量记录`**，确认流量统计开始增长——至此整条链路完全跑通！

## 下一步

- 给线路配置 TLS 域名证书、Reality 或共享代理池？看 [节点协议服务与证书](./protocol-services) 和 [转发管理：代理池与端口转发](./network-fronting)。
- 了解免 SSH 内核升级、回滚与路由诊断？看 [节点接入、免 SSH 维护与生命周期](./node-management)。
- 准备长期稳定运营？务必阅读 [部署选项、初始化与存储备份](./installation#备份与恢复单元)。

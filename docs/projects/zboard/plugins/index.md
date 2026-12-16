# 插件安装、信任与登录

ZBoard 通过签名插件（`.zbplugin`）扩展第三方登录、支付通道、DNS/证书商与 Connect 客户端桥接。插件目录与发布机制见 [插件市场（plugins.zerodenet.org）](/marketplace/)。

## 接入插件市场与信任模型

1. **配置目录源与信任公钥**：
   - 环境变量设 `ZBOARD_PLUGIN_CATALOG_URL`（或在 `/app/etc/zboard.yaml` 配 `plugins.catalog_url`），指向公开 HTTPS 目录接口，例如：
     `https://plugins.zerodenet.org/api/plugins/zboard/stable.json`（可选 `rc.json` / `dev.json`）。
   - 在 `zboard.yaml` 的 `plugins.trusted_publishers` 登记受信任发布者的 Base64 32 字节 Ed25519 公钥。
2. **公钥固定（Trust-on-Pinning）**：插件安装后锁定其签名公钥；后续若签名密钥变化或信任撤销，覆盖安装将被拒绝。
3. **单实例租约与隔离**：同库同时仅 1 个实例持有插件执行租约（1 分钟心跳）；插件异常不影响核心 API。

## 安装、配置与运行日志（`系统 → 插件管理`）

- **`添加插件`**（`/admin/plugin-market`）：浏览 **`官方收录`** / **`签名目录`**，支持 **`切换发布版本`**（`stable`/`rc`/`dev`）在线安装。
- **`插件市场`**（`/admin/plugins`）：管理已装插件（按页面位置、运行状态、扩展用途筛选）或 **`离线导入`** `.zbplugin`（上限 32 MiB）。
- **默认停用 → 配置 → 启用**：新装插件默认停用；启用前执行版本/平台/数据迁移准入检查。配置界面按优先级呈现：
  1. 插件自带沙箱配置页（自动同步后台浅色/深色主题）；
  2. 基于清单 `config_schema` 自动生成的原生表单；
  3. **`高级 JSON 配置`**（上限 64 KiB，`ZBOARD_CREDENTIAL_ENCRYPTION_KEY` 加密落库）。
  服务端插件支持点击 **`测试已保存配置`** 验证连通性。
- **插件详情（4 标签）**：`概览`（摘要、能力、`卸载插件`、`清除保留数据`）、`版本管理`、`操作记录`、**`运行日志`**（最近 **200 行脱敏内存日志**，容器重启清空）。卸载默认保留配置与私有数据，显式点击 **`清除保留数据`** 才彻底销毁。

## 第三方登录（OIDC）与 Connect

- **OIDC 登录**：安装 `zboard.oauth` 等身份提供方插件后，登录页与用户 `账户安全` 自动展示入口（`/api/v1/auth/oidc/{callback,finish,registration-code,password}`）。关闭站点公开注册时，未绑定外部身份禁止注册/登录，已绑定有效账号不受影响。
- **Connect 桥接**：安装 `org.zerodenet.connect.zboard` 后，客户端安装对应 Connect 插件即可完成设备授权、托管订阅同步与概览配额消息展示。

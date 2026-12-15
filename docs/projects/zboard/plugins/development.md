# 插件开发、接口与治理参考

本页面向希望为 ZBoard 编写扩展插件的开发者，汇总插件清单规范（`schema_version: 1`）、8 个宿主 UI 插槽、扩展能力边界、身份接口契约与生命周期治理规则。

## 清单与兼容性声明（`schema_version: 1`）

每个 `.zbplugin` 包必须包含经过 Ed25519 签名的清单文件，关键声明如下：

- `schema_version`: 固定为 `1`。
- `requires`: 声明宿主兼容要求，包括 `zboard` SemVer 范围、`plugin_protocol`、`ui_bridge` 以及 `tested_zboard_versions`。
- `config_schema`（可选，最大 **32 KiB** JSON Schema）：当插件未提供自定义管理配置页时，ZBoard 后台会自动根据此 Schema 渲染原生配置表单（支持校验与脱敏加密落库）。
- `data`（可选）：声明插件专属的私有 SQL/KV 存储与宿主托管迁移脚本。

## 8 个宿主 UI 插槽（UI Slots）

插件除了可以注册独立的沙箱页面（`PluginFrame`，自动接收宿主浅色/深色主题同步），还可以把入口嵌入以下 **8 个标准宿主插槽**：

| 所属界面 | 插槽名（Slot ID） | 典型用途 |
| --- | --- | --- |
| **公开前台** | `auth.login.methods` | 第三方登录按钮（OIDC / Passkey 等） |
| **用户前台** | `account.security.identities` | 账户安全页绑定/解绑外部身份 |
| **用户前台** | `account.checkout.payment` | 套餐结账页支付方式 |
| **用户前台** | `account.orders.payment` | 订单详情页续付/支付方式 |
| **用户前台** | `account.overview.cards` | 用户首页扩展信息卡片 |
| **用户前台** | `account.subscriptions.actions` | 订阅卡片扩展快捷动作（如客户端一键拉起） |
| **管理后台** | `admin.user.identities` | 管理员查看/管理用户的外部身份绑定 |
| **管理后台** | `admin.user.actions` | 管理员针对单个用户的扩展动作 |

## 扩展能力分类

插件需在清单中最小化声明所需能力，宿主在准入和运行时强制校验：

- **界面与公共路由**：UI 页面/插槽、公开 `/.well-known/*` 发现端点（例如 Connect 服务端能力发现）。
- **配置与存储**：加密配置（上限 64 KiB）、私有 SQL/KV 存储（含自动迁移）、后台定时任务。
- **基础设施提供方**：DNS 服务商扩展（对接 `DNS 解析`）、证书签发提供方（对接 `免费证书`）。
- **商业化与账户作用域**：支付网关 / 报价 / 折扣核销（Commerce），以及细粒度的 Metering / Subscription / Account 读写作用域。
- **身份提供方契约（`zboard.identity.provider.v1`）**：
  - 对接 ZBoard 核心 OIDC 流程（`/api/v1/auth/oidc/{callback,finish,registration-code,password}`）；
  - 插件只负责外部身份验证与返回标准主体声明，**账户创建权限、注册码校验、封禁状态检查与会话签发始终由 ZBoard 宿主掌控**，插件无法绕过站点的注册开关。

## 生命周期、运行日志与治理规则

1. **安装与启用准入**：新装插件默认停用；启用前宿主执行 `admission.accepted` 校验、SemVer/平台核验以及私有数据自动迁移。
2. **配置测试钩子**：服务端插件可实现 `POST /api/v1/admin/plugins/:id/test` 处理逻辑，供管理员在界面点击 **`测试已保存配置`** 验证外部连通性。
3. **脱敏运行日志**：插件标准日志由宿主收集进入每插件 **200 行内存环形缓冲区**（自动脱敏并在后台 `运行日志` 标签可见，重启清空）。
4. **单主执行租约**：多实例共享同一数据库时，仅持有 1 分钟活性租约的单个宿主实例调度插件后台任务与执行运行时，避免并发双写。
5. **数据保留与清理**：卸载插件默认保留配置和私有数据，直到管理员显式触发 `purge_data`（**`清除保留数据`**）才执行彻底销毁，并在 **`操作记录`** 中留痕。

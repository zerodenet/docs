# 插件开发与治理

插件发布至公开目录的打包与自动登记流程见 [插件市场（plugins.zerodenet.org）](/marketplace/)。

## 清单声明（`schema_version: 1`）

- `requires`：`zboard` SemVer 范围、`plugin_protocol`、`ui_bridge`、`tested_zboard_versions`。
- `config_schema`（可选，上限 **32 KiB** JSON Schema）：未提供自定义配置页时，后台据此自动渲染表单。
- `data`（可选）：私有加密存储与宿主托管迁移声明；插件无法访问核心表或执行任意 SQL。

## 8 个宿主 UI 插槽

| 界面 | Slot ID | 用途 |
| --- | --- | --- |
| 公开前台 | `auth.login.methods` | 第三方登录入口 |
| 用户前台 | `account.security.identities` | 外部身份绑定/解绑 |
| 用户前台 | `account.checkout.payment` | 结账页支付方式 |
| 用户前台 | `account.orders.payment` | 订单详情支付方式 |
| 用户前台 | `account.overview.cards` | 用户首页卡片 |
| 用户前台 | `account.subscriptions.actions` | 订阅卡片扩展动作 |
| 管理后台 | `admin.user.identities` | 用户外部身份管理 |
| 管理后台 | `admin.user.actions` | 管理员单用户扩展动作 |

## 能力与接口边界

- **页面/路由**：沙箱页面（`PluginFrame`，同步宿主主题）、UI 插槽、公开 `/.well-known/*` 路由。
- **配置/存储/任务**：加密配置（上限 64 KiB）、私有存储与迁移、后台定时任务。
- **基础设施与商业化**：DNS / 证书提供方、支付/报价/折扣核销（Commerce）、细粒度 Metering / Subscription / Account 读写作用域。
- **身份接口（`zboard.identity.provider.v1`）**：仅返回外部主体验证声明；账户创建权限、注册开关、注册码校验、封禁检查与会话签发由 ZBoard 宿主强制执行。

## 生命周期治理

1. **准入**：安装默认停用；启用前执行 `admission.accepted`、兼容性核验与数据迁移。
2. **测试与日志**：支持 `POST /api/v1/admin/plugins/:id/test`；宿主收集最近 **200 行脱敏日志**于内存环形缓冲。
3. **单主租约与清理**：多实例仅单宿主执行插件（1 分钟租约）；卸载保留数据直至显式 `purge_data`，全流程写入操作审计。

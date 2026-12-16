# 插件市场（plugins.zerodenet.org）

**ZeroDeNet 插件市场**（[plugins.zerodenet.org](https://plugins.zerodenet.org)）是面向 ZBoard、ZNet Sink 及后续宿主的集中插件登记与版本发现服务，源码维护在 [zerodenet/plugins](https://github.com/zerodenet/plugins)。

## 职责边界

```text
  发布者 GitHub Release (签名 .zbplugin / .zspkg + marketplace-entry.json)
                          │ 每 3 小时或登记触发自动索引
                          ▼
  plugins.zerodenet.org (Cloudflare Pages 主站 / GitHub Pages 备用)
     ├── catalogs/plugins.json                    唯一登记目录 (schema-v3)
     └── /api/plugins/{host}/{channel}.json       6 个静态发现接口
                          │ 宿主拉取元数据，直接从发布者 Release 下载包
                          ▼
  宿主（ZBoard / ZNet Sink）：独立验签 · 校验兼容性 · 展示权限 · 用户确认 · 运行时授权
```

- **仅提供索引与来源核验**：市场验证提交者对源码仓库的控制权及发行清单一致性，不托管也不执行插件安装包。
- **不做安全背书与权限审批**：收录不代表代码审计通过；新版本扩大权限或界面范围不需要重新向市场申请，权限审批与运行时隔离完全由宿主负责。
- **离线与私有插件不受限**：离线导入 `.zbplugin` / `.zspkg`、私有插件与本地开发测试均由各宿主自行处理，不依赖市场。

## 静态发现接口

市场为每个宿主和发布渠道派生 6 个只读 JSON 端点，供宿主客户端和面板直接拉取：

```text
https://plugins.zerodenet.org/api/plugins/{host}/{channel}.json
```

| 参数 | 可选值 |
| --- | --- |
| `host` | `zboard` · `znet-sink` |
| `channel` | `stable` · `rc` · `dev` |

- `catalogs/plugins.json` 是唯一人工/自动维护的 schema-v3 产品登记源；`catalogs/zboard.json` 与 `catalogs/znet-sink.json` 为自动生成的 schema-v2 兼容投影。
- 生产环境部署在 Cloudflare Pages（`plugins.zerodenet.org`），GitHub Pages 保留 `/plugins/` 作为备用路径。上游仓库短暂不可用时保留上次可用快照并标记陈旧；显式撤回（`withdrawn: true`）优先于陈旧缓存。

### 宿主如何接入

- **ZNet Sink**：内置默认市场源，在 **`插件 → 插件市场`** 直接浏览并切换 `stable` / `rc` / `dev` 渠道安装，安装包直接从作者 GitHub Release 下载。详见 [ZNet Sink 插件与 Connect](/projects/znet-sink/guides/plugins)。
- **ZBoard**：在 `.env.release` 设置 `ZBOARD_PLUGIN_CATALOG_URL`（或在 `zboard.yaml` 配置 `plugins.catalog_url`）并在 `plugins.trusted_publishers` 登记受信任发布者的 Ed25519 公钥，即可在 **`系统 → 插件管理 → 添加插件`** 在线安装。详见 [ZBoard 插件管理](/projects/zboard/plugins/)。

## 当前已收录插件

以下条目同步自 `catalogs/plugins.json`：

| 插件 | 产品 ID | 支持宿主 | 用途 | 仓库 |
| --- | --- | --- | --- | --- |
| **Connect** | `org.zerodenet.connect` | ZBoard · ZNet Sink | 面板与桌面客户端设备授权、托管订阅同步、服务消息与概览小组件 | [zerodenet/connect](https://github.com/zerodenet/connect) |
| **OAuth for ZBoard** | `zboard.oauth` | ZBoard | GitHub、Google 或自定义 OAuth2 / OIDC 第三方登录 | [higanbana986/zboard-oauth](https://github.com/higanbana986/zboard-oauth) |
| **Payment Channels for ZBoard** | `zboard.payments` | ZBoard | 协议中立的支付通道插件（含 TDCloud 收银台适配） | [zerodenet/zboard-payment-plugins](https://github.com/zerodenet/zboard-payment-plugins) |

## 发布者登记与发版流程

市场采用全自动登记机制，无人工准入 PR 或 `status:accepted` 审批门槛：

1. **准备身份与签名**：在发布者仓库维护稳定的产品 ID / 包 ID、Ed25519 签名密钥对与开源许可证。
2. **发布 GitHub Release**：在公开 Release 上传签名后的 `.zbplugin` / `.zspkg` 及对应的 schema-v1 `marketplace-entry.json`（含源码标签、完整 Commit、宿主版本范围、界面/能力声明与资产 SHA-256 / 签名信息）。
3. **提交一次登记**：由仓库所有者或具备写权限的协作者提交 [首次登记表单](https://github.com/zerodenet/plugins/issues/new?template=submit-plugin.yml)（跨仓权限接口受限时可使用仓库默认分支的公开文件完成来源授权）。
4. **后续维护**：
   - **普通发版**：直接发新的 GitHub Release 即可，无需再提 Issue；市场每 3 小时自动刷新索引。
   - **变更资料 / 迁移仓库 / 轮换密钥 / 撤回**：提交 [资料更新表单](https://github.com/zerodenet/plugins/issues/new?template=update-plugin.yml)（仓库迁移需同时验证新旧仓库控制权；既有产品 ID 撤回后不会静默重新分配）。

详细契约（JSON Schema、自动化规则与来源控制校验）见 [zerodenet/plugins](https://github.com/zerodenet/plugins) 仓库的 `docs/` 与 `schemas/` 目录。

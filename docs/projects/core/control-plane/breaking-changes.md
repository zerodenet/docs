# v2 升级与破坏性变更

本页汇总从 **`zero.api.v1` / `zero.event.v1`** 升级到 **`zero.api.v2` / `zero.event.v2`**（v0.0.3）时需要集成方和运维人员调整的事项。

::: info 配置格式版本保持不变
配置文件本身的 `schema_version` 仍为 **`1`**，HTTP 路径前缀仍为 `/api/v1/*`，gRPC Protobuf 包名仍为 `zero.api.v1`。本次破坏性变更集中在**控制面协议契约**与**事件结构**。
:::

## 1. 契约标识升级为 v2

- 控制面：`API_ID` 变为 **`"zero.api.v2"`**（`CONTROL_API_VERSION = 2`，`minimum_supported = 2`）。
- 事件流：`EVENT_SCHEMA_ID` 变为 **`"zero.event.v2"`**。
- 所有 JSON `ApiResponse`（无论成功还是错误）在顶层新增 **`"version": "<kernel-version>"`**；HTTP SSE 返回 `X-Zero-Version` 响应头，gRPC 返回 `x-zero-version` 初始元数据。

## 2. 移除 `config_revision` 与 `intent_revision`（破坏性）

在 v2 中，以下 4 个字段已从所有快照、事件、查询与命令中**彻底移除**：

- `config_revision`
- `expected_config_revision`
- `intent_revision`
- `expected_intent_revision`

### 迁移方式
- 由于请求结构启用了 `deny_unknown_fields`，继续在请求体里携带 `expected_config_revision` 或 `expected_intent_revision` 会直接返回 **`invalid_argument`** 错误，请从客户端/面板请求中删除这些字段。
- 需要防止“内核重启后误覆盖新状态”时，改用 **`core_instance_id`** / **`expected_core_instance_id`**。
- 需要追踪局部资源演进时，改用对应资源自身的 `generation`、`registry_revision`、`session_registry_revision` 或 `stats_epoch`。

## 3. `api.maintenance` 远端不可变

v0.0.3 新增主机侧维护交接配置 `api.maintenance`。通过控制面 `config.apply` 或 `config.apply_runtime` 尝试修改 `api.maintenance` 会被内核拒绝——面板在下发新配置时必须保持节点主机原有的 `api.maintenance` 不变或交由主机本地配置管理。

## 4. 新增与扩展的结构字段（向后兼容增量）

如果你的消费端对返回体做了严格反序列化，请提前兼容以下新增字段：
- `HealthSnapshot.control_link`：反向控制链路运行状态（`ControlLinkStatus`）。
- `FlowSource.mac` 与 `FlowSource.process_uid`：活跃/近期连接的客户端 MAC 与进程 UID。
- `diagnostics.dns_lookup`：新增 `query_role`、`record_type`、`terminal_status`、`selection_source`、`matched_dispatch_index`、`selected_server`、`effective_outbound`、`fallback_used` 与 `attempts[]`。
- `diagnostics.trace_route`：支持完整上下文入参（`sni`、`source_mac`、`process_uid`、`principal`、`resolved_ips` 等）。
- `ApiCapabilities.features`：主机启用 `api.maintenance` 时宣告 `"maintenance.notify.v1"`。

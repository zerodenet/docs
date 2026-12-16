# v2 破坏性变更

从 `zero.api.v1` / `zero.event.v1` 迁移至 v2（v0.0.3）的契约变更清单。配置文件 `schema_version` 仍为 `1`，HTTP 路径前缀仍为 `/api/v1/*`，gRPC 包名仍为 `zero.api.v1`。

## 1. 契约版本与顶层 `version`
- `API_ID` 升级为 `"zero.api.v2"`（`minimum_supported = 2`），`EVENT_SCHEMA_ID` 升级为 `"zero.event.v2"`。
- 所有 JSON `ApiResponse` 顶层新增 `"version": "<kernel-version>"`；HTTP SSE 新增 `X-Zero-Version` 头；gRPC 新增 `x-zero-version` 初始元数据。

## 2. 移除 `config_revision` 与 `intent_revision`（破坏性）
- 已从全部快照、事件、查询与命令中移除 `config_revision`、`expected_config_revision`、`intent_revision`、`expected_intent_revision`。
- 在启用 `deny_unknown_fields` 的请求中继续传入会返回 `invalid_argument`。
- **替代方案**：跨重启保护改用 `core_instance_id` / `expected_core_instance_id`；局部状态追踪改用资源自身的 `generation`、`registry_revision`、`session_registry_revision`、`stats_epoch`。

## 3. `api.maintenance` 远端只读
- `config.apply` / `config.apply_runtime` 拒绝修改 `api.maintenance`，该块仅由主机本地配置管理。

## 4. 新增可选字段（兼容增量）
- `HealthSnapshot.control_link`（`ControlLinkStatus`）
- `FlowSource.mac`、`FlowSource.process_uid`
- `diagnostics.dns_lookup` 完整归因字段（`query_role`、`selection_source`、`matched_dispatch_index`、`selected_server`、`fallback_used`、`attempts[]`）
- `diagnostics.trace_route` 全上下文入参
- `ApiCapabilities.features` 含 `"maintenance.notify.v1"`（主机启用 `api.maintenance` 时）

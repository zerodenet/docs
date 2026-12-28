# v2 破坏性变更

从 `zero.api.v1` / `zero.event.v1` 及早期 v0.0.3-dev 迁移至最新 `zero.api.v2` / `zero.event.v2` 的契约变更清单。配置文件 `schema_version` 仍为 `1`，HTTP 路径前缀仍为 `/api/v1/*`，gRPC 包名仍为 `zero.api.v1`。

## 1. 契约版本与顶层 `version`
- `API_ID` 升级为 `"zero.api.v2"`（`minimum_supported = 2`），`EVENT_SCHEMA_ID` 升级为 `"zero.event.v2"`。
- 所有 JSON `ApiResponse` 顶层新增 `"version": "<kernel-version>"`；HTTP SSE 新增 `X-Zero-Version` 头；gRPC 新增 `x-zero-version` 初始元数据。

## 2. 移除 `config_revision` 与 `intent_revision`（破坏性）
- 已从全部快照、事件、查询与命令中移除 `config_revision`、`expected_config_revision`、`intent_revision`、`expected_intent_revision`。
- 在启用 `deny_unknown_fields` 的请求中继续传入会返回 `invalid_argument`。
- **替代方案**：跨重启保护改用 `core_instance_id` / `expected_core_instance_id`；局部状态追踪改用 `config_generation`、`generation`、`registry_revision`、`session_registry_revision`、`stats_epoch`。

## 3. 移除配置块 `api.maintenance`（破坏性）
- 已从 `RuntimeConfig` 移除 `api.maintenance`（继续在 JSON 中写入会因 `deny_unknown_fields` 失败），改由主机启动参数 `zero run --maintenance-dir <PATH>` 启用。
- `maintenance.notify` 与 `maintenance.status` 仅在匹配 `<maintenance-dir>/binding.json` 且具 `Admin` 权限的反向 `wss://` 会话上可用；本地 IPC / HTTP / gRPC / 明文 `ws://` 一律返回 `permission_denied`。

## 4. 新增能力与兼容增量
- **健康与可执行身份**：`HealthSnapshot` 新增 `git_commit`、`binary_sha256`、`target`、`config_generation`、`last_config_apply`、`config_retryable_now`、`pending_cleanup`、`cleanup_waits`、`isolated_components`、`isolated_inbounds`、`missing_inbounds`、`metadata_budget`、`inbound_listeners`（含 `state` / `last_failure` / `recovery`）与 `control_link`。
- **共享测速（`shared_probes_v1`）**：新增命令 `probes.run` / `probes.snapshot` / `probes.cancel` 与事件 `probe.changed` / `probe.progress` / `policy.evaluated`。
- **反向控制权限与 IPC 保护**：新增 `api.control.connect.permissions`、错误码 `resource_exhausted` 与 IPC 丢事件标记 `ipc.gap`。
- **诊断与主体差量**：`FlowSource` 新增 `mac` 与 `process_uid`；`diagnostics.dns_lookup` 返回完整归因；`diagnostics.trace_route` 支持全上下文入参；`config.apply` 内部自动计算语义级主体授权差量（`principal_disabled` vs `principal_policy_changed`）。

# 运维与热更新

## 常用 IPC 运维命令

使用自定义 `--control-socket PATH` 启动时，查询命令附加 `--socket PATH`。完整命令见 [CLI 命令速查](../control-plane/cli)。

```bash
zero health               # 查询实时健康 JSON（0=健康, 1=非健康, 2=IPC 错误）
zero status
zero mode rule
zero mode global proxy-group
zero policies
zero select auto-group hk-01
zero flows
zero events
```

## 校验与热更新

```bash
zero validate new-config.json   # 离线隔离校验，不修改运行态及本地缓存
zero reload new-config.json     # 原子热应用，失败自动回滚保留原状态
```

热更新行为：
- **语义级主体授权差量**：`config.apply` 内部按无序/规范化 SHA-256 摘要对比 `principal_key`——已移除主体按 `principal_disabled` 失效，凭据/策略发生实质变更的保留主体按 `principal_policy_changed` 失效（保留配额状态），等价或仅重排的配置重放不会中断未变更主体的连接。
- **平滑连接保持**：无关配置变更尽量保持未受影响的监听器与 `api.control.connect` 长连接；反向控制链路自身变更会排空在途命令后再轮换。
- **入站自动恢复**：隔离的入站监听默认启用有界自动重建（`StopOld` 优先于 `BuildNew`，退避 200ms–30s、最多 8 次后进入 `circuit_open`、60s 稳定重置；`Impact::Host` 故障或手工隔离不自动替换）。

## 出站策略组（`outbound_groups`）

| `type` | 关键字段 | 行为 |
| --- | --- | --- |
| `selector` | `outbounds`, `default?`, `selected?` | 手动选择，支持 API/CLI 动态切换 |
| `url_test` | `outbounds`, `url?`, `interval_seconds` (默认 300), `tolerance_ms` (默认 0) | 定时测速选最低延迟，差值在容差内不切换；共享路径观测（`probes.run` 触发重评估但不清除业务冷却期，整组恢复用 `policies.probe`）；仅上游先发 EOF/错误才触发早期 EOF 惩罚；所有成员处于冷却期时保留当前出口避免误回退直连 |
| `fallback` | `outbounds` | 顺序优先使用首个可用出站 |
| `load_balance` | `outbounds`, `strategy` (`"round_robin"` \| `"random"`), `default?` | 多出站负载均衡 |
| `relay` | `proxies` | 按序多跳链式代理 |

```json
{
  "outbound_groups": [
    {
      "tag": "auto",
      "type": "url_test",
      "outbounds": ["hk-01", "sg-01", "jp-01"],
      "url": "http://www.gstatic.com/generate_204",
      "interval_seconds": 300,
      "tolerance_ms": 50
    },
    {
      "tag": "proxy",
      "type": "selector",
      "outbounds": ["auto", "hk-01", "sg-01", "jp-01"],
      "default": "auto"
    }
  ]
}
```

## 动态 TUN 控制

```bash
zero tun start --addr 10.66.0.1/30 --tag tun
zero tun status
zero tun recover
zero tun stop
```

## systemd 服务模板

```ini
[Unit]
Description=Zero Core Proxy Service
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=/usr/local/bin/zero run /etc/zerodenet/config.json
Restart=on-failure
RestartSec=3s
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

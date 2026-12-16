# 运维与热更新

## 常用 IPC 运维命令

使用自定义 `--control-socket PATH` 启动时，查询命令附加 `--socket PATH`。完整命令见 [CLI 命令速查](../control-plane/cli)。

```bash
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

热更新边界：
- 无关配置变更尽量保持未受影响的监听器与 `api.control.connect` 长连接；反向控制链路自身变更会排空在途命令后再轮换。
- `api.maintenance` 对远端 `config.apply` / `config.apply_runtime` 不可变。

## 出站策略组（`outbound_groups`）

| `type` | 关键字段 | 行为 |
| --- | --- | --- |
| `selector` | `outbounds`, `default?`, `selected?` | 手动选择，支持 API/CLI 动态切换 |
| `url_test` | `outbounds`, `url?`, `interval_seconds` (默认 300), `tolerance_ms` (默认 0) | 定时测速选最低延迟，差值在容差内不切换 |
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

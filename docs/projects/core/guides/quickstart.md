# 快速上手

运行最小本机混合代理（无需远程节点或管理员权限）。

## 1. 获取二进制并校验

从 [Zero Core Releases](https://github.com/zerodenet/core/releases) 下载对应平台包并解压，运行 `build-info` 核对版本与特性：

::: code-group
```bash [Linux / macOS]
chmod +x ./zero
./zero build-info
```

```powershell [Windows PowerShell]
.\zero.exe build-info
```
:::

## 2. 写入最小配置

在同目录创建 `config.json`（本地 `127.0.0.1:7890` SOCKS5 + HTTP 入站，全部直连，不改动系统代理）：

```json
{
  "schema_version": 1,
  "inbounds": [
    {
      "tag": "mixed-in",
      "listen": { "address": "127.0.0.1", "port": 7890 },
      "protocol": { "type": "mixed" }
    }
  ],
  "route": {
    "final": { "type": "direct" }
  }
}
```

## 3. 离线校验并启动

::: code-group
```bash [Linux / macOS]
./zero validate config.json
./zero run config.json
```

```powershell [Windows PowerShell]
.\zero.exe validate .\config.json
.\zero.exe run .\config.json
```
:::

默认 IPC 监听路径：Unix `$HOME/.zero/control.sock`，Windows `\\.\pipe\zero-control`。

## 4. 验证与退出

新开终端测试代理与 IPC 状态：

::: code-group
```bash [Linux / macOS]
curl -x http://127.0.0.1:7890 -I https://example.com
./zero status
```

```powershell [Windows PowerShell]
curl.exe -x http://127.0.0.1:7890 -I https://example.com
.\zero.exe status
```
:::

在 `zero run` 终端按 `Ctrl + C` 优雅退出。后续配置见 [配置结构](../configuration/) 与 [协议与 TLS/mTLS](../protocols/)。

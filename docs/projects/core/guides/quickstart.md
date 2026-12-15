# 快速上手：运行第一个代理

本页带你在本机下载 Zero Core、写一份最小配置、启动本地代理并验证请求。**无需远程服务器，也无需管理员权限**，大约 3 分钟即可跑通。

## 第 1 步：下载并验证可执行文件

前往 [Zero Core Releases](https://github.com/zerodenet/core/releases) 下载匹配你系统的压缩包并解压（如 Linux 的 `zero-linux-x86_64.tar.gz`、macOS 的 `zero-darwin-aarch64.tar.gz` 或 Windows 的 `zero-windows-x86_64.zip`）。

进入解压目录，执行构建信息命令确认程序可用：

::: code-group
```bash [Linux / macOS]
chmod +x ./zero
./zero build-info
```

```powershell [Windows PowerShell]
.\zero.exe build-info
```
:::

看到 `build_id`、`features` 和 `protocol_capabilities` 输出即可继续。

## 第 2 步：创建最小配置

在同一目录新建 `config.json`：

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

这份配置会在本机 `127.0.0.1:7890` 同时提供 **SOCKS5 + HTTP** 混合代理入口，并将所有流量直连发出（不会修改你的系统代理设置）。

## 第 3 步：校验配置并启动

先使用 `validate` 做离线校验（不会影响已运行的内核，也不会改写本地缓存）：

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

保持该终端窗口运行，此时 Zero Core 已在监听 `127.0.0.1:7890` 以及默认本地 IPC 通道（Unix 为 `$HOME/.zero/control.sock`，Windows 为 `\\.\pipe\zero-control`）。

## 第 4 步：验证代理与运行状态

新开一个终端窗口，分别测试代理连通性与 IPC 状态查询：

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

看到 HTTP 响应头以及 `zero status` 返回内核运行信息，说明本机代理已经跑通！

## 第 5 步：停止运行

回到启动 `zero run` 的终端，按 `Ctrl + C` 即可优雅退出。

## 下一步

- 接入自己的远程代理节点或协议？阅读 [配置结构与核心字段](../configuration/) 与 [协议支持与配置示例](../protocols/)。
- 需要规则分流、GeoIP / ASN 或规则集？阅读 [路由分流与规则集](../configuration/routing)。
- 需要接管系统全局流量与自定义 DNS？阅读 [TUN、DNS、Fake-IP 与 Hosts](../configuration/tun-dns-hosts)。
- 准备部署到生产环境或对接控制 API？阅读 [日常运维与热更新](./operations) 与 [控制面总览与安全模型](../control-plane/)。

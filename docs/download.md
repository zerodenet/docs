---
title: 下载 ZNet Sink
description: 自动识别 Windows、macOS 或 Linux，快速下载最新版 ZNet Sink 桌面客户端。
aside: false
outline: false
pageClass: download-page
---

# 下载 ZNet Sink

选择与你电脑系统和处理器匹配的安装包。安装完成后，客户端会自动引导你下载并配置本机 Zero 内核。

<DownloadChooser />

::: info 选择发布渠道
上方自动读取**最新正式版**安装包。如果你想抢先体验 **v0.0.3** 中的 WireGuard / Tailscale 端点可视化、新版规则编辑器、开发者控制台或 Connect 概览组件，请前往 [GitHub Releases](https://github.com/zerodenet/znet-sink/releases) 选择带有 `rc` 或 `dev` 标记的预发布版本，并在升级前做好设置备份。
:::

## 各平台安装要点

| 平台 | 推荐安装包 | 注意事项 |
| --- | --- | --- |
| **Windows 10 / 11 (x64)** | `-setup.exe`（或 `.msi`） | 双击按向导安装即可 |
| **macOS (Apple 芯片)** | `aarch64.dmg` | 打开 DMG 拖入“应用程序”；如遇未公证提示，可直接运行 DMG 内附带的“已损坏修复”或执行 `xattr -cr "/Applications/ZNet Sink.app"` |
| **macOS (Intel)** | `x64.dmg` | 同上，也支持官方一键终端安装脚本 |
| **Linux (Ubuntu / Debian)** | `.deb` | `sudo apt install ./文件名.deb` |
| **Linux (Fedora / RHEL)** | `.rpm` | `sudo dnf install ./文件名.rpm` |
| **Linux (通用 x64)** | `.AppImage` | `chmod +x ./文件名.AppImage && ./文件名.AppImage` |

::: warning 关于移动端（Android / iOS）
目前公开提供下载的均为**桌面端安装包**。移动端（Android / iOS）宿主框架正在 v0.0.3 开发演进中，原生移动端 VPN/TUN 转发与商店正式包尚未发布，请勿尝试将桌面安装包安装到手机上。
:::

下载完成后，跟着[快速上手：完成第一次连接](/projects/znet-sink/guides/first-connection)在 5 分钟内跑通代理；如需查看各平台详细排障，请见[安装、平台说明与内核管理](/projects/znet-sink/guides/installation)。

<figure class="download-preview">
  <img src="/screenshots/znet-sink-settings.png" alt="ZNet Sink 专业模式中的 DNS 与 Fake-IP 设置界面" loading="lazy">
  <figcaption>ZNet Sink 专业模式界面示意 · 所有安装包均直接来自官方 GitHub Releases</figcaption>
</figure>

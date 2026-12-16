---
title: 下载 ZNet Sink
description: 下载最新版 ZNet Sink 桌面客户端（Windows、macOS、Linux）。
aside: false
outline: false
pageClass: download-page
---

# 下载 ZNet Sink

下方自动列出最新**正式版**安装包；如需 `v0.0.3` 预发布版本（`rc` / `dev`），请前往 [GitHub Releases](https://github.com/zerodenet/znet-sink/releases)。

<DownloadChooser />

## 平台与安装包对照

| 平台 | 推荐格式 | 安装命令 / 说明 |
| --- | --- | --- |
| **Windows x64** | `-setup.exe` / `.msi` | 运行安装向导 |
| **macOS Apple 芯片** | `aarch64.dmg` | 拖入“应用程序”；未公证构建提示损坏时运行 DMG 内 **`已损坏修复`** 或 `xattr -cr "/Applications/ZNet Sink.app"` |
| **macOS Intel** | `x64.dmg` | 同上 |
| **Ubuntu / Debian x64** | `.deb` | `sudo apt install ./文件名.deb` |
| **Fedora / RHEL x64** | `.rpm` | `sudo dnf install ./文件名.rpm` |
| **通用 Linux x64** | `.AppImage` | `chmod +x ./文件名.AppImage && ./文件名.AppImage` |

::: warning 移动端说明
当前仅发布桌面端安装包。Android / iOS 原生 VPN 转发与正式分发包尚未发布。
:::

安装后按 [快速上手](/projects/znet-sink/guides/first-connection) 完成内核下载与配置导入；平台细节见 [安装与内核管理](/projects/znet-sink/guides/installation)。

<figure class="download-preview">
  <img src="/screenshots/znet-sink-settings.png" alt="ZNet Sink 专业模式中的 DNS 与 Fake-IP 设置界面" loading="lazy">
  <figcaption>所有官方包均来自 github.com/zerodenet/znet-sink/releases</figcaption>
</figure>

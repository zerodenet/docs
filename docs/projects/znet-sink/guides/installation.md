# 安装与内核管理

## 平台安装

### Windows（x86_64）
- 提供 NSIS `-setup.exe`（默认）与 WiX `.msi`。
- 启用 TUN 需要管理员权限及官方内核包内附带的 `wintun.dll`。

### macOS（ARM64 / x86_64） {#macos-安装与权限处理}
- **DMG**：Apple 芯片选 `aarch64.dmg`，Intel 选 `x64.dmg`，拖入 `Applications`。DMG 内附带 **`已损坏修复`** 工具与文档入口。
- **终端脚本**：支持使用仓库内 `scripts/install-macos.sh` 自动匹配架构并清除隔离属性。
- **未公证构建处理**：若 Gatekeeper 提示应用“已损坏”，确认安装包来自官方 Releases 后运行 DMG 内 **`已损坏修复`** 或执行：
  ```bash
  xattr -cr "/Applications/ZNet Sink.app"
  ```

### Linux（x86_64）
运行时依赖 WebKitGTK 4.1 与 AppIndicator3。

::: code-group
```bash [Debian / Ubuntu]
sudo apt install ./ZNet-Sink_*.deb
```

```bash [Fedora / RHEL]
sudo dnf install ./ZNet-Sink_*.rpm
```

```bash [AppImage]
chmod +x ./ZNet-Sink_*.AppImage
./ZNet-Sink_*.AppImage
```
:::

::: info Linux 系统代理
自动系统代理集成仅支持 GNOME（`gsettings`）。其他桌面环境或终端应用请使用 [TUN](./tun-and-dns#tun-流量接管) 或托盘菜单 **`诊断与工具 → 复制代理环境变量`**。
:::

## 自动更新与移动端状态

- **自动更新**：通过 Tauri updater 拉取官方签名 `latest.json`。
- **移动端（Android / iOS）**：宿主壳与后台任务框架处于开发阶段，原生移动 VPN/TUN 转发与公开分发包尚未发布。

## Zero 内核管理（`设置 → 版本管理`）

- **在线渠道**：**`稳定版`**（`stable`）、**`测试版`**（`beta`）、**`开发版`**（`nightly`）；支持断点续传、最多 4 次重试与 **SHA-256 校验**（`SHA256 已校验`）。
- **本地切换**：点击 **`选择`** 指定本地可执行文件，支持 **`切换内核`** 与 **`重载内核`**。

### 预检与事务切换（v0.0.3）
替换或切换内核前，客户端在隔离临时目录执行 3 项检查（超时即中止，不修改当前内核）：
1. `--version`（10s）：核对版本号；
2. `help`（10s）：核对 `--parent-lifetime-stdin` 托管生命周期支持；
3. `validate <当前配置>`（15s）：校验当前配置兼容性。

替换过程由 `BundleTransaction` 备份旧二进制并写事务回执（`receipt.json`）；若重启或恢复代理/TUN 失败，自动回滚至上一版本。

### 升级中断恢复（v0.0.3）
升级中途进程异常退出时，下次启动会检测到未提交的 `upgrade-*` 回执并阻止覆盖。进入 **`设置 → 版本管理`** 顶部黄色横幅 **`检测到上次内核升级中断`**：
- **`从备份恢复`**：还原升级前的内核与配置状态；
- **`清理中断记录`**：手工修复后解除锁定。

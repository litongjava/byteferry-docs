# 安装与构建

ByteFerry 0.3.0 的桌面版同时提供原生双栏界面、命令行和服务端。无图形环境的服务器可以只构建命令行版。传输两端都需要 ByteFerry，不能直接连接 FTP、SFTP 或 SSH 服务。

## 使用现成程序

本站公开使用手册，不分发二进制或授予程序仓库访问权。请向部署者获取适合系统和处理器的可信版本、对应 SHA-256 清单及设备配对文件。**配对文件不能和程序一起公开分发。**

| 平台 | 使用方式 | 检查版本 |
| --- | --- | --- |
| Windows x64 | 双击便携版，或用安装程序安装到当前用户。下例假设文件名为 `byteferry.exe`。 | PowerShell：`.\byteferry.exe --version` |
| macOS Apple Silicon / Intel | 选择相应架构的 DMG，将 `ByteFerry.app` 拖入「应用程序」。 | `/Applications/ByteFerry.app/Contents/MacOS/byteferry --version` |
| Linux x64 | 在空目录解开 `.tar.gz`，运行其中的程序。桌面端需图形会话和中文字体。 | `./byteferry --version` |

例如，在 PowerShell 中使用 `Get-FileHash -Algorithm SHA256 .\byteferry.exe`，Linux 使用 `sha256sum byteferry`，macOS 使用 `shasum -a 256 文件名`。应对照清单检查**对应的原始下载包**，不要拿解压后的文件和压缩包的摘要比较。

Windows 包未使用 Authenticode 签名，macOS 使用临时签名而非 Developer ID 公证。摘要只能发现内容不一致，不能独立验证发布者。若系统阻止启动，先确认来源，不要全局关闭系统保护。

## 从程序源码编译

以下命令适用于已获程序源码访问权限的开发者。在含 `Cargo.toml` 和 `Cargo.lock` 的**程序仓库**根目录运行，不是在文档仓库运行。准备近期稳定版 Rust、对应平台的 C/C++ 工具链，并确保 Cargo 有权限读取锁定的私有 Git 依赖 `io-nexus/hysteria-rs`。只使用成品的用户不需要源码权限。

::: code-group
```sh [Linux / macOS]
cargo build --release --locked
export PATH="$PWD/target/release:$PATH"
byteferry gui --help
```
```powershell [Windows]
# 先安装 MSVC C++ Build Tools、Windows SDK 和 Rust MSVC 工具链
cargo build --release --locked
.\target\release\byteferry.exe gui --help
```
```sh [无桌面服务器]
cargo build --release --locked --no-default-features
export PATH="$PWD/target/release:$PATH"
byteferry serve --help
```
:::

macOS 需要 Xcode 命令行工具。Linux 若发行包与系统 glibc 不兼容，可直接在目标环境编译。上面的 `PATH` 只在当前终端生效；其他终端请使用可执行文件的绝对路径，或再设置一次。

## 是否需要安装 Hysteria 2 {#engine}

**默认不需要。** 普通 TLS 不用 Hysteria。UDP 直连和 Realms 默认使用集成在 ByteFerry 进程内的 [hysteria-rs](https://hysteria-rs.io.nexus/)，无需单独安装可执行文件。在两端运行：

```sh
byteferry runtime
```

`hysteria-rs · in-process · 12977cd` 是输出示例，末尾是构建时使用的 Rust 库修订号，可能随版本变化。没有内嵌官方 Hysteria 的提示不是 Rust 引擎报错。

只有手动选择 `--hysteria-engine official` 才需要官方 v2.14.1。可用 `BYTEFERRY_HYSTERIA` 指定匹配的外部程序；自行打包时也可按 `packaging/hysteria.sha256` 核对镜像，然后在构建前把 `BYTEFERRY_HYSTERIA_BIN` 设为镜像绝对路径。官方引擎会在临时目录中校验并运行子进程，目录需允许执行。

下一步：[在本机传输一个文件](./start.md) · [已有配对文件，直接打开桌面端](../desktop/index.md)

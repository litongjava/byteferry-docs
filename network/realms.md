# Hysteria 2 与 Realms 打洞

Hysteria 2 提供基于 QUIC 的传输，Realms 帮助位于不同路由器后面的设备找到彼此并尝试建立 UDP 通道。**匹配服务不转发文件**，但能看到注册和连接元数据。打洞不一定成功；如果已有稳定的内网连接，不必开启这项功能。

## 先确认加速引擎 {#engine}

ByteFerry 客户端和服务端默认使用进程内的 [hysteria-rs](https://hysteria-rs.io.nexus/)。**不需要另装 `hysteria-rs` 命令，也不需要官方 Hysteria 子进程。** 新建服务默认只监听 HTTPS，选用 Rust 引擎不等于已经开启 UDP 或注册 Realms。

在两端运行 `byteferry runtime`。看到 `hysteria-rs · in-process` 和版本标识即可使用 Rust 引擎。`Official Hysteria not bundled` 只表示未内嵌可选的官方程序，不影响 Rust 引擎。

| 设置 | 作用 |
| --- | --- |
| `--hysteria-engine rust`（默认） | 在本端使用 Rust 库，直接处理 QUIC、STUN 和 Realms。 |
| `--hysteria-engine official` | 在本端启动[官方 v2.14.1 子进程](../guide/install.md#engine)。两端可以选不同引擎。 |
| `--transport realms` | 客户端只走 Realms 线路；失败时不改走固定 UDP 或 TCP。与本端引擎选择相互独立。 |

## 开启服务端能力

以下示例在已有服务身份上同时开启两种线路。先等现有任务完成，再用新参数启动服务。请把 IP 换成实际网卡地址。

```sh
byteferry serve --config "$HOME/.byteferry" --root "$HOME/ByteFerryShare" \
  --listen 192.168.1.10:8443 \
  --hysteria-listen 192.168.1.10:8443 --realms
```

- `--hysteria-listen` 只负责固定端口 UDP 直连。TCP 与 UDP 可以使用同一个端口号。客户端需要能访问这个 UDP 端口。
- `--realms` 使用官方匹配服务和 STUN 协助 IPv4 打洞，使用动态 UDP 端口。只想打洞可以省略 `--hysteria-listen`。两端网络要允许相应的出站 HTTPS 和 UDP 通信。
- 使用自有匹配服务时，用 `--realm-file` 指向私有的 `realm://` 配置文件，名称至少 16 个字符。它与 `--realms` 互斥。不要把完整 URI 发到日志或工单。
- 同一 NAT 内优先试局域网 UDP 直连。若路由器不支持公网地址回环，可在 Rust 服务端启用 Realms 时加 `--realm-lan`。这会把服务端的局域网 IPv4 候选地址提供给匹配服务和对端，默认不发送。此时连通不代表实际经过公网。

外层只允许转到这个 ByteFerry TCP 服务。内层仍验证配对证书和设备权限，并校验文件。不会把文件服务器变成通用网络代理。

## 如何确认打洞成功 {#verify}

桌面端选择「直连 · 固定证书」，在「加速」页选「仅 Hysteria 2 · Realms 打洞」，加速引擎选「hysteria-rs · 进程内」，连接并传一个小文件。CLI 可以先探测，再强制用同一策略传输。下例要求远端已有 `/sample.bin`，本地下载目录存在。

```sh
byteferry probe --host 192.168.1.10 --pair "$HOME/laptop.json" --transport realms
byteferry pull --host 192.168.1.10 --pair "$HOME/laptop.json" \
  --transport realms --root "$HOME/Downloads" /sample.bin /sample-realms.bin
```

| 观察结果 | 能说明什么 |
| --- | --- |
| 服务端显示 `hysteria-rs Realms registered` | Rust 服务端已注册，还不能证明两台设备已打通。 |
| 客户端显示 `hysteria-rs Realms: STUN …, rendezvous …, punch …, QUIC authenticated` | 找到了对端并通过外层认证，可分别查看地址发现、会合和打洞耗时。 |
| 探测显示 `selected: hysteria-rs / QUIC / Realms` | 本次 ByteFerry 探测通过 Rust 引擎走了 Realms。 |
| 强制 `realms` 的传输成功且目标摘要一致 | 这次文件传输确实走了打洞线路。 |
| 只显示 `hysteria-rs / QUIC` | 走的是固定 UDP 直连，不是 Realms。 |

若客户端选了官方引擎，线路标签以 `Hysteria 2` 开头，仍用 `/ Realms` 后缀区分打洞与固定 UDP。官方服务端的 `Realms listener started` 仅说明监听进程已启动。如果先经 Tailscale 地址取得线路信息，仍可能看到闲置 TCP 连接，不能据此判断文件走哪条线路。

## 起初连不上 TCP {#invite}

默认先通过固定证书 HTTPS 获取加密线路信息。如果客户端在出发前能接入内网，可先用**同一设备的配对文件**导出邀请。不要把邀请放在远程共享里。

```sh
byteferry invite --host 192.168.1.10 --pair "$HOME/laptop.json" "$HOME/laptop.bfr"
```

到新网络后，在「加速 → 线路邀请」里选择 `.bfr`，或运行：

```sh
byteferry probe --host 192.168.1.10 --pair "$HOME/laptop.json" \
  --route-file "$HOME/laptop.bfr" --transport realms
```

`.bfr` 不能替代 ByteFerry 的设备配对文件，也不授予额外权限。它和独立 `hysteria-rs` 命令生成的 `.invite` 不是同一种文件，不能混用。

## 重启后要不要重新导出？ {#persist}

默认每次启动都会更换外层密码，旧 `.bfr` 需要重新导出，设备配对文件不变。如果客户端下次无法通过 TCP 获取新线路，**首次导出前**就在 Rust 服务端开启 `--persist-routes`，以后每次启动都保留该参数：

```sh
byteferry serve --config "$HOME/.byteferry" --root "$HOME/ByteFerryShare" \
  --listen 192.168.1.10:8443 --realms --persist-routes
```

这个示例只开启 Realms 加速。需要固定 UDP 时也保留原来的 `--hysteria-listen`。`--config` 必须是可写的私有目录，线路凭据加密保存在 `.byteferry-routes`，公网地址在重启后重新发现。只读配置请用默认的临时线路。

只要服务身份、隧道目标地址和端口、线路配置保持一致，就能复用开启持久化后导出的邀请。改变这些配置后应重新导出。撤销设备会阻止后续文件请求，不会轮换共享的外层密码。

另见：[hysteria-rs 的 Realms 打洞原理](https://hysteria-rs.io.nexus/network/realms) · [Hysteria 2 官方 Realms 说明](https://v2.hysteria.network/zh/docs/advanced/Realms/) · [UDP 连接排查](../faq.md#udp)

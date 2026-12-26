# Hysteria 2 与 Realms 打洞

Hysteria 2 提供基于 QUIC 的传输，Realms 帮助位于不同路由器后面的设备找到彼此并尝试建立 UDP 通道。**匹配服务不转发文件**，但能看到注册和连接元数据。打洞不一定成功；如果已有稳定的内网连接，不必开启这项功能。

## 开启服务端能力

在两端运行 `byteferry runtime`。若提示运行时不可用，先检查[内嵌版或外部运行时](../guide/install.md)。Rust 主程序管理官方 Hysteria 子进程，临时目录需要允许执行。

以下示例在已有服务身份上同时开启两种线路。先等现有任务完成，再用新参数启动服务。请把 IP 换成实际网卡地址。

```sh
byteferry serve --config "$HOME/.byteferry" --root "$HOME/ByteFerryShare" \
  --listen 192.168.1.10:8443 \
  --hysteria-listen 192.168.1.10:8443 --realms
```

- `--hysteria-listen` 只负责固定端口 UDP 直连。TCP 与 UDP 可以使用同一个端口号。客户端需要能访问这个 UDP 端口。
- `--realms` 使用官方匹配服务和 STUN 协助 IPv4 打洞，使用动态 UDP 端口。只想打洞可以省略 `--hysteria-listen`。两端网络要允许相应的出站 HTTPS 和 UDP 通信。
- 使用自有匹配服务时，用 `--realm-file` 指向私有的 `realm://` 配置文件，名称至少 16 个字符。它与 `--realms` 互斥。不要把完整 URI 发到日志或工单。

外层只允许转到这个 ByteFerry TCP 服务。内层仍验证配对证书和设备权限，并校验文件。不会把文件服务器变成通用网络代理。

## 如何确认打洞成功 {#verify}

桌面端选择「直连 · 固定证书」，在「加速」页选「仅 Hysteria 2 · Realms 打洞」，连接并传一个小文件。CLI 可以先探测，再强制用同一策略传输。下例要求远端已有 `/sample.bin`，本地下载目录存在。

```sh
byteferry probe --host 192.168.1.10 --pair "$HOME/laptop.json" --transport realms
byteferry pull --host 192.168.1.10 --pair "$HOME/laptop.json" \
  --transport realms --root "$HOME/Downloads" /sample.bin /sample-realms.bin
```

| 观察结果 | 能说明什么 |
| --- | --- |
| 服务端显示 `Realms listener started` | 监听进程已启动，尚不能证明设备打洞成功。 |
| 探测显示 `selected: Hysteria 2 / QUIC / Realms` | 这次探测通过了 Realms 线路的认证。 |
| 强制 `realms` 的传输成功且目标摘要一致 | 这次文件传输确实走了打洞线路。 |
| 只显示 `Hysteria 2 / QUIC` | 走的是固定 UDP 直连，不是 Realms。 |

如果先经 Tailscale 地址取得线路信息，仍可能看到闲置 TCP 连接。仅凭连接存在不能判断文件走哪条线路。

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

邀请不能替代配对文件，也不授予额外权限。服务端重启后外层凭据轮换，需要重新导出。若内网同一台机器测试超时，请换到两个真实网络验证；同网回环和跨网打洞的结果可能不同。

另见：[Hysteria 2 官方 Realms 说明](https://v2.hysteria.network/zh/docs/advanced/Realms/) · [UDP 连接排查](../faq.md#udp)

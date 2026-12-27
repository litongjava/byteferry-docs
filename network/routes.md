# 自动选路与故障回退

在桌面端打开「新建会话 → 加速」。如果两台机器已经能用局域网或 VPN 互相访问，先试默认的「自动测速 · 故障回退」。

**线路**决定数据走 TCP、固定 UDP 还是 Realms；**加速引擎**决定本端用什么程序处理 Hysteria 2。默认的「hysteria-rs · 进程内」对应 `--hysteria-engine rust`，不需要外部程序。需要对照时可选「官方 Hysteria 2」或 `--hysteria-engine official`，见[引擎检查](./realms.md#engine)。

## 选哪种策略

| 需求 | `--transport` | 使用条件 |
| --- | --- | --- |
| 比较可用线路并保留备选 | `auto` | 固定证书直连；可另填一个备用 IP |
| 只走指定主机的 TCP / TLS | `tcp` | 能连服务端 TCP 端口 |
| 只走 Hysteria 2 UDP 直连 | `hysteria` | 服务端开启了 `--hysteria-listen`，对应 UDP 端口可达 |
| 只走 Hysteria 2 + Realms | `realms` | 服务端已注册，双端能建立打洞路径 |

通过域名代理时只走 HTTPS，不使用备用 IP 和 UDP。无法通过 HTTP 代理选择 Realms。

## 比较两个 IP

以下两个地址仅为示例，须通向同一份服务身份、相同端口和 URL 前缀。备用 IP 可以是同一台服务器的 Tailscale 地址。

```sh
byteferry probe --host 192.168.1.10 --alternate-host 100.64.1.10 \
  --pair "$HOME/laptop.json" --transport auto
```

自动模式比较主地址 TCP、可选备用 IP 的 TCP，以及服务端提供且客户端能使用的 Hysteria 2 和 Realms。备用 IP 不是第二个 UDP 目标。没有显式提供备用 IP 时，程序不会扫描网段。

- `probe:` 行是各条线路的测量结果。已建立的连接请求一个 32 KiB 的认证样本，不需要访问你的文件。
- `selected:` 是这一次探测的选择。小样本不计进程启动和打洞时间，也不代表大文件带宽。下一次 `push` 或 `pull` 会重新选路。
- 传输时以当次任务日志或桌面右上角为准。Tailscale 地址标签仅说明 IP 属于相应地址段，不能证明底层是点对点还是中继。

## 什么时候会换线路？

仅 `auto` 会保留验证成功的备用线路。传输遇到可重试的网络错误时，后续分块请求可以换线、重新加密并继续，日志会出现 `transport fallback:`。已经校验的块不用重新发送。强制某条线路时，失败不会改用另一条线路。

权限被拒绝、证书不匹配、完整性异常或用户主动取消都不是换线理由。程序也不会自动重放最终发布、移动或删除请求。若在任务末尾断线，先核实目标是否已存在，再决定是否[重试](../guide/resume.md)。

想对照同一个文件的完成时间，参见[测速方法](./benchmark.md)。

# 常见问题

## 主机可以 ping 通，为什么不能连接？ {#connect}

先用配对设备执行 `byteferry ls --host 192.168.1.10 --pair "$HOME/laptop.json" --transport tcp /`，按实际情况补端口、前缀和模式。能 ping 通只表示某条网络路径可用，不表示 TCP 服务正在监听，更不代表 UDP 通畅。

- **连接被拒绝**：检查服务是否只监听 `127.0.0.1`，以及目标地址、端口和防火墙。
- **证书不匹配**：确认是原服务身份。经过终止 HTTPS 的反代要选域名代理，纯 TCP 透传仍选固定证书。不要关闭验证。
- **已连接却不能上传**：检查设备和用户是否只读、目标父目录是否存在、是否命中排除规则、磁盘是否有空间。另核对两端系统时间。

## UDP 直连失败，Realms 也超时怎么办？ {#udp}

1. 两端运行 `byteferry runtime`，有 `hysteria-rs · in-process` 就能用默认 Rust 引擎。无需为此安装官方程序。确认服务端已开启对应的 UDP 监听或完成 Realms 注册；普通 HTTPS 代理不能透传 QUIC。
2. 分别用 `--transport tcp`、`hysteria` 和 `realms` 运行 `probe`。若连首次 TCP 发现都不可达，先在能连接的网络上生成[设备专用邀请](./network/realms.md#invite)。
3. 检查 UDP 是否被阻断、两端 NAT 是否允许打洞，以及隧道的最大传输单元（MTU）。[QUIC 初始包](https://www.rfc-editor.org/rfc/rfc9000.html#section-14)要求至少 1200 字节 UDP 载荷，另有 IP、UDP 头。MTU 为 1100 的路径即使 TCP 正常也无法容纳该包。
4. Rust 引擎报告 `STUN failed` 时检查地址发现服务，`rendezvous failed` 时检查注册和匹配服务，`punch failed` 时检查两端之间的 UDP 通路。同一 NAT 下优先用局域网直连，必要时评估 [`--realm-lan`](./network/realms.md) 会披露的地址。网络不适合 UDP 时，保留 TCP 或使用 HTTPS 代理。

## 我连的是 Tailscale 地址，怎么知道打洞了？ {#tailscale}

主机地址可以只负责首次发现，实际传输线路以任务日志为准。默认引擎显示 `hysteria-rs / QUIC / Realms` 表示 Realms 线路，`hysteria-rs / QUIC` 是固定 UDP 直连。可选官方引擎的前缀是 `Hysteria 2`。参见[如何确认打洞成功](./network/realms.md#verify)。

## 为什么速度是 0 B/s 或显示等待数据？ {#speed}

文件清单、磁盘读写、连接建立和校验都会花时间。队列速度基于近期传输字节，进度基于校验通过的字节，二者不一定同时变化。上传数据也可能暂存在系统缓冲区。先看状态和日志，再检查[小分块条件](./guide/resume.md#block-size)和[不同线路的耗时](./network/benchmark.md#wan)。

文件响应和 `sendfile` 在读写有进展时重计 120 秒空闲超时，并非整个文件必须在 120 秒内完成。握手、请求头、上传防重放时间窗和反代仍有各自的限制。

## 为什么任务在 99% 停留，之后又从队列消失？

收齐数据后还要校验和提交。完成或跳过后从队列移除，到「日志」确认结果。失败和取消的任务会保留。取消不撤回已提交文件，正在进行的 DNS 查询、建连或本地操作可能还要等一段时间。

## Windows 可以下载到 D 盘吗？

可以。在左栏选择盘符或输入 `D:\Downloads`，再从右栏下载。已经排队的任务仍使用原目录，详见[切换盘符](./desktop/index.md#windows-drive)。

## 代理日志会记录文件名吗？

请求固定发送到 `/v1` 或带前缀的路径，URL 不含文件名。代理仍能看到请求时间、流量大小和设备标识。客户端保存的会话与任务元数据可能包含明文路径。详见[代理的可见范围](./server/proxy.md#privacy)。

## 加密传输等于文件落盘加密吗？

不等于。接收方得到可直接使用的文件。需要保护磁盘内容时，应使用操作系统的磁盘加密与访问控制。仅使用可信设备和专用共享；ByteFerry 尚未经过独立安全审计。

# Linux kTLS 与 sendfile

当 Linux 是发送方时，kTLS 可以让内核负责 TLS 记录加密，`sendfile` 可以直接把文件数据送进套接字，减少用户态搬运。它优化的是**发送文件块**这一段，不能缩短网络传播时间。

## 如何启用

在 Linux 服务端给原有启动命令增加 `--ktls`，默认关闭。内核需要提供 TLS 支持；如果以模块提供，由系统管理员按发行版配置加载 `tls`。

```sh
byteferry serve --config "$HOME/.byteferry" --root "$HOME/ByteFerryShare" \
  --listen 192.168.1.10:8443 --ktls
```

固定证书直连时，新版客户端会识别服务端声明，不需要给 `push` 或 `pull` 另加 `--ktls`。

| 方向 | 发送方条件 | 在哪里看成功记录 |
| --- | --- | --- |
| 下载 | Linux 服务端支持 kTLS；接收端可以是其他系统 | 服务端 `kTLS sendfile: block sent` |
| 上传 | Linux 客户端和服务端支持相应能力 | 客户端 `kTLS upload sendfile: block sent` |

启动时出现 `kTLS available` 表示能力探测通过，不代表某次传输已经走了 `sendfile`。Windows 或 macOS 上传、HTTPS 代理模式不使用这条 Linux 上传路径。

## 失败会不会退回明文？

不会。上传线程先建立独立的固定证书 TLS 1.3 连接。若内核交接或 `sendfile` 不可用，客户端会丢弃专用连接，重新读取并校验该块，再尝试常规加密上传。服务端交接失败会关闭对应连接，必要时可在任务结束后去掉 `--ktls` 重新启动。

证书、设备授权和内容校验失败不会触发绕过检查的降级。每个文件最终仍会验证 SHA-256。

## 为什么开启后速度差别不大？

源文件预校验、接收和最终校验仍要使用用户态内存。`/proc/net/tls_stat` 的 `TlsTxSw` 和 `TlsRxSw` 代表内核软件加密，不是网卡卸载。即使内层使用 `sendfile`，外层 Hysteria 仍由用户态进程处理。不能称为全程零拷贝，也不能据此保证比 SSH 快。

如瓶颈是跨网丢包、中继或延迟，先[对比传输线路](./benchmark.md)，再观察 CPU 占用和实际发送记录。

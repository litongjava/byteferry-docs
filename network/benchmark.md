# 测速方法与实测数据

选线路时优先比较同一份文件从开始到校验完成的时间。`probe` 用小样本快速筛选，不能代替真实文件传输。下面的数据来自独立测试环境，不是服务承诺。

## 复现一组对照

准备一份不含敏感信息的 `sample.bin` 放到测试共享。确保客户端目标目录为空、设备具有读取权限，并在服务端开启想比较的传输方式。每条线路用不同的目标名，避免复用断点。

```sh
host=192.168.1.10
pair="$HOME/laptop.json"
out=$(mktemp -d "$HOME/byteferry-speed.XXXXXXXX")
for route in tcp hysteria realms auto; do
  time byteferry pull --host "$host" --pair "$pair" --transport "$route" \
    --root "$out" --workers 4 --adaptive /sample.bin "/$route.bin"
done
sha256sum "$out"/*.bin
```

在服务端对源文件执行 `sha256sum sample.bin`，与每份成功下载的文件比对；macOS 可用 `shasum -a 256`。记录实际选中线路、文件大小、重用量和错误，失败或超时单独列出，不要算作零速。建议轮换次序做多轮，比较中位数。

- **任务耗时**：包含清单、传输、校验和提交，不含开始前的选路。吞吐量用实际文件字节数除以任务秒数，再除以 1024 得到 KiB/s。
- **总耗时**：从命令启动到退出，包含探测、建立连接和打洞。传小文件时这部分占比可能更大。

## Rust 引擎与官方引擎对照 {#engines}

保持 `--transport` 不变，用 `--hysteria-engine rust` 或 `--hysteria-engine official` 选择本端引擎。要比较双端组合，服务端和客户端都要设置。先用 `byteferry runtime` 核对版本，官方引擎需要额外的[官方程序](../guide/install.md#engine)。

以下为一组 macOS ARM64 客户端与 Linux 服务端的跨网下载记录。每次 4 MiB，4 个工作线程，无断点复用，核对 SHA-256。速率按整条命令的耗时计算，含建立连接和校验。

| 双端引擎 | 线路 | 各轮耗时（秒） | 速率（MiB/s） |
| --- | --- | ---: | ---: |
| hysteria-rs `12977cd` | Realms | 16.512 | 0.242 |
| hysteria-rs `12977cd` | Tailscale 固定 UDP | 36.137、42.711 | 0.101 |
| 官方 v2.14.1 | Tailscale 固定 UDP | 29.729、30.553 | 0.133 |

同一条固定 UDP 线路上，这组 Rust 样本比官方慢。Realms 只有一次 Rust 下载记录，没有同批官方 Realms 对照，不能把换线路的提升归因于引擎。需要排查时，可给 Rust 发送端设置 `BYTEFERRY_QUIC_STATS=1`，查看 RTT、拥塞窗口、MTU 和判丢计数。下载看服务端，上传看客户端；UDP 字节数含协议开销，不等于文件大小。

## 跨网下载样本 {#wan}

ByteFerry 0.3.0，Linux x64 对 Linux x64，服务端到客户端跨太平洋下载。每条线路传输同一份 1,048,619 字节随机数据一次，最多 4 个线程，自适应并发，未复用断点。每个成功样本都经过摘要及逐字节比对。

| 入口与策略 | 任务耗时 | 总耗时 | 任务吞吐量 |
| --- | ---: | ---: | ---: |
| 内网地址，固定 TCP | 13.53 秒 | 13.54 秒 | 75.69 KiB/s |
| Hysteria 2 + Realms | 5.66 秒 | 9.93 秒 | 180.93 KiB/s |
| 自动，选中内网 TCP | 10.21 秒 | 21.30 秒 | 100.30 KiB/s |
| Tailscale 地址，TCP 透传 | 95.06 秒 | 95.07 秒 | 10.77 KiB/s |
| Tailscale 地址，UDP 直连 | 10.30 秒 | 未记录 | 99.42 KiB/s |

这轮 Realms 最快，自动模式却选了内网 TCP。原因是自动模式按当时 32 KiB 样本的表现排序，不知道接下来大文件的持续吞吐。内网 TCP 已经过隧道分流，Tailscale TCP 入口另有 TCP 透传，UDP 直连另用只读实例。**测试既不是同一路由下的协议对比，也不能证明 Tailscale 主动限速。**

## 发送路径和恢复验证

- Linux 回环上传 20 MiB 加 37 字节，开启 kTLS 时观察到 6 次成功的 `sendfile`。模拟第一次调用不受支持后，客户端改为加密缓冲上传，文件仍逐字节一致。这个测试验证的是回退，不是跨网加速比例。
- 另一组跨网故障测试使用官方子进程，在首个 256 KiB 块完成后中断该进程。自动模式改用 TCP / TLS，同一任务继续完成，源文件和目标文件摘要一致。默认 Rust 引擎没有独立的 Hysteria 进程。

若自己的测试只有 TCP 成功，请看[UDP 与 MTU 排查](../faq.md#udp)，不要先把线程数调到最大。

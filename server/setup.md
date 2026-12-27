# 启动文件服务

让一台机器运行 `byteferry serve`，另一台通过配对文件访问它。默认使用 TLS 1.3，**固定证书直连不需要买域名或证书**。新建服务默认不开启 Hysteria，也不会注册 Realms。

## 分开存放文件和身份

| 参数 | 示例 | 用途 |
| --- | --- | --- |
| `--config` | `$HOME/.byteferry` | 保存服务端身份、证书和设备授权，只有服务端管理者能访问。 |
| `--root` | `$HOME/ByteFerryShare` | 普通配对设备看到的 `/`。只放打算共享的数据。 |
| `--users-root` | `$HOME/ByteFerryUsers` | 可选的用户独立目录父路径，不能与上面两个目录重叠。 |

示例假设内网地址为 `192.168.1.10`，请改为服务器实际拥有并且客户端可达的地址。建议以普通用户运行，只允许需要访问的网段连接。

```sh
umask 077
mkdir -p "$HOME/ByteFerryShare"
byteferry init --config "$HOME/.byteferry"
```

`init` 只在第一次执行，目标必须是新目录。妥善保管身份及其备份。连接失败时不要把重建身份当作排障手段，否则原有设备需要重新配对。

## 监听和验收

```sh
byteferry serve --config "$HOME/.byteferry" \
  --root "$HOME/ByteFerryShare" --listen 192.168.1.10:8443
```

在另一个终端[签发设备配对](./access.md)，将 `laptop.json` 安全交给客户端，再在客户端验证：

```sh
byteferry ls --host 192.168.1.10 --port 8443 --transport tcp \
  --pair "$HOME/laptop.json" /
```

能返回包含 `entries` 的列表就表示 TLS、设备授权和目录访问均可用。空共享返回空列表。浏览器地址栏发送的是 GET，不能代替这项验证。

## 限制可见文件 {#exclude}

要过滤名称，在**原来的**启动命令里添加限制。下面是整条命令，切换前请等任务完成，停止旧进程，不要重复运行 `init`。

```sh
byteferry serve --config "$HOME/.byteferry" \
  --root "$HOME/ByteFerryShare" --listen 192.168.1.10:8443 \
  --exclude-name '.*,*.key,*.p12' --exclude-root 'private,backups'
```

- `--exclude-name` 匹配任意层级的单个名称。上例使 `.env` 和 `reports/signing.key` 都不可访问。
- `--exclude-root` 只检查根目录第一层。`/private` 隐藏，`/reports/private` 不因这条规则隐藏。
- 多个模式用逗号分开，支持 `*` 和 `?`，ASCII 字母不区分大小写。给模式加引号，避免 shell 先展开通配符。

列表和直接输入路径都受限，包括读写、移动、复制、删除。递归复制遇到受限项会失败。Unix 上启用排除规则时也会拒绝多重硬链接文件。默认没有额外的排除模式。

::: warning 优先使用专用共享目录
名称过滤不能检查源码或普通配置文件中的秘密，也不能代替目录隔离。不要把整个家目录或系统目录当成共享根。不要把服务身份放进共享，哪怕已经隐藏了点文件。
:::

## 后续运维

保持两端系统时间同步，偏差控制在约 120 秒以内。服务重启会中断当前连接，只要保留原身份和授权，设备无需重新配对。默认要重新导出线路邀请；Rust 服务端可在发邀请前开启 [`--persist-routes`](../network/realms.md#persist) 以便重启后复用。公网入口还要配置来源限制和磁盘额度。

- 原生直连或 TCP 透传：[配对与权限](./access.md)。
- 需要域名、路径分流：[Nginx 与 Cloudflare](./proxy.md)。
- 尝试跨网 UDP：[Hysteria 2 与 Realms](../network/realms.md)。

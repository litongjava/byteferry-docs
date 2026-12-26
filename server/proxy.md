# Nginx 与 Cloudflare

先判断谁向客户端出示 TLS 证书。**原服务端出示证书就选直连，代理出示域名证书就选代理模式。** 这个文档站只托管说明，不是文件服务入口。下文的 `transfer.example.com` 需要换成自己的域名。

| 入口 | 客户端模式 | 可以按 URL 分流吗？ |
| --- | --- | --- |
| 直连内网或 VPN 地址 | `direct`，固定证书 | 不经过 HTTP 代理 |
| Nginx `stream` 透传 TCP | `direct`，固定证书 | 不能，Nginx 不解析请求 |
| Nginx 终止 HTTPS 或 Cloudflare 代理 | `proxy`，公开 CA 和域名 | 可以，须保留完整入口路径 |

## 用 URL 前缀复用域名 {#prefix}

默认文件操作发送到 `POST /v1`。指定 `--url-prefix /byteferry` 后只接受 `POST /byteferry/v1`。两端填相同前缀，不要把 `/v1` 再写进前缀。

```sh
byteferry serve --config "$HOME/.byteferry" --root "$HOME/ByteFerryShare" \
  --listen 127.0.0.1:8443 --url-prefix /byteferry
```

在已有域名证书的 Nginx HTTPS `server` 中添加以下配置。将默认自签身份的**公开证书** `cert.pem` 安装为 `/etc/nginx/byteferry-cert.pem`，不要复制服务端私钥或配对文件给这个回源配置。

```nginx
location = /byteferry/v1 {
    client_max_body_size 5m;
    proxy_pass https://127.0.0.1:8443;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_ssl_protocols TLSv1.3;
    proxy_ssl_server_name on;
    proxy_ssl_name byteferry.local;
    proxy_ssl_trusted_certificate /etc/nginx/byteferry-cert.pem;
    proxy_ssl_verify on;
    proxy_read_timeout 120s;
    proxy_cache off;
}
```

这里的 `proxy_pass` 不带结尾斜杠或额外 URI，否则可能替换原路径。自定义源站证书要相应调整 CA 与服务器名称。检查并加载配置后，用配对设备实际发起请求：

```sh
byteferry ls --host transfer.example.com --port 443 --mode proxy \
  --url-prefix /byteferry --pair "$HOME/laptop.json" /
```

## Cloudflare 回源 {#cloudflare}

- **橙云代理**：使用支持的 HTTPS 端口和 Full (strict)，源站需要与回源域名匹配且受信的证书链。可由上面的 Nginx 提供，或在初始化全新服务时用 `init --cert` 和 `--key` 指定。证书被复制进身份目录，续期时也要更新副本。使用固定证书的设备更换证书后需更新配对。
- **Cloudflare Tunnel**：对默认自签 HTTPS 源站，让 `cloudflared` 信任 `cert.pem`，设置 `--origin-server-name byteferry.local`、`--origin-ca-pool` 指向该证书，并启用 `--no-chunked-encoding`。不要关闭证书验证。
- **请求约束**：需要 TLS 1.3、HTTP/1.1 回源，保留 `ByteFerry-Device`、`Content-Length` 和二进制请求体，允许至少 5 MiB 请求。避免给该 API 路径加缓存、重定向、交互挑战或分块回源。大文件预校验和提交可能超过代理超时。

普通 HTTP 反代不转发 Hysteria 2 UDP。代理模式只走 HTTPS。若需要加速，请单独配置[可直连的服务](../network/realms.md)。

## 代理能看见文件名吗？ {#privacy}

文件名、目录和搜索词不写入请求 URL。代理模式在 TLS 内还使用配对密钥对请求和响应做 AES-256-GCM 认证加密。代理能看到域名、前缀、设备标识、请求时间、连接地址和流量大小，因此不要把文件名、密码或其他敏感信息写进自定义前缀。

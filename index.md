---
layout: home
title: ByteFerry 使用手册
hero:
  name: ByteFerry
  text: 跨设备加密文件传输
  tagline: 在 Windows、macOS 和 Linux 之间收发文件。每台设备单独配对，传输中断后只补传未通过校验的分块。
  image:
    src: /ferry.svg
    alt: 两台设备之间双向传输经过加密的文件块
  actions:
    - theme: brand
      text: 第一次传输 →
      link: /guide/start
    - theme: alt
      text: 安装与构建
      link: /guide/install
features:
  - icon:
      src: /desktop.svg
    title: 桌面客户端
    details: 左侧选本地文件，右侧选远程目录。切换 Windows 盘符，拖放文件，到队列里暂停或重试。
    link: /desktop/
    linkText: 使用双栏界面
  - icon:
      src: /terminal.svg
    title: 命令行工具
    details: 用 push 上传目录，用 pull 取回文件。为每个任务指定并发数、带宽上限和同名文件处理方式。
    link: /cli/
    linkText: 查看命令示例
  - icon:
      src: /server.svg
    title: 自建服务端
    details: 选择要共享的目录，给每台设备签发配对文件。多人共用一台服务器时，可隔离目录并设置只读权限。
    link: /server/setup
    linkText: 配置文件服务
---

## 哪种连接适合你？

- [局域网或已有 VPN](./network/routes.md) 先用固定证书直连，再比较主机和备用 IP 的速度。
- [两端都在路由器后面](./network/realms.md) 用内置的 hysteria-rs 和 Realms 尝试 UDP 打洞，确认数据走哪条线路。
- [已有 HTTPS 域名](./server/proxy.md) 用 Nginx 按路径转发，或通过 Cloudflare 连接到源站。
- [大文件传到一半断了](./guide/resume.md) 保留暂存文件，检查路径和分块大小，再继续传输。

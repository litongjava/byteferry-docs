# 第一次传输

先让一台电脑同时扮演服务端和客户端。把一段文字上传到独立共享，再下载成另一个文件并逐字节比较。整个过程只监听本机，不需要域名、外部账号或公网端口。

以下示例用 Bash 和已加入 `PATH` 的 `byteferry`。如果还没有程序，先看[安装与构建](./install.md)。已有别人签发的配对文件？直接看[桌面连接](../desktop/index.md)或[命令行传输](../cli/index.md)。

## 1. 创建测试目录

在第一个终端中执行。`mktemp` 每次都会生成新路径，不会替换已有服务的身份。

```sh
lab=$(mktemp -d "$HOME/byteferry-demo.XXXXXXXX")
cd "$lab"
mkdir local shared
printf 'Hello, ByteFerry!\n' > local/hello.txt
byteferry init --config identity
byteferry device --config identity issue demo demo.json
pwd
```

记下 `pwd` 打印的目录。`shared` 是唯一共享目录；`identity` 存服务身份；`demo.json` 只给测试客户端使用。后两者都不能放进 `shared` 或 `local`。

## 2. 在第一个终端启动服务

```sh
byteferry serve --config identity --root shared --listen 127.0.0.1:18443
```

看到 `ByteFerry TLS 1.3 listening on 127.0.0.1:18443` 后保留这个窗口。示例使用 `18443`，不会占用默认的 `8443`。端口被占用时要同时修改两端。

## 3. 在第二个终端往返一份文件

将下面第一行换成上面 `pwd` 输出的目录。`--root local` 指定客户端目录，`/hello.txt` 这样的路径则是相对各自根目录的路径。

```sh
cd "$HOME/byteferry-demo.XXXXXXXX"
byteferry push --host 127.0.0.1 --port 18443 --pair demo.json \
  --root local /hello.txt /received.txt
byteferry ls --host 127.0.0.1 --port 18443 --pair demo.json /
byteferry pull --host 127.0.0.1 --port 18443 --pair demo.json \
  --root local /received.txt /returned.txt
cmp local/hello.txt local/returned.txt && echo '文件一致'
```

列表中应有 `received.txt`，最后输出 `文件一致`。重复运行时遇到同名文件是默认的防覆盖行为，可以改用新目标名。结束后在服务端按 `Ctrl+C`。确认不再需要样本后，可以删除这次创建的整个测试目录。

## 换成两台设备

1. 在服务端选择一个客户端能访问的内网或 VPN 地址，按[启动文件服务](../server/setup.md)配置。`127.0.0.1` 只代表当前电脑。
2. 给每台设备[单独签发配对文件](../server/access.md)，通过可信方式交给设备所有者。不要发送管理员的 `pair.json`。
3. 在客户端选择「直连 · 固定证书」，填服务端地址和端口，先列目录，再传文件。只有跨网络速度不理想时才需要[比较线路](../network/routes.md)。

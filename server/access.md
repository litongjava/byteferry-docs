# 配对与多用户权限

配对文件是设备凭据，不是普通的服务器地址簿。每台设备用独立文件，才可以单独撤销。客户端不需要输入服务端的系统账号或系统密码。

## 给一台设备授权

在服务端运行下面的命令。这里假设已经[初始化身份](./setup.md)，输出路径位于共享以外，且文件尚不存在。

```sh
cfg="$HOME/.byteferry"
byteferry device --config "$cfg" issue laptop "$HOME/laptop.json"
byteferry device --config "$cfg" issue viewer "$HOME/viewer.json" --read-only
byteferry device --config "$cfg" list
```

未绑定用户的 `laptop` 可读写普通共享，**包括删除和覆盖**；`viewer` 只能查看和下载。通过已验证主机身份的 SSH 或其他可信渠道分别交付。不要公开下载链接，不要复制服务端管理员 `pair.json`、`key.pem` 或整个配置目录。

### 用密码保护配对文件 {#protect}

在持有该文件的可信设备上运行。按终端提示输入密码，不要把密码写进命令行。

```sh
byteferry protect "$HOME/laptop.json" "$HOME/laptop.bfp"
byteferry ls --host 192.168.1.10 --pair "$HOME/laptop.bfp" /
```

`.bfp` 使用 PBKDF2-HMAC-SHA256 和 AES-256-GCM 保护凭据。它不会删除原来的 JSON，也不会覆盖目标文件。确认新文件能解锁后妥善处理明文副本。保护配对文件不等于加密已下载到磁盘的文件。

## 为不同用户隔离目录

如果两个人不应该看到对方的文件，不要给他们签发普通共享配对。在服务端创建独立的父目录，用下面的命令替代原 `serve` 命令。

```sh
mkdir -m 700 "$HOME/ByteFerryUsers"
byteferry serve --config "$HOME/.byteferry" --root "$HOME/ByteFerryShare" \
  --users-root "$HOME/ByteFerryUsers" --listen 192.168.1.10:8443
```

在另一个服务端终端创建用户并绑定设备：

```sh
cfg="$HOME/.byteferry"
byteferry user --config "$cfg" add alice --access read-write
byteferry user --config "$cfg" add bob
byteferry device --config "$cfg" issue alice-pc "$HOME/alice-pc.json" --user alice
byteferry device --config "$cfg" issue alice-view "$HOME/alice-view.json" --user alice --read-only
byteferry device --config "$cfg" issue bob-pc "$HOME/bob-pc.json" --user bob
byteferry user --config "$cfg" list
byteferry device --config "$cfg" list
```

| 设备 | 远程 `/` | 权限 |
| --- | --- | --- |
| `alice-pc` | Alice 的独立目录 | 跟随用户，当前可读写 |
| `alice-view` | 同一个 Alice 目录 | 设备固定只读 |
| `bob-pc` | Bob 的独立目录 | 跟随用户，新用户默认只读 |
| `laptop` | 普通共享 | 不会自动变成任何人的独立设备 |

`user list` 显示相对 `--users-root` 的随机目录名。设备首次认证访问时创建目录。停用 `--users-root` 后，已绑定用户的设备会被拒绝，不会改为访问普通共享。权限不细分到单个文件。

## 修改权限或撤销

以下是独立操作，按需选择。调整用户权限不能突破设备的只读限制。

```sh
byteferry user --config "$cfg" set-access alice read-only
byteferry device --config "$cfg" revoke alice-view
byteferry user --config "$cfg" revoke bob
```

无需重启，从下一次请求起生效。已获准的单次请求可能仍会完成，已下载文件也不会被收回。撤销用户保留磁盘文件，重新创建同名用户不会继承旧目录或旧配对。管理员凭据不能用 `device revoke` 撤销，泄露时需要停服更换身份并重新签发设备。

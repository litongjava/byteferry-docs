# 命令行传输

`push` 和 `pull` 的最后两个参数始终是**源路径、目标路径**。`--root` 指定客户端本地目录，远程根目录由配对决定。两边的文件参数都以 `/` 开头，不是磁盘绝对路径。

例如 `--root "$HOME/Downloads" /notes.txt /inbox/notes.txt` 用于 `push` 时，读的是本机下载目录里的 `notes.txt`，写入的是远程共享中的 `inbox` 子目录。目标父目录要先存在。

## 查看和传输文件

以下命令在客户端的同一个 Bash 终端执行。先准备 `Downloads/notes.txt`，把地址和配对文件路径改成自己的。非默认端口需在每条客户端命令中加 `--port`。

```sh
host=192.168.1.10
pair="$HOME/laptop.json"
local_dir="$HOME/Downloads"
byteferry ls --host "$host" --pair "$pair" /
# 仅在不存在时创建
byteferry mkdir --host "$host" --pair "$pair" /inbox
byteferry push --host "$host" --pair "$pair" --root "$local_dir" \
  /notes.txt /inbox/notes.txt
byteferry pull --host "$host" --pair "$pair" --root "$local_dir" \
  /inbox/notes.txt /from-server.txt
cmp "$local_dir/notes.txt" "$local_dir/from-server.txt"
```

在 Windows PowerShell 中，命令行用法相同，但本机目录可以带盘符：

```powershell
.\byteferry.exe pull --host 192.168.1.10 --pair "$HOME\laptop.json" --root 'D:\Downloads' /inbox/notes.txt /from-server.txt
```

## 上传目录并限速

```sh
byteferry push --host "$host" --pair "$pair" --root "$local_dir" \
  --workers 4 --adaptive --limit-kib 8192 --conflict rename \
  /photos /inbox/photos
```

| 参数 | 效果 |
| --- | --- |
| `--workers 4` | 单个文件最多 4 个并发线程，默认 4。 |
| `--adaptive` | 在并发上限内按情况调整，CLI 需显式开启。 |
| `--limit-kib 8192` | 这个任务最多 8 MiB/s。`0` 表示不限速。 |
| `--conflict rename` | 同名时增加序号。默认是 `fail`，还有 `skip`、`overwrite`。 |
| `--transport auto` | 比较可用线路。可指定 `tcp`、`hysteria`、`realms`，详见[选路](../network/routes.md)。 |

## 只在远端操作

`cp` 和 `mv` 不把文件下载到本地，也不覆盖同名目标。下面只改动刚刚创建的副本。

```sh
byteferry cp --host "$host" --pair "$pair" /inbox/notes.txt /copy.txt
byteferry mv --host "$host" --pair "$pair" /copy.txt /archive.txt
byteferry rm --host "$host" --pair "$pair" --confirm /archive.txt
```

`rm` 要求 `--confirm`，会把条目移入服务端的私有回收站。[恢复和覆盖](../guide/resume.md#trash)是不同操作。

## 其他命令

- `init`、`serve`：[创建身份与启动服务](../server/setup.md)。
- `device`、`user`、`protect`：[签发、限制、加密和撤销配对](../server/access.md)。
- `probe`、`runtime`、`invite`：[测试线路与导出邀请](../network/realms.md)。
- `update`：[检查、安装与回滚](../guide/updates.md)。

运行 `byteferry --help` 可查看当前构建包含的命令。只编译 CLI 的版本没有 `gui` 子命令。

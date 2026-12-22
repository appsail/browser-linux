# browser-linux

在网页里运行的 Linux 桌面：[v86](https://github.com/copy/v86) 模拟 x86 电脑，启动 [TinyCore Linux](http://tinycorelinux.net/) 15。

公开版：https://iost.si （虚拟机不能上网）

## 部署公开版

```sh
node build.mjs && npx wrangler deploy   # 需要系统里有 zstd
```

## 自用版（虚拟机能上网）

```sh
cd relay && npm ci && HOSTS=127.0.0.1 node server.mjs
```

然后打开 http://127.0.0.1:8088/ 。`HOSTS` 是逗号分隔的监听地址。中继没有登录验证，只应监听本机或私有网络，不要放到公网。

## 说明

- `vm/desktop.state.gz` 是已开机的快照。网址加 `?cold` 会从 `vm/linux.iso` 完整开机，约一两分钟。
- 重做快照时要保持 `index.html` 里的网卡地址不变。

`vm/` 里的第三方文件沿用各自的许可证：v86（BSD-2-Clause）、SeaBIOS（LGPLv3）、TinyCore Linux（GPLv2 等）。

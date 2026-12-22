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

## 许可证

本项目自己的代码（`vm/` 以外的文件）采用 [MIT](LICENSE)。`vm/` 里是未经修改的第三方文件，沿用各自的许可证：

| 文件 | 来源 | 许可证 |
| --- | --- | --- |
| `libv86.js`、`v86.wasm` | [v86](https://github.com/copy/v86) 0.5.494 | BSD-2-Clause |
| `seabios.bin`、`vgabios.bin` | [v86 仓库的 bios 目录](https://github.com/copy/v86/tree/master/bios) | LGPL |
| `linux.iso` | [TinyCore Linux 15.0](https://distro.ibiblio.org/tinycorelinux/15.x/x86/release/)，[源码](https://distro.ibiblio.org/tinycorelinux/15.x/x86/release/src/) | GPLv2 等 |
| `desktop.state.gz` | 上述 ISO 开机后的内存快照 | 同上 |

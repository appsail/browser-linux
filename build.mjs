// 生成公开的静态版到 dist/：不带网络中继，快照切成 20 MiB 的片（Cloudflare 单文件上限 25 MiB）
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const root = import.meta.dirname, out = path.join(root, "dist"), SIZE = 20 << 20;
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "vm"), { recursive: true });
for (const f of ["libv86.js", "v86.wasm", "seabios.bin", "vgabios.bin", "linux.iso"]) fs.copyFileSync(path.join(root, "vm", f), path.join(out, "vm", f));
const state = fs.readFileSync(path.join(root, "vm/desktop.state.gz")), parts = [];
const tag = crypto.createHash("sha256").update(state).digest("hex").slice(0, 8);
for (let i = 0; i * SIZE < state.length; i++) {
  const n = `vm/desktop-${tag}.${i}.bin`; fs.writeFileSync(path.join(out, n), state.subarray(i * SIZE, (i + 1) * SIZE)); parts.push(n);
}
const src = fs.readFileSync(path.join(root, "index.html"), "utf8"), re = /^const NET=true,STATE=.*$/m;
if (!re.test(src)) throw new Error("index.html 里找不到 NET/STATE 配置行");
fs.writeFileSync(path.join(out, "index.html"), src.replace(re, `const NET=false,STATE=${JSON.stringify(parts)};`));
fs.writeFileSync(path.join(out, "_headers"), "/vm/desktop-*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n");
console.log("dist/ 已生成，快照", parts.length, "片");

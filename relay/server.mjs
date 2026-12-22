// 网页 + 虚拟机网络中继（wisp）。只监听 Tailscale 地址和本机。
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import dgram from "node:dgram";
const W = "./node_modules/@mercuryworkshop/wisp-js/src/";
const { server: wisp } = await import(W + "entrypoints/server.mjs");
const { NodeTCPSocket } = await import(W + "server/net.mjs");
const ROOT = path.resolve(import.meta.dirname, ".."), PORT = 8088;
const HOSTS = (process.env.HOSTS || "127.0.0.1").split(",");
Object.assign(wisp.options, { allow_private_ips: false, allow_loopback_ips: false, allow_udp_streams: false,
  port_blacklist: [25, 465, 587], stream_limit_total: 256, dns_result_order: "ipv4first", parse_real_ip: false });
const own = () => new Set(Object.values(os.networkInterfaces()).flat().map(i => i.address));
class Guarded extends NodeTCPSocket { // 也不许连本机自己的公网地址
  async connect(ip) { if (!ip || own().has(ip.replace(/^::ffff:/i, ""))) throw new Error("blocked: this host"); return super.connect(ip); }
}
const FILES = { "/": ["index.html", "text/html; charset=utf-8"], "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/vm/libv86.js": ["vm/libv86.js", "text/javascript"], "/vm/v86.wasm": ["vm/v86.wasm", "application/wasm"] };
for (const f of ["seabios.bin", "vgabios.bin", "linux.iso", "desktop.state.gz"]) FILES["/vm/" + f] = ["vm/" + f, "application/octet-stream"];
const ns = () => (fs.readFileSync("/etc/resolv.conf", "utf8").match(/^nameserver\s+(\S+)/m) || [])[1] || "1.1.1.1";
const dnsQuery = (q, r) => { // 虚拟机的 DNS 查询交给本机解析器
  const parts = []; let n = 0;
  q.on("data", d => { n += d.length; n > 1500 ? q.destroy() : parts.push(d); }).on("end", () => {
    const msg = Buffer.concat(parts), a = ns(), u = dgram.createSocket(a.includes(":") ? "udp6" : "udp4");
    let over = false; const end = (c, b) => { if (over) return; over = true; clearTimeout(t); u.close(); r.writeHead(c, { "content-type": "application/dns-message" }).end(b); };
    const t = setTimeout(() => end(504), 5000);
    u.on("error", () => end(502)).on("message", m => end(200, m)); u.send(msg, 53, a);
  });
};
const web = (q, r) => {
  if (q.method === "POST" && q.url === "/dns-query") return same(q) ? dnsQuery(q, r) : r.writeHead(403).end();
  const f = FILES[q.url.split("?")[0]];
  if (!f || !["GET", "HEAD"].includes(q.method)) return r.writeHead(404).end();
  const p = path.join(ROOT, f[0]);
  fs.stat(p, (e, s) => {
    if (e) return r.writeHead(404).end();
    const tag = `"${s.size}-${s.mtimeMs}"`, h = { "content-type": f[1], etag: tag, "cache-control": "no-cache" };
    if (q.headers["if-none-match"] === tag) return r.writeHead(304, h).end();
    r.writeHead(200, { ...h, "content-length": s.size });
    if (q.method === "HEAD") return r.end();
    fs.createReadStream(p).on("error", () => r.destroy()).pipe(r);
  });
};
const allowed = new Set(HOSTS.map(h => `${h}:${PORT}`));
const same = q => allowed.has(q.headers.host) && q.headers.origin === "http://" + q.headers.host;
const up = (q, s, head) => { // 只接受本页面发起的连接，防止别的网站借道
  s.on("error", () => {});
  if (q.url !== "/net/" || !same(q)) return s.end("HTTP/1.1 403 Forbidden\r\n\r\n");
  wisp.routeRequest(q, s, head, { TCPSocket: Guarded });
};
for (const h of HOSTS) http.createServer(web).on("upgrade", up).on("error", e => { console.error(h, e.message); process.exit(1); }).listen(PORT, h, () => console.log("listening", h, PORT));

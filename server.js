import http from "node:http";
import os from "node:os";
import express from "express";
import { bootstrap } from "@mercuryworkshop/proxy-bootstrap";

const PORT = process.env.PORT || 3030;
const USER = process.env.ACCESS_USER; // volitelné: když nastavíš, vyžaduje heslo
const PASS = process.env.ACCESS_PASS;
const startedAt = Date.now();
const logBuffer = [];
let publicIp = "zjišťuji...";

function addLog(line) {
	const entry = `[${new Date().toLocaleTimeString("cs-CZ")}] ${line}`;
	logBuffer.push(entry);
	if (logBuffer.length > 200) logBuffer.shift();
	console.log(entry);
}
const clientIp = (req) =>
	(req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.socket.remoteAddress || "?").replace(/^::ffff:/, "");
const localIps = () =>
	Object.entries(os.networkInterfaces()).flatMap(([n, l]) =>
		(l || []).filter((i) => !i.internal && i.family === "IPv4").map((i) => `${i.address} (${n})`));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

fetch("https://api.ipify.org", { signal: AbortSignal.timeout(4000) })
	.then((r) => r.text()).then((t) => (publicIp = t.trim()))
	.catch(() => (publicIp = "nepodařilo se zjistit"));

const { routeRequest, routeUpgrade } = await bootstrap();
const app = express();

app.use((req, res, next) => {
	if (USER && PASS) {
		const h = (req.headers.authorization || "").replace(/^Basic /, "");
		const [u, p] = Buffer.from(h, "base64").toString().split(":");
		if (u !== USER || p !== PASS) {
			res.writeHead(401, { "WWW-Authenticate": 'Basic realm="proxy"' });
			return res.end("Auth required");
		}
	}
	next();
});

app.use((req, res, next) => {
	if (req.path !== "/status" && !req.path.startsWith("/wisp")) {
		const t0 = Date.now();
		res.on("finish", () => addLog(`${clientIp(req)} ${req.method} ${req.path} -> ${res.statusCode} (${Date.now() - t0} ms)`));
	}
	next();
});

app.get("/status", (req, res) => {
	const up = Math.round((Date.now() - startedAt) / 1000);
	res.type("html").send(`<!doctype html><html lang="cs"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="5">
<title>Stav</title><style>body{font-family:system-ui;background:#111;color:#eee;padding:20px}
.i{background:#1b1f2a;border-radius:10px;padding:12px 16px;margin-bottom:16px;line-height:1.7}
pre{background:#0a0c10;border-radius:10px;padding:12px;overflow:auto;max-height:60vh;font-size:.85rem}</style>
<div class="i">Port: <b>${esc(PORT)}</b><br>Veřejná IP: <b>${esc(publicIp)}</b><br>
Lokální IP: <b>${esc(localIps().join(", ") || "žádná")}</b><br>Běží: <b>${up} s</b></div>
<pre>${esc(logBuffer.slice().reverse().join("\n") || "Zatím žádné požadavky.")}</pre></html>`);
});

app.use((req, res, next) => {
	if (routeRequest(req, res)) return;
	next();
});
app.use(express.static("public"));

const server = http.createServer(app);
server.on("upgrade", routeUpgrade);
server.listen(PORT, "0.0.0.0", () => {
	console.log("==============================");
	console.log(" Proxy běží, port: " + PORT);
	console.log(" Lokální IP: " + (localIps().join(", ") || "žádná"));
	console.log(" Stav a log: /status");
	console.log("==============================");
});

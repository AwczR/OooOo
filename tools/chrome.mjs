// 开一个无头 Chrome，用 CDP 说话。没有依赖。
import fs from 'fs'; import { spawn } from 'child_process';
export async function chrome() {
  const dir = fs.mkdtempSync('/tmp/ooo-'), p = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-frame-rate-limit', '--hide-scrollbars', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const u = await new Promise((ok, bad) => { let b = ''; p.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); p.on('exit', () => bad(new Error(b))); });
  const tab = (await (await fetch(`http://127.0.0.1:${new URL(u).port}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {}, subs = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, bad] = wait[m.id]; delete wait[m.id]; m.error ? bad(new Error(m.error.message)) : ok(m.result); } else for (const f of subs) f(m); };
  const send = (method, params = {}) => new Promise((ok, bad) => { wait[++id] = [ok, bad]; ws.send(JSON.stringify({ id, method, params })); });
  return { send, on: f => subs.push(f),
    async open(url) { await send('Page.enable'); const done = new Promise(r => subs.push(m => m.method === 'Page.loadEventFired' && r())); await send('Page.navigate', { url }); await done; },
    async eval(x) { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    async close() { ws.close(); const gone = new Promise(r => p.on('exit', r)); p.kill(); await gone; for (let i = 0; i < 5; i++) try { fs.rmSync(dir, { recursive: true, force: true }); break; } catch { await new Promise(r => setTimeout(r, 200)); } } };
}

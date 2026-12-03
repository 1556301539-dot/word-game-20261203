// Screenshot driver for Compound Cauldron: drives the headless Chrome shell
// over CDP with the Node standard library only (global WebSocket), navigates
// to each ?shot= scene, waits for window.__shotReady, and saves a JPEG.
// Usage:
//   node shot.mjs <port> <shots.json> <screenshots-dir> [quality]
// Exits non-zero if any scene errors or never becomes ready.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const [port, shotsPath, outDir, qualityArg] = process.argv.slice(2);
const quality = Number(qualityArg ?? 82);
mkdirSync(outDir, { recursive: true });
const shots = JSON.parse(readFileSync(shotsPath, 'utf8'));

const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

async function getJson(path) {
  const res = await fetch(`http://127.0.0.1:${port}${path}`);
  if (!res.ok) throw new Error(`CDP HTTP ${res.status} on ${path}`);
  return res.json();
}

class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        console.error('PAGE EXCEPTION:', JSON.stringify(msg.params.exceptionDetails).slice(0, 800));
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        console.error('PAGE CONSOLE ERROR:', JSON.stringify(msg.params.args).slice(0, 500));
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    };
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function waitReady(cdp, timeoutMs = 30000) {
  const start = Date.now();
  for (;;) {
    const r = await cdp.send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    if (r.result && r.result.value === true) return;
    const err = await cdp.send('Runtime.evaluate', { expression: 'window.__shotError || null', returnByValue: true });
    if (err.result && err.result.value) throw new Error(`page error: ${err.result.value}`);
    if (Date.now() - start > timeoutMs) throw new Error('timed out waiting for __shotReady');
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

async function main() {
  const targets = await getJson('/json/list');
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target found');
  const cdp = new Cdp(page.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (const shot of shots) {
    const url = `http://127.0.0.1:8090/${shot.query}`;
    await cdp.send('Page.navigate', { url });
    await waitReady(cdp);
    const shot2 = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
    const buf = Buffer.from(shot2.data, 'base64');
    const path = `${outDir}/${shot.name}`;
    writeFileSync(path, buf);
    console.log(`${shot.name}: ${buf.length} bytes (${(buf.length / 1024).toFixed(1)} KiB) from ${url}`);
    if (buf.length > 262144) console.log(`  WARNING: over the 256 KiB cap`);
  }
  cdp.close();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

// Gemeinsam für ide-pruefung.mjs und sql-pruefung.mjs: startet Chrome ohne Fenster und steuert ihn (keine Abhängigkeiten, Node ab 22).
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const warte = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!CHROME) { console.error('Chrome nicht gefunden: Pfad in der Umgebungsvariable CHROME angeben.'); process.exit(2); }

// ---------- Browser über das DevTools-Protokoll ----------
const laufende = new Set();      // bei Strg + C keine Browser zurücklassen
['SIGINT', 'SIGTERM'].forEach(z => process.on(z, () => { laufende.forEach(c => c.kill()); process.exit(130); }));
export async function starteBrowser() {
    const profil = mkdtempSync(path.join(tmpdir(), 'ide-pruefung-'));
    const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--window-size=1400,1000', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
    laufende.add(chrome); chrome.once('exit', () => laufende.delete(chrome));
    let port; for (let i = 0; i < 100 && !port; i++) { await warte(100); try { port = readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* noch nicht da */ } }
    const seite = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'), ws = new WebSocket(seite.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
    let nr = 0; const offen = {}, log = [], hoerer = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); hoerer.forEach(f => f(d)); if (offen[d.id]) { offen[d.id](d); delete offen[d.id]; } if (d.method === 'Runtime.exceptionThrown') log.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
    const send = (method, params = {}) => new Promise(r => { offen[++nr] = r; ws.send(JSON.stringify({ id: nr, method, params })); });
    await send('Page.enable'); await send('Runtime.enable');
    return { log, send, hoere: f => hoerer.push(f), ev: async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; },
        ende: () => { const zu = new Promise(r => chrome.once('exit', r)); chrome.kill(); return zu.then(() => { try { rmSync(profil, { recursive: true, force: true, maxRetries: 5 }); } catch (e) { /* Rest räumt das System weg */ } }); } };
}

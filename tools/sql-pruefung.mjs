// Prüft alle eingebetteten SQL-Fenster in der echten SQL-IDE (Ferien-Wartung, siehe CLAUDE.md).
//
//   node tools/sql-pruefung.mjs            alle Seiten mit SQL-IDE (rund 1 Minute)
//   node tools/sql-pruefung.mjs uebung     nur Seiten, deren Pfad das enthält
//
// Je Fenster: IDE geladen → vorbereiteter SQL-Text da → Datenbank geladen (Tabellen und Zeilenzahl wie in der .sqlite-Datei)
// → SELECT liefert die richtige Zeilenzahl → CREATE TABLE und INSERT wirken → falsche Abfrage wird gemeldet → keine fremden Server.
// Seiten und Datenbanken kommen aus dem Repo, nur /embed/ vom echten Server. Es wird nichts verändert. Exit 1 bei Befunden.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { starteBrowser, warte } from './pruef-browser.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), filter = process.argv[2] || '', HOST = 'https://edu-mrh.de/';
const seiten = [];
(function suche(ordner) {
    for (const n of readdirSync(ordner).sort()) {
        if (/^(\.|material|Material|node_modules|geheim|templates)/.test(n)) continue;
        const p = path.join(ordner, n);
        if (statSync(p).isDirectory()) suche(p);
        else if (n.endsWith('.html') && /<iframe\b[^<]*<script[\s\S]{0,600}?sql-IDE-embedded\/includeIDE\.js/.test(readFileSync(p, 'utf8'))) seiten.push(path.relative(ROOT, p).split(path.sep).join('/'));
    }
})(ROOT);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' };
const zeilen = (db, t) => db.prepare('SELECT COUNT(*) AS n FROM "' + t + '"').get().n;

async function pruefeSeite(seite) {
    const s = await starteBrowser(), fremd = new Set(), ergebnis = [];
    s.hoere(d => {
        if (d.method === 'Network.requestWillBeSent' && /^https?:/.test(d.params.request.url) && !d.params.request.url.startsWith(HOST)) fremd.add(new URL(d.params.request.url).host);
        if (d.method !== 'Fetch.requestPaused') return;
        const url = new URL(d.params.request.url), f = path.join(ROOT, path.normalize(decodeURIComponent(url.pathname))), id = { requestId: d.params.requestId };
        if (url.pathname.startsWith('/embed/') || !f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) s.send('Fetch.continueRequest', id);
        else s.send('Fetch.fulfillRequest', { ...id, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: TYP[f.split('.').pop()] || 'application/octet-stream' }], body: readFileSync(f).toString('base64') });
    });
    await s.send('Network.enable'); await s.send('Fetch.enable', { patterns: [{ urlPattern: HOST + '*' }] });
    await s.send('Page.navigate', { url: HOST + encodeURI(seite) });
    const bis = async (f, ms) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await f()) return true; await warte(150); } return false; };
    const F = i => `[...document.querySelectorAll('iframe')].filter(f => /sql-IDE-embedded/.test(f.srcdoc))[${i}]`;
    await bis(() => s.ev(`document.readyState === 'complete'`), 20000);
    const anzahl = await s.ev(`[...document.querySelectorAll('iframe')].filter(f => /sql-IDE-embedded/.test(f.srcdoc)).length`);
    for (let i = 0; i < anzahl; i++) {
        const text = await s.ev(`${F(i)}.textContent`), id = (/'id'\s*:\s*'([^']+)'/.exec(text) || [])[1] || 'Fenster ' + (i + 1), url = (/'databaseURL'\s*:\s*'([^']+)'/.exec(text) || [])[1], befund = [];
        ergebnis.push([id, befund]);
        // Nur dieses Fenster zeigen: Die Fenster liegen in Abschnitten, die sonst ausgeblendet sind
        await s.ev(`(() => { const f = ${F(i)}; for (let e = f; e && e !== document.documentElement; e = e.parentElement) { e.classList.remove('hidden'); if (getComputedStyle(e).display === 'none') e.style.setProperty('display', 'block', 'important'); } f.scrollIntoView({ block: 'center', behavior: 'instant' }); })()`);
        const D = `${F(i)}.contentDocument`;
        if (!await bis(() => s.ev(`!!${D}.querySelector('.monaco-editor .view-line')`), 25000)) { befund.push('IDE nicht geladen'); continue; }
        const datei = url && path.join(ROOT, new URL(url).pathname);
        if (!datei || !existsSync(datei)) { befund.push('Datenbankdatei fehlt im Repo: ' + url); continue; }
        const db = new DatabaseSync(datei, { readOnly: true }), tabellen = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map(x => x.name);
        const baum = () => s.ev(`JSON.stringify([...${D}.querySelectorAll('.jo_db_tree .jo_tableheader')].map(e => e.innerText.replace(/\\s+/g, ' ').trim()))`).then(JSON.parse);
        if (!await bis(async () => (await baum()).length >= tabellen.length, 15000)) befund.push('Datenbank unvollständig: erwartet ' + tabellen.join(', ') + ', da ' + (await baum()).join(', '));
        const erste = ((/<script[^>]*>([\s\S]*?)<\/script>/.exec(text) || [])[1] || '').split('\n').map(z => z.trim()).find(Boolean) || '';
        if (erste && !(await s.ev(`${D}.querySelector('.monaco-editor .view-lines').textContent.replace(/\\u00a0/g, ' ')`)).includes(erste.slice(0, 25))) befund.push('Vorbereiteter SQL-Text fehlt: ' + erste.slice(0, 40));

        const stand = () => s.ev(`JSON.stringify({ von: (${D}.querySelector('.jo_pagination') || {}).innerText || '', fehler: ${D}.querySelector('.jo_errorsTab').innerText, kein: !!${D}.querySelector('.jo_errorsTab .jo_noErrorMessage'), ergebnis: ${D}.querySelector('.jo_result-inner').innerText.slice(0, 300), start: ${D}.querySelector('.img_start').classList.contains('jo_active') })`).then(JSON.parse);
        // Echte Mausklicks und Tastendrücke: Auf element.click() reagiert der Startknopf der IDE nicht
        const klick = async (sel, dx, dy) => {
            const p = JSON.parse(await s.ev(`(() => { const f = ${F(i)}, a = f.getBoundingClientRect(), b = f.contentDocument.querySelector('${sel}').getBoundingClientRect(); return JSON.stringify([a.x + f.clientLeft + b.x + (${dx} ?? b.width / 2), a.y + f.clientTop + b.y + (${dy} ?? b.height / 2)]); })()`));
            for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await s.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
        };
        const sicht = () => s.ev(`${D}.querySelector('.monaco-editor .view-lines').innerText.replace(/\\s+/g, '')`), m = process.platform === 'darwin' ? 4 : 2;
        const schreibe = async sql => {
            for (let versuch = 0; versuch < 4; versuch++) {      // der erste Klick kommt manchmal, bevor der Editor bereit ist
                await klick('.monaco-editor .view-lines', 60, 12);
                for (const type of ['keyDown', 'keyUp']) await s.send('Input.dispatchKeyEvent', { type, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: m, ...(type === 'keyDown' ? { commands: ['selectAll'] } : {}) });
                await s.send('Input.insertText', { text: sql });
                if (await bis(async () => await sicht() === sql.replace(/\s+/g, ''), 1000)) break;
            }
            await warte(700);      // die IDE übersetzt erst nach einer kurzen Pause
        };
        const starte = async () => { await bis(async () => (await stand()).start, 3000); await klick('.img_start', null, null); await warte(300); };
        const zaehlt = async (sql, soll, was) => {
            await schreibe(sql); await starte();
            const ok = async () => { const t = (await stand()).ergebnis.replace(/\s+/g, ' '); return new RegExp('(^|\\D)' + soll + '(\\D|$)').test(t.replace(/PRUEF_N/i, '')) && /PRUEF_N/i.test(t); };
            if (!await bis(ok, 4000)) befund.push(was + ': erwartet ' + soll + ', angezeigt „' + (await stand()).ergebnis.replace(/\s+/g, ' ').slice(0, 80) + '“');
        };
        for (const t of tabellen) await zaehlt(`SELECT COUNT(*) + 70000 AS PRUEF_N FROM ${t};`, 70000 + zeilen(db, t), 'Zeilen in ' + t);
        await schreibe('CREATE TABLE Pruefung (Nr INTEGER);'); await starte(); await schreibe('INSERT INTO Pruefung VALUES (71234);'); await starte();
        await zaehlt('SELECT Nr AS PRUEF_N FROM Pruefung;', 71234, 'INSERT und SELECT');
        await schreibe('SELECT * FROM GibtEsNicht;'); await warte(700);
        let f = await stand(); if (f.start) { await starte(); f = await stand(); }
        if (!/GibtEsNicht/i.test(f.fehler + f.ergebnis)) befund.push('Falsche Abfrage wird nicht gemeldet');
        db.close();
    }
    const js = [...new Set(s.log.map(l => l.split('\n')[0].slice(0, 160)))];
    if (js.length) ergebnis.push(['JavaScript', js.slice(0, 3)]);
    if (fremd.size) ergebnis.push(['Fremde Server', [...fremd]]);
    if (!anzahl) ergebnis.push(['Seite', ['keine SQL-Fenster gefunden']]);
    await s.ende();
    return ergebnis;
}

let fenster = 0, schlecht = 0;
await Promise.all(seiten.filter(x => x.includes(filter)).map(async seite => {
    const e = await Promise.race([pruefeSeite(seite), warte(240000).then(() => [['Seite', ['Zeitüberschreitung']]])]).catch(x => [['Seite', ['Prüfung abgebrochen: ' + x.message]]]);
    console.log(seite); e.forEach(([id, b]) => { fenster++; if (b.length) schlecht++; console.log((b.length ? '  ✗ ' : '  ✓ ') + id + b.map(x => '\n       ' + x).join('')); });
}));
console.log('\n' + fenster + ' Fenster geprüft, ' + (!fenster ? 'keine Seite gefunden.' : schlecht ? schlecht + ' mit Befund.' : 'alle in Ordnung.'));
process.exit(schlecht || !fenster ? 1 : 0);

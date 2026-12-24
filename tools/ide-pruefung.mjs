// Prüft alle Java-Projekte mit Coach in der echten Online-IDE (Ferien-Wartung, siehe CLAUDE.md).
//
//   node tools/ide-pruefung.mjs                  alle Projekte (rund 3 Minuten, 4 Browser nebeneinander)
//   node tools/ide-pruefung.mjs informatik/12    nur Projekte, deren Seite oder id das enthält
//   node tools/ide-pruefung.mjs --browser 2 …    weniger Browser gleichzeitig (Standard 4)
//
// Je Projekt: Seite laden → Ausgangsstand kompiliert → eingebauter Fehler wird vom Coach mit richtiger Zeile gemeldet
// → Lösung (Online-IDE/LSG ….json) einsetzen → Tests → Programm nach dem Testlauf starten → was bleibt im Coach offen?
// Voraussetzungen: Node ab 22, Google Chrome (anderer Ort: Umgebungsvariable CHROME). Die Seiten kommen aus dem Repo
// (eigener kleiner Server), die IDE selbst wie immer von edu-mrh.de. Es wird nichts verändert. Exit 1 bei Befunden.
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteBrowser, warte } from './pruef-browser.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv.slice(2), b = arg.indexOf('--browser'), browser = b >= 0 ? +arg.splice(b, 2)[1] : 4, filter = arg[0] || '';
// Hier darf mit fertiger Lösung etwas offen bleiben: Aufgaben zum Ausprobieren, die ein einzelner Start nicht erledigt
const BEOBACHTEN = /Aufgabe|Spielen|Stufe|Winkel|Äste|⭐|Finale|Fassung/;

// Ebenso ganze Projekte: Breakout besteht aus Tricks zum Ausprobieren, die Häufigkeiten fragen nach einer Eingabe
const BEOBACHTEN_ID = ['j10-24-breakout', 'j10-27-haeufigkeit'];

// ---------- Projekte suchen ----------
const projekte = [];
(function suche(ordner) {
    for (const n of readdirSync(ordner).sort()) {
        if (/^(\.|material|Material|node_modules|geheim)/.test(n)) continue;
        const p = path.join(ordner, n);
        if (statSync(p).isDirectory()) suche(p);
        else if (n.endsWith('.html')) {
            const seite = path.relative(ROOT, p).split(path.sep).join('/');
            for (const id of new Set([...readFileSync(p, 'utf8').matchAll(/data-coach2?="([^"]+)"/g)].map(m => m[1]))) if ((seite + ' ' + id).includes(filter)) projekte.push({ seite, id, frage: id.startsWith('j10-spiel-') ? '?spiel=' + id.slice(10) : '' });
        }
    }
})(path.join(ROOT, 'informatik'));

// ---------- Server ----------
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' };
const server = createServer((q, a) => {
    const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])));
    if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; }
    a.writeHead(200, { 'Content-Type': TYP[f.split('.').pop()] || 'application/octet-stream' }); a.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASIS = 'http://localhost:' + server.address().port + '/';

// ---------- Ein Projekt ----------
async function pruefe(s, p) {
    const befund = [], I = `online_ide_access.getIDE('${p.id}')`, DIV = `[...document.querySelectorAll('.java-online')].find(x => x.dataset.javaOnline.includes("'${p.id}'"))`;
    await s.send('Storage.clearDataForOrigin', { origin: BASIS.slice(0, -1), storageTypes: 'local_storage,indexeddb' });
    s.log.length = 0; await s.send('Page.navigate', { url: BASIS + encodeURI(p.seite) + p.frage }); await warte(500);
    const bis = async (f, ms, min = 0) => { const t = Date.now(); await warte(min); while (Date.now() - t < ms) { if (await f()) return true; await warte(200); } return false; };
    if (!await bis(() => s.ev(`!!(window.online_ide_access && ${I})`), 30000)) return ['IDE nicht geladen'];
    const coach = () => s.ev(`(() => { const b = document.querySelector('[data-coach="${p.id}"], [data-coach2="${p.id}"]'), neu = b.matches('[data-coach2]'); return JSON.stringify({ chips: [...b.querySelectorAll('.c2-chip, .coach-chip')].filter(e => !e.hidden).map(e => e.textContent), offen: [...b.querySelectorAll(neu ? '.c2-tab:not(.fertig)' : '.coach-schritte > li:not(.erledigt):not(.coach-info)')].map(e => e.innerText.replace(/\\s+/g, ' ')), text: b.innerText }); })()`).then(JSON.parse);
    const chip = async () => (await coach()).chips[0] || '';
    const knopf = a => s.ev(`${I}.ide.getActionManager().trigger('${a}')`), laeuft = () => s.ev(`${I}.ide.getActionManager().isActive('interpreter.start') === false`);
    const setze = (n, t) => s.ev(`(async () => { const a = ${I}, w = a.ide, f = a.getFiles().find(x => x.getName() === ${JSON.stringify(n)}), neu = ${JSON.stringify(t)}; if (!f) return 'Datei fehlt'; if (f.getText().trim() === neu.trim()) return ''; w.setFileActive(f.file); await new Promise(r => setTimeout(r, 350)); const e = w.getMonacoEditor(); e.executeEdits('t', [{ range: e.getModel().getFullModelRange(), text: neu }]); await new Promise(r => setTimeout(r, 200)); return f.getText().trim() === neu.trim() ? '' : 'ließ sich nicht setzen'; })()`);
    const fehler = () => s.ev(`JSON.stringify([...${DIV}.querySelectorAll('.jo_error-line')].filter(e => /Fehler/.test((e.querySelector('.jo_error_category') || e).textContent)).map(e => e.innerText.replace(/\\s+/g, ' ').slice(0, 140)))`).then(JSON.parse);

    if (!await bis(async () => /✓|✗/.test(await chip()), 15000)) befund.push('Coach findet keinen Übersetzungsstand');
    await warte(2000);
    const dateien = JSON.parse(await s.ev(`JSON.stringify(${I}.getFiles().map(f => [f.getName(), f.getText()]))`)), haupt = dateien.find(d => /Hauptprogramm/.test(d[0])) || dateien[0];
    // 1. Fehlerliste der IDE und Coach
    const falsch = haupt[1].trimEnd() + '\n\nint pruefFehler = "x";\n', zeile = falsch.split('\n').findIndex(z => /pruefFehler/.test(z)) + 1;
    await setze(haupt[0], falsch);
    if (!await bis(async () => (await coach()).text.includes('Zeile ' + zeile), 8000, 800)) befund.push('Eingebauter Fehler in Zeile ' + zeile + ' nicht gemeldet (Aufbau der Fehlerliste geändert?): ' + await chip());
    await setze(haupt[0], haupt[1]);
    // 2. Lösung und Tests
    const json = await s.ev(`(/'jsonFilename'\\s*:\\s*'([^']+)'/.exec(${DIV}.dataset.javaOnline) || [])[1]`), lsg = json && path.join(ROOT, path.dirname(p.seite), 'Online-IDE', 'LSG ' + json);
    if (!json || !existsSync(lsg)) { befund.push('info: keine Lösungsdatei, nur Fehlerliste und Start geprüft'); }
    else for (const m of JSON.parse(readFileSync(lsg, 'utf8')).modules) { const n = m.name.endsWith('.java') ? m.name : m.name + '.java', r = await setze(n, m.text); if (r) befund.push(n + ': ' + r); }
    await bis(async () => /✓/.test(await chip()) && !(await fehler()).length, 8000, 2200);
    const f = await fehler(); if (f.length) befund.push('Übersetzungsfehler: ' + f.slice(0, 3).join(' | '));
    if (await s.ev(`${I}.getFiles().some(f => /@Test/.test(f.getText()))`)) {
        await knopf('interpreter.startTests');
        let vorher = '', stand = '';
        await bis(async () => { stand = (await coach()).chips.join(' | '); const fertig = /bestanden/.test(stand) && stand === vorher; vorher = stand; return fertig; }, 60000, 600);
        const m = /(\d+) von (\d+) bestanden/.exec(stand);
        if (!m) befund.push('Testlauf ohne Ergebnis: ' + stand); else if (json && existsSync(lsg) && m[1] !== m[2]) befund.push('Tests: ' + m[0]);
        await warte(500);
    }
    // 3. Programmstart nach dem Testlauf
    if (!await s.ev(`${I}.ide.getActionManager().isActive('interpreter.start')`)) befund.push('Programm lässt sich nach dem Testlauf nicht starten');
    await knopf('interpreter.start'); await bis(async () => !await laeuft(), 9000, 1200); await warte(1000);
    const nachher = await coach();
    if (/rechnet schon sehr lange/.test(nachher.text)) befund.push('Coach meldet „rechnet schon sehr lange“');
    const offen = BEOBACHTEN_ID.includes(p.id) ? [] : nachher.offen.filter(o => !BEOBACHTEN.test(o)); if (json && existsSync(lsg) && offen.length) befund.push('Trotz Lösung offen: ' + offen.map(o => o.slice(0, 60)).join(' ; '));
    await knopf('interpreter.stop');
    // „parentElement“ wirft die IDE seit Dez. 2026 selbst beim Schließen des Grafikfensters, ohne Folgen
    const js = [...new Set(s.log.filter(l => !/Worker|reading 'parentElement'/.test(l)).map(l => l.split('\n')[0].slice(0, 160)))]; if (js.length) befund.push('JavaScript-Fehler: ' + js.slice(0, 3).join(' | '));
    return befund;
}

const schlange = projekte.slice(), ergebnis = [];
await Promise.all(Array.from({ length: Math.min(browser, projekte.length) }, async (_, i) => {
    await warte(i * 700); let s = await starteBrowser();
    for (let p; (p = schlange.shift());) {
        let r; for (let v = 0; v < 2; v++) { try { r = await Promise.race([pruefe(s, p), warte(120000).then(() => null)]); if (!r) { r = ['Zeitüberschreitung (2 Minuten)']; await s.ende(); s = await starteBrowser(); } } catch (e) { r = ['Prüfung abgebrochen: ' + e.message]; } if (!r.some(x => !x.startsWith('info'))) break; }      // ein zweiter Versuch gegen Zufallsfehler
        ergebnis.push([p, r]); const schlimm = r.some(x => !x.startsWith('info'));
        console.log((schlimm ? '✗ ' : '✓ ') + p.id + '  (' + p.seite + ')' + r.map(x => '\n     ' + x).join(''));
    }
    await s.ende();
}));
server.close();
const n = ergebnis.filter(([, r]) => r.some(x => !x.startsWith('info'))).length;
console.log('\n' + ergebnis.length + ' Projekte geprüft, ' + (n ? n + ' mit Befund.' : 'alle in Ordnung.') + ' Von Hand nachsehen: Endlosrekursion 12/1.5 (Fassung A), Stillstand 12/4.5, Dauer von 12/4.3.');
process.exit(n ? 1 : 0);

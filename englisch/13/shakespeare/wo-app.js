/* The Wooden O, Oberfläche: verbindet Erzähler (wo-kern.js), Bild (wo-bild.js) und Spiele. Alles bleibt im Browser (localStorage 'wo:…'). */
(function () {
    'use strict';
    const WO = window.WO, $ = s => document.querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
    const OFFEN = /[?&]open\b/.test(location.search);
    const lager = { hol(k) { try { return JSON.parse(localStorage.getItem('wo:' + k)); } catch (e) { return null; } }, leg(k, v) { try { localStorage.setItem('wo:' + k, JSON.stringify(v)); } catch (e) { /* gesperrt */ } }, weg(k) { try { localStorage.removeItem('wo:' + k); } catch (e) { /* gesperrt */ } } };
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // *kursiv*, **fett**, [[Wort|Erklärung]], {name}
    const text = t => esc(t).replace(/\{name\}/g, erz ? esc(erz.s.name) : '').replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, w, e) => '<span role="button" tabindex="0" class="glosse" data-e="' + e + '">' + w + '</span>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
    const NAMEN = Object.assign(WO.NAMEN || {}, { will: 'Will', henslowe: 'Philip Henslowe', alleyn: 'Edward Alleyn', robin: 'Robin, boy player', bess: 'Bess', alden: 'Mistress Alden', vane: 'A lord', tom: 'Tom, apprentice', preacher: 'Preacher', pieman: 'Pie-man', tobias: 'Tobias, waterman', gatekeeper: 'Gatekeeper', stallwoman: 'Stall-woman', harper: 'Joan Harper, bookseller', kyd: 'Thomas Kyd', marlowe: 'Christopher Marlowe' });
    const HERKUNFT = { craft: ['Glover’s apprentice', 'From Stratford-upon-Avon. Good hands, no money. You know Will’s street.'], stranger: ['Child of refugees', 'Your family fled from Antwerp. Londoners call you a “stranger”.'], disguise: ['A girl in a doublet', 'In a skirt nobody would hire you. So you don’t wear one.'] };

    const bild = new WO.Bild($('#cv')); let erz = null, mappe = Object.assign(WO.mappe(), lager.hol('mappe') || {}), jetzt = null, marken = [], gang = null, verlauf = [], tonAn = !!lager.hol('ton');
    const sichern = () => { if (erz) lager.leg('stand', erz.snap); lager.leg('mappe', mappe); };

    // ---------- Ton (selbst erzeugt, standardmäßig aus) ----------
    let ac = null; function ton(n) {
        if (!tonAn) return; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime;
        const s = (f, a, d, art, l) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = art || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(l || .12, t + a + .015); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); o.connect(g).connect(ac.destination); o.start(t + a); o.stop(t + a + d + .05); };
        const r = (a, d, f, l) => { const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n); const q = ac.createBufferSource(), h = ac.createBiquadFilter(), g = ac.createGain(); q.buffer = b; h.type = 'bandpass'; h.frequency.value = f; h.Q.value = .7; g.gain.value = l; q.connect(h).connect(g).connect(ac.destination); q.start(t + a); };
        ({ muenze() { s(2100, 0, .25, 'triangle', .07); s(3150, .05, .35, 'triangle', .05); }, papier() { r(0, .22, 3200, .12); }, holz() { s(190, 0, .12, 'triangle', .2); }, trompete() { [392, 392, 523].forEach((f, i) => { s(f, i * .28, i === 2 ? .8 : .24, 'sawtooth', .05); s(f * 2, i * .28, i === 2 ? .7 : .2, 'square', .015); }); }, schwert() { [0, .18, .4].forEach(a => { s(1480, a, .3, 'square', .02); r(a, .1, 5000, .12); }); }, donner() { r(0, 1.6, 130, 1.3); }, jubel() { r(0, 2.6, 900, .35); r(.2, 2.2, 1700, .2); }, zauber() { [880, 1175, 1568].forEach((f, i) => s(f, i * .07, .5, 'sine', .05)); }, wolf() { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(240, t); o.frequency.linearRampToValueAtTime(520, t + .5); o.frequency.setValueAtTime(520, t + 1.1); o.frequency.linearRampToValueAtTime(330, t + 1.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .3); g.gain.linearRampToValueAtTime(0, t + 1.9); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 2); }, wind() { r(0, 2.2, 420, .4); }, pfiff() { s(1900, 0, .18, 'sine', .09); s(2300, .24, .3, 'sine', .09); }, lachen() { r(0, 1.1, 1100, .3); r(.1, .9, 1900, .15); }, glocke() { s(196, 0, 2.6, 'sine', .14); s(470, 0, 1.4, 'sine', .04); } }[n] || (() => {}))();
    }

    // ---------- Anzeige ----------
    const W = { crown: ['Crown', 'How much the Queen’s people trust you'], crowd: ['Crowd', 'How much the people of London like you'], company: ['Company', 'What the players think of you'], will: ['Will’s trust', 'How close you are to Will'] };
    function werte() { const s = erz && erz.s; $('#werte').innerHTML = s ? Object.entries(W).map(([k, w]) => '<span class="w" title="' + w[1] + ': ' + s[k] + ' / 20"><span>' + w[0] + '</span><span class="lauf"><i style="width:' + s[k] * 5 + '%"></i></span></span>').join('') + '<span class="w d" title="Your money">' + s.d + 'd</span>' : ''; }
    function neuZahl() { const n = mappe.notizen.filter(x => !(mappe.gesehen || []).includes(x)).length, b = mappe.buch.filter(x => !mappe.gelesen.includes(x)).length; [['#b-heft i', n], ['#b-buch i', b]].forEach(([s, z]) => { const e = $(s); e.hidden = !z; e.textContent = z; }); }
    function toast(t) { const d = document.createElement('div'); d.textContent = t; const k = $('#toast'); while (k.children.length > 3) k.firstChild.remove(); k.append(d); setTimeout(() => d.remove(), 3600); }
    function feld(html) { const f = $('#feld'); f.innerHTML = html; f.scrollTop = 0; glossen(f); groesse(); return f; }
    function glossen(r) { $$('.glosse', r).forEach(b => b.onclick = e => { e.stopPropagation(); const war = b.classList.contains('offen'); $$('.glosse.offen', r).forEach(x => x.classList.remove('offen')); $$('.glossentext', r).forEach(x => x.remove()); if (war) return; b.classList.add('offen'); const g = document.createElement('span'); g.className = 'glossentext'; g.innerHTML = '<strong>' + b.innerHTML + '</strong>: ' + b.dataset.e; (b.closest('blockquote, p') || b.parentNode).after(g); groesse(); }); }
    const kopf = (cv, id, laune) => bild.portrait(cv, id, laune);
    let gr = 0; function groesse() { cancelAnimationFrame(gr); gr = requestAnimationFrame(() => { const c = $('#cv'); if (c.clientWidth !== bild.css[0] || c.clientHeight !== bild.css[1]) bild.groesse(); }); }
    new ResizeObserver(groesse).observe($('#buehne'));
    function ich() { const s = erz.s, x = {}; (s.kleid || []).forEach(id => Object.assign(x, WO.KLEIDER.find(k => k.id === id).k)); WO.Bild.ich(s.herkunft, x); }
    const setzMarken = l => { marken = l; $('#marken').innerHTML = ''; l.forEach(m => { const b = document.createElement('button'); b.type = 'button'; b.className = m.klasse || ''; b.textContent = m.text; if (m.titel) b.setAttribute('aria-label', m.titel); b.onclick = m.klick; m.el = b; $('#marken').append(b); }); };
    const ui = { feld, bild, get erz() { return erz; }, kopf, ton, text, marken: setzMarken, ich };

    let alt = 0; function schleife(z) {
        const dt = Math.min(.05, (z - alt) / 1000 || 0); alt = z;
        if (!document.hidden && $('#schicht').dataset.voll !== '1') {
            bild.tick(dt); const me = bild.person('me'); if (gang && me && !gang.still) bild.schau(me.x);
            marken.forEach(m => { const p = m.ph ? WO.PH(m.x, m.y) : [m.x, m.y]; const [x, y] = bild.schirm(p[0], p[1]); m.el.style.left = x + 'px'; m.el.style.top = Math.max(30, y) + 'px'; m.el.style.visibility = x < -60 || x > bild.css[0] + 60 ? 'hidden' : ''; });
            if (gang && gang.ziel && me && Math.abs(me.x - gang.ziel.x) < 4) { const d = gang.ziel.dann; gang.ziel = null; d(); }
        } requestAnimationFrame(schleife);
    } requestAnimationFrame(schleife);

    // ---------- Ablauf ----------
    function starte(id) {
        const z = erz.starte(id); mappe.szenen = mappe.szenen || []; if (!mappe.szenen.includes(id)) mappe.szenen.push(id); sichern(); gang = null; $('#titelkarte').hidden = true; setzMarken([]); bild.leute = []; ich(); ort(z.ort); $('#wo-ort').textContent = akt(z.akt).nr + ' · ' + z.name; werte(); geh();
    }
    const akt = id => WO.AKTE.find(a => a.id === id) || { nr: '' };
    function ort(n) { bild.ort(n); setzMarken([]); }
    function geh() {
        gang = null; setzMarken([]); $('#buehne').classList.remove('gehbar'); const x = jetzt = erz.weiter(); werte(); neuZahl(); sichern();
        if (x.szene) return starte(x.szene); if (x.leer) return aktende(WO.SZENEN[erz.s.szene].akt);
        if (x.ort) ort(x.ort); if (x.bild) Object.assign(bild, x.bild); if (x.ton) ton(x.ton);
        if (x.leute) { bild.stelle(x.leute); bild.schau(x.leute.reduce((a, l) => a + l.x, 0) / x.leute.length); }
        if (x.rolle !== undefined) $('#feld').classList.toggle('als', !!x.rolle);
        if (x.titel && !x.punkte) return titel(x);
        if (x.s) return rede(x); if (x.q) return original(x); if (x.gespraech) return gespraech(x); if (x.n) return erzaehler(x);
        if (x.wahl) return wahl(x); if (x.gang) return begeh(x); if (x.spiel) return spiel(x); if (x.frage) return frage(x);
        if (x.karte) return karte(x.karte, geh); if (x.kann) return kann(x); if (x.ende) return aktende(x.ende); geh();
    }
    const spricht = id => bild.leute.forEach(a => { a.spricht = a.id === id; });
    const weiterKnopf = '<div class="weiter"><button type="button" class="haupt" data-weiter>Continue</button></div>';
    function weiterBei(f, dann) { const b = $('[data-weiter]'); b.onclick = e => { e.stopPropagation(); (dann || geh)(); }; const k = $$('.rede, .erzaehler', f)[0]; if (k) k.onclick = e => { if (!e.target.closest('button, .glosse') && !String(getSelection())) (dann || geh)(); }; b.focus({ preventScroll: true }); }
    function merk(wer, t) { verlauf.push([wer, t]); if (verlauf.length > 40) verlauf.shift(); }
    function rede(x) { const t = erz.text(x.t); merk(NAMEN[x.s], t); spricht(x.s); const a = bild.person(x.s); if (a) a.laune = x.m || ''; const f = feld('<div class="rede"><canvas width="236" height="236" class="kopf" aria-hidden="true"></canvas><div><h2>' + NAMEN[x.s] + '</h2><p class="t">' + text(t) + '</p></div></div>' + weiterKnopf); kopf($('#feld canvas'), x.s, x.m); weiterBei(f); }
    function erzaehler(x) { const t = erz.text(x.n); merk('', t); spricht(''); weiterBei(feld('<div class="erzaehler"><p class="t">' + text(t) + '</p></div>' + weiterKnopf)); }
    function original(x) { merk(x.by, x.q.replace(/\[\[([^|]+)\|[^\]]+\]\]/g, '$1')); spricht(''); weiterBei(feld('<p class="leise">Original text. Tap the dotted words for help.</p><blockquote class="original">' + text(x.q) + '</blockquote><cite class="quelle">' + text(x.by) + '</cite>' + weiterKnopf)); }
    function wahl(x) { spricht(''); const o = erz.optionen(x), l = verlauf[verlauf.length - 1]; const f = feld('<div class="wahl">' + (l ? '<p class="kontext">' + (l[0] ? l[0].split(',')[0] + ': ' : '') + text(l[1].length > 130 ? '… ' + l[1].slice(-120).replace(/^\S*\s/, '') : l[1]).replace(/<\/?(em|strong)>/g, '') + '</p>' : '') + o.map((q, i) => '<button type="button" data-i="' + i + '">' + text(q.t) + '</button>').join('') + '</div>'); $$('[data-i]', f).forEach(b => b.onclick = () => { const q = o[+b.dataset.i]; merk('You', q.t); erz.waehle(x, q); geh(); }); }
    function gespraech(x) { spricht(''); const f = feld('<div class="wahl"><p class="kontext">' + text(x.n) + '</p>' + x.punkte.map((p, i) => '<button type="button" data-i="' + i + '">' + text(p.name) + '</button>').join('') + '</div>'); $$('[data-i]', f).forEach(b => b.onclick = () => { merk('You', x.punkte[+b.dataset.i].name); erz.fragen(x, +b.dataset.i); geh(); }); }
    function titel(x) { const k = $('#titelkarte'); k.innerHTML = '<h1>' + text(x.titel) + '</h1><p>' + text(x.sub || '') + '</p><small>tap to continue</small>'; k.hidden = false; feld(''); let aus = false; const w = () => { if (aus) return; aus = true; k.hidden = true; geh(); }; k.onclick = w; jetzt.weiter = w; if (x.titel === 'Candlelight') ton('glocke'); }
    function spiel(x) { spricht(''); WO.SPIELE[x.spiel](ui, x, n => { erz.ergebnis(x.spiel, n); setzMarken([]); geh(); }); }
    function kann(x) { const k = WO.KANN[x.kann]; toast('New skill: ' + k.name); ton('trompete'); feld('<div class="karte"><p class="art">New skill</p><h2>' + k.name + '</h2><p>' + k.text + '</p><p class="leise">' + k.wie + '</p></div>' + weiterKnopf); weiterBei($('#feld')); }
    const SIEGEL = { doc: 'documented', dis: 'disputed', inv: 'our invention' };
    const karteHtml = id => { const k = WO.KARTEN[id]; return '<div class="karte"><p class="art">What really happened</p><h2>' + k.titel + '</h2><dl class="siegel">' + k.punkte.map(p => '<dt class="' + p[0] + '">' + SIEGEL[p[0]] + '</dt><dd>' + text(p[1]) + '</dd>').join('') + '</dl></div>'; };
    function karte(id, dann) { ton('papier'); feld(karteHtml(id) + weiterKnopf); weiterBei($('#feld'), dann); }
    function frage(x) {
        spricht(''); const f = feld('<div class="frage"><p>' + text(erz.text(x.t)) + '</p><textarea class="' + (x.gross ? 'gross' : '') + '" aria-label="Your text" spellcheck="true">' + esc(mappe.texte[x.frage] || '') + '</textarea><div class="hilfe">' + (x.hilfe || []).map(h => '<button type="button">' + esc(h) + '</button>').join('') + '</div><div class="reihe"><button type="button" data-spaeter>Later</button><button type="button" class="haupt" data-ok>Write it into My Tables</button></div></div>');
        const a = $('#feld textarea'); a.oninput = () => { mappe.texte[x.frage] = a.value; lager.leg('mappe', mappe); };
        $$('.hilfe button', f).forEach(b => b.onclick = () => { a.value += (a.value && !/\s$/.test(a.value) ? ' ' : '') + b.textContent; a.oninput(); a.focus(); });
        $('[data-ok]').onclick = () => { if (!a.value.trim()) { a.placeholder = 'One sentence is enough …'; a.focus(); return; } ton('papier'); toast('Written into My Tables'); geh(); }; $('[data-spaeter]').onclick = () => { toast('You can add it later in My Tables'); geh(); };
    }
    function begeh(x) {
        spricht(''); const g = x.gang, p = erz.punkte(x); gang = { still: g.still, ziel: null };
        if (!g.still) {
            const me = bild.person('me') || { x: g.start }, da = bild.leute.filter(a => a.id !== 'me' && p.some(q => q.wer === a.id)); const steht = id => da.find(a => a.id === id);
            bild.stelle([{ id: 'me', x: me.x }].concat(p.filter(q => q.wer).map(q => { const s = bild.name === 'tavern' && steht(q.wer); return { id: q.wer, x: s ? s.x : q.x + (bild.name === 'tavern' ? 0 : 55), um: true }; })).concat(g.statisten || [])); $('#buehne').classList.add('gehbar');
            if (p.some(q => q.id === 'cut')) bild.leute.push({ id: 'bess', x: 1880, ziel: 1880, um: true, y: -10, ph: 3, laune: '' });
        }
        const los = q => { const tu = () => { erz.punkt(x, q); geh(); }; if (g.still) return tu(); const me = bild.person('me'), z = q.x - 75; me.ziel = z; gang.ziel = { x: z, dann: tu }; };
        setzMarken(p.map(q => ({ x: q.x + (g.still || bild.name === 'tavern' ? 0 : q.wer ? 55 : 0), y: q.y || (q.wer ? bild.hoehe(q.wer) : 250), text: q.name, klasse: (q.ende ? 'ende ' : '') + (q.war && !q.ende ? 'war' : ''), klick: () => los(q) })));
        const f = feld('<div class="gang"><p>' + text(g.text || 'Where do you want to go? Tap a sign, or walk with the arrow keys.') + '</p><div class="ziele">' + p.map((q, i) => '<button type="button" data-i="' + i + '" class="' + [q.war ? 'war' : '', q.ende ? 'ende' : '', q.seite ? 'seite' : ''].join(' ') + '">' + esc(q.name) + '</button>').join('') + '</div></div>'); $$('[data-i]', f).forEach(b => b.onclick = () => los(p[+b.dataset.i]));
        gang.punkte = p; gang.los = los;
    }
    $('#cv').addEventListener('click', e => { if (!gang || gang.still) return; const me = bild.person('me'), r = $('#cv').getBoundingClientRect(); me.ziel = Math.max(60, Math.min(bild.o.breit - 60, bild.welt(e.clientX - r.left))); gang.ziel = null; });
    const tasten = new Set(); addEventListener('keyup', e => tasten.delete(e.key)); addEventListener('blur', () => tasten.clear());
    addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); return; }
        if (!$('#schicht').hidden) { if (e.key === 'Escape' && erz && !$('#schicht').dataset.voll) zu(); return; } if (e.target.closest('textarea, input')) return;
        if (gang && !gang.still && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); const me = bild.person('me'); gang.ziel = null; me.ziel = Math.max(60, Math.min(bild.o.breit - 60, me.x + (e.key === 'ArrowLeft' ? -90 : 90))); return; }
        if (gang && !gang.still && (e.key === 'Enter' || e.key === 'ArrowUp') && !e.target.closest('button')) { const me = bild.person('me'), q = gang.punkte.slice().sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0]; if (q && Math.abs(q.x - me.x) < 190) gang.los(q); return; }
        if (!$('#titelkarte').hidden && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); $('#titelkarte').click(); return; }
        if (/^[1-9]$/.test(e.key)) { const b = $$('#feld .wahl button, #feld .szenen button, #feld .deutung button')[+e.key - 1]; if (b) b.click(); }
    });

    // ---------- Überlagerungen ----------
    let vorher = null; function auf(kopfzeile, html, voll) { const s = $('#schicht'), b = $('#blatt'); if (s.hidden) vorher = document.activeElement; s.hidden = false; s.dataset.voll = ''; b.innerHTML = (kopfzeile ? '<header><h2>' + kopfzeile + '</h2>' + (voll ? '' : '<button type="button" class="zu" aria-label="Close">✕</button>') + '</header>' : '') + html; b.scrollTop = 0; const z = $('#blatt .zu'); if (z) z.onclick = zu; b.focus({ preventScroll: true }); glossen(b); return b; }
    function zu() { $('#schicht').hidden = true; neuZahl(); if (vorher && vorher.isConnected) vorher.focus({ preventScroll: true }); }
    $('#schicht').onclick = e => { if (e.target.id === 'schicht' && erz && $('#blatt .zu')) zu(); };

    function heft(reiter) {
        mappe.gesehen = mappe.notizen.slice(); sichern(); const r = reiter || 'notizen', T = mappe.texte;
        const n = { notizen: mappe.notizen.length ? '<div class="raster">' + mappe.notizen.map(id => { const q = WO.NOTIZEN[id]; return '<article class="notiz"><h3>' + q.titel + '</h3><p>' + text(q.text) + '</p>' + (q.zitat ? '<p class="zitat">“' + text(q.zitat) + '”</p>' : '') + (q.merke ? '<p class="merke">' + text(q.merke) + '</p>' : '') + '</article>'; }).join('') + '</div>' : '<p>Still empty. Your notes write themselves while you play.</p>',
            texte: '<div class="raster">' + Object.entries(WO.TEXTE).map(([k, t]) => '<article class="notiz"><h3>' + t + '</h3><textarea data-t="' + k + '" aria-label="' + esc(t) + '">' + esc(T[k] || '') + '</textarea></article>').join('') + '</div>',
            karten: mappe.karten.length ? '<div class="raster" style="grid-template-columns:1fr">' + mappe.karten.map(k => '<article class="notiz">' + karteHtml(k) + '</article>').join('') + '</div>' : '<p>No cards yet.</p>' }[r];
        const b = auf('My Tables', '<div class="reiter">' + [['notizen', 'Notes'], ['texte', 'My own words'], ['karten', 'What really happened']].map(([k, t]) => '<button type="button" data-r="' + k + '" class="' + (k === r ? 'an' : '') + '">' + t + '</button>').join('') + '<button type="button" data-druck style="margin-left:auto">Print my Quarto</button></div>' + n + '<p class="fuss">“My tables! Meet it is I set it down” (<em>Hamlet</em>, 1.5): people carried little notebooks called <em>tables</em>. Yours is saved in this browser only.</p>');
        $$('[data-r]', b).forEach(q => q.onclick = () => heft(q.dataset.r)); $('[data-druck]').onclick = quarto; $$('[data-t]', b).forEach(a => a.oninput = () => { mappe.texte[a.dataset.t] = a.value; lager.leg('mappe', mappe); });
    }
    function quarto() {
        const n = erz ? erz.s.name : (lager.hol('stand') || {}).name || 'A Friend of the Players', T = Object.entries(WO.TEXTE).filter(([k]) => (mappe.texte[k] || '').trim());
        $('#quarto').innerHTML = '<div class="q-titel"><div><p class="sc">The</p><h1>Most Excellent<br>Adventures</h1><p class="sc">of ' + esc(n) + '</p><p><i>in the Citie of London, among Players,<br>Poets, Watermen and Cut-purses.</i></p></div><img src="bilder/playhouse.svg" alt=""><div><p>As it hath beene sundry times lived<br>at the <i>Rose</i>' + (mappe.akte.includes('a3') ? ', the <i>Theatre</i> and the <i>Globe</i>' : '') + ' on the Bankside.</p><p class="sc">London, ' + (mappe.akte.includes('a3') ? '1599' : '1592') + '</p></div></div>' +
            (T.length ? '<h2>In my own words</h2>' + T.map(([k, t]) => '<div class="q-n"><h3>' + t + '</h3><p class="eigen">' + esc(mappe.texte[k]) + '</p></div>').join('') : '') + '<h2>My Tables</h2><div class="spalten">' + mappe.notizen.map(id => { const q = WO.NOTIZEN[id]; return '<div class="q-n"><h3>' + q.titel + '</h3><p>' + text(q.text) + '</p>' + (q.zitat ? '<p><i>“' + text(q.zitat) + '”</i></p>' : '') + (q.merke ? '<p>→ ' + text(q.merke) + '</p>' : '') + '</div>'; }).join('') + '</div>';
        const i = $('#quarto img'); const los = () => setTimeout(() => window.print(), 60); if (i.complete) los(); else i.onload = los;
    }
    let buchBild = null; function bibliothek(id, alles) {
        const offen = k => alles || OFFEN || mappe.buch.includes(k), alle = Object.entries(WO.BUCH); const wahlId = id || (alle.find(([k]) => offen(k) && !mappe.gelesen.includes(k)) || alle.find(([k]) => offen(k)) || [])[0];
        if (wahlId && !mappe.gelesen.includes(wahlId)) { mappe.gelesen.push(wahlId); sichern(); } const e = WO.BUCH[wahlId], nav = $('#blatt .regal nav'), oben = $('#blatt').scrollTop;
        const b = auf('The Stationer’s Shop', '<div class="regal"><nav>' + Object.entries(WO.GRUPPEN).map(([g, t]) => '<h3>' + t + '</h3>' + alle.filter(([, v]) => v.gruppe === g).map(([k, v]) => offen(k) ? '<button type="button" data-b="' + k + '" class="' + (k === wahlId ? 'an' : mappe.gelesen.includes(k) || !mappe.buch.includes(k) ? '' : 'neu') + '">' + v.titel + '</button>' : '<div class="zugesperrt">not met yet</div>').join('')).join('') + (alles || OFFEN ? '' : '<p class="fuss"><button type="button" class="knopf" data-alles>Open the whole library</button></p>') + '</nav><article class="eintrag">' + (e ? (e.wer ? '<canvas width="390" height="390" class="kopf"></canvas>' : e.ort ? '<canvas class="szene"></canvas>' : '') + '<h3>' + e.titel + '</h3><p>' + text(e.text) + '</p>' + (e.wort ? '<blockquote class="original">' + text(e.wort) + '</blockquote><cite class="quelle">' + e.by + '</cite><p style="margin-top:12px">' + text(e.tipp) + '</p>' : '') : '<p>The shelves fill up while you play. Nothing in here is homework: look things up when you are curious.</p>') + '</article></div>');
        if (nav) b.scrollTop = innerWidth > 820 ? oben : 0; if (e && e.wer) kopf($('#blatt canvas.kopf'), e.wer, 'froh'); if (e && e.ort) { const c = $('#blatt canvas.szene'); buchBild = new WO.Bild(c); buchBild.ort(e.ort); buchBild.ein = 0; if (e.ort === 'bankside') buchBild.schau(2300, true); buchBild.tick(.01); }
        $$('[data-b]', b).forEach(q => q.onclick = () => bibliothek(q.dataset.b, alles)); const a = $('[data-alles]'); if (a) a.onclick = () => bibliothek(wahlId, true);
    }
    const LINKS = '<p class="fuss"><a href="shakespeare.html">Overview and worksheets (Übersicht)</a> · <a href="https://edu-mrh.de/impressum.html">Impressum</a> · <a href="https://edu-mrh.de/datenschutz.html">Datenschutz</a> · <a href="https://edu-mrh.de/impressum.html#lizenz">CC BY-NC-SA 4.0</a></p>';
    function menue() {
        const b = auf('Menu', '<div class="menue"><button type="button" class="knopf" data-m="zu">Back to the story</button><button type="button" class="knopf" data-m="szene">Start this scene again</button><button type="button" class="knopf" data-m="akte">Acts and scenes</button><button type="button" class="knopf" data-m="log">Read the last lines again</button><button type="button" class="knopf" data-m="ton">Sound: ' + (tonAn ? 'on' : 'off') + '</button><button type="button" class="knopf" data-m="gr">Text size: ' + (+(lager.hol('gr') || 1) > 1 ? 'large' : 'normal') + '</button><button type="button" class="knopf" data-m="raus">Save as a file</button><button type="button" class="knopf" data-m="rein">Load a file</button><button type="button" class="knopf" data-m="neu">New story</button></div><input type="file" accept=".json,application/json" hidden>' + LINKS);
        const tu = { zu, szene() { zu(); if (erz.snap) { erz.s = JSON.parse(JSON.stringify(erz.snap)); starte(erz.s.szene); } }, akte, log() { auf('The last lines', verlauf.map(([w, t]) => '<p>' + (w ? '<strong>' + esc(w) + ':</strong> ' : '') + text(t.replace(/\[\[([^|]+)\|[^\]]+\]\]/g, '$1')) + '</p>').join('') || '<p>Nothing yet.</p>'); }, ton() { tonAn = !tonAn; lager.leg('ton', tonAn); ton('muenze'); menue(); }, gr() { const g = +(lager.hol('gr') || 1) > 1 ? 1 : 1.18; lager.leg('gr', g); document.documentElement.style.setProperty('--gr', g); menue(); },
            raus() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ wo: 1, stand: erz.snap, mappe })], { type: 'application/json' })); a.download = 'wooden-o-' + erz.s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, rein() { $('#blatt input[type=file]').click(); }, neu() { if (confirm('Start a new story? Your notes and texts stay in My Tables.')) start(true); } };
        $$('[data-m]', b).forEach(q => q.onclick = tu[q.dataset.m]); $('#blatt input[type=file]').onchange = e => { const f = e.target.files[0]; if (f) laden(f); };
    }
    async function laden(f) { try { const d = JSON.parse(await f.text()); if (!d.wo || !WO.SZENEN[d.stand.szene]) throw 0; mappe = Object.assign(WO.mappe(), d.mappe); erz = neuerErz(d.stand); $('#schicht').hidden = true; starte(d.stand.szene); } catch (e) { alert('This file is not a saved story from The Wooden O.'); } }
    function neuerErz(stand) { const e = new WO.Erzaehler(stand, mappe); e.beiWert = a => Object.entries(a).forEach(([k, v]) => toast((v > 0 ? '+' : '−') + Math.abs(v) + (k === 'd' ? (Math.abs(v) === 1 ? ' penny' : ' pennies') : ' ' + W[k][0]))); e.beiNotiz = id => toast('Noted: ' + WO.NOTIZEN[id].titel); return e; }
    function akte() {
        const war = s => OFFEN || (mappe.szenen || []).includes(s) || mappe.akte.length || WO.AKTE.some(a => a.start === s || a.id === WO.SZENEN[s].akt && (mappe.szenen || []).includes(a.start)); const b = auf('Acts and scenes', '<div class="akte">' + WO.AKTE.map(a => '<div class="akt ' + (a.da ? '' : 'bald') + '"><h3>' + a.nr + ': ' + a.titel + ' <small>' + a.jahr + (a.da ? '' : ' · coming soon') + '</small></h3><p>' + a.text + '</p>' + (a.da ? '<div class="reiter">' + Object.values(WO.SZENEN).filter(z => z.akt === a.id).map(z => war(z.id) ? '<button type="button" data-z="' + z.id + '">' + z.name + '</button>' : '<button type="button" disabled style="opacity:.5">' + z.name + '</button>').join('') + '</div>' : '') + '</div>').join('') + '</div>');
        $$('[data-z]', b).forEach(q => q.onclick = () => { const z = q.dataset.z; if (!erz) erz = neuerErz(WO.neu()); const s = erz.s; if (z !== 'p-river' && z !== 'a1-bankside') s.flags.cut = 1; if (WO.SZENEN[z].akt !== 'a1') { s.will = Math.max(s.will, 6); if (!s.kann.includes('read')) s.kann.push('read'); if (!s.flags.cutRuf && !s.flags.cutWeg) s.flags.bess = 1; } s.d = Math.max(s.d, 4); $('#schicht').hidden = true; starte(z); });
    }
    function aktende(id) {
        bild.leute.forEach(a => { a.spricht = false; }); feld(''); const s = erz.s, a = akt(id), n = WO.AKTE[WO.AKTE.indexOf(a) + 1], w = WO.AKTE.slice(WO.AKTE.indexOf(a) + 1).find(x => x.da); const fehlt = Object.entries(WO.TEXTE).filter(([k]) => WO.TEXTE_VON[k] === id && !(mappe.texte[k] || '').trim()); if (!mappe.akte.includes(id)) mappe.akte.push(id); sichern();
        const b = auf('', '<div class="start"><p class="motto">End of ' + a.nr + '</p><h1 style="font-size:2.8em">' + a.titel + '</h1><div class="bilanz"><div><b>' + s.d + 'd</b>in your pocket</div>' + Object.entries(W).map(([k, w]) => '<div><b>' + s[k] + '</b>' + w[0] + '</div>').join('') + '<div><b>' + mappe.notizen.length + '</b>notes in My Tables</div></div>' +
            '<p>' + (s.will >= 7 ? 'Will trusts you. He has told you things that no biographer will ever find.' : s.will >= 4 ? 'Will likes you. He would share his candle with you again.' : 'Will is still careful with you. There were doors you walked past.') + (s.flags.bess ? ' And somewhere on Bankside a girl called Bess keeps her eyes open for you.' : s.flags.cutRuf ? ' And somewhere on Bankside a girl remembers your face.' : '') + '</p>' + (fehlt.length ? '<p class="leise">Still open in My Tables: ' + fehlt.map(([, t]) => t).join(' · ') + '</p>' : '') +
            (w ? '<p><button type="button" class="haupt" data-x="weiter">Go on: ' + w.nr + ', ' + w.titel + '</button></p>' : '') + '<div class="reihe" style="justify-content:center"><button type="button" class="knopf" data-x="heft">My Tables</button><button type="button" class="knopf" data-x="druck">Print my Quarto</button><button type="button" class="knopf" data-x="akte">Play a scene again</button><a class="knopf" href="shakespeare.html#sheets">Worksheet</a></div>' + (n && !n.da ? '<p class="motto" style="margin-top:22px">' + (w ? 'Still missing in between: ' : 'Next: ') + n.nr + ', <em>' + n.titel + '</em> (' + n.jahr + '). ' + n.text + '<br><span class="leise">Still being written.</span></p>' : '') + LINKS + '</div>');
        const tu = { heft: () => heft(), druck: quarto, akte, weiter: () => { $('#schicht').hidden = true; starte(w.start); } }; $$('[data-x]', b).forEach(q => q.onclick = tu[q.dataset.x]);
    }
    function start(neu) {
        const alt = !neu && lager.hol('stand'); bild.ort('river'); bild.stelle([]); $('#feld').innerHTML = ''; const da = alt && WO.SZENEN[alt.szene]; let h = 'craft';
        const b = auf('', '<div class="start"><h1>The Wooden O</h1><p class="motto">“… may we cram / Within this wooden O the very casques / That did affright the air at Agincourt?”<br><span class="leise">How do you fit a whole world into a round wooden house? Come and see.</span></p>' +
            (da ? '<p><button type="button" class="haupt" data-fort>Continue as ' + esc(alt.name) + ' (' + akt(da.akt).nr + ', ' + da.name + ')</button></p><p class="leise">or start again:</p>' : '') + '<h2>Who are you?</h2><div class="herkunft">' + Object.entries(HERKUNFT).map(([k, t]) => '<button type="button" data-h="' + k + '" class="' + (k === h ? 'an' : '') + '" aria-pressed="' + (k === h) + '"><canvas width="236" height="236" class="kopf"></canvas><span><b>' + t[0] + '</b><small>' + t[1] + '</small></span></button>').join('') + '</div><p class="name"><label>Your first name in London: <input maxlength="16" value="' + (alt ? esc(alt.name) : '') + '" placeholder="Kit" autocomplete="off"></label></p><p><button type="button" class="haupt" data-neu>' + (da ? 'New story' : 'Begin') + '</button></p><p class="leise">Alone or in pairs: one reads aloud, one decides. Everything is saved in this browser only.</p>' + LINKS + '</div>');
        $$('[data-h]', b).forEach(q => { WO.Bild.ich(q.dataset.h); kopf(q.querySelector('canvas'), 'me', 'froh'); q.onclick = () => { h = q.dataset.h; $$('[data-h]', b).forEach(z => { z.classList.toggle('an', z === q); z.setAttribute('aria-pressed', z === q); }); }; });
        $('[data-neu]').onclick = () => { erz = neuerErz(WO.neu($('#blatt input').value.trim(), h)); verlauf = []; $('#schicht').hidden = true; starte('p-river'); }; const f = $('[data-fort]'); if (f) f.onclick = () => { erz = neuerErz(alt); $('#schicht').hidden = true; starte(alt.szene); };
    }
    $('#b-menue').onclick = () => erz && menue(); $('#b-heft').onclick = () => heft(); $('#b-buch').onclick = () => bibliothek();
    document.documentElement.style.setProperty('--gr', lager.hol('gr') || 1); document.fonts.load('20px "IM Fell"').then(() => {}, () => {}).then(() => { start(false); neuZahl(); });
    WO.app = { starte: id => { $('#schicht').hidden = true; if (!erz) erz = neuerErz(WO.neu()); starte(id); }, get erz() { return erz; }, get jetzt() { return jetzt; }, bild };
})();

/*
 * Puzzletisch: Schachtel packen, Tisch, Sortierkasten, Bank, Speichern.
 *
 * Spielstand S: netz (Teile aus formen.js), stuecke (lose Stücke auf dem Tisch, hinten = oben),
 * faecher[0..8] (Sortierkasten, 3 × 3) und faecher[9] (Bank), fest (eingerastete Teile).
 * Drei Arten einzurasten (S.modus): 'richtig', 'ueberall' (st.platz = belegter Platz), 'frei'.
 * Gespeichert wird nur im Browser: Einstellungen in localStorage 'spielecke:puzzle',
 * Motiv und Spielstand in IndexedDB 'spielecke'.
 */
(function () {
    'use strict';

    const F = window.PuzzleFormen, M = window.PuzzleMotive, Z = window.PuzzleZeichnen;
    const $ = s => document.querySelector(s);
    const $$ = s => Array.from(document.querySelectorAll(s));
    const { klemme } = Z;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BANK = 9;
    const ORTE = ['oben links', 'oben', 'oben rechts', 'links', 'Mitte', 'rechts', 'unten links', 'unten', 'unten rechts'];
    const TASTE = [7, 8, 9, 4, 5, 6, 1, 2, 3];     // liegt wie der Ziffernblock

    const FORMATE = { quer: ['Quer', 4, 3], hoch: ['Hoch', 3, 4], quadrat: ['Quadrat', 1, 1], breit: ['Breit', 16, 9] };
    const STUFEN = [[24, 'Kaffeepause'], [54, 'Regentag'], [108, 'Wochenende'], [200, 'Geduldsprobe']];

    /* ==================== Einstellungen ==================== */

    const cfg = Object.assign({
        motiv: 'riff', format: 'quer', anpassung: 'schneiden', zoom: 1, fx: 0.5, fy: 0.5, stufe: 1, form: 'klassisch',
        modus: 'richtig', drehen: false, flaeche: 'matte', ton: false, lebendig: !ruhig
    }, lies());
    if (!M.EINGEBAUT[cfg.motiv]) cfg.motiv = 'riff';

    function lies() {
        try { return JSON.parse(localStorage.getItem('spielecke:puzzle')) || {}; } catch (e) { return {}; }
    }
    function merke() {
        try { localStorage.setItem('spielecke:puzzle', JSON.stringify(cfg)); } catch (e) { /* dann eben nicht */ }
    }

    /* ---------- IndexedDB: ein angefangenes Puzzle ---------- */

    const db = {
        offen: null,
        auf() {
            return this.offen || (this.offen = new Promise((ok, fehler) => {
                const a = indexedDB.open('spielecke', 1);
                a.onupgradeneeded = () => a.result.createObjectStore('puzzle');
                a.onsuccess = () => ok(a.result);
                a.onerror = () => fehler(a.error);
            }));
        },
        async tu(art, was) {
            const d = await this.auf();
            return new Promise((ok, fehler) => {
                const t = d.transaction('puzzle', art), r = was(t.objectStore('puzzle'));
                t.oncomplete = () => ok(r && r.result);
                t.onerror = t.onabort = () => fehler(t.error);
            });
        },
        lies(k) { return this.tu('readonly', s => s.get(k)); },
        schreib(k, w) { return this.tu('readwrite', s => s.put(w, k)); },
        leeren() { return this.tu('readwrite', s => s.clear()); }
    };

    /* ==================== Schachtel packen ==================== */

    let motiv = null;          // aktuelles Motiv
    let eigenes = null;        // zuletzt geladene eigene Datei (als Motiv)
    let vorschauNetz = null, vorschauKey = '';
    const vorschau = $('#vorschau');

    function masse(format, bewegt) {
        const [, a, b] = FORMATE[format], lang = bewegt ? 1200 : 1600;
        return a >= b ? [lang, Math.round(lang * b / a)] : [Math.round(lang * a / b), lang];
    }
    /* Ausschnitt des Motivs, der aufs Puzzle kommt */
    function quelle(m, c, W, H) {
        const b = m.breite, h = m.hoehe;
        if (c.anpassung === 'strecken') return { modus: 'strecken', b, h, sx: 0, sy: 0, sw: b, sh: h, bild: m.bild };
        const r = W / H, sw = Math.min(b, h * r) / c.zoom, sh = sw / r;
        return { modus: 'schneiden', b, h, sx: (b - sw) * c.fx, sy: (h - sh) * c.fy, sw, sh, bild: m.bild };
    }

    function wahlknoepfe() {
        $('#formate').innerHTML = Object.entries(FORMATE).map(([k, [n, a, b]]) => {
            const m = 30 / Math.max(a, b);
            return `<label class="wahlknopf"><input type="radio" name="format" value="${k}"><span class="platz"><i style="width:${a * m}px;height:${b * m}px"></i></span><b>${n}</b></label>`;
        }).join('');
        $('#stufen').innerHTML = STUFEN.map(([n, t], i) =>
            `<label class="wahlknopf"><input type="radio" name="stufe" value="${i}"><b class="zahl">${n}</b>${t}</label>`).join('');
        $('#formen').innerHTML = Object.entries(F.FORMEN).map(([k, f]) => {
            const n = F.erzeuge({ form: k, ziel: 16, W: 160, H: 160, seed: 21 });
            const t = n.teile.filter(x => !x.rand).sort((a, b) => Math.hypot(a.cx - 80, a.cy - 80) - Math.hypot(b.cx - 80, b.cy - 80))[0];
            const x = t.box.x0, y = t.box.y0, g = Math.max(t.box.x1 - x, t.box.y1 - y);
            return `<label class="wahlknopf" title="${f.info}"><input type="radio" name="form" value="${k}"><svg viewBox="${x - (g - t.box.x1 + x) / 2} ${y - (g - t.box.y1 + y) / 2} ${g} ${g}"><path d="${F.text(t)}"/></svg><b>${f.name}</b></label>`;
        }).join('');
        const feld = $('#motive');
        Object.entries(M.EINGEBAUT).forEach(([k, e]) => {
            const l = document.createElement('label');
            l.innerHTML = `<input type="radio" name="motiv" value="${k}"><canvas width="240" height="180"></canvas><span>${e.name}</span>`;
            l.querySelector('canvas').getContext('2d').drawImage(M.eingebaut(k).bild(), 0, 0, 240, 180);
            feld.appendChild(l);
        });
        ['format', 'stufe', 'form', 'modus', 'anpassung', 'motiv'].forEach(n => {
            const i = $(`input[name="${n}"][value="${cfg[n]}"]`) || $(`input[name="${n}"]`);
            i.checked = true;
            cfg[n] = n === 'stufe' ? +i.value : i.value;
        });
        $('#drehen').checked = cfg.drehen;
        $('#zoom').value = cfg.zoom;
    }

    function setzeMotiv(m) {
        if (motiv && motiv !== eigenes && motiv !== m) motiv.ende();
        if (motiv && motiv === eigenes && motiv !== m && motiv.halt) motiv.halt();
        motiv = m;
        if (m === eigenes) $$('input[name="motiv"]').forEach(i => { i.checked = false; });
        $('#eigenes').classList.toggle('an', m === eigenes && !!eigenes);
    }

    async function nimmDatei(datei) {
        if (!datei) return;
        const f = $('#fehler');
        f.hidden = true;
        $('#eigenesText').textContent = 'Wird geöffnet …';
        try {
            const m = await M.ausDatei(datei);
            const alt = eigenes;
            eigenes = m;
            setzeMotiv(m);
            if (alt) alt.ende();
            // Format wählen, das dem Bild am nächsten kommt
            const r = Math.log(m.breite / m.hoehe);
            cfg.format = Object.keys(FORMATE).sort((a, b) =>
                Math.abs(Math.log(FORMATE[a][1] / FORMATE[a][2]) - r) - Math.abs(Math.log(FORMATE[b][1] / FORMATE[b][2]) - r))[0];
            $(`input[name="format"][value="${cfg.format}"]`).checked = true;
            cfg.zoom = 1; cfg.fx = cfg.fy = 0.5;
            $('#zoom').value = 1;
            $('#eigenesText').textContent = m.name;
            vorschauNeu();
        } catch (e) {
            f.textContent = e.message || 'Die Datei lässt sich nicht öffnen.';
            f.hidden = false;
            $('#eigenesText').textContent = eigenes ? eigenes.name : 'Eigenes Bild oder Video';
        }
    }

    function vorschauNeu() {
        const [W, H] = masse(cfg.format, false), ziel = STUFEN[cfg.stufe][0];
        const key = [cfg.format, ziel, cfg.form].join();
        if (key !== vorschauKey) {
            vorschauNetz = F.erzeuge({ form: cfg.form, ziel, W, H, seed: 7 });
            Z.vorbereiten(vorschauNetz);
            vorschauKey = key;
        }
        STUFEN.forEach(([n], i) => { $$('#stufen .zahl')[i].textContent = F.anzahl(cfg.form, n, W, H); });
        $('#klebZahl').textContent = vorschauNetz.teile.length;
        const platz = $('.links').clientWidth - 40, hoch = Math.max(230, Math.min(innerHeight - 330, 560));
        const b = Math.min(platz, hoch * W / H), dpr = Math.min(2, devicePixelRatio || 1);
        vorschau.width = Math.round(b * dpr);
        vorschau.height = Math.round(b * H / W * dpr);
        vorschau.style.width = Math.round(b) + 'px';
        const schneiden = cfg.anpassung === 'schneiden';
        const beweglich = schneiden && (cfg.zoom > 1.001 || Math.abs(motiv.breite / motiv.hoehe / (W / H) - 1) > 0.01);
        $('#ausschnitt').hidden = !schneiden;
        $('#ausschnitt span').style.visibility = beweglich ? '' : 'hidden';
        $('#schachtel').classList.toggle('beweglich', beweglich);
        vorschau.style.touchAction = beweglich ? 'none' : 'pan-y';
        vorschauMalen();
        merke();
    }
    function vorschauMalen() {
        const g = vorschau.getContext('2d'), n = vorschauNetz, q = quelle(motiv, cfg, n.W, n.H), m = vorschau.width / n.W;
        g.setTransform(m, 0, 0, m, 0, 0);
        g.imageSmoothingQuality = 'high';
        g.drawImage(q.bild(), q.sx, q.sy, q.sw, q.sh, 0, 0, n.W, n.H);
        g.lineWidth = 1.6 / m * Math.min(2, devicePixelRatio || 1);
        g.save();
        g.translate(1 / m, 1 / m);
        g.strokeStyle = 'rgba(255,255,255,.55)';
        n.kanten.forEach(k => { if (k.p >= 0 && k.q >= 0) g.stroke(k.pfad); });
        g.restore();
        g.strokeStyle = 'rgba(10,24,40,.7)';
        n.kanten.forEach(k => { if (k.p >= 0 && k.q >= 0) g.stroke(k.pfad); });
    }

    function aufbauBedienung() {
        $('#wahl').addEventListener('change', e => {
            const t = e.target;
            if (t.id === 'datei') { nimmDatei(t.files[0]); t.value = ''; return; }
            if (t.name === 'motiv') {
                cfg.motiv = t.value;
                cfg.zoom = 1; cfg.fx = cfg.fy = 0.5;
                $('#zoom').value = 1;
                setzeMotiv(M.eingebaut(t.value));
            } else if (t.id === 'drehen') cfg.drehen = t.checked;
            else cfg[t.name] = t.name === 'stufe' ? +t.value : t.value;
            vorschauNeu();
        });
        $('#eigenes').addEventListener('click', e => {
            // schon geladen, aber gerade nicht gewählt: erst wieder auswählen, nicht neu fragen
            if (eigenes && motiv !== eigenes && e.target.id !== 'datei') { e.preventDefault(); setzeMotiv(eigenes); vorschauNeu(); }
        });
        $('#zoom').addEventListener('input', e => { cfg.zoom = +e.target.value; vorschauNeu(); });
        $('#wahl').addEventListener('submit', e => { e.preventDefault(); neuesSpiel(); });

        let zug = null;
        vorschau.addEventListener('pointerdown', e => {
            if (!$('#schachtel').classList.contains('beweglich')) return;
            zug = { x: e.clientX, y: e.clientY, fx: cfg.fx, fy: cfg.fy };
            vorschau.setPointerCapture(e.pointerId);
        });
        vorschau.addEventListener('pointermove', e => {
            if (!zug) return;
            const n = vorschauNetz, q = quelle(motiv, cfg, n.W, n.H), m = q.sw / vorschau.clientWidth;
            const rx = q.b - q.sw, ry = q.h - q.sh;
            if (rx > 1) cfg.fx = klemme(zug.fx - (e.clientX - zug.x) * m / rx, 0, 1);
            if (ry > 1) cfg.fy = klemme(zug.fy - (e.clientY - zug.y) * m / ry, 0, 1);
            vorschauMalen();
        });
        ['pointerup', 'pointercancel'].forEach(a => vorschau.addEventListener(a, () => { if (zug) { zug = null; merke(); } }));

        const auf = $('#aufbau');
        ['dragenter', 'dragover'].forEach(a => auf.addEventListener(a, e => {
            e.preventDefault();
            $('#eigenes').classList.add('drueber');
            $('#schachtel').classList.add('zieht');
        }));
        ['dragleave', 'drop'].forEach(a => auf.addEventListener(a, e => {
            if (a === 'dragleave' && auf.contains(e.relatedTarget)) return;
            e.preventDefault();
            $('#eigenes').classList.remove('drueber');
            $('#schachtel').classList.remove('zieht');
            if (a === 'drop') nimmDatei(e.dataTransfer.files[0]);
        }));
        document.addEventListener('paste', e => {
            if ($('#aufbau').hidden) return;
            const f = Array.from((e.clipboardData || {}).files || []).find(x => /^(image|video)\//.test(x.type));
            if (f) nimmDatei(f);
        });
        $('#weiterJa').addEventListener('click', weiterspielen);
        $('#weiterNein').addEventListener('click', () => { db.leeren().catch(() => { }); $('#weiter').hidden = true; });
    }

    async function zeigeWeiter() {
        let st = null;
        try { st = await db.lies('stand'); } catch (e) { /* privater Modus */ }
        $('#weiter').hidden = !st;
        if (!st) return;
        $('#weiterText').textContent = `${st.gelegt} von ${st.anzahl} Teilen, ${uhr(st.zeit)} Minuten`;
        if (st.klein) {
            const b = new Image();
            b.onload = () => {
                const c = $('#weiterBild'), g = c.getContext('2d'), m = Math.min(120 / b.width, 90 / b.height);
                g.clearRect(0, 0, 120, 90);
                g.drawImage(b, 60 - b.width * m / 2, 45 - b.height * m / 2, b.width * m, b.height * m);
            };
            b.src = st.klein;
        }
    }

    /* ==================== Spiel anlegen ==================== */

    let S = null;
    const tisch = $('#tisch'), hand = $('#hand'), buehne = $('#buehne');
    const tx = tisch.getContext('2d'), hx = hand.getContext('2d');
    const kam = { x: 0, y: 0, z: 1, auto: true, a: null };
    let bb = 0, bh = 0, dpr = 1;        // Bühne in CSS-Pixeln
    let D = null;                       // was gerade in der Hand ist
    let flieger = [], ringe = [], tipp = null, regen = null, lasso = null;
    let neu = true;

    function lege(o) {
        // o: { cfg-Auszug, seed, W, H }
        const netz = F.erzeuge({ form: o.form, ziel: o.ziel, W: o.W, H: o.H, seed: o.seed });
        Z.vorbereiten(netz);
        const m = M.leinwand(o.W, o.H);
        S = {
            o, seed: o.seed, W: o.W, H: o.H, netz, motiv: m, bewegt: motiv.animiert, modus: o.modus, drehen: o.drehen,
            schritte: F.FORMEN[o.form].schritte, q: quelle(motiv, o, o.W, o.H), stuecke: [], fest: new Set(), auswahl: new Set(),
            faecher: Array.from({ length: 10 }, (_, i) => ({ name: ORTE[i] || 'Bank', stuecke: [], neu: true })),
            wo: new Array(netz.teile.length).fill(null), zeit: 0, zuege: 0, tipps: 0, vorlage: false, fertig: 0, intro: null, uhrMotiv: 0
        };
        S.maxTeil = Math.max(...netz.teile.map(t => Math.max(t.box.x1 - t.box.x0, t.box.y1 - t.box.y0)));
        malMotiv(0);
        return S;
    }
    function malMotiv(t) {
        const g = S.motiv.getContext('2d'), q = S.q;
        motiv.tick(t);
        g.imageSmoothingQuality = 'high';
        g.drawImage(q.bild(), q.sx, q.sy, q.sw, q.sh, 0, 0, S.W, S.H);
    }
    function mitte(ids) {
        const b = [Infinity, Infinity, -Infinity, -Infinity];
        ids.forEach(i => {
            const t = S.netz.teile[i].box;
            b[0] = Math.min(b[0], t.x0); b[1] = Math.min(b[1], t.y0); b[2] = Math.max(b[2], t.x1); b[3] = Math.max(b[3], t.y1);
        });
        return b;
    }
    function neuesStueck(ids, x, y, rot) {
        const t = S.netz.teile[ids[0]], b = mitte(ids), st = { teile: ids, x, y, rot, platz: null };
        // Einzelteile drehen sich um ihre Platzmitte, Gruppen um die Mitte ihres Umrisses
        [st.px, st.py] = ids.length === 1 ? [t.cx, t.cy] : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
        st.gr = 2 * Math.max(b[2] - st.px, st.px - b[0], b[3] - st.py, st.py - b[1]);
        ids.forEach(i => { S.wo[i] = st; });
        st.w = rot * schritt();
        return st;
    }
    const schritt = () => Math.PI * 2 / S.schritte;
    const gedreht = st => ((st.rot % S.schritte) + S.schritte) % S.schritte;

    /* Tischfläche so groß, dass alle Teile neben dem Brett Platz haben, im Seitenverhältnis des Fensters */
    function tischMass() {
        const r = klemme(platz().b / platz().h, 0.5, 2.6), rand = S.maxTeil * 1.15;
        let h = Math.sqrt(S.W * S.H * 3.3 / r), b = h * r;
        b = Math.max(b, S.W + 2 * rand);
        h = Math.max(h, S.H + rand * 0.9);
        S.tisch = { x0: (S.W - b) / 2, y0: (S.H - h) / 2, x1: (S.W + b) / 2, y1: (S.H + h) / 2 };
    }
    /* freie Plätze rund ums Brett: von mehreren Zufallsorten immer den luftigsten */
    function streuen(liste, belegt) {
        const T = S.tisch, orte = belegt.map(s => [s.x, s.y]), fest = orte.length;
        const radius = st => Math.min(st.gr * 0.5, S.maxTeil * 1.4);
        const frei = (x, y, r) => Math.max(-x, x - S.W, -y, y - S.H) >= r * 0.92 &&
            x > T.x0 + r * 0.8 && x < T.x1 - r * 0.8 && y > T.y0 + r * 0.8 && y < T.y1 - r * 0.8;
        liste.forEach(st => {
            const r = radius(st);
            let best = null, wert = -1;
            for (let k = 0; k < 260 && (k < 16 || !best); k++) {
                const x = T.x0 + r * 0.8 + Math.random() * (T.x1 - T.x0 - 1.6 * r), y = T.y0 + r * 0.8 + Math.random() * (T.y1 - T.y0 - 1.6 * r);
                if (!frei(x, y, r)) continue;
                let d = Infinity;
                for (const o of orte) d = Math.min(d, (o[0] - x) ** 2 + (o[1] - y) ** 2);
                if (d > wert) { wert = d; best = [x, y]; }
            }
            best = best || [T.x0 + r, T.y0 + r + Math.random() * (T.y1 - T.y0 - 2 * r)];
            orte.push(best);
        });
        // danach schieben sich die Teile noch gegenseitig auseinander
        for (let n = 0; n < 60; n++) {
            const kraft = 0.22 * (1 - n / 70);
            liste.forEach((st, i) => {
                const p = orte[fest + i], r = radius(st);
                let vx = 0, vy = 0;
                orte.forEach((o, k) => {
                    if (k === fest + i) return;
                    const dx = p[0] - o[0], dy = p[1] - o[1], d = Math.hypot(dx, dy) || 1, soll = r + S.maxTeil * 0.55;
                    if (d < soll) { vx += dx / d * (soll - d); vy += dy / d * (soll - d); }
                });
                const x = p[0] + vx * kraft, y = p[1] + vy * kraft;
                if (frei(x, p[1], r)) p[0] = x;
                if (frei(p[0], y, r)) p[1] = y;
            });
        }
        return orte.slice(fest);
    }

    async function neuesSpiel(gleich) {
        const knopf = $('#start');
        knopf.disabled = true;
        const [W, H] = masse(cfg.format, motiv.animiert);
        const o = gleich || {
            form: cfg.form, ziel: STUFEN[cfg.stufe][0], anpassung: cfg.anpassung, zoom: cfg.zoom, fx: cfg.fx, fy: cfg.fy,
            modus: cfg.modus, drehen: cfg.drehen, W, H, motiv: motiv === eigenes ? null : cfg.motiv
        };
        o.seed = Math.floor(Math.random() * 1e9);
        zeigeBuehne(true);
        lege(o);
        messen();
        tischMass();
        const n = S.netz.teile.length;
        S.stuecke = S.netz.teile.map(t => neuesStueck([t.id], 0, 0, S.drehen ? Math.floor(Math.random() * S.schritte) : 0));
        for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [S.stuecke[i], S.stuecke[j]] = [S.stuecke[j], S.stuecke[i]]; }
        streuen(S.stuecke, []).forEach((p, i) => { [S.stuecke[i].x, S.stuecke[i].y] = p; });
        fertigMachen();
        kamPassend(false);
        if (!ruhig) {
            S.intro = { plan: Z.introPlan(S, S.q), t0: performance.now() };
            buehne.classList.add('intro');
            $('#skip').hidden = false;
        }
        knopf.disabled = false;
        // Motiv sichern, damit man später weiterpuzzeln kann
        S.gesichert = db.leeren().then(() => db.schreib('motiv', { eingebaut: o.motiv, datei: o.motiv ? null : motiv.datei, name: motiv.name }))
            .then(() => { sichern(); return true; }).catch(() => false);
    }

    async function weiterspielen() {
        try {
            const [st, m] = [await db.lies('stand'), await db.lies('motiv')];
            if (m.eingebaut) setzeMotiv(M.eingebaut(m.eingebaut));
            else {
                const neuE = await M.ausDatei(new File([m.datei], m.name + '.x', { type: m.datei.type }));
                const alt = eigenes;
                eigenes = neuE;
                setzeMotiv(neuE);
                if (alt) alt.ende();
                neuE.name = m.name;
                $('#eigenesText').textContent = m.name;
            }
            zeigeBuehne(true);
            lege(st.o);
            messen();
            S.tisch = st.tisch;
            const bau = a => { const s = neuesStueck(a.t, a.x, a.y, a.r); s.platz = a.p === undefined ? null : a.p; return s; };
            S.stuecke = st.stuecke.map(bau);
            st.faecher.forEach((f, i) => { S.faecher[i].name = f.n; S.faecher[i].stuecke = f.s.map(bau); });
            st.fest.forEach(i => S.fest.add(i));
            S.zeit = st.zeit; S.zuege = st.zuege; S.tipps = st.tipps; S.vorlage = st.vorlage;
            S.gesichert = Promise.resolve(true);
            fertigMachen();
            kamPassend(false);
        } catch (e) {
            console.error(e);
            zeigeBuehne(false);
            db.leeren().catch(() => { });
            $('#weiter').hidden = true;
            $('#fehler').textContent = 'Das angefangene Puzzle lässt sich leider nicht mehr öffnen.';
            $('#fehler').hidden = false;
        }
    }

    function fertigMachen() {
        kam.auto = true;
        D = null; drueber = null; flieger = []; ringe = []; tipp = null; regen = null; lasso = null;
        buehne.classList.remove('intro', 'zuende');
        $('#skip').hidden = true;
        $('#fertig').hidden = true;
        $('#bank').classList.remove('weg');
        $('#wPruef').hidden = S.modus === 'richtig';
        $('#wVorlage').setAttribute('aria-pressed', S.vorlage);
        $('#lebendigZeile').hidden = !S.bewegt;
        $('#gesamt').textContent = 'von ' + S.netz.teile.length;
        faecherBauen();
        stand();
        neu = true;
    }

    function zeigeBuehne(an) {
        $('#aufbau').hidden = an;
        buehne.hidden = !an;
        document.body.classList.toggle('spielt', an);
        scrollTo(0, 0);
        if (!an) {
            if (document.fullscreenElement) document.exitFullscreen();
            S = null;
            vorschauNeu();
            zeigeWeiter();
        }
    }

    /* ==================== Speichern ==================== */

    let sicherUhr = 0;
    function sichern(sofort) {
        clearTimeout(sicherUhr);
        if (!S || S.fertig) return;
        if (!sofort) { sicherUhr = setTimeout(() => sichern(true), 500); return; }
        const pack = s => ({ t: s.teile, x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10, r: gedreht(s), p: s.platz === null ? undefined : s.platz });
        // Was gerade in der Hand ist, zählt noch zum alten Ort
        const inHand = D ? D.stuecke.filter(s => !S.stuecke.includes(s) && !S.faecher.some(f => f.stuecke.includes(s))) : [];
        if (!S.klein) {
            const c = M.leinwand(S.W >= S.H ? 160 : 160 * S.W / S.H, S.W >= S.H ? 160 * S.H / S.W : 160);
            c.getContext('2d').drawImage(S.motiv, 0, 0, c.width, c.height);
            S.klein = c.toDataURL('image/jpeg', 0.8);
        }
        const st = {
            o: S.o, tisch: S.tisch, stuecke: S.stuecke.concat(inHand).map(pack), faecher: S.faecher.map(f => ({ n: f.name, s: f.stuecke.map(pack) })),
            fest: Array.from(S.fest), zeit: Math.round(S.zeit), zuege: S.zuege, tipps: S.tipps, vorlage: S.vorlage,
            gelegt: gelegt(), anzahl: S.netz.teile.length, klein: S.klein
        };
        const spiel = S;
        (S.gesichert || Promise.resolve(false)).then(ok => { if (ok && S === spiel && !S.fertig) return db.schreib('stand', st); }).catch(() => { });
    }

    /* ==================== Kamera ==================== */

    function messen() {
        const r = buehne.getBoundingClientRect();
        bb = r.width; bh = r.height;
        dpr = Math.min(2, devicePixelRatio || 1);
        [tisch, hand].forEach(c => { c.width = Math.round(bb * dpr); c.height = Math.round(bh * dpr); });
        neu = true;
    }
    const schmal = () => bb <= 900;
    function platz() {
        const offen = $('#lade').classList.contains('offen') && !buehne.classList.contains('zuende');
        const o = bb <= 620 ? 102 : 66;
        let u = 116, r = schmal() || buehne.classList.contains('zuende') ? 14 : 50;
        if (buehne.classList.contains('zuende')) u = $('#fertig').hidden ? 40 : $('#fertig').offsetHeight + 34;
        if (offen && schmal()) u = $('#lade').offsetHeight + 8;
        if (offen && !schmal()) r = $('#lade').offsetWidth + 50;
        return { l: 14, o, b: Math.max(80, bb - 14 - r), h: Math.max(80, bh - o - u) };
    }
    function kamPassend(sanft, nur) {
        const p = platz(), T = nur || S.tisch;
        const z = Math.min(p.b / (T.x1 - T.x0), p.h / (T.y1 - T.y0));
        const ziel = { z, x: (T.x0 + T.x1) / 2 - (p.l + p.b / 2 - bb / 2) / z, y: (T.y0 + T.y1) / 2 - (p.o + p.h / 2 - bh / 2) / z };
        S.zMin = z * 0.7;
        if (sanft && !ruhig) kam.a = { von: { x: kam.x, y: kam.y, z: kam.z }, zu: ziel, t0: performance.now() };
        else { Object.assign(kam, ziel); kam.a = null; }
        kam.auto = true;
        neu = true;
    }
    function kamGrenzen() {
        kam.z = klemme(kam.z, S.zMin || 0.1, 4);
        kam.x = klemme(kam.x, S.tisch.x0, S.tisch.x1);
        kam.y = klemme(kam.y, S.tisch.y0, S.tisch.y1);
        kam.auto = false; kam.a = null; neu = true;
    }
    function zoomen(f, sx, sy) {
        const [wx, wy] = welt(sx, sy);
        kam.z = klemme(kam.z * f, S.zMin || 0.1, 4);
        kam.x = wx - (sx - bb / 2) / kam.z;
        kam.y = wy - (sy - bh / 2) / kam.z;
        kamGrenzen();
    }
    const welt = (sx, sy) => [(sx - bb / 2) / kam.z + kam.x, (sy - bh / 2) / kam.z + kam.y];
    const schirm = (x, y) => [(x - kam.x) * kam.z + bb / 2, (y - kam.y) * kam.z + bh / 2];
    function kamAnwenden(g) {
        g.setTransform(dpr * kam.z, 0, 0, dpr * kam.z, dpr * (bb / 2 - kam.x * kam.z), dpr * (bh / 2 - kam.y * kam.z));
    }

    /* ==================== Sortierkasten und Bank ==================== */

    function faecherBauen() {
        const kopf = (i, n) => i === BANK
            ? `<div class="fachkopf"><button type="button" class="fachknopf kippen" data-kippen="${i}" title="Alles auf den Tisch legen"><svg viewBox="0 0 24 24"><use href="#i-kippen"/></svg></button><button type="button" class="fachknopf" data-gross="${i}" title="Bank größer oder kleiner"><svg viewBox="0 0 24 24"><use href="#i-gross"/></svg></button></div>`
            : `<div class="fachkopf"><input value="" maxlength="18" aria-label="Name des Fachs" data-name="${i}" title="Fach umbenennen"><button type="button" class="fachknopf kippen" data-kippen="${i}" title="Fach auf den Tisch leeren"><svg viewBox="0 0 24 24"><use href="#i-kippen"/></svg></button><button type="button" class="fachknopf" data-gross="${i}" title="Fach groß zeigen (Taste ${TASTE[i]} legt ein Teil hier ab)"><svg viewBox="0 0 24 24"><use href="#i-gross"/></svg></button></div>`;
        const bau = i => `<div class="fach leer" data-fach="${i}">${kopf(i)}<canvas></canvas>${i === BANK ? '<div class="leertext">Bank: Teile hierher ziehen, die du gleich brauchst</div>' : ''}</div>`;
        $('#faecher').innerHTML = ORTE.map((_, i) => bau(i)).join('');
        $('#faecher').classList.remove('einzeln');
        $('#bank').innerHTML = bau(BANK);
        S.faecher.forEach((f, i) => {
            f.el = $(`[data-fach="${i}"]`);
            f.canvas = f.el.querySelector('canvas');
            f.neu = true;
            if (i < BANK) f.el.querySelector('input').value = f.name;
        });
    }

    function fachMalen(i) {
        const f = S.faecher[i], c = f.canvas, b = c.clientWidth, h = c.clientHeight;
        f.el.classList.toggle('leer', !f.stuecke.length);
        if (!b || !h) return;
        if (c.width !== Math.round(b * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(b * dpr); c.height = Math.round(h * dpr); }
        const g = c.getContext('2d'), n = f.stuecke.length;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, b, h);
        f.zellen = [];
        if (!n) return;
        // größtmögliche Zelle, bei der alles hineinpasst; nie viel größer als auf dem Tisch
        const max = Math.max(S.maxTeil * kam.z * 1.12, 86);
        let s = 8;
        for (let p = Math.min(max, h - 2, b); p > 8; p *= 0.97) if (Math.floor(b / p) * Math.floor(h / p) >= n) { s = p; break; }
        const sp = Math.max(1, Math.min(n, Math.floor(b / s))), ze = Math.ceil(n / sp);
        const zb = Math.min(b / sp, s * 1.15), zh = Math.min(h / ze, s * 1.1), x0 = (b - zb * sp) / 2, y0 = (h - zh * ze) / 2;
        f.raster = { sp, ze, zb, zh, x0, y0 };
        f.massstab = s * 0.9 / S.maxTeil;
        f.stuecke.forEach((st, k) => {
            const x = x0 + (k % sp + 0.5) * zb, y = y0 + (Math.floor(k / sp) + 0.5) * zh;
            f.zellen.push({ x, y });
            const bx = mitte(st.teile), m = Math.min(f.massstab, s * 0.92 / Math.max(bx[2] - bx[0], bx[3] - bx[1]));
            // Zentrum des Umrisses in die Zelle, nicht die Platzmitte (Nasen stehen oft nur auf einer Seite)
            const w = gedreht(st) * schritt(), ox = ((bx[0] + bx[2]) / 2 - st.px) * m, oy = ((bx[1] + bx[3]) / 2 - st.py) * m;
            Z.stueck(g, S, st, { x: x - (ox * Math.cos(w) - oy * Math.sin(w)), y: y - (ox * Math.sin(w) + oy * Math.cos(w)), w, m });
        });
    }
    function fachBei(sx, sy) {
        const drin = el => {
            const r = el.getBoundingClientRect(), o = buehne.getBoundingClientRect();
            return r.width && sx >= r.left - o.left && sx <= r.right - o.left && sy >= r.top - o.top && sy <= r.bottom - o.top;
        };
        if (drin($('#bank'))) return BANK;
        const l = $('#lade');
        if (!l.classList.contains('offen') || !drin(l)) return -1;
        let best = -1, d = Infinity;
        const o = buehne.getBoundingClientRect();
        for (let i = 0; i < BANK; i++) {
            const r = S.faecher[i].el.getBoundingClientRect();
            if (!r.width) continue;
            const x = Math.max(r.left - o.left - sx, sx - r.right + o.left, 0), y = Math.max(r.top - o.top - sy, sy - r.bottom + o.top, 0);
            if (x + y < d) { d = x + y; best = i; }
        }
        return best;
    }
    function stelleIm(i, sx, sy) {
        const f = S.faecher[i], r = f.canvas.getBoundingClientRect(), o = buehne.getBoundingClientRect(), q = f.raster;
        if (!q || !f.stuecke.length) return f.stuecke.length;
        const sp = klemme(Math.floor((sx - r.left + o.left - q.x0) / q.zb), 0, q.sp - 1), ze = klemme(Math.floor((sy - r.top + o.top - q.y0) / q.zh), 0, q.ze - 1);
        return Math.min(f.stuecke.length, ze * q.sp + sp);
    }
    function insFach(i, liste, stelle) {
        const f = S.faecher[i];
        liste.forEach(st => { st.platz = null; st.a = null; });
        f.stuecke.splice(stelle === undefined ? f.stuecke.length : stelle, 0, ...liste);
        f.neu = true;
        ladeZahl();
    }
    function ladeZahl() {
        $('#ladeZahl').textContent = S.faecher.slice(0, BANK).reduce((n, f) => n + f.stuecke.length, 0) || '';
        S.faecher.forEach(f => f.el.classList.toggle('leer', !f.stuecke.length));
    }
    function ladeAuf(an) {
        const l = $('#lade');
        if (an === l.classList.contains('offen')) return;
        l.classList.toggle('offen', an);
        $('#griff').setAttribute('aria-expanded', an);
        S.faecher.forEach(f => { f.neu = true; });
        if (kam.auto && !D) kamPassend(true);
    }
    /* Teile sichtbar vom Tisch ins Fach fliegen lassen */
    function schicke(liste, i) {
        const r = S.faecher[i].el.getBoundingClientRect(), g = $('#griff').getBoundingClientRect(), o = buehne.getBoundingClientRect();
        const zu = i < BANK && !$('#lade').classList.contains('offen') ? g : r;
        const jetzt = performance.now();
        liste.forEach((st, k) => {
            const [x, y] = schirm(st.x, st.y);
            if (!ruhig) flieger.push({ st, x, y, z: kam.z, x1: zu.left - o.left + zu.width / 2, y1: zu.top - o.top + zu.height / 2, t0: jetzt + Math.min(k * 22, 700) });
            const n = S.stuecke.indexOf(st);
            if (n >= 0) S.stuecke.splice(n, 1);
        });
        insFach(i, liste);
        S.auswahl.clear();
        neu = true;
        stand();
        sichern();
    }
    function kippe(i) {
        const liste = S.faecher[i].stuecke.splice(0);
        if (!liste.length) return;
        const r = S.faecher[i].el.getBoundingClientRect(), o = buehne.getBoundingClientRect();
        const [x, y] = welt(r.left - o.left + r.width / 2, r.top - o.top + r.height / 2);
        const orte = streuen(liste, S.stuecke);
        liste.forEach((st, k) => { st.x = x; st.y = y; gleite(st, orte[k][0], orte[k][1], 420, k * 14); S.stuecke.push(st); });
        S.faecher[i].neu = true;
        ladeZahl();
        stand();
        sichern();
        neu = true;
    }

    /* ==================== Teile bewegen und einrasten ==================== */

    function gleite(st, x, y, d, warte) {
        if (ruhig) { st.x = x; st.y = y; return; }
        st.a = { x: st.x, y: st.y, t0: performance.now() + (warte || 0), d: d || 200 };
        st.x = x; st.y = y;
    }
    function ort(st, now) {
        if (!st.a) return [st.x, st.y];
        const u = klemme((now - st.a.t0) / st.a.d, 0, 1), e = Z.aus(u);
        if (u >= 1) { st.a = null; return [st.x, st.y]; }
        return [st.a.x + (st.x - st.a.x) * e, st.a.y + (st.y - st.a.y) * e];
    }
    const tol = () => klemme(12 / kam.z, S.netz.groesse * 0.2, S.netz.groesse * 0.36);
    /* Wo liegt die Platzmitte (px,py) eines anderen Stücks, wenn es zu st passen soll? */
    function erwartet(st, px, py) {
        const w = gedreht(st) * schritt(), dx = px - st.px, dy = py - st.py;
        return [st.x + dx * Math.cos(w) - dy * Math.sin(w), st.y + dx * Math.sin(w) + dy * Math.cos(w)];
    }
    function weg(st) {
        const i = S.stuecke.indexOf(st);
        if (i >= 0) S.stuecke.splice(i, 1);
    }

    function rasten(st) {
        if (S.modus === 'richtig') return rastenRichtig(st);
        if (S.modus === 'ueberall') return rastenPlatz(st);
        return pruefeFertig();
    }

    function rastenRichtig(st) {
        for (let runde = 0; runde < 40; runde++) {
            if (gedreht(st) === 0 && Math.hypot(st.x - st.px, st.y - st.py) < tol()) {
                weg(st);
                st.teile.forEach(i => { S.fest.add(i); S.wo[i] = null; Z.festDazu(S, S.netz.teile[i]); });
                ringe.push({ ids: st.teile, t0: performance.now(), x: 0, y: 0, st: null });
                klang('fest');
                pruefeFertig();
                return true;
            }
            let partner = null;
            suche: for (const i of st.teile) {
                for (const n of S.netz.teile[i].nachbarn) {
                    const o = S.wo[n];
                    if (!o || o === st || !S.stuecke.includes(o) || (D && D.stuecke.includes(o)) || gedreht(o) !== gedreht(st)) continue;
                    const [ex, ey] = erwartet(st, o.px, o.py);
                    if (Math.hypot(ex - o.x, ey - o.y) < tol()) { partner = o; break suche; }
                }
            }
            if (!partner) return runde > 0;
            const gross = partner.teile.length >= st.teile.length ? partner : st, rot = gross.rot;
            const ids = st.teile.concat(partner.teile), b = mitte(ids);
            const [x, y] = erwartet(gross, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
            weg(st); weg(partner);
            const w = gross.w;
            st = neuesStueck(ids, x, y, rot);
            st.w = w;
            S.stuecke.push(st);
            ringe.push({ ids, t0: performance.now(), st });
            klang('klick');
        }
        return true;
    }

    function rastenPlatz(st) {
        let best = null, d = S.netz.groesse * 0.55;
        S.netz.teile.forEach(t => {
            const e = Math.hypot(st.x - t.cx, st.y - t.cy);
            if (e < d) { d = e; best = t; }
        });
        if (!best) return false;
        const dort = S.stuecke.find(o => o !== st && o.platz === best.id);
        if (dort) {
            // Platz belegt: die beiden Teile tauschen
            const v = st.von;
            dort.platz = null;
            if (v && v.fach >= 0) { weg(dort); insFach(v.fach, [dort], v.stelle); }
            else if (v && v.platz !== null && v.platz !== undefined) { dort.platz = v.platz; gleite(dort, S.netz.teile[v.platz].cx, S.netz.teile[v.platz].cy); }
            else {
                const auf = v && (v.x < 0 || v.y < 0 || v.x > S.W || v.y > S.H) ? [v.x, v.y] : streuen([dort], S.stuecke)[0];
                nachOben(dort);
                gleite(dort, auf[0], auf[1], 260);
            }
        }
        st.platz = best.id;
        gleite(st, best.cx, best.cy, 110);
        weg(st);
        S.stuecke.unshift(st);      // liegt unter den losen Teilen
        klang('klick');
        pruefeFertig();
        return true;
    }

    function falsche() {
        if (S.modus === 'ueberall') return S.stuecke.filter(s => s.platz !== null && (s.platz !== s.teile[0] || gedreht(s)));
        return S.stuecke.filter(s => aufBrett(s) && (gedreht(s) || Math.hypot(s.x - s.px, s.y - s.py) > S.netz.groesse * 0.16));
    }
    const aufBrett = s => s.x > 0 && s.y > 0 && s.x < S.W && s.y < S.H;
    function gelegt() {
        if (S.modus === 'richtig') return S.fest.size;
        return S.stuecke.filter(s => S.modus === 'ueberall' ? s.platz !== null : aufBrett(s)).length;
    }

    function pruefeFertig() {
        const n = S.netz.teile.length;
        if (S.modus === 'richtig') { if (S.fest.size === n) fertig(); return false; }
        if (S.stuecke.length !== n) return false;
        if (S.modus === 'ueberall') {
            if (S.stuecke.some(s => s.platz === null)) return false;
            const f = falsche().length;
            if (f) { melde(f === 1 ? 'Alle Plätze belegt, aber 1 Teil liegt falsch.' : `Alle Plätze belegt, aber ${f} Teile liegen falsch.`, 4200); return false; }
        } else if (S.stuecke.some(s => gedreht(s) || Math.hypot(s.x - s.px, s.y - s.py) > S.netz.groesse * 0.16)) return false;
        S.stuecke.slice().forEach(s => gleite(s, s.px, s.py, 260));
        fertig();
        return true;
    }

    function dreheStueck(st, n) {
        // um den Punkt in der Hand bzw. die eigene Mitte
        st.rot += n || 1;
        klang('dreh');
        neu = true;
    }
    function nachOben(st) { weg(st); S.stuecke.push(st); }

    /* ==================== Zeiger ==================== */

    const zeiger = new Map();
    let kneif = null, schwenk = null, drueber = null, letzter = { x: 0, y: 0 };
    const test = document.createElement('canvas').getContext('2d');

    function stelle(e) {
        const r = buehne.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
    }
    function trifft(sx, sy, grosszuegig) {
        const [wx, wy] = welt(sx, sy);
        for (let i = S.stuecke.length - 1; i >= 0; i--) {
            const st = S.stuecke[i], w = -gedreht(st) * schritt(), dx = wx - st.x, dy = wy - st.y;
            if (Math.abs(dx) > st.gr || Math.abs(dy) > st.gr) continue;
            const x = st.px + dx * Math.cos(w) - dy * Math.sin(w), y = st.py + dx * Math.sin(w) + dy * Math.cos(w);
            for (const id of st.teile) {
                const t = S.netz.teile[id];
                if (x >= t.box.x0 && x <= t.box.x1 && y >= t.box.y0 && y <= t.box.y1 && test.isPointInPath(t.pfad, x, y)) return st;
            }
        }
        if (!grosszuegig) return null;
        let best = null, d = 24 / kam.z;
        S.stuecke.forEach(st => {
            if (st.teile.length > 1 || st.platz !== null) return;
            const e = Math.hypot(wx - st.x, wy - st.y);
            if (e < d) { d = e; best = st; }
        });
        return best;
    }
    function fachStueck(i, sx, sy) {
        const f = S.faecher[i];
        if (!f.stuecke.length) return null;
        const r = f.canvas.getBoundingClientRect(), o = buehne.getBoundingClientRect(), x = sx - r.left + o.left, y = sy - r.top + o.top;
        let best = -1, d = Math.max(f.raster.zb, f.raster.zh) * 0.62;
        f.zellen.forEach((z, k) => { const e = Math.hypot(z.x - x, z.y - y); if (e < d) { d = e; best = k; } });
        return best < 0 ? null : { st: f.stuecke[best], stelle: best };
    }

    function aufnehmen(liste, sx, sy, e, vonFach, stelleF) {
        const [wx, wy] = welt(sx, sy);
        D = {
            id: e.pointerId, stuecke: liste, sx, sy, x0: sx, y0: sy, bewegt: false, m: 1, ziel: -1, finger: e.pointerType === 'touch', hub: 0,
            von: liste.map(st => ({ fach: vonFach, stelle: stelleF, x: st.x, y: st.y, platz: st.platz })),
            ab: liste.map(st => vonFach >= 0 ? [0, 0] : [st.x - wx, st.y - wy])
        };
    }
    function losziehen() {
        D.bewegt = true;
        D.t0 = performance.now();
        D.stuecke.forEach((st, k) => {
            const v = D.von[k];
            st.von = v; st.a = null; st.platz = null;
            if (v.fach >= 0) { const f = S.faecher[v.fach]; f.stuecke.splice(f.stuecke.indexOf(st), 1); f.neu = true; ladeZahl(); }
            else weg(st);
        });
        tipp = null;
        tisch.style.cursor = 'grabbing';
    }
    function ziehen(sx, sy) {
        D.sx = sx; D.sy = sy;
        // Auf dem Handy das Teil etwas über den Finger heben, sonst sieht man es nicht
        const hub = D.finger && S.maxTeil * kam.z < 80 ? 34 : 0;
        const [wx, wy] = welt(sx, sy - hub);
        D.stuecke.forEach((st, k) => { st.x = wx + D.ab[k][0]; st.y = wy + D.ab[k][1]; });
        const z = fachBei(sx, sy);
        if (z !== D.ziel) {
            S.faecher.forEach((f, i) => (i === BANK ? $('#bank') : f.el).classList.toggle('ziel', i === z));
            D.ziel = z;
        }
        // Sortierkasten springt auf, wenn man über dem Griff wartet
        const g = $('#griff').getBoundingClientRect(), o = buehne.getBoundingClientRect(), p = 8;
        const amGriff = !$('#lade').classList.contains('offen') && sx > g.left - o.left - p && sx < g.right - o.left + p && sy > g.top - o.top - p && sy < g.bottom - o.top + p;
        $('#griff').classList.toggle('ziel', amGriff);
        if (amGriff && !D.griffUhr) D.griffUhr = setTimeout(() => { if (D) { ladeAuf(true); setTimeout(() => D && ziehen(D.sx, D.sy), 300); } }, 180);
        if (!amGriff && D.griffUhr) { clearTimeout(D.griffUhr); D.griffUhr = 0; }
        neu = true;
    }
    function ablegen() {
        const d = D;
        clearTimeout(d.griffUhr);
        S.faecher.forEach((f, i) => (i === BANK ? $('#bank') : f.el).classList.remove('ziel'));
        $('#griff').classList.remove('ziel');
        tisch.style.cursor = '';
        S.zuege++;
        if (d.ziel >= 0) {
            D = null;
            insFach(d.ziel, d.stuecke, d.stuecke.length === 1 ? stelleIm(d.ziel, d.sx, d.sy) : undefined);
            S.auswahl.clear();
            klang('lege');
        } else {
            const T = S.tisch;
            d.stuecke.forEach(st => { st.x = klemme(st.x, T.x0, T.x1); st.y = klemme(st.y, T.y0, T.y1); S.stuecke.push(st); });
            D = null;
            let r = false;
            d.stuecke.slice().forEach(st => { if (S && S.wo[st.teile[0]] === st) r = rasten(st) || r; });
            if (!r) klang('lege');
            S.auswahl.clear();
        }
        neu = true;
        stand();
        sichern();
    }
    function zurueckLegen() {
        if (!D) return;
        const d = D;
        clearTimeout(d.griffUhr);
        D = null;
        S.faecher.forEach((f, i) => (i === BANK ? $('#bank') : f.el).classList.remove('ziel'));
        $('#griff').classList.remove('ziel');
        tisch.style.cursor = '';
        if (d.bewegt) d.stuecke.forEach((st, k) => {
            const v = d.von[k];
            if (v.fach >= 0) insFach(v.fach, [st], v.stelle);
            else { gleite(st, v.x, v.y); st.platz = v.platz; if (v.platz === null) S.stuecke.push(st); else S.stuecke.unshift(st); }
        });
        neu = true;
    }

    function tischBedienung() {
        buehne.addEventListener('pointerdown', e => {
            if (!S) return;
            if (S.intro) { if (e.target === tisch) introEnde(); return; }
            const fach = e.target.closest('.fach canvas') ? +e.target.closest('.fach').dataset.fach : -1;
            if (e.target !== tisch && fach < 0) return;
            if (!e.target.closest('details')) $('#mehr').open = false;
            if (document.activeElement && document.activeElement.matches('input')) document.activeElement.blur();
            const [sx, sy] = stelle(e);
            zeiger.set(e.pointerId, [sx, sy]);
            buehne.setPointerCapture(e.pointerId);
            if (D && D.tasten) ablegen();
            if (S.fertig && fach >= 0) return;
            if (zeiger.size === 2 && fach < 0) {
                // zweiter Finger: zoomen statt ziehen
                zurueckLegen();
                schwenk = null; lasso = null;
                const p = Array.from(zeiger.values());
                kneif = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), x: (p[0][0] + p[1][0]) / 2, y: (p[0][1] + p[1][1]) / 2 };
                return;
            }
            if (zeiger.size > 1) return;
            if (fach >= 0) {
                const t = fachStueck(fach, sx, sy);
                if (t && e.button === 2) { if (S.drehen) { dreheStueck(t.st); S.faecher[fach].neu = true; } } else if (t) aufnehmen([t.st], sx, sy, e, fach, t.stelle);
                return;
            }
            buehne.classList.remove('tasten');
            tisch.focus({ preventScroll: true });
            const st = S.fertig ? null : trifft(sx, sy, e.pointerType === 'touch');
            if (e.button === 2) { if (st && S.drehen) { dreheStueck(st); nachDrehen(st); } return; }
            if (e.button === 1) { schwenk = { sx, sy, x: kam.x, y: kam.y }; return; }
            if (st && !e.shiftKey) {
                const liste = S.auswahl.has(st) ? Array.from(S.auswahl) : [st];
                if (!S.auswahl.has(st)) S.auswahl.clear();
                aufnehmen(liste, sx, sy, e, -1);
            } else if (!S.fertig && (e.shiftKey || $('#wLasso').getAttribute('aria-pressed') === 'true')) {
                lasso = { x0: sx, y0: sy, x1: sx, y1: sy, dazu: e.shiftKey ? new Set(S.auswahl) : new Set() };
                if (st) lasso.dazu.add(st);
            } else {
                if (S.auswahl.size) { S.auswahl.clear(); neu = true; }
                schwenk = { sx, sy, x: kam.x, y: kam.y };
            }
        });
        buehne.addEventListener('pointermove', e => {
            if (!S || S.intro) return;
            const [sx, sy] = stelle(e);
            letzter = { x: sx, y: sy };
            if (zeiger.has(e.pointerId)) zeiger.set(e.pointerId, [sx, sy]);
            if (kneif && zeiger.size === 2) {
                const p = Array.from(zeiger.values()), d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), x = (p[0][0] + p[1][0]) / 2, y = (p[0][1] + p[1][1]) / 2;
                kam.x -= (x - kneif.x) / kam.z; kam.y -= (y - kneif.y) / kam.z;
                zoomen(d / kneif.d, x, y);
                kneif = { d, x, y };
            } else if (D && !D.tasten && e.pointerId === D.id) {
                if (!D.bewegt && Math.hypot(sx - D.x0, sy - D.y0) > (D.finger ? 8 : 4)) losziehen();
                if (D.bewegt) ziehen(sx, sy);
            } else if (lasso) {
                lasso.x1 = sx; lasso.y1 = sy;
                const [ax, ay] = welt(Math.min(lasso.x0, sx), Math.min(lasso.y0, sy)), [bx, by] = welt(Math.max(lasso.x0, sx), Math.max(lasso.y0, sy));
                S.auswahl = new Set(lasso.dazu);
                S.stuecke.forEach(s => { if (s.x > ax && s.x < bx && s.y > ay && s.y < by) S.auswahl.add(s); });
                neu = true;
            } else if (schwenk) {
                kam.x = schwenk.x - (sx - schwenk.sx) / kam.z;
                kam.y = schwenk.y - (sy - schwenk.sy) / kam.z;
                if (Math.hypot(sx - schwenk.sx, sy - schwenk.sy) > 3) kamGrenzen();
                tisch.style.cursor = 'move';
            } else if (e.pointerType === 'mouse' && e.target === tisch && !S.fertig) {
                drueber = trifft(sx, sy);
                tisch.style.cursor = drueber ? 'grab' : '';
            } else drueber = null;
        });
        const los = e => {
            if (!zeiger.delete(e.pointerId) || !S) return;
            if (kneif) { if (zeiger.size < 2) kneif = null; return; }
            if (lasso) {
                lasso = null;
                neu = true;
                if (S.auswahl.size) melde(S.auswahl.size === 1 ? '1 Teil ausgewählt. Zieh es, wohin du willst.' : `${S.auswahl.size} Teile ausgewählt. Zieh eines davon, die anderen kommen mit.`, 2600);
            }
            if (schwenk) { schwenk = null; tisch.style.cursor = ''; }
            if (D && !D.tasten && e.pointerId === D.id) {
                if (e.type === 'pointercancel') zurueckLegen();
                else if (D.bewegt) ablegen();
                else {
                    const st = D.stuecke[0], v = D.von[0];
                    D = null;
                    if (S.drehen) {
                        dreheStueck(st);
                        if (v.fach >= 0) { S.faecher[v.fach].neu = true; sichern(); } else nachDrehen(st);
                    } else if (v.fach < 0 && v.platz === null) nachOben(st);
                    neu = true;
                }
            }
        };
        buehne.addEventListener('pointerup', los);
        buehne.addEventListener('pointercancel', los);
        buehne.addEventListener('contextmenu', e => { if (e.target.closest('canvas')) e.preventDefault(); });
        buehne.addEventListener('wheel', e => {
            if (!S || S.intro || e.target.closest('.mehr-feld')) return;
            e.preventDefault();
            if (D && S.drehen) {
                if (performance.now() - (D.rad || 0) > 130) { D.rad = performance.now(); D.stuecke.forEach(st => dreheStueck(st, e.deltaY > 0 ? 1 : -1)); }
                return;
            }
            const [sx, sy] = stelle(e);
            zoomen(Math.exp(-klemme(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? 0.012 : 0.0022)), sx, sy);
            if (D && D.bewegt) ziehen(sx, sy);
        }, { passive: false });
        ['gesturestart', 'gesturechange'].forEach(a => buehne.addEventListener(a, e => e.preventDefault()));
    }
    function nachDrehen(st) {
        S.zuege++;
        const p = st.platz;
        if (p !== null) { pruefeFertig(); } else if (S.modus !== 'ueberall') rasten(st);
        stand();
        sichern();
    }

    /* ---------- Tastatur ---------- */

    function tasten() {
        document.addEventListener('keydown', e => {
            if (!S || S.intro || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input:not([type=checkbox]):not([type=radio])')) return;
            if (S.fertig) return;
            buehne.classList.add('tasten');
            const k = e.key.toLowerCase(), amTisch = document.activeElement === tisch || document.activeElement === document.body;
            const ziel = D ? D.stuecke[0] : drueber && S.stuecke.includes(drueber) ? drueber : null;
            if (/^[0-9]$/.test(k)) {
                const i = k === '0' ? BANK : TASTE.indexOf(+k);
                let liste = D ? D.stuecke : S.auswahl.size ? Array.from(S.auswahl) : ziel ? [ziel] : [];
                if (!liste.length) return;
                if (D) { if (!D.bewegt) losziehen(); D = null; tisch.style.cursor = ''; S.faecher.forEach((f, n) => (n === BANK ? $('#bank') : f.el).classList.remove('ziel')); }
                drueber = null;
                schicke(liste.slice(), i);
                klang('lege');
                return;
            }
            if (k === 'r' && ziel) {
                if (!S.drehen) return melde('Bei diesem Puzzle liegen alle Teile schon richtig herum.');
                (D ? D.stuecke : [ziel]).forEach(s => dreheStueck(s, e.shiftKey ? -1 : 1));
                if (!D) nachDrehen(ziel);
            } else if (k === 'v') $('#wVorlage').click();
            else if (k === 's') $('#griff').click();
            else if (k === '+') zoomen(1.2, bb / 2, bh / 2);
            else if (k === '-') zoomen(1 / 1.2, bb / 2, bh / 2);
            else if (k === 'escape') { if (D) zurueckLegen(); S.auswahl.clear(); neu = true; }
            else if (amTisch && (k === 'enter' || k === ' ')) {
                e.preventDefault();
                if (D) { if (D.tasten) ablegen(); } else handAuf(false);
            } else if (amTisch && k === 'n') handAuf(true);
            else if (D && D.tasten && k.startsWith('arrow')) {
                e.preventDefault();
                const w = S.netz.groesse * (e.shiftKey ? 1 : 0.2), st = D.stuecke[0], T = S.tisch;
                st.x = klemme(st.x + (k === 'arrowright' ? w : k === 'arrowleft' ? -w : 0), T.x0, T.x1);
                st.y = klemme(st.y + (k === 'arrowdown' ? w : k === 'arrowup' ? -w : 0), T.y0, T.y1);
                neu = true;
            }
        });
    }
    function handAuf(weiter) {
        let alt = null;
        if (D && D.tasten) { alt = D.stuecke[0]; zurueckLegen(); }
        const lose = S.stuecke.filter(s => s.platz === null);
        if (!lose.length) return;
        // unten im Stapel anfangen, N legt das vorige Teil nach oben
        const st = weiter || !lose.includes(drueber) ? lose.find(s => s !== alt) || lose[0] : drueber;
        aufnehmen([st], ...schirm(st.x, st.y), { pointerId: -1 }, -1);
        D.tasten = true;
        losziehen();
        neu = true;
    }

    /* ==================== Werkzeuge ==================== */

    function werkzeuge() {
        $('#zurueck').addEventListener('click', () => { if (S && !S.fertig) { zurueckLegen(); sichern(true); } setTimeout(() => zeigeBuehne(false), 60); });
        $('#wLasso').addEventListener('click', e => {
            const an = e.currentTarget.getAttribute('aria-pressed') !== 'true';
            e.currentTarget.setAttribute('aria-pressed', an);
            if (an) melde('Zieh einen Rahmen um die Teile.');
            else { S.auswahl.clear(); neu = true; }
        });
        $('#wRand').addEventListener('click', () => {
            const l = S.stuecke.filter(s => s.teile.length === 1 && s.platz === null && !aufBrett(s) && S.netz.teile[s.teile[0]].rand);
            if (!l.length) return melde('Auf dem Tisch liegen keine losen Randteile mehr.');
            schicke(l, BANK);
            if (l.length > 24) { $('#bank').classList.add('hoch'); S.faecher[BANK].neu = true; }
        });
        $('#wAuf').addEventListener('click', () => {
            const l = S.stuecke.filter(s => s.platz === null && !(S.modus === 'frei' && aufBrett(s)));
            const rest = S.stuecke.filter(s => !l.includes(s));
            streuen(l, rest).forEach((p, i) => gleite(l[i], p[0], p[1], 500, Math.random() * 120));
            neu = true;
            sichern();
        });
        $('#wVorlage').addEventListener('click', e => {
            S.vorlage = !S.vorlage;
            $('#wVorlage').setAttribute('aria-pressed', S.vorlage);
            neu = true;
            sichern();
        });
        $('#wDeckel').addEventListener('click', () => {
            const d = $('#deckel');
            d.hidden = !d.hidden;
            d.classList.remove('gross');
            $('#wDeckel').setAttribute('aria-pressed', !d.hidden);
            deckelMalen();
        });
        $('#deckel').addEventListener('click', () => $('#deckel').classList.toggle('gross'));
        $('#wTipp').addEventListener('click', () => {
            let l = S.stuecke.filter(s => S.modus === 'ueberall' ? s.platz === null || s.platz !== s.teile[0] : gedreht(s) || Math.hypot(s.x - s.px, s.y - s.py) > S.netz.groesse * 0.16);
            if (!l.length) return melde('Auf dem Tisch liegt kein loses Teil. Schau in deinen Fächern nach.');
            const gewaehlt = l.filter(s => S.auswahl.has(s));
            if (gewaehlt.length) l = gewaehlt;
            const st = l[l.length - 1];                 // das zuletzt berührte liegt oben
            S.tipps++;
            tipp = { st, t0: performance.now() };
            const w = gedreht(st);
            if (w) melde('Dieses Teil muss noch gedreht werden.');
            neu = true;
        });
        $('#wPruef').addEventListener('click', () => {
            const f = falsche();
            S.tipps++;
            if (!gelegt()) return melde('Auf dem Brett liegt noch nichts.');
            melde(f.length ? (f.length === 1 ? '1 Teil liegt falsch.' : `${f.length} Teile liegen falsch.`) : 'Alles, was liegt, stimmt.');
            f.forEach(s => { s.zittern = performance.now(); });
            neu = true;
        });
        $('#wPasst').addEventListener('click', () => kamPassend(true));
        $('#griff').addEventListener('click', () => ladeAuf(!$('#lade').classList.contains('offen')));
        buehne.addEventListener('click', e => {
            const g = e.target.closest('[data-gross]'), k = e.target.closest('[data-kippen]');
            if (k) kippe(+k.dataset.kippen);
            if (!g) return;
            const i = +g.dataset.gross;
            if (i === BANK) $('#bank').classList.toggle('hoch');
            else {
                const an = S.faecher[i].el.classList.toggle('gross');
                $('#faecher').classList.toggle('einzeln', an);
            }
            S.faecher.forEach(f => { f.neu = true; });
        });
        buehne.addEventListener('change', e => {
            const t = e.target;
            if (t.dataset.name) { const f = S.faecher[+t.dataset.name]; f.name = t.value.trim() || ORTE[+t.dataset.name]; t.value = f.name; sichern(); }
            if (t.name === 'flaeche') { cfg.flaeche = t.value; merke(); neu = true; }
            if (t.id === 'ton') { cfg.ton = t.checked; merke(); klang('klick'); }
            if (t.id === 'lebendig') { cfg.lebendig = t.checked; merke(); if (!t.checked && motiv.halt) motiv.halt(); neu = true; }
            if (t.id === 'fugen') neu = true;
        });
        buehne.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.name) e.target.blur(); });
        $('#voll').addEventListener('click', () => {
            if (document.fullscreenElement) document.exitFullscreen();
            else if (buehne.requestFullscreen) buehne.requestFullscreen().catch(() => { });
            $('#mehr').open = false;
        });
        $('#voll').hidden = !document.fullscreenEnabled;
        $('#skip').addEventListener('click', introEnde);
        $('#nochmal').addEventListener('click', () => neuesSpiel(S.o));
        $('#anderes').addEventListener('click', () => zeigeBuehne(false));
        $('#speichern').addEventListener('click', () => {
            const c = M.leinwand(S.W, S.H), g = c.getContext('2d');
            g.drawImage(S.motiv, 0, 0);
            if ($('#fugen').checked) Z.festZeichnen(g, S);
            c.toBlob(b => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(b);
                a.download = 'Puzzle ' + motiv.name.replace(/[\\/:*?"<>|]/g, '') + '.png';
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            });
        });
        $(`input[name="flaeche"][value="${cfg.flaeche}"]`).checked = true;
        $('#ton').checked = cfg.ton;
        $('#lebendig').checked = cfg.lebendig;
        $('#fugen').checked = true;
    }

    let meldeUhr = 0;
    function melde(t, d) {
        const m = $('#meldung');
        m.textContent = t;
        m.classList.add('da');
        clearTimeout(meldeUhr);
        meldeUhr = setTimeout(() => m.classList.remove('da'), d || 2400);
    }
    const uhr = ms => {
        const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
        return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0');
    };
    function stand() {
        const g = gelegt(), n = S.netz.teile.length;
        $('#gelegt').textContent = g;
        $('#balken').style.width = 100 * g / n + '%';
        ladeZahl();
    }
    function deckelMalen() {
        const d = $('#deckel');
        if (d.hidden || !S) return;
        const c = $('#deckelBild'), b = Math.round(Math.max(d.classList.contains('gross') ? 900 : 480, 300)), h = Math.round(b * S.H / S.W);
        if (c.width !== b || c.height !== h) { c.width = b; c.height = h; }
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(S.motiv, 0, 0, b, h);
    }

    /* ---------- Klänge, alle berechnet ---------- */

    let ac = null;
    function klang(art) {
        if (!cfg.ton) return;
        try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; }
        const t = ac.currentTime;
        const ton = (f, ab, d, l, typ) => {
            const o = ac.createOscillator(), g = ac.createGain();
            o.type = typ || 'sine';
            o.frequency.setValueAtTime(f, t + ab);
            o.frequency.exponentialRampToValueAtTime(f * 0.72, t + ab + d);
            g.gain.setValueAtTime(l, t + ab);
            g.gain.exponentialRampToValueAtTime(0.0001, t + ab + d);
            o.connect(g).connect(ac.destination);
            o.start(t + ab);
            o.stop(t + ab + d);
        };
        if (art === 'lege') ton(170, 0, 0.07, 0.12);
        if (art === 'dreh') ton(420, 0, 0.05, 0.06, 'triangle');
        if (art === 'klick') { ton(950, 0, 0.04, 0.12, 'triangle'); ton(240, 0.012, 0.08, 0.18); }
        if (art === 'fest') { ton(1250, 0, 0.045, 0.14, 'triangle'); ton(300, 0.015, 0.1, 0.22); ton(784, 0.05, 0.22, 0.05); }
        if (art === 'fertig') [523, 659, 784, 1047, 1319].forEach((f, i) => { ton(f, i * 0.11, 0.5, 0.12, 'triangle'); });
    }

    /* ==================== Fertig ==================== */

    function introEnde() {
        if (!S || !S.intro) return;
        S.intro = null;
        buehne.classList.remove('intro');
        $('#skip').hidden = true;
        S.faecher.forEach(f => { f.neu = true; });
        neu = true;
        let hinweis = 'Zieh die Teile aufs Brett. Rechts kannst du sie nach Ort vorsortieren.';
        if (schmal()) hinweis = 'Zieh die Teile aufs Brett. Mit zwei Fingern zoomst du.';
        if (S.drehen) hinweis = 'Antippen dreht ein Teil, Ziehen verschiebt es.';
        melde(hinweis, 4500);
    }

    function fertig() {
        S.fertig = performance.now();
        clearTimeout(sicherUhr);
        const spiel = S;
        (S.gesichert || Promise.resolve()).then(() => db.leeren()).catch(() => { });
        ladeAuf(false);
        $('#bank').classList.add('weg');
        $('#mehr').open = false;
        klang('fertig');
        $('#meldung').classList.remove('da');
        setTimeout(() => {
            if (S !== spiel) return;
            // auch im freien Modus liegt jetzt alles exakt
            S.stuecke.forEach(s => s.teile.forEach(i => S.fest.add(i)));
            S.stuecke = [];
            S.festBild = null;
            buehne.classList.add('zuende');
            const n = S.netz.teile.length;
            $('#fertigTitel').textContent = 'Fertig!';
            $('#fertigText').textContent = `${n} Teile in ${uhr(S.zeit)} Minuten, ${S.zuege} Züge` + (S.tipps ? (S.tipps === 1 ? ', 1 Tipp.' : `, ${S.tipps} Tipps.`) : ', ohne Tipp.');
            $('#fertig').hidden = false;
            kamPassend(true, { x0: -S.W * 0.04, y0: -S.H * 0.04, x1: S.W * 1.04, y1: S.H * 1.04 });
            if (!ruhig) regen = Z.konfetti(S, bb, bh);
            neu = true;
        }, ruhig ? 300 : 1500);
    }

    /* ==================== Zeichnen ==================== */

    let zuletzt = 0, naechstesBild = 0;
    function runde(now) {
        requestAnimationFrame(runde);
        const dt = Math.min(100, now - zuletzt);
        zuletzt = now;
        if (!S) {
            if (motiv && motiv.animiert && !$('#aufbau').hidden && cfg.lebendig && now > naechstesBild) {
                naechstesBild = now + 45;
                motiv.tick(now);
                vorschauMalen();
            }
            return;
        }
        if (!S.intro && !S.fertig && !document.hidden) {
            S.zeit += dt;
            const t = uhr(S.zeit);
            if ($('#uhr').textContent !== t) $('#uhr').textContent = t;
        }
        if (S.bewegt && (cfg.lebendig || S.intro) && now > naechstesBild) {
            naechstesBild = now + 33;
            S.uhrMotiv += 33;
            malMotiv(S.uhrMotiv);
            deckelMalen();
            neu = true;
            const auf = $('#lade').classList.contains('offen');
            S.faecher.forEach((f, i) => { if (f.stuecke.length && (auf || i === BANK)) f.neu = true; });
        }
        if (kam.a) {
            const u = klemme((now - kam.a.t0) / 420, 0, 1), e = Z.weich(u);
            ['x', 'y', 'z'].forEach(k => { kam[k] = kam.a.von[k] + (kam.a.zu[k] - kam.a.von[k]) * e; });
            if (u >= 1) kam.a = null;
            neu = true;
        }
        const lebt = S.intro || D || flieger.length || ringe.length || tipp || regen || (S.fertig && now - S.fertig < 3200) ||
            S.stuecke.some(s => s.a || s.zittern || Math.abs(s.w - s.rot * schritt()) > 0.002);
        if (neu || lebt) { neu = false; malTisch(now, dt); malHand(now, dt); }
        S && S.faecher.forEach((f, i) => { if (f.neu && !S.intro) { f.neu = false; fachMalen(i); } });
    }

    function winkel(st, dt) {
        const z = st.rot * schritt(), d = z - st.w;
        st.w = Math.abs(d) < 0.002 || ruhig ? z : st.w + d * Math.min(1, dt / 60);
        return st.w;
    }

    function malTisch(now, dt) {
        const g = tx;
        kamAnwenden(g);
        g.imageSmoothingQuality = 'medium';
        const [x0, y0] = welt(0, 0), [x1, y1] = welt(bb, bh);
        g.fillStyle = Z.flaeche(g, cfg.flaeche);
        g.fillRect(x0, y0, x1 - x0, y1 - y0);
        if (S.intro) {
            if (Z.intro(g, S, S.intro.plan, now - S.intro.t0)) introEnde();
            return;
        }
        Z.brett(g, S, now);
        const seit = S.fertig ? now - S.fertig : -1;
        if (seit >= 0) {
            malFertig(g, now, dt, seit);
            return;
        }
        Z.festZeichnen(g, S);
        for (const st of S.stuecke) {
            const [x, y] = ort(st, now);
            let w = winkel(st, dt), dx = 0;
            if (st.zittern) {
                const u = (now - st.zittern) / 900;
                if (u > 1) st.zittern = 0; else { dx = Math.sin(u * 40) * S.netz.groesse * 0.05 * (1 - u); w += Math.sin(u * 33) * 0.05 * (1 - u); }
            }
            if (x + st.gr < x0 || x - st.gr > x1 || y + st.gr < y0 || y - st.gr > y1) continue;
            Z.stueck(g, S, st, { x: x + dx, y, w, licht: st.rot * schritt(), ohneSchatten: st.platz !== null });
            if (S.auswahl.has(st)) umriss(g, st, x, y, w, '#ffc53d', 5);
            if (st.zittern) umriss(g, st, x + dx, y, w, '#ff5a5a', 6);
        }
        // kurzes Aufleuchten nach dem Einrasten
        ringe = ringe.filter(r => now - r.t0 < 480 && (!r.st || S.stuecke.includes(r.st)));
        ringe.forEach(r => {
            g.globalAlpha = 1 - (now - r.t0) / 480;
            if (r.st) umriss(g, r.st, r.st.x, r.st.y, r.st.w, '#fff', 8);
            else { g.strokeStyle = '#fff'; g.lineWidth = 8; r.ids.forEach(i => g.stroke(S.netz.teile[i].pfad)); }
            g.globalAlpha = 1;
        });
        if (tipp) {
            const u = (now - tipp.t0) / 3200, st = tipp.st;
            if (u > 1 || !S.stuecke.includes(st)) tipp = null;
            else {
                g.globalAlpha = Math.min(1, (1 - u) * 3) * (0.55 + 0.45 * Math.sin(now / 130));
                umriss(g, st, st.x, st.y, st.w, '#ffc53d', 9);
                g.strokeStyle = '#ffc53d';
                g.lineWidth = 9;
                st.teile.forEach(i => { g.stroke(S.netz.teile[i].pfad); });
                g.globalAlpha *= 0.35;
                g.fillStyle = '#ffc53d';
                st.teile.forEach(i => g.fill(S.netz.teile[i].pfad));
                g.globalAlpha = 1;
            }
        }
        if (lasso) {
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.fillStyle = 'rgba(255,197,61,.14)';
            g.strokeStyle = '#ffc53d';
            g.lineWidth = 2;
            g.setLineDash([7, 5]);
            const x = Math.min(lasso.x0, lasso.x1), y = Math.min(lasso.y0, lasso.y1), b = Math.abs(lasso.x1 - lasso.x0), h = Math.abs(lasso.y1 - lasso.y0);
            g.fillRect(x, y, b, h);
            g.strokeRect(x, y, b, h);
            g.setLineDash([]);
        }
    }
    function umriss(g, st, x, y, w, f, d) {
        g.save();
        g.translate(x, y);
        g.rotate(w);
        g.translate(-st.px, -st.py);
        g.strokeStyle = f;
        g.lineWidth = d;
        g.lineJoin = 'round';
        st.teile.forEach(i => g.stroke(S.netz.teile[i].pfad));
        g.restore();
    }

    /* Welle über das fertige Bild, dann verschwinden (auf Wunsch) die Fugen */
    function malFertig(g, now, dt, t) {
        if (S.stuecke.length && t < 280) {
            S.stuecke.forEach(st => { const [x, y] = ort(st, now); Z.stueck(g, S, st, { x, y, w: winkel(st, dt), ohneSchatten: true }); });
            return;
        }
        if (S.stuecke.length) S.stuecke.forEach(st => st.teile.forEach(i => { if (!S.fest.has(i)) { S.fest.add(i); Z.festDazu(S, S.netz.teile[i]); } }));
        Z.festZeichnen(g, S);
        if (!ruhig && t < 1700) {
            S.netz.teile.forEach(p => {
                const u = (t - 200 - (p.cx / S.W + p.cy / S.H) * 420) / 460;
                if (u <= 0 || u >= 1) return;
                const h = Math.sin(Math.PI * u);
                Z.stueck(g, S, { teile: [p.id], px: p.cx, py: p.cy }, { x: p.cx, y: p.cy - h * S.netz.groesse * 0.12, w: 0, m: 1 + h * 0.12, hoch: h });
            });
        }
        if (!$('#fugen').checked) g.drawImage(S.motiv, 0, 0);
    }

    function malHand(now, dt) {
        const g = hx;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, bb, bh);
        if (D && D.bewegt) {
            // über einem Fach schrumpft das Teil auf die Größe, die es dort haben wird
            const f = D.ziel >= 0 ? S.faecher[D.ziel] : null;
            const zm = f ? Math.min(1, (f.stuecke.length && f.massstab ? f.massstab : Math.min(S.maxTeil * kam.z, 74) / S.maxTeil) / kam.z) : 1;
            D.m += (zm - D.m) * Math.min(1, dt / 55);
            const hoch = ruhig ? 1 : Z.aus(klemme((now - D.t0) / 160, 0, 1));
            const [cx, cy] = D.tasten ? [D.stuecke[0].x, D.stuecke[0].y] : welt(D.sx, D.sy);
            kamAnwenden(g);
            g.translate(cx, cy);
            g.scale(D.m, D.m);
            g.translate(-cx, -cy);
            D.stuecke.forEach(st => {
                Z.stueck(g, S, st, { x: st.x, y: st.y, w: winkel(st, dt), licht: st.rot * schritt(), hoch });
                if (D.tasten) umriss(g, st, st.x, st.y, st.w, '#ffc53d', 5);
            });
        }
        flieger = flieger.filter(f => now - f.t0 < 420);
        flieger.forEach(f => {
            const u = klemme((now - f.t0) / 420, 0, 1), e = Z.weich(u), m = f.z * (1 - 0.55 * e);
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.globalAlpha = 1 - Math.max(0, u - 0.7) * 3;
            Z.stueck(g, S, f.st, { x: f.x + (f.x1 - f.x) * e, y: f.y + (f.y1 - f.y) * e - Math.sin(Math.PI * u) * 40, w: f.st.w, m, hoch: 0.6 });
            g.globalAlpha = 1;
        });
        if (regen) {
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (!Z.konfettiZeichnen(g, regen, dt, bh)) regen = null;
        }
    }

    /* ==================== Start ==================== */

    let messUhr = 0;
    function neuMessen() {
        clearTimeout(messUhr);
        messUhr = setTimeout(() => {
            if (!S) { vorschauNeu(); return; }
            const auto = kam.auto;
            messen();
            S.faecher.forEach(f => { f.neu = true; });
            if (auto && !D) { if (S.fertig) kamPassend(false, { x0: -S.W * 0.04, y0: -S.H * 0.04, x1: S.W * 1.04, y1: S.H * 1.04 }); else kamPassend(false); }
        }, 80);
    }
    addEventListener('resize', neuMessen);
    document.addEventListener('fullscreenchange', neuMessen);
    $('#lade').addEventListener('transitionend', () => S && S.faecher.forEach(f => { f.neu = true; }));
    $('#bank').addEventListener('transitionend', () => { if (S) S.faecher[BANK].neu = true; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) sichern(true); });
    addEventListener('pagehide', () => sichern(true));

    wahlknoepfe();
    setzeMotiv(M.eingebaut(cfg.motiv));
    aufbauBedienung();
    tischBedienung();
    tasten();
    werkzeuge();
    vorschauNeu();
    zeigeWeiter();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!S) vorschauNeu(); });
    requestAnimationFrame(runde);

    // für Tests in der Konsole
    window.Puzzletisch = { get S() { return S; }, get D() { return D; }, kam, schirm, welt, kamPassend, nimmDatei, introEnde, cfg };
})();

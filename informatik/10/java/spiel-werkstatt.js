/*
 * Sprite-Werkstatt der Sonderseite „Ein Spiel programmieren“ (Informatik 10)
 *
 *   <div data-werkstatt></div>     baut Editor, Vorlagen, Bild-Import und Ausgabe auf
 *
 * Ein Bild besteht aus Zeilen mit Zeichen (Bildpunkte) und Farben je Zeichen, '.' ist durchsichtig:
 *   { b, h, px: [['.', 'r', …], …], farben: { r: '#d62828', … }, groesse: 4, name: 'meinApfel' }
 * Ausgabe wie im Projekt: eine Methode für Bilder.java (Pixelbild.malen(zeilen, farben, groesse)) und ein PNG
 * in Endgröße für die große Online-IDE (Sprites → Spritesheet ergänzen). Leere Ränder werden dabei abgeschnitten.
 * Vorlagen: window.SPIEL_BILDER aus spiel-bilder.js (erzeugt von Material_Java/generator/spiel_quellen.py).
 * Eigene Bilder liest nur der Browser (Canvas), nichts wird hochgeladen. Stand in localStorage 'spielWerkstatt'.
 */
(function () {
    'use strict';
    const box = document.querySelector('[data-werkstatt]');
    if (!box) return;

    const BUCHSTABEN = 'abcdefghijklmnopqrstuvwxyz', ZELLE = 24, MAX = 32, SPEICHER = 'spielWerkstatt';
    const h = (tag, attrs, kinder) => {
        const e = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v; else e.setAttribute(k, v); });
        (kinder || []).forEach(k => { if (k !== null && k !== undefined) e.append(k); });
        return e;
    };
    const knopf = (text, cls, tun, titel) => { const b = h('button', { type: 'button', cls: 'ws-k ' + (cls || ''), text }); if (titel) b.title = titel; b.addEventListener('click', tun); return b; };
    const leer = (b, hh) => Array.from({ length: hh }, () => Array(b).fill('.'));

    // ---------- Zustand ----------
    let bild = null, werkzeug = 'stift', aktiv = 'a', rueck = [], geladen = null;
    function neu(b, hh) { return { b, h: hh, px: leer(b, hh), farben: { a: '#d62828', b: '#2a9d3a', c: '#6b3e1e', d: '#ffd166', e: '#111827', f: '#ffffff' }, groesse: 4, name: 'meinBild' }; }
    function ausVorlage(name, B) {
        const px = B.zeilen.map(z => [...z]);
        return { b: px[0].length, h: px.length, px, farben: Object.assign({}, B.farben), groesse: B.groesse, name: 'mein' + name.charAt(0).toUpperCase() + name.slice(1) };
    }
    try { const s = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); if (s && s.px && s.b && s.h) bild = s; } catch (e) { /* kein Speicher */ }
    if (!bild) {
        const S = window.SPIEL_BILDER || {}, liste = ((window.SPIEL_BILDLISTE || {})[(window.SPIEL || {}).wahl || 'apfel'] || { bilder: [] }).bilder, erstes = liste[1] || liste[0];
        bild = S[erstes] ? ausVorlage(erstes, S[erstes]) : neu(16, 16);
    }
    aktiv = Object.keys(bild.farben)[0] || 'a';
    let merkTimer = null;
    const merken = () => { clearTimeout(merkTimer); merkTimer = setTimeout(() => { try { localStorage.setItem(SPEICHER, JSON.stringify(bild)); } catch (e) { /* kein Speicher */ } }, 300); };
    const sichern = () => { rueck.push(JSON.stringify(bild)); if (rueck.length > 40) rueck.shift(); };

    // ---------- Aufbau ----------
    const leinwand = h('canvas', { cls: 'ws-leinwand', 'aria-label': 'Malfläche: Klicken oder ziehen malt mit der gewählten Farbe' });
    const farbLeiste = h('div', { cls: 'ws-farben', role: 'group', 'aria-label': 'Farben' });
    const farbWahl = h('input', { type: 'color', title: 'Gewählte Farbe ändern', 'aria-label': 'Gewählte Farbe ändern' });
    const werkzeuge = {};
    ['stift:✏️ Stift', 'radierer:🧽 Radierer', 'fuellen:🪣 Füllen', 'pipette:💧 Pipette'].forEach(x => {
        const [k, t] = x.split(':');
        werkzeuge[k] = knopf(t, '', () => { werkzeug = k; zeichneKnoepfe(); });
    });
    const breite = h('input', { type: 'number', min: 4, max: MAX, 'aria-label': 'Breite in Bildpunkten' }), hoehe = h('input', { type: 'number', min: 4, max: MAX, 'aria-label': 'Höhe in Bildpunkten' });
    const groesse = h('select', { 'aria-label': 'Pixelgröße' }, [1, 2, 3, 4, 5, 6, 8].map(g => h('option', { value: g, text: g + ' px' })));
    const name = h('input', { type: 'text', spellcheck: 'false', 'aria-label': 'Name des Bildes (Methodenname)' });
    const code = h('textarea', { cls: 'ws-code', readonly: '', spellcheck: 'false', 'aria-label': 'Java-Code für Bilder.java' });
    const meldung = h('p', { cls: 'ws-meldung', role: 'status' });
    const vorschauHell = h('canvas', { 'aria-label': 'Vorschau auf hellem Hintergrund' }), vorschauDunkel = h('canvas', { 'aria-label': 'Vorschau auf dunklem Hintergrund' });
    const datei = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Eigenes Bild laden' });
    const zielBreite = h('input', { type: 'number', min: 6, max: MAX, value: 20, 'aria-label': 'Breite des Pixelbilds' });
    const hgWeg = h('input', { type: 'checkbox', checked: '' }), toleranz = h('input', { type: 'range', min: 0, max: 140, value: 45, 'aria-label': 'Toleranz beim Entfernen des Hintergrunds' });
    const anzahl = h('input', { type: 'number', min: 2, max: 16, value: 8, 'aria-label': 'Höchstzahl an Farben' });
    const umrechnen = knopf('↻ neu umrechnen', '', () => importieren());
    umrechnen.disabled = true;

    const vorlagen = h('div', { cls: 'ws-vorlagen' });
    const reihe = [].concat(((window.SPIEL_BILDLISTE || {})[(window.SPIEL || {}).wahl] || { bilder: [] }).bilder);
    Object.keys(window.SPIEL_BILDER || {}).forEach(n => { if (!reihe.includes(n)) reihe.push(n); });
    reihe.forEach(n => {
        const B = window.SPIEL_BILDER[n], c = h('canvas', { width: 48, height: 48, 'aria-hidden': 'true' }), ctx = c.getContext('2d');
        const g = Math.max(1, Math.floor(48 / Math.max(B.zeilen[0].length, B.zeilen.length)));
        B.zeilen.forEach((z, y) => [...z].forEach((ch, x) => { if (B.farben[ch]) { ctx.fillStyle = B.farben[ch]; ctx.fillRect(x * g, y * g, g, g); } }));
        const k = h('button', { type: 'button', cls: 'ws-vorlage', title: B.titel + ' in die Werkstatt laden' }, [c, h('span', { text: n })]);
        k.addEventListener('click', () => { sichern(); bild = ausVorlage(n, B); aktiv = Object.keys(bild.farben)[0]; alles(); sag('Vorlage „' + B.titel + '“ geladen. Ändere Farben oder male weiter.'); });
        vorlagen.append(k);
    });

    const links = h('div', { cls: 'ws-feld' }, [
        leinwand,
        h('div', { cls: 'ws-leiste' }, Object.values(werkzeuge).concat([
            knopf('↔ spiegeln', '', () => { sichern(); bild.px.forEach(z => z.reverse()); alles(); }, 'Bild waagrecht spiegeln'),
            knopf('↶ zurück', '', () => { if (rueck.length) { bild = JSON.parse(rueck.pop()); alles(); } }, 'Letzten Schritt rückgängig machen'),
            knopf('🗑 leeren', '', () => { sichern(); bild.px = leer(bild.b, bild.h); alles(); })])),
        h('div', { cls: 'ws-leiste' }, [h('label', {}, ['Breite', breite]), h('label', {}, ['Höhe', hoehe]), h('span', { cls: 'ws-hinweis', text: 'Bildpunkte, höchstens ' + MAX })])
    ]);
    const rechts = h('div', {}, [
        h('div', { cls: 'ws-block' }, [h('h5', { text: '🎨 Farben' }), farbLeiste, h('div', { cls: 'ws-leiste' }, [
            h('label', {}, ['gewählte Farbe ändern', farbWahl]),
            knopf('＋ neue Farbe', '', () => {
                const frei = [...BUCHSTABEN].find(b => !bild.farben[b]);
                if (!frei) { sag('Mehr als 26 Farben gehen nicht.'); return; }
                sichern(); bild.farben[frei] = '#3b82f6'; aktiv = frei; werkzeug = 'stift'; alles(); farbWahl.click();
            }),
            knopf('✂ ungenutzte entfernen', '', () => { const da = new Set(bild.px.flat()); sichern(); Object.keys(bild.farben).forEach(b => { if (!da.has(b)) delete bild.farben[b]; }); if (!bild.farben[aktiv]) aktiv = Object.keys(bild.farben)[0] || 'a'; alles(); })]),
            h('p', { cls: 'ws-hinweis', text: 'Tipp: Ändert man eine Farbe, ändern sich alle Bildpunkte mit diesem Buchstaben. So wird aus dem roten Apfel schnell ein goldener.' })]),
        h('div', { cls: 'ws-block' }, [h('h5', { text: '📂 Vorlage laden' }), vorlagen]),
        h('div', { cls: 'ws-block' }, [h('h5', { text: '🖼️ Eigenes Bild laden' }),
            h('div', { cls: 'ws-leiste' }, [datei]),
            h('div', { cls: 'ws-leiste' }, [h('label', {}, ['Breite', zielBreite]), h('label', {}, [hgWeg, 'Hintergrund entfernen']), h('label', {}, ['Toleranz', toleranz]), h('label', {}, ['Farben höchstens', anzahl]), umrechnen]),
            h('p', { cls: 'ws-hinweis', text: 'Das Bild wird verkleinert, der Hintergrund vom Rand her entfernt und die Farben werden zusammengefasst. Danach kannst du mit dem Stift nachbessern. Am besten klappen Bilder mit einfarbigem Hintergrund.' })]),
        h('div', { cls: 'ws-block' }, [h('h5', { text: '👀 Vorschau in Originalgröße' }), h('div', { cls: 'ws-vorschau' }, [vorschauHell, vorschauDunkel]),
            h('div', { cls: 'ws-leiste' }, [h('label', {}, ['Pixelgröße', groesse]), h('label', {}, ['Name', name])])]),
        h('div', { cls: 'ws-block' }, [h('h5', { text: '📤 Ins Spiel bringen' }), code,
            h('div', { cls: 'ws-leiste' }, [
                knopf('📋 Java-Code kopieren', 'haupt', () => kopiere(code.value, 'Java-Code kopiert. In Bilder.java vor der letzten } einfügen.')),
                knopf('⬇️ PNG herunterladen', '', png),
                knopf('📋 Pixelbild.java kopieren', '', () => kopiere(window.SPIEL_PIXELBILD || '', 'Pixelbild.java kopiert. In der großen IDE als neue Datei Pixelbild anlegen und einfügen.'), 'Nur für die große IDE ohne importiertes Projekt')]),
            meldung, h('p', { cls: 'ws-hinweis', text: 'Leere Ränder werden beim Kopieren und Herunterladen abgeschnitten, damit die Berührungen genau passen.' })])
    ]);
    box.append(h('div', { cls: 'ws' }, [links, rechts]));

    function sag(t) { meldung.textContent = t; }
    function kopiere(text, ok) {
        const fertig = () => sag('✓ ' + ok);
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(fertig, () => alt());
        else alt();
        function alt() { const t = h('textarea', {}); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); fertig(); } catch (e) { sag('Kopieren ging nicht. Markiere den Code und kopiere ihn mit Strg+C.'); } t.remove(); }
    }

    // ---------- Malen ----------
    function zelle(ev) {
        const r = leinwand.getBoundingClientRect();
        const x = Math.floor((ev.clientX - r.left) / r.width * bild.b), y = Math.floor((ev.clientY - r.top) / r.height * bild.h);
        return x >= 0 && y >= 0 && x < bild.b && y < bild.h ? [x, y] : null;
    }
    function fuelle(x, y, neuZ) {
        const alt = bild.px[y][x];
        if (alt === neuZ) return;
        const stapel = [[x, y]];
        while (stapel.length) {
            const [i, j] = stapel.pop();
            if (i < 0 || j < 0 || i >= bild.b || j >= bild.h || bild.px[j][i] !== alt) continue;
            bild.px[j][i] = neuZ;
            stapel.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
        }
    }
    let malt = false;
    function wirke(ev, erst) {
        const z = zelle(ev);
        if (!z) return;
        const [x, y] = z;
        if (werkzeug === 'pipette') { if (erst && bild.px[y][x] !== '.') { aktiv = bild.px[y][x]; werkzeug = 'stift'; zeichneKnoepfe(); } return; }
        if (werkzeug === 'fuellen') { if (erst) { fuelle(x, y, aktiv); alles(); } return; }
        const zeichen = werkzeug === 'radierer' ? '.' : aktiv;
        // schnelles Ziehen: alle Zellen auf der Strecke seit dem letzten Punkt
        const [x0, y0] = erst || !letzte ? [x, y] : letzte, n = Math.max(Math.abs(x - x0), Math.abs(y - y0));
        let anders = false;
        for (let i = 0; i <= n; i++) {
            const a = Math.round(x0 + (x - x0) * (n ? i / n : 0)), b = Math.round(y0 + (y - y0) * (n ? i / n : 0));
            if (bild.px[b][a] !== zeichen) { bild.px[b][a] = zeichen; anders = true; }
        }
        letzte = [x, y];
        if (anders) zeichne();
    }
    let letzte = null;
    leinwand.addEventListener('pointerdown', ev => { ev.preventDefault(); sichern(); malt = true; letzte = null; leinwand.setPointerCapture(ev.pointerId); wirke(ev, true); });
    leinwand.addEventListener('pointermove', ev => { if (malt && (werkzeug === 'stift' || werkzeug === 'radierer')) wirke(ev, false); });
    const ende = () => { if (malt) { malt = false; alles(); } };
    leinwand.addEventListener('pointerup', ende);
    leinwand.addEventListener('pointercancel', ende);

    // ---------- Größe, Name, Farbe ----------
    function neueGroesse() {
        const b = Math.max(4, Math.min(MAX, +breite.value || bild.b)), hh = Math.max(4, Math.min(MAX, +hoehe.value || bild.h));
        if (b === bild.b && hh === bild.h) return;
        sichern();
        bild.px = Array.from({ length: hh }, (_, y) => Array.from({ length: b }, (_, x) => (bild.px[y] && bild.px[y][x]) || '.'));
        bild.b = b; bild.h = hh; alles();
    }
    breite.addEventListener('change', neueGroesse); hoehe.addEventListener('change', neueGroesse);
    groesse.addEventListener('change', () => { bild.groesse = +groesse.value; alles(); });
    name.addEventListener('input', () => { bild.name = name.value; ausgabe(); merken(); });
    farbWahl.addEventListener('input', () => { if (bild.farben[aktiv]) { bild.farben[aktiv] = farbWahl.value; zeichne(); farben(); ausgabe(); merken(); } });
    farbWahl.addEventListener('focus', () => { if (werkzeug === 'radierer') werkzeug = 'stift'; });

    function javaName(t) {
        let n = String(t || '').trim().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
            .replace(/[^A-Za-z0-9_ ]/g, '').replace(/\s+(\w)/g, (m, c) => c.toUpperCase()).replace(/\s/g, '');
        if (!n) n = 'meinBild';
        if (/^\d/.test(n)) n = 'bild' + n;
        return n.charAt(0).toLowerCase() + n.slice(1);
    }

    // ---------- Anzeige ----------
    function zeichne() {
        leinwand.width = bild.b * ZELLE; leinwand.height = bild.h * ZELLE;
        const ctx = leinwand.getContext('2d');
        ctx.clearRect(0, 0, leinwand.width, leinwand.height);
        bild.px.forEach((z, y) => z.forEach((ch, x) => { if (bild.farben[ch]) { ctx.fillStyle = bild.farben[ch]; ctx.fillRect(x * ZELLE, y * ZELLE, ZELLE, ZELLE); } }));
        ctx.strokeStyle = 'rgba(100,116,139,.35)'; ctx.lineWidth = 1;
        for (let x = 0; x <= bild.b; x++) { ctx.beginPath(); ctx.moveTo(x * ZELLE + .5, 0); ctx.lineTo(x * ZELLE + .5, leinwand.height); ctx.stroke(); }
        for (let y = 0; y <= bild.h; y++) { ctx.beginPath(); ctx.moveTo(0, y * ZELLE + .5); ctx.lineTo(leinwand.width, y * ZELLE + .5); ctx.stroke(); }
        vorschau(vorschauHell, '#add8e6'); vorschau(vorschauDunkel, '#191970');
    }
    function vorschau(c, grund) {
        const g = bild.groesse;
        c.width = bild.b * g + 16; c.height = bild.h * g + 16;
        const ctx = c.getContext('2d');
        ctx.fillStyle = grund; ctx.fillRect(0, 0, c.width, c.height);
        bild.px.forEach((z, y) => z.forEach((ch, x) => { if (bild.farben[ch]) { ctx.fillStyle = bild.farben[ch]; ctx.fillRect(8 + x * g, 8 + y * g, g, g); } }));
    }
    function farben() {
        farbLeiste.textContent = '';
        Object.keys(bild.farben).forEach(b => {
            const k = h('button', { type: 'button', cls: 'ws-farbe', text: b, title: 'Farbe ' + b + ': ' + bild.farben[b] });
            k.style.background = bild.farben[b];
            k.setAttribute('aria-pressed', String(b === aktiv && werkzeug !== 'radierer'));
            k.addEventListener('click', () => { aktiv = b; if (werkzeug === 'radierer' || werkzeug === 'pipette') werkzeug = 'stift'; zeichneKnoepfe(); });
            farbLeiste.append(k);
        });
        const d = h('button', { type: 'button', cls: 'ws-farbe leer', text: '.', title: 'durchsichtig (Radierer)' });
        d.setAttribute('aria-pressed', String(werkzeug === 'radierer'));
        d.addEventListener('click', () => { werkzeug = 'radierer'; zeichneKnoepfe(); });
        farbLeiste.append(d);
        if (bild.farben[aktiv]) farbWahl.value = bild.farben[aktiv];
    }
    function zeichneKnoepfe() { Object.entries(werkzeuge).forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === werkzeug))); farben(); }

    // Zuschnitt auf die benutzten Bildpunkte
    function zuschnitt() {
        let x0 = bild.b, y0 = bild.h, x1 = -1, y1 = -1;
        bild.px.forEach((z, y) => z.forEach((ch, x) => { if (bild.farben[ch]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
        if (x1 < 0) return null;
        const zeilen = [];
        for (let y = y0; y <= y1; y++) zeilen.push(bild.px[y].slice(x0, x1 + 1).map(ch => bild.farben[ch] ? ch : '.').join(''));
        const benutzt = [...new Set(zeilen.join('').replace(/\./g, ''))].sort();
        return { zeilen, farben: benutzt.map(b => b + '=' + bild.farben[b].toLowerCase()).join(' ') };
    }
    function ausgabe() {
        const z = zuschnitt(), n = javaName(bild.name);
        if (!z) { code.value = '// Das Bild ist noch leer.'; return; }
        code.value = '   // ' + n + ': ' + z.zeilen[0].length + ' × ' + z.zeilen.length + ' Bildpunkte, je ' + bild.groesse + ' Pixel groß\n'
            + '   static Bitmap ' + n + '() {\n      return Pixelbild.malen(new String[] {\n'
            + z.zeilen.map(r => '         "' + r + '"').join(',\n') + '\n      }, "' + z.farben + '", ' + bild.groesse + ');\n   }\n';
    }
    function png() {
        const z = zuschnitt();
        if (!z) { sag('Das Bild ist noch leer.'); return; }
        const g = bild.groesse, c = h('canvas'), pal = Object.fromEntries(z.farben.split(' ').map(p => p.split('=')));
        c.width = z.zeilen[0].length * g; c.height = z.zeilen.length * g;
        const ctx = c.getContext('2d');
        z.zeilen.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(x * g, y * g, g, g); } }));
        const n = javaName(bild.name);
        c.toBlob(blob => {
            const a = h('a', { href: URL.createObjectURL(blob), download: n + '.png' });
            document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            sag('✓ ' + n + '.png gespeichert (' + c.width + ' × ' + c.height + ' Pixel). In der großen IDE z. B. als SpriteLibrary.' + n.charAt(0).toUpperCase() + n.slice(1) + ' hochladen.');
        }, 'image/png');
    }
    function alles() {
        breite.value = bild.b; hoehe.value = bild.h; groesse.value = String(bild.groesse); name.value = bild.name;
        zeichne(); zeichneKnoepfe(); ausgabe(); merken();
    }

    // ---------- Eigenes Bild laden (nur im Browser) ----------
    datei.addEventListener('change', () => {
        const f = datei.files && datei.files[0];
        if (!f) return;
        const url = URL.createObjectURL(f), img = new Image();
        img.onload = () => { geladen = img; umrechnen.disabled = false; importieren(); URL.revokeObjectURL(url); bild.name = javaName(f.name.replace(/\.[^.]*$/, '')); name.value = bild.name; ausgabe(); merken(); };
        img.onerror = () => { sag('Dieses Bild kann der Browser nicht lesen. Nimm eine PNG- oder JPG-Datei.'); URL.revokeObjectURL(url); };
        img.src = url;
    });
    function importieren() {
        if (!geladen) return;
        // 1. mittelgroß zeichnen und den Hintergrund vom Rand her entfernen
        const M = 240, f = Math.min(1, M / Math.max(geladen.width, geladen.height)) || 1, mittel = h('canvas');
        mittel.width = Math.max(1, Math.round(geladen.width * f)); mittel.height = Math.max(1, Math.round(geladen.height * f));
        const g = mittel.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(geladen, 0, 0, mittel.width, mittel.height);
        if (hgWeg.checked) hintergrundWeg(g, mittel.width, mittel.height, +toleranz.value);
        // 2. auf das Motiv zuschneiden, damit es die gewählte Breite ganz ausfüllt
        const md = g.getImageData(0, 0, mittel.width, mittel.height).data;
        let x0 = mittel.width, y0 = mittel.height, x1 = -1, y1 = -1;
        for (let y = 0; y < mittel.height; y++) for (let x = 0; x < mittel.width; x++) if (md[(y * mittel.width + x) * 4 + 3] >= 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 < 0) { sag('Nach dem Entfernen des Hintergrunds ist nichts übrig. Verringere die Toleranz oder schalte „Hintergrund entfernen“ aus.'); return; }
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        let w = Math.max(4, Math.min(MAX, +zielBreite.value || 20)), hh = Math.round(w * bh / bw);
        if (hh > MAX) { hh = MAX; w = Math.max(4, Math.round(MAX * bw / bh)); }
        hh = Math.max(4, hh);
        // 3. verkleinern
        const klein = h('canvas');
        klein.width = w; klein.height = hh;
        const k = klein.getContext('2d', { willReadFrequently: true });
        k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high';
        k.drawImage(mittel, x0, y0, bw, bh, 0, 0, w, hh);
        const d = k.getImageData(0, 0, w, hh).data, punkte = [];
        for (let i = 0; i < w * hh; i++) if (d[i * 4 + 3] >= 128) punkte.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2], i]);
        if (!punkte.length) { sag('Das Bild ist zu klein geworden. Wähle eine größere Breite.'); return; }
        // 4. Farben zusammenfassen
        const mitten = farbenZusammenfassen(punkte, Math.max(2, Math.min(16, +anzahl.value || 8)));
        sichern();
        const px = leer(w, hh), farbenNeu = {};
        mitten.forEach((m, j) => { farbenNeu[BUCHSTABEN[j]] = '#' + m.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); });
        punkte.forEach(p => { px[Math.floor(p[3] / w)][p[3] % w] = BUCHSTABEN[naechste(mitten, p)]; });
        bild = { b: w, h: hh, px, farben: farbenNeu, groesse: bild.groesse, name: bild.name };
        aktiv = 'a';
        alles();
        sag('Bild umgerechnet: ' + w + ' × ' + hh + ' Bildpunkte, ' + mitten.length + ' Farben. Bessere mit dem Stift nach, wenn nötig.');
    }
    function hintergrundWeg(ctx, w, hh, tol) {
        const id = ctx.getImageData(0, 0, w, hh), d = id.data, weg = new Uint8Array(w * hh), t2 = tol * tol;
        // Hintergrundfarbe: häufigste Farbe am Rand (grob gerastert)
        const zaehl = new Map(), rand = [];
        for (let x = 0; x < w; x++) rand.push(x, (hh - 1) * w + x);
        for (let y = 0; y < hh; y++) rand.push(y * w, y * w + w - 1);
        rand.forEach(i => { if (d[i * 4 + 3] < 128) return; const key = (d[i * 4] >> 4) + ',' + (d[i * 4 + 1] >> 4) + ',' + (d[i * 4 + 2] >> 4); zaehl.set(key, (zaehl.get(key) || 0) + 1); });
        let best = null, n = 0;
        zaehl.forEach((v, key) => { if (v > n) { n = v; best = key; } });
        const ref = best ? best.split(',').map(v => +v * 16 + 8) : null;
        const passt = i => d[i * 4 + 3] < 128 || (ref && (d[i * 4] - ref[0]) ** 2 + (d[i * 4 + 1] - ref[1]) ** 2 + (d[i * 4 + 2] - ref[2]) ** 2 <= t2 + 300);
        const stapel = rand.filter(passt);
        while (stapel.length) {
            const i = stapel.pop();
            if (weg[i]) continue;
            weg[i] = 1;
            const x = i % w, y = (i - x) / w;
            [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].forEach(([a, b]) => { if (a >= 0 && b >= 0 && a < w && b < hh) { const j = b * w + a; if (!weg[j] && passt(j)) stapel.push(j); } });
        }
        for (let i = 0; i < w * hh; i++) if (weg[i]) d[i * 4 + 3] = 0;
        ctx.putImageData(id, 0, 0);
    }
    const abstand = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const naechste = (mitten, p) => { let j = 0, m = Infinity; mitten.forEach((c, k) => { const a = abstand(c, p); if (a < m) { m = a; j = k; } }); return j; };
    // k-Means mit fester Startwahl (häufigste Farbe, dann jeweils die am weitesten entfernte): gleiche Eingabe, gleiches Ergebnis
    function farbenZusammenfassen(punkte, k) {
        const zaehl = new Map();
        punkte.forEach(p => { const key = (p[0] >> 3) + ',' + (p[1] >> 3) + ',' + (p[2] >> 3); const e = zaehl.get(key); if (e) e.n++; else zaehl.set(key, { n: 1, c: [p[0], p[1], p[2]] }); });
        const arten = [...zaehl.values()].sort((a, b) => b.n - a.n);
        const mitten = [arten[0].c.slice()];
        while (mitten.length < Math.min(k, arten.length)) {
            let best = null, m = -1;
            arten.forEach(a => { const d = Math.min(...mitten.map(c => abstand(c, a.c))) * Math.sqrt(a.n); if (d > m) { m = d; best = a; } });
            if (!best || m <= 0) break;
            mitten.push(best.c.slice());
        }
        let menge = [];
        for (let runde = 0; runde < 10; runde++) {
            const summe = mitten.map(() => [0, 0, 0, 0]);
            punkte.forEach(p => { const s = summe[naechste(mitten, p)]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; });
            summe.forEach((s, j) => { if (s[3]) mitten[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
            menge = summe.map(s => s[3]);
            // fast gleiche Farben (Mischfarben an Kanten) zu einer zusammenlegen, leere weglassen
            let paar = null;
            for (let i = 0; i < mitten.length && !paar; i++) for (let j = i + 1; j < mitten.length && !paar; j++) if (abstand(mitten[i], mitten[j]) < 45 * 45) paar = [i, j];
            const leerIdx = menge.findIndex(n => n === 0);
            if (paar) { const [i, j] = paar, n = menge[i] + menge[j] || 1; mitten[i] = mitten[i].map((v, t) => (v * menge[i] + mitten[j][t] * menge[j]) / n); mitten.splice(j, 1); runde = Math.min(runde, 6); }
            else if (leerIdx >= 0 && mitten.length > 1) { mitten.splice(leerIdx, 1); runde = Math.min(runde, 6); }
        }
        return mitten;
    }

    alles();
})();

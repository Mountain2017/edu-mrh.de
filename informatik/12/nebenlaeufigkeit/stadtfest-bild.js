/*
 * Stadtfest, Bild (Informatik 12, Kapitel 4) – zeichnet die Spielszene auf ein Canvas (alles selbst gezeichnet, keine Bilddateien)
 *
 *   const s = new StadtfestBild(canvas);  s.start(z);  s.nachTakt(z);  s.male(z, sekunden);  s.treffer(x, y)
 *   Logische Größe 960 × 560. treffer() liefert { platz: i } | { koch: k } | { kasse: t } | null.
 */
(function () {
    'use strict';
    const S = window.Stadtfest, W = 960, H = 560, TAU = Math.PI * 2;
    const PX = [215, 335, 455, 575], KX = [700, 800], THEKE = 330, BODEN = 528;
    const HAUT = ['#f5c9a3', '#e0a878', '#b97a4b', '#8a5433', '#fbd9bd'], HAAR = ['#3b2417', '#6b3f1d', '#c98a2b', '#1c1917', '#9a3412', '#a3a3a3'], HEMD = ['#e11d48', '#0ea5e9', '#16a34a', '#f59e0b', '#8b5cf6', '#14b8a6', '#ec4899', '#64748b'];
    const KOCHFARBE = ['#1d4ed8', '#7e22ce'];
    const HIMMEL = { tag: ['#7dd3fc', '#e0f2fe', '#86efac'], abend: ['#f97316', '#fde68a', '#a3b18a'], nacht: ['#0f172a', '#3b2f6b', '#3f5f4f'] };
    const RUHIG = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    class StadtfestBild {
        constructor(canvas) {
            this.cv = canvas; this.c = canvas.getContext('2d'); this.zeit = 0;
            this.groesse(); this.leute = new Map(); this.fx = []; this.koch = [];
        }
        groesse() {
            const d = Math.min(2, window.devicePixelRatio || 1), b = this.cv.clientWidth || W;
            this.cv.width = Math.round(b * d); this.cv.height = Math.round(b * d * H / W); this.f = this.cv.width / W;
        }
        // mit Ausgabetheke rückt die Kasse nach rechts, davor ist Platz für Theke und Lea
        kx(t) { return this.mitTheke ? 785 : KX[t]; }
        start(z) {
            this.mitTheke = !!z.theke; this.mitWerkzeug = /[GR]/.test(z.level.mix); this.lea = { x: 735, ziel: 735 };
            this.leute.clear(); this.fx = []; this.gewaehlt = null;
            this.koch = z.koch.map((c, k) => ({ x: 420 + k * 120, ziel: 420 + k * 120, geht: 0 }));
            this.beutel = KX.map(() => 0);
        }

        // ---------- Figuren nach jedem Takt auf ihren Platz schicken ----------
        mensch(nr, x) {
            let m = this.leute.get(nr);
            if (!m) { const r = (nr * 7919 + 13) % 997; m = { nr, x, ziel: x, haut: HAUT[r % 5], haar: HAAR[r % 6], hemd: HEMD[r % 8], lang: r % 3 === 0, gross: .92 + (r % 7) / 40, laune: 1, phase: r, essen: null, weg: false }; this.leute.set(nr, m); }
            return m;
        }
        nachTakt(z) {
            S.wartende(z).forEach((b, i) => { const m = this.mensch(b.nr, -40); m.ziel = 118 - i * 46; m.laune = .8; });
            z.plaetze.forEach((o, i) => { if (o) { const m = this.mensch(o.gast, -40); m.ziel = PX[i]; m.laune = o.geduld / z.level.geduld; m.platz = i; } });
            z.koch.forEach(c => { if (c.k) { const m = this.leute.get(c.k.gast); if (m && !m.weg) { m.ziel = this.kx(c.k.topf) + (c.k.drin ? 0 : -42); m.laune = 1; } } if (c.v) { const m = this.leute.get(c.v.gast); if (m) m.ziel = 615; } });
            if (z.theke) { z.theke.liste.forEach((v, i) => { const m = this.leute.get(v.gast); if (m && !m.weg) m.ziel = 735 - i * 24; }); if (z.lea.k) { const m = this.leute.get(z.lea.k.gast); if (m && !m.weg) m.ziel = 785; } }
            z.ereignisse.forEach(e => {
                if (e.art === 'fertig') { const m = this.leute.get(e.gast); if (m) m.essen = e.typ; this.glitzer(PX[e.platz], THEKE - 20, '#fde047'); }
                else if (e.art === 'bezahlt') { const m = this.leute.get(e.gast); if (m) { m.weg = true; m.ziel = W + 70; m.laune = 1; } this.text('+' + e.betrag + ' €', this.kx(e.topf), THEKE - 80, '#15803d'); this.beutel[e.topf] = 1; }
                else if (e.art === 'verloren') { this.text('−' + e.betrag + ' €', KX[e.topf] + 10, THEKE - 110, '#be123c', 2.4); for (let i = 0; i < Math.min(5, e.betrag); i++) this.fx.push({ art: 'muenze', x: KX[e.topf] + i * 8 - 16, y: THEKE - 60, vx: 25 + i * 14, vy: -70 - i * 12, t: 0, d: 2.2 }); }
                else if (e.art === 'weg') { const m = this.mensch(e.gast, -40); m.weg = true; m.ziel = -80; m.laune = 0; m.boese = true; }
                else if (e.art === 'verklemmt') e.plaetze.forEach(i => this.text('verklemmt!', PX[i], THEKE - 125, '#be123c', 2.2));
                else if (e.art === 'brand') { for (let i = 0; i < 14; i++) this.rauch(PX[e.platz] + (i % 5 - 2) * 9, THEKE - 25, '#44403c', 1.6); this.text('verbrannt!', PX[e.platz], THEKE - 70, '#be123c'); }
            });
        }
        text(t, x, y, farbe, d) { this.fx.push({ art: 'text', text: t, x, y, farbe, t: 0, d: d || 1.5 }); }
        rauch(x, y, farbe, d) { this.fx.push({ art: 'rauch', x, y, vx: (Math.random() - .5) * 14, vy: -24 - Math.random() * 18, r: 4 + Math.random() * 4, farbe: farbe || '#e7e5e4', t: 0, d: d || 1.3 }); }
        glitzer(x, y, farbe) { for (let i = 0; i < 9; i++) { const w = i / 9 * TAU; this.fx.push({ art: 'stern', x, y, vx: Math.cos(w) * 70, vy: Math.sin(w) * 60 - 30, farbe, t: 0, d: .7 }); } }
        konfetti() { for (let i = 0; i < 90; i++) this.fx.push({ art: 'konfetti', x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 40, vy: 110 + Math.random() * 90, farbe: HEMD[i % 8], dreh: Math.random() * 6, t: 0, d: 5 }); }

        treffer(px, py) {
            const r = this.cv.getBoundingClientRect(), x = (px - r.left) / r.width * W, y = (py - r.top) / r.height * H;
            for (let t = 0; t < KX.length; t++) if (!this.mitTheke && Math.abs(x - KX[t]) < 48 && y > 190) return { kasse: t };
            for (let i = 0; i < PX.length; i++) if (Math.abs(x - PX[i]) < 59 && y > 180) return { platz: i };
            return null;
        }

        // =====================================================================
        //  Zeichnen
        // =====================================================================
        male(z, dt) {
            const c = this.c; this.zeit += dt;
            c.setTransform(this.f, 0, 0, this.f, 0, 0);
            this.hintergrund(z.level.himmel, z.level.id === 9);
            this.wagenHinten();
            z.koch.forEach((k, i) => this.kochSchritt(z, k, i, dt));
            z.koch.map((k, i) => i).sort((a, b) => (z.koch[a].k ? 1 : 0) - (z.koch[b].k ? 1 : 0)).forEach(i => this.maleKoch(z, i));
            if (z.theke) this.maleLea(z, dt);
            this.wagenVorne(z);
            this.werkzeugwand(z);
            z.plaetze.forEach((o, i) => this.arbeitsplatz(z, o, i));
            if (z.theke) this.ausgabe(z);
            for (let i = z.plaetze.length; i < 4; i++) this.geschlossen(i);
            (z.zweite ? [0, 1] : [0]).forEach(t => this.kasse(z, t));
            [...this.leute.values()].forEach(m => {
                const d = m.ziel - m.x, v = (m.weg ? 190 : 260) * dt;
                m.geht = Math.abs(d) > 2; m.x += Math.abs(d) <= v ? d : Math.sign(d) * v; m.richtung = Math.sign(d);
                if (m.weg && (m.x < -60 || m.x > W + 50)) this.leute.delete(m.nr);
            });
            [...this.leute.values()].sort((a, b) => (a.weg ? 1 : 0) - (b.weg ? 1 : 0)).forEach(m => this.gast(m));
            z.koch.forEach((k, i) => this.sprechblase(z, i));
            if (z.kann.graph) this.warnblick(z);
            this.effekte(dt, z);
            this.lichterkette();
        }
        rr(x, y, w, h, r, f, s) { const c = this.c; c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.stroke(); } }
        kreis(x, y, r, f) { const c = this.c; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); }
        linie(pts, farbe, b) { const c = this.c; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = farbe; c.lineWidth = b; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
        wort(t, x, y, gr, farbe, aus, rand) { const c = this.c; c.font = '700 ' + gr + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; c.textAlign = aus || 'center'; c.textBaseline = 'middle'; if (rand) { c.strokeStyle = rand; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText(t, x, y); } c.fillStyle = farbe; c.fillText(t, x, y); }

        hintergrund(h, feuerwerk) {
            const c = this.c, f = HIMMEL[h], t = this.zeit, g = c.createLinearGradient(0, 0, 0, 400);
            g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); c.fillStyle = g; c.fillRect(0, 0, W, 420);
            if (h === 'tag') { this.kreis(850, 62, 34, '#fef08a'); [[120, 60], [430, 42], [690, 78]].forEach((p, i) => { const x = (p[0] + t * (3 + i)) % (W + 120) - 60; [[0, 0, 20], [20, -8, 24], [44, 0, 19]].forEach(q => this.kreis(x + q[0], p[1] + q[1], q[2], 'rgba(255,255,255,.85)')); }); }
            if (h === 'abend') this.kreis(800, 250, 46, '#fff7ed');
            if (h === 'nacht') { this.kreis(850, 64, 26, '#fef9c3'); this.kreis(839, 58, 22, '#151b35'); for (let i = 0; i < 46; i++) { const a = .35 + .6 * Math.abs(Math.sin(t * .8 + i)); this.kreis((i * 211) % W, (i * 73) % 190, i % 5 ? 1.2 : 2, 'rgba(255,255,255,' + a.toFixed(2) + ')'); } }
            if (feuerwerk) for (let i = 0; i < 3; i++) { const p = (t * .45 + i / 3) % 1, n = Math.floor(t * .45 + i / 3), x = 160 + (n * 271 + i * 331) % 640, y = 60 + (n * 97 + i * 41) % 70; for (let k = 0; k < 16; k++) { const w = k / 16 * TAU, r = p * 74; this.kreis(x + Math.cos(w) * r, y + Math.sin(w) * r + p * p * 26, 2.6 * (1 - p), HEMD[(n + i) % 8]); } }
            // Riesenrad
            const dunkel = h === 'nacht', rx = 78, ry = 238, R = 104, dreh = RUHIG ? .3 : t * .12;
            this.linie([[rx - 52, 410], [rx, ry], [rx + 52, 410]], dunkel ? '#64748b' : '#94a3b8', 7);
            c.beginPath(); c.arc(rx, ry, R, 0, TAU); c.strokeStyle = dunkel ? '#a78bfa' : '#f472b6'; c.lineWidth = 5; c.stroke();
            for (let i = 0; i < 10; i++) { const w = dreh + i / 10 * TAU, x = rx + Math.cos(w) * R, y = ry + Math.sin(w) * R; this.linie([[rx, ry], [x, y]], dunkel ? 'rgba(196,181,253,.5)' : 'rgba(148,163,184,.8)', 2); this.rr(x - 11, y - 2, 22, 17, 5, HEMD[i % 8]); this.kreis(x, y, 3, '#fef9c3'); }
            this.kreis(rx, ry, 9, '#fde047');
            // Zelte und Buden im Hintergrund
            [[900, 300, 110, '#e11d48'], [300, 345, 80, '#0ea5e9'], [560, 350, 70, '#f59e0b']].forEach(q => { const [x, y, b, fa] = q; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x, y - b * .55); c.lineTo(x - b / 2 + i * b / 6, y); c.lineTo(x - b / 2 + (i + 1) * b / 6, y); c.closePath(); c.fillStyle = i % 2 ? '#fff7ed' : fa; c.fill(); } c.fillStyle = dunkel ? '#475569' : '#fde8d0'; c.fillRect(x - b * .42, y, b * .84, 70); this.linie([[x, y - b * .55], [x, y - b * .55 - 16]], '#78716c', 2); c.beginPath(); c.moveTo(x, y - b * .55 - 16); c.lineTo(x + 14, y - b * .55 - 11); c.lineTo(x, y - b * .55 - 6); c.fillStyle = fa; c.fill(); });
            // Wiese und Pflaster
            c.fillStyle = f[2]; c.fillRect(0, 392, W, 70);
            const p = c.createLinearGradient(0, 430, 0, H); p.addColorStop(0, dunkel ? '#57534e' : '#d6d3d1'); p.addColorStop(1, dunkel ? '#3f3a36' : '#a8a29e'); c.fillStyle = p; c.fillRect(0, 440, W, H - 440);
            c.strokeStyle = dunkel ? 'rgba(0,0,0,.25)' : 'rgba(120,113,108,.28)'; c.lineWidth = 1.5;
            for (let y = 452, r = 0; y < H; y += 18, r++) for (let x = (r % 2) * -22; x < W; x += 44) { c.beginPath(); c.roundRect(x + 2, y, 40, 15, 5); c.stroke(); }
        }
        lichterkette() {
            const c = this.c, farben = ['#fde047', '#fb7185', '#7dd3fc', '#86efac'];
            c.beginPath(); for (let s = 0; s < 4; s++) { c.moveTo(s * 240, 18); c.quadraticCurveTo(s * 240 + 120, 62, (s + 1) * 240, 18); } c.strokeStyle = '#44403c'; c.lineWidth = 2; c.stroke();
            for (let i = 0; i < 32; i++) { const u = (i % 8 + .5) / 8, x = Math.floor(i / 8) * 240 + u * 240, y = 18 + 4 * 22 * u * (1 - u) + 5, an = RUHIG || Math.sin(this.zeit * 3 + i * 1.7) > -.4; if (an) this.kreis(x, y, 10, 'rgba(253,224,71,.22)'); this.kreis(x, y, 4.6, an ? farben[i % 4] : '#a8a29e'); }
        }

        wagenHinten() {
            const c = this.c;
            this.rr(126, 118, 734, 356, 26, '#c2410c');                                // Karosserie
            c.fillStyle = '#fff7ed'; c.fillRect(126, 366, 734, 14);
            this.rr(152, 158, 682, 176, 10, '#57534e');                                 // Innenraum
            const g = c.createLinearGradient(0, 158, 0, 334); g.addColorStop(0, '#fef3c7'); g.addColorStop(1, '#fcd9a5'); this.rr(158, 164, 670, 170, 7, g);
            c.strokeStyle = 'rgba(180,120,60,.2)'; c.lineWidth = 1; for (let x = 158; x < 828; x += 26) { c.beginPath(); c.moveTo(x, 164); c.lineTo(x, 334); c.stroke(); } for (let y = 182; y < 334; y += 22) { c.beginPath(); c.moveTo(158, y); c.lineTo(828, y); c.stroke(); }
            c.fillStyle = '#92400e'; c.fillRect(176, 212, 440, 7);                       // Regal
            [['#dc2626', 190], ['#eab308', 214], ['#16a34a', 238], ['#dc2626', 300], ['#78350f', 324], ['#eab308', 420], ['#0ea5e9', 444], ['#16a34a', 520], ['#dc2626', 544], ['#eab308', 568]].filter(q => !this.mitWerkzeug || q[1] < 480).forEach(q => { this.rr(q[1], 188, 15, 24, 4, q[0]); this.rr(q[1] + 4, 182, 7, 8, 2, '#fafaf9'); });
            this.rr(640, 180, 2.5, 150, 1, 'rgba(120,53,15,.35)');
        }
        wagenVorne(z) {
            const c = this.c;
            // Theke
            this.rr(142, THEKE, 702, 18, 6, '#78350f'); c.fillStyle = '#a16207'; c.fillRect(146, THEKE + 2, 694, 5);
            // Markise
            for (let i = 0; i < 18; i++) { const x = 136 + i * 39.6; c.beginPath(); c.moveTo(x + 6, 118); c.lineTo(x + 39, 118); c.lineTo(x + 39.6, 154); c.arc(x + 19.8, 154, 19.8, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? '#fff7ed' : '#dc2626'; c.fill(); }
            // Schild
            this.rr(352, 76, 280, 46, 14, '#431407'); this.rr(357, 81, 270, 36, 10, '#fef3c7'); this.wort('SEPP & MAX', 492, 100, 24, '#9a3412');
            // Räder
            [250, 735].forEach(x => { this.kreis(x, 478, 35, '#1c1917'); this.kreis(x, 478, 20, '#d6d3d1'); this.kreis(x, 478, 7, '#78716c'); });
            this.rr(838, 396, 26, 16, 5, '#fde047'); this.rr(122, 396, 12, 16, 4, '#f87171');
        }
        geschlossen(i) { this.rr(PX[i] - 48, THEKE - 34, 96, 34, 5, '#a8a29e'); this.wort('zu', PX[i], THEKE - 17, 16, '#57534e'); }

        // ---------- Arbeitsplatz mit Gericht ----------
        arbeitsplatz(z, o, i) {
            const c = this.c, x = PX[i], y = THEKE, t = this.zeit;
            // Tastenhinweis
            const tasten = z.koch.length > 1 ? [['1', '2', '3', '4'][i], ['7', '8', '9', '0'][i]] : [['1', '2', '3', '4'][i]];
            tasten.forEach((k, n) => { const tx = x + (tasten.length > 1 ? (n ? 13 : -13) : 0); this.rr(tx - 10, y + 22, 20, 18, 5, KOCHFARBE[n]); this.wort(k, tx, y + 31.5, 12, '#fff'); });
            if (!o) { this.rr(x - 40, y - 7, 80, 7, 3, 'rgba(120,53,15,.35)'); return; }
            const ph = S.phase(o), an = z.koch.some(q => q.wo === i), heiss = ph[0] === 'W', dr = S.dringend(o) && !an, fest = S.verklemmt(z).includes(i);
            if (o.typ === 'B') {
                this.rr(x - 44, y - 16, 88, 16, 4, '#292524'); this.rr(x - 40, y - 20, 80, 6, 3, '#57534e');
                if (heiss) for (let k = 0; k < 5; k++) { const h = 7 + 4 * Math.sin(t * 12 + k * 2); c.beginPath(); c.moveTo(x - 34 + k * 17, y - 2); c.quadraticCurveTo(x - 40 + k * 17, y - 8, x - 34 + k * 17, y - 4 - h); c.quadraticCurveTo(x - 27 + k * 17, y - 8, x - 34 + k * 17, y - 2); c.fillStyle = k % 2 ? '#fb923c' : '#facc15'; c.fill(); }
                if (o.p === 4) { this.rr(x - 20, y - 28, 40, 7, 3, '#e7a04c'); this.rr(x - 21, y - 34, 42, 7, 3, '#7c2d12'); this.rr(x - 22, y - 38, 44, 4, 2, '#4ade80'); if (o.rest < 2) { c.beginPath(); c.ellipse(x, y - 38, 21, 13, 0, Math.PI, 0); c.fillStyle = '#e7a04c'; c.fill(); } }
                else this.rr(x - 20, y - 27 - (heiss ? Math.abs(Math.sin(t * 9)) : 0), 40, 8, 4, o.p < 2 ? '#e58a7a' : '#7c2d12');
            } else if (o.typ === 'P') {
                this.rr(x - 38, y - 34, 76, 34, 5, '#a8a29e'); this.rr(x - 33, y - 30, 66, 12, 3, '#fbbf24');
                if (o.p < 2) { const b = heiss ? 4 : -8; this.rr(x - 22, y - 34 + b, 44, 12, 3, '#57534e'); for (let k = 0; k < 6; k++) this.rr(x - 18 + k * 6.4, y - 40 + b + (k % 2) * 3, 4, 14, 1, '#fde68a'); this.linie([[x + 22, y - 30 + b], [x + 44, y - 42 + b]], '#57534e', 4); if (heiss) for (let k = 0; k < 4; k++) this.kreis(x - 24 + k * 16, y - 25 + 3 * Math.sin(t * 10 + k), 2.5, '#fef3c7'); }
                else { c.beginPath(); c.moveTo(x - 17, y - 52); c.lineTo(x + 17, y - 52); c.lineTo(x + 12, y - 22); c.lineTo(x - 12, y - 22); c.closePath(); c.fillStyle = '#dc2626'; c.fill(); for (let k = 0; k < 7; k++) this.rr(x - 14 + k * 4.2, y - 64 + (k * 5) % 9, 3.4, 16, 1, '#fcd34d'); }
            } else if (o.typ === 'G') {                                                  // Steak auf dem Rost
                this.rr(x - 44, y - 12, 88, 12, 4, '#292524'); for (let k = 0; k < 8; k++) this.rr(x - 40 + k * 11, y - 16, 5, 6, 2, '#78716c');
                if (heiss) for (let k = 0; k < 4; k++) { const hh = 8 + 4 * Math.sin(t * 12 + k * 2); c.beginPath(); c.moveTo(x - 30 + k * 20, y - 4); c.quadraticCurveTo(x - 36 + k * 20, y - 10, x - 30 + k * 20, y - 6 - hh); c.quadraticCurveTo(x - 23 + k * 20, y - 10, x - 30 + k * 20, y - 4); c.fillStyle = k % 2 ? '#fb923c' : '#facc15'; c.fill(); }
                c.beginPath(); c.ellipse(x, y - 24, 27, 10, -.08, 0, TAU); c.fillStyle = o.p ? '#7c2d12' : '#dc6b5a'; c.fill(); c.beginPath(); c.ellipse(x - 12, y - 25, 6, 3.5, 0, 0, TAU); c.fillStyle = '#fef3c7'; c.fill(); if (o.p) [-4, 6, 16].forEach(q => this.linie([[x + q - 3, y - 30], [x + q + 3, y - 18]], '#431407', 2));
            } else if (o.typ === 'R') {                                                  // Rösti im Ring
                this.rr(x - 40, y - 8, 80, 8, 3, '#57534e'); c.beginPath(); c.ellipse(x, y - 14, 33, 9, 0, 0, TAU); c.fillStyle = '#a8a29e'; c.fill(); c.beginPath(); c.ellipse(x, y - 17, 27, 8, 0, 0, TAU); c.fillStyle = o.p ? '#d97706' : '#fde68a'; c.fill();
                for (let k = 0; k < 9; k++) this.linie([[x - 20 + k * 5, y - 20 + (k % 3)], [x - 15 + k * 5, y - 15 - (k % 2) * 3]], o.p ? '#92400e' : '#eab308', 2);
            } else {
                if (o.p === 0) { this.rr(x - 42, y - 8, 84, 8, 3, '#d6a56a'); const n = 4 - o.rest; this.kreis(x - 12, y - 17, 11, '#22c55e'); this.kreis(x + 3, y - 15, 9, '#4ade80'); for (let k = 0; k < n; k++) { this.rr(x + 14 + k * 6, y - 13 - (k % 2) * 4, 9, 5, 2, k % 2 ? '#ef4444' : '#f97316'); } }
                else { c.beginPath(); c.arc(x, y - 22, 27, 0, Math.PI); c.fillStyle = '#e0f2fe'; c.fill(); for (let k = 0; k < 7; k++) this.kreis(x - 20 + k * 6.6, y - 26 - (k % 3) * 4, 7, ['#22c55e', '#ef4444', '#4ade80', '#facc15'][k % 4]); }
            }
            if (heiss && !RUHIG && Math.random() < .12) this.rauch(x + (Math.random() - .5) * 40, y - 36);
            if (dr && Math.random() < .3) this.rauch(x + (Math.random() - .5) * 40, y - 30, '#57534e');
            o.hat.forEach((w, n) => this.werkzeug(w, x - 34 + n * 22, y - 62, 1));
            const fehlt = S.fehlendes(z, o)[0];
            if (fest) { const p = .5 + .5 * Math.sin(t * 8); c.beginPath(); c.roundRect(x - 57, y - 128, 114, 128, 12); c.strokeStyle = 'rgba(220,38,38,' + (.5 + p / 2) + ')'; c.lineWidth = 5; c.stroke(); this.rr(x - 54, y + 44, 108, 38, 9, '#dc2626'); this.wort('Werkzeug', x, y + 56, 13, '#fff'); this.wort('zurücklegen!', x, y + 71, 13, '#fff'); }
            else if (an && S.blockiert(z, o)) { this.rr(x - 48, y - 104, 96, 24, 9, '#fff', '#dc2626'); this.wort('wartet auf', x - 10, y - 91.5, 12, '#991b1b'); this.werkzeug(fehlt, x + 34, y - 92, .8); return; }
            // Fortschritt und Zeichen über dem Platz
            const by = y - 84, ges = ph[1], teil = 1 - o.rest / ges, farbe = dr ? '#dc2626' : heiss ? '#f97316' : an ? KOCHFARBE[z.koch.findIndex(q => q.wo === i)] : '#16a34a';
            if (!an || heiss) {
                const p = dr ? 1 + .12 * Math.sin(t * 10) : 1;
                c.save(); c.translate(x, by); c.scale(p, p); this.kreis(0, 0, 20, '#fff'); c.beginPath(); c.arc(0, 0, 17, -TAU / 4, -TAU / 4 + TAU * (dr ? 1 - o.steht / (S.GEDULD + 1) : teil)); c.strokeStyle = farbe; c.lineWidth = 5; c.stroke(); this.wort(dr ? '!' : heiss ? String(o.rest) : '✋', 0, 1, dr ? 22 : 15, farbe); c.restore();
            }
        }

        // ---------- Werkzeug: freie Stücke hängen an der Wand, belegte liegen beim Gericht ----------
        werkzeug(w, x, y, g) {
            const c = this.c; c.save(); c.translate(x, y); c.scale(g, g); this.kreis(0, 0, 13, '#fff'); c.lineCap = 'round';
            if (w === 'Z') { this.linie([[-5, 8], [-1, -8], [0, -8]], '#475569', 2.6); this.linie([[5, 8], [1, -8]], '#475569', 2.6); this.kreis(0, -8, 2.6, '#dc2626'); }
            else { this.kreis(-2, 1, 7, '#1e293b'); this.kreis(-2, 1, 4.6, '#475569'); this.linie([[4, -3], [10, -9]], '#92400e', 3); }
            c.restore();
        }
        werkzeugwand(z) {
            if (!/[GR]/.test(z.level.mix)) return;
            const alle = z.kann.massnahme ? 2 : 1; let x = 635 - (z.theke ? 45 : 0);
            ['Z', 'P'].forEach(w => { for (let k = 0; k < alle; k++) { this.kreis(x, 184, 14, 'rgba(120,53,15,.25)'); if (k < z.werkzeug[w]) this.werkzeug(w, x, 184, 1); x -= 30; } });
        }
        // Warnblick (4.5): Wer wartet auf wen? Bogen vom Wartenden zum Besitzer, rot bei Verklemmung; gelb, wo ein Kreis droht
        warnblick(z) {
            const c = this.c, fest = S.verklemmt(z);
            z.plaetze.forEach((o, i) => {
                if (!o) return;
                if (S.blockiert(z, o) && (o.hat.length || o.begonnen || z.koch.some(q => q.wo === i))) { const w = S.fehlendes(z, o)[0]; z.plaetze.forEach((p, j) => { if (!p || j === i || !p.hat.includes(w)) return; const a = PX[i], b = PX[j], m = (a + b) / 2, rot = fest.includes(i) && fest.includes(j), y = 222 - (i < j ? 0 : 14); c.beginPath(); c.moveTo(a, y); c.quadraticCurveTo(m, y - 38, b, y); c.strokeStyle = rot ? '#dc2626' : '#f59e0b'; c.lineWidth = rot ? 5 : 3; c.setLineDash(rot ? [] : [7, 5]); c.stroke(); c.setLineDash([]); const s = Math.sign(b - a); c.beginPath(); c.moveTo(b, y); c.lineTo(b - s * 11, y - 11); c.lineTo(b - s * 2, y - 14); c.closePath(); c.fillStyle = rot ? '#dc2626' : '#f59e0b'; c.fill(); this.werkzeug(w, m, y - 19, .8); }); }
                if (!z.kann.knoten && !o.begonnen && /[GR]/.test(o.typ) && z.plaetze.some((p, j) => p && j !== i && p.typ !== o.typ && /[GR]/.test(p.typ) && p.hat.length === 1)) { this.kreis(PX[i] + 40, THEKE - 84, 13, '#fde047'); this.wort('⚠', PX[i] + 40, THEKE - 83, 15, '#92400e'); }
            });
        }
        // ---------- Ausgabetheke und Lea (4.4) ----------
        ausgabe(z) {
            const n = z.theke.plaetze, sp = n > 3 ? 2 : 1, x0 = 662 - (sp - 1) * 17, voll = z.theke.liste.length >= n;
            this.rr(x0 - 20, THEKE - 100, sp * 34 + 6, 100, 6, voll ? '#b91c1c' : '#a16207'); this.rr(x0 - 16, THEKE - 96, sp * 34 - 2, 92, 4, '#fef3c7');
            for (let i = 0; i < n; i++) { const x = x0 + 1 + (i % sp) * 34, y = THEKE - 22 - Math.floor(i / sp) * 30; this.rr(x - 15, y + 11, 30, 3, 1, '#a16207'); const v = z.theke.liste[i]; if (v) { this.c.beginPath(); this.c.ellipse(x, y + 8, 13, 4, 0, 0, TAU); this.c.fillStyle = '#fff'; this.c.fill(); this.kreis(x, y + 2, 7, { B: '#b45309', P: '#fcd34d', S: '#4ade80', G: '#7c2d12', R: '#d97706' }[v.typ]); } }
        }
        maleLea(z, dt) {
            const c = this.c, l = this.lea, t = this.zeit, k = z.lea.k; l.ziel = k ? 742 : z.theke.liste.length ? 715 : 730; l.x += Math.sign(l.ziel - l.x) * Math.min(Math.abs(l.ziel - l.x), 200 * dt);
            const schlaf = !k && !z.theke.liste.length, x = l.x, y = THEKE - (k ? Math.sin(t * 13) * 1.5 : 0);
            c.save(); c.translate(x, y);
            c.beginPath(); c.moveTo(-23, 4); c.quadraticCurveTo(-24, -42, -11, -48); c.lineTo(11, -48); c.quadraticCurveTo(24, -42, 23, 4); c.closePath(); c.fillStyle = '#0f766e'; c.fill(); this.rr(-13, -34, 26, 38, 5, '#fef3c7');
            const a = k ? Math.sin(t * 13) * 6 : 0; this.linie([[-19, -36], [-25, -16], [-9, -8]], '#0f766e', 9); this.linie([[19, -36], [26, -16], [16 + a, -9]], '#0f766e', 9); this.kreis(-9, -8, 5, HAUT[0]); this.kreis(16 + a, -9, 5, HAUT[0]);
            this.rr(-19, -86, 38, 46, 15, '#9a3412'); this.kreis(0, -66, 17, HAUT[0]); c.beginPath(); c.arc(0, -70, 17.5, Math.PI, 0); c.fillStyle = '#9a3412'; c.fill(); this.rr(-17, -80, 34, 6, 3, '#fde047');
            [-6, 6].forEach(q => schlaf ? this.linie([[q - 3, -65], [q + 3, -65]], '#1c1917', 2) : this.kreis(q, -65, 2.2, '#1c1917')); c.beginPath(); c.arc(0, -59, 4.5, .2, Math.PI - .2); c.strokeStyle = '#7c2d12'; c.lineWidth = 2; c.stroke();
            c.restore();
            if (schlaf) this.wort('💤', x + 20, y - 96 - Math.sin(t * 2) * 3, 17, '#334155'); else if (!k) this.wort(z.kann.wecker ? '🔔' : '…', x + 18, y - 96, 18, '#334155');
        }

        // ---------- Köche ----------
        kochSchritt(z, k, i, dt) {
            const b = this.koch[i]; if (!b) return;
            // an der Kasse: Sepp links, Max rechts vom Gerät (bei zwei Kassen jeder links von seiner); wer wartet, steht davor
            b.ziel = k.k ? KX[k.k.topf] + (k.k.drin ? (z.zweite || !i ? -50 : 50) : -108) : k.v ? 605 - i * 30 : k.wo !== null ? PX[k.wo] - 4 : b.ziel;
            const d = b.ziel - b.x, v = 620 * dt;
            b.geht = Math.abs(d) > 3; b.x += Math.abs(d) <= v ? d : Math.sign(d) * v; b.r = Math.sign(d) || b.r || 1;
        }
        maleKoch(z, i) {
            const c = this.c, b = this.koch[i], k = z.koch[i], t = this.zeit; if (!b) return;
            const arbeitet = !b.geht && k.wo !== null && z.plaetze[k.wo] && S.phase(z.plaetze[k.wo])[0] === 'A', zahlt = !b.geht && k.k && k.k.drin;
            const hopp = b.geht ? Math.abs(Math.sin(t * 16)) * 6 : arbeitet ? Math.sin(t * 14) * 1.6 : Math.sin(t * 2 + i) * 1, x = b.x, y = THEKE - hopp, f = KOCHFARBE[i];
            c.save(); c.translate(x, y); if (b.geht) c.rotate(b.r * .06);
            // Rumpf
            c.beginPath(); c.moveTo(-27, 4); c.quadraticCurveTo(-28, -46, -13, -52); c.lineTo(13, -52); c.quadraticCurveTo(28, -46, 27, 4); c.closePath(); c.fillStyle = '#fafaf9'; c.fill(); c.strokeStyle = '#d6d3d1'; c.lineWidth = 1.5; c.stroke();
            [-34, -22, -10].forEach(q => { this.kreis(-6, q, 2, '#78716c'); this.kreis(6, q, 2, '#78716c'); });
            c.beginPath(); c.moveTo(-15, -54); c.lineTo(15, -54); c.lineTo(4, -38); c.lineTo(-4, -38); c.closePath(); c.fillStyle = f; c.fill();
            // Arme
            const a = arbeitet || zahlt ? Math.sin(t * 13) * 8 : b.geht ? Math.sin(t * 16) * 12 : 0;
            this.linie([[-23, -38], [-30, -18], [-12 + a, -8]], '#fafaf9', 11); this.linie([[23, -38], [30, -18], [12 - a, -10 - Math.abs(a) * .5]], '#fafaf9', 11);
            this.kreis(-12 + a, -8, 6, i ? HAUT[1] : HAUT[0]); this.kreis(12 - a, -10 - Math.abs(a) * .5, 6, i ? HAUT[1] : HAUT[0]);
            // Kopf
            const haut = i ? HAUT[1] : HAUT[0]; this.kreis(0, -70, 19, haut); this.kreis(-19, -69, 4, haut); this.kreis(19, -69, 4, haut);
            c.beginPath(); c.arc(0, -73, 19.5, Math.PI, 0); c.fillStyle = i ? '#1c1917' : '#92400e'; c.fill();
            const blick = b.geht ? b.r * 3 : 0, zu = Math.sin(t * 1.3 + i * 2) > .985; [-7, 7].forEach(q => zu ? this.linie([[q + blick - 2, -69], [q + blick + 2, -69]], '#1c1917', 2) : this.kreis(q + blick, -69, 2.4, '#1c1917'));
            if (i === 0) { c.beginPath(); c.ellipse(blick - 5, -62, 6, 3, .2, 0, TAU); c.ellipse(blick + 5, -62, 6, 3, -.2, 0, TAU); c.fillStyle = '#92400e'; c.fill(); }
            c.beginPath(); c.arc(blick, -61, 5, .2, Math.PI - .2); c.strokeStyle = '#7c2d12'; c.lineWidth = 2; c.stroke();
            // Mütze
            this.rr(-17, -97, 34, 13, 3, '#fff', '#d6d3d1'); [[-12, -103, 11], [0, -109, 13], [12, -103, 11]].forEach(q => this.kreis(q[0], q[1], q[2], '#fff')); this.rr(-17, -89, 34, 5, 2, f);
            c.restore();
            // Name, Auswahl
            if (this.gewaehlt === i) { c.beginPath(); c.moveTo(x - 9, y - 142); c.lineTo(x + 9, y - 142); c.lineTo(x, y - 129); c.closePath(); c.fillStyle = f; c.fill(); }
        }
        sprechblase(z, i) {
            const k = z.koch[i], b = this.koch[i]; if (k.v && b) { const x = b.x; this.rr(x - 46, 214 - i * 30, 92, 25, 10, '#fff', '#b91c1c'); this.wort('Theke voll', x, 227 - i * 30, 13, '#991b1b'); } if (!k.k || !b) return;
            const v = k.k, t = !v.drin ? '🕐 wartet' : z.kann.scheduler ? ['① liest …', '② ' + v.alt + ' + ' + v.betrag, '③ schreibt ' + v.neu][v.schritt] : 'kassiert';
            if (!t) return;
            const c = this.c; c.font = '700 14px system-ui'; const w = c.measureText(t).width + 22, x = Math.min(W - w / 2 - 8, b.x + (z.koch.length > 1 ? (i ? 34 : -34) : 0)), y = 196 - i * 32;
            this.rr(x - w / 2, y - 14, w, 27, 11, '#fff', KOCHFARBE[i]); this.wort(t, x, y, 14, KOCHFARBE[i]);
        }

        // ---------- Kasse ----------
        kasse(z, t) {
            const c = this.c, x = this.kx(t), y = THEKE, zu = S.gesperrt(z) && z.halter[t] !== null;
            this.beutel[t] = Math.max(0, (this.beutel[t] || 0) - .03); const h = 1 + this.beutel[t] * .08;
            c.save(); c.translate(x, y); c.scale(h, h);
            this.rr(-36, -34, 72, 34, 6, '#475569'); this.rr(-30, -58, 60, 28, 5, '#1e293b'); this.rr(-26, -54, 52, 20, 3, '#052e16'); this.wort(z.kasse[t] + ' €', 0, -43.5, 14, '#4ade80');
            for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) this.rr(-27 + a * 14, -27 + b * 10, 10, 7, 2, b ? '#cbd5e1' : '#f1f5f9'); this.rr(-33, -5, 66, 5, 2, '#94a3b8');
            c.restore();
            if (z.theke) return;
            if (z.kann.schluessel) { const f = zu ? '#dc2626' : '#16a34a'; this.kreis(x + 34, y + 4, 15, '#fff'); c.beginPath(); c.arc(x + 34 + (zu ? 0 : 4), y, 5.5, Math.PI, 0); c.strokeStyle = f; c.lineWidth = 3; c.stroke(); this.rr(x + 26, y, 16, 12, 3, f); }
            else if (z.band) {                                                         // Absperrband
                [x - 50, x + 50].forEach(q => { this.rr(q - 3, y + 34, 6, 66, 3, '#78716c'); this.kreis(q, y + 34, 6, '#fde047'); });
                c.save(); c.beginPath(); c.rect(x - 50, y + 42, 100, 15); c.clip(); for (let k = -2; k < 12; k++) { c.beginPath(); c.moveTo(x - 60 + k * 14, y + 60); c.lineTo(x - 50 + k * 14, y + 60); c.lineTo(x - 40 + k * 14, y + 40); c.lineTo(x - 50 + k * 14, y + 40); c.closePath(); c.fillStyle = k % 2 ? '#fff' : '#dc2626'; c.fill(); } c.restore();
                if (z.halter[t] === 'zu') { const p = 1 + .07 * Math.sin(this.zeit * 8); c.save(); c.translate(x, y + 75); c.scale(p, p); this.rr(-52, -12, 104, 24, 10, '#dc2626'); this.wort('freigeben!', 0, 1, 14, '#fff'); c.restore(); }
            }
        }

        // ---------- Gäste ----------
        gast(m) {
            const c = this.c, t = this.zeit, s = m.gross, g = m.geht ? Math.sin(t * 13 + m.phase) : 0, x = m.x, y = BODEN + (m.nr % 3) * 4;
            c.save(); c.translate(x, y - (m.geht ? Math.abs(g) * 4 : 0)); c.scale(s, s);
            c.beginPath(); c.ellipse(0, 4, 24, 6, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,.18)'; c.fill();
            this.linie([[-7, -32], [-7 + g * 8, -2]], '#334155', 10); this.linie([[7, -32], [7 - g * 8, -2]], '#334155', 10);
            c.beginPath(); c.moveTo(-19, -28); c.quadraticCurveTo(-21, -66, -11, -70); c.lineTo(11, -70); c.quadraticCurveTo(21, -66, 19, -28); c.closePath(); c.fillStyle = m.hemd; c.fill();
            const arm = m.boese ? -30 : g * 8; this.linie([[-17, -60], [-25, -42 + (m.boese ? -24 : 0) + arm * .2]], m.hemd, 9); this.linie([[17, -60], [m.essen ? 21 : 25, m.essen ? -50 : -42 + (m.boese ? -24 : 0)]], m.hemd, 9);
            if (m.essen) { if (m.essen === 'B') { c.beginPath(); c.ellipse(26, -54, 10, 7, 0, Math.PI, 0); c.fillStyle = '#e7a04c'; c.fill(); this.rr(16, -54, 20, 4, 1, '#7c2d12'); this.rr(16, -50, 20, 4, 2, '#e7a04c'); } else if (m.essen === 'P') { this.rr(19, -60, 14, 16, 2, '#dc2626'); for (let k = 0; k < 4; k++) this.rr(20 + k * 3.4, -67, 2.6, 10, 1, '#fcd34d'); } else { c.beginPath(); c.arc(26, -54, 10, 0, Math.PI); c.fillStyle = '#e0f2fe'; c.fill(); this.kreis(22, -56, 4, '#22c55e'); this.kreis(29, -57, 4, '#ef4444'); } }
            if (m.lang) { this.rr(-17, -97, 34, 34, 12, m.haar); }
            this.kreis(0, -84, 16, m.haut); c.beginPath(); c.arc(0, -87, 16.5, Math.PI, 0); c.fillStyle = m.haar; c.fill();
            const mund = m.laune > .6 ? 5 : m.laune > .3 ? 0 : -5; [-5.5, 5.5].forEach(q => this.kreis(q, -84, 2, '#1c1917'));
            if (m.laune < .34) { this.linie([[-9, -90], [-3, -88]], '#1c1917', 2); this.linie([[9, -90], [3, -88]], '#1c1917', 2); }
            c.beginPath(); c.moveTo(-5, -76 - mund * .2); c.quadraticCurveTo(0, -76 + mund, 5, -76 - mund * .2); c.strokeStyle = '#7c2d12'; c.lineWidth = 2; c.stroke();
            c.restore();
            if (m.boese) this.wort('💢', x + 20, y - 112 * s, 22, '#dc2626');
            else if (!m.weg && !m.essen && m.platz !== undefined) {                     // Geduld als Balken
                const b = 46, by = y - 114 * s; this.rr(x - b / 2 - 2, by - 2, b + 4, 11, 5, '#fff'); this.rr(x - b / 2, by, Math.max(3, b * m.laune), 7, 3, m.laune > .6 ? '#16a34a' : m.laune > .3 ? '#f59e0b' : '#dc2626');
            }
        }

        effekte(dt) {
            const c = this.c;
            this.fx = this.fx.filter(e => {
                e.t += dt; if (e.t > e.d) return false;
                const a = 1 - e.t / e.d; e.x += (e.vx || 0) * dt; e.y += (e.vy || 0) * dt; c.save(); c.globalAlpha = Math.min(1, a * 1.6);
                if (e.art === 'text') this.wort(e.text, e.x, e.y - e.t * 26, 23, e.farbe, 'center', '#fff');
                else if (e.art === 'rauch') { c.globalAlpha = a * .5; this.kreis(e.x, e.y, e.r + e.t * 12, e.farbe); }
                else if (e.art === 'stern') this.kreis(e.x, e.y, 4 * a, e.farbe);
                else if (e.art === 'muenze') { e.vy -= 10 * dt; const fl = Math.sin(e.t * 22) * 7; this.linie([[e.x - 8, e.y], [e.x - 19, e.y - 6 - fl]], '#fff', 5); this.linie([[e.x + 8, e.y], [e.x + 19, e.y - 6 - fl]], '#fff', 5); this.kreis(e.x, e.y, 9, '#b45309'); this.kreis(e.x, e.y, 7.5, '#facc15'); this.wort('€', e.x, e.y + .5, 10, '#92400e'); }
                else if (e.art === 'konfetti') { c.translate(e.x, e.y); c.rotate(e.dreh + e.t * 4); c.fillStyle = e.farbe; c.fillRect(-4, -2.5, 8, 5); }
                c.restore(); return true;
            });
        }
    }
    StadtfestBild.W = W; StadtfestBild.H = H; StadtfestBild.PX = PX; StadtfestBild.KX = KX;
    window.StadtfestBild = StadtfestBild;
})();

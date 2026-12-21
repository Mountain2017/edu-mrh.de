/*
 * Puzzle-Formen: zerlegt ein Rechteck W × H in Teile (reine Geometrie, ohne Zeichnen,
 * deshalb auch in Node testbar).
 *
 *   PuzzleFormen.erzeuge({ form, ziel, W, H, seed })
 *     → { teile, kanten, groesse, W, H }
 *   teil  = { id, cx, cy, ringe: [{ kante, vor, nachbar }], nachbarn: [ids], rand, box }
 *   kante = { a, b, segs, p, q }   segs = Bézierstücke [c1x, c1y, c2x, c2y, x, y] von a nach b
 *
 * Zwei Nachbarn teilen sich immer dieselbe Kante (einer liest sie rückwärts), deshalb passen
 * sie lückenlos. Gleicher seed = gleicher Schnitt; das braucht der gespeicherte Spielstand.
 *
 * Neue Form: Eintrag in FORMEN. netz 'gitter' | 'waben' | 'scherben', stil 'nase' | 'welle' |
 * 'gerade', schritte = Zahl der Drehstellungen, falls Teile gedreht werden.
 */
(function (welt) {
    'use strict';

    const FORMEN = {
        klassisch: { name: 'Klassisch', info: 'Nasen und Buchten', netz: 'gitter', stil: 'nase', schritte: 4 },
        waben:     { name: 'Waben', info: 'Sechsecke mit Nasen', netz: 'waben', stil: 'nase', schritte: 6 },
        wellen:    { name: 'Wellen', info: 'geschwungene Kanten', netz: 'gitter', stil: 'welle', schritte: 4 },
        scherben:  { name: 'Scherben', info: 'jedes Teil anders', netz: 'scherben', stil: 'gerade', schritte: 8 }
    };

    function zufall(seed) {
        let a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    /* Spalten und Zeilen, sodass die Teile etwa so breit wie hoch sind */
    function raster(form, ziel, W, H) {
        const waben = FORMEN[form].netz === 'waben';
        const streck = waben ? Math.sqrt(3) / 2 : 1;      // Wabenreihen liegen enger
        const spalten = Math.max(2, Math.round(Math.sqrt(ziel * W / H * streck)));
        const zeilen = Math.max(2, Math.round(ziel / spalten));
        return { spalten, zeilen };
    }

    function anzahl(form, ziel, W, H) {
        if (FORMEN[form].netz === 'scherben') return ziel;
        const r = raster(form, ziel, W, H);
        return r.spalten * r.zeilen;
    }

    /* ---------- Kanten ---------- */

    function gerade(a, b) {
        return [[a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3,
            a[0] + (b[0] - a[0]) * 2 / 3, a[1] + (b[1] - a[1]) * 2 / 3, b[0], b[1]]];
    }

    function kurve(a, b, punkte) {
        const ux = b[0] - a[0], uy = b[1] - a[1];
        const segs = [];
        for (let i = 0; i < punkte.length; i += 3) {
            const s = [];
            for (let k = 0; k < 3; k++) {
                const [l, w] = punkte[i + k];
                s.push(a[0] + ux * l - uy * w, a[1] + uy * l + ux * w);
            }
            segs.push(s);
        }
        segs[segs.length - 1][4] = b[0];
        segs[segs.length - 1][5] = b[1];
        return segs;
    }

    function form(a, b, stil, rnd, ref) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const seite = rnd() < 0.5 ? -1 : 1;
        const r1 = rnd() - 0.5, r2 = rnd() - 0.5, r3 = rnd() - 0.5, r4 = rnd() - 0.5;
        if (stil === 'nase' && L > ref * 0.38) {
            const t = 0.108 * Math.min(1, ref / L) * (1 + r1 * 0.16);
            const m = 0.5 + r2 * 0.09, h = r3 * 0.03, s = r4 * 0.03;
            return kurve(a, b, [
                [0.2, r1 * 0.06], [m + s, -t + h], [m - t, t + h],
                [m - 2.1 * t - s, 3.1 * t + h], [m + 2.1 * t - s, 3.1 * t + h], [m + t, t + h],
                [m + s, -t + h], [0.8, r4 * 0.06], [1, 0]
            ].map(p => [p[0], p[1] * seite]));
        }
        if (stil === 'welle') {
            const h = seite * (0.24 + r1 * 0.08);
            return kurve(a, b, [[0.36, h], [0.64, -h], [1, 0]]);
        }
        return gerade(a, b);
    }

    function umgekehrt(a, segs) {
        const aus = [];
        for (let i = segs.length - 1; i >= 0; i--) {
            const s = segs[i], v = i ? segs[i - 1].slice(4) : a;
            aus.push([s[2], s[3], s[0], s[1], v[0], v[1]]);
        }
        return aus;
    }

    /* ---------- Netze ---------- */

    function gitter(o, rnd) {
        const { spalten, zeilen } = raster(o.form, o.ziel, o.W, o.H);
        const bw = o.W / spalten, bh = o.H / zeilen, ref = Math.min(bw, bh);
        const stil = FORMEN[o.form].stil;
        const kanten = [], teile = [];
        const ecke = [];
        for (let z = 0; z <= zeilen; z++) {
            ecke.push([]);
            for (let s = 0; s <= spalten; s++) {
                const jx = s && s < spalten ? (rnd() - 0.5) * 0.09 * bw : 0;
                const jy = z && z < zeilen ? (rnd() - 0.5) * 0.09 * bh : 0;
                ecke[z].push([s * bw + jx, z * bh + jy]);
            }
        }
        const id = (z, s) => (z < 0 || s < 0 || z >= zeilen || s >= spalten) ? -1 : z * spalten + s;
        const neu = (a, b, p, q) => {
            const k = { a, b, p, q, segs: p < 0 || q < 0 ? gerade(a, b) : form(a, b, stil, rnd, ref) };
            kanten.push(k);
            return k;
        };
        const waag = [], senk = [];
        for (let z = 0; z <= zeilen; z++) {
            waag.push([]);
            for (let s = 0; s < spalten; s++) waag[z].push(neu(ecke[z][s], ecke[z][s + 1], id(z, s), id(z - 1, s)));
        }
        for (let z = 0; z < zeilen; z++) {
            senk.push([]);
            for (let s = 0; s <= spalten; s++) senk[z].push(neu(ecke[z][s], ecke[z + 1][s], id(z, s - 1), id(z, s)));
        }
        for (let z = 0; z < zeilen; z++) {
            for (let s = 0; s < spalten; s++) {
                teile.push({
                    id: id(z, s), cx: (s + 0.5) * bw, cy: (z + 0.5) * bh,
                    ringe: [
                        { kante: waag[z][s], vor: true, nachbar: id(z - 1, s) },
                        { kante: senk[z][s + 1], vor: true, nachbar: id(z, s + 1) },
                        { kante: waag[z + 1][s], vor: false, nachbar: id(z + 1, s) },
                        { kante: senk[z][s], vor: false, nachbar: id(z, s - 1) }
                    ]
                });
            }
        }
        return { teile, kanten, groesse: ref };
    }

    /* Voronoi-Zelle: Rechteck nacheinander an den Mittelsenkrechten abschneiden */
    function zelle(punkte, i, W, H) {
        const p = punkte[i];
        let v = [{ x: 0, y: 0, n: -1 }, { x: W, y: 0, n: -1 }, { x: W, y: H, n: -1 }, { x: 0, y: H, n: -1 }];
        for (let j = 0; j < punkte.length; j++) {
            if (j === i) continue;
            const q = punkte[j];
            const nx = q[0] - p[0], ny = q[1] - p[1];
            const c = (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2;
            const f = e => e.x * nx + e.y * ny - c;
            const w = v.map(f);
            if (w.every(x => x <= 0)) continue;
            const neu = [];
            for (let k = 0; k < v.length; k++) {
                const A = v[k], B = v[(k + 1) % v.length], fa = w[k], fb = w[(k + 1) % v.length];
                const t = fa / (fa - fb);
                const S = { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
                if (fa <= 0) {
                    neu.push(A);
                    if (fb > 0) neu.push({ x: S.x, y: S.y, n: j });
                } else if (fb <= 0) {
                    neu.push({ x: S.x, y: S.y, n: A.n });
                }
            }
            v = neu;
        }
        return v.filter((A, k) => {
            const B = v[(k + 1) % v.length];
            return Math.hypot(A.x - B.x, A.y - B.y) > 1e-6;
        });
    }

    function schwerpunkt(v) {
        let f = 0, x = 0, y = 0;
        for (let k = 0; k < v.length; k++) {
            const A = v[k], B = v[(k + 1) % v.length], c = A.x * B.y - B.x * A.y;
            f += c; x += (A.x + B.x) * c; y += (A.y + B.y) * c;
        }
        return [x / (3 * f), y / (3 * f)];
    }

    function ausPunkten(punkte, o, rnd, ref) {
        const stil = FORMEN[o.form].stil;
        const kanten = [], karte = new Map();
        const teile = punkte.map((p, i) => {
            const v = zelle(punkte, i, o.W, o.H);
            const ringe = v.map((A, k) => {
                const B = v[(k + 1) % v.length], n = A.n;
                const a = [A.x, A.y], b = [B.x, B.y];
                const schluessel = n + ':' + i;
                if (n >= 0 && n < i && karte.has(schluessel)) {
                    return { kante: karte.get(schluessel), vor: false, nachbar: n };
                }
                const kante = { a, b, p: i, q: n, segs: n < 0 ? gerade(a, b) : form(a, b, stil, rnd, ref) };
                kanten.push(kante);
                if (n >= 0) karte.set(i + ':' + n, kante);
                return { kante, vor: true, nachbar: n };
            });
            const s = schwerpunkt(v);
            return { id: i, cx: s[0], cy: s[1], ringe };
        });
        return { teile, kanten, groesse: ref };
    }

    function waben(o, rnd) {
        const { spalten, zeilen } = raster(o.form, o.ziel, o.W, o.H);
        const dx = o.W / spalten, dy = o.H / zeilen, punkte = [];
        for (let z = 0; z < zeilen; z++) {
            for (let s = 0; s < spalten; s++) {
                punkte.push([(s + 0.5 + (z % 2 ? 0.25 : -0.25)) * dx, (z + 0.5) * dy]);
            }
        }
        const erg = ausPunkten(punkte, o, rnd, dx * 0.6);
        erg.groesse = Math.min(dx, dy);
        return erg;
    }

    function scherben(o, rnd) {
        const r = raster(o.form, o.ziel, o.W, o.H);
        let punkte = [];
        for (let i = 0; i < o.ziel; i++) {
            const s = i % r.spalten, z = Math.floor(i / r.spalten);
            const x = (s + 0.5 + (rnd() - 0.5) * 1.3) / r.spalten, y = (z + 0.5 + (rnd() - 0.5) * 1.3) / Math.ceil(o.ziel / r.spalten);
            punkte.push([Math.min(0.985, Math.max(0.015, x)) * o.W, Math.min(0.985, Math.max(0.015, y)) * o.H]);
        }
        // etwas glätten, damit keine winzigen Splitter entstehen
        for (let n = 0; n < 2; n++) {
            const alt = punkte;
            punkte = alt.map((p, i) => {
                const s = schwerpunkt(zelle(alt, i, o.W, o.H));
                return [p[0] + (s[0] - p[0]) * 0.75, p[1] + (s[1] - p[1]) * 0.75];
            });
        }
        return ausPunkten(punkte, o, rnd, Math.sqrt(o.W * o.H / o.ziel));
    }

    /* ---------- Zusammenbau ---------- */

    function umriss(teil) {
        const r0 = teil.ringe[0];
        const start = r0.vor ? r0.kante.a : r0.kante.b;
        const segs = [];
        teil.ringe.forEach(r => segs.push(...(r.vor ? r.kante.segs : umgekehrt(r.kante.a, r.kante.segs))));
        return { start, segs };
    }

    function erzeuge(o) {
        const rnd = zufall(o.seed);
        const netz = { gitter, waben, scherben }[FORMEN[o.form].netz];
        const erg = netz(o, rnd);
        erg.W = o.W;
        erg.H = o.H;
        erg.teile.forEach(t => {
            t.umriss = umriss(t);
            const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
            const nimm = (x, y) => {
                b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y);
                b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y);
            };
            let [vx, vy] = t.umriss.start;
            t.umriss.segs.forEach(s => {
                for (let k = 1; k <= 8; k++) {
                    const u = k / 8, w = 1 - u;
                    nimm(w * w * w * vx + 3 * w * w * u * s[0] + 3 * w * u * u * s[2] + u * u * u * s[4],
                        w * w * w * vy + 3 * w * w * u * s[1] + 3 * w * u * u * s[3] + u * u * u * s[5]);
                }
                vx = s[4]; vy = s[5];
            });
            t.box = b;
            t.rand = t.ringe.some(r => r.nachbar < 0);
            t.nachbarn = t.ringe.filter(r => r.nachbar >= 0 &&
                Math.hypot(r.kante.a[0] - r.kante.b[0], r.kante.a[1] - r.kante.b[1]) > erg.groesse * 0.12).map(r => r.nachbar);
        });
        return erg;
    }

    /* Pfad als Text (für SVG und Path2D) */
    function text(teil) {
        const n = x => x.toFixed(2);
        return 'M' + teil.umriss.start.map(n).join(' ') +
            teil.umriss.segs.map(s => 'C' + s.map(n).join(' ')).join('') + 'Z';
    }
    function kantenText(k) {
        const n = x => x.toFixed(2);
        return 'M' + k.a.map(n).join(' ') + k.segs.map(s => 'C' + s.map(n).join(' ')).join('');
    }

    const api = { FORMEN, zufall, raster, anzahl, erzeuge, text, kantenText };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else welt.PuzzleFormen = api;
})(this);

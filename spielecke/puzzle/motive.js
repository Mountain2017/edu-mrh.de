/*
 * Motive fürs Puzzle: vier selbst gezeichnete und eigene Dateien (Bild, GIF, Video).
 *
 * Ein Motiv hat { breite, hoehe, animiert, bild(), tick(ms), ende() }. bild() liefert etwas,
 * das drawImage versteht; tick() zeichnet das nächste Bild (nur bei animierten Motiven).
 * Eigene Dateien werden nur im Browser gelesen und nirgendwohin geschickt.
 */
(function () {
    'use strict';

    const B = 1440, H = 1080;
    const { zufall } = window.PuzzleFormen;
    const TAU = Math.PI * 2;

    function leinwand(b, h) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(b));
        c.height = Math.max(1, Math.round(h));
        return c;
    }
    function verlauf(c, x0, y0, x1, y1, farben) {
        const g = c.createLinearGradient(x0, y0, x1, y1);
        farben.forEach((f, i) => g.addColorStop(i / (farben.length - 1), f));
        return g;
    }
    function ellipse(c, x, y, a, b, w) {
        c.beginPath();
        c.ellipse(x, y, a, b, w || 0, 0, TAU);
    }

    /* ==================== Riff ==================== */

    function riff() {
        const r = zufall(11), grund = leinwand(B, H), g = grund.getContext('2d');
        g.fillStyle = verlauf(g, 0, 0, 0, H, ['#8fe3e0', '#35a9c9', '#17689f', '#0f3f78']);
        g.fillRect(0, 0, B, H);
        // Felsen im Hintergrund
        [['#1c79a8', 640, 190], ['#165f92', 760, 170], ['#114b7c', 850, 130]].forEach(([f, y, h], n) => {
            g.fillStyle = f;
            g.beginPath();
            g.moveTo(0, H);
            for (let x = 0; x <= B; x += 24) {
                g.lineTo(x, y - Math.abs(Math.sin(x / (170 - n * 22) + n * 2.1)) * h - Math.sin(x / 47 + n) * 16);
            }
            g.lineTo(B, H);
            g.fill();
        });
        // Sand
        g.fillStyle = verlauf(g, 0, 890, 0, H, ['#f1d9a2', '#cf9f66']);
        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= B; x += 20) g.lineTo(x, 925 + Math.sin(x / 190) * 26 + Math.sin(x / 61) * 7);
        g.lineTo(B, H);
        g.fill();
        g.strokeStyle = 'rgba(150,100,55,.35)';
        g.lineWidth = 3;
        for (let n = 0; n < 34; n++) {
            const x = r() * B, y = 965 + r() * 105, l = 40 + r() * 90;
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x + l / 2, y - 12, x + l, y);
            g.stroke();
        }
        // Korallen
        function ast(x, y, w, l, d, f) {
            if (d === 0) return;
            const x2 = x + Math.cos(w) * l, y2 = y + Math.sin(w) * l;
            g.strokeStyle = f;
            g.lineWidth = d * 6;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x2, y2);
            g.stroke();
            ast(x2, y2, w - 0.35 - r() * 0.3, l * 0.78, d - 1, f);
            ast(x2, y2, w + 0.35 + r() * 0.3, l * 0.78, d - 1, f);
        }
        ast(170, 985, -1.6, 92, 5, '#ff5d73');
        ast(455, 1010, -1.5, 66, 4, '#ffa23e');
        ast(1050, 990, -1.7, 80, 5, '#c06be0');
        ast(1310, 1010, -1.5, 96, 5, '#ff7fa5');
        // Hirnkorallen
        [[310, 1000, 88, '#7ac86c', '#4f9c4b'], [830, 1015, 104, '#f4c84a', '#cf9620'], [1190, 1040, 72, '#5bc7b6', '#2f9384']].forEach(([x, y, q, f, d]) => {
            g.fillStyle = f;
            g.beginPath();
            g.arc(x, y, q, Math.PI, 0);
            g.fill();
            g.strokeStyle = d;
            g.lineWidth = 6;
            for (let k = 1; k < 6; k++) {
                g.beginPath();
                for (let a = 0; a <= 40; a++) {
                    const w = Math.PI + Math.PI * a / 40, rr = q * k / 6 + Math.sin(a * 0.9 + k * 2) * 4;
                    g.lineTo(x + Math.cos(w) * rr, y + Math.sin(w) * rr);
                }
                g.stroke();
            }
        });
        // Seesterne, Muscheln
        [[620, 1035, 34, '#ff6a3d', 0.3], [1430 - 60, 1052, 24, '#ffd23f', 1], [70, 1050, 26, '#ff8fb3', 0.7]].forEach(([x, y, q, f, w]) => {
            g.fillStyle = f;
            g.beginPath();
            for (let k = 0; k < 10; k++) {
                const a = w + k * Math.PI / 5, rr = k % 2 ? q * 0.45 : q;
                g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
            }
            g.closePath();
            g.lineJoin = 'round';
            g.lineWidth = 10;
            g.strokeStyle = f;
            g.stroke();
            g.fill();
        });
        // Schatztruhe
        g.save();
        g.translate(960, 985);
        g.rotate(-0.08);
        g.fillStyle = '#7a4524';
        g.fillRect(-78, -40, 156, 78);
        g.fillStyle = '#8f5630';
        g.beginPath();
        g.ellipse(0, -72, 80, 42, 0.12, Math.PI, 0);
        g.fill();
        g.fillStyle = '#ffd34d';
        for (let k = 0; k < 16; k++) {
            ellipse(g, -64 + k * 8.5, -46 - (k % 3) * 8, 11, 9);
            g.fill();
        }
        g.fillStyle = '#d9a531';
        [-60, 44].forEach(x => g.fillRect(x, -40, 14, 78));
        g.fillRect(-12, -24, 24, 28);
        g.restore();

        const arten = [
            ['#ff8a1f', '#ffffff', 'band'], ['#ffd21f', '#1d3f8f', 'strich'], ['#3b6cf0', '#ffd84a', 'schwanz'],
            ['#ff4f6d', '#ffd3da', 'punkt'], ['#8a5cf0', '#ff9f4a', 'band'], ['#24b8a0', '#0d5c63', 'strich']
        ];
        const fische = [];
        for (let n = 0; n < 17; n++) {
            fische.push({ y: 170 + (n * 157) % 690, x: r() * 1900, v: (0.045 + r() * 0.05) * (n % 3 === 1 ? -1 : 1), g: 36 + r() * 42, a: arten[n % 6], p: r() * 6 });
        }
        const gras = [];
        for (let n = 0; n < 26; n++) gras.push({ x: [20, 540, 720, 1130, 1395][n % 5] + r() * 70 - 25, l: 130 + r() * 230, p: r() * 6, f: ['#2f9d57', '#57bf5c', '#1f7d5a'][n % 3] });
        const blasen = [];
        for (let n = 0; n < 30; n++) blasen.push({ x: [240, 960, 1240][n % 3] + r() * 90 - 45, o: r() * 1000, v: 0.05 + r() * 0.05, g: 4 + r() * 12 });

        function fisch(c, f, t) {
            const s = f.g, x = ((f.x + f.v * t) % 1900 + 1900) % 1900 - 230, y = f.y + Math.sin(t / 900 + f.p) * 14;
            c.save();
            c.translate(x, y);
            if (f.v < 0) c.scale(-1, 1);
            const w = Math.sin(t / 130 + f.p) * 0.28;
            const [haupt, neben, muster] = f.a;
            c.fillStyle = muster === 'schwanz' ? neben : haupt;
            c.beginPath();
            c.moveTo(-s * 0.8, 0);
            c.lineTo(-s * 1.55, -s * (0.55 + w));
            c.quadraticCurveTo(-s * 1.25, 0, -s * 1.55, s * (0.55 - w));
            c.closePath();
            c.fill();
            c.beginPath();
            c.moveTo(-s * 0.35, -s * 0.45);
            c.quadraticCurveTo(0, -s * 1.05, s * 0.45, -s * 0.42);
            c.fill();
            ellipse(c, 0, 0, s, s * 0.6);
            c.fillStyle = haupt;
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = neben;
            if (muster === 'band') { c.fillRect(s * 0.2, -s, s * 0.24, s * 2); c.fillRect(-s * 0.45, -s, s * 0.24, s * 2); }
            if (muster === 'strich') for (let k = -2; k < 3; k++) c.fillRect(-s, k * s * 0.25 - s * 0.05, s * 1.5, s * 0.1);
            if (muster === 'punkt') for (let k = 0; k < 9; k++) { ellipse(c, -s * 0.7 + (k % 5) * s * 0.3, (k % 3 - 1) * s * 0.3, s * 0.08, s * 0.08); c.fill(); }
            c.fillStyle = 'rgba(255,255,255,.22)';
            ellipse(c, 0, -s * 0.45, s, s * 0.35);
            c.fill();
            c.restore();
            c.fillStyle = '#fff';
            ellipse(c, s * 0.58, -s * 0.12, s * 0.17, s * 0.17);
            c.fill();
            c.fillStyle = '#10243a';
            ellipse(c, s * 0.62, -s * 0.12, s * 0.09, s * 0.09);
            c.fill();
            c.restore();
        }

        return (c, t) => {
            c.drawImage(grund, 0, 0);
            for (let n = 0; n < 7; n++) {
                const x = 60 + n * 220 + Math.sin(t / 2600 + n) * 50;
                c.fillStyle = verlauf(c, 0, 0, 0, 820, ['rgba(255,255,230,.26)', 'rgba(255,255,230,0)']);
                c.beginPath();
                c.moveTo(x, 0);
                c.lineTo(x + 70 + 20 * Math.sin(t / 1900 + n * 2), 0);
                c.lineTo(x + 10, 820);
                c.lineTo(x - 170, 820);
                c.fill();
            }
            gras.forEach(q => {
                c.strokeStyle = q.f;
                c.lineCap = 'round';
                c.lineWidth = 13;
                c.beginPath();
                c.moveTo(q.x, 1000);
                const s = Math.sin(t / 1100 + q.p) * 34;
                c.bezierCurveTo(q.x + 18, 1000 - q.l * 0.35, q.x - 24 + s * 0.5, 1000 - q.l * 0.7, q.x + s, 1000 - q.l);
                c.stroke();
            });
            // Qualle
            const qy = 330 + Math.sin(t / 2100) * 60, qx = 1190 + Math.sin(t / 3700) * 40, puls = 1 + Math.sin(t / 420) * 0.08;
            c.strokeStyle = 'rgba(255,205,240,.75)';
            c.lineWidth = 6;
            for (let k = -3; k < 4; k++) {
                c.beginPath();
                c.moveTo(qx + k * 20, qy);
                c.bezierCurveTo(qx + k * 24, qy + 70, qx + k * 14 + Math.sin(t / 500 + k) * 24, qy + 120, qx + k * 22 + Math.sin(t / 600 + k) * 20, qy + 200);
                c.stroke();
            }
            c.fillStyle = verlauf(c, 0, qy - 90, 0, qy + 20, ['#ffd1f1', '#e06bc1']);
            c.beginPath();
            c.ellipse(qx, qy, 86 * puls, 88 / puls, 0, Math.PI, 0);
            c.quadraticCurveTo(qx, qy + 26, qx - 86 * puls, qy);
            c.fill();
            fische.forEach(f => fisch(c, f, t));
            blasen.forEach(b => {
                const y = 980 - (b.o + b.v * t) % 1000;
                ellipse(c, b.x + Math.sin(t / 500 + b.o) * 12, y, b.g, b.g);
                c.fillStyle = 'rgba(255,255,255,.2)';
                c.fill();
                c.lineWidth = 2;
                c.strokeStyle = 'rgba(255,255,255,.75)';
                c.stroke();
            });
        };
    }

    /* ==================== Ballonfahrt ==================== */

    function ballons() {
        const r = zufall(5), grund = leinwand(B, H), g = grund.getContext('2d');
        g.fillStyle = verlauf(g, 0, 0, 0, 760, ['#3f7fd0', '#8fc3ea', '#ffe1b8', '#ffb98a']);
        g.fillRect(0, 0, B, H);
        const s = g.createRadialGradient(1130, 560, 20, 1130, 560, 420);
        s.addColorStop(0, '#fffbe0');
        s.addColorStop(0.16, '#ffeeb0');
        s.addColorStop(1, 'rgba(255,220,150,0)');
        g.fillStyle = s;
        g.fillRect(0, 0, B, H);
        // Berge
        [['#a99bc9', 640, 210, 7], ['#7f86bd', 700, 160, 9], ['#5b7aa6', 745, 100, 12]].forEach(([f, y, h, k], n) => {
            const q = zufall(20 + n), z = [];
            for (let i = 0; i <= k; i++) z.push([i * B / k + (q() - 0.5) * 60, y - (i % 2 ? h : h * 0.35) * (0.6 + q() * 0.6)]);
            g.fillStyle = f;
            g.beginPath();
            g.moveTo(-50, H);
            g.lineTo(-50, y);
            z.forEach(p => g.lineTo(p[0], p[1]));
            g.lineTo(B + 50, H);
            g.fill();
            if (n < 2) {
                g.fillStyle = 'rgba(255,255,255,.75)';
                z.forEach((p, i) => {
                    if (i % 2 === 0) return;
                    g.beginPath();
                    g.moveTo(p[0], p[1]);
                    g.lineTo(p[0] - 34, p[1] + 38);
                    g.lineTo(p[0] - 10, p[1] + 26);
                    g.lineTo(p[0] + 8, p[1] + 42);
                    g.lineTo(p[0] + 32, p[1] + 34);
                    g.fill();
                });
            }
        });
        // Felder
        const farben = ['#7fb24a', '#a7c957', '#e6c84f', '#5f9a4a', '#cf9d4d', '#93bf5a', '#d9d36a', '#4d8748'];
        for (let z = 0; z < 6; z++) {
            const y0 = 760 + z * z * 11 + z * 8, y1 = 760 + (z + 1) * (z + 1) * 11 + (z + 1) * 8;
            for (let i = -1; i < 9; i++) {
                const f = p => (i + p) * 190 - 100;
                const x = (u, y) => 720 + (f(u) - 720 + z * 40) * (0.75 + (y - 760) / 420);
                g.fillStyle = farben[Math.floor(r() * farben.length)];
                g.beginPath();
                g.moveTo(x(0, y0), y0 - 2);
                g.lineTo(x(1, y0) + 2, y0 - 2);
                g.lineTo(x(1, y1) + 2, y1 + 2);
                g.lineTo(x(0, y1), y1 + 2);
                g.fill();
                if (r() < 0.5) {
                    g.strokeStyle = 'rgba(60,80,20,.22)';
                    g.lineWidth = 2 + z;
                    for (let k = 1; k < 7; k++) {
                        g.beginPath();
                        g.moveTo(x(k / 7, y0), y0);
                        g.lineTo(x(k / 7, y1), y1);
                        g.stroke();
                    }
                }
            }
        }
        // Fluss
        g.strokeStyle = '#8fd0ea';
        g.lineCap = 'round';
        let p = [930, 762];
        for (let k = 0; k < 40; k++) {
            const y = 762 + k * 8.2, n = [860 + Math.sin(k / 6) * (30 + k * 5) - k * 6, y];
            g.lineWidth = 8 + k * 1.9;
            g.beginPath();
            g.moveTo(p[0], p[1]);
            g.lineTo(n[0], n[1]);
            g.stroke();
            p = n;
        }
        // Dorf
        [[300, 860, 1], [352, 872, 1.15], [250, 882, 1.1], [408, 862, 0.95], [318, 905, 1.3], [1180, 850, 0.9], [1235, 862, 1.05], [1150, 880, 1.1]].forEach(([x, y, m], n) => {
            const b = 40 * m, h = 28 * m;
            g.fillStyle = ['#fff4dc', '#ffe3bf', '#f7f0ea'][n % 3];
            g.fillRect(x, y - h, b, h);
            g.fillStyle = ['#c9482f', '#a63a2a', '#dd6a3f'][n % 3];
            g.beginPath();
            g.moveTo(x - 6 * m, y - h);
            g.lineTo(x + b / 2, y - h - 24 * m);
            g.lineTo(x + b + 6 * m, y - h);
            g.fill();
            g.fillStyle = '#4a5b78';
            g.fillRect(x + 7 * m, y - h * 0.7, 8 * m, 9 * m);
            g.fillRect(x + 24 * m, y - h * 0.7, 8 * m, 9 * m);
        });
        g.fillStyle = '#fff4dc';
        g.fillRect(380, 780, 24, 66);
        g.fillStyle = '#486a8c';
        g.beginPath();
        g.moveTo(374, 780);
        g.lineTo(392, 728);
        g.lineTo(410, 780);
        g.fill();
        // Bäume
        for (let n = 0; n < 90; n++) {
            const y = 800 + Math.pow(r(), 0.8) * 270, m = 0.5 + (y - 780) / 260, x = r() * B;
            g.fillStyle = ['#2f6b3a', '#3f8444', '#27583a', '#c7702d'][Math.floor(r() * 3.3)];
            ellipse(g, x, y, 15 * m, 19 * m);
            g.fill();
            g.fillStyle = 'rgba(255,240,170,.2)';
            ellipse(g, x + 4 * m, y - 6 * m, 7 * m, 9 * m);
            g.fill();
        }
        const muster = [
            ['#e63946', '#fff1d6'], ['#1d6fb8', '#ffd23f'], ['#7b2cbf', '#ff9e5e'], ['#f77f00', '#fcefb4'], ['#2a9d8f', '#f4f1de'],
            ['#ffcb1f', '#e4572e'], ['#ef476f', '#118ab2'], ['#3a5a40', '#f2c14e'], ['#ffffff', '#d62839'], ['#264653', '#e9c46a'], ['#ff7096', '#ffe5ec']
        ];
        const orte = [[260, 300, 1.55], [620, 190, 1], [905, 330, 1.25], [1230, 230, 1.45], [470, 480, 0.75], [1090, 545, 0.62], [760, 545, 0.55], [120, 590, 0.7], [1370, 520, 0.8], [1010, 120, 0.6], [420, 110, 0.55]];
        const wolken = [];
        for (let n = 0; n < 8; n++) wolken.push({ x: r() * 1900, y: 70 + r() * 480, m: 0.6 + r() * 0.9, v: 0.004 + r() * 0.007 });

        function ballon(c, x, y, m, [f1, f2], n, t) {
            c.save();
            c.translate(x, y);
            c.rotate(Math.sin(t / 2200 + n) * 0.035);
            c.scale(m, m);
            c.strokeStyle = '#5c4327';
            c.lineWidth = 2;
            [-1, -0.4, 0.4, 1].forEach(k => {
                c.beginPath();
                c.moveTo(k * 34, 98);
                c.lineTo(k * 16, 146);
                c.stroke();
            });
            const huelle = () => {
                c.beginPath();
                c.moveTo(-24, 112);
                c.bezierCurveTo(-52, 70, -104, 40, -104, -20);
                c.bezierCurveTo(-104, -82, -56, -118, 0, -118);
                c.bezierCurveTo(56, -118, 104, -82, 104, -20);
                c.bezierCurveTo(104, 40, 52, 70, 24, 112);
                c.closePath();
            };
            huelle();
            c.fillStyle = f1;
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = f2;
            if (n % 3 === 0) {
                [-0.72, 0, 0.72].forEach(k => { ellipse(c, k * 96, -10, 20 - Math.abs(k) * 6, 150); c.fill(); });
            } else if (n % 3 === 1) {
                c.beginPath();
                for (let k = 0; k <= 12; k++) c.lineTo(-110 + k * 220 / 12, (k % 2 ? -52 : -14));
                for (let k = 12; k >= 0; k--) c.lineTo(-110 + k * 220 / 12, (k % 2 ? -14 : 24));
                c.fill();
            } else {
                c.fillRect(-120, -70, 240, 26);
                c.fillRect(-120, -4, 240, 34);
            }
            c.fillStyle = verlauf(c, -104, 0, 104, 0, ['rgba(20,20,60,.28)', 'rgba(20,20,60,0)', 'rgba(255,240,200,.32)']);
            c.fillRect(-110, -120, 220, 240);
            c.restore();
            const glut = 0.5 + 0.5 * Math.sin(t / 700 + n * 1.7);
            c.fillStyle = 'rgba(255,190,60,' + (0.25 + glut * 0.6) + ')';
            ellipse(c, 0, 112, 9, 12);
            c.fill();
            c.fillStyle = '#9a6a35';
            c.fillRect(-18, 144, 36, 28);
            c.fillStyle = '#6f4a22';
            c.fillRect(-20, 142, 40, 7);
            c.restore();
        }
        return (c, t) => {
            c.drawImage(grund, 0, 0);
            c.fillStyle = 'rgba(255,250,240,.72)';
            wolken.forEach(w => {
                const x = (w.x + w.v * t) % 1900 - 230;
                [[0, 0, 70, 26], [46, -20, 44, 32], [-40, -12, 42, 24], [84, 4, 46, 18]].forEach(e => {
                    ellipse(c, x + e[0] * w.m, w.y + e[1] * w.m, e[2] * w.m, e[3] * w.m);
                    c.fill();
                });
            });
            orte.map((o, n) => [o, n]).sort((a, b) => a[0][2] - b[0][2]).forEach(([o, n]) => {
                ballon(c, o[0] + Math.sin(t / 5200 + n * 2) * 26, o[1] + Math.sin(t / 3100 + n * 1.3) * 22, o[2] * 0.86, muster[n], n, t);
            });
        };
    }

    /* ==================== Hafenstadt bei Nacht ==================== */

    function nacht() {
        const r = zufall(42), grund = leinwand(B, H), g = grund.getContext('2d');
        const see = 730;
        g.fillStyle = verlauf(g, 0, 0, 0, see, ['#0d1440', '#2b2467', '#80387f', '#f0715d']);
        g.fillRect(0, 0, B, see);
        for (let n = 0; n < 190; n++) {
            g.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * 0.7) + ')';
            const q = 0.8 + r() * 2;
            g.fillRect(r() * B, Math.pow(r(), 1.6) * 460, q, q);
        }
        g.fillStyle = 'rgba(255,240,200,.12)';
        [120, 92].forEach(q => { ellipse(g, 300, 210, q, q); g.fill(); });
        g.fillStyle = '#fff3cf';
        ellipse(g, 300, 210, 68, 68);
        g.fill();
        g.fillStyle = 'rgba(214,190,140,.55)';
        [[-22, -14, 15], [18, 12, 20], [-8, 30, 10], [26, -26, 9]].forEach(k => { ellipse(g, 300 + k[0], 210 + k[1], k[2], k[2]); g.fill(); });
        const fenster = [];
        [['#4a2f6e', 420, 70, 0.35], ['#33245a', 340, 90, 0.5], ['#1c1740', 230, 110, 0.62]].forEach(([f, hoch, breit, an], e) => {
            let x = -20;
            while (x < B) {
                const b = breit * (0.7 + r() * 0.8), h = hoch * (0.45 + r() * 0.75), y = see - h;
                g.fillStyle = f;
                g.fillRect(x, y, b, h);
                const art = Math.floor(r() * 4);
                if (art === 0) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + b / 2, y - 46); g.lineTo(x + b, y); g.fill(); }
                if (art === 1) { g.fillRect(x + b / 2 - 3, y - 58, 6, 60); fenster.push({ x: x + b / 2 - 5, y: y - 64, b: 10, h: 10, f: '#ff4d4d', blink: 1, p: r() * 6 }); }
                if (art === 2) { g.fillRect(x + b * 0.2, y - 22, b * 0.6, 24); }
                const s = 9 + e * 3, l = s + 8 + e * 2;
                for (let fy = y + 14; fy < see - 16; fy += l + 4) {
                    for (let fx = x + 9; fx < x + b - s; fx += l) {
                        if (r() > an) continue;
                        const farbe = ['#ffd98a', '#ffe9b8', '#ffb45e', '#a9e0ff', '#ff9bb0'][Math.floor(Math.pow(r(), 1.7) * 5)];
                        if (r() < 0.05) fenster.push({ x: fx, y: fy, b: s, h: s * 1.2, f: farbe, p: r() * 20 });
                        else { g.fillStyle = farbe; g.globalAlpha = 0.55 + r() * 0.45; g.fillRect(fx, fy, s, s * 1.2); g.globalAlpha = 1; }
                    }
                }
                x += b + (e === 2 ? 14 * r() : 0);
            }
        });
        // Riesenrad-Gestell und Brücke
        g.strokeStyle = '#141034';
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(1075, see); g.lineTo(1130, 505); g.lineTo(1185, see);
        g.stroke();
        const lampen = ['#ff5e7a', '#ffd84d', '#5fe0c4', '#6fa8ff', '#ff9a4d', '#c58bff'];
        const oben = leinwand(B, see), o = oben.getContext('2d');

        return (c, t) => {
            o.drawImage(grund, 0, 0);
            fenster.forEach(f => {
                const an = f.blink ? Math.sin(t / 420 + f.p) > 0 : Math.sin(t / 2600 + f.p) > -0.3;
                if (!an) return;
                o.fillStyle = f.f;
                o.fillRect(f.x, f.y, f.b, f.h);
            });
            // Riesenrad
            const w0 = t / 9000;
            o.save();
            o.translate(1130, 505);
            o.strokeStyle = '#e9d8ff';
            o.lineWidth = 5;
            [172, 150].forEach(q => { ellipse(o, 0, 0, q, q); o.stroke(); });
            for (let k = 0; k < 12; k++) {
                const w = w0 + k * TAU / 12, x = Math.cos(w) * 172, y = Math.sin(w) * 172;
                o.lineWidth = 3;
                o.beginPath(); o.moveTo(0, 0); o.lineTo(x, y); o.stroke();
                o.fillStyle = lampen[k % 6];
                o.beginPath();
                o.arc(x, y + 12, 17, 0, Math.PI);
                o.fill();
                o.fillRect(x - 19, y + 6, 38, 7);
                const v = w + TAU / 24, h = 0.5 + 0.5 * Math.sin(t / 260 + k);
                o.globalAlpha = 0.4 + 0.6 * h;
                ellipse(o, Math.cos(v) * 161, Math.sin(v) * 161, 7, 7);
                o.fill();
                o.globalAlpha = 1;
            }
            o.fillStyle = '#ffd84d';
            ellipse(o, 0, 0, 15, 15);
            o.fill();
            o.restore();
            // Bahn auf dem Damm
            o.fillStyle = '#100d2c';
            o.fillRect(0, see - 34, B, 34);
            const bx = (t * 0.09) % 2400 - 620;
            for (let k = 0; k < 4; k++) {
                o.fillStyle = k === 3 ? '#ffb020' : '#ff7a3d';
                o.beginPath();
                o.roundRect(bx + k * 128, see - 72, 122, 42, k === 3 ? [6, 24, 6, 6] : 6);
                o.fill();
                o.fillStyle = '#fff2c4';
                for (let f = 0; f < 4; f++) o.fillRect(bx + k * 128 + 11 + f * 27, see - 63, 19, 15);
            }
            // Feuerwerk
            for (let k = 0; k < 3; k++) {
                const T = 4200, u = ((t + k * 1400) % T) / T, n = Math.floor((t + k * 1400) / T) + k * 7;
                const q = zufall(n * 31 + 5), x = 520 + q() * 420, y = 110 + q() * 190, f = lampen[Math.floor(q() * 6)];
                const e = 1 - Math.pow(1 - u, 3);
                o.globalAlpha = Math.max(0, 1 - u * 1.15);
                o.strokeStyle = o.fillStyle = f;
                for (let a = 0; a < 22; a++) {
                    const w = a * TAU / 22, l = 118 * e * (a % 2 ? 1 : 0.7);
                    o.lineWidth = 3;
                    o.beginPath();
                    o.moveTo(x + Math.cos(w) * l * 0.72, y + Math.sin(w) * l * 0.72 + u * u * 30);
                    o.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l + u * u * 40);
                    o.stroke();
                    ellipse(o, x + Math.cos(w) * l, y + Math.sin(w) * l + u * u * 40, 4, 4);
                    o.fill();
                }
                o.globalAlpha = 1;
            }
            c.drawImage(oben, 0, 0);
            // Spiegelung in Streifen
            const tief = H - see;
            for (let y = 0; y < tief; y += 6) {
                const v = Math.sin(y / 13 + t / 420) * (2 + y / 26);
                c.drawImage(oben, 0, Math.max(0, see - 2 - y * 1.55), B, 6, v, see + y, B, 7);
            }
            c.fillStyle = verlauf(c, 0, see, 0, H, ['rgba(20,16,60,.35)', 'rgba(10,12,50,.8)']);
            c.fillRect(0, see, B, tief);
            // Boote
            [[330, 860, 1.2, '#f4f1ff', '#ff5e7a'], [890, 940, 1.6, '#ffd84d', '#f4f1ff'], [620, 800, 0.8, '#5fe0c4', '#fff']].forEach(([x, y, m, f, s], n) => {
                c.save();
                c.translate(x + Math.sin(t / 5000 + n) * 60, y + Math.sin(t / 900 + n) * 5);
                c.rotate(Math.sin(t / 1100 + n) * 0.03);
                c.scale(m, m);
                c.fillStyle = s;
                c.beginPath(); c.moveTo(4, -14); c.lineTo(4, -108); c.quadraticCurveTo(58, -58, 52, -14); c.fill();
                c.fillStyle = f;
                c.beginPath(); c.moveTo(-4, -14); c.lineTo(-4, -90); c.quadraticCurveTo(-36, -46, -40, -14); c.fill();
                c.fillStyle = '#2a1a3f';
                c.beginPath(); c.moveTo(-62, -8); c.lineTo(66, -8); c.quadraticCurveTo(52, 22, 30, 22); c.lineTo(-38, 22); c.fill();
                c.fillStyle = '#ffd98a';
                ellipse(c, 0, 6, 5, 5); c.fill();
                c.restore();
            });
        };
    }

    /* ==================== Fliesen (still, knifflig) ==================== */

    function fliesen() {
        return c => {
            const r = zufall(77), s = 120;
            const f = (x, y, h) => 'hsl(' + ((x / B) * 230 + (y / H) * 110 + 175) % 360 + ' ' + (58 + 14 * Math.sin(y / 170)) + '% ' + h + '%)';
            for (let z = 0; z < H / s; z++) {
                for (let k = 0; k < B / s; k++) {
                    const x = k * s, y = z * s;
                    c.save();
                    c.beginPath();
                    c.rect(x, y, s, s);
                    c.clip();
                    c.fillStyle = f(x, y, (k + z) % 2 ? 30 : 38);
                    c.fillRect(x, y, s, s);
                    c.translate(x + s / 2, y + s / 2);
                    c.rotate(Math.floor(r() * 4) * Math.PI / 2);
                    [[0.86, 74], [0.62, 46], [0.4, 88], [0.18, 56]].forEach(([q, h]) => {
                        c.fillStyle = f(x + q * 70, y, h);
                        c.beginPath();
                        c.moveTo(-s / 2, -s / 2);
                        c.arc(-s / 2, -s / 2, s * q, 0, Math.PI / 2);
                        c.fill();
                    });
                    c.fillStyle = f(x, y + 60, 80);
                    c.beginPath();
                    c.moveTo(s / 2, s / 2);
                    c.arc(s / 2, s / 2, s * 0.36, Math.PI, Math.PI * 1.5);
                    c.fill();
                    c.restore();
                }
            }
        };
    }

    const EINGEBAUT = {
        riff: { name: 'Riff', bewegt: true, bau: riff },
        ballons: { name: 'Ballonfahrt', bewegt: true, bau: ballons },
        nacht: { name: 'Hafennacht', bewegt: true, bau: nacht },
        fliesen: { name: 'Fliesen', bewegt: false, bau: fliesen }
    };

    function eingebaut(id) {
        const e = EINGEBAUT[id], c = leinwand(B, H), ctx = c.getContext('2d'), male = e.bau();
        male(ctx, 4000);
        return {
            name: e.name, breite: B, hoehe: H, animiert: e.bewegt,
            bild: () => c,
            tick: t => { if (e.bewegt) male(ctx, 4000 + t); },
            ende: () => { }
        };
    }

    /* ==================== Eigene Dateien ==================== */

    function ladeBild(url) {
        return new Promise((ok, fehler) => {
            const b = new Image();
            b.onload = () => ok(b);
            b.onerror = () => fehler(new Error('Dieses Bild kann der Browser nicht öffnen. Mit JPG, PNG oder WebP klappt es.'));
            b.src = url;
        });
    }

    async function einzelbilder(datei) {
        if (!('ImageDecoder' in window) || !/gif|webp|apng|png|avif/.test(datei.type)) return null;
        try {
            const dec = new ImageDecoder({ data: await datei.arrayBuffer(), type: datei.type });
            await dec.tracks.ready;
            await dec.completed;
            const n = Math.min(160, dec.tracks.selectedTrack.frameCount);
            if (n < 2) { dec.close(); return null; }
            const bilder = [];
            let zeit = 0;
            for (let i = 0; i < n; i++) {
                const { image } = await dec.decode({ frameIndex: i });
                const m = Math.min(1, 900 / Math.max(image.displayWidth, image.displayHeight));
                const c = leinwand(image.displayWidth * m, image.displayHeight * m);
                c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
                zeit += Math.max(20, (image.duration || 100000) / 1000);
                bilder.push({ c, bis: zeit });
                image.close();
            }
            dec.close();
            return { bilder, dauer: zeit };
        } catch (e) {
            return null;   // dann eben als Standbild
        }
    }

    async function ausDatei(datei) {
        const name = (datei.name || 'Eigenes Motiv').replace(/\.[^.]+$/, '');
        if (/^video\//.test(datei.type)) {
            const url = URL.createObjectURL(datei), v = document.createElement('video');
            v.muted = v.loop = v.playsInline = true;
            v.setAttribute('playsinline', '');
            v.preload = 'auto';
            await new Promise((ok, fehler) => {
                v.onloadeddata = ok;
                v.onerror = () => fehler(new Error('Dieses Video kann der Browser nicht abspielen. Mit MP4 (H.264) klappt es fast immer.'));
                v.src = url;
            });
            v.play().catch(() => { });
            return {
                name, breite: v.videoWidth, hoehe: v.videoHeight, animiert: true, datei, bild: () => v,
                tick: () => { if (v.paused) v.play().catch(() => { }); },
                halt: () => v.pause(),
                ende: () => { v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
            };
        }
        if (datei.type && !/^image\//.test(datei.type)) throw new Error('Das ist weder ein Bild noch ein Video.');
        const film = await einzelbilder(datei);
        if (film) {
            let jetzt = film.bilder[0].c;
            return {
                name, breite: jetzt.width, hoehe: jetzt.height, animiert: true, datei, bild: () => jetzt,
                tick: t => { const z = t % film.dauer; jetzt = film.bilder.find(b => z < b.bis).c; },
                ende: () => { film.bilder.length = 0; }
            };
        }
        const url = URL.createObjectURL(datei);
        try {
            const b = await ladeBild(url), bb = b.naturalWidth || 1200, bh = b.naturalHeight || 900;
            const m = Math.min(1, 2600 / Math.max(bb, bh)), c = leinwand(bb * m, bh * m), g = c.getContext('2d');
            g.fillStyle = '#fff';               // durchsichtige Stellen werden weiß
            g.fillRect(0, 0, c.width, c.height);
            g.imageSmoothingQuality = 'high';
            g.drawImage(b, 0, 0, c.width, c.height);
            return { name, breite: c.width, hoehe: c.height, animiert: false, datei, bild: () => c, tick: () => { }, ende: () => { } };
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    window.PuzzleMotive = { EINGEBAUT, eingebaut, ausDatei, leinwand };
})();

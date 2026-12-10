/*
 * The Wooden O – Figuren und Orte zu Akt 2
 *   pest: leere Straße im Pestjahr · druckerei: Richard Fields Werkstatt · galerie: beim Earl of Southampton
 *   leinwand: Porträt auf der Staffelei; b.gesicht = { haar, haut, brauen, augen, wangen, mund, atem, traenen, wolke }, je 'p' (Petrarca, wörtlich) | 'e' (echt)
 */
(function () {
    'use strict';
    const WO = window.WO, TAU = Math.PI * 2, H = 540, { pfad, oval, kasten, strich, himmel, wolke, haus, boden, kerze, bretter, zufall, TINTE, RAND } = WO.malen, RUHIG = WO.RUHIG;
    Object.assign(WO.LEUTE, {
        field: { haut: 1, haar: '#6d4020', stil: 'kurz', bart: 'spitz', wams: '#54708a', aermel: '#efe6d2', hose: '#34495c', strumpf: '#8a8f86', kragen: 'offen', schuerze: '#3a3a3e' },
        earl: { haut: 5, haar: '#a4622a', stil: 'lang', bart: '', wams: '#efe6d2', aermel: '#f7efdd', hose: '#7a458c', strumpf: '#f3ead6', kragen: 'rad', umhang: '#7a458c', ring: true },
        emilia: { haut: 2, haar: '#1f1713', stil: 'locken', bart: '', wams: '#8c2f2b', aermel: '#a6443f', rock: '#6b1f1c', kragen: 'krause' },
        searcher: { haut: 1, haar: '#a9a197', stil: 'haube', bart: '', wams: '#4a4a48', aermel: '#5c5c59', rock: '#3a3a38', kragen: 'weich', stab: true, gross: .92 },
        clerk: { haut: 5, haar: '#6d4020', stil: 'kurz', bart: '', wams: '#2b2b2f', aermel: '#3c3c42', hose: '#2b2b2f', strumpf: '#55555c', kragen: 'fein', hut: 'flach', hutfarbe: '#1c1c20', brille: true, gross: .95 }
    });
    Object.assign(WO.NAMEN = WO.NAMEN || {}, { field: 'Richard Field, printer', earl: 'The Earl of Southampton', emilia: 'Emilia Lanier', searcher: 'A searcher of the dead', clerk: 'The coroner’s clerk' });

    const kreuz = (c, x, y, s) => { strich(c, [[x - 11 * s, y - 15 * s], [x + 11 * s, y + 15 * s]], '#b5232b', 7 * s); strich(c, [[x + 11 * s, y - 15 * s], [x - 11 * s, y + 15 * s]], '#b5232b', 7 * s); };
    const rauch = (c, x, y, t) => { for (let i = 0; i < 5; i++) { const u = RUHIG ? i / 5 : (t * .16 + i / 5) % 1; c.globalAlpha = .5 * (1 - u); oval(c, x + Math.sin(u * 7 + i) * 16, y - u * 170, 12 + u * 34, 10 + u * 26, '#8c8a86', 0); } c.globalAlpha = 1; };

    WO.ORTE.pest = {
        breit: 2200, boden: 500,
        ebenen: [
            { p: .15, male(c) { himmel(c, 2200, '#8f9690', '#d8d2bd'); for (let i = 0; i < 7; i++) wolke(c, 160 + i * 330, 80 + (i * 43) % 80, 1 + (i % 3) * .15, '#b9b9af'); } },
            { p: .5, male(c) { const r = zufall(51); for (let x = -20; x < 2200; x += 78 + r() * 28) haus(c, x, 430, 64 + r() * 14, 80 + r() * 60, { f: '#a99d85', st: 2, dach: '#6b5a52', steil: .7 }); kasten(c, 1020, 160, 60, 270, '#a69c88'); pfad(c, [[1012, 162], [1050, 70], [1088, 162]], '#6b5a52'); } },
            { p: 1, male(c) {
                haus(c, 60, 458, 190, 240, { f: '#cfc0a0', s: 3 }); haus(c, 280, 458, 200, 270, { f: '#d6c6a4', s: 6 }); haus(c, 520, 458, 210, 240, { f: '#cbbb99', s: 9 }); haus(c, 900, 458, 190, 260, { f: '#d6c6a4', s: 2 }); haus(c, 1120, 458, 200, 230, { f: '#c8b894', s: 12 }); haus(c, 1440, 458, 210, 270, { f: '#cfc0a0', s: 5 });
                haus(c, 1780, 458, 250, 250, { f: '#dcc9a3', s: 8, laden: '#54708a' }); WO.malen.schild(c, 1905, 268, 176, 36, 'R. FIELD · PRINTER', '#f7efdd', 16);
                [[380, 1], [1015, 1], [1545, 1]].forEach(q => { kasten(c, q[0] - 22, 366, 44, 92, '#4b2b18', 2.4); kreuz(c, q[0], 400, 1); [[-14, -10], [14, 12]].forEach(k => strich(c, [[q[0] - 30, 428 + k[0] * .4], [q[0] + 30, 428 + k[1] * .4]], '#94602f', 7)); });
                boden(c, 2200, 458, '#a49678', '#766747', 11); [[820, 0], [1360, 0]].forEach(([x]) => { pfad(c, [[x - 26, 492], [x - 32, 452], [x + 32, 452], [x + 26, 492]], '#5c5c59'); for (let i = 0; i < 5; i++) strich(c, [[x - 24 + i * 12, 452], [x - 16 + i * 9, 432]], i % 2 ? '#e8674a' : '#f4a259', 5); });
                for (let i = 0; i < 40; i++) { const x = 60 + (i * 271) % 2080; strich(c, [[x, 470 + (i * 13) % 60], [x + 5, 462 + (i * 13) % 60]], '#7f8f55', 3); } } }
        ],
        live(c, t) { rauch(c, 820, 430, t); rauch(c, 1360, 430, t + 3); }
    };

    WO.ORTE.druckerei = {
        breit: 1800, boden: 505,
        ebenen: [{ p: 1, male(c) {
            bretter(c, 1800, 0, 456, '#9a7a56', 70); kasten(c, 0, 60, 1800, 18, '#5b3a22'); [[180, 0], [1500, 0]].forEach(([x]) => { kasten(c, x, 130, 150, 170, '#e9dcc0'); strich(c, [[x + 75, 130], [x + 75, 300]], '#5b3a22', 6); strich(c, [[x, 215], [x + 150, 215]], '#5b3a22', 6); });
            strich(c, [[400, 120], [700, 134, 1000, 120], [1250, 108, 1460, 122]], '#4b2b18', 3); for (let i = 0; i < 13; i++) { const x = 418 + i * 80; kasten(c, x, 122, 58, 76, RAND, 2); for (let k = 0; k < 6; k++) strich(c, [[x + 8, 136 + k * 10], [x + 50 - (i * k * 7) % 14, 136 + k * 10]], 'rgba(43,26,16,.55)', 1.8); }
            boden(c, 1800, 456, '#8d683f', '#5f4325', 6);
            // Presse
            [1100, 1300].forEach(x => kasten(c, x, 214, 26, 272, '#6b4226', 3)); kasten(c, 1082, 200, 262, 28, '#5b3a22', 3, 4); kasten(c, 1126, 276, 174, 20, '#7a4a28', 2.6); kasten(c, 1200, 228, 26, 74, '#9aa3a8', 2.6); kasten(c, 1150, 300, 126, 16, '#3f2818', 2.6); kasten(c, 1060, 388, 300, 20, '#8a5a33', 3); kasten(c, 1140, 372, 140, 16, RAND, 2.2); strich(c, [[1214, 262], [1390, 250]], TINTE, 9); strich(c, [[1214, 262], [1390, 250]], '#94602f', 5);
            // Setzkasten
            pfad(c, [[430, 360], [640, 360], [660, 420], [410, 420]], '#8a5a33', 3); for (let i = 1; i < 8; i++) strich(c, [[430 + i * 26, 361], [410 + i * 31, 419]], TINTE, 1.8); strich(c, [[420, 390], [650, 390]], TINTE, 1.8); [440, 620].forEach(x => kasten(c, x, 420, 14, 76, '#5b3a22', 2.4)); } }]
    };

    WO.ORTE.galerie = {
        breit: 2000, boden: 508,
        ebenen: [{ p: 1, male(c) {
            c.fillStyle = '#5a3550'; c.fillRect(0, 0, 2000, 330); for (let x = 20; x < 2000; x += 64) for (let y = 30; y < 320; y += 64) { c.globalAlpha = .25; pfad(c, [[x, y - 14], [x + 10, y], [x, y + 14], [x - 10, y]], '#d9a441', 0); c.globalAlpha = 1; }
            kasten(c, 0, 320, 2000, 140, '#4a2d1a'); for (let x = 0; x < 2000; x += 92) kasten(c, x + 8, 336, 76, 108, '#5b3a22', 2); kasten(c, 0, 0, 2000, 26, '#d9b384', 3);
            [[420, 92, 170, 190, '#23395d'], [1300, 92, 170, 190, '#35524a']].forEach(q => { kasten(c, q[0], q[1], q[2], q[3], '#b98b2f', 3.4); kasten(c, q[0] + 14, q[1] + 14, q[2] - 28, q[3] - 28, q[4], 2.4); const x = q[0] + q[2] / 2; pfad(c, [[x - 50, q[1] + 176], [x - 46, q[1] + 126, x, q[1] + 122], [x + 46, q[1] + 126, x + 50, q[1] + 176]], '#1f1c24', 2); oval(c, x, q[1] + 112, 38, 10, RAND, 2); oval(c, x, q[1] + 80, 20, 25, '#f3cfae', 2); pfad(c, [[x - 22, q[1] + 76], [x - 20, q[1] + 46, x, q[1] + 48], [x + 20, q[1] + 46, x + 22, q[1] + 76], [x, q[1] + 58, x - 22, q[1] + 76]], '#6d4020', 2); [-8, 8].forEach(s => oval(c, x + s, q[1] + 80, 2.4, 2.4, TINTE, 0)); });
            [[780, 0], [1060, 0]].forEach(([x]) => { pfad(c, [[x, 300], [x, 110], [x + 70, 58, x + 140, 110], [x + 140, 300]], '#cfe2e6', 3.4); strich(c, [[x + 70, 80], [x + 70, 300]], '#4a2d1a', 6); [160, 220].forEach(y => strich(c, [[x, y], [x + 140, y]], '#4a2d1a', 5)); pfad(c, [[x - 24, 56], [x + 14, 56], [x + 8, 200, x - 18, 310], [x - 30, 310]], '#9b2226', 2.6); pfad(c, [[x + 164, 56], [x + 126, 56], [x + 132, 200, x + 158, 310], [x + 170, 310]], '#9b2226', 2.6); });
            for (let i = 0; i < 26; i++) for (let k = 0; k < 2; k++) pfad(c, [[i * 80 - k * 10, 460 + k * 34], [i * 80 + 80 - k * 10, 460 + k * 34], [i * 80 + 70 - k * 10, 494 + k * 50], [i * 80 - 10 - k * 10, 494 + k * 50]], (i + k) % 2 ? '#d8c7a6' : '#7d6a58', 1.4);
            kasten(c, 560, 416, 110, 12, '#7a4a28', 2.6, 3); [572, 646].forEach(x => kasten(c, x, 428, 12, 62, '#6b4226', 2)); oval(c, 615, 396, 20, 20, '#d9a441', 2.6); kasten(c, 606, 360, 18, 22, '#d9a441', 2.4); } }]
    };

    // ------------------------------------------------ Das Porträt
    const G = {
        wolke: { p(c) { wolke(c, 900, 520, 2.6, '#fffaf0'); for (let i = 0; i < 18; i++) { const w = Math.PI + i / 17 * Math.PI; strich(c, [[900 + Math.cos(w) * 196, 262 + Math.sin(w) * 196], [900 + Math.cos(w) * 226, 262 + Math.sin(w) * 226]], '#d9a441', 6); } }, e(c) { strich(c, [[720, 506], [1080, 506]], '#7a5c38', 6); } },
        haarH: { p(c) { for (let i = 0; i < 26; i++) { const w = -Math.PI * 1.12 + i / 25 * Math.PI * 1.24, x = 900 + Math.cos(w) * 108, y = 240 + Math.sin(w) * 128; let p = [[x, y]]; for (let k = 1; k < 8; k++) { const r = 1 + k * .11; p.push([900 + Math.cos(w + (k % 2 ? .07 : -.07)) * 108 * r, 240 + Math.sin(w + (k % 2 ? .07 : -.07)) * 128 * r + k * k * .9]); } strich(c, p, TINTE, 8); strich(c, p, '#f0bd3f', 5); } },
            e(c) { pfad(c, [[790, 260], [760, 110, 900, 96], [1040, 110, 1010, 260], [1046, 380, 1020, 430], [980, 440], [820, 440], [780, 430], [754, 380, 790, 260]], '#1f1713', 3); for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, y = 150 + i * 13, x = 900 + s * (100 + Math.sin(i) * 12 + (i > 4 ? 14 : 0)); strich(c, [[x, y], [x + s * 16, y - 8, x + s * 15, y + 6], [x + s * 10, y + 18, x - s * 2, y + 12]], '#1f1713', 5); } } },
        haut: { p(c) { kopfform(c, '#fbfdff'); for (let i = 0; i < 20; i++) oval(c, 812 + (i * 97) % 176, 150 + (i * 61) % 200, 4, 4, '#cfe0ea', 0); pfad(c, [[820, 352], [836, 384], [850, 360], [868, 396], [886, 364], [906, 398], [924, 362], [944, 390], [960, 358], [976, 378], [982, 346], [900, 372, 820, 352]], '#e3f0f7', 2); }, e(c) { kopfform(c, '#c99468'); } },
        wangen: { p(c) { [-58, 58].forEach(s => { for (let k = 0; k < 6; k++) { const w = k / 6 * TAU; oval(c, 900 + s + Math.cos(w) * 15, 290 + Math.sin(w) * 15, 14, 14, '#d3233a', 2); } oval(c, 900 + s, 290, 10, 10, '#f28a96', 2); strich(c, [[900 + s, 314], [900 + s * 1.2, 340]], '#4c6e35', 5); }); }, e(c) { c.globalAlpha = .35; [-54, 54].forEach(s => oval(c, 900 + s, 290, 20, 13, '#a8452f', 0)); c.globalAlpha = 1; } },
        augen: { p(c, t) { [-42, 42].forEach(s => { const p = []; for (let k = 0; k < 10; k++) { const r = (k % 2 ? 13 : 31) * (RUHIG ? 1 : 1 + .06 * Math.sin(t * 4)), w = k / 10 * TAU - TAU / 4; p.push([900 + s + Math.cos(w) * r, 238 + Math.sin(w) * r]); } pfad(c, p, '#ffe27a', 3); }); }, e(c) { [-40, 40].forEach(s => { oval(c, 900 + s, 238, 21, 14, '#fffaf0', 2.6); oval(c, 901 + s, 239, 9, 10, '#3b2417', 0); oval(c, 904 + s, 235, 3, 3, '#fff', 0); strich(c, [[900 + s - 21, 234], [900 + s, 216, 900 + s + 21, 234]], TINTE, 3); }); } },
        brauen: { p(c) { [-1, 1].forEach(s => { c.save(); c.translate(900 + s * 44, 188); c.rotate(s * .12); kasten(c, -36, -11, 72, 20, '#1b1512', 3, 3); strich(c, [[-28, -3], [26, -4]], '#54453a', 2); strich(c, [[-24, 4], [28, 3]], '#54453a', 2); c.restore(); }); }, e(c) { [-1, 1].forEach(s => strich(c, [[900 + s * 20, 204], [900 + s * 44, 190, 900 + s * 66, 206]], '#1f1713', 7)); } },
        nase: { e(c) { strich(c, [[902, 244], [918, 284, 900, 288]], 'rgba(43,26,16,.7)', 4); } },
        mund: { p(c) { pfad(c, [[846, 326], [870, 304, 900, 318], [930, 304, 954, 326], [930, 364, 900, 366], [870, 364, 846, 326]], '#e8503f', 3); for (let k = 0; k < 7; k++) oval(c, 864 + k * 12, 333 + Math.abs(3 - k) * -1, 6.5, 7, '#fffdf5', 1.8); [[846, 326], [954, 326]].forEach((q, i) => strich(c, [q, [q[0] + (i ? 18 : -18), q[1] - 14], [q[0] + (i ? 30 : -30), q[1] - 6]], '#e8503f', 6)); }, e(c) { pfad(c, [[866, 328], [884, 318, 900, 324], [916, 318, 934, 328], [916, 346, 900, 346], [884, 346, 866, 328]], '#9c4a3c', 2.6); strich(c, [[868, 328], [900, 334, 932, 327]], TINTE, 2.4); } },
        atem: { p(c, t) { for (let i = 0; i < 4; i++) { const x = 984 + i * 26, f = RUHIG ? 0 : Math.sin(t * 8 + i) * 7; pfad(c, [[x - 24, 356 - i * 5], [x - 8, 322 - i * 4, x + 22, 318 - i * 6 + f], [x + 14, 342, x + 30 + f, 352 - i * 3], [x, 372, x - 24, 356 - i * 5]], ['#f9d56e', '#f4a259', '#e8674a', '#c8452f'][i], 2.4); } }, e(c, t) { c.globalAlpha = .6; [0, 1, 2].forEach(i => oval(c, 980 + i * 26 + (RUHIG ? 0 : Math.sin(t + i) * 3), 344 - i * 8, 12 + i * 4, 8 + i * 3, '#a8b08a', 1.6)); c.globalAlpha = 1; } },
        traenen: { p(c) { [-1, 1].forEach(s => [0, 1, 2].forEach(k => { const x = 900 + s * (62 + k * 6), y = 274 + k * 34; pfad(c, [[x, y - 15], [x + 9, y - 2], [x, y + 14], [x - 9, y - 2]], '#bfe6f5', 2.2); strich(c, [[x, y - 15], [x, y + 14]], '#fff', 1.6); })); } }
    };
    function kopfform(c, f) { kasten(c, 868, 376, 64, 66, f, 3); pfad(c, [[740, 506], [760, 446, 868, 432], [900, 452, 932, 432], [1040, 446, 1060, 506]], '#35524a', 3); pfad(c, [[806, 210], [800, 330, 856, 384], [900, 416, 944, 384], [1000, 330, 994, 210], [980, 126, 900, 126], [820, 126, 806, 210]], f, 3.4); }
    WO.ORTE.leinwand = {
        breit: 1800, minB: 700, boden: 520,
        ebenen: [{ p: 1, male(c) { bretter(c, 1800, 0, 470, '#9a7a56', 70); kasten(c, 0, 40, 1800, 18, '#5b3a22'); boden(c, 1800, 470, '#8d683f', '#5f4325', 6); [[660, 530, 720, 30], [1140, 530, 1080, 30]].forEach(q => strich(c, [[q[0], q[1]], [q[2], q[3]]], '#4b2b18', 15)); kasten(c, 650, 24, 500, 500, '#b98b2f', 4); kasten(c, 668, 42, 464, 464, '#f3ead6', 3); kasten(c, 640, 514, 520, 18, '#5b3a22', 3); } }],
        live(c, t, b) {
            const g = b.gesicht || {}; c.save(); c.beginPath(); c.rect(669, 43, 462, 462); c.clip();
            if (!Object.keys(g).length) { c.setLineDash([9, 9]); pfad(c, [[806, 210], [800, 330, 856, 384], [900, 416, 944, 384], [1000, 330, 994, 210], [980, 126, 900, 126], [820, 126, 806, 210]], '', 3); c.setLineDash([]); }
            if (g.wolke) G.wolke[g.wolke](c, t); if (g.haar) G.haarH[g.haar](c, t);
            if (g.haut) G.haut[g.haut](c, t); else if (Object.keys(g).length) kopfform(c, '#efe2c6');
            if (g.haar === 'e') pfad(c, [[800, 236], [800, 116, 900, 112], [1000, 116, 1000, 236], [968, 168, 900, 164], [832, 168, 800, 236]], '#1f1713', 3);
            G.nase.e(c); ['wangen', 'brauen', 'augen', 'mund', 'atem', 'traenen'].forEach(k => { if (g[k] && G[k][g[k]]) G[k][g[k]](c, t); });
            c.restore();
        }
    };
})();

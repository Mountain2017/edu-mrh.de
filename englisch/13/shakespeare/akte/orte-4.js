/*
 * The Wooden O – Figuren und Orte zu Akt 4
 *   ebenen: drei ineinander liegende Bühnen (Globe > Hof von Dänemark > The Mousetrap); b.ebene = 1 | 2 | 3 hebt eine hervor, b.licht = 0 löscht die innere
 *   kanzlei: Verhör beim Lord Chief Justice · aufruhr: Menge mit Fackeln, b.wut 0 … 10 · whitehall: Straße am 8. Februar 1601
 */
(function () {
    'use strict';
    const WO = window.WO, TAU = Math.PI * 2, H = 540, { pfad, oval, kasten, strich, himmel, wolke, haus, boden, kerze, bretter, zufall, sprite, ball, schild, TINTE, RAND } = WO.malen, RUHIG = WO.RUHIG;
    Object.assign(WO.LEUTE, {
        phillips: { haut: 1, haar: '#8d8378', stil: 'kurz', bart: 'voll', wams: '#476b61', aermel: '#5c8579', hose: '#2f4a43', strumpf: '#cdbf9f', kragen: 'krause' },
        armin: { haut: 0, haar: '#a4622a', stil: 'kurz', bart: '', wams: '#7a458c', aermel: '#d9a441', hose: '#35654f', strumpf: '#d9a441', kragen: 'offen', hut: 'muetze', hutfarbe: '#35654f', gross: .88 },
        percy: { haut: 5, haar: '#3a2417', stil: 'mittel', bart: 'spitz', wams: '#1f1c24', aermel: '#4a2d55', hose: '#1f1c24', strumpf: '#6b6672', kragen: 'krause', hut: 'feder', hutfarbe: '#1f1c24', feder: '#f7efdd', umhang: '#4a2d55' },
        popham: { haut: 1, haar: '#b9b1a6', stil: 'kurz', bart: 'lang', wams: '#9b2226', aermel: '#b5483a', rock: '#8a1d21', kragen: 'krause', hut: 'flach', hutfarbe: '#1f1c1b', bauch: 1.15 },
        tilney: { haut: 5, haar: '#8d8378', stil: 'kurz', bart: 'spitz', wams: '#23395d', aermel: '#35507c', rock: '#1b2c49', kragen: 'krause', hut: 'flach', hutfarbe: '#141d30', brille: true },
        hamlet: { haut: 5, haar: '#c99a4e', stil: 'mittel', bart: '', wams: '#1b1a1f', aermel: '#2b2a31', hose: '#1b1a1f', strumpf: '#1b1a1f', kragen: 'fein', umhang: '#1b1a1f' },
        claudius: { haut: 1, haar: '#3a2417', stil: 'kurz', bart: 'voll', wams: '#9b2226', aermel: '#d9a441', rock: '#7a1a1e', kragen: 'krause', hut: 'krone', bauch: 1.15, umhang: '#5f1014' },
        gertrude: { haut: 0, haar: '#a4622a', stil: 'locken', bart: '', wams: '#35654f', aermel: '#4c8268', rock: '#274f3e', kragen: 'krause', hut: 'krone' },
        ophelia: { haut: 5, haar: '#c99a4e', stil: 'lang', bart: '', wams: '#cfe0ea', aermel: '#e3f0f7', rock: '#a9c4d4', kragen: 'fein' },
        horatio: { haut: 2, haar: '#3a2417', stil: 'kurz', bart: 'spitz', wams: '#6f5b3e', aermel: '#857050', hose: '#4b3c28', strumpf: '#9a8a72', kragen: 'weich' },
        pking: { haut: 1, haar: '#b9b1a6', stil: 'kurz', bart: 'lang', wams: '#b98b2f', aermel: '#d9a441', rock: '#94702a', kragen: 'weich', hut: 'krone' },
        lucianus: { haut: 0, haar: '#1f1713', stil: 'wild', bart: 'spitz', wams: '#35214a', aermel: '#4c3268', hose: '#22152f', strumpf: '#4a4056', kragen: 'offen' },
        geist: { haut: 5, haar: '#d8dde0', stil: 'mittel', bart: 'spitz', wams: '#b8c4cc', aermel: '#cdd7dd', hose: '#97a5ae', strumpf: '#cdd7dd', kragen: 'weich', hut: 'helm', hutfarbe: '#aebac2', umhang: '#8896a0' },
        doll: { haut: 2, haar: '#a4622a', stil: 'haube', bart: '', wams: '#b5683a', aermel: '#c98556', rock: '#7a4528', kragen: 'offen', schuerze: '#e6d7ba' }
    });
    Object.assign(WO.NAMEN = WO.NAMEN || {}, { phillips: 'Augustine Phillips', armin: 'Robert Armin, the new clown', percy: 'Sir Charles Percy', popham: 'Lord Chief Justice Popham', tilney: 'Edmund Tilney, censor', geist: 'Will, as the Ghost', doll: 'A woman in the crowd' });

    // ------------------------------------------------ Drei Ebenen
    const fig = (c, id, x, y, q, t, um, laune) => { const s = sprite(id, laune || '', 1.5), h = RUHIG ? 0 : Math.abs(Math.sin(t * 1.6 + x)) * 1.6; c.save(); c.translate(x, y - h); c.scale(um ? -q : q, q); c.drawImage(s, -s.b / 2, -372, s.b, s.h); c.restore(); };
    WO.ORTE.ebenen = {
        breit: 1800, minB: 1160, boden: 520,
        ebenen: [{ p: 1, male(c) {
            himmel(c, 1800, '#a9cbd2', '#f3e7cc'); kasten(c, 420, 30, 960, 420, '#d9b384', 3); for (const x of [420, 600, 1180, 1364]) kasten(c, x, 30, 16, 420, '#6b4226', 2.4); kasten(c, 420, 30, 960, 26, '#23395d', 3);
            pfad(c, [[430, 400], [1370, 400], [1440, 462], [360, 462]], '#e0bf8e', 3); kasten(c, 360, 462, 1080, 24, '#7a4a28', 3);
            // innere Bühne
            kasten(c, 960, 112, 330, 260, '#5f1014', 4); kasten(c, 978, 130, 294, 224, '#2b1d3f', 3); pfad(c, [[978, 130], [1022, 130], [1010, 240, 994, 354], [978, 354]], '#9b2226', 2.4); pfad(c, [[1272, 130], [1228, 130], [1240, 240, 1256, 354], [1272, 354]], '#9b2226', 2.4); kasten(c, 950, 352, 350, 22, '#8a5a33', 3); for (let i = 0; i < 5; i++) kasten(c, 972 + i * 70, 374, 12, 34, '#6b4226', 2); } }],
        live(c, t, b) {
            const an = b.licht === undefined || b.licht === null ? 1 : b.licht; if (an) { pfad(c, [[1040, 346], [1060, 326], [1200, 326], [1218, 346]], '#4c6e35', 2.4); c.save(); c.translate(1128, 322); c.rotate(-Math.PI / 2); c.restore(); c.save(); c.translate(1064, 330); c.rotate(Math.PI / 2); const s = sprite('pking', 'traurig', 1.5); c.scale(.34, .34); c.drawImage(s, -s.b / 2, -372, s.b, s.h); c.restore(); fig(c, 'lucianus', 1206, 350, .5, t, true, 'skeptisch'); }
            else { c.fillStyle = 'rgba(10,6,16,.82)'; c.fillRect(979, 131, 292, 222); }
            fig(c, 'claudius', 560, 446, .76, t, false, an ? '' : 'sorge'); fig(c, 'gertrude', 668, 448, .74, t, false, ''); fig(c, 'ophelia', 776, 452, .7, t, false, ''); fig(c, 'hamlet', 868, 456, .76, t, true, 'skeptisch'); fig(c, 'horatio', 470, 456, .72, t, false, 'skeptisch');
            for (let r = 0; r < 2; r++) for (let i = 0; i < 27; i++) ball(c, 330 + i * 43 + r * 20, 498 + r * 28 + (RUHIG ? 0 : Math.sin(t * 1.4 + i) * 1.4), 17, i + r * 40, 'y');
            const R = { 1: [336, 12, 1128, 526, '#d08a1d', '1 · THE GLOBE, LONDON'], 2: [432, 60, 936, 398, '#2f5d7c', '2 · THE COURT, DENMARK'], 3: [952, 104, 346, 276, '#9b2226', '3 · THE MOUSETRAP'] }[b.ebene];
            [1, 2, 3].forEach(k => { const q = { 1: [336, 12, 1128, 526, '#d08a1d'], 2: [432, 60, 936, 398, '#2f5d7c'], 3: [952, 104, 346, 276, '#9b2226'] }[k], an2 = !b.ebene || b.ebene === k; c.globalAlpha = an2 ? 1 : .25; c.strokeStyle = q[4]; c.lineWidth = b.ebene === k ? 9 : 5; c.setLineDash(b.ebene === k ? [] : [14, 9]); c.beginPath(); c.roundRect(q[0], q[1], q[2], q[3], 14); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; });
            if (R) { c.fillStyle = R[4]; c.beginPath(); c.roundRect(R[0] + 16, R[1] + 8, 292, 36, 8); c.fill(); c.fillStyle = '#fff'; c.font = '19px "IM Fell", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(R[5], R[0] + 162, R[1] + 27); }
        }
    };

    WO.ORTE.kanzlei = {
        breit: 1800, boden: 512,
        ebenen: [{ p: 1, male(c) {
            kasten(c, 0, 0, 1800, 470, '#3f2a1c', 0); for (let x = 0; x < 1800; x += 120) { kasten(c, x + 10, 30, 100, 190, '#4b3323', 2.4); kasten(c, x + 10, 240, 100, 200, '#4b3323', 2.4); }
            kasten(c, 800, 40, 200, 190, '#5a2a2c', 4); pfad(c, [[846, 66], [954, 66], [954, 150], [940, 200, 900, 214], [860, 200, 846, 150]], '#f7efdd', 3); strich(c, [[900, 66], [900, 212]], TINTE, 3); strich(c, [[846, 128], [954, 128]], TINTE, 3); [[872, 96, '#23395d'], [926, 96, '#9b2226'], [872, 164, '#9b2226'], [926, 164, '#23395d']].forEach(q => { oval(c, q[0], q[1], 13, 13, q[2], 2); oval(c, q[0], q[1], 5, 5, '#f4d58d', 1.4); }); pfad(c, [[862, 62], [858, 36], [880, 50], [900, 30], [920, 50], [942, 36], [938, 62]], '#d9a441', 2.6);
            [[500, 0], [1190, 0]].forEach(([x]) => { kasten(c, x, 70, 110, 150, '#8fa3ad', 3.4); for (let k = 1; k < 4; k++) { strich(c, [[x + k * 27, 70], [x + k * 27, 220]], '#2b1d12', 4); strich(c, [[x, 70 + k * 37], [x + 110, 70 + k * 37]], '#2b1d12', 4); } });
            boden(c, 1800, 466, '#5f4834', '#3b2b1e', 6); } }],
        live(c, t) { kerze(c, 1040, 380, t); kerze(c, 760, 380, t + 2); },
        vorn: { male(c) { kasten(c, 690, 404, 430, 24, '#6b4226', 3, 4); pfad(c, [[704, 428], [1106, 428], [1096, 540], [714, 540]], '#5f1014'); for (let i = 0; i < 8; i++) strich(c, [[720 + i * 54, 430], [722 + i * 53, H]], 'rgba(0,0,0,.25)', 2.4); [[800, -6], [850, 4], [930, -3]].forEach(q => { c.save(); c.translate(q[0], 400); c.rotate(q[1] * .02); kasten(c, 0, -8, 70, 10, RAND, 2); c.restore(); }); oval(c, 1010, 396, 12, 8, '#23395d', 2); } }
    };

    // St Paul's im Februar 1601: wie pauls, aber ohne Pestkreuz und mit Schnee statt Laub
    const P = WO.ORTE.pauls; if (P) WO.ORTE.paulswinter = { breit: P.breit, boden: P.boden, ebenen: P.ebenen.slice(0, 2).concat([{ p: 1, male(c) { P.ebenen[2].male(c); kasten(c, 254, 378, 40, 50, '#4b2b18', 0); for (let i = 0; i < 12; i++) pfad(c, [[i * 160 - 60, 470], [i * 160, 452, i * 160 + 70, 470]], '#f4f6f9', 1.6); } }]),
        live(c, t) { c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 70; i++) { const z = 1 + i % 3; c.beginPath(); c.arc((i * 197 + (RUHIG ? 0 : t * 14 * z)) % 1800, (i * 113 + (RUHIG ? 0 : t * 34 * z)) % 550, 1.2 + z * .7, 0, TAU); c.fill(); } } };

    // ------------------------------------------------ Menge mit Fackeln
    WO.ORTE.aufruhr = {
        breit: 1800, minB: 900, boden: 420,
        ebenen: [{ p: .3, male(c) { himmel(c, 1800, '#241a33', '#7a3d3a'); const r = zufall(61); for (let x = -20; x < 1800; x += 88 + r() * 26) haus(c, x, 420, 70 + r() * 14, 130 + r() * 90, { f: '#6b5560', st: 3, dach: '#3f2b34', holz: '#33232b', steil: .7, licht: r() < .4 }); } },
            { p: 1, male(c) { boden(c, 1800, 404, '#6b5548', '#43342c', 9); kasten(c, 800, 372, 200, 60, '#7a4a28', 3); kasten(c, 786, 360, 228, 18, '#94602f', 3); } }],
        live(c, t, b) {
            const w = b.wut === undefined || b.wut === null ? 8 : b.wut, k = w / 10; if (!b.ohneRedner) fig(c, 'me', 900, 364, .78, t, false, w > 5 ? 'sorge' : '');
            c.fillStyle = 'rgba(232,90,40,' + .22 * k + ')'; c.fillRect(0, 0, 1800, H);
            for (let r = 0; r < 4; r++) for (let i = 0; i < 34; i++) { const x = 220 + i * 42 + (r % 2) * 21, y = 436 + r * 30 + (RUHIG ? 0 : -Math.abs(Math.sin(t * (2 + k * 6) + i * 1.7 + r)) * 9 * k), n = i * 7 + r * 13;
                if (n % 5 === 0) { const fa = k > .35 ? 1 : k * 2.8; strich(c, [[x + 12, y + 6], [x + 18, y - 50 - 16 * k]], TINTE, 6); strich(c, [[x + 12, y + 6], [x + 18, y - 50 - 16 * k]], '#94602f', 3.4); if (fa > .1) { const f = RUHIG ? 0 : Math.sin(t * 9 + n) * 4, q = y - 56 - 16 * k; c.globalAlpha = fa; pfad(c, [[x + 8, q], [x + 4 + f, q - 18, x + 18 + f, q - 34], [x + 34, q - 16, x + 28, q]], '#f4a259', 2); c.globalAlpha = 1; } }
                if (n % 7 === 3 && k > .5) { strich(c, [[x - 12, y + 10], [x - 20, y - 26 * k]], TINTE, 9); oval(c, x - 20, y - 30 * k, 8, 8, '#e7b48c', 2); } ball(c, x, y, 17, n, i % 6 ? 'y' : 'g'); }
        }
    };
})();

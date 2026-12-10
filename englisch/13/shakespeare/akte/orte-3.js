/*
 * The Wooden O – Figuren und Orte zu Akt 3
 *   wortbuehne: leere Bühne; b.wort = { moon: 1, … } lässt gemalte Teile erscheinen (an Schnüren, aus der Falltür, von der Seite)
 *   shoreditch: verschneite Straße mit dem alten Theatre · abbau: das Theatre in Einzelteilen, b.weg = Set der schon abgebauten Teile
 */
(function () {
    'use strict';
    const WO = window.WO, TAU = Math.PI * 2, H = 540, { pfad, oval, kasten, strich, himmel, wolke, haus, boden, theaterRund, schild, zufall, sprite, TINTE, RAND } = WO.malen, RUHIG = WO.RUHIG;
    Object.assign(WO.LEUTE, {
        burbage: { haut: 5, haar: '#6d4020', stil: 'mittel', bart: 'spitz', wams: '#35654f', aermel: '#e6b84a', hose: '#22443a', strumpf: '#efe6d2', kragen: 'krause', gross: 1.04, umhang: '#22443a' },
        kempe: { haut: 2, haar: '#a4622a', stil: 'wild', bart: 'voll', wams: '#d9a441', aermel: '#9b2226', hose: '#35654f', strumpf: '#d9a441', kragen: 'offen', hut: 'muetze', hutfarbe: '#9b2226', bauch: 1.2 },
        robin17: { haut: 0, haar: '#c99a4e', stil: 'mittel', bart: 'schnurr', wams: '#6f8796', aermel: '#8ea3b0', hose: '#4a5f6c', strumpf: '#b8a98d', kragen: 'weich', gross: 1.03 },
        nat: { haut: 1, haar: '#3a2417', stil: 'lang', bart: '', wams: '#b8a3cf', aermel: '#d5c6e4', rock: '#8c6bb0', kragen: 'fein', gross: .8 },
        street: { haut: 2, haar: '#8d8378', stil: 'kurz', bart: 'voll', wams: '#7a5233', aermel: '#93683f', hose: '#4b3322', strumpf: '#6b5a44', kragen: 'offen', hut: 'flach', hutfarbe: '#3b2a1c', schuerze: '#a9855a', bauch: 1.15 },
        allenman: { haut: 5, haar: '#1f1713', stil: 'kurz', bart: 'schnurr', wams: '#3d3a46', aermel: '#55515f', hose: '#2c2a33', strumpf: '#6b6672', kragen: 'weich', hut: 'hoch', hutfarbe: '#1f1c24', speer: true },
        webster: { haut: 0, haar: '#1f1713', stil: 'mittel', bart: '', wams: '#4a3a55', aermel: '#5f4c6c', hose: '#33283c', strumpf: '#6b5f72', kragen: 'weich', hut: 'flach', hutfarbe: '#241b2b', gross: .97 },
        carrier: { haut: 3, haar: '#1f1713', stil: 'kurz', bart: 'voll', wams: '#6b5a44', aermel: '#83704f', hose: '#4b3c28', strumpf: '#3b2f20', kragen: 'offen', hut: 'flach', hutfarbe: '#3b2f20', umhang: '#4a4236' }
    });
    Object.assign(WO.NAMEN = WO.NAMEN || {}, { burbage: 'Richard Burbage', kempe: 'Will Kempe, clown', robin17: 'Robin', nat: 'Nat, the new boy', street: 'Peter Street, carpenter', allenman: 'Master Allen’s man', webster: 'John Webster', carrier: 'A carrier' });

    const schnee = (c, t, W, n) => { c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < n; i++) { const z = 1 + i % 3, x = (i * 197 + (RUHIG ? 0 : t * 14 * z + Math.sin(t + i) * 14)) % W, y = (i * 113 + (RUHIG ? 0 : t * 36 * z)) % 560 - 10; c.beginPath(); c.arc(x, y, 1.2 + z * .8, 0, TAU); c.fill(); } };
    const decke = (c, x, y, b, s) => pfad(c, [[x - 12, y], [x + b / 2, y - b * s], [x + b + 12, y], [x + b * .8, y - b * .05, x + b * .7, y - b * .12], [x + b / 2, y - b * (s - .16)], [x + b * .28, y - b * .1], [x + b * .15, y - b * .04, x - 12, y]], '#fff', 2);

    // ------------------------------------------------ Wortbühne
    const an = (b, k) => b.wortAn && b.wortAn[k] || 0;   // 0 … 1, weich
    const eas = v => 1 - Math.pow(1 - v, 3);
    const schnur = (c, x, y, v) => { c.globalAlpha = .55 * v; strich(c, [[x, -10], [x, y]], '#f7efdd', 1.6); c.globalAlpha = 1; };
    const TEIL = {
        dark(c, v) { c.fillStyle = 'rgba(16,20,52,' + .62 * v + ')'; c.fillRect(0, 0, 1800, H); },
        stars(c, v, t) { for (let i = 0; i < 34; i++) { const x = 480 + (i * 137) % 840, y = 24 + (i * 61) % 170, f = RUHIG ? 1 : .6 + .4 * Math.sin(t * 2 + i); c.globalAlpha = v * f; oval(c, x, y, 2.6, 2.6, '#fdf3c8', 0); } c.globalAlpha = 1; },
        moon(c, v, t) { const y = -70 + 190 * eas(v); schnur(c, 1150, y - 48, v); const g = c.createRadialGradient(1150, y, 20, 1150, y, 190); g.addColorStop(0, 'rgba(255,246,205,' + .6 * v + ')'); g.addColorStop(1, 'rgba(255,246,205,0)'); c.fillStyle = g; c.fillRect(930, y - 220, 440, 440); oval(c, 1150, y, 48, 48, '#fbf1c9', 3); oval(c, 1134, y - 10, 5, 6, '#d9c98c', 0); oval(c, 1166, y - 8, 5, 6, '#d9c98c', 0); strich(c, [[1136, y + 16], [1150, y + 25, 1166, y + 15]], '#b39d55', 3); },
        bank(c, v) { const d = 130 * (1 - eas(v)); pfad(c, [[520, 520 + d], [600, 408 + d, 800, 400 + d], [1010, 380 + d, 1160, 430 + d], [1260, 460 + d, 1290, 520 + d]], '#6b8f4e', 3); for (let i = 0; i < 22; i++) { const x = 560 + i * 32, y = 470 + d - Math.sin(i / 21 * Math.PI) * 50; strich(c, [[x, y + 14], [x - 3, y], [x + 1, y - 10]], '#4c6e35', 3); } },
        thyme(c, v) { const d = 60 * (1 - eas(v)); for (let i = 0; i < 16; i++) { const x = 610 + i * 20, y = 446 + d + (i % 3) * 8 - Math.sin(i / 15 * Math.PI) * 14; c.globalAlpha = v; strich(c, [[x, y + 14], [x, y]], '#4c6e35', 2.4); [0, 5, -5].forEach(q => oval(c, x + q, y - Math.abs(q) * .4, 3.6, 3.6, '#b48ac9', 1)); } c.globalAlpha = 1; },
        oxlips(c, v) { const s = eas(v); for (let i = 0; i < 7; i++) { const x = 900 + i * 34, y = 428 + (i % 2) * 14; strich(c, [[x, y + 26], [x, y + 26 - 34 * s]], '#4c6e35', 3); if (v > .4) [-8, 0, 8].forEach(q => oval(c, x + q, y - 6 + Math.abs(q) * .5, 6 * s, 6 * s, '#f4d55a', 1.6)); } },
        violet(c, v, t) { const s = eas(v); for (let i = 0; i < 6; i++) { const x = 700 + i * 46, y = 476, n = RUHIG ? 0 : Math.sin(t * 1.8 + i) * 4; strich(c, [[x, y + 18], [x + 2, y - 8 * s, x + 12 + n, y - 10 * s]], '#4c6e35', 3); if (v > .4) { [0, 1, 2, 3, 4].forEach(k => { const w = k / 5 * TAU + .6; oval(c, x + 13 + n + Math.cos(w) * 6, y - 8 + Math.sin(w) * 6, 5 * s, 5 * s, '#5b3fa0', 1.2); }); oval(c, x + 13 + n, y - 8, 2.6, 2.6, '#f4d55a', 0); } } },
        woodbine(c, v) { const L = 900 * eas(v); c.save(); c.beginPath(); c.rect(470, 0, L, H); c.clip(); strich(c, [[500, 400], [470, 180, 640, 120], [860, 60, 1080, 104], [1330, 150, 1300, 400]], '#4c6e35', 9); for (let i = 0; i < 40; i++) { const u = i / 39, x = 500 + 800 * u + Math.sin(i * 2) * 12, y = 400 - Math.sin(u * Math.PI) * 310 + Math.cos(i * 3) * 12; oval(c, x, y, 13, 7, i % 2 ? '#6b8f4e' : '#7fa35f', 1.8, i); if (i % 4 === 1) [0, 1, 2].forEach(k => strich(c, [[x, y], [x + 8 + k * 4, y - 12 + k * 7]], '#f6dba0', 4)); } c.restore(); },
        roses(c, v) { const s = eas(v); [[530, 360], [520, 300], [556, 240], [1270, 350], [1284, 290], [1250, 230], [620, 150], [1170, 142]].forEach((q, i) => { for (let k = 0; k < 5; k++) { const w = k / 5 * TAU + i; oval(c, q[0] + Math.cos(w) * 9 * s, q[1] + Math.sin(w) * 9 * s, 8 * s, 8 * s, i % 2 ? '#f7dfe3' : '#e88fa2', 1.6); } oval(c, q[0], q[1], 5 * s, 5 * s, '#f4d55a', 1); }); },
        wind(c, v, t) { c.globalAlpha = v; for (let i = 0; i < 6; i++) { const x = 470 + (RUHIG ? i * 150 : (i * 190 + t * 150) % 1000), y = 120 + i * 46; strich(c, [[x - 110, y], [x - 30, y - 18, x + 40, y], [x + 78, y + 10, x + 66, y - 16], [x + 50, y - 30, x + 36, y - 14]], '#f7efdd', 5); } c.globalAlpha = 1; },
        sea(c, v, t) { const d = 150 * (1 - eas(v)); for (let z = 0; z < 2; z++) { const y = 356 + z * 18 + d, w = RUHIG ? 0 : Math.sin(t + z) * 12, p = [[400, 420 + d], [400, y]]; for (let x = 400; x < 1400; x += 50) p.push([x + 25 + w, y - 14, x + 50 + w, y]); p.push([1450, 420 + d]); pfad(c, p, z ? '#4e7685' : '#6d96a3', 2.4); } },
        fog(c, v, t) { for (let i = 0; i < 9; i++) { const x = 440 + (RUHIG ? i * 110 : (i * 140 + t * 18) % 1000), y = 300 + (i % 4) * 46, g = c.createRadialGradient(x, y, 10, x, y, 150); g.addColorStop(0, 'rgba(228,232,226,' + .62 * v + ')'); g.addColorStop(1, 'rgba(228,232,226,0)'); c.fillStyle = g; c.fillRect(x - 150, y - 150, 300, 300); } },
        river(c, v, t) { const y = H - 70 * eas(v), p = [[380, H + 10], [380, y]], w = RUHIG ? 0 : Math.sin(t * 2) * 12; for (let x = 380; x < 1430; x += 60) p.push([x + 30 + w, y - 20, x + 60 + w, y]); p.push([1460, H + 10]); pfad(c, p, '#5d8694', 3); [620, 980, 1200].forEach((x, i) => { const q = y - 4 + (RUHIG ? 0 : Math.sin(t * 2 + i) * 4); kasten(c, x, q, 54, 10, '#8a5a33', 2); }); },
        streaks(c, v) { [0, 1, 2, 3].forEach(i => { c.globalAlpha = v; pfad(c, [[460, 150 + i * 34], [760, 126 + i * 36, 1340, 140 + i * 30], [900, 150 + i * 36, 460, 150 + i * 34]], ['#e8674a', '#f4a259', '#f9c784', '#e88fa2'][i], 0); }); c.globalAlpha = 1; },
        clouds(c, v) { const d = 200 * (1 - eas(v)); wolke(c, 560 - d, 130, 1, '#f7dfcf'); wolke(c, 1010, 84 - d * .6, .8, '#f7dfcf'); wolke(c, 1260 + d, 150, 1.1, '#f7dfcf'); },
        candles(c, v, t) { TEIL.dark(c, 1 - v); TEIL.stars(c, 1 - v, t); if (v > .05 && v < .95) for (let i = 0; i < 6; i++) strich(c, [[560 + i * 130, 90], [552 + i * 130, 66, 566 + i * 130, 44]], 'rgba(247,239,221,.7)', 3); },
        hills(c, v) { const d = 200 * (1 - eas(v)); pfad(c, [[430, 480 + d], [560, 330 + d], [640, 390 + d], [800, 270 + d], [930, 380 + d], [1060, 300 + d], [1200, 400 + d], [1300, 340 + d], [1380, 480 + d]], '#7f8fa6', 3); pfad(c, [[762, 300 + d], [800, 270 + d], [836, 298 + d], [812, 292 + d], [798, 306 + d], [784, 292 + d]], '#fff', 1.8); pfad(c, [[1032, 316 + d], [1060, 300 + d], [1092, 318 + d], [1064, 314 + d]], '#fff', 1.8); },
        day(c, v, t) { const hop = RUHIG ? 0 : Math.abs(Math.sin(t * 3)) * 5, y = 330 - 120 * eas(v) - hop, x = 1060; const g = c.createRadialGradient(x, y, 20, x, y, 260); g.addColorStop(0, 'rgba(255,226,140,' + .75 * v + ')'); g.addColorStop(1, 'rgba(255,226,140,0)'); c.fillStyle = g; c.fillRect(780, y - 270, 560, 540); for (let i = 0; i < 12; i++) { const w = i / 12 * TAU + (RUHIG ? 0 : t * .3); strich(c, [[x + Math.cos(w) * 52, y + Math.sin(w) * 52], [x + Math.cos(w) * 68, y + Math.sin(w) * 68]], '#d97b35', 5); } [-13, 13].forEach(s => strich(c, [[x + s, y + 38], [x + s, y + 78], [x + s + 9, y + 84]], TINTE, 5)); oval(c, x, y, 44, 44, '#f9c446', 3); oval(c, x - 13, y - 6, 4, 5, TINTE, 0); oval(c, x + 13, y - 6, 4, 5, TINTE, 0); strich(c, [[x - 14, y + 11], [x, y + 24, x + 14, y + 11]], TINTE, 3); },
        wolves(c, v, t) { const s = eas(v); [[560, 440, 1], [690, 466, .8], [1260, 444, -1]].forEach((q, i) => { c.save(); c.translate(q[0], q[1] + 120 * (1 - s)); c.scale(q[2], Math.abs(q[2])); const n = RUHIG ? 0 : Math.sin(t * 2 + i) * 2; pfad(c, [[-30, 32], [-66, 26], [-58, 10], [-36, 14], [-34, -6], [-20, -36], [0, -60 + n], [-4, -80 + n], [10, -73 + n], [42, -104 + n], [38, -86 + n], [46, -84 + n], [28, -62 + n], [24, -38], [28, 32], [12, 32], [9, 2], [0, 32]], '#2b2836', 2.4); oval(c, 16, -72 + n, 2.6, 2.6, '#f4d55a', 0); c.restore(); }); },
        dragons(c, v, t) { const f = RUHIG ? 10 : Math.sin(t * 2.4) * 18; [[760, 130, 1], [930, 176, .8]].forEach(q => { c.save(); c.globalAlpha = v; c.translate(q[0] - 120 * (1 - v), q[1]); c.scale(q[2], q[2]); pfad(c, [[-20, 0], [-60, -50 - f, -120, -20 - f], [-96, -6, -84, 6], [-60, 0, -40, 16]], '#3b3550', 2.4); pfad(c, [[10, 0], [50, -60 - f, 120, -26 - f], [92, -8, 80, 8], [54, 0, 30, 16]], '#3b3550', 2.4); pfad(c, [[-46, 20], [-10, -12, 40, 6], [66, -6], [60, 8], [78, 10], [56, 20], [10, 32, -46, 20]], '#524a6e', 2.4); c.restore(); }); },
        graves(c, v) { const d = 130 * (1 - eas(v)); [[800, 1], [890, .85], [980, 1.1], [1080, .9]].forEach(q => { const x = q[0], s = q[1]; pfad(c, [[x - 26 * s, 500 + d], [x - 26 * s, 440 + d], [x, 408 + d, x + 26 * s, 440 + d], [x + 26 * s, 500 + d]], '#a9a49a', 3); strich(c, [[x, 436 + d], [x, 466 + d]], '#6f6a60', 4); strich(c, [[x - 10, 446 + d], [x + 10, 446 + d]], '#6f6a60', 4); }); },
        mist(c, v, t) { TEIL.fog(c, v * .8, t); }
    };
    WO.WORTTEILE = Object.keys(TEIL); const FOLGE = ['streaks', 'clouds', 'dark', 'candles', 'stars', 'moon', 'dragons', 'wind', 'sea', 'hills', 'day', 'bank', 'graves', 'wolves', 'thyme', 'oxlips', 'violet', 'woodbine', 'roses', 'river', 'fog', 'mist'];
    WO.ORTE.wortbuehne = {
        breit: 1800, minB: 900, boden: 500,
        ebenen: [{ p: 1, male(c) {
            c.fillStyle = '#c99f63'; c.fillRect(0, 0, 1800, H); for (let x = 0; x < 1800; x += 150) kasten(c, x, 0, 22, 420, '#6b4226'); kasten(c, 0, 120, 1800, 20, '#6b4226');
            [[500, 0], [1180, 0]].forEach(([x]) => { pfad(c, [[x, 420], [x, 230], [x + 60, 170, x + 120, 230], [x + 120, 420]], '#7a4a28', 3); [40, 80].forEach(q => strich(c, [[x + q, 206], [x + q, 418]], TINTE, 2)); oval(c, x + 104, 320, 5, 5, '#e6b84a', 1.5); });
            kasten(c, 790, 176, 220, 244, '#241510', 3); pfad(c, [[790, 176], [880, 176], [872, 420], [850, 396, 832, 420], [812, 396, 790, 420]], '#9b2226', 3); pfad(c, [[1010, 176], [920, 176], [930, 420], [950, 396, 968, 420], [988, 396, 1010, 420]], '#9b2226', 3);
            boden(c, 1800, 420, '#e0bf8e', '#c59a5f', 4); for (let i = -14; i < 15; i++) strich(c, [[900 + i * 62, 421], [900 + i * 110, H]], 'rgba(90,55,25,.35)', 2.4); kasten(c, 0, 0, 1800, 30, '#23395d', 3);
            const g = c.createLinearGradient(600, 0, 1200, H); g.addColorStop(0, 'rgba(255,240,180,.55)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.fillRect(0, 30, 1800, 510); } }],
        live(c, t, b) {
            const soll = b.wort || {}; b.wortAn = b.wortAn || {}; FOLGE.forEach(k => { const z = soll[k] ? 1 : 0, v = b.wortAn[k] || 0; b.wortAn[k] = RUHIG ? z : Math.abs(z - v) < .012 ? z : v + (z - v) * .045; });
            if (soll.vorNacht && !soll.candles) { TEIL.dark(c, 1); TEIL.stars(c, 1, t); }
            FOLGE.forEach(k => { const v = an(b, k); if (v > 0) { c.save(); TEIL[k](c, v, t); c.restore(); } });
            (b.buehne || []).forEach(a => { const s = sprite(a.id, a.laune, 1.5), hop = RUHIG ? 0 : Math.abs(Math.sin(t * 2 + a.x)) * 2; c.save(); c.translate(a.x, 506 - hop); c.scale(a.um ? -.92 : .92, .92); c.drawImage(s, -s.b / 2, -372, s.b, s.h); c.restore(); });
        }
    };

    // ------------------------------------------------ Shoreditch, 28. Dezember
    WO.ORTE.shoreditch = {
        breit: 2400, boden: 500,
        ebenen: [
            { p: .15, male(c) { himmel(c, 2400, '#5f6f8f', '#e8c9a8'); oval(c, 1500, 250, 40, 40, '#f2a071', 2.6); for (let i = 0; i < 8; i++) wolke(c, 140 + i * 310, 80 + (i * 47) % 90, .8 + (i % 3) * .2, '#c9c5cc'); } },
            { p: .5, male(c) { const r = zufall(41); for (let x = -20; x < 2400; x += 80 + r() * 30) { const b = 62 + r() * 16, h = 70 + r() * 50; haus(c, x, 430, b, h, { f: '#b9a58a', st: 2, dach: '#6b5a52', steil: .7, licht: true }); decke(c, x, 430 - h, b, .7); } } },
            { p: 1, male(c) {
                [[80, 190, 240, '#8c2f2b', 3], [300, 180, 200, 0, 7], [980, 200, 250, '#35524a', 9], [2130, 200, 230, '#b98b2f', 4]].forEach(q => { haus(c, q[0], 458, q[1], q[2], { f: '#dcc9a6', laden: q[3] || undefined, s: q[4], licht: true }); decke(c, q[0], 458 - q[2], q[1], .62); });
                theaterRund(c, 1750, 462, 1.3, false); pfad(c, [[1566, 272], [1659, 207], [1841, 207], [1934, 272], [1841, 226], [1750, 232], [1659, 226]], '#fff', 2); schild(c, 1750, 300, 170, 38, 'The Theatre', '#f7efdd', 26);
                boden(c, 2400, 458, '#e9edf2', '#c9d2dd', 6); for (let i = 0; i < 9; i++) { const x = 120 + i * 270; pfad(c, [[x - 70, 466], [x, 446, x + 70, 466]], '#fff', 2); }
                // Wagen mit Balken
                kasten(c, 1240, 408, 210, 18, '#7a4a28'); [1276, 1414].forEach(x => { oval(c, x, 448, 34, 34, '#8a5a33', 4); oval(c, x, 448, 22, 22, '#e9edf2', 2.4); for (let k = 0; k < 4; k++) { const w = k / 4 * Math.PI; strich(c, [[x - Math.cos(w) * 22, 448 - Math.sin(w) * 22], [x + Math.cos(w) * 22, 448 + Math.sin(w) * 22]], '#8a5a33', 4); } oval(c, x, 448, 6, 6, '#4b2b18', 2); }); strich(c, [[1240, 414], [1180, 440]], '#7a4a28', 9); } }
        ],
        live(c, t) { schnee(c, t, 2400, 120); }
    };

    // ------------------------------------------------ Abbau des Theatre: Teile mit Mittelpunkt und „trägt“
    // drauf: diese Teile müssen vorher weg sein
    WO.BALKEN = [
        { id: 'hut', n: 'the hut on the roof', x: 900, y: 92, drauf: [] }, { id: 'thatch', n: 'the thatched roof', x: 620, y: 176, drauf: ['hut'] }, { id: 'top', n: 'the top galleries', x: 1180, y: 236, drauf: ['thatch'] }, { id: 'heavens', n: 'the heavens', x: 900, y: 190, drauf: ['hut'] },
        { id: 'middle', n: 'the middle galleries', x: 620, y: 322, drauf: ['top'] }, { id: 'tiring', n: 'the tiring-house', x: 900, y: 300, drauf: ['heavens'] }, { id: 'ground', n: 'the ground floor', x: 1180, y: 414, drauf: ['middle'] }, { id: 'stage', n: 'the stage', x: 900, y: 434, drauf: ['tiring'] }];
    const FACH = (c, x, y, b, h) => { kasten(c, x, y, b, h, '#d9c39b', 3); [0, b / 2 - 5, b - 10].forEach(q => kasten(c, x + q, y, 10, h, '#5b3a22', 1.8)); kasten(c, x, y + h - 10, b, 10, '#5b3a22', 1.8); strich(c, [[x + 10, y + h - 10], [x + b / 2 - 5, y + 6]], '#5b3a22', 6); strich(c, [[x + b - 10, y + h - 10], [x + b / 2 + 5, y + 6]], '#5b3a22', 6); };
    const STUECK = {
        ground(c) { FACH(c, 500, 368, 240, 92); FACH(c, 1060, 368, 240, 92); }, middle(c) { FACH(c, 500, 280, 240, 88); FACH(c, 1060, 280, 240, 88); }, top(c) { FACH(c, 500, 196, 240, 84); FACH(c, 1060, 196, 240, 84); },
        thatch(c, gruen) { [[500, 0], [1060, 0]].forEach(([x]) => { pfad(c, [[x - 22, 200], [x + 70, 140], [x + 170, 140], [x + 262, 200]], '#c79a4b', 3); if (!gruen) pfad(c, [[x - 22, 200], [x + 70, 140], [x + 170, 140], [x + 262, 200], [x + 170, 162, x + 120, 166], [x + 60, 162, x - 22, 200]], '#fff', 2); }); },
        stage(c) { pfad(c, [[780, 420], [1020, 420], [1050, 462], [750, 462]], '#e0bf8e', 3); kasten(c, 750, 462, 300, 20, '#7a4a28', 3); }, tiring(c) { kasten(c, 780, 214, 240, 206, '#d9b384', 3); [780, 880, 910, 1010].forEach(x => kasten(c, x, 214, 10, 206, '#6b4226', 1.8)); kasten(c, 780, 306, 240, 10, '#6b4226', 1.8); kasten(c, 800, 236, 66, 62, '#3a2416', 2.4); kasten(c, 934, 236, 66, 62, '#3a2416', 2.4); pfad(c, [[800, 420], [800, 350], [833, 324, 866, 350], [866, 420]], '#7a4a28', 2.6); pfad(c, [[934, 420], [934, 350], [967, 324, 1000, 350], [1000, 420]], '#7a4a28', 2.6); },
        heavens(c) { pfad(c, [[752, 172], [1048, 172], [1028, 212], [772, 212]], '#23395d', 3); for (let i = 0; i < 12; i++) oval(c, 790 + i * 20, 186 + (i * 7) % 18, 2.4, 2.4, '#f4d58d', 0); [800, 984].forEach(x => kasten(c, x, 212, 16, 214, '#b5483a', 2.6, 3)); }, hut(c, gruen) { kasten(c, 836, 108, 128, 64, '#e3c79b', 3); [836, 954].forEach(x => kasten(c, x, 108, 10, 64, '#6b4226', 1.8)); pfad(c, [[820, 112], [864, 66], [936, 66], [980, 112]], '#c79a4b', 3); if (!gruen) pfad(c, [[820, 112], [864, 66], [936, 66], [980, 112], [930, 84, 900, 88], [866, 86, 820, 112]], '#fff', 2); }
    };
    const ROEM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    WO.ORTE.abbau = {
        breit: 1800, minB: 1190, boden: 512,
        ebenen: [{ p: .2, male(c) { himmel(c, 1800, '#141c38', '#4d4668'); oval(c, 1340, 92, 34, 34, '#f6eacb', 2.4); for (let i = 0; i < 50; i++) oval(c, (i * 173) % 1800, (i * 59) % 220, 1.7, 1.7, '#f6eacb', 0); } },
            { p: .6, male(c) { const r = zufall(13); for (let x = -20; x < 1800; x += 84 + r() * 26) { const b = 64 + r() * 16, h = 70 + r() * 40; haus(c, x, 450, b, h, { f: '#6f6a78', st: 2, dach: '#4a4453', holz: '#3a3140', steil: .7, licht: true }); decke(c, x, 450 - h, b, .7); } } },
            { p: 1, male(c) { boden(c, 1800, 458, '#cfd8e6', '#a5b2c8', 8); kasten(c, 480, 474, 840, 12, '#8d8069', 2.6); [[316, 0], [1316, 0]].forEach(([x]) => { kasten(c, x, 416, 170, 16, '#7a4a28'); [x + 34, x + 136].forEach(q => { oval(c, q, 452, 30, 30, '#8a5a33', 4); oval(c, q, 452, 18, 18, '#cfd8e6', 2.4); }); }); } }],
        live(c, t, b) {
            const weg = b.weg || new Set(); c.save();
            ['thatch', 'ground', 'middle', 'top', 'stage', 'tiring', 'heavens', 'hut'].forEach(k => { if (!weg.has(k)) STUECK[k](c); }); if (!weg.has('thatch')) STUECK.thatch(c);
            [...weg].forEach((k, i) => { const x = (i % 2 ? 1320 : 320) + (Math.floor(i / 2) % 2) * 14, y = 398 - Math.floor(i / 2) * 22; kasten(c, x, y, 150, 18, '#94602f', 2.6); c.fillStyle = RAND; c.font = '16px "IM Fell", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ROEM[i], x + 75, y + 10); });
            c.restore(); const g = c.createRadialGradient(900, 470, 20, 900, 470, 420); g.addColorStop(0, 'rgba(255,190,90,.28)'); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.fillRect(480, 60, 840, 480); schnee(c, t, 1800, 90);
        }
    };
    WO.ROEM = ROEM;
    // Bankside im Frühjahr 1599: gleiche Teile, anderer Platz
    WO.ORTE.aufbau = { breit: 1800, minB: 980, boden: 512, live: (c, t, b) => { const s = [...(b.weg || [])]; ['thatch', 'ground', 'middle', 'top', 'stage', 'tiring', 'heavens', 'hut'].forEach(k => { if (!s.includes(k)) STUECK[k](c, true); }); if (!s.includes('thatch')) STUECK.thatch(c, true); },
        ebenen: [{ p: .2, male(c) { himmel(c, 1800, '#9cc7d6', '#f6ead0'); [[300, 110, 1], [900, 60, .9], [1500, 120, 1.1]].forEach(q => wolke(c, q[0], q[1], q[2])); } }, { p: .5, male(c) { c.fillStyle = '#6d96a3'; c.fillRect(0, 396, 1800, 60); const r = zufall(19); for (let x = -20; x < 1800; x += 60 + r() * 22) haus(c, x, 400, 48 + r() * 12, 44 + r() * 40, { f: '#d9bf95', st: 2, dach: '#8a5a44', steil: .8 }); } },
            { p: 1, male(c) { boden(c, 1800, 452, '#9fb36f', '#7f9456', 8); kasten(c, 480, 474, 840, 12, '#8d8069', 2.6); [210, 360, 1420, 1570].forEach(x => { pfad(c, [[x - 6, 470], [x - 5, 410], [x + 5, 410], [x + 6, 470]], '#5b3a22', 2); oval(c, x, 386, 34, 38, '#7f9a5a', 2.6); }); } }] };
})();

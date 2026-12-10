/*
 * The Wooden O, Bild – zeichnet Orte und Figuren wie ein Papiertheater auf ein Canvas (alles selbst gezeichnet)
 *
 *   const b = new WO.Bild(canvas);   b.ort('bankside');   b.stelle([{ id: 'will', x: 820 }]);   b.tick(sekunden)
 *   b.portrait(canvas, 'will', 'froh')     Brustbild für den Dialog
 *   b.schirm(x, y) → CSS-Pixel            für HTML-Knöpfe über der Szene
 * Logische Höhe 540, Breite je nach Bildschirm. Feste Ebenen jedes Ortes werden einmal vorgezeichnet (schnell auf Tablets).
 * Neue Figur: Eintrag in LEUTE. Neuer Ort: Eintrag in ORTE ({ breit, minB, boden, ebenen: [{ p: Parallaxe, male(c) }], live(c, t, b) }).
 */
(function () {
    'use strict';
    const WO = window.WO = window.WO || {}, TAU = Math.PI * 2, H = 540;
    const TINTE = '#2b1a10', RAND = '#f7efdd';
    const RUHIG = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const HAUT = ['#f3cfae', '#e7b48c', '#d79b70', '#a86d46', '#7a4a2e', '#f7dcc2'], HAAR = ['#3a2417', '#6d4020', '#a4622a', '#c99a4e', '#1f1713', '#8d8378'];

    // ---------- Figuren ----------
    const LEUTE = {
        will: { haut: 0, haar: '#7a4526', stil: 'mittel', bart: 'spitz', wams: '#2f4858', aermel: '#3d5d70', hose: '#22323d', strumpf: '#8a8f86', kragen: 'weich', ring: true },
        henslowe: { haut: 1, haar: '#8d8378', stil: 'kurz', bart: 'voll', wams: '#5b2333', aermel: '#7a3246', hose: '#3a1822', strumpf: '#4a3a32', kragen: 'krause', hut: 'hoch', hutfarbe: '#241a17', bauch: 1.18, pelz: '#9a6b3f' },
        alleyn: { haut: 5, haar: '#3a2417', stil: 'mittel', bart: 'voll', wams: '#9b2226', aermel: '#d9a441', hose: '#6b1519', strumpf: '#efe6d2', kragen: 'krause', hut: 'feder', hutfarbe: '#23395d', feder: '#f7efdd', gross: 1.08, umhang: '#23395d' },
        robin: { haut: 0, haar: '#c99a4e', stil: 'lang', bart: '', wams: '#8f9aa3', aermel: '#b8c1c7', rock: '#9b2226', kragen: 'offen', gross: .84, schwert: true },
        bess: { haut: 1, haar: '#a4622a', stil: 'wild', bart: '', wams: '#6f5b3e', aermel: '#8c7650', hose: '#4b3c28', strumpf: '#6b5a44', kragen: 'offen', hut: 'flach', hutfarbe: '#54452f', gross: .84 },
        alden: { haut: 5, haar: '#6d4020', stil: 'haube', bart: '', wams: '#35524a', aermel: '#476b61', rock: '#274039', kragen: 'krause', schuerze: '#efe6d2' },
        vane: { haut: 5, haar: '#c99a4e', stil: 'locken', bart: 'spitz', wams: '#e9dcc0', aermel: '#f3ead6', hose: '#b98b2f', strumpf: '#f3ead6', kragen: 'rad', hut: 'feder', hutfarbe: '#5a2a6b', feder: '#e8674a', umhang: '#5a2a6b' },
        tom: { haut: 2, haar: '#1f1713', stil: 'kurz', bart: '', wams: '#4a6a8a', aermel: '#5c7f9f', hose: '#35506b', strumpf: '#b8a98d', kragen: 'weich', hut: 'flach', hutfarbe: '#2e455c', gross: .92 },
        preacher: { haut: 0, haar: '#8d8378', stil: 'kurz', bart: 'lang', wams: '#1f1c1b', aermel: '#2b2726', rock: '#1f1c1b', kragen: 'weich', hut: 'hoch', hutfarbe: '#141211' },
        pieman: { haut: 2, haar: '#3a2417', stil: 'kurz', bart: 'schnurr', wams: '#b5683a', aermel: '#efe6d2', hose: '#5f3a22', strumpf: '#9a8a72', kragen: 'offen', schuerze: '#f3ead6', bauch: 1.2, hut: 'muetze', hutfarbe: '#f3ead6' },
        tobias: { haut: 2, haar: '#a9a197', stil: 'kurz', bart: 'lang', wams: '#34556b', aermel: '#466b83', hose: '#2a3c49', strumpf: '#7b7466', kragen: 'offen', hut: 'flach', hutfarbe: '#8c2f2b' },
        gatekeeper: { haut: 1, haar: '#6d4020', stil: 'kurz', bart: 'voll', wams: '#7b6a54', aermel: '#93816a', hose: '#4c4032', strumpf: '#6b5f4f', kragen: 'offen', hut: 'helm', hutfarbe: '#9aa3a8', speer: true, bauch: 1.1 },
        stallwoman: { haut: 3, haar: '#1f1713', stil: 'haube', bart: '', wams: '#7d4b6b', aermel: '#93607f', rock: '#5a3550', kragen: 'weich', schuerze: '#e6d7ba' },
        harper: { haut: 1, haar: '#a9a197', stil: 'haube', bart: '', wams: '#2c2a33', aermel: '#3d3a46', rock: '#24222b', kragen: 'weich', schuerze: '#cbbd9f', brille: true },
        kyd: { haut: 5, haar: '#1f1713', stil: 'mittel', bart: 'schnurr', wams: '#4f5b4b', aermel: '#65725f', hose: '#39432f', strumpf: '#7d7a66', kragen: 'weich' },
        marlowe: { haut: 0, haar: '#8a5a2c', stil: 'locken', bart: 'schnurr', wams: '#1f1713', aermel: '#c8642b', hose: '#1f1713', strumpf: '#4a3a32', kragen: 'fein', geschlitzt: true },
        sailor: { haut: 4, haar: '#1f1713', stil: 'kurz', bart: 'voll', wams: '#35506b', aermel: '#efe6d2', hose: '#8c2f2b', strumpf: '#b8a98d', kragen: 'offen', hut: 'muetze', hutfarbe: '#8c2f2b' },
        student: { haut: 5, haar: '#c99a4e', stil: 'kurz', bart: '', wams: '#1f1c1b', aermel: '#2f2b2a', hose: '#1f1c1b', strumpf: '#4a4340', kragen: 'fein', hut: 'flach', hutfarbe: '#141211', brille: true },
        weaver: { haut: 0, haar: '#c99a4e', stil: 'mittel', bart: 'voll', wams: '#476b61', aermel: '#5c8579', hose: '#2f4a43', strumpf: '#cdbf9f', kragen: 'weich', hut: 'hoch', hutfarbe: '#2f3a36' },
        cutpurse: { haut: 1, haar: '#3a2417', stil: 'wild', bart: 'schnurr', wams: '#54452f', aermel: '#6b5a40', hose: '#3a3023', strumpf: '#5c5140', kragen: 'offen', hut: 'flach', hutfarbe: '#2b241a' },
        countess: { haut: 5, haar: '#a4622a', stil: 'locken', bart: '', wams: '#5a2a6b', aermel: '#7a458c', rock: '#431c52', kragen: 'rad', hut: 'feder', hutfarbe: '#1f1713', feder: '#f7efdd' },
        fishwife: { haut: 2, haar: '#6d4020', stil: 'haube', bart: '', wams: '#8c5a3c', aermel: '#b07a55', rock: '#54708a', kragen: 'offen', schuerze: '#cfc3a8', bauch: 1.15 },
        grandpa: { haut: 1, haar: '#b9b1a6', stil: 'kurz', bart: 'lang', wams: '#6f5b3e', aermel: '#857050', hose: '#4b3c28', strumpf: '#8a7d66', kragen: 'weich', hut: 'flach', hutfarbe: '#4b3c28', gross: .94 },
        kid: { haut: 3, haar: '#1f1713', stil: 'wild', bart: '', wams: '#93816a', aermel: '#a8977f', hose: '#5f5140', strumpf: '#8a7d66', kragen: 'offen', gross: .72 },
        anne: { haut: 0, haar: '#6d4020', stil: 'haube', bart: '', wams: '#8c5a3c', aermel: '#a36f4e', rock: '#6f4630', kragen: 'weich', schuerze: '#efe6d2' }
    };
    const ICH = {
        craft: { haut: 1, haar: '#6d4020', stil: 'mittel', bart: '', wams: '#7c8a4a', aermel: '#94a25d', hose: '#56612f', strumpf: '#b8a98d', kragen: 'weich', gross: .96 },
        stranger: { haut: 0, haar: '#c99a4e', stil: 'kurz', bart: '', wams: '#b07a2c', aermel: '#c9954a', hose: '#6e4a1c', strumpf: '#d8ccb0', kragen: 'fein', gross: .96 },
        disguise: { haut: 2, haar: '#3a2417', stil: 'mittel', bart: '', wams: '#8c4a3a', aermel: '#a7604d', hose: '#5e2f25', strumpf: '#c3b594', kragen: 'weich', hut: 'flach', hutfarbe: '#4a2620', gross: .93 }
    };
    let ich = Object.assign({}, ICH.craft);
    const wer = id => id === 'me' ? ich : LEUTE[id];

    function pfad(c, pts, f, b, offen) { c.beginPath(); pts.forEach((p, i) => p.length === 6 ? c.bezierCurveTo(...p) : p.length === 4 ? c.quadraticCurveTo(...p) : i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (!offen) c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (b !== 0) { c.strokeStyle = TINTE; c.lineWidth = b || 2.6; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
    function oval(c, x, y, a, b, f, l, w) { c.beginPath(); c.ellipse(x, y, a, b, w || 0, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (l !== 0) { c.strokeStyle = TINTE; c.lineWidth = l || 2.6; c.stroke(); } }
    function kasten(c, x, y, w, h, f, l, r) { c.beginPath(); c.roundRect(x, y, w, h, r || 0); if (f) { c.fillStyle = f; c.fill(); } if (l !== 0) { c.strokeStyle = TINTE; c.lineWidth = l || 2.6; c.lineJoin = 'round'; c.stroke(); } }
    function strich(c, pts, f, b) { c.beginPath(); pts.forEach((p, i) => p.length === 4 ? c.quadraticCurveTo(...p) : i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = f || TINTE; c.lineWidth = b || 2.4; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
    function heller(f, d) { const n = parseInt(f.slice(1), 16), g = k => Math.max(0, Math.min(255, (n >> k & 255) + d)); return 'rgb(' + g(16) + ',' + g(8) + ',' + g(0) + ')'; }

    // Füße bei (0,0), Höhe rund 300
    function figur(c, f, laune) {
        const g = f.gross || 1, bau = f.bauch || 1, haut = HAUT[f.haut];
        c.save(); c.scale(g, g);
        if (f.umhang) pfad(c, [[-44, -206], [-70, -120, -62, -62], [0, -50, 62, -62], [70, -120, 44, -206]], f.umhang);
        if (f.stil === 'lang') pfad(c, [[-27, -262], [-44, -220, -34, -176], [0, -166, 34, -176], [44, -220, 27, -262]], f.haar);
        // Beine oder Rock
        if (f.rock) {
            pfad(c, [[-24, -128], [-58, -70, -62, -6], [0, 8, 62, -6], [58, -70, 24, -128]], f.rock);
            [-34, -12, 12, 34].forEach(x => strich(c, [[x * .5, -118], [x * .95, -60, x * 1.15, -6]], 'rgba(0,0,0,.28)', 2));
            if (f.schuerze) pfad(c, [[-18, -126], [-30, -70, -30, -24], [0, -16, 30, -24], [30, -70, 18, -126]], f.schuerze, 2);
        } else {
            [-1, 1].forEach(s => { pfad(c, [[s * 5, -92], [s * 4, -50, s * 7, -8], [s * 22, -8], [s * 26, -50, s * 24, -92]], f.strumpf); pfad(c, [[s * 3, -10], [s * 3, 1], [s * 30, 1], [s * 30, -8, s * 20, -13]], '#3b2417'); });
            pfad(c, [[0, -134], [-28 * bau, -134], [-48 * bau, -104, -34, -78], [-16, -72, 0, -82], [16, -72, 34, -78], [48 * bau, -104, 28 * bau, -134]], f.hose);
            [-26, -15, 15, 26].forEach(x => strich(c, [[x * .7, -130], [x * 1.25, -104, x, -82]], 'rgba(255,255,255,.22)', 2.4));
        }
        // Arme
        [-1, 1].forEach(s => {
            pfad(c, [[s * 30 * bau, -202], [s * 60 * bau, -186, s * 54 * bau, -138], [s * 46 * bau, -118], [s * 34 * bau, -124], [s * 38 * bau, -160, s * 26, -176]], f.aermel);
            if (f.geschlitzt) [-178, -162, -146].forEach(y => strich(c, [[s * 44, y], [s * 46, y + 10]], '#f7dcc2', 3));
            oval(c, s * 45 * bau, -115, 8.5, 9.5, haut, 2.2);
        });
        if (f.speer) { strich(c, [[53, -320], [53, 0]], TINTE, 8); strich(c, [[53, -318], [53, -2]], '#8a5a33', 4); pfad(c, [[53, -350], [44, -318], [62, -318]], '#c9d1d5'); }
        if (f.stab) { strich(c, [[53, -262], [53, 0]], TINTE, 8); strich(c, [[53, -260], [53, -2]], '#fffdf5', 4.5); }
        if (f.schwert) { pfad(c, [[-47, -112], [-76, -232], [-70, -236], [-40, -116]], '#d7dee2', 2.2); strich(c, [[-58, -118], [-34, -126]], TINTE, 6); }
        // Wams
        pfad(c, [[-31 * bau, -206], [-34 * bau, -160, -25 * bau, -130], [0, -114, 25 * bau, -130], [34 * bau, -160, 31 * bau, -206], [0, -214, -31 * bau, -206]], f.wams);
        if (f.pelz) { pfad(c, [[-30 * bau, -206], [-34 * bau, -160, -27 * bau, -128], [-14, -124], [-12, -206]], f.pelz, 2); pfad(c, [[30 * bau, -206], [34 * bau, -160, 27 * bau, -128], [14, -124], [12, -206]], f.pelz, 2); }
        for (let y = -194; y < -130; y += 12) { c.beginPath(); c.arc(0, y, 2.3, 0, TAU); c.fillStyle = heller(f.wams, 70); c.fill(); }
        if (!f.rock) strich(c, [[-25 * bau, -131], [0, -120, 25 * bau, -131]], TINTE, 4);
        if (f.schuerze && !f.rock) pfad(c, [[-20, -170], [-26, -110], [0, -92, 26, -110], [20, -170]], f.schuerze, 2);
        // Hals, Kragen
        kasten(c, -8, -220, 16, 16, haut, 2, 4);
        const K = { krause: [34, 11], rad: [44, 13], fein: [27, 9] }[f.kragen];
        if (K) { oval(c, 0, -208, K[0], K[1], RAND, 2.4); for (let i = 0; i < 14; i++) { const w = i / 14 * TAU; strich(c, [[Math.cos(w) * K[0] * .5, -208 + Math.sin(w) * K[1] * .5], [Math.cos(w) * K[0] * .93, -208 + Math.sin(w) * K[1] * .93]], 'rgba(43,26,16,.45)', 1.5); } }
        else if (f.kragen === 'weich') { pfad(c, [[0, -203], [-26, -196], [-22, -213], [0, -210]], RAND, 2.2); pfad(c, [[0, -203], [26, -196], [22, -213], [0, -210]], RAND, 2.2); }
        else pfad(c, [[-12, -208], [0, -186], [12, -208]], haut, 2);
        kopf(c, f, laune, haut);
        c.restore();
    }
    function kopf(c, f, laune, haut) {
        c.save(); c.translate(0, -243);
        const haar = f.haar;
        if (f.stil === 'wild') pfad(c, [[-24, -18], [-42, -8], [-30, 2], [-40, 18], [-24, 16], [0, 10], [24, 16], [40, 18], [30, 2], [42, -8], [24, -18]], haar);
        if (f.stil === 'mittel') pfad(c, [[-25, -16], [-36, 8, -26, 24], [0, 16, 26, 24], [36, 8, 25, -16]], haar);
        if (f.stil === 'locken') [[-27, -8], [-30, 8], [-26, 22], [27, -8], [30, 8], [26, 22]].forEach(p => oval(c, p[0], p[1], 10, 10, haar, 2.2));
        [-1, 1].forEach(s => oval(c, s * 25, 2, 5, 7.5, haut, 2.2));
        if (f.ring) oval(c, -27, 11, 2.6, 2.6, '#e6b84a', 1.4);
        pfad(c, [[-24, -10], [-26, 18, -13, 30], [0, 39, 13, 30], [26, 18, 24, -10], [20, -32, 0, -33], [-20, -32, -24, -10]], haut);
        // Wangen
        c.globalAlpha = .28; oval(c, -13, 11, 6, 4, '#c2553d', 0); oval(c, 13, 11, 6, 4, '#c2553d', 0); c.globalAlpha = 1;
        // Bart
        const bf = f.bart && haar;
        if (f.bart === 'voll') pfad(c, [[-25, 4], [-25, 30, 0, 45], [25, 30, 25, 4], [16, 14, 8, 13], [0, 10, -8, 13], [-16, 14, -25, 4]], bf, 2.2);
        if (f.bart === 'lang') pfad(c, [[-25, 4], [-28, 36, 0, 66], [28, 36, 25, 4], [16, 14, 8, 13], [0, 10, -8, 13], [-16, 14, -25, 4]], bf, 2.2);
        if (f.bart === 'spitz') { pfad(c, [[-8, 27], [0, 47], [8, 27], [0, 23, -8, 27]], bf, 2); pfad(c, [[-12, 17], [0, 10, 12, 17], [6, 14, 0, 15], [-6, 14, -12, 17]], bf, 1.6); }
        if (f.bart === 'schnurr') pfad(c, [[-15, 18], [0, 9, 15, 18], [6, 15, 0, 15.5], [-6, 15, -15, 18]], bf, 1.6);
        // Augen
        const zu = laune === 'traurig', gross = laune === 'laut' || laune === 'staunt' ? 1.25 : 1;
        [-1, 1].forEach(s => {
            if (zu) strich(c, [[s * 15, 1], [s * 10, 5, s * 5, 2]], TINTE, 2.2);
            else { oval(c, s * 10, 0, 5.2, 4.4 * gross, '#fffaf0', 1.6); c.beginPath(); c.arc(s * 10 + (laune === 'skeptisch' ? 1.8 : .6), .4, 2.7, 0, TAU); c.fillStyle = TINTE; c.fill(); c.beginPath(); c.arc(s * 10 + 1.4, -.8, .9, 0, TAU); c.fillStyle = '#fff'; c.fill(); }
            const B = { wut: [-5, -11], laut: [-13, -12], staunt: [-14, -14], sorge: [-13, -8], traurig: [-11, -6], froh: [-12, -11], skeptisch: s < 0 ? [-9, -8] : [-15, -14] }[laune] || [-10, -9];
            strich(c, [[s * 5, B[0]], [s * 11, Math.min(B[0], B[1]) - 2, s * 17, B[1] + 1]], heller(haar, -18), 3.2);
        });
        if (f.brille) { [-1, 1].forEach(s => oval(c, s * 10, 1, 8, 7.5, 'rgba(255,255,255,.25)', 1.8)); strich(c, [[-2, 0], [2, 0]], TINTE, 1.8); }
        strich(c, [[1, 1], [5, 9, 0, 10]], 'rgba(43,26,16,.65)', 2);
        // Mund
        const my = 20;
        if (laune === 'froh') { pfad(c, [[-9, my - 2], [0, my + 10, 9, my - 2], [0, my + 1, -9, my - 2]], '#7c2320', 1.8); }
        else if (laune === 'laut') { oval(c, 0, my + 2, 7, 7.5, '#7c2320', 2); }
        else if (laune === 'staunt') oval(c, 0, my + 2, 4, 5, '#7c2320', 1.8);
        else if (laune === 'wut') strich(c, [[-8, my + 3], [0, my - 3, 8, my + 3]], '#7c2320', 2.6);
        else if (laune === 'traurig' || laune === 'sorge') strich(c, [[-7, my + 2], [0, my - 2, 7, my + 2]], '#7c2320', 2.4);
        else if (laune === 'skeptisch') strich(c, [[-7, my + 1], [2, my + 1, 8, my - 2]], '#7c2320', 2.4);
        else strich(c, [[-6, my], [0, my + 4, 7, my - 1]], '#7c2320', 2.4);
        // Haaransatz, Hüte
        if (f.stil !== 'haube') pfad(c, [[-25, -6], [-30, -36, 0, -41], [30, -36, 25, -6], [20, -22, 6, -25], [-12, -24, -25, -6]], haar, 2.4);
        const hf = f.hutfarbe;
        if (f.stil === 'haube') { pfad(c, [[-28, 14], [-38, -38, 0, -43], [38, -38, 28, 14], [26, -14, 0, -22], [-26, -14, -28, 14]], RAND, 2.6); strich(c, [[-27, -6], [-18, -28, 0, -30], [18, -28, 27, -6]], 'rgba(43,26,16,.3)', 1.6); }
        if (f.hut === 'hoch') { pfad(c, [[-21, -26], [-17, -66], [0, -71, 17, -66], [21, -26]], hf); pfad(c, [[-40, -25], [0, -37, 40, -25], [0, -15, -40, -25]], hf); strich(c, [[-19, -33], [0, -40, 19, -33]], '#b98b2f', 4); }
        if (f.hut === 'flach') { pfad(c, [[-31, -20], [-36, -44, 0, -46], [36, -44, 31, -20], [0, -32, -31, -20]], hf); strich(c, [[-30, -21], [0, -32, 30, -21]], heller(hf, 34), 4); }
        if (f.hut === 'feder') { strich(c, [[16, -40], [44, -78, 66, -58]], TINTE, 13); strich(c, [[16, -40], [44, -78, 66, -58]], f.feder, 8.5); pfad(c, [[-25, -26], [-24, -52, 0, -53], [26, -52, 25, -26]], hf); pfad(c, [[-38, -22], [0, -38, 40, -27], [0, -14, -38, -22]], hf); }
        if (f.hut === 'krone') { pfad(c, [[-25, -26], [-30, -56], [-14, -44], [0, -64], [14, -44], [30, -56], [25, -26], [0, -36, -25, -26]], '#e6b84a', 2.6); [[-30, -57], [0, -65], [30, -57]].forEach(q => oval(c, q[0], q[1], 3.6, 3.6, '#b5232b', 1.4)); }
        if (f.hut === 'muetze') pfad(c, [[-27, -20], [-40, -50, -12, -50], [0, -62, 14, -50], [40, -50, 27, -20], [0, -30, -27, -20]], hf);
        if (f.hut === 'helm') { pfad(c, [[-27, -18], [-24, -50, 0, -54], [24, -50, 27, -18]], hf); pfad(c, [[-42, -12], [0, -30, 42, -12], [0, -18, -42, -12]], heller(hf, -25)); strich(c, [[0, -56], [0, -24]], TINTE, 3); }
        c.restore();
    }

    // Sprite mit hellem Ausschneiderand, je Figur und Laune einmal gezeichnet
    const SP = new Map();
    function sprite(id, laune, mass) {
        const key = id + '|' + (laune || '') + '|' + mass; let s = SP.get(key); if (s) return s;
        const B = 190, HO = 390, m = mass, roh = document.createElement('canvas'); roh.width = B * m; roh.height = HO * m;
        let c = roh.getContext('2d'); c.setTransform(m, 0, 0, m, B / 2 * m, 372 * m); figur(c, wer(id), laune);
        const hell = document.createElement('canvas'); hell.width = roh.width; hell.height = roh.height; c = hell.getContext('2d');
        c.drawImage(roh, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = RAND; c.fillRect(0, 0, hell.width, hell.height);
        s = document.createElement('canvas'); s.width = roh.width; s.height = roh.height; c = s.getContext('2d');
        for (let i = 0; i < 16; i++) c.drawImage(hell, Math.cos(i / 16 * TAU) * 4.2 * m, Math.sin(i / 16 * TAU) * 4.2 * m);
        c.drawImage(roh, 0, 0); s.b = B; s.h = HO; SP.set(key, s); return s;
    }

    // ---------- Bausteine für Orte ----------
    function zufall(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
    function himmel(c, b, oben, unten) { const g = c.createLinearGradient(0, 0, 0, 430); g.addColorStop(0, oben); g.addColorStop(1, unten); c.fillStyle = g; c.fillRect(0, 0, b, H); }
    function wolke(c, x, y, s, f) { pfad(c, [[x - 70 * s, y], [x - 92 * s, y - 26 * s, x - 50 * s, y - 30 * s], [x - 36 * s, y - 62 * s, x, y - 46 * s], [x + 34 * s, y - 66 * s, x + 50 * s, y - 32 * s], [x + 92 * s, y - 28 * s, x + 70 * s, y]], f || RAND, 2.2); }
    function haus(c, x, y, b, h, o) {   // Fachwerk, Vorderkante unten bei y
        o = o || {}; const f = o.f || '#ecd9b4', holz = o.holz || '#5b3a22', st = o.st || Math.max(2, Math.round(h / 105)), sh = h / st, r = zufall(o.s || Math.round(x + b));
        const d = o.dach || '#8a4b32'; pfad(c, [[x - 12, y - h], [x + b / 2, y - h - b * (o.steil || .62)], [x + b + 12, y - h]], d); for (let i = 1; i < 5; i++) { const q = i / 5; strich(c, [[x - 12 + (b / 2 + 12) * q, y - h - b * (o.steil || .62) * q], [x + b + 12 - (b / 2 + 12) * q, y - h - b * (o.steil || .62) * q]], 'rgba(0,0,0,.16)', 2); }
        for (let i = 0; i < st; i++) {
            const u = i * 5, yy = y - sh * (i + 1); kasten(c, x - u, yy, b + 2 * u, sh, f, 2.6);
            [[x - u, 8], [x + b + u - 8, 8], [x + b / 2 - 4, 8]].forEach(q => kasten(c, q[0], yy, q[1], sh, holz, 1.6)); kasten(c, x - u, yy + sh - 8, b + 2 * u, 8, holz, 1.6);
            if (i || !o.laden) [x + b * .25, x + b * .75].forEach(fx => { const an = o.licht && r() < .7; kasten(c, fx - b * .13, yy + sh * .22, b * .26, sh * .42, an ? '#f6c453' : '#50606a', 2.2); strich(c, [[fx, yy + sh * .22], [fx, yy + sh * .64]], holz, 2); strich(c, [[fx - b * .13, yy + sh * .43], [fx + b * .13, yy + sh * .43]], holz, 2); });
            if (i) { strich(c, [[x - u + 8, yy + sh - 8], [x + b * .12, yy + sh * .2]], holz, 5); strich(c, [[x + b + u - 8, yy + sh - 8], [x + b * .88, yy + sh * .2]], holz, 5); }
        }
        if (o.laden) { kasten(c, x + 12, y - sh * .84, b * .46, sh * .56, '#3a2416', 2.4); pfad(c, [[x + 4, y - sh * .84], [x + b * .46 + 20, y - sh * .84], [x + b * .46 + 30, y - sh * .58], [x - 6, y - sh * .58]], o.laden, 2.4); kasten(c, x + 4, y - sh * .3, b * .46 + 16, 10, '#8a5a33', 2); }
        const tx = o.laden ? x + b * .66 : x + b * .5 - 17; pfad(c, [[tx, y], [tx, y - sh * .62], [tx + 17, y - sh * .8, tx + 34, y - sh * .62], [tx + 34, y]], '#4b2b18', 2.4); oval(c, tx + 27, y - sh * .34, 2.4, 2.4, '#e6b84a', 1);
    }
    function boden(c, b, y, f, f2, s) { const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, f); g.addColorStop(1, f2); c.fillStyle = g; c.fillRect(0, y, b, H - y); strich(c, [[0, y], [b, y]], TINTE, 3); const r = zufall(s || 5); for (let i = 0; i < b / 13; i++) { const x = r() * b, yy = y + 8 + r() * (H - y - 10); c.globalAlpha = .35; strich(c, [[x, yy], [x + 6 + r() * 16, yy + r() * 2]], r() > .5 ? '#3b2417' : RAND, 2); c.globalAlpha = 1; } }
    function theaterRund(c, x, y, s, fahne) {   // Theater von außen
        const p = (a, b) => [x + a * s, y + b * s];
        pfad(c, [p(-120, 0), p(-128, -150), p(-60, -164), p(60, -164), p(128, -150), p(120, 0)], '#ecd9b4'); [-120, -62, 0, 62, 112].forEach(q => kasten(c, x + (q - 5) * s, y - 156 * s, 10 * s, 156 * s, '#5b3a22', 1.6)); [-52, -104].forEach(q => strich(c, [p(-124, q), p(124, q)], '#5b3a22', 7 * s));
        [-92, -32, 32, 88].forEach(q => [-84, -134].forEach(w => kasten(c, x + (q - 8) * s, y + w * s, 16 * s, 20 * s, '#50402f', 1.8)));
        pfad(c, [p(-142, -146), p(-70, -196), p(70, -196), p(142, -146), p(0, -168)], '#c79a4b'); pfad(c, [p(-34, -190), p(-34, -222), p(34, -222), p(34, -190)], '#e3c79b'); pfad(c, [p(-46, -218), p(0, -250), p(46, -218)], '#c79a4b');
        pfad(c, [p(-24, 0), p(-24, -44), p(0, -60), p(24, -44), p(24, 0)], '#3a2416'); if (fahne) strich(c, [p(0, -250), p(0, -312)], TINTE, 5 * s);
    }
    function flagge(c, x, y, s, t) { const w = RUHIG ? 0 : Math.sin(t * 3) * 5; pfad(c, [[x, y], [x + 26 * s, y - 9 * s + w, x + 48 * s, y + 2 * s], [x + 66 * s, y + 8 * s - w, x + 86 * s, y], [x + 82 * s, y + 16 * s, x + 86 * s, y + 32 * s], [x + 66 * s, y + 42 * s - w, x + 48 * s, y + 34 * s], [x + 26 * s, y + 24 * s + w, x, y + 34 * s]], RAND, 2.2); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; oval(c, x + 42 * s + Math.cos(a) * 7 * s, y + 17 * s + Math.sin(a) * 7 * s, 5.5 * s, 5.5 * s, '#b5232b', 0); } oval(c, x + 42 * s, y + 17 * s, 4 * s, 4 * s, '#f4d58d', 0); }
    function fass(c, x, y, s) { pfad(c, [[x - 24 * s, y], [x - 34 * s, y - 34 * s, x - 24 * s, y - 68 * s], [x + 24 * s, y - 68 * s], [x + 34 * s, y - 34 * s, x + 24 * s, y]], '#94602f'); [-14, -54].forEach(q => strich(c, [[x - 28 * s, y + q * s], [x + 28 * s, y + q * s]], '#4a4a48', 5 * s)); oval(c, x, y - 68 * s, 24 * s, 6 * s, '#7a4c22', 2); }
    function kerze(c, x, y, t) { const f = RUHIG ? 0 : Math.sin(t * 9 + x) * 1.6; const g = c.createRadialGradient(x, y - 30, 4, x, y - 30, 150); g.addColorStop(0, 'rgba(255,205,110,.55)'); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.fillRect(x - 150, y - 180, 300, 300); kasten(c, x - 5, y - 24, 10, 24, RAND, 2, 2); pfad(c, [[x - 5, y - 26], [x - 7 + f, y - 36, x + f, y - 46], [x + 7 + f, y - 36, x + 5, y - 26]], '#f9b233', 1.6); kasten(c, x - 14, y - 3, 28, 6, '#b98b2f', 2, 3); }
    function dunkel(c, b, a, farbe) { c.fillStyle = farbe || 'rgba(20,14,30,' + a + ')'; c.fillRect(0, 0, b, H); }
    function bretter(c, b, y0, y1, f, linien) { c.fillStyle = f; c.fillRect(0, y0, b, y1 - y0); for (let x = 0; x < b; x += linien) strich(c, [[x, y0], [x, y1]], 'rgba(0,0,0,.22)', 2); }
    function schild(c, x, y, b, h, text, f, gr) { kasten(c, x - b / 2, y, b, h, f || '#e3c79b', 2.6, 5); c.fillStyle = TINTE; c.font = (gr || 22) + 'px "IM Fell", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; text.split('\n').forEach((z, i, a) => c.fillText(z, x, y + h * (i + .5) / a.length + 1)); }
    function ball(c, x, y, r, seed, art) {   // Kopf im Publikum: art y(ard) | g(allery) | l(ords)
        const z = zufall(seed * 97 + 11); z(); const haut = HAUT[Math.floor(z() * 6)], haar = HAAR[Math.floor(z() * 5)], kl = art === 'l' ? ['#5a2a6b', '#9b2226', '#23395d', '#b98b2f'] : art === 'g' ? ['#35524a', '#7d4b6b', '#5b2333', '#34556b', '#6f5b3e'] : ['#7b6a54', '#4a6a8a', '#8c4a3a', '#6f5b3e', '#56612f'];
        pfad(c, [[x - r * 1.35, y + r * 2.1], [x - r * 1.3, y + r * .7, x, y + r * .7], [x + r * 1.3, y + r * .7, x + r * 1.35, y + r * 2.1]], kl[Math.floor(z() * kl.length)], 1.6);
        if (art === 'l') oval(c, x, y + r * .85, r * 1.15, r * .34, RAND, 1.2); oval(c, x, y, r * .82, r, haut, 1.6);
        pfad(c, [[x - r * .86, y - r * .1], [x - r, y - r * 1.2, x, y - r * 1.2], [x + r, y - r * 1.2, x + r * .86, y - r * .1], [x, y - r * .75, x - r * .86, y - r * .1]], haar, 1.4);
        const h = z(); if (art === 'l') { pfad(c, [[x - r * 1.2, y - r * .6], [x, y - r * 1.8, x + r * 1.2, y - r * .6]], kl[Math.floor(z() * 4)], 1.5); strich(c, [[x + r * .4, y - r * 1.2], [x + r * 1.5, y - r * 2.3, x + r * 1.9, y - r * 1.3]], ['#f7efdd', '#e8674a', '#f4d58d'][Math.floor(z() * 3)], 3); }
        else if (h < .4) pfad(c, [[x - r * 1.05, y - r * .5], [x - r, y - r * 1.45, x, y - r * 1.45], [x + r, y - r * 1.45, x + r * 1.05, y - r * .5]], art === 'g' && h < .25 ? RAND : kl[Math.floor(z() * kl.length)], 1.4);
        c.fillStyle = TINTE; [-1, 1].forEach(s => { c.beginPath(); c.arc(x + s * r * .32, y + r * .05, Math.max(1, r * .1), 0, TAU); c.fill(); });
    }

    // Theater von innen: Bild playhouse.svg (1200 × 760) mittig, Umrechnung PH(x, y)
    const PHS = .7105, PHX = 900 - 600 * PHS, PH = (x, y) => [PHX + x * PHS, y * PHS];
    const haus1 = new Image(); haus1.src = 'bilder/playhouse.svg';
    const SITZE = { g: [], l: [], y: [] };
    (function () {
        for (let i = 0; i < 3; i++) { const u = [640, 505, 375][i]; [[0, 1], [1200, -1]].forEach(([o, v]) => { [[82, 62], [106, 62], [130, 62], [158, 40], [184, 40], [208, 40], [236, 18], [262, 18]].forEach(q => SITZE.g.push([o + v * q[0], u - q[1] - 14, 9.5])); }); }
        [440, 468, 496, 566, 592, 618, 646, 706, 734, 762].forEach(x => SITZE.l.push([x, 338, 10]));
        const r = zufall(31); for (let z = 0; z < 5; z++) for (let i = 0; i < 19 + z * 2; i++) { const b = 620 + z * 70; SITZE.y.push([600 - b / 2 + b * (i + .5 + (z % 2) * .3) / (19 + z * 2) + (r() - .5) * 10, 682 + z * 17, 11 + z * .9]); }
    })();
    function theaterInnen(c, t, b) {
        if (haus1.complete && haus1.naturalWidth) c.drawImage(haus1, PHX, 0, 1200 * PHS, 760 * PHS);
        if (b.fahne) { const [x, y] = PH(603, 13), w = RUHIG ? 0 : Math.sin(t * 3) * 3, s = PHS; pfad(c, [[x, y], [x + 30 * s, y - 10 * s + w, x + 58 * s, y + 3 * s], [x + 84 * s, y + 10 * s - w, x + 112 * s, y], [x + 104 * s, y + 20 * s, x + 112 * s, y + 41 * s], [x + 84 * s, y + 52 * s - w, x + 58 * s, y + 43 * s], [x + 30 * s, y + 31 * s + w, x, y + 41 * s]], RAND, 2); const q = [x + 54 * s, y + 22 * s]; if (b.fahne === 'globe') { oval(c, q[0], q[1], 11 * s, 11 * s, '#6f97a3', 1.5); oval(c, q[0] - 3 * s, q[1] - 2 * s, 5 * s, 4 * s, '#7f9a5a', 0); oval(c, q[0] + 5 * s, q[1] + 5 * s, 3.5 * s, 2.5 * s, '#7f9a5a', 0); } else { oval(c, q[0], q[1], 8 * s, 8 * s, '#d9a441', 1.5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; strich(c, [[q[0] + Math.cos(a) * 11 * s, q[1] + Math.sin(a) * 11 * s], [q[0] + Math.cos(a) * 15 * s, q[1] + Math.sin(a) * 15 * s]], '#b5683a', 1.8); } } }
        const voll = b.publikum || { g: 1, l: 1, y: 1 }, laune = b.laune || {};
        const gruppe = (k, art) => { const n = Math.round(SITZE[k].length * (voll[k] === undefined ? 1 : voll[k])), m = laune[k] === undefined ? 5 : laune[k];
            SITZE[k].forEach((q, i) => { if ((i * 7) % SITZE[k].length >= n) return; const [x, y] = PH(q[0], q[1]), an = RUHIG ? 0 : m >= 7 ? Math.abs(Math.sin(t * 5 + i * 1.3)) * 4 : m <= 2 ? Math.sin(t * 1.2 + i) * 2.4 : Math.sin(t * 1.5 + i) * .8; ball(c, x + (m <= 2 ? an : 0), y - (m <= 2 ? 0 : an), q[2] * PHS * 1.05, i + (k === 'g' ? 100 : k === 'l' ? 300 : 0), art); }); };
        gruppe('l', 'l');
        (b.buehne || []).forEach(a => { const [x, y] = PH(a.x, a.y || 592), s = sprite(a.id, a.laune, 1), q = a.q || .37, h = RUHIG ? 0 : Math.abs(Math.sin(t * (a.wild ? 9 : 2.4) + a.x)) * (a.wild ? 9 : 2), v = a.wild && !RUHIG ? Math.sin(t * 5 + a.x) * 9 : 0; c.save(); c.translate(x + v, y - h); c.rotate(a.wild && !RUHIG ? Math.sin(t * 7 + a.x) * .09 : 0); c.scale(a.um ? -q : q, q); c.drawImage(s, -s.b / 2, -372, s.b, s.h); c.restore(); });
        gruppe('g', 'g'); gruppe('y', 'y');
        if (b.blitz > 0) { c.fillStyle = 'rgba(255,240,190,' + Math.min(.7, b.blitz) + ')'; c.fillRect(0, 0, 1800, H); }
    }

    const ORTE = {
        river: {
            breit: 1800, boden: 518, vornHinten: true,
            ebenen: [
                { p: .15, male(c) { himmel(c, 1800, '#f2c998', '#fbeed2'); oval(c, 1240, 120, 46, 46, '#f4a259', 2.6); for (let i = 0; i < 16; i++) { const w = i / 16 * TAU; strich(c, [[1240 + Math.cos(w) * 56, 120 + Math.sin(w) * 56], [1240 + Math.cos(w) * 74, 120 + Math.sin(w) * 74]], '#d97b35', 4); } wolke(c, 520, 130, 1.1); wolke(c, 930, 92, .8); wolke(c, 1480, 170, 1); wolke(c, 220, 190, .9); } },
                { p: .3, male(c) { const r = zufall(9); for (let x = -20; x < 1800; x += 46 + r() * 22) haus(c, x, 352, 44 + r() * 14, 52 + r() * 46, { f: ['#d9bf95', '#cdb083', '#e1c9a2'][Math.floor(r() * 3)], st: 2, dach: ['#8a5a44', '#7a4c3a'][Math.floor(r() * 2)], steil: .8 });
                    kasten(c, 560, 178, 190, 170, '#bda782'); kasten(c, 618, 96, 74, 250, '#cbb58f'); for (let i = 0; i < 3; i++) kasten(c, 628 + i * 20, 118, 12, 54, '#6b5a44', 2, 6); [570, 596, 706, 730].forEach(x => kasten(c, x, 220, 14, 60, '#6b5a44', 2, 7)); pfad(c, [[612, 98], [612, 84], [624, 84], [624, 92], [642, 92], [642, 84], [668, 84], [668, 92], [686, 92], [686, 84], [698, 84], [698, 98]], '#cbb58f');
                    [[300, 190], [880, 210], [1010, 180], [1400, 200], [1620, 190]].forEach(q => { kasten(c, q[0] - 13, q[1] + 40, 26, 130, '#c5ad84'); pfad(c, [[q[0] - 17, q[1] + 42], [q[0], q[1] - 40], [q[0] + 17, q[1] + 42]], '#8a5a44'); }); } },
                { p: .55, male(c) { c.fillStyle = '#6f97a3'; c.fillRect(0, 344, 1800, 200); strich(c, [[0, 344], [1800, 344]], TINTE, 3);
                    for (let x = 1010; x < 1800; x += 78) { pfad(c, [[x, 396], [x, 340], [x + 39, 312, x + 78, 340], [x + 78, 396], [x + 64, 396], [x + 62, 352, x + 39, 350], [x + 16, 352, x + 14, 396]], '#a8977c', 2.4); }
                    kasten(c, 1000, 308, 800, 18, '#b9a88c'); for (let x = 1090; x < 1800; x += 62) haus(c, x, 308, 52, 74 + (x * 7) % 34, { f: x % 4 ? '#e6cfa6' : '#d8bb8a', st: 2, steil: .8 }); kasten(c, 1012, 196, 62, 114, '#b9a88c'); pfad(c, [[1008, 198], [1008, 182], [1022, 182], [1022, 190], [1036, 190], [1036, 182], [1050, 182], [1050, 190], [1064, 190], [1064, 182], [1078, 182], [1078, 198]], '#b9a88c'); } }
            ],
            live(c, t) { for (let z = 0; z < 5; z++) { const y = 366 + z * 24, v = RUHIG ? 0 : Math.sin(t * .8 + z) * 16, f = ['#7ea6b0', '#6d96a3', '#5d8694', '#4e7685', '#426775'][z]; const pts = [[-40, H], [-40, y]]; for (let x = -40; x < 1860; x += 60) pts.push([x + 30 + v, y - 15, x + 60 + v, y]); pts.push([1900, H]); pfad(c, pts, f, 2.2); if (z === 2) { const x = 640 + (RUHIG ? 0 : t * 12 % 700), w = RUHIG ? 0 : Math.sin(t * 1.5) * 3; c.save(); c.translate(x, y + w); pfad(c, [[-60, -14], [0, 4, 66, -18], [48, 14], [-44, 14]], '#7a4a28'); strich(c, [[-10, -8], [-10, -40]], TINTE, 4); oval(c, -10, -48, 8, 9, '#e7b48c', 2); pfad(c, [[-22, -6], [-10, -40], [2, -6]], '#34556b', 2); strich(c, [[-8, -30], [34, 20]], '#b08a55', 4); c.restore(); } } },
            vorn: { male(c) { pfad(c, [[0, H], [0, 486], [1800, 486], [1800, H]], '#8a6a45'); for (let x = 0; x < 1800; x += 64) strich(c, [[x, 488], [x - 14, H]], 'rgba(0,0,0,.3)', 2.4); [560, 760, 1130, 1330].forEach(x => { kasten(c, x, 452, 18, 60, '#5b3a22'); oval(c, x + 9, 452, 11, 5, '#8a5a33', 2.2); }); } }
        },
        bridge: {
            breit: 1800, boden: 500,
            ebenen: [
                { p: .15, male(c) { himmel(c, 1800, '#c9d4d3', '#f1e6cd'); wolke(c, 420, 120, 1.1, '#e4e3d8'); wolke(c, 1000, 80, 1, '#e4e3d8'); wolke(c, 1440, 150, 1.2, '#e4e3d8'); } },
                { p: .8, male(c) { haus(c, 180, 462, 170, 250, { f: '#e6cfa6', laden: '#8c2f2b', s: 4 }); haus(c, 372, 462, 180, 286, { f: '#d8bb8a', laden: '#35524a', s: 8 }); haus(c, 1250, 462, 180, 270, { f: '#ecd9b4', laden: '#23395d', s: 3 }); haus(c, 1450, 462, 190, 240, { f: '#dcc294', s: 14 });
                    kasten(c, 700, 150, 400, 312, '#b3a288'); for (let y = 168, i = 0; y < 460; y += 26, i++) for (let x = 700 + (i % 2) * 24; x < 1096; x += 48) kasten(c, x, y, Math.min(48, 1100 - x), 26, '', 1.1); pfad(c, [[690, 152], [690, 122], [730, 122], [730, 138], [770, 138], [770, 122], [810, 122], [810, 138], [850, 138], [850, 122], [890, 122], [890, 138], [930, 138], [930, 122], [970, 122], [970, 138], [1010, 138], [1010, 122], [1050, 122], [1050, 138], [1086, 138], [1086, 122], [1110, 122], [1110, 152]], '#b3a288');
                    pfad(c, [[800, 462], [800, 320], [900, 220, 1000, 320], [1000, 462]], '#5d5140'); for (let x = 820; x < 1000; x += 26) strich(c, [[x, 270 + Math.abs(x - 900) * .35], [x, 338]], '#2e2a25', 6); pfad(c, [[820, 462], [820, 340], [980, 340], [980, 462]], '#d7dcd2', 0); oval(c, 900, 440, 60, 14, '#b9c2b5', 0);
                    [748, 812, 876, 940, 1004, 1060].forEach((x, i) => { const h = 84 + (i * 37) % 30; strich(c, [[x, 138], [x + (i % 3 - 1) * 5, 138 - h]], TINTE, 5); oval(c, x + (i % 3 - 1) * 5, 130 - h, 11, 14, '#8f8672', 2.4); oval(c, x + (i % 3 - 1) * 5 - 4, 128 - h, 2.6, 3, TINTE, 0); oval(c, x + (i % 3 - 1) * 5 + 4, 128 - h, 2.6, 3, TINTE, 0); }); } },
                { p: 1, male(c) { boden(c, 1800, 462, '#a99877', '#7f6d50', 12); } }
            ],
            live(c, t) { [[820, 70, 1], [1010, 44, 1.3], [900, 24, .8]].forEach((q, i) => { const x = q[0] + (RUHIG ? 0 : Math.sin(t * .5 + i * 2) * 60), y = q[1] + (RUHIG ? 0 : Math.cos(t * .7 + i) * 10), f = RUHIG ? 5 : Math.sin(t * 6 + i) * 7; strich(c, [[x - 15 * q[2], y - f], [x - 6, y - 6, x, y], [x + 6, y - 6, x + 15 * q[2], y - f]], TINTE, 4); }); }
        },
        bankside: {
            breit: 2900, boden: 498,
            ebenen: [
                { p: .12, male(c) { himmel(c, 2900, '#a9cbd2', '#f6ead0'); for (let i = 0; i < 9; i++) wolke(c, 160 + i * 320, 90 + (i * 53) % 90, .8 + (i % 3) * .2); } },
                { p: .45, male(c) { const r = zufall(21); for (let x = 400; x < 2600; x += 60 + r() * 30) haus(c, x, 420, 56 + r() * 16, 64 + r() * 46, { f: '#cdb083', st: 2, dach: '#7f6a55', steil: .7 }); theaterRund(c, 1730, 420, .8); for (let i = 0; i < 18; i++) { const x = 360 + i * 130; pfad(c, [[x - 5, 424], [x - 4, 380], [x + 4, 380], [x + 5, 424]], '#5b3a22', 2); oval(c, x, 360, 26, 30, i % 2 ? '#7f9a5a' : '#8fa863', 2.4); } } },
                { p: 1, male(c) {
                    haus(c, 60, 456, 190, 250, { f: '#e6cfa6', laden: '#8c2f2b', s: 2 }); haus(c, 274, 456, 170, 210, { f: '#dcc294', s: 6, dach: '#7a4c3a' }); haus(c, 470, 456, 200, 270, { f: '#ecd9b4', laden: '#b98b2f', s: 11 });
                    haus(c, 960, 456, 180, 230, { f: '#e2c798', s: 5, dach: '#7a4c3a' }); haus(c, 1170, 456, 200, 262, { f: '#e6cfa6', laden: '#35524a', s: 9 });
                    haus(c, 1900, 456, 210, 250, { f: '#dcc294', laden: '#7d4b6b', s: 13 }); strich(c, [[1946, 280], [1990, 280]], TINTE, 5); schild(c, 1985, 284, 96, 60, 'The\nElephant', '#f7efdd', 21);
                    theaterRund(c, 2560, 462, 1.36, true); schild(c, 2560, 296, 150, 38, 'The Rose', '#f7efdd', 28);
                    boden(c, 2900, 456, '#b99d70', '#8b7147', 7);
                    // Pastetenstand
                    kasten(c, 566, 400, 8, 84, '#5b3a22'); kasten(c, 706, 400, 8, 84, '#5b3a22'); pfad(c, [[548, 388], [732, 388], [716, 350], [564, 350]], '#c8642b'); kasten(c, 556, 432, 168, 14, '#8a5a33'); [590, 625, 660, 692].forEach(x => { oval(c, x, 426, 15, 8, '#d9a441', 2.2); });
                    // Pfosten mit Aushang
                    kasten(c, 846, 300, 16, 186, '#6b4226'); kasten(c, 812, 310, 84, 112, RAND, 2.4); for (let i = 0; i < 6; i++) strich(c, [[824, 330 + i * 15], [884 - (i * 17) % 22, 330 + i * 15]], 'rgba(43,26,16,.7)', i ? 2.4 : 5);
                    // Trödel
                    kasten(c, 1218, 424, 150, 12, '#8a5a33'); strich(c, [[1208, 356], [1382, 356]], TINTE, 5); [['#5a2a6b', 1230], ['#9b2226', 1264], ['#b98b2f', 1300], ['#35524a', 1338]].forEach(q => pfad(c, [[q[1] - 14, 360], [q[1] + 14, 360], [q[1] + 19, 414], [q[1] - 19, 414]], q[0], 2.4)); [[1234, 422], [1276, 420], [1318, 422]].forEach(q => oval(c, q[0], q[1], 17, 6, '#4a2620', 2.2));
                    // Predigerkiste
                    kasten(c, 1520, 462, 96, 34, '#94602f'); strich(c, [[1520, 479], [1616, 479]], TINTE, 2); } }
            ],
            live(c, t) { flagge(c, 2560, 462 - 312 * 1.36 + 2, 1.1, t); }
        },
        playhouse: {
            breit: 1800, minB: 830, boden: 520,
            ebenen: [{ p: .2, male(c) { himmel(c, 1800, '#a9cbd2', '#f3e7cc'); wolke(c, 300, 130, 1); wolke(c, 1120, 70, .8); wolke(c, 1560, 150, 1.1); wolke(c, 700, 60, .7); } }, { p: .9, male(c) { const r = zufall(17); for (let x = -20; x < 1800; x += 70 + r() * 20) haus(c, x, 480, 66 + r() * 14, 80 + r() * 60, { f: '#cdb083', st: 2, dach: '#7f6a55', steil: .7 }); boden(c, 1800, 462, '#8f6f49', '#7a5c38', 3); } }],
            live: theaterInnen
        },
        tiring: {
            breit: 1800, boden: 505,
            ebenen: [{ p: 1, male(c) {
                bretter(c, 1800, 0, 455, '#8a5f3a', 62); for (let x = 120; x < 1800; x += 310) kasten(c, x, 0, 24, 456, '#5b3a22'); kasten(c, 0, 96, 1800, 20, '#5b3a22');
                kasten(c, 470, 178, 320, 8, '#3a2416'); [['#9b2226', 500], ['#e9dcc0', 546], ['#23395d', 594], ['#b98b2f', 642], ['#35524a', 690], ['#5a2a6b', 740]].forEach((q, i) => { strich(c, [[q[1], 186], [q[1], 200]], TINTE, 3); pfad(c, [[q[1] - 12, 200], [q[1] + 12, 200], [q[1] + 22, 330 + (i % 2) * 30], [q[1] - 22, 330 + (i % 2) * 30]], q[0]); strich(c, [[q[1], 212], [q[1], 322]], 'rgba(255,255,255,.3)', 3); });
                pfad(c, [[1030, 455], [1030, 150], [1130, 108, 1230, 150], [1230, 455]], '#241510'); pfad(c, [[1030, 150], [1080, 128], [1104, 300, 1078, 455], [1030, 455]], '#9b2226'); pfad(c, [[1230, 150], [1180, 128], [1156, 300, 1182, 455], [1230, 455]], '#9b2226'); const g = c.createLinearGradient(1090, 0, 1170, 0); g.addColorStop(0, 'rgba(255,235,180,.0)'); g.addColorStop(.5, 'rgba(255,235,180,.9)'); g.addColorStop(1, 'rgba(255,235,180,0)'); c.fillStyle = g; c.fillRect(1092, 140, 76, 315);
                kasten(c, 250, 250, 190, 10, '#5b3a22'); [[278, '#e6b84a'], [330, '#9aa3a8']].forEach(q => pfad(c, [[q[0] - 20, 248], [q[0] - 24, 220], [q[0] - 10, 234], [q[0], 214], [q[0] + 10, 234], [q[0] + 24, 220], [q[0] + 20, 248]], q[1])); oval(c, 396, 230, 17, 18, '#efe6d2'); oval(c, 390, 230, 4, 5, TINTE, 0); oval(c, 402, 230, 4, 5, TINTE, 0); strich(c, [[390, 243], [402, 243]], TINTE, 2.4);
                kasten(c, 1330, 150, 170, 220, '#e3c79b'); schild(c, 1415, 158, 150, 34, 'THE PLOT', '#f7efdd', 20); for (let i = 0; i < 9; i++) strich(c, [[1346, 212 + i * 16], [1480 - (i * 31) % 50, 212 + i * 16]], 'rgba(43,26,16,.6)', 2.4);
                boden(c, 1800, 455, '#a97d48', '#7a5630', 4); for (let x = 0; x < 1800; x += 90) strich(c, [[x, 456], [x - 40, H]], 'rgba(0,0,0,.25)', 2);
                kasten(c, 560, 430, 170, 62, '#7a4a28', 3, 4); kasten(c, 552, 416, 186, 20, '#8a5a33', 3, 4); kasten(c, 636, 440, 20, 18, '#e6b84a', 2); fass(c, 1300, 500, .95); fass(c, 420, 498, .9); } }]
        },
        office: {
            breit: 1800, boden: 515,
            ebenen: [{ p: 1, male(c) {
                bretter(c, 1800, 0, 460, '#6d4a31', 74); kasten(c, 0, 320, 1800, 140, '#553723'); kasten(c, 620, 92, 130, 160, '#e9b872'); strich(c, [[685, 92], [685, 252]], TINTE, 5); strich(c, [[620, 172], [750, 172]], TINTE, 5); kasten(c, 606, 80, 158, 12, '#3f2818'); kasten(c, 606, 252, 158, 14, '#3f2818');
                kasten(c, 1050, 110, 260, 12, '#3f2818'); kasten(c, 1050, 206, 260, 12, '#3f2818'); const r = zufall(3); [110, 206].forEach(y => { let x = 1060; while (x < 1290) { const w = 12 + r() * 12, h = 46 + r() * 28; kasten(c, x, y - h, w, h, ['#9b2226', '#35524a', '#b98b2f', '#5b2333', '#34556b'][Math.floor(r() * 5)], 2); x += w + 1; } });
                boden(c, 1800, 460, '#7a5630', '#553a20', 8); } }],
            live(c, t) { kerze(c, 1010, 372, t); },
            vorn: { male(c) { kasten(c, 640, 396, 520, 26, '#8a5a33', 3, 4); kasten(c, 664, 420, 472, 120, '#6b4226'); for (let i = 0; i < 7; i++) strich(c, [[670 + i * 68, 424], [670 + i * 68, H]], 'rgba(0,0,0,.25)', 2); const r = zufall(6); [760, 800, 838, 880].forEach((x, j) => { for (let i = 0; i < 4 + j * 2; i++) oval(c, x + (r() - .5) * 3, 392 - i * 5, 15, 5, j % 2 ? '#d9a441' : '#cfd6d8', 1.8); }); pfad(c, [[906, 394], [906, 378], [962, 370], [1018 - 30, 378], [988, 394]], RAND, 2.4); oval(c, 712, 378, 24, 20, '#7f9a5a'); kasten(c, 704, 361, 16, 4, TINTE, 0); } }
        },
        tavern: {
            breit: 2000, boden: 505,
            ebenen: [{ p: 1, male(c) {
                bretter(c, 2000, 0, 458, '#7a5233', 80); kasten(c, 0, 330, 2000, 128, '#5e3c24'); for (let x = 60; x < 2000; x += 380) { kasten(c, x, 0, 30, 458, '#4a2d1a'); } kasten(c, 0, 60, 2000, 26, '#4a2d1a');
                pfad(c, [[250, 458], [250, 150], [290, 110], [530, 110], [570, 150], [570, 458]], '#8d8069'); pfad(c, [[310, 458], [310, 290], [410, 220, 510, 290], [510, 458]], '#1f1410'); kasten(c, 236, 196, 348, 20, '#6f6350');
                [[760, 170], [1280, 170]].forEach(q => { kasten(c, q[0], q[1], 120, 120, '#1f2b3d'); strich(c, [[q[0] + 60, q[1]], [q[0] + 60, q[1] + 120]], TINTE, 5); strich(c, [[q[0], q[1] + 60], [q[0] + 120, q[1] + 60]], TINTE, 5); });
                kasten(c, 930, 150, 280, 10, '#3a2416'); for (let i = 0; i < 8; i++) { const x = 946 + i * 33; kasten(c, x, 122, 20, 28, '#9aa3a8', 2, 3); strich(c, [[x + 20, 128], [x + 28, 136, x + 20, 144]], TINTE, 3); }
                [1640, 1720, 1800].forEach(x => fass(c, x, 458, 1.25)); boden(c, 2000, 458, '#8d683f', '#5f4325', 15); } }],
            live(c, t) { const f = k => RUHIG ? 0 : Math.sin(t * 7 + k) * 8; const g = c.createRadialGradient(410, 400, 20, 410, 400, 420); g.addColorStop(0, 'rgba(255,170,70,.5)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 900, H); [[372, 46, '#e8674a'], [410, 74, '#f4a259'], [446, 52, '#e8674a'], [412, 40, '#f9d56e']].forEach((q, i) => pfad(c, [[q[0] - 24, 450], [q[0] - 22 + f(i), 450 - q[1] * .7, q[0] + f(i + 2), 450 - q[1] - 14], [q[0] + 24, 450 - q[1] * .6, q[0] + 24, 450]], q[2], 2)); strich(c, [[350, 452], [470, 444]], '#4a2d1a', 14); },
            vorn: { male(c) { [[780, 1], [1180, 2], [1560, 3]].forEach(q => { kasten(c, q[0] - 92, 462, 184, 18, '#94602f', 3, 4); kasten(c, q[0] - 74, 480, 14, 60, '#6b4226'); kasten(c, q[0] + 60, 480, 14, 60, '#6b4226'); kasten(c, q[0] - 30, 436, 20, 26, '#9aa3a8', 2, 3); kasten(c, q[0] + 26, 440, 18, 22, '#b98b2f', 2, 3); if (q[1] > 1) pfad(c, [[q[0] - 4, 460], [q[0] + 2, 448], [q[0] + 24, 448], [q[0] + 20, 460]], RAND, 2); }); } }
        },
        pauls: {
            breit: 1800, boden: 500,
            ebenen: [
                { p: .15, male(c) { himmel(c, 1800, '#b9bcc0', '#e9ddc5'); wolke(c, 400, 100, 1.2, '#d5d3cb'); wolke(c, 1000, 70, 1, '#d5d3cb'); wolke(c, 1500, 130, 1.1, '#d5d3cb'); } },
                { p: .6, male(c) { kasten(c, 380, 120, 1040, 340, '#a99c84'); for (let x = 400; x < 1400; x += 84) { kasten(c, x - 8, 92, 18, 368, '#b9ac93'); pfad(c, [[x - 8, 94], [x + 1, 62], [x + 10, 94]], '#b9ac93', 2.2); pfad(c, [[x + 24, 380], [x + 24, 220], [x + 43, 178, x + 62, 220], [x + 62, 380]], '#59616a', 2.4); strich(c, [[x + 43, 200], [x + 43, 380]], TINTE, 2); strich(c, [[x + 24, 280], [x + 62, 280]], TINTE, 2); } } },
                { p: 1, male(c) { haus(c, 180, 458, 190, 240, { f: '#dcc294', s: 4 }); // Haus mit Pestkreuz
                    strich(c, [[262, 388], [284, 420]], '#b5232b', 7); strich(c, [[284, 388], [262, 420]], '#b5232b', 7);
                    haus(c, 1400, 458, 200, 260, { f: '#e2c798', s: 6, laden: '#34556b' }); boden(c, 1800, 458, '#a49678', '#766747', 9);
                    [[560, '#5b2333'], [1010, '#35524a']].forEach(q => { kasten(c, q[0], 300, 10, 160, '#5b3a22'); kasten(c, q[0] + 250, 300, 10, 160, '#5b3a22'); pfad(c, [[q[0] - 20, 316], [q[0] + 12, 270], [q[0] + 250, 270], [q[0] + 280, 316]], q[1]); kasten(c, q[0] - 8, 396, 276, 12, '#8a5a33'); const r = zufall(q[0]); for (let x = q[0] + 8; x < q[0] + 236; x += 34) kasten(c, x, 372 + r() * 8, 28, 24, ['#f7efdd', '#e3c79b', '#9b2226', '#23395d'][Math.floor(r() * 4)], 2); });
                    schild(c, 690, 324, 150, 32, 'J. HARPER · BOOKS', '#f7efdd', 15); } }
            ],
            live(c, t) { if (RUHIG) return; for (let i = 0; i < 14; i++) { const x = (i * 173 + t * 26) % 1900 - 40, y = (i * 91 + t * 34) % 560 - 10; c.save(); c.translate(x, y); c.rotate(t + i); pfad(c, [[-7, 0], [0, -6, 7, 0], [0, 6, -7, 0]], ['#b5683a', '#c79a4b', '#8c2f2b'][i % 3], 1.4); c.restore(); } }
        },
        chamber: {
            breit: 1800, boden: 512,
            ebenen: [{ p: 1, male(c) {
                bretter(c, 1800, 0, 470, '#4d3f4a', 84); pfad(c, [[0, 0], [620, 0], [420, 170], [0, 250]], '#3c303a'); pfad(c, [[1800, 0], [1180, 0], [1390, 170], [1800, 250]], '#3c303a');
                kasten(c, 780, 92, 240, 190, '#16213a', 3); oval(c, 960, 140, 22, 22, '#f6eacb', 2); for (let i = 0; i < 12; i++) oval(c, 796 + (i * 67) % 210, 104 + (i * 41) % 90, 1.8, 1.8, '#f6eacb', 0); for (let i = 0; i < 7; i++) pfad(c, [[780 + i * 34, 282], [780 + i * 34, 252], [797 + i * 34, 232 - (i % 3) * 8], [816 + i * 34 > 1020 ? 1020 : 814 + i * 34, 252], [816 + i * 34 > 1020 ? 1020 : 814 + i * 34, 282]], '#0e1526', 2); strich(c, [[900, 92], [900, 282]], '#6b4226', 8); strich(c, [[780, 186], [1020, 186]], '#6b4226', 8); kasten(c, 766, 282, 268, 14, '#6b4226');
                boden(c, 1800, 470, '#5f4834', '#3f2e20', 5);
                kasten(c, 320, 330, 22, 180, '#5b3a22'); kasten(c, 660, 400, 20, 110, '#5b3a22'); pfad(c, [[330, 420], [420, 398, 560, 410], [668, 420], [668, 474], [330, 474]], '#7d4b6b'); pfad(c, [[338, 420], [350, 392], [430, 392], [440, 420]], '#efe6d2');
                strich(c, [[1290, 250], [1290, 262]], TINTE, 4); pfad(c, [[1274, 262], [1306, 262], [1326, 396], [1254, 396]], '#2f4858'); } }],
            live(c, t) { kerze(c, 1118, 404, t); },
            vorn: { male(c) { kasten(c, 960, 428, 250, 18, '#8a5a33', 3, 4); kasten(c, 978, 446, 14, 94, '#6b4226'); kasten(c, 1178, 446, 14, 94, '#6b4226'); pfad(c, [[990, 428], [998, 414], [1066, 414], [1060, 428]], RAND, 2.2); strich(c, [[1012, 420], [1050, 420]], 'rgba(43,26,16,.6)', 2); kasten(c, 1150, 408, 18, 20, '#23395d', 2, 4); strich(c, [[1160, 408], [1180, 364]], '#f7efdd', 6); } }
        }
    };

    function backe(e, breit, m) {   // Ebene vorzeichnen, mit Papierschatten
        const a = document.createElement('canvas'); a.width = breit * m; a.height = H * m; let c = a.getContext('2d'); c.scale(m, m); e.male(c);
        const b = document.createElement('canvas'); b.width = a.width; b.height = a.height; c = b.getContext('2d'); c.shadowColor = 'rgba(30,16,8,.45)'; c.shadowBlur = 9 * m; c.shadowOffsetY = 3 * m; c.drawImage(a, 0, 0); return b;
    }

    class Bild {
        constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.t = 0; this.leute = []; this.cam = 900; this.groesse(); }
        groesse() {
            const d = Math.min(2, window.devicePixelRatio || 1), b = this.cv.clientWidth || 960, h = this.cv.clientHeight || 540;
            this.css = [b, h]; this.cv.width = Math.round(b * d); this.cv.height = Math.round(h * d); this.f = this.cv.height / H; this.vw = b / h * H; this.mass(); if (this.o) this.klemme(true);
        }
        mass() { const m = this.o && this.o.minB || 660; this.z = Math.min(1, this.vw / m); this.bw = this.vw / this.z; }
        ort(name) {
            if (this.name === name) return; this.name = name; this.o = ORTE[name]; this.publikum = this.laune = this.fahne = null; this.wort = this.wortAn = this.weg = this.gesicht = this.ebene = this.licht = this.wut = null; this.buehne = []; this.blitz = 0;
            const m = Math.min(1.5, Math.max(1, this.f)); this.bilder = this.o.ebenen.map(e => [e.p, backe(e, this.o.breit, m)]); this.vorn = this.o.vorn ? backe(this.o.vorn, this.o.breit, m) : null;
            this.leute = []; this.mass(); this.cam = this.ziel = this.o.breit / 2; this.ein = 1; this.klemme(true);
        }
        // Figuren setzen: [{ id, x, um: nach links schauen, laune }]
        stelle(liste) {
            this.leute = liste.map(n => { const a = this.leute.find(q => q.id === n.id); return a ? Object.assign(a, { ziel: n.x, um: n.um, y: n.y || 0 }) : { id: n.id, x: n.von === undefined ? n.x : n.von, ziel: n.x, um: n.um, y: n.y || 0, ph: n.x, laune: n.laune || '' }; });
        }
        person(id) { return this.leute.find(q => q.id === id); }
        klemme(sofort) { const h = this.bw / 2, W = this.o.breit; this.ziel = W < this.bw ? W / 2 : Math.max(h, Math.min(W - h, this.ziel)); if (sofort) this.cam = this.ziel; }
        schau(x, sofort) { this.ziel = x; this.klemme(sofort); }
        schirm(x, y) { const k = this.css[1] / H * this.z; return [this.css[0] / 2 + (x - this.cam) * k, this.css[1] - (H - y) * k]; }
        welt(px) { return this.cam + (px - this.css[0] / 2) / (this.css[1] / H * this.z); }
        tick(dt) {
            if (!this.o) return; this.t += dt; const c = this.c, t = this.t, W = this.o.breit, h = this.bw / 2, k = this.f * this.z;
            this.cam += (this.ziel - this.cam) * Math.min(1, dt * 5); this.blitz = Math.max(0, (this.blitz || 0) - dt * 1.4);
            c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#a9cbd2'; c.fillRect(0, 0, this.cv.width, this.cv.height);
            const ebene = p => c.setTransform(k, 0, 0, k, (h - W / 2 - (this.cam - W / 2) * p) * k, this.cv.height - H * k);
            this.bilder.forEach(([p, b], i) => { ebene(p); if (this.z < 1 && !i) c.drawImage(b, 0, 0, b.width, 4, 0, -H * 2, W, H * 2 + 2); c.drawImage(b, 0, 0, W, H); if (this.bw > W - 2) [[0, -1], [2 * W, -1]].forEach(q => { c.save(); c.translate(q[0], 0); c.scale(q[1], 1); c.drawImage(b, 0, 0, W, H); c.restore(); }); });
            ebene(1); if (this.o.live) this.o.live(c, t, this);
            if (this.vorn && this.o.vornHinten) c.drawImage(this.vorn, 0, 0, W, H);
            this.leute.forEach(a => {
                const d = a.ziel - a.x, v = (a.id === 'me' ? 340 : 230) * dt; a.geht = Math.abs(d) > 1.5; if (a.geht) { a.x += Math.abs(d) <= v ? d : Math.sign(d) * v; a.um = d < 0; a.ph += dt * 11; } });
            [...this.leute].sort((a, b) => (a.y || 0) - (b.y || 0)).forEach(a => this.puppe(a, t));
            if (this.vorn && !this.o.vornHinten) c.drawImage(this.vorn, 0, 0, W, H);
            if (this.ein > 0) { this.ein = Math.max(0, this.ein - dt * 2.2); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(28,16,10,' + this.ein + ')'; c.fillRect(0, 0, this.cv.width, this.cv.height); }
        }
        puppe(a, t) {
            const c = this.c, s = sprite(a.id, a.laune, this.f > 1.1 ? 1.5 : 1), y = this.o.boden + (a.y || 0), hop = RUHIG ? 0 : a.geht ? Math.abs(Math.sin(a.ph)) * 9 : a.spricht ? Math.abs(Math.sin(t * 5)) * 2.5 : 0, w = RUHIG ? 0 : a.geht ? Math.sin(a.ph) * .05 : Math.sin(t * 1.3 + a.ph) * .006;
            c.save(); c.globalAlpha = .28; c.fillStyle = '#1c100a'; c.beginPath(); c.ellipse(a.x, y + 3, 50 - hop, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
            c.translate(a.x, y - hop); c.rotate(w); c.scale(a.um ? -1 : 1, 1); c.drawImage(s, -s.b / 2, -372, s.b, s.h); c.restore();
        }
        hoehe(id) { const f = wer(id); return this.o.boden - 318 * (f && f.gross || 1); }
        portrait(cv, id, laune) {
            const c = cv.getContext('2d'), B = cv.width, f = wer(id); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, B, cv.height);
            const g = c.createRadialGradient(B / 2, B * .4, B * .1, B / 2, B * .5, B * .75); g.addColorStop(0, '#f4dfb4'); g.addColorStop(1, '#c99f63'); c.fillStyle = g; c.fillRect(0, 0, B, cv.height);
            const q = B / 150 / (f.gross || 1); c.setTransform(q, 0, 0, q, B / 2, (f.hut ? 2.13 : 2.02) * B); figur(c, f, laune);
        }
        static ich(herkunft, extra) { ich = Object.assign({}, ICH[herkunft] || ICH.craft, extra || {}); [...SP.keys()].filter(k => k.indexOf('me|') === 0).forEach(k => SP.delete(k)); }
    }
    // Orte und Figuren späterer Akte: akte/orte-<n>.js (Object.assign(WO.ORTE, …), WO.malen)
    WO.ORTE = ORTE; WO.malen = { pfad, oval, kasten, strich, himmel, wolke, haus, boden, theaterRund, flagge, fass, kerze, bretter, schild, zufall, heller, sprite, ball, TINTE, RAND };
    WO.Bild = Bild; WO.LEUTE = LEUTE; WO.PH = PH; WO.RUHIG = RUHIG;
})();

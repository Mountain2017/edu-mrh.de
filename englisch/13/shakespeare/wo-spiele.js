/*
 * The Wooden O, kleine Spiele.  WO.SPIELE.<id>(ui, schritt, fertig) zeichnet ins Feld unter der Szene und ruft am Ende fertig(sterne 0–3).
 *   ui: { feld(html) → Element, bild (WO.Bild), erz (Erzaehler), kopf(canvas, id, laune), ton(name), text(markup) → HTML, marken([...]) Knöpfe auf der Szene }
 * Daten und Rechenregeln (WO.HAUS, WO.BUEHNE) sind ohne Oberfläche testbar: material/generator/pruefe-geschichte.mjs
 */
(function () {
    'use strict';
    const WO = (typeof window !== 'undefined' ? window : globalThis).WO;
    const $ = (s, r) => r.querySelector(s), $$ = (s, r) => Array.from(r.querySelectorAll(s));
    const sterne = n => '<span class="sterne" role="img" aria-label="' + n + ' of 3 stars">' + [0, 1, 2].map(i => '<i class="' + (i < n ? 'an' : '') + '">★</i>').join('') + '</span>';
    const muenzen = n => n ? '<span class="muenzen" aria-label="' + n + (n === 1 ? ' penny' : ' pennies') + '">' + '<i></i>'.repeat(n) + '</span>' : '<span class="muenzen leer">nothing</span>';
    WO.sterne = sterne;

    // =================================================== Fill the House
    // ok: passende Plätze · y Hof, g Galerie, c Kissen, l Lords, x wegschicken
    WO.PLAETZE = { y: ['The yard', 1], g: ['Gallery seat', 2], c: ['Cushioned seat', 3], l: ['Lords’ room', 6], x: ['Send away', 0] };
    WO.HAUS = [
        { wer: 'tom', hand: 1, t: 'My master thinks I’m buying nails. I’ve got one penny and good legs.', ok: 'y', ja: 'Straight to the front! See you inside!', nein: 'For *that* I’d need a rich master.' },
        { wer: 'fishwife', hand: 2, t: 'I’ve stood behind my fish since four this morning. If I have to stand for one more minute, I’ll scream.', ok: 'g', ja: 'A seat! A roof! I could kiss you.', nein: 'No, love. I said: *sit*.' },
        { wer: 'vane', hand: 6, t: 'I don’t care what they play. I care who sees me. And my hat.', ok: 'l', ja: 'Above the stage. Naturally.', nein: 'Among *those* people? Do you know who I am?' },
        { wer: 'alden', hand: 3, t: 'It will rain, and my back is not what it was. Something soft, please. Threepence, not more.', ok: 'c', ja: 'You are a good child.', nein: 'Too hard for my back, or too dear for my purse.', arm: { hand: 1, t: 'My purse! Somebody has cut the strings! I have one penny left in my glove …', ok: 'y', ja: 'In the yard, then. At my age. … I will climb up to my neighbour later.', nein: 'But I have only this one penny!' } },
        { wer: 'student', hand: 2, t: 'I study law. I need to hear every word of the verse. And I’d like to keep my distance from the smell.', ok: 'g', ja: 'High and dry. Perfect.', nein: 'Two pence, I have two pence. Look at my hand.' },
        { wer: 'vane2', bild: 'student', hand: 1, t: 'My good fellow, the lords’ room! I’ll pay you next week. My word as a gentleman.', ok: 'yx', ja: 'Well! One does what one must.', nein: 'You’re a very trusting person. Thank you!' },
        { wer: 'preacher', hand: 1, t: 'I have come only to count the sinners. From close up.', ok: 'y', ja: 'Two hundred and eleven … two hundred and twelve …', nein: 'I don’t want to be comfortable! I want to be *angry*!' },
        { wer: 'kid', hand: 0, t: 'I had a penny. I did! It was in this hand.', ok: 'yx', frei: true, ja: 'Really? *Really?* I’ll tell everyone you’re the king of London!', weg: 'All right. I’ll listen at the wall. You can hear the swords from there.', nein: 'Up there? With them? I’m not allowed up there.' },
        { wer: 'cutpurse', hand: 1, t: 'One for the yard. Lovely crowd today. Nice … belts.', ok: 'x', ja: 'What? Me? Pity. You have good eyes.', nein: 'Thank you kindly. *(An hour later, four purses are missing.)*' },
        { wer: 'countess', hand: 6, t: 'You have not seen me. Nobody has. I want a room with a door and a good view of the stage.', ok: 'l', ja: 'You have a talent for not seeing people.', nein: 'Where everyone can touch my sleeve? No.' }];
    WO.ANDRANG = [['sailor', 1, 'Beer money. Quick!'], ['fishwife', 2, 'Tired feet!'], ['vane', 6, 'See my hat!'], ['grandpa', 3, 'My poor bones …'], ['weaver', 2, 'Sit, please.'], ['tom', 1, 'Me again!'], ['countess', 6, 'Shhh.'], ['student', 2, 'Good view!'], ['sailor', 1, 'Where’s the fight?'], ['grandpa', 3, 'Something soft!']];
    WO.hausSterne = (gut, n, schnell) => gut >= n - 1 ? (schnell >= 6 ? 3 : 2) : gut >= n - 3 ? 2 : 1;

    const SP = WO.SPIELE = {};
    SP.house = function (ui, _, fertig) {
        const flags = ui.erz.s.flags, liste = WO.HAUS.map(g => flags.cutWeg && g.arm ? Object.assign({}, g, g.arm) : g); let i = -1, gut = 0, kasse = 0, schnell = 0;
        const voll = () => { const a = Math.max(0, i) / liste.length; ui.bild.publikum = { y: .08 + a * .7, g: .05 + a * .7, l: a * .7 }; };
        const knoepfe = () => '<div class="plaetze">' + Object.entries(WO.PLAETZE).map(([k, p], n) => '<button type="button" data-p="' + k + '" class="' + (k === 'x' ? 'weg' : '') + '"><b>' + p[0] + '</b><span>' + (p[1] ? p[1] + 'd' : 'no entry') + '</span><kbd>' + (n + 1) + '</kbd></button>').join('') + '</div>';
        const taste = f => e => { const b = $$('[data-p]', f)[+e.key - 1]; if (b && !b.disabled && !e.target.closest('input,textarea')) { e.preventDefault(); b.click(); } };
        let hoer; const weg = () => { if (hoer) removeEventListener('keydown', hoer); hoer = null; };
        const intro = ui.feld('<div class="spielkopf"><h2>Fill the House</h2></div><p>People are queuing at the door. <strong>Read what they say, look at the money in their hand</strong>, and give them the right place.</p><ul class="preisliste"><li><b>1d</b> yard: stand, no roof</li><li><b>2d</b> gallery: a seat, a roof</li><li><b>3d</b> a seat with a cushion</li><li><b>6d</b> lords’ room: above the stage, to be seen</li></ul><button type="button" class="haupt" data-los>Open the door</button>');
        $('[data-los]', intro).onclick = naechster;
        function naechster() {
            i++; voll(); if (i >= liste.length) return andrang();
            const g = liste[i], f = ui.feld('<div class="spielkopf"><h2>Fill the House</h2><span>' + (i + 1) + ' / ' + liste.length + '</span><span class="box">Money box: <b>' + kasse + 'd</b></span></div><div class="gast"><canvas width="236" height="236" class="kopf"></canvas><div><p class="sagt">' + ui.text(g.t) + '</p><p class="hand">In the hand: ' + muenzen(g.hand) + '</p></div></div>' + knoepfe());
            ui.kopf($('canvas', f), g.bild || g.wer, g.hand ? '' : 'sorge'); weg(); hoer = taste(f); addEventListener('keydown', hoer);
            $$('[data-p]', f).forEach(b => b.onclick = () => {
                weg(); const p = b.dataset.p, r = g.ok.includes(p), abg = p === 'x' && g.weg && r; if (r) gut++;
                const zahlt = r ? Math.min(g.hand, WO.PLAETZE[p][1]) : p === 'x' ? 0 : Math.min(g.hand, 1); kasse += zahlt; if (zahlt) ui.ton('muenze');
                if (g.wer === 'kid') ui.erz.tu(p === 'y' ? { crowd: 1, flag: 'kid' } : { company: 1 });
                if (g.wer === 'cutpurse' && p !== 'x') ui.erz.tu({ crowd: -1 });
                $$('[data-p]', f).forEach(q => { q.disabled = true; if (q === b) q.classList.add(r ? 'gut' : 'falsch'); else if (!r && g.ok.includes(q.dataset.p)) q.classList.add('waere'); });
                ui.kopf($('canvas', f), g.bild || g.wer, r && !abg ? 'froh' : abg ? 'traurig' : 'wut'); $('.sagt', f).innerHTML = ui.text(abg ? g.weg : r ? g.ja : g.nein);
                const w = document.createElement('button'); w.type = 'button'; w.className = 'haupt'; w.textContent = 'Next, please!'; w.onclick = naechster; f.append(w); w.focus({ preventScroll: true });
            });
        }
        function andrang() {
            const f = ui.feld('<div class="spielkopf"><h2>The trumpet!</h2><span>right: <b>' + gut + ' / ' + liste.length + '</b></span></div><p>The play is about to begin, and suddenly <strong>everyone</strong> wants in. Thirty seconds, no small talk. Just for the glory: it can only make your result better.</p><div class="reihe"><button type="button" class="haupt" data-los>Let them come!</button><button type="button" data-nein>Close the door</button></div>');
            $('[data-nein]', f).onclick = schluss; $('[data-los]', f).onclick = () => {
                ui.ton('trompete'); let k = 0, aus = false; const ende = Date.now() + 30000;
                const uhr = setInterval(() => { const b = $('.uhr i', document); if (b) b.style.width = Math.max(0, (ende - Date.now()) / 300) + '%'; if (Date.now() > ende) stopp(); }, 200);
                const stopp = () => { if (aus) return; aus = true; clearInterval(uhr); weg(); schluss(); };
                const zeig = () => {
                    if (aus) return; if (k >= WO.ANDRANG.length) return stopp(); const [w, h, t] = WO.ANDRANG[k];
                    const f = ui.feld('<div class="spielkopf"><h2>The rush</h2><span>right: <b>' + schnell + '</b></span><span class="uhr"><i></i></span></div><div class="gast"><canvas width="236" height="236" class="kopf"></canvas><div><p class="sagt">' + t + '</p><p class="hand">In the hand: ' + muenzen(h) + '</p></div></div>' + knoepfe());
                    ui.kopf($('canvas', f), w, 'laut'); weg(); hoer = taste(f); addEventListener('keydown', hoer);
                    $$('[data-p]', f).forEach(b => b.onclick = () => { if (aus) return; $$('[data-p]', f).forEach(q => { q.disabled = true; }); if (WO.PLAETZE[b.dataset.p][1] === h) { schnell++; kasse += h; ui.ton('muenze'); b.classList.add('gut'); } else b.classList.add('falsch'); k++; setTimeout(zeig, 260); });
                }; zeig(); };
        }
        function schluss() {
            ui.bild.publikum = { y: 1, g: 1, l: 1 }; const n = WO.hausSterne(gut, liste.length, schnell);
            const f = ui.feld('<div class="spielkopf"><h2>Full house!</h2>' + sterne(n) + '</div><p><b>' + gut + '</b> of ' + liste.length + ' got the right place' + (schnell ? ', plus <b>' + schnell + '</b> in the rush' : '') + '. In your box: <b>' + kasse + ' pennies</b>.</p><p>Look at the house: the poorest stand closest to the players, the richest sit behind them.</p><button type="button" class="haupt">Continue</button>');
            $('button', f).onclick = () => fertig(n);
        }
    };

    // =================================================== The Stage-Keeper’s Round
    WO.ORTE_BUEHNE = [
        { id: 'flag', x: 655, y: 34, name: 'flag', was: 'the flag. It tells the whole town that we play today.' },
        { id: 'heavens', x: 500, y: 274, name: 'the heavens', was: 'the *heavens*: a painted roof. It keeps players and costumes dry.' },
        { id: 'above', x: 742, y: 342, name: 'gallery above', was: 'the gallery above the stage: balconies, city walls – and lords with money.' },
        { id: 'discovery', x: 607, y: 466, name: 'discovery space', was: 'the *discovery space*. Pull the curtain, and there is a tomb, a bed, a secret.' },
        { id: 'door', x: 466, y: 478, name: 'tiring-house door', was: 'a door to the *tiring-house*, where we change and wait.' },
        { id: 'trap', x: 600, y: 580, name: 'trapdoor', was: 'the trapdoor. Below it: hell. And some old baskets.' },
        { id: 'yard', x: 600, y: 716, name: 'the yard', was: 'the yard. The people there stand on three sides of us.' }];
    const RUNDE = [
        ['flag', 'First things first. How does a city of two hundred thousand people know that we play today?'],
        ['trap', 'Act five. A devil has to come straight out of hell. Where from?'],
        ['heavens', 'It’s starting to rain, and Alleyn’s cloak costs more than three of my plays. What saves us?'],
        ['above', 'The French stand on the *walls* of Orléans and laugh down at Talbot. Where do I put them?'],
        ['door', 'Robin has a minute and a half to turn from a soldier into a witch. Where does he run?'],
        ['discovery', 'We want to show a secret chamber, all at once, like a picture. How?'],
        ['yard', 'And now the important one. Alleyn has a secret that nobody on stage may hear. Who does he tell it to?']];
    SP.round = function (ui, _, fertig) {
        let i = 0, fehler = 0; const da = new Set();
        const marken = (klick) => ui.marken(WO.ORTE_BUEHNE.map(o => ({ x: o.x, y: o.y, ph: true, text: da.has(o.id) ? o.name : '?', klasse: da.has(o.id) ? 'gefunden' : 'frage', titel: da.has(o.id) ? o.name : 'What is this place?', klick: () => klick(o) })));
        const zeig = (antwort, laune) => {
            if (i >= RUNDE.length) { marken(() => {}); const n = fehler <= 1 ? 3 : fehler <= 4 ? 2 : 1; const f = ui.feld('<div class="spielkopf"><h2>The Stage-Keeper’s Round</h2>' + sterne(n) + '</div><div class="gast"><canvas width="236" height="236" class="kopf"></canvas><div><p class="sagt">' + ui.text(antwort) + '</p><p class="sagt">' + ui.text('And that’s all there is. No forest, no castle, no night. We have *seven places* and some words. Wait and see what words can do.') + '</p></div></div><button type="button" class="haupt">Continue</button>'); ui.kopf($('canvas', f), 'will', 'froh'); $('button', f).onclick = () => { ui.marken([]); fertig(n); }; return; }
            const [ziel, t] = RUNDE[i]; const f = ui.feld('<div class="spielkopf"><h2>The Stage-Keeper’s Round</h2><span>' + (i + 1) + ' / ' + RUNDE.length + '</span><span class="leise">Tap a place in the picture</span></div><div class="gast"><canvas width="236" height="236" class="kopf"></canvas><div>' + (antwort ? '<p class="sagt klein">' + ui.text(antwort) + '</p>' : '') + '<p class="sagt">' + ui.text(t) + '</p></div></div>');
            ui.kopf($('canvas', f), 'will', laune || '');
            marken(o => { if (o.id === ziel) { da.add(o.id); i++; ui.ton('holz'); zeig('Yes: ' + o.was, 'froh'); } else { fehler++; zeig('No, that’s ' + o.was, 'skeptisch'); } });
        };
        zeig('');
    };

    // =================================================== Hold the House
    // e: Wirkung auf [Hof, Galerie, Lords] · muede: Verlust je Szene; blind (ohne „Read the House“) kommt jedes Zeichen zu spät:
    // Dann ist das Ziel auch mit der besten Wahl nicht erreichbar (geprüft in pruefe-geschichte.mjs)
    WO.BUEHNE = { start: [5, 5, 5], muede: 1.35, blind: 2.6, ziel: 4, akte: [
        { lage: 'London. The king is dead, his heir is a child. The lords begin to quarrel.', karten: [
            { n: 'Two lords brawl in front of the Tower', z: 'Peel’d priest, dost thou command me to be shut out?', i: 'Insults, then blue coats fight tawny coats.', e: [3, 1, -1], b: ['alleyn', 'henslowe'], wild: 1 },
            { n: 'A French girl speaks about glory', z: 'Glory is like a circle in the water, / Which never ceaseth to enlarge itself / Till by broad spreading it disperse to nought.', i: 'Joan of Arc, calm and beautiful.', e: [0, 2, 3], b: ['robin'] },
            { n: 'A messenger lists all the lost towns', z: 'Guienne, Champaigne, Rheims, Rouen, Orleans, / Paris, Guysors, Poictiers, are all quite lost.', i: 'Important. And long.', e: [-2, 0, 2], b: ['tom'] }] },
        { lage: 'France. Talbot, the terror of the French, enters.', karten: [
            { n: 'Talbot throws himself into the battle', z: 'Hark, countrymen, either renew the fight, / Or tear the lions out of England’s coat!', i: 'Drums, smoke, swords, all twelve of us running in circles.', e: [4, 1, 0], b: ['alleyn', 'robin'], wild: 1 },
            { n: 'A countess sets a trap for Talbot', z: 'No, no, I am but shadow of myself.', i: 'She has locked the door. He is smiling. Why?', e: [1, 4, 1], b: ['alleyn', 'countess'] },
            { n: 'Two captains discuss the plan of attack', z: '', i: 'Maps. A lot of maps.', e: [-2, -1, 1], b: ['tom', 'weaver'] }] },
        { lage: 'Back in London. A quiet garden, a dangerous conversation.', karten: [
            { n: 'The lords choose their roses', z: 'Let him that is a true-born gentleman … / From off this brier pluck a white rose with me.', i: 'White or red? Who should be king? A war begins with two flowers.', e: [0, 1, 5], b: ['vane', 'kyd'] },
            { n: 'A duke falls in love with his prisoner', z: 'She’s beautiful, and therefore to be woo’d; / She is a woman, therefore to be won.', i: 'She answers. He isn’t listening.', e: [1, 3, 1], b: ['vane', 'countess'] },
            { n: 'Another sword fight', z: '', i: 'Nobody knows who is fighting whom. But it’s loud.', e: [2, -2, -2], b: ['tom', 'kyd'], wild: 1 }] },
        { lage: 'France again. It is getting dark for both sides.', karten: [
            { n: 'Joan calls up her devils', z: 'Now, ye familiar spirits that are cull’d / Out of the powerful regions under earth, / Help me this once!', i: 'Trapdoor, smoke, thunder. The devils shake their heads.', e: [4, 2, 1], b: ['robin'], blitz: 1 },
            { n: 'Talbot begs his son to run away', z: 'Fly, to revenge my death if I be slain. / – He that flies so will ne’er return again.', i: 'The boy stays.', e: [1, 4, 1], b: ['alleyn', 'tom'] },
            { n: 'A lord asks another lord for horses', z: '', i: 'He does not get any. It takes two scenes.', e: [-1, 0, 3], b: ['vane', 'kyd'] }] },
        { lage: 'The last scene before the end. What do they take home?', karten: [
            { n: 'Talbot holds his dead son', z: 'Soldiers, adieu! I have what I would have, / Now my old arms are young John Talbot’s grave.', i: 'No swords, no smoke. Only a father.', e: [3, 5, 3], b: ['alleyn'] },
            { n: 'The ambassadors sign the peace', z: '', i: 'Everyone shakes hands. Everyone is lying.', e: [-2, 0, 3], b: ['vane', 'henslowe'] },
            { n: 'One more big battle', z: '', i: 'Because the first one worked so well.', e: [2, -2, -2], b: ['tom', 'robin'], wild: 1 }] }] };
    WO.buehneSchritt = (st, e, blind) => st.map((v, i) => Math.max(0, Math.min(10, v - WO.BUEHNE[blind ? 'blind' : 'muede'] + e[i])));
    WO.buehneSterne = st => { const m = Math.min(...st); return m >= 6 ? 3 : m >= 5 ? 2 : m >= WO.BUEHNE.ziel ? 1 : 0; };
    const GRUPPE = [['The yard', 'y'], ['The gallery', 'g'], ['The lords', 'l']];
    const wort = v => v <= 1 ? 'leaving' : v < 4 ? 'restless' : v < 6.5 ? 'listening' : v < 9 ? 'gripped' : 'on their feet';
    SP.hold = function (ui, _, fertig) {
        const B = WO.BUEHNE, sieht = ui.erz.s.kann.includes('read'); let st = B.start.slice(), i = 0, alt = null;
        const bild = k => { ui.bild.laune = { y: st[0], g: st[1], l: st[2] }; ui.bild.buehne = k ? k.b.map((id, n) => ({ id, x: k.b.length > 1 ? 540 + n * 120 : 600, um: n > 0, wild: k.wild, laune: k.wild ? 'laut' : '' })) : []; if (k && k.blitz) ui.bild.blitz = 1; };
        const balken = () => sieht ? '<div class="balken">' + GRUPPE.map(([n], k) => '<div class="' + (st[k] < B.ziel ? 'tief' : '') + '"><b>' + n + '</b><span class="lauf"><i style="width:' + st[k] * 10 + '%"></i><u style="left:' + B.ziel * 10 + '%"></u></span><em>' + wort(st[k]) + (alt ? ' ' + (st[k] > alt[k] + .1 ? '▲' : st[k] < alt[k] - .1 ? '▼' : '') : '') + '</em></div>').join('') + '</div>' : '<p class="blind">From behind the curtain you hear two thousand people. <em>' + (Math.min(...st) < 3 ? 'Somewhere, nuts are flying.' : 'Is that laughter? Or coughing?') + '</em> You can’t tell who it is.</p>';
        function runde() {
            if (i >= B.akte.length) return schluss(); const a = B.akte[i];
            const f = ui.feld('<div class="spielkopf"><h2>Hold the House</h2><span>scene ' + (i + 1) + ' / ' + B.akte.length + '</span></div>' + balken() + '<p class="lage">' + a.lage + ' <strong>What shall we give them next?</strong></p><div class="szenen">' + a.karten.map((k, n) => '<button type="button" data-k="' + n + '"><b>' + k.n + '</b>' + (k.z ? '<q>' + k.z.replace(/ \/ /g, '<br>') + '</q>' : '') + '<small>' + k.i + '</small></button>').join('') + '</div>');
            $$('[data-k]', f).forEach(b => b.onclick = () => {
                const k = a.karten[+b.dataset.k]; alt = st; st = WO.buehneSchritt(st, k.e, !sieht); i++; bild(k); ui.ton(k.wild ? 'schwert' : k.blitz ? 'donner' : 'holz');
                const beste = k.e.indexOf(Math.max(...k.e)), schl = st.indexOf(Math.min(...st));
                const s = sieht ? (k.e[beste] >= 3 ? GRUPPE[beste][0] + (beste === 2 ? ' love it. ' : ' loves it. ') : 'Nobody is really moved. ') + (st[schl] < B.ziel ? GRUPPE[schl][0] + (schl === 2 ? ' are' : ' is') + ' slipping away. Give them something soon!' : 'All three are with you.') : k.e[beste] >= 4 ? 'A roar! From … somewhere. But you gave the sign a moment too late: you can’t see when they begin to slip away.' : 'Hm. Something is happening out there. By the time you hear it, it is too late.';
                const g = ui.feld('<div class="spielkopf"><h2>Hold the House</h2><span>' + k.n + '</span></div>' + balken() + '<p class="lage">' + s + '</p><button type="button" class="haupt">' + (i < B.akte.length ? 'Next scene' : 'The end') + '</button>'); $('button', g).onclick = runde; $('button', g).focus({ preventScroll: true });
            });
        }
        function schluss() {
            const n = WO.buehneSterne(st); const f = ui.feld('<div class="spielkopf"><h2>' + (n ? 'You held the house!' : 'They slipped away …') + '</h2>' + sterne(n) + '</div>' + balken() + '<p>' + (n ? 'Not one scene pleased everybody – but the <strong>mixture</strong> did.' : 'It only works if <strong>all three</strong> groups stay with you until the end.') + '</p><button type="button" class="haupt">Continue</button>');
            $('button', f).onclick = () => { ui.bild.buehne = []; fertig(n); };
        }
        bild(null); runde();
    };

    // =================================================== The Upstart Crow: Beleidigung entschlüsseln
    WO.KRAEHE = [
        { w: 'an upstart Crow', a: ['someone who has risen above his place', 'someone who gets up too early', 'a man who always dresses in black'], ich: 'Upstart. Because my father makes gloves and I have no degree.' },
        { w: 'beautified with our feathers', a: ['he only shines because he speaks lines that *we* wrote', 'he wears clothes that are too expensive', 'he is better-looking than us'], ich: 'I’m an actor. Saying other people’s lines is the *job*. But I write my own now, and that’s what he can’t stand.' },
        { w: 'his Tiger’s heart wrapped in a Player’s hide', a: ['under the skin of a harmless actor he is cruel and greedy', 'he is as brave as a tiger', 'he plays animals on stage'], ich: 'That’s *my* line. “O tiger’s heart wrapped in a woman’s hide.” He learned it by heart so that he could hit me with it.' },
        { w: 'an absolute Johannes fac totum', a: ['a Jack of all trades: he acts, writes, mends, does everything', 'a famous scholar from Holland', 'a man who cannot read Latin'], ich: 'Everything, yes. Somebody has to find page nine.' },
        { w: 'the only Shake-scene in a country', a: ['a pun on my name: he thinks he is the only star', 'he shakes with stage fright', 'he is afraid of earthquakes'], ich: 'My father’s name. In print for the first time, and it’s a joke.' }];
    SP.crow = function (ui, _, fertig) {
        const offen = new Set(WO.KRAEHE.map((_, i) => i)); let fehler = 0;
        const satz = () => 'Yes, trust them not: for there is ' + m(0) + ', ' + m(1) + ', that with ' + m(2) + ', supposes he is as well able to bombast out a blank verse as the best of you: and being ' + m(3) + ', is in his own conceit ' + m(4) + '.';
        const m = i => '<span role="button" tabindex="0" class="stelle ' + (offen.has(i) ? '' : 'klar') + '" data-i="' + i + '">' + WO.KRAEHE[i].w + '</span>';
        function seite(unten) {
            const f = ui.feld('<div class="spielkopf"><h2>You are Will. Read it.</h2><span>' + (5 - offen.size) + ' / 5 understood</span></div><blockquote class="original gross">' + satz() + '</blockquote>' + (unten || '<p class="leise">Tap each marked phrase. What is he really saying about you?</p>') + (offen.size ? '' : '<button type="button" class="haupt" data-weiter>Put the paper down</button>'));
            $$('[data-i]', f).forEach(b => b.onclick = () => frage(+b.dataset.i)); const w = $('[data-weiter]', f); if (w) w.onclick = () => fertig(fehler <= 1 ? 3 : fehler <= 3 ? 2 : 1); return f;
        }
        function frage(i) {
            const k = WO.KRAEHE[i]; if (!offen.has(i)) return seite('<p class="gedanke">' + ui.text(k.ich) + '</p>');
            const r = [0, 1, 2].sort((a, b) => ((a * 7 + i * 5) % 3) - ((b * 7 + i * 5) % 3) || a - b);
            const f = seite('<div class="deutung"><p>“' + k.w + '” means:</p>' + r.map(n => '<button type="button" data-a="' + n + '">' + ui.text(k.a[n]) + '</button>').join('') + '</div>');
            $('.stelle[data-i="' + i + '"]', f).classList.add('aktiv');
            $$('[data-a]', f).forEach(b => b.onclick = () => { if (+b.dataset.a) { fehler++; b.disabled = true; b.classList.add('falsch'); return; } offen.delete(i); ui.ton('papier'); seite('<p class="gedanke">' + ui.text(k.ich) + '</p>'); });
        }
        seite();
    };

    // =================================================== Kleiderstand
    WO.KLEIDER = [
        { id: 'kragen', n: 'A small ruff', d: 2, k: { kragen: 'krause' }, t: 'Starched. You can’t look down any more.' },
        { id: 'hut', n: 'A hat with a feather', d: 3, k: { hut: 'feder', hutfarbe: '#23395d', feder: '#e8674a' }, t: 'The feather has seen better birds.' },
        { id: 'umhang', n: 'A crimson velvet cloak', d: 3, k: { umhang: '#9b2226' }, t: 'Velvet is for gentlemen. It’s *the law*.', crown: -1 }];
    SP.kleider = function (ui, _, fertig) {
        const s = ui.erz.s; s.kleid = s.kleid || [];
        const zeig = meldung => {
            const f = ui.feld('<div class="spielkopf"><h2>Second-hand clothes</h2><span class="box">You have <b>' + s.d + 'd</b></span></div><div class="gast"><canvas width="236" height="236" class="kopf"></canvas><div class="waren">' + WO.KLEIDER.map(k => '<button type="button" data-k="' + k.id + '"' + (s.kleid.includes(k.id) || s.d < k.d ? ' disabled' : '') + '><b>' + k.n + '</b><span>' + (s.kleid.includes(k.id) ? 'yours' : k.d + 'd') + '</span></button>').join('') + '</div></div>' + (meldung ? '<p>' + ui.text(meldung) + '</p>' : '') + '<button type="button" class="haupt" data-fertig>Back to the street</button>');
            ui.kopf($('canvas', f), 'me', 'froh'); $$('[data-k]', f).forEach(b => b.onclick = () => { const k = WO.KLEIDER.find(q => q.id === b.dataset.k); ui.erz.tu({ d: -k.d, crown: k.crown || 0 }); s.kleid.push(k.id); ui.ton('muenze'); ui.ich(); zeig(k.t); });
            $('[data-fertig]', f).onclick = () => fertig(1);
        }; zeig('');
    };
})();

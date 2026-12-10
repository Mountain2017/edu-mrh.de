/*
 * Stadtfest (Informatik 12, Kapitel 4) – Oberfläche: Festkarte, Schicht, Abrechnung, Stationen kaufen
 *
 *   <div data-stadtfest></div>     braucht nebenlaeufigkeit.js, stadtfest-kern.js (Regeln, Level), stadtfest-bild.js (Canvas)
 *
 * Ablauf: Level spielen → Münzen verdienen → an einer Hürde scheitern → Station kaufen → Aufgabe in der Station lösen →
 * Fähigkeit wirkt im Spiel. Die Stationsseiten selbst sind nie gesperrt (Unterricht!); wer dort schon etwas gelöst hat,
 * bekommt die Fähigkeit beim Kauf sofort.
 * Stand in localStorage 'npStadtfest': { v: 2, muenzen, gekauft: ['4.1'], level: { 1: { s: Sterne, b: Bestes } }, ton }
 * Gelöste Aufgaben in 'npAbzeichen' (nebenlaeufigkeit.js). Testhilfe: ?muenzen=500 gibt Münzen (für Lehrkräfte).
 */
(function () {
    'use strict';
    const S = window.Stadtfest, NP = window.NP, h = NP.h, NAMEN = ['Sepp', 'Max'], TASTEN = [['1', '2', '3', '4'], ['7', '8', '9', '0']];
    // Lage auf der Festkarte in % (Breite, Höhe)
    const ORTE = { 1: [8, 85], 2: [20, 76], '4.1': [32, 84], 3: [44, 75], 4: [56, 83], 5: [68, 74], '4.2': [80, 82], 6: [91, 66], 7: [80, 55], '4.3': [67, 59], 8: [54, 51], 9: [41, 58], '4.4': [28, 52], 10: [15, 59], 11: [7, 43], '4.5': [19, 33], 12: [33, 37], 13: [47, 30] };
    const WEG = [1, 2, '4.1', 3, 4, 5, '4.2', 6, 7, '4.3', 8, 9, '4.4', 10, 11, '4.5', 12, 13];
    const FAEHIG_BILD = { jongleur: '🤹', dreamteam: '🧑‍🍳', sortiert: '🍽️', scheduler: '👓', endstaende: '🧾', ruhig: '💰', abschnitt: '🚧', schluessel: '🔒', monitor: '⚡', meisterkasse: '💶', theke: '🍽️', wecker: '🔔', puffer: '📏', graph: '🕸️', knoten: '🪢', massnahme: '🥢', philosoph: '🧘' };

    // ---------- Spielstand ----------
    function stand() { const s = NP.lies('npStadtfest', null); return s && s.v === 2 ? s : { v: 2, muenzen: 0, gekauft: [], level: {}, ton: false }; }
    const speichere = s => NP.schreib('npStadtfest', s);
    const geloest = () => NP.lies('npAbzeichen', {});
    function kann() { const s = stand(), a = geloest(), k = {}; S.STATIONEN.forEach(x => { if (s.gekauft.includes(x.nr)) x.faehigkeiten.forEach(f => { if (a[f]) k[f] = true; }); }); return k; }
    const offen = (s, id) => id === 1 || !!(s.level[id - 1] && s.level[id - 1].s > 0);
    // Münze als gezeichnetes Zeichen, weil das Emoji je nach Gerät grau ist: „@“ im Text wird zur Münze
    const mitMuenze = t => String(t).split('@').flatMap((x, i) => i ? [h('span', { cls: 'sf2-m', 'aria-label': 'Münzen' }), x] : [x]);
    const knopf = (text, cls, tun) => { const b = h('button', { type: 'button', cls: 'sf2-knopf ' + (cls || '') }, mitMuenze(text)); b.addEventListener('click', tun); return b; };
    const sternText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

    // ---------- Töne (aus, bis man sie einschaltet) ----------
    let ac = null;
    function ton(...folge) {
        if (!stand().ton) return;
        try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            folge.forEach(([f, t, d]) => { const o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + t; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.12, z); g.gain.exponentialRampToValueAtTime(.001, z + d); o.connect(g).connect(ac.destination); o.start(z); o.stop(z + d); });
        } catch (e) { /* kein Ton möglich */ }
    }
    const T = { muenze: () => ton([880, 0, .1], [1320, .07, .16]), weg: () => ton([220, 0, .2], [165, .12, .25]), verlust: () => ton([330, 0, .12], [262, .1, .12], [196, .2, .3]), brand: () => ton([140, 0, .3]), sieg: () => ton([523, 0, .15], [659, .13, .15], [784, .26, .15], [1047, .39, .4]), kauf: () => ton([659, 0, .1], [988, .1, .25]) };

    function stadtfest(box) {
        box.classList.add('sf2'); box.textContent = '';
        const q = new URLSearchParams(location.search).get('muenzen');
        if (q) { const s = stand(); s.muenzen = Math.max(s.muenzen, Math.min(5000, +q || 0)); speichere(s); }

        const buehne = h('div', { cls: 'sf2-buehne' }), leiste = h('div', { cls: 'sf2-leiste' }), dialog = h('div', { cls: 'sf2-dialog', hidden: '' }), melder = h('div', { cls: 'sf2-melder', role: 'status' });
        box.append(leiste, buehne, melder, dialog);
        let z = null, bild = null, level = null, laeuft = false, rest = 0, zuletzt = 0, tempo = 600, zweite = false, rahmen = 0, wahl = null, meldezeit = 0;

        function schliesse() { dialog.hidden = true; dialog.textContent = ''; }
        function oeffne(...teile) { dialog.textContent = ''; const k = h('div', { cls: 'sf2-fenster', role: 'dialog', 'aria-modal': 'true' }, teile.filter(Boolean)); dialog.append(k); dialog.hidden = false; const b = k.querySelector('.haupt') || k.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
        dialog.addEventListener('click', e => { if (e.target === dialog && dialog.dataset.zu !== 'nein') schliesse(); });
        function sage(t, art, dauer) { melder.textContent = t; melder.className = 'sf2-melder da ' + (art || ''); clearTimeout(meldezeit); meldezeit = setTimeout(() => { melder.className = 'sf2-melder'; }, dauer || 3800); }

        // =====================================================================
        //  Festkarte
        // =====================================================================
        function karte() {
            halt(); cancelAnimationFrame(rahmen); z = null; bild = null; schliesse(); melder.className = 'sf2-melder';
            const s = stand(), ks = kann(), sterne = S.LEVEL.reduce((a, l) => a + ((s.level[l.id] || {}).s || 0), 0);
            leiste.textContent = '';
            leiste.append(h('strong', { text: '🎪 Stadtfest' }), h('span', { cls: 'sf2-muenzen' }, mitMuenze('@ ' + s.muenzen)), h('span', { text: '★ ' + sterne + ' / ' + S.LEVEL.length * 3 }), h('span', { cls: 'sf2-platz' }), tonKnopf(), vollKnopf());
            buehne.textContent = ''; buehne.className = 'sf2-buehne karte';
            buehne.innerHTML = kartenbild();                                               // fester Text, keine Eingaben
            const stelle = (id, e) => { e.style.left = ORTE[id][0] + '%'; e.style.top = ORTE[id][1] + '%'; buehne.append(e); };
            const aktuell = S.LEVEL.find(l => offen(s, l.id) && !(s.level[l.id] || {}).s);
            S.LEVEL.forEach(l => {
                const d = s.level[l.id] || {}, auf = offen(s, l.id);
                const b = h('button', { type: 'button', cls: 'sf2-ort' + (auf ? '' : ' zu') + (d.s ? ' fertig' : '') + (aktuell === l ? ' jetzt' : ''), 'aria-label': 'Level ' + l.id + ': ' + l.name + (auf ? ', ' + (d.s || 0) + ' von 3 Sternen' : ', noch gesperrt') }, [h('span', { cls: 'sf2-nr', text: auf ? String(l.id) : '🔒' }), h('span', { cls: 'sf2-name', text: l.name }), h('span', { cls: 'sf2-sterne', text: sternText(d.s || 0) })]);
                b.addEventListener('click', () => auf ? vorLevel(l) : sage('Schaffe erst Level ' + (l.id - 1) + '.', 'info'));
                stelle(l.id, b);
            });
            S.STATIONEN.forEach(x => {
                const hat = s.gekauft.includes(x.nr), aktiv = x.faehigkeiten.filter(f => ks[f]).length;
                const b = h('button', { type: 'button', cls: 'sf2-station' + (x.bald ? ' bald' : hat ? ' hat' : s.muenzen >= x.preis ? ' kaufbar' : ''), 'aria-label': 'Station ' + x.nr + ' ' + x.name }, [h('span', { cls: 'sf2-dach' }), h('span', { cls: 'sf2-sbild', text: x.bild }), h('strong', { text: x.nr }), h('small', {}, mitMuenze(x.bald ? 'bald' : hat ? aktiv + '/' + x.faehigkeiten.length + ' 💪' : '@ ' + x.preis))]);
                b.addEventListener('click', () => station(x));
                stelle(x.nr, b);
            });
            if (!s.level[1] && !s.gesehen) { s.gesehen = true; speichere(s); willkommen(); }
        }
        function willkommen() {
            oeffne(h('h3', { text: 'Willkommen auf dem Stadtfest!' }), h('p', { text: 'Sepp hat einen Foodtruck gekauft. Arbeite dich vom Schulhof bis zum großen Feuerwerk vor.' }),
                h('ul', {}, ['Jede Schicht bringt Münzen, auch wenn du das Ziel verfehlst.', 'Irgendwann kommt ein Level, das du mit deinen Fähigkeiten nicht schaffst. Das ist Absicht.', 'Dann kaufst du mit deinen Münzen eine Station und lernst dort, was dir fehlt.'].map(t => h('li', { text: t }))), h('div', { cls: 'sf2-reihe' }, [knopf('Los geht’s', 'haupt', () => vorLevel(S.LEVEL[0]))]));
        }
        function faehigkeitenZeile() {
            const ks = Object.keys(kann());
            return h('p', { cls: 'sf2-fzeile' }, ks.length ? ['Deine Fähigkeiten: '].concat(ks.map(f => h('span', { title: NP.faehigkeit(f).wirkung, text: FAEHIG_BILD[f] + ' ' + NP.faehigkeit(f).kann }))) : ['Du hast noch keine Fähigkeiten.']);
        }
        function vorLevel(l) {
            const s = stand(), d = s.level[l.id] || {}, k = kann();
            const miete = k.ruhig && !k.theke && k.dreamteam && l.koeche === 2 ? h('input', { type: 'checkbox' }) : null;
            if (miete) { miete.checked = zweite; miete.addEventListener('change', () => { zweite = miete.checked; }); } else zweite = false;
            oeffne(h('small', { cls: 'sf2-oben', text: l.ort + ' · Level ' + l.id }), h('h3', { text: l.name }), h('p', { text: l.text }),
                h('p', { cls: 'sf2-ziel' }, ['Ziel: ', h('strong', { text: l.ziel + ' €' }), d.b ? ' · dein Bestes: ' + d.b + ' € ' + sternText(d.s || 0) : '']),
                l.koeche === 2 && !k.dreamteam ? h('p', { cls: 'sf2-warn', text: 'Für dieses Level wären zwei Köche gut. Max arbeitet erst mit, wenn du „Zweiter Koch“ kannst (Station 4.1).' }) : null,
                faehigkeitenZeile(), miete ? h('label', { cls: 'sf2-miete' }, [miete, ' zweite Kasse mieten (' + S.MIETE + ' €)']) : null,
                h('div', { cls: 'sf2-reihe' }, [knopf('▶ Schicht beginnen', 'haupt', () => spiele(l)), knopf('Zurück', '', schliesse)]));
        }
        function station(x) {
            const s = stand(), a = geloest(), hat = s.gekauft.includes(x.nr);
            if (x.bald) { oeffne(h('h3', { text: 'Station ' + x.nr + ': ' + x.name }), h('p', { text: 'Diese Station wird noch gebaut. Mit ihr kommen neue Fähigkeiten und neue Level.' }), h('div', { cls: 'sf2-reihe' }, [knopf('Zurück', 'haupt', schliesse)])); return; }
            const liste = h('ul', { cls: 'sf2-fliste' }, x.faehigkeiten.map(id => {
                const f = NP.faehigkeit(id), da = !!a[id];
                return h('li', { cls: hat && da ? 'aktiv' : '' }, [h('span', { cls: 'sf2-fbild', text: FAEHIG_BILD[id] }), h('span', {}, [h('strong', { text: f.kann }), h('span', { text: f.wirkung }), h('small', { text: hat ? (da ? '✅ gelernt und aktiv' : '📖 Aufgabe: ' + f.weg) : da ? '✔ Aufgabe schon gelöst, wirkt sofort nach dem Kauf' : '🔒 nach dem Kauf zu lernen' })]), hat && !da ? h('a', { cls: 'sf2-knopf', href: f.seite, text: 'Lernen →' }) : '']);
            }));
            const fehlt = x.preis - s.muenzen;
            oeffne(h('small', { cls: 'sf2-oben', text: hat ? 'gekauft' : 'Preis: ' + x.preis + ' Münzen · du hast ' + s.muenzen }), h('h3', { text: x.bild + ' Station ' + x.nr + ': ' + x.name }), liste,
                h('div', { cls: 'sf2-reihe' }, [
                    hat ? h('a', { cls: 'sf2-knopf haupt', href: x.seite, text: 'Zur Station →' }) : fehlt > 0 ? h('span', { cls: 'sf2-warn', text: 'Dir fehlen noch ' + fehlt + ' Münzen. Spiele ein Level noch einmal, das du schon gut kannst.' }) : knopf('Für @ ' + x.preis + ' kaufen', 'haupt', () => kaufe(x)), knopf('Zurück', '', () => { if (!z) karte(); else schliesse(); })]));
        }
        function kaufe(x) {
            const s = stand(); if (s.muenzen < x.preis || s.gekauft.includes(x.nr)) return;
            s.muenzen -= x.preis; s.gekauft.push(x.nr); speichere(s); T.kauf(); karte(); station(x);
            sage('Station ' + x.nr + ' gehört dir! Löse dort die Aufgaben, dann wirken die Fähigkeiten hier.', 'gut', 6000);
            document.dispatchEvent(new CustomEvent('stadtfest-stand'));
        }

        // =====================================================================
        //  Schicht
        // =====================================================================
        function spiele(l) {
            schliesse(); level = l; z = S.neu(l, kann()); z.zweite = zweite && !!z.kann.ruhig && !z.theke && z.koch.length === 2; wahl = null;
            buehne.textContent = ''; buehne.className = 'sf2-buehne szene';
            const cv = h('canvas', { role: 'img', 'aria-label': 'Foodtruck mit Köchen, Gästen und Kasse. Steuerung mit den Tasten 1 bis 4' + (z.koch.length > 1 ? ' für Sepp und 7 bis 0 für Max' : '') });
            buehne.append(cv); bild = new window.StadtfestBild(cv); bild.start(z);
            cv.addEventListener('pointerdown', e => {
                const t = bild.treffer(e.clientX, e.clientY); if (!t || !z) return; e.preventDefault();
                if (!laeuft) { weiter(); return; }
                if (t.kasse !== undefined) band(); else schickeAuto(t.platz);
            });
            rest = 0; weiter(); cancelAnimationFrame(rahmen); zuletzt = performance.now(); rahmen = requestAnimationFrame(schleife); zeigeLeiste();
            if (l.id === 1 && !(stand().level[1])) sage('Klicke auf eine Bestellung, um Sepp dorthin zu schicken. ✋ heißt: Hier wird ein Koch gebraucht.', 'info', 9000);
            else if (l.id === 2 && !(stand().level[2])) sage('🔥 Das Patty brät von selbst. Danach muss es gewendet werden, sonst verbrennt es.', 'info', 8000);
        }
        function weiter() { laeuft = true; zeigeLeiste(); }
        function halt() { laeuft = false; }
        function schleife(jetzt) {
            if (!z || !bild || !document.body.contains(buehne)) return;
            const dt = Math.min(.1, (jetzt - zuletzt) / 1000); zuletzt = jetzt;
            if (laeuft) { rest += dt * 1000; while (rest >= tempo && laeuft) { rest -= tempo; schritt(); if (!z) return; } }
            bild.male(z, laeuft || S.vorbei(z) ? dt : 0);
            if (!laeuft && !S.vorbei(z)) pausenbild();
            rahmen = requestAnimationFrame(schleife);
        }
        function pausenbild() { const c = bild.c; c.fillStyle = 'rgba(15,23,42,.45)'; c.fillRect(0, 0, 960, 560); bild.wort('Pause – tippen zum Weiterspielen', 480, 280, 32, '#fff'); }
        function schritt() {
            S.takt(z); bild.nachTakt(z);
            z.ereignisse.forEach(e => {
                if (e.art === 'bezahlt') T.muenze();
                else if (e.art === 'weg') { T.weg(); sage(e.schlange ? 'Die Schlange ist zu lang, ein Gast geht.' : 'Das hat zu lange gedauert, ein Gast geht.', 'schlecht'); }
                else if (e.art === 'verklemmt') { T.verlust(); sage('⛔ Verklemmt! Jeder hält, was der andere braucht. Klicke auf eines der roten Gerichte, um dort das Werkzeug zurückzulegen. Es beginnt dann von vorn.', 'schlecht', 7000); }
                else if (e.art === 'thekevoll') sage('Die Theke ist voll. Der Koch wartet mit dem Teller in der Hand.', 'info');
                else if (e.art === 'brand') { T.brand(); sage(S.G[e.typ].name + ' verbrannt! Noch einmal von vorn.', 'schlecht'); }
                else if (e.art === 'verloren') { T.verlust(); sage(z.kann.scheduler ? '💸 ' + NAMEN[e.wer] + ' rechnete mit ' + e.alt + ' €, inzwischen waren es ' + e.stand + ' €. ' + e.betrag + ' € sind weg.' : '💸 Da stimmt etwas nicht: ' + e.betrag + ' € sind einfach verschwunden.', 'schlecht', 5000); }
            });
            zeigeLeiste();
            if (S.vorbei(z)) ende();
        }
        function zeigeLeiste() {
            if (!z) return;
            const g = S.ergebnis(z), anteil = Math.max(0, Math.min(1, g / level.ziel)), zeit = Math.max(0, 1 - z.t / level.dauer);
            if (!leiste.querySelector('.sf2-hud')) {
                leiste.textContent = '';
                leiste.append(h('span', { cls: 'sf2-hud zeit' }, [h('i'), h('b')]), h('span', { cls: 'sf2-hud geld' }, [h('i'), h('b')]), h('span', { cls: 'sf2-weg' }), h('span', { cls: 'sf2-platz' }));
                const r = h('span', { cls: 'sf2-tasten' }); leiste.append(r);
                if (z.koch.length > 1) { const w = h('span', { cls: 'sf2-wahl', role: 'group', 'aria-label': 'Wer soll gehen?' }); [null, 0, 1].forEach(i => { const b = knopf(i === null ? 'Auto' : NAMEN[i], 'klein', () => { wahl = i; bild.gewaehlt = i; w.querySelectorAll('button').forEach((y, n) => y.setAttribute('aria-pressed', String([null, 0, 1][n] === i))); }); b.setAttribute('aria-pressed', String(wahl === i)); w.append(b); }); r.append(w); }
                if (z.kann.abschnitt && !z.kann.schluessel && !z.theke && z.koch.length > 1) r.append(knopf('', 'klein band', band));
                r.append(knopf('', 'klein pause', () => { laeuft ? halt() : weiter(); zeigeLeiste(); }));
                const t = h('select', { 'aria-label': 'Tempo' }, [['850', '🐢'], ['600', '🚶'], ['420', '🏃']].map(o => h('option', { value: o[0], text: o[1] }))); t.value = String(tempo); t.addEventListener('change', () => { tempo = +t.value; t.blur(); }); r.append(t, tonKnopf(), vollKnopf(), knopf('✕', 'klein', karte));
            }
            const q = s => leiste.querySelector(s);
            q('.zeit i').style.width = zeit * 100 + '%'; q('.zeit b').textContent = '⏱ ' + Math.ceil((level.dauer - z.t > 0 ? level.dauer - z.t : 0) * tempo / 1000) + ' s';
            q('.geld i').style.width = anteil * 100 + '%'; q('.geld b').textContent = '💰 ' + g + ' / ' + level.ziel + ' €'; q('.geld').classList.toggle('voll', g >= level.ziel);
            q('.sf2-weg').textContent = z.weg ? '🚶 ' + z.weg + ' weg' : '';
            q('.pause').textContent = laeuft ? '⏸' : '▶'; q('.pause').setAttribute('aria-label', laeuft ? 'Pause' : 'Weiter');
            const b = q('.band'); if (b) { b.textContent = z.band ? '🔓 freigeben' : '🚧 absperren'; b.setAttribute('aria-pressed', String(z.band)); }
        }
        function schickeKoch(k, i) {
            if (!z || !laeuft || entwirre(i)) return;
            const g = S.schicke(z, k, i);
            if (g === 'klebt') sage(NAMEN[k] + ' bleibt, bis das Gericht fertig ist. Weitergehen kann er erst mit „Verzahnen“ (Station 4.1).', 'info');
            else if (g === 'kasse') sage(NAMEN[k] + ' ist gerade an der Kasse.', 'info');
        }
        // Verklemmtes Gericht angeklickt: Werkzeug zurück (Entziehen), es beginnt von vorn
        function entwirre(i) { if (!S.verklemmt(z).includes(i)) return false; S.raeume(z, i); sage('Werkzeug zurückgelegt. Der andere kommt jetzt weiter.', 'info'); return true; }
        // Klick auf einen Platz: der gewählte Koch, sonst der freie, der am nächsten steht
        function schickeAuto(i) {
            if (!z || !z.plaetze[i] || entwirre(i)) return;
            if (z.koch.some(c => c.wo === i)) return;
            if (wahl !== null && z.koch[wahl]) { schickeKoch(wahl, i); return; }
            const wert = k => { const c = z.koch[k], o = c.wo === null ? null : z.plaetze[c.wo]; return (c.k || c.v ? 1000 : !o ? 0 : S.phase(o)[0] === 'W' ? 50 : 300) + Math.abs(bild.koch[k].x - window.StadtfestBild.PX[i]) / 20; };
            schickeKoch(z.koch.map((c, k) => k).sort((a, b) => wert(a) - wert(b))[0], i);
        }
        function band() { if (!z || !laeuft || !z.kann.abschnitt || z.kann.schluessel || z.theke || z.koch.length < 2) return; S.bandUm(z); zeigeLeiste(); }

        // =====================================================================
        //  Abrechnung
        // =====================================================================
        function ende() {
            halt();
            const s = stand(), alt = s.level[level.id] || { s: 0, b: 0 }, st = S.sterne(z), g = S.ergebnis(z), fehlt = z.bons - S.summe(z), lohn = S.lohn(z, alt.s), bonus = lohn - Math.max(0, g);
            s.muenzen += lohn; s.level[level.id] = { s: Math.max(alt.s, st), b: Math.max(alt.b, g) }; speichere(s); document.dispatchEvent(new CustomEvent('stadtfest-stand'));
            if (st) { T.sieg(); bild.konfetti(); } else T.weg();
            const l = level, k = z.kann, naechstes = S.LEVEL.find(x => x.id === l.id + 1);
            // Was hilft als Nächstes? Zuerst eine gekaufte, noch nicht gelernte Fähigkeit, sonst die Station zur Hürde
            const huerde = S.STATIONEN.find(x => x.nr === l.huerde), braucht = !st && huerde && huerde.faehigkeiten.some(f => !k[f]) ? huerde : null;
            const kopf = h('div', { cls: 'sf2-endkopf ' + (st ? 'gut' : '') }, [h('span', { cls: 'sf2-grossstern', 'aria-label': st + ' von 3 Sternen', text: sternText(st) }), h('h3', { text: st ? 'Geschafft!' : 'Das Ziel war ' + l.ziel + ' €' })]);
            const rechnung = h('dl', { cls: 'sf2-rechnung' }, [['Laut Bons', z.bons + ' €'], fehlt > 0 ? ['Verschwunden', '− ' + fehlt + ' €', 'minus'] : null, z.zweite ? ['Miete zweite Kasse', '− ' + S.MIETE + ' €', 'minus'] : null, ['In der Kasse', g + ' €', 'summe'], bonus ? ['Bonus für neue Sterne', '+ ' + bonus] : null, ['Ins Sparschwein', '@ ' + lohn, 'summe']].filter(Boolean).flatMap(x => [h('dt', { cls: x[2] || '', text: x[0] }), h('dd', { cls: x[2] || '' }, mitMuenze(x[1]))]));
            const details = fehlt > 0 && k.endstaende ? h('ul', { cls: 'sf2-spur' }, z.verloren.slice(0, 4).map(e => h('li', { text: NAMEN[e.wer] + ' las ' + e.alt + ' €. Bis er schrieb, waren es schon ' + e.stand + ' €: ' + e.betrag + ' € weg.' }))) : null;
            let rat = null;
            if (braucht) {
                const hat = s.gekauft.includes(braucht.nr), offenF = braucht.faehigkeiten.find(f => !k[f]);
                rat = h('p', { cls: 'sf2-rat' }, [fehlt > 0 ? 'Niemand hat falsch kassiert, und trotzdem fehlt Geld. ' : l.huerde === '4.4' ? 'Die Köche stehen zu oft an der Kasse statt am Herd. ' : l.huerde === '4.5' ? 'Zange und Pfanne sind der Engpass, und manchmal hält jeder genau das fest, was der andere braucht. ' : 'Schneller klicken reicht hier nicht. ', hat ? h('span', {}, ['Lerne in deiner Station ' + braucht.nr + ' noch ', h('strong', { text: '„' + NP.faehigkeit(offenF).kann + '“' }), ': ' + NP.faehigkeit(offenF).weg + '.']) : h('span', {}, ['Was dir fehlt, lernst du in ', h('strong', { text: 'Station ' + braucht.nr }), s.muenzen >= braucht.preis ? '. Du hast genug Münzen!' : '. Dafür brauchst du noch ' + (braucht.preis - s.muenzen) + ' Münzen.'])]);
            } else if (st && fehlt > 0) rat = h('p', { cls: 'sf2-rat', text: 'Ziel erreicht, aber es fehlen ' + fehlt + ' €, obwohl niemand falsch kassiert hat. Das wird in den nächsten Leveln schlimmer.' });
            else if (st && !naechstes) rat = h('p', { cls: 'sf2-rat', text: '🎆 Geschafft! Das ganze Stadtfest ist satt, und kein Thread musste für immer warten. Holst du noch alle Sterne?' });
            else if (st && st < 3) rat = h('p', { cls: 'sf2-klein', text: 'Drei Sterne: Ziel erreichen, kein Geld verlieren, höchstens ein Gast geht.' });
            else if (!st) rat = h('p', { cls: 'sf2-rat', text: 'Das ist mit deinen Fähigkeiten zu schaffen. Achte auf die Wartezeiten: Während etwas brät, ist woanders etwas zu tun.' });
            setTimeout(() => {
                if (!z) return;
                dialog.dataset.zu = 'nein';
                oeffne(kopf, rechnung, details, rat, h('div', { cls: 'sf2-reihe' }, [
                    braucht ? knopf(s.gekauft.includes(braucht.nr) ? 'Zur Station ' + braucht.nr : 'Station ' + braucht.nr + ' ansehen', 'haupt', () => { dialog.dataset.zu = ''; karte(); station(braucht); }) : st && naechstes ? knopf('Weiter: ' + naechstes.name, 'haupt', () => { dialog.dataset.zu = ''; karte(); vorLevel(naechstes); }) : null,
                    knopf('Noch einmal', braucht || (st && naechstes) ? '' : 'haupt', () => { dialog.dataset.zu = ''; vorLevel(l); }), knopf('Festkarte', '', () => { dialog.dataset.zu = ''; karte(); })].filter(Boolean)));
            }, st ? 1300 : 700);
        }

        // ---------- Kleinkram ----------
        function tonKnopf() { const b = knopf('', 'klein', () => { const s = stand(); s.ton = !s.ton; speichere(s); zeig(); if (s.ton) T.muenze(); }), zeig = () => { const an = stand().ton; b.textContent = an ? '🔊' : '🔇'; b.setAttribute('aria-label', an ? 'Ton ausschalten' : 'Ton einschalten'); }; zeig(); return b; }
        function vollKnopf() { const b = knopf('⛶', 'klein', () => { if (document.fullscreenElement) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen(); }); b.setAttribute('aria-label', 'Vollbild'); if (!document.fullscreenEnabled) b.hidden = true; return b; }
        const anpassen = () => { if (bild) bild.groesse(); };
        window.addEventListener('resize', anpassen); document.addEventListener('fullscreenchange', () => setTimeout(anpassen, 60));
        document.addEventListener('visibilitychange', () => { if (document.hidden && z && laeuft) { halt(); zeigeLeiste(); } });
        document.addEventListener('keydown', e => {
            if (!z || !dialog.hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === 'p' || e.key === 'Escape') { laeuft ? halt() : weiter(); zeigeLeiste(); return; }
            if (!laeuft) return;
            if (e.key === ' ') { band(); e.preventDefault(); return; }
            [0, 1].forEach(k => { const i = TASTEN[k].indexOf(e.key); if (i >= 0 && i < z.plaetze.length && k < z.koch.length && z.plaetze[i]) { schickeKoch(k, i); e.preventDefault(); } });
        });
        karte();
    }

    // Landschaft der Festkarte (Viewbox 960 × 660, Wegpunkte aus ORTE)
    function kartenbild() {
        const p = WEG.map(id => [ORTE[id][0] * 9.6, ORTE[id][1] * 6.6]), R = WEG.indexOf(6), L = WEG.indexOf(11);
        let d = 'M' + p[0].join(' ');
        for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], mx = (a[0] + b[0]) / 2; d += i === R ? ' C' + (a[0] + 70) + ' ' + a[1] + ' ' + (b[0] + 42) + ' ' + (b[1] + 45) + ' ' + b.join(' ') : i === L ? ' C' + (a[0] - 55) + ' ' + a[1] + ' ' + (b[0] - 38) + ' ' + (b[1] + 45) + ' ' + b.join(' ') : i === L + 1 ? ' C' + (a[0] + 25) + ' ' + (a[1] - 55) + ' ' + (b[0] - 60) + ' ' + b[1] + ' ' + b.join(' ') : ' C' + mx + ' ' + a[1] + ' ' + mx + ' ' + b[1] + ' ' + b.join(' '); }
        const baum = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})"><ellipse cx="0" cy="4" rx="20" ry="6" fill="rgba(0,0,0,.15)"/><rect x="-4" y="-14" width="8" height="18" rx="3" fill="#8a5a33"/><circle cx="0" cy="-30" r="19" fill="#3f9d4f"/><circle cx="-11" cy="-21" r="13" fill="#358a45"/><circle cx="11" cy="-22" r="13" fill="#4fb35f"/></g>`;
        const zelt = (x, y, b, f) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="3" rx="${b * .6}" ry="8" fill="rgba(0,0,0,.15)"/><rect x="${-b * .42}" y="${-b * .35}" width="${b * .84}" height="${b * .37}" fill="#fff7ed"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M0 ${-b * .85} L${-b / 2 + i * b / 6} ${-b * .33} L${-b / 2 + (i + 1) * b / 6} ${-b * .33} Z" fill="${i % 2 ? '#fff' : f}"/>`).join('')}<path d="M0 ${-b * .85} v-14 l14 5 l-14 5" fill="${f}" stroke="#78716c" stroke-width="1.5"/></g>`;
        const haus = (x, y, f) => `<g transform="translate(${x} ${y})"><rect x="-24" y="-34" width="48" height="36" fill="#fef3c7" stroke="#d6b98a"/><path d="M-30 -32 L0 -58 L30 -32 Z" fill="${f}"/><rect x="-6" y="-16" width="12" height="18" fill="#92400e"/><rect x="-19" y="-26" width="9" height="9" fill="#7dd3fc"/><rect x="10" y="-26" width="9" height="9" fill="#7dd3fc"/></g>`;
        const rad = `<g transform="translate(690 150)"><path d="M-34 92 L0 0 L34 92" stroke="#64748b" stroke-width="7" fill="none"/><g class="sf2-rad"><circle r="70" fill="none" stroke="#ec4899" stroke-width="6"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const w = i * Math.PI / 4, x = Math.cos(w) * 70, y = Math.sin(w) * 70; return `<path d="M0 0 L${x} ${y}" stroke="#94a3b8" stroke-width="2"/><circle cx="${x}" cy="${y}" r="10" fill="${['#f59e0b', '#0ea5e9', '#22c55e', '#a855f7'][i % 4]}"/>`; }).join('')}<circle r="8" fill="#fde047"/></g></g>`;
        const buehne = `<g transform="translate(455 148)"><ellipse cx="0" cy="4" rx="62" ry="9" fill="rgba(0,0,0,.18)"/><rect x="-52" y="-14" width="104" height="18" fill="#78350f"/><path d="M-56 -14 V-58 Q0 -92 56 -58 V-14 H46 V-52 Q0 -78 -46 -52 V-14 Z" fill="#7c3aed"/><rect x="-46" y="-50" width="92" height="36" fill="#312e81"/><circle cx="-24" cy="-40" r="6" fill="#fde047" opacity=".85"/><circle cx="0" cy="-44" r="6" fill="#f472b6" opacity=".85"/><circle cx="24" cy="-40" r="6" fill="#7dd3fc" opacity=".85"/></g>`;
        return `<svg class="sf2-landschaft" viewBox="0 0 960 660" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sfw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c1d95"/><stop offset=".11" stop-color="#be5b8c"/><stop offset=".2" stop-color="#fdba74"/><stop offset=".21" stop-color="#97d381"/><stop offset="1" stop-color="#63ad56"/></linearGradient></defs><rect width="960" height="660" fill="url(#sfw)"/>
<path d="M0 142 Q120 92 260 132 T520 122 T760 136 T960 110 V176 H0 Z" fill="#5c9f58"/><path d="M0 196 Q60 168 170 176 Q300 186 250 208 Q160 236 60 232 Q10 230 0 226 Z" fill="#7dd3fc"/><path d="M20 204 q18 -6 36 0 M110 192 q18 -6 36 0 M70 218 q18 -6 36 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7"/>
<ellipse cx="430" cy="534" rx="310" ry="70" fill="#d9c7a3" opacity=".75"/><ellipse cx="600" cy="372" rx="350" ry="62" fill="#8fd67b" opacity=".9"/><ellipse cx="110" cy="552" rx="130" ry="56" fill="#b8bcc4" opacity=".8"/>
<path d="${d}" fill="none" stroke="#b08a56" stroke-width="29" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#efdcb4" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#c7a873" stroke-width="2.5" stroke-dasharray="3 13" stroke-linecap="round"/>
${rad}${buehne}${haus(58, 478, '#b91c1c')}${haus(124, 462, '#1d4ed8')}${haus(500, 462, '#7c2d12')}${haus(330, 466, '#b45309')}${zelt(850, 236, 92, '#e11d48')}${zelt(800, 290, 66, '#0ea5e9')}${zelt(590, 250, 60, '#f59e0b')}${zelt(902, 560, 66, '#8b5cf6')}
<g transform="translate(610 590)"><ellipse rx="34" ry="13" fill="#94a3b8"/><ellipse rx="28" ry="9" fill="#7dd3fc"/><rect x="-4" y="-24" width="8" height="24" fill="#cbd5e1"/><path d="M0 -26 q-16 2 -18 20 M0 -26 q16 2 18 20" stroke="#bae6fd" stroke-width="3" fill="none"/></g>
${baum(26, 640, 1.1)}${baum(170, 628)}${baum(300, 640, .9)}${baum(232, 452, .8)}${baum(725, 634, 1.1)}${baum(850, 648)}${baum(690, 452, .8)}${baum(936, 340, .9)}${baum(205, 306, .8)}${baum(400, 300, .75)}${baum(520, 290, .7)}${baum(930, 190, .7)}${baum(20, 350, .8)}</svg>`;
    }

    NP.bereit({ '[data-stadtfest]': stadtfest });
})();

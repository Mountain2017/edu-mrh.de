/*
 * Ablauf-Labor (Informatik 12, Kapitel 4: Nebenläufige Prozesse)
 *
 * Kern (window.Ablauf): führt die Programme mehrerer Threads Schritt für Schritt in beliebiger Reihenfolge aus.
 *   Modell:  { start: {gemeinsame Daten}, faeden: [{ name, kurz, lokal: {}, programm: [Schritt, …] }] }
 *   Schritt: { text, java, tun(s, l), nachricht, nimmt: 'Sperre', gibt: 'Sperre' }
 *            s = gemeinsame Daten, l = lokale Variablen des Threads; jeder Schritt ist unteilbar.
 *            nimmt: geht nur, wenn die Sperre frei ist (wechselseitiger Ausschluss); gibt: gibt sie danach frei.
 *   anfang(m), kann(m, z, i), schritt(m, z, i) → neuer Zustand, fertig(m, z)
 *   alle(m, schluessel) → { gesamt, nach: { Ergebnis: Anzahl }, beispiel: { Ergebnis: [Thread-Nummern] }, verklemmt }
 *            zählt sämtliche Reihenfolgen (Programme ohne Schleifen)
 *
 * Bausteine:
 *   Du bist der Scheduler (4.2)     <div data-scheduler>
 *   Alle Abläufe prüfen (4.2)       <div data-alle>
 *   Kritischer Abschnitt (4.2)      <div data-abschnitt>
 *   Sperre setzen (4.3)             <div data-sperre>       Stand in localStorage 'npSperre'
 *   Welche Fassung schützt? (4.3)   <div data-fassungen>
 *   Sequenzdiagramm (statisch)      <div data-sequenz="SMSMSM">   Reihenfolge der Schritte, S = Sepp, M = Max
 *
 * Braucht nebenlaeufigkeit.js (window.NP) und ../../uml/uml.js (window.UML, Sequenzdiagramme). Keine Daten verlassen den Browser.
 */
(function () {
    'use strict';

    // =====================================================================
    //  Kern
    // =====================================================================
    const kopie = o => JSON.parse(JSON.stringify(o));

    function anfang(m) {
        return { s: kopie(m.start), l: m.faeden.map(f => kopie(f.lokal || {})), pc: m.faeden.map(() => 0), halter: {} };
    }
    function kann(m, z, i) {
        const st = m.faeden[i].programm[z.pc[i]];
        return !!st && !(st.nimmt && z.halter[st.nimmt] !== undefined);
    }
    function schritt(m, z, i) {
        const n = kopie(z), st = m.faeden[i].programm[z.pc[i]];
        if (st.nimmt) n.halter[st.nimmt] = i;
        if (st.tun) st.tun(n.s, n.l[i]);
        if (st.gibt) delete n.halter[st.gibt];
        n.pc[i]++;
        return n;
    }
    const fertig = (m, z) => z.pc.every((p, i) => p >= m.faeden[i].programm.length);

    function alle(m, schluessel) {
        const memo = new Map();
        function zaehle(z) {
            const k = JSON.stringify(z);
            if (memo.has(k)) return memo.get(k);
            const erg = { gesamt: 0, nach: {}, beispiel: {}, verklemmt: 0 };
            if (fertig(m, z)) {
                const e = schluessel(z.s);
                erg.gesamt = 1; erg.nach[e] = 1; erg.beispiel[e] = [];
            } else {
                let ging = false;
                m.faeden.forEach((f, i) => {
                    if (!kann(m, z, i)) return;
                    ging = true;
                    const t = zaehle(schritt(m, z, i));
                    erg.gesamt += t.gesamt; erg.verklemmt += t.verklemmt;
                    Object.keys(t.nach).forEach(e => {
                        erg.nach[e] = (erg.nach[e] || 0) + t.nach[e];
                        if (!erg.beispiel[e]) erg.beispiel[e] = [i].concat(t.beispiel[e]);
                    });
                });
                if (!ging) { erg.gesamt = 1; erg.verklemmt = 1; }
            }
            memo.set(k, erg);
            return erg;
        }
        return zaehle(anfang(m));
    }

    // =====================================================================
    //  Modelle: die Kasse des Foodtrucks
    // =====================================================================
    const NR = ['①', '②', '③', '④', '⑤', '⑥'];

    // drei Schritte eines Kassiervorgangs; topf = Name der gemeinsamen Variablen
    function kassiere(betrag, topf) {
        topf = topf || 'kasse';
        return [
            { nr: '①', text: 'Kassenstand lesen', java: 'alt = kasse.getStand();', tun: (s, l) => { l.alt = s[topf]; },
              nachricht: { ruf: 'getStand()', antwort: (s, l) => String(l.alt) } },
            { nr: '②', text: betrag + ' € dazurechnen', java: 'neu = alt + ' + betrag + ';', tun: (s, l) => { l.neu = l.alt + betrag; },
              nachricht: { selbst: (s, l) => 'neu = ' + l.alt + ' + ' + betrag + ' = ' + l.neu } },
            { nr: '③', text: 'Neuen Stand schreiben', java: 'kasse.setStand(neu);', tun: (s, l) => { s[topf] = l.neu; },
              nachricht: { ruf: (s, l) => 'setStand(' + l.neu + ')' } }
        ];
    }
    function kassenModell(start, a, b) {
        return { start: { kasse: start }, faeden: [
            { name: 'Sepp', kurz: 'S', programm: kassiere(a) },
            { name: 'Max', kurz: 'M', programm: kassiere(b) }
        ] };
    }
    function doppeltModell() {
        const zwei = () => kassiere(1).concat(kassiere(1));
        return { start: { kasse: 0 }, faeden: [{ name: 'Sepp', kurz: 'S', programm: zwei() }, { name: 'Max', kurz: 'M', programm: zwei() }] };
    }
    function getrenntModell() {
        return { start: { kasseSepp: 20, kasseMax: 20 }, faeden: [
            { name: 'Sepp', kurz: 'S', programm: kassiere(6, 'kasseSepp') },
            { name: 'Max', kurz: 'M', programm: kassiere(9, 'kasseMax') }
        ] };
    }

    window.Ablauf = { anfang, kann, schritt, fertig, alle, kassiere, kassenModell, doppeltModell, getrenntModell };
    if (typeof document === 'undefined') return;

    const NP = window.NP, h = NP.h, knopf = NP.knopf;

    // =====================================================================
    //  Sequenzdiagramm einer Folge von Schritten (Notation und Zeichnung: ../../uml/uml.js)
    // =====================================================================
    // Das Hauptprogramm startet beide Threads asynchron, danach folgen die gewählten Schritte.
    function sequenzdiagramm(box, m, folge) {
        const getrennt = 'kasseSepp' in m.start, kasse = i => getrennt ? 'k' + i : 'k';
        const kassen = getrennt ? [{ id: 'k0', kopf: 'kasseA : Kasse', farbe: 1 }, { id: 'k1', kopf: 'kasseB : Kasse', farbe: 1 }] : [{ id: 'k', kopf: 'kasse : Kasse', farbe: 1 }];
        const schritte = [{ art: 'async', von: 'h', zu: 't0', text: 'start()' }, { art: 'async', von: 'h', zu: 't1', text: 'start()' }, { art: 'notiz', bei: 'h', text: 'wartet (join)' }];
        let z = anfang(m);
        folge.forEach(i => {
            const st = m.faeden[i].programm[z.pc[i]], n = st.nachricht || {}, t = 't' + i;
            z = schritt(m, z, i);
            const wert = v => typeof v === 'function' ? v(z.s, z.l[i]) : v, nr = st.nr + ' ';
            if (n.ruf) {
                schritte.push({ art: 'sync', von: t, zu: kasse(i), text: nr + wert(n.ruf), kurz: !n.antwort });
                if (n.antwort) schritte.push({ art: 'antwort', von: kasse(i), zu: t, text: wert(n.antwort) });
            } else if (n.selbst) schritte.push({ art: 'notiz', bei: t, seite: i ? 'l' : 'r', text: nr + wert(n.selbst) });
            if (z.pc[i] >= m.faeden[i].programm.length) schritte.push({ art: 'ende', bei: t });
        });
        if (m.faeden.every((f, i) => z.pc[i] >= f.programm.length)) schritte.push({ art: 'notiz', bei: 'h', text: 'weiter' });
        window.UML.sequenz(box, { abstand: getrennt ? 172 : 200, aktiv: ['h'], schritte, titel: 'Sequenzdiagramm des Ablaufs',
            linien: [{ id: 'h', kopf: 'Hauptprogramm' }, { id: 't0', kopf: 'sepp : Koch', farbe: 0 }].concat(kassen, [{ id: 't1', kopf: 'max : Koch', farbe: 2 }]) });
        return z;
    }

    // =====================================================================
    //  Du bist der Scheduler (4.2)
    // =====================================================================
    const MISSIONEN = [
        { id: 'm1', titel: 'Alles korrekt', modell: () => kassenModell(20, 6, 9), soll: 35,
          auftrag: 'In der Kasse sind 20 €. Sepp kassiert 6 €, Max kassiert 9 €. Sorge dafür, dass am Ende 35 € in der Kasse sind.',
          ziel: s => s.kasse === 35, gut: 'Stimmt. Und schau auf deine Reihenfolge: Einer war ganz fertig, bevor der andere angefangen hat.',
          daneben: s => 'Am Ende stehen ' + s.kasse + ' € in der Kasse, es fehlen ' + (35 - s.kasse) + ' €. Setze zurück und versuche eine andere Reihenfolge.' },
        { id: 'm2', titel: 'Sepps Geld verschwindet', modell: () => kassenModell(20, 6, 9), soll: 35,
          auftrag: 'Gleiche Kasse, gleiche Köche, gleiches Programm. Wähle die Reihenfolge so, dass Sepps 6 € spurlos verschwinden.',
          ziel: s => s.kasse === 29, gut: 'Sepps 6 € sind weg, und niemand hat einen Fehler gemacht: Max hat noch mit dem alten Stand 20 gerechnet und Sepps Ergebnis überschrieben.',
          daneben: s => 'Endstand ' + s.kasse + ' €. Gesucht ist 20 + 9 = 29 €. Wer muss zuletzt schreiben, und was muss er vorher gelesen haben?' },
        { id: 'm3', titel: 'Max’ Geld verschwindet', modell: () => kassenModell(20, 6, 9), soll: 35,
          auftrag: 'Jetzt andersherum: Max’ 9 € sollen verschwinden. Schaffst du es beim ersten Versuch?',
          ziel: s => s.kasse === 26, gut: 'Genau: Diesmal hat Sepp mit einem veralteten Stand gerechnet und zuletzt geschrieben.',
          daneben: s => 'Endstand ' + s.kasse + ' €. Gesucht ist 20 + 6 = 26 €.' },
        { id: 'm4', titel: 'Drei Endstände', modell: doppeltModell, soll: 4, sammeln: ['2', '3', '4'],
          auftrag: 'Neue, leere Kasse. Jeder kassiert zweimal 1 €. Welche Endstände sind möglich? Finde alle drei.',
          gut: 'Alle drei gefunden: 4 €, 3 € und sogar nur 2 €. Dasselbe Programm liefert je nach Reihenfolge verschiedene Ergebnisse.',
          daneben: () => '' },
        { id: 'm5', titel: 'Zwei Kassen', modell: getrenntModell, soll: 35, unmoeglich: true,
          auftrag: 'Der Chef stellt eine zweite Kasse auf. Jeder Koch hat jetzt seine eigene (je 20 € am Anfang). Lass noch einmal Geld verschwinden, oder behaupte, dass es nicht geht.',
          ziel: s => s.kasseSepp !== 26 || s.kasseMax !== 29,
          gut: 'Richtig, das geht nicht. Das Labor hat alle 20 Reihenfolgen geprüft: Immer stehen 26 € und 29 € in den Kassen. Ohne gemeinsame Daten gibt es keinen Wettlauf.',
          daneben: s => 'Sepps Kasse: ' + s.kasseSepp + ' €, Max’ Kasse: ' + s.kasseMax + ' €. Es fehlt nichts. Zufall, oder geht es grundsätzlich nicht?' }
    ];

    function scheduler(box) {
        box.classList.add('bb-spiel');
        const geloest = NP.lies('npScheduler', {});
        let mi = MISSIONEN[0], m, verlauf, folge, gefunden = NP.lies('npEndstaende', []);
        const zaehler = h('span', { cls: 'bb-chip' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🎛️ Du bist der Scheduler' }), zaehler]));
        const tabs = h('div', { cls: 'np-tabs', role: 'group', 'aria-label': 'Missionen' });
        const auftrag = h('p', { cls: 'bb-auftrag' });
        const raster = h('div', { cls: 'np-labor' });
        const meldung = h('p', { cls: 'bb-meldung', role: 'status' });
        const sq = h('div', { cls: 'np-scroll' });
        box.append(tabs, auftrag, raster, meldung, h('p', { cls: 'bb-klein-titel', text: 'Dein Ablauf als Sequenzdiagramm' }), sq);

        function zeigeTabs() {
            tabs.textContent = '';
            MISSIONEN.forEach((x, i) => {
                const b = knopf((geloest[x.id] ? '✅ ' : '') + (i + 1) + ' ' + x.titel, '', () => { mi = x; neu(); });
                b.setAttribute('aria-pressed', String(x === mi));
                tabs.append(b);
            });
            zaehler.textContent = MISSIONEN.filter(x => geloest[x.id]).length + ' von ' + MISSIONEN.length + ' Missionen';
        }
        function schaffe() {
            geloest[mi.id] = true; NP.schreib('npScheduler', geloest);
            if (geloest.m1 && geloest.m2 && geloest.m3) NP.abzeichen('scheduler');
            if (geloest.m4) NP.abzeichen('endstaende');
            if (geloest.m5) NP.abzeichen('ruhig');
            zeigeTabs();
        }
        function neu() {
            m = mi.modell(); verlauf = [anfang(m)]; folge = [];
            zeigeTabs(); auftrag.textContent = mi.auftrag;
            sage(''); zeige();
        }
        function sage(t, art) { meldung.textContent = t; meldung.className = 'bb-meldung ' + (art || ''); }
        function gehe(i) {
            const z = verlauf[verlauf.length - 1];
            if (!kann(m, z, i)) return;
            verlauf.push(schritt(m, z, i)); folge.push(i);
            sage(''); zeige(i);
            const n = verlauf[verlauf.length - 1];
            if (fertig(m, n)) pruefe(n.s);
        }
        function pruefe(s) {
            if (mi.sammeln) {
                const e = String(s.kasse), war = gefunden.includes(e);
                if (!war) { gefunden.push(e); NP.schreib('npEndstaende', gefunden); }
                zeige();
                if (mi.sammeln.every(x => gefunden.includes(x))) { sage(mi.gut, 'gut'); schaffe(); }
                else sage('Endstand ' + e + ' €' + (war ? ' hattest du schon.' : ': neu gefunden!') + ' Es fehlen noch ' + (mi.sammeln.length - gefunden.length) + '.', war ? '' : 'info');
                return;
            }
            if (mi.ziel(s)) { sage(mi.gut, 'gut'); schaffe(); }
            else sage(mi.daneben(s), mi.unmoeglich ? 'info' : 'schlecht');
        }
        function fadenSpalte(i, z) {
            const f = m.faeden[i], pc = z.pc[i], l = z.l[i], aus = pc >= f.programm.length;
            const b = knopf(aus ? f.name + ' ist fertig' : '▶ ' + f.name + ': Schritt ' + f.programm[pc].nr, 'knopf-haupt np-gross', () => gehe(i));
            b.disabled = aus;
            b.dataset.faden = i;
            return h('div', { cls: 'np-faden f' + i }, [
                h('h4', { text: (i ? '🧑‍🍳 ' : '👨‍🍳 ') + f.name }),
                h('ol', { cls: 'np-karten' }, f.programm.map((st, k) => h('li', { cls: k < pc ? 'war' : k === pc ? 'dran' : '' }, [
                    h('span', { cls: 'np-nr', text: st.nr }), h('span', {}, [st.text, h('code', { text: st.java })])]))),
                h('p', { cls: 'np-zettel' }, ['Notizzettel: ', h('b', { text: 'alt = ' + (l.alt === undefined ? '–' : l.alt) }), ' · ', h('b', { text: 'neu = ' + (l.neu === undefined ? '–' : l.neu) })]),
                b
            ]);
        }
        function zeige(wer) {
            const z = verlauf[verlauf.length - 1], fokus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.faden : undefined;
            raster.textContent = '';
            const kassen = 'kasse' in z.s
                ? [h('div', { cls: 'np-kasse' }, [h('small', { text: 'gemeinsame Kasse' }), h('strong', { text: z.s.kasse + ' €' })])]
                : [h('div', { cls: 'np-kasse' }, [h('small', { text: 'Sepps Kasse' }), h('strong', { text: z.s.kasseSepp + ' €' })]),
                   h('div', { cls: 'np-kasse' }, [h('small', { text: 'Max’ Kasse' }), h('strong', { text: z.s.kasseMax + ' €' })])];
            const mitte = h('div', { cls: 'np-mitte' }, kassen.concat([
                h('p', { cls: 'np-folge' }, folge.length ? folge.map(i => h('span', { cls: 'f' + i, text: m.faeden[i].kurz })) : ['noch kein Schritt']),
                knopf('Schritt zurück', '', () => { if (folge.length) { folge.pop(); verlauf.pop(); sage(''); zeige(); } }),
                knopf('Von vorn', '', neu)
            ]));
            if (mi.sammeln) mitte.append(h('p', { cls: 'np-folge' }, ['gefunden: '].concat(mi.sammeln.map(() => null).map((x, k) => h('span', { cls: 'fund', text: gefunden[k] !== undefined ? gefunden[k] + ' €' : '?' })))));
            if (mi.unmoeglich) mitte.append(knopf('Ich behaupte: Das geht nicht!', '', () => {
                const e = alle(m, s => String(mi.ziel(s)));
                if (!e.nach.true) { sage(mi.gut, 'gut'); schaffe(); }
            }));
            raster.append(fadenSpalte(0, z), mitte, fadenSpalte(1, z));
            if (fokus !== undefined) { const b = raster.querySelector('[data-faden="' + fokus + '"]'); if (b) b.focus({ preventScroll: true }); }
            sq.textContent = '';
            sequenzdiagramm(sq, m, folge);
        }
        neu();
    }

    // =====================================================================
    //  Alle Abläufe prüfen (4.2)
    // =====================================================================
    function alleAblaeufe(box) {
        box.classList.add('bb-spiel');
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🔬 Alle Reihenfolgen durchspielen' })]));
        box.append(h('p', { cls: 'bb-auftrag', text: 'Kasse 20 €, Sepp kassiert 6 €, Max 9 €. Das Labor probiert jede mögliche Reihenfolge der sechs Schritte aus. Schätze zuerst: In wie vielen Reihenfolgen stimmt die Kasse am Ende?' }));
        const ein = h('input', { type: 'number', min: '0', max: '100', cls: 'bb-zahl', 'aria-label': 'Deine Schätzung' });
        const aus = h('div', {});
        box.append(h('div', { cls: 'bb-knoepfe' }, [h('label', {}, ['Meine Schätzung: ', ein]), knopf('Alle prüfen', 'knopf-haupt', zeige)]), aus);
        function zeige() {
            if (ein.value === '') { aus.textContent = 'Erst schätzen, dann prüfen.'; return; }
            const m = kassenModell(20, 6, 9), e = alle(m, s => String(s.kasse));
            aus.textContent = '';
            const balken = h('div', { cls: 'bb-balken' });
            [['35', 'richtig'], ['29', 'Sepps 6 € fehlen'], ['26', 'Max’ 9 € fehlen']].forEach(x => {
                const n = e.nach[x[0]] || 0;
                const b = knopf('Beispiel', '', () => {
                    bild.textContent = '';
                    bild.append(h('p', { cls: 'bb-klein-titel', text: 'Ein Ablauf mit Endstand ' + x[0] + ' €' }));
                    const w = h('div', { cls: 'np-scroll' }); bild.append(w);
                    sequenzdiagramm(w, m, e.beispiel[x[0]]);
                });
                balken.append(h('div', { cls: 'np-alle-zeile' }, [
                    h('span', { text: x[0] + ' € (' + x[1] + ')' }),
                    h('span', { cls: 'bb-balken-spur' }, [h('span', { cls: 'bb-balken-fuell ' + (x[0] === '35' ? 'aus' : 'np-rot'), style: 'width:' + n / e.gesamt * 100 + '%' })]),
                    h('strong', { text: n + ' von ' + e.gesamt }), b]));
            });
            const bild = h('div', {});
            aus.append(h('p', { text: 'Es gibt ' + e.gesamt + ' Reihenfolgen. Nur ' + e.nach['35'] + ' davon sind richtig' + (+ein.value === e.nach['35'] ? ', genau wie geschätzt!' : ' (geschätzt: ' + ein.value + ').') }), balken, bild);
        }
    }

    // =====================================================================
    //  Kritischer Abschnitt markieren (4.2)
    // =====================================================================
    const VOLL = betrag => {
        const k = kassiere(betrag);
        return [
            { text: 'Gast begrüßen', java: 'begruesse(gast);' }, k[0], k[1], k[2],
            { text: 'Burger einpacken', java: 'packeEin(burger);' },
            { text: 'Guten Appetit wünschen', java: 'verabschiede(gast);' }
        ].map((s, i) => Object.assign({}, s, { nr: NR[i] }));
    };
    // Dauer, wenn beide gleichzeitig starten und je Takt einen Schritt machen; nur einer darf im Abschnitt sein
    function dauer(von, bis) {
        const pc = [0, 0]; let halter = null, t = 0;
        while (pc[0] < 6 || pc[1] < 6) {
            [0, 1].forEach(i => {
                if (pc[i] >= 6) return;
                if (pc[i] === von && halter === null) halter = i;
                if (pc[i] >= von && pc[i] <= bis && halter !== i) return;
                pc[i]++;
                if (pc[i] === bis + 1) dauer.frei = i;
            });
            if (dauer.frei !== undefined && halter === dauer.frei) halter = null;
            dauer.frei = undefined;
            t++;
        }
        return t;
    }
    function mitAbschnitt(von, bis) {
        const p = betrag => VOLL(betrag).map((s, i) => Object.assign(s, von === null ? {} : { nimmt: i === von ? 'K' : undefined, gibt: i === bis ? 'K' : undefined }));
        return { start: { kasse: 20 }, faeden: [{ name: 'Sepp', kurz: 'S', programm: p(6) }, { name: 'Max', kurz: 'M', programm: p(9) }] };
    }
    window.Ablauf.mitAbschnitt = mitAbschnitt;
    window.Ablauf.dauer = dauer;

    function abschnitt(box) {
        box.classList.add('bb-spiel');
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🚧 Wo darf niemand dazwischenkommen?' })]));
        box.append(h('p', { cls: 'bb-auftrag', text: 'So bedient jeder Koch einen Gast. Markiere die Schritte, die am Stück ablaufen müssen: Solange einer in diesem Abschnitt ist, darf der andere nicht hinein. So viel wie nötig, so wenig wie möglich!' }));
        const an = [false, false, false, false, false, false];
        const liste = h('div', { cls: 'np-zeilen', role: 'group', 'aria-label': 'Schritte markieren' });
        VOLL('betrag').forEach((st, i) => {
            const b = h('button', { type: 'button', cls: 'np-zeile', 'aria-pressed': 'false' }, [h('span', { cls: 'np-nr', text: st.nr }), h('code', { text: st.java }), h('small', { text: st.text.replace('betrag €', 'Betrag') })]);
            b.addEventListener('click', () => { an[i] = !an[i]; b.setAttribute('aria-pressed', String(an[i])); });
            liste.append(b);
        });
        const meldung = h('div', { role: 'status', cls: 'bb-meldung' });
        box.append(liste, h('div', { cls: 'bb-knoepfe' }, [knopf('Prüfen', 'knopf-haupt', pruefe)]), meldung);
        function pruefe() {
            const von = an.indexOf(true), bis = an.lastIndexOf(true);
            meldung.textContent = '';
            if (von >= 0 && an.slice(von, bis + 1).includes(false)) {
                meldung.className = 'bb-meldung info'; meldung.textContent = 'Deine Markierung hat eine Lücke. Der Abschnitt muss am Stück sein.'; return;
            }
            const m = von < 0 ? mitAbschnitt(null) : mitAbschnitt(von, bis), e = alle(m, s => String(s.kasse));
            const falsch = e.gesamt - (e.nach['35'] || 0), t = von < 0 ? 6 : dauer(von, bis);
            const perfekt = falsch === 0 && von === 1 && bis === 3;
            meldung.className = 'bb-meldung ' + (falsch ? 'schlecht' : perfekt ? 'gut' : 'info');
            meldung.append(h('p', {}, [h('strong', { text: falsch + ' von ' + e.gesamt + ' Reihenfolgen liefern einen falschen Kassenstand.' }), ' Beide Gäste sind nach ' + t + ' Takten bedient (nacheinander wären es 12).']));
            meldung.append(h('p', { text: falsch
                ? (von < 0 ? 'Ohne Schutz geht meistens etwas schief. Welche Schritte benutzen die gemeinsame Kasse?' : 'Der Abschnitt ist zu klein: Zwischen Lesen und Schreiben kann sich noch jemand dazwischendrängen.')
                : perfekt ? 'Perfekt: genau vom Lesen bis zum Schreiben. Das ist der kritische Abschnitt.'
                    : t === 12 ? 'Richtig, aber teuer: Jetzt arbeitet immer nur einer, der andere steht herum. Dann hätte ein Koch gereicht.'
                        : 'Richtig, aber größer als nötig. Der andere wartet länger, als er müsste. Welcher Schritt braucht die Kasse gar nicht?' }));
            if (perfekt) NP.abzeichen('abschnitt');
        }
    }

    // =====================================================================
    //  Sperre setzen (4.3)
    // =====================================================================
    // k = [{ von, bis, schluessel }, …] je Koch; von/bis = Schrittnummern 1–6 oder 0 (keine Sperre / nie freigegeben)
    function sperrModell(k) {
        const p = (betrag, q) => VOLL(betrag).map((s, i) => Object.assign(s, { nimmt: q.von === i + 1 ? q.schluessel : undefined, gibt: q.von && q.bis === i + 1 ? q.schluessel : undefined }));
        return { start: { kasse: 20 }, faeden: [{ name: 'Sepp', kurz: 'S', programm: p(6, k[0]) }, { name: 'Max', kurz: 'M', programm: p(9, k[1]) }] };
    }
    // Dauer, wenn beide gleichzeitig loslegen; null, wenn es nicht weitergeht
    function dauerModell(m) {
        let z = anfang(m), t = 0;
        while (!fertig(m, z) && t < 50) {
            const duerfen = [0, 1].filter(i => kann(m, z, i));
            if (!duerfen.length) return null;
            duerfen.forEach(i => { if (kann(m, z, i)) z = schritt(m, z, i); });
            t++;
        }
        return t;
    }
    window.Ablauf.sperrModell = sperrModell;
    window.Ablauf.dauerModell = dauerModell;

    function sperre(box) {
        box.classList.add('bb-spiel');
        const geloest = NP.lies('npSperre', {});
        const zaehler = h('span', { cls: 'bb-chip' }), tabs = h('div', { cls: 'np-tabs', role: 'group', 'aria-label': 'Missionen' }), auftrag = h('p', { cls: 'bb-auftrag' });
        const raster = h('div', { cls: 'np-labor zwei' }), meldung = h('div', { cls: 'bb-meldung', role: 'status' });
        const M = [
            { id: 's1', titel: 'Sperre setzen', auftrag: 'Setze bei beiden Köchen die Sperre so, dass kein Geld verschwindet und trotzdem niemand unnötig wartet.',
              ok: e => e.falsch === 0 && !e.haengt && e.takte === 9, gut: 'Beide nehmen vor dem Lesen denselben Schlüssel und geben ihn nach dem Schreiben zurück. Mehr ist nicht nötig.' },
            { id: 's2', titel: 'Zwei Schlüssel', auftrag: 'Beide Köche sperren brav von ② bis ④. Trotzdem soll Geld verschwinden. Wie geht das?',
              ok: (e, k) => k.every(q => q.von && q.von <= 2 && q.bis >= 4) && e.falsch > 0, gut: 'Jeder hat seinen eigenen Schlüssel, also sperrt keiner den anderen aus. Eine Sperre wirkt nur, wenn alle dieselbe benutzen.' },
            { id: 's3', titel: 'Stillstand', auftrag: 'Sorge dafür, dass einer der Köche für immer warten muss.',
              ok: e => e.haengt > 0, gut: 'Wer den Schlüssel nie zurückgibt, sperrt alle anderen für immer aus. Genau deshalb gibt Java bei synchronized den Schlüssel am Ende der Methode automatisch zurück.' }
        ];
        let mi = M[0], k = null;
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🔒 Labor: Sperre setzen' }), zaehler]), tabs, auftrag, raster, h('div', { cls: 'bb-knoepfe' }, [knopf('Alle Abläufe prüfen', 'knopf-haupt', pruefe)]), meldung);
        function neu(x) { mi = x; k = [{ von: 0, bis: 0, schluessel: '🔑 rot' }, { von: 0, bis: 0, schluessel: '🔑 rot' }]; meldung.textContent = ''; meldung.className = 'bb-meldung'; zeige(); }
        function zeige() {
            tabs.textContent = '';
            M.forEach((x, i) => { const b = knopf((geloest[x.id] ? '✅ ' : '') + (i + 1) + ' ' + x.titel, '', () => neu(x)); b.setAttribute('aria-pressed', String(x === mi)); tabs.append(b); });
            zaehler.textContent = M.filter(x => geloest[x.id]).length + ' von 3 Missionen'; auftrag.textContent = mi.auftrag; raster.textContent = '';
            [0, 1].forEach(i => {
                const q = k[i], prog = VOLL(i ? 9 : 6), ol = h('ol', { cls: 'np-karten' });
                prog.forEach((st, j) => {
                    if (q.von === j + 1) ol.append(h('li', { cls: 'np-schloss ' + (q.schluessel.includes('rot') ? 'rot' : 'blau'), text: '🔒 sperren (' + q.schluessel + ')' }));
                    ol.append(h('li', { cls: q.von && j + 1 >= q.von && (!q.bis || q.bis < q.von || j + 1 <= q.bis) ? 'drin' : '' }, [h('span', { cls: 'np-nr', text: st.nr }), h('span', {}, [st.text, h('code', { text: st.java })])]));
                    if (q.von && q.bis === j + 1) ol.append(h('li', { cls: 'np-schloss ' + (q.schluessel.includes('rot') ? 'rot' : 'blau'), text: '🔓 freigeben' }));
                });
                const wahl = (name, wert, opt, tun) => { const s = h('select', { 'aria-label': name }, opt.map(o => h('option', { value: o[0], text: o[1] }))); s.value = String(wert); s.addEventListener('change', () => { tun(s.value); meldung.textContent = ''; meldung.className = 'bb-meldung'; zeige(); }); return h('label', {}, [name + ' ', s]); };
                const nr = [['0', 'gar nicht']].concat(NR.map((n, j) => [String(j + 1), n]));
                raster.append(h('div', { cls: 'np-faden f' + i }, [h('h4', { text: i ? '🧑‍🍳 Max' : '👨‍🍳 Sepp' }), ol, h('div', { cls: 'np-wahl' }, [
                    wahl('🔒 sperren vor', q.von, nr, v => { q.von = +v; }), wahl('🔓 freigeben nach', q.bis, nr, v => { q.bis = +v; }), wahl('Schlüssel', q.schluessel, [['🔑 rot', '🔑 rot'], ['🗝️ blau', '🗝️ blau']], v => { q.schluessel = v; })])]));
            });
        }
        function pruefe() {
            const m = sperrModell(k), e = alle(m, s => String(s.kasse)), r = { gesamt: e.gesamt, haengt: e.verklemmt, falsch: e.gesamt - e.verklemmt - (e.nach['35'] || 0), takte: dauerModell(m) };
            const geschafft = mi.ok(r, k);
            meldung.textContent = ''; meldung.className = 'bb-meldung ' + (geschafft ? 'gut' : r.falsch || r.haengt ? 'schlecht' : 'info');
            meldung.append(h('p', {}, [h('strong', { text: r.gesamt + ' Abläufe geprüft: ' + r.falsch + ' mit falschem Kassenstand, ' + r.haengt + ' bleiben stecken.' }), r.takte ? ' Dauer: ' + r.takte + ' Takte (ungeschützt 6, nacheinander 12).' : '']));
            let t;
            if (geschafft) t = mi.gut;
            else if (k.some(q => q.bis && q.bis < q.von)) t = 'Bei einem Koch steht „freigeben“ vor „sperren“. Dann gibt er den Schlüssel nie zurück.';
            else if (r.haengt) t = 'In manchen Abläufen geht es nicht weiter: Einer hält den Schlüssel fest, der andere wartet für immer.';
            else if (k.filter(q => q.von).length === 1) t = 'Nur einer sperrt. Der andere geht einfach an der Tür vorbei. Eine Sperre hilft nur, wenn sich alle daran halten.';
            else if (k.every(q => q.von) && k[0].schluessel !== k[1].schluessel) t = 'Beide sperren, aber mit verschiedenen Schlüsseln. Keiner wartet auf den anderen.';
            else if (r.falsch) t = k.some(q => q.von) ? 'Der gesperrte Teil ist zu klein. Was muss vom Lesen bis zum Schreiben alles dazugehören?' : 'Noch ist nichts gesperrt.';
            else t = mi.id === 's1' ? 'Kein Geld verschwindet, aber es wird länger gewartet als nötig. Welche Schritte brauchen die Kasse gar nicht?' : 'Das ist eine korrekte Sperre. In dieser Mission soll aber etwas schiefgehen.';
            meldung.append(h('p', { text: t }));
            if (geschafft) { geloest[mi.id] = true; NP.schreib('npSperre', geloest); if (M.every(x => geloest[x.id])) NP.abzeichen('schluessel'); zeige(); }
        }
        neu(M[0]);
    }

    // =====================================================================
    //  Welche Fassung schützt wirklich? (4.3)
    // =====================================================================
    // plan je Schritt ①②③: Name der Sperre (je Koch), gleiche Namen hintereinander = eine durchgehende Sperre
    const FASSUNGEN = [
        { code: '// Kasse\npublic synchronized int getStand() { … }\npublic synchronized void setStand(int s) { … }', plan: () => [['K', 'K'], [], ['K', 'K']], schuetzt: false,
          warum: 'Lesen und Schreiben sind einzeln geschützt, aber dazwischen ist die Kasse frei. Genau dort kommt der andere dazwischen.' },
        { code: '// Kasse\npublic synchronized void kassieren(int betrag) {\n   ① lesen  ② rechnen  ③ schreiben\n}', plan: () => [['K', null], [], [null, 'K']], schuetzt: true,
          warum: 'Alle drei Schritte liegen in einer Methode der Kasse, und die Kasse hat nur einen Schlüssel.' },
        { code: '// Koch\npublic synchronized void run() {\n   ① lesen  ② rechnen  ③ schreiben\n}', plan: i => [['Koch' + i, null], [], [null, 'Koch' + i]], schuetzt: false,
          warum: 'Gesperrt wird das Objekt, dem die Methode gehört, hier also der Koch selbst. Sepp und Max haben damit zwei verschiedene Schlüssel.' },
        { code: '// Koch, in run()\nsynchronized (kasse) {\n   ① lesen  ② rechnen  ③ schreiben\n}', plan: () => [['K', null], [], [null, 'K']], schuetzt: true,
          warum: 'Auch das geht: ein synchronized-Block, der ausdrücklich die Kasse sperrt. Beide benutzen denselben Schlüssel. Nur muss man sich dann an jeder Stelle im Programm daran halten.' }
    ];
    window.Ablauf.fassungen = () => FASSUNGEN.map(f => alle(fassungModell(f), s => String(s.kasse)));
    function fassungModell(f) {
        const p = (betrag, i) => kassiere(betrag).map((s, j) => { const x = f.plan(i)[j] || []; return Object.assign(s, { nimmt: x[0] || undefined, gibt: x[1] || undefined }); });
        return { start: { kasse: 20 }, faeden: [{ name: 'Sepp', programm: p(6, 0) }, { name: 'Max', programm: p(9, 1) }] };
    }
    function fassungen(box) {
        box.classList.add('bb-spiel');
        let richtig = 0, offen = FASSUNGEN.length;
        const zaehler = h('span', { cls: 'bb-chip', text: '0 von 4 geprüft' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🕵️ Welche Fassung schützt die Kasse?' }), zaehler]));
        const grid = h('div', { cls: 'np-fassungen' }); box.append(grid);
        FASSUNGEN.forEach((f, n) => {
            const aus = h('div', { cls: 'bb-meldung', role: 'status' });
            const b = [true, false].map(w => knopf(w ? 'schützt' : 'schützt nicht', '', () => {
                b.forEach(x => { x.disabled = true; });
                const e = alle(fassungModell(f), s => String(s.kasse)), gut = e.nach['35'] || 0;
                if (w === f.schuetzt) richtig++;
                offen--;
                aus.className = 'bb-meldung ' + (w === f.schuetzt ? 'gut' : 'schlecht');
                aus.append(h('p', {}, [h('strong', { text: (w === f.schuetzt ? 'Richtig. ' : 'Leider nicht. ') + 'Im Labor stimmen ' + gut + ' von ' + e.gesamt + ' Abläufen.' })]), h('p', { text: f.warum }));
                zaehler.textContent = (4 - offen) + ' von 4 geprüft';
                if (!offen) {
                    if (richtig === 4) NP.abzeichen('monitor');
                    else box.append(h('div', { cls: 'bb-knoepfe' }, ['' + richtig + ' von 4 richtig eingeschätzt.', knopf('Noch einmal', '', () => { box.textContent = ''; fassungen(box); })]));
                }
            }));
            grid.append(h('div', { cls: 'np-fassung' }, [h('h4', { text: 'Fassung ' + 'ABCD'[n] }), h('pre', { cls: 'jv', text: f.code }), h('div', { cls: 'bb-knoepfe' }, b), aus]));
        });
    }

    // ---------- statisches Sequenzdiagramm ----------
    function sequenz(box) {
        if (box.npFertig) return;
        box.npFertig = true;
        const f = (box.dataset.sequenz || '').split('').map(c => c === 'S' ? 0 : 1);
        box.classList.add('np-scroll');
        sequenzdiagramm(box, kassenModell(+(box.dataset.start || 20), +(box.dataset.sepp || 6), +(box.dataset.max || 9)), f);
    }

    // auch in gestuften Lösungen, die erst später eingefügt werden
    new MutationObserver(() => document.querySelectorAll('[data-sequenz]').forEach(sequenz)).observe(document.documentElement, { childList: true, subtree: true });
    NP.bereit({ '[data-scheduler]': scheduler, '[data-alle]': alleAblaeufe, '[data-abschnitt]': abschnitt, '[data-sequenz]': sequenz, '[data-sperre]': sperre, '[data-fassungen]': fassungen });
})();

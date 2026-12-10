/*
 * Nebenläufige Prozesse (Informatik 12, Kapitel 4) – Basis und Spiele der Stationen
 *
 *   window.NP                     Helfer für alle Skripte des Kapitels (h, s, svg, knopf, lies, schreib, abzeichen, bereit)
 *   Quiz (alle)                   <div class="bb-quiz"> mit <div class="bb-frage" data-richtig="1"> … <button> … <p class="bb-erkl">
 *   Fähigkeiten (alle)            <div data-abzeichen-wand="4.1">   gesammelt in localStorage 'npAbzeichen'; jede schaltet
 *                                 etwas im Stadtfest frei (stadtfest.js), das genau das Gelernte anwendet
 *   Karriere-Leiste (alle)        <div data-karriere="4.1">        Level, nächste Fähigkeit der Station, Link zum Stadtfest
 *   Zeitstreifen (4.1)            <div data-streifen="Kern 1: AAABBB | Kern 2: CCC">   Buchstabe = Programm, Punkt = Leerlauf
 *   Rushhour (4.1)                <div data-rushhour>       Ergebnisse in localStorage 'npRushhour'
 *   Task oder Thread? (4.1)       <div data-taskthread>
 *
 * Optik: baeume.css (Klassen bb-…) und nebenlaeufigkeit.css (np-…). Keine Daten verlassen den Browser.
 */
(function () {
    'use strict';

    // ---------- Helfer ----------
    function h(name, attrs, kinder) {
        const e = document.createElement(name);
        Object.entries(attrs || {}).forEach(([k, v]) => {
            if (k === 'cls') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
        });
        (kinder || []).forEach(k => e.append(k));
        return e;
    }
    function s(name, attrs, eltern, text) {
        const e = document.createElementNS('http://www.w3.org/2000/svg', name);
        Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
        if (text !== undefined) e.textContent = text;
        if (eltern) eltern.append(e);
        return e;
    }
    const svg = (box, b, hoehe, titel) => s('svg', { viewBox: '0 0 ' + b + ' ' + hoehe, class: 'np-svg', role: 'img', 'aria-label': titel }, box);
    function knopf(text, cls, tun) {
        const b = h('button', { type: 'button', cls: 'knopf-klein ' + (cls || ''), text });
        b.addEventListener('click', tun);
        return b;
    }
    function lies(k, sonst) { try { return JSON.parse(localStorage.getItem(k)) || sonst; } catch (e) { return sonst; } }
    function schreib(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privates Fenster */ } }
    function bereit(karte) {
        const los = () => Object.entries(karte).forEach(([sel, f]) => document.querySelectorAll(sel).forEach(f));
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
    }

    // ---------- Abzeichen ----------
    // id: Bild, Abzeichen, Bedingung, Station, Seite mit Anker, Fähigkeit im Stadtfest, Wirkung dort
    const ABZEICHEN = [
        ['jongleur', '🤹', 'Jongleur', 'Rushhour allein in höchstens 30 s, nichts verbrannt', '4.1', '4-1-gleichzeitig.html#rushhour', 'Verzahnen', 'Ein Koch darf weitergehen, während etwas brät'],
        ['dreamteam', '🧑‍🍳', 'Dreamteam', 'Rushhour zu zweit in höchstens 20 s, nichts verbrannt', '4.1', '4-1-gleichzeitig.html#rushhour', 'Zweiter Koch', 'Max arbeitet mit'],
        ['sortiert', '🧵', 'Fadenkenner', 'bei „Task oder Thread?“ alle acht richtig', '4.1', '4-1-gleichzeitig.html#sortieren', 'Überblick', 'Vier statt drei Bestellungen gleichzeitig'],
        ['scheduler', '🎛️', 'Chef-Scheduler', 'Scheduler-Missionen 1 bis 3 lösen', '4.2', '4-2-wettlauf.html#scheduler', 'Röntgenblick', 'Du siehst, wer gerade liest, rechnet und schreibt'],
        ['endstaende', '🔎', 'Spurensicherung', 'Scheduler-Mission 4: alle drei Endstände finden', '4.2', '4-2-wettlauf.html#scheduler', 'Kassensturz', 'Nach der Schicht siehst du, wo jeder Euro geblieben ist'],
        ['ruhig', '🧘', 'Ruhe bewahrt', 'Scheduler-Mission 5 richtig einschätzen', '4.2', '4-2-wettlauf.html#scheduler', 'Zweite Kasse', 'Du kannst eine eigene Kasse für jeden Koch mieten'],
        ['abschnitt', '🚧', 'Punktgenau', 'den kritischen Abschnitt genau markieren', '4.2', '4-2-wettlauf.html#kritisch', 'Absperrband', 'Du sperrst die Kasse von Hand ab und gibst sie wieder frei'],
        ['schluessel', '🔑', 'Schlüsselmeister', 'alle drei Missionen im Labor „Sperre setzen“', '4.3', '4-3-monitor.html#labor', 'Kassenschloss', 'Die Kasse sperrt und öffnet sich automatisch'],
        ['monitor', '🕵️', 'Monitor-Kenner', 'alle vier Fassungen richtig einschätzen', '4.3', '4-3-monitor.html#fassungen', 'Kurzer Abschnitt', 'Kassieren dauert nur noch halb so lange'],
        ['meisterkasse', '💻', 'Kassenbauer', 'Java-Projekt Monitor: alle Tests grün', '4.3', '4-3-monitor.html#java', 'Trinkgeld', 'Jeder Gast zahlt 1 € mehr'],
        ['theke', '⌨️', 'Thekenprofi', 'im Duell beide Runden spielen', '4.4', '4-4-ausgabetheke.html#duell', 'Ausgabetheke', 'Köche stellen Fertiges ab, Lea kassiert allein'],
        ['wecker', '🔔', 'Regelmeister', 'alle drei Missionen der Regel-Werkstatt', '4.4', '4-4-ausgabetheke.html#regeln', 'Klingel', 'Lea merkt sofort, wenn ein Teller da ist'],
        ['puffer', '💻', 'Thekenbauer', 'Java-Projekt Ausgabetheke: alle Tests grün', '4.4', '4-4-ausgabetheke.html#java', 'Große Theke', 'Sechs statt drei Plätze auf der Theke'],
        ['graph', '🕸️', 'Kreisfinder', 'alle sechs Graphen auf Anhieb richtig lesen', '4.5', '4-5-verklemmung.html#lesen', 'Warnblick', 'Du siehst den Zuteilungsgraphen und wirst vor Kreisen gewarnt'],
        ['knoten', '🪢', 'Entwirrer', 'alle drei Missionen im Verklemmungs-Labor', '4.5', '4-5-verklemmung.html#labor', 'Feste Reihenfolge', 'Alle greifen zuerst zur Zange, nichts verklemmt mehr'],
        ['massnahme', '🔧', 'Problemlöser', 'mindestens drei Maßnahmen auf Anhieb zuordnen', '4.5', '4-5-verklemmung.html#massnahmen', 'Zweites Werkzeug', 'Es gibt zwei Zangen und zwei Pfannen'],
        ['philosoph', '🍝', 'Philosoph', 'Java-Projekt Philosophen: alle Tests grün (freiwillig)', '4.5', '4-5-verklemmung.html#java', 'Ruhe am Herd', 'Gegartes verbrennt erst nach doppelter Zeit']
    ];
    const RAENGE = [[0, 'Aushilfe'], [1, 'Küchenhilfe'], [3, 'Koch'], [6, 'Souschef'], [9, 'Küchenchef'], [12, 'Truck-Chef'], [15, 'Festwirt']];
    const COACH_ABZEICHEN = { 'i12-43-monitor': 'meisterkasse', 'i12-44-theke': 'puffer', 'i12-45-philosophen': 'philosoph' };
    function faehigkeit(id) { const x = ABZEICHEN.find(a => a[0] === id); return x && { id, bild: x[1], weg: x[3], station: x[4], seite: x[5], kann: x[6], wirkung: x[7] }; }
    function rang(n) { const i = RAENGE.reduce((a, r, k) => n >= r[0] ? k : a, 0); return { level: i + 1, titel: RAENGE[i][1], ab: RAENGE[i][0], bis: RAENGE[i + 1] ? RAENGE[i + 1][0] : null, naechster: RAENGE[i + 1] ? RAENGE[i + 1][1] : null }; }
    // Stadtfest: Fähigkeiten wirken dort erst, wenn die Station im Spiel gekauft ist (stadtfest.js)
    function fest() { const f = lies('npStadtfest', null), g = f && f.v === 2 ? f : { muenzen: 0, gekauft: [], level: {} }; return { muenzen: g.muenzen, hat: nr => g.gekauft.includes(nr), sterne: Object.values(g.level).reduce((a, x) => a + x.s, 0) }; }
    const anzahl = () => { const a = lies('npAbzeichen', {}); return ABZEICHEN.filter(x => a[x[0]]).length; };

    function abzeichen(id) {
        const a = lies('npAbzeichen', {});
        if (a[id]) return;
        const vorher = rang(anzahl());
        a[id] = Date.now(); schreib('npAbzeichen', a);
        const f = faehigkeit(id), jetzt = rang(anzahl());
        if (f) {
            const t = h('div', { cls: 'bb-toast np-toast', role: 'status' }, [h('strong', { text: f.bild + ' Gelernt: ' + f.kann }), h('span', { text: f.wirkung + '.' }), jetzt.level > vorher.level ? h('span', { cls: 'np-aufstieg', text: '⬆ Level ' + jetzt.level + ': ' + jetzt.titel }) : '', h('a', { href: 'stadtfest.html', text: fest().hat(f.station) ? 'Im Stadtfest ausprobieren →' : 'Im Stadtfest Station ' + f.station + ' kaufen, dann wirkt sie →' })]);
            const schon = document.querySelectorAll('.np-toast').length;      // mehrere Meldungen übereinander
            if (schon) t.style.bottom = 1.5 + schon * 9 + 'rem';
            document.body.append(t);
            setTimeout(() => t.classList.add('weg'), 7000);
            setTimeout(() => t.remove(), 7600);
        }
        document.querySelectorAll('[data-abzeichen-wand]').forEach(wand);
        document.querySelectorAll('[data-karriere]').forEach(karriere);
    }
    document.addEventListener('stadtfest-stand', () => { document.querySelectorAll('[data-abzeichen-wand]').forEach(wand); document.querySelectorAll('[data-karriere]').forEach(karriere); });
    window.addEventListener('coach-gruen', e => { if (COACH_ABZEICHEN[e.detail]) abzeichen(COACH_ABZEICHEN[e.detail]); });

    function wand(box) {
        const a = lies('npAbzeichen', {}), nur = box.dataset.abzeichenWand;
        const liste = ABZEICHEN.filter(x => !nur || x[4] === nur);
        box.textContent = '';
        box.append(h('p', { cls: 'bb-wand-kopf', text: liste.filter(x => a[x[0]]).length + ' von ' + liste.length + ' Fähigkeiten' + (nur ? ' dieser Station' : '') }));
        box.append(h('div', { cls: 'bb-wand np-wand' }, liste.map(x => h(nur ? 'div' : 'a', Object.assign({ cls: 'bb-abz' + (a[x[0]] ? ' hat' : '') }, nur ? {} : { href: x[5] }), [
            h('span', { cls: 'bb-abz-icon', text: a[x[0]] ? x[1] : '🔒' }), h('strong', { text: x[6] }), h('small', { text: x[7] }), h('small', { cls: 'np-weg', text: a[x[0]] ? (fest().hat(x[4]) ? '✅ wirkt im Stadtfest' : '🎪 im Stadtfest noch Station ' + x[4] + ' kaufen') : x[4] + ' · ' + x[3] })]))));
    }
    // Leiste oben auf jeder Station: Level, Fortschritt, nächste Fähigkeit dieser Station
    function karriere(box) {
        const a = lies('npAbzeichen', {}), n = anzahl(), r = rang(n), hier = box.dataset.karriere;
        const offen = ABZEICHEN.find(x => !a[x[0]] && (!hier || x[4] === hier)) || ABZEICHEN.find(x => !a[x[0]]);
        const sf = fest();
        box.className = 'np-karriere'; box.textContent = '';
        box.append(h('div', { cls: 'np-level' }, [h('small', { text: 'Level' }), h('strong', { text: String(r.level) })]),
            h('div', { cls: 'np-k-mitte' }, [h('p', {}, [h('strong', { text: r.titel }), r.naechster ? ' · noch ' + (r.bis - n) + (r.bis - n === 1 ? ' Fähigkeit' : ' Fähigkeiten') + ' bis ' + r.naechster : ' · höchstes Level erreicht']),
                h('div', { cls: 'np-k-balken', 'aria-hidden': 'true' }, ABZEICHEN.map(x => h('span', { cls: a[x[0]] ? 'hat' : '', title: x[6] }))),
                offen ? h('p', { cls: 'np-k-next' }, ['Nächste Fähigkeit: ', h('strong', { text: offen[6] }), ' (' + offen[7] + '). So geht’s: ', h('a', { href: offen[5], text: offen[4] + ', ' + offen[3] })]) : h('p', { cls: 'np-k-next', text: 'Du hast alle Fähigkeiten gelernt, die es bisher gibt.' }),
                hier && a && ABZEICHEN.some(x => x[4] === hier && a[x[0]]) && !sf.hat(hier) ? h('p', { cls: 'np-k-kauf', text: 'Damit deine Fähigkeiten aus ' + hier + ' im Stadtfest wirken, musst du die Station dort noch kaufen.' }) : '']),
            h('a', { cls: 'np-k-fest', href: 'stadtfest.html' }, [h('span', { text: '🎪 Stadtfest' }), h('small', { text: '★ ' + sf.sterne + ' von 39 · ' + sf.muenzen + ' Münzen' })]));
    }

    // ---------- Quiz ----------
    function quiz(frage) {
        const richtig = +frage.dataset.richtig - 1, knoepfe = [...frage.querySelectorAll('.bb-optionen button')], erkl = frage.querySelector('.bb-erkl');
        if (erkl) erkl.hidden = true;
        knoepfe.forEach((b, i) => {
            b.type = 'button';
            b.addEventListener('click', () => {
                if (i !== richtig) { b.classList.add('falsch'); b.disabled = true; return; }
                b.classList.add('richtig'); knoepfe.forEach(x => { x.disabled = true; });
                if (erkl) erkl.hidden = false;
            });
        });
    }

    // =====================================================================
    //  Zeitstreifen: wer arbeitet wann woran?
    // =====================================================================
    // zeilen: [{ name, zellen: 'AAAbb..' }] – Großbuchstabe = Arbeit, Kleinbuchstabe = läuft von selbst, Punkt = nichts
    function streifen(box, zeilen, namen, breiteMin) {
        const n = Math.max(...zeilen.map(z => z.zellen.length), breiteMin || 1), L = 92, W = 640, zelle = (W - L - 8) / n, Z = 30;
        const g = svg(box, W, zeilen.length * Z + 24, 'Zeitstreifen: ' + zeilen.map(z => z.name + ' ' + z.zellen).join(', '));
        zeilen.forEach((z, r) => {
            const y = 4 + r * Z;
            s('text', { x: L - 8, y: y + 13, class: 'zs-name' }, g, z.name);
            for (let i = 0; i < z.zellen.length;) {
                let j = i; while (j < z.zellen.length && z.zellen[j] === z.zellen[i]) j++;
                const c = z.zellen[i], x = L + i * zelle, w = (j - i) * zelle;
                if (c !== '.') {
                    s('rect', { x: x + .5, y, width: Math.max(1, w - 1), height: Z - 6, rx: 3, class: 'zs z' + c.toUpperCase() + (c === c.toLowerCase() ? ' warten' : '') }, g);
                    const t = (namen && namen[c.toUpperCase()]) || c.toUpperCase();
                    if (w > 16) s('text', { x: x + w / 2, y: y + 13, class: 'zs-text' }, g, t);
                } else s('rect', { x: x + .5, y: y + 8, width: Math.max(1, w - 1), height: 8, class: 'zs-leer' }, g);
                i = j;
            }
        });
        const y = zeilen.length * Z + 4;
        s('line', { x1: L, y1: y, x2: W - 8, y2: y, class: 'zs-achse' }, g);
        s('text', { x: W - 8, y: y + 12, class: 'zs-zeit' }, g, 'Zeit →');
    }
    function streifenStatisch(box) {
        streifen(box, box.dataset.streifen.split('|').map(t => { const p = t.split(':'); return { name: p[0].trim(), zellen: p[1].trim() }; }));
    }

    // =====================================================================
    //  Rushhour im Foodtruck (4.1)
    // =====================================================================
    // ['A', Dauer, Text] braucht einen Koch · ['W', Dauer, Text] läuft von selbst
    const GERICHTE = [
        { id: 'B', bild: '🍔', name: 'Burger', phasen: [['A', 2, 'Patty auflegen'], ['W', 5, 'Patty brät'], ['A', 1, 'wenden'], ['W', 4, 'brät fertig'], ['A', 4, 'belegen']] },
        { id: 'P', bild: '🍟', name: 'Pommes', phasen: [['A', 2, 'einfüllen'], ['W', 7, 'frittieren'], ['A', 3, 'salzen und eintüten']] },
        { id: 'S', bild: '🥗', name: 'Salat', phasen: [['A', 10, 'Gemüse schneiden'], ['A', 3, 'anrichten']] }
    ];
    const GEDULD = 5;      // so lange darf Gegartes unbeachtet stehen, dann ist es verbrannt
    const BILDER = { B: '🍔', P: '🍟', S: '🥗' };
    const KOECHE = ['👨‍🍳 Sepp', '🧑‍🍳 Max'];

    const startZustand = () => ({ t: 0, d: GERICHTE.map(g => ({ p: 0, rest: g.phasen[0][1], steht: 0 })), wo: [null, null], verbrannt: 0, log: { koch: ['', ''], gericht: ['', '', ''] } });
    const gerichtFertig = (z, i) => z.d[i].p >= GERICHTE[i].phasen.length;
    const allesFertig = z => z.d.every((x, i) => gerichtFertig(z, i));
    // ein Takt (1 s); z wird verändert
    function takt(z) {
        z.t++;
        const art = z.d.map((x, i) => gerichtFertig(z, i) ? '-' : GERICHTE[i].phasen[x.p][0]);
        z.wo.forEach((w, k) => { z.log.koch[k] += w !== null && art[w] === 'A' ? GERICHTE[w].id : '.'; });
        z.d.forEach((x, i) => {
            const ph = GERICHTE[i].phasen, id = GERICHTE[i].id;
            if (art[i] === '-') { z.log.gericht[i] += '.'; return; }
            if (art[i] === 'W') { x.rest--; z.log.gericht[i] += id.toLowerCase(); }
            else if (z.wo.includes(i)) { x.rest--; x.steht = 0; z.log.gericht[i] += id; }
            else {
                z.log.gericht[i] += '.';
                if (x.p > 0 && ph[x.p - 1][0] === 'W' && x.rest === ph[x.p][1] && ++x.steht > GEDULD) {
                    x.p = 0; x.rest = ph[0][1]; x.steht = 0; z.verbrannt++; z.ebenVerbrannt = i;
                }
            }
            if (x.rest === 0) { x.p++; x.steht = 0; x.rest = x.p < ph.length ? ph[x.p][1] : 0; }
        });
    }
    function nacheinander() {
        const z = startZustand();
        while (!allesFertig(z)) { z.wo[0] = z.d.findIndex((x, i) => !gerichtFertig(z, i)); takt(z); }
        return z;
    }
    window.NP = { h, s, svg, knopf, lies, schreib, abzeichen, faehigkeit, bereit, streifen, rushhour: { startZustand, takt, allesFertig, nacheinander } };

    function rushhour(box) {
        box.classList.add('bb-spiel');
        let z = startZustand(), modus = 1, uhr = null, laeuft = false, tempo = 800;
        const beste = lies('npRushhour', {});
        const zeit = h('span', { cls: 'bb-chip', text: '0 s' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🚚 Rushhour im Foodtruck' }), zeit]));
        const tabs = h('div', { cls: 'np-tabs', role: 'group', 'aria-label': 'Spielmodus' });
        const auftrag = h('p', { cls: 'bb-auftrag' });
        const karten = h('div', { cls: 'np-gerichte' });
        const start = knopf('▶ Los', 'knopf-haupt', () => laeuft ? halt() : los());
        const wahl = h('select', { 'aria-label': 'Tempo' }, [['1200', 'gemütlich'], ['800', 'normal'], ['500', 'flott']].map(x => h('option', { value: x[0], text: x[1] })));
        wahl.value = '800';
        wahl.addEventListener('change', () => { tempo = +wahl.value; if (laeuft) { halt(); los(); } });
        const meldung = h('p', { cls: 'bb-meldung', role: 'status' });
        const bild = h('div', { cls: 'np-scroll' }), vergleich = h('div', { cls: 'bb-balken' });
        box.append(tabs, auftrag, karten, h('div', { cls: 'bb-knoepfe' }, [start, knopf('Von vorn', '', neu), h('label', {}, ['Tempo: ', wahl])]), meldung, bild, vergleich);

        const MODI = [
            { name: '1 Nacheinander', text: 'Sepp macht immer nur ein Gericht und wartet daneben, bis es ganz fertig ist. Drücke „Los“ und sieh dir an, wie lange das dauert.' },
            { name: '2 Sepp allein', text: 'Jetzt entscheidest du, wo Sepp gerade arbeitet: Klicke ein Gericht an oder drücke die Tasten 1, 2, 3. Was brät oder frittiert, läuft von selbst weiter. Aber Vorsicht: Steht es länger als 5 s fertig herum, verbrennt es und du fängst das Gericht neu an.' },
            { name: '3 Sepp und Max', text: 'Max hilft mit. Spielt am besten zu zweit an einer Tastatur: Sepp mit den Tasten 1, 2, 3 und Max mit 8, 9, 0. An einem Gericht kann immer nur einer arbeiten.' }
        ];
        MODI.forEach((m, i) => tabs.append(knopf(m.name, '', () => { modus = i; neu(); })));

        function neu() {
            halt(); z = startZustand(); bild.textContent = ''; sage('');
            [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === modus)));
            auftrag.textContent = MODI[modus].text;
            start.disabled = false; wahl.disabled = modus === 0;
            baue(); zeige(); zeigeVergleich();
        }
        function sage(t, art) { meldung.textContent = t; meldung.className = 'bb-meldung ' + (art || ''); }
        function los() {
            if (allesFertig(z)) neu();
            laeuft = true; start.textContent = '⏸ Pause';
            uhr = setInterval(weiter, modus === 0 ? 180 : tempo);
        }
        function halt() { clearInterval(uhr); laeuft = false; start.textContent = z.t && !allesFertig(z) ? '▶ Weiter' : '▶ Los'; }
        function schicke(k, i) {
            if (modus === 0 || (k === 1 && modus < 2) || allesFertig(z)) return;
            if (z.wo[1 - k] === i) { sage('Da arbeitet schon ' + (k ? 'Sepp' : 'Max') + '. An einem Gericht kann nur einer arbeiten.', 'info'); return; }
            z.wo[k] = i; zeige();
        }
        function weiter() {
            if (modus === 0) z.wo[0] = z.d.findIndex((x, i) => !gerichtFertig(z, i));
            takt(z);
            if (z.ebenVerbrannt !== undefined) { sage('Autsch! ' + GERICHTE[z.ebenVerbrannt].name + ' verbrannt, zurück auf Anfang.', 'schlecht'); delete z.ebenVerbrannt; }
            zeige();
            if (allesFertig(z)) ende();
        }
        function ende() {
            halt(); start.textContent = '▶ Noch einmal';
            if (beste[modus] === undefined || z.t < beste[modus]) { beste[modus] = z.t; schreib('npRushhour', beste); }
            const leer = z.log.koch[0].split('.').length - 1;
            if (modus === 0) sage('Fertig nach ' + z.t + ' s. ' + leer + ' s davon stand Sepp nur daneben. Geht das besser? Weiter mit Spiel 2!', 'info');
            else {
                const gut = z.verbrannt === 0 && z.t <= (modus === 1 ? 30 : 20);
                if (gut) abzeichen(modus === 1 ? 'jongleur' : 'dreamteam');
                sage('Alle Gerichte sind nach ' + z.t + ' s fertig' + (z.verbrannt ? ', aber ' + z.verbrannt + '-mal ist etwas verbrannt.' : '.') + ' ' + (gut ? 'Stark!' : 'Für das Abzeichen: höchstens ' + (modus === 1 ? 30 : 20) + ' s und nichts verbrannt. Schau im Zeitstreifen nach Lücken.'), gut ? 'gut' : 'info');
            }
            bild.textContent = '';
            bild.append(h('p', { cls: 'bb-klein-titel', text: 'Dein Zeitstreifen: kräftig = ein Koch arbeitet, blass = läuft von selbst, dünn = nichts passiert' }));
            const zeilen = [{ name: 'Sepp', zellen: z.log.koch[0] }];
            if (modus === 2) zeilen.push({ name: 'Max', zellen: z.log.koch[1] });
            GERICHTE.forEach((g, i) => zeilen.push({ name: g.name, zellen: z.log.gericht[i].replace(/\.+$/, '') || '.' }));
            streifen(bild, zeilen, BILDER, 41);
            zeigeVergleich();
        }
        // Karten werden nur bei neu() gebaut und danach aktualisiert: sonst ginge ein Klick während des Takts verloren
        let teile = [];
        function baue() {
            karten.textContent = '';
            const tasten = [['1', '2', '3'], ['8', '9', '0']];
            teile = GERICHTE.map((g, i) => {
                const koch = h('span', { cls: 'np-g-koch np-folge' }), tun = h('p', { cls: 'np-g-tun' }), warn = h('p', { cls: 'np-g-warn' });
                const punkte = g.phasen.map(p => h('span', { style: 'flex:' + p[1] }));
                const griffe = (modus === 0 ? [] : modus === 1 ? [0] : [0, 1]).map(q => knopf(KOECHE[q] + ' hierher [' + tasten[q][i] + ']', '', () => schicke(q, i)));
                const k = h('div', {}, [h('div', { cls: 'np-g-kopf' }, [h('span', { cls: 'np-g-bild', text: g.bild }), h('strong', { text: g.name }), koch]), tun,
                    h('div', { cls: 'np-g-punkte', 'aria-hidden': 'true' }, punkte), warn].concat(griffe));
                karten.append(k);
                return { k, koch, tun, warn, punkte, griffe };
            });
        }
        function zeige() {
            zeit.textContent = z.t + ' s';
            GERICHTE.forEach((g, i) => {
                const x = z.d[i], e = teile[i], aus = gerichtFertig(z, i), ph = aus ? null : g.phasen[x.p];
                const da = [0, 1].filter(q => z.wo[q] === i && !aus);
                const dringend = !aus && !da.length && ph[0] === 'A' && x.p > 0 && g.phasen[x.p - 1][0] === 'W' && x.rest === ph[1];
                e.k.className = 'np-gericht g' + g.id + (aus ? ' fertig' : '') + (dringend ? ' dringend' : '');
                e.koch.replaceChildren(...da.map(q => h('span', { cls: 'f' + q, text: KOECHE[q] })));
                e.tun.textContent = aus ? '✅ fertig' : (ph[0] === 'W' ? '🔥 ' : '✋ ') + ph[2] + ' (noch ' + x.rest + ' s)';
                e.warn.textContent = dringend ? '⚠️ verbrennt in ' + (GEDULD + 1 - x.steht) + ' s' : '';
                e.punkte.forEach((p, j) => { p.className = (g.phasen[j][0] === 'W' ? 'w' : 'a') + (j < x.p ? ' war' : j === x.p ? ' dran' : ''); });
                e.griffe.forEach((b, q) => { b.disabled = aus; b.classList.toggle('knopf-haupt', z.wo[q] === i && !aus); });
            });
        }
        function zeigeVergleich() {
            vergleich.textContent = '';
            if (!Object.keys(beste).length) return;
            vergleich.append(h('p', { cls: 'bb-klein-titel', text: 'Deine besten Zeiten' }));
            MODI.forEach((m, i) => {
                const t = beste[i];
                vergleich.append(h('div', { cls: 'bb-balken-zeile' }, [h('span', { text: m.name }), h('span', { cls: 'bb-balken-spur' }, [h('span', { cls: 'bb-balken-fuell ' + ['liste', 'np-o', 'aus'][i], style: 'width:' + (t ? Math.min(100, t / 45 * 100) : 0) + '%' })]), h('strong', { text: t ? t + ' s' : '–' })]));
            });
        }
        document.addEventListener('keydown', e => {
            if (!laeuft || modus === 0 || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
            const a = '123'.indexOf(e.key), b = '890'.indexOf(e.key);
            if (e.key.length !== 1) return;
            if (a >= 0) { schicke(0, a); e.preventDefault(); } else if (b >= 0 && modus === 2) { schicke(1, b); e.preventDefault(); }
        });
        modus = 0; neu();
    }

    // =====================================================================
    //  Task oder Thread? (4.1)
    // =====================================================================
    const KARTEN = [
        ['Der ganze Foodtruck mit eigener Küche und eigener Kasse', 0, 'Der Truck ist wie ein gestartetes Programm: Er hat alles, was er braucht, für sich allein.'],
        ['Max, der im selben Truck arbeitet wie Sepp', 1, 'Max und Sepp teilen sich Küche und Kasse, so wie Threads den Speicher ihres Prozesses teilen.'],
        ['Neben deinem Spiel läuft ein Virenscanner.', 0, 'Das sind zwei getrennte Programme, die das Betriebssystem gestartet hat.'],
        ['Im Spiel läuft Musik, während du die Figur steuerst.', 1, 'Musik und Steuerung gehören zum selben Programm.'],
        ['Die Textverarbeitung speichert automatisch, während du tippst.', 1, 'Ein Programm, mehrere Abläufe, die auf denselben Text zugreifen.'],
        ['Du startest zusätzlich zur Textverarbeitung den Taschenrechner.', 0, 'Ein weiteres Programm mit eigenem Speicher.'],
        ['Stürzt dieser Teil ab, läuft das andere Programm normal weiter.', 0, 'Prozesse sind voneinander abgeschottet. Das ist ihr großer Vorteil.'],
        ['Kann direkt auf dieselben Objekte zugreifen wie der andere Ablauf.', 1, 'Der gemeinsame Speicher macht Threads schnell und, wie du in 4.2 siehst, gefährlich.']
    ];
    function taskThread(box) {
        box.classList.add('bb-spiel');
        let i = 0, ok = 0;
        const zaehler = h('span', { cls: 'bb-chip' }), karte = h('p', { cls: 'np-karte' }), meldung = h('p', { cls: 'bb-meldung', role: 'status' });
        const b0 = knopf('📦 Task (Prozess)', 'np-gross', () => rate(0)), b1 = knopf('🧵 Thread', 'np-gross', () => rate(1)), weiter = knopf('Weiter →', 'knopf-haupt', () => { i++; zeige(); });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🧵 Task oder Thread?' }), zaehler]), karte, h('div', { cls: 'bb-knoepfe' }, [b0, b1, weiter]), meldung);
        function rate(w) {
            const k = KARTEN[i], gut = k[1] === w;
            if (gut) ok++;
            meldung.textContent = (gut ? 'Richtig. ' : 'Nein, das ist ein ' + (k[1] ? 'Thread' : 'Task') + '. ') + k[2];
            meldung.className = 'bb-meldung ' + (gut ? 'gut' : 'schlecht');
            b0.disabled = b1.disabled = true; weiter.hidden = false; weiter.focus({ preventScroll: true });
        }
        function zeige() {
            meldung.textContent = ''; meldung.className = 'bb-meldung';
            if (i >= KARTEN.length) {
                karte.textContent = ok + ' von ' + KARTEN.length + ' richtig.' + (ok === KARTEN.length ? ' Perfekt!' : ' Versuche es noch einmal, dann klappt das Abzeichen.');
                if (ok === KARTEN.length) abzeichen('sortiert');
                i = -1; ok = 0; b0.disabled = b1.disabled = true; weiter.hidden = false; weiter.textContent = 'Noch einmal'; zaehler.textContent = 'fertig';
                return;
            }
            weiter.textContent = 'Weiter →'; weiter.hidden = true; b0.disabled = b1.disabled = false;
            zaehler.textContent = 'Karte ' + (i + 1) + ' von ' + KARTEN.length;
            karte.textContent = KARTEN[i][0];
        }
        zeige();
    }

    bereit({ '.bb-frage': quiz, '[data-abzeichen-wand]': wand, '[data-karriere]': karriere, '[data-streifen]': streifenStatisch, '[data-rushhour]': rushhour, '[data-taskthread]': taskThread });
})();

/*
 * UML-Diagramme (Informatik, alle Jahrgangsstufen) – einheitliche Notation für Webseiten
 *
 *   window.UML.sequenz(box, d)    Sequenzdiagramm
 *     d = { linien: [{ id, kopf: 'sepp : Koch', akteur: true, farbe: 0–3, neu: true }], abstand, aktiv: ['id'], schritte: [Schritt, …], titel }
 *     Schritt: { art: 'sync',    von, zu, text, kurz }   Aufruf, gefüllte Spitze; kurz = Balken endet ohne gezeichnete Rückgabe; von = zu: Selbstaufruf
 *              { art: 'antwort', von, zu, text }         gestrichelt, offene Spitze; beendet den Balken von „von“
 *              { art: 'async',   von, zu, text }         offene Spitze, der Aufrufer arbeitet weiter
 *              { art: 'neu',     von, zu, text }         «create», gestrichelt, endet am Kopf des neuen Objekts (linien-Eintrag mit neu: true)
 *              { art: 'sync', …, wartet: true } … { art: 'eintritt', bei }   Aufruf wartet vor einem Monitor, Balken beginnt erst beim Eintritt
 *              Balken nach einem asynchronen Aufruf: Der Aufrufer wartet nicht. Hat er nichts mehr zu tun, 'ende' (oder Feld endet: 'id' am
 *              Schritt); läuft er weiter, zeigt eine Notiz den Grund (z. B. „wartet (join)“). Nie einfach bis unten durchlaufen lassen.
 *              { art: 'ende', bei }                      beendet den Balken · { art: 'notiz', bei, seite: 'r'|'l', text }  UML-Notiz
 *     Konvention: Objekte (auch im Sequenzdiagramm) haben abgerundete Ecken, Klassen eckige.
 *   window.UML.klassen(box, d)    Klassen- und Objektdiagramm
 *     d = { b, h, kaesten: [{ id, x, y, b, titel, stereo, kursiv, objekt, attribute, methoden, farbe }], linien: [{ art, p, texte }], titel }
 *     art: 'assoz' (offene Spitze) | 'ungerichtet' | 'erbt' | 'impl' | 'strich'
 *     p: Punkte [x, y] oder ['id', 'l'|'r'|'o'|'u', Abstand von oben bzw. links] ; texte: [[x, y, Text, Anker]]
 *   Fertige Bilder   <div data-uml="name">        (Daten in BILDER)
 *   Sequenz-Baukasten <div data-baukasten>        Stand in localStorage 'umlBaukasten'
 *   Multiplizitäten   <div data-multiplizitaet>
 *   Quiz              <div class="um-frage" data-richtig="2"> … <div class="um-optionen"><button>… <p class="um-erkl">
 *
 * Optik: uml.css. Keine Abhängigkeiten, keine Daten verlassen den Browser.
 */
(function () {
    'use strict';

    let zaehler = 0;
    function s(name, attrs, eltern, text) {
        const e = document.createElementNS('http://www.w3.org/2000/svg', name);
        Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
        if (text !== undefined) e.textContent = text;
        if (eltern) eltern.append(e);
        return e;
    }
    function h(name, attrs, kinder) {
        const e = document.createElement(name);
        Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'cls') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v); });
        (kinder || []).forEach(k => e.append(k));
        return e;
    }
    function knopf(text, cls, tun) {
        const b = h('button', { type: 'button', cls: 'um-knopf ' + (cls || ''), text });
        b.addEventListener('click', tun);
        return b;
    }
    function flaeche(box, b, hoehe, titel) {
        const g = s('svg', { viewBox: '0 0 ' + b + ' ' + hoehe, class: 'um-svg', role: 'img', 'aria-label': titel || 'Diagramm', style: 'max-width:' + b + 'px;min-width:' + Math.min(b, Math.max(300, b * .72)) + 'px' }, box);
        const id = 'um' + (++zaehler), d = s('defs', {}, g);
        const spitze = (n, pfad, cls, gr) => s('path', { d: pfad, class: cls }, s('marker', { id: id + n, viewBox: '-1 -1 14 12', refX: 10, refY: 5, markerWidth: gr, markerHeight: gr, orient: 'auto', markerUnits: 'userSpaceOnUse' }, d));
        spitze('voll', 'M0 0 L10 5 L0 10 z', 'um-sp-voll', 12);       // synchroner Aufruf
        spitze('offen', 'M0 0 L10 5 L0 10', 'um-sp-offen', 12);       // asynchron, Rückgabe, Assoziation
        spitze('dreieck', 'M0 0 L10 5 L0 10 z', 'um-sp-dreieck', 18); // erbt, implementiert
        return { g, spitze: n => 'url(#' + id + n + ')' };
    }

    // =====================================================================
    //  Sequenzdiagramm
    // =====================================================================
    function sequenz(box, d) {
        const A = d.abstand || 190, ZEILE = 32, KOPF = 28, RAND = 88;
        const b = RAND * 2 + A * (d.linien.length - 1);
        const L = {};
        const hatAkteur = d.linien.some(l => l.akteur), start = hatAkteur ? 62 : KOPF + 8;
        d.linien.forEach((l, i) => { L[l.id] = { ...l, x: RAND + i * A, y0: start, stapel: [], balken: [] }; });
        let y = start + 14;
        const teile = [];
        const oeffne = (id, t) => L[id].stapel.push({ von: t, tiefe: L[id].stapel.length });
        const schliesse = (id, t) => { const k = L[id].stapel.pop(); if (k) L[id].balken.push({ ...k, bis: t }); };
        const kante = (id, richtung) => L[id].x + richtung * 5 + Math.max(0, L[id].stapel.length - 1) * 5;
        (d.aktiv || []).forEach(id => oeffne(id, start + 4));
        d.schritte.forEach((st, i) => {
            if (st.art === 'ende') { schliesse(st.bei, y - 10); return; }
            if (st.art === 'eintritt') { y += 8; oeffne(st.bei, y - 6); return; }
            if (st.art === 'notiz') {
                const r = st.seite === 'l' ? -1 : 1, w = Math.max(60, st.text.length * 7.4 + 20);
                teile.push({ art: 'notiz', x: r > 0 ? kante(st.bei, 1) + 7 : kante(st.bei, -1) - 7 - w, y: y - 6, w, text: st.text, i });
                y += ZEILE; return;
            }
            y += 8;
            const r = L[st.zu].x > L[st.von].x ? 1 : -1;
            if (st.art === 'neu') {
                L[st.zu].y0 = y + KOPF / 2 + 2; L[st.zu].kopfY = y - KOPF / 2;
                teile.push({ art: 'neu', x1: kante(st.von, r), x2: L[st.zu].x - r * 76, y, text: st.text || '«create»', i });
                y += ZEILE; return;
            }
            if (st.von === st.zu) {
                const x1 = kante(st.von, 1);
                oeffne(st.zu, y + 14);
                teile.push({ art: 'selbst', x1, x2: kante(st.zu, 1), y, text: st.text, i });
                y += ZEILE + 8; return;
            }
            if (st.art === 'antwort') {
                const x1 = kante(st.von, r);
                schliesse(st.von, y + 2);
                teile.push({ art: 'antwort', x1, x2: kante(st.zu, -r), y, text: st.text || '', i });
            } else {
                const x1 = kante(st.von, r);
                if (!st.wartet) oeffne(st.zu, y - 2);
                teile.push({ art: st.art, x1, x2: r > 0 ? L[st.zu].x - 5 : kante(st.zu, 1), y, text: st.text, i });
                if (st.kurz) schliesse(st.zu, y + 12);
            }
            if (st.endet) schliesse(st.endet, y + 16);
            y += ZEILE - 6;
        });
        Object.values(L).forEach(l => { while (l.stapel.length) schliesse(l.id, y + 2); });
        const H = Math.max(y + 14, d.hoehe || 0), { g, spitze } = flaeche(box, b, H, d.titel || 'Sequenzdiagramm');
        Object.values(L).forEach(l => {
            if (l.neu && l.kopfY === undefined) return;                        // noch nicht erzeugt
            s('line', { x1: l.x, y1: l.y0, x2: l.x, y2: H - 3, class: 'um-leben' }, g);
            if (l.akteur) {
                s('circle', { cx: l.x, cy: 10, r: 6, class: 'um-mann' }, g);
                s('path', { d: 'M' + l.x + ' 16 V30 M' + (l.x - 10) + ' 21 H' + (l.x + 10) + ' M' + (l.x - 8) + ' 41 L' + l.x + ' 30 L' + (l.x + 8) + ' 41', class: 'um-mann' }, g);
                s('text', { x: l.x, y: 52, class: 'um-mitte' }, g, l.kopf);
            } else {
                const ky = l.kopfY !== undefined ? l.kopfY : l.y0 - KOPF - 2;
                s('rect', { x: l.x - 76, y: ky, width: 152, height: KOPF, rx: 9, class: 'um-kopf f' + (l.farbe === undefined ? 'n' : l.farbe) }, g);
                s('text', { x: l.x, y: ky + KOPF / 2 + 1, class: 'um-mitte' }, g, l.kopf);
            }
            l.balken.sort((p, q) => p.tiefe - q.tiefe).forEach(k => s('rect', { x: l.x - 5 + k.tiefe * 5, y: k.von, width: 10, height: Math.max(6, k.bis - k.von), class: 'um-balken f' + (l.farbe === undefined ? 'n' : l.farbe) }, g));
        });
        teile.forEach(t => {
            const gr = s('g', { class: 'um-schritt', 'data-schritt': t.i }, g);
            if (t.art === 'notiz') {
                const e = 8, x = t.x, yo = t.y - 8;
                s('path', { d: 'M' + x + ' ' + yo + ' h' + (t.w - e) + ' l' + e + ' ' + e + ' v' + 14 + ' h-' + t.w + ' z M' + (x + t.w - e) + ' ' + yo + ' v' + e + ' h' + e, class: 'um-notiz' }, gr);
                s('text', { x: x + (t.w - 4) / 2, y: t.y + 4, class: 'um-mitte um-mono' }, gr, t.text);
                return;
            }
            if (t.art === 'selbst') {
                s('path', { d: 'M' + t.x1 + ' ' + t.y + ' h34 v18 H' + (t.x2 + 1), class: 'um-ruf', 'marker-end': spitze('voll') }, gr);
                s('text', { x: t.x1 + 42, y: t.y + 9, class: 'um-links um-mono' }, gr, t.text);
                return;
            }
            const strich = t.art === 'antwort' || t.art === 'neu';
            s('line', { x1: t.x1, y1: t.y, x2: t.x2, y2: t.y, class: strich ? 'um-ruf strich' : 'um-ruf', 'marker-end': spitze(t.art === 'sync' ? 'voll' : 'offen') }, gr);
            // Beschriftung neben dem Absender, damit lange Pfeile keine fremde Lebenslinie überdecken
            const weit = Math.abs(t.x2 - t.x1) > A * 1.2, r = t.x2 > t.x1 ? 1 : -1;
            const tx = weit ? t.x1 + r * (A / 2 - 5) : (t.x1 + t.x2) / 2;
            s('text', { x: tx, y: t.y - 8, class: 'um-mitte um-mono um-hof' }, gr, t.text);
        });
        return g;
    }

    // =====================================================================
    //  Klassen- und Objektdiagramm
    // =====================================================================
    function klassen(box, d) {
        const { g, spitze } = flaeche(box, d.b, d.h, d.titel || 'Klassendiagramm'), K = {};
        const linien = s('g', {}, g);
        d.kaesten.forEach(k => {
            const a = k.attribute || [], m = k.methoden, kopf = k.stereo ? 40 : 26, zeile = 18;
            const ha = k.nurKopf ? 0 : a.length * zeile + 8, hm = k.nurKopf || !m ? 0 : m.length * zeile + 8, H = kopf + ha + hm;
            K[k.id] = { ...k, H };
            const x = k.x, y = k.y, c = k.x + k.b / 2;
            const r = k.objekt ? 10 : 0;      // Klassen eckig, Objekte abgerundet
            s('rect', { x, y, width: k.b, height: H, rx: r, class: 'um-kasten f' + (k.farbe === undefined ? 'n' : k.farbe) }, g);
            s('path', { d: 'M' + x + ' ' + (y + kopf) + ' V' + (y + r) + ' q0 ' + -r + ' ' + r + ' ' + -r + ' H' + (x + k.b - r) + ' q' + r + ' 0 ' + r + ' ' + r + ' V' + (y + kopf) + ' z', class: 'um-kastenkopf f' + (k.farbe === undefined ? 'n' : k.farbe) }, g);
            if (k.stereo) s('text', { x: c, y: y + 13, class: 'um-mitte um-klein' }, g, k.stereo);
            s('text', { x: c, y: y + kopf - 13, class: 'um-mitte um-titel' + (k.kursiv ? ' kursiv' : '') + (k.objekt ? ' objekt' : '') }, g, k.titel);
            a.forEach((t, i) => s('text', { x: x + 8, y: y + kopf + 13 + i * zeile, class: 'um-links um-mono' }, g, t));
            if (hm) {
                s('line', { x1: x, y1: y + kopf + ha, x2: x + k.b, y2: y + kopf + ha, class: 'um-trenner' }, g);
                m.forEach((t, i) => s('text', { x: x + 8, y: y + kopf + ha + 13 + i * zeile, class: 'um-links um-mono' + (k.kursiv ? ' kursiv' : '') }, g, t));
            }
        });
        const punkt = p => {
            if (typeof p[0] === 'number') return p;
            const k = K[p[0]], o = p[2];
            return p[1] === 'l' ? [k.x, k.y + o] : p[1] === 'r' ? [k.x + k.b, k.y + o] : p[1] === 'o' ? [k.x + o, k.y] : [k.x + o, k.y + k.H];
        };
        (d.linien || []).forEach(l => {
            const pts = l.p.map(punkt), sp = { assoz: 'offen', erbt: 'dreieck', impl: 'dreieck' }[l.art];
            const a = { d: 'M' + pts.map(p => p.join(' ')).join(' L'), class: 'um-linie' + (l.art === 'impl' ? ' strich' : '') };
            if (sp) a['marker-end'] = spitze(sp);
            s('path', a, linien);
            (l.texte || []).forEach(t => s('text', { x: t[0], y: t[1], class: (t[3] === 'l' ? 'um-links' : t[3] === 'r' ? 'um-rechts' : 'um-mitte') + ' um-rolle um-hof' }, linien, t[2]));
        });
        return g;
    }

    // =====================================================================
    //  Fertige Bilder
    // =====================================================================
    const koch = (x, y, b) => ({ id: 'koch', x, y, b: b || 272, titel: 'Koch', farbe: 0, attribute: ['- kasse: Kasse', '- gaeste: int'], methoden: ['+ Koch(kasse: Kasse, gaeste: int)', '+ run()'] });
    const kasse = (x, y, b) => ({ id: 'kasse', x, y, b: b || 190, titel: 'Kasse', farbe: 1, attribute: ['- stand: int'], methoden: ['+ getStand(): int', '+ setStand(stand: int)'] });
    const BILDER = {
        klasse: box => klassen(box, { b: 620, h: 136, titel: 'Klasse Kasse mit Name, Attributen und Methoden',
            kaesten: [{ ...kasse(30, 20, 210) }],
            linien: [['Klassenname', 33], ['Attribute: Sichtbarkeit Name: Datentyp', 59], ['Methoden: Name(Parameter): Rückgabetyp', 104]].map(x => ({ art: 'ungerichtet', p: [[244, x[1]], [290, x[1]]], texte: [[296, x[1], x[0], 'l']] })) }),
        beziehungen: box => klassen(box, { b: 720, h: 300, titel: 'Vererbung, Implementierung und Assoziation',
            kaesten: [
                { id: 'le', x: 20, y: 20, b: 200, titel: 'ListenElement', stereo: '«abstract»', kursiv: true, farbe: 2, attribute: [], methoden: ['+ laenge(): int'] },
                { id: 'kn', x: 160, y: 190, b: 226, titel: 'Knoten', farbe: 0, attribute: ['- nachfolger: ListenElement', '- daten: DatenElement'], methoden: ['+ laenge(): int'] },
                { id: 'ab', x: 10, y: 190, b: 136, titel: 'Abschluss', farbe: 0, attribute: [], methoden: ['+ laenge(): int'] },
                { id: 'de', x: 470, y: 20, b: 242, titel: 'DatenElement', stereo: '«interface»', farbe: 1, attribute: [], methoden: ['+ gibSchluesselwert(): String'] },
                { id: 'ta', x: 500, y: 190, b: 160, titel: 'Taxi', farbe: 3, attribute: ['- nummer: int'], methoden: ['+ …'] }],
            linien: [
                { art: 'strich', p: [['ab', 'o', 60], [70, 150], [120, 150]] }, { art: 'strich', p: [['kn', 'o', 30], [190, 150], [120, 150]] },
                { art: 'erbt', p: [[120, 150], ['le', 'u', 100]] },
                { art: 'assoz', p: [['kn', 'o', 130], [290, 60], ['le', 'r', 40]], texte: [[296, 120, 'nachfolger', 'l'], [232, 50, '1', 'l']] },
                { art: 'assoz', p: [['kn', 'r', 55], [426, 245], [426, 60], ['de', 'l', 40]], texte: [[420, 150, 'daten', 'r'], [456, 50, '1']] },
                { art: 'impl', p: [['ta', 'o', 80], ['de', 'u', 110]] }] }),
        mult: box => klassen(box, { b: 660, h: 100, titel: 'Bestellung und Gast mit Multiplizitäten: beliebig viele Bestellungen, genau ein Gast',
            kaesten: [{ id: 'be', x: 20, y: 14, b: 180, titel: 'Bestellung', farbe: 0, attribute: ['- gast: Gast', '- preis: int'] }, { id: 'ga', x: 450, y: 14, b: 180, titel: 'Gast', farbe: 1, attribute: ['- name: String'] }],
            linien: [{ art: 'assoz', p: [['be', 'r', 34], ['ga', 'l', 34]], texte: [[325, 37, 'gast'], [438, 37, '1'], [214, 37, '*']] }] }),
        projekt: box => klassen(box, { b: 690, h: 250, titel: 'Klassendiagramm zum Projekt Kasse: Koch erbt von Thread und kennt genau eine Kasse, zu einer Kasse gehören beliebig viele Köche',
            kaesten: [{ id: 'th', x: 80, y: 10, b: 150, titel: 'Thread', farbe: 2, attribute: [], methoden: ['+ start()', '+ run()'] }, koch(20, 130), kasse(480, 130)],
            linien: [{ art: 'erbt', p: [['koch', 'o', 135], ['th', 'u', 75]] }, { art: 'assoz', p: [['koch', 'r', 50], ['kasse', 'l', 50]], texte: [[386, 169, 'kasse'], [468, 169, '1'], [306, 169, '*']] }] }),
        objekte: box => klassen(box, { b: 700, h: 150, titel: 'Objektdiagramm: sepp und max verweisen auf dieselbe Kasse',
            kaesten: [{ id: 's', x: 20, y: 30, b: 170, titel: 'sepp : Koch', objekt: true, farbe: 0, attribute: ['gaeste = 5000'] }, { id: 'k', x: 265, y: 30, b: 170, titel: 'kasse : Kasse', objekt: true, farbe: 1, attribute: ['stand = 20'] }, { id: 'm', x: 510, y: 30, b: 170, titel: 'max : Koch', objekt: true, farbe: 2, attribute: ['gaeste = 5000'] }],
            linien: [{ art: 'assoz', p: [['s', 'r', 26], ['k', 'l', 26]], texte: [[227, 44, 'kasse']] }, { art: 'assoz', p: [['m', 'l', 26], ['k', 'r', 26]], texte: [[473, 44, 'kasse']] }] }),
        sequenz: box => sequenz(box, { titel: 'Sequenzdiagramm mit allen Elementen', abstand: 200,
            linien: [{ id: 'h', kopf: 'Hauptprogramm', akteur: true }, { id: 's', kopf: 'sepp : Koch', farbe: 0, neu: true }, { id: 'k', kopf: 'kasse : Kasse', farbe: 1 }], aktiv: ['h'],
            schritte: [{ art: 'neu', von: 'h', zu: 's', text: '① «create»' }, { art: 'async', von: 'h', zu: 's', text: '② start()', endet: 'h' }, { art: 'sync', von: 's', zu: 'k', text: '③ getStand()' }, { art: 'antwort', von: 'k', zu: 's', text: '④ 20' }, { art: 'notiz', bei: 's', text: '⑤ neu = 20 + 6' }, { art: 'sync', von: 's', zu: 'k', text: 'setStand(26)', kurz: true }, { art: 'ende', bei: 's' }] }),
        synchron: box => sequenz(box, { titel: 'Synchroner Aufruf: Der Aufrufer wartet', abstand: 190, linien: [{ id: 'h', kopf: 'sepp : Koch', farbe: 0 }, { id: 'k', kopf: 'kasse : Kasse', farbe: 1 }], aktiv: ['h'],
            schritte: [{ art: 'sync', von: 'h', zu: 'k', text: 'getStand()' }, { art: 'antwort', von: 'k', zu: 'h', text: '20' }, { art: 'notiz', bei: 'h', text: 'erst jetzt weiter' }] }),
        asynchron: box => sequenz(box, { titel: 'Asynchroner Aufruf: Der Aufrufer arbeitet sofort weiter', abstand: 190, linien: [{ id: 'h', kopf: 'Hauptprogramm' }, { id: 's', kopf: 'sepp : Koch', farbe: 0 }], aktiv: ['h'],
            schritte: [{ art: 'async', von: 'h', zu: 's', text: 'start()' }, { art: 'notiz', bei: 'h', text: 'sofort weiter' }, { art: 'ende', bei: 'h' }, { art: 'notiz', bei: 's', text: 'run() läuft noch', seite: 'l' }] }),
        monitor: box => sequenz(box, { titel: 'Monitor: Max wartet, bis Sepp die Methode verlassen hat', abstand: 225,
            linien: [{ id: 's', kopf: 'sepp : Koch', farbe: 0 }, { id: 'k', kopf: 'kasse : Kasse', farbe: 1 }, { id: 'm', kopf: 'max : Koch', farbe: 2 }], aktiv: ['s', 'm'],
            schritte: [{ art: 'sync', von: 's', zu: 'k', text: 'kassieren(6)' }, { art: 'notiz', bei: 'k', seite: 'l', text: '① ② ③' }, { art: 'sync', von: 'm', zu: 'k', text: 'kassieren(9)', wartet: true }, { art: 'notiz', bei: 'm', seite: 'l', text: 'Max wartet' },
                { art: 'antwort', von: 'k', zu: 's', text: '' }, { art: 'eintritt', bei: 'k' }, { art: 'notiz', bei: 'k', seite: 'l', text: '① ② ③' }, { art: 'antwort', von: 'k', zu: 'm', text: '' }] }),
        warten: box => sequenz(box, { titel: 'Lea wartet mit wait an der leeren Theke, bis Sepp ablegt und weckt', abstand: 235,
            linien: [{ id: 'l', kopf: 'lea : Ausgabe', farbe: 3 }, { id: 't', kopf: 'theke : Theke', farbe: 1 }, { id: 's', kopf: 'sepp : Koch', farbe: 0 }], aktiv: ['l', 's'],
            schritte: [{ art: 'sync', von: 'l', zu: 't', text: 'holen()' }, { art: 'notiz', bei: 't', text: 'leer → wait()' }, { art: 'ende', bei: 't' }, { art: 'notiz', bei: 'l', text: 'Lea schläft' }, { art: 'sync', von: 's', zu: 't', text: 'ablegen("Burger")' }, { art: 'notiz', bei: 't', seite: 'l', text: 'notifyAll()' }, { art: 'antwort', von: 't', zu: 's', text: '' }, { art: 'eintritt', bei: 't' }, { art: 'notiz', bei: 't', text: 'prüft noch einmal' }, { art: 'antwort', von: 't', zu: 'l', text: '"Burger"' }] }),
        threads: box => sequenz(box, { titel: 'Zwei Threads: start ist asynchron, join wartet', abstand: 185,
            linien: [{ id: 'h', kopf: 'Hauptprogramm' }, { id: 's', kopf: 'sepp : Koch', farbe: 0 }, { id: 'k', kopf: 'kasse : Kasse', farbe: 1 }, { id: 'm', kopf: 'max : Koch', farbe: 2 }], aktiv: ['h'],
            schritte: [{ art: 'async', von: 'h', zu: 's', text: 'start()' }, { art: 'async', von: 'h', zu: 'm', text: 'start()' }, { art: 'notiz', bei: 'h', text: 'wartet (join)' }, { art: 'sync', von: 's', zu: 'k', text: 'getStand()' }, { art: 'antwort', von: 'k', zu: 's', text: '20' }, { art: 'sync', von: 'm', zu: 'k', text: 'getStand()' }, { art: 'antwort', von: 'k', zu: 'm', text: '20' }, { art: 'notiz', bei: 's', text: '…' }, { art: 'ende', bei: 's' }, { art: 'ende', bei: 'm' }, { art: 'notiz', bei: 'h', text: 'weiter' }] })
    };

    // =====================================================================
    //  Sequenz-Baukasten: zum Code das Diagramm zusammensetzen
    // =====================================================================
    const HP = { id: 'h', kopf: 'Hauptprogramm' };
    const AUFGABEN = [
        { id: 'a1', titel: 'Aufruf und Antwort', linien: [{ id: 's', kopf: 'sepp : Koch', farbe: 0 }, { id: 'k', kopf: 'kasse : Kasse', farbe: 1 }], aktiv: ['s'],
            code: '// sepp führt aus (in der Kasse sind 20 €):\nint alt = kasse.getStand();\nkasse.setStand(alt + 6);',
            schritte: [{ art: 'sync', von: 's', zu: 'k', text: 'getStand()' }, { art: 'antwort', von: 'k', zu: 's', text: '20' }, { art: 'sync', von: 's', zu: 'k', text: 'setStand(26)', kurz: true }] },
        { id: 'a2', titel: 'Neue Objekte', linien: [HP, { id: 'k', kopf: 'kasse : Kasse', farbe: 1, neu: true }, { id: 's', kopf: 'sepp : Koch', farbe: 0, neu: true }], aktiv: ['h'],
            code: '// Hauptprogramm:\nKasse kasse = new Kasse();\nKoch sepp = new Koch(kasse, 50);\nint stand = kasse.getStand();   // 0',
            schritte: [{ art: 'neu', von: 'h', zu: 'k', text: 'new Kasse()' }, { art: 'neu', von: 'h', zu: 's', text: 'new Koch(kasse, 50)' }, { art: 'sync', von: 'h', zu: 'k', text: 'getStand()' }, { art: 'antwort', von: 'k', zu: 'h', text: '0' }] },
        { id: 'a3', titel: 'Rekursion in der Liste', linien: [HP, { id: 'l', kopf: 'liste : Liste', farbe: 2 }, { id: 'k1', kopf: 'k1 : Knoten', farbe: 0 }, { id: 'k2', kopf: 'k2 : Knoten', farbe: 0 }], aktiv: ['h'],
            code: '// Hauptprogramm, die Liste hat zwei Knoten:\nint n = liste.laenge();\n// Liste:  return anfang.laenge();\n// Knoten: if (nachfolger == null) { return 1; }\n//         return nachfolger.laenge() + 1;',
            schritte: [{ art: 'sync', von: 'h', zu: 'l', text: 'laenge()' }, { art: 'sync', von: 'l', zu: 'k1', text: 'laenge()' }, { art: 'sync', von: 'k1', zu: 'k2', text: 'laenge()' }, { art: 'antwort', von: 'k2', zu: 'k1', text: '1' }, { art: 'antwort', von: 'k1', zu: 'l', text: '2' }, { art: 'antwort', von: 'l', zu: 'h', text: '2' }] },
        { id: 'a4', titel: 'Threads', linien: [HP, { id: 's', kopf: 'sepp : Koch', farbe: 0 }, { id: 'k', kopf: 'kasse : Kasse', farbe: 1 }, { id: 'm', kopf: 'max : Koch', farbe: 2 }], aktiv: ['h'],
            code: '// Hauptprogramm (Koch extends Thread):\nsepp.start();\nmax.start();\n// danach kommt zuerst max dran, in run():\nint alt = kasse.getStand();     // 20',
            schritte: [{ art: 'async', von: 'h', zu: 's', text: 'start()' }, { art: 'async', von: 'h', zu: 'm', text: 'start()', endet: 'h' }, { art: 'sync', von: 'm', zu: 'k', text: 'getStand()' }, { art: 'antwort', von: 'k', zu: 'm', text: '20' }] }
    ];
    const ARTEN = [['sync', '──▶ synchroner Aufruf'], ['async', '──> asynchroner Aufruf'], ['antwort', '- -> Rückgabe'], ['neu', '- -> Erzeugung «create»']];
    const lies = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch (e) { return v; } };
    const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privates Fenster */ } };

    function baukasten(box) {
        box.classList.add('um-spiel');
        const geschafft = lies('umlBaukasten', {});
        let a = AUFGABEN[0], n = 0;
        const tabs = h('div', { cls: 'um-knoepfe', role: 'group', 'aria-label': 'Aufgaben' }), code = h('pre', { cls: 'jv' }), bild = h('div', { cls: 'um-scroll' });
        const form = h('div', { cls: 'um-form' }), meldung = h('p', { cls: 'um-meldung', role: 'status' });
        box.append(h('p', { cls: 'um-spieltitel', text: '🧱 Sequenz-Baukasten' }), tabs, code, bild, form, meldung);
        const auswahl = (name, liste) => { const e = h('select', { 'aria-label': name }, [h('option', { value: '', text: '…' })].concat(liste.map(x => h('option', { value: x[0], text: x[1] })))); return e; };
        function neu(x) { a = x; n = 0; sage(''); zeige(); }
        function sage(t, art) { meldung.textContent = t; meldung.className = 'um-meldung ' + (art || ''); }
        function zeige() {
            tabs.textContent = '';
            AUFGABEN.forEach((x, i) => { const b = knopf((geschafft[x.id] ? '✅ ' : '') + (i + 1) + ' ' + x.titel, '', () => neu(x)); b.setAttribute('aria-pressed', String(x === a)); tabs.append(b); });
            code.textContent = a.code; bild.textContent = '';
            // noch nicht erzeugte Objekte gibt es im Diagramm noch nicht
            sequenz(bild, { linien: a.linien, aktiv: a.aktiv, schritte: a.schritte.slice(0, n), abstand: 185, hoehe: 130, titel: 'Dein Diagramm nach ' + n + ' Schritten' });
            form.textContent = '';
            if (n >= a.schritte.length) { form.append(knopf('Noch einmal', '', () => neu(a))); return; }
            const teil = a.linien.map(l => [l.id, l.kopf]), texte = [...new Set(a.schritte.map(x => x.text))].sort();
            const von = auswahl('Von', teil), art = auswahl('Pfeilart', ARTEN), text = auswahl('Beschriftung', texte.map(t => [t, t])), zu = auswahl('Zu', teil);
            form.append(h('strong', { text: 'Pfeil ' + (n + 1) + ' von ' + a.schritte.length + ':' }), h('label', {}, ['von ', von]), h('label', {}, ['Pfeil ', art]), h('label', {}, ['Text ', text]), h('label', {}, ['zu ', zu]), knopf('Einzeichnen', 'haupt', () => pruefe(von.value, art.value, text.value, zu.value)));
        }
        function pruefe(von, art, text, zu) {
            const w = a.schritte[n];
            if (!von || !art || !text || !zu) { sage('Fülle erst alle vier Felder aus.', 'info'); return; }
            if (text !== w.text) {
                // gleiche Nachricht, aber erst später: Reihenfolge; sonst passt der Text nicht
                sage('Das ist jetzt nicht dran. Lies den Code von oben nach unten: Was passiert als Nächstes?' + (n && a.schritte[n].art === 'antwort' ? ' Denk daran: Bei einem synchronen Aufruf kommt auch etwas zurück.' : ''), 'falsch'); return;
            }
            if (von !== w.von || zu !== w.zu) { sage(von === w.zu && zu === w.von ? 'Die beiden Objekte stimmen, aber der Pfeil zeigt in die falsche Richtung.' : w.art === 'antwort' ? 'Eine Rückgabe geht immer dorthin zurück, wo der Aufruf hergekommen ist.' : 'Die Beschriftung passt, aber wer ruft hier wen auf? Vor dem Punkt steht das Objekt, dessen Methode ausgeführt wird.', 'falsch'); return; }
            if (art !== w.art) {
                sage({ sync: 'Ein normaler Methodenaufruf: Der Aufrufer wartet, bis die Methode fertig ist. Welche Spitze gehört dazu?', async: 'start() wartet nicht, bis run() fertig ist. Das Hauptprogramm macht sofort weiter. Welcher Pfeil drückt das aus?',
                    antwort: 'Hier kommt ein Wert zurück, es wird nichts Neues aufgerufen.', neu: 'Mit new entsteht ein neues Objekt. Dafür gibt es einen eigenen Pfeil.' }[w.art], 'falsch'); return;
            }
            n++;
            if (n >= a.schritte.length) { geschafft[a.id] = true; schreib('umlBaukasten', geschafft); sage('Fertig! Das Diagramm passt zum Code.', 'gut'); } else sage('Passt.', 'gut');
            zeige();
            const erstes = form.querySelector('select'); if (erstes) erstes.focus({ preventScroll: true });
        }
        zeige();
    }

    // =====================================================================
    //  Multiplizitäten-Trainer
    // =====================================================================
    const MULT = ['1', '0..1', '*', '1..*', '3', '0..20'];
    const MKARTEN = [
        ['Knoten → Knoten (nachfolger): Beim letzten Knoten ist nachfolger gleich null.', '0..1', 'Keiner oder einer. Immer wenn null erlaubt ist, steht im Diagramm 0..1.'],
        ['Koch → Kasse (kasse): Der Konstruktor verlangt eine Kasse, jeder Koch hat genau eine.', '1', 'Genau einer, nie null. Ein einfaches Attribut vom Typ Kasse reicht.'],
        ['Playlist → Song (songs): beliebig viele Songs, am Anfang keiner.', '*', 'Der Stern bedeutet 0, 1, 2, … und ist die Kurzform von 0..*. Im Code braucht man dafür ein Array oder eine Liste.'],
        ['Bestellung → Gericht (gerichte): Eine Bestellung ohne Gericht gibt es nicht.', '1..*', 'Mindestens eines, nach oben offen.'],
        ['Flagge → Rechteck (oben, mitte, unten): Eine Flagge besteht aus genau drei Streifen.', '3', 'Auch eine feste Zahl ist erlaubt.'],
        ['Klassenzimmer → Schüler (plaetze): ein Array mit 20 Plätzen, manche sind leer.', '0..20', 'Untergrenze und Obergrenze. Ein Array begrenzt die Anzahl nach oben.'],
        ['Knoten → ListenElement (nachfolger) im Kompositum: Am Ende steht ein Abschluss, nie null.', '1', 'Genau das ist der Vorteil des Kompositums: Aus 0..1 wird 1, und kein if muss mehr auf null prüfen.'],
        ['Kasse ← Koch: Wie viele Köche können dieselbe Kasse benutzen?', '*', 'Beliebig viele. Steht auf der Seite der Aufrufer ein Stern und sind das Threads, musst du an Race Conditions denken (12, Station 4.2).']
    ];
    function multiplizitaet(box) {
        box.classList.add('um-spiel');
        let i = 0, ok = 0, versuch = 0;
        const kopf = h('p', { cls: 'um-spieltitel' }), karte = h('p', { cls: 'um-karte' }), opt = h('div', { cls: 'um-knoepfe' }), meldung = h('p', { cls: 'um-meldung', role: 'status' });
        const weiter = knopf('Weiter →', 'haupt', () => { i++; zeige(); });
        box.append(kopf, karte, opt, meldung, weiter);
        function zeige() {
            meldung.textContent = ''; meldung.className = 'um-meldung'; weiter.hidden = true; opt.textContent = ''; versuch = 0;
            if (i >= MKARTEN.length) { kopf.textContent = '🔢 Fertig'; karte.textContent = ok + ' von ' + MKARTEN.length + ' beim ersten Versuch richtig.'; opt.append(knopf('Noch einmal', '', () => { i = 0; ok = 0; zeige(); })); return; }
            kopf.textContent = '🔢 Welche Multiplizität? Karte ' + (i + 1) + ' von ' + MKARTEN.length; karte.textContent = MKARTEN[i][0];
            MULT.forEach(m => opt.append(knopf(m, 'um-mono', function () {
                versuch++;
                if (m !== MKARTEN[i][1]) { this.disabled = true; meldung.textContent = m + ' passt nicht. Wie viele sind es mindestens, wie viele höchstens?'; meldung.className = 'um-meldung falsch'; return; }
                if (versuch === 1) ok++;
                opt.querySelectorAll('button').forEach(b => { b.disabled = true; }); this.classList.add('haupt');
                meldung.textContent = MKARTEN[i][2]; meldung.className = 'um-meldung gut'; weiter.hidden = false; weiter.focus({ preventScroll: true });
            })));
        }
        zeige();
    }

    function quiz(f) {
        const richtig = +f.dataset.richtig - 1, kn = [...f.querySelectorAll('.um-optionen button')], erkl = f.querySelector('.um-erkl');
        if (erkl) erkl.hidden = true;
        kn.forEach((b, i) => { b.type = 'button'; b.classList.add('um-knopf'); b.addEventListener('click', () => {
            if (i !== richtig) { b.classList.add('falsch'); b.disabled = true; return; }
            b.classList.add('richtig'); kn.forEach(x => { x.disabled = true; }); if (erkl) erkl.hidden = false;
        }); });
    }

    window.UML = { sequenz, klassen };
    const male = () => document.querySelectorAll('[data-uml]').forEach(e => {
        if (e.umFertig) return;
        e.umFertig = true; e.classList.add('um-scroll'); BILDER[e.dataset.uml](e);
    });
    function los() {
        male();
        new MutationObserver(male).observe(document.body, { childList: true, subtree: true });   // Bilder in gestuften Lösungen
        document.querySelectorAll('[data-baukasten]').forEach(baukasten);
        document.querySelectorAll('[data-multiplizitaet]').forEach(multiplizitaet);
        document.querySelectorAll('.um-frage').forEach(quiz);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();

/*
 * Stadtfest, Kern (Informatik 12, Kapitel 4) – Regeln, Level, Wirtschaft; ohne Oberfläche, in Node testbar
 *
 * Köche bereiten Bestellungen zu und kassieren danach an der gemeinsamen Kasse in drei Schritten (① lesen, ② rechnen,
 * ③ schreiben) mit echten lokalen Werten alt/neu: Überlappen sich zwei Kassiervorgänge, geht wirklich Geld verloren.
 *
 * Fähigkeiten (Abzeichen der Stationen, Schlüssel siehe ABZEICHEN in nebenlaeufigkeit.js) wirken hier erst, wenn die
 * Station im Spiel GEKAUFT und die Aufgabe dort GELÖST ist:
 *   4.1: jongleur (Verzahnen) · dreamteam (Max) · sortiert (vierter Platz)
 *   4.2: scheduler (Röntgenblick) · endstaende (Kassensturz) · ruhig (zweite Kasse) · abschnitt (Absperrband von Hand)
 *   4.3: schluessel (Kassenschloss) · monitor (kurzer Abschnitt) · meisterkasse (Trinkgeld)
 *
 * window.Stadtfest: LEVEL, STATIONEN, neu, takt, schicke, bot, bandUm, ergebnis, sterne, lohn, …
 * Level und Ziele sind per Simulation gesucht: Level 3–5 brauchen 4.1, 6–7 brauchen 4.2, 8–9 brauchen 4.3. Ohne die Station ist das
 * Ziel auch bei perfektem Spiel nicht erreichbar, mit ihr auch bei halber Aufmerksamkeit (20. Perzentil) mit etwa 15 % Reserve.
 */
(function () {
    'use strict';

    const GEDULD = 5, MIETE = 15;
    const G = {
        B: { name: 'Burger', preis: 9, phasen: [['A', 2, 'Patty auflegen'], ['W', 5, 'Patty brät'], ['A', 1, 'wenden'], ['W', 4, 'brät fertig'], ['A', 2, 'belegen']] },
        P: { name: 'Pommes', preis: 5, phasen: [['A', 1, 'einfüllen'], ['W', 6, 'frittieren'], ['A', 2, 'salzen']] },
        S: { name: 'Salat', preis: 6, phasen: [['A', 4, 'schneiden'], ['A', 2, 'anrichten']] }
    };
    // mix: Häufigkeit der Gerichte · abstand: Takte zwischen Gästen · dauer: Takte der Schicht · ziel in €
    const LEVEL = [
        { id: 1, name: 'Probeessen', ort: 'Schulhof', mix: 'SSSP', koeche: 1, abstand: 13, geduld: 55, dauer: 80, ziel: 20, saat: 3, himmel: 'tag', text: 'Erst einmal warm werden: Salat und ein paar Pommes.' },
        { id: 2, name: 'Feierabend', ort: 'Schulhof', mix: 'SPBS', koeche: 1, abstand: 13, geduld: 52, dauer: 100, ziel: 32, saat: 12, himmel: 'tag', text: 'Die ersten Burger. Was brät, braucht Zeit.' },
        { id: 3, name: 'Freitagabend', ort: 'Marktplatz', mix: 'BBP', koeche: 1, abstand: 6, geduld: 58, dauer: 110, ziel: 40, saat: 384, himmel: 'abend', text: 'Wer neben der Pfanne stehen bleibt, schafft das nicht.', huerde: '4.1' },
        { id: 4, name: 'Blasmusik', ort: 'Marktplatz', mix: 'SPBS', koeche: 2, abstand: 7, geduld: 44, dauer: 110, ziel: 60, saat: 45, himmel: 'abend', text: 'Zu zweit geht es schneller. Aber stimmt die Kasse?', huerde: '4.1' },
        { id: 5, name: 'Kinderfest', ort: 'Marktplatz', mix: 'PPSPB', koeche: 2, abstand: 6.5, geduld: 42, dauer: 110, ziel: 55, saat: 77, himmel: 'tag', text: 'Viele kleine Bestellungen, viel Betrieb an der Kasse.', huerde: '4.1' },
        { id: 6, name: 'Volles Haus', ort: 'Festwiese', mix: 'SSP', koeche: 2, abstand: 5.5, geduld: 46, dauer: 110, ziel: 70, saat: 68, himmel: 'abend', text: 'Ohne Schutz der Kasse verschwindet hier fast die Hälfte der Einnahmen.', huerde: '4.2' },
        { id: 7, name: 'Open Air', ort: 'Festwiese', mix: 'SBPS', koeche: 2, abstand: 5, geduld: 42, dauer: 120, ziel: 85, saat: 46, himmel: 'nacht', text: 'Alle wollen vor dem Konzert noch etwas essen.', huerde: '4.2' },
        { id: 8, name: 'Riesenrad', ort: 'Festwiese', mix: 'PPS', koeche: 2, abstand: 4, geduld: 46, dauer: 120, ziel: 110, saat: 386, himmel: 'abend', text: 'Jetzt kostet jedes Zögern an der Kasse Gäste.', huerde: '4.3' },
        { id: 9, name: 'Feuerwerk', ort: 'Festwiese', mix: 'SPSBP', koeche: 2, abstand: 4, geduld: 42, dauer: 130, ziel: 125, saat: 395, himmel: 'nacht', text: 'Der große Abschluss. Mehr Gäste gehen nicht.', huerde: '4.3' }
    ];
    const STATIONEN = [
        { nr: '4.1', name: 'Gleichzeitig?', seite: '4-1-gleichzeitig.html', preis: 120, bild: '🚚', faehigkeiten: ['jongleur', 'dreamteam', 'sortiert'] },
        { nr: '4.2', name: 'Wettlauf um die Kasse', seite: '4-2-wettlauf.html', preis: 220, bild: '💸', faehigkeiten: ['scheduler', 'abschnitt', 'ruhig', 'endstaende'] },
        { nr: '4.3', name: 'Monitor', seite: '4-3-monitor.html', preis: 300, bild: '🔒', faehigkeiten: ['schluessel', 'monitor', 'meisterkasse'] },
        { nr: '4.4', name: 'Die Ausgabetheke', bald: true, bild: '🍽️', faehigkeiten: [] },
        { nr: '4.5', name: 'Nichts geht mehr', bald: true, bild: '⛔', faehigkeiten: [] }
    ];

    function neu(level, kann) {
        let s = level.saat;
        const zufall = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
        const liste = [];
        for (let t = 1, n = 0; t < level.dauer - 14; t += level.abstand * (.7 + .6 * zufall())) liste.push({ nr: n++, t: Math.round(t), typ: level.mix[Math.floor(zufall() * level.mix.length)] });
        const n = level.koeche === 2 && kann.dreamteam ? 2 : 1;
        return { level, kann, t: 0, liste, plaetze: Array(kann.sortiert ? 4 : 3).fill(null), koch: Array.from({ length: n }, () => ({ wo: null, k: null })),
            kasse: [0, 0], zweite: false, band: false, halter: [null, null], bons: 0, weg: 0, fertig: 0, verloren: [], ereignisse: [] };
    }
    const phase = o => G[o.typ].phasen[o.p];
    const dringend = o => phase(o)[0] === 'A' && o.p > 0 && G[o.typ].phasen[o.p - 1][0] === 'W' && o.rest === phase(o)[1];
    const gesperrt = z => z.kann.schluessel || z.band;
    const summe = z => z.kasse[0] + z.kasse[1];
    const wartende = z => z.liste.filter(b => !b.da && b.t <= z.t);

    // Koch k zu Platz i schicken; liefert null oder den Grund, warum es nicht geht
    function schicke(z, k, i) {
        const koch = z.koch[k], o = z.plaetze[i];
        if (!koch || !o) return 'leer';
        if (koch.k) return 'kasse';
        if (z.koch.some((x, j) => j !== k && x.wo === i)) return 'besetzt';
        if (koch.wo !== null && koch.wo !== i && z.plaetze[koch.wo] && z.plaetze[koch.wo].begonnen && !z.kann.jongleur) return 'klebt';
        koch.wo = i;
        return null;
    }
    // ein Takt; was passiert ist, steht danach in z.ereignisse (nur dieses Takts): { art: 'gast'|'weg'|'brand'|'fertig'|'bezahlt'|'verloren', … }
    function takt(z) {
        z.t++; z.ereignisse = [];
        const melde = e => z.ereignisse.push(e);
        z.liste.filter(b => !b.da && b.t <= z.t).forEach(b => {
            const i = z.plaetze.indexOf(null);
            if (i < 0) { if (z.t - b.t > 12) { b.da = true; z.weg++; melde({ art: 'weg', schlange: true, gast: b.nr }); } return; }
            b.da = true; z.plaetze[i] = { gast: b.nr, typ: b.typ, p: 0, rest: G[b.typ].phasen[0][1], steht: 0, geduld: z.level.geduld, begonnen: false };
            melde({ art: 'gast', platz: i, gast: b.nr });
        });
        const art = z.plaetze.map(o => o ? phase(o)[0] : '-');
        z.koch.forEach((c, k) => {
            if (c.k) { kassiere(z, k, melde); return; }
            const o = c.wo === null ? null : z.plaetze[c.wo];
            if (!o) { c.wo = null; return; }
            if (art[c.wo] !== 'A') return;
            o.begonnen = true; o.steht = 0;
            if (--o.rest === 0) {
                o.p++;
                if (o.p >= G[o.typ].phasen.length) {
                    const betrag = G[o.typ].preis + (z.kann.meisterkasse ? 1 : 0);
                    melde({ art: 'fertig', platz: c.wo, koch: k, gast: o.gast, typ: o.typ });
                    z.fertig++; z.plaetze[c.wo] = null; c.wo = null;
                    c.k = { schritt: 0, betrag, alt: null, neu: null, topf: z.zweite ? k : 0, gast: o.gast };
                } else o.rest = phase(o)[1];
                o.gerade = true;
            }
        });
        z.plaetze.forEach((o, i) => {
            if (!o) return;
            if (art[i] === 'W' && !o.gerade) { if (--o.rest === 0) { o.p++; o.rest = phase(o)[1]; o.steht = 0; } }
            else if (!o.gerade && dringend(o) && !z.koch.some(c => c.wo === i) && ++o.steht > GEDULD) { o.p = 0; o.rest = G[o.typ].phasen[0][1]; o.steht = 0; o.begonnen = false; melde({ art: 'brand', platz: i, typ: o.typ }); }
            o.gerade = false;
            if (--o.geduld <= 0) { z.plaetze[i] = null; z.weg++; z.koch.forEach(c => { if (c.wo === i) c.wo = null; }); melde({ art: 'weg', platz: i, gast: o.gast, typ: o.typ }); }
        });
    }
    function kassiere(z, k, melde) {
        const v = z.koch[k].k, dauer = z.kann.monitor ? 1 : 2, h = z.halter;
        if (v.schritt === 0 && !v.drin) {                                     // vor der Kasse
            if (gesperrt(z) && h[v.topf] !== null && h[v.topf] !== k) return;
            if (gesperrt(z)) h[v.topf] = k;
            v.drin = true; v.tick = 0;
        }
        if (++v.tick < dauer) return;
        v.tick = 0; v.schritt++;
        if (v.schritt === 1) v.alt = z.kasse[v.topf];
        else if (v.schritt === 2) v.neu = v.alt + v.betrag;
        else {
            const vorher = z.kasse[v.topf], weg = vorher + v.betrag - v.neu;
            z.kasse[v.topf] = v.neu; z.bons += v.betrag;
            melde({ art: 'bezahlt', koch: k, betrag: v.betrag, gast: v.gast, topf: v.topf });
            if (weg !== 0) { const e = { art: 'verloren', t: z.t, wer: k, alt: v.alt, stand: vorher, neu: v.neu, betrag: weg, topf: v.topf }; z.verloren.push(e); melde(e); }
            if (h[v.topf] === k) h[v.topf] = z.kann.schluessel ? null : 'zu';      // Band von Hand: bleibt zu, bis man freigibt
            z.koch[k].k = null;
        }
    }
    // Absperrband von Hand: an = Wer zuerst kommt, sperrt ab. Nach ihm bleibt die Kasse zu, bis wieder freigegeben wird.
    function bandUm(z) {
        z.band = !z.band; z.halter = [null, null];
        if (z.band) z.koch.forEach((c, k) => { if (c.k && c.k.drin && z.halter[c.k.topf] === null) z.halter[c.k.topf] = k; });
    }
    const ergebnis = z => summe(z) - (z.zweite ? MIETE : 0);
    const vorbei = z => z.t >= z.level.dauer && z.koch.every(c => !c.k);
    function sterne(z) { return ergebnis(z) >= z.level.ziel ? 1 + (z.bons === summe(z) ? 1 : 0) + (z.weg <= 1 ? 1 : 0) : 0; }
    // Was am Ende der Schicht ins Sparschwein kommt: die Einnahmen, dazu ein Bonus für neue Sterne
    const lohn = (z, bisher) => Math.max(0, ergebnis(z)) + Math.max(0, sterne(z) - (bisher || 0)) * 10;

    // Testspieler: dringendes zuerst, dann Angefangenes, dann der ungeduldigste Gast
    function bot(z) {
        if (z.kann.abschnitt && !z.kann.schluessel && !z.zweite) { if (!z.band) bandUm(z); else if (z.halter[0] === 'zu') { bandUm(z); bandUm(z); } }
        z.koch.forEach((c, k) => {
            if (c.k) return;
            const akt = c.wo !== null && z.plaetze[c.wo];
            if (akt && !z.kann.jongleur) return;
            let best = null, wert = -1;
            z.plaetze.forEach((o, i) => {
                if (!o || phase(o)[0] !== 'A' || z.koch.some((x, j) => j !== k && x.wo === i)) return;
                const w = (dringend(o) ? 1000 : 0) + (o.p > 0 ? 300 : 0) + (c.wo === i ? 200 : 0) + 100 - o.geduld;
                if (w > wert) { wert = w; best = i; }
            });
            if (best !== null && best !== c.wo) schicke(z, k, best);
        });
    }
    window.Stadtfest = { LEVEL, STATIONEN, G, GEDULD, MIETE, neu, takt, schicke, bot, bandUm, ergebnis, vorbei, summe, sterne, lohn, phase, dringend, gesperrt, wartende };
})();

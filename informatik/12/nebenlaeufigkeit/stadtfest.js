/*
 * Stadtfest (Informatik 12, Kapitel 4) – das Spiel, in dem die gelernten Fähigkeiten nützen
 *
 *   <div data-stadtfest></div>
 *
 * Drei Festtage zu je SCHICHT Takten. Köche bereiten Bestellungen zu und kassieren danach an der gemeinsamen Kasse
 * in drei Schritten (① lesen, ② rechnen, ③ schreiben) – mit echten lokalen Werten alt/neu: Überlappen sich zwei
 * Kassiervorgänge, geht wirklich Geld verloren. Was man tun darf, hängt an den Abzeichen der Stationen (localStorage 'npAbzeichen'):
 *   jongleur → Verzahnen · dreamteam → Max · sortiert → vierter Bestellplatz · scheduler → Röntgenblick · endstaende → Kassensturz
 *   ruhig → zweite Kasse · abschnitt → Absperrband (Sperre von Hand) · schluessel → Kassenschloss (Monitor, automatisch)
 *   monitor → kurzer Abschnitt · meisterkasse → Trinkgeld
 * Kern ohne Oberfläche: window.Stadtfest (neu, takt, schicke, bot), Ziele mit bot() abgestimmt. Stand in localStorage 'npStadtfest'.
 */
(function () {
    'use strict';

    const SCHICHT = 110, GEDULD = 5;
    const G = {
        B: { bild: '🍔', name: 'Burger', preis: 9, phasen: [['A', 2, 'Patty auflegen'], ['W', 5, 'Patty brät'], ['A', 1, 'wenden'], ['W', 4, 'brät fertig'], ['A', 2, 'belegen']] },
        P: { bild: '🍟', name: 'Pommes', preis: 5, phasen: [['A', 1, 'einfüllen'], ['W', 6, 'frittieren'], ['A', 2, 'salzen']] },
        S: { bild: '🥗', name: 'Salat', preis: 6, phasen: [['A', 4, 'schneiden'], ['A', 2, 'anrichten']] }
    };
    const TAGE = [
        { id: 't1', name: 'Freitag', titel: 'Der erste Abend', koeche: 1, abstand: 9, geduld: 42, ziel: 47, saat: 7, text: 'Sepp steht allein im Truck. Wer neben der Pfanne stehen bleibt, schafft das Ziel nicht.', braucht: ['jongleur'] },
        { id: 't2', name: 'Samstag', titel: 'Volles Haus', koeche: 2, abstand: 5, geduld: 38, ziel: 80, saat: 23, text: 'Max hilft, und beide benutzen dieselbe Kasse. Vergleiche am Ende Bons und Kasse!', braucht: ['dreamteam', 'scheduler'] },
        { id: 't3', name: 'Sonntag', titel: 'Der große Andrang', koeche: 2, abstand: 3.6, geduld: 34, ziel: 120, saat: 51, text: 'So viele Gäste gab es noch nie. Jeder verlorene Euro zählt.', braucht: ['abschnitt', 'schluessel'] }
    ];

    // ---------- Kern ----------
    function neu(tag, kann) {
        let s = tag.saat;
        const zufall = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
        const liste = [];
        for (let t = 1; t < SCHICHT - 14; t += tag.abstand * (.7 + .6 * zufall())) liste.push({ t: Math.round(t), typ: 'BPSBP'[Math.floor(zufall() * 5)] });
        const n = tag.koeche === 2 && kann.dreamteam ? 2 : 1;
        return { tag, kann, t: 0, liste, plaetze: Array(kann.sortiert ? 4 : 3).fill(null), koch: Array.from({ length: n }, () => ({ wo: null, k: null })),
            kasse: [0, 0], zweite: false, band: false, halter: [null, null], bons: 0, weg: 0, fertig: 0, verloren: [], log: [] };
    }
    const phase = o => G[o.typ].phasen[o.p];
    const dringend = o => phase(o)[0] === 'A' && o.p > 0 && G[o.typ].phasen[o.p - 1][0] === 'W' && o.rest === phase(o)[1];
    const gesperrt = z => z.kann.schluessel || z.band;
    const summe = z => z.kasse[0] + z.kasse[1];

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
    function takt(z) {
        z.t++;
        // neue Gäste
        z.liste.filter(b => !b.da && b.t <= z.t).forEach(b => {
            const i = z.plaetze.indexOf(null);
            if (i < 0) { if (z.t - b.t > 12) { b.da = true; z.weg++; z.log.push({ art: 'weg', text: 'Ein Gast geht, weil die Schlange zu lang ist.' }); } return; }
            b.da = true; z.plaetze[i] = { typ: b.typ, p: 0, rest: G[b.typ].phasen[0][1], steht: 0, geduld: z.tag.geduld, begonnen: false };
        });
        const art = z.plaetze.map(o => o ? phase(o)[0] : '-');
        // Köche
        z.koch.forEach((c, k) => {
            if (c.k) { kassiere(z, k); return; }
            const o = c.wo === null ? null : z.plaetze[c.wo];
            if (!o) { c.wo = null; return; }
            if (art[c.wo] !== 'A') return;
            o.begonnen = true; o.steht = 0;
            if (--o.rest === 0) {
                o.p++;
                if (o.p >= G[o.typ].phasen.length) {
                    const betrag = G[o.typ].preis + (z.kann.meisterkasse ? 1 : 0);
                    z.fertig++; z.plaetze[c.wo] = null; c.wo = null;
                    c.k = { schritt: 0, betrag, alt: null, neu: null, topf: z.zweite ? k : 0, warte: 0 };
                } else o.rest = phase(o)[1];
                o.gerade = true;
            }
        });
        // was von selbst läuft, was verbrennt, wer geht
        z.plaetze.forEach((o, i) => {
            if (!o) return;
            if (art[i] === 'W' && !o.gerade) { if (--o.rest === 0) { o.p++; o.rest = phase(o)[1]; o.steht = 0; } }
            else if (!o.gerade && dringend(o) && !z.koch.some(c => c.wo === i) && ++o.steht > GEDULD) { o.p = 0; o.rest = G[o.typ].phasen[0][1]; o.steht = 0; o.begonnen = false; z.log.push({ art: 'brand', text: G[o.typ].name + ' verbrannt!' }); }
            o.gerade = false;
            if (--o.geduld <= 0) { z.plaetze[i] = null; z.weg++; z.koch.forEach(c => { if (c.wo === i) c.wo = null; }); z.log.push({ art: 'weg', text: 'Ein Gast ist gegangen: ' + G[o.typ].name + ' hat zu lange gedauert.' }); }
        });
    }
    function kassiere(z, k) {
        const v = z.koch[k].k, dauer = z.kann.monitor ? 1 : 2, h = z.halter;
        if (v.schritt === 0 && !v.drin) {                                     // vor der Kasse
            if (gesperrt(z) && h[v.topf] !== null && h[v.topf] !== k) { v.warte++; return; }
            if (gesperrt(z)) h[v.topf] = k;
            v.drin = true; v.tick = 0;
        }
        if (++v.tick < dauer) return;
        v.tick = 0; v.schritt++;
        if (v.schritt === 1) v.alt = z.kasse[v.topf];
        else if (v.schritt === 2) v.neu = v.alt + v.betrag;
        else {
            const vorher = summe(z), weg = z.kasse[v.topf] + v.betrag - v.neu;
            z.kasse[v.topf] = v.neu; z.bons += v.betrag;
            if (weg !== 0) z.verloren.push({ t: z.t, wer: k, alt: v.alt, stand: vorher, neu: v.neu, betrag: weg });
            if (h[v.topf] === k) h[v.topf] = z.kann.schluessel ? null : 'zu';      // Band von Hand: bleibt zu, bis man freigibt
            z.koch[k].k = null;
        }
    }
    // Absperrband von Hand: an = Wer zuerst kommt, sperrt ab. Nach ihm bleibt die Kasse zu, bis wieder freigegeben wird.
    function bandUm(z) {
        z.band = !z.band; z.halter = [null, null];
        if (z.band) z.koch.forEach((c, k) => { if (c.k && c.k.drin && z.halter[c.k.topf] === null) z.halter[c.k.topf] = k; });
    }
    const MIETE = 15;      // zweite Kasse je Schicht
    const ergebnis = z => summe(z) - (z.zweite ? MIETE : 0);
    const vorbei = z => z.t >= SCHICHT && z.koch.every(c => !c.k);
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
    window.Stadtfest = { neu, takt, schicke, bot, bandUm, ergebnis, vorbei, summe, TAGE, SCHICHT, G };
    if (typeof document === 'undefined') return;

    // =====================================================================
    //  Oberfläche
    // =====================================================================
    const NP = window.NP, h = NP.h, knopf = NP.knopf, NAMEN = ['👨‍🍳 Sepp', '🧑‍🍳 Max'], TASTEN = [['1', '2', '3', '4'], ['7', '8', '9', '0']];

    function stadtfest(box) {
        box.classList.add('bb-spiel', 'sf');
        const stand = NP.lies('npStadtfest', {});
        let tag = TAGE[0], z = null, uhr = null, laeuft = false, tempo = 600, teile = [], zweite = false;
        const tage = h('div', { cls: 'sf-tage' }), kopf = h('div', { cls: 'sf-kopf' }), kassenfeld = h('div', { cls: 'sf-kassen' }), bretter = h('div', { cls: 'np-gerichte' }), knoepfe = h('div', { cls: 'bb-knoepfe' });
        const meldung = h('p', { cls: 'bb-meldung', role: 'status' }), ende = h('div', {});
        box.append(tage, kopf, kassenfeld, bretter, knoepfe, meldung, ende);

        const kann = () => { const a = NP.lies('npAbzeichen', {}), k = {}; Object.keys(a).forEach(x => { k[x] = true; }); return k; };
        const sage = (t, art) => { meldung.textContent = t; meldung.className = 'bb-meldung ' + (art || ''); };

        function zeigeTage() {
            tage.textContent = '';
            TAGE.forEach(t => {
                const st = stand[t.id] || 0, b = h('button', { type: 'button', cls: 'sf-tag', 'aria-pressed': String(t === tag) }, [h('strong', { text: t.name + ': ' + t.titel }), h('span', { cls: 'sf-sterne', 'aria-label': st + ' von 3 Sternen', text: '★'.repeat(st) + '☆'.repeat(3 - st) }), h('small', { text: 'Ziel ' + t.ziel + ' €' + (stand[t.id + 'b'] ? ' · Bestes: ' + stand[t.id + 'b'] + ' €' : '') })]);
                b.addEventListener('click', () => { tag = t; neuStart(); });
                tage.append(b);
            });
            ['Station 4.4', 'Station 4.5'].forEach(x => tage.append(h('div', { cls: 'sf-tag zu' }, [h('strong', { text: '🔒 ' + x }), h('small', { text: 'Dieser Festtag kommt mit der Station.' })])));
        }
        function neuStart() {
            halt(); z = neu(tag, kann()); z.zweite = zweite && !!z.kann.ruhig && z.koch.length === 2; ende.textContent = '';
            zeigeTage(); baue(); zeige();
            sage(tag.text + (tag.koeche === 2 && z.koch.length < 2 ? ' Max darf erst mithelfen, wenn du die Fähigkeit „Zweiter Koch“ hast (4.1, Rushhour zu zweit).' : ''), 'info');
        }
        function los() { if (!z || vorbei(z) || z.t === 0) { neuStart(); sage(''); } laeuft = true; clearInterval(uhr); uhr = setInterval(schritt, tempo); zeige(); }
        function halt() { clearInterval(uhr); laeuft = false; }
        function schritt() {
            const n = z.log.length, v = z.verloren.length;
            takt(z);
            if (z.log.length > n) { const l = z.log[z.log.length - 1]; sage(l.text, 'schlecht'); }
            if (z.verloren.length > v && z.kann.scheduler) { const l = z.verloren[z.verloren.length - 1]; sage('💸 ' + l.betrag + ' € verloren: ' + NAMEN[l.wer].slice(-4).trim() + ' hat mit dem alten Stand ' + l.alt + ' € gerechnet, inzwischen waren es ' + l.stand + ' €.', 'schlecht'); }
            zeige();
            if (vorbei(z)) fertig();
        }
        function schickeKoch(k, i) {
            if (!z || !laeuft) return;
            const g = schicke(z, k, i), n = NAMEN[k].replace(/^\S+ /, '');
            if (g === 'klebt') sage(n + ' bleibt, bis das Gericht fertig ist. Mit der Fähigkeit „Verzahnen“ (4.1, Rushhour allein) kannst du das ändern.', 'info');
            else if (g === 'kasse') sage(n + ' ist gerade an der Kasse.', 'info');
            else if (g === 'besetzt') sage('An diesem Gericht arbeitet schon jemand.', 'info');
            zeige();
        }
        function band() { if (!z || !z.kann.abschnitt || z.kann.schluessel) return; bandUm(z); zeige(); }

        function baue() {
            bretter.textContent = '';
            teile = z.plaetze.map((p, i) => {
                const bild = h('span', { cls: 'np-g-bild' }), name = h('strong', {}), koch = h('span', { cls: 'np-g-koch np-folge' }), tun = h('p', { cls: 'np-g-tun' }), geduld = h('span', {}), warn = h('p', { cls: 'np-g-warn' });
                const griffe = z.koch.map((c, k) => knopf(NAMEN[k] + ' [' + TASTEN[k][i] + ']', '', () => schickeKoch(k, i)));
                const e = h('div', {}, [h('div', { cls: 'np-g-kopf' }, [bild, name, koch]), tun, h('div', { cls: 'sf-geduld', title: 'Geduld des Gastes' }, [geduld]), warn].concat(griffe));
                bretter.append(e);
                return { e, bild, name, koch, tun, geduld, warn, griffe };
            });
        }
        function zeige() {
            kopf.textContent = '';
            kopf.append(h('span', { text: '⏱ noch ' + Math.max(0, Math.ceil((SCHICHT - z.t) * tempo / 1000)) + ' s' }), h('span', { text: '💰 ' + ergebnis(z) + ' von ' + tag.ziel + ' €' }), h('span', { text: '🍽 ' + z.fertig + ' fertig' }), h('span', { text: '🚶 ' + z.weg + ' gegangen' }));
            kassenfeld.textContent = '';
            (z.zweite ? [0, 1] : [0]).forEach(t => {
                const zu = gesperrt(z) && z.halter[t] !== null;
                const f = h('div', { cls: 'sf-kasse' + (zu ? ' zu' : '') }, [h('small', { text: z.zweite ? 'Kasse ' + (t + 1) : 'Kasse' }), h('strong', { text: z.kasse[t] + ' €' })]);
                z.koch.forEach((c, k) => {
                    if (!c.k || c.k.topf !== t) return;
                    const v = c.k, n = NAMEN[k], im = v.drin;
                    f.append(h('p', { cls: 'sf-kassiert f' + k }, [n + ' ' + (!im ? 'wartet vor der Kasse' : z.kann.scheduler ? ['① liest', '② rechnet (alt = ' + v.alt + ')', '③ schreibt ' + v.neu][v.schritt] || '' : 'kassiert')]));
                });
                if (z.halter[t] === 'zu') f.append(h('p', { cls: 'sf-hinweis', text: 'abgesperrt: erst freigeben!' }));
                else if (z.kann.schluessel) f.append(h('p', { cls: 'sf-hinweis', text: zu ? '🔒 automatisch gesperrt' : '🔓 frei' }));
                kassenfeld.append(f);
            });
            z.plaetze.forEach((o, i) => {
                const t = teile[i], da = z.koch.map((c, k) => k).filter(k => z.koch[k].wo === i);
                t.e.className = 'np-gericht ' + (o ? 'g' + o.typ : 'leer') + (o && dringend(o) && !da.length ? ' dringend' : '');
                t.bild.textContent = o ? G[o.typ].bild : ''; t.name.textContent = o ? G[o.typ].name + ' · ' + G[o.typ].preis + ' €' : 'frei';
                t.koch.replaceChildren(...da.map(k => h('span', { cls: 'f' + k, text: NAMEN[k] })));
                t.tun.textContent = o ? (phase(o)[0] === 'W' ? '🔥 ' : '✋ ') + phase(o)[2] + ' (' + o.rest + ')' : 'wartet auf Gäste';
                t.geduld.style.width = o ? o.geduld / tag.geduld * 100 + '%' : '0'; t.geduld.className = o && o.geduld < tag.geduld / 3 ? 'knapp' : '';
                t.warn.textContent = o && dringend(o) && !da.length ? '⚠️ verbrennt gleich' : '';
                t.griffe.forEach((b, k) => { b.disabled = !o || !laeuft; b.classList.toggle('knopf-haupt', z.koch[k].wo === i); });
            });
            knoepfe.textContent = '';
            const fertigJetzt = vorbei(z);
            knoepfe.append(knopf(laeuft ? '⏸ Pause' : fertigJetzt ? '▶ Noch eine Schicht' : z.t ? '▶ Weiter' : '▶ Schicht beginnen', 'knopf-haupt', () => { if (laeuft) { halt(); zeige(); } else los(); }));
            if (z.kann.abschnitt && !z.kann.schluessel && z.koch.length === 2) knoepfe.append(knopf(z.band ? '🔓 Kasse freigeben [Leertaste]' : '🚧 Kasse absperren [Leertaste]', z.band ? 'knopf-haupt' : '', band));
            if (z.kann.ruhig && tag.koeche === 2 && !laeuft && (!z.t || fertigJetzt)) { const c = h('input', { type: 'checkbox' }); c.checked = zweite; c.addEventListener('change', () => { zweite = c.checked; neuStart(); }); knoepfe.append(h('label', {}, [c, ' zweite Kasse mieten (' + MIETE + ' €)'])); }
            const w = h('select', { 'aria-label': 'Tempo' }, [['900', 'gemütlich'], ['600', 'normal'], ['400', 'flott']].map(x => h('option', { value: x[0], text: x[1] }))); w.value = String(tempo);
            w.addEventListener('change', () => { tempo = +w.value; if (laeuft) los(); }); knoepfe.append(h('label', {}, ['Tempo: ', w]));
        }
        function fertig() {
            halt();
            const geld = ergebnis(z), fehlt = z.bons - summe(z), sterne = geld >= tag.ziel ? 1 + (fehlt === 0 ? 1 : 0) + (z.weg <= 1 ? 1 : 0) : 0;
            if (sterne > (stand[tag.id] || 0)) stand[tag.id] = sterne;
            if (geld > (stand[tag.id + 'b'] || 0)) stand[tag.id + 'b'] = geld;
            NP.schreib('npStadtfest', stand); zeigeTage(); zeige(); ende.textContent = '';
            sage(geld >= tag.ziel ? 'Ziel erreicht: ' + geld + ' €! ' + '★'.repeat(sterne) : 'Schichtende: ' + geld + ' € von ' + tag.ziel + ' €.', geld >= tag.ziel ? 'gut' : 'schlecht');
            const e = h('div', { cls: 'sf-ende' }, [h('h4', { text: 'Abrechnung' }), h('p', {}, ['Laut Bons müssten ', h('strong', { text: z.bons + ' €' }), ' in der Kasse sein, gezählt wurden ', h('strong', { text: summe(z) + ' €' }), '.', z.zweite ? ' Miete für die zweite Kasse: ' + MIETE + ' €.' : ''])]);
            if (fehlt > 0) {
                e.append(h('p', { cls: 'sf-fehlt', text: 'Es fehlen ' + fehlt + ' €, obwohl niemand falsch kassiert hat.' }));
                if (z.kann.endstaende) e.append(h('ul', {}, z.verloren.slice(0, 6).map(l => h('li', { text: (l.wer ? 'Max' : 'Sepp') + ' las ' + l.alt + ' €. Bis er schrieb, waren es schon ' + l.stand + ' €. Verloren: ' + l.betrag + ' €.' }))));
            }
            // genau ein Vorschlag: die Fähigkeit, die jetzt am meisten hilft
            const k = z.kann, R = [[tag.koeche === 1 && !k.jongleur, 'jongleur'], [tag.koeche === 2 && !k.dreamteam, 'dreamteam'], [fehlt > 0 && !k.scheduler, 'scheduler'], [fehlt > 0 && !k.abschnitt, 'abschnitt'], [(fehlt > 0 || tag.id === 't3') && !k.schluessel, 'schluessel'], [z.weg > 1 && !k.sortiert, 'sortiert'], [tag.id === 't3' && !k.monitor, 'monitor'], [tag.id === 't3' && !k.meisterkasse, 'meisterkasse']].find(x => x[0]);
            const f = R && NP.faehigkeit(R[1]);
            if (f) e.append(h('p', { cls: 'sf-tipp' }, ['💡 Das hilft dir jetzt: ', h('strong', { text: f.kann }), ' (' + f.wirkung + '). Du bekommst es in ', h('a', { href: f.seite, text: 'Station ' + f.station }), ': ' + f.weg + '.']));
            else if (sterne < 3) e.append(h('p', { text: 'Für drei Sterne: Ziel erreichen, kein Geld verlieren und höchstens ein Gast darf gehen.' }));
            ende.append(e);
        }
        document.addEventListener('keydown', e => {
            if (!laeuft || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === ' ') { if (z.kann.abschnitt && !z.kann.schluessel) { band(); e.preventDefault(); } return; }
            [0, 1].forEach(k => { const i = TASTEN[k].indexOf(e.key); if (i >= 0 && i < z.plaetze.length && k < z.koch.length) { schickeKoch(k, i); e.preventDefault(); } });
        });
        neuStart();
    }
    NP.bereit({ '[data-stadtfest]': stadtfest });
})();

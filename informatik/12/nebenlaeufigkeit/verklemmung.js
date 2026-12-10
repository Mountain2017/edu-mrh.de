/*
 * Nichts geht mehr (Informatik 12, Station 4.5: Verklemmung)
 *
 *   Verklemmungs-Labor        <div data-knoten>        Sepp und Max, Zange und Pfanne, Schritt für Schritt; der Betriebsmittel-
 *                                                      zuteilungsgraph wächst mit; Missionen
 *   Graphen lesen             <div data-graphen>       verklemmt oder nicht? Danach den Kreis anklicken
 *   Maßnahmen                 <div data-massnahmen>    welche Coffman-Bedingung wird gebrochen? Prüfung über alle Zustände
 *   Tisch der Philosophen     <div data-philosophen>   Simulation mit drei Gegenmaßnahmen
 *   Graph (statisch)          <div data-zuteilung="Sepp>Pfanne,Zange>Sepp,…" data-prozesse="Sepp,Max">
 *
 * Graph: Prozesse als Kreise, Betriebsmittel als Rechtecke. Pfeil Betriebsmittel → Prozess = belegt, Prozess → Betriebsmittel = wartet darauf.
 * window.Verklemmung.alle(m): prüft alle erreichbaren Zustände → { zustaende, sackgassen, beispiel, wege }
 *   m = { faeden: [{ name, programm: [Schritt] }] }, Schritt: { text, nimm: ['Zange'], gib: ['Zange'], oder: {…} }
 *   oder: was der Thread tun darf, wenn er nicht weiterkommt: { text, gib: [...], zu: Schrittnummer }  (Entziehen/Zurücklegen)
 */
(function () {
    'use strict';
    const Z = 'Zange', P = 'Pfanne';

    // ---------- Kern ----------
    const anfang = m => ({ pc: m.faeden.map(() => 0), hat: {} });
    const geht = (m, z, i) => { const s = m.faeden[i].programm[z.pc[i]]; return !!s && (s.nimm || []).every(r => z.hat[r] === undefined || z.hat[r] === i); };
    function schritt(m, z, i) { const s = m.faeden[i].programm[z.pc[i]], n = { pc: z.pc.slice(), hat: { ...z.hat } }; (s.nimm || []).forEach(r => { n.hat[r] = i; }); (s.gib || []).forEach(r => { delete n.hat[r]; }); n.pc[i]++; return n; }
    const fertig = (m, z) => z.pc.every((p, i) => p >= m.faeden[i].programm.length);
    const wartet = (m, z, i) => { const s = m.faeden[i].programm[z.pc[i]]; return s && !geht(m, z, i) ? s.nimm.filter(r => z.hat[r] !== undefined && z.hat[r] !== i) : []; };
    function alle(m) {
        const bild = z => JSON.stringify([z.pc, Object.entries(z.hat).sort()]);
        const k0 = bild(anfang(m)), gesehen = new Map([[k0, null]]), reihe = [anfang(m)];
        let sackgassen = 0, beispiel = null;
        while (reihe.length) {
            const z = reihe.shift(), k = bild(z); let ging = false;
            m.faeden.forEach((f, i) => {
                let n = null; const s = f.programm[z.pc[i]];
                if (geht(m, z, i)) n = schritt(m, z, i);
                else if (s && s.oder) { n = { pc: z.pc.slice(), hat: { ...z.hat } }; s.oder.gib.forEach(r => { if (n.hat[r] === i) delete n.hat[r]; }); n.pc[i] = s.oder.zu; }
                if (!n) return;
                ging = true; const nk = bild(n); if (!gesehen.has(nk)) { gesehen.set(nk, [k, i]); reihe.push(n); }
            });
            if (!ging && !fertig(m, z)) { sackgassen++; if (!beispiel) { beispiel = []; let x = gesehen.get(k); while (x) { beispiel.unshift(x[1]); x = gesehen.get(x[0]); } } }
        }
        return { zustaende: gesehen.size, sackgassen, beispiel };
    }
    const rezept = (r1, r2, was) => [{ text: r1 + ' nehmen', nimm: [r1] }, { text: r2 + ' nehmen', nimm: [r2] }, { text: was }, { text: r2 + ' zurücklegen', gib: [r2] }, { text: r1 + ' zurücklegen', gib: [r1] }];
    const M = {
        normal: () => ({ faeden: [{ name: 'Sepp', programm: rezept(Z, P, 'Steak braten') }, { name: 'Max', programm: rezept(P, Z, 'Rösti wenden') }] }),
        ordnung: () => ({ faeden: [{ name: 'Sepp', programm: rezept(Z, P, 'Steak braten') }, { name: 'Max', programm: rezept(Z, P, 'Rösti wenden') }] }),
        zweite: () => ({ faeden: [{ name: 'Sepp', programm: rezept('Zange 1', P, 'Steak braten') }, { name: 'Max', programm: rezept(P, 'Zange 2', 'Rösti wenden') }] }),
        aufeinmal: () => ({ faeden: [['Sepp', 'Steak braten'], ['Max', 'Rösti wenden']].map(([name, was]) => ({ name, programm: [{ text: 'Zange und Pfanne zusammen nehmen', nimm: [Z, P] }, { text: was }, { text: 'beides zurücklegen', gib: [Z, P] }] })) }),
        entziehen: () => { const m = M.normal(); m.faeden[0].programm[1].oder = { text: 'Zange wieder hergeben', gib: [Z], zu: 0 }; m.faeden[1].programm[1].oder = { text: 'Pfanne wieder hergeben', gib: [P], zu: 0 }; return m; }
    };
    window.Verklemmung = { anfang, geht, schritt, fertig, wartet, alle, M };
    if (typeof document === 'undefined') return;
    const NP = window.NP, h = NP.h, knopf = NP.knopf, s = NP.s;

    // =====================================================================
    //  Betriebsmittelzuteilungsgraph
    // =====================================================================
    let nr = 0;
    // kanten: [['Zange','Sepp','belegt'], ['Sepp','Pfanne','wartet']]; gibt Kreis-Kanten zurück
    function kreis(kanten) {
        const nach = {}; kanten.forEach(k => { (nach[k[0]] = nach[k[0]] || []).push(k); });
        let fund = null;
        const gehe = (knoten, weg) => { if (fund) return; (nach[knoten] || []).forEach(k => { const i = weg.findIndex(w => w[0] === k[1]); if (i >= 0) fund = weg.slice(i).concat([k]); else if (weg.length < 12) gehe(k[1], weg.concat([k])); }); };
        Object.keys(nach).forEach(k => gehe(k, []));
        return fund || [];
    }
    function graph(box, prozesse, mittel, kanten, opt) {
        opt = opt || {};
        const n = Math.max(prozesse.length, mittel.length), B = opt.eng ? 108 : 150, W = opt.eng ? n * B : Math.max(300, n * B), H = 220, g = NP.svg(box, W, H, 'Betriebsmittelzuteilungsgraph: ' + (kanten.map(k => k[0] + (k[2] === 'belegt' ? ' ist belegt von ' : ' wartet auf ') + k[1]).join(', ') || 'keine Pfeile')), id = 'bg' + (++nr);
        g.style.minWidth = Math.min(W, opt.eng ? 150 : 300) + 'px'; g.style.maxWidth = W + 'px';
        const d = s('defs', {}, g); [['n', '#334155'], ['k', '#dc2626']].forEach(f => s('path', { d: 'M0 0 L10 5 L0 10 z', fill: f[1] }, s('marker', { id: id + f[0], viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 11, markerHeight: 11, orient: 'auto', markerUnits: 'userSpaceOnUse' }, d)));
        const ort = {}; prozesse.forEach((p, i) => { ort[p] = { x: W / 2 + (i - (prozesse.length - 1) / 2) * B, y: 44, k: true }; }); mittel.forEach((m, i) => { ort[m] = { x: W / 2 + (i - (mittel.length - 1) / 2) * B, y: 174 }; });
        const rot = opt.kreis === false ? [] : kreis(kanten), linien = [];
        kanten.forEach((k, i) => {
            const a = ort[k[0]], b = ort[k[1]], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
            const rand = o => o.k ? 31 : Math.min(48 / Math.max(.001, Math.abs(ux)), 22 / Math.max(.001, Math.abs(uy)));
            const x1 = a.x + ux * rand(a), y1 = a.y + uy * rand(a), x2 = b.x - ux * (rand(b) + 3), y2 = b.y - uy * (rand(b) + 3), imKreis = rot.includes(k);
            const e = s('g', { class: 'bg-kante' + (imKreis ? ' kreis' : ''), 'data-i': i }, g);
            s('line', { x1, y1, x2, y2, class: 'bg-treffer' }, e); s('line', { x1, y1, x2, y2, class: 'bg-linie ' + k[2], 'marker-end': 'url(#' + id + (imKreis ? 'k' : 'n') + ')' }, e);
            linien.push(e);
        });
        prozesse.forEach((p, i) => { s('circle', { cx: ort[p].x, cy: ort[p].y, r: 30, class: 'bg-prozess' }, g); s('text', { x: ort[p].x, y: ort[p].y + 1, class: 'bg-text' }, g, p); });
        mittel.forEach(m => { s('rect', { x: ort[m].x - 47, y: ort[m].y - 21, width: 94, height: 42, class: 'bg-mittel' }, g); s('text', { x: ort[m].x, y: ort[m].y + 1, class: 'bg-text' }, g, m); });
        return { g, linien, rot };
    }
    const kantenAus = (m, z) => Object.entries(z.hat).map(([r, i]) => [r, m.faeden[i].name, 'belegt']).concat(m.faeden.flatMap((f, i) => wartet(m, z, i).map(r => [f.name, r, 'wartet'])));
    window.Verklemmung.graph = graph; window.Verklemmung.kreis = kreis;

    // =====================================================================
    //  Verklemmungs-Labor
    // =====================================================================
    const MISSIONEN = [
        { id: 'k1', titel: 'Beide werden fertig', text: 'Sepp brät ein Steak, Max wendet Rösti. Beide brauchen die einzige Zange und die einzige Pfanne. Lass beide Gerichte fertig werden.', ok: (m, z) => fertig(m, z), gut: 'Geschafft. Es geht also, wenn die Reihenfolge günstig ist.' },
        { id: 'k2', titel: 'Nichts geht mehr', text: 'Gleiche Köche, gleiche Rezepte. Bringe die beiden jetzt so weit, dass keiner mehr einen Schritt machen kann. Beobachte dabei den Graphen.', ok: (m, z) => !fertig(m, z) && m.faeden.every((f, i) => !geht(m, z, i)), gut: 'Verklemmt! Sepp hat die Zange und wartet auf die Pfanne, Max hat die Pfanne und wartet auf die Zange. Im Graphen schließt sich ein Kreis. Von selbst löst sich das nie auf.' },
        { id: 'k3', titel: 'Neues Rezept', wahl: true, text: 'Ändere bei Max die Reihenfolge, in der er nach den Werkzeugen greift. Kann es dann noch eine Verklemmung geben? Lass alle Abläufe prüfen.', gut: 'keine Sackgasse mehr. Wenn alle zuerst zur Zange greifen, hat nie einer die Pfanne und wartet gleichzeitig auf die Zange.' }
    ];
    function knoten(box) {
        box.classList.add('bb-spiel');
        const geloest = NP.lies('npKnoten', {}); let mi = MISSIONEN[0], m, verlauf, dreh = false;
        const zaehler = h('span', { cls: 'bb-chip' }), tabs = h('div', { cls: 'np-tabs', role: 'group', 'aria-label': 'Missionen' }), text = h('p', { cls: 'bb-auftrag' }), raster = h('div', { cls: 'np-labor' }), meldung = h('div', { cls: 'bb-meldung', role: 'status' }), extra = h('div', { cls: 'bb-knoepfe' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🪢 Verklemmungs-Labor' }), zaehler]), tabs, text, extra, raster, meldung);
        const sage = (t, a) => { meldung.textContent = t; meldung.className = 'bb-meldung ' + (a || ''); };
        function schaffe() { geloest[mi.id] = true; NP.schreib('npKnoten', geloest); if (MISSIONEN.every(x => geloest[x.id])) NP.abzeichen('knoten'); kopf(); }
        function kopf() { tabs.textContent = ''; MISSIONEN.forEach((x, i) => { const b = knopf((geloest[x.id] ? '✅ ' : '') + (i + 1) + ' ' + x.titel, '', () => { mi = x; dreh = false; neu(); }); b.setAttribute('aria-pressed', String(x === mi)); tabs.append(b); }); zaehler.textContent = MISSIONEN.filter(x => geloest[x.id]).length + ' von 3 Missionen'; text.textContent = mi.text; }
        function neu() {
            m = dreh ? M.ordnung() : M.normal(); verlauf = [anfang(m)]; sage(''); kopf(); extra.textContent = '';
            if (mi.wahl) extra.append(knopf('↕ Max greift zuerst nach der ' + (dreh ? 'Pfanne' : 'Zange'), '', () => { dreh = !dreh; neu(); }), knopf('Alle Abläufe prüfen', 'knopf-haupt', () => { const e = alle(m); if (e.sackgassen) sage('Unter ' + e.zustaende + ' möglichen Situationen gibt es eine Sackgasse: ' + e.beispiel.map(i => m.faeden[i].name).join(', dann ') + ', und nichts geht mehr.', 'schlecht'); else { sage(e.zustaende + ' Situationen geprüft: ' + mi.gut, 'gut'); schaffe(); } }));
            zeige();
        }
        function zeige() {
            const z = verlauf[verlauf.length - 1]; raster.textContent = '';
            const spalte = i => { const f = m.faeden[i], pc = z.pc[i], aus = pc >= f.programm.length, w = wartet(m, z, i); const b = knopf(aus ? f.name + ' ist fertig' : w.length ? '⏳ wartet auf ' + w.join(' und ') : '▶ ' + f.name + ': ' + f.programm[pc].text, 'knopf-haupt np-gross', () => { verlauf.push(schritt(m, z, i)); sage(''); zeige(); pruefen(); }); b.disabled = aus || w.length > 0; return h('div', { cls: 'np-faden f' + i }, [h('h4', { text: (i ? '🧑‍🍳 ' : '👨‍🍳 ') + f.name }), h('ol', { cls: 'np-karten' }, f.programm.map((x, k) => h('li', { cls: k < pc ? 'war' : k === pc ? 'dran' : '' }, [h('span', { cls: 'np-nr', text: String(k + 1) }), h('span', { text: x.text })]))), b]); };
            const g = h('div', { cls: 'np-scroll' }); graph(g, m.faeden.map(f => f.name), [Z, P], kantenAus(m, z), { eng: true });
            raster.append(spalte(0), h('div', { cls: 'np-mitte' }, [g, knopf('Schritt zurück', '', () => { if (verlauf.length > 1) { verlauf.pop(); sage(''); zeige(); } }), knopf('Von vorn', '', neu)]), spalte(1));
        }
        function pruefen() {
            const z = verlauf[verlauf.length - 1]; if (mi.wahl) { if (!fertig(m, z) && m.faeden.every((f, i) => !geht(m, z, i))) sage('Verklemmt. Mit diesem Rezept kann es also noch passieren.', 'schlecht'); return; }
            if (mi.ok(m, z)) { sage(mi.gut, 'gut'); schaffe(); }
            else if (fertig(m, z)) sage('Beide sind fertig geworden. In dieser Mission soll aber nichts mehr gehen. Wer muss wann unterbrochen werden?', 'info');
            else if (m.faeden.every((f, i) => !geht(m, z, i))) sage('Verklemmt: Keiner kann mehr weiter. Gehe zurück und probiere eine andere Reihenfolge.', 'schlecht');
        }
        neu();
    }

    // =====================================================================
    //  Graphen lesen
    // =====================================================================
    const GRAPHEN = [
        { p: ['Sepp', 'Max'], m: ['Grill', 'Zange'], k: [['Grill', 'Sepp', 'belegt'], ['Zange', 'Max', 'belegt'], ['Max', 'Grill', 'wartet']], nein: 'Max wartet auf Sepp, aber Sepp wartet auf niemanden. Er wird fertig und gibt den Grill frei.' },
        { p: ['Sepp', 'Max'], m: ['Grill', 'Zange'], k: [['Grill', 'Sepp', 'belegt'], ['Sepp', 'Zange', 'wartet'], ['Zange', 'Max', 'belegt'], ['Max', 'Grill', 'wartet']], ja: 'Sepp → Zange → Max → Grill → Sepp: ein geschlossener Kreis.' },
        { p: ['Sepp', 'Max', 'Lea'], m: ['Grill', 'Zange', 'Kasse'], k: [['Grill', 'Sepp', 'belegt'], ['Max', 'Grill', 'wartet'], ['Lea', 'Grill', 'wartet'], ['Zange', 'Max', 'belegt'], ['Kasse', 'Lea', 'belegt']], nein: 'Zwei warten, aber beide auf Sepp, und der hat alles, was er braucht. Viele Pfeile sind noch kein Kreis.' },
        { p: ['Sepp', 'Max', 'Lea'], m: ['Grill', 'Zange', 'Kasse'], k: [['Grill', 'Sepp', 'belegt'], ['Sepp', 'Zange', 'wartet'], ['Zange', 'Max', 'belegt'], ['Max', 'Kasse', 'wartet'], ['Kasse', 'Lea', 'belegt'], ['Lea', 'Grill', 'wartet']], ja: 'Der Kreis geht diesmal über drei Köche: Sepp → Zange → Max → Kasse → Lea → Grill → Sepp.' },
        { p: ['Sepp', 'Max', 'Lea', 'Kim'], m: ['Grill', 'Zange', 'Kasse', 'Messer'], k: [['Grill', 'Sepp', 'belegt'], ['Sepp', 'Zange', 'wartet'], ['Zange', 'Max', 'belegt'], ['Max', 'Messer', 'wartet'], ['Messer', 'Kim', 'belegt'], ['Kasse', 'Lea', 'belegt'], ['Lea', 'Zange', 'wartet']], nein: 'Eine lange Schlange: Sepp und Lea warten auf Max, Max auf Kim. Aber Kim wartet auf niemanden und löst alles auf.' },
        { p: ['Sepp', 'Max', 'Lea', 'Kim'], m: ['Grill', 'Zange', 'Kasse', 'Messer'], k: [['Grill', 'Sepp', 'belegt'], ['Sepp', 'Zange', 'wartet'], ['Zange', 'Max', 'belegt'], ['Max', 'Messer', 'wartet'], ['Messer', 'Kim', 'belegt'], ['Kim', 'Zange', 'wartet'], ['Kasse', 'Lea', 'belegt'], ['Lea', 'Grill', 'wartet']], ja: 'Der Kreis besteht nur aus Max → Messer → Kim → Zange → Max. Sepp und Lea sind nicht im Kreis, warten aber trotzdem für immer mit.' }
    ];
    function graphen(box) {
        box.classList.add('bb-spiel'); let i = 0, ok = 0;
        const zaehler = h('span', { cls: 'bb-chip' }), bild = h('div', { cls: 'np-scroll' }), frage = h('div', { cls: 'bb-knoepfe' }), meldung = h('div', { cls: 'bb-meldung', role: 'status' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🕸️ Verklemmt oder nicht?' }), zaehler]), bild, frage, meldung);
        function zeige() {
            bild.textContent = ''; frage.textContent = ''; meldung.textContent = ''; meldung.className = 'bb-meldung';
            if (i >= GRAPHEN.length) { zaehler.textContent = 'fertig'; bild.append(h('p', { cls: 'np-karte', text: ok + ' von ' + GRAPHEN.length + ' auf Anhieb richtig.' + (ok === GRAPHEN.length ? ' Dich täuscht kein Graph mehr.' : '') })); if (ok === GRAPHEN.length) NP.abzeichen('graph'); frage.append(knopf('Noch einmal', '', () => { i = 0; ok = 0; zeige(); })); return; }
            const g = GRAPHEN[i]; zaehler.textContent = 'Graph ' + (i + 1) + ' von ' + GRAPHEN.length; graph(bild, g.p, g.m, g.k, { kreis: false });
            [['🔴 verklemmt', true], ['🟢 nicht verklemmt', false]].forEach(([t, w]) => frage.append(knopf(t, 'np-gross', () => antwort(w))));
        }
        function antwort(w) {
            const g = GRAPHEN[i], soll = !!g.ja, gut = w === soll; if (gut) ok++;
            frage.textContent = '';
            if (soll) {                                                             // Kreis selbst finden
                bild.textContent = ''; const r = graph(bild, g.p, g.m, g.k, { kreis: false }), ziel = kreis(g.k).map(k => g.k.indexOf(k)), da = new Set();
                meldung.className = 'bb-meldung ' + (gut ? 'gut' : 'schlecht'); meldung.textContent = (gut ? 'Richtig, verklemmt. ' : 'Doch, das ist verklemmt. ') + 'Klicke jetzt alle Pfeile an, die den Kreis bilden (' + ziel.length + ' Stück).';
                r.linien.forEach((e, n) => { e.classList.add('klickbar'); e.setAttribute('tabindex', '0'); const tu = () => { if (ziel.includes(n)) { da.add(n); e.classList.add('kreis'); if (da.size === ziel.length) { meldung.textContent = g.ja; meldung.className = 'bb-meldung gut'; weiter(); } } else { e.classList.add('falsch'); setTimeout(() => e.classList.remove('falsch'), 600); } }; e.addEventListener('click', tu); e.addEventListener('keydown', x => { if (x.key === 'Enter') tu(); }); });
            } else { meldung.className = 'bb-meldung ' + (gut ? 'gut' : 'schlecht'); meldung.textContent = (gut ? 'Richtig, nicht verklemmt. ' : 'Nein, hier löst sich alles auf. ') + g.nein; weiter(); }
        }
        function weiter() { frage.textContent = ''; const b = knopf('Weiter →', 'knopf-haupt', () => { i++; zeige(); }); frage.append(b); b.focus({ preventScroll: true }); }
        zeige();
    }

    // =====================================================================
    //  Maßnahmen gegen Verklemmung
    // =====================================================================
    const COFFMAN = ['Wechselseitiger Ausschluss', 'Halten und Warten', 'Ununterbrechbarkeit', 'Zyklisches Warten'];
    const MASSNAHMEN = [
        { titel: 'Eine zweite Zange kaufen', modell: 'zweite', bricht: 0, text: 'Sepp und Max haben jetzt jeder eine eigene Zange.', warum: 'Um die Zange gibt es keinen Streit mehr, sie ist nicht länger exklusiv für einen. Kostet Geld und geht nicht immer: Eine Datei oder ein Drucker lässt sich oft nicht verdoppeln.' },
        { titel: 'Alles oder nichts', modell: 'aufeinmal', bricht: 1, text: 'Man nimmt Zange und Pfanne nur zusammen. Ist eines davon weg, nimmt man keines.', warum: 'Niemand hält etwas fest, während er auf das andere wartet. Nachteil: Werkzeuge sind länger belegt, als sie gebraucht werden.' },
        { titel: 'Wieder hergeben', modell: 'entziehen', bricht: 2, text: 'Wer nicht weiterkommt, muss sein Werkzeug zurücklegen und von vorn anfangen.', warum: 'Betriebsmittel können jetzt entzogen werden. Nachteil: Angefangene Arbeit geht verloren, und mit Pech legen beide immer wieder gleichzeitig zurück.' },
        { titel: 'Feste Reihenfolge', modell: 'ordnung', bricht: 3, text: 'Alle greifen immer zuerst nach der Zange, dann nach der Pfanne.', warum: 'Wer die Pfanne hat, hat auch schon die Zange. So kann kein Kreis entstehen. Das kostet nichts und ist deshalb die häufigste Lösung in Programmen.' }
    ];
    function massnahmen(box) {
        box.classList.add('bb-spiel'); let gut = 0, offen = MASSNAHMEN.length;
        const zaehler = h('span', { cls: 'bb-chip', text: '0 von 4' }), grid = h('div', { cls: 'np-fassungen' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🔧 Vier Wege aus der Verklemmung' }), zaehler]), h('p', { cls: 'bb-auftrag', text: 'Der Chef bekommt vier Vorschläge. Jeder macht genau eine Coffman-Bedingung kaputt. Welche?' }), grid);
        MASSNAHMEN.forEach(x => {
            const aus = h('div', { cls: 'bb-meldung', role: 'status' }), opt = h('div', { cls: 'bb-optionen' }); let erst = true;
            COFFMAN.forEach((c, n) => { const b = h('button', { type: 'button', text: c }); b.addEventListener('click', () => {
                if (n !== x.bricht) { erst = false; b.classList.add('falsch'); b.disabled = true; return; }
                if (erst) gut++; offen--; b.classList.add('richtig'); opt.querySelectorAll('button').forEach(y => { y.disabled = true; });
                const e = alle(M[x.modell]()); aus.className = 'bb-meldung gut'; aus.append(h('p', {}, [h('strong', { text: 'Im Labor: ' + e.zustaende + ' Situationen geprüft, ' + (e.sackgassen || 'keine') + ' Sackgasse.' })]), h('p', { text: x.warum })); zaehler.textContent = (4 - offen) + ' von 4';
                if (!offen) { if (gut >= 3) NP.abzeichen('massnahme'); else box.append(h('div', { cls: 'bb-knoepfe' }, [gut + ' von 4 auf Anhieb. Ab 3 gibt es die Fähigkeit. ', knopf('Noch einmal', '', () => { box.textContent = ''; massnahmen(box); })])); }
            }); opt.append(b); });
            grid.append(h('div', { cls: 'np-fassung' }, [h('h4', { text: x.titel }), h('p', { text: x.text }), opt, aus]));
        });
    }

    // =====================================================================
    //  Tisch der Philosophen
    // =====================================================================
    function philosophen(box) {
        box.classList.add('bb-spiel');
        const N = 5, NAMEN = ['Ada', 'Alan', 'Grace', 'Konrad', 'Edsger'], REGEL = [['ohne', 'keine Regel: erst links, dann rechts'], ['links', 'Einer ist anders: Edsger greift zuerst rechts'], ['vier', 'Höchstens vier dürfen gleichzeitig am Tisch greifen']];
        let z, uhr = null, regel = 'ohne';
        const wahl = h('select', { 'aria-label': 'Regel' }, REGEL.map(r => h('option', { value: r[0], text: r[1] }))), bild = h('div', { cls: 'np-scroll' }), meldung = h('p', { cls: 'bb-meldung', role: 'status' }), zeile = h('div', { cls: 'bb-knoepfe' });
        wahl.addEventListener('change', () => { regel = wahl.value; neu(); });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🍝 Der Tisch der Philosophen' })]), zeile, bild, meldung);
        const erste = i => regel === 'links' && i === N - 1 ? (i + 1) % N : i, zweite = i => regel === 'links' && i === N - 1 ? i : (i + 1) % N;
        function neu() { clearInterval(uhr); uhr = null; z = { p: Array(N).fill(0), g: Array(N).fill(null), zeit: Array(N).fill(0), satt: Array(N).fill(0), t: 0 }; meldung.textContent = ''; meldung.className = 'bb-meldung'; zeige(); }
        const greifer = () => z.p.filter(p => p > 0).length;
        function kann(i) { if (z.p[i] === 0) return z.g[erste(i)] === null && !(regel === 'vier' && greifer() >= N - 1); if (z.p[i] === 1) return z.g[zweite(i)] === null; return true; }
        function tu(i) { if (!kann(i)) return; if (z.p[i] === 0) { z.g[erste(i)] = i; z.p[i] = 1; } else if (z.p[i] === 1) { z.g[zweite(i)] = i; z.p[i] = 2; } else { z.g[i] = null; z.g[(i + 1) % N] = null; z.p[i] = 0; z.satt[i]++; } }
        const steht = () => z.p.every((p, i) => p === 1 && !kann(i));
        function takt() { z.t++; const dran = z.p.map((p, i) => i).filter(i => kann(i) && Math.random() < (z.p[i] === 2 ? .3 : .45)).sort(() => Math.random() - .5); dran.forEach(tu); zeige(); if (steht()) { clearInterval(uhr); uhr = null; meldung.className = 'bb-meldung schlecht'; meldung.textContent = '⛔ Verklemmt nach ' + z.satt.reduce((a, b) => a + b, 0) + ' Mahlzeiten: Jeder hält die linke Gabel und wartet auf die rechte.'; zeige(); } else if (z.t >= 120) { clearInterval(uhr); uhr = null; meldung.className = 'bb-meldung ' + (regel === 'ohne' ? 'info' : 'gut'); meldung.textContent = z.satt.reduce((a, b) => a + b, 0) + ' Mahlzeiten ohne Verklemmung.' + (regel === 'ohne' ? ' Glück gehabt! Starte noch ein paar Mal oder klicke auf „Alle greifen gleichzeitig“.' : ' Mit dieser Regel kann das auch nie passieren.'); zeige(); } }
        function zeige() {
            zeile.textContent = ''; zeile.append(knopf(uhr ? '⏸ Anhalten' : '▶ Essen lassen', 'knopf-haupt', () => { if (uhr) { clearInterval(uhr); uhr = null; zeige(); } else { if (steht() || z.t >= 120) neu(); uhr = setInterval(takt, 260); zeige(); } }), knopf('✊ Alle greifen gleichzeitig', '', () => { neu(); for (let i = 0; i < N; i++) tu(i); zeige(); if (steht()) { meldung.className = 'bb-meldung schlecht'; meldung.textContent = '⛔ Verklemmt: Jeder hält die linke Gabel und wartet auf die rechte.'; } else { meldung.className = 'bb-meldung gut'; meldung.textContent = 'Trotz gleichzeitigem Zugreifen kommt noch mindestens einer weiter.'; } }), knopf('Von vorn', '', neu), h('label', {}, ['Regel: ', wahl]));
            bild.textContent = ''; const g = NP.svg(bild, 460, 380, 'Runder Tisch mit fünf Philosophen und fünf Gabeln'); g.style.minWidth = '300px'; g.style.maxWidth = '460px';
            const cx = 230, cy = 190, w = i => -Math.PI / 2 + i / N * Math.PI * 2; s('circle', { cx, cy, r: 112, class: 'ph-tisch' }, g);
            for (let i = 0; i < N; i++) {
                const a = w(i), x = cx + Math.cos(a) * 148, y = cy + Math.sin(a) * 148, px = cx + Math.cos(a) * 76, py = cy + Math.sin(a) * 76, st = z.p[i], fest = st === 1 && !kann(i);
                s('circle', { cx: px, cy: py, r: 24, class: 'ph-teller' }, g); s('text', { x: px, y: py + 1, class: 'ph-bild' }, g, st === 2 ? '🍝' : '');
                s('circle', { cx: x, cy: y, r: 32, class: 'ph-person p' + st + (fest ? ' fest' : '') }, g); s('text', { x, y: y - 5, class: 'bg-text' }, g, NAMEN[i]); s('text', { x, y: y + 11, class: 'ph-klein' }, g, st === 2 ? 'isst' : fest ? 'wartet' : st === 1 ? 'greift' : 'denkt');
                // Gabel i liegt links von Philosoph i; gehalten rückt sie zu ihrem Besitzer
                const ga = w(i - .5), h0 = z.g[i], za = h0 === null ? ga : w(h0) + (h0 === i ? -.3 : .3), gr = h0 === null ? 70 : 100, gx = cx + Math.cos(za) * gr, gy = cy + Math.sin(za) * gr;
                const e = s('g', { transform: 'translate(' + gx + ' ' + gy + ') rotate(' + (za * 180 / Math.PI + 90) + ')', class: 'ph-gabel' + (h0 === null ? '' : ' weg') }, g); s('path', { d: 'M0 17 V-2 M-6 -17 V-7 Q-6 -2 0 -2 Q6 -2 6 -7 V-17 M0 -17 V-2' }, e);
            }
            s('text', { x: cx, y: cy + 1, class: 'bg-text' }, g, z.satt.reduce((a, b) => a + b, 0) + ' Mahlzeiten');
        }
        neu();
    }
    function statisch(box) {
        if (box.vkFertig) return; box.vkFertig = true; box.classList.add('np-scroll');
        const pr = box.dataset.prozesse.split(','), kanten = box.dataset.zuteilung.split(',').filter(Boolean).map(k => { const [a, b] = k.split('>'); return [a, b, pr.includes(a) ? 'wartet' : 'belegt']; }), mi = (box.dataset.mittel || '').split(',').filter(Boolean);
        graph(box, pr, mi.length ? mi : [...new Set(kanten.flatMap(k => [k[0], k[1]]).filter(x => !pr.includes(x)))], kanten);
    }
    new MutationObserver(() => document.querySelectorAll('[data-zuteilung]').forEach(statisch)).observe(document.documentElement, { childList: true, subtree: true });
    NP.bereit({ '[data-knoten]': knoten, '[data-graphen]': graphen, '[data-massnahmen]': massnahmen, '[data-philosophen]': philosophen, '[data-zuteilung]': statisch });
})();

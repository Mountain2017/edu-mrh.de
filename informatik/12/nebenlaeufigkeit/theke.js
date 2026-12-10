/*
 * Die Ausgabetheke (Informatik 12, Station 4.4: Erzeuger-Verbraucher-Problem)
 *
 *   Duell an einer Tastatur   <div data-duell>      Runde 1 ohne Regeln (niemand sieht die Theke), Runde 2 mit Warten und Wecken
 *   Regel-Werkstatt           <div data-regeln>     Regeln für ablegen/holen wählen, das Labor spielt alle Abläufe durch
 *
 * window.Theke.pruefe(cfg) – Prüfer für alle erreichbaren Zustände (Breitensuche, liefert je Problem den kürzesten Ablauf):
 *   cfg = { koeche, ausgabe, plaetze, teller (je Koch), ab: { pruefe, wecke }, ho: { pruefe, wecke } }
 *   pruefe: 'ohne' | 'abbruch' | 'if' | 'while' ; wecke: 'keinen' | 'einen' | 'alle'
 *   → { zustaende, scherben, leer, stillstand, leerlauf }   je null oder Liste von Texten (Ablauf)
 * Jede Methode läuft unter der Sperre am Stück; nur beim Warten wird sie freigegeben (wie wait() in Java).
 */
(function () {
    'use strict';
    const KOECHE = ['Sepp', 'Max'], AUSGABE = ['Lea', 'Kim'];

    // =====================================================================
    //  Prüfer
    // =====================================================================
    function pruefe(cfg) {
        const n = cfg.koeche + cfg.ausgabe, koch = i => i < cfg.koeche, name = i => koch(i) ? KOECHE[i] : AUSGABE[i - cfg.koeche];
        const jeAusgabe = cfg.koeche * cfg.teller / cfg.ausgabe;
        const start = { a: 0, t: Array.from({ length: n }, (_, i) => ({ r: koch(i) ? cfg.teller : jeAusgabe, p: 's' })) };
        const erg = { zustaende: 0, scherben: null, leer: null, stillstand: null, leerlauf: null };
        const schluessel = z => z.a + '|' + z.t.map(x => x.p + x.r).join(','), kopie = z => ({ a: z.a, t: z.t.map(x => ({ ...x })) });
        const weg = new Map([[schluessel(start), { vor: null, text: '' }]]), reihe = [start];
        const spur = (k, mehr) => { const l = mehr ? [mehr] : []; while (k) { const w = weg.get(k); if (w.text) l.unshift(w.text); k = w.vor; } return l; };
        while (reihe.length) {
            const z = reihe.shift(), kz = schluessel(z); let ging = false, leerlauf = false;
            erg.zustaende++;
            const weiter = (nz, text) => { ging = true; const k = schluessel(nz); if (!weg.has(k)) { weg.set(k, { vor: kz, text }); reihe.push(nz); } };
            for (let i = 0; i < n; i++) {
                const t = z.t[i]; if (!t.r || t.p === 'w') continue;
                const R = koch(i) ? cfg.ab : cfg.ho, geht = koch(i) ? z.a < cfg.plaetze : z.a > 0, wach = t.p === 'u';
                const grund = koch(i) ? 'voll' : 'leer';
                if (!geht && (R.pruefe === 'while' || (R.pruefe === 'if' && !wach))) { const nz = kopie(z); nz.t[i].p = 'w'; weiter(nz, name(i) + (wach ? ' wacht auf, prüft noch einmal: immer noch ' + grund + ', wartet weiter' : ': Theke ' + grund + ', wartet')); continue; }
                if (!geht && R.pruefe === 'abbruch') { leerlauf = true; if (!erg.leerlauf) erg.leerlauf = spur(kz, name(i) + ': Theke ' + grund + ', gibt auf und versucht es sofort wieder, immer und immer wieder'); continue; }
                const nz = kopie(z), text = name(i) + (wach ? ' wacht auf und ' : ' ') + (koch(i) ? 'legt einen Teller ab' : 'holt einen Teller');
                nz.t[i].p = 's'; nz.t[i].r--;
                if (!geht) { const art = koch(i) ? 'scherben' : 'leer'; if (!erg[art]) erg[art] = spur(kz, name(i) + (wach ? ' wacht auf und ' : ' ') + (koch(i) ? 'stellt einen Teller auf die volle Theke: 💥 Scherben' : 'greift zu, aber die Theke ist leer: ❌ nichts da')); ging = true; continue; }
                nz.a += koch(i) ? 1 : -1;
                const schlafen = nz.t.map((x, j) => x.p === 'w' ? j : -1).filter(j => j >= 0);
                if (R.wecke === 'keinen' || !schlafen.length) weiter(nz, text);
                else if (R.wecke === 'alle') { schlafen.forEach(j => { nz.t[j].p = 'u'; }); weiter(nz, text + ', weckt ' + schlafen.map(name).join(' und ')); }
                else schlafen.forEach(j => { const m = kopie(nz); m.t[j].p = 'u'; weiter(m, text + ', weckt ' + name(j)); });
            }
            if (!ging && !leerlauf && z.t.some(x => x.r) && !erg.stillstand) erg.stillstand = spur(kz, '💤 Alle warten, niemand ist mehr wach, um jemanden zu wecken');
        }
        return erg;
    }
    window.Theke = { pruefe };
    if (typeof document === 'undefined') return;
    const NP = window.NP, h = NP.h, knopf = NP.knopf;

    // =====================================================================
    //  Regel-Werkstatt
    // =====================================================================
    const PRUEFE = [['ohne', 'nicht prüfen, einfach machen'], ['abbruch', 'prüfen: geht es nicht, aufgeben und gleich neu versuchen'], ['if', 'einmal prüfen: geht es nicht, warten'], ['while', 'solange es nicht geht: warten']];
    const WECKE = [['keinen', 'niemanden wecken'], ['einen', 'einen Wartenden wecken (irgendeinen)'], ['alle', 'alle Wartenden wecken']];
    const MISSIONEN = [
        { id: 'r1', titel: 'Keine Scherben', koeche: 1, ausgabe: 1, plaetze: 3, teller: 5, ab: { pruefe: 'ohne', wecke: 'keinen' }, ho: { pruefe: 'ohne', wecke: 'keinen' },
          text: 'Sepp kocht, Lea gibt aus. Auf die Theke passen 3 Teller. Stelle die Regeln so ein, dass nichts mehr schiefgeht.',
          gut: 'Wer nicht weiterkommt, wartet. Und wer etwas verändert hat, sagt den Wartenden Bescheid. Beides gehört zusammen.' },
        { id: 'r2', titel: 'Zwei an der Ausgabe', koeche: 1, ausgabe: 2, plaetze: 3, teller: 4, ab: { pruefe: 'if', wecke: 'alle' }, ho: { pruefe: 'if', wecke: 'alle' },
          text: 'Jetzt gibt auch Kim Teller aus. Mit Sepp und Lea hat „einmal prüfen“ gereicht. Prüfe, ob das noch stimmt, und repariere die Regel.',
          gut: 'Zwischen dem Wecken und dem Aufwachen kann jemand anderes schneller sein. Deshalb prüft man nach dem Aufwachen noch einmal: solange … warte.' },
        { id: 'r3', titel: 'Wer wird geweckt?', koeche: 2, ausgabe: 2, plaetze: 1, teller: 2, ab: { pruefe: 'while', wecke: 'einen' }, ho: { pruefe: 'while', wecke: 'einen' },
          text: 'Zwei kochen, zwei geben aus, und die Theke hat nur noch einen Platz. Alle prüfen brav mit „solange“. Trotzdem kann alles stehen bleiben. Finde heraus, warum, und repariere es.',
          gut: 'Wird nur einer geweckt, kann es der Falsche sein: Ein Koch weckt einen Koch, der gleich wieder einschläft. Weckt man alle, ist immer jemand dabei, der weiterkommt.' }
    ];
    function regeln(box) {
        box.classList.add('bb-spiel');
        const geloest = NP.lies('npRegeln', {});
        let mi = MISSIONEN[0], r = null;
        const zaehler = h('span', { cls: 'bb-chip' }), tabs = h('div', { cls: 'np-tabs', role: 'group', 'aria-label': 'Missionen' }), auftrag = h('p', { cls: 'bb-auftrag' }), theke = h('div', { cls: 'th-szene', 'aria-hidden': 'true' }), raster = h('div', { cls: 'np-labor zwei' }), aus = h('div', { cls: 'bb-meldung', role: 'status' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '🛠️ Regel-Werkstatt' }), zaehler]), tabs, auftrag, theke, raster, h('div', { cls: 'bb-knoepfe' }, [knopf('Alle Abläufe prüfen', 'knopf-haupt', los)]), aus);
        function neu(x) { mi = x; r = { ab: { ...x.ab }, ho: { ...x.ho } }; aus.textContent = ''; aus.className = 'bb-meldung'; zeige(); }
        function zeige() {
            tabs.textContent = '';
            MISSIONEN.forEach((x, i) => { const b = knopf((geloest[x.id] ? '✅ ' : '') + (i + 1) + ' ' + x.titel, '', () => neu(x)); b.setAttribute('aria-pressed', String(x === mi)); tabs.append(b); });
            zaehler.textContent = MISSIONEN.filter(x => geloest[x.id]).length + ' von 3 Missionen'; auftrag.textContent = mi.text;
            theke.textContent = '';
            theke.append(h('span', { cls: 'th-leute', text: '👨‍🍳 ' + KOECHE.slice(0, mi.koeche).join(' 👨‍🍳 ') }), h('span', { cls: 'th-pfeil', text: 'ablegen →' }), h('span', { cls: 'th-theke' }, Array.from({ length: mi.plaetze }, () => h('i'))), h('span', { cls: 'th-pfeil', text: '→ holen' }), h('span', { cls: 'th-leute', text: '🙋 ' + AUSGABE.slice(0, mi.ausgabe).join(' 🙋 ') }));
            raster.textContent = '';
            [['ab', 'ablegen (Köche)', 'Teller auf die Theke stellen', 'f0'], ['ho', 'holen (Ausgabe)', 'Teller von der Theke nehmen', 'f1']].forEach(([k, titel, tun, f]) => {
                const wahl = (feld, opt) => { const s = h('select', { 'aria-label': titel + ': ' + feld }, opt.map(o => h('option', { value: o[0], text: o[1] }))); s.value = r[k][feld]; s.addEventListener('change', () => { r[k][feld] = s.value; aus.textContent = ''; aus.className = 'bb-meldung'; }); return s; };
                raster.append(h('div', { cls: 'np-faden ' + f }, [h('h4', { text: titel }), h('ol', { cls: 'th-regel' }, [h('li', { cls: 'fest', text: '🔒 Theke sperren' }), h('li', {}, [wahl('pruefe', PRUEFE)]), h('li', { cls: 'fest', text: '🍽️ ' + tun }), h('li', {}, [wahl('wecke', WECKE)]), h('li', { cls: 'fest', text: '🔓 Theke freigeben' })])]));
            });
        }
        function los() {
            const e = pruefe({ ...mi, ab: r.ab, ho: r.ho }), P = [['scherben', 'Teller fallen von der vollen Theke'], ['leer', 'jemand greift ins Leere'], ['stillstand', 'alles bleibt für immer stehen'], ['leerlauf', 'jemand fragt pausenlos nach und verbraucht dabei nur Rechenzeit (aktives Warten)']].filter(p => e[p[0]]);
            aus.textContent = ''; aus.className = 'bb-meldung ' + (P.length ? 'schlecht' : 'gut');
            if (!P.length) {
                aus.append(h('p', {}, [h('strong', { text: 'Alle ' + e.zustaende + ' möglichen Situationen geprüft: nichts geht schief.' })]), h('p', { text: mi.gut }));
                geloest[mi.id] = true; NP.schreib('npRegeln', geloest); if (MISSIONEN.every(x => geloest[x.id])) NP.abzeichen('wecker');
                zeige(); return;
            }
            aus.append(h('p', {}, [h('strong', { text: 'Das kann passieren: ' + P.map(p => p[1]).join(' · ') + '.' })]), h('p', { text: 'Ein Beispiel, Schritt für Schritt:' }), h('ol', { cls: 'th-spur' }, e[P[0][0]].map(t => h('li', { text: t }))));
        }
        neu(MISSIONEN[0]);
    }

    // =====================================================================
    //  Duell an einer Tastatur
    // =====================================================================
    function duell(box) {
        box.classList.add('bb-spiel');
        const DAUER = 30, PLAETZE = 3, best = NP.lies('npDuell', {});
        let z = null, uhr = null, runde = 1, pc = true;
        const tabs = h('div', { cls: 'np-tabs', role: 'group', 'aria-label': 'Runde' }), text = h('p', { cls: 'bb-auftrag' }), feld = h('div', { cls: 'th-duell' }), aus = h('div', { cls: 'bb-meldung', role: 'status' }), zeile = h('div', { cls: 'bb-knoepfe' });
        box.append(h('div', { cls: 'bb-spiel-kopf' }, [h('strong', { text: '⌨️ Duell an der Theke' })]), tabs, text, feld, zeile, aus);
        const seite = (f, bild, name, taste, tun) => { const t = { hand: h('div', { cls: 'th-hand' }), ruf: h('p', { cls: 'th-ruf' }) }; const b = h('button', { type: 'button', cls: 'th-taste ' + f }, [h('kbd', { text: taste }), ' ' + tun]); b.addEventListener('pointerdown', e => { e.preventDefault(); druck(f === 'f0' ? 0 : 1); }); t.e = h('div', { cls: 'th-seite ' + f }, [h('div', { cls: 'th-figur', text: bild }), h('strong', { text: name }), t.hand, t.ruf, b]); return t; };
        const koch = seite('f0', '👨‍🍳', 'Sepp kocht', 'A', 'abstellen'), lea = seite('f1', '🙋‍♀️', 'Lea gibt aus', 'L', 'holen');
        const mitte = h('div', { cls: 'th-mitte' }); feld.append(koch.e, mitte, lea.e);
        const TEXT = { 1: 'Runde 1, ohne Regeln: Ein Vorhang verdeckt die Theke (3 Plätze). Sepp stellt ab, sobald ein Teller fertig ist (Taste A). Lea greift zu, sobald ein Gast ruft (Taste L). Wie oft geht es schief?', 2: 'Runde 2, mit Regeln: Ist die Theke voll, wartet Sepp von selbst. Ist sie leer, wartet Lea von selbst. Sobald sich etwas ändert, klingelt es. Spielt genauso schnell wie vorher.' };
        function neu() { clearInterval(uhr); z = { t: 0, a: 0, hand: [0, 0], naechst: [.6, 1.2], wartet: [false, false], scherben: 0, leer: 0, raus: 0, klingel: 0, laeuft: false, pcZeit: 0 }; zeige(); tabs.textContent = ''; [1, 2].forEach(r => { const b = knopf((best[r] ? '✅ ' : '') + 'Runde ' + r, '', () => { runde = r; neu(); }); b.setAttribute('aria-pressed', String(r === runde)); tabs.append(b); }); text.textContent = TEXT[runde]; aus.textContent = ''; aus.className = 'bb-meldung'; knoepfe(); }
        function knoepfe() {
            zeile.textContent = ''; zeile.append(knopf(z.laeuft ? '■ Abbrechen' : '▶ Los', 'knopf-haupt', () => { if (z.laeuft) neu(); else { neu(); z.laeuft = true; uhr = setInterval(schritt, 50); knoepfe(); } }));
            const c = h('input', { type: 'checkbox' }); c.checked = pc; c.disabled = z.laeuft; c.addEventListener('change', () => { pc = c.checked; }); zeile.append(h('label', {}, [c, ' Der Computer spielt Lea']));
        }
        function schritt() {
            z.t += .05; z.klingel = Math.max(0, z.klingel - .05);
            [0, 1].forEach(i => { if (z.t >= z.naechst[i]) { z.hand[i]++; z.naechst[i] = z.t + .35 + Math.random() * 2.3; } });
            if (runde === 2) [0, 1].forEach(i => { if (z.wartet[i] && moeglich(i)) { z.wartet[i] = false; tue(i); } });
            if (pc && z.hand[1] && !z.wartet[1]) { z.pcZeit += .05; if (z.pcZeit > .35) { z.pcZeit = 0; druck(1); } }
            zeige(); if (z.t >= DAUER) ende();
        }
        const moeglich = i => i === 0 ? z.a < PLAETZE : z.a > 0;
        function tue(i) { z.hand[i]--; if (i === 0) z.a++; else { z.a--; z.raus++; } z.klingel = .35; }
        function druck(i) {
            if (!z.laeuft || !z.hand[i] || z.wartet[i]) return;
            if (moeglich(i)) tue(i);
            else if (runde === 2) z.wartet[i] = true;
            else { z.hand[i]--; if (i === 0) { z.scherben++; koch.ruf.dataset.knall = z.t; } else { z.leer++; lea.ruf.dataset.knall = z.t; } }
            zeige();
        }
        function zeige() {
            const knall = e => e.dataset.knall && z.t - e.dataset.knall < .8;
            koch.hand.textContent = '🍔'.repeat(Math.min(5, z.hand[0])); lea.hand.textContent = '🗣️'.repeat(Math.min(5, z.hand[1]));
            koch.ruf.textContent = knall(koch.ruf) ? '💥 Scherben!' : z.wartet[0] ? '⏳ wartet: voll' : z.hand[0] ? 'Teller fertig!' : 'kocht …'; lea.ruf.textContent = knall(lea.ruf) ? '❌ nichts da!' : z.wartet[1] ? '⏳ wartet: leer' : z.hand[1] ? 'Ein Gast ruft!' : 'steht bereit';
            mitte.textContent = ''; mitte.className = 'th-mitte' + (runde === 1 && z.laeuft ? ' zu' : '') + (z.klingel > 0 && runde === 2 ? ' klingel' : '');
            mitte.append(h('div', { cls: 'th-brett' }, Array.from({ length: PLAETZE }, (_, i) => h('span', { text: runde === 1 && z.laeuft ? '' : i < z.a ? '🍔' : '' }))), h('p', { text: runde === 1 && z.laeuft ? 'Vorhang zu' : z.a + ' von ' + PLAETZE + ' Plätzen belegt' }), h('p', { cls: 'th-zahl', text: '⏱ ' + Math.max(0, Math.ceil(DAUER - z.t)) + ' s · 🍽️ ' + z.raus }), h('p', { cls: 'th-zahl', text: '💥 ' + z.scherben + ' · ❌ ' + z.leer }));
        }
        function ende() {
            clearInterval(uhr); z.laeuft = false; best[runde] = { raus: z.raus, fehler: z.scherben + z.leer }; NP.schreib('npDuell', best);
            const r = { ...z }, n = runde; neu(); z = { ...z, scherben: r.scherben, leer: r.leer, raus: r.raus, a: r.a }; zeige();
            aus.className = 'bb-meldung ' + (r.scherben + r.leer ? 'schlecht' : 'gut');
            aus.append(h('p', {}, [h('strong', { text: r.raus + ' Teller ausgegeben, ' + r.scherben + '-mal Scherben, ' + r.leer + '-mal ins Leere gegriffen.' })]), h('p', { text: n === 1 ? 'Beide waren nur so schnell wie ihre eigene Arbeit und wussten nichts voneinander. Spielt jetzt Runde 2.' : 'Mit Warten und Klingeln geht nichts mehr schief. Niemand musste ständig nachsehen: Wer nichts tun kann, schläft, bis es klingelt.' }));
            if (best[1] && best[2]) NP.abzeichen('theke');
        }
        document.addEventListener('keydown', e => { if (!z.laeuft || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === 'a') druck(0); else if (k === 'l' && !pc) druck(1); });
        neu();
    }
    NP.bereit({ '[data-regeln]': regeln, '[data-duell]': duell });
})();

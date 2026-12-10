/*
 * The Wooden O, Kern – Spielstand und Erzähler, ohne Oberfläche (in Node testbar: material/generator/pruefe-geschichte.mjs)
 *
 * Eine Geschichte besteht aus Szenen: WO.szene('id', { akt, titel, ort, schritte: [ … ] }).  Schritte (der erste Schlüssel zählt):
 *   { s: 'will', t: 'Text', m: 'froh' }          jemand spricht (m = Laune; t auch als { any, craft, stranger, disguise })
      mit a: 'Text' hört man mit der Fähigkeit „Aside“ (ab Akt 4), was die Person verschweigt; als: anderer Name
 *   { n: 'Text' }                                 Erzähler
 *   { q: 'Original', by: 'Quelle' }               Originalzitat (eigene Schrift)
 *   { wahl: [{ t, do, dann: [ … ], wenn, siegel }] }  Entscheidung; do verändert den Stand, dann = eingeschobene Schritte
 *   { gang: { start, punkte: [{ id, x, name, wer, schritte, einmal, wenn, ende }] } }  begehbarer Ort; ende = verlässt den Ort
 *   { spiel: 'house', … }                         kleines Spiel (wo-spiele.js); Ergebnis steht danach in flags['spiel:house'] (Sterne 0–3)
 *   { gespraech: 3, n: 'Text', punkte: [{ id, name, schritte }] }   so viele der Fragen darf man stellen
 *   { rolle: 'will' | null }                      ab hier spielt man jemand anderen (nur Anzeige)
 *   { frage: 'id', t, hilfe: [ … ] }              eigener Text, landet im Notizbuch
 *   { karte: 'id' }  Wahrheitskarte · { notiz: 'id' } · { kann: 'read' } · { buch: ['id'] } Bibliothek öffnet Einträge
 *   { titel, sub }  Titelkarte · { ende: 'a1' }  Aktende
 *   still: { do } · { wenn: 'flag' | '!flag' | fn, dann, sonst } · { zu: 'szene' } · { ort } · { leute: [ … ] } · { bild: { … } } · { ton }
 * do: { d: Pennys, crown, crowd, company, will (je 0–20), flag: 'x' | [ … ] }.   Textmarken: *kursiv*, [[Wort|Erklärung]], {name}, {pennies}
 *
 * Gespeichert wird am Anfang jeder Szene (snap). Eigene Texte und Notizen bleiben auch dann erhalten, wenn man eine Szene neu beginnt.
 */
(function () {
    'use strict';
    const WO = (typeof window !== 'undefined' ? window : globalThis).WO = (typeof window !== 'undefined' ? window : globalThis).WO || {};
    WO.SZENEN = {}; WO.NOTIZEN = {}; WO.KARTEN = {}; WO.BUCH = {}; WO.KANN = {}; WO.AKTE = [];
    WO.szene = (id, s) => { WO.SZENEN[id] = Object.assign({ id }, s); };
    const WERTE = ['crown', 'crowd', 'company', 'will'], kopie = x => JSON.parse(JSON.stringify(x));

    WO.neu = (name, herkunft) => ({ v: 1, name: name || 'Kit', herkunft: herkunft || 'craft', d: 6, crown: 3, crowd: 3, company: 3, will: 0, flags: {}, kann: [], szene: null });
    // Mappe: überlebt jeden Neustart einer Szene
    WO.mappe = () => ({ notizen: [], texte: {}, buch: [], gelesen: [], karten: [], akte: [] });

    class Erzaehler {
        constructor(stand, mappe) { this.s = stand; this.m = mappe; this.q = []; }
        starte(id) { const z = WO.SZENEN[id]; if (!z) throw new Error('Szene fehlt: ' + id); this.s.szene = id; this.snap = kopie(this.s); this.q = z.schritte.slice(); this.da = null; return z; }
        tu(d) {
            if (!d) return; const aus = {};
            if (d.d) { const a = this.s.d; this.s.d = Math.max(0, a + d.d); if (this.s.d !== a) aus.d = this.s.d - a; }
            WERTE.forEach(k => { if (d[k]) { const a = this.s[k]; this.s[k] = Math.max(0, Math.min(20, a + d[k])); if (this.s[k] !== a) aus[k] = this.s[k] - a; } });
            [].concat(d.flag || []).forEach(f => { this.s.flags[f] = 1; });
            if (this.beiWert && Object.keys(aus).length) this.beiWert(aus);
        }
        gilt(w) { if (w === undefined) return true; if (typeof w === 'function') return !!w(this.s, this.m); return String(w).split('&').every(x => x[0] === '!' ? !this.s.flags[x.slice(1)] : !!this.s.flags[x]); }
        text(t) { const x = typeof t === 'object' ? (t[this.s.herkunft] || t.any) : t; return String(x || '').replace(/\{name\}/g, this.s.name).replace(/\{pennies\}/g, this.s.d === 1 ? 'one penny' : this.s.d ? this.s.d + ' pennies' : 'no money'); }
        rein(liste) { if (liste && liste.length) this.q = liste.concat(this.q); }
        // nächster Schritt, den die Oberfläche zeigen muss
        weiter() {
            for (let schutz = 0; schutz < 500; schutz++) {
                const x = this.q.shift(); if (!x) return this.da = { leer: true };
                if (x.wenn !== undefined && !x.wahl) { if (!this.gilt(x.wenn)) { this.rein(x.sonst); continue; } if (x.dann) { this.rein(x.dann); continue; } }
                if (x.do) this.tu(x.do);
                if (x.zu) { this.starte(x.zu); return this.da = { szene: x.zu }; }
                if (x.buch) { [].concat(x.buch).forEach(b => { if (!this.m.buch.includes(b)) { this.m.buch.push(b); if (this.beiBuch) this.beiBuch(b); } }); }
                if (x.notiz && !this.m.notizen.includes(x.notiz)) { this.m.notizen.push(x.notiz); if (this.beiNotiz) this.beiNotiz(x.notiz); }
                if (x.karte && !this.m.karten.includes(x.karte)) this.m.karten.push(x.karte);
                if (x.kann && !this.s.kann.includes(x.kann)) this.s.kann.push(x.kann);
                if (x.ende && !this.m.akte.includes(x.ende)) this.m.akte.push(x.ende);
                if (x.gespraech !== undefined && (x.gespraech < 1 || !x.punkte.length)) continue;
                if (x.s || x.n || x.rolle !== undefined || x.q || x.wahl || x.gang || x.spiel || x.frage || x.karte || x.kann || x.titel || x.ende || x.leute || x.ort || x.bild || x.ton) return this.da = x;
            }
            throw new Error('Geschichte hängt in ' + this.s.szene);
        }
        optionen(x) { return x.wahl.filter(o => this.gilt(o.wenn)); }
        waehle(x, o) { this.tu(o.do); this.rein(o.dann); }
        schluessel(p) { return 'p:' + this.s.szene + ':' + p.id; }
        punkte(x) { return x.gang.punkte.filter(p => this.gilt(p.wenn)).map(p => Object.assign({ war: !!this.s.flags[this.schluessel(p)] }, p)); }
        punkt(x, p) { const war = this.s.flags[this.schluessel(p)]; this.s.flags[this.schluessel(p)] = 1; const l = war && p.nochmal ? p.nochmal : p.schritte; this.rein(p.ende ? l : l.concat([x])); }
        fragen(x, i) { const p = x.punkte[i]; this.rein(p.schritte.concat([Object.assign({}, x, { gespraech: x.gespraech - 1, n: x.gespraech > 2 ? 'Two more questions.' : 'One last question.', punkte: x.punkte.filter((_, k) => k !== i) })])); }
        ergebnis(id, sterne) { const k = 'spiel:' + id; this.s.flags[k] = Math.max(this.s.flags[k] || 0, sterne); }
    }
    WO.Erzaehler = Erzaehler;
    // Pennys in altes Geld: 920 → £3 16s 8d
    WO.geld = d => { const p = Math.floor(d / 240), s = Math.floor(d % 240 / 12), r = d % 12; return [p ? '£' + p : '', s ? s + 's' : '', r || !d ? r + 'd' : ''].filter(Boolean).join(' '); };
})();

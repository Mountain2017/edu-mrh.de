/*
 * Grenzen der Berechenbarkeit (Informatik 13, Lernbereich 3) – Basis und Laufzeit-Werkzeuge
 *
 * Basis (window.BB): h(), zahl(), zahlLog(), dauerLog(), diagramm(), KLASSEN (Wachstumsklassen)
 * Werkzeuge (je ein Element mit data-Attribut, Inhalt wird erzeugt):
 *   <div class="werk" data-zahlenraten></div>                 Zahlenraten 1 … N, Strategien im Vergleich (3.1)
 *   <div class="werk" data-wettlauf [data-zeilen="1,log,n,nlog,n2,exp"]></div>
 *                                                              Schritte und Zeit für n, „1000-mal schnellere Hardware“ (3.1, 3.2)
 *   <div class="werk" data-wachstum></div>                     Funktionsgraphen der Wachstumsklassen (3.2)
 *   <div class="werk" data-zaehler="a,b,c,d,e,f,g"></div>       Zähl-Labor: Code-Ausschnitte wirklich ausführen und zählen (3.2)
 *   <div class="werk" data-sortier [data-algos="bubble,insertion,selection,merge,quick"] [data-n="12"]></div>
 *                                                              Sortier-Bühne mit Vergleichs- und Tauschzähler (3.3)
 *   <div class="werk" data-messreihe [data-algos="…"]></div>    Vergleiche für n = 10 … 100: sortiert, umgekehrt, zufällig (3.3)
 *   <div class="werk" data-aufrufbaum></div>                   Aufrufbaum von fib(n), mit und ohne Merken (3.4)
 *   <div class="werk" data-hanoi></div>                         Türme von Hanoi zum Spielen, Zugzähler (3.4)
 * Weitere Werkzeuge: sicherheit.js (3.5, 3.6), grenzen.js (3.7, 3.8).
 * Keine Abhängigkeiten, keine Daten verlassen den Browser, nichts wird gespeichert.
 */
(function () {
    'use strict';

    // ======================================================================
    // Basis
    // ======================================================================
    function h(tag, attrs, kinder) {
        var e = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function (k) {
            if (k === 'text') e.textContent = attrs[k];
            else if (k === 'html') e.innerHTML = attrs[k];
            else if (k === 'cls') e.className = attrs[k];
            else e.setAttribute(k, attrs[k]);
        });
        (kinder || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
        return e;
    }
    var SVGNS = 'http://www.w3.org/2000/svg';
    function s(tag, attrs, text) {
        var e = document.createElementNS(SVGNS, tag);
        Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
        if (text !== undefined) e.textContent = text;
        return e;
    }
    var HOCH = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
    function hoch(z) { return String(z).split('').map(function (c) { return HOCH[c] || c; }).join(''); }
    // Ganze Zahl mit Tausenderpunkten (schmale Leerzeichen), Kommazahl mit Komma
    function zahl(x, stellen) {
        if (!isFinite(x)) return '∞';
        if (Math.abs(x) >= 1e15) return zahlLog(Math.log10(Math.abs(x)));
        var t = (stellen === undefined ? (Number.isInteger(x) ? x : Math.round(x * 100) / 100) : x.toFixed(stellen)).toString();
        var teile = t.split('.');
        teile[0] = teile[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        return teile.join(',');
    }
    // Zahl aus ihrem Zehnerlogarithmus: 3,4 · 10³⁸
    function zahlLog(l) {
        if (!isFinite(l)) return '∞';
        if (l < 15) return zahl(Math.round(Math.pow(10, l)));
        var e = Math.floor(l), m = Math.pow(10, l - e);
        if (m >= 9.95) { m = 1; e++; }
        if (e > 1e6) return '10' + hoch(zahl(Math.round(e)).replace(/ /g, ''));
        return (m.toFixed(1).replace('.', ',')) + ' · 10' + hoch(e);
    }
    // Dauer aus log10(Sekunden)
    var ALTER_UNIVERSUM = Math.log10(1.38e10 * 3.156e7);
    function dauerLog(l) {
        if (!isFinite(l)) return 'unendlich';
        if (l < -9) return 'weniger als 1 ns';
        var sek = Math.pow(10, l);
        function r(x, e) { return (x < 10 ? x.toFixed(1).replace('.', ',') : zahl(Math.round(x))) + ' ' + e; }
        if (sek < 1e-6) return r(sek * 1e9, 'ns');
        if (sek < 1e-3) return r(sek * 1e6, 'µs');
        if (sek < 1) return r(sek * 1e3, 'ms');
        if (sek < 60) return r(sek, 's');
        if (sek < 3600) return r(sek / 60, 'min');
        if (sek < 86400) return r(sek / 3600, 'h');
        if (sek < 3.156e7) return r(sek / 86400, 'Tage');
        var jl = l - Math.log10(3.156e7);
        var txt = jl < 6 ? r(Math.pow(10, jl), 'Jahre') : zahlLog(jl) + ' Jahre';
        if (l > ALTER_UNIVERSUM) txt += ' (länger, als das Universum alt ist)';
        return txt;
    }
    // log10 von n! (exakt bis 170, sonst Stirling)
    function log10Fak(n) {
        if (n < 2) return 0;
        if (n <= 170) { var l = 0; for (var i = 2; i <= n; i++) l += Math.log10(i); return l; }
        return (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN10;
    }
    function log2(x) { return Math.log(x) / Math.LN2; }

    // Wachstumsklassen: f(n) und log10 f(n) (für sehr große Werte)
    var KLASSEN = {
        '1':  { name: 'O(1)', text: 'konstant', farbe: '#64748b', f: function () { return 1; }, l: function () { return 0; } },
        log:  { name: 'O(log n)', text: 'logarithmisch', farbe: '#2563eb', f: function (n) { return n <= 1 ? 0 : log2(n); }, l: function (n) { return n <= 2 ? 0 : Math.log10(log2(n)); } },
        n:    { name: 'O(n)', text: 'linear', farbe: '#16a34a', f: function (n) { return n; }, l: function (n) { return Math.log10(n); } },
        nlog: { name: 'O(n · log n)', text: 'n log n', farbe: '#0891b2', f: function (n) { return n <= 1 ? 0 : n * log2(n); }, l: function (n) { return n <= 2 ? Math.log10(Math.max(n, 1)) : Math.log10(n * log2(n)); } },
        n2:   { name: 'O(n²)', text: 'quadratisch', farbe: '#ea580c', f: function (n) { return n * n; }, l: function (n) { return 2 * Math.log10(n); } },
        n3:   { name: 'O(n³)', text: 'kubisch', farbe: '#b45309', f: function (n) { return n * n * n; }, l: function (n) { return 3 * Math.log10(n); } },
        exp:  { name: 'O(2ⁿ)', text: 'exponentiell', farbe: '#dc2626', f: function (n) { return Math.pow(2, n); }, l: function (n) { return n * Math.log10(2); } },
        fak:  { name: 'O(n!)', text: 'Fakultät', farbe: '#7c3aed', f: function (n) { return Math.exp(log10Fak(Math.round(n)) * Math.LN10); }, l: function (n) { return log10Fak(Math.round(n)); } }
    };

    // Liniendiagramm in ein SVG: opt = { breite, hoehe, xMin, xMax, yMax, yLog, yLogMin, xTitel, yTitel, serien: [{farbe, punkte:[[x,y]], gestrichelt, name, punkteZeigen}] }
    function diagramm(svg, opt) {
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        var B = opt.breite || 640, H = opt.hoehe || 340, L = 64, R = 16, O = 14, U = 42;
        svg.setAttribute('viewBox', '0 0 ' + B + ' ' + H);
        var xMin = opt.xMin || 0, xMax = opt.xMax, yLog = !!opt.yLog;
        var yMin = yLog ? (opt.yLogMin === undefined ? 0 : opt.yLogMin) : 0;
        var yMax = yLog ? Math.max(1, Math.ceil(Math.log10(Math.max(opt.yMax, 10)))) : opt.yMax;
        function X(x) { return L + (x - xMin) / (xMax - xMin) * (B - L - R); }
        function Y(y) {
            var v = yLog ? (y <= 0 ? yMin : Math.log10(y)) : y;
            return O + (1 - (v - yMin) / (yMax - yMin)) * (H - O - U);
        }
        // Gitter und Beschriftung y
        var schritte = [];
        if (yLog) { var st = Math.max(1, Math.ceil((yMax - yMin) / 8)); for (var e = yMin; e <= yMax; e += st) schritte.push({ v: Math.pow(10, e), t: e === 0 ? '1' : e < 4 ? zahl(Math.pow(10, e)) : '10' + hoch(e) }); }
        else { var d = nett(yMax / 5); for (var y = 0; y <= yMax * 1.0001; y += d) schritte.push({ v: y, t: zahl(y) }); }
        schritte.forEach(function (g) {
            svg.appendChild(s('line', { x1: L, x2: B - R, y1: Y(g.v), y2: Y(g.v), 'class': 'gitter' }));
            svg.appendChild(s('text', { x: L - 6, y: Y(g.v) + 4, 'text-anchor': 'end' }, g.t));
        });
        var dx = nett((xMax - xMin) / 8);
        for (var x = Math.ceil(xMin / dx) * dx; x <= xMax + 1e-9; x += dx) {
            svg.appendChild(s('line', { x1: X(x), x2: X(x), y1: O, y2: H - U, 'class': 'gitter' }));
            svg.appendChild(s('text', { x: X(x), y: H - U + 16, 'text-anchor': 'middle' }, zahl(x)));
        }
        svg.appendChild(s('line', { x1: L, x2: B - R, y1: H - U, y2: H - U, 'class': 'achse' }));
        svg.appendChild(s('line', { x1: L, x2: L, y1: O, y2: H - U, 'class': 'achse' }));
        if (opt.xTitel) svg.appendChild(s('text', { x: (L + B - R) / 2, y: H - 6, 'text-anchor': 'middle', 'class': 'titel' }, opt.xTitel));
        if (opt.yTitel) svg.appendChild(s('text', { x: 14, y: O + (H - O - U) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (O + (H - O - U) / 2) + ')', 'class': 'titel' }, opt.yTitel));
        // Kurven (oberhalb des Bereichs abgeschnitten)
        var clipId = 'clip' + Math.random().toString(36).slice(2);
        var defs = s('defs'); var cp = s('clipPath', { id: clipId }); cp.appendChild(s('rect', { x: L, y: O - 2, width: B - L - R, height: H - O - U + 2 })); defs.appendChild(cp); svg.appendChild(defs);
        var g = s('g', { 'clip-path': 'url(#' + clipId + ')' });
        (opt.serien || []).forEach(function (se) {
            var pkte = se.punkte.filter(function (p) { return isFinite(p[1]); });
            if (!pkte.length) return;
            var dStr = pkte.map(function (p, i) { var yy = Math.max(-4000, Math.min(4000, Y(p[1]))); return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + yy.toFixed(1); }).join(' ');
            var pfad = s('path', { d: dStr, 'class': 'kurve', stroke: se.farbe });
            if (se.gestrichelt) pfad.setAttribute('stroke-dasharray', '6 4');
            g.appendChild(pfad);
            if (se.punkteZeigen) pkte.forEach(function (p) { g.appendChild(s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 3.5, fill: se.farbe })); });
        });
        svg.appendChild(g);
    }
    function nett(roh) {
        var e = Math.pow(10, Math.floor(Math.log10(roh))), m = roh / e;
        return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
    }
    function mischen(a) {
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
    }
    function knopf(text, fn, cls) { var b = h('button', { type: 'button', cls: 'knopf' + (cls ? ' ' + cls : ''), text: text }); if (fn) b.addEventListener('click', fn); return b; }
    function kennzahl(titel, cls) { var b = h('b', { text: '0' }); var k = h('div', { cls: 'kennzahl ' + (cls || '') }, [h('small', { text: titel }), b]); k.wert = b; return k; }

    window.BB = { h: h, s: s, zahl: zahl, zahlLog: zahlLog, dauerLog: dauerLog, hoch: hoch, log2: log2, log10Fak: log10Fak, KLASSEN: KLASSEN, diagramm: diagramm, mischen: mischen, knopf: knopf, kennzahl: kennzahl };

    // ======================================================================
    // 3.1 Zahlenraten
    // ======================================================================
    function zahlenraten(box) {
        var N = 1000, geheim, lo, hi, fragen, fertig;
        var wahl = h('select', { 'aria-label': 'Bereich' });
        [100, 1000, 1000000].forEach(function (n) { wahl.appendChild(h('option', { value: n, text: '1 bis ' + zahl(n) })); });
        wahl.value = '1000';
        var eingabe = h('input', { type: 'number', min: 1, 'aria-label': 'Dein Tipp', style: 'width:9rem' });
        var kFragen = kennzahl('Fragen', 'v'), kRest = kennzahl('noch möglich');
        var band = h('div', { cls: 'raten-band' }, [h('div', { cls: 'rest' })]);
        var verlauf = h('div', { cls: 'raten-verlauf', 'aria-live': 'polite' });
        var rueck = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var strat = h('div', { cls: 'rueck neutral' }); strat.hidden = true;
        box.appendChild(h('h4', { text: '🎯 Zahlenraten: Ich denke mir eine Zahl' }));
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['Bereich: ', wahl]), knopf('Neue Zahl', neu)]));
        box.appendChild(h('div', { cls: 'knopfzeile' }, [eingabe, knopf('Raten', raten, 'voll')]));
        box.appendChild(band);
        box.appendChild(h('div', { cls: 'zahlen-leiste' }, [kFragen, kRest]));
        box.appendChild(verlauf);
        box.appendChild(rueck);
        box.appendChild(h('p', { cls: 'mt-2' }, [h('strong', { text: 'Der Computer rät dieselbe Zahl: ' }), knopf('Durchprobieren 1, 2, 3, …', function () { computer('linear'); }), ' ', knopf('Immer die Mitte (Halbieren)', function () { computer('halb'); })]));
        box.appendChild(strat);
        eingabe.addEventListener('keydown', function (e) { if (e.key === 'Enter') raten(); });
        wahl.addEventListener('change', neu);
        function neu() {
            N = Number(wahl.value); geheim = 1 + Math.floor(Math.random() * N); lo = 1; hi = N; fragen = 0; fertig = false;
            eingabe.max = N; eingabe.value = ''; verlauf.textContent = ''; rueck.className = 'rueck'; rueck.textContent = ''; strat.hidden = true;
            zeige();
        }
        function zeige() {
            kFragen.wert.textContent = zahl(fragen);
            kRest.wert.textContent = zahl(hi - lo + 1);
            var r = band.firstChild; r.style.left = ((lo - 1) / N * 100) + '%'; r.style.width = Math.max(0.4, (hi - lo + 1) / N * 100) + '%';
        }
        function raten() {
            if (fertig) return;
            var t = Math.round(Number(eingabe.value));
            if (!t || t < 1 || t > N) { rueck.className = 'rueck neutral'; rueck.textContent = 'Gib eine ganze Zahl von 1 bis ' + zahl(N) + ' ein.'; return; }
            fragen++;
            var chip;
            if (t < geheim) { chip = h('span', { cls: 'k', text: zahl(t) + ' ↑' }); lo = Math.max(lo, t + 1); rueck.className = 'rueck neutral'; rueck.textContent = zahl(t) + ' ist zu klein.'; }
            else if (t > geheim) { chip = h('span', { cls: 'g', text: zahl(t) + ' ↓' }); hi = Math.min(hi, t - 1); rueck.className = 'rueck neutral'; rueck.textContent = zahl(t) + ' ist zu groß.'; }
            else {
                chip = h('span', { cls: 'r', text: zahl(t) + ' ✓' }); lo = hi = t; fertig = true;
                var opt = Math.ceil(log2(N + 1));
                rueck.className = 'rueck ok';
                rueck.textContent = 'Richtig! Du hast ' + fragen + ' Fragen gebraucht. Wer immer die Mitte des Restbereichs nimmt, braucht bei 1 bis ' + zahl(N) + ' nie mehr als ' + opt + ' Fragen.';
            }
            verlauf.appendChild(chip);
            eingabe.value = ''; eingabe.focus();
            zeige();
        }
        function computer(art) {
            var z = 0, a = 1, b = N;
            if (art === 'linear') z = geheim;
            else { while (true) { z++; var m = Math.floor((a + b) / 2); if (m === geheim) break; if (m < geheim) a = m + 1; else b = m - 1; } }
            strat.hidden = false;
            strat.innerHTML = '';
            strat.appendChild(document.createTextNode((art === 'linear' ? 'Durchprobieren' : 'Halbieren') + ' braucht für diese Zahl ' + zahl(z) + ' Fragen. '));
            strat.appendChild(h('span', { text: 'Im schlimmsten Fall bei 1 bis ' + zahl(N) + ': Durchprobieren ' + zahl(N) + ', Halbieren ' + Math.ceil(log2(N + 1)) + ' Fragen.' }));
        }
        neu();
    }

    // ======================================================================
    // 3.1/3.2 Algorithmen-Wettlauf
    // ======================================================================
    var WETT = {
        '1':  'Summe 1 + … + n mit der Gauß-Formel',
        log:  'Binäre Suche in sortierter Liste',
        n:    'Lineare Suche (alle durchgehen)',
        nlog: 'Schnell sortieren (Mergesort)',
        n2:   'Bubblesort, alle Paare vergleichen',
        n3:   'Drei geschachtelte Schleifen',
        exp:  'Alle Teilmengen ausprobieren',
        fak:  'Alle Reihenfolgen ausprobieren'
    };
    function wettlauf(box) {
        var zeilen = (box.getAttribute('data-zeilen') || '1,log,n,nlog,n2,exp').split(',').map(function (x) { return x.trim(); });
        var NS = [10, 20, 30, 40, 50, 60, 70, 80, 100, 1000, 10000, 100000, 1000000, 1000000000];
        var regler = h('input', { type: 'range', min: 0, max: NS.length - 1, value: 4, 'aria-label': 'Eingabegröße n' });
        var aus = h('output', {});
        var tempo = h('select', { 'aria-label': 'Rechenleistung' });
        [[9, 'Laptop: 10⁹ Schritte/s'], [12, '1000-mal schneller: 10¹² Schritte/s'], [18, 'Supercomputer: 10¹⁸ Schritte/s']].forEach(function (o) { tempo.appendChild(h('option', { value: o[0], text: o[1] })); });
        var tab = h('table', { cls: 'bb-tab' });
        var tab2 = h('table', { cls: 'bb-tab' });
        box.appendChild(h('h4', { text: '🏁 Wettlauf der Algorithmen' }));
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['Eingabegröße n = ', aus, regler]), h('label', {}, ['Rechner: ', tempo])]));
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        box.appendChild(h('p', { cls: 'mt-2' }, [h('strong', { text: 'Bringt schnellere Hardware etwas? ' }), 'Größtes n, das in einer Minute fertig wird:']));
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab2]));
        function zeichne() {
            var n = NS[regler.value], lt = Number(tempo.value);
            aus.textContent = zahl(n);
            tab.innerHTML = '';
            tab.appendChild(h('tr', {}, [h('th', { text: 'Algorithmus' }), h('th', { text: 'Klasse' }), h('th', { text: 'Schritte' }), h('th', { text: 'Zeit' })]));
            zeilen.forEach(function (k) {
                var K = KLASSEN[k], l = K.l(n), zeit = l - lt;
                var tr = h('tr', { cls: zeit > Math.log10(3.156e7) ? 'rot' : zeit > 0 ? 'hell' : '' }, [
                    h('td', {}, [h('span', { cls: 'fk', style: 'background:' + K.farbe }), WETT[k]]),
                    h('td', { cls: 'klasse', text: K.name }),
                    h('td', { cls: 'mono', text: k === '1' ? '1' : zahlLog(l) }),
                    h('td', { text: dauerLog(zeit) })]);
                tab.appendChild(tr);
            });
            tab2.innerHTML = '';
            tab2.appendChild(h('tr', {}, [h('th', { text: 'Klasse' }), h('th', { text: 'mit 10⁹ Schritten/s' }), h('th', { text: 'mit 10¹² Schritten/s' }), h('th', { text: 'Gewinn durch 1000-fache Leistung' })]));
            zeilen.forEach(function (k) {
                if (k === '1') return;
                var a = maxN(k, 9 + Math.log10(60)), b = maxN(k, 12 + Math.log10(60));
                if (k === 'log') { tab2.appendChild(h('tr', {}, [h('td', {}, [h('span', { cls: 'fk', style: 'background:' + KLASSEN.log.farbe }), KLASSEN.log.name]), h('td', { text: 'praktisch beliebig groß' }), h('td', { text: 'praktisch beliebig groß' }), h('td', { text: 'schon vorher kein Problem' })])); return; }
                var q = b / a, gewinn = k === 'exp' || k === 'fak' ? '+ ' + zahl(b - a) : '× ' + (q >= 100 ? zahl(Math.round(q)) : zahl(q, 1));
                tab2.appendChild(h('tr', {}, [h('td', {}, [h('span', { cls: 'fk', style: 'background:' + KLASSEN[k].farbe }), KLASSEN[k].name]), h('td', { cls: 'mono', text: grossN(a) }), h('td', { cls: 'mono', text: grossN(b) }), h('td', { text: gewinn })]));
            });
        }
        function grossN(n) { return n >= 1e15 ? zahlLog(Math.log10(n)) : zahl(n); }
        // größtes ganzes n mit log10 f(n) ≤ grenze (Bisektion über log10 n)
        function maxN(k, grenze) {
            var K = KLASSEN[k];
            if (k === 'log') return Math.pow(2, Math.pow(10, grenze)) > 1e300 ? Infinity : Math.floor(Math.pow(2, Math.pow(10, grenze)));
            var a = 1, b = 1;
            while (K.l(b) <= grenze && b < 1e300) b *= 2;
            for (var i = 0; i < 200 && b - a > 1; i++) { var m = Math.floor((a + b) / 2); if (K.l(m) <= grenze) a = m; else b = m; }
            return a;
        }
        regler.addEventListener('input', zeichne);
        tempo.addEventListener('change', zeichne);
        zeichne();
    }

    // ======================================================================
    // 3.2 Wachstum zeichnen
    // ======================================================================
    function wachstum(box) {
        var an = { '1': false, log: true, n: true, nlog: true, n2: true, n3: false, exp: true, fak: false };
        var svg = s('svg', { 'class': 'diagramm', role: 'img', 'aria-label': 'Graphen der Wachstumsklassen' });
        var legende = h('div', { cls: 'legende' });
        Object.keys(KLASSEN).forEach(function (k) {
            var cb = h('input', { type: 'checkbox' }); cb.checked = an[k];
            cb.addEventListener('change', function () { an[k] = cb.checked; zeichne(); });
            legende.appendChild(h('label', {}, [cb, h('span', { cls: 'fk', style: 'background:' + KLASSEN[k].farbe }), KLASSEN[k].name.replace(/^O\(|\)$/g, '')]));
        });
        var nReg = h('input', { type: 'range', min: 5, max: 100, step: 5, value: 20, 'aria-label': 'n bis' });
        var nAus = h('output', {});
        var logCb = h('input', { type: 'checkbox' });
        var ablesen = h('input', { type: 'number', min: 1, max: 1000, value: 10, style: 'width:5.5rem', 'aria-label': 'Ablesen bei n' });
        var tab = h('table', { cls: 'bb-tab' });
        box.appendChild(h('h4', { text: '📈 Wie schnell wächst was?' }));
        box.appendChild(legende);
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['n von 1 bis ', nAus, nReg]), h('label', {}, [logCb, 'y-Achse logarithmisch (1, 10, 100, …)'])]));
        box.appendChild(svg);
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['Werte ablesen bei n = ', ablesen])]));
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        function zeichne() {
            var nMax = Number(nReg.value); nAus.textContent = nMax;
            var keys = Object.keys(KLASSEN).filter(function (k) { return an[k]; });
            var poly = keys.filter(function (k) { return k !== 'exp' && k !== 'fak'; });
            var yMax;
            if (logCb.checked) yMax = Math.pow(10, Math.min(300, Math.max.apply(null, keys.map(function (k) { return KLASSEN[k].l(nMax); }).concat([1]))));
            else yMax = Math.max.apply(null, (poly.length ? poly : keys).map(function (k) { return KLASSEN[k].f(nMax); }).concat([10])) * 1.05;
            var serien = keys.map(function (k) {
                var pk = [];
                if (k === 'fak') for (var i = 1; i <= nMax; i++) pk.push([i, Math.min(KLASSEN.fak.f(i), 1e300)]);
                else for (var j = 0; j <= 200; j++) { var x = 1 + (nMax - 1) * j / 200; pk.push([x, Math.min(KLASSEN[k].f(x), 1e300)]); }
                return { farbe: KLASSEN[k].farbe, punkte: pk };
            });
            diagramm(svg, { xMin: 0, xMax: nMax, yMax: yMax, yLog: logCb.checked, xTitel: 'Eingabegröße n', yTitel: 'Schritte', serien: serien });
            var n = Math.max(1, Math.round(Number(ablesen.value) || 1));
            tab.innerHTML = '';
            tab.appendChild(h('tr', {}, keys.map(function (k) { return h('th', {}, [h('span', { cls: 'fk', style: 'background:' + KLASSEN[k].farbe }), KLASSEN[k].name]); })));
            tab.appendChild(h('tr', {}, keys.map(function (k) { var l = KLASSEN[k].l(n); return h('td', { cls: 'mono', text: k === 'log' || k === 'nlog' ? zahl(KLASSEN[k].f(n), 1) : zahlLog(l) }); })));
        }
        [nReg, logCb, ablesen].forEach(function (e) { e.addEventListener('input', zeichne); });
        zeichne();
    }

    // ======================================================================
    // 3.2 Zähl-Labor
    // ======================================================================
    // code: Zeilen; hl: Index der Zeile mit der zeitkritischen Anweisung (oder Liste)
    var SNIPPETS = {
        a: { titel: 'A: Summe', klasse: 'n', max: 5e7,
             code: ['int summe = 0;', 'for (int i = 0; i < n; i++) {', '   summe = summe + i;', '}'], hl: [2],
             zaehle: function (n) { var z = 0; for (var i = 0; i < n; i++) z++; return z; } },
        b: { titel: 'B: Alle Paare', klasse: 'n2', max: 5e7,
             code: ['int paare = 0;', 'for (int i = 0; i < n; i++) {', '   for (int j = 0; j < n; j++) {', '      paare = paare + 1;', '   }', '}'], hl: [3],
             zaehle: function (n) { var z = 0; for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) z++; return z; } },
        c: { titel: 'C: Doppelte suchen', klasse: 'n2', max: 5e7,
             code: ['boolean doppelt = false;', 'for (int i = 0; i < n; i++) {', '   for (int j = i + 1; j < n; j++) {', '      if (namen[i].equals(namen[j])) {', '         doppelt = true;', '      }', '   }', '}'], hl: [3],
             zaehle: function (n) { var z = 0; for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) z++; return z; } },
        d: { titel: 'D: Halbieren', klasse: 'log', max: 1e15,
             code: ['int schritte = 0;', 'while (n > 1) {', '   n = n / 2;', '   schritte++;', '}'], hl: [2],
             zaehle: function (n) { var z = 0; while (n > 1) { n = Math.floor(n / 2); z++; } return z; } },
        e: { titel: 'E: Nacheinander', klasse: 'n', max: 5e7,
             code: ['for (int i = 0; i < n; i++) {', '   min = Math.min(min, z[i]);', '}', 'for (int i = 0; i < n; i++) {', '   max = Math.max(max, z[i]);', '}'], hl: [1, 4],
             zaehle: function (n) { var z = 0; for (var i = 0; i < n; i++) z++; for (var j = 0; j < n; j++) z++; return z; } },
        f: { titel: 'F: Alle Auswahlen', klasse: 'exp', max: 5e7,
             code: ['// jede Teilmenge von n Dingen einmal prüfen', 'for (int m = 0; m < Math.pow(2, n); m++) {', '   pruefeAuswahl(m);', '}'], hl: [2],
             zaehle: function (n) { var z = 0, g = Math.pow(2, n); for (var m = 0; m < g; m++) z++; return z; } },
        g: { titel: 'G: Gauß', klasse: '1', max: 1e15,
             code: ['int summe = n * (n + 1) / 2;'], hl: [0],
             zaehle: function () { return 1; } }
    };
    var VORAUS = { a: function (n) { return n; }, b: function (n) { return n * n; }, c: function (n) { return n * (n - 1) / 2; }, d: function (n) { return Math.floor(log2(Math.max(1, n)) + 1e-9); }, e: function (n) { return 2 * n; }, f: function (n) { return Math.pow(2, n); }, g: function () { return 1; } };
    function zaehler(box) {
        var ids = (box.getAttribute('data-zaehler') || 'a,b,c,d,e,f,g').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return SNIPPETS[x]; });
        var aktiv = ids[0];
        var reiter = h('div', { cls: 'zl-reiter', role: 'tablist' });
        var pre = h('pre', { cls: 'jv' });
        var nIn = h('input', { type: 'number', min: 1, value: 10, style: 'width:7rem', 'aria-label': 'n' });
        var tab = h('table', { cls: 'bb-tab' });
        var klasseWahl = h('select', { 'aria-label': 'Wachstumsklasse' }, [h('option', { value: '', text: '– Klasse wählen –' })]);
        ['1', 'log', 'n', 'n2', 'exp'].forEach(function (k) { klasseWahl.appendChild(h('option', { value: k, text: KLASSEN[k].name })); });
        var rueck = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var verdopple = h('div', { cls: 'knopfzeile' });
        var zeilen = {};
        box.appendChild(h('h4', { text: '🧮 Zähl-Labor: Wie oft wird die markierte Zeile ausgeführt?' }));
        box.appendChild(reiter);
        var rechts = h('div', {}, [
            h('div', { cls: 'knopfzeile' }, [h('label', {}, ['n = ', nIn]), knopf('Ausführen und zählen', zaehlen, 'voll')]),
            h('div', { cls: 'knopfzeile' }, [h('small', { text: 'Verdoppeln: ' }), verdopple]),
            h('div', { cls: 'tab-scroll' }, [tab]),
            h('div', { cls: 'knopfzeile' }, [klasseWahl, knopf('Prüfen', pruefen)]), rueck]);
        box.appendChild(h('div', { cls: 'zl-raster' }, [h('div', {}, [pre, h('p', { cls: 'material', text: 'Gelb markiert: die zeitkritische Anweisung, die gezählt wird.' })]), rechts]));
        ids.forEach(function (id) {
            var b = h('button', { type: 'button', role: 'tab', text: SNIPPETS[id].titel });
            b.addEventListener('click', function () { aktiv = id; zeige(); });
            reiter.appendChild(b);
        });
        [1, 2, 4, 8, 16, 32].forEach(function (f) {
            var b = h('button', { type: 'button', cls: 'mini', text: '×' + f });
            b.addEventListener('click', function () { nIn.value = Math.round(basisN() * f); zaehlen(); });
            verdopple.appendChild(b);
        });
        function basisN() { return aktiv === 'f' ? 4 : aktiv === 'd' ? 1000 : 10; }
        function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
        function zeige() {
            Array.prototype.forEach.call(reiter.children, function (b, i) { b.classList.toggle('aktiv', ids[i] === aktiv); b.setAttribute('aria-selected', ids[i] === aktiv); });
            var S = SNIPPETS[aktiv];
            pre.innerHTML = S.code.map(function (z, i) {
                var t = esc(z).replace(/\b(int|for|while|if|boolean|true|false)\b/g, '<span class="k">$1</span>').replace(/(\/\/.*)$/, '<span class="c">$1</span>');
                return S.hl.indexOf(i) >= 0 ? '<span class="hl">' + t + '</span>' : t;
            }).join('\n');
            nIn.value = basisN();
            klasseWahl.value = ''; rueck.className = 'rueck'; rueck.textContent = '';
            if (!zeilen[aktiv]) zeilen[aktiv] = [];
            tabelle();
        }
        function zaehlen() {
            var n = Math.max(1, Math.round(Number(nIn.value) || 1));
            var S = SNIPPETS[aktiv];
            if (VORAUS[aktiv](n) > S.max) { rueck.className = 'rueck neutral'; rueck.textContent = 'Für n = ' + zahl(n) + ' wären das ' + zahlLog(Math.log10(VORAUS[aktiv](n))) + ' Ausführungen. Das zählt der Browser nicht mehr ab: Schätze mit dem Muster aus der Tabelle!'; return; }
            var t0 = performance.now(), z = S.zaehle(n), dt = performance.now() - t0;
            var liste = zeilen[aktiv];
            liste = liste.filter(function (r) { return r.n !== n; });
            liste.push({ n: n, z: z, ms: dt });
            liste.sort(function (a, b) { return a.n - b.n; });
            zeilen[aktiv] = liste.slice(-8);
            tabelle();
        }
        function tabelle() {
            var liste = zeilen[aktiv] || [];
            tab.innerHTML = '';
            tab.appendChild(h('tr', {}, [h('th', { text: 'n' }), h('th', { text: 'Anzahl' }), h('th', { text: 'Faktor zur Zeile davor' })]));
            liste.forEach(function (r, i) {
                var f = i ? (liste[i - 1].z ? zahl(r.z / liste[i - 1].z, 2) : '–') : '';
                var nf = i ? ' (n ×' + zahl(r.n / liste[i - 1].n, 2) + ')' : '';
                tab.appendChild(h('tr', {}, [h('td', { cls: 'mono', text: zahl(r.n) }), h('td', { cls: 'mono', text: zahl(r.z) }), h('td', { text: f ? '×' + f + nf : '' })]));
            });
            if (!liste.length) tab.appendChild(h('tr', {}, [h('td', { colspan: 3, text: 'Noch nichts gezählt. Tipp: n verdoppeln und den Faktor beobachten.' })]));
        }
        function pruefen() {
            var k = klasseWahl.value;
            if (!k) return;
            var S = SNIPPETS[aktiv], ok = k === S.klasse;
            rueck.className = 'rueck ' + (ok ? 'ok' : 'nein');
            var erkl = { a: 'n Durchläufe, je eine Ausführung: T(n) = n.', b: 'Für jedes der n i läuft j n-mal: T(n) = n · n = n².', c: 'j beginnt bei i + 1: (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 = ½n² − ½n. Konstanten und kleinere Terme fallen weg: O(n²). Doppelt so viele Namen: etwa 4-mal so viele Vergleiche.', d: 'n wird bei jedem Durchlauf halbiert: Nach k Schritten ist n auf n/2ᵏ geschrumpft, also k ≈ log₂ n. Verdoppeln von n kostet nur einen Schritt mehr.', e: 'Zwei Schleifen nacheinander: n + n = 2n. Der Faktor 2 fällt weg: O(n). Nacheinander wird addiert, geschachtelt multipliziert.', f: 'Jedes Ding ist dabei oder nicht: 2 · 2 · … · 2 = 2ⁿ Auswahlen. Ein Ding mehr verdoppelt die Arbeit.', g: 'Eine Rechnung, egal wie groß n ist: O(1).' }[aktiv];
            rueck.textContent = (ok ? '✓ Richtig. ' : '✗ Nicht ganz. Schau auf die Faktoren beim Verdoppeln. ') + (ok ? erkl : '');
        }
        zeige();
    }

    // ======================================================================
    // 3.3 Sortieren: Algorithmen als Generatoren
    //   Ereignisse: { v: [i, j] } Vergleich, { t: [i, j] } Tausch, { s: i } Schreiben, { p: i } Pivot, { ok: [i…] } endgültig
    // ======================================================================
    var ALGOS = {
        bubble: { name: 'Bubblesort (wie Klasse 10)', fn: function* (a) {
            var fertig = false, n = a.length;
            while (!fertig) {
                fertig = true;
                for (var i = 0; i < n - 1; i++) {
                    yield { v: [i, i + 1] };
                    if (a[i] > a[i + 1]) { var t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; fertig = false; yield { t: [i, i + 1] }; }
                }
            }
        } },
        insertion: { name: 'Sortieren durch Einfügen (Insertionsort)', fn: function* (a) {
            for (var i = 1; i < a.length; i++) {
                var j = i;
                while (j > 0) {
                    yield { v: [j - 1, j] };
                    if (a[j - 1] > a[j]) { var t = a[j]; a[j] = a[j - 1]; a[j - 1] = t; yield { t: [j - 1, j] }; j--; }
                    else break;
                }
            }
        } },
        selection: { name: 'Sortieren durch Auswählen (Selectionsort)', fn: function* (a) {
            var n = a.length;
            for (var i = 0; i < n - 1; i++) {
                var m = i;
                for (var j = i + 1; j < n; j++) { yield { v: [m, j] }; if (a[j] < a[m]) m = j; }
                if (m !== i) { var t = a[i]; a[i] = a[m]; a[m] = t; yield { t: [i, m] }; }
                yield { ok: [i] };
            }
        } },
        merge: { name: 'Mergesort (teile und herrsche)', fn: function* (a) {
            function* ms(lo, hi) {
                if (hi - lo < 1) return;
                var mid = Math.floor((lo + hi) / 2);
                yield* ms(lo, mid); yield* ms(mid + 1, hi);
                var hilf = a.slice(lo, hi + 1), i = 0, j = mid + 1 - lo, k = lo, ende = hi - lo;
                while (i <= mid - lo && j <= ende) {
                    yield { v: [lo + i, lo + j] };
                    if (hilf[i] <= hilf[j]) a[k++] = hilf[i++]; else a[k++] = hilf[j++];
                    yield { s: k - 1 };
                }
                while (i <= mid - lo) { a[k++] = hilf[i++]; yield { s: k - 1 }; }
                while (j <= ende) { a[k++] = hilf[j++]; yield { s: k - 1 }; }
            }
            yield* ms(0, a.length - 1);
        } },
        quick: { name: 'Quicksort (Pivot = letztes Element)', fn: function* (a) {
            function* qs(lo, hi) {
                if (lo >= hi) { if (lo === hi) yield { ok: [lo] }; return; }
                var p = a[hi], i = lo;
                yield { p: hi };
                for (var j = lo; j < hi; j++) {
                    yield { v: [j, hi] };
                    if (a[j] < p) { if (i !== j) { var t = a[i]; a[i] = a[j]; a[j] = t; yield { t: [i, j] }; } i++; }
                }
                if (i !== hi) { var u = a[i]; a[i] = a[hi]; a[hi] = u; yield { t: [i, hi] }; }
                yield { ok: [i] };
                yield* qs(lo, i - 1); yield* qs(i + 1, hi);
            }
            yield* qs(0, a.length - 1);
        } }
    };
    function daten(art, n) {
        var a = []; for (var i = 1; i <= n; i++) a.push(i);
        if (art === 'zufall') mischen(a);
        else if (art === 'umgekehrt') a.reverse();
        else if (art === 'fast') { for (var k = 0; k < Math.max(1, Math.round(n / 10)); k++) { var x = Math.floor(Math.random() * (n - 1)); var t = a[x]; a[x] = a[x + 1]; a[x + 1] = t; } }
        return a;
    }
    function zaehleSort(algo, a) {
        var g = ALGOS[algo].fn(a.slice()), v = 0, t = 0, e;
        while (!(e = g.next()).done) { if (e.value.v) v++; else if (e.value.t || e.value.s !== undefined) t++; }
        return { v: v, t: t };
    }
    window.BB.ALGOS = ALGOS; window.BB.zaehleSort = zaehleSort; window.BB.daten = daten;

    function sortier(box) {
        var algos = (box.getAttribute('data-algos') || 'bubble,insertion,selection,merge,quick').split(',').map(function (x) { return x.trim(); });
        var algoWahl = h('select', { 'aria-label': 'Algorithmus' });
        algos.forEach(function (k) { algoWahl.appendChild(h('option', { value: k, text: ALGOS[k].name })); });
        var datWahl = h('select', { 'aria-label': 'Ausgangsdaten' });
        [['zufall', 'zufällig'], ['sortiert', 'schon sortiert'], ['umgekehrt', 'umgekehrt sortiert'], ['fast', 'fast sortiert']].forEach(function (o) { datWahl.appendChild(h('option', { value: o[0], text: o[1] })); });
        var nIn = h('input', { type: 'number', min: 3, max: 80, value: box.getAttribute('data-n') || 12, style: 'width:4.5rem', 'aria-label': 'Anzahl n' });
        var tempo = h('input', { type: 'range', min: 1, max: 60, value: 8, 'aria-label': 'Tempo' });
        var buehne = h('div', { cls: 'sb-buehne', 'aria-hidden': 'true' });
        var kV = kennzahl('Vergleiche', 'v'), kT = kennzahl('Vertauschungen', 't');
        var meldung = h('div', { cls: 'sb-meldung', 'aria-live': 'polite' });
        var bSchritt = knopf('▶| Schritt', schritt), bPlay = knopf('▶ Abspielen', play), bFertig = knopf('⏭ Sofort fertig', fertig);
        box.appendChild(h('h4', { text: '📊 Sortier-Bühne' }));
        box.appendChild(h('div', { cls: 'sb-zeile' }, [h('label', {}, ['Verfahren ', algoWahl])]));
        box.appendChild(h('div', { cls: 'sb-zeile' }, [h('label', {}, ['Daten ', datWahl]), h('label', {}, ['n = ', nIn]), knopf('Neu', neu)]));
        box.appendChild(buehne);
        box.appendChild(h('div', { cls: 'sb-zeile' }, [bSchritt, bPlay, bFertig, h('label', {}, ['Tempo ', tempo])]));
        box.appendChild(h('div', { cls: 'zahlen-leiste' }, [kV, kT]));
        box.appendChild(meldung);
        var a, gen, v, t, timer = null, fertigListe, ende;
        function neu() {
            stopp();
            var n = Math.max(3, Math.min(80, Math.round(Number(nIn.value) || 12))); nIn.value = n;
            a = daten(datWahl.value, n); gen = ALGOS[algoWahl.value].fn(a); v = 0; t = 0; fertigListe = {}; ende = false;
            kT.firstChild.textContent = algoWahl.value === 'merge' ? 'Schreibzugriffe' : 'Vertauschungen';
            meldung.textContent = 'Bereit: ' + ALGOS[algoWahl.value].name + ', n = ' + n + '.';
            male({});
        }
        function male(ev) {
            var n = a.length, max = n;
            if (buehne.children.length !== n) { buehne.textContent = ''; for (var i = 0; i < n; i++) buehne.appendChild(h('div', { cls: 'sb-balken' }, [h('span')])); }
            for (var j = 0; j < n; j++) {
                var b = buehne.children[j];
                b.style.height = (8 + a[j] / max * 92) + '%';
                b.firstChild.textContent = n <= 24 ? a[j] : '';
                var c = 'sb-balken';
                if (ende || fertigListe[j]) c += ' fertig';
                if (ev.v && ev.v.indexOf(j) >= 0) c += ' v';
                if (ev.t && ev.t.indexOf(j) >= 0) c += ' t';
                if (ev.s === j) c += ' t';
                if (ev.p === j) c += ' pivot';
                b.className = c;
            }
            kV.wert.textContent = zahl(v); kT.wert.textContent = zahl(t);
        }
        function schritt() {
            if (ende) return false;
            var e = gen.next();
            if (e.done) { ende = true; male({}); meldung.textContent = '✓ Sortiert mit ' + zahl(v) + ' Vergleichen und ' + zahl(t) + (algoWahl.value === 'merge' ? ' Schreibzugriffen.' : ' Vertauschungen.'); stopp(); return false; }
            var ev = e.value;
            if (ev.v) { v++; meldung.textContent = 'Vergleiche ' + a[ev.v[0]] + ' und ' + a[ev.v[1]] + '.'; }
            if (ev.t) { t++; meldung.textContent = 'Tausche ' + a[ev.t[1]] + ' und ' + a[ev.t[0]] + '.'; }
            if (ev.s !== undefined) { t++; meldung.textContent = 'Schreibe ' + a[ev.s] + ' an Stelle ' + ev.s + '.'; }
            if (ev.p !== undefined) meldung.textContent = 'Pivot: ' + a[ev.p] + '. Kleinere nach links, größere nach rechts.';
            if (ev.ok) ev.ok.forEach(function (i) { fertigListe[i] = true; });
            male(ev);
            return true;
        }
        function play() {
            if (timer) { stopp(); return; }
            if (ende) neu();
            bPlay.textContent = '⏸ Pause';
            (function tick() { if (schritt()) timer = setTimeout(tick, 1000 / Number(tempo.value)); })();
        }
        function stopp() { if (timer) clearTimeout(timer); timer = null; bPlay.textContent = '▶ Abspielen'; }
        function fertig() { stopp(); var z = 0; while (schritt() && z++ < 1e6) { /* weiter */ } }
        [algoWahl, datWahl].forEach(function (e) { e.addEventListener('change', neu); });
        nIn.addEventListener('change', neu);
        neu();
    }

    function messreihe(box) {
        var algos = (box.getAttribute('data-algos') || 'bubble,insertion,selection,merge,quick').split(',').map(function (x) { return x.trim(); });
        var algoWahl = h('select', { 'aria-label': 'Algorithmus' });
        algos.forEach(function (k) { algoWahl.appendChild(h('option', { value: k, text: ALGOS[k].name })); });
        var refWahl = h('select', { 'aria-label': 'Vergleichskurve' }, [h('option', { value: '', text: 'keine' }), h('option', { value: 'n2', text: 'n²/2' }), h('option', { value: 'n2v', text: 'n²/4' }), h('option', { value: 'nn', text: 'n · (n − 1)' }), h('option', { value: 'nlog', text: 'n · log₂ n' }), h('option', { value: 'n', text: 'n' })]);
        var svg = s('svg', { 'class': 'diagramm', role: 'img', 'aria-label': 'Messreihe Vergleiche' });
        var tab = h('table', { cls: 'bb-tab' });
        box.appendChild(h('h4', { text: '📏 Messreihe: Vergleiche zählen für n = 10 bis 100' }));
        box.appendChild(h('div', { cls: 'sb-zeile' }, [h('label', {}, ['Verfahren ', algoWahl]), h('label', {}, ['Vergleichskurve ', refWahl]), knopf('Messen', messen, 'voll')]));
        box.appendChild(h('div', { cls: 'legende' }, [h('span', {}, [h('span', { cls: 'fk', style: 'background:#16a34a' }), 'schon sortiert']), h('span', {}, [h('span', { cls: 'fk', style: 'background:#2563eb' }), 'zufällig (Mittel aus 30 Läufen)']), h('span', {}, [h('span', { cls: 'fk', style: 'background:#dc2626' }), 'umgekehrt sortiert'])]));
        box.appendChild(svg);
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        var REF = { n2: function (n) { return n * n / 2; }, n2v: function (n) { return n * n / 4; }, nn: function (n) { return n * (n - 1); }, nlog: function (n) { return n * log2(n); }, n: function (n) { return n; } };
        function messen() {
            var algo = algoWahl.value, ns = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], erg = [];
            ns.forEach(function (n) {
                var sum = 0; for (var r = 0; r < 30; r++) sum += zaehleSort(algo, daten('zufall', n)).v;
                erg.push({ n: n, s: zaehleSort(algo, daten('sortiert', n)).v, z: sum / 30, u: zaehleSort(algo, daten('umgekehrt', n)).v });
            });
            var yMax = Math.max.apply(null, erg.map(function (e) { return Math.max(e.s, e.z, e.u); })) * 1.08;
            var serien = [
                { farbe: '#16a34a', punkte: erg.map(function (e) { return [e.n, e.s]; }), punkteZeigen: true },
                { farbe: '#2563eb', punkte: erg.map(function (e) { return [e.n, e.z]; }), punkteZeigen: true },
                { farbe: '#dc2626', punkte: erg.map(function (e) { return [e.n, e.u]; }), punkteZeigen: true }];
            if (refWahl.value) { var pk = []; for (var x = 1; x <= 100; x++) pk.push([x, REF[refWahl.value](x)]); serien.push({ farbe: '#0f172a', punkte: pk, gestrichelt: true }); }
            diagramm(svg, { xMin: 0, xMax: 100, yMax: yMax, xTitel: 'n (Anzahl der Zahlen)', yTitel: 'Vergleiche', serien: serien });
            tab.innerHTML = '';
            tab.appendChild(h('tr', {}, [h('th', { text: 'n' })].concat(ns.map(function (n) { return h('th', { text: n }); }))));
            [['sortiert', 's'], ['zufällig (Mittel)', 'z'], ['umgekehrt', 'u']].forEach(function (z) {
                tab.appendChild(h('tr', {}, [h('td', { text: z[0] })].concat(erg.map(function (e) { return h('td', { cls: 'mono', text: zahl(Math.round(e[z[1]])) }); }))));
            });
        }
        algoWahl.addEventListener('change', messen);
        refWahl.addEventListener('change', messen);
        messen();
    }

    // ======================================================================
    // 3.4 Aufrufbaum von fib(n)
    // ======================================================================
    function aufrufbaum(box) {
        var nWahl = h('select', { 'aria-label': 'n' });
        for (var i = 1; i <= 7; i++) nWahl.appendChild(h('option', { value: i, text: 'fib(' + i + ')' }));
        nWahl.value = '5';
        var memoCb = h('input', { type: 'checkbox' });
        var wrap = h('div', { cls: 'baum-wrap' });
        var kA = kennzahl('Aufrufe', 'v'), kE = kennzahl('Ergebnis');
        var info = h('div', { cls: 'sb-meldung', 'aria-live': 'polite', text: 'Klicke auf einen Aufruf: Alle gleichen Aufrufe werden markiert.' });
        var tab = h('table', { cls: 'bb-tab' });
        box.appendChild(h('h4', { text: '🌳 Aufrufbaum von fib(n)' }));
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['Aufruf: ', nWahl]), h('label', {}, [memoCb, 'Ergebnisse merken (Memoisierung)'])]));
        box.appendChild(wrap);
        box.appendChild(h('div', { cls: 'zahlen-leiste' }, [kA, kE]));
        box.appendChild(info);
        box.appendChild(h('p', { cls: 'mt-2' }, [h('strong', { text: 'Hochgerechnet ' }), '(10⁹ Aufrufe pro Sekunde):']));
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        var markiert = null;
        function zeichne() {
            var n = Number(nWahl.value), memo = memoCb.checked, gemerkt = {}, aufrufe = 0, blattX = 0, knoten = [];
            function bau(k, tiefe) {
                aufrufe++;
                var kn = { k: k, tiefe: tiefe, kinder: [], memo: false };
                if (memo && gemerkt[k] !== undefined) { kn.memo = true; kn.wert = gemerkt[k]; }
                else if (k < 2) kn.wert = k;
                else { var a = bau(k - 1, tiefe + 1), b = bau(k - 2, tiefe + 1); kn.kinder = [a, b]; kn.wert = a.wert + b.wert; }
                if (memo) gemerkt[k] = kn.wert;
                knoten.push(kn);
                return kn;
            }
            var wurzel = bau(n, 0);
            (function lage(kn) {
                if (!kn.kinder.length) { kn.x = blattX++; return; }
                kn.kinder.forEach(lage);
                kn.x = (kn.kinder[0].x + kn.kinder[kn.kinder.length - 1].x) / 2;
            })(wurzel);
            var tiefeMax = Math.max.apply(null, knoten.map(function (k) { return k.tiefe; }));
            var DX = 48, DY = 52, B = Math.max(blattX * DX + 20, 200), H = (tiefeMax + 1) * DY + 10;
            var svg = s('svg', { 'class': 'baum-svg', width: B, height: H, viewBox: '0 0 ' + B + ' ' + H, role: 'img', 'aria-label': 'Aufrufbaum von fib(' + n + ') mit ' + aufrufe + ' Aufrufen' });
            function px(kn) { return 10 + DX / 2 + kn.x * DX; }
            function py(kn) { return 18 + kn.tiefe * DY; }
            knoten.forEach(function (kn) { kn.kinder.forEach(function (c) { svg.appendChild(s('line', { x1: px(kn), y1: py(kn), x2: px(c), y2: py(c), 'class': 'kante' })); }); });
            knoten.forEach(function (kn) {
                var g = s('g', { 'class': 'knoten' + (kn.memo ? ' memo' : '') + (markiert === kn.k && !kn.memo ? ' gleich' : ''), tabindex: 0 });
                g.appendChild(s('rect', { x: px(kn) - 21, y: py(kn) - 12, width: 42, height: 24, rx: 6 }));
                g.appendChild(s('text', { x: px(kn), y: py(kn) + 4, 'text-anchor': 'middle' }, 'f(' + kn.k + ')'));
                g.addEventListener('click', function () { markiert = markiert === kn.k ? null : kn.k; zeichne(); });
                svg.appendChild(g);
            });
            wrap.textContent = ''; wrap.appendChild(svg);
            kA.wert.textContent = aufrufe; kE.wert.textContent = wurzel.wert;
            if (markiert !== null) {
                var anz = knoten.filter(function (k) { return k.k === markiert && !k.memo; }).length;
                info.textContent = 'fib(' + markiert + ') wird ' + anz + '-mal ' + (memo ? 'berechnet (sonst nur nachgeschlagen).' : 'berechnet – jedes Mal von vorn.');
            } else info.textContent = memo ? 'Grau gestrichelt: Ergebnis wird nur nachgeschlagen, kein neuer Teilbaum.' : 'Klicke auf einen Aufruf: Alle gleichen Aufrufe werden markiert.';
        }
        function tabelle() {
            tab.innerHTML = '';
            tab.appendChild(h('tr', {}, [h('th', { text: 'n' }), h('th', { text: 'Aufrufe ohne Merken' }), h('th', { text: 'Zeit' }), h('th', { text: 'mit Merken' })]));
            var F = [0, 1]; for (var i = 2; i <= 102; i++) F.push(F[i - 1] + F[i - 2]);
            [10, 20, 30, 40, 50, 60, 80, 100].forEach(function (n) {
                var A = 2 * F[n + 1] - 1;
                tab.appendChild(h('tr', { cls: A > 3e10 ? 'rot' : '' }, [h('td', { text: n }), h('td', { cls: 'mono', text: zahl(A) }), h('td', { text: dauerLog(Math.log10(A) - 9) }), h('td', { cls: 'mono', text: zahl(2 * n - 1) })]));
            });
        }
        nWahl.addEventListener('change', function () { markiert = null; zeichne(); });
        memoCb.addEventListener('change', zeichne);
        zeichne(); tabelle();
    }

    // ======================================================================
    // 3.4 Türme von Hanoi
    // ======================================================================
    var HANOI_FARBEN = ['#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#be185d'];
    function hanoi(box) {
        var nWahl = h('select', { 'aria-label': 'Anzahl Scheiben' });
        for (var i = 3; i <= 8; i++) nWahl.appendChild(h('option', { value: i, text: i + ' Scheiben' }));
        nWahl.value = '4';
        var feld = h('div', { cls: 'hanoi' });
        var kZ = kennzahl('Züge', 'v'), kM = kennzahl('Minimum');
        var rueck = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var bAuto = knopf('Computer löst (rekursiv)', auto);
        box.appendChild(h('h4', { text: '🗼 Türme von Hanoi' }));
        box.appendChild(h('p', { cls: 'material', text: 'Bringe alle Scheiben von A nach C. Immer nur eine Scheibe bewegen, nie eine größere auf eine kleinere legen. Klicke erst auf den Stab, von dem du nimmst, dann auf den Ziel-Stab.' }));
        box.appendChild(h('div', { cls: 'regler' }, [nWahl, knopf('Neu', neu), bAuto]));
        box.appendChild(feld);
        box.appendChild(h('div', { cls: 'zahlen-leiste mt-3' }, [kZ, kM]));
        box.appendChild(rueck);
        var staebe, zuege, wahl, n, timer = null;
        function neu() {
            if (timer) { clearInterval(timer); timer = null; }
            n = Number(nWahl.value); staebe = [[], [], []]; zuege = 0; wahl = null;
            for (var i = n; i >= 1; i--) staebe[0].push(i);
            rueck.className = 'rueck'; rueck.textContent = '';
            kM.wert.textContent = zahl(Math.pow(2, n) - 1);
            male();
        }
        function male() {
            feld.textContent = '';
            staebe.forEach(function (st, si) {
                var b = h('button', { type: 'button', cls: 'hanoi-stab' + (wahl === si ? ' gewaehlt' : ''), 'aria-label': 'Stab ' + 'ABC'[si] + ' mit ' + st.length + ' Scheiben' });
                st.forEach(function (sz) { b.appendChild(h('div', { cls: 'hanoi-scheibe', style: 'width:' + (22 + sz * 9) + '%;background:' + HANOI_FARBEN[(sz - 1) % 8], text: sz })); });
                b.appendChild(h('span', { cls: 'name', text: 'ABC'[si] }));
                b.addEventListener('click', function () { klick(si); });
                feld.appendChild(b);
            });
            kZ.wert.textContent = zahl(zuege);
        }
        function zug(von, nach) {
            var a = staebe[von], b = staebe[nach];
            if (!a.length) return 'Auf diesem Stab liegt keine Scheibe.';
            if (b.length && b[b.length - 1] < a[a.length - 1]) return 'Eine größere Scheibe darf nicht auf eine kleinere.';
            b.push(a.pop()); zuege++;
            return '';
        }
        function klick(si) {
            if (timer) return;
            if (wahl === null) { if (staebe[si].length) wahl = si; male(); return; }
            if (wahl === si) { wahl = null; male(); return; }
            var f = zug(wahl, si); wahl = null;
            if (f) { rueck.className = 'rueck nein'; rueck.textContent = f; } else { rueck.className = 'rueck'; rueck.textContent = ''; }
            male(); pruefeFertig();
        }
        function pruefeFertig() {
            if (staebe[2].length === n) {
                var min = Math.pow(2, n) - 1;
                rueck.className = 'rueck ok';
                rueck.textContent = 'Geschafft mit ' + zuege + ' Zügen. ' + (zuege === min ? 'Das ist das Minimum 2' + hoch(n) + ' − 1 = ' + min + '.' : 'Es geht mit ' + min + ' Zügen (2' + hoch(n) + ' − 1).') + ' Eine Scheibe mehr verdoppelt die Arbeit (plus 1).';
            }
        }
        function auto() {
            neu();
            var liste = [];
            (function bewege(k, von, nach, ueber) { if (k === 0) return; bewege(k - 1, von, ueber, nach); liste.push([von, nach]); bewege(k - 1, ueber, nach, von); })(n, 0, 2, 1);
            var i = 0;
            timer = setInterval(function () {
                if (i >= liste.length) { clearInterval(timer); timer = null; pruefeFertig(); return; }
                zug(liste[i][0], liste[i][1]); i++; male();
            }, Math.max(60, Math.min(700, 6000 / liste.length)));
        }
        nWahl.addEventListener('change', neu);
        neu();
    }

    document.addEventListener('DOMContentLoaded', function () {
        var W = { zahlenraten: zahlenraten, wettlauf: wettlauf, wachstum: wachstum, zaehler: zaehler, sortier: sortier, messreihe: messreihe, aufrufbaum: aufrufbaum, hanoi: hanoi };
        Object.keys(W).forEach(function (k) { document.querySelectorAll('[data-' + k + ']').forEach(function (el) { try { W[k](el); } catch (e) { el.textContent = 'Werkzeug konnte nicht geladen werden: ' + e.message; } }); });
    });
})();

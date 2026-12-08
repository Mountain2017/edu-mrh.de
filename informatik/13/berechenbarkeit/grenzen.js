/*
 * Grenzen der Berechenbarkeit (Informatik 13) – Werkzeuge zu P/NP und Halteproblem (3.7, 3.8)
 * Braucht berechenbarkeit.js (window.BB), davor einbinden.
 *
 *   <div class="werk" data-faerben></div>      Klausurplan als Graphfärbung: selbst planen, Plan prüfen (schnell),
 *                                                Computer probiert alle kⁿ Pläne (langsam), Hochrechnung
 *   <div class="werk" data-duell></div>        Trotz-Duell: Was antwortet der Haltetester H zu Trotz(Trotz)?
 *   <div class="werk" data-werkstatt></div>    Tester-Werkstatt: Regel für einen Haltetester wählen, Gegenbeispiel sehen
 * Alles läuft im Browser.
 */
(function () {
    'use strict';
    var BB = window.BB, h = BB.h, s = BB.s, zahl = BB.zahl, zahlLog = BB.zahlLog, dauerLog = BB.dauerLog, knopf = BB.knopf, kennzahl = BB.kennzahl, hoch = BB.hoch;

    // ======================================================================
    // 3.7 Klausurplan färben
    // ======================================================================
    var KURSE = [
        { k: 'M', n: 'Mathe', x: 95, y: 60 }, { k: 'D', n: 'Deutsch', x: 240, y: 40 }, { k: 'E', n: 'Englisch', x: 375, y: 85 },
        { k: 'Ph', n: 'Physik', x: 60, y: 195 }, { k: 'C', n: 'Chemie', x: 200, y: 165 }, { k: 'B', n: 'Biologie', x: 385, y: 215 },
        { k: 'I', n: 'Informatik', x: 130, y: 285 }, { k: 'G', n: 'Geschichte', x: 300, y: 290 }
    ];
    // Kante = mindestens eine Person schreibt in beiden Kursen
    var KONFLIKTE = [['M', 'D'], ['M', 'E'], ['D', 'E'], ['M', 'Ph'], ['Ph', 'I'], ['M', 'I'], ['D', 'G'], ['E', 'B'], ['B', 'C'], ['C', 'Ph'], ['G', 'I'], ['B', 'G']];
    var TERMIN_FARBEN = ['#e2e8f0', '#2563eb', '#ea580c', '#16a34a', '#a21caf'];
    var TERMIN_NAMEN = ['offen', 'Mo', 'Di', 'Mi', 'Do'];
    function faerben(box) {
        var idx = {}; KURSE.forEach(function (k, i) { idx[k.k] = i; });
        var kanten = KONFLIKTE.map(function (e) { return [idx[e[0]], idx[e[1]]]; });
        var farbe = KURSE.map(function () { return 0; });
        var kWahl = h('select', { 'aria-label': 'Anzahl Termine' }, [h('option', { value: 2, text: '2 Termine' }), h('option', { value: 3, text: '3 Termine' }), h('option', { value: 4, text: '4 Termine' })]);
        kWahl.value = '3';
        var svg = s('svg', { 'class': 'gf-svg', viewBox: '0 0 440 330', role: 'group', 'aria-label': 'Konfliktgraph der Kurse' });
        var status = h('div', { cls: 'rueck neutral', 'aria-live': 'polite' });
        var pruef = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var kV = kennzahl('Pläne probiert', 'v'), kL = kennzahl('gültige Pläne'), kA = kennzahl('alle Pläne');
        var brute = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var tab = h('table', { cls: 'bb-tab' });
        box.appendChild(h('h4', { text: '📅 Klausurplan: Kurse mit gemeinsamen Schüler:innen brauchen verschiedene Tage' }));
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['Verfügbar: ', kWahl]), knopf('Plan leeren', function () { farbe = farbe.map(function () { return 0; }); pruef.textContent = ''; pruef.className = 'rueck'; male(); })]));
        var links = h('div', {}, [svg, h('p', { cls: 'material', text: 'Klicke auf einen Kurs, um ihm reihum einen Tag zu geben. Linie = Konflikt (jemand schreibt in beiden Kursen).' })]);
        var rechts = h('div', {}, [status, h('div', { cls: 'knopfzeile mt-2' }, [knopf('Plan prüfen', pruefen, 'voll')]), pruef,
            h('p', { cls: 'mt-3' }, [h('strong', { text: 'Der Computer sucht stur: ' }), 'Er probiert alle Pläne der Reihe nach.']),
            h('div', { cls: 'knopfzeile' }, [knopf('Alle Pläne durchprobieren', durchprobieren)]),
            h('div', { cls: 'zahlen-leiste' }, [kV, kL, kA]), brute]);
        box.appendChild(h('div', { cls: 'gf-raster' }, [links, rechts]));
        box.appendChild(h('p', { cls: 'mt-2' }, [h('strong', { text: 'Hochrechnung: ' }), 'alle Pläne für n Kurse und 3 Tage (10⁹ Pläne pro Sekunde)']));
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        function konflikte(f) { return kanten.filter(function (e) { return f[e[0]] && f[e[0]] === f[e[1]]; }); }
        function male() {
            while (svg.firstChild) svg.removeChild(svg.firstChild);
            var kon = konflikte(farbe);
            kanten.forEach(function (e) {
                var a = KURSE[e[0]], b = KURSE[e[1]];
                svg.appendChild(s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'class': kon.indexOf(e) >= 0 ? 'konflikt' : '' }));
            });
            KURSE.forEach(function (k, i) {
                var g = s('g', { tabindex: 0, role: 'button', 'aria-label': k.n + ': ' + TERMIN_NAMEN[farbe[i]] });
                g.appendChild(s('circle', { cx: k.x, cy: k.y, r: 27, fill: TERMIN_FARBEN[farbe[i]] }));
                g.appendChild(s('text', { x: k.x, y: k.y - 2, 'text-anchor': 'middle', fill: farbe[i] ? '#fff' : '#0f172a', style: farbe[i] ? 'fill:#fff' : '' }, k.k));
                g.appendChild(s('text', { x: k.x, y: k.y + 12, 'text-anchor': 'middle', style: 'font-size:10px;' + (farbe[i] ? 'fill:#fff' : '') }, TERMIN_NAMEN[farbe[i]]));
                function weiter() { farbe[i] = (farbe[i] + 1) % (Number(kWahl.value) + 1); pruef.textContent = ''; pruef.className = 'rueck'; male(); }
                g.addEventListener('click', weiter);
                g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); weiter(); } });
                svg.appendChild(g);
            });
            var offen = farbe.filter(function (f) { return !f; }).length;
            status.textContent = (KURSE.length - offen) + ' von ' + KURSE.length + ' Kursen eingeplant, ' + kon.length + ' Konflikt' + (kon.length === 1 ? '' : 'e') + '.';
        }
        function pruefen() {
            var vergleiche = 0, fehler = [];
            if (farbe.some(function (f) { return !f; })) { pruef.className = 'rueck neutral'; pruef.textContent = 'Erst alle Kurse einplanen.'; return; }
            kanten.forEach(function (e) { vergleiche++; if (farbe[e[0]] === farbe[e[1]]) fehler.push(KURSE[e[0]].k + '–' + KURSE[e[1]].k); });
            pruef.className = 'rueck ' + (fehler.length ? 'nein' : 'ok');
            pruef.textContent = (fehler.length ? '✗ Konflikt bei ' + fehler.join(', ') + '. ' : '✓ Gültiger Plan! ') + 'Zum Prüfen genügten ' + vergleiche + ' Vergleiche, einer je Linie. Bei n Kursen höchstens n(n − 1)/2: polynomial.';
        }
        var laeuft = false;
        function durchprobieren() {
            if (laeuft) return;
            laeuft = true;
            var k = Number(kWahl.value), n = KURSE.length, alle = Math.pow(k, n), i = 0, gueltig = 0, erster = -1;
            kA.wert.textContent = zahl(alle);
            function plan(z) { var f = []; for (var j = 0; j < n; j++) { f.push(z % k + 1); z = Math.floor(z / k); } return f; }
            (function stueck() {
                var ende = Math.min(alle, i + Math.max(7, Math.ceil(alle / 120)));
                for (; i < ende; i++) { var f = plan(i); if (!konflikte(f).length) { gueltig++; if (erster < 0) erster = i + 1; } }
                kV.wert.textContent = zahl(i); kL.wert.textContent = zahl(gueltig);
                if (i < alle) { setTimeout(stueck, 25); return; }
                laeuft = false;
                brute.className = 'rueck ' + (gueltig ? 'ok' : 'nein');
                brute.textContent = gueltig
                    ? 'Fertig: ' + zahl(alle) + ' = ' + k + hoch(n) + ' Pläne geprüft, ' + zahl(gueltig) + ' davon gültig. Den ersten gültigen fand der Computer nach ' + zahl(erster) + ' Versuchen.'
                    : 'Fertig: Alle ' + zahl(alle) + ' = ' + k + hoch(n) + ' Pläne probiert, keiner gültig. Mit ' + k + ' Tagen geht es nicht. Um das sicher zu wissen, musste der Computer jeden Plan prüfen.';
            })();
        }
        function tabelle() {
            tab.innerHTML = '';
            var kopf = h('tr', {}, [h('th', { text: 'Kurse n' })]), z1 = h('tr', {}, [h('td', { text: 'Pläne 3ⁿ' })]), z2 = h('tr', {}, [h('td', { text: 'alle probieren' })]), z3 = h('tr', {}, [h('td', { text: 'einen Plan prüfen (n² Schritte)' })]);
            [8, 20, 30, 40, 60, 100].forEach(function (n) {
                var l = n * Math.log10(3);
                kopf.appendChild(h('th', { text: n }));
                z1.appendChild(h('td', { cls: 'mono', text: zahlLog(l) }));
                z2.appendChild(h('td', { text: dauerLog(l - 9).replace(' (länger, als das Universum alt ist)', ' 🌌') }));
                z3.appendChild(h('td', { text: dauerLog(Math.log10(n * n) - 9) }));
            });
            [kopf, z1, z2, z3].forEach(function (z) { tab.appendChild(z); });
        }
        kWahl.addEventListener('change', function () { var k = Number(kWahl.value); farbe = farbe.map(function (f) { return f > k ? 0 : f; }); kV.wert.textContent = '0'; kL.wert.textContent = '0'; kA.wert.textContent = zahl(Math.pow(k, KURSE.length)); brute.textContent = ''; brute.className = 'rueck'; male(); });
        kA.wert.textContent = zahl(Math.pow(3, KURSE.length));
        male(); tabelle();
    }

    // ======================================================================
    // 3.8 Trotz-Duell
    // ======================================================================
    function duell(box) {
        var schritte = h('ol', { cls: 'duell-schritte', 'aria-live': 'polite' });
        var fazit = h('div', { cls: 'konzept' }); fazit.hidden = true;
        var probiert = {};
        box.appendChild(h('h4', { text: '⚔️ Das Trotz-Duell' }));
        box.appendChild(h('p', {}, ['Angenommen, es gibt das Orakel ', h('span', { cls: 'orakel', text: '🔮 H' }), ': Man gibt ihm ein Programm P und eine Eingabe E, und es sagt immer richtig, ob P mit Eingabe E anhält. Damit bauen wir ', h('strong', { text: 'Trotz' }), ':']));
        box.appendChild(h('pre', { cls: 'jv', html: '<span class="k">void</span> trotz(Programm x) {\n   <span class="k">if</span> (H.haeltAn(x, x)) {      <span class="c">// ① H fragen: Hält x, wenn es sich selbst bekommt?</span>\n      <span class="k">while</span> (<span class="k">true</span>) { }         <span class="c">// ② „hält“ → für immer weiterlaufen</span>\n   }                            <span class="c">// ③ „hält nicht“ → sofort aufhören</span>\n}' }));
        box.appendChild(h('p', {}, [h('strong', { text: 'Jetzt der Trick: ' }), 'Wir starten Trotz mit sich selbst als Eingabe, also trotz(trotz). Was antwortet H auf die Frage „Hält trotz mit Eingabe trotz?“ Wähle:']));
        box.appendChild(h('div', { cls: 'knopfzeile' }, [knopf('🔮 H sagt: „hält“', function () { spiele(true); }), knopf('🔮 H sagt: „hält nicht“', function () { spiele(false); })]));
        box.appendChild(schritte);
        box.appendChild(fazit);
        function spiele(haelt) {
            schritte.innerHTML = '';
            var liste = [
                'trotz startet, die Eingabe x ist trotz selbst.',
                'trotz fragt in ①: H.haeltAn(trotz, trotz)?',
                'H antwortet: „' + (haelt ? 'hält' : 'hält nicht') + '“.',
                haelt ? 'Die Bedingung ist wahr: trotz läuft in ② für immer weiter.' : 'Die Bedingung ist falsch: trotz überspringt ② und hört in ③ sofort auf.',
                haelt ? 'Also hält trotz(trotz) NICHT. H hat „hält“ gesagt: falsch!' : 'Also HÄLT trotz(trotz). H hat „hält nicht“ gesagt: falsch!'
            ];
            liste.forEach(function (t, i) { setTimeout(function () { schritte.appendChild(h('li', { cls: i === 4 ? 'wid' : '', text: t })); if (i === 4) { probiert[haelt] = true; fazitZeigen(); } }, 450 * i); });
        }
        function fazitZeigen() {
            if (!(probiert[true] && probiert[false])) return;
            fazit.hidden = false;
            fazit.innerHTML = '';
            fazit.appendChild(h('h4', { text: 'Widerspruch in beiden Fällen' }));
            fazit.appendChild(h('p', { text: 'H kann nur „hält“ oder „hält nicht“ sagen, und beide Antworten sind falsch. Unsere einzige Annahme war: Es gibt ein H, das immer richtig antwortet. Diese Annahme muss falsch sein. Es gibt also kein Programm, das für jedes Programm und jede Eingabe entscheidet, ob es anhält: Das Halteproblem ist nicht entscheidbar (Turing 1936).' }));
        }
    }

    // ======================================================================
    // 3.8 Tester-Werkstatt: jede Regel hat ein Gegenbeispiel
    // ======================================================================
    var TESTER = [
        { name: 'Der Optimist', regel: 'Antwortet immer „hält“.', code: 'while (true) { }', fall: 'Ein Programm mit Endlosschleife: Der Optimist sagt „hält“, es hält aber nie.', lehre: 'Raten ist kein Entscheiden: Der Tester muss bei jedem Programm richtig liegen.' },
        { name: 'Der Stoppuhr-Tester', regel: 'Führt das Programm aus. Ist es nach 1 Million Schritten fertig, sagt er „hält“, sonst „hält nicht“.', code: 'for (long i = 0; i < 2000000; i++) { }\nprintln("fertig");', fall: 'Das Programm braucht 2 Millionen Schritte und hält. Der Tester gibt nach 1 Million auf und sagt „hält nicht“.', lehre: 'Jede feste Zeitgrenze ist zu kurz für irgendein Programm. Und wer ohne Grenze wartet, wartet bei einer Endlosschleife ewig und antwortet nie.' },
        { name: 'Der Muster-Detektiv', regel: 'Sucht im Quelltext nach „while (true)“ oder „for (;;)“. Findet er so etwas, sagt er „hält nicht“, sonst „hält“.', code: 'int x = 1;\nwhile (x > 0) {\n   x = x + 1;\n}', fall: 'Kein „while (true)“, und trotzdem endlos: x wird nie kleiner als 1. (In echtem Java würde x irgendwann überlaufen und negativ werden. Mit beliebig großen Zahlen wie BigInteger läuft es wirklich für immer.)', lehre: 'Endlosschleifen kann man auf unendlich viele Arten schreiben. Keine Liste von Mustern erwischt alle.' },
        { name: 'Der Gedächtnis-Tester', regel: 'Führt das Programm aus und merkt sich jeden Zustand (alle Variablenwerte). Kommt ein Zustand zum zweiten Mal vor, sagt er „hält nicht“.', code: 'int x = 0;\nwhile (x != -1) {\n   x = x + 2;\n}', fall: 'Bei unbegrenzt großen Zahlen kommt nie ein Zustand doppelt vor, und das Programm hält trotzdem nie. Der Tester wartet ewig.', lehre: 'Für Maschinen mit endlich vielen Zuständen (wie endliche Automaten aus Kapitel 1) funktioniert die Idee tatsächlich! Unentscheidbar wird es erst durch unbegrenzten Speicher.' },
        { name: 'Der Mathematiker', regel: 'Beweist für jedes Programm von Hand, ob es hält.', code: 'long n = 27;\nwhile (n != 1) {\n   if (n % 2 == 0) n = n / 2;\n   else n = 3 * n + 1;\n}', fall: 'Für n = 27 hält es nach 111 Schritten. Aber hält es für jede Startzahl? Das ist die Collatz-Vermutung (Rätsel C aus 2.6): seit 1937 offen, für alle Startzahlen bis über 10²⁰ per Computer geprüft, aber nicht bewiesen.', lehre: 'Ein perfekter Haltetester würde offene Fragen der Mathematik automatisch beantworten. Das ist ein starker Hinweis, dass es ihn nicht geben kann.' }
    ];
    function werkstatt(box) {
        var wahl = h('select', { 'aria-label': 'Haltetester' });
        TESTER.forEach(function (t, i) { wahl.appendChild(h('option', { value: i, text: t.name })); });
        var regel = h('p', {});
        var aus = h('div');
        box.appendChild(h('h4', { text: '🛠️ Tester-Werkstatt: Kann man das Halteproblem nicht doch irgendwie lösen?' }));
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['Tester: ', wahl]), knopf('Gegenbeispiel zeigen', zeige, 'voll')]));
        box.appendChild(regel);
        box.appendChild(aus);
        function waehle() { var t = TESTER[wahl.value]; regel.innerHTML = ''; regel.appendChild(h('strong', { text: 'Regel: ' })); regel.appendChild(document.createTextNode(t.regel + ' Überlege zuerst: Bei welchem Programm liegt er falsch?')); aus.innerHTML = ''; }
        function zeige() {
            var t = TESTER[wahl.value];
            aus.innerHTML = '';
            aus.appendChild(h('pre', { cls: 'jv', text: t.code }));
            aus.appendChild(h('div', { cls: 'rueck nein', text: '✗ ' + t.fall }));
            aus.appendChild(h('div', { cls: 'rueck ok', text: '💡 ' + t.lehre }));
        }
        wahl.addEventListener('change', waehle);
        waehle();
    }

    document.addEventListener('DOMContentLoaded', function () {
        var W = { faerben: faerben, duell: duell, werkstatt: werkstatt };
        Object.keys(W).forEach(function (k) { document.querySelectorAll('[data-' + k + ']').forEach(function (el) { try { W[k](el); } catch (e) { el.textContent = 'Werkzeug konnte nicht geladen werden: ' + e.message; } }); });
    });
})();

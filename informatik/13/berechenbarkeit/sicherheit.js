/*
 * Grenzen der Berechenbarkeit (Informatik 13) – Werkzeuge zu Brute Force, RSA und Shor (3.5, 3.6)
 * Braucht berechenbarkeit.js (window.BB), davor einbinden.
 *
 *   <div class="werk" data-passwort></div>    Passwort-Rechner: Zeichenvorrat, Länge, Angreifer → Kombinationen, Zeit
 *                                               (es wird KEIN Passwort eingegeben, nur Länge und Zeichenarten)
 *   <div class="werk" data-schloss></div>     Zahlenschloss: Brute Force von Hand und automatisch, stumm oder
 *                                               „geschwätzig“ (verrät richtige Stellen), Statistik über 1000 Schlösser
 *   <div class="werk" data-faktor></div>      RSA-Modul mit b Bit erzeugen und durch Probedivision zerlegen, Hochrechnung
 *   <div class="werk" data-periode></div>     Shor im Kleinen: Periode von aˣ mod N, Faktoren über ggT, simulierte
 *                                               Messverteilung des Quantenteils (exakt berechnet) mit Kettenbruch
 * Alles läuft im Browser.
 */
(function () {
    'use strict';
    var BB = window.BB, h = BB.h, zahl = BB.zahl, zahlLog = BB.zahlLog, dauerLog = BB.dauerLog, knopf = BB.knopf, kennzahl = BB.kennzahl, hoch = BB.hoch;

    // ======================================================================
    // 3.5 Passwort-Rechner
    // ======================================================================
    var ANGREIFER = [
        { l: Math.log10(10 / 3600), t: 'Online-Login mit Sperre (10 Versuche pro Stunde)' },
        { l: 2, t: 'Online-Login ohne Sperre (100 pro Sekunde)' },
        { l: 4, t: 'Gestohlene Datenbank, absichtlich langsamer Hash, eine Grafikkarte (10⁴/s)' },
        { l: 8, t: 'Gestohlene Datenbank, schneller Hash, Laptop (10⁸/s)' },
        { l: 10, t: 'Gestohlene Datenbank, schneller Hash, Grafikkarte (10¹⁰/s)' },
        { l: 13, t: 'Gestohlene Datenbank, schneller Hash, GPU-Rechenzentrum (10¹³/s)' }
    ];
    function passwort(box) {
        var arten = [['ziffern', 10, 'Ziffern 0–9 (10)', true], ['klein', 26, 'Kleinbuchstaben a–z (26)', true], ['gross', 26, 'Großbuchstaben A–Z (26)', false], ['sonder', 33, 'Sonderzeichen !?#… (33)', false]];
        var cbs = {};
        var auswahl = h('div', { cls: 'pw-auswahl' }, [h('strong', { text: 'Erlaubte Zeichen' })]);
        arten.forEach(function (a) { var cb = h('input', { type: 'checkbox' }); cb.checked = a[3]; cbs[a[0]] = cb; cb.addEventListener('change', rechne); auswahl.appendChild(h('label', {}, [cb, a[2]])); });
        var laenge = h('input', { type: 'range', min: 1, max: 20, value: 8, 'aria-label': 'Länge' });
        var lAus = h('output', {});
        var angr = h('select', { 'aria-label': 'Angreifer' });
        ANGREIFER.forEach(function (a, i) { angr.appendChild(h('option', { value: i, text: a.t })); });
        angr.value = '4';
        var erg = h('div', { cls: 'pw-ergebnis', 'aria-live': 'polite' });
        var tab = h('table', { cls: 'bb-tab' });
        box.appendChild(h('h4', { text: '🔐 Passwort-Rechner (du gibst kein Passwort ein, nur seine Bauart)' }));
        box.appendChild(h('div', { cls: 'pw-raster' }, [
            h('div', {}, [auswahl, h('div', { cls: 'regler' }, [h('label', {}, ['Länge: ', lAus, laenge])]), h('label', { cls: 'pw-auswahl' }, ['Angreifer: ', angr])]),
            erg]));
        box.appendChild(h('p', { cls: 'mt-2' }, [h('strong', { text: 'Jedes Zeichen mehr: ' }), 'mittlere Zeit für dieselben Zeichenarten']));
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        laenge.addEventListener('input', rechne); angr.addEventListener('change', rechne);
        function vorrat() { return arten.reduce(function (s, a) { return s + (cbs[a[0]].checked ? a[1] : 0); }, 0); }
        function rechne() {
            var k = vorrat(), L = Number(laenge.value), A = ANGREIFER[angr.value];
            lAus.textContent = L;
            erg.innerHTML = '';
            if (!k) { erg.textContent = 'Wähle mindestens eine Zeichenart.'; tab.innerHTML = ''; return; }
            var lKomb = L * Math.log10(k), lMax = lKomb - A.l, lMit = lMax - Math.log10(2);
            var ampel = lMit < Math.log10(86400) ? ['rot', 'unsicher'] : lMit < Math.log10(100 * 3.156e7) ? ['gelb', 'hält eine Weile'] : ['gruen', 'gegen Brute Force sicher'];
            erg.appendChild(h('div', {}, ['Möglichkeiten: ', h('strong', { text: k + hoch(L) + ' = ' })]));
            erg.appendChild(h('div', { cls: 'gross', text: zahlLog(lKomb) }));
            erg.appendChild(h('div', { cls: 'mt-2' }, ['Schlimmster Fall (alles probieren): ', h('strong', { text: dauerLog(lMax) })]));
            erg.appendChild(h('div', {}, ['Im Mittel (nach der Hälfte gefunden): ', h('strong', { text: dauerLog(lMit) })]));
            erg.appendChild(h('div', { cls: 'mt-2' }, [h('span', { cls: 'ampel ' + ampel[0], text: ampel[1] })]));
            tab.innerHTML = '';
            var kopf = h('tr', {}, [h('th', { text: 'Länge' })]), z = h('tr', {}, [h('td', { text: 'Zeit (Mittel)' })]);
            [4, 6, 8, 10, 12, 14, 16].forEach(function (l) {
                kopf.appendChild(h('th', { text: l }));
                z.appendChild(h('td', { text: dauerLog(l * Math.log10(k) - A.l - Math.log10(2)).replace(' (länger, als das Universum alt ist)', ' 🌌') }));
            });
            tab.appendChild(kopf); tab.appendChild(z);
        }
        rechne();
    }

    // ======================================================================
    // 3.5 Zahlenschloss
    // ======================================================================
    function schloss(box) {
        var stellenWahl = h('select', { 'aria-label': 'Stellen' }, [h('option', { value: 3, text: '3 Stellen (000–999)' }), h('option', { value: 4, text: '4 Stellen (0000–9999)' })]);
        var modusWahl = h('select', { 'aria-label': 'Schloss' }, [h('option', { value: 'stumm', text: 'stummes Schloss: nur „auf“ oder „zu“' }), h('option', { value: 'leck', text: 'geschwätziges Schloss: klickt bei jeder richtigen Stelle von vorn' })]);
        var anzeige = h('div', { cls: 'schloss', 'aria-hidden': 'true' });
        var eingabe = h('input', { type: 'text', inputmode: 'numeric', maxlength: 4, style: 'width:6rem', 'aria-label': 'Code probieren' });
        var kV = kennzahl('Versuche', 'v');
        var rueck = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var stat = h('div');
        var bAuto = knopf('Computer: Brute Force', auto);
        box.appendChild(h('h4', { text: '🔒 Zahlenschloss knacken' }));
        box.appendChild(h('div', { cls: 'regler' }, [stellenWahl, modusWahl, knopf('Neues Schloss', neu)]));
        box.appendChild(anzeige);
        box.appendChild(h('div', { cls: 'knopfzeile' }, [eingabe, knopf('Probieren', probier, 'voll'), bAuto]));
        box.appendChild(h('div', { cls: 'zahlen-leiste' }, [kV]));
        box.appendChild(rueck);
        box.appendChild(h('p', { cls: 'mt-2' }, [knopf('1000 Schlösser automatisch knacken', statistik), ' Wie viele Versuche braucht es im besten, mittleren und schlimmsten Fall?']));
        box.appendChild(stat);
        var geheim, versuche, timer = null, offen;
        eingabe.addEventListener('keydown', function (e) { if (e.key === 'Enter') probier(); });
        [stellenWahl, modusWahl].forEach(function (e) { e.addEventListener('change', function () { neu(); stat.innerHTML = ''; }); });
        function st() { return Number(stellenWahl.value); }
        function fmt(z) { var t = String(z); while (t.length < st()) t = '0' + t; return t; }
        function neu() {
            if (timer) { clearTimeout(timer); timer = null; }
            geheim = fmt(Math.floor(Math.random() * Math.pow(10, st()))); versuche = 0; offen = false;
            eingabe.maxLength = st(); eingabe.value = '';
            rueck.className = 'rueck'; rueck.textContent = '';
            zeige(fmt(0).replace(/0/g, '–'), 0);
        }
        function zeige(code, richtig) {
            anzeige.textContent = '';
            code.split('').forEach(function (c, i) { anzeige.appendChild(h('span', { cls: i < richtig ? 'ok' : '', text: c })); });
            kV.wert.textContent = zahl(versuche);
        }
        function vorn(code) { var r = 0; while (r < code.length && code[r] === geheim[r]) r++; return r; }
        function teste(code) {
            versuche++;
            var r = vorn(code), leck = modusWahl.value === 'leck';
            zeige(code, leck ? r : (r === code.length ? r : 0));
            if (r === code.length) { offen = true; rueck.className = 'rueck ok'; rueck.textContent = '🔓 Offen! Code ' + code + ' nach ' + versuche + ' Versuchen.'; return true; }
            rueck.className = 'rueck neutral';
            rueck.textContent = leck ? code + ': zu. Aber es hat ' + r + '-mal geklickt.' : code + ': zu.';
            return false;
        }
        function probier() {
            if (offen || timer) return;
            var c = eingabe.value.replace(/\D/g, '');
            if (c.length !== st()) { rueck.className = 'rueck neutral'; rueck.textContent = 'Gib genau ' + st() + ' Ziffern ein.'; return; }
            teste(c); eingabe.value = ''; eingabe.focus();
        }
        // Angriff: stumm = alle Codes der Reihe nach; geschwätzig = Stelle für Stelle
        function angriff(code, test) {
            var n = st();
            if (modusWahl.value === 'stumm') { for (var z = 0; z < Math.pow(10, n); z++) { if (test(fmt(z))) return; } return; }
            var vorne = '';
            for (var p = 0; p < n; p++) {
                for (var d = 0; d <= 9; d++) {
                    var vers = vorne + d + fmt(0).slice(p + 1);
                    if (test(vers)) return;
                    if (code(vers) > p) { vorne += d; break; }
                }
            }
        }
        function auto() {
            if (timer) return;
            if (offen) neu();
            var liste = [];
            angriff(vorn, function (c) { liste.push(c); return vorn(c) === st(); });
            var i = 0, schnell = liste.length > 300 ? Math.ceil(liste.length / 300) : 1;
            (function tick() {
                for (var k = 0; k < schnell && i < liste.length; k++) { if (teste(liste[i++])) { timer = null; return; } }
                if (i < liste.length) timer = setTimeout(tick, 16); else timer = null;
            })();
        }
        function statistik() {
            var anz = [], n = st(), M = Math.pow(10, n);
            for (var r = 0; r < 1000; r++) {
                var g = fmt(Math.floor(Math.random() * M)), z = 0;
                var vg = function (c) { var q = 0; while (q < c.length && c[q] === g[q]) q++; return q; };
                angriff(vg, function (c) { z++; return c === g; });
                anz.push(z);
            }
            var min = Math.min.apply(null, anz), max = Math.max.apply(null, anz), mit = anz.reduce(function (a, b) { return a + b; }, 0) / anz.length;
            var oben = modusWahl.value === 'stumm' ? M : 10 * n, B = 20, fach = new Array(B).fill(0);
            anz.forEach(function (z) { fach[Math.min(B - 1, Math.floor((z - 1) / oben * B))]++; });
            var hm = Math.max.apply(null, fach);
            stat.innerHTML = '';
            stat.appendChild(h('div', { cls: 'zahlen-leiste' }, [kz('bester Fall', min), kz('Mittel', zahl(mit, 1)), kz('schlimmster Fall', max), kz('möglich wären', zahl(oben))]));
            var hi = h('div', { cls: 'histo', role: 'img', 'aria-label': 'Häufigkeit der Versuchszahlen' });
            fach.forEach(function (f) { hi.appendChild(h('div', { style: 'height:' + (f / hm * 100) + '%' })); });
            stat.appendChild(hi);
            stat.appendChild(h('p', { cls: 'material', text: 'Balken: wie oft der Angriff 1 … ' + zahl(oben) + ' Versuche brauchte (in ' + B + ' Gruppen). ' + (modusWahl.value === 'stumm' ? 'Jede Anzahl ist etwa gleich häufig: Im Mittel braucht man die Hälfte aller Codes.' : 'Höchstens 10 Versuche je Stelle: ' + n + ' · 10 statt 10' + hoch(n) + '. Das Leck macht aus exponentiell linear.') }));
        }
        function kz(t, w) { var k = kennzahl(t); k.wert.textContent = w; return k; }
        neu();
    }

    // ======================================================================
    // 3.6 Faktorisieren durch Probedivision
    // ======================================================================
    function istPrim(p) { if (p < 2) return false; if (p % 2 === 0) return p === 2; for (var d = 3; d * d <= p; d += 2) if (p % d === 0) return false; return true; }
    function zufallsPrim(bits) {
        var lo = Math.pow(2, bits - 1), span = lo;
        for (var v = 0; v < 100000; v++) { var p = lo + Math.floor(Math.random() * span); p |= 1; if (bits <= 2) p = [2, 3][Math.floor(Math.random() * 2)]; if (p >= lo && istPrim(p)) return p; }
        return 3;
    }
    function faktor(box) {
        var bits = h('input', { type: 'range', min: 8, max: 52, step: 2, value: 24, 'aria-label': 'Bitlänge' });
        var bAus = h('output', {});
        var nAnz = h('div', { cls: 'pw-ergebnis' });
        var kD = kennzahl('Divisionen', 'v'), kZ = kennzahl('Zeit');
        var rueck = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var tab = h('table', { cls: 'bb-tab' });
        var hoch2 = h('table', { cls: 'bb-tab' });
        var bStart = knopf('Zerlegen durch Probedivision', zerlege, 'voll');
        box.appendChild(h('h4', { text: '🧮 Multiplizieren gegen Zerlegen' }));
        box.appendChild(h('div', { cls: 'regler' }, [h('label', {}, ['Zahl N mit ', bAus, ' Bit ', bits]), knopf('Neue Zahl N = p · q', neu)]));
        box.appendChild(nAnz);
        box.appendChild(h('div', { cls: 'knopfzeile mt-2' }, [bStart]));
        box.appendChild(h('div', { cls: 'zahlen-leiste' }, [kD, kZ]));
        box.appendChild(rueck);
        box.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        box.appendChild(h('p', { cls: 'mt-2' }, [h('strong', { text: 'Hochrechnung ' }), 'mit der gemessenen Geschwindigkeit dieses Browsers:']));
        box.appendChild(h('div', { cls: 'tab-scroll' }, [hoch2]));
        var p, q, N, laeuft = false, messungen = [], rate = 0;
        bits.addEventListener('input', function () { bAus.textContent = bits.value; });
        function neu() {
            if (laeuft) return;
            var b = Number(bits.value); bAus.textContent = b;
            p = zufallsPrim(b / 2); do { q = zufallsPrim(b / 2); } while (q === p);
            N = p * q;
            nAnz.innerHTML = '';
            nAnz.appendChild(h('div', {}, ['Geheim: p = ', h('strong', { text: zahl(p) }), ', q = ', h('strong', { text: zahl(q) }), ' (je ' + (b / 2) + ' Bit)']));
            nAnz.appendChild(h('div', {}, ['Öffentlich: N = p · q = ', h('span', { cls: 'gross', text: zahl(N) })]));
            nAnz.appendChild(h('div', { cls: 'material', text: 'Multiplizieren: eine einzige Rechnung. N hat ' + String(N).length + ' Dezimalstellen. Jetzt tun wir so, als kennten wir p und q nicht.' }));
            kD.wert.textContent = '0'; kZ.wert.textContent = '–'; rueck.className = 'rueck'; rueck.textContent = '';
        }
        function zerlege() {
            if (laeuft || !N) return;
            laeuft = true; bStart.disabled = true;
            var d = 3, anz = 1, t0 = performance.now(), wurzel = Math.floor(Math.sqrt(N)), gefunden = N % 2 === 0 ? 2 : 0;
            (function stueck() {
                var ende = performance.now() + 40;
                while (!gefunden && d <= wurzel && performance.now() < ende) {
                    for (var k = 0; k < 20000 && d <= wurzel; k++, d += 2) { anz++; if (N % d === 0) { gefunden = d; break; } }
                }
                var ms = performance.now() - t0;
                kD.wert.textContent = zahl(anz); kZ.wert.textContent = dauerLog(Math.log10(Math.max(ms, 0.01) / 1000));
                if (!gefunden && d <= wurzel) { setTimeout(stueck, 0); return; }
                laeuft = false; bStart.disabled = false;
                rueck.className = 'rueck ok';
                rueck.textContent = 'Gefunden: ' + zahl(N) + ' = ' + zahl(gefunden) + ' · ' + zahl(N / gefunden) + ' nach ' + zahl(anz) + ' Divisionen.';
                if (ms > 5) rate = anz / (ms / 1000);
                messungen = messungen.filter(function (m) { return m.b !== Number(bits.value); });
                messungen.push({ b: Number(bits.value), anz: anz, ms: ms });
                messungen.sort(function (a, b) { return a.b - b.b; });
                tabelle();
            })();
        }
        function tabelle() {
            tab.innerHTML = '';
            tab.appendChild(h('tr', {}, [h('th', { text: 'Bit' }), h('th', { text: 'Divisionen' }), h('th', { text: 'Zeit' })]));
            messungen.forEach(function (m) { tab.appendChild(h('tr', {}, [h('td', { text: m.b }), h('td', { cls: 'mono', text: zahl(m.anz) }), h('td', { text: dauerLog(Math.log10(Math.max(m.ms, 0.01) / 1000)) })])); });
            hoch2.innerHTML = '';
            if (!rate) { hoch2.appendChild(h('tr', {}, [h('td', { text: 'Zerlege zuerst eine Zahl mit mindestens 40 Bit, damit die Geschwindigkeit messbar ist.' })])); return; }
            hoch2.appendChild(h('tr', {}, [h('th', { text: 'Bit von N' }), h('th', { text: 'Divisionen bis √N (ungerade)' }), h('th', { text: 'Zeit hier (' + zahlLog(Math.log10(rate)) + ' Divisionen/s)' })]));
            [64, 128, 256, 512, 1024, 2048].forEach(function (b) {
                var l = (b / 2 - 1) * Math.log10(2);
                hoch2.appendChild(h('tr', { cls: b >= 1024 ? 'rot' : '' }, [h('td', { text: b + (b === 2048 ? ' (RSA heute)' : '') }), h('td', { cls: 'mono', text: '≈ ' + zahlLog(l) }), h('td', { text: dauerLog(l - Math.log10(rate)) })]));
            });
        }
        bAus.textContent = bits.value;
        neu(); tabelle();
    }

    // ======================================================================
    // 3.6 Exkurs Shor: Periode, ggT, Quantenmessung
    // ======================================================================
    function ggt(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
    function modpow(a, e, n) { var r = 1; a %= n; while (e > 0) { if (e & 1) r = r * a % n; a = a * a % n; e >>= 1; } return r; }
    function periode(box) {
        var nWahl = h('select', { 'aria-label': 'N' });
        [15, 21, 33, 35, 39, 51, 55, 77, 91].forEach(function (n) { nWahl.appendChild(h('option', { value: n, text: 'N = ' + n })); });
        var aWahl = h('select', { 'aria-label': 'a' });
        var reihe = h('div', { cls: 'periode-reihe' });
        var klass = h('div', { cls: 'rueck', 'aria-live': 'polite' });
        var balken = h('div', { cls: 'q-balken', role: 'img', 'aria-label': 'Wahrscheinlichkeit der Messergebnisse' });
        var qInfo = h('p', { cls: 'material' });
        var messListe = h('div', { cls: 'rueck neutral' }); messListe.hidden = true;
        box.appendChild(h('h4', { text: '⚛️ Shor im Kleinen: Periode finden, Zahl zerlegen' }));
        box.appendChild(h('div', { cls: 'regler' }, [nWahl, h('label', {}, ['Basis a = ', aWahl]), knopf('Zufälliges a', function () { var o = aWahl.options; aWahl.selectedIndex = Math.floor(Math.random() * o.length); rechne(); })]));
        box.appendChild(h('p', { cls: 'mt-2' }, [h('strong', { text: '① Klassisch: ' }), 'aˣ mod N für x = 0, 1, 2, … bis wieder 1 herauskommt']));
        box.appendChild(reihe);
        box.appendChild(klass);
        box.appendChild(h('p', { cls: 'mt-3' }, [h('strong', { text: '② Was der Quantencomputer misst: ' }), 'Wahrscheinlichkeit jedes Messergebnisses y nach der Quanten-Fourier-Transformation (exakt berechnet).']));
        box.appendChild(balken);
        box.appendChild(qInfo);
        box.appendChild(h('div', { cls: 'knopfzeile' }, [knopf('Messen', messen, 'voll'), knopf('Messungen löschen', function () { messListe.hidden = true; messListe.innerHTML = ''; zeichneQ(); })]));
        box.appendChild(messListe);
        var N, a, r, Q, P, gemessen = [];
        function aListe() {
            N = Number(nWahl.value); aWahl.innerHTML = '';
            for (var x = 2; x < N - 1; x++) if (ggt(x, N) === 1) aWahl.appendChild(h('option', { value: x, text: x }));
            aWahl.value = N === 15 ? '7' : aWahl.options[0].value;
        }
        function rechne() {
            N = Number(nWahl.value); a = Number(aWahl.value);
            reihe.innerHTML = '';
            var w = 1, x = 0;
            do { reihe.appendChild(h('span', { cls: w === 1 ? 'eins' : '' }, [h('small', { text: 'x=' + x }), String(w)])); w = w * a % N; x++; } while (w !== 1 && x < 200);
            reihe.appendChild(h('span', { cls: 'eins' }, [h('small', { text: 'x=' + x }), '1']));
            r = x;
            var txt = 'Periode r = ' + r + ' (nach ' + r + ' Schritten). ';
            if (r % 2) { klass.className = 'rueck nein'; klass.textContent = txt + 'r ist ungerade: Damit geht der Trick nicht. Wähle ein anderes a.'; }
            else {
                var y = modpow(a, r / 2, N);
                if (y === N - 1) { klass.className = 'rueck nein'; klass.textContent = txt + a + hoch(r / 2) + ' mod ' + N + ' = ' + y + ' = N − 1: Pech, dieses a liefert nur die Teiler 1 und N. Wähle ein anderes a.'; }
                else {
                    var f1 = ggt(y - 1, N), f2 = ggt(y + 1, N);
                    klass.className = 'rueck ok';
                    klass.textContent = txt + a + hoch(r / 2) + ' mod ' + N + ' = ' + y + '. ggT(' + (y - 1) + ', ' + N + ') = ' + f1 + ' und ggT(' + (y + 1) + ', ' + N + ') = ' + f2 + '. Also ' + N + ' = ' + f1 + ' · ' + f2 + '.';
                }
            }
            quanten();
        }
        function quanten() {
            var q = 1; while (Math.pow(2, q) < N * N) q++;
            Q = Math.pow(2, q);
            // P(y) = 1/Q² · Σ_{x0<r} |Σ_k e^{2πi k r y / Q}|²   (k = 0 … m(x0)-1)
            P = new Float64Array(Q);
            for (var x0 = 0; x0 < r; x0++) {
                var m = Math.floor((Q - 1 - x0) / r) + 1;
                for (var y = 0; y < Q; y++) {
                    var th = Math.PI * r * y / Q, sn = Math.sin(th), w;
                    if (Math.abs(sn) < 1e-12) w = m * m; else { var z = Math.sin(m * th); w = z * z / (sn * sn); }
                    P[y] += w;
                }
            }
            for (var j = 0; j < Q; j++) P[j] /= Q * Q;
            gemessen = []; messListe.hidden = true; messListe.innerHTML = '';
            qInfo.textContent = 'Register mit ' + q + ' Qubits, also Q = 2' + hoch(q) + ' = ' + zahl(Q) + ' mögliche Ergebnisse y. Die Spitzen liegen bei Vielfachen von Q/r = ' + zahl(Q / r, 1) + ': Aus der Lage der Spitzen lässt sich r ablesen, ohne alle aˣ zu berechnen.';
            zeichneQ();
        }
        function zeichneQ() {
            balken.innerHTML = '';
            var B = Math.min(256, Q), proB = Q / B, werte = new Array(B).fill(0), mark = {};
            for (var y = 0; y < Q; y++) werte[Math.floor(y / proB)] += P[y];
            gemessen.forEach(function (y) { mark[Math.floor(y / proB)] = true; });
            var mx = Math.max.apply(null, werte);
            werte.forEach(function (v, i) { balken.appendChild(h('div', { cls: mark[i] ? 'gemessen' : '', style: 'height:' + (v / mx * 100) + '%' })); });
        }
        function kettenbruch(y) {
            // Näherungsbrüche von y/Q, größter Nenner < N
            var p0 = 0, q0 = 1, p1 = 1, q1 = 0, z = y, n = Q, best = 1;
            while (n) {
                var t = Math.floor(z / n), p2 = t * p1 + p0, q2 = t * q1 + q0;
                if (q2 >= N) break;
                best = q2; p0 = p1; q0 = q1; p1 = p2; q1 = q2;
                var rest = z - t * n; z = n; n = rest;
            }
            return best;
        }
        function messen() {
            var u = Math.random(), y = 0, sum = 0;
            for (; y < Q - 1; y++) { sum += P[y]; if (sum >= u) break; }
            gemessen.push(y);
            var kand = kettenbruch(y), ok = 0;
            for (var m = 1; m <= 3 && y > 0; m++) if (modpow(a, m * kand, N) === 1) { ok = m * kand; break; }
            messListe.hidden = false;
            messListe.appendChild(h('div', { text: 'y = ' + y + ' → y/Q = ' + zahl(y / Q, 4) + ' ≈ s/' + kand + (y === 0 ? ' (y = 0 verrät nichts, noch einmal messen)' : ok === kand ? ' → Probe: a' + hoch(kand) + ' mod N = 1, also r = ' + kand + ' ✓' : ok ? ' → ' + kand + ' passt nicht, aber das Vielfache ' + ok + ': r = ' + ok + ' ✓' : ' → a' + hoch(kand) + ' mod N ≠ 1, kein Treffer, noch einmal messen') }));
            zeichneQ();
        }
        nWahl.addEventListener('change', function () { aListe(); rechne(); });
        aWahl.addEventListener('change', rechne);
        aListe(); rechne();
    }

    document.addEventListener('DOMContentLoaded', function () {
        var W = { passwort: passwort, schloss: schloss, faktor: faktor, periode: periode };
        Object.keys(W).forEach(function (k) { document.querySelectorAll('[data-' + k + ']').forEach(function (el) { try { W[k](el); } catch (e) { el.textContent = 'Werkzeug konnte nicht geladen werden: ' + e.message; } }); });
    });
})();

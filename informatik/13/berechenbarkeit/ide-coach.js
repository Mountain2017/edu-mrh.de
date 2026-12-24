/*
 * IDE-Coach – dynamische Hinweise zu einem eingebetteten Online-IDE-Projekt
 *
 *   <div class="coach" data-coach="i13-35-bruteforce"></div>   (3.3: i13-33-sortieren, 3.8: i13-38-halteproblem)
 *
 * Der Coach liest über die Zugriffsschnittstelle der Online-IDE
 * (data-java-online mit 'enableFileAccess': true, 'enableRunExitStatusAccess': true)
 *   - den aktuellen Code (getFiles),
 *   - Ausgabe, Exception (mit Datei und Zeile) und JUnit-Ergebnisse jedes Laufs,
 *   - die Fehlerliste des Compilers (aus dem IDE-Fenster)
 * und zeigt daraus eine Fortschrittsliste der TODOs und konkrete Hinweise.
 * Lösungen verrät er nicht. Die Regeln je Projekt stehen unten in REGELN.
 * Mit stapelGrenze in den Regeln hält er endlose Rekursion an (Stapel-Wächter, siehe unten).
 * Engine wie in Informatik 12 (rekursive-datenstrukturen/ide-coach.js), Regeln für Informatik 13, Lernbereich 3.
 *
 * Alles läuft im Browser, nichts verlässt den Rechner, nichts wird gespeichert.
 */
(function () {
    'use strict';

    // ---------- Hilfsfunktionen ----------
    function h(tag, attrs, kinder) {
        var e = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function (k) {
            if (k === 'text') e.textContent = attrs[k];
            else if (k === 'cls') e.className = attrs[k];
            else e.setAttribute(k, attrs[k]);
        });
        (kinder || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return e;
    }

    // Kommentare entfernen (einfach: Zeichenketten mit // oder /* sind in unseren Projekten selten)
    function ohneKommentare(code) {
        return (code || '').replace(/\/\*[\s\S]*?\*\//g, function (m) { return m.replace(/[^\n]/g, ' '); })
                           .replace(/\/\/[^\n]*/g, '');
    }

    // Rumpf einer Methode (erste Fundstelle) – für statische Prüfungen
    function methode(code, kopfMuster) {
        var c = ohneKommentare(code);
        var m = new RegExp(kopfMuster).exec(c);
        if (!m) return null;
        var i = c.indexOf('{', m.index + m[0].length - 1);
        if (i < 0) return null;
        var tiefe = 0;
        for (var j = i; j < c.length; j++) {
            if (c[j] === '{') tiefe++;
            else if (c[j] === '}') { tiefe--; if (tiefe === 0) return c.slice(i + 1, j); }
        }
        return c.slice(i + 1);
    }

    function zeileVon(code, n) {
        var z = (code || '').split('\n');
        return n >= 1 && n <= z.length ? z[n - 1] : '';
    }

    // Nur Tests, die wirklich gelaufen sind (bei normalen Programmläufen meldet die IDE
    // den Testbaum mit, aber ohne bestandene oder fehlgeschlagene Tests).
    function testsFlach(tp) {
        var erg = {};
        (function gehe(k) {
            if (!k) return;
            if (k.methodIdentifier && (k.passed + k.failed) > 0) erg[k.methodIdentifier] = k.failed === 0;
            (k.children || []).forEach(gehe);
        })(tp);
        return erg;
    }

    function idAusKonfig(div) {
        var roh = div.getAttribute('data-java-online') || '';
        var m = /'id'\s*:\s*'([^']+)'/.exec(roh);
        return m ? m[1] : null;
    }

    // ---------- Allgemeine Übersetzungen der IDE-Fehlermeldungen ----------
    // muster: RegExp auf den Meldungstext; text(m, f, ctx): Hinweis (f = Fehlerobjekt)
    var ALLGEMEIN = [
        { muster: /Erwartet wird ein Strichpunkt/, text: function () { return 'Hier fehlt vermutlich ein Semikolon ; am Ende der vorherigen Anweisung.'; } },
        { muster: /Der Datentyp (\w+) ist hier nicht definiert/, text: function (m) { return 'Eine Klasse oder ein Interface „' + m[1] + '“ gibt es nicht. Tippfehler? Groß- und Kleinschreibung beachten!'; } },
        { muster: /Der Bezeichner (\w+) ist an dieser Stelle nicht definiert/, text: function (m) { return '„' + m[1] + '“ ist hier unbekannt: Tippfehler, oder ist die Variable nur in einem anderen Block deklariert?'; } },
        { muster: /muss einen Wert vom Typ (\w+) zurückliefern/, text: function (m) { return 'Die Methode muss in jedem Zweig ein return mit einem ' + m[1] + ' haben, auch im Abbruchfall.'; } },
        { muster: /Von einer abstrakten Klasse kann man keine Objekte instanzieren/, text: function () { return 'Von einer abstrakten Klasse gibt es keine Objekte. Erzeuge ein Objekt einer Unterklasse (z. B. Knoten oder Abschluss).'; } },
        { muster: /können keine Objekte instanziiert werden/, text: function () { return 'Von einem Interface gibt es keine Objekte. Erzeuge ein Objekt einer Klasse, die das Interface implementiert.'; } },
        { muster: /Die Klasse (\w+) muss noch folgende Methoden des Interfaces\s*(\w+)\s*implementieren:\s*(.*)/, text: function (m) {
            return m[1] + ' verspricht mit „implements ' + m[2] + '“, den Vertrag zu erfüllen, hält ihn aber noch nicht ein. Es fehlt: ' + m[3] + '.'; } },
        { muster: /Die Klasse (\w+) muss noch folgende Methoden ihrer abstrakten Oberklassen implementieren:\s*(.*)/, text: function (m) {
            return 'Jede Unterklasse muss alle abstrakten Methoden überschreiben. In ' + m[1] + ' fehlt noch: ' + m[2] + '.'; } },
        { muster: /hat den Datentyp (\w+) und kann daher der Variablen auf der linken Seite \(Datentyp (\w+)\) nicht zugewiesen werden/, text: function (m) {
            return 'Rechts steht ein ' + m[1] + ', links eine Variable vom Typ ' + m[2] + '. Nicht jedes ' + m[1] + ' ist ein ' + m[2] + '. Passt der Typ der Variablen?'; } },
        { muster: /In Interfaces können nur default-Methoden/, text: function () { return 'Im Interface steht nur der Methodenkopf mit Semikolon, z. B. String gibSchluesselwert(); – ohne { }.'; } },
        { muster: /Es konnte keine passende Methode/, text: function () { return 'Eine Methode mit diesem Namen und diesen Parametertypen gibt es nicht. Prüfe Schreibweise und Typen der Parameter.'; } }
    ];

    var NULL_MELDUNG = /von null kann nicht zugegriffen werden/;

    // ---------- Regeln je Projekt ----------
    // schritte: [{ titel, erledigt(ctx) -> true/false }]
    // hinweise(ctx) -> [{ art: 'fehler'|'warnung'|'tipp'|'ok', titel, text, mehr }]
    // fehler: [{ muster, text(m, f, ctx) }]  – projektbezogene Übersetzungen, vor den allgemeinen
    // tests: { Methodenname: { titel, hinweis(ctx) } }
    var REGELN = {};


    // ===== 3.3 Projekt Sortieren: Vergleiche zählen =====
    function zaehltNachIf(code, kopf) {
        // vergleiche++ steht erst im if-Block: dann werden nur Vergleiche mit Tausch gezählt
        var r = methode(code, kopf);
        if (!r) return false;
        var v = r.search(/vergleiche\s*(\+\+|\+=|=)/), i = r.search(/\bif\s*\(/);
        return v >= 0 && i >= 0 && v > i;
    }
    REGELN['i13-33-sortieren'] = {
        titel: 'Projekt Sortieren',
        testdatei: 'SortiererTest.java',
        tests: {
            sortiertNochRichtig: { titel: 'Beide Verfahren sortieren noch richtig', hinweis: function () { return 'Du sollst nur zählen, nicht den Algorithmus ändern. Vergleiche deinen Code mit dem Ausgangsprojekt.'; } },
            bubbleVergleiche: { titel: 'J1a: Bubblesort zählt jeden Vergleich', hinweis: function (c) {
                if (zaehltNachIf(c.datei('Sortierer.java'), 'void\\s+bubblesort\\s*\\(')) return 'Dein Zähler steht im if-Block. Dann zählst du nur die Vergleiche, bei denen getauscht wird. Verglichen wird aber bei jedem Durchlauf der for-Schleife.';
                return 'Erhöhe vergleiche direkt vor dem if, also einmal je Durchlauf der for-Schleife. Bei 10 sortierten Zahlen müssen es 9 Vergleiche sein.'; } },
            einfuegenVergleiche: { titel: 'J1b: Einfügen zählt jeden Vergleich', hinweis: function (c) {
                if (zaehltNachIf(c.datei('Sortierer.java'), 'void\\s+einfuegesort\\s*\\(')) return 'Dein Zähler steht im if-Block. Auch der Vergleich, nach dem die Zahl stehen bleibt (else-Zweig), ist ein Vergleich.';
                return 'Erhöhe vergleiche in der while-Schleife direkt vor dem if. Bei 10 sortierten Zahlen: 9 Vergleiche.'; } },
            auswahlZusatz: { titel: 'J3 (Zusatz): Sortieren durch Auswählen', hinweis: function () { return 'Zwei geschachtelte Schleifen: außen i von 0 bis n − 2, innen j von i + 1 bis n − 1. Merke dir die Stelle der kleinsten Zahl und tausche nach der inneren Schleife.'; } }
        },
        schritte: [
            { titel: 'J1a: Vergleiche in Bubblesort zählen', tests: ['sortiertNochRichtig', 'bubbleVergleiche'] },
            { titel: 'J1b: Vergleiche beim Einfügen zählen', tests: ['einfuegenVergleiche'] },
            { titel: 'J3 (Zusatz): auswahlsort schreiben', tests: ['auswahlZusatz'] }
        ],
        hinweise: function (c) {
            var liste = [];
            if (c.laeuftLange) liste.push({ art: 'warnung', titel: 'Das Programm läuft lange', text: 'Die Online-IDE ist viel langsamer als echtes Java. Bei 200 Zahlen braucht Bubblesort im schlimmsten Fall 40 000 Vergleiche. Warte kurz – genau das sollst du messen.' });
            if (c.alleTestsGruen) liste.push({ art: 'ok', titel: 'Alle Tests bestanden', text: 'Trage die Zahlen auf dem Blatt ein und vergleiche mit der Sortier-Bühne. Welcher Fall ist für welches Verfahren der beste, welcher der schlimmste?' });
            return liste;
        }
    };

    // ===== 3.5 Projekt Brute Force =====
    REGELN['i13-35-bruteforce'] = {
        titel: 'Projekt Brute Force',
        testdatei: 'KnackerTest.java',
        tests: {
            hilfsmethoden: { titel: 'Hilfsmethoden unverändert', hinweis: function () { return 'mitNullen und wortNummer sind fertig. Lade sonst das Ausgangsprojekt neu.'; } },
            pinGeknackt: { titel: 'J1: PIN geknackt, kein Versuch zu viel', hinweis: function (c) {
                var r = methode(c.datei('Knacker.java'), 'String\\s+knackePin\\s*\\(');
                if (r !== null && !/for\s*\(|while\s*\(/.test(r)) return 'Du brauchst eine Schleife über alle Zahlen von 0 bis 9999. mitNullen(z, 4) macht daraus die PIN mit 4 Stellen.';
                if (r !== null && !/return\s+\w+\s*;/.test(r.replace(/return\s+null\s*;/, ''))) return 'Sobald pruefePin true liefert: sofort return mit der PIN. Sonst probierst du weiter, obwohl der Tresor schon offen ist.';
                return 'Beginnst du bei 0 (also "0000")? Und hörst du sofort auf, wenn der Tresor offen ist?'; } },
            wortGeknackt: { titel: 'J2: Passwort mit 3 Buchstaben geknackt', hinweis: function () { return 'Wie viele Wörter mit laenge Buchstaben gibt es? 26 · 26 · … (laenge-mal). Probiere alle Nummern von 0 bis Anzahl − 1 mit wortNummer(nr, laenge).'; } },
            leckGenutzt: { titel: 'J4 (Zusatz): das Leck ausnutzen', hinweis: function () { return 'Stelle für Stelle: Hänge an den bekannten Anfang nacheinander a bis z, fülle mit "a" auf 6 Buchstaben auf und frage richtigVonVorn. Wird die Zahl größer als die Position, ist der Buchstabe gefunden.'; } }
        },
        schritte: [
            { titel: 'J1: PIN knacken', tests: ['hilfsmethoden', 'pinGeknackt'] },
            { titel: 'J2: Passwort knacken', tests: ['wortGeknackt'] },
            { titel: 'J4 (Zusatz): geschwätziger Tresor', tests: ['leckGenutzt'] }
        ],
        hinweise: function (c) {
            var liste = [];
            if (c.laeuftLange) liste.push({ art: 'warnung', titel: 'Das dauert …', text: 'Bei 4 Buchstaben gibt es 26⁴ = 456 976 Passwörter, und die Online-IDE ist langsam. Warte, und miss die Zeit: Damit rechnest du auf dem Blatt hoch, wie lange 8 Buchstaben dauern würden.' });
            if (c.lauf && /nach 0 Versuchen/.test(c.lauf.output || '')) liste.push({ art: 'tipp', titel: '0 Versuche', text: 'Eine Methode liefert noch null, ohne den Tresor zu fragen. Fang mit TODO J1 an.' });
            if (c.alleTestsGruen) liste.push({ art: 'ok', titel: 'Alle Tests bestanden', text: 'Vergleiche: Wie viele Versuche brauchte das Leck für 6 Buchstaben, wie viele bräuchte Brute Force (26⁶ ≈ 309 Millionen)? Darum dürfen echte Systeme nie verraten, welcher Teil stimmt.' });
            return liste;
        }
    };

    // ===== 3.8 Projekt Halteproblem =====
    REGELN['i13-38-halteproblem'] = {
        titel: 'Projekt Trotz',
        testdatei: 'TrotzTest.java',
        stapelGrenze: 3000,
        tests: {
            trotzGegenOptimist: { titel: 'Optimist sagt „hält“ → trotz läuft endlos', hinweis: function () { return 'Der Optimist antwortet immer „hält“. Was soll trotz laut ② dann tun? Fragt trotz den Tester überhaupt (①), und passiert bei der Antwort true das Richtige?'; } },
            trotzGegenPessimist: { titel: 'Pessimist sagt „hält nie“ → trotz hört auf', hinweis: function () { return 'Bei der Antwort false darf trotz nichts tun und einfach aufhören.'; } },
            trotzFragtRichtig: { titel: 'trotz fragt nach x mit Eingabe x', hinweis: function () { return 'trotz fragt: Hält x, wenn x SICH SELBST als Eingabe bekommt? Also haeltAn(x, x), nicht haeltAn(this, x).'; } }
        },
        schritte: [
            { titel: 'J2: trotz programmieren', tests: ['trotzGegenOptimist', 'trotzGegenPessimist', 'trotzFragtRichtig'] }
        ],
        hinweise: function (c) {
            var liste = [];
            var mt = ohneKommentare(c.datei('MeinTester.java'));
            if (/\.laufe\s*\(/.test(mt)) liste.push({ art: 'warnung', titel: 'Dein Tester führt Programme aus', text: 'Ausprobieren klingt gut, aber: Bei einer Endlosschleife wartet dein Tester für immer und antwortet nie. Und bei trotz fragt trotz wieder deinen Tester, der wieder trotz startet … Das ist der Ausprobierer aus der Tester-Werkstatt.' });
            if (c.lauf && c.lauf.ueberlauf) liste.push({ art: 'fehler', titel: 'Endlose Selbstaufrufe', text: 'Hier ruft sich etwas immer wieder selbst auf, z. B. kopierer.laufe(kopierer) oder ein Tester, der trotz startet, das wieder den Tester fragt … Der Wächter der Website hat das angehalten. Auch so kann ein Programm „nie anhalten“, und ein Tester, der nur ausprobiert, kommt nie zu einer Antwort.' });
            if (c.laeuftLange) liste.push({ art: 'tipp', titel: 'trotz läuft und läuft', text: 'Was hat der Tester vorhergesagt? Steht oben „hält an“, hat er sich geirrt. Drücke ■ Stopp, wähle einen anderen Tester und probiere es noch einmal.' });
            if (c.lauf && /hält nie an\.[\s\S]*hat angehalten/.test(c.lauf.output || '')) liste.push({ art: 'tipp', titel: 'Vorhersage: „hält nie“ – und dann hält es', text: 'Der Tester hat sich geirrt, weil trotz genau das Gegenteil seiner Antwort tut. Probiere einen Tester, der „hält“ sagt.' });
            if (c.alleTestsGruen) liste.push({ art: 'ok', titel: 'trotz funktioniert', text: 'Jetzt J3 und J4: Probiere die drei Tester aus und baue in MeinTester eine möglichst schlaue Regel und setze sie im Hauptprogramm ein. Kannst du trotz überlisten?' });
            return liste;
        }
    };

    // ---------- Coach-Engine ----------
    function Coach(box) {
        this.box = box;
        this.id = box.getAttribute('data-coach');
        this.regeln = REGELN[this.id] || { titel: 'Projekt', schritte: [], hinweise: function () { return []; } };
        this.ide = null;
        this.ideDiv = null;
        this.dateien = {};
        this.fehler = [];
        this.lauf = null;
        this.tests = null;
        this.gelaufen = {};
        this.startZeit = null;
        this.laeuftLange = false;
        this.mehrOffen = {};
        this.baue();
        this.suche();
    }

    Coach.prototype.baue = function () {
        var b = this.box;
        b.textContent = '';
        b.setAttribute('aria-live', 'polite');
        var kopf = h('div', { cls: 'coach-kopf' }, [
            h('span', { cls: 'coach-titel', text: '🧭 Coach: ' + this.regeln.titel }),
            this.chipCompile = h('span', { cls: 'coach-chip', text: 'warte auf die IDE …' }),
            this.chipLauf = h('span', { cls: 'coach-chip', hidden: '' }),
            this.chipTests = h('span', { cls: 'coach-chip', hidden: '' })
        ]);
        this.knopfStart = h('button', { type: 'button', cls: 'coach-knopf', text: '▶ Programm starten', hidden: '' });
        this.knopfTests = h('button', { type: 'button', cls: 'coach-knopf', text: '✓ Tests starten', hidden: '' });
        var knoepfe = h('div', { cls: 'coach-knoepfe' }, [this.knopfStart, this.knopfTests]);
        this.schritteEl = h('ol', { cls: 'coach-schritte' });
        this.hinweiseEl = h('ul', { cls: 'coach-hinweise' });
        b.appendChild(kopf);
        b.appendChild(knoepfe);
        b.appendChild(this.schritteEl);
        b.appendChild(this.hinweiseEl);
        b.appendChild(h('p', { cls: 'coach-fuss', text: 'Der Coach liest deinen Code nur hier im Browser. Er gibt Hinweise, aber keine Lösungen – und er kann sich irren. Im Zweifel gilt, was die IDE meldet.' }));
        var self = this;
        this.knopfStart.addEventListener('click', function () { self.ausloesen('interpreter.start'); });
        this.knopfTests.addEventListener('click', function () { self.ausloesen('interpreter.startTests'); });
    };

    Coach.prototype.suche = function () {
        var self = this, versuche = 0;
        var divs = document.querySelectorAll('.java-online');
        for (var i = 0; i < divs.length; i++) if (idAusKonfig(divs[i]) === this.id) this.ideDiv = divs[i];
        if (!this.ideDiv) { this.chipCompile.textContent = 'kein passendes IDE-Fenster gefunden'; return; }
        var t = setInterval(function () {
            versuche++;
            var acc = window.online_ide_access;
            var ide = acc && acc.getIDE ? acc.getIDE(self.id) : null;
            if (ide) {
                clearInterval(t);
                self.verbinde(ide);
            } else if (versuche > 240) {
                clearInterval(t);
                self.chipCompile.textContent = 'Coach nicht verfügbar (IDE ohne Zugriffsschnittstelle)';
            }
        }, 500);
    };

    Coach.prototype.verbinde = function (ide) {
        var self = this;
        this.ide = ide;
        try {
            ide.registerOnRunExitListener(function (r) { self.nachLauf(r); });
        } catch (e) { /* Laufstatus nicht freigegeben */ }
        // Interne Funktionen nur, wenn vorhanden (Startknöpfe, Laufzeit-Überwachung)
        var intern = this.intern();
        if (intern && intern.am) {
            this.knopfStart.hidden = false;
            if (this.regeln.tests) this.knopfTests.hidden = false;
        }
        if (intern && intern.it && intern.it.eventManager && intern.it.eventManager.on) {
            try {
                intern.it.eventManager.on('start', function () {
                    self.startZeit = Date.now(); self.laeuftLange = false;
                    if (!self.testsLaufen) try { intern.it.exception = undefined; } catch (e) { /* andere IDE */ }
                });
                // auch von Hand angehalten: dann nicht mehr „läuft lange“ melden
                intern.it.eventManager.on('stop', function () { self.startZeit = null; if (self.laeuftLange) { self.laeuftLange = false; self.werte(); } });
            } catch (e) { /* ältere IDE */ }
        }
        // Testläufe erkennen: Die IDE hängt das letzte Testergebnis auch an jeden späteren Programmlauf
        try {
            var tr = this.ide.ide.getTestRunner(), starte = tr.executeTests.bind(tr);
            tr.executeTests = function (k) {
                self.testsLaufen = true;
                try { intern.it.exception = undefined; } catch (e) { /* andere IDE */ }
                return Promise.resolve(starte(k)).finally(function () { self.testsLaufen = false; });
            };
            intern.am.registerActionListener('interpreter.start', function () { self.testsLaufen = false; });
            this.erkenntTests = true;
        } catch (e) { /* andere IDE: dann zählt wie früher jeder Lauf mit Testergebnis als Testlauf */ }
        this.leseDateien();
        setInterval(function () { self.leseDateien(); self.pruefeLaufzeit(); }, 1500);
        if (this.regeln.stapelGrenze) this.waechter();
    };

    // ---------- Stapel-Wächter (nur bei Regeln mit stapelGrenze) ----------
    // Bis Dez. 2026 kannte die Online-IDE keine Grenze: Endlose Rekursion lief weiter, bis der Tab abstürzte (fast 3 GB nach 30 s).
    // Seitdem bricht sie selbst ab, aber erst bei 1 000 000 Aufrufen und ohne zu sagen, welcher Aufruf es war.
    // Der Wächter liest alle 100 ms die Aufruftiefe aus dem Interpreter, hält das Programm
    // oberhalb der Grenze an und meldet es wie Java. Interne Felder der IDE, daher alles in try.
    function wertText(v) {
        if (typeof v === 'number' || typeof v === 'boolean') return String(v);
        if (typeof v === 'string') return '"' + (v.length > 12 ? v.slice(0, 12) + '…' : v) + '"';
        if (v && typeof v.value === 'string') return wertText(v.value);
        return '…';
    }

    // „Klasse.methode“, in der eine Zeile steht (für Abbrüche der IDE, die nur Datei und Zeile nennen)
    function methodeInZeile(code, zeile, datei) {
        var teile = ohneKommentare(code).split('\n').slice(0, zeile || 0), m = null;
        for (var i = teile.length - 1; i >= 0 && !m; i--) m = /^\s*(?:(?:public|private|protected|static|final)\s+)*[\w<>\[\]]+\s+(\w+)\s*\([^)]*\)\s*\{/.exec(teile[i]);
        return m ? String(datei || '').replace(/\.java$/, '') + '.' + m[1] : 'eine Methode';
    }

    Coach.prototype.waechter = function () {
        var self = this, grenze = this.regeln.stapelGrenze;
        setInterval(function () {
            if (self.gestopptUm && Date.now() - self.gestopptUm < 1500) return;
            var i = self.intern();
            try {
                var sch = i.it.scheduler, threads = sch.getAllThreads ? sch.getAllThreads() : (sch.runningThreads || []);
                for (var k = 0; k < threads.length; k++) {
                    var th = threads[k];
                    var stapel = th && (th.frames || th.programStack), tiefe = stapel ? stapel.length : 0;      // frames: IDE ab Dez. 2026
                    if (tiefe > grenze) { self.ueberlauf(i, th, tiefe); return; }
                }
            } catch (e) { /* IDE noch nicht bereit oder andere Version */ }
        }, 100);
    };

    Coach.prototype.ueberlauf = function (i, th, tiefe) {
        var info = { tiefe: tiefe, methode: 'eine Methode', aufruf: 'unbekannt', parameter: '' };
        try {
            var ps = th.currentFrame || th.currentProgramState, p = ps.program;
            info.methode = p.methodIdentifierWithClass || info.methode;
            var start = ps.stackBase + (p.numberOfThisObjects || 0), werte = [];
            for (var j = 0; j < (p.numberOfParameters || 0); j++) werte.push(wertText(th.s[start + j]));
            info.parameter = werte.join(', ');
            info.aufruf = info.methode + '(' + info.parameter + ')';
        } catch (e) { /* Aufruf unbekannt */ }
        this.gestopptUm = Date.now();
        try {
            i.it.printManager.print('\nStackOverflowError: Mehr als ' + this.regeln.stapelGrenze.toLocaleString('de-DE') +
                ' Aufrufe warten gleichzeitig.\nZuletzt aufgerufen: ' + info.aufruf +
                '\n(Echtes Java bricht hier von selbst ab. Die Online-IDE erst nach einer Million Aufrufen, deshalb hat der Wächter der Website das Programm angehalten.)', true, '#ff5050');
        } catch (e) { /* Ausgabe nicht erreichbar */ }
        try { i.am.trigger('interpreter.stop'); } catch (e) { /* nichts */ }
        this.startZeit = null;
        this.laeuftLange = false;
        this.lauf = { output: '', exception: { message: 'StackOverflowError', file: null, line: null }, ueberlauf: info, zeit: Date.now() };
        if (this.regeln.nachLauf) this.regeln.nachLauf(this.kontext(), this.lauf);
        this.werte();
    };

    Coach.prototype.intern = function () {
        try {
            var main = this.ide && this.ide.ide;
            if (!main) return null;
            return { am: main.getActionManager && main.getActionManager(), it: main.getInterpreter && main.getInterpreter() };
        } catch (e) { return null; }
    };

    Coach.prototype.ausloesen = function (aktion) {
        var i = this.intern();
        if (!i || !i.am) return;
        try {
            if (aktion === 'interpreter.start' && !i.am.isActive('interpreter.start')) return;   // läuft schon
            i.am.trigger(aktion);
        } catch (e) { /* nichts */ }
    };

    Coach.prototype.pruefeLaufzeit = function () {
        // Nur das Grafikfenster ist noch offen, kein Thread arbeitet mehr: Das ist kein langes Programm
        try { var sch = this.intern().it.scheduler; if (sch.getAllThreads && !sch.getAllThreads().length) return; } catch (e) { /* andere IDE */ }
        if (this.startZeit && !this.laeuftLange && Date.now() - this.startZeit > 6000) {
            this.laeuftLange = true;
            this.werte();
        }
    };

    Coach.prototype.leseDateien = function () {
        var neu = {}, geaendert = false;
        try {
            this.ide.getFiles().forEach(function (f) { neu[f.getName()] = f.getText(); });
        } catch (e) { return; }
        var alt = this.dateien;
        Object.keys(neu).forEach(function (k) { if (alt[k] !== neu[k]) geaendert = true; });
        Object.keys(alt).forEach(function (k) { if (!(k in neu)) geaendert = true; });
        this.dateien = neu;
        var self = this;
        if (geaendert || !this.erstesMal) {
            this.erstesMal = true;
            clearTimeout(this.timer);
            // Der Compiler der IDE arbeitet verzögert: Fehlerliste etwas später lesen.
            this.timer = setTimeout(function () { self.fehler = self.leseFehler(); self.werte(); }, 1300);
        } else {
            var f = this.leseFehler();
            if (JSON.stringify(f) !== JSON.stringify(this.fehler)) { this.fehler = f; this.werte(); }
        }
    };

    Coach.prototype.leseFehler = function () {
        var liste = [], datei = '';
        var tab = this.ideDiv && this.ideDiv.querySelector('.jo_errorsTab');
        if (!tab) return liste;
        Array.prototype.forEach.call(tab.querySelectorAll('.jo_error-filename, .jo_error-line'), function (e) {
            if (e.classList.contains('jo_error-filename')) { datei = (e.querySelector('.jo_error-filenameText') || e).textContent.replace(/ /g, ' ').trim(); return; }   // neuere IDE: Zähl-Knöpfe neben dem Namen
            var lc = e.querySelectorAll('.jo_linecolumn');
            var cat = e.querySelector('.jo_error_category');
            var txt = e.querySelector('.jo_error-text');
            var kategorie = cat ? cat.textContent.replace(':', '').trim() : '';
            if (kategorie !== 'Fehler') return;
            var pos = e.querySelector('.jo_error-position'), pz = pos && /\[(\d+)/.exec(pos.textContent);      // neuere IDE: „[Zeile/Spalte]“
            liste.push({ file: datei, line: lc[0] ? +lc[0].textContent : pz ? +pz[1] : 0,
                         text: txt ? txt.textContent.replace(cat ? cat.textContent : '', '').trim() : e.textContent.trim() });
        });
        return liste;
    };

    Coach.prototype.kontext = function () {
        var self = this;
        var tests = this.tests || {};
        var namen = Object.keys(tests);
        return {
            dateien: this.dateien,
            datei: function (n) { return self.dateien[n] || ''; },
            zeile: function (d, n) { return zeileVon(self.dateien[d], n); },
            fehler: this.fehler,
            lauf: this.lauf,
            tests: tests,
            gelaufen: this.gelaufen,
            laeuftLange: this.laeuftLange,
            alleTestsGruen: namen.length > 0 && namen.every(function (k) { return tests[k]; })
        };
    };

    Coach.prototype.nachLauf = function (r) {
        this.startZeit = null;
        this.laeuftLange = false;
        var lauf = { output: r.output || '', exception: null, zeit: Date.now() };
        if (r.exception) {
            var ex = r.exception;
            lauf.exception = { message: ex.message || String(ex), file: ex.file && ex.file.name,
                               line: ex.range && ex.range.startLineNumber };
            lauf.exception.zeileText = zeileVon(this.dateien[lauf.exception.file], lauf.exception.line);
        }
        if (r.testProgress && (r.testProgress.passed + r.testProgress.failed) > 0 && (this.testsLaufen || !this.erkenntTests)) {
            this.tests = testsFlach(r.testProgress);
            lauf.testlauf = true;
        }
        // Endlose Rekursion, die die IDE selbst abgebrochen hat, bevor der Wächter sie gesehen hat
        if (this.regeln.stapelGrenze && lauf.exception && !lauf.testlauf && /Methodenaufrufe ineinander geschachtelt/.test(lauf.exception.message)) {
            lauf.ueberlauf = { tiefe: 1000000, methode: methodeInZeile(this.dateien[lauf.exception.file], lauf.exception.line, lauf.exception.file), aufruf: 'unbekannt', parameter: '' };
            lauf.exception.message = 'StackOverflowError';
        }
        this.lauf = lauf;
        if (this.regeln.nachLauf) this.regeln.nachLauf(this.kontext(), lauf);
        this.werte();
    };

    Coach.prototype.uebersetzeFehler = function (f, ctx) {
        var listen = (this.regeln.fehler || []).concat(ALLGEMEIN);
        for (var i = 0; i < listen.length; i++) {
            var m = listen[i].muster.exec(f.text);
            if (m) {
                var t = listen[i].text(m, f, ctx);
                if (t) return t;
            }
        }
        return null;
    };

    Coach.prototype.werte = function () {
        var ctx = this.kontext();
        var self = this;
        // Kopfzeile
        if (this.fehler.length) {
            this.chipCompile.textContent = '✗ ' + this.fehler.length + (this.fehler.length === 1 ? ' Fehler' : ' Fehler') + ' beim Kompilieren';
            this.chipCompile.className = 'coach-chip schlecht';
        } else {
            this.chipCompile.textContent = '✓ kompiliert';
            this.chipCompile.className = 'coach-chip gut';
        }
        if (this.lauf && !this.fehler.length) {
            this.chipLauf.hidden = false;
            var ex = this.lauf.exception;
            this.chipLauf.textContent = ex ? '✗ letzter Lauf: Absturz' : (this.lauf.testlauf ? 'letzter Lauf: Tests' : '✓ letzter Lauf ohne Absturz');
            this.chipLauf.className = 'coach-chip ' + (ex ? 'schlecht' : 'gut');
        } else {
            this.chipLauf.hidden = true;
        }
        if (this.regeln.tests) {
            this.chipTests.hidden = false;
            var namen = Object.keys(ctx.tests);
            if (!namen.length) {
                this.chipTests.textContent = 'Tests: noch nicht gestartet';
                this.chipTests.className = 'coach-chip';
            } else {
                var ok = namen.filter(function (k) { return ctx.tests[k]; }).length;
                this.chipTests.textContent = 'Tests: ' + ok + ' von ' + namen.length + ' bestanden';
                this.chipTests.className = 'coach-chip ' + (ok === namen.length ? 'gut' : 'mittel');
            }
        }

        // Schritte
        this.schritteEl.textContent = '';
        var naechsterGesetzt = false;
        (this.regeln.schritte || []).forEach(function (s) {
            var status;     // true, false, null (unbekannt)
            if (s.tests) {
                var bekannt = s.tests.filter(function (t) { return t in ctx.tests; });
                status = bekannt.length === s.tests.length ? s.tests.every(function (t) { return ctx.tests[t]; }) : null;
                if (status === null && bekannt.length && bekannt.some(function (t) { return !ctx.tests[t]; })) status = false;
            } else {
                try { status = !!s.erledigt(ctx); } catch (e) { status = false; }
            }
            var li = h('li', { cls: status === true ? 'erledigt' : '' });
            li.appendChild(h('span', { cls: 'coach-haken', text: status === true ? '✓' : (status === false ? '○' : '·') }));
            li.appendChild(h('span', { text: typeof s.titel === 'function' ? s.titel(ctx) : s.titel }));
            if (status !== true && !naechsterGesetzt) {
                naechsterGesetzt = true;
                li.classList.add('naechster');
                li.appendChild(h('span', { cls: 'coach-marke', text: 'nächster Schritt' }));
            }
            if (s.tests && status === false) {
                var offene = s.tests.filter(function (t) { return t in ctx.tests && !ctx.tests[t]; });
                if (offene.length) {
                    var ul = h('ul', { cls: 'coach-testliste' });
                    offene.forEach(function (t) {
                        var info = self.regeln.tests[t] || { titel: t };
                        ul.appendChild(h('li', { text: '✗ ' + info.titel }));
                    });
                    li.appendChild(ul);
                }
            }
            self.schritteEl.appendChild(li);
        });
        if (this.regeln.tests && !Object.keys(ctx.tests).length) {
            this.schritteEl.appendChild(h('li', { cls: 'coach-info', text: 'Starte die Tests (Knopf oben oder ▶ neben „@Test“ in ' + (this.regeln.testdatei || 'ListeTest.java') + '), dann zeigt der Coach, welche Teile schon funktionieren.' }));
        }

        // Hinweise sammeln: Compilerfehler, Projektregeln, fehlgeschlagene Tests
        var hinweise = [];
        var gesehen = {};
        this.fehler.slice(0, 4).forEach(function (f) {
            var t = self.uebersetzeFehler(f, ctx);
            var schluessel = f.file + f.text;
            if (gesehen[schluessel]) return;
            gesehen[schluessel] = true;
            hinweise.push({ art: 'fehler', titel: f.file + ', Zeile ' + f.line + ': ' + f.text, text: t || 'Lies die Meldung der IDE genau und schau dir die Zeile an.' });
        });
        try { hinweise = hinweise.concat(this.regeln.hinweise(ctx) || []); } catch (e) { /* Regel fehlerhaft */ }
        if (this.lauf && this.lauf.exception && !this.lauf.ueberlauf && !hinweise.some(function (x) { return x.art === 'fehler' && /Zeile/.test(x.titel); })) {
            var e = this.lauf.exception;
            hinweise.push({ art: 'fehler', titel: (e.file || 'Programm') + (e.line ? ', Zeile ' + e.line : '') + ': ' + e.message,
                            text: NULL_MELDUNG.test(e.message) ? 'Eine Variable verweist hier auf null. Welche ist es, und warum hat sie (noch) kein Objekt?' : 'Lies die Meldung und schau dir die markierte Zeile an.' });
        }
        if (this.regeln.tests && ctx.tests) {
            var erstOffen = null;
            (this.regeln.schritte || []).some(function (s) {
                if (!s.tests) return false;
                var t = s.tests.filter(function (x) { return x in ctx.tests && !ctx.tests[x]; })[0];
                if (t) { erstOffen = t; return true; }
                return false;
            });
            if (erstOffen && this.regeln.tests[erstOffen]) {
                var info = this.regeln.tests[erstOffen];
                hinweise.push({ art: 'tipp', titel: 'Test „' + info.titel + '“ schlägt fehl', text: info.hinweis(ctx) });
            }
        }

        this.hinweiseEl.textContent = '';
        if (!hinweise.length) {
            this.hinweiseEl.appendChild(h('li', { cls: 'coach-hinweis leer', text: this.lauf ? 'Keine Auffälligkeiten. Weiter mit dem nächsten Schritt!' : 'Starte das Programm, dann kann der Coach auch die Ausgabe auswerten.' }));
        }
        hinweise.slice(0, 5).forEach(function (x, i) {
            var li = h('li', { cls: 'coach-hinweis ' + x.art });
            li.appendChild(h('strong', { text: x.titel }));
            li.appendChild(h('span', { text: x.text }));
            if (x.mehr) {
                var key = x.titel;
                var mehr = h('p', { cls: 'coach-mehr', text: x.mehr });
                if (!self.mehrOffen[key]) mehr.hidden = true;
                var k = h('button', { type: 'button', cls: 'coach-mehr-knopf', text: self.mehrOffen[key] ? 'weniger' : 'mehr Hilfe' });
                k.addEventListener('click', function () {
                    self.mehrOffen[key] = !self.mehrOffen[key];
                    mehr.hidden = !self.mehrOffen[key];
                    k.textContent = self.mehrOffen[key] ? 'weniger' : 'mehr Hilfe';
                });
                li.appendChild(k);
                li.appendChild(mehr);
            }
            self.hinweiseEl.appendChild(li);
        });
    };

    function start() {
        document.querySelectorAll('[data-coach]').forEach(function (b) { b.coach = new Coach(b); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();

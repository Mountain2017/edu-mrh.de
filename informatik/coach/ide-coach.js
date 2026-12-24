/*
 * IDE-Coach, Fassung 2 – führt TODO für TODO durch ein eingebettetes Online-IDE-Projekt
 *
 *   <div class="coach2" data-coach2="i12-43-monitor"></div>
 *   Skripte: zuerst die Regeln des Themas (window.COACH_REGELN[id] = {…}), dann diese Datei; Stil coach.css.
 *   Einbettung der IDE mit 'enableFileAccess': true, 'enableRunExitStatusAccess': true.
 *
 * Was er tut
 *   - zeigt je TODO die erwarteten Teile: „im Code“ (sofort beim Tippen) und „Tests“ (nach dem Testlauf)
 *   - springt von selbst zum ersten offenen TODO; über die Reiter kann man jederzeit vor- und zurückspringen
 *     (alle Tests laufen immer zusammen, auch mehrere TODOs auf einmal werden also erkannt)
 *   - gibt EINEN wichtigsten Hinweis in Stufen, nach Vorrang: Klammerstruktur, Compilerfehler, typische
 *     Denkfehler (muster), fehlgeschlagener Test, nächster Schritt; „Zeile zeigen“ springt im Editor dorthin
 *   - verrät keine Lösung zu den Aufgaben; Codebeispiele stammen aus einem anderen Zusammenhang
 *
 * Regeln je Projekt
 *   { titel, testdatei: 'XTest.java' oder testdateien: ['TestA.java', 'TestB.java'] (je TODO eine; siehe unten), klassen: ['Kasse.java', …] (Dateien für die Strukturprüfung, Standard: alle mit einer Klasse),
 *     schritte: [{ nr: '1', titel, ziel, zusatz: true,
 *                  code:  [{ t: 'Text', ok: c => true|false }],      c = Kontext, siehe kontext() (c.dateien: Namen aller Dateien)
 *                  tests: [['methodenname', 'Text', c => 'Hinweis' | ['Stufe 1', 'Stufe 2', { code: '…' }]]],
 *                  erledigt: c => bool,                              statt tests (z. B. „dreimal gestartet“)
 *                  hilfen: ['Stufe 1', 'Stufe 2', { code: '…' }] }], wenn nichts anderes zutrifft
 *     muster: [{ schritt: '3', wenn: c => false | true | { datei, zeile }, titel, hilfen: […] }],
 *     fehler: [{ muster: RegExp, text: (m, f, c) => …, titel: 'statt der Meldung', art: 'tipp',
 *                nebenbei: ['1', '5'] }],                              bei diesen TODOs übergehen, solange dort noch Code fehlt
 *                vor den allgemeinen Übersetzungen
 *     absturz: [{ muster: RegExp, text: (m, a, c) => … }],           zu Laufzeitfehlern, a = { text, datei, zeile }
 *     fehlerGewollt: ['Hauptprogramm.java'],                         Compilerfehler dort sperren die Testknöpfe nicht (z. B. Zugriffsrechte)
 *     stapelGrenze: 5000, ueberlauf: (u, c) => ['Hinweis'],         Wächter gegen endlose Rekursion, u = { tiefe, methode: 'Knoten.add', aufruf: 'Knoten.add(…)', parameter };
 *                                                                   hält das Programm an (die IDE erst bei 1 000 000 Aufrufen); im Testlauf scheitert nur der eine Test
 *     beiStillstand: c => {}, stillstand: ['Hinweis'],              wenn sekundenlang kein Thread mehr läuft (Verklemmung, vergessenes Wecken)
 *     nachLauf: (c, lauf) => {}, abschluss: 'Text, wenn alles grün ist' }
 *
 * testdateien: Die IDE führt Tests auch dann aus, wenn ANDERE Testdateien noch nicht übersetzen (gemessen 2026-12-10). Mit einer
 * Testdatei je TODO dürfen Klassen und Methoden, die erst noch geschrieben werden, in den Tests schon vorkommen: Platzhalter sind
 * nicht nötig. Eine Testdatei mit Fehlern gilt als „wartet auf deinen Code“, nicht als Fehler der Schülerin oder des Schülers.
 *
 * Figuren mit act() halten das Programm am Laufen: Tests, die welche erzeugen, enden mit World.clear(), sonst kommt nie ein Ergebnis.
 *
 * Ereignisse: 'coach-schritt' (detail { id, nr }) je geschafftem TODO, 'coach-gruen' (detail = id), wenn alle Pflicht-TODOs fertig sind,
 * 'coach-tests-gruen' (detail = id), wenn alle Tests bestanden sind.
 * Alles läuft im Browser, nichts wird übertragen. Gemerkt wird nur c.gelaufen (localStorage 'coach2:<id>').
 */
(function () {
    'use strict';

    // ---------- Helfer ----------
    function h(tag, attrs, kinder) {
        const e = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v; else e.setAttribute(k, v); });
        (kinder || []).forEach(k => { if (k) e.append(k); });
        return e;
    }
    function knopf(text, cls, tun) { const b = h('button', { type: 'button', cls, text }); b.addEventListener('click', tun); return b; }

    // Kommentare und Texte durch Leerzeichen ersetzen, Zeilen bleiben erhalten
    function rein(code) {
        return (code || '').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])'/g, m => m.replace(/[^\n]/g, ' '));
    }
    const zeileVon = (code, pos) => code.slice(0, pos).split('\n').length;

    // =====================================================================
    //  Strukturprüfung: Klammern, Methoden außerhalb der Klasse oder ineinander
    // =====================================================================
    function struktur(code) {
        const c = rein(code), funde = [], stapel = [], zeilen = c.split('\n');
        const einzug = n => (/^ */.exec(zeilen[n - 1].replace(/\t/g, '   ')) || [''])[0].length;
        let anfang = 0, klasse = null, verdacht = null;      // verdacht: Block, dessen } weniger eingerückt ist als er selbst
        const art = kopf => {
            let m;
            if ((m = /\b(?:class|interface|enum)\s+(\w+)/.exec(kopf))) return { art: 'klasse', name: m[1] };
            if (/\bnew\s+\w+\s*\([^)]*\)\s*$/.test(kopf)) return { art: 'klasse', name: '' };
            if ((m = /(?:^|\s)(\w+)\s*\([^()]*\)\s*$/.exec(kopf)) && !/^(if|for|while|switch|catch|synchronized)$/.test(m[1]) && !/->\s*$/.test(kopf)) return { art: 'methode', name: m[1] };
            return { art: 'block', name: '' };
        };
        for (let i = 0; i < c.length; i++) {
            const z = c[i];
            if (z === ';') anfang = i + 1;
            else if (z === '{') {
                const b = Object.assign(art(c.slice(anfang, i)), { zeile: zeileVon(c, i) }), oben = stapel[stapel.length - 1];
                if (b.art === 'klasse' && !stapel.length) klasse = klasse || b;
                if (b.art === 'methode') {
                    if (!oben && klasse && klasse.ende) funde.push({ typ: 'ausserhalb', methode: b.name, zeile: b.zeile, klasse: klasse.name, ende: klasse.ende });
                    else if (oben && oben.art !== 'klasse') {
                        const aussen = stapel.slice().reverse().find(x => x.art === 'methode');
                        if (aussen) funde.push({ typ: 'verschachtelt', methode: b.name, zeile: b.zeile, aussen: aussen.name, aussenZeile: aussen.zeile });
                    }
                }
                stapel.push(b); anfang = i + 1;
            } else if (z === '}') {
                const b = stapel.pop();
                if (!b) funde.push({ typ: 'zuviel', zeile: zeileVon(c, i) });
                else {
                    const n = zeileVon(c, i);
                    if (b === klasse) klasse.ende = n;
                    if (!verdacht && /^\s*}/.test(zeilen[n - 1]) && einzug(n) < einzug(b.zeile)) verdacht = b;
                }
                anfang = i + 1;
            }
        }
        if (stapel.length) { const b = verdacht || stapel[stapel.length - 1]; funde.push({ typ: 'offen', zeile: b.zeile, was: b.art === 'klasse' ? 'die Klasse ' + b.name : b.art === 'methode' ? 'die Methode ' + b.name : 'der Block' }); }
        return funde;
    }
    function strukturHinweis(datei, f) {
        const klammer = ['Tipp: Setze den Cursor in der IDE direkt hinter eine Klammer. Das Gegenstück wird dann hervorgehoben.', 'Jede geöffnete Klammer { braucht genau eine schließende }. In einer Klasse ist die Reihenfolge immer: Klasse auf, Methode auf, Methode zu, nächste Methode auf, Methode zu, Klasse zu.'];
        if (f.typ === 'ausserhalb') return { art: 'fehler', datei, zeile: f.ende, titel: 'Die Methode ' + f.methode + ' steht außerhalb der Klasse ' + f.klasse,
            hilfen: ['Die geschweifte Klammer in Zeile ' + f.ende + ' schließt die Klasse ' + f.klasse + ' schon. Die Methode ' + f.methode + ' beginnt aber erst in Zeile ' + f.zeile + '. Sie gehört davor.',
                'Darum kennt die Methode auch die Attribute nicht: Meldungen wie „Der Bezeichner … ist nicht definiert“ sind hier nur Folgefehler. Entferne die Klammer in Zeile ' + f.ende + ', wenn sie zu viel ist, oder schiebe sie ganz ans Ende der Datei.', klammer[0]] };
        if (f.typ === 'verschachtelt') return { art: 'fehler', datei, zeile: f.zeile, titel: 'Die Methode ' + f.methode + ' steckt in der Methode ' + f.aussen,
            hilfen: ['In Zeile ' + f.zeile + ' beginnt ' + f.methode + ', aber ' + f.aussen + ' (ab Zeile ' + f.aussenZeile + ') ist noch nicht zu Ende. Vor Zeile ' + f.zeile + ' fehlt eine schließende Klammer }.',
                'In Java darf eine Methode nicht in einer anderen stehen. Prüfe in ' + f.aussen + ', ob jedes if, jede Schleife und die Methode selbst wieder geschlossen werden.', klammer[0]] };
        if (f.typ === 'zuviel') return { art: 'fehler', datei, zeile: f.zeile, titel: 'Eine schließende Klammer } zu viel', hilfen: ['Zu der Klammer in Zeile ' + f.zeile + ' gibt es keine öffnende. Vielleicht wurde weiter oben schon eine zu viel gesetzt.'].concat(klammer) };
        return { art: 'fehler', datei, zeile: f.zeile, titel: 'Es fehlt eine schließende Klammer }', hilfen: ['In Zeile ' + f.zeile + ' wird ' + f.was + ' geöffnet, aber nie geschlossen.'].concat(klammer) };
    }

    // =====================================================================
    //  Übersetzung der Compilermeldungen (Wortlaut der Online-IDE, geprüft 2026-12-10)
    // =====================================================================
    const NICHT = 'ist an dieser Stelle nicht definiert';
    const ALLGEMEIN = [
        { muster: /Operator (\S+) ist für die Typen boolean und boolean nicht geeignet/, titel: 'Hier irrt sich die IDE', art: 'info', text: m => ['Zwei Wahrheitswerte darf man mit ' + m[1] + ' verknüpfen. Diese Meldung ist ein Fehler der Online-IDE, der manchmal nach einer Änderung auftaucht. Dein Code ist an dieser Stelle in Ordnung.', 'Lade die Seite neu. Dein Code bleibt gespeichert, und die Meldung verschwindet.'] },
        { muster: /Gefunden wurde: (,|\d+)$/, text: (m, f, c) => m[1] === ',' || /\d,\d/.test(rein(c.datei(f.datei)).split('\n')[f.zeile - 1] || '') ? ['Steckt hier eine Kommazahl? In Java schreibt man sie mit Punkt, also 2.5 statt 2,5.'] : null },
        { muster: /Strichpunkt hier einfügen|Erwartet wird ein Strichpunkt/, text: (m, f) => ['Am Ende von Zeile ' + f.zeile + ' fehlt ein Semikolon ;', 'Jede Anweisung endet mit einem Semikolon. Ausnahme: Nach einem Methodenkopf oder nach if (…) folgt stattdessen {.'] },
        { muster: /nicht abstrakt, daher ist ein Strichpunkt/, text: () => ['Nach den runden Klammern im Methodenkopf steht ein Semikolon zu viel.', 'Auf den Methodenkopf folgt direkt der Rumpf in geschweiften Klammern.', { code: 'public void oeffnen() {      // kein ; vor der Klammer\n   offen = true;\n}' }] },
        { muster: /Erwartet wird ein Bezeichner.*Gefunden wurde: (\S+)/, text: m => ['An dieser Stelle müsste ein Name stehen, Java findet aber „' + m[1] + '“. Meist stimmt die Reihenfolge der Wörter nicht, oder davor ist etwas falsch geschrieben.'] },
        { muster: /fehlt der Rückgabedatentyp/, text: () => ['Im Methodenkopf fehlt der Rückgabetyp, oder die Reihenfolge der Wörter stimmt nicht.', 'Die Reihenfolge ist: public, dann (falls nötig) synchronized, dann der Rückgabetyp, dann der Name.', { code: 'public synchronized void klingeln() {\n   …\n}' }] },
        { muster: /Der Datentyp (\w+) ist hier nicht definiert/, text: m => /^synchr/i.test(m[1]) ? ['„' + m[1] + '“ ist kein Java-Wort. Vergleiche die Schreibweise genau: synchronized, mit z und am Ende -ed.'] : /^(Int|Boolean|Double|string)$/.test(m[1]) ? ['Groß- und Kleinschreibung! Einfache Datentypen schreibt man klein (int, boolean, double), String groß.'] : ['Eine Klasse „' + m[1] + '“ gibt es hier nicht. Tippfehler? Groß- und Kleinschreibung zählen.'] },
        { muster: new RegExp('Der Bezeichner (\\w+) ' + NICHT), text: (m, f, c) => {
            const aehnlich = c.aehnlich(m[1], f.datei);
            return [aehnlich ? '„' + m[1] + '“ kennt Java hier nicht. Meintest du „' + aehnlich + '“?' : '„' + m[1] + '“ ist hier unbekannt.', 'Eine Variable gilt nur in dem Block { }, in dem sie deklariert ist. Parameter stehen in den runden Klammern des Methodenkopfs, Attribute ganz oben in der Klasse.']; } },
        { muster: /muss einen Wert vom Typ (\w+) zurückliefern/, text: m => ['Die Methode verspricht im Kopf einen Wert vom Typ ' + m[1] + ', aber auf mindestens einem Weg kommt sie ohne return ans Ende.', 'Gehe alle Wege durch: Was passiert, wenn die Bedingung im if nicht stimmt? Auch dort muss ein return stehen.', { code: 'public boolean istVoll() {\n   if (anzahl == 10) {\n      return true;\n   }\n   return false;      // der Weg, wenn das if nicht zutrifft\n}' }] },
        { muster: /erwartet keinen Rückgabewert/, text: () => ['Im Kopf steht void, die Methode gibt also nichts zurück. Entferne den Wert hinter return oder ändere den Rückgabetyp, wenn die Aufgabe einen Wert verlangt.'] },
        { muster: /Vergleichsoperator == benutzen/, text: () => ['Ein einfaches = speichert einen Wert. Zum Vergleichen brauchst du == (gleich), >= (mindestens) oder < (kleiner).'] },
        { muster: /boolescher Wert erwartet|Bedingung erwartet, deren Wert true oder false/, text: () => ['In den runden Klammern von if und while muss etwas stehen, das wahr oder falsch ist, zum Beispiel ein Vergleich mit >= oder ==.'] },
        { muster: /Hier ist keine Methodendeklaration möglich/, text: () => ['Hier beginnt eine Methode, obwohl die vorige noch nicht geschlossen ist. Darüber fehlt vermutlich eine }.'] },
        { muster: /Mit dem Token \} kann der Compiler nichts anfangen|Gefunden wurde: program end/, text: () => ['Die geschweiften Klammern gehen nicht auf. Zähle: Jede { braucht genau eine }.'] },
        { muster: /weitere Methode mit der Signatur (.*) in Zeile (\d+)/, text: m => ['Diese Methode gibt es in der Klasse schon (Zeile ' + m[2] + '). Hast du den Platzhalter stehen lassen und darunter eine zweite geschrieben? Es darf nur eine geben.'] },
        { muster: /kein passender Konstruktor/, text: () => ['Es gibt die Klasse, aber keinen Konstruktor, zu dem die Werte in den Klammern passen.', 'Vergleiche Anzahl, Reihenfolge und Datentypen: Was steht hinter new in den Klammern, was erwartet der Konstruktor? Ein Konstruktor heißt genau wie die Klasse und hat keinen Rückgabetyp, auch kein void.'] },
        { muster: /Da die Oberklasse (\w+) keinen parameterlosen Konstruktor/, text: m => ['Der Konstruktor der Unterklasse muss zuerst den Konstruktor der Oberklasse ' + m[1] + ' aufrufen.', 'Das macht super(…) in der ersten Zeile. In die Klammern kommen die Werte, die der Konstruktor von ' + m[1] + ' erwartet.', { code: '// Beispiel: Fahrrad ist Unterklasse von Fahrzeug\nFahrrad(String farbeNeu) {\n   super(farbeNeu, 2);      // Farbe und Zahl der Räder\n}' }] },
        { muster: /(?:Attribut|Methode) (\w+) hat die Sichtbarkeit private/, text: m => ['„' + m[1] + '“ ist private. Nur die eigene Klasse darf darauf zugreifen.', 'Gibt es in der Klasse eine öffentliche Methode (einen Getter), die dir liefert, was du brauchst?'] },
        { muster: /kein Attribut mit dem Bezeichner (\w+)/, text: m => ['Das Objekt vor dem Punkt hat kein Attribut „' + m[1] + '“. Steht links vom Punkt wirklich ein Objekt (klein geschrieben) und nicht der Name der Klasse?', 'Prüfe auch die Schreibweise des Attributs in seiner Klasse.'] },
        { muster: /weiteres Attribut mit dem Bezeichner (\w+) in Zeile (\d+)/, text: m => ['Das Attribut „' + m[1] + '“ hast du schon in Zeile ' + m[2] + ' deklariert. Einmal genügt.'] },
        { muster: /Erwartet wird: \{ - Gefunden wurde: (\S+)/, text: m => /^ext/i.test(m[1]) ? ['Das Wort für „erbt von“ heißt extends, mit s am Ende.'] : ['Hier erwartet Java eine öffnende geschweifte Klammer {, findet aber „' + m[1] + '“.'] },
        { muster: /new Klasse\(Parameter/, text: () => ['Hinter new fehlt etwas: Bei einem Objekt gehören runde Klammern dahinter, bei einem Feld die Größe in eckigen Klammern.', { code: 'Ball b = new Ball("rot");\nint[] noten = new int[30];' }] },
        { muster: /Die Klasse (\w+) muss noch folgende Methoden (?:des Interfaces|ihrer abstrakten Oberklassen)\s*(\w*?)\s*implementieren:\s*(.*)/, text: m => ['In der Klasse ' + m[1] + ' fehlt noch: ' + m[3] + '.', 'Wer von einer abstrakten Klasse erbt oder ein Interface implementiert, verspricht, alle vorgegebenen Methoden auszuprogrammieren. Name, Parameter und Rückgabetyp müssen genau passen.'] },
        { muster: /Von einer abstrakten Klasse kann man keine Objekte|können keine Objekte instanziiert werden/, text: () => ['Von einer abstrakten Klasse oder einem Interface gibt es keine Objekte.', 'Erzeuge ein Objekt einer Klasse, die davon erbt oder es implementiert. Die Variable darf trotzdem den allgemeinen Typ haben.'] },
        { muster: /In Interfaces können nur default-Methoden/, text: () => ['Im Interface steht nur der Methodenkopf, danach ein Semikolon. Den Rumpf in { } schreibt jede Klasse, die das Interface implementiert.'] },
        { muster: /Es konnte keine passende Methode/, text: () => ['Eine Methode mit diesem Namen und diesen Parametern gibt es nicht.', 'Drei Dinge prüfen: Ist der Name genau gleich geschrieben? Stimmen Anzahl und Typ der Werte in den Klammern? Steht vor dem Punkt das richtige Objekt?'] },
        { muster: /hat den Datentyp void und kann daher/, text: () => ['Die Methode rechts gibt nichts zurück (void). Du kannst ihr Ergebnis also nicht speichern. Rufe sie einfach auf, ohne links etwas zuzuweisen.'] },
        { muster: /hat den Datentyp (\w+) und kann daher der Variablen auf der linken Seite \(Datentyp (\w+)\)/, text: m => ['Rechts steht ein Wert vom Typ ' + m[1] + ', links eine Variable vom Typ ' + m[2] + '. Das passt nicht zusammen.'] }
    ];

    // Laufzeitfehler
    const ABSTURZ = [
        { muster: /Der Index (-?\d+) liegt außerhalb.*0 \.\.\. (-?\d+)/, text: m => ['Du greifst auf die Zelle mit dem Index ' + m[1] + ' zu, es gibt aber nur die Indizes 0 bis ' + m[2] + '.', 'Das Feld hat ' + (+m[2] + 1) + ' Zellen. Weil die Zählung bei 0 beginnt, ist der letzte Index um 1 kleiner als die Zahl der Zellen. Prüfe die Bedingung der Schleife: < oder <=?'] },
        { muster: /Der Index (-?\d+) \((\d)\. Dimension\) liegt außerhalb.*0 \.\.\. (-?\d+)/, text: m => ['Das Feld hat zwei Dimensionen. ' + (m[2] === '1' ? 'In der ersten eckigen Klammer' : 'In der zweiten eckigen Klammer') + ' steht der Index ' + m[1] + ', erlaubt sind dort nur 0 bis ' + m[3] + '.', 'Sind die beiden Indizes vertauscht? Oder läuft eine der beiden Schleifen einmal zu oft?'] },
        { muster: /Der Index (-?\d+) liegt außerhalb des zulässigen Bereichs \(0 bis (-?\d+)\)/, text: m => +m[2] < 0 ? ['Die Liste ist an dieser Stelle noch leer. Es gibt kein Element mit dem Index ' + m[1] + '.'] : ['Es gibt nur die Indizes 0 bis ' + m[2] + ', gefragt war ' + m[1] + '.', 'Weil die Zählung bei 0 beginnt, ist der letzte Index um eins kleiner als die Anzahl.'] },
        { muster: /Teilen durch 0/, text: () => ['Hier wird durch 0 geteilt. Welche Variable im Nenner ist an dieser Stelle 0?', 'Kann das beim Programmablauf vorkommen? Dann prüfe vorher mit if, ob der Nenner ungleich 0 ist.'] },
        { muster: /Methodenaufrufe ineinander geschachtelt/, text: () => ['Eine Methode ruft sich immer weiter selbst auf und kommt nie zurück (endlose Rekursion).', 'Gibt es einen Fall, in dem sie sich nicht mehr selbst aufruft? Und kommt jeder Aufruf diesem Fall näher?'] },
        { muster: /null-Array/, text: () => ['Das Feld ist deklariert, aber noch nicht erzeugt. Die Variable enthält null.', 'Erst new legt die Zellen an.', { code: '// Beispiel\nint[] noten;             // nur der Name\nnoten = new int[30];     // jetzt gibt es 30 Zellen' }] },
        { muster: /von null/, text: () => ['Links vom Punkt steht eine Variable, die auf kein Objekt verweist (null).', 'Welche Variable ist es, und an welcher Stelle hätte sie mit new ein Objekt bekommen sollen? Bei Feldern: Steht in dieser Zelle schon ein Objekt?'] }
    ];

    // =====================================================================
    //  Coach
    // =====================================================================
    function Coach(box) {
        const id = box.dataset.coach2, R = (window.COACH_REGELN || {})[id];
        if (!R) { box.textContent = 'Zu diesem Projekt gibt es noch keine Regeln.'; return; }
        let standBeimStart = null, ide = null, ideDiv = null, dateien = {}, fehler = [], lauf = null, tests = null, testStand = null, gewaehlt = null, startZeit = null, lange = false, still = false, ruheSeit = null, stufe = 0, hinweisKey = '', testsLaufen = false, erkennt = false;
        let ueberlaufImTest = null, gestopptUm = 0;
        const rechnet = new Map();      // Thread → seit wann er ohne Pause rechnet
        // Beobachtetes („gestartet“, „Meldung gesehen“) übersteht das Neuladen der Seite, nur in diesem Browser
        const merkName = 'coach2:' + id, gelaufen = { starts: 0 }, gemeldet = {};
        try { Object.assign(gelaufen, JSON.parse(localStorage.getItem(merkName) || '{}')); } catch (e) { /* kein Speicher */ }
        let gemerkt = JSON.stringify(gelaufen);
        const mehrere = !!R.testdateien, testNamen = R.testdateien || (R.testdatei ? [R.testdatei] : []), istTest = n => testNamen.includes(n);
        const eigene = () => mehrere ? fehler.filter(f => !istTest(f.datei)) : fehler;                                // Fehler im Code der Schüler:innen
        const sperrt = () => eigene().filter(f => !(R.fehlerGewollt || []).includes(f.datei));
        const wartend = () => mehrere ? testNamen.filter(n => fehler.some(f => f.datei === n)) : [];                  // Testdateien, denen noch etwas fehlt
        const testOrt = name => testNamen.find(n => new RegExp('\\bvoid\\s+' + name + '\\s*\\(').test(dateien[n] || '')) || null;

        // ---------- Aufbau ----------
        const chip = h('span', { cls: 'c2-chip', text: 'warte auf die IDE …' }), chipT = h('span', { cls: 'c2-chip', text: 'Tests: noch nicht gestartet' });
        const bStart = knopf('▶ Programm starten', 'c2-knopf', () => loese('interpreter.start')), bTests = knopf('✓ Alle Tests starten', 'c2-knopf haupt', () => loese('interpreter.startTests'));
        const reiter = h('div', { cls: 'c2-reiter', role: 'group', 'aria-label': 'TODOs' }), karte = h('div', { cls: 'c2-karte' }), rat = h('div', { cls: 'c2-rat', role: 'status' }), geduld = h('p', { cls: 'c2-geduld', text: 'Rote Testdateien in der IDE sind hier kein Fehler von dir: Sie warten auf Klassen oder Methoden, die du erst noch schreibst.' });
        box.append(h('div', { cls: 'c2-kopf' }, [h('strong', { text: '🧭 Coach: ' + R.titel }), chip, chipT]), h('div', { cls: 'c2-knoepfe' }, [bStart, bTests]), geduld, reiter, karte, rat,
            h('p', { cls: 'c2-fuss', text: 'Der Coach liest deinen Code nur hier im Browser. Er kann sich irren. Im Zweifel gilt, was die IDE meldet.' }));
        const hatTests = R.schritte.some(s => s.tests);
        geduld.hidden = true;
        if (!hatTests) { chipT.hidden = true; bTests.hidden = true; }

        // ---------- Verbindung zur IDE ----------
        const intern = () => { try { return ide.ide; } catch (e) { return null; } };
        function loese(a) { try { const am = intern().getActionManager(); if (a === 'interpreter.start' && !am.isActive(a)) return; am.trigger(a); } catch (e) { /* IDE noch nicht bereit */ } }
        document.querySelectorAll('.java-online').forEach(d => { if (new RegExp("'id'\\s*:\\s*'" + id + "'").test(d.dataset.javaOnline || '')) ideDiv = d; });
        let versuche = 0;
        const warte = setInterval(() => {
            const a = window.online_ide_access && window.online_ide_access.getIDE(id);
            if (a) { clearInterval(warte); verbinde(a); } else if (++versuche > 240) { clearInterval(warte); chip.textContent = 'IDE nicht erreichbar'; }
        }, 500);
        function verbinde(a) {
            ide = a;
            // Testläufe erkennen: Die IDE hängt das letzte Testergebnis auch an jeden späteren Programmlauf
            try {
                const tr = intern().getTestRunner(), starte = tr.executeTests.bind(tr);
                tr.executeTests = async k => { testsLaufen = true; ueberlaufImTest = null; intern().getInterpreter().exception = undefined; try { return await starte(k); } finally { testsLaufen = false; } };
                intern().getActionManager().registerActionListener('interpreter.start', () => { testsLaufen = false; });
                erkennt = true;
            } catch (e) { /* andere Fassung der IDE */ }
            try { a.registerOnRunExitListener(nachLauf); } catch (e) { /* nicht freigegeben */ }
            try { intern().getInterpreter().eventManager.on('start', () => { if (!fehler.length) standBeimStart = JSON.stringify(dateien); if (!testsLaufen) gelaufen.starts++; startZeit = Date.now(); lange = false; still = false; ruheSeit = null; rechnet.clear(); setTimeout(werte, 50); if (!testsLaufen) try { intern().getInterpreter().exception = undefined; } catch (e) { /* andere Fassung */ } }); } catch (e) { /* andere Fassung */ }
            // auch von Hand angehalten (dann meldet sich der Run-Exit-Listener nicht): letzte Ausgabe merken, nichts läuft mehr
            try { intern().getInterpreter().eventManager.on('stop', () => { if (!startZeit) return; liesAusgabe(); startZeit = null; lange = still = false; ruheSeit = null; setTimeout(werte, 50); }); } catch (e) { /* andere Fassung */ }
            lies();
            setInterval(pruefeRuhe, 300);
            if (R.stapelGrenze) setInterval(waechter, 100);
            setInterval(() => { lies(); liesAusgabe(); }, 900);
        }
        // Threads des laufenden Programms (interne Felder der IDE: bis Dez. 2026 runningThreads, seitdem getAllThreads() samt wartenden).
        // Figuren mit act() zählen nicht: Bei ihnen läuft zwischen zwei Bildern kein Thread.
        function pruefeRuhe() {
            if (!startZeit) { rechnet.clear(); return; }
            try {
                const sch = intern().getInterpreter().scheduler, neu = !!sch.getAllThreads, alle = neu ? sch.getAllThreads() : sch.runningThreads, jetzt = Date.now();
                const bereit = neu ? alle.filter(t => !t.isBlocked()) : alle;
                // Rechnet derselbe Thread seit 8 s ohne Pause? Schlafen, Warten und Eingaben unterbrechen das
                rechnet.forEach((seit, t) => { if (!bereit.includes(t)) rechnet.delete(t); });
                bereit.forEach(t => { if (!rechnet.has(t)) rechnet.set(t, jetzt); });
                if (!lange && [...rechnet.values()].some(seit => jetzt - seit > 8000)) { lange = true; werte(); }
                // Verklemmung oder vergessenes Wecken: Alle Threads warten aufeinander. Die IDE meldet das nicht.
                // Ältere IDE: Schlafen sieht genauso aus, deshalb erst nach 3,5 s und vorsichtig formuliert.
                if (still || testsLaufen) return;
                if (neu ? !alle.length || !alle.every(t => t.isWaitingForOtherThread()) : sch.state !== 1 || alle.length) { ruheSeit = null; return; }
                ruheSeit = ruheSeit || jetzt;
                if (jetzt - ruheSeit > 3500) { still = true; if (R.beiStillstand) R.beiStillstand(kontext()); werte(); }
            } catch (e) { /* andere Fassung der IDE */ }
        }
        // Wächter gegen endlose Rekursion (nur mit stapelGrenze): liest die Aufruftiefe aus internen Feldern der IDE, deshalb alles in try.
        // Programm: anhalten und wie Java melden. Testlauf: nur in diesen Test eine Ausnahme werfen, die anderen Tests laufen weiter.
        function wertText(v) {
            if (typeof v === 'number' || typeof v === 'boolean') return String(v);
            if (typeof v === 'string') return '"' + (v.length > 12 ? v.slice(0, 12) + '…' : v) + '"';
            return v && typeof v.value === 'string' ? wertText(v.value) : '…';
        }
        function waechter() {
            if (!startZeit || (!testsLaufen && Date.now() - gestopptUm < 1500)) return;
            try {
                const it = intern().getInterpreter(), sch = it.scheduler;
                for (const th of sch.getAllThreads ? sch.getAllThreads() : sch.runningThreads) {
                    const stapel = th.frames || th.programStack, tiefe = stapel ? stapel.length : 0;
                    if (tiefe <= R.stapelGrenze) continue;
                    const u = { tiefe, methode: 'eine Methode', aufruf: 'unbekannt', parameter: '' };
                    try {
                        const ps = th.currentFrame || th.currentProgramState, p = ps.program, ab = ps.stackBase + (p.numberOfThisObjects || 0);
                        u.methode = p.methodIdentifierWithClass || u.methode;
                        // Oben liegt oft nur eine kurze Hilfsmethode: gesucht ist die, die sich im Stapel am häufigsten wiederholt
                        const zahl = {}, name = f => f && f.program && f.program.methodIdentifierWithClass;
                        stapel.slice(-200).map(name).filter(Boolean).forEach(n => { zahl[n] = (zahl[n] || 0) + 1; });
                        const oft = Object.keys(zahl).sort((a, b) => zahl[b] - zahl[a])[0];
                        if (oft && (zahl[oft] > 1 + (zahl[u.methode] || 0))) { u.methode = oft; u.aufruf = oft + '(…)'; throw 0; }
                        u.parameter = Array.from({ length: p.numberOfParameters || 0 }, (_, j) => wertText(th.s[ab + j])).join(', ');
                        u.aufruf = u.methode + '(' + u.parameter + ')';
                    } catch (e) { /* Aufruf unbekannt */ }
                    const grenze = R.stapelGrenze.toLocaleString('de-DE');
                    if (testsLaufen) { ueberlaufImTest = ueberlaufImTest || u; th.throwAsSoonAsPossible(th.createStackOverflowException('StackOverflowError: Mehr als ' + grenze + ' Aufrufe warten gleichzeitig, zuletzt ' + u.aufruf)); continue; }
                    gestopptUm = Date.now();
                    it.printManager.print('\nStackOverflowError: Mehr als ' + grenze + ' Aufrufe warten gleichzeitig.\nZuletzt aufgerufen: ' + u.aufruf + '\n(Echtes Java bricht hier von selbst ab. Die Online-IDE erst nach einer Million Aufrufen, deshalb hat der Wächter der Website das Programm angehalten.)', true, '#ff5050');
                    intern().getActionManager().trigger('interpreter.stop');
                    meldeUeberlauf({ output: it.printManager.getLog() || '' }, u);
                    return;
                }
            } catch (e) { /* andere Fassung der IDE */ }
        }
        function meldeUeberlauf(l, u) {
            startZeit = null; lange = false;
            lauf = Object.assign(l, { exception: null, testlauf: false, ueberlauf: u, stand: JSON.stringify(dateien) });
            if (R.nachLauf) R.nachLauf(kontext(), lauf);
            werte();
        }
        // „Klasse.methode“, in der eine Zeile steht (für Abbrüche der IDE, die nur Datei und Zeile nennen)
        function methodeInZeile(datei, zeile) {
            const z = rein(dateien[datei]).split('\n').slice(0, zeile || 0);
            for (let i = z.length - 1; i >= 0; i--) { const m = /^\s*(?:(?:public|private|protected|static|final)\s+)*[\w<>\[\]]+\s+(\w+)\s*\([^)]*\)\s*\{/.exec(z[i]); if (m) return String(datei || '').replace(/\.java$/, '') + '.' + m[1]; }
            return 'eine Methode';
        }
        // Programme mit Figuren enden nie von selbst: Ausgabe schon während des Laufs mitlesen
        function liesAusgabe() {
            if (!startZeit || testsLaufen || !erkennt) return;
            try {
                const t = intern().getInterpreter().printManager.getLog() || '';
                if (t && (!lauf || lauf.testlauf || lauf.output !== t)) { lauf = { output: t, exception: null, testlauf: false }; werte(); }
            } catch (e) { /* andere Fassung */ }
        }
        let erst = true, timer = null;
        function lies() {
            const neu = {};
            try { ide.getFiles().forEach(f => { neu[f.getName()] = f.getText(); }); } catch (e) { return; }
            const anders = JSON.stringify(neu) !== JSON.stringify(dateien);
            dateien = neu;
            if (anders || erst) { erst = false; clearTimeout(timer); timer = setTimeout(() => { fehler = liesFehler(); werte(); }, 900); return; }   // Compiler arbeitet verzögert
            const f = liesFehler();
            if (JSON.stringify(f) !== JSON.stringify(fehler)) { fehler = f; werte(); }
        }
        function liesFehler() {
            const tab = ideDiv && ideDiv.querySelector('.jo_errorsTab'), liste = [];
            let datei = '';
            // Aufbau der Fehlerliste: ältere Fassung der IDE mit .jo_linecolumn und „Fehler: …“ im Text, neuere (ab Dez. 2026) mit
            // .jo_error-filenameText (daneben Zähl-Knöpfe), .jo_error-position „[Zeile/Spalte]“ und der Art in .jo_error_category
            if (tab) tab.querySelectorAll('.jo_error-filename, .jo_error-line').forEach(e => {
                if (e.classList.contains('jo_error-filename')) { datei = (e.querySelector('.jo_error-filenameText') || e).textContent.replace(/ /g, ' ').trim(); return; }
                const t = e.querySelector('.jo_error-text'), art = e.querySelector('.jo_error_category'), zc = e.querySelectorAll('.jo_linecolumn'), pos = e.querySelector('.jo_error-position');
                const text = (t || e).textContent.trim();
                if (!(art ? /^Fehler/.test(art.textContent.trim()) : /^Fehler/.test(text))) return;
                const m = pos && /\[(\d+)/.exec(pos.textContent);
                liste.push({ datei, zeile: zc[0] ? +zc[0].textContent : m ? +m[1] : 0, text: text.replace(/^Fehler:\s*/, '') });
            });
            return liste;
        }
        function nachLauf(r) {
            startZeit = null; lange = false; still = false; ruheSeit = null;
            lauf = { output: r.output || '', exception: null, testlauf: false, stand: JSON.stringify(dateien) };
            if (r.exception) lauf.exception = { text: r.exception.message || String(r.exception), datei: r.exception.file && r.exception.file.name, zeile: r.exception.range && r.exception.range.startLineNumber };
            const tp = r.testProgress;
            if (tp && tp.passed + tp.failed > 0 && (testsLaufen || !erkennt)) {
                tests = {}; lauf.testlauf = true; testStand = JSON.stringify(dateien);
                const offen = wartend();
                if (offen.length && lauf.exception && /is not a function/.test(lauf.exception.text)) lauf.exception = null;      // so meldet die IDE Testdateien mit Fehlern
                (function gehe(k) { if (!k) return; if (k.methodIdentifier && k.passed + k.failed > 0 && !offen.includes(testOrt(k.methodIdentifier))) tests[k.methodIdentifier] = k.failed === 0; (k.children || []).forEach(gehe); })(tp);
            }
            // schneller als der Wächter: endlose Rekursion, die die IDE selbst abgebrochen hat
            if (R.stapelGrenze && lauf.exception && !lauf.testlauf && /Methodenaufrufe ineinander geschachtelt/.test(lauf.exception.text)) {
                meldeUeberlauf(lauf, { tiefe: 1000000, methode: methodeInZeile(lauf.exception.datei, lauf.exception.zeile), aufruf: 'unbekannt', parameter: '' });
                return;
            }
            if (R.nachLauf) R.nachLauf(kontext(), lauf);
            werte();
        }
        function zeige(datei, zeile) {
            try {
                const w = intern(), f = ide.getFiles().find(x => x.getName() === datei);
                if (f && w.setFileActive) w.setFileActive(f.file);
                setTimeout(() => {
                    const ed = w.getMonacoEditor(), n = ed.getModel().getLineContent(zeile).length + 1;
                    ed.revealLineInCenter(zeile); ed.setSelection({ startLineNumber: zeile, startColumn: 1, endLineNumber: zeile, endColumn: n }); ed.focus();
                }, 120);
                ideDiv.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            } catch (e) { /* andere Fassung der IDE */ }
        }

        // ---------- Kontext für die Regeln ----------
        function kontext() {
            return {
                datei: n => dateien[n] || '', code: n => rein(dateien[n]), dateien: Object.keys(dateien), tests: tests || {}, lauf, gelaufen, lange, still, fehler: eigene(), wartend: wartend(),
                // Rumpf bzw. Kopf einer Methode, z. B. c.rumpf('Kasse.java', 'kassieren')
                rumpf(n, name) {
                    const c = rein(dateien[n]), m = new RegExp('\\b' + name + '\\s*\\([^()]*\\)\\s*\\{').exec(c);
                    if (!m) return '';
                    let t = 1, j = m.index + m[0].length;
                    const a = j;
                    for (; j < c.length && t; j++) { if (c[j] === '{') t++; else if (c[j] === '}') t--; }
                    return c.slice(a, j - 1);
                },
                kopf(n, name) { const m = new RegExp('[^;{}]*\\b' + name + '\\s*\\([^()]*\\)\\s*\\{').exec(rein(dateien[n])); return m ? m[0] : ''; },
                zeile(n, re) { const c = rein(dateien[n]), m = re.exec(c); return m ? zeileVon(c, m.index + (m[0].match(/^\s*/) || [''])[0].length) : 0; },
                aehnlich(w, n) {
                    const alle = [...new Set(rein(dateien[n]).match(/[A-Za-z_]\w*/g) || [])].filter(x => x !== w && Math.abs(x.length - w.length) <= 2 && w.length > 2);
                    const abstand = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let v = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, v + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1)); v = t; } } return d[b.length]; };
                    return alle.map(x => [abstand(w, x), x]).filter(x => x[0] <= (w.length > 5 ? 2 : 1)).sort((a, b) => a[0] - b[0]).map(x => x[1])[0] || null;
                }
            };
        }
        const pruefe = (f, c) => { try { return f(c); } catch (e) { return false; } };
        // Stand eines TODOs: { fertig, ok, gesamt, teile: [{ t, ok: true|false|null, alt }] }
        function stand(s, c) {
            const alt = tests && testStand !== JSON.stringify(dateien);
            const teile = (s.code || []).map(x => ({ t: x.t, ok: !!pruefe(x.ok, c), art: 'code' }))
                .concat((s.tests || []).map(x => ({ t: x[1], ok: tests && x[0] in tests ? tests[x[0]] : null, alt, art: 'test', name: x[0], wartet: mehrere && wartend().includes(testOrt(x[0])) })))
                .map(x => x.wartet ? Object.assign(x, { ok: null }) : x);
            if (s.erledigt) teile.push({ t: typeof s.ziel2 === 'function' ? s.ziel2(c) : (s.ziel2 || 'erledigt'), ok: !!pruefe(s.erledigt, c), art: 'lauf' });
            return { teile, ok: teile.filter(x => x.ok === true).length, gesamt: teile.length, fertig: teile.length > 0 && teile.every(x => x.ok === true) };
        }

        // ---------- Der wichtigste Hinweis ----------
        function hinweise(s, st, c) {
            const liste = [];
            const fehlt = testNamen.filter(n => !(n in dateien)), meine = eigene();
            // Die IDE meldet nach einem Start manchmal Fehler, obwohl genau dieser Code gerade fehlerfrei gelaufen ist. Nach der nächsten Änderung sind sie weg.
            if (meine.length && standBeimStart === JSON.stringify(dateien)) return [{ art: 'warnung', titel: 'Wahrscheinlich ein Fehlalarm der IDE', hilfen: ['Genau dieser Code ist gerade noch gelaufen, also kann er übersetzt werden. Tippe in deinem Code irgendwo ein Leerzeichen, dann prüft die IDE neu.', 'Bleibt die Meldung danach stehen, ist der Fehler echt.'] }];
            Object.keys(dateien).filter(n => !istTest(n) && /\b(class|interface)\s+\w+/.test(rein(dateien[n]).slice(0, 4000))).forEach(n => {
                const f = struktur(dateien[n]);
                if (f.length && meine.length) liste.push(strukturHinweis(n, f[0]));
            });
            // Schreibfehler zuerst, Folgefehler im Hauptprogramm zuletzt
            const rang = f => (/Erwartet wird|Gefunden wurde|Strichpunkt/.test(f.text) ? 0 : 2) + (f.datei === 'Hauptprogramm.java' ? 1 : 0);
            meine.slice().sort((a, b) => rang(a) - rang(b)).forEach(f => {
                if (istTest(f.datei) && meine.some(x => !istTest(x.datei))) return;
                let stufen = null, regel = null;
                (R.fehler || []).concat(ALLGEMEIN).some(x => { const m = x.muster.exec(f.text); if (m) { stufen = x.text(m, f, c); regel = x; } return !!stufen; });      // erste passende Regel, Projektregeln zuerst
                if (stufen && regel.nebenbei && regel.nebenbei.includes(s.nr) && st.teile.some(x => x.art === 'code' && !x.ok)) return;      // Baustelle eines anderen TODOs
                if (stufen && regel.titel) { liste.push({ art: regel.art || 'tipp', datei: f.datei, zeile: f.zeile, titel: regel.titel, hilfen: stufen }); return; }
                liste.push({ art: 'fehler', datei: f.datei, zeile: f.zeile, titel: f.datei + ', Zeile ' + f.zeile + ': ' + f.text,
                    hilfen: ['Fahre in der IDE mit der Maus über die rot unterringelte Stelle in Zeile ' + f.zeile + '. Dort steht die Meldung, manchmal mit einem Vorschlag zur Reparatur.'].concat(stufen || ['Lies Zeile ' + f.zeile + ' Zeichen für Zeichen und auch die Zeile darüber. Oft liegt der Fehler dort.']), folge: true });
            });
            if (liste.length) return liste;
            if (still) (R.muster || []).forEach(m => { const t = pruefe(m.wenn, c); if (t) liste.push({ art: 'warnung', titel: 'Alles steht still. ' + m.titel, hilfen: typeof m.hilfen === 'function' ? m.hilfen(c) : m.hilfen, datei: t.datei, zeile: t.zeile }); });
            if (still) liste.push({ art: 'warnung', titel: 'Nichts geht mehr: Alle Threads stehen still', hilfen: (R.stillstand || []).concat(['Seit einigen Sekunden arbeitet kein Thread mehr. Wahrscheinlich warten alle aufeinander oder darauf, geweckt zu werden. Halte das Programm mit dem Quadrat ■ an.', 'Frage dich für jeden Thread: Worauf wartet er, und wer müsste ihn wecken oder etwas freigeben?']) });
            else if (lange) liste.push({ art: 'warnung', titel: 'Das Programm rechnet schon sehr lange', hilfen: ['Seit mehr als 8 Sekunden rechnet es ohne Pause. Endet eine Schleife nicht? Prüfe: Kann ihre Bedingung irgendwann falsch werden, und ändert sich in der Schleife etwas daran?', 'Halte das Programm mit dem Quadrat ■ an. Nur wenn es wirklich viel zu rechnen hat, lohnt sich das Warten.'] });
            if (lauf && lauf.stand && lauf.stand !== JSON.stringify(dateien)) { lauf.exception = null; lauf.ueberlauf = null; }      // Code seitdem geändert
            const endlos = lauf && lauf.ueberlauf || (ueberlaufImTest && tests && testStand === JSON.stringify(dateien) && st.teile.some(x => x.art === 'test' && x.ok === false) && ueberlaufImTest);
            if (endlos) liste.push({ art: 'fehler', titel: 'StackOverflowError: ' + endlos.methode + ' endet nicht', hilfen: ['Beim Anhalten warteten ' + endlos.tiefe.toLocaleString('de-DE') + ' Aufrufe gleichzeitig' + (endlos.aufruf === 'unbekannt' ? '.' : ', zuletzt ' + endlos.aufruf + '.')]
                .concat(R.ueberlauf && R.ueberlauf(endlos, c) || ['Wird die Abbruchbedingung irgendwann erreicht? Und kommt jeder Aufruf ihr näher?'], 'Echtes Java bricht nach einigen Tausend wartenden Aufrufen von selbst ab, weil der Speicher für den Aufrufstapel voll ist. Hier übernimmt das der Wächter der Website.') });
            if (lauf && lauf.exception && !(lauf.testlauf && mehrere) && !(endlos && /StackOverflow/.test(lauf.exception.text))) liste.push({ art: 'fehler', datei: lauf.exception.datei, zeile: lauf.exception.zeile, titel: 'Absturz' + (lauf.exception.zeile ? ' in ' + lauf.exception.datei + ', Zeile ' + lauf.exception.zeile : '') + ': ' + lauf.exception.text, hilfen: absturzText(lauf.exception, c) || [/null/.test(lauf.exception.text) ? 'Eine Variable verweist hier auf kein Objekt (null). Welche ist es, und wo hätte sie einen Wert bekommen sollen?' : 'Schau dir die Zeile an: Welche Werte haben die Variablen dort gerade?'] });
            (R.muster || []).filter(m => !m.schritt || m.schritt === s.nr).forEach(m => {
                const t = pruefe(m.wenn, c);
                if (t) liste.push({ art: m.art || 'tipp', titel: m.titel, hilfen: typeof m.hilfen === 'function' ? m.hilfen(c) : m.hilfen, datei: t.datei, zeile: t.zeile });
            });
            // Passt ein typischer Denkfehler, erklärt er „rechnet sehr lange“ und interne Fehler der IDE besser: nach vorn damit
            const m0 = liste.findIndex(x => (x.art === 'tipp') && !/^(StackOverflow|Absturz)/.test(x.titel));
            if (m0 > 0 && liste.slice(0, m0).every(x => /rechnet schon sehr lange$|Interner Fehler/.test(x.titel))) liste.unshift(liste.splice(m0, 1)[0]);
            if (liste.length) return liste;
            const rot = st.teile.find(x => x.art === 'test' && x.ok === false && !x.alt);
            const wartet = st.teile.find(x => x.wartet), codeDa = st.teile.filter(x => x.art === 'code').every(x => x.ok);
            const codeFehlt = st.teile.find(x => x.art === 'code' && !x.ok);
            if (rot && !codeFehlt && mehrere && lauf && lauf.testlauf && lauf.exception) liste.push({ art: 'tipp', datei: istTest(lauf.exception.datei) ? null : lauf.exception.datei, zeile: istTest(lauf.exception.datei) ? 0 : lauf.exception.zeile,
                titel: 'Beim Testen abgestürzt: ' + lauf.exception.text, hilfen: absturzText(lauf.exception, c) || ['Starte auch das Hauptprogramm und vergleiche: Tritt der Fehler dort ebenfalls auf?'] });
            if (rot) {
                const t = s.tests.find(x => x[0] === rot.name), e = t[2] && t[2](c);
                liste.push({ art: 'tipp', titel: 'Noch nicht erfüllt: ' + rot.t, hilfen: (codeFehlt ? ['Im Code fehlt noch: ' + codeFehlt.t.replace(/^\S* ?[①-⑨] /, '') + '.'] : []).concat(e || s.hilfen || []) });
            } else if (wartet && schreibweise(testOrt(wartet.name), c)) {
                const [soll, ist] = schreibweise(testOrt(wartet.name), c);
                liste.push({ art: 'tipp', titel: 'Fast richtig geschrieben: „' + ist + '“', hilfen: ['Erwartet wird „' + soll + '“. Vergleiche Buchstabe für Buchstabe, auch Groß- und Kleinschreibung. Für Java sind das zwei verschiedene Namen.'] });
            } else if (wartet && codeDa && s.code) {
                const ort = testOrt(wartet.name), f = fehler.find(x => x.datei === ort), zeile = f ? (dateien[ort] || '').split('\n')[f.zeile - 1] || '' : '';
                liste.push({ art: 'tipp', datei: ort, zeile: f && f.zeile, titel: 'Fast: Der Test findet deinen Code noch nicht', hilfen: ['Der Test in ' + ort + ' benutzt deine Klasse so: ' + zeile.trim(),
                    'Vergleiche genau: Heißt bei dir alles gleich (Groß- und Kleinschreibung)? Passen Anzahl, Reihenfolge und Datentypen der Parameter? Passt der Rückgabetyp?', f ? 'Die IDE meldet dazu: ' + f.text : ''] });
            } else if (st.fertig) liste.push({ art: 'gut', titel: 'Geschafft: ' + (s.kurz || 'TODO ' + s.nr), hilfen: [s.lob || 'Alles, was hier erwartet wird, klappt.'] });
            else if (st.teile.length > 1 && st.teile.every(x => x.ok === true || x.art === 'lauf') && !st.teile.some(x => x.alt)) liste.push({ art: 'info', titel: 'Code und Tests passen. Jetzt das Programm starten', hilfen: ['Es fehlt noch: ' + st.teile.find(x => x.art === 'lauf').t + '.'].concat(s.hilfen || []) });
            else if (!s.code && !wartet && st.teile.some(x => x.ok === null)) liste.push({ art: 'info', titel: 'Jetzt testen', hilfen: ['Klicke oben auf „Alle Tests starten“.'] });
            else if (codeDa && !wartet && st.teile.some(x => x.art === 'test' && (x.ok === null || x.alt))) liste.push({ art: 'info', titel: 'Sieht gut aus. Jetzt testen!', hilfen: ['Im Code ist alles da, was man sehen kann. Ob es auch richtig rechnet, zeigen die Tests: „Alle Tests starten“.'] });
            else if (fehlt.length && codeDa && s.tests) liste.push({ art: 'info', titel: 'Du hast noch die ältere Fassung dieses Projekts', hilfen: ['In deiner IDE fehlen die Testdateien. Sie kommen, wenn du unter der IDE auf „Code Reset“ klickst. Achtung: Dabei geht dein bisheriger Code verloren. Speichere ihn vorher als Datei oder kopiere ihn heraus.'] });
            else liste.push({ art: 'info', titel: s.zusatz ? 'Zusatzaufgabe' : 'Als Nächstes: ' + s.titel, hilfen: s.hilfen || ['Lies den Kommentar beim TODO im Code.'] });
            return liste;
        }

        // Sucht zu einem Namen, den der Test nicht findet, einen fast gleichen im Code der Schüler:innen
        function schreibweise(ort, c) {
            const meine = Object.keys(dateien).filter(n => !istTest(n)), zeilen = rein(dateien[ort]).split('\n'), da = w => meine.some(n => new RegExp('\\b' + w + '\\b').test(rein(dateien[n])));
            for (const f of fehler.filter(x => x.datei === ort)) for (const m of (zeilen[f.zeile - 1] || '').matchAll(/\.\s*(\w+)|\bnew\s+(\w+)/g)) {
                const w = m[1] || m[2];
                if (w.length < 4 || da(w)) continue;
                for (const n of meine) { const x = c.aehnlich(w, n); if (x) return [w, x]; }
            }
            return null;
        }
        function absturzText(a, c) {
            let t = null;
            (R.absturz || []).concat(ABSTURZ).some(x => { const m = x.muster.exec(a.text); if (m) t = x.text(m, a, c); return !!t; });
            return t;
        }

        // ---------- Anzeige ----------
        function werte() {
            const c = kontext(), alle = R.schritte.map(s => stand(s, c)), pflicht = R.schritte.map((s, i) => [s, alle[i]]).filter(x => !x[0].zusatz);
            if (JSON.stringify(gelaufen) !== gemerkt) { gemerkt = JSON.stringify(gelaufen); try { localStorage.setItem(merkName, gemerkt); } catch (e) { /* kein Speicher */ } }
            const nf = eigene().length;
            chip.textContent = nf ? '✗ ' + nf + ' Fehler im Code' : '✓ dein Code kompiliert';
            chip.className = 'c2-chip ' + (nf ? 'schlecht' : 'gut');
            geduld.hidden = !wartend().length;
            bTests.disabled = sperrt().length > 0; bStart.disabled = nf > 0;
            if (tests) {
                const n = Object.keys(tests), ok = n.filter(k => tests[k]).length, alt = testStand !== JSON.stringify(dateien), w = wartend().length;
                chipT.textContent = alt ? 'Code geändert: neu testen' : 'Tests: ' + ok + ' von ' + n.length + ' bestanden' + (w ? ', weitere warten auf deinen Code' : '');
                if (n.length && ok === n.length && !alt && !w && !gemeldet.tests) { gemeldet.tests = true; window.dispatchEvent(new CustomEvent('coach-tests-gruen', { detail: id })); }
                chipT.className = 'c2-chip ' + (alt ? '' : ok === n.length ? 'gut' : 'mittel');
            }
            R.schritte.forEach((s, i) => { if (alle[i].fertig && !gemeldet[s.nr]) { gemeldet[s.nr] = true; if (gewaehlt === s.nr) gewaehlt = null; window.dispatchEvent(new CustomEvent('coach-schritt', { detail: { id, nr: s.nr } })); } });
            if (pflicht.every(x => x[1].fertig) && !gemeldet.alle) { gemeldet.alle = true; window.dispatchEvent(new CustomEvent('coach-gruen', { detail: id })); }

            let offen = alle.findIndex((x, i) => !x.fertig && !R.schritte[i].zusatz);
            if (sperrt().length) {      // Tests lassen sich gerade nicht starten: weiter zum ersten TODO, bei dem noch Code fehlt
                const k = alle.findIndex((x, i) => !R.schritte[i].zusatz && x.teile.some(y => y.art === 'code' && !y.ok));
                if (k >= 0) offen = k;
            }
            else if (offen >= 0 && !R.schritte[offen].code && !R.schritte[offen].tests) {      // reine Beobachtungsaufgabe offen, aber an einem TODO wird schon gearbeitet: dort helfen
                const code = x => x.teile.filter(y => y.art === 'code'), rot = x => x.teile.some(y => y.art === 'test' && y.ok === false);
                const k = alle.findIndex((x, j) => j > offen && !x.fertig && code(x).some(y => y.ok) && (rot(x) || (code(x).every(y => y.ok) && x.teile.some(y => y.art === 'test' && y.ok === null))));
                if (k >= 0) offen = k;
            }
            let i = gewaehlt !== null ? R.schritte.findIndex(s => s.nr === gewaehlt) : offen >= 0 ? offen : R.schritte.length - 1;
            if (i < 0) i = 0;
            const s = R.schritte[i], st = alle[i];
            reiter.textContent = '';
            R.schritte.forEach((x, k) => {
                const a = alle[k], b = knopf((a.fertig ? '✓ ' : '') + (x.kurz || 'TODO ' + x.nr) + (x.zusatz ? ' ⭐' : ''), 'c2-tab' + (a.fertig ? ' fertig' : a.ok ? ' teils' : ''), () => { gewaehlt = x.nr; werte(); });
                b.setAttribute('aria-pressed', String(k === i));
                b.append(h('small', { text: a.ok + '/' + a.gesamt }));
                reiter.append(b);
            });
            if (gewaehlt !== null && offen >= 0 && offen !== i) reiter.append(knopf('↩ zum ersten offenen TODO', 'c2-link', () => { gewaehlt = null; werte(); }));

            karte.textContent = '';
            karte.append(h('h4', { text: (s.kurz || 'TODO ' + s.nr) + ': ' + s.titel }), s.ziel ? h('p', { text: s.ziel }) : '');
            const ul = h('ul', { cls: 'c2-teile' });
            st.teile.forEach(t => ul.append(h('li', { cls: t.ok === true ? 'ok' : t.ok === false && !(t.art === 'code') && !t.alt ? 'rot' : '' }, [
                h('span', { cls: 'c2-haken', text: t.ok === true ? '✓' : t.ok === false && t.art === 'test' ? '✗' : '○' }), h('span', { text: t.t }),
                h('small', { text: t.art === 'code' ? 'im Code' : t.art === 'lauf' ? '' : t.wartet ? 'Test, wartet auf deinen Code' : t.ok === null ? 'Test, noch nicht gestartet' : t.alt ? 'Test, vor deiner letzten Änderung' : 'Test' })])));
            karte.append(ul);

            const liste = hinweise(s, st, c), x = liste[0], key = s.nr + x.titel;
            if (key !== hinweisKey) { hinweisKey = key; stufe = 0; }
            rat.textContent = ''; rat.className = 'c2-rat ' + x.art;
            rat.append(h('strong', { text: x.titel }));
            const hilfen = (x.hilfen || []).filter(Boolean);
            hilfen.slice(0, stufe + 1).forEach(t => rat.append(typeof t === 'string' ? h('p', { text: t }) : h('pre', { text: t.code })));
            const kn = h('div', { cls: 'c2-knoepfe' });
            if (x.zeile) kn.append(knopf('👁 Zeile ' + x.zeile + ' zeigen', 'c2-link', () => zeige(x.datei, x.zeile)));
            if (stufe + 1 < hilfen.length) kn.append(knopf(typeof hilfen[stufe + 1] === 'string' ? 'Mehr Hilfe' : 'Ähnliches Beispiel zeigen', 'c2-link', () => { stufe++; werte(); }));
            rat.append(kn);
            if (liste.length > 1) rat.append(h('p', { cls: 'c2-weitere', text: x.art === 'fehler' ? 'Dazu ' + (liste.length - 1) + (liste.length === 2 ? ' weitere Meldung.' : ' weitere Meldungen.') + ' Behebe zuerst diesen Fehler, die anderen sind oft nur Folgen davon.' : '' }));
            if ((x.art === 'gut' || x.art === 'info') && !(tests && testStand !== JSON.stringify(dateien)) && pflicht.every(y => y[1].fertig) && R.abschluss) rat.append(h('p', { cls: 'c2-fertig', text: '🎉 ' + R.abschluss }));
        }
        box.coach = { struktur, werte, stand: () => ({ dateien, fehler, tests }) };
    }

    window.IDE_COACH = { struktur };
    const los = () => document.querySelectorAll('[data-coach2]').forEach(b => new Coach(b));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();

/*
 * Regeln des IDE-Coachs für Kapitel 4 (Nebenläufige Prozesse). Aufbau: Kopf von ../../coach/ide-coach.js
 * Codebeispiele in den Hilfen immer aus einem anderen Zusammenhang, nie die Lösung der Aufgabe.
 */
window.COACH_REGELN = window.COACH_REGELN || {};

// ===== 4.2 Kasse: nur ausführen und beobachten =====
window.COACH_REGELN['i12-42-kasse'] = {
    titel: 'Projekt Kasse', testdatei: 'KasseTest.java',
    nachLauf(c, lauf) {
        const m = /Soll:\s+(\d+)[\s\S]*In der Kasse:\s+(\d+)/.exec(lauf.output);
        if (!m || lauf.testlauf) return;
        if (+m[1] >= 5000) c.gelaufen.viele = (c.gelaufen.viele || 0) + 1;
        else c.gelaufen.wenige = (c.gelaufen.wenige || 0) + 1;
    },
    schritte: [
        { nr: '5b', kurz: 'Aufgabe 5b', titel: 'Dreimal mit 5000 Gästen starten', ziel: 'Schreibe erst deine Vorhersage auf, dann starte.', ziel2: c => 'mit 5000 Gästen gestartet: ' + Math.min(3, c.gelaufen.viele || 0) + ' von 3', erledigt: c => c.gelaufen.viele >= 3,
            hilfen: ['Klicke auf „Programm starten“ und notiere, was in der Kasse ist.', 'Jeder Start liefert einen anderen Wert. Das ist kein Fehler der IDE, sondern genau das, worum es geht.'] },
        { nr: '5c', kurz: 'Aufgabe 5c', titel: 'Mit wenigen Gästen starten', ziel: 'Ändere im Hauptprogramm gaeste auf 10.', ziel2: 'mit wenigen Gästen gestartet', erledigt: c => c.gelaufen.wenige >= 1,
            hilfen: ['Die Zahl steht ganz oben im Hauptprogramm: int gaeste = 5000;'] },
        { nr: '5d', kurz: 'Tests', titel: 'Die Tests befragen', ziel: 'Starte alle Tests. Zwei werden grün, einer bleibt rot. Warum gerade dieser?', zusatz: true,
            tests: [['einKoch', 'Ein Koch allein, 5000 Gäste'], ['zweiKoecheWenigeGaeste', 'Zwei Köche, je 10 Gäste'],
                ['zweiKoecheVieleGaeste', 'Zwei Köche, je 5000 Gäste', () => ['Dieser Test muss hier rot bleiben: Er deckt die Race Condition auf. Du hast nichts falsch gemacht.', 'Nur dieser Test lässt die Köche lange genug gleichzeitig arbeiten. Wer nur die ersten beiden Tests schreibt, hält das Programm für richtig. In Station 4.3 machst du ihn grün.']]] }
    ],
    muster: [{ schritt: '5b', wenn: c => c.lauf && /Soll:\s+(\d+)/.test(c.lauf.output) && +/Soll:\s+(\d+)/.exec(c.lauf.output)[1] < 5000, titel: 'Das waren zu wenige Gäste', hilfen: ['Stelle gaeste wieder auf 5000. Mit wenigen Gästen siehst du den Fehler nicht, das ist erst Aufgabe 5c.'] }]
};

// ===== 4.3 Monitor =====
(function () {
    const K = 'Kasse.java', KO = 'Koch.java';
    const kr = c => c.rumpf(K, 'kassieren'), ar = c => c.rumpf(K, 'auszahlen'), run = c => c.rumpf(KO, 'run');
    const gesperrt = (c, name) => /\bsynchronized\b/.test(c.kopf(K, name)) || /^\s*synchronized\s*\(/.test(c.rumpf(K, name));
    const liest = r => /=\s*(?:this\s*\.\s*)?stand\b/.test(r), schreibt = r => /(?:^|[\s.;{}])stand\s*(?:[-+]?=)(?!=)/.test(r);
    window.COACH_REGELN['i12-43-monitor'] = {
        titel: 'Projekt Monitor', testdatei: 'KasseTest.java',
        abschluss: 'Alle TODOs sind fertig. Deine Kasse ist ein Monitor: Egal wie viele Threads kommen, kein Euro geht verloren.',
        schritte: [
            { nr: '1', titel: 'Die Kasse rechnet selbst', ziel: 'kassieren(betrag) erhöht den Stand in drei Schritten. Noch ohne Schutz.',
                code: [{ t: '① kassieren liest den Stand', ok: c => liest(kr(c)) || /stand\s*\+=/.test(kr(c)) }, { t: '② betrag wird dazugerechnet', ok: c => /\+\s*betrag\b|\bbetrag\s*\+|\+=\s*betrag/.test(kr(c)) }, { t: '③ der neue Stand wird gespeichert', ok: c => schreibt(kr(c)) }],
                tests: [['einmalKassieren', 'Einmal 7 € kassieren', () => ['Nach kassieren(7) ist der Stand nicht 7. Wird der neue Wert am Ende wirklich im Attribut stand gespeichert?']],
                    ['mehrmalsKassieren', 'Mehrmals kassieren, Anfangsstand 20 €', () => ['Der alte Stand geht verloren. Zählst du den betrag zum bisherigen Stand dazu, oder überschreibst du ihn?']]],
                hilfen: ['Die drei Schritte kennst du aus Station 4.2. Dort standen sie im Koch, jetzt wandern sie in die Kasse. Die Kasse kommt direkt an ihr Attribut stand, sie braucht kein getStand().', 'Du brauchst zwei lokale Variablen vom Typ int, eine für den gelesenen und eine für den neuen Wert.', { code: '// Beispiel: ein Kilometerzähler\npublic void fahre(int strecke) {\n   int vorher = kilometer;\n   int nachher = vorher + strecke;\n   kilometer = nachher;\n}' }] },
            { nr: '2', titel: 'Der Koch benutzt die Kasse', ziel: 'In der Schleife ruft der Koch für jeden Gast einmal kassieren auf.',
                code: [{ t: 'run() ruft kasse.kassieren(…) auf', ok: c => /\bkasse\s*\.\s*kassieren\s*\(/.test(run(c)) }, { t: 'der Aufruf steht in der Schleife', ok: c => /for\s*\([^{]*\)\s*\{[^}]*kassieren\s*\(/.test(run(c)) }],
                tests: [['kochBedientAlleGaeste', 'Ein Koch bedient 50 Gäste', c => /kassieren\s*\(\s*gaeste\s*\)/.test(run(c)) ? ['Du kassierst in jedem Durchgang für alle Gäste auf einmal. Jeder Gast zahlt 1 €.'] : c.tests.einmalKassieren === false ? ['Dieser Test braucht auch TODO 1: Solange kassieren nichts speichert, bleibt die Kasse leer.'] : ['Wie oft wird kassieren aufgerufen, und mit welchem Betrag? 50 Gäste zu je 1 € ergeben 50 €.']]],
                hilfen: ['Der Koch hat einen Verweis auf die Kasse: das Attribut kasse. Über den Punkt rufst du ihre Methoden auf.', { code: '// Beispiel: ein Läufer und seine Stoppuhr\nfor (int i = 0; i < runden; i++) {\n   uhr.zaehleRunde(1);\n}' }] },
            { nr: '3', titel: 'Nur einer zur gleichen Zeit', ziel: 'Schütze den kritischen Abschnitt in kassieren mit dem Monitor der Kasse.',
                code: [{ t: 'kassieren ist mit synchronized geschützt', ok: c => gesperrt(c, 'kassieren') }],
                tests: [['zweiThreadsKassieren', 'Zwei Threads kassieren 100 000 €', c => c.tests.einmalKassieren === false ? ['Dieser Test braucht auch TODO 1: kassieren speichert noch nichts.'] : gesperrt(c, 'kassieren') ? ['Geschützt ist die Methode, aber es fehlt trotzdem Geld. Liegen Lesen, Rechnen und Schreiben alle drei im geschützten Teil?'] : ['Es geht Geld verloren: Zwei Threads lesen denselben alten Stand, genau wie in 4.2. Welcher Teil darf nicht unterbrochen werden?']],
                    ['verschiedeneBetraege', 'Verschiedene Beträge gleichzeitig', () => ['Auch mit verschiedenen Beträgen darf nichts verloren gehen. Ist wirklich die ganze Methode geschützt?']]],
                hilfen: ['Im Labor hast du vor dem Lesen gesperrt und nach dem Schreiben freigegeben. In Java genügt dafür ein einziges Wort im Methodenkopf.', 'Das Wort steht zwischen public und dem Rückgabetyp. Java sperrt dann beim Betreten der Methode und gibt am Ende automatisch frei.', { code: '// Beispiel: ein Aufzug, in dem immer nur eine Person Platz hat\npublic synchronized void fahre(int stockwerk) {\n   …\n}' }] },
            { nr: '4', titel: 'Auszahlen, aber sicher', ziel: 'auszahlen(betrag) prüft, ob genug Geld da ist, und zahlt nur dann aus.',
                code: [{ t: 'es wird geprüft, ob genug Geld da ist', ok: c => /if\s*\([^)]*(stand|alt)[^)]*betrag|if\s*\([^)]*betrag[^)]*(stand|alt)/.test(ar(c)) }, { t: 'der Stand wird verringert', ok: c => /-\s*betrag|-=\s*betrag/.test(ar(c)) && schreibt(ar(c)) }, { t: 'true und false werden zurückgegeben', ok: c => /return\s+true/.test(ar(c)) && /return\s+false/.test(ar(c)) }, { t: 'auszahlen ist mit synchronized geschützt', ok: c => gesperrt(c, 'auszahlen') }],
                tests: [['auszahlenGenugGeld', '30 € aus 50 €: true, Rest 20 €', () => ['Genug Geld ist da, also muss die Methode den Stand verringern und true liefern.', 'Nach einem return ist die Methode zu Ende. Alles, was noch passieren soll, muss davor stehen.']],
                    ['auszahlenGenauAlles', '50 € aus 50 €: true, Rest 0 €', () => ['Wenn genau so viel da ist, wie gebraucht wird, reicht das auch. Größer oder größer gleich?']],
                    ['auszahlenZuWenigGeld', '60 € aus 50 €: false, Stand bleibt', () => ['Es ist zu wenig Geld da: nichts ändern und false liefern.']],
                    ['zweiThreadsZahlenAus', 'Zwei Threads zahlen gleichzeitig aus', c => gesperrt(c, 'auszahlen') ? ['Prüfen und Abziehen müssen beide im geschützten Teil liegen.'] : ['Beide Threads prüfen: „genug da“. Dann ziehen beide ab. Zwischen Prüfen und Abziehen darf niemand dazwischenkommen. Was fehlt also im Kopf?']]],
                hilfen: ['Beginne mit der Prüfung: Ist stand mindestens so groß wie betrag? Nur dann wird abgezogen und true geliefert.', 'Hinter dem if steht schon return false; das ist der Weg für „zu wenig Geld“.', { code: '// Beispiel: Plätze in einem Boot\npublic synchronized boolean einsteigen(int personen) {\n   if (frei >= personen) {\n      frei = frei - personen;\n      return true;\n   }\n   return false;\n}' }] }
        ],
        muster: [
            { schritt: '1', wenn: c => /\bbetrag\s*=(?!=)/.test(kr(c)) && { datei: K, zeile: c.zeile(K, /\bbetrag\s*=(?!=)/) }, titel: 'Du veränderst den Parameter betrag', hilfen: ['betrag ist nur der übergebene Wert. Er verschwindet am Ende der Methode. Merken soll sich die Kasse den neuen Stand, also muss links vom = das Attribut stand stehen.'] },
            { schritt: '1', wenn: c => /\bint\s+stand\b/.test(kr(c)) && { datei: K, zeile: c.zeile(K, /\bint\s+stand\s*=/) }, titel: 'Hier entsteht eine zweite Variable namens stand', hilfen: ['Mit int davor legst du eine neue lokale Variable an. Sie verdeckt das Attribut und ist nach der Methode weg. Lass das int weg, um das Attribut zu ändern.'] },
            { schritt: '1', wenn: c => /=\s*(?:this\s*\.\s*)?stand\s*-\s*betrag/.test(kr(c)), titel: 'Minus statt plus', hilfen: ['Beim Kassieren kommt Geld in die Kasse dazu.'] },
            { schritt: '2', wenn: c => /getStand|setStand/.test(run(c)) && { datei: KO, zeile: c.zeile(KO, /\w+\s*\.\s*(?:get|set)Stand/) }, titel: 'Der Koch rechnet noch selbst', hilfen: ['Die Kasse rechnet jetzt selbst, der Koch sagt ihr nur den Betrag. Ein einziger Aufruf genügt.', 'So liegt der ganze kritische Abschnitt an einer Stelle, nämlich in der Kasse. Nur dort kannst du ihn in TODO 3 schützen.'] },
            { schritt: '2', wenn: c => /\bKasse\s*\.\s*kassieren/.test(run(c)) && { datei: KO, zeile: c.zeile(KO, /\bKasse\s*\.\s*kassieren/) }, titel: 'Klasse oder Objekt?', hilfen: ['Kasse (groß) ist die Klasse, kasse (klein) das Objekt. Methoden rufst du am Objekt auf.'] },
            { schritt: '3', wenn: c => /synchronized/.test(c.code(KO)) && { datei: KO, zeile: c.zeile(KO, /synchronized/) }, titel: 'Die Sperre hängt am falschen Objekt', hilfen: ['synchronized in der Klasse Koch sperrt das Objekt Koch. Sepp schließt dann nur sich selbst ab und Max nur sich selbst.', 'Das sind zwei verschiedene Schlüssel, wie in Mission 2 des Labors. Beide müssen sich an derselben Sperre treffen: am gemeinsamen Objekt, der Kasse.'] },
            { schritt: '3', wenn: c => /synchronized/.test(c.kopf(K, 'getStand')) && !gesperrt(c, 'kassieren'), titel: 'getStand allein zu schützen reicht nicht', hilfen: ['Dann ist nur das Lesen geschützt. Zwischen Lesen und Schreiben kann weiterhin jemand dazwischenkommen.'] },
            { schritt: '3', wenn: c => /stand\s*\+=|stand\s*=\s*(?:this\s*\.\s*)?stand\s*\+/.test(kr(c)) && !gesperrt(c, 'kassieren'), titel: 'Eine Zeile ist nicht sicherer als drei', hilfen: ['In dieser Online-IDE geht mit einer einzigen Zeile nichts verloren, das ist eine Eigenheit der IDE. In echtem Java schon: Auch stand = stand + betrag besteht aus Lesen, Rechnen und Schreiben.', 'Verlass dich also nicht auf den grünen Test, sondern schütze die Methode.'] },
            { schritt: '4', wenn: c => /return\s+(true|false)\s*;\s*(?!\s*[}])\S/.test(ar(c).replace(/\}\s*else\s*\{/g, '}')) && { datei: K, zeile: c.zeile(K, /return\s+(?:true|false)\s*;\s*(?!\s*[}])\S/) }, titel: 'Nach return geht es nicht weiter', hilfen: ['return beendet die Methode sofort. Die Anweisungen dahinter werden nie ausgeführt. Stelle sie vor das return.'] },
            { schritt: '4', wenn: c => c.tests.zweiThreadsZahlenAus === true && !gesperrt(c, 'auszahlen'), art: 'warnung', titel: 'Alle Tests grün, und trotzdem nicht sicher', hilfen: ['Bei diesem Testlauf ist zufällig niemand dazwischengekommen. auszahlen ist aber noch nicht geschützt. Grüne Tests beweisen nicht, dass es keine Race Condition gibt.', 'Zwischen der Prüfung und dem Abziehen darf kein anderer Thread an die Kasse. Wie hast du das bei kassieren gelöst?'] },
            { schritt: '4', wenn: c => /while\s*\(/.test(ar(c)), titel: 'Warten ist hier noch nicht gefragt', hilfen: ['Ist zu wenig Geld da, antwortet die Methode sofort mit false. Wie man wartet, bis etwas da ist, kommt in Station 4.4.'] }
        ],
        fehler: [{ muster: /Gefunden wurde: synchronized/, text: () => ['Das Wort synchronized steht an der falschen Stelle. Es gehört direkt hinter public, vor den Rückgabetyp.', { code: '// Beispiel\npublic synchronized void klingeln() {\n   …\n}' }] },
            { muster: /Es konnte keine passende Methode/, text: (m, f, c) => f.datei === KO && /setStand/.test(c.code(KO)) ? ['setStand gibt es nicht mehr: Die Kasse lässt niemanden mehr von außen den Stand setzen. Benutze kassieren.'] : null }]
    };
})();

// ===== 4.4 Ausgabetheke =====
(function () {
    const T = 'Theke.java', A = 'Ausgabe.java';
    const ab = c => c.rumpf(T, 'ablegen'), ho = c => c.rumpf(T, 'holen'), run = c => c.rumpf(A, 'run');
    const vor = (r, was) => { const i = r.search(was); return i < 0 ? r : r.slice(0, i); }, nach = (r, was) => { const i = r.search(was); return i < 0 ? '' : r.slice(i); };
    const SCHLEIFE = /while\s*\([^;{]*\)\s*\{?\s*wait\s*\(\s*\)/;
    const halle = { code: '// Beispiel: ein Parkhaus. Wer einfahren will, wartet, solange kein Platz frei ist.\nwhile (frei == 0) {\n   wait();\n}\nfrei--;' };
    window.COACH_REGELN['i12-44-theke'] = {
        titel: 'Projekt Ausgabetheke', testdatei: 'ThekeTest.java',
        abschluss: 'Alle TODOs sind fertig. Deine Theke löst das Erzeuger-Verbraucher-Problem: Niemand stellt auf eine volle Theke, niemand greift ins Leere, und keiner fragt pausenlos nach.',
        stillstand: ['Einer wartet mit wait(), aber niemand weckt ihn. Schau dir TODO 3 an: Wann hat sich auf der Theke etwas geändert?'],
        schritte: [
            { nr: '1', titel: 'Warten, solange voll', ziel: 'Wer ablegen will, wartet, solange kein Platz frei ist.',
                code: [{ t: 'es wird geprüft, ob die Theke voll ist', ok: c => /size\s*\(\s*\)/.test(vor(ab(c), /teller\s*\.\s*add\s*\(/)) && /plaetze/.test(vor(ab(c), /teller\s*\.\s*add\s*\(/)) }, { t: 'gewartet wird mit wait() in einer Schleife', ok: c => SCHLEIFE.test(vor(ab(c), /teller\s*\.\s*add\s*\(/)) }],
                tests: [['ablegenMitPlatz', 'Mit freiem Platz sofort ablegen', () => ['Auf der Theke ist Platz, trotzdem wird nicht abgelegt. Ist deine Bedingung vielleicht umgekehrt?']], ['ablegenWartetBeiVollerTheke', 'Kein dritter Teller auf zwei Plätze', () => ['Der dritte Teller landet trotzdem auf der Theke. Wartet der Thread vor teller.add(…), und stimmt die Bedingung für „voll“?']]],
                hilfen: ['Voll ist die Theke, wenn so viele Teller darauf stehen, wie es Plätze gibt. teller.size() liefert die Anzahl.', 'In der Regel-Werkstatt war „solange es nicht geht: warten“ die sichere Regel. In Java sind das eine Schleife mit Bedingung und der Aufruf wait().', halle] },
            { nr: '2', titel: 'Warten, solange leer', ziel: 'Wer holen will, wartet, solange nichts da ist.',
                code: [{ t: 'es wird geprüft, ob die Theke leer ist', ok: c => /size\s*\(\s*\)|isEmpty\s*\(\s*\)/.test(vor(ho(c), /removeFirst/)) }, { t: 'gewartet wird mit wait() in einer Schleife', ok: c => SCHLEIFE.test(vor(ho(c), /removeFirst/)) }],
                tests: [['holenInDerRichtigenReihenfolge', 'Zuerst abgelegt, zuerst geholt', () => ['Geholt wird nicht der erste Teller. Hast du an der Zeile mit removeFirst() etwas geändert?']], ['holenWartetBeiLeererTheke', 'Auf leerer Theke warten', () => ['Es wird geholt, obwohl nichts da ist. removeFirst() stürzt bei einer leeren Liste ab. Wartet der Thread vorher?']]],
                hilfen: ['Das ist das Gegenstück zu TODO 1. Was muss gelten, damit man nicht holen kann?', 'Das Warten muss vor der Zeile mit removeFirst() stehen.', halle] },
            { nr: '3', titel: 'Bescheid sagen', ziel: 'Nach jeder Änderung werden alle Wartenden geweckt, beim Ablegen und beim Holen.',
                code: [{ t: 'ablegen weckt nach dem Ablegen', ok: c => /notify(All)?\s*\(/.test(nach(ab(c), /teller\s*\.\s*add\s*\(/)) }, { t: 'holen weckt nach dem Holen', ok: c => /notify(All)?\s*\(/.test(nach(ho(c), /removeFirst/)) }, { t: 'geweckt werden alle', ok: c => /notifyAll/.test(ab(c)) && /notifyAll/.test(ho(c)) }],
                tests: [['ablegenWeckt', 'Ein neuer Teller weckt die Ausgabe', () => ['Lea schläft weiter, obwohl ein Teller da ist. Wer müsste ihr Bescheid sagen?']], ['holenWeckt', 'Ein freier Platz weckt den Koch', c => c.tests.ablegenWartetBeiVollerTheke === false ? ['Dieser Test braucht auch TODO 1: Noch wartet beim Ablegen niemand.'] : ['Der Koch schläft weiter, obwohl ein Platz frei geworden ist. Was fehlt in holen?']], ['vierThreadsEinPlatz', 'Vier Threads, ein einziger Platz', c => /\bif\s*\([^;{]*\)\s*\{?\s*wait/.test(ab(c) + ho(c)) ? ['Nach dem Aufwachen kann die Theke schon wieder voll oder leer sein. Ein if prüft nur einmal.'] : /notify\s*\(/.test(ab(c) + ho(c)) ? ['notify() weckt nur einen, und das kann der Falsche sein. Denk an Mission 3 der Regel-Werkstatt.'] : ['Nicht alle Teller kommen an. Sind TODO 1, 2 und 3 alle erledigt?']]],
                hilfen: ['Wer mit wait() schläft, wacht nicht von selbst auf. Nach welcher Zeile hat sich auf der Theke etwas geändert?', 'Es gibt notify() (weckt irgendeinen) und notifyAll() (weckt alle). In Mission 3 hast du gesehen, welche Regel sicher ist.', { code: '// Beispiel: Parkhaus, ein Auto fährt hinaus\nfrei++;\nnotifyAll();' }] },
            { nr: '4', titel: 'Lea gibt aus', ziel: 'Die Ausgabe holt so viele Teller, wie in anzahl steht.',
                code: [{ t: 'run() ruft theke.holen() auf', ok: c => /theke\s*\.\s*holen\s*\(/.test(run(c)) }, { t: 'der Aufruf steht in einer Schleife', ok: c => /(for|while)\s*\([^{]*\)\s*\{[^}]*holen\s*\(/.test(run(c)) }],
                tests: [['ausgabeHoltAlle', 'Drei Teller, Lea holt alle drei', () => ['Nach Leas Arbeit stehen noch Teller da. Wie oft läuft deine Schleife?']], ['ausgabeHoltNichtZuViele', 'Lea holt nur zwei von drei', () => ['Lea holt zu viele oder zu wenige. Prüfe Anfang und Ende der Schleife.']]],
                hilfen: ['Die Klasse Koch macht fast dasselbe, nur in die andere Richtung. Vergleiche die beiden run-Methoden.', 'holen() liefert einen Text. Speichere ihn in einer Variablen und gib ihn aus.', { code: '// Beispiel: Briefe aus einem Postfach nehmen\nfor (int i = 0; i < 5; i++) {\n   String brief = postfach.entnehmen();\n   println("Post: " + brief);\n}' }] }
        ],
        muster: [
            { wenn: c => /\bif\s*\([^;{]*\)\s*\{?\s*wait\s*\(/.test(ab(c) + '\n' + ho(c)) && { datei: T, zeile: c.zeile(T, /if\s*\([^;{]*\)\s*\{?\s*wait/) }, titel: 'Nur einmal geprüft', hilfen: ['Mit if prüfst du nur vor dem Einschlafen. Zwischen Wecken und Aufwachen kann aber jemand anderes schneller gewesen sein.', 'Erinnere dich an Mission 2: Kim war schneller als Lea. Nach dem Aufwachen muss noch einmal geprüft werden. Welche Anweisung prüft immer wieder?'] },
            { schritt: '1', wenn: c => /size\s*\(\s*\)\s*(<|!=)\s*plaetze[^{;]*\)\s*\{?\s*wait/.test(ab(c)), titel: 'Die Bedingung ist umgekehrt', hilfen: ['Du wartest, solange noch Platz ist. Gewartet werden soll aber, solange die Theke voll ist.'] },
            { schritt: '2', wenn: c => /size\s*\(\s*\)\s*(>\s*0|!=\s*0|>=\s*1)[^{;]*\)\s*\{?\s*wait/.test(ho(c)), titel: 'Die Bedingung ist umgekehrt', hilfen: ['Du wartest, solange etwas da ist. Gewartet werden soll aber, solange die Theke leer ist.'] },
            { wenn: c => /while\s*\([^;{]*\)\s*(\{\s*\}|;)/.test(ab(c) + ho(c)), titel: 'Die Schleife dreht sich im Kreis', hilfen: ['Eine leere Schleife fragt pausenlos nach. Und weil der Thread dabei die Sperre behält, kann nie jemand etwas an der Theke ändern: Das Programm hängt.', 'Im Rumpf fehlt der Aufruf, der den Thread schlafen legt und die Sperre solange freigibt.'] },
            { wenn: c => /sleep\s*\(/.test(ab(c) + ho(c)) && { datei: T, zeile: c.zeile(T, /Thread\s*\.\s*sleep/) }, titel: 'sleep ist nicht wait', hilfen: ['Thread.sleep behält beim Schlafen die Sperre der Theke. Alle anderen kommen dann nicht hinein und können nichts ändern.', 'wait() gibt die Sperre frei, solange der Thread schläft. Das ist der entscheidende Unterschied.'] },
            { schritt: '3', wenn: c => /notify(All)?\s*\(/.test(vor(ab(c), /teller\s*\.\s*add\s*\(/)) || (/notify(All)?\s*\(/.test(vor(ho(c), /removeFirst/))), titel: 'Zu früh geweckt', hilfen: ['Du weckst, bevor sich etwas geändert hat. Erst ablegen oder holen, dann Bescheid sagen.'] },
            { schritt: '3', wenn: c => /return[^;]*;\s*notify/.test(ho(c)), titel: 'Nach return geht es nicht weiter', hilfen: ['return beendet die Methode sofort. Das Wecken muss davor stehen.'] },
            { schritt: '3', wenn: c => /notify\s*\(\s*\)/.test(ab(c) + ho(c)), titel: 'Geweckt wird nur einer', hilfen: ['notify() weckt irgendeinen Wartenden. Ist es der Falsche, schläft er gleich wieder ein, und alle anderen schlafen weiter.', 'In Mission 3 der Regel-Werkstatt ist genau das passiert.'] },
            { wenn: c => !/synchronized/.test(c.kopf(T, 'ablegen')) || !/synchronized/.test(c.kopf(T, 'holen')), titel: 'Der Schutz der Theke fehlt', hilfen: ['ablegen und holen müssen synchronized bleiben. Nur wer die Sperre hat, darf wait() und notifyAll() aufrufen, sonst bricht das Programm ab.'] }
        ]
    };

    // ===== 4.5 Philosophen (freiwillig) =====
    const PH = 'Philosoph.java', r5 = c => c.rumpf(PH, 'run');
    window.COACH_REGELN['i12-45-philosophen'] = {
        titel: 'Projekt Philosophen', testdatei: 'PhilosophenTest.java',
        abschluss: 'Keine Verklemmung mehr: Weil alle nach derselben Regel greifen, kann kein Kreis entstehen.',
        stillstand: ['Verklemmt! Fünf Philosophen halten je eine Gabel und warten auf die nächste. Die IDE meldet das nicht, es sieht nur so aus, als würde nichts passieren. Halte das Programm mit dem Quadrat ■ an.'],
        beiStillstand: c => { c.gelaufen.verklemmt = true; },
        nachLauf: (c, lauf) => { if (/Alle sind satt/.test(lauf.output)) c.gelaufen.satt = true; },
        schritte: [
            { nr: 'A', kurz: 'Aufgabe 6a', titel: 'Die Verklemmung erleben', ziel: 'Starte das Programm und warte ein paar Sekunden. Was siehst du in der Ausgabe?', ziel2: 'Verklemmung beobachtet', erledigt: c => c.gelaufen.verklemmt || c.gelaufen.satt, hilfen: ['Klicke auf „Programm starten“ und warte etwa vier Sekunden, auch wenn scheinbar nichts geschieht.'] },
            { nr: '1', titel: 'Feste Reihenfolge', ziel: 'Alle greifen zuerst nach der Gabel mit der kleineren Nummer.',
                code: [{ t: 'die Nummern der Gabeln werden verglichen', ok: c => (r5(c).match(/getNummer\s*\(\s*\)/g) || []).length >= 2 && /[<>]/.test(r5(c).replace(/i\s*<\s*mahlzeiten/, '')) }, { t: 'erste und zweite werden, wenn nötig, getauscht', ok: c => /erste\s*=\s*rechts/.test(r5(c)) && /zweite\s*=\s*links/.test(r5(c)) }],
                tests: [['einerIsstAllein', 'Einer isst allein, Gabeln danach frei', () => ['Allein am Tisch klappt es nicht mehr. Sind erste und zweite wirklich zwei verschiedene Gabeln?']], ['zweiAmTisch', 'Zwei am Tisch', () => ['Schon zu zweit gibt es eine Verklemmung: Beide greifen nach verschiedenen Gabeln zuerst.']], ['fuenfAmTisch', 'Fünf am Tisch', () => ['Bei wem ist die rechte Gabel die mit der kleineren Nummer? Genau er muss anders herum greifen.']]],
                hilfen: ['Bei den ersten vier Philosophen hat die linke Gabel die kleinere Nummer. Beim fünften liegt rechts die Gabel 0. Was muss bei ihm anders sein?', 'Vergleiche links.getNummer() mit rechts.getNummer(). Ist die rechte kleiner, vertausche die beiden Variablen.', { code: '// Beispiel: Überweisung, immer zuerst das Konto mit der kleineren Nummer sperren\nKonto k1 = von;\nKonto k2 = nach;\nif (nach.getNummer() < von.getNummer()) {\n   k1 = nach;\n   k2 = von;\n}' }] }
        ],
        muster: [
            { schritt: '1', wenn: c => /erste\s*=\s*rechts/.test(r5(c)) && !/zweite\s*=\s*links/.test(r5(c)), titel: 'Zweimal dieselbe Gabel', hilfen: ['Du änderst nur erste. Dann sind erste und zweite beide die rechte Gabel, und der Philosoph wartet auf sich selbst.'] },
            { schritt: '1', wenn: c => /Gabel\s+erste\s*=\s*rechts/.test(r5(c)) && !/getNummer/.test(r5(c)), titel: 'Jetzt greifen alle zuerst rechts', hilfen: ['Damit ist nur die Richtung des Kreises umgedreht. Alle machen wieder dasselbe, und es kann wieder jeder eine Gabel halten.'] },
            { schritt: '1', wenn: c => !/sleep/.test(r5(c)), titel: 'Ohne Pause ist der Fehler nur versteckt', hilfen: ['Ohne das Nachdenken kommt die Verklemmung seltener vor, möglich ist sie trotzdem. Lass die Pause stehen und ändere die Reihenfolge.'] }
        ]
    };
})();

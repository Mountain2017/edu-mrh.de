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
                tests: [['zweiThreadsKassieren', 'Zwei Threads kassieren 10 000 €', c => c.tests.einmalKassieren === false ? ['Dieser Test braucht auch TODO 1: kassieren speichert noch nichts.'] : gesperrt(c, 'kassieren') ? ['Geschützt ist die Methode, aber es fehlt trotzdem Geld. Liegen Lesen, Rechnen und Schreiben alle drei im geschützten Teil?'] : ['Es geht Geld verloren: Zwei Threads lesen denselben alten Stand, genau wie in 4.2. Welcher Teil darf nicht unterbrochen werden?']],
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

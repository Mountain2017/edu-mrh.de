/*
 * Regeln des IDE-Coachs für Informatik 10, Java (Stationen 2.0 bis 2.7). Aufbau: Kopf von ../../coach/ide-coach.js
 * Codebeispiele in den Hilfen immer aus einem anderen Zusammenhang, nie die Lösung der Aufgabe.
 * Je TODO eine eigene Testdatei (testdateien): So laufen fertige Tests schon, während andere Klassen noch fehlen.
 */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {};
    const H = 'Hauptprogramm.java';

    // ---------- Helfer ----------
    // einmal gesehen, bleibt gesehen (für Beobachtungsaufgaben)
    const merk = (c, name, jetzt) => { if (jetzt) c.gelaufen[name] = true; return !!c.gelaufen[name]; };
    const lief = c => c.lauf && !c.lauf.testlauf ? c.lauf.output : '';
    const anzahl = (text, re) => (text.match(re) || []).length;
    // Attribute einer Klasse: alles auf der obersten Ebene, Methodenrümpfe ausgeblendet
    function attribute(code) {
        let t = 0, aussen = '';
        for (const z of code) { if (z === '{') { t++; aussen += t === 1 ? z : ';'; } else if (z === '}') { t--; } else if (t <= 1 || z === '\n') aussen += z; }
        const liste = [], re = /(?:^|[;{\n])\s*(public\s+|private\s+|protected\s+)?(static\s+final\s+)?(\w+(?:\s*\[\s*\])*)\s+(\w+)\s*(=[^;]*)?;/g;
        let m;
        while ((m = re.exec(aussen))) { re.lastIndex--; if (!/^(return|new|package|import)$/.test(m[3])) liste.push({ sicht: (m[1] || '').trim(), konstante: !!m[2], typ: m[3].replace(/\s/g, ''), name: m[4], wert: (m[5] || '').slice(1).trim() }); }
        return liste;
    }
    const attr = (c, datei, name) => attribute(c.code(datei)).find(a => a.name === name);
    const starten = (text, hilfe) => ({ ziel2: 'Programm gestartet', erledigt: c => c.gelaufen.starts > 0, hilfen: [text].concat(hilfe || []) });
    const ort = (c, datei, re) => ({ datei, zeile: c.zeile(datei, re) });

    // =====================================================================
    //  2.0 Wiederholung OOP
    // =====================================================================
    R['j10-20-dreieck'] = {
        titel: 'Projekt Dreieck', abschluss: 'Die Vorhersage ist geprüft und der Fehler behoben. Jetzt fehlt nur noch die Objektkarte auf dem Blatt.',
        schritte: [
            { nr: '1', kurz: 'Vorhersage', titel: 'Erst vorhersagen, dann starten', ziel: 'Schreibe deine Vorhersage auf das Blatt. Starte erst danach.', ziel2: 'Programm gestartet', erledigt: c => merk(c, 'start', /Umfang/.test(lief(c))),
                hilfen: ['Lies zuerst den Konstruktor: Welchen Wert bekommt seitenlaenge? Danach gibUmfang(): Was wird gerechnet?'] },
            { nr: '2', kurz: 'Fehler', titel: 'Den Umfang richtig berechnen', ziel: 'Das Programm läuft, rechnet aber falsch. Finde den Denkfehler.', ziel2: 'die Ausgabe stimmt', erledigt: c => merk(c, 'neun', /ist:\s*9\b/.test(lief(c))),
                hilfen: ['Die IDE meldet keinen Fehler, denn der Code ist gültiges Java. Falsch ist die Rechnung: ein Logikfehler.', 'Zu welcher Figur würde diese Rechnung passen? Wie viele Seiten hat ein Dreieck?'] },
            { nr: '3', kurz: 'Methode', titel: 'gibSeitenlaenge() ergänzen', ziel: 'Die Methode gibt die Seitenlänge auf der Konsole aus.',
                code: [{ t: 'Dreieck hat eine Methode gibSeitenlaenge()', ok: c => c.kopf('Dreieck.java', 'gibSeitenlaenge') }, { t: 'sie gibt das Attribut seitenlaenge aus', ok: c => /print(ln)?\s*\([^;]*\bseitenlaenge\b/.test(c.rumpf('Dreieck.java', 'gibSeitenlaenge')) }, { t: 'das Hauptprogramm ruft sie auf', ok: c => /\bd1\s*\.\s*gibSeitenlaenge\s*\(\s*\)/.test(c.code(H)) }],
                hilfen: ['Nimm gibUmfang() als Muster: Methodenkopf, geschweifte Klammern, eine Anweisung im Rumpf.', 'Die Methode gehört in die Klasse Dreieck, also vor die letzte schließende Klammer. Aufgerufen wird sie im Hauptprogramm.', { code: '// Beispiel aus einer Klasse Lampe\nvoid gibHelligkeit() {\n   println(helligkeit);\n}\n\n// im Hauptprogramm\nlampe1.gibHelligkeit();' }] }
        ],
        muster: [
            { schritt: '2', wenn: c => /seitenlaenge\s*=\s*4/.test(c.code('Dreieck.java')) && ort(c, 'Dreieck.java', /seitenlaenge\s*=\s*4/), titel: 'Die Seitenlänge ist nicht das Problem', hilfen: ['3 ist eine gültige Seitenlänge. Falsch ist, wie der Umfang daraus berechnet wird.'] },
            { schritt: '3', wenn: c => /\bint\s+gibSeitenlaenge/.test(c.code('Dreieck.java')), titel: 'Ausgeben oder zurückgeben?', hilfen: ['Hier soll die Methode die Länge nur auf der Konsole ausgeben. Dann gibt sie nichts zurück, und der Rückgabetyp ist void.'] }
        ]
    };

    const P = 'Pizza.java', rab = c => c.rumpf(P, 'verrechneSchuelerRabatt');
    R['j10-20-pizza'] = {
        titel: 'Projekt Pizza', testdateien: ['TestRabatt.java'], abschluss: 'Der Rabatt stimmt für jede Pizza.',
        schritte: [
            { nr: '1', kurz: 'Methode', titel: 'verrechneSchuelerRabatt() schreiben', ziel: 'TODO 1b in der Klasse Pizza: Preis um 30 % senken und den neuen Preis ausgeben.',
                code: [{ t: 'Pizza hat eine Methode verrechneSchuelerRabatt()', ok: c => c.kopf(P, 'verrechneSchuelerRabatt') }, { t: 'das Attribut preis bekommt einen neuen Wert', ok: c => /(?:^|[\s.;{])preis\s*(?:[-*/]?=)(?!=)/.test(rab(c)) }, { t: 'der neue Preis wird ausgegeben', ok: c => /print(ln)?\s*\([^;]*\bpreis\b/.test(rab(c)) }],
                tests: [['rabattAufSalami', 'Aus 7.50 werden 5.25', () => ['Rechne mit dem Taschenrechner nach: Was sind 30 % weniger als 7.50? Vergleiche mit der Meldung des Tests.', 'Wer 30 % Rabatt bekommt, zahlt noch 70 %.']], ['rabattAufAnderenPreis', 'Aus 20 werden 14', () => ['Bei 7.50 klappt es, bei einem anderen Preis nicht. Rechnest du mit dem Attribut preis oder mit einer festen Zahl?']], ['nurDerPreisAendertSich', 'Belag und Durchmesser bleiben gleich']],
                hilfen: ['Eine Methode ohne Rückgabewert beginnt mit void. Nimm belegen() als Muster.', 'Im Rumpf sind es zwei Schritte: erst den neuen Preis berechnen und im Attribut speichern, dann ausgeben.', { code: '// Beispiel: eine Batterie verliert 10 % Ladung\nvoid altern() {\n   ladung = ladung * 0.9;\n   println(ladung);\n}' }] },
            { nr: '2', kurz: 'Aufruf', titel: 'Methode im Hauptprogramm aufrufen', ziel: 'Rufe die Methode am Objekt pizzaSalami auf und starte das Programm.',
                code: [{ t: 'pizzaSalami.verrechneSchuelerRabatt() steht im Hauptprogramm', ok: c => /\bpizzaSalami\s*\.\s*verrechneSchuelerRabatt\s*\(\s*\)/.test(c.code(H)) }], ziel2: 'der neue Preis steht in der Ausgabe', erledigt: c => merk(c, 'preis', /\b5[.,]2(5|49)/.test(lief(c))),
                hilfen: ['Eine Methode läuft erst, wenn sie aufgerufen wird: Objektname, Punkt, Methodenname, runde Klammern, Semikolon.', 'Wie der Aufruf aussieht, siehst du in der Zeile mit belegen().'] }
        ],
        muster: [
            { schritt: '1', wenn: c => /\b(double|int|float)\s+preis\b/.test(rab(c)) && ort(c, P, /\b(?:double|int|float)\s+preis\s*=\s*preis/), titel: 'Hier entsteht eine zweite Variable preis', hilfen: ['Steht ein Datentyp davor, legt Java eine neue Variable an, die nur in dieser Methode gilt. Das Attribut der Pizza bleibt unverändert. Lass den Datentyp weg.'] },
            { schritt: '1', wenn: c => /preis\s*=\s*preis\s*\*\s*0?\.3\b/.test(rab(c)), titel: 'Das ist der Rabatt, nicht der neue Preis', hilfen: ['preis * 0.3 sind die 30 %, die man spart. Bezahlt wird der Rest.'] },
            { schritt: '1', wenn: c => /preis\s*-=?\s*(30|0?\.30?)\s*;/.test(rab(c)), titel: '30 % sind nicht 30 Euro', hilfen: ['Du ziehst eine feste Zahl ab. 30 % hängen aber vom Preis ab: Bei einer teuren Pizza ist der Rabatt größer.'] },
            { schritt: '1', wenn: c => /30\s*\/\s*100|70\s*\/\s*100/.test(rab(c)) && c.tests.rabattAufSalami === false, titel: 'Ganze Zahlen teilen ohne Rest', hilfen: ['In Java ergibt 70 / 100 den Wert 0, weil beide Zahlen ganze Zahlen sind: Die Nachkommastellen fallen weg. Schreibe 0.7 oder 70.0 / 100.'] },
            { schritt: '1', wenn: c => /preis\s*[-*]\s*[^;=]*;/.test(rab(c)) && !/preis\s*[-*]?=(?!=)/.test(rab(c)), titel: 'Berechnet, aber nicht gespeichert', hilfen: ['Du rechnest den neuen Preis aus, merkst ihn dir aber nirgends. Das Attribut preis muss links von einem = stehen.'] }
        ]
    };

    const N = 'Nagetier.java';
    R['j10-20-nagetier'] = {
        titel: 'Projekt Nagetier', testdateien: ['TestBewegung.java'], abschluss: 'Hammy kommt jetzt überall hin. Lust auf den Bonus mit zwei Nagetieren?',
        schritte: [
            Object.assign({ nr: '1', kurz: 'Aufgabe 2b', titel: 'Starten und Beschreibung prüfen', ziel: 'Klicke ins Grafikfenster und drücke w und d.' }, starten('Erst auf dem Blatt beschreiben, was act() tut, dann starten.')),
            { nr: '2', kurz: 'Methoden', titel: 'geheNachLinks() und geheNachUnten()', ziel: 'TODO 2c: Schreibe die beiden fehlenden Methoden.',
                code: [{ t: 'Methode geheNachLinks()', ok: c => c.kopf(N, 'geheNachLinks') }, { t: 'Methode geheNachUnten()', ok: c => c.kopf(N, 'geheNachUnten') }, { t: 'beide benutzen move(…)', ok: c => /move\s*\(/.test(c.rumpf(N, 'geheNachLinks')) && /move\s*\(/.test(c.rumpf(N, 'geheNachUnten')) }],
                tests: [['links', 'geheNachLinks() geht nach links', () => ['move(dx, dy) verschiebt um dx nach rechts und um dy nach unten. Nach links heißt: Das x muss kleiner werden.']], ['unten', 'geheNachUnten() geht nach unten', () => ['Achtung: Auf dem Bildschirm zeigt die y-Achse nach unten. Oben ist y = 0. Vergleiche mit geheNachOben().']]],
                hilfen: ['Die Methoden für rechts und oben sind schon da. Was muss sich bei move(…) ändern, damit es in die Gegenrichtung geht?', 'setAngle(…) dreht den Hamster in die Laufrichtung: 0 ist rechts, 270 ist oben. Er dreht sich im Uhrzeigersinn.'] },
            { nr: '3', kurz: 'Tasten', titel: 'Neue Tasten in act() abfragen', ziel: 'Die neuen Methoden sollen laufen, wenn man a oder s drückt.',
                code: [{ t: 'act() ruft geheNachLinks() auf', ok: c => /geheNachLinks\s*\(/.test(c.rumpf(N, 'act')) }, { t: 'act() ruft geheNachUnten() auf', ok: c => /geheNachUnten\s*\(/.test(c.rumpf(N, 'act')) }, { t: 'vier Tasten werden abgefragt', ok: c => anzahl(c.rumpf(N, 'act'), /isKeyDown\s*\(/g) >= 4 }],
                hilfen: ['act() fragt nacheinander Tasten ab. Verlängere die Kette mit weiteren else if.', 'Welche Tasten du nimmst, entscheidest du. Üblich sind a für links und s für unten.', { code: '// Beispiel: ein Aufzug\nif (isKeyDown("h")) {\n   hoch();\n} else if (isKeyDown("r")) {\n   runter();\n} else if (isKeyDown("t")) {\n   tuerOeffnen();\n}' }] }
        ],
        muster: [
            { schritt: '3', wenn: c => /isKeyDown\s*\(\s*["'][A-Z]["']/.test(c.datei(N)) && ort(c, N, /isKeyDown/), titel: 'Großbuchstabe bei der Taste', hilfen: ['Mit "A" reagiert das Programm nur, wenn auch die Umschalttaste gedrückt ist. Nimm den Kleinbuchstaben.'] },
            { schritt: '3', wenn: c => /esseKorn/.test(c.code(N)) && !/esseKorn\s*\(/.test(c.rumpf(N, 'act')), titel: 'Hammy frisst nichts mehr', hilfen: ['Der Aufruf esseKorn() am Ende von act() ist verschwunden.'] }
        ]
    };

    const A = 'Auto.java', zahltyp = '(?:double|int|float|long)';
    R['j10-20-auto'] = {
        titel: 'Projekt Auto', testdateien: ['TestKonstruktor.java', 'TestVolltanken.java', 'TestRestkilometer.java'], abschluss: 'Die ganze Klassenkarte ist umgesetzt. Entferne im Hauptprogramm die Kommentarstriche und lass dein Auto fahren.',
        schritte: [
            { nr: 'a', titel: 'Klasse Auto deklarieren', ziel: 'Alles Weitere steht zwischen den geschweiften Klammern dieser Klasse.', code: [{ t: 'class Auto { … }', ok: c => /\bclass\s+Auto\s*\{/.test(c.code(A)) }],
                hilfen: ['Schau dir in einem anderen Projekt an, wie eine Klasse beginnt und endet.', { code: 'class Lampe {\n\n   // hier kommen Attribute, Konstruktor und Methoden hin\n\n}' }] },
            { nr: 'b', kurz: 'TODO b/c', titel: 'Attribute mit Datentyp und Startwert', ziel: 'Vier Attribute laut Klassenkarte, drei davon mit Startwert.',
                code: [{ t: 'marke (Text) mit Startwert', ok: c => { const a = attr(c, A, 'marke'); return a && a.typ === 'String' && /\bmarke\s*=/.test(c.code(A)); } }, { t: 'maxTankfuellung mit Startwert', ok: c => { const a = attr(c, A, 'maxTankfuellung'); return a && a.wert; } }, { t: 'durchschnittsverbrauch mit Startwert', ok: c => { const a = attr(c, A, 'durchschnittsverbrauch'); return a && a.wert; } }, { t: 'aktuelleTankfuellung', ok: c => attr(c, A, 'aktuelleTankfuellung') }],
                hilfen: ['Ein Attribut besteht aus Datentyp und Name. Mit = bekommt es gleich einen Startwert.', 'Text ist String und steht in Anführungszeichen. Für Liter passt double, denn der Tank kann auch 12.5 Liter enthalten.', { code: '// Beispiel: eine Klasse Aquarium\nString standort = "Aula";\ndouble hoechstmenge = 180;\ndouble aktuelleMenge;' }] },
            { nr: 'd', titel: 'Konstruktor', ziel: 'Der Konstruktor bekommt die Tankfüllung zu Beginn übergeben.',
                code: [{ t: 'Konstruktor Auto(…) mit einem Parameter', ok: c => new RegExp('(?:^|[;{}\\n])\\s*(?:public\\s+)?Auto\\s*\\(\\s*' + zahltyp + '\\s+\\w+\\s*\\)').test(c.code(A)) }, { t: 'er speichert den Wert in aktuelleTankfuellung', ok: c => /aktuelleTankfuellung\s*=(?!=)/.test(c.rumpf(A, 'Auto')) }],
                tests: [['tankfuellungWirdUebernommen', 'new Auto(20) hat 20 Liter im Tank', () => ['Kommt der Wert aus den Klammern wirklich im Attribut an? Links vom = steht das Attribut, rechts der Parameter.']], ['startwerte', 'die drei Startwerte sind gesetzt', () => ['Lies die Meldung des Tests: Welches Attribut hat noch keinen Startwert?']]],
                hilfen: ['Ein Konstruktor heißt genau wie seine Klasse und hat keinen Rückgabetyp, auch kein void.', 'In den runden Klammern steht der Parameter mit Datentyp und einem eigenen Namen. Im Rumpf wird er ins Attribut kopiert.', { code: 'Aquarium(double mengeStart) {\n   aktuelleMenge = mengeStart;\n}' }] },
            { nr: 'e1', kurz: 'TODO e ①', titel: 'volltanken()', ziel: 'Danach ist der Tank voll.', code: [{ t: 'Methode volltanken()', ok: c => c.kopf(A, 'volltanken') }, { t: 'sie setzt aktuelleTankfuellung', ok: c => /aktuelleTankfuellung\s*\+?=(?!=)/.test(c.rumpf(A, 'volltanken')) }],
                tests: [['tankIstVoll', 'Nach dem Tanken ist der Tank voll', () => ['Nach volltanken() sollen aktuelleTankfuellung und maxTankfuellung gleich sein.']]],
                hilfen: ['Eine Zuweisung kopiert den Wert von rechts nach links. Welches der beiden Attribute soll sich ändern?', 'Auf die Attribute der eigenen Klasse greifst du direkt mit ihrem Namen zu.'] },
            { nr: 'e2', kurz: 'TODO e ②', titel: 'gibRestkilometer()', ziel: 'Gibt zurück, wie weit das Auto noch kommt.', code: [{ t: 'Methode gibRestkilometer() mit Rückgabetyp', ok: c => new RegExp(zahltyp + '\\s+gibRestkilometer').test(c.kopf(A, 'gibRestkilometer')) }, { t: 'sie liefert etwas mit return', ok: c => /\breturn\b/.test(c.rumpf(A, 'gibRestkilometer')) }],
                tests: [['achtLiterAufHundert', '20 Liter, 8 Liter auf 100 km: 250 km', () => ['Rechne es im Kopf: Wie oft passen 8 Liter in 20 Liter? So oft kommst du 100 km weit.', 'Der Verbrauch gilt für 100 km. Kommt die 100 in deiner Rechnung vor?']], ['andererVerbrauch', '30 Liter, 5 Liter auf 100 km: 600 km', () => ['Rechnest du mit dem Attribut durchschnittsverbrauch oder mit einer festen Zahl?']]],
                hilfen: ['Statt void steht vor dem Namen der Datentyp des Ergebnisses. Im Rumpf steht return und dahinter die Rechnung.', 'Beginne mit einem Beispiel: 20 Liter im Tank, 8 Liter auf 100 km. Wie rechnest du?', { code: '// Beispiel: Wie viele Tage reicht das Futter?\ndouble gibResttage() {\n   return vorrat / verbrauchProTag;\n}' }] }
        ],
        muster: [
            { schritt: 'd', wenn: c => /\bvoid\s+Auto\s*\(/.test(c.code(A)) && ort(c, A, /\bvoid\s+Auto\s*\(/), titel: 'Vor dem Konstruktor steht void', hilfen: ['Mit void ist es kein Konstruktor mehr, sondern eine gewöhnliche Methode, die zufällig Auto heißt. new Auto(20) findet sie nicht. Streiche das void.'] },
            { schritt: 'd', wenn: c => { const p = /Auto\s*\(\s*\w+\s+(\w+)\s*\)/.exec(c.code(A)); return p && new RegExp('\\b' + p[1] + '\\s*=\\s*aktuelleTankfuellung').test(c.rumpf(A, 'Auto')); }, titel: 'Die Zuweisung läuft in die falsche Richtung', hilfen: ['Der Wert wandert immer von rechts nach links. Links muss stehen, was sich ändern soll: das Attribut.'] },
            { schritt: 'd', wenn: c => new RegExp(zahltyp + '\\s+aktuelleTankfuellung').test(c.rumpf(A, 'Auto')), titel: 'Im Konstruktor entsteht eine neue Variable', hilfen: ['Der Datentyp vor aktuelleTankfuellung legt eine zweite Variable an, die nach dem Konstruktor weg ist. Lass den Datentyp weg, dann ist das Attribut gemeint.'] },
            { schritt: 'd', wenn: c => /Auto\s*\(\s*\w+\s+aktuelleTankfuellung\s*\)/.test(c.code(A)) && !/this\s*\.\s*aktuelleTankfuellung/.test(c.rumpf(A, 'Auto')), titel: 'Parameter und Attribut heißen gleich', hilfen: ['Dann meint aktuelleTankfuellung im Konstruktor immer den Parameter. Gib ihm einen eigenen Namen wie auf der Klassenkarte, oder schreibe this.aktuelleTankfuellung für das Attribut.'] },
            { schritt: 'e1', wenn: c => /maxTankfuellung\s*=\s*aktuelleTankfuellung/.test(c.rumpf(A, 'volltanken')), titel: 'Andersherum', hilfen: ['So wird der Tank kleiner, statt voll zu werden. Links vom = steht, was sich ändern soll.'] },
            { schritt: 'e1', wenn: c => /=\s*\d/.test(c.rumpf(A, 'volltanken')), titel: 'Feste Zahl statt Attribut', hilfen: ['Nicht jedes Auto hat denselben Tank. Nimm das Attribut, in dem die Größe schon steht.'] },
            { schritt: 'e2', wenn: c => /durchschnittsverbrauch\s*\/\s*aktuelleTankfuellung/.test(c.rumpf(A, 'gibRestkilometer')), titel: 'Zähler und Nenner vertauscht', hilfen: ['So würde ein voller Tank weniger weit reichen als ein leerer.'] },
            { schritt: 'e2', wenn: c => /print/.test(c.rumpf(A, 'gibRestkilometer')) && !/return/.test(c.rumpf(A, 'gibRestkilometer')), titel: 'Ausgeben ist nicht zurückgeben', hilfen: ['Das Hauptprogramm will mit dem Ergebnis weiterarbeiten: double ergebnis = auto.gibRestkilometer();. Dafür muss die Methode den Wert mit return zurückgeben.'] },
            { schritt: 'e2', wenn: c => { const a = attr(c, A, 'aktuelleTankfuellung'), b = attr(c, A, 'durchschnittsverbrauch'); return a && b && a.typ === 'int' && b.typ === 'int' && c.tests.achtLiterAufHundert === false; }, titel: 'Ganze Zahlen teilen ohne Rest', hilfen: ['Beide Attribute sind vom Typ int. Dann ergibt 20 / 8 in Java 2 und nicht 2.5, die Nachkommastellen gehen verloren. Welcher Datentyp passt besser?'] }
        ]
    };

    // =====================================================================
    //  2.0.1 Kontrollstrukturen
    // =====================================================================
    const Z = 'Zeichner.java', rose = c => c.rumpf(Z, 'quadratRose');
    R['j10-201-quadratrosen'] = {
        titel: 'Projekt Quadratrosen', testdateien: ['TestQuadratRose.java'], abschluss: 'Deine Rosette schließt sich bei jeder Anzahl. Zeichne jetzt das Struktogramm auf das Blatt.',
        schritte: [
            Object.assign({ nr: '1', kurz: 'Aufgabe 1a', titel: 'Starten und mit der Zeichnung vergleichen' }, starten('Erst im Karofeld auf dem Blatt zeichnen, dann starten.')),
            { nr: '2', kurz: 'TODO 1c', titel: 'quadratRose(anzahl, seitenlaenge)', ziel: 'anzahl Quadrate, jedes ein Stück weitergedreht, zusammen einmal ganz herum.',
                code: [{ t: 'Methode quadratRose mit zwei Parametern', ok: c => /quadratRose\s*\(\s*\w+\s+\w+\s*,\s*\w+\s+\w+\s*\)\s*\{/.test(c.code(Z)) }, { t: 'eine Wiederholung', ok: c => /\b(for|while)\s*\(/.test(rose(c)) }, { t: 'darin der Aufruf quadrat(…)', ok: c => /\bquadrat\s*\(/.test(rose(c)) }, { t: 'und eine Drehung mit turn(…)', ok: c => /\bturn\s*\(/.test(rose(c)) }],
                tests: [['richtigeAnzahl', 'genau 12 Quadrate mit Seitenlänge 150', () => ['Wie oft läuft deine Schleife? Die Anzahl steht im Parameter, die Länge auch.']], ['gleichmaessigVerteilt', 'bei 12 Quadraten je 30 Grad Drehung', () => ['Einmal ganz herum sind 360 Grad. Wie viel bleibt für jedes der 12 Quadrate?', 'Steht turn(…) in der Schleife, gleich nach dem Quadrat?']], ['einmalGanzHerum', 'auch 7 Quadrate schließen sich', () => ['Bei 12 geht die Division auf, bei 7 nicht. In Java ergibt 360 / 7 genau 51, weil beides ganze Zahlen sind. Am Ende fehlen 3 Grad.', 'Schreibe 360.0 statt 360, dann rechnet Java mit Kommazahlen.']]],
                hilfen: ['Nimm quadrat(…) als Muster: Auch dort wird etwas mehrmals gemacht und dazwischen gedreht.', 'In der Schleife stehen nur zwei Anweisungen: ein Quadrat zeichnen und ein Stück weiterdrehen. Wie groß ist das Stück, wenn alle zusammen 360 Grad ergeben?', { code: '// Beispiel: ein Zaun aus Latten\nvoid zaun(int anzahlLatten, double breite) {\n   for (int i = 0; i < anzahlLatten; i++) {\n      latte();\n      forward(breite / anzahlLatten);\n   }\n}' }] },
            { nr: '3', kurz: 'Aufruf', titel: 'Rosette zeichnen lassen', code: [{ t: 'z.quadratRose(…) steht im Hauptprogramm', ok: c => /\bz\s*\.\s*quadratRose\s*\(/.test(c.code(H)) }], hilfen: ['Entferne im Hauptprogramm bei TODO 1c die Kommentarstriche und das Wort TODO 1c:'] },
            { nr: '4', kurz: 'Bonus', titel: 'Mehrere Schichten', zusatz: true, code: [{ t: 'Methode mehrfacheQuadratRose(…)', ok: c => c.kopf(Z, 'mehrfacheQuadratRose') }, { t: 'sie benutzt quadratRose(…) in einer Schleife', ok: c => /\b(for|while)\b[\s\S]*\bquadratRose\s*\(/.test(c.rumpf(Z, 'mehrfacheQuadratRose')) }],
                hilfen: ['Jede Schicht ist eine Rosette mit kleinerer Seitenlänge. Die Schleife läuft einmal je Schicht.', 'Im ersten Durchlauf (i = 0) ist die Seitenlänge voll, danach wird sie jedes Mal um denselben Anteil kleiner.'] }
        ],
        muster: [
            { schritt: '2', wenn: c => /forward\s*\(/.test(rose(c)) && !/\bquadrat\s*\(/.test(rose(c)), titel: 'Das Quadrat gibt es schon', hilfen: ['Du zeichnest die Seiten noch einmal von Hand. Die Methode quadrat(…) kann das bereits. Rufe sie einfach auf.'] },
            { schritt: '2', wenn: c => /\bz\s*\.\s*quadrat/.test(rose(c)) && ort(c, Z, /\bz\s*\.\s*quadrat/), titel: 'z gibt es hier nicht', hilfen: ['z ist der Name des Objekts im Hauptprogramm. Innerhalb der Klasse rufst du die eigene Methode ohne Punkt auf.'] },
            { schritt: '2', wenn: c => /turn\s*\(\s*(30|360|90|45)\s*\)/.test(rose(c)), titel: 'Fester Winkel', hilfen: ['Mit einem festen Winkel passt die Rosette nur zu einer bestimmten Anzahl. Berechne ihn aus dem Parameter.'] },
            { schritt: '2', wenn: c => /for[^{]*<\s*\d+/.test(rose(c)), titel: 'Feste Anzahl in der Schleife', hilfen: ['Die Schleife läuft immer gleich oft, egal was übergeben wird. Benutze den Parameter in der Bedingung.'] }
        ]
    };

    const C1 = 'Curver1.java', C2 = 'Curver2.java';
    const beide = (re) => c => re.test(c.rumpf(C1, 'crashPruefen')) && re.test(c.rumpf(C2, 'crashPruefen'));
    R['j10-201-curving'] = {
        titel: 'Projekt CurvingFevers', abschluss: 'Zeit für ein Duell! Ob alles stimmt, zeigt hier nur das Spiel selbst.',
        schritte: [
            Object.assign({ nr: '0', kurz: 'Aufgabe 2a', titel: 'Starten und ausprobieren', ziel: 'Klicke ins Grafikfenster. Was geht schon, was nicht?' }, starten('Probiere beide Pfeiltasten und a und d. Notiere, welche Tasten etwas bewirken.')),
            { nr: '1', titel: 'Curver2 biegt auch rechts ab', ziel: 'Rechtsdrehung mit Key.ArrowRight.', code: [{ t: 'Key.ArrowRight wird abgefragt', ok: c => /isKeyDown\s*\(\s*Key\s*\.\s*ArrowRight\s*\)/.test(c.rumpf(C2, 'steuern')) }, { t: 'dann wird in die andere Richtung gedreht', ok: c => /turn\s*\(\s*-/.test(c.rumpf(C2, 'steuern')) }],
                hilfen: ['Die Linksdrehung steht schon da. Was ist bei rechts gleich, was ist anders?', 'turn(…) dreht gegen den Uhrzeigersinn. Ein negativer Winkel dreht andersherum.'] },
            { nr: '2', titel: 'Curver1 mit a und d steuern', ziel: 'Schreibe steuern() in Curver1.', code: [{ t: 'a wird abgefragt', ok: c => /isKeyDown\s*\(\s*"a"\s*\)/.test(c.datei(C1)) }, { t: 'd wird abgefragt', ok: c => /isKeyDown\s*\(\s*"d"\s*\)/.test(c.datei(C1)) }, { t: 'eine Drehung nach links, eine nach rechts', ok: c => /turn\s*\(\s*[a-z\d]/i.test(c.rumpf(C1, 'steuern')) && /turn\s*\(\s*-/.test(c.rumpf(C1, 'steuern')) }],
                hilfen: ['Baue steuern() genauso auf wie in Curver2, nur mit anderen Tasten.', 'Buchstaben stehen in Anführungszeichen und klein: isKeyDown("k"). Die Pfeiltasten kommen aus der Klasse Key.'] },
            { nr: '3', titel: 'Crash erkennen', ziel: 'Überschreibe crashPruefen() in beiden Klassen.', code: [{ t: 'beide Klassen haben crashPruefen()', ok: c => c.kopf(C1, 'crashPruefen') && c.kopf(C2, 'crashPruefen') }, { t: 'die Farbe des Gegners wird geprüft', ok: c => /collidesWithBorderColor\s*\(\s*Color\s*\.\s*magenta/.test(c.rumpf(C1, 'crashPruefen')) && /collidesWithBorderColor\s*\(\s*Color\s*\.\s*aqua/.test(c.rumpf(C2, 'crashPruefen')) }, { t: 'der Bildrand wird geprüft', ok: beide(/isOutsideView\s*\(/) }, { t: 'beim Crash endet das Spiel', ok: beide(/System\s*\.\s*exit/) }],
                hilfen: ['Die Oberklasse ruft crashPruefen() in act() schon auf, sie tut dort nur nichts. Deine Fassung in der Unterklasse ersetzt sie.', 'Zwei Bedingungen verknüpfst du mit „oder“: ||. Danach kommen destroy() und System.exit(0).', { code: '// Beispiel: ein Ballon\n@Override\nvoid platztEr() {\n   if (beruehrtNadel() || hoehe > 1000) {\n      platzen();\n   }\n}' }] }
        ],
        muster: [
            { schritt: '3', wenn: c => /Color\s*\.\s*aqua/.test(c.rumpf(C1, 'crashPruefen')) || /Color\s*\.\s*magenta/.test(c.rumpf(C2, 'crashPruefen')), titel: 'Die eigene Farbe?', hilfen: ['Curver1 malt in aqua, Curver2 in magenta. Prüfst du die eigene Farbe, stößt die Kurve sofort an ihre eigene Spur. Gefragt ist die Farbe des Gegners.'] },
            { schritt: '3', wenn: c => /&&/.test(c.rumpf(C1, 'crashPruefen') + c.rumpf(C2, 'crashPruefen')), titel: '„und“ oder „oder“?', hilfen: ['Mit && müsste die Kurve gleichzeitig den Gegner berühren und außerhalb des Bildes sein. Ein Crash ist es aber schon, wenn eines von beiden passiert.'] },
            { schritt: '1', wenn: c => /else/.test(c.rumpf(C2, 'steuern')) && !/ArrowRight/.test(c.code(C2)), titel: 'else dreht immer', hilfen: ['Mit else dreht sich die Kurve nach rechts, sobald die linke Taste nicht gedrückt ist, also fast immer. Frage die rechte Taste extra ab.'] }
        ]
    };

    // =====================================================================
    //  2.0.2 Vererbung
    // =====================================================================
    const D = 'Dorfbewohner.java', B = 'Barde.java';
    R['j10-202-dorf'] = {
        titel: 'Projekt Gallisches Dorf', testdateien: ['TestDorfbewohner.java', 'TestBarde.java'], abschluss: 'Das Dorf steht, und der Barde erbt alles, was ein Dorfbewohner kann.',
        schritte: [
            { nr: '1', kurz: 'Dorfbewohner', titel: 'Die Oberklasse Dorfbewohner', ziel: 'Name, Muskelkraft, Konstruktor und zwei Methoden laut Klassendiagramm.',
                code: [{ t: 'class Dorfbewohner', ok: c => /\bclass\s+Dorfbewohner\b/.test(c.code(D)) }, { t: 'Attribute name und muskelkraft', ok: c => attr(c, D, 'name') && attr(c, D, 'muskelkraft') }, { t: 'Konstruktor mit zwei Parametern', ok: c => /Dorfbewohner\s*\(\s*\w+\s+\w+\s*,\s*\w+\s+\w+\s*\)\s*\{/.test(c.code(D)) }, { t: 'zaubertrankTrinken() und fischeWerfen()', ok: c => c.kopf(D, 'zaubertrankTrinken') && c.kopf(D, 'fischeWerfen') }],
                tests: [['konstruktor', 'Der Konstruktor speichert Name und Kraft', () => ['Mindestens ein Wert aus den Klammern kommt nicht im Attribut an. Zu jedem Parameter gehört eine Zuweisung.']], ['zaubertrank', 'Der Trank verzehnfacht die Kraft', () => ['Verzehnfachen heißt: mal 10. Und das Ergebnis muss wieder im Attribut gespeichert werden.']], ['fische', 'Fische werfen ändert die Kraft nicht']],
                hilfen: ['Geh dein Klassendiagramm von oben nach unten durch: Klasse, Attribute, Konstruktor, Methoden.', 'Der Konstruktor kopiert jeden Parameter in das passende Attribut. Parameter und Attribute bekommen verschiedene Namen.', { code: '// Beispiel: eine Klasse Schiff\nclass Schiff {\n   String heimathafen;\n   int plaetze;\n\n   Schiff(String hafenNeu, int plaetzeNeu) {\n      heimathafen = hafenNeu;\n      plaetze = plaetzeNeu;\n   }\n\n   void umbauen() {\n      plaetze = plaetze + 50;\n   }\n}' }] },
            { nr: '2', kurz: 'Barde', titel: 'Die Unterklasse Barde', ziel: 'Der Barde erbt alles und kann zusätzlich singen.',
                code: [{ t: 'Barde erbt von Dorfbewohner', ok: c => /\bclass\s+Barde\s+extends\s+Dorfbewohner\b/.test(c.code(B)) }, { t: 'eigener Konstruktor mit super(…)', ok: c => /^\s*super\s*\(\s*\w+\s*,\s*\w+\s*\)/.test(c.rumpf(B, 'Barde')) }, { t: 'singen() gibt etwas aus', ok: c => /print/.test(c.rumpf(B, 'singen')) }],
                tests: [['bardeIstDorfbewohner', 'Der Barde hat Name und Muskelkraft', () => ['Gibt super(…) beide Werte in der richtigen Reihenfolge weiter?']], ['bardeTrinktUndSingt', 'Der Barde trinkt Zaubertrank und singt']],
                hilfen: ['„Erbt von“ heißt extends und steht im Kopf der Klasse.', 'Der Konstruktor des Barden bekommt Name und Muskelkraft und reicht beide mit super(…) an die Oberklasse weiter. super muss die erste Anweisung sein.', { code: '// Beispiel: eine Fähre ist ein Schiff\nclass Faehre extends Schiff {\n\n   Faehre(String hafenNeu, int plaetzeNeu) {\n      super(hafenNeu, plaetzeNeu);\n   }\n\n   void hupen() {\n      println("Tuuut!");\n   }\n}' }] },
            { nr: '3', kurz: 'Hauptprogramm', titel: 'Den Barden ausprobieren', ziel: 'Erzeuge einen Barden. Er soll singen und Zaubertrank trinken.', code: [{ t: 'new Barde(…)', ok: c => /\bnew\s+Barde\s*\(/.test(c.code(H)) }, { t: 'er singt', ok: c => /\.\s*singen\s*\(\s*\)/.test(c.code(H)) }, { t: 'er trinkt', ok: c => /\.\s*zaubertrankTrinken\s*\(\s*\)/.test(c.code(H)) }], ziel2: 'gestartet, in der Konsole steht etwas', erledigt: c => merk(c, 'dorf', lief(c).trim().length > 2),
                hilfen: ['Die auskommentierte Zeile mit Obelix zeigt, wie ein Objekt entsteht.', 'Texte stehen in Anführungszeichen, Zahlen nicht.'] }
        ],
        muster: [
            { schritt: '1', wenn: c => /\*\s*=?\s*10\b/.test(c.rumpf(D, 'zaubertrankTrinken')) && !/muskelkraft\s*\*?=(?!=)/.test(c.rumpf(D, 'zaubertrankTrinken')), titel: 'Berechnet, aber nicht gespeichert', hilfen: ['Das Ergebnis muss wieder ins Attribut muskelkraft. Es steht links vom =.'] },
            { schritt: '2', wenn: c => /\bclass\s+Barde\s+extends\b/.test(c.code(B)) && !/Barde\s*\([^)]*\)\s*\{/.test(c.code(B)), art: 'warnung', titel: 'Der Barde hat keinen eigenen Konstruktor', hilfen: ['In dieser Online-IDE funktioniert new Barde("Troubadix", 5) trotzdem. In echtem Java nicht, denn Konstruktoren werden nicht vererbt.', 'Java würde melden, dass es keinen passenden Konstruktor gibt. Schreibe deshalb einen eigenen, der die Werte mit super(…) weitergibt. Das gehört auch auf dein Blatt.'] },
            { schritt: '2', wenn: c => attr(c, B, 'name') || attr(c, B, 'muskelkraft'), titel: 'Diese Attribute sind schon geerbt', hilfen: ['name und muskelkraft stehen in der Oberklasse. Legst du sie im Barden noch einmal an, hat er sie doppelt, und zaubertrankTrinken() ändert die falsche Muskelkraft. Lösche sie im Barden.'] }
        ]
    };

    const F = 'Fisch.java', HA = 'Hai.java', fa = c => c.rumpf(F, 'act'), ha = c => c.rumpf(HA, 'act');
    R['j10-202-aquarium'] = {
        titel: 'Projekt Aquarium', testdateien: ['TestTarnung.java', 'TestHai.java', 'TestFressen.java'], abschluss: 'Der Hai jagt. Setze weitere Fische ein und beobachte, ob er jeden erwischt.',
        schritte: [
            { nr: '2c', titel: 'Fische können sich tarnen', ziel: 'Drei Methoden in der Klasse Fisch.',
                code: [{ t: 'setzeTarnung(boolean …)', ok: c => /setzeTarnung\s*\(\s*boolean\s+\w+\s*\)/.test(c.code(F)) }, { t: 'gibTarnung() liefert einen Wahrheitswert', ok: c => /\bboolean\s+gibTarnung/.test(c.kopf(F, 'gibTarnung')) && /return/.test(c.rumpf(F, 'gibTarnung')) }, { t: 'tarnen()', ok: c => c.kopf(F, 'tarnen') }],
                tests: [['neuerFischIstUngetarnt', 'Ein neuer Fisch ist nicht getarnt', () => ['gibTarnung() soll genau den Wert des Attributs tarnung zurückgeben.']], ['setzeTarnung', 'setzeTarnung(true) und (false) wirken', () => ['Der übergebene Wert kommt nicht im Attribut an. Heißen Parameter und Attribut gleich? Dann meint der Name ohne this den Parameter.']], ['tarnen', 'Nach tarnen() ist der Fisch getarnt']],
                hilfen: ['gib… liest ein Attribut (Getter), setze… ändert es (Setter). Der Getter hat einen Rückgabetyp, der Setter einen Parameter.', 'Heißt der Parameter wie das Attribut, schreibst du this.name für das Attribut.', { code: '// Beispiel: ein Fenster\nvoid setzeOffen(boolean offen) {\n   this.offen = offen;\n}\n\nboolean gibOffen() {\n   return offen;\n}' }] },
            { nr: '2d1', kurz: '2d Hai', titel: 'Die Klasse Hai', ziel: 'Ein Hai ist ein Fisch mit Alter, der hungrig oder satt ist.',
                code: [{ t: 'Hai erbt von Fisch', ok: c => /\bclass\s+Hai\s+extends\s+Fisch\b/.test(c.code(HA)) }, { t: 'Attribut für das Alter (ganze Zahl)', ok: c => attribute(c.code(HA)).some(a => a.typ === 'int') }, { t: 'Attribut für hungrig oder satt', ok: c => attribute(c.code(HA)).some(a => a.typ === 'boolean') }, { t: 'Konstruktor Hai(String …) mit super(…)', ok: c => /^\s*super\s*\(/.test(c.rumpf(HA, 'Hai')) }],
                tests: [['haiIstEinFisch', 'new Hai("Weißer Hai") kennt seine Art', () => ['Gibst du die Art aus dem Parameter mit super(…) weiter?']]],
                hilfen: ['Beginne mit dem Kopf der Klasse: Der Hai erbt von Fisch, so wie Fisch von Sprite erbt.', 'Der Konstruktor von Fisch erwartet Art, x und y. Der Hai bekommt nur die Art. Die Startposition legst du selbst fest, sie steht als Zahl in super(…).', 'Für „hungrig oder satt“ gibt es nur zwei Möglichkeiten. Welcher Datentyp hat genau zwei Werte?'] },
            { nr: '2d2', kurz: '2d Bewegung', titel: 'Der Hai schwimmt zufällig', ziel: 'Überschreibe act() im Hai.',
                code: [{ t: 'Hai hat eine eigene Methode act()', ok: c => c.kopf(HA, 'act') }, { t: 'sie bewegt ihn um zufällige Werte', ok: c => /Random/.test(ha(c)) && /move\s*\(/.test(ha(c)) }, { t: 'sie prüft, ob er im Bild ist', ok: c => /isOutsideView|getCenter[XY]/.test(ha(c)) }],
                tests: [['haiSchwimmtZufaellig', 'Der Hai bewegt sich zufällig', () => ['Wird in jedem Aufruf von act() neu gewürfelt?']], ['haiKommtZurueck', 'Er kommt ins Bild zurück', () => ['Der Test setzt den Hai weit links neben das Bild. Was tut dein act(), wenn isOutsideView() wahr ist?']]],
                hilfen: ['Die Bausteine stehen in der Datei Programmbausteine: Zufallszahl, Bewegen, Außerhalb des Bildes, Zum Punkt springen.', 'Zuerst bewegen, dann prüfen: Ist er draußen, setze ihn an eine Stelle im Bild.'] },
            { nr: '2d3', kurz: '2d Fressen', titel: 'Ungetarnte Fische verschwinden', ziel: 'Ergänze act() in der Klasse Fisch.',
                code: [{ t: 'act() prüft, ob der Hai berührt wird', ok: c => /getFirstCollidingSprite|collidesWith/.test(fa(c)) }, { t: 'und ob der Fisch getarnt ist', ok: c => /tarnung|gibTarnung/i.test(fa(c)) }, { t: 'dann destroy()', ok: c => /destroy\s*\(/.test(fa(c)) }],
                tests: [['ungetarntWirdGefressen', 'Ungetarnt und Hai berührt: weg', () => ['Der Fisch liegt im Test genau auf dem Hai. Hat dein Hai das Bild 213? Nach diesem Bild sucht getFirstCollidingSprite(213).']], ['getarntUeberlebt', 'Getarnt: überlebt', () => ['Auch ein getarnter Fisch wird gefressen. Verknüpfe beide Bedingungen mit && und verneine die Tarnung mit !.']], ['ohneHaiPassiertNichts', 'Ohne Hai passiert nichts', () => ['Der Fisch verschwindet, obwohl kein Hai da ist. Vergleichst du mit != null?']]],
                hilfen: ['Zwei Bedingungen müssen gleichzeitig gelten: nicht getarnt und Hai berührt.', 'getFirstCollidingSprite(213) liefert den Hai oder null, wenn keiner berührt wird.', { code: '// Beispiel: eine Alarmanlage\nif (!ausgeschaltet && getFirstCollidingSprite(17) != null) {\n   klingeln();\n}' }] }
        ],
        muster: [
            { schritt: '2c', wenn: c => /\btarnung\s*=\s*tarnung\b/.test(c.rumpf(F, 'setzeTarnung').replace(/this\s*\.\s*tarnung/g, 'ATTRIBUT')) && ort(c, F, /[^.]\btarnung\s*=\s*tarnung\b/), titel: 'Der Parameter wird in sich selbst kopiert', hilfen: ['Beide Seiten meinen den Parameter, denn er verdeckt das Attribut. Mit this.tarnung ist das Attribut gemeint.'] },
            { schritt: '2d3', wenn: c => /getFirstCollidingSprite|destroy/.test(ha(c)) && !/destroy/.test(fa(c)), titel: 'Wer löscht wen?', hilfen: ['destroy() löscht immer das Objekt, in dessen Klasse es steht. Im Hai würde der Hai verschwinden. Die Prüfung gehört in den Fisch.'] },
            { schritt: '2d1', wenn: c => /new\s+Fisch/.test(c.code(HA)), titel: 'Erben statt erzeugen', hilfen: ['Der Hai soll selbst ein Fisch sein, nicht einen Fisch besitzen. Dafür brauchst du extends und super(…), kein new.'] }
        ]
    };

    const K = 'Katze.java';
    R['j10-202-katze'] = {
        titel: 'Prüfstand Katze', testdateien: ['TestKatze.java'], abschluss: 'Alle Fehler gefunden, auch den, den der Compiler nicht sieht.',
        schritte: [
            { nr: '1', kurz: 'Abtippen', titel: 'Klasse Katze abtippen', ziel: 'Mit allen Fehlern, genau wie auf dem Blatt. Dann siehst du, welche der Compiler findet.', code: [{ t: 'class Katze', ok: c => /\bclass\s+Katze\b/.test(c.code(K)) }, { t: 'Konstruktor Katze(String …, int …)', ok: c => /Katze\s*\(\s*String\s+\w+\s*,\s*int\s+\w+\s*\)/.test(c.code(K)) }], hilfen: ['Tippe Zeile für Zeile ab und beobachte die Fehlerliste unten.'] },
            { nr: '2', kurz: 'Compiler', titel: 'Was der Compiler findet', ziel: 'Verbessere alles, was rot ist. Trage Zeile, Art und Korrektur in die Tabelle ein.', ziel2: 'keine Compilerfehler mehr', erledigt: c => merk(c, 'katze', /\bclass\s+Katze\b/.test(c.code(K)) && /geschlecht\s*=/.test(c.code(K)) && !c.fehler.length), hilfen: ['Jede rote Stelle hat eine Meldung. Oft passt der Datentyp nicht zum Wert.'] },
            { nr: '3', kurz: 'Logik', titel: 'Was der Compiler nicht findet', ziel: 'Der Code lässt sich jetzt übersetzen. Ist er auch richtig? Das sagen dir die Tests.',
                tests: [['zweiKatzen', 'Jede Katze bekommt ihren eigenen Namen', () => ['Der Compiler ist zufrieden, trotzdem heißen alle Katzen gleich. Welcher Parameter wird nie benutzt?', 'Das ist ein Logikfehler: gültiges Java, aber nicht das, was gemeint war.']], ['alterStimmt', 'Das Alter wird gespeichert']], hilfen: ['Starte die Tests.'] }
        ],
        fehler: [{ muster: /Datentyp String und kann daher der Variablen auf der linken Seite \(Datentyp boolean\)/, text: () => ['Ein Wahrheitswert kennt nur true und false, keinen Text. Entweder passt der Wert nicht oder der Datentyp.'] },
            { muster: /Datentyp int und kann daher der Variablen auf der linken Seite \(Datentyp String\)/, text: () => ['Links steht ein Text, rechts eine Zahl. Welcher Datentyp passt zu einem Alter? Suche die Stelle, an der das Attribut deklariert ist.'] }]
    };

    // =====================================================================
    //  2.1 Referenzen
    // =====================================================================
    const FL = 'Flagge.java', de = c => c.rumpf(FL, 'zeichneDeutschlandFlagge'), au = c => c.rumpf(FL, 'zeichneAustriaFlagge'), it = c => c.rumpf(FL, 'zeichneItalienFlagge'), ja = c => c.rumpf(FL, 'zeichneJapanFlagge');
    const lokal = r => /\b(?:Rechteck|Kreis)\s+(\w+)\s*=\s*new\b/.exec(r);
    const landIm = (c, land, methode) => new RegExp('"' + land + '"').test(c.datei(FL)) && new RegExp('\\b' + methode + '\\s*\\(').test(c.rumpf(FL, 'Flagge'));
    R['j10-21-flaggen'] = {
        titel: 'Projekt Flaggen', testdateien: ['TestDeutschland.java', 'TestOesterreich.java'], abschluss: 'Vier Flaggen fertig. Probiere sie im Hauptprogramm aus, indem du den Übergabewert änderst.',
        schritte: [
            { nr: '1', titel: 'Deutschland vervollständigen', ziel: 'Drei Streifen, drei Farben.', code: [{ t: 'unten wird mit new erzeugt', ok: c => /\bunten\s*=\s*new\s+Rechteck\s*\(/.test(de(c)) }, { t: 'alle drei Streifen bekommen eine Farbe', ok: c => ['oben', 'mitte', 'unten'].every(n => new RegExp('\\b' + n + '\\s*\\.\\s*farbeSetzen').test(de(c))) }],
                tests: [['dreiStreifen', 'Der dritte Streifen sitzt richtig', () => ['Vergleiche die Zahlen bei oben und mitte: x, Breite und Höhe bleiben gleich, nur y wächst um die Höhe eines Streifens.']], ['schwarzRotGold', 'schwarz, rot, gold', () => ['Die Farbnamen sind englisch und stehen in Anführungszeichen: "red", "gold".']]],
                hilfen: ['Der Streifen mitte ist schon erzeugt, aber ohne Farbe. unten ist noch null.', 'new Rechteck(x, y, breite, hoehe): x und y sind die linke obere Ecke. Der neue Streifen beginnt dort, wo der vorige aufhört.'] },
            { nr: '2', titel: 'Österreich', ziel: 'zeichneAustriaFlagge() schreiben und im Konstruktor aufrufen.', code: [{ t: 'Methode zeichneAustriaFlagge()', ok: c => c.kopf(FL, 'zeichneAustriaFlagge') }, { t: 'drei Rechtecke mit new', ok: c => anzahl(au(c), /new\s+Rechteck/g) >= 3 }, { t: 'der Konstruktor ruft sie auf', ok: c => /zeichneAustriaFlagge\s*\(/.test(c.rumpf(FL, 'Flagge')) }],
                tests: [['methodeGibtEs', 'Alle drei Streifen sind da'], ['konstruktorRuftMethodeAuf', 'new Flagge("Österreich") zeichnet sofort', () => ['Im Konstruktor steht bei Österreich noch ein println. Dort gehört der Aufruf deiner Methode hin.']], ['rotWeissRot', 'rot, weiß, rot']],
                hilfen: ['Die Attribute oben, mitte und unten kannst du wiederverwenden: Eine Flagge ist immer nur eine Flagge.', 'Nimm die fertige Deutschlandflagge als Muster.'] },
            { nr: '3', titel: 'Italien', ziel: 'Senkrechte Streifen mit eigenen Attributen.', code: [{ t: 'neue Attribute vom Typ Rechteck', ok: c => attribute(c.code(FL)).filter(a => a.typ === 'Rechteck').length >= 5 }, { t: 'drei Rechtecke in zeichneItalienFlagge()', ok: c => anzahl(it(c), /new\s+Rechteck/g) >= 3 }, { t: 'grün, weiß und rot', ok: c => ['green', 'white', 'red'].every(f => new RegExp('"' + f + '"').test(c.datei(FL).split('zeichneItalienFlagge').pop() || '')) && anzahl(it(c), /farbeSetzen/g) >= 3 }, { t: 'der Konstruktor kennt "Italien"', ok: c => landIm(c, 'Italien', 'zeichneItalienFlagge') }],
                hilfen: ['oben, mitte und unten passen als Namen nicht. Wie heißen die drei Streifen, wenn sie nebeneinander stehen?', 'Bei senkrechten Streifen ist die Breite klein und die Höhe groß. Von Streifen zu Streifen wächst jetzt x statt y.', 'Im Konstruktor hängst du ein weiteres else if an, wie bei Österreich.'] },
            { nr: '4', titel: 'Japan', ziel: 'Ein Hintergrund und ein Kreis.', code: [{ t: 'ein Attribut vom Typ Kreis', ok: c => attribute(c.code(FL)).some(a => a.typ === 'Kreis') }, { t: 'zeichneJapanFlagge() erzeugt Rechteck und Kreis', ok: c => /new\s+Rechteck/.test(ja(c)) && /new\s+Kreis/.test(ja(c)) }, { t: 'der Konstruktor kennt "Japan"', ok: c => landIm(c, 'Japan', 'zeichneJapanFlagge') }],
                hilfen: ['Schau in die Klasse Kreis: Welche drei Werte erwartet ihr Konstruktor?', 'Beim Kreis sind x und y der Mittelpunkt, beim Rechteck die linke obere Ecke.', 'Was zuerst erzeugt wird, liegt unten. Beginne mit dem Hintergrund.'] }
        ],
        muster: [
            { wenn: c => { const m = lokal(c.code(FL)); return m && ort(c, FL, new RegExp('\\b(?:Rechteck|Kreis)\\s+' + m[1] + '\\s*=\\s*new\\b')); }, titel: 'Hier entsteht eine neue Variable statt des Attributs', hilfen: ['Mit dem Datentyp davor legst du eine lokale Variable an. Nach der Methode ist sie weg, und das Attribut bleibt null.', 'Deklariert wird das Attribut einmal oben in der Klasse. Beim Erzeugen steht nur noch sein Name links.', { code: '// Beispiel\nclass Haus {\n   Tuer vorne;              // Deklaration\n\n   void bauen() {\n      vorne = new Tuer();   // Erzeugung, ohne Datentyp\n   }\n}' }] },
            { schritt: '1', wenn: c => /\bunten\s*\.\s*farbeSetzen/.test(de(c)) && !/\bunten\s*=\s*new/.test(de(c)), titel: 'unten verweist noch auf kein Rechteck', hilfen: ['Du willst unten schon färben, aber das Objekt gibt es noch nicht. Beim Start kommt deshalb die Meldung mit null. Erst mit new erzeugen, dann färben.'] }
        ]
    };

    const FA = 'Fahrer.java';
    R['j10-21-autofahrer'] = {
        titel: 'Projekt Autofahrer', testdateien: ['TestAuto.java', 'TestFahrer.java'], abschluss: 'Der Fahrer steuert sein Auto, ohne selbst zu rechnen. Genau so arbeiten Objekte zusammen.',
        schritte: [
            { nr: '1', kurz: 'Auto', titel: 'Klasse Auto', ziel: 'Laut Klassendiagramm auf dem Blatt.', code: [{ t: 'class Auto mit Attribut geschwindigkeit', ok: c => attr(c, A, 'geschwindigkeit') }, { t: 'Konstruktor mit einem Parameter', ok: c => /Auto\s*\(\s*\w+\s+\w+\s*\)\s*\{/.test(c.code(A)) }, { t: 'werdeSchneller und werdeLangsamer', ok: c => c.kopf(A, 'werdeSchneller') && c.kopf(A, 'werdeLangsamer') }],
                tests: [['konstruktor', 'new Auto(30) fährt 30', () => ['Kommt der übergebene Wert im Attribut geschwindigkeit an?']], ['schneller', 'werdeSchneller(20) zählt dazu', () => ['Die alte Geschwindigkeit darf nicht verloren gehen. Du brauchst sie auch rechts vom =.']], ['langsamer', 'werdeLangsamer(10) zieht ab']],
                hilfen: ['Beginne mit dem Auto, denn der Fahrer braucht es. Attribut, Konstruktor, zwei Methoden.', 'werdeSchneller(wieviel) bekommt eine Zahl. Neue Geschwindigkeit = alte Geschwindigkeit + diese Zahl.', { code: '// Beispiel: ein Sparschwein\nvoid einwerfen(int betrag) {\n   inhalt = inhalt + betrag;\n}' }] },
            { nr: '2', kurz: 'Fahrer', titel: 'Klasse Fahrer', ziel: 'Der Fahrer erzeugt sein Auto selbst im Konstruktor.', code: [{ t: 'Attribut meinAuto mit dem Datentyp Auto', ok: c => { const a = attr(c, FA, 'meinAuto'); return a && a.typ === 'Auto'; } }, { t: 'im Konstruktor entsteht das Auto mit new', ok: c => /\bmeinAuto\s*=\s*new\s+Auto\s*\(/.test(c.rumpf(FA, 'Fahrer')) }, { t: 'beschleunige und bremse rufen Methoden von meinAuto auf', ok: c => /meinAuto\s*\.\s*werdeSchneller\s*\(/.test(c.rumpf(FA, 'beschleunige')) && /meinAuto\s*\.\s*werdeLangsamer\s*\(/.test(c.rumpf(FA, 'bremse')) }],
                tests: [['fahrerHatEinAuto', 'Der Fahrer hat einen Namen und ein Auto', () => ['Ist meinAuto nach dem Konstruktor wirklich gefüllt, oder noch null?']], ['beschleunigen', 'beschleunige(50) macht das Auto schneller'], ['bremsen', 'bremse(20) macht es langsamer'], ['jederHatSeinEigenesAuto', 'Zwei Fahrer haben zwei Autos']],
                hilfen: ['Ein Attribut kann als Datentyp auch eine Klasse haben. Dann enthält es einen Verweis auf ein Objekt.', 'Der Fahrer rechnet nicht selbst. Er sagt seinem Auto, was es tun soll.', { code: '// Beispiel: eine Trainerin und ihre Stoppuhr\nclass Trainerin {\n   Stoppuhr meineUhr;\n\n   Trainerin() {\n      meineUhr = new Stoppuhr();\n   }\n\n   void losgehts() {\n      meineUhr.starte();\n   }\n}' }] },
            { nr: '3', kurz: 'Hauptprogramm', titel: 'Probefahrt', code: [{ t: 'ein Fahrer wird erzeugt', ok: c => /new\s+Fahrer\s*\(/.test(c.code(H)) }, { t: 'er beschleunigt und bremst', ok: c => /\.\s*beschleunige\s*\(/.test(c.code(H)) && /\.\s*bremse\s*\(/.test(c.code(H)) }, { t: 'die Geschwindigkeit wird ausgegeben', ok: c => /print(ln)?\s*\([^;]*geschwindigkeit/i.test(c.code(H)) }],
                hilfen: ['Die Geschwindigkeit steht im Auto, nicht im Fahrer. Du gehst über zwei Verweise: vom Fahrer zu seinem Auto, vom Auto zum Attribut.', { code: '// Beispiel\nprintln(anna.meineUhr.sekunden);' }] }
        ],
        muster: [
            { schritt: '2', wenn: c => /\bAuto\s+meinAuto\s*=\s*new/.test(c.rumpf(FA, 'Fahrer')) && ort(c, FA, /\bAuto\s+meinAuto\s*=\s*new/), titel: 'Das Auto ist nach dem Konstruktor wieder weg', hilfen: ['Auto meinAuto = new … legt im Konstruktor eine neue lokale Variable an. Das Attribut gleichen Namens bleibt null. Lass den Datentyp Auto weg.'] },
            { schritt: '2', wenn: c => /meinAuto\s*\.\s*geschwindigkeit\s*[-+]?=/.test(c.code(FA)) && ort(c, FA, /meinAuto\s*\.\s*geschwindigkeit\s*[-+]?=/), titel: 'Der Fahrer greift in den Motor', hilfen: ['Das funktioniert, aber die Rechnung gehört ins Auto. Es hat dafür werdeSchneller und werdeLangsamer. In Station 2.4 siehst du, warum das besser ist.'] },
            { schritt: '2', wenn: c => /(?:^|[;{}\s])Auto\s*\.\s*werde/.test(c.code(FA)) && ort(c, FA, /\bAuto\s*\.\s*werde/), titel: 'Klasse oder Objekt?', hilfen: ['Auto (groß) ist der Bauplan. Schneller werden kann nur ein bestimmtes Auto, nämlich meinAuto.'] },
            { schritt: '1', wenn: c => /geschwindigkeit\s*=\s*wieviel\b/.test(c.rumpf(A, 'werdeSchneller')), titel: 'Die alte Geschwindigkeit ist weg', hilfen: ['Du überschreibst die Geschwindigkeit, statt etwas dazuzuzählen.'] }
        ]
    };

    const S = 'Spiel.java', ST = 'Stern.java', L = 'Leben.java';
    const spielAttr = (c, d) => attribute(c.code(d)).find(a => a.typ === 'Spiel');
    R['j10-21-sterne'] = {
        titel: 'Projekt Sterne fangen', testdateien: ['TestSpiel.java', 'TestHerzen.java', 'TestStern.java'], abschluss: 'Alle Objekte kennen sich. Viel Spaß beim Fangen!',
        schritte: [
            Object.assign({ nr: 'start', kurz: 'Spielen', titel: 'Erst spielen, dann reparieren', ziel: 'Zwei Dinge sind kaputt. Welche?' }, starten('Fange mit a und d ein paar Sterne und lass auch welche fallen. Achte auf die Herzen.')),
            { nr: '0', titel: 'Das Spiel zählt die Leben', ziel: 'anzahlLeben und einLebenAbzug() wandern vom Stern ins Spiel.', code: [{ t: 'Spiel hat das Attribut anzahlLeben', ok: c => attr(c, S, 'anzahlLeben') }, { t: 'Spiel hat die Methode einLebenAbzug()', ok: c => c.kopf(S, 'einLebenAbzug') }, { t: 'im Stern sind beide verschwunden', ok: c => !attr(c, ST, 'anzahlLeben') && !c.kopf(ST, 'einLebenAbzug') }],
                tests: [['spielZaehltLeben', 'Das Spiel hat 3 Leben und kann eines abziehen']],
                hilfen: ['Ausschneiden und in der Klasse Spiel an den markierten Stellen einfügen.', 'Danach meldet der Stern Fehler: Er kennt anzahlLeben nicht mehr. Das ist in Ordnung und wird mit TODO 6 repariert.'] },
            { nr: '1', kurz: 'TODO 1–4', titel: 'Ein Herz kennt sein Spiel', ziel: 'In der Klasse Leben: Referenzattribut, Parameter, Zuweisung, Abfrage.', code: [{ t: 'TODO 1: Attribut vom Typ Spiel', ok: c => spielAttr(c, L) }, { t: 'TODO 2: zweiter Parameter vom Typ Spiel', ok: c => /Leben\s*\(\s*int\s+\w+\s*,\s*Spiel\s+\w+\s*\)/.test(c.code(L)) }, { t: 'TODO 3: der Parameter wird im Attribut gespeichert', ok: c => { const a = spielAttr(c, L); return a && new RegExp('\\b' + a.name + '\\s*=(?!=)').test(c.rumpf(L, 'Leben')); } }, { t: 'TODO 4: anzahlLeben des Spiels wird mit nummer verglichen', ok: c => /\.\s*anzahlLeben\s*(>=|<|>|<=)[^)]*nummer|nummer\s*(<=|>|<|>=)\s*\w+\s*\.\s*anzahlLeben/.test(c.rumpf(L, 'act')) }],
                tests: [['dreiLebenDreiHerzen', '3 Leben: alle Herzen sichtbar', () => ['Bei 3 Leben muss auch Herz Nummer 3 noch zu sehen sein. Größer oder größer gleich?']], ['zweiLebenZweiHerzen', '2 Leben: Herz 3 verschwindet', () => ['Herz 3 soll verschwinden, sobald es weniger Leben gibt als seine Nummer. Gibt es einen else-Zweig mit setVisible(false)?']]],
                hilfen: ['Das Herz muss nachsehen können, wie viele Leben das Spiel gerade hat. Dafür braucht es einen Verweis auf das Spiel.', 'Die Schritte kennst du: Attribut deklarieren, im Konstruktor einen Parameter vom gleichen Typ annehmen, Parameter ins Attribut kopieren.', { code: '// Beispiel: ein Schüler kennt seine Klasse\nclass Schueler {\n   Schulklasse klasse;\n\n   Schueler(Schulklasse klasseNeu) {\n      klasse = klasseNeu;\n   }\n\n   void act() {\n      if (klasse.anzahlStuehle < 5) { … }\n   }\n}' }] },
            { nr: '5', titel: 'Das Spiel gibt sich selbst mit', ziel: 'Jedes Herz bekommt beim Erzeugen einen Verweis auf das Spiel.', code: [{ t: 'alle drei Herzen bekommen this', ok: c => anzahl(c.code(S), /new\s+Leben\s*\(\s*\d\s*,\s*this\s*\)/g) === 3 }],
                tests: [['herzenKennenDasSpiel', 'Jedes Herz kennt sein Spiel', () => ['Wird im Konstruktor von Leben der Parameter wirklich ins Attribut spiel kopiert? Ein neues lokales Spiel spiel = … würde nicht reichen.']]],
                hilfen: ['Wir sind in der Klasse Spiel. Das Objekt, das gerade entsteht, ist selbst das Spiel. Es heißt this.', 'new Leben(1) reicht nicht mehr, weil der Konstruktor jetzt zwei Werte erwartet.'] },
            { nr: '6', titel: 'Auch der Stern kennt das Spiel', ziel: 'TODO 6 und 6.1 bis 6.6.', code: [{ t: '6: new Stern(this)', ok: c => /new\s+Stern\s*\(\s*this\s*\)/.test(c.code(S)) }, { t: '6.1–6.3: Attribut, Parameter, Zuweisung', ok: c => { const a = spielAttr(c, ST); return a && /Stern\s*\(\s*Spiel\s+\w+\s*\)/.test(c.code(ST)) && new RegExp('\\b' + a.name + '\\s*=(?!=)').test(c.rumpf(ST, 'Stern')); } }, { t: '6.4: Kollision mit dem Spieler des Spiels', ok: c => /collidesWith\s*\(\s*(?:this\s*\.\s*)?\w+\s*\.\s*spieler\s*\)/.test(c.rumpf(ST, 'act')) }, { t: '6.5: das Spiel zieht ein Leben ab', ok: c => /\w+\s*\.\s*einLebenAbzug\s*\(/.test(c.rumpf(ST, 'act')) }, { t: '6.6: die Leben des Spiels werden abgefragt', ok: c => /\w+\s*\.\s*anzahlLeben\s*(==|<=|<)/.test(c.rumpf(ST, 'act')) }],
                tests: [['sternKenntDasSpiel', 'Der Stern kennt das Spiel'], ['gefangen', 'Gefangener Stern: wird schneller, kostet kein Leben', () => ['Der Stern liegt im Test genau auf der Figur. Prüfst du die Berührung mit dem Spieler-Objekt, das im Spiel steckt?']], ['verpasst', 'Verpasster Stern kostet ein Leben']],
                hilfen: ['Der Stern braucht dasselbe wie das Herz: Attribut, Parameter, Zuweisung. Schau in deiner Klasse Leben nach.', 'Der Spieler ist ein Attribut des Spiels. Vom Stern aus gehst du also erst zum Spiel, dann mit einem Punkt weiter zum Spieler.', 'Auch einLebenAbzug() gehört jetzt dem Spiel. Vor dem Punkt steht, wessen Methode du aufrufst.'] }
        ],
        muster: [
            { schritt: '1', wenn: c => /\bSpiel\s+\w+\s*=/.test(c.rumpf(L, 'Leben')) && ort(c, L, /\bSpiel\s+\w+\s*=/), titel: 'Im Konstruktor entsteht eine neue Variable', hilfen: ['Mit Spiel davor legst du eine lokale Variable an, die sofort wieder verschwindet. Das Attribut bleibt null. Lass den Datentyp weg.'] },
            { schritt: '1', wenn: c => /\bnew\s+Spiel\s*\(/.test(c.code(L) + c.code(ST)), titel: 'Ein zweites Spiel?', hilfen: ['new Spiel() erzeugt ein ganz neues Spiel mit eigenen Leben. Du brauchst keinen neuen Gegenstand, sondern einen Verweis auf das vorhandene Spiel. Der kommt über den Konstruktor herein.'] },
            { schritt: '6', wenn: c => /Spiel\s*\.\s*(spieler|anzahlLeben|einLebenAbzug)/.test(c.code(ST)) && ort(c, ST, /\bSpiel\s*\.\s*\w+/), titel: 'Klasse oder Objekt?', hilfen: ['Spiel (groß) ist die Klasse. Du brauchst das Objekt, also den Namen deines Attributs.'] }
        ],
        fehler: [
            { muster: /Der Bezeichner anzahlLeben ist an dieser Stelle|keine passende Methode/, titel: 'Der Stern ist gerade eine Baustelle', art: 'info', nebenbei: ['1', '5'], text: (m, f, c) => f.datei === ST && attr(c, S, 'anzahlLeben') ? ['anzahlLeben und einLebenAbzug() wohnen jetzt im Spiel. Der Stern kommt erst wieder an sie heran, wenn er das Spiel kennt: TODO 6.1 bis 6.6.', 'Du kannst trotzdem zuerst die Herzen fertig machen (TODO 1 bis 5). Getestet werden kann erst, wenn alles ohne Fehler ist.', 'Im Stern schreibst du dann: Name deines Referenzattributs, Punkt, anzahlLeben oder einLebenAbzug().'] : null },
            { muster: /kein passender Konstruktor/, titel: 'Beim Erzeugen fehlt noch ein Wert', nebenbei: ['1'], text: (m, f, c) => f.datei === S ? ['Der Konstruktor von Leben oder Stern erwartet jetzt auch ein Spiel. Beim Erzeugen fehlt dieser Wert noch, das ist TODO 5 oder TODO 6.', 'Welches Objekt soll mitgegeben werden? Das Spiel, in dessen Konstruktor wir gerade sind.'] : null },
            { muster: /Datentyp Spieler|Bezeichner Spieler /, text: () => ['Spieler (groß) ist die Klasse. collidesWith braucht ein bestimmtes Objekt. Das Spieler-Objekt ist ein Attribut des Spiels.'] }
        ]
    };

    // =====================================================================
    //  2.2 Typumwandlung
    // =====================================================================
    const exit = c => anzahl(c.code(H), /System\s*\.\s*exit/g);
    R['j10-22-intro'] = {
        titel: 'Projekt Intro', abschluss: 'Alle drei TODOs sind erledigt. Übertrage die Ergebnisse in die Tabelle auf dem Blatt.',
        schritte: [
            { nr: 'a', kurz: 'Vorhersage', titel: 'Mit der Vorhersage vergleichen', ziel: 'Erst das Blatt ausfüllen, dann starten.', ziel2: 'Programm gestartet', erledigt: c => merk(c, 'start', /Test58/.test(lief(c))), hilfen: ['Java liest eine Zeile mit + von links nach rechts. Sobald ein Text beteiligt ist, wird angehängt statt gerechnet.'] },
            { nr: '1', titel: 'Eigene Kombinationen', ziel: 'Mindestens zwei eigene println-Zeilen. Vor jedem Start vorhersagen.', code: [{ t: 'zwei eigene Zeilen bei TODO 1', ok: c => merk(c, 'eigene', anzahl(c.code(H).split(/System\s*\.\s*exit|println\s*\(\s*0\s*\+/)[0], /println\s*\(/g) >= 7) }],
                hilfen: ['Interessant wird es, wenn Zahlen vor dem Text stehen. Was ergibt eine Zahl plus eine Zahl plus ein Text?', 'Probiere auch Klammern: Sie werden zuerst ausgerechnet.'] },
            { nr: '2', titel: 'Rechnen mit Zeichen', ziel: 'Entferne die Zeile mit System.exit(1) bei TODO 2.', ziel2: 'die Ausgabe von 0 + \'A\' erscheint', erledigt: c => merk(c, 'zeichen', /^65\s*$/m.test(lief(c))),
                hilfen: ['System.exit(1) beendet das Programm. Alles dahinter wird nie ausgeführt. Lösche die ganze Zeile.', 'Ein einzelnes Zeichen in einfachen Anführungszeichen ist ein char. Jedes Zeichen hat im Computer eine Nummer.'] },
            { nr: '3', titel: 'Umwandlung erzwingen', ziel: 'Entferne bei TODO 3 erst System.exit(1), dann die Kommentarstriche. Lies die Meldung und repariere die Zeile.', code: [{ t: 'kein System.exit mehr', ok: c => exit(c) === 0 }, { t: 'x bekommt 3.7, umgewandelt in int', ok: c => /\bint\s+x\s*=\s*\(\s*int\s*\)\s*\(?\s*3\.7/.test(c.code(H)) }], ziel2: 'gestartet, der Wert von x erscheint', erledigt: c => merk(c, 'cast', /\(\s*int\s*\)\s*\(?\s*3\.7/.test(c.code(H)) && /^3\s*$/m.test(lief(c))),
                hilfen: ['Der Compiler passt auf: In eine int-Variable passen keine Nachkommastellen.', 'Mit dem Zieldatentyp in runden Klammern direkt vor dem Wert sagst du: Ich nehme den Verlust in Kauf.', { code: '// Beispiel\nint vollePizzen = (int) 4.25;' }] },
            { nr: '4', kurz: 'Tabelle', titel: 'Weitere Umwandlungen für das Blatt', zusatz: true, code: [{ t: '(int) -3.7', ok: c => merk(c, 'neg', /\(\s*int\s*\)\s*\(?\s*-\s*3\.7/.test(c.code(H))) }, { t: '(char) 66', ok: c => merk(c, 'char', /\(\s*char\s*\)\s*66/.test(c.code(H))) }, { t: '(int) \'a\'', ok: c => merk(c, 'a', /\(\s*int\s*\)\s*'a'/.test(c.datei(H))) }, { t: '(int) 4294967298L', ok: c => merk(c, 'lang', /\(\s*int\s*\)\s*4294967298L/i.test(c.code(H))) }], hilfen: ['Gib jedes Ergebnis mit println(…) aus und trage es in die Tabelle ein. Wird gerundet oder abgeschnitten?'] }
        ],
        fehler: [{ muster: /Datentyp double und kann daher der Variablen auf der linken Seite \(Datentyp int\)/, titel: 'Genau das ist der Stolperstein von TODO 3', text: () => ['Rechts steht eine Kommazahl, links eine Variable für ganze Zahlen. Was ginge verloren, wenn Java das einfach erlauben würde?', 'Notiere deine Idee. Dann lies auf der Seite den Abschnitt „Explizite Typumwandlung“ und repariere die Zeile.'] },
            { muster: /Datentyp int und kann daher der Variablen auf der linken Seite \(Datentyp String\)/, text: () => ['Beim Aneinanderhängen mit + macht Java aus der Zahl einen Text, bei einer Zuweisung nicht. Hänge die Zahl an einen leeren Text: "" + …'] }]
    };

    // =====================================================================
    //  2.3 Polymorphie
    // =====================================================================
    const FR = 'Frosch.java', HT = 'Haustier.java';
    R['j10-23-rennen'] = {
        titel: 'Projekt Haustier-Rennen', testdateien: ['TestBesitzer.java'], abschluss: 'Du hast die dynamische Bindung gesehen: Der Behälter sagt, was erlaubt ist, das Objekt sagt, was passiert.',
        schritte: [
            Object.assign({ nr: 'a', kurz: 'Rennen', titel: 'Mehrmals starten', ziel: 'Welche Objekte landen in der Variablen h?' }, starten('Welches Tier läuft, entscheidet der Zufall.')),
            { nr: '1.0', titel: 'Dein Frosch', ziel: 'Trage beim Besitzer deinen Namen ein.', code: [{ t: 'besitzer ist nicht mehr "Platzhalter"', ok: c => /besitzer\s*=\s*"(?!Platzhalter")[^"]+"/.test(c.datei(FR)) }], hilfen: ['Die Stelle ist im Konstruktor der Klasse Frosch. Der Name steht in Anführungszeichen.'] },
            { nr: '1.2', titel: 'h.besitzerAusgeben() aufrufen', ziel: 'Entferne im Hauptprogramm bei TODO 1.2 die Kommentarstriche und lies die Meldung.', ziel2: 'Meldung des Compilers gesehen', erledigt: c => merk(c, 'abgelehnt', c.fehler.some(f => f.datei === H && /keine passende Methode/.test(f.text)) || !!c.kopf(HT, 'besitzerAusgeben')), hilfen: ['Vor h steht noch // TODO 1.2:. Lösche das, dann gehört die Zeile zum Programm.'] },
            { nr: '2a', kurz: 'Aufgabe 2a', titel: 'Haustier bekommt die Methode auch', ziel: 'besitzerAusgeben() in Haustier gibt „Ein Haustier ohne Besitzer“ aus.', code: [{ t: 'Haustier hat besitzerAusgeben()', ok: c => c.kopf(HT, 'besitzerAusgeben') }, { t: 'die Methode gibt etwas aus', ok: c => /print/.test(c.rumpf(HT, 'besitzerAusgeben')) }],
                tests: [['oberklasseHatDieMethode', 'Auch ein Haustier kann es'], ['alleTiereInDerOberklasse', 'Alle Tiere in Variablen vom Typ Haustier']],
                hilfen: ['Der Compiler lässt über h nur zu, was die Klasse Haustier kennt. Also muss die Methode dort stehen.', 'Gleicher Name, gleiche Parameter, gleicher Rückgabetyp wie in den Unterklassen.'] },
            { nr: '2b', kurz: 'TODO 2.1/2.2', titel: 'Teil 2 ausprobieren', ziel: 'Teil 1 auskommentieren, Teil 2 einkommentieren. Vorhersagen, dann starten.', code: [{ t: 'Teil 1 ist auskommentiert', ok: c => !/Random\s*\.\s*randint\s*\(\s*0\s*,\s*3/.test(c.code(H)) }, { t: 'Teil 2 ist aktiv', ok: c => /tier1\s*\.\s*besitzerAusgeben/.test(c.code(H)) }], ziel2: 'drei Tiere melden sich in der Konsole', erledigt: c => merk(c, 'drei', /gehört[\s\S]*gehört[\s\S]*gehört/.test(lief(c))),
                hilfen: ['/* beginnt einen Kommentar, */ beendet ihn. Setze das Paar um den ganzen Block von Teil 1 und entferne es bei Teil 2.', 'Lass das Rennen zu Ende laufen, dann liest auch der Coach die Ausgabe.', 'Im Kommentar von Teil 1 steht bei TODO 2.1 selbst ein /* und */. Lösche diese Zeile, sonst endet dein Kommentar zu früh.'] }
        ],
        muster: [{ schritt: '2a', wenn: c => /besitzer\b(?!Ausgeben)/.test(c.code(HT)), titel: 'Haustier hat keinen Besitzer', hilfen: ['Das Attribut besitzer gibt es nur in den Unterklassen. Hier genügt ein fester Text.'] }],
        fehler: [{ muster: /keine passende Methode/, titel: 'Genau das ist der Stolperstein von TODO 1.2', text: (m, f, c) => f.datei === H && /besitzerAusgeben/.test(c.code(H)) && !c.kopf(HT, 'besitzerAusgeben') ? ['Der Compiler lehnt h.besitzerAusgeben() ab, obwohl in h gerade eine Schildkröte steckt. Er kennt nur den Datentyp der Variablen, nicht das Objekt, das später darin liegt.', 'Notiere auf dem Blatt (1c): Welche Methoden darf er für h zulassen? Danach geht es mit Aufgabe 2a weiter, dort löst sich die Meldung auf.'] : null }]
    };

    // =====================================================================
    //  2.4 Zugriffsrechte
    // =====================================================================
    const offen = (c, d) => attribute(c.code(d)).filter(a => a.sicht !== 'private');
    const gesichert = (datei) => ({ t: datei.replace('.java', '') + ': alle Attribute private', ok: c => attribute(c.code(datei)).length > 0 && !offen(c, datei).length });
    R['j10-24-breakout'] = {
        titel: 'Projekt Breakout', testdateien: ['TestNachDemAbsichern.java'], fehlerGewollt: [H], abschluss: 'Alles ist abgesichert, und das Spiel läuft noch. Jetzt geht nur noch, was die Klassen erlauben.',
        schritte: [
            { nr: '1.1', kurz: 'Trick 1', titel: 'Schnellerer Schläger', ziel: 'Nur das Hauptprogramm verändern.', code: [{ t: 'geschwindigkeit des Schlägers geändert', ok: c => merk(c, 't1', /meinSpiel\s*\.\s*meinSchlaeger\s*\.\s*geschwindigkeit\s*\+?=/.test(c.code(H))) }], hilfen: ['Vom Objekt meinSpiel kommst du mit einem Punkt zum Schläger und mit dem nächsten zu dessen Attribut.', 'Wie das Attribut heißt, steht in der Klasse Schlaeger.'] },
            { nr: '1.2', kurz: 'Trick 2', titel: 'Mehr Leben', code: [{ t: 'leben geändert', ok: c => merk(c, 't2', /meinSpiel\s*\.\s*leben\s*\+?=/.test(c.code(H))) }], hilfen: ['Das Attribut leben gehört direkt zum Spiel.'] },
            { nr: '1.3', kurz: 'Trick 3', titel: 'Punkte ohne Treffer', code: [{ t: 'Punkte erhöht', ok: c => merk(c, 't3', /meinSpiel\s*\.\s*(punkte\s*(\+\+|\+?=)|punkteErhoehen\s*\()/.test(c.code(H))) }], hilfen: ['Es gibt zwei Wege: das Attribut überschreiben oder eine Methode aufrufen, die eigentlich für die Blöcke gedacht ist.'] },
            { nr: '1.4', kurz: 'Trick 4', titel: 'Der Schläger folgt dem Ball', code: [{ t: 'eine Schleife, die nie endet', ok: c => merk(c, 't4a', /while\s*\(\s*true\s*\)/.test(c.code(H))) }, { t: 'der Schläger springt zur x-Position des Balls', ok: c => merk(c, 't4b', /meinSchlaeger\s*\.\s*moveTo\s*\([^;]*meinBall\s*\.\s*getCenterX/.test(c.code(H))) }],
                hilfen: ['Eine Bedingung, die immer wahr ist, ist einfach true.', 'moveTo(x, y) setzt den Schläger. Das x kommt vom Ball, das y bleibt fest: Der Schläger liegt bei etwa 490.'] },
            { nr: '2a', kurz: 'Aufgabe 2a', titel: 'Spiel absichern', ziel: 'Alle Attribute in Spiel auf private setzen.', code: [gesichert(S)], tests: [['ballGehtAufStart', 'Der Ball lässt sich noch auf Start setzen']], hilfen: ['Ersetze vor jedem Attribut public durch private. Methoden und Konstruktor bleiben public.', 'Danach werden Zeilen im Hauptprogramm rot. Das ist der Sinn der Sache: Notiere, welche.'] },
            { nr: '2b', kurz: 'Aufgabe 2b', titel: 'Ball, Schläger und Block absichern', code: [gesichert('Ball.java'), gesichert('Schlaeger.java'), gesichert('Block.java')], tests: [['setterPrueftDieGroesse', 'Der Setter lehnt unsinnige Größen ab'], ['farbeUeberGetter', 'Die Farbe kommt über den Getter']], hilfen: ['Auch die Referenzattribute (meinBall, meinSpiel, meinSchlaeger) gehören dazu.', 'Für die Tests genügt es, wenn nur noch das Hauptprogramm rot ist.'] },
            { nr: '2c', kurz: 'Spiel läuft', titel: 'Tricks ausbauen und starten', ziel: 'Kommentiere die Zeilen aus, die der Compiler nicht mehr zulässt.', ziel2: 'abgesichert und ohne Fehler gestartet', erledigt: c => { const ok = [S, 'Ball.java', 'Schlaeger.java', 'Block.java'].every(d => !offen(c, d).length) && !c.fehler.length; if (!ok) c.gelaufen.vorher = c.gelaufen.starts; return merk(c, 'sicher', ok && c.gelaufen.starts > (c.gelaufen.vorher || 0)); }, hilfen: ['Welcher Trick geht jetzt immer noch? Suche nach einer öffentlichen Methode, die man missbrauchen kann.'] }
        ],
        muster: [
            { schritt: '2a', wenn: c => /private\s+Spiel\s*\(/.test(c.code(S)), titel: 'Der Konstruktor ist jetzt privat', hilfen: ['Das ist der Versuch aus Aufgabe 2c: Von außen kann niemand mehr ein Spiel erzeugen. Beschreibe die Meldung auf dem Blatt und stelle den Konstruktor dann wieder auf public.'] },
            { wenn: c => /private\s+void\s+act\s*\(/.test(c.code(S) + c.code('Ball.java') + c.code('Schlaeger.java') + c.code('Block.java')), titel: 'act() muss öffentlich bleiben', hilfen: ['act() wird von der Spielwelt aufgerufen, also von außen. Setze nur Attribute und reine Hilfsmethoden auf private.'] }
        ],
        fehler: [{ muster: /(?:Attribut|Methode) (\w+) hat die Sichtbarkeit private/, titel: 'Der Trick ist gesperrt', text: (m, f) => f.datei === H ? ['„' + m[1] + '“ ist jetzt private. Der Compiler lässt das Hauptprogramm nicht mehr heran. Genau das soll passieren.', 'Notiere die Zeile auf dem Blatt (2a). Sind alle Klassen abgesichert, kommentierst du die roten Zeilen aus, damit das Spiel wieder startet.'] : null },
            { muster: /hat die Sichtbarkeit private/, text: m => ['Hier braucht eine andere Klasse etwas, das jetzt privat ist. Biete dafür eine öffentliche Methode an, zum Beispiel einen Getter.', { code: '// Beispiel: eine Klasse Tresor\nprivate int inhalt;\n\npublic int gibInhalt() {\n   return inhalt;\n}' }] },
            { muster: /kein passender Konstruktor/, text: (m, f, c) => /private\s+Spiel\s*\(/.test(c.code(S)) ? ['Der Konstruktor von Spiel ist privat. Deshalb klappt new Spiel() hier nicht mehr (Aufgabe 2c). Beschreibe das auf dem Blatt und stelle ihn wieder auf public.'] : null }]
    };

    // =====================================================================
    //  2.5 Arrays
    // =====================================================================
    const ZU = 'Zufallszahlen.java', zb = c => c.rumpf(ZU, 'zufaelligBelegen'), zw = c => c.rumpf(ZU, 'zweiWuerfel'), zk = c => c.rumpf(ZU, 'Zufallszahlen');
    const schleife = r => /\bfor\s*\(/.test(r) || /\bwhile\s*\(/.test(r);
    const zuGross = (c, d, feld) => { const m = new RegExp('<=\\s*' + feld + '\\s*\\.\\s*length(?!\\s*-)').exec(c.code(d)); return m && ort(c, d, new RegExp('<=\\s*' + feld + '\\s*\\.\\s*length')); };
    const bisLaenge = { titel: 'Eine Zelle zu viel', hilfen: ['Mit <= läuft die Schleife bis zum Index length. Den gibt es nicht, weil die Zählung bei 0 beginnt: Der letzte Index ist length - 1.'] };
    R['j10-25-zufall'] = {
        titel: 'Projekt Zufallszahlen', testdateien: ['TestFeld.java'], abschluss: 'Eine Schleife, beliebig viele Zellen. Dafür sind Felder da.',
        schritte: [
            { nr: '1', titel: 'Vier einzelne Variablen', ziel: 'zahl1 bis zahl3 ergänzen, Werte zuweisen, ausgeben.', code: [{ t: 'Attribute zahl1, zahl2 und zahl3', ok: c => ['zahl1', 'zahl2', 'zahl3'].every(n => attr(c, ZU, n)) }, { t: 'alle bekommen im Konstruktor einen Wert', ok: c => ['zahl1', 'zahl2', 'zahl3'].every(n => new RegExp('\\b' + n + '\\s*=(?!=)').test(zk(c))) }, { t: 'und werden ausgegeben', ok: c => ['zahl1', 'zahl2', 'zahl3'].every(n => new RegExp('print(?:ln)?\\s*\\([^;]*\\b' + n + '\\b').test(zk(c))) }], hilfen: ['Mach es für jede Zahl genauso wie für zahl0. Ja, das ist mühsam. Genau darum geht es gleich.'] },
            { nr: '2', titel: 'Das erste Feld', ziel: 'Übertrage den Code vom Blatt.', code: [{ t: 'Attribut zahlenFeld vom Typ int[]', ok: c => { const a = attr(c, ZU, 'zahlenFeld'); return a && a.typ === 'int[]'; } }, { t: 'im Konstruktor mit new erzeugt', ok: c => /zahlenFeld\s*=\s*new\s+int\s*\[/.test(zk(c)) }, { t: 'gibZahlenFeld() einkommentiert (für die Tests)', ok: c => c.kopf(ZU, 'gibZahlenFeld') }],
                tests: [['feldErzeugt', 'Das Feld hat mindestens 8 Zellen'], ['belegtWieAufDemBlatt', 'Erste und letzte Zelle wie auf dem Blatt', () => ['Die erste Zelle hat den Index 0, nicht 1. Die achte Zelle hat den Index 7.']]],
                hilfen: ['Deklaration oben bei den Attributen, Erzeugung im Konstruktor. Beides steht auf dem Blatt.', 'Für die Tests gibt es unter dem Konstruktor eine vorbereitete Methode. Entferne dort die Kommentarstriche, sobald zahlenFeld existiert.', { code: '// Beispiel: Temperaturen einer Woche\nprivate double[] temperaturen;\n…\ntemperaturen = new double[7];\ntemperaturen[0] = 18.5;' }] },
            { nr: '3', titel: 'Alle Zellen würfeln', ziel: 'zufaelligBelegen(): jede Zelle bekommt eine Zahl von 1 bis 6 und wird ausgegeben.', code: [{ t: 'eine Wiederholung', ok: c => schleife(zb(c)) }, { t: 'die Zählvariable ist der Index', ok: c => /zahlenFeld\s*\[\s*[a-z]\w*\s*\]\s*=(?!=)/.test(zb(c)) }, { t: 'die Schleife richtet sich nach zahlenFeld.length', ok: c => /zahlenFeld\s*\.\s*length/.test(zb(c)) }, { t: 'die Zahlen werden ausgegeben', ok: c => /print/.test(zb(c)) }],
                tests: [['alleZellenGewuerfelt', 'Jede Zelle enthält 1 bis 6', () => ['Mindestens eine Zelle wurde ausgelassen oder enthält etwas anderes. Beginnt die Schleife bei 0? Läuft sie bis zur letzten Zelle?']], ['nichtUeberallDasselbe', 'Es wird für jede Zelle neu gewürfelt', () => ['Würfelst du vor der Schleife nur einmal? Dann bekommt jede Zelle dieselbe Zahl.']]],
                hilfen: ['Du willst für jede Zelle dasselbe tun. Das ist eine Wiederholung mit fester Anzahl, i läuft durch alle Indizes.', 'Random.randint(1, 6) liefert bei jedem Aufruf eine neue Zufallszahl.', { code: '// Beispiel: alle Lampen einschalten\nfor (int i = 0; i < helligkeit.length; i++) {\n   helligkeit[i] = 100;\n}' }] },
            { nr: '4', titel: 'Zwei Würfel, 100 Zellen', ziel: 'zweiWuerfel(): In jede Zelle kommt die Summe von zwei Würfen.', code: [{ t: 'das Feld hat 100 Zellen', ok: c => /new\s+int\s*\[\s*100\s*\]/.test(zk(c)) }, { t: 'eine Schleife über alle Zellen', ok: c => schleife(zw(c)) && /zahlenFeld\s*\[\s*[a-z]\w*\s*\]/.test(zw(c)) }, { t: 'zwei Würfe je Zelle', ok: c => anzahl(zw(c), /randint\s*\(/g) >= 2 }],
                tests: [['zweiWuerfelBereich', 'Jede Zelle enthält 2 bis 12'], ['zweiWuerfelVerteilung', 'Die 7 kommt viel öfter vor als die 2', c => /randint\s*\(\s*2\s*,\s*12/.test(zw(c)) ? ['randint(2, 12) liefert alle Summen gleich oft. Echte Würfel tun das nicht: Für die 7 gibt es sechs Möglichkeiten, für die 2 nur eine.', 'Wirf wirklich zwei Würfel und zähle zusammen.'] : /2\s*\*|\*\s*2/.test(zw(c)) ? ['Ein Wurf mal 2 ergibt nur gerade Zahlen. Es sollen zwei verschiedene Würfe sein.'] : ['Werden für jede Zelle zwei neue Würfe addiert?']]],
                hilfen: ['Die Schleife bleibt, wie sie ist. Nur das, was in die Zelle kommt, ändert sich.', 'Zwei Würfel heißt: zweimal würfeln und beide Ergebnisse addieren.'] }
        ],
        muster: [
            { schritt: '2', wenn: c => /\bint\s*\[\s*\]\s*zahlenFeld/.test(zk(c)) && ort(c, ZU, /\bint\s*\[\s*\]\s*zahlenFeld\s*=/), titel: 'Im Konstruktor entsteht ein zweites Feld', hilfen: ['Mit int[] davor legst du eine lokale Variable an. Das Attribut zahlenFeld bleibt null. Im Konstruktor steht nur noch der Name.'] },
            Object.assign({ wenn: c => zuGross(c, ZU, 'zahlenFeld') }, bisLaenge),
            { schritt: '3', wenn: c => /new\s+int\s*\[/.test(zb(c)), titel: 'Das Feld wird neu angelegt', hilfen: ['Ein neues Feld brauchst du hier nicht. Es gibt schon eines, du willst nur seine Zellen füllen.'] },
            { schritt: '3', wenn: c => /for\s*\(\s*int\s+\w+\s*=\s*1\b/.test(zb(c)) && ort(c, ZU, /for\s*\(\s*int\s+\w+\s*=\s*1\b/), titel: 'Die erste Zelle fehlt', hilfen: ['Die Schleife beginnt bei 1. Die erste Zelle hat aber den Index 0.'] },
            { schritt: '3', wenn: c => schleife(zb(c)) && /<\s*8\b/.test(zb(c)), titel: 'Feste Zahl in der Schleife', hilfen: ['Das klappt nur, solange das Feld genau 8 Zellen hat. Gleich werden es 100. Frage das Feld selbst nach seiner Länge.'] }
        ],
        absturz: [{ muster: /null/, text: (m, a, c) => ['zahlenFeld ist noch null. Deklariert hast du es vielleicht schon, aber wurde es mit new erzeugt?', 'Die Erzeugung gehört in den Konstruktor.'] }]
    };

    const M1 = 'Mosaik1.java', M2 = 'Mosaik2.java', mu = c => c.rumpf(M1, 'neuesMosaik'), sm = c => c.rumpf(M2, 'musterZeichnen');
    R['j10-25-mosaik'] = {
        titel: 'Projekt Mosaik', testdateien: ['TestMosaik.java'], abschluss: 'Der Smiley lacht. Mit zwei Indizes findest du jede Kachel.',
        schritte: [
            { nr: '1', titel: 'Das Raster anlegen', ziel: 'Erzeuge das zweidimensionale Array in Mosaik1.', code: [{ t: 'fuellung = new Rectangle[…][…]', ok: c => /fuellung\s*=\s*new\s+Rectangle\s*\[[^\]]+\]\s*\[[^\]]+\]/.test(c.rumpf(M1, 'Mosaik1')) }],
                tests: [['arrayGroesse', '5 mal 5 Kacheln', () => ['Der Rahmen ist 1200 Pixel breit. Links und rechts bleiben je 100 Pixel frei. Wie viele Kacheln zu 200 Pixeln passen dazwischen?']]],
                hilfen: ['Beim Start stürzt das Programm mit null ab: fuellung ist deklariert, aber noch nicht erzeugt.', 'Bei zwei Dimensionen stehen hinter dem Datentyp zwei Paar eckige Klammern: erst Spalten, dann Zeilen.', { code: '// Beispiel: Sitzplan mit 6 Spalten und 4 Reihen\nString[][] plan;\nplan = new String[6][4];' }] },
            { nr: '2', titel: 'Alle Kacheln legen', ziel: 'Eine Schleife für x, darin eine für y.', code: [{ t: 'zwei Schleifen ineinander', ok: c => /for\s*\([^)]*\bx\b[^)]*\)\s*\{[\s\S]*for\s*\([^)]*\by\b/.test(mu(c)) }, { t: 'Zelle [x][y] wird belegt', ok: c => /fuellung\s*\[\s*x\s*\]\s*\[\s*y\s*\]\s*=/.test(mu(c)) }, { t: 'die Bildposition hängt von x und y ab', ok: c => /erstelleQuadrat\s*\([^;]*\bx\b[^;]*\by\b/.test(mu(c)) }],
                tests: [['alleKachelnDa', 'Alle 25 Zellen sind gefüllt', () => ['Laufen beide Schleifen von 0 bis 4? Steht links fuellung[x][y]?']], ['kachelnLiegenRichtig', 'Jede Kachel liegt an ihrem Platz', () => ['Alle Kacheln liegen übereinander oder x und y sind vertauscht. Die x-Position wächst mit x, die y-Position mit y, jeweils um eine Kachelgröße.']]],
                hilfen: ['Die vorhandene Schleife legt eine Spalte. Für jede Spalte muss sie einmal laufen, also kommt außen eine zweite Schleife darum.', 'Für y steht die Rechnung schon da. Für x sieht sie genauso aus.', 'Vergiss die schließende Klammer der neuen Schleife nicht.'] },
            { nr: '3', kurz: 'Mosaik2', titel: 'Wechseln und TODO 3 erklären', ziel: 'Im Hauptprogramm auf Mosaik2 umstellen. Erkläre jemandem, wie anzahl berechnet wird.', code: [{ t: 'das Hauptprogramm erzeugt ein Mosaik2', ok: c => /new\s+Mosaik2\s*\(/.test(c.code(H)) }, { t: 'Mosaik1 ist dort weg', ok: c => !/new\s+Mosaik1\s*\(/.test(c.code(H)) }], hilfen: ['Lösche die Zeile mit Mosaik1 und entferne die Kommentarstriche vor der mit Mosaik2.', 'Setze die Zahlen ein: 1200 minus zweimal der Rand, geteilt durch die Kachelgröße.'] },
            { nr: '4', titel: 'Der Smiley', ziel: 'Zwei Augen und drei Kacheln Mund werden weiß.', code: [{ t: 'mindestens fünf Kacheln werden gefärbt', ok: c => anzahl(sm(c), /setFillColor\s*\(/g) >= 5 || (/\bfor\b/.test(sm(c)) && anzahl(sm(c), /setFillColor/g) >= 3) }], tests: [['smiley', 'Rechtes Auge und Mund sind weiß', () => ['Markiere die Zellen zuerst im Raster auf dem Blatt. Der erste Index ist die Spalte (x), der zweite die Zeile (y).']]], hilfen: ['Das linke Auge ist [1][1]: zweite Spalte, zweite Zeile. Wo liegt das rechte?', 'Für den Mund brauchst du drei Kacheln weiter unten, die mittlere am tiefsten.'] },
            { nr: '5', titel: 'Mit den Werten spielen', zusatz: true, code: [{ t: 'RAND_ABSTAND oder KACHEL_GROESSE geändert', ok: c => merk(c, 'werte', /class\s+Mosaik2/.test(c.code(M2)) && !(/RAND_ABSTAND\s*=\s*200\b/.test(c.code(M2)) && /KACHEL_GROESSE\s*=\s*200\b/.test(c.code(M2)))) }], hilfen: ['Halbiere die Kachelgröße. Was passiert mit dem Smiley, und warum?'] }
        ],
        muster: [
            { schritt: '1', wenn: c => /Rectangle\s*\[\s*\]\s*\[\s*\]\s*fuellung\s*=\s*new/.test(c.rumpf(M1, 'Mosaik1')), titel: 'Im Konstruktor entsteht ein zweites Array', hilfen: ['Mit Rectangle[][] davor legst du eine lokale Variable an. Das Attribut bleibt null. Lass den Datentyp links weg.'] },
            { schritt: '2', wenn: c => /fuellung\s*\[\s*y\s*\]\s*\[\s*x\s*\]/.test(mu(c)), titel: 'Zeile und Spalte vertauscht', hilfen: ['Verabredet ist [x][y]: erst die Spalte, dann die Zeile.'] },
            { schritt: '2', wenn: c => /fuellung\s*\[\s*0\s*\]\s*\[/.test(mu(c)) && anzahl(mu(c), /\bfor\b/g) > 1, titel: 'Immer dieselbe Spalte', hilfen: ['Links steht noch fuellung[0][y]. So überschreibst du in jedem Durchlauf die erste Spalte.'] }
        ],
        absturz: [{ muster: /null|reading 'length'/, text: () => ['fuellung ist noch null: Das Array ist deklariert, aber nicht erzeugt. Das ist TODO 1.', 'Die Zeile gehört in den Konstruktor, vor den Aufruf von neuesMosaik().'] }]
    };

    // =====================================================================
    //  2.6 Suchen
    // =====================================================================
    const LT = 'Laufteam.java', LA = 'Laeufer.java', ge = c => c.rumpf(LT, 'gibRundenGesamt');
    R['j10-26-runden'] = {
        titel: 'Projekt Runden', testdateien: ['TestRunden.java'], abschluss: 'Summieren und Auswählen: Mit diesen beiden Mustern löst du die meisten Aufgaben zu Feldern.',
        schritte: [
            { nr: '1', titel: 'gibRundenGesamt()', ziel: 'Die Summe aller Runden, in den vier Schritten vom Blatt.', code: [{ t: 'Methode gibRundenGesamt() mit Rückgabetyp int', ok: c => /\bint\s+gibRundenGesamt/.test(c.kopf(LT, 'gibRundenGesamt')) }, { t: '① eine Hilfsvariable beginnt bei 0', ok: c => /\bint\s+\w+\s*=\s*0\s*;/.test(ge(c)) }, { t: '② Schleife über die laeuferliste', ok: c => schleife(ge(c)) && /laeuferliste\s*\.\s*length|:\s*laeuferliste/.test(ge(c)) }, { t: '③ die Runden jeder Person kommen dazu', ok: c => /\.\s*gibRunden\s*\(/.test(ge(c)) && /\+/.test(ge(c)) }, { t: '④ return am Ende', ok: c => /return/.test(ge(c)) }],
                tests: [['summeDesTeams', 'Das Team hat 20 Runden', () => ['Rechne mit: Ida 8, Malik 12, Frieda 0, Jonas 0.', 'Steht return vielleicht in der Schleife? Dann ist schon nach der ersten Person Schluss.']], ['friedaLaeuftLos', 'Mit Friedas 5 Runden sind es 25', () => ['Wird wirklich jede Person gezählt, auch in der Mitte der Liste?']], ['auchDieLetzteZaehlt', 'Auch Jonas in der letzten Zelle zählt', () => ['Deine Schleife hört eine Zelle zu früh auf. i läuft, solange i < laeuferliste.length gilt.']], ['zweimalFragen', 'Zweimal fragen, gleiche Antwort', () => ['Beim zweiten Aufruf wird weitergezählt. Die Hilfsvariable gehört in die Methode, nicht zu den Attributen.']]],
                hilfen: ['Du hast den Ablauf auf dem Blatt schon in Worten: ① Hilfsvariable, ② Schleife, ③ dazuzählen, ④ zurückgeben. Je Schritt eine Zeile.', 'An die Runden kommst du nur über den Getter, denn das Attribut ist private.', { code: '// Beispiel: Gesamtgewicht aller Pakete\npublic int gibGewichtGesamt() {\n   int gesamt = 0;\n   for (int i = 0; i < pakete.length; i++) {\n      gesamt = gesamt + pakete[i].gibGewicht();\n   }\n   return gesamt;\n}' }] },
            { nr: '1b', kurz: 'Ausgabe', titel: 'Ergebnis ausgeben', code: [{ t: 'team.gibRundenGesamt() in println(…)', ok: c => /print(ln)?\s*\([^;]*team\s*\.\s*gibRundenGesamt\s*\(/.test(c.code(H)) }], hilfen: ['Die Methode liefert eine Zahl, zeigt sie aber nicht an. Schreibe den Aufruf in die Klammern von println(…).'] },
            { nr: '2', titel: 'Wer ist noch nicht gelaufen?', ziel: 'Schleife und Bedingung kombinieren.', code: [{ t: 'Schleife über die laeuferliste', ok: c => /\bfor\s*\([^{]*laeuferliste/.test(c.code(H)) }, { t: 'if fragt, ob die Runden gleich 0 sind', ok: c => /if\s*\([^{]*gibRunden\s*\(\s*\)\s*==\s*0/.test(c.code(H)) }], ziel2: 'nur Frieda und Jonas werden ausgegeben', erledigt: c => { const t = lief(c).split('gelaufen sind')[1] || ''; return merk(c, 'null', /Frieda/.test(t) && /Jonas/.test(t) && !/Ida|Malik/.test(t)); },
                hilfen: ['Fülle zuerst die Lücken auf dem Blatt, dann übertrage den Code.', 'Die Schleife besucht alle Personen, das if lässt nur manche durch. Zum Vergleichen brauchst du zwei Gleichheitszeichen.'] }
        ],
        muster: [
            { schritt: '1', wenn: c => /for[^{]*\{[^}]*return/.test(ge(c)) && ort(c, LT, /\breturn\s+(?!laeuferliste)\w+/), titel: 'return steht in der Schleife', hilfen: ['return beendet die Methode sofort, also schon nach der ersten Person. Es gehört hinter die schließende Klammer der Schleife.'] },
            { schritt: '1', wenn: c => /for[^{]*\{[^}]*\bint\s+\w+\s*=\s*0/.test(ge(c)), titel: 'Die Summe beginnt immer wieder bei 0', hilfen: ['Die Hilfsvariable wird in jedem Durchlauf neu angelegt. Sie gehört vor die Schleife.'] },
            { schritt: '1', wenn: c => { const m = /\bint\s+(\w+)\s*=\s*0/.exec(ge(c)); return m && new RegExp('\\b' + m[1] + '\\s*=\\s*laeuferliste\\s*\\[[^;+]*;').test(ge(c)); }, titel: 'Überschreiben statt dazuzählen', hilfen: ['Nach jedem Durchlauf enthält die Variable nur die Runden der letzten Person. Der alte Wert muss rechts vom = auch vorkommen.'] },
            { schritt: '1', wenn: c => /print/.test(ge(c)) && !/return/.test(ge(c)), titel: 'Ausgeben ist nicht zurückgeben', hilfen: ['Die Methode soll die Summe mit return liefern. Ausgegeben wird erst im Hauptprogramm.'] },
            Object.assign({ wenn: c => zuGross(c, LT, 'laeuferliste') || zuGross(c, H, 'laeuferliste') }, bisLaenge)
        ],
        fehler: [{ muster: /(?:Attribut) (runden) hat die Sichtbarkeit private/, titel: 'Der Stolperstein: runden ist private', text: () => ['Nur die Klasse Laeufer darf direkt an runden. Das kennst du aus Station 2.4.', 'Welche öffentliche Methode der Klasse Laeufer verrät dir die Runden?'] }]
    };

    const er = c => c.rumpf(LA, 'ersetzeAgTheater'), be = c => c.rumpf(LA, 'besuchtAg');
    R['j10-26-ags'] = {
        titel: 'Projekt AGs', testdateien: ['TestTheater.java', 'TestBesuchtAg.java'], abschluss: 'Du kannst in einem Feld suchen und gezielt ersetzen.',
        schritte: [
            { nr: '1', titel: 'ersetzeAgTheater()', ziel: 'Überall, wo „Theater“ steht, soll „Musical“ stehen.', code: [{ t: 'Schleife über das Feld ags', ok: c => schleife(er(c)) && /ags\s*\.\s*length/.test(er(c)) }, { t: 'Vergleich mit equals("Theater")', ok: c => /equals\s*\(\s*"Theater"\s*\)|"Theater"\s*\.\s*equals/.test(c.datei(LA)) }, { t: 'die Zelle bekommt den Wert "Musical"', ok: c => /ags\s*\[\s*\w+\s*\]\s*=\s*"Musical"/.test(c.datei(LA)) }],
                tests: [['theaterAnErsterStelle', 'Theater an erster Stelle'], ['theaterAnZweiterStelle', 'Theater an zweiter Stelle', () => ['An erster Stelle klappt es, an zweiter nicht. Wird jede Zelle geprüft?']], ['ohneTheater', 'Andere AGs bleiben', () => ['Es wird auch ersetzt, wo gar nicht Theater steht. Was passiert bei dir, wenn die Bedingung falsch ist?']]],
                hilfen: ['Das Muster kennst du: Schleife über alle Zellen, darin eine Bedingung für die aktuelle Zelle.', 'Ersetzen heißt: Die Zelle ags[i] bekommt einen neuen Wert.', { code: '// Beispiel: ausverkaufte Getränke umbenennen\nfor (int i = 0; i < karte.length; i++) {\n   if (karte[i].equals("Cola")) {\n      karte[i] = "Saft";\n   }\n}' }] },
            { nr: '1b', kurz: 'Ausprobieren', titel: 'An einer Person ausprobieren', code: [{ t: 'ersetzeAgTheater() an einer Person aufgerufen', ok: c => /\.\s*ersetzeAgTheater\s*\(/.test(c.code(H)) }], hilfen: ['Eine einzelne Person ist laeuferliste[0] oder laeuferliste[2]. Gib sie danach noch einmal aus.'] },
            { nr: '2', titel: 'besuchtAg(String ag)', ziel: 'Antwortet mit ja oder nein.', code: [{ t: 'Rückgabetyp für ja oder nein', ok: c => /\bboolean\s+besuchtAg/.test(c.kopf(LA, 'besuchtAg')) }, { t: 'Schleife über das Feld ags', ok: c => schleife(be(c)) }, { t: 'Vergleich mit dem Parameter', ok: c => /equals\s*\(/.test(be(c)) }, { t: 'return', ok: c => /return/.test(be(c)) }],
                tests: [['ersteAg', 'Die erste AG wird gefunden'], ['zweiteAg', 'Die zweite AG wird gefunden', () => ['Die Suche hört zu früh auf. Nach der ersten Zelle weißt du noch nicht, dass die AG fehlt.', 'false darfst du erst zurückgeben, wenn alle Zellen geprüft sind, also nach der Schleife.']], ['keineDerBeiden', 'Nicht besuchte AG: false']],
                hilfen: ['Zeichne zuerst das Struktogramm auf dem Blatt. Welcher Datentyp hat genau zwei Werte?', 'Gehe davon aus, dass die AG nicht dabei ist. Findest du sie in einer Zelle, weißt du es besser.', { code: '// Beispiel: Ist ein Platz frei?\npublic boolean istWasFrei() {\n   boolean frei = false;\n   for (int i = 0; i < belegt.length; i++) {\n      if (!belegt[i]) {\n         frei = true;\n      }\n   }\n   return frei;\n}' }] },
            { nr: '2b', kurz: 'Alle fragen', titel: 'Alle nach der Schach-AG fragen', code: [{ t: 'besuchtAg("Schach") in einer Schleife', ok: c => /for\s*\([^{]*\{[^}]*\.\s*besuchtAg\s*\(/.test(c.code(H).replace(/println\s*\(\s*laeuferliste\s*\[\s*i\s*\]\s*\)\s*;\s*\}/, '')) && /besuchtAg\s*\(\s*"Schach"\s*\)/.test(c.datei(H)) }], hilfen: ['Die Schleife über die laeuferliste steht schon oben im Hauptprogramm. Du kannst sie als Muster nehmen.'] }
        ],
        muster: [
            { schritt: '1', wenn: c => /ags\s*\[\s*\w+\s*\]\s*==/.test(er(c)) && ort(c, LA, /ags\s*\[\s*\w+\s*\]\s*==/), titel: 'Texte vergleicht man mit equals', hilfen: ['In dieser IDE klappt == bei Texten zufällig. In echtem Java prüft == nur, ob es dasselbe Objekt ist, nicht derselbe Inhalt. Schreibe ags[i].equals(…).'] },
            { schritt: '2', wenn: c => /\w+\s*\[\s*\w+\s*\]\s*==\s*ag\b/.test(be(c)) && ort(c, LA, /\]\s*==\s*ag\b/), titel: 'Texte vergleicht man mit equals', hilfen: ['In dieser IDE klappt == bei Texten zufällig. In echtem Java nicht zuverlässig. Schreibe ags[i].equals(ag).'] },
            { schritt: '2', wenn: c => /else\s*\{?\s*(return\s+false|\w+\s*=\s*false)/.test(be(c)) && ort(c, LA, /\belse\b/), titel: 'Der else-Zweig macht den Treffer kaputt', hilfen: ['Ist die aktuelle Zelle nicht die gesuchte AG, heißt das noch nichts. Vielleicht steht sie in der nächsten.', 'Lass das else weg. false ist der Anfangszustand, oder du gibst es nach der Schleife zurück.'] },
            { schritt: '1', wenn: c => /(?:^|[;{}\s])ags\s*=\s*"/.test(er(c)), titel: 'Welche Zelle?', hilfen: ['ags ist das ganze Feld. Du willst nur eine Zelle ändern, also brauchst du den Index: ags[i].'] },
            Object.assign({ wenn: c => zuGross(c, LA, 'ags') || zuGross(c, H, 'laeuferliste') }, bisLaenge)
        ]
    };

    // =====================================================================
    //  2.7 Sortieren
    // =====================================================================
    const HF = 'Haeufigkeit.java';
    // Passt die Ausgabe zu sich selbst? Gewürfelte Zahlen nachzählen und mit den Häufigkeiten vergleichen.
    function zaehle(c) {
        const t = lief(c), m = /Gewürfelte Zahlen:\s*([\d, ]+)[\s\S]*Absolute Häufigkeiten:([\s\S]*?)(?:Relative|$)/.exec(t);
        if (!m) return null;
        const zahlen = m[1].split(',').map(x => +x.trim()), gezaehlt = [1, 2, 3, 4, 5, 6].map(k => { const z = new RegExp('^\\s*' + k + ':\\s*(\\d+)', 'm').exec(m[2]); return z ? +z[1] : -1; });
        return { n: zahlen.length, verschieden: new Set(zahlen).size, stimmt: gezaehlt.every((g, i) => g === zahlen.filter(z => z === i + 1).length) };
    }
    R['j10-27-haeufigkeit'] = {
        titel: 'Projekt Häufigkeiten', abschluss: 'Gewürfelt und richtig gezählt. Probiere auch 10000 Würfe: Was passiert mit den relativen Häufigkeiten?',
        schritte: [
            { nr: 'a', kurz: 'Starten', titel: 'Einmal so starten', ziel: 'Gib zum Beispiel 20 ein. Was ist an der Ausgabe falsch?', ziel2: 'Programm gestartet', erledigt: c => merk(c, 'start', !!zaehle(c) || /Häufigkeiten/.test(lief(c))), hilfen: ['Unten im Ausgabefenster wirst du nach einer Zahl gefragt.'] },
            { nr: '1', titel: 'Wirklich würfeln', ziel: 'zahl soll zufällig von 1 bis 6 sein.', code: [{ t: 'Random.randint(1, 6)', ok: c => /\bzahl\s*=\s*Random\s*\.\s*randint\s*\(\s*1\s*,\s*6\s*\)/.test(c.code(HF)) }], hilfen: ['In Station 2.5 hast du schon gewürfelt. Beide Grenzen gehören dazu.'] },
            { nr: '2', titel: 'An der richtigen Stelle zählen', ziel: 'Welche Zelle gehört zur gewürfelten Zahl?', code: [{ t: 'der Index hängt von zahl ab', ok: c => /zaehler\s*\[\s*zahl\b[^\]]*\]/.test(c.code(HF)) }], ziel2: 'die Häufigkeiten passen zu den gewürfelten Zahlen', erledigt: c => { const z = zaehle(c); return merk(c, 'stimmt', z && z.n >= 10 && z.verschieden > 2 && z.stimmt); },
                hilfen: ['zaehler[0] zählt die Einsen, zaehler[1] die Zweien. Schreibe die Reihe weiter: Welche Zelle zählt die Sechsen?', 'Der Index ist immer um 1 kleiner als die Augenzahl.', 'Starte mit mindestens 10 Würfen. Der Coach zählt die Ausgabe nach.'] }
        ],
        muster: [
            { schritt: '1', wenn: c => /randint\s*\(\s*(0\s*,\s*\d+|1\s*,\s*[57])\s*\)/.test(c.code(HF)) && ort(c, HF, /randint/), titel: 'Passt der Bereich zu einem Würfel?', hilfen: ['randint(a, b) liefert Zahlen von a bis b, beide Grenzen eingeschlossen.'] },
            { schritt: '2', wenn: c => /zaehler\s*\[\s*zahl\s*\]/.test(c.code(HF)) && ort(c, HF, /zaehler\s*\[\s*zahl\s*\]/), titel: 'Um eins verschoben', hilfen: ['Bei einer gewürfelten 6 greifst du auf zaehler[6] zu. Das Feld hat aber nur die Indizes 0 bis 5. Und die Einsen landen bei den Zweien.', 'Wie rechnest du die Augenzahl in den Index um?'] },
            { schritt: '2', wenn: c => { const z = zaehle(c); return z && z.n >= 10 && z.verschieden > 2 && !z.stimmt && !/zaehler\s*\[\s*zahl\s*\]/.test(c.code(HF)) && /zaehler\s*\[\s*zahl/.test(c.code(HF)); }, titel: 'Die Zählung passt nicht zu den Zahlen', hilfen: ['Steht links und rechts vom = dieselbe Zelle? Erhöht werden soll der alte Wert genau dieser Zelle.'] }
        ]
    };

    const BS = 'BubbleSort.java', so = c => c.rumpf(BS, 'sort');
    const tausch = c => /zahlen\s*\[\s*i\s*\]\s*=\s*zahlen\s*\[\s*i\s*\+\s*1\s*\]/.test(so(c));
    R['j10-27-bubblesort'] = {
        titel: 'Projekt Bubblesort', testdateien: ['TestBubbleSort.java'], abschluss: 'Die Balken stehen der Größe nach. Vergleiche die Zahl der Durchläufe mit deiner Handrechnung.',
        schritte: [
            { nr: 'a', kurz: 'Starten', titel: 'Einmal so starten', ziel2: 'Programm gestartet', erledigt: c => c.gelaufen.starts > 0, hilfen: ['Das Programm vergleicht schon alle Nachbarn, es tauscht nur nie. Nach einem Durchlauf hört es auf. Warum?'] },
            { nr: '1', kurz: 'Vergleichen', titel: 'Wann wird getauscht?', code: [{ t: 'if vergleicht zahlen[i] mit zahlen[i + 1]', ok: c => /if\s*\(\s*zahlen\s*\[\s*i\s*\]\s*>=?\s*zahlen\s*\[\s*i\s*\+\s*1\s*\]|if\s*\(\s*zahlen\s*\[\s*i\s*\+\s*1\s*\]\s*<=?\s*zahlen\s*\[\s*i\s*\]/.test(so(c)) }], hilfen: ['i zeigt auf die linke Zelle. Welchen Index hat ihr rechter Nachbar?', 'Getauscht wird nur, wenn der linke Wert größer ist.'] },
            { nr: '2', kurz: 'Tauschen', titel: 'Tauschen in drei Schritten ①②③', code: [{ t: '① der linke Wert wird in einer Hilfsvariablen gemerkt', ok: c => /\bint\s+\w+\s*=\s*zahlen\s*\[\s*i\s*(\+\s*1\s*)?\]/.test(so(c)) }, { t: '② und ③ beide Zellen bekommen einen neuen Wert', ok: c => /zahlen\s*\[\s*i\s*\]\s*=(?!=)/.test(so(c)) && /zahlen\s*\[\s*i\s*\+\s*1\s*\]\s*=(?!=)/.test(so(c)) }, { t: 'gui.swap(i) wird aufgerufen', ok: c => /gui\s*\.\s*swap\s*\(\s*i\s*\)/.test(so(c)) }],
                tests: [['tauschWirdAngezeigt', 'Genau 4 Tauschvorgänge bei 8 4 1 5 9', c => !/if\s*\([\s\S]*\bfertig\s*=\s*false/.test(so(c)) ? ['Nach dem ersten Durchlauf ist Schluss, deshalb sind es zu wenige. Das löst sich mit dem nächsten Reiter „fertig?“.'] : ['Wird gui.swap(i) genau einmal je Tausch aufgerufen, also innerhalb des if?', 'Wird weitersortiert, bis nichts mehr getauscht wird? Dafür ist fertig da.']]],
                hilfen: ['Auf dem Blatt gehört zu jedem Pfeil genau eine Zeile.', 'Wer eine Zelle überschreibt, verliert ihren alten Wert. Deshalb zuerst merken.', { code: '// Beispiel: zwei Gläser tauschen ihren Inhalt\nString leeresGlas = glasA;\nglasA = glasB;\nglasB = leeresGlas;' }] },
            { nr: '3', kurz: 'fertig?', titel: 'Merken, dass es noch weitergeht', code: [{ t: 'nach einem Tausch ist fertig wieder false', ok: c => /if\s*\([\s\S]*\bfertig\s*=\s*false/.test(so(c)) }],
                tests: [['zahlenVomBlatt', '8 4 1 5 9 wird sortiert', () => ['Die Zahlen sind noch nicht sortiert oder eine ist verloren gegangen. Lies die Meldung des Tests.', 'Spiele deinen Code mit 8 und 4 auf dem Blatt durch, Zeile für Zeile.']], ['gleicheZahlen', 'Auch gleiche Zahlen sind kein Problem', () => ['Wird bei gleichen Werten auch getauscht? Dann hört das Sortieren nie auf. Nimm > statt >=.']]],
                hilfen: ['Zu Beginn jedes Durchlaufs steht fertig = true: Es wird angenommen, dass alles passt. Wann stimmt das nicht?', 'Wurde getauscht, muss noch ein Durchlauf folgen. Woran merkt die while-Schleife das?'] }
        ],
        muster: [
            { schritt: '2', wenn: c => tausch(c) && /zahlen\s*\[\s*i\s*\+\s*1\s*\]\s*=\s*zahlen\s*\[\s*i\s*\]/.test(so(c)) && ort(c, BS, /zahlen\s*\[\s*i\s*\+\s*1\s*\]\s*=\s*zahlen\s*\[\s*i\s*\]/), titel: 'Ein Wert geht verloren', hilfen: ['Nach der ersten Zuweisung steht in beiden Zellen dieselbe Zahl. Die zweite kann den alten Wert nicht mehr finden. Fülle dazu die Tabelle auf dem Blatt aus.', 'Du brauchst eine Hilfsvariable, die den ersten Wert aufhebt.'] },
            { schritt: '1', wenn: c => /if\s*\(\s*zahlen\s*\[\s*i\s*\]\s*<=?\s*zahlen\s*\[\s*i\s*\+\s*1/.test(so(c)), titel: 'So wird absteigend sortiert', hilfen: ['Du tauschst, wenn der linke Wert kleiner ist. Dann wandern die großen Zahlen nach links. Das ist die Bonusaufgabe, hier ist es noch andersherum gefragt.'] },
            { schritt: '3', wenn: c => />=\s*zahlen\s*\[\s*i\s*\+\s*1/.test(so(c)) && /fertig\s*=\s*false/.test(so(c)) && ort(c, BS, />=\s*zahlen/), titel: 'Bei gleichen Zahlen geht es endlos weiter', hilfen: ['Mit >= werden auch gleiche Werte getauscht, immer wieder. fertig bleibt dann nie true.'] },
            { schritt: '3', wenn: c => /else\s*\{?\s*fertig\s*=\s*true/.test(so(c)) && ort(c, BS, /\belse\b/), titel: 'Zu früh zufrieden', hilfen: ['Passt das letzte Paar zufällig, setzt dein else fertig auf true, obwohl vorher getauscht wurde. Lass das else weg.'] }
        ],
        absturz: [
            { muster: /hört nicht auf/, text: () => ['Das Sortieren findet kein Ende. fertig wird in jedem Durchlauf wieder false.', 'Setzt du fertig = false nur, wenn wirklich getauscht wurde, also innerhalb des if? Und tauschst du nur, wenn links größer ist?'] },
            { muster: /Index/, text: () => ['Die Schleife greift über das Ende hinaus. i zeigt auf die linke Zelle des Paars, deshalb endet sie schon bei zahlen.length - 1.'] }
        ]
    };
})();

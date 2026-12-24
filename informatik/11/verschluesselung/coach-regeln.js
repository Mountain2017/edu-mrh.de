/* Regeln des IDE-Coachs für Informatik 11, Verschlüsselung (Stationen 5.2 und 5.5). Aufbau: Kopf von ../../coach/ide-coach.js */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {}, H = 'Hauptprogramm.java', S = 'Symverschluesselung.java', B = 'Bruteforce.java';
    const merk = (c, name, jetzt) => { if (jetzt) c.gelaufen[name] = true; return !!c.gelaufen[name]; };
    const lief = c => c.lauf && !c.lauf.testlauf ? c.lauf.output || '' : '';
    const fuer = r => /\bfor\s*\(|\bwhile\s*\(/.test(r), leer = r => /^\s*return\s*;?\s*$/.test(r.replace(/return\s+;/, 'return;'));

    // =====================================================================
    //  5.2 Caesar und Vigenère
    // =====================================================================
    const ca = c => c.rumpf(S, 'caesar'), ce = c => c.rumpf(S, 'caesarEnt'), vi = c => c.rumpf(S, 'vigenere'), ve = c => c.rumpf(S, 'vigenereEnt');
    R['i11-51-verschluesselung'] = {
        titel: 'Projekt Verschlüsselung', testdatei: 'SymverschluesselungTest.java', abschluss: 'Caesar läuft in beide Richtungen, mit jedem Schlüssel. Weiter mit Vigenère ⭐ oder der Truhe aus Cryptocastle.',
        schritte: [
            { nr: '0', kurz: 'rot13', titel: 'rot13 verstehen', ziel: 'Blatt 5.1, Aufgabe 2b. rot13 ist fertig: Lies die Schritte ① bis ⑥, bevor du weitermachst.', tests: [['rot13Beispiel', 'rot13("HALLO") liefert UNYYB', () => ['rot13 ist vorgegeben. Hast du rotiere oder rot13 versehentlich verändert? Mit „Code Reset“ holst du den Ausgangscode zurück.']]],
                hilfen: ['Starte die Tests einmal. Dieser hier ist von Anfang an grün, die anderen warten auf deinen Code.'] },
            { nr: '1', titel: 'caesar(klartext, schluessel)', ziel: 'Wie rot13, aber mit beliebigem Schlüssel.',
                code: [{ t: 'der Text wird Zeichen für Zeichen durchlaufen', ok: c => fuer(ca(c)) }, { t: 'verschoben wird mit rotiere und dem Schlüssel', ok: c => /rotiere\s*\([^;]*\bschluessel\b/.test(ca(c)) }, { t: 'der Geheimtext wird zurückgegeben', ok: c => /return\s+\w+\s*;/.test(ca(c)) }],
                tests: [['caesarEinfach', 'caesar("HALLO", 3) = KDOOR', c => /\b13\b/.test(ca(c)) ? ['In caesar steht noch die feste 13. Verschoben werden soll um den Parameter schluessel.'] : ['Gibst du am Ende den fertigen Geheimtext zurück? Und hängst du jedes Zeichen hinten an?']],
                    ['caesarUeberZ', 'Nach Z geht es bei A weiter', () => ['Benutze rotiere: Dort ist der Sprung von Z nach A schon eingebaut (③).']],
                    ['caesarKleinUndLeer', 'Kleinbuchstaben und Leerzeichen', () => ['rotiere verschiebt nur Großbuchstaben. Wandle den Klartext zuerst um, wie in rot13 bei ①.']]],
                hilfen: ['Vergleiche mit rot13: Was ist dort fest, was soll hier veränderbar sein?', 'Du darfst den Rumpf von rot13 kopieren. Nur an einer einzigen Stelle muss sich etwas ändern.'] },
            { nr: '2', titel: 'caesarEnt(geheimtext, schluessel)', ziel: 'Um den Schlüssel zurückdrehen, obwohl rotiere nur vorwärts kann.',
                code: [{ t: 'aus dem Schlüssel wird die Drehung nach vorn berechnet', ok: c => /26\s*-/.test(ce(c)) }, { t: 'caesar oder rotiere wird benutzt', ok: c => /\b(caesar|rotiere)\s*\(/.test(ce(c)) }],
                tests: [['caesarEntEinfach', 'caesarEnt("KDOOR", 3) = HALLO', () => ['Um 3 zurück ist dasselbe wie um 23 vor. Und allgemein? Denk an die Scheibe mit 26 Feldern.']],
                    ['caesarHinUndZurueck', 'Jeder Schlüssel von 0 bis 29', () => ['Was passiert bei Schlüssel 26 oder 29? 26 - 29 ist negativ. Bringe den Schlüssel vorher mit % in den Bereich 0 bis 25.']]],
                hilfen: ['Die Buchstaben stehen im Kreis. Wer weit genug vorwärts dreht, kommt hinten wieder an.', 'Du musst keine neue Schleife schreiben: caesar kann schon verschieben. Mit welchem Schlüssel musst du es aufrufen?', { code: '// Beispiel: ein Drehknopf mit 12 Stufen, der sich nur nach rechts drehen lässt.\n// Um s Stufen nach links heißt:\ndrehe(12 - s);' }] },
            { nr: '3', titel: 'vigenere(klartext, schluessel)', zusatz: true, ziel: 'Jede Stelle bekommt ihren eigenen Schlüsselbuchstaben.',
                code: [{ t: 'das Schlüsselwort wiederholt sich (% Länge)', ok: c => /%\s*schluessel\s*\.\s*length/.test(vi(c)) }, { t: 'verschiebung(…) wird benutzt', ok: c => /verschiebung\s*\(/.test(vi(c)) }],
                tests: [['vigenereBeispiel', 'vigenere("KAFFEE", "ELF") = OLKJPJ', () => ['Für Position i brauchst du den Schlüsselbuchstaben an Position i % schluessel.length(). Um wie viel er verschiebt, sagt verschiebung(…).']]],
                hilfen: ['Der Aufbau ist wie bei caesar. Neu ist: Die Verschiebung wird in jedem Durchlauf neu bestimmt.', 'Der Rest beim Teilen durch die Wortlänge läuft 0, 1, 2, 0, 1, 2, …: genau die Stelle im Schlüsselwort.', { code: '// Beispiel: Wochentag zu einem fortlaufenden Tag\nString tag = wochentage.substring(nr % 7, nr % 7 + 1);' }] },
            { nr: '4', titel: 'vigenereEnt(geheimtext, schluessel)', zusatz: true, code: [{ t: 'zurückgedreht wird mit 26 - …', ok: c => /26\s*-/.test(ve(c)) }], tests: [['vigenereEntBeispiel', 'vigenereEnt("OLKJPJ", "ELF") = KAFFEE', () => ['Wie bei caesarEnt: Statt um v zurück drehst du um 26 - v vor.']]],
                hilfen: ['Kopiere vigenere und überlege, wie du aus der Drehung nach vorn die Drehung zurück machst. Das kennst du aus TODO 2.'] },
            { nr: 't', kurz: 'Truhe', titel: 'Die Truhe aus Cryptocastle', zusatz: true, ziel: 'Entschlüssle sie im Hauptprogramm mit vigenereEnt. Stimmt es mit deiner Lösung von Hand überein?', code: [{ t: 'der Aufruf mit deinem Schlüsselwort steht im Hauptprogramm', ok: c => /vigenereEnt\s*\(\s*"GOVTGYZTTMZKCYE"\s*,\s*"[A-Za-z]+"/.test(c.datei(H).replace(/\/\/[^\n]*/g, '')) }], ziel2: 'gestartet', erledigt: c => merk(c, 'truhe', /vigenereEnt/.test(c.code(H)) && lief(c)), hilfen: ['Vor den beiden letzten Zeilen des Hauptprogramms steht //. Ersetze die Fragezeichen durch das Schlüsselwort aus Cryptocastle.'] }
        ],
        muster: [
            { schritt: '1', wenn: c => fuer(ca(c)) && /\w+\s*=\s*rotiere\s*\(/.test(ca(c)) && { datei: S, zeile: c.zeile(S, /\w+\s*=\s*rotiere\s*\(/) }, titel: 'Überschrieben statt angehängt', hilfen: ['Hier ersetzt jedes neue Zeichen das alte, am Ende bleibt nur der letzte Buchstabe übrig. Schau dir ⑤ in rot13 an.'] },
            { schritt: '1', wenn: c => /return[^;]*;\s*\}\s*$/.test(ca(c).trim()) && fuer(ca(c)), titel: 'return steckt in der Schleife', hilfen: ['return beendet die Methode sofort, also schon nach dem ersten Buchstaben. Es gehört hinter die Schleife (⑥).'] },
            { schritt: '2', wenn: c => /(caesar|rotiere)\s*\([^;]*-\s*schluessel/.test(ce(c)) && !/26/.test(ce(c)), titel: 'Negative Drehung', hilfen: ['rotiere prüft nur, ob ein Buchstabe hinter Z landet, nicht, ob er vor A landet. Mit einer negativen Zahl kommen Sonderzeichen heraus.'] },
            { schritt: '2', wenn: c => c.lauf && /Entschlüsselt: (?!VENI)/.test(lief(c)) && /YHQL/.test(lief(c)) && /return/.test(ce(c)) && !leer(ce(c)), titel: 'Noch nicht wieder VENI VIDI VICI', hilfen: ['In der Ausgabe siehst du, was herauskommt. Um wie viele Stellen liegt der erste Buchstabe neben dem richtigen?'] }
        ]
    };

    // =====================================================================
    //  5.5 Brute Force
    // =====================================================================
    const ar = c => c.rumpf(B, 'enthaeltArtikel'), bf = c => c.rumpf(B, 'caesarBruteForce'), za = c => c.rumpf(B, 'zaehle'), hb = c => c.rumpf(B, 'haeufigsterBuchstabe');
    const zeilen = c => lief(c).split('\n').filter(z => z.trim());
    R['i11-55-bruteforce'] = {
        titel: 'Projekt Brute Force', testdatei: 'BruteforceTest.java', abschluss: 'Geknackt! Trage Schlüssel und Klartext auf dem Blatt ein (Aufgabe 2b). Profis machen mit der Häufigkeitsanalyse weiter ⭐.',
        schritte: [
            { nr: '1', titel: 'enthaeltArtikel(text)', ziel: 'Blatt 5.5, Aufgabe 2a ③: Sieht der Versuch nach deutschem Text aus?',
                code: [{ t: 'indexOf sucht nach allen drei Artikeln', ok: c => (ar(c).match(/indexOf|contains/g) || []).length >= 3 }, { t: 'verknüpft mit „oder“', ok: c => /\|\|/.test(ar(c)) || (ar(c).match(/\bif\b/g) || []).length >= 3 }],
                tests: [['artikelGefunden', 'DER, DIE und DAS werden gefunden', c => /&&/.test(ar(c)) ? ['Es genügt, wenn eines der drei Wörter vorkommt. Welcher Operator steht für „oder“?'] : ['Auch Position 0 ist ein Treffer (DASHAUS). Vergleichst du mit != -1 oder >= 0?']], ['keinArtikel', 'Ohne Artikel kommt false', () => ['Liefert deine Methode immer true? indexOf gibt -1 zurück, wenn das Wort fehlt.']]],
                hilfen: ['indexOf liefert eine Position ab 0 oder -1, wenn das Wort fehlt. Wie wird daraus true oder false?', 'Dreimal dieselbe Frage, verknüpft mit „oder“ (||).', { code: '// Beispiel: Kommt im Rezept Zucker oder Honig vor?\nreturn rezept.indexOf("Zucker") != -1 || rezept.indexOf("Honig") != -1;' }] },
            { nr: '2', titel: 'caesarBruteForce(geheimtext)', ziel: 'Alle Schlüssel probieren, nur die brauchbaren Versuche ausgeben (① bis ④ vom Blatt).',
                code: [{ t: '① Schleife über alle Schlüssel', ok: c => fuer(bf(c)) }, { t: '② entschlüsseln mit caesarEnt', ok: c => /caesarEnt\s*\(/.test(bf(c)) }, { t: '③ prüfen mit enthaeltArtikel', ok: c => /enthaeltArtikel\s*\(/.test(bf(c)) }, { t: '④ ausgeben', ok: c => /println\s*\(/.test(bf(c)) }], ziel2: 'Programm gestartet, der Klartext steht in der Ausgabe', erledigt: c => merk(c, 'geknackt', /VERSCHLUESSELUNGEN/.test(lief(c)) && zeilen(c).length <= 8),
                hilfen: ['Die Kommentare ① bis ④ stehen schon in der Methode. Ersetze jeden durch eine Zeile Code. Die Einrückung zeigt, was in was steckt.', 'Der Versuch ist ein String: Speichere ihn in einer Variablen, dann kannst du ihn prüfen und ausgeben.', 'Kommt nichts heraus? Dann braucht es zuerst TODO 1: Solange enthaeltArtikel immer false liefert, wird jeder Versuch verworfen.'] },
            { nr: '3', titel: 'zaehle(text, buchstabe)', zusatz: true, code: [{ t: 'Schleife mit Zähler', ok: c => fuer(za(c)) && /\+\+|\+=\s*1|\+\s*1/.test(za(c)) }], tests: [['zaehleBeispiel', 'Zwei A in BANANE', () => ['Vergleiche text.charAt(i) mit buchstabe. Bei gleichen Zeichen wird der Zähler erhöht.']]],
                hilfen: ['Ein Zähler, eine Schleife über alle Positionen, ein if. Einzelne Zeichen (char) vergleichst du mit ==.'] },
            { nr: '4', titel: 'haeufigsterBuchstabe(text)', zusatz: true, code: [{ t: 'Schleife über die Codes 65 bis 90', ok: c => fuer(hb(c)) && /65|(?:\(int\)\s*)/.test(hb(c)) }, { t: 'zaehle wird benutzt', ok: c => /zaehle\s*\(/.test(hb(c)) }],
                tests: [['haeufigsterBeispiel', 'In BANANEN ist es das N', () => ['Merke dir den bisher besten Buchstaben und seine Anzahl. Nur wenn ein Buchstabe öfter vorkommt, wird beides ersetzt.']], ['schaetzeBeispiel', 'Der Schlüssel wird richtig geschätzt', () => ['schaetzeSchluessel ist vorgegeben und nutzt haeufigsterBuchstabe. Wenn TODO 4 stimmt, klappt auch das.']]],
                hilfen: ['Das ist die Suche nach dem Maximum. Du brauchst zwei Variablen: den bisher besten Buchstaben und wie oft er vorkommt.', { code: '// Beispiel: die längste Strecke finden\nint beste = 0;\nfor (int i = 1; i < strecken.length; i++) {\n   if (strecken[i] > strecken[beste]) {\n      beste = i;\n   }\n}' }] }
        ],
        muster: [
            { schritt: '2', wenn: c => /<\s*25\s*;/.test(bf(c)) && { datei: B, zeile: c.zeile(B, /<\s*25\s*;/) }, titel: 'Schlüssel 25 fehlt', hilfen: ['Deine Schleife hört bei 24 auf. Auf dem Blatt steht: von 1 bis 25.'] },
            { schritt: '2', wenn: c => /Schlüssel 0\b/.test(lief(c)), titel: 'Schlüssel 0?', hilfen: ['Mit Schlüssel 0 bleibt der Text unverändert. Beginne bei 1.'] },
            { schritt: '2', wenn: c => zeilen(c).length > 8, titel: 'Sehr viele Ausgaben', hilfen: ['Soll wirklich jeder Versuch erscheinen? Schritt ③ filtert die Versuche, die deutsch aussehen.'] },
            { schritt: '2', wenn: c => fuer(bf(c)) && /println/.test(bf(c)) && c.lauf && !c.lauf.testlauf && !/Schlüssel \d+:/.test(lief(c)) && c.tests.artikelGefunden !== true, titel: 'Kein Versuch kommt durch', hilfen: ['Liefert enthaeltArtikel (TODO 1) schon true, wenn ein Artikel vorkommt? Starte die Tests.'] },
            { schritt: '3', wenn: c => /charAt\s*\([^)]*\)\s*=(?!=)/.test(za(c)), titel: 'Vergleichen mit ==', hilfen: ['Ein einzelnes = speichert. Zum Vergleichen brauchst du ==.'] }
        ]
    };
})();

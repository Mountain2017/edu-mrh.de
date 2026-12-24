/*
 * Regeln des IDE-Coachs für Informatik 11, Graphen (Stationen 3.2 und 3.3). Aufbau: Kopf von ../../coach/ide-coach.js
 * Codebeispiele in den Hilfen immer aus einem anderen Zusammenhang, nie die Lösung der Aufgabe.
 */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {}, H = 'Hauptprogramm.java', G = 'Graph.java';
    const merk = (c, name, jetzt) => { if (jetzt) c.gelaufen[name] = true; return !!c.gelaufen[name]; };
    const ort = (c, re) => ({ datei: G, zeile: c.zeile(G, re) });
    const anzahl = (t, re) => (t.match(re) || []).length;
    const lief = c => c.lauf && !c.lauf.testlauf ? c.lauf.output || '' : '';

    // =====================================================================
    //  3.2 Projekt Graph
    // =====================================================================
    const ko = c => c.rumpf(G, 'Graph'), ka = c => c.rumpf(G, 'kanteHinzufuegen'), pr = c => c.rumpf(G, 'printAdja'), na = c => c.rumpf(G, 'nachbarnAusgeben');
    const ersteSchleife = r => r.slice(0, Math.max(0, r.search(/\bfor\b/)) || r.length);
    const feld = c => /\bknoten\s*=\s*new\s+Knoten\s*\[/.test(ersteSchleife(ko(c))), matrix = c => /\badja\s*=\s*new\s+boolean\s*\[[^\]]*\]\s*\[/.test(ko(c));
    // fünf Zeilen mit je fünf X oder O hintereinander: die ganze Matrix wurde ausgegeben
    // println() ohne Argument schreibt in der Online-IDE "undefined" in die Ausgabe: vor dem Vergleich entfernen
    const MATRIX = /(?:^|\n)(?:[XO] ){4}[XO] ?\n(?:(?:[XO] ){4}[XO] ?\n){4}/;
    // Welche Nachbarn müsste nachbarnAusgeben(k) nach den eingeschalteten Zeilen des Hauptprogramms nennen?
    function nachbarn(c) {
        const h = c.code(H), k = /\.\s*nachbarnAusgeben\s*\(\s*(\d+)\s*\)/.exec(h);
        if (!k) return null;
        const da = new Set(), re = /\.\s*kanteHinzufuegen\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, gegen = c.tests.auchDieGegenrichtung !== false;
        let m;
        while ((m = re.exec(h))) { const a = +m[1], b = +m[2]; if (a > 4 || b > 4) continue; if (a === +k[1]) da.add(b); if (gegen && b === +k[1]) da.add(a); }
        const zeilen = lief(c).split('\n').filter(z => z.trim() && !/^(?:[XO] ?)+$/.test(z) && !/Einfügen/.test(z)), text = zeilen.join(' ').replace(/Knoten|Nachbarn?/gi, ' ');
        const zahlen = new Set((text.match(/\d+/g) || []).map(Number));
        return { k: +k[1], soll: [...da], ok: da.size > 0 && zahlen.size > 0 && [...da].every(x => zahlen.has(x)) && [...zahlen].every(x => da.has(x) || x === +k[1]) };
    }
    const todo1 = ['Dieser Test braucht zuerst TODO 1: Ohne Knotenfeld und Matrix stürzt schon new Graph() ab.'];
    R['g11-32-graph'] = {
        titel: 'Projekt Graph', testdatei: 'GraphTest.java', abschluss: 'Dein Graph steht. Genau diese Klasse durchsuchst du in Station 3.3.',
        schritte: [
            { nr: 'a', kurz: 'Aufgabe 3', titel: 'Unverändert starten', ziel: 'Starte das Projekt, bevor du etwas änderst. Was meldet die IDE, und warum?', ziel2: 'Absturz gesehen und auf dem Blatt notiert', erledigt: c => merk(c, 'absturz', /null/.test(((c.lauf || {}).exception || {}).text || '') || (feld(c) && matrix(c))),
                hilfen: ['Klicke auf „Programm starten“. Der Absturz ist gewollt.'] },
            { nr: '1', titel: 'Knotenfeld und Adjazenzmatrix erzeugen', ziel: 'Im Konstruktor von Graph, vor der Schleife. Der Code steht auf dem Blatt.',
                code: [{ t: 'knoten = new Knoten[…]', ok: feld }, { t: 'adja = new boolean[…][…]', ok: matrix }],
                tests: [['feldUndMatrixAngelegt', 'Beide Felder haben Platz für 5 Knoten', () => ['Lies die Meldung des Tests: Welches Feld ist zu klein? In die eckigen Klammern gehört die Anzahl der Knoten.']]],
                hilfen: ['Oben in der Klasse sind die beiden Felder nur deklariert. Erst new legt die Zellen an.', 'Ein Knotenfeld ist eindimensional: ein Platz je Knoten. Die Matrix ist zweidimensional: Wie viele Zeilen, wie viele Spalten?', { code: '// Beispiel: Sitzplan und Temperaturen eines Kinos\nString[] reihe;\ndouble[][] temperatur;\n\nKino() {\n   reihe = new String[20];\n   temperatur = new double[12][31];\n}' }] },
            { nr: '2', titel: 'kanteHinzufuegen vom Blatt übertragen', ziel: 'Erst genau so wie auf dem Blatt, dann die Aufrufe im Hauptprogramm einzeln testen.',
                code: [{ t: 'der Eintrag in der Matrix wird auf true gesetzt', ok: c => /adja\s*\[\s*start\s*\]\s*\[\s*ende\s*\]\s*=\s*true/.test(ka(c)) }, { t: 'die Kante wird gezeichnet', ok: c => /zeichneKante\s*\(/.test(ka(c)) }],
                tests: [['kanteEingetragen', '(0, 1) und (4, 2) stehen in der Matrix', c => c.tests.feldUndMatrixAngelegt === false ? todo1 : ['Zeile = Startknoten, Spalte = Zielknoten. Steht start in der ersten und ende in der zweiten eckigen Klammer?']]],
                hilfen: ['Der Code steht auf Blatt 3.2, Aufgabe 4. Übertrage ihn so, wie er dort steht. Dass er Fehler hat, findest du gleich beim Testen heraus.', 'Kommentiere im Hauptprogramm die Aufrufe einzeln ein und vergleiche mit deiner Vorhersage in der Tabelle.'] },
            { nr: '2c', kurz: 'Aufgabe 4c', titel: 'kanteHinzufuegen verbessern', ziel: 'Keine ungültigen Nummern, und die Kante gilt in beide Richtungen.',
                code: [{ t: 'auch die Gegenrichtung wird eingetragen', ok: c => /adja\s*\[\s*ende\s*\]\s*\[\s*start\s*\]\s*=\s*true/.test(ka(c)) }],
                tests: [['auchDieGegenrichtung', 'Zu (4, 2) gehört auch (2, 4)', c => c.tests.feldUndMatrixAngelegt === false ? todo1 : ['Bei einem ungerichteten Graphen ist die Matrix symmetrisch. Wie viele Einträge braucht also eine Kante?']],
                    ['nummerZuGross', '(5, 0), (0, 5) und (7, 1) werden abgelehnt', c => c.tests.feldUndMatrixAngelegt === false ? todo1 : ['Bei fünf Knoten gibt es die Nummern 0 bis 4. Ist 5 größer als 5? Was muss der Vergleich also zusätzlich erfassen?']],
                    ['nummerNegativ', 'Negative Nummern werden abgelehnt', c => c.tests.feldUndMatrixAngelegt === false ? todo1 : ['Auch −1 ist keine gültige Nummer. Für start und für ende muss man beide Grenzen prüfen, oben und unten.']]],
                hilfen: ['Drei Dinge sind zu tun: die obere Grenze richtigstellen, die untere Grenze ergänzen, die Gegenrichtung eintragen.', 'Mehrere Bedingungen verknüpfst du mit || (oder): Es genügt, dass eine davon zutrifft, dann wird abgelehnt.', { code: '// Beispiel: Gibt es die Schulstunde? (1 bis 11)\nif (stunde < 1 || stunde > 11) {\n   println("Diese Stunde gibt es nicht.");\n}' }] },
            { nr: '3', titel: 'printAdja() gibt die ganze Matrix aus', ziel: 'Eine zweite Wiederholung über alle Spalten.',
                code: [{ t: 'zwei ineinander geschachtelte Schleifen', ok: c => anzahl(pr(c), /\bfor\s*\(/g) >= 2 }], ziel2: 'in der Ausgabe steht eine Matrix mit 5 Zeilen und 5 Spalten', erledigt: c => merk(c, 'matrix', MATRIX.test(lief(c).replace(/undefined(?=\n)/g, '') + '\n')),
                hilfen: ['int spalte = 0; schaut immer nur in die erste Spalte. Ersetze die Zeile durch eine Schleife, die spalte von 0 bis zur letzten Spalte zählt.', 'Das if mit X und O gehört in die innere Schleife. println() für den Zeilenumbruch gehört dahinter, also nach jeder ganzen Zeile einmal.', 'Bleibt die Ausgabe leer? printAdja() muss jemand aufrufen, zum Beispiel kanteHinzufuegen oder das Hauptprogramm.'] },
            { nr: '4', titel: 'nachbarnAusgeben(int k)', ziel: 'Alle Knoten, zu denen von k eine Kante führt.',
                code: [{ t: 'eine Schleife über alle Knoten', ok: c => /\b(for|while)\s*\(/.test(na(c)) }, { t: 'nachgesehen wird in Zeile k', ok: c => /adja\s*\[\s*k\s*\]\s*\[/.test(na(c)) }, { t: 'das Hauptprogramm ruft die Methode auf', ok: c => /\.\s*nachbarnAusgeben\s*\(/.test(c.code(H)) }], ziel2: 'die ausgegebenen Nummern stimmen', erledigt: c => { const n = nachbarn(c); return merk(c, 'nachbarn', n && n.ok); },
                hilfen: ['Du brauchst nur einen kleinen Teil der Matrix. In welcher Zeile stehen die Kanten, die bei k beginnen?', 'Gehe diese Zeile Spalte für Spalte durch. Steht dort true, ist die Spaltennummer ein Nachbar: ausgeben.', { code: '// Beispiel: Wer hat am Tag tag Mensadienst?\nfor (int person = 0; person < anzPersonen; person++) {\n   if (dienst[tag][person]) {\n      print(person + " ");\n   }\n}' }] },
            { nr: 'b', kurz: 'Bonus Wald', titel: 'Hänsel und Gretel', zusatz: true, ziel: 'Baue den Ausschnitt des Waldes mit deinen Kanten aus Blatt 3.1 nach.', code: [{ t: 'mindestens fünf Kanten im Hauptprogramm', ok: c => anzahl(c.code(H), /\.\s*kanteHinzufuegen\s*\(/g) >= 5 }], hilfen: ['Die Nummern stehen als Kommentar im Hauptprogramm. Bei einer Kante gibt es ein Problem: Darf man dort in beide Richtungen gehen?'] }
        ],
        muster: [
            { schritt: '1', wenn: c => (/Knoten\s*\[\s*\]\s*knoten\s*=/.test(ko(c)) || /boolean\s*\[\s*\]\s*\[\s*\]\s*adja\s*=/.test(ko(c))) && ort(c, /(?:Knoten\s*\[\s*\]\s*knoten|boolean\s*\[\s*\]\s*\[\s*\]\s*adja)\s*=/), titel: 'Im Konstruktor entsteht eine zweite Variable', hilfen: ['Mit dem Datentyp davor legst du eine neue lokale Variable an, die nach dem Konstruktor weg ist. Das Attribut bleibt null. Lass den Datentyp links weg.'] },
            { schritt: '1', wenn: c => !feld(c) && /\bknoten\s*=\s*new\s+Knoten\s*\[/.test(ko(c)) && ort(c, /\bknoten\s*=\s*new\s+Knoten\s*\[/), titel: 'Zu spät angelegt', hilfen: ['Die Schleife benutzt knoten[i] schon. Das Feld muss davor erzeugt werden.'] },
            { schritt: '2c', wenn: c => /(start|ende)\s*>\s*anzKnoten/.test(ka(c)) && ort(c, /(?:start|ende)\s*>\s*anzKnoten/), titel: 'Um eins daneben', hilfen: ['Setze in Gedanken 5 ein: Ist 5 > 5? Welche Nummer wird deshalb durchgelassen, obwohl es sie nicht gibt?', 'Der passende Vergleich schließt anzKnoten selbst mit ein.'] },
            { schritt: '2c', wenn: c => /&&/.test(ka(c)) && /start\s*<\s*0\s*&&|start\s*>=?\s*anzKnoten\s*&&/.test(ka(c)), titel: 'Und oder oder?', hilfen: ['Mit && wird nur abgelehnt, wenn alles gleichzeitig falsch ist. Keine Zahl ist aber kleiner als 0 und zugleich zu groß.'] },
            { schritt: '3', wenn: c => anzahl(pr(c), /\bfor\s*\(/g) >= 2 && /int\s+spalte\s*=\s*0\s*;\s*(?!\s*spalte)(?!\s*spalte\s*<)[^;]*\bfor/.test(pr(c)), titel: 'Die alte Zeile ist noch da', hilfen: ['int spalte = 0; soll durch die Schleife ersetzt werden, nicht davor stehen bleiben.'] },
            { schritt: '3', wenn: c => !c.gelaufen.matrix && anzahl(pr(c), /\bfor\s*\(/g) >= 2 && /(?:^|\n)[XO] ?\n[XO] ?\n/.test(lief(c)), titel: 'Alles steht untereinander', hilfen: ['Der Zeilenumbruch steckt in der inneren Schleife. Er soll erst kommen, wenn eine ganze Zeile fertig ist.'] },
            { schritt: '4', wenn: c => /adja\s*\[\s*\w+\s*\]\s*\[\s*k\s*\]/.test(na(c)) && !/adja\s*\[\s*k\s*\]/.test(na(c)) && ort(c, /adja\s*\[\s*\w+\s*\]\s*\[\s*k\s*\]/), titel: 'Zeile und Spalte vertauscht?', hilfen: ['Bei einem ungerichteten Graphen klappt das zufällig auch. „Von k aus“ steht aber in Zeile k, also in der ersten eckigen Klammer.'] },
            { schritt: '4', wenn: c => { const n = nachbarn(c); return n && !n.ok && lief(c) && /adja\s*\[/.test(na(c)) && !n.soll.length; }, titel: 'Dieser Knoten hat gerade keine Nachbarn', hilfen: ['Im Hauptprogramm ist keine Kante mit diesem Knoten eingeschaltet. Nimm einen Knoten mit Kante, dann sieht man, ob deine Methode stimmt.'] }
        ],
        absturz: [
            { muster: /von null|null-Array/, text: (m, a, c) => !feld(c) || !matrix(c) ? ['Genau das sollst du sehen: ' + (!feld(c) ? 'knoten' : 'adja') + ' ist deklariert, aber noch null. Notiere auf dem Blatt (Aufgabe 3), was die IDE meldet und warum.', 'Danach legst du die Felder bei TODO 1 mit new an.'] : null },
            { muster: /Der Index 5\b/, text: () => ['Das ist der Stolperstein aus Aufgabe 4: Deine Methode prüft die Nummer, und trotzdem kommt 5 durch. Trage in die Tabelle ein, was passiert.', 'Welche Nummern haben fünf Knoten? Und was ergibt 5 > 5?'] },
            { muster: /Der Index -\d+/, text: () => ['Eine negative Nummer ist durchgekommen. Die Prüfung braucht auch eine untere Grenze.'] }
        ]
    };

    // =====================================================================
    //  3.3 Projekt Breitensuche
    // =====================================================================
    const br = c => c.rumpf(G, 'breitensuche');
    // Rumpf der while-Schleife
    function schleife(c) {
        const r = br(c), m = /\bwhile\s*\((?:[^()]|\([^()]*\))*\)\s*\{/.exec(r);
        if (!m) return '';
        let t = 1, j = m.index + m[0].length; const a = j;
        for (; j < r.length && t; j++) { if (r[j] === '{') t++; else if (r[j] === '}') t--; }
        return r.slice(a, j - 1);
    }
    const vor = c => { const r = br(c), i = r.search(/\bwhile\b/); return i < 0 ? r : r.slice(0, i); }, nach = c => { const r = br(c), s = schleife(c); return s ? r.slice(r.indexOf(s) + s.length) : ''; };
    const POLL = /aktuellerKnoten\s*=\s*warteschlange\s*\.\s*poll\s*\(\s*\)/, pollSpaet = c => { const s = schleife(c), p = s.search(POLL), f = s.search(/\bfor\b/); return p >= 0 && f >= 0 && p > f; };
    const laeufe = { '0 2 3 4 1': 'l1', '1 4 2 3': 'l2', '3 0 4 2 1': 'l3' };
    R['g11-33-breitensuche'] = {
        titel: 'Projekt Breitensuche', testdatei: 'BreitensucheTest.java', abschluss: 'Deine Breitensuche findet jedes erreichbare Ziel. Mit gewichteten Kanten geht es in 3.4 weiter.',
        nachLauf: (c, lauf) => {
            if (lauf.testlauf) return;
            (lauf.output || '').replace(/Reihenfolge:\s*([\d ]+)/g, (m, z) => { const k = laeufe[z.trim()]; if (k) c.gelaufen[k] = true; if (z.trim() === '0 0 2 3') c.gelaufen.stolper = true; return m; });
        },
        schritte: [
            { nr: '1', titel: 'Vorbereitung', ziel: 'Drei Fragmente für die ersten drei Zeilen des Pseudocodes.',
                code: [{ t: 'aktuellerKnoten ist am Anfang der Startknoten', ok: c => /int\s+aktuellerKnoten\s*=\s*startKnoten\s*;/.test(br(c)) }, { t: 'er steht als Erster in der Warteschlange', ok: c => /warteschlange\s*\.\s*(add|addLast|offer)\s*\(\s*(aktuellerKnoten|startKnoten)\s*\)/.test(vor(c)) }, { t: 'die Ausgabe wird begonnen', ok: c => /\bprint\s*\(/.test(vor(c)) }],
                hilfen: ['Die Fragmente stehen in Codefragmente.java. Zwei davon sind nötig, bevor man überhaupt suchen kann. Das dritte schreibt nur eine Überschrift.', 'Ersetze die Zeile int aktuellerKnoten = 0;, lass sie nicht zusätzlich stehen.'] },
            { nr: '2', titel: 'Die Wiederholung „solange …“', ziel: 'Holen, markieren, ausgeben, Nachbarn anstellen.',
                code: [{ t: 'while mit beiden Bedingungen', ok: c => /while\s*\(\s*(aktuellerKnoten\s*!=\s*zielKnoten\s*&&\s*!\s*warteschlange\s*\.\s*isEmpty\s*\(\s*\)|!\s*warteschlange\s*\.\s*isEmpty\s*\(\s*\)\s*&&\s*aktuellerKnoten\s*!=\s*zielKnoten)\s*\)/.test(br(c)) }, { t: 'der nächste Knoten wird aus der Warteschlange geholt', ok: c => POLL.test(schleife(c)) }, { t: 'er wird als besucht vermerkt', ok: c => /besuchteKnoten\s*\.\s*(add|addLast)\s*\(\s*aktuellerKnoten\s*\)/.test(schleife(c)) }, { t: 'er wird grün gefärbt', ok: c => /knoten\s*\[\s*aktuellerKnoten\s*\]\s*\.\s*setFillColor/.test(schleife(c)) }, { t: 'seine neuen Nachbarn stellen sich hinten an', ok: c => /for\s*\(/.test(schleife(c)) && /adja\s*\[\s*aktuellerKnoten\s*\]/.test(schleife(c)) && /warteschlange\s*\.\s*(addLast|add|offer)\s*\(\s*i\s*\)/.test(schleife(c)) }],
                tests: [['erreichtDasZiel', 'Von 0 nach 1: Das Ziel wird besucht', c => pollSpaet(c) ? ['Mit dieser Reihenfolge wird der letzte geholte Knoten nie untersucht. Das ist der Stolperstein aus Aufgabe 4b.'] : ['Verfolge die Suche mit der Animation auf der Seite. Bei welchem Knoten bleibt dein Programm stehen?']],
                    ['hoertAmZielAuf', 'Ist das Ziel erreicht, hört die Suche auf', () => ['Die Schleife läuft nur weiter, solange der aktuelle Knoten nicht das Ziel ist. Steht diese Bedingung in den Klammern von while?']],
                    ['erstInDieBreite', 'Erst alle Nachbarn, dann deren Nachbarn', () => ['Neue Knoten müssen sich hinten anstellen. Holst du vorne ab und stellst hinten an?']],
                    ['unerreichbaresZiel', 'Ein Ziel ohne Kante wird nicht gefunden', () => ['Vor dem Aufgeben muss die Suche alle erreichbaren Knoten besucht haben. Hört die Schleife zu früh auf?']]],
                hilfen: ['Nimm deine Zuordnung vom Blatt (Aufgabe 3a). Jede Zeile des Pseudocodes ist ein Fragment, und die Reihenfolge bleibt gleich.', 'Was eingerückt ist, gehört in die geschweiften Klammern der Schleife darüber. Das if steckt in der for-Schleife, die for-Schleife in der while-Schleife.', 'Vergleiche mit der Animation: holen, markieren, ausgeben, Nachbarn anstellen.'] },
            { nr: '3', titel: 'Endüberprüfung', ziel: 'Nach der Schleife: gefunden oder nicht?',
                code: [{ t: 'nach der Schleife wird geprüft, ob das Ziel erreicht ist', ok: c => /if\s*\(\s*(aktuellerKnoten\s*==\s*zielKnoten|zielKnoten\s*==\s*aktuellerKnoten)\s*\)/.test(nach(c)) }],
                tests: [['meldetGefunden', 'GEFUNDEN! im Bild', () => ['Wird das Ziel überhaupt erreicht? Dann muss auch der Test bei TODO 2 grün sein.']], ['meldetNichtGefunden', 'NICHT gefunden! im Bild', () => ['Zu Knoten 5 führt keine Kante. Steht die zweite Meldung im else-Zweig?']]],
                hilfen: ['Fragment 10 gehört hinter die schließende Klammer der while-Schleife.', 'Die Schleife kann aus zwei Gründen enden: Ziel erreicht oder Warteschlange leer. Woran erkennst du hinterher, welcher es war?'] },
            { nr: '4', kurz: 'Aufgabe 4a', titel: 'Vorhersagen und testen', ziel: 'Erst die drei Ausgaben auf dem Blatt vorhersagen, dann die Aufrufe im Hauptprogramm nacheinander einschalten.', ziel2: c => 'alle drei Aufrufe gestartet: ' + ['l1', 'l2', 'l3'].filter(k => c.gelaufen[k]).length + ' von 3', erledigt: c => c.gelaufen.l1 && c.gelaufen.l2 && c.gelaufen.l3,
                hilfen: ['Vor den Aufrufen steht //. Lösche es bei der Zeile, die du testen willst.', 'Knoten 5 hat keine Kante. Was bedeutet das für die Suche von 3 nach 5?'] },
            { nr: '4b', kurz: 'Aufgabe 4b', titel: 'Stolperstein: poll am Schleifenende', zusatz: true, ziel: 'Verschiebe Fragment 4 ans Ende der Schleife und starte breitensuche(0, 1).', ziel2: 'die falsche Reihenfolge ist aufgetreten', erledigt: c => !!c.gelaufen.stolper,
                hilfen: ['Speichere vorher deinen richtigen Stand. Danach machst du die Änderung wieder rückgängig (Strg + Z).', 'Was steht ganz am Anfang in der Warteschlange? Und was prüft die Bedingung, nachdem der letzte Knoten geholt wurde?'] }
        ],
        muster: [
            { schritt: '2', wenn: c => { const s = schleife(c); return s && !POLL.test(s) && ort(c, /\bwhile\s*\(/); }, titel: 'In der Schleife holt niemand den nächsten Knoten', hilfen: ['aktuellerKnoten ändert sich nie. Die Schleife läuft dann endlos oder bleibt am Startknoten hängen. Welches Fragment holt den Vordersten aus der Warteschlange?'] },
            { schritt: '2', wenn: c => c.tests.erreichtDasZiel === false && pollSpaet(c) && ort(c, POLL), titel: 'Du holst den nächsten Knoten erst am Ende', hilfen: ['Das ist die Fassung aus Aufgabe 4b. Spiele sie auf Papier durch: Wer steht als Erster in der Warteschlange, und was prüft die Schleife nach dem letzten Holen?'] },
            { schritt: '2', wenn: c => /for\s*\(/.test(schleife(c)) && !/besuchteKnoten\s*\.\s*contains/.test(schleife(c)), titel: 'Ohne Brotkrumen', hilfen: ['Ein Nachbar darf sich nur anstellen, wenn er noch nicht besucht ist und auch noch nicht wartet. Sonst läuft die Suche im Kreis.'] },
            { schritt: '2', wenn: c => /warteschlange\s*\.\s*(addFirst|push)\s*\(/.test(schleife(c)) && ort(c, /warteschlange\s*\.\s*(?:addFirst|push)/), titel: 'Vorgedrängelt', hilfen: ['addFirst und push stellen vorne an. So geht die Suche zuerst in die Tiefe. Eine Warteschlange nimmt neue Knoten hinten auf.'] },
            { schritt: '3', wenn: c => /if\s*\(\s*aktuellerKnoten\s*==\s*zielKnoten/.test(schleife(c)), titel: 'Die Endüberprüfung steht noch in der Schleife', hilfen: ['Ob das Ziel erreicht ist, wird erst geprüft, wenn die Schleife ganz zu Ende ist. Verschiebe Fragment 10 hinter die schließende Klammer.'] }
        ],
        fehler: [
            { muster: /weitere.*(Variable|Bezeichner).*aktuellerKnoten|aktuellerKnoten.*(bereits|schon)/, text: () => ['aktuellerKnoten gibt es schon. Ersetze die Zeile int aktuellerKnoten = 0; durch das Fragment. Weiter unten steht dann nur noch aktuellerKnoten = …, ohne int.'] },
            { muster: /Gefunden wurde: \.\.\.|Gefunden wurde: ellipsis/, text: () => ['{ ... } in den Fragmenten ist nur ein Platzhalter: Dort kommen die weiteren Fragmente hinein. Die drei Punkte selbst sind kein Java.'] }
        ]
    };
})();

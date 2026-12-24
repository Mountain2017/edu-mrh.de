/*
 * Regeln des IDE-Coachs für Informatik 12, Rekursive Datenstrukturen (Stationen 1.1 bis 1.5). Aufbau: Kopf von ../../coach/ide-coach.js
 * Codebeispiele in den Hilfen immer aus einem anderen Zusammenhang, nie die Lösung der Aufgabe.
 */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {};
    const H = 'Hauptprogramm.java', W = 'Warteschlange.java', K = 'Knoten.java', L = 'Liste.java', D = 'DatenElement.java', T = 'Taxi.java', P = 'Patient.java', AB = 'Abschluss.java';
    const lief = c => c.lauf && !c.lauf.testlauf ? c.lauf.output || '' : '';
    const ort = (c, d, re) => ({ datei: d, zeile: c.zeile(d, re) });
    const quelle = (c, d, z) => (c.datei(d).split('\n')[z - 1] || '');
    const rekursiv = (r, name) => new RegExp('nachfolger\\s*\\.\\s*' + name + '\\s*\\(').test(r);
    const NULLFRAGE = /==\s*null|null\s*==|!=\s*null|null\s*!=/;
    const kette = { code: '// Beispiel: Ein Waggon fragt den nächsten. Wie schwer ist der Zug ab hier?\nint gewicht() {\n   if (naechster == null) {              // letzter Waggon\n      return meinGewicht;\n   } else {\n      return meinGewicht + naechster.gewicht();\n   }\n}' };

    // =====================================================================
    //  1.1 Praxis
    // =====================================================================
    const SOLL = ['Hans', 'Vroni', 'Schorsch', 'Resi', 'Bene', 'Gustav', 'Leonie', 'Ludwig', 'Mia'], VAR = ['WartezimmerSuchen', 'WartezimmerNummer', 'WartezimmerAufruecken'];
    const variante = c => { const m = /^\s*Wartezimmer\s+wartezimmer\s*=\s*new\s+(\w+)/m.exec(c.code(H)); return m ? m[1] : null; };
    const aufgerufen = out => [...(out || '').matchAll(/Aufgerufen: (\S+)/g)].map(m => m[1]);
    const add = c => c.rumpf(W, 'add'), poll = c => c.rumpf(W, 'poll'), peek = c => c.rumpf(W, 'peek');
    R['i12-11-praxis'] = {
        titel: 'Projekt Praxis', testdatei: 'WarteschlangeTest.java', abschluss: 'Deine Warteschlange ruft alle in der Reihenfolge ihrer Ankunft auf, ohne feste Zahl von Plätzen.',
        nachLauf: (c, lauf) => {
            if (lauf.testlauf) return;
            const v = variante(c);
            if (v === 'Warteschlange') { if (!lauf.exception && aufgerufen(lauf.output).join() === SOLL.join()) c.gelaufen.richtig = true; } else if (v) c.gelaufen[v] = true;
        },
        schritte: [
            { nr: 'a', kurz: 'Aufgabe 1', titel: 'Varianten 1 bis 3 ausprobieren', ziel: 'Immer genau eine Zeile im Hauptprogramm einschalten, starten, beobachten.', ziel2: c => VAR.filter(v => c.gelaufen[v]).length + ' von 3 Varianten gestartet', erledigt: c => VAR.every(v => c.gelaufen[v]),
                hilfen: ['Setze // vor die Zeile mit Variante 1 und entferne es bei Variante 2. Danach dasselbe mit Variante 3.', 'Achte bei jeder Variante auf Mia: Wann kommt sie dran?'] },
            { nr: '3', titel: 'add(p) übertragen', ziel: 'Hinten anstellen. Die Methode mit ①②③ steht auf deinem Blatt (Aufgabe 3).',
                code: [{ t: '① ein neuer Knoten entsteht', ok: c => /new\s+Knoten\s*\(/.test(add(c)) }, { t: 'Sonderfall: die Schlange ist leer', ok: c => /if\s*\(\s*(isEmpty\s*\(\s*\)|anfang\s*==\s*null|ende\s*==\s*null)/.test(add(c)) }, { t: '② der bisher Letzte bekommt den neuen Knoten als Nachfolger', ok: c => /ende\s*\.\s*setNachfolger\s*\(/.test(add(c)) }, { t: '③ ende rückt weiter', ok: c => /ende\s*=(?!=)/.test(add(c)) }],
                tests: [['addMeldetErfolg', 'add liefert true', () => ['Steht am Ende noch der Platzhalter return false;? Anstellen klappt hier immer.']], ['nachAddNichtLeer', 'Danach ist die Schlange nicht mehr leer', () => ['In der leeren Schlange ist der neue Knoten zugleich der erste und der letzte. Werden anfang und ende gesetzt?']]],
                hilfen: ['Drei Schritte wie im Bild auf dem Blatt: neuer Knoten, der alte Letzte zeigt auf ihn, dann ist er der Letzte.', 'In der leeren Schlange gibt es keinen „alten Letzten“. Deshalb braucht es den Sonderfall.', { code: '// Beispiel: ein Anhänger wird an einen Zug gekuppelt\nWaggon neu = new Waggon(ladung);\nif (zugIstLeer()) {\n   erster = neu;\n   letzter = neu;\n} else {\n   …\n}' }] },
            { nr: '4', titel: 'poll() übertragen', ziel: 'Vorne herausholen (Blatt, Aufgabe 4).',
                code: [{ t: 'leere Schlange: null', ok: c => /return\s+null/.test(poll(c)) && /isEmpty|anfang\s*==\s*null/.test(poll(c)) }, { t: 'die Daten des Ersten werden gemerkt', ok: c => /=\s*anfang\s*\.\s*getDaten/.test(poll(c)) }, { t: 'anfang rückt weiter', ok: c => /anfang\s*=\s*anfang\s*\.\s*getNachfolger/.test(poll(c)) }, { t: 'war es der Letzte, wird auch ende null', ok: c => /ende\s*=\s*null/.test(poll(c)) }],
                tests: [['pollBeiLeererSchlange', 'Niemand da: null'], ['pollHoltDenErsten', 'Wer zuerst kam, kommt zuerst dran', c => c.tests.nachAddNichtLeer === false ? ['Dieser Test braucht auch TODO 3: Solange add niemanden anstellt, kann poll niemanden holen.'] : ['Gibst du die gemerkten Daten zurück, oder die von anfang, nachdem anfang schon weitergerückt ist?']],
                    ['reihenfolgeBleibt', 'Drei Patienten in der richtigen Reihenfolge', () => ['Geht unterwegs jemand verloren? Dann stimmt meist in add die Reihenfolge von ② und ③ nicht. In der Zeiger-Werkstatt kannst du dir die Fehlerversion ansehen.']],
                    ['nachDemLeerenWiederAnstellen', 'Leeren und neu anstellen', () => ['Der Letzte wurde geholt, ende zeigt aber noch auf ihn. Beim nächsten add hängt sich der Neue an einen Knoten, der gar nicht mehr in der Schlange ist.']]],
                hilfen: ['Reihenfolge beachten: Erst die Daten merken, dann anfang weiterrücken. Andersherum sind sie weg.', 'Prüfe zum Schluss: Ist die Schlange jetzt leer? Dann darf auch ende auf niemanden mehr zeigen.'] },
            { nr: '5', kurz: 'Aufgabe 5', titel: 'Hauptprogramm mit new Warteschlange()', ziel: 'Schalte die vierte Zeile ein und vergleiche mit Variante 3.', ziel2: 'alle neun werden der Reihe nach aufgerufen, auch Mia', erledigt: c => !!c.gelaufen.richtig,
                hilfen: ['Im Hauptprogramm darf nur eine der vier Zeilen eingeschaltet sein.', 'Wie oft wird verschoben, und wie viele Plätze gibt es? Das ist der Vergleich für das Blatt.'] },
            { nr: 'b', kurz: 'Bonus', titel: 'peek()', zusatz: true, ziel: 'Selbst bauen a): den Vordersten ansehen, ohne ihn herauszuholen.', code: [{ t: 'peek liefert die Daten des Ersten', ok: c => /anfang\s*\.\s*getDaten/.test(peek(c)) }], tests: [['peekSchautNur', 'peek holt niemanden heraus', () => ['Unterscheidet sich deine Methode von poll? anfang darf sich nicht ändern. Und bei leerer Schlange?']]],
                hilfen: ['peek ist poll ohne das Weiterrücken.'] }
        ],
        muster: [
            { wenn: c => { const r = add(c), e = r.lastIndexOf('else'), s = e < 0 ? r : r.slice(e), a = s.search(/ende\s*=(?!=)/), b = s.search(/ende\s*\.\s*setNachfolger/); return a >= 0 && b > a && ort(c, W, /ende\s*\.\s*setNachfolger/); }, titel: '② und ③ sind vertauscht', hilfen: ['ende rückt schon weiter, bevor der alte Letzte seinen Nachfolger bekommt. Der neue Knoten zeigt dann auf sich selbst, und die Verbindung reißt ab.', 'Erst verbinden, dann weiterrücken.'] },
            { schritt: '4', wenn: c => { const r = poll(c), a = r.search(/anfang\s*=\s*anfang\s*\.\s*getNachfolger/), b = r.search(/anfang\s*\.\s*getDaten/); return a >= 0 && (b < 0 || b > a) && ort(c, W, /anfang\s*=\s*anfang\s*\.\s*getNachfolger/); }, titel: 'Zu früh weitergerückt', hilfen: ['anfang zeigt schon auf den Nächsten. Die Daten des Vordersten musst du vorher in einer Variablen merken.'] },
            { schritt: '5', wenn: c => (c.code(H).match(/^\s*Wartezimmer\s+wartezimmer\s*=/gm) || []).length > 1 && ort(c, H, /Wartezimmer\s+wartezimmer\s*=/), titel: 'Mehrere Varianten eingeschaltet', hilfen: ['Die Variable wartezimmer darf es nur einmal geben. Setze // vor die anderen Zeilen.'] },
            { schritt: '5', wenn: c => variante(c) === 'Warteschlange' && c.lauf && !c.lauf.testlauf && !aufgerufen(lief(c)).length, titel: 'Niemand wird aufgerufen', hilfen: ['Steht in add() oder poll() noch der Platzhalter? Dann bleibt die Schlange leer. Die Tests zeigen, welche der beiden es ist.'] },
            { schritt: '5', wenn: c => { const ist = aufgerufen(lief(c)); return variante(c) === 'Warteschlange' && ist.length && ist.join() !== SOLL.join(); }, titel: 'Die Reihenfolge stimmt noch nicht', hilfen: c => ['Erwartet: ' + SOLL.join(', ') + '. Aufgerufen wurden: ' + aufgerufen(lief(c)).join(', ') + '.', 'Prüfe in add() die Reihenfolge von Schritt ② und ③.'] }
        ],
        absturz: [
            { muster: /Index/, text: (m, a, c) => variante(c) === 'WartezimmerNummer' ? ['Absturz in Variante 2: Das ist Absicht. Welcher Index wird angesprochen, und welche Plätze hat das Array? Notiere das Problem auf dem Blatt (Aufgabe 1).'] : null },
            { muster: /von null/, text: (m, a, c) => a.datei !== W ? null : /ende\s*\.\s*setNachfolger/.test(quelle(c, W, a.zeile)) ? ['ende ist null, wenn die Schlange leer ist. Fehlt der Sonderfall if (isEmpty()) vor Schritt ②?'] : /anfang\s*\.\s*get/.test(quelle(c, W, a.zeile)) ? ['anfang ist null, wenn niemand wartet. Prüfst du zuerst mit isEmpty(), ob die Schlange leer ist?'] : null }
        ]
    };

    // =====================================================================
    //  1.2 Taxistand
    // =====================================================================
    const erfuellt = (c, d, k) => new RegExp('class\\s+' + k + '\\s+implements\\s+([\\w\\s,]*\\b)?DatenElement\\b').test(c.code(d));
    const vertragsmethode = (c, d) => /\bString\s+gibSchluesselwert\s*\(\s*\)\s*\{/.test(c.code(d)), nochPatient = (c, d) => /\bPatient\b/.test(c.code(d));
    const VERTRAG = ['Ein Vertrag hat zwei Seiten: implements im Kopf der Klasse verspricht ihn, die Methode löst ihn ein.', { code: '// Beispiel: ein Vertrag für alles, was klingeln kann\npublic interface Klingelbar {\n   String gibTon();\n}\n\npublic class Wecker implements Klingelbar {\n   public String gibTon() {\n      return "Piep";\n   }\n}' }];
    R['i12-12-taxistand'] = {
        titel: 'Projekt Taxistand', testdateien: ['PatientTest.java', 'KnotenTest.java', 'WarteschlangeTest.java', 'TaxiTest.java'], abschluss: 'Patienten und Taxis stehen in derselben Klasse Warteschlange, ohne dass sie Patient oder Taxi kennt. Probiere Aufgabe 5 direkt im Hauptprogramm aus.',
        schritte: [
            { nr: '3a', titel: 'Der Vertrag DatenElement', ziel: 'Was muss jedes Objekt können, das in der Schlange steht?', code: [{ t: 'Methodenkopf String gibSchluesselwert();', ok: c => /\bString\s+gibSchluesselwert\s*\(\s*\)\s*;/.test(c.code(D)) }],
                hilfen: ['Im Interface steht nur der Methodenkopf, danach ein Semikolon. Den Rumpf schreibt später jede Klasse selbst.', 'Rückgabetyp, Name, leere Klammern, Semikolon. Der Rückgabetyp ist String, weil auch „Taxi 12“ möglich sein soll.', VERTRAG[1]] },
            { nr: '3b', titel: 'Patient erfüllt den Vertrag', code: [{ t: 'Patient implements DatenElement', ok: c => erfuellt(c, P, 'Patient') }, { t: 'gibSchluesselwert() ist ausprogrammiert', ok: c => vertragsmethode(c, P) }],
                tests: [['patientErfuelltDenVertrag', 'Der Schlüsselwert von Resi ist „Resi“', () => ['Welches Attribut unterscheidet die Patienten voneinander?']]], hilfen: VERTRAG },
            { nr: '3c', titel: 'Knoten trägt beliebige DatenElemente', ziel: 'Jedes Patient durch DatenElement ersetzen.', code: [{ t: 'in Knoten kommt Patient nicht mehr vor', ok: c => c.code(K) && !nochPatient(c, K) }, { t: 'daten hat den Typ DatenElement', ok: c => /private\s+DatenElement\s+daten/.test(c.code(K)) }],
                tests: [['knotenTraegtBeliebigeDaten', 'Ein Knoten mit etwas ganz anderem', () => ['Der Test benutzt eine eigene Klasse, die den Vertrag erfüllt. Nimmt der Konstruktor ein DatenElement an, und liefert getDaten() eines zurück?']]],
                hilfen: ['Drei Stellen: das Attribut, der Parameter des Konstruktors und der Rückgabetyp von getDaten().', 'Der Knoten braucht nicht zu wissen, was genau er trägt. Ihm genügt, dass es den Vertrag erfüllt.'] },
            { nr: '3d', titel: 'Warteschlange verwaltet DatenElemente', ziel: 'Auch hier jedes Patient ersetzen und ausgeben() anpassen.', code: [{ t: 'in Warteschlange kommt Patient nicht mehr vor', ok: c => c.code(W) && !nochPatient(c, W) }, { t: 'ausgeben() benutzt gibSchluesselwert()', ok: c => /gibSchluesselwert\s*\(/.test(c.rumpf(W, 'ausgeben')) }],
                tests: [['beliebigeDatenElemente', 'Anstellen und holen mit etwas ganz anderem', () => ['An der Logik von add, poll und peek ändert sich nichts. Hast du außer den Typen noch etwas geändert?']]],
                hilfen: ['Suche mit Strg + F nach Patient. Betroffen sind add, poll und peek.', 'In ausgeben() steht getName(). Das kann nur ein Patient. Was können alle, die den Vertrag erfüllen?'] },
            { nr: '4', titel: 'Taxis stehen am Taxistand', ziel: 'Taxi erfüllt den Vertrag, dann die Zeilen im Hauptprogramm einschalten.', code: [{ t: 'Taxi implements DatenElement', ok: c => erfuellt(c, T, 'Taxi') }, { t: 'gibSchluesselwert() ist ausprogrammiert', ok: c => vertragsmethode(c, T) }],
                tests: [['taxiErfuelltDenVertrag', 'Schlüsselwert „Taxi 12“', () => ['Genau „Taxi 12“: das Wort Taxi, ein Leerzeichen, die Nummer. Text und Zahl verbindest du mit +.']]], ziel2: 'das Hauptprogramm zeigt den Taxistand', erledigt: c => { if (/--- Taxistand ---\n\s+1\. Taxi 12/.test(lief(c))) c.gelaufen.stand = true; return !!c.gelaufen.stand; },
                hilfen: ['Genau wie bei Patient (3b). Nur der Schlüsselwert ist ein anderer.', 'Danach im Hauptprogramm bei TODO 4 die // entfernen und starten.'] }
        ],
        muster: [
            { schritt: '3a', wenn: c => /gibSchluesselwert\s*\([^)]*\)\s*\{/.test(c.code(D)) && ort(c, D, /gibSchluesselwert/), titel: 'Methode mit Rumpf im Interface', hilfen: ['Im Interface steht nur der Methodenkopf mit Semikolon. Den Rumpf schreibt jede Klasse selbst.'] },
            { wenn: c => { for (const d of [T, P, D]) if (/\bint\s+gibSchluesselwert\s*\(/.test(c.code(d))) return ort(c, d, /\bint\s+gibSchluesselwert/); return false; }, titel: 'Falscher Rückgabetyp', hilfen: ['Der Vertrag verlangt String gibSchluesselwert(). Echtes Java würde int hier ablehnen. Diese Online-IDE meldet es nicht und gibt dann „undefined“ aus.'] },
            { schritt: '4', wenn: c => vertragsmethode(c, T) && !erfuellt(c, T, 'Taxi') && ort(c, T, /class\s+Taxi/), titel: 'Die Methode allein genügt nicht', hilfen: ['Taxi hat zwar gibSchluesselwert(), hat den Vertrag aber nicht unterschrieben. Was fehlt im Kopf der Klasse?'] },
            { schritt: '3b', wenn: c => vertragsmethode(c, P) && !erfuellt(c, P, 'Patient') && ort(c, P, /class\s+Patient/), titel: 'Die Methode allein genügt nicht', hilfen: ['Patient hat zwar gibSchluesselwert(), hat den Vertrag aber nicht unterschrieben. Was fehlt im Kopf der Klasse?'] },
            { schritt: '4', wenn: c => erfuellt(c, T, 'Taxi') && /\/\/\s*taxistand\.add/.test(c.datei(H)), art: 'info', titel: 'Bereit für die Taxis', hilfen: ['Taxi erfüllt den Vertrag. Schalte im Hauptprogramm die Taxi-Zeilen ein.'] }
        ],
        fehler: [
            { muster: /muss noch folgende Methoden des Interfaces\s*DatenElement/, titel: 'Vertrag unterschrieben, aber noch nicht erfüllt', nebenbei: ['3a'], text: (m, f) => ['In ' + f.datei + ' steht implements DatenElement. Jetzt muss die Klasse die versprochene Methode auch haben: public String gibSchluesselwert() mit Rumpf.', VERTRAG[1]] },
            { muster: /Es konnte keine passende Methode|kein passender Konstruktor|hat den Datentyp \w+ und kann daher/, titel: 'Mitten im Umbau', art: 'info', nebenbei: ['3a', '3b'], text: (m, f, c) => {
                const z = quelle(c, f.datei, f.zeile);
                if (f.datei === W && /getName/.test(z)) return ['Ein DatenElement kann nur, was im Vertrag steht. getName() gibt es nur bei Patient. Passe ausgeben() an (TODO 3d).'];
                if (nochPatient(c, K) !== nochPatient(c, W)) return ['Knoten und Warteschlange gehören zusammen: Beide müssen von Patient auf DatenElement umgestellt werden, sonst passen die Typen nicht zueinander (TODO 3c und 3d).'];
                if (/new\s+Patient/.test(z) && !erfuellt(c, P, 'Patient')) return ['Die Warteschlange erwartet jetzt ein DatenElement. Patient ist aber noch keins: Das ist TODO 3b.'];
                if (/new\s+Taxi/.test(z) && !erfuellt(c, T, 'Taxi')) return ['Die Warteschlange erwartet ein DatenElement. Taxi ist noch keins: Das ist TODO 4. Eine Methode gibSchluesselwert() allein genügt nicht, erst implements schließt den Vertrag.'];
                if (/\.\s*add\s*\(/.test(z) && nochPatient(c, W)) return ['add erwartet noch einen Patient. Ändere in der Warteschlange den Parametertyp (TODO 3d).'];
                return null; } }
        ]
    };

    // =====================================================================
    //  1.3 Taxizentrale: Liste, die sich rekursiv selbst abarbeitet
    // =====================================================================
    const k = name => c => c.rumpf(K, name), l = name => c => c.rumpf(L, name);
    // nachfolger.add(d); ohne return, danach nichts oder return false
    const VERHALLT = /(?:^|[;{}])\s*nachfolger\s*\.\s*add\s*\(\s*\w+\s*\)\s*;\s*(?:\}\s*)*(?:return\s+false|$)/;
    const VERGLEICH = /(daten|getDaten\s*\(\s*\))\s*==\s*d\b|\bd\s*==\s*(\w+\s*\.\s*)*(daten|getDaten)/;
    const nullAbsturz = (m, a, c) => {
        const z = quelle(c, a.datei, a.zeile);
        if (/getDaten\s*\(\s*\)\s*\./.test(z) && a.datei === K) return ['Vorausschau ohne Prüfung: Gibt es den Nachfolger überhaupt, bevor du seine Daten liest?'];
        if (a.datei === K && /nachfolger\s*\./.test(z)) return ['Beim letzten Knoten ist nachfolger null. Fehlt vor dem rekursiven Aufruf die Abbruchbedingung?', 'Ohne sie gibt auch der letzte Knoten den Auftrag weiter, an „niemanden“. Probiere es in der Rekursions-Werkstatt mit „ohne Abbruchbedingung“ aus.'];
        if (a.datei === L && /anfang\s*\./.test(z)) return ['In der leeren Liste ist anfang null. Fehlt dort der Sonderfall?'];
        return null; };
    R['i12-13-taxizentrale'] = {
        titel: 'Projekt Taxizentrale', testdatei: 'ListeTest.java', stapelGrenze: 5000, ueberlauf: () => ['Ruft sich die Methode selbst auf statt ihren Nachfolger? this.laenge() oder nur laenge() bleibt immer beim selben Knoten.', 'Jeder rekursive Aufruf muss dem Ende der Liste näherkommen.'],
        abschluss: 'Deine Liste kann zählen, anhängen, suchen und entfernen. Zähle einmal, wie viele Abfragen auf null in deinem Code stehen. Darum geht es in 1.4.',
        schritte: [
            { nr: '2', titel: 'laenge()', ziel: 'In Knoten rekursiv, in Liste der Startaufruf.', code: [{ t: 'Knoten: Abbruch beim letzten Knoten', ok: c => /nachfolger\s*==\s*null|nachfolger\s*!=\s*null/.test(k('laenge')(c)) }, { t: 'Knoten: der Nachfolger wird gefragt', ok: c => rekursiv(k('laenge')(c), 'laenge') }, { t: 'Liste: fragt den ersten Knoten', ok: c => /anfang\s*\.\s*laenge\s*\(/.test(l('laenge')(c)) }],
                tests: [['laengeLetzterKnoten', 'Ein einzelner Knoten antwortet 1', () => ['Hat ein Knoten keinen Nachfolger, ist er allein. Wie lang ist die Kette dann?']], ['laengeKnotenkette', 'Drei Knoten antworten 3', () => ['Jeder Knoten fragt seinen Nachfolger nach dessen Länge und zählt sich selbst dazu.']], ['laengeLeereListe', 'Leere Liste: 0', () => ['Liste.laenge(): Ist anfang null, gibt es keinen Knoten, den man fragen könnte.']]],
                hilfen: ['Ein Knoten sieht nur bis zum nächsten. Er muss nicht wissen, wie es dahinter weitergeht: Das beantwortet der Nachfolger.', 'Zwei Fälle: Ich bin der Letzte. Oder: Ich frage den Nächsten und zähle mich dazu.', kette] },
            { nr: '3', titel: 'add(d)', ziel: 'Hinten anhängen.', code: [{ t: 'Knoten: der Letzte hängt den neuen Knoten an', ok: c => /nachfolger\s*=\s*new\s+Knoten\s*\(/.test(k('add')(c)) }, { t: 'Knoten: alle anderen geben den Auftrag weiter und die Antwort zurück', ok: c => rekursiv(k('add')(c), 'add') && !VERHALLT.test(k('add')(c)) }, { t: 'Liste: Sonderfall leere Liste', ok: c => /anfang\s*=\s*new\s+Knoten\s*\(/.test(l('add')(c)) }],
                tests: [['addInLeereListe', 'In eine leere Liste', () => ['Liste.add(): In der leeren Liste wird der neue Knoten zum anfang. Und denk an return true.']], ['addHaengtHintenAn', 'Hinten anhängen', () => ['Knoten.add(): Nur der letzte Knoten hängt an. Alle anderen geben den Auftrag an ihren Nachfolger weiter.']], ['laengeNachAdd', 'Danach stimmt die Länge', () => ['Erst laenge() und add() fertigstellen, dann klappt das hier von selbst.']]],
                hilfen: ['Welcher Knoten hat hinter sich Platz? Woran erkennt er das?', 'Der Auftrag „häng das hinten an“ wandert von Knoten zu Knoten, bis der letzte ihn ausführt. Auch die Antwort true wandert zurück, also return nicht vergessen.'] },
            { nr: '4', titel: 'istGleich und enthaelt(d)', ziel: '4a Vertrag erweitern, 4b in Taxi umsetzen, 4c suchen.', code: [{ t: '4a: istGleich steht im Vertrag', ok: c => /boolean\s+istGleich\s*\(\s*DatenElement\s+\w+\s*\)\s*;/.test(c.code(D)) }, { t: '4b: Taxi vergleicht Schlüsselwerte', ok: c => /gibSchluesselwert|nummer/.test(c.rumpf(T, 'istGleich')) }, { t: '4c: Knoten prüft sich selbst und fragt weiter', ok: c => /istGleich\s*\(/.test(k('enthaelt')(c)) && rekursiv(k('enthaelt')(c), 'enthaelt') }],
                tests: [['enthaeltGleichesTaxi', 'Findet ein gleiches Taxi', c => VERGLEICH.test(k('enthaelt')(c)) ? ['Gleich oder dasselbe? == prüft, ob es dasselbe Objekt ist. Gesucht wird ein neues Taxi mit gleichem Inhalt.'] : ['Prüft jeder Knoten zuerst seine eigenen Daten und fragt erst dann den Nachfolger?']], ['enthaeltNichtVorhanden', 'Findet nichts Falsches', () => ['Am Ende der Liste war die Suche erfolglos: false.']], ['enthaeltLeereListe', 'Leere Liste: false', () => ['Liste.enthaelt(): In der leeren Liste ist nichts enthalten.']]],
                hilfen: ['Drei Fälle: gefunden, Ende erreicht, sonst weiterfragen. Die Reihenfolge ist wichtig.', 'Texte vergleichst du mit equals: a.equals(b).', { code: '// Beispiel: Zwei Bücher sind gleich, wenn ihre ISBN gleich ist\npublic boolean istGleich(Medium m) {\n   return gibNummer().equals(m.gibNummer());\n}' }] },
            { nr: '5', titel: 'entfernen(d)', ziel: 'Der Vorgänger hängt den Knoten aus.', code: [{ t: 'Knoten: Vorausschau auf die Daten des Nachfolgers', ok: c => /nachfolger\s*\.\s*getDaten\s*\(\s*\)\s*\.\s*istGleich/.test(k('entfernen')(c)) }, { t: 'Knoten: der Nachfolger wird übersprungen', ok: c => /nachfolger\s*=\s*nachfolger\s*\.\s*getNachfolger|setNachfolger\s*\(\s*nachfolger\s*\.\s*getNachfolger/.test(k('entfernen')(c)) }, { t: 'Liste: Sonderfall erster Knoten', ok: c => /anfang\s*=\s*anfang\s*\.\s*getNachfolger/.test(l('entfernen')(c)) }],
                tests: [['entfernenMitte', 'Aus der Mitte', c => VERGLEICH.test(k('entfernen')(c)) ? ['Gleich oder dasselbe? Vergleiche mit istGleich statt mit ==.'] : ['Ein Knoten prüft die Daten seines Nachfolgers. Passen sie, zeigt er ab jetzt auf dessen Nachfolger.']], ['entfernenErstes', 'Das erste Taxi', () => ['Den ersten Knoten kann kein Vorgänger aushängen. Das muss die Liste selbst tun.']], ['entfernenLetztes', 'Das letzte Taxi', () => ['Auch der letzte Knoten wird von seinem Vorgänger ausgehängt.']], ['entfernenNichtVorhanden', 'Kein Treffer: nichts ändert sich', () => ['Kommt die Suche am Ende an, gibt es nichts zu entfernen: false.']]],
                hilfen: ['Ein Knoten kann sich nicht selbst aushängen: Er kennt seinen Vorgänger nicht. Wer kann es dann?', 'Die Reihenfolge der Fälle: kein Nachfolger da, der Nachfolger ist der gesuchte, sonst weitergeben.', 'Zeichne drei Knoten mit Pfeilen. Welcher eine Pfeil muss sich ändern?'] }
        ],
        muster: [
            { schritt: '2', wenn: c => /return\s+1\s*\+\s*laenge\s*\(|return\s+(this\s*\.\s*)?laenge\s*\(/.test(k('laenge')(c)) && ort(c, K, /return\s+(?:1\s*\+\s*)?(?:this\s*\.\s*)?laenge/), titel: 'Der Knoten fragt sich selbst', hilfen: ['Ohne nachfolger. davor ruft die Methode sich am selben Knoten auf, immer wieder. Gefragt werden muss der Nächste.'] },
            { schritt: '3', wenn: c => VERHALLT.test(k('add')(c)) && ort(c, K, /nachfolger\s*\.\s*add/), titel: 'Die Antwort geht verloren', hilfen: ['Der Nachfolger antwortet mit true oder false. Gib diese Antwort mit return weiter.'] },
            { schritt: '4', wenn: c => !/istGleich/.test(c.code(D)) && /istGleich/.test(c.code(K)), titel: 'istGleich steht noch nicht im Vertrag', hilfen: ['Knoten benutzt istGleich, aber DatenElement verlangt die Methode noch nicht. Beginne mit 4a.'] },
            { wenn: c => { for (const n of ['enthaelt', 'entfernen']) if (VERGLEICH.test(k(n)(c))) return ort(c, K, VERGLEICH); return false; }, titel: 'Gleich oder dasselbe?', hilfen: ['== prüft, ob beide Variablen auf dasselbe Objekt zeigen. Das Hauptprogramm sucht aber mit einem neuen Taxi, das nur den gleichen Inhalt hat.', 'Genau dafür hast du istGleich geschrieben.'] }
        ],
        fehler: [{ muster: /muss noch folgende Methoden des Interfaces\s*DatenElement\s*implementieren:\s*boolean istGleich/, titel: 'Der Vertrag ist größer geworden', text: () => ['Du hast den Vertrag um istGleich erweitert (4a). Jetzt muss jede Klasse, die DatenElement implementiert, die neue Methode haben: Ergänze sie in Taxi (4b).'] }],
        absturz: [{ muster: /von null/, text: nullAbsturz }]
    };

    // =====================================================================
    //  1.4 Kompositum
    // =====================================================================
    const a = name => c => c.rumpf(AB, name), ohneNull = (c, d) => !NULLFRAGE.test(c.code(d));
    R['i12-14-kompositum'] = {
        titel: 'Projekt Kompositum', testdatei: 'ListeTest.java', stapelGrenze: 5000, ueberlauf: () => ['Gibt der Abschluss in allen Methoden eine Antwort, ohne weiterzufragen? Und fragt ein Knoten seinen Nachfolger statt sich selbst?'],
        abschluss: 'Keine einzige Abfrage auf null mehr nötig: Knoten und Abschluss teilen sich die Fälle. Genau so funktionieren später auch Binärbäume.',
        schritte: [
            { nr: '3', titel: 'laenge() und enthaelt(d)', ziel: 'Je ein Teil in Knoten und einer in Abschluss, ohne Abfrage auf null.', code: [{ t: '3a: der Knoten fragt den Nachfolger und zählt sich dazu', ok: c => rekursiv(k('laenge')(c), 'laenge') }, { t: '3b: der Knoten prüft sich und fragt sonst weiter', ok: c => /istGleich/.test(k('enthaelt')(c)) && rekursiv(k('enthaelt')(c), 'enthaelt') }, { t: 'keine Abfrage auf null', ok: c => rekursiv(k('laenge')(c), 'laenge') && ohneNull(c, K) && ohneNull(c, AB) }],
                tests: [['laengeAbschluss', 'Der Abschluss antwortet richtig', () => ['Ab dem Abschluss gibt es keine Knoten mehr. Was ist also die Länge?']], ['laengeKnotenkette', 'Drei Knoten: Länge 3', () => ['Ohne if: Frage den Nachfolger und zähle dich dazu. Den Abbruch erledigt der Abschluss.']], ['enthaeltAbschluss', 'Im Abschluss ist nichts zu finden', () => ['Kommt die Suche hier an, war sie erfolglos.']], ['enthaeltKnotenkette', 'Suchen in der Kette', () => ['Eigene Daten prüfen, sonst den Nachfolger fragen.']]],
                hilfen: ['In 1.3 musste jeder Knoten fragen: Bin ich der Letzte? Hier steht am Ende immer ein Abschluss, der selbst antworten kann.', 'Überlege zuerst, was der Abschluss sagt. Dann wird der Knoten ganz kurz.', { code: '// Beispiel: ein Zug mit Schlusswagen\n// im Schlusswagen:  return 0;\n// im Waggon:        return meinGewicht + naechster.gewicht();' }] },
            { nr: '4', titel: 'add(d) mit Rückgabe', ziel: 'Die Methode antwortet: Wer steht jetzt an dieser Stelle?', code: [{ t: '4a: der Abschluss erzeugt den neuen Knoten', ok: c => /new\s+Knoten\s*\(/.test(a('add')(c)) }, { t: '4a: er trägt sich als dessen Nachfolger ein', ok: c => /setNachfolger\s*\(\s*this\s*\)/.test(a('add')(c)) }, { t: '4b: der Knoten trägt den neuen Rest ein', ok: c => /nachfolger\s*=\s*nachfolger\s*\.\s*add|setNachfolger\s*\(\s*nachfolger\s*\.\s*add/.test(k('add')(c)) }, { t: '4c: die Liste trägt den neuen Anfang ein', ok: c => /anfang\s*=\s*anfang\s*\.\s*add\s*\(/.test(l('add')(c)) }],
                tests: [['addAbschlussLiefertNeuenKnoten', 'Abschluss.add liefert den neuen Knoten', () => ['Drei Schritte: neuen Knoten erzeugen, sich selbst als dessen Nachfolger eintragen, den neuen Knoten zurückgeben.']], ['addKnotenLiefertSichSelbst', 'Knoten.add liefert sich selbst', c => /return\s+nachfolger\s*\.\s*add/.test(k('add')(c)) ? ['Du gibst den Rest der Liste zurück statt dich selbst. Trage die Antwort als nachfolger ein. An deiner Stelle stehst weiterhin du.'] : ['Erst den Rest erweitern und eintragen. Danach steht an deiner Stelle weiterhin du selbst.']], ['addListe', 'Liste.add', () => ['anfang.add(d) liefert den neuen Anfang der Liste. Wird diese Antwort gespeichert?']]],
                hilfen: ['Vor dem Ende schiebt sich ein neuer Knoten ein. Der Abschluss weiß, dass er dran ist, und antwortet: „Hier steht jetzt der neue Knoten.“', 'Jeder, der fragt, muss die Antwort eintragen: der Knoten in nachfolger, die Liste in anfang.', { code: '// Beispiel: Ein Ordner lässt seinen Unterordner aufräumen und trägt das Ergebnis ein\nunterordner = unterordner.aufraeumen();\nreturn this;' }] },
            { nr: '5', titel: 'entfernen(d)', ziel: 'Wieder antwortet die Methode, wer jetzt an dieser Stelle steht.', code: [{ t: 'der Knoten prüft die eigenen Daten', ok: c => /istGleich/.test(k('entfernen')(c)) }, { t: 'Treffer: der Nachfolger rückt nach', ok: c => /return\s+nachfolger\s*;/.test(k('entfernen')(c)) }, { t: 'sonst: Rest eintragen', ok: c => /nachfolger\s*=\s*nachfolger\s*\.\s*entfernen/.test(k('entfernen')(c)) }],
                tests: [['entfernenMitte', 'Aus der Mitte', () => ['Hat ein Knoten die gesuchten Daten, steht an seiner Stelle künftig sein Nachfolger. Sonst erweitert er den Auftrag auf den Rest und bleibt selbst stehen.']], ['entfernenErstes', 'Das erste Taxi', () => ['Liste.entfernen speichert die Antwort schon in anfang. Antwortet der erste Knoten bei einem Treffer mit seinem Nachfolger?']], ['entfernenLetztes', 'Das letzte Taxi', () => ['Der Nachfolger des letzten Knotens ist der Abschluss. Der rückt dann nach.']], ['entfernenNichtVorhanden', 'Kein Treffer: nichts ändert sich', () => ['Kommt die Suche beim Abschluss an, antwortet er mit sich selbst. Alle Knoten bleiben stehen.']]],
                hilfen: ['Anders als in 1.3 braucht es keine Vorausschau: Der Knoten prüft sich selbst.', 'Wer gelöscht wird, sagt nur: „An meiner Stelle steht jetzt mein Nachfolger.“ Den Rest erledigt, wer gefragt hat.', 'Und der Abschluss? Überlege, ob die Zeile dort schon stimmt, und begründe es auf dem Blatt.'] }
        ],
        muster: [
            { wenn: c => { for (const d of [K, AB, L]) if (NULLFRAGE.test(c.code(d))) return ort(c, d, NULLFRAGE); return false; }, titel: 'Abfrage auf null', hilfen: ['Im Kompositum ist nachfolger nie null: Am Ende steht immer der Abschluss. Lass ihn den Sonderfall erledigen und streiche die Abfrage.'] },
            { schritt: '4', wenn: c => /^\s*nachfolger\s*\.\s*add\s*\(\s*d\s*\)\s*;/m.test(k('add')(c)) && ort(c, K, /nachfolger\s*\.\s*add/), titel: 'Die Antwort wird nicht eingetragen', hilfen: ['nachfolger.add(d) antwortet, wer jetzt hinter dir steht. Du musst dir diese Antwort merken, sonst hängt der neue Knoten nirgends.'] },
            { schritt: '4', wenn: c => /anfang\s*\.\s*add/.test(l('add')(c)) && !/anfang\s*=\s*anfang\s*\.\s*add/.test(l('add')(c)) && ort(c, L, /anfang\s*\.\s*add/), titel: 'Die Antwort wird nicht eingetragen', hilfen: ['In der leeren Liste ist anfang der Abschluss. Nach dem Anhängen steht dort ein Knoten, aber nur, wenn die Liste die Antwort speichert.'] },
            { schritt: '5', wenn: c => /^\s*nachfolger\s*\.\s*entfernen\s*\(\s*d\s*\)\s*;/m.test(k('entfernen')(c)) && ort(c, K, /nachfolger\s*\.\s*entfernen/), titel: 'Die Antwort wird nicht eingetragen', hilfen: ['Wie bei add: Wer fragt, muss die Antwort eintragen.'] }
        ],
        absturz: [{ muster: /von null/, text: (m, x, c) => /new\s+Knoten/.test(a('add')(c)) && !/setNachfolger\s*\(\s*this\s*\)/.test(a('add')(c)) ? ['Der neue Knoten hat noch keinen Nachfolger. Wer muss hinter ihm stehen, damit die Liste richtig endet?'] : ['Irgendwo ist ein nachfolger noch null. Bekommt jeder neue Knoten einen Nachfolger?'] }]
    };

    // =====================================================================
    //  1.5 Rekursive Algorithmen
    // =====================================================================
    const AL = 'Algorithmen.java', EX = 'Experiment.java', al = name => c => c.rumpf(AL, name), FAS = ['A', 'B', 'C'];
    const selbst = (r, name) => new RegExp('\\b' + name + '\\s*\\(').test(r), abbruch = r => /\bif\s*\(/.test(r) && /\breturn\b/.test(r);
    const zaehltAlle = r => { const z = /aufrufe\s*(\+\+|\+=\s*1|=\s*aufrufe\s*\+\s*1)|\+\+\s*aufrufe/.exec(r), i = /\bif\s*\(|\breturn\b/.exec(r); return !!z && (!i || z.index < i.index); };
    const UEBERLAUF = {
        'Experiment.fassungA': 'Schau dir die letzten Werte von n an. Gibt es überhaupt eine Stelle, an der fassungA aufhört?', 'Experiment.fassungB': 'Schau dir die letzten Werte von n an. Wird die Zahl, bei der fassungB aufhören soll, je genau getroffen?', 'Experiment.fassungC': 'Schau dir die Werte von n an. Kommt fassungC der Abbruchbedingung bei jedem Aufruf näher?',
        'Algorithmen.quersumme': 'Wird die Zahl bei jedem Aufruf kürzer? Und hört quersumme bei einstelligen Zahlen auf?', 'Algorithmen.umrechnen': 'Teilst du n vor dem Aufruf durch basis? Und hört umrechnen auf, wenn nur noch eine Ziffer übrig ist?', 'Algorithmen.umdrehen': 'Rufst du umdrehen mit einem kürzeren Text auf? Und was passiert beim leeren Text?', 'Algorithmen.countdown': 'countdown hört nur bei genau 0 auf. Mit welcher Zahl hast du es gestartet?' };
    R['i12-15-algorithmen'] = {
        titel: 'Projekt Rekursive Algorithmen', testdatei: 'AlgorithmenTest.java', stapelGrenze: 10000,
        ueberlauf: u => u.methode === 'Algorithmen.fib' ? [/^-/.test(u.parameter) ? 'fib wurde mit einer negativen Zahl aufgerufen. Die Abbruchbedingungen fangen nur 0 und 1 ab: Von −1 aus geht es immer weiter nach unten.' : 'Werden beide Aufrufe mit einer kleineren Zahl gemacht?'] : UEBERLAUF[u.methode] ? [UEBERLAUF[u.methode]] : null,
        abschluss: 'Alle Algorithmen laufen, und der Tresor ist offen: Jeder liefert dem nächsten seine Eingabe. Weiter mit „Selbst bauen“.',
        nachLauf: (c, lauf) => { if (lauf.testlauf) return; if (lauf.ueberlauf) c.gelaufen[lauf.ueberlauf.methode] = true; if (/TRESOR OFFEN/.test(lauf.output)) c.gelaufen.tresor = true; },
        schritte: [
            { nr: 'a', kurz: 'Aufgabe 2', titel: 'Fassungen A bis C ausprobieren', ziel: 'Im Hauptprogramm immer nur eine Zeile einschalten. Der Wächter hält das Programm an.', ziel2: c => FAS.filter(x => c.gelaufen['Experiment.fassung' + x]).length + ' von 3 vom Wächter gestoppt', erledigt: c => FAS.every(x => c.gelaufen['Experiment.fassung' + x]),
                hilfen: ['Sage zuerst voraus, was passiert. Lies danach die letzten Werte in der Ausgabe und die rote Meldung.', 'Bei jeder Fassung ist etwas anderes falsch: keine Abbruchbedingung, eine, die nie genau getroffen wird, oder ein Aufruf, der dem Ende nicht näherkommt.'] },
            { nr: '2', titel: 'Fassung B endet für jede Startzahl', ziel: 'Ändere nur die Abbruchbedingung.', code: [{ t: 'die Bedingung fängt auch übersprungene Zahlen ab', ok: c => /if\s*\(\s*(n\s*<=?\s*-?\d+|-?\d+\s*>=?\s*n)\s*\)/.test(c.rumpf(EX, 'fassungB')) }],
                hilfen: ['Mit 3 gestartet: 3, 1, −1, −3, … Die 0 wird übersprungen. Welcher Vergleich trifft auch dann zu?'] },
            { nr: '4a', titel: 'quersumme(n)', code: [{ t: 'Abbruch bei einstelligen Zahlen', ok: c => abbruch(al('quersumme')(c)) }, { t: 'rekursiver Aufruf mit einer kürzeren Zahl', ok: c => /quersumme\s*\(\s*n\s*\/\s*10\s*\)/.test(al('quersumme')(c)) }],
                tests: [['quersummeEinstellig', 'Einstellige Zahlen', () => ['Eine einstellige Zahl ist ihre eigene Quersumme. Das ist die Abbruchbedingung.']], ['quersummeMehrstellig', 'Mehrstellige Zahlen', () => ['Quersumme = letzte Ziffer + Quersumme vom Rest.']]],
                hilfen: ['Trenne von 4711 eine Ziffer ab: Welche geht am leichtesten, die erste oder die letzte?', 'Die letzte Ziffer liefert n % 10, die Zahl ohne sie n / 10.', { code: '// Beispiel: Wie viele Ziffern hat n?\nstatic int stellen(int n) {\n   if (n < 10) {\n      return 1;\n   }\n   return 1 + stellen(n / 10);\n}' }] },
            { nr: '4b', titel: 'umrechnen(n, basis)', code: [{ t: 'Abbruch, wenn nur noch eine Ziffer übrig ist', ok: c => abbruch(al('umrechnen')(c)) }, { t: 'rekursiver Aufruf mit n / basis', ok: c => /umrechnen\s*\(\s*n\s*\/\s*basis\s*,\s*basis\s*\)/.test(al('umrechnen')(c)) }],
                tests: [['umrechnenBinaer', 'Ins Zweiersystem', c => /charAt\s*\(\s*n\s*%\s*basis\s*\)\s*\+\s*umrechnen/.test(al('umrechnen')(c)) ? ['Kommen die Ziffern verkehrt herum heraus? n % basis ist die letzte Ziffer. Sie gehört hinter die Ziffern des Rests.'] : ['Bleibt nur noch eine Ziffer (n < basis), gib sie als Text zurück. Sonst kommen zuerst die vorderen Ziffern, dann die letzte.']], ['umrechnenAndereBasis', 'In Basis 3, 16 und 10', () => ['Steht noch irgendwo eine feste 2? Und liefert ziffern.charAt(…) die Ziffer, damit auch A bis F möglich sind?']]],
                hilfen: ['Das ist quersumme mit einer anderen Zahl statt 10, nur werden die Ziffern hintereinandergehängt statt addiert.', 'charAt liefert ein einzelnes Zeichen (char). Mit "" + davor wird daraus ein Text.'] },
            { nr: '4c', titel: 'umdrehen(s)', code: [{ t: 'Abbruch bei leerem oder einbuchstabigem Text', ok: c => abbruch(al('umdrehen')(c)) }, { t: 'rekursiver Aufruf mit einem kürzeren Text', ok: c => /umdrehen\s*\(\s*s\s*\.\s*substring/.test(al('umdrehen')(c)) }],
                tests: [['umdrehenKurz', '"" und "a"', () => ['Ein leerer Text oder ein einzelnes Zeichen sieht umgedreht genauso aus.']], ['umdrehenLang', '"Regal" wird "lageR"', () => ['Dreh den Rest ab dem 2. Zeichen um und häng das erste Zeichen hinten an.']]],
                hilfen: ['Nimm das erste Zeichen weg. Angenommen, jemand dreht dir den Rest um: Wohin gehört dann das erste Zeichen?'] },
            { nr: '5', titel: 'fib(n) mit Aufrufzähler', code: [{ t: '5a: zwei rekursive Aufrufe', ok: c => (al('fib')(c).match(/\bfib\s*\(/g) || []).length >= 2 }, { t: '5b: jeder Aufruf wird gezählt', ok: c => zaehltAlle(al('fib')(c)) }],
                tests: [['fibAnfang', 'fib(0), fib(1), fib(2)', () => ['Die beiden Abbruchbedingungen stehen direkt in der Definition: fib(0) = 0 und fib(1) = 1.']], ['fibWeiter', 'fib(10) und fib(17)', () => ['Für alle anderen n steht die Rechnung ebenfalls in der Definition: zwei Aufrufe in einer Zeile.']], ['fibAufrufe', 'Die Aufrufe werden richtig gezählt', c => zaehltAlle(al('fib')(c)) ? ['Wird aufrufe an anderer Stelle erhöht oder zurückgesetzt? Zurücksetzen darf nur das Hauptprogramm.'] : ['Zähle ganz am Anfang der Methode, noch vor den Abbruchbedingungen. Sonst fehlen die Aufrufe, die sofort enden.']]],
                hilfen: ['Die Definition steht als Kommentar über der Methode. Übersetze sie Zeile für Zeile.', 'Diesmal gibt es zwei Abbruchfälle und zwei rekursive Aufrufe.'] },
            { nr: '6', titel: 'Der Tresor', ziel: 'Verbinde deine vier Methoden im Hauptprogramm zu einer Kette.', ziel2: 'TRESOR OFFEN', erledigt: c => !!c.gelaufen.tresor, hilfen: ['Speichere jedes Zwischenergebnis in einer eigenen Variablen und gib es aus. Die Werte kannst du auf dem Blatt nachrechnen (Aufgabe 6).', 'Achte auf die Datentypen: Zahl, Zahl, Text, Text.'] }
        ],
        muster: [
            { schritt: '6', wenn: c => /Der Tresor bleibt zu/.test(lief(c)), titel: 'Der Tresor bleibt zu', hilfen: c => ['4a', '4b', '4c', '5'].length && ['quersummeMehrstellig', 'umrechnenBinaer', 'umdrehenLang', 'fibWeiter'].every(t => c.tests[t]) ? ['Deine Methoden bestehen alle Tests. Prüfe also die Kette im Hauptprogramm: Lass dir nach jedem der vier Schritte den Zwischenwert ausgeben.'] : ['Der Code stimmt nur, wenn alle vier Methoden richtig rechnen. Bring zuerst TODO 4 und 5 zum Laufen.'] },
            { schritt: '4a', wenn: c => /n\s*%\s*10\s*\+\s*n\s*\/\s*10|n\s*\/\s*10\s*\+\s*n\s*%\s*10/.test(al('quersumme')(c)), titel: 'Nur ein Schritt', hilfen: ['Du addierst die ganze Restzahl. Gesucht ist aber deren Quersumme, und dafür hast du gerade eine Methode …'] },
            { schritt: '2', wenn: c => /fassungB\s*\(\s*n\s*-\s*1\s*\)/.test(c.rumpf(EX, 'fassungB')), titel: 'Nur die Abbruchbedingung ändern', hilfen: ['Der rekursive Aufruf soll in Zweierschritten bleiben. Verändere nur, wann Schluss ist.'] }
        ]
    };

    // ---------- Selbst bauen: Fraktalbaum ----------
    const FR = 'Fraktal.java', stufeVon = c => { const m = /\bint\s+stufe\s*=\s*(-?\d+)/.exec(c.code(H)); return m ? +m[1] : null; };
    R['i12-15-fraktal'] = {
        titel: 'Fraktalbaum', stapelGrenze: 10000, ueberlauf: () => ['Die Abbruchbedingung prüft stufe == 0. Wird diese Zahl je genau erreicht? Mit welcher stufe hast du gestartet, und wird sie bei jedem Aufruf kleiner?'],
        abschluss: 'Du hast den Baum erforscht. Zusatz: ein dritter, mittlerer Baum ⭐.',
        nachLauf: (c, lauf) => { if (lauf.ueberlauf) c.gelaufen.minus = true; const m = /Gezeichnete Äste: (\d+)/.exec(lauf.output || ''), s = stufeVon(c); if (m && s > 0) c.gelaufen['s' + s] = +m[1]; if (m && /winkel\s*=\s*90\b/.test(c.code(H))) c.gelaufen.quadrat = true; },
        schritte: [
            { nr: 'a', kurz: 'a) Äste zählen', titel: 'Wie viele Äste entstehen?', ziel: 'Stufe 1, 2, 3 und 6. Finde eine Formel.', ziel2: c => { const g = ['1', '2', '3', '6'].filter(s => c.gelaufen['s' + s]); return 'gemessen: ' + (g.length ? g.map(s => 'Stufe ' + s + ' → ' + c.gelaufen['s' + s] + ' Äste').join(', ') : 'noch nichts'); }, erledigt: c => ['1', '2', '3', '6'].every(s => c.gelaufen['s' + s]),
                hilfen: ['Ändere im Hauptprogramm nur den Wert von stufe. Die Zahl der Äste steht in der Ausgabe.', 'Vergleiche jede Zahl mit der nächsten Zweierpotenz.'] },
            { nr: 'b', kurz: 'b) Winkel 90', titel: 'winkel = 90 und faktor = 0.5', ziel: 'Erst vorhersagen, dann starten. Danach auch winkel = 10.', ziel2: 'mit winkel = 90 gestartet', erledigt: c => !!c.gelaufen.quadrat, hilfen: ['Eine Vierteldrehung nach links, eine nach rechts: Welche Buchstabenform entsteht immer wieder?'] },
            { nr: 'd', kurz: 'd) Stufe −1', titel: 'Mit stufe = -1 starten', ziel: 'Was meldet der Wächter, und warum?', ziel2: 'vom Wächter gestoppt', erledigt: c => !!c.gelaufen.minus, hilfen: ['Verfolge die Werte von stufe: −1, −2, −3, … Wann wird stufe == 0 wahr?'] },
            { nr: 'e', kurz: 'e) Mittlerer Baum', titel: 'Ein dritter Baum in der Mitte', zusatz: true, code: [{ t: 'drei rekursive Aufrufe', ok: c => (c.rumpf(FR, 'ast').match(/\bast\s*\(/g) || []).length >= 3 }], hilfen: ['Zeichne den mittleren Baum in dem Moment, in dem die Turtle geradeaus schaut. Wie weit muss sie sich davor und danach drehen?'] }
        ],
        muster: [{ schritt: 'a', wenn: c => stufeVon(c) > 11, titel: 'Das dauert', hilfen: ['Mit jeder Stufe verdoppelt sich die Zahl der Äste. Bleib bei höchstens 10.'] }]
    };
})();

/*
 * Regeln des IDE-Coachs für Informatik 12, Binärbäume (Stationen 2.2 bis 2.4). Aufbau: Kopf von ../../coach/ide-coach.js
 * Sind alle Tests grün, meldet der Coach 'coach-tests-gruen': Dafür vergibt baeume.js das Abzeichen.
 */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {};
    const H = 'Hauptprogramm.java', K = 'Knoten.java', A = 'Abschluss.java', B = 'Binaerbaum.java';
    const k = n => c => c.rumpf(K, n), a = n => c => c.rumpf(A, n), b = n => c => c.rumpf(B, n), lief = c => c.lauf && !c.lauf.testlauf ? c.lauf.output || '' : '';
    const ort = (c, d, re) => ({ datei: d, zeile: c.zeile(d, re) }), beide = (r, n) => new RegExp('links\\s*\\.\\s*' + n + '\\s*\\(').test(r) && new RegExp('rechts\\s*\\.\\s*' + n + '\\s*\\(').test(r);
    const NULLFRAGE = /==\s*null|null\s*==|!=\s*null|null\s*!=/;
    const ohneNull = { wenn: c => { for (const d of [K, A]) if (NULLFRAGE.test(c.code(d))) return ort(c, d, NULLFRAGE); return false; }, titel: 'Abfrage auf null', hilfen: ['Im Kompositum sind links und rechts nie null: Wo ein Teilbaum leer ist, steht ein Abschluss. Lass ihn den Sonderfall erledigen und streiche die Abfrage.'] };
    const endlos = () => ['Fragt der Knoten sich selbst statt links oder rechts? Ohne links. oder rechts. davor bleibt der Aufruf immer beim selben Knoten.'];

    // =====================================================================
    //  2.2 Spielerverzeichnis
    // =====================================================================
    const e = k('einfuegen'), s = k('suchen');
    R['i12-22-spielerverzeichnis'] = {
        titel: 'Projekt Spielerverzeichnis', testdatei: 'BaumTest.java', stapelGrenze: 5000, ueberlauf: endlos,
        abschluss: 'Dein Verzeichnis wächst, findet und lehnt doppelte Namen ab, ganz ohne Abfrage auf null.',
        schritte: [
            { nr: '3a', titel: 'Abschluss.einfuegen(d)', ziel: '④ Hier ist der freie Platz. Wer steht danach an dieser Stelle?', code: [{ t: 'ein neuer Knoten mit d wird zurückgegeben', ok: c => /new\s+Knoten\s*\(\s*d\s*\)/.test(a('einfuegen')(c)) && !/return\s+this/.test(a('einfuegen')(c)) }],
                tests: [['abschlussEinfuegen', 'Der Abschluss antwortet mit einem neuen Knoten', () => ['Der Abschluss erzeugt einen neuen Knoten mit den Daten d und gibt ihn zurück.']]], hilfen: ['Wie bei der Liste in 1.4: Der Abschluss macht Platz und antwortet, wer jetzt hier steht. Einen Nachfolger musst du diesmal nicht eintragen, der Knoten bringt seine beiden Abschlüsse selbst mit.'] },
            { nr: '3b', titel: 'Knoten.einfuegen(d)', ziel: 'Die drei Fälle ① ② ③ vom Blatt.', code: [{ t: '① gleicher Name wird erkannt', ok: c => /istGleich\s*\(/.test(e(c)) }, { t: '② kleiner: links einfügen und eintragen', ok: c => /links\s*=\s*links\s*\.\s*einfuegen\s*\(/.test(e(c)) }, { t: '③ größer: rechts einfügen und eintragen', ok: c => /rechts\s*=\s*rechts\s*\.\s*einfuegen\s*\(/.test(e(c)) }],
                tests: [['knotenLiefertSichSelbst', 'Der Knoten bleibt an seiner Stelle', c => /return\s+(links|rechts)\s*\.\s*einfuegen/.test(e(c)) ? ['Du gibst die Antwort des Kindes zurück. Der Knoten muss sie aber eintragen und dann mit sich selbst antworten.'] : ['Nach dem Einfügen steht an dieser Stelle weiterhin derselbe Knoten. Welche Antwort passt?']],
                    ['kleinerNachLinks', 'Kleinere Namen nach links', () => ['daten.istGroesserAls(d) ist true, wenn mein Name später kommt als d. In welche Richtung gehört d dann?']], ['groesserNachRechts', 'Größere Namen nach rechts', () => ['Der letzte Fall: weder gleich noch kleiner.']],
                    ['tieferEinfuegen', 'Über mehrere Ebenen', () => ['Ein Knoten entscheidet nur, in welchen Teilbaum es geht. Den Rest erledigt das Kind. Trägst du dessen Antwort ein?']], ['gleicherNameNichtDoppelt', 'Gleicher Name: nichts ändern', () => ['Bei gleichem Namen darf weder links noch rechts eingefügt werden.']]],
                hilfen: ['Der Knoten vergleicht nur seinen eigenen Namen mit d. Drei Möglichkeiten, drei Zweige.', 'Der Teilbaum antwortet, wer jetzt an seiner Wurzel steht. Diese Antwort trägst du in links oder rechts ein.', { code: '// Beispiel: Ein Ordner legt eine Datei in den passenden Unterordner\nif (jahr < 2020) {\n   alt = alt.ablegen(datei);\n} else {\n   neu = neu.ablegen(datei);\n}\nreturn this;' }] },
            { nr: '3c', titel: 'Binaerbaum.einfuegen(d)', code: [{ t: 'die Antwort wird als neue Wurzel eingetragen', ok: c => /wurzel\s*=\s*wurzel\s*\.\s*einfuegen\s*\(/.test(b('einfuegen')(c)) }], tests: [['binaerbaumEinfuegen', 'Der erste Account wird zur Wurzel', () => ['Im leeren Baum ist die Wurzel ein Abschluss. Zum Knoten wird sie nur, wenn das Verzeichnis die Antwort einträgt.']], ['elfAccounts', 'Elf Accounts an der richtigen Stelle', () => ['Vergleiche mit dem Baum aus Station 2.1. Stimmt die Richtung? istGroesserAls(d) fragt, ob meine Daten größer sind.']]],
                hilfen: ['Dasselbe Muster wie im Knoten: Wer fragt, trägt die Antwort ein.'] },
            { nr: '5a', titel: 'Knoten.suchen(d)', ziel: 'Nur einen Weg nach unten gehen.', code: [{ t: '① Treffer: die gespeicherten Daten zurückgeben', ok: c => /return\s+(this\s*\.\s*)?daten\s*;/.test(s(c)) }, { t: '② ③ nur ein Kind wird gefragt', ok: c => beide(s(c), 'suchen') && /istGroesserAls/.test(s(c)) }],
                tests: [['suchenWurzel', 'Mika (Wurzel) wird gefunden', c => /return\s+d\s*;/.test(s(c)) ? ['Gib die gespeicherten Daten zurück, nicht den Suchbegriff d. Nur die gespeicherten kennen das Level.'] : ['Gleicher Name: Dann ist die Suche zu Ende. Was ist die Antwort?']], ['suchenTief', 'Ruby und Dana werden gefunden', () => ['Gibst du die Antwort des Kindes mit return weiter?']], ['suchenNichtVorhanden', 'Olaf und Aaron gibt es nicht', () => ['Kommt die Suche an einem Abschluss an, antwortet er mit null. Der Knoten gibt das einfach weiter.']], ['doppelterName', 'Ein zweiter Kai wird abgelehnt', () => ['Binaerbaum.einfuegen prüft vorher mit suchen. Das klappt erst, wenn suchen fertig ist.']]],
                hilfen: ['Der Aufbau ist derselbe wie bei einfuegen: gleich, kleiner, größer. Nur die Antworten sind andere.', 'Der Baum ist geordnet. Du musst nie beide Seiten durchsuchen.'] },
            { nr: '5b', titel: 'Abschluss.suchen(d) begründen', tests: [['suchenAbschluss', 'Der Abschluss antwortet mit null']], hilfen: ['Die Zeile stimmt schon. Begründe auf dem Blatt, warum: Was bedeutet es, wenn die Suche hier ankommt?'] }
        ],
        muster: [ohneNull,
            { schritt: '3b', wenn: c => /^\s*(links|rechts)\s*\.\s*einfuegen\s*\(/m.test(e(c)) && ort(c, K, /(?:^|\n)\s*(?:links|rechts)\s*\.\s*einfuegen/), titel: 'Die Antwort wird nicht eingetragen', hilfen: ['Du rufst einfuegen beim Kind auf, merkst dir aber nicht, was es antwortet. Der neue Knoten hängt dann nirgends.'] },
            { schritt: '3c', wenn: c => /wurzel\s*\.\s*einfuegen/.test(b('einfuegen')(c)) && !/wurzel\s*=\s*wurzel/.test(b('einfuegen')(c)) && ort(c, B, /wurzel\s*\.\s*einfuegen/), titel: 'Die Antwort wird nicht eingetragen', hilfen: ['Der Abschluss an der Wurzel antwortet mit einem neuen Knoten. Wird diese Antwort nirgends gespeichert, bleibt der Baum leer.'] },
            { schritt: '3b', wenn: c => /istGroesserAls\s*\(\s*d\s*\)\s*\)\s*\{\s*rechts/.test(e(c)) && ort(c, K, /istGroesserAls/), titel: 'Richtung vertauscht?', hilfen: ['daten.istGroesserAls(d) heißt: Ich bin größer als d. Dann ist d kleiner als ich.'] },
            { schritt: '5a', wenn: c => /^\s*(links|rechts)\s*\.\s*suchen\s*\(/m.test(s(c)) && ort(c, K, /(?:^|\n)\s*(?:links|rechts)\s*\.\s*suchen/), titel: 'Die Antwort geht verloren', hilfen: ['Das Kind antwortet, aber du gibst die Antwort nicht weiter. Vor den Aufruf gehört return.'] },
            { schritt: '5a', wenn: c => /Ein zweiter Kai registriert sich: true/.test(lief(c)), titel: 'Der zweite Kai wird angenommen', hilfen: ['Das Verzeichnis prüft mit suchen, ob der Name vergeben ist. Solange suchen nicht fertig ist, sagt es immer „frei“.'] }]
    };

    // =====================================================================
    //  2.3 Traversierung
    // =====================================================================
    const ICH = /daten\s*\.\s*gibSchluesselwert\s*\(\s*\)/, pos = (r, re) => r.search(re), folge = (r, n) => { const l = pos(r, new RegExp('links\\s*\\.\\s*' + n)), m = pos(r, ICH), re = pos(r, new RegExp('rechts\\s*\\.\\s*' + n)); return l < 0 || m < 0 || re < 0 ? null : [['l', l], ['i', m], ['r', re]].sort((x, y) => x[1] - y[1]).map(x => x[0]).join(''); };
    const trav = (nr, n, soll, text, hinweis) => ({ nr, titel: n + '()', ziel: text, code: [{ t: 'beide Teilbäume und der eigene Name kommen vor', ok: c => beide(k(n)(c), n) && ICH.test(k(n)(c)) }],
        tests: [[n + 'Drei', 'Drei Namen', c => { const f = folge(k(n)(c), n); return f && f !== soll ? ['Vergleiche die Reihenfolge in deiner Zeile mit dem Kommentar am TODO.'] : [hinweis, 'Lies die Meldung des Tests: Fehlt nur ein Leerzeichen? Es gehört hinter jeden Namen.']; }], [n + 'Elf', 'Das ganze Verzeichnis', c => [new RegExp('(?:links|rechts)\\s*\\.\\s*(?!' + n + ')(?:inorder|preorder|postorder)').test(k(n)(c)) ? 'Ein Teilbaum wird mit einer anderen Reihenfolge gefragt. Beide müssen ' + n + '() benutzen.' : 'Fragst du links und rechts, und nicht zweimal dieselbe Seite?']]],
        hilfen: ['Drei Textstücke, mit + verbunden: der linke Teilbaum, der eigene Name, der rechte Teilbaum. Nur die Reihenfolge ändert sich.', 'Wie die Teilbäume ihre Namen sammeln, muss dich nicht kümmern: Sie benutzen dieselbe Methode.', { code: '// Beispiel: Eine Kiste nennt ihren Inhalt und den der beiden Kisten darin\nreturn kisteA.inhalt() + kisteB.inhalt() + aufschrift + ", ";' }] });
    R['i12-23-traversierung'] = {
        titel: 'Projekt Traversierung', testdatei: 'TraversierungTest.java', stapelGrenze: 5000, ueberlauf: endlos,
        abschluss: 'Drei Reihenfolgen, und nur die Position des eigenen Namens unterscheidet sie. Notiere auf dem Blatt, welche sich als Backup eignet und warum.',
        nachLauf: (c, lauf) => { const m = /String\s+backup\s*=\s*verzeichnis\s*\.\s*(inorder|preorder|postorder)\s*\(/.exec(c.code(H)); if (m && !lauf.exception && !lauf.testlauf && /Gleicher Aufbau/.test(lauf.output) && /Inorder:\s+\S/.test(lauf.output)) c.gelaufen['backup_' + m[1]] = true; },
        schritte: [
            trav('3a', 'inorder', 'lir', 'links – ich – rechts', 'Inorder muss alle Namen alphabetisch liefern.'), trav('3b', 'preorder', 'ilr', 'ich – links – rechts', 'Preorder beginnt mit der Wurzel.'), trav('3c', 'postorder', 'lri', 'links – rechts – ich', 'Postorder endet mit der Wurzel.'),
            { nr: '4', titel: 'anzahl()', ziel: 'Ein Teil in Knoten, einer in Abschluss.', code: [{ t: 'der Knoten fragt beide Teilbäume', ok: c => beide(k('anzahl')(c), 'anzahl') }], tests: [['anzahlLeer', 'Leerer Baum: 0', () => ['Ein leerer Teilbaum (Abschluss) hat keine Knoten.']], ['anzahlElf', 'Elf Accounts', () => ['Zählt der Knoten auch sich selbst mit?']]], hilfen: ['Beginne beim Abschluss: Wie viele Knoten hat ein leerer Baum?', 'Ein Knoten weiß nicht, wie viele unter ihm sind. Aber er kann beide Seiten fragen.'] },
            { nr: '5', kurz: 'Aufgabe 5', titel: 'Backup mit allen drei Reihenfolgen', ziel: 'Welche Reihenfolge baut beim Wiedereinlesen denselben Baum? Erst vermuten, dann ausprobieren.', ziel2: c => ['inorder', 'preorder', 'postorder'].filter(m => c.gelaufen['backup_' + m]).length + ' von 3 gestartet', erledigt: c => ['inorder', 'preorder', 'postorder'].every(m => c.gelaufen['backup_' + m]), hilfen: ['Ändere im Hauptprogramm die Zeile String backup = …', 'Zeichne die Kopie statt des Verzeichnisses (letzte Zeile) und vergleiche. Wo landet die Wurzel?'] }
        ],
        muster: [ohneNull, { wenn: c => /println\s*\(|\bprint\s*\(/.test(c.code(K)) && ort(c, K, /\bprint(?:ln)?\s*\(/), titel: 'Ausgeben statt zurückgeben', hilfen: ['Die Methoden sollen den Text mit return zurückgeben. Ausgeben wird ihn das Hauptprogramm.'] }]
    };

    // =====================================================================
    //  2.4 Bot-Alarm
    // =====================================================================
    const h = k('hoehe'), g = b('ausgewogenEinfuegen');
    R['i12-24-bot-alarm'] = {
        titel: 'Projekt Bot-Alarm', testdatei: 'HoeheTest.java', stapelGrenze: 5000,
        ueberlauf: u => /hoehe/.test(u.methode) ? ['Ruft hoehe sich selbst auf statt links.hoehe() und rechts.hoehe()?'] : /ausgewogen/.test(u.methode) ? ['Wird der Bereich bei jedem Aufruf kleiner? Und hört die Methode bei einem leeren Bereich (von > bis) auf?'] : null,
        abschluss: 'Die Höhe entscheidet: 500 Accounts als Kette oder als niedriger Baum. Bonus: ausgewogen einfügen ⭐.',
        nachLauf: (c, lauf) => { if (!lauf.testlauf && /Bot-Welle: 500 Accounts, Höhe 500/.test(lauf.output || '')) c.gelaufen.bots = true; },
        schritte: [
            { nr: '3', titel: 'hoehe()', ziel: 'Ein Teil in Knoten, einer in Abschluss.', code: [{ t: 'der Knoten fragt beide Teilbäume', ok: c => beide(h(c), 'hoehe') }, { t: 'die größere der beiden Antworten zählt', ok: c => /Math\s*\.\s*max|\bif\s*\(|\?/.test(h(c)) }],
                tests: [['hoeheLeer', 'Leerer Baum: 0', () => ['Ein Abschluss hat keine Ebene.']], ['hoeheEinKnoten', 'Ein Knoten: 1', () => ['Ein Knoten ist selbst eine Ebene.']], ['hoeheElf', 'Das Verzeichnis: 4', c => !/max|if|\?/.test(h(c)) ? ['Die Höhe hängt nur am längeren Ast. Addierst du die beiden Höhen?'] : ['Fragst du beide Teilbäume, und nimmst du die größere Antwort?']], ['hoeheEntartet', 'Eine Kette aus 5: 5', () => ['In einer Kette hat jeder Knoten nur ein Kind. Die andere Seite ist ein Abschluss.']], ['hoeheSchief', 'Ein schiefer Baum: 4', () => ['Es zählt der längste Ast, egal ob links oder rechts.']]],
                hilfen: ['Beginne beim Abschluss: Wie viele Ebenen hat ein leerer Baum?', 'Der Knoten fragt beide Seiten. Welche Antwort zählt, und was kommt noch dazu?', 'Math.max(a, b) liefert die größere von zwei Zahlen.'] },
            { nr: '4', kurz: 'Aufgaben 4/5', titel: 'Bot-Welle und Zufall laufen lassen', ziel: 'Notiere Höhe und Vergleiche auf dem Blatt. Starte mehrmals.', ziel2: 'die Bot-Welle hat die Höhe 500 erreicht', erledigt: c => !!c.gelaufen.bots, hilfen: ['Das braucht TODO 3. Danach das Hauptprogramm starten.', 'Die 500 Bots melden sich alphabetisch an. Auf welcher Seite landet dann jeder Neue?', 'Bei zufälliger Reihenfolge schwankt die Höhe. Notiere drei Werte (Aufgabe 5).'] },
            { nr: '6', titel: 'ausgewogenEinfuegen', zusatz: true, ziel: 'Selbst bauen: immer zuerst die Mitte.', code: [{ t: '① leerer Bereich: fertig', ok: c => /von\s*>\s*bis|bis\s*<\s*von|von\s*<=\s*bis|bis\s*>=\s*von/.test(g(c)) }, { t: '② die Mitte wird eingefügt', ok: c => /\/\s*2/.test(g(c)) && /einfuegen\s*\(\s*new\s+Spieler/.test(g(c)) }, { t: '③ ④ beide Hälften', ok: c => (g(c).match(/ausgewogenEinfuegen\s*\(/g) || []).length >= 2 }],
                tests: [['ausgewogenSieben', 'Sieben Namen, drei Ebenen', () => ['Wird die Mitte vor den beiden Hälften eingefügt?']], ['ausgewogenZehn', 'Zehn Namen, vier Ebenen', () => ['Fehlen Namen, oder kommt einer doppelt? Die Mitte selbst gehört in keine der beiden Hälften mehr.']]],
                hilfen: ['Wie beim Nachschlagen im Wörterbuch: Schlag in der Mitte auf. Links und rechts davon liegt wieder je ein sortierter Bereich.', 'Jeder Bereich ist durch zwei Zahlen beschrieben: von und bis. Wo beginnt und endet die linke Hälfte, wenn mitte schon vergeben ist?'] }
        ],
        muster: [ohneNull, { schritt: '3', wenn: c => /links\s*\.\s*hoehe\s*\(\s*\)\s*\+\s*rechts\s*\.\s*hoehe/.test(h(c)) && ort(c, K, /links\s*\.\s*hoehe\s*\(\s*\)\s*\+/), titel: 'Das wäre die Anzahl', hilfen: ['Addieren zählt Knoten, so wie in anzahl(). Die Höhe zählt Ebenen: Nebeneinander liegende Teilbäume teilen sich ihre Ebenen.'] },
            { schritt: '6', wenn: c => /ausgewogenEinfuegen\s*\([^,]*,\s*(von\s*,\s*mitte|mitte\s*,\s*bis)\s*\)/.test(g(c)) && ort(c, B, /ausgewogenEinfuegen\s*\([^,]*,\s*(?:von\s*,\s*mitte|mitte\s*,\s*bis)\s*\)/), titel: 'Die Mitte ist noch dabei', hilfen: ['Die Mitte ist schon eingefügt. Bleibt sie in einer der Hälften, wird der Bereich irgendwann nicht mehr kleiner.'] }]
    };
})();

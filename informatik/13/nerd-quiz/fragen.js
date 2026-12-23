/*
 * Nerd-Quiz Informatik 13 – Fragen
 *
 * Sieben Kategorien zu je fünf Fragen (100 bis 500 Punkte, also leicht bis knifflig). Vor dem Spiel wählt die
 * Lehrkraft fünf davon aus; voreingestellt sind die fünf Kategorien aus 13/1 (Formale Sprachen, Automaten,
 * Rechner, Laufzeit, Grenzen der Berechenbarkeit).
 *
 * Felder je Frage (HTML erlaubt, eigene Daten):
 *   f     Frage
 *   code  optional: Code oder Grammatik, wird als <pre> gesetzt (Text, kein HTML)
 *   tab   optional: Tabelle als HTML (z. B. Übergangstabelle)
 *   a     Antwort (erscheint erst nach der Wertung)
 *   info  optional: Erklärung oder Nerd-Fakt unter der Antwort
 *
 * Begriffe und Zahlen wie auf den Stationsseiten (1.1–1.6, 2.1–2.6, 3.1–3.8). Assembler-Programme sind im
 * Befehlssatz der Registermaschine geschrieben und laufen so im Simulator (../rechner/simulator.html).
 */
window.NERDQUIZ_KATEGORIEN = [
    {
        id: 'sprache', emoji: '🔤', titel: 'Sprachpolizei', thema: 'Formale Sprachen · 1.1–1.4', standard: true,
        fragen: [
            {
                f: 'Syntaxfehler oder Semantikfehler?<br><q>Der Kühlschrank schreibt morgen eine Informatik-Schulaufgabe.</q>',
                a: 'Semantikfehler',
                info: 'Der Satz ist nach den Regeln des Deutschen richtig gebaut (Syntax in Ordnung), ergibt aber keinen Sinn.'
            },
            {
                f: 'Wie viele Wörter der Länge 3 gibt es über dem Alphabet {0, 1}?',
                a: '8 = 2³',
                info: '000, 001, 010, 011, 100, 101, 110, 111. Allgemein gibt es |A|ⁿ Wörter der Länge n.'
            },
            {
                f: 'Im Syntaxdiagramm: Welche Bausteine sind rund, welche eckig? Und welche davon stehen im fertigen Wort?',
                a: 'Terminale sind rund, Nichtterminale eckig. Im Wort stehen nur die Terminale.',
                info: 'Nichtterminale sind Namen anderer Regeln, z. B. <i>Mund</i> oder <i>Ziffer</i>.'
            },
            {
                f: 'Welche dieser fünf Wörter gehören zur Sprache?',
                code: 'Wort = "a" { "b" } [ "c" ] .\n\n a     abbc     ac     bc     abcc',
                a: 'a, abbc und ac',
                info: 'Bei bc fehlt das a am Anfang. In abcc steht c zweimal, [ ] erlaubt es aber nur einmal oder keinmal. { } heißt: 0-mal oder öfter.'
            },
            {
                f: 'Welche Wörter erzeugt diese rekursive Regel? Beschreibe die ganze Sprache.',
                code: 'Klammer = "(" [ Klammer ] ")" .',
                a: '(), (()), ((())), … : n öffnende Klammern, dann genau n schließende (n ≥ 1).',
                info: 'Nerd-Fakt: Kein endlicher Automat erkennt diese Sprache. Er müsste beliebig weit zählen, hat aber nur endlich viele Zustände.'
            }
        ]
    },
    {
        id: 'automat', emoji: '🤖', titel: 'Automaten&shy;spielhalle', thema: 'Endliche Automaten · 1.5–1.6', standard: true,
        fragen: [
            {
                f: 'Woran erkennst du im Zustandsübergangsdiagramm den Startzustand, woran einen Endzustand?',
                a: 'Auf den Startzustand zeigt der Startpfeil. Ein Endzustand ist ein doppelter Kreis.'
            },
            {
                f: 'Nenne die zwei Bedingungen, unter denen ein endlicher Automat ein Wort akzeptiert.',
                a: 'Die Restzeichenkette ist leer (alles gelesen) <b>und</b> der Automat steht in einem Endzustand.',
                info: 'Fehlt unterwegs ein passender Pfeil, bricht er ab: abgelehnt.'
            },
            {
                f: 'Was ist ein Fangzustand, und wofür braucht man ihn?',
                a: 'Ein Zustand, der kein Endzustand ist und nie wieder verlassen wird. Alle fehlenden Übergänge führen dorthin, so wird der Automat vollständig.'
            },
            {
                f: 'Welche Wörter akzeptiert dieser Automat? (→ Startzustand, ◎ Endzustand, – kein Übergang)',
                tab: '<table class="nq-tab"><tr><th>Zustand</th><th>a</th><th>b</th></tr>' +
                     '<tr><td>→ Z0</td><td>Z1</td><td>–</td></tr>' +
                     '<tr><td>Z1</td><td>–</td><td>Z2</td></tr>' +
                     '<tr><td>◎ Z2</td><td>Z1</td><td>–</td></tr></table>',
                a: 'ab, abab, ababab, … : „ab“ mindestens einmal.',
                info: 'Als EBNF: Wort = "a" "b" { "a" "b" } .'
            },
            {
                f: 'Welche Sprache erkennt diese Klasse? (ZF ist der Fangzustand)',
                code: 'public class Raetsel extends DEA {\n' +
                      '   public void zustandWechseln(char zeichen) {\n' +
                      '      switch (zustand) {\n' +
                      '         case 0:\n' +
                      '            if (zeichen == \'1\') { zustand = 1; }\n' +
                      '            else { zustand = ZF; }\n' +
                      '            break;\n' +
                      '         case 1:\n' +
                      '            if (zeichen == \'0\') { zustand = 0; }\n' +
                      '            else { zustand = ZF; }\n' +
                      '            break;\n' +
                      '         default:\n' +
                      '            zustand = ZF;\n' +
                      '      }\n' +
                      '   }\n' +
                      '   public boolean istEndzustand() {\n' +
                      '      return zustand == 0;\n' +
                      '   }\n' +
                      '}',
                a: 'ε, 10, 1010, 101010, … : „10“ beliebig oft, auch keinmal.',
                info: 'Z0 ist Start- und Endzustand, deshalb gehört auch das leere Wort dazu. Jede Zeile <code>zustand = …;</code> ist ein Pfeil im Diagramm.'
            }
        ]
    },
    {
        id: 'rechner', emoji: '⚙️', titel: 'Unter der Haube', thema: 'Rechner · 2.1–2.6', standard: true,
        fragen: [
            {
                f: 'Nenne die vier Bestandteile eines Von-Neumann-Rechners.',
                a: 'Rechenwerk, Steuerwerk, Speicher, Ein-/Ausgabewerk',
                info: 'Verbunden sind sie über das Bussystem (Adress-, Daten- und Steuerbus). Programm und Daten liegen im selben Speicher.'
            },
            {
                f: 'Der Befehlszyklus hat drei Phasen. Nenne sie in der richtigen Reihenfolge.',
                a: 'Holen → Dekodieren → Ausführen',
                info: 'Beim Holen kommt der Befehl ins Befehlsregister, und der Befehlszähler wird um 1 erhöht.'
            },
            {
                f: 'Welche Flags im Statusregister sind nach diesen zwei Befehlen gesetzt?',
                code: 'LOADI 3\nSUBI 5',
                a: 'N = 1 (das Ergebnis −2 ist negativ), Z = 0',
                info: 'Auch O = 0: kein Überlauf.'
            },
            {
                f: 'In Zelle 100 steht 17. Was steht am Ende in Zelle 102? Und was berechnet das Programm allgemein?',
                code: 'LOAD 100\nDIVI 5\nMULI 5\nSTORE 101\nLOAD 100\nSUB 101\nSTORE 102\nHOLD',
                a: '2. Das Programm berechnet den Rest von (100) geteilt durch 5, also 17 % 5.',
                info: '17 : 5 = 3 (ganzzahlig), 3 · 5 = 15, 17 − 15 = 2. Kürzer ginge es mit MODI 5.'
            },
            {
                f: 'In Zelle 100 steht 4. Was steht nach HOLD in Zelle 101? Und was berechnet das Programm?',
                code: '      LOADI 1\n      STORE 101\nkopf: LOAD 100\n      CMPI 0\n      JLE ende\n      LOAD 101\n      MULI 2\n' +
                      '      STORE 101\n      LOAD 100\n      SUBI 1\n      STORE 100\n      JMP kopf\nende: HOLD',
                a: '16 = 2⁴. Das Programm berechnet 2 hoch (Zahl in Zelle 100).',
                info: 'JMP kopf springt zurück: eine Schleife. JLE ende ist die Abbruchbedingung. Am Ende steht in Zelle 100 eine 0.'
            }
        ]
    },
    {
        id: 'laufzeit', emoji: '⏱️', titel: 'Groß-O-Land', thema: 'Laufzeit · 3.1–3.4', standard: true,
        fragen: [
            {
                f: 'Binäre Suche in einer sortierten Liste mit 1024 Kontakten: Wie oft muss man halbieren, bis nur noch ein Kontakt übrig ist?',
                a: '10-mal, denn log₂ 1024 = 10',
                info: 'Die lineare Suche braucht im Worst Case 1024 Vergleiche.'
            },
            {
                f: 'Verdopplungstest: Du verdoppelst n, und die Laufzeit vervierfacht sich. Welche Klasse?',
                a: 'O(n²), quadratisch',
                info: '(2n)² = 4n². Beispiel: Bubblesort.'
            },
            {
                f: 'Sortiere nach Wachstum, das langsamste zuerst:<br><span class="nq-mono">O(n²) · O(log n) · O(2ⁿ) · O(n) · O(n log n) · O(1)</span>',
                a: '<span class="nq-mono">O(1) &lt; O(log n) &lt; O(n) &lt; O(n log n) &lt; O(n²) &lt; O(2ⁿ)</span>'
            },
            {
                f: 'Sortieren durch Einfügen gegen Sortieren durch Auswählen: Wer ist bei schon sortierten Daten im Vorteil, und in welcher Klasse liegt er dann?',
                a: 'Einfügen: Best Case O(n). Auswählen braucht immer n(n − 1)/2 Vergleiche, also O(n²).',
                info: 'Ohne weitere Angabe meint „die Laufzeit“ den Worst Case. Der ist bei beiden O(n²).'
            },
            {
                f: 'Türme von Hanoi, die Legende: 64 Scheiben, ein Zug pro Sekunde. Wie viele Züge sind nötig (Formel genügt)? Und reicht dafür das bisherige Alter des Universums (13,8 Mrd. Jahre)?',
                a: '2⁶⁴ − 1 ≈ 1,8 · 10¹⁹ Züge. Das dauert rund 585 Mrd. Jahre, reicht also bei Weitem nicht.',
                info: 'Z(n) = 2 · Z(n − 1) + 1 ergibt 2ⁿ − 1, also O(2ⁿ). Nerd-Fakt: Das ist ziemlich genau 42-mal das Alter des Universums.'
            }
        ]
    },
    {
        id: 'grenzen', emoji: '⛔', titel: 'Geht nicht!', thema: 'Grenzen · 3.5–3.8', standard: true,
        fragen: [
            {
                f: 'Was bedeutet „Brute Force“?',
                a: 'Alle möglichen Lösungen systematisch durchprobieren, bis eine passt.',
                info: 'Findet immer eine Lösung, wenn es eine gibt, aber mit exponentiellem Aufwand O(kᴸ).'
            },
            {
                f: 'Zahlenschloss mit 4 Ziffern (0–9): Wie viele Versuche braucht man höchstens? Und wie viele, wenn das Schloss nach jeder Stelle verrät, ob sie stimmt?',
                a: '10 000 (= 10⁴). Beim geschwätzigen Schloss nur 40 (= 4 · 10).',
                info: 'Teilwissen macht aus kᴸ nur k · L: Aus exponentiell wird linear.'
            },
            {
                f: 'RSA beruht auf einer Einwegfunktion. Was ist leicht, was ist schwer? Und welcher Algorithmus würde RSA mit einem großen Quantencomputer knacken?',
                a: 'Zwei große Primzahlen zu multiplizieren ist leicht, das Produkt wieder zu zerlegen ist schwer. Knacken würde es der Shor-Algorithmus.',
                info: 'Dass Zerlegen klassisch schwer ist, ist nur eine Vermutung, nicht bewiesen.'
            },
            {
                f: 'Sudoku: Eine Lösung finden ist schwer, eine vorgeschlagene Lösung prüfen geht schnell. Zu welcher Klasse gehört Sudoku? Und wie lautet die Millionen-Dollar-Frage?',
                a: 'NP (sogar NP-vollständig). Die Frage: P = NP? Ist alles, was man schnell prüfen kann, auch schnell lösbar?',
                info: 'Das Clay Mathematics Institute zahlt seit 2000 eine Million Dollar für einen Beweis. Fast alle vermuten: nein.'
            },
            {
                f: 'Zeige in drei Sätzen: Es gibt kein Programm H, das für jedes Programm und jede Eingabe entscheidet, ob es anhält. (Stichwort: Trotz)',
                a: 'Trotz(x) fragt H(x, x). Sagt H „hält“, läuft Trotz endlos; sagt H „hält nicht“, hält Trotz sofort an. Bei Trotz(Trotz) irrt H in beiden Fällen: Widerspruch, also gibt es H nicht.',
                info: 'Alan Turing, 1936. Es liegt nicht an zu wenig Rechenzeit: Auch ein unendlich schneller Rechner könnte es nicht.'
            }
        ]
    },
    {
        id: 'rueckblick', emoji: '🔁', titel: 'Throwback', thema: 'Klasse 10 bis 12',
        fragen: [
            {
                f: 'Klasse oder Objekt? Erkläre den Unterschied an einem Beispiel.',
                a: 'Die Klasse ist der Bauplan (z. B. Auto mit den Attributen farbe und ps), ein Objekt ist ein konkretes Exemplar mit eigenen Attributwerten (meinAuto: rot, 90 PS).'
            },
            {
                f: 'Datenbanken: Was ist ein Fremdschlüssel?',
                a: 'Ein Attribut, das auf den Primärschlüssel einer anderen Tabelle verweist und so die Tabellen verknüpft (z. B. für einen JOIN).'
            },
            {
                f: 'Dijkstra-Algorithmus: Welcher Knoten wird als Nächster „fertig“?',
                a: 'Der noch nicht fertige Knoten mit der kleinsten vorläufigen Entfernung vom Start.',
                info: 'Dijkstra findet kürzeste Wege in Graphen mit nicht-negativen Kantengewichten (Klasse 11).'
            },
            {
                f: 'In einen leeren binären Suchbaum werden nacheinander 50, 30, 80, 10, 40 eingefügt. Gib die Inorder-Reihenfolge an. Was fällt auf?',
                a: '10, 30, 40, 50, 80. Inorder liefert einen Suchbaum immer sortiert.',
                info: 'Preorder wäre 50, 30, 10, 40, 80.'
            },
            {
                f: 'Sepp und Max kassieren gleichzeitig je 10 € ein: Jeder liest den Kassenstand, rechnet + 10 und schreibt zurück. Wie können am Ende nur 10 € statt 20 € dazukommen, und was hilft?',
                a: 'Beide lesen den alten Stand, bevor einer schreibt, und der Zweite überschreibt das Ergebnis des Ersten (Race Condition). Abhilfe: den kritischen Abschnitt schützen, z. B. mit einem Monitor (<code>synchronized</code>).'
            }
        ]
    },
    {
        id: 'nerd', emoji: '🤓', titel: 'Nerd-Wissen', thema: 'Geschichte und Kultur',
        fragen: [
            {
                f: '<q>Es gibt 10 Arten von Menschen: die, die Binär verstehen, und die, die es nicht tun.</q> Wie viele Arten sind das?',
                a: 'Zwei, denn 10 im Binärsystem ist 2.'
            },
            {
                f: 'Warum heißt ein Programmfehler „Bug“? Ein berühmtes Fundstück von 1947 hat damit zu tun.',
                a: 'Im Rechner Harvard Mark II steckte eine Motte (engl. <i>bug</i>) in einem Relais. Das Team um Grace Hopper klebte sie ins Logbuch: „First actual case of bug being found.“',
                info: 'Das Wort „bug“ für Technikfehler war schon älter, daher der Witz „first actual case“.'
            },
            {
                f: 'Was besagt das Mooresche Gesetz?',
                a: 'Die Zahl der Transistoren auf einem Chip verdoppelt sich etwa alle zwei Jahre.',
                info: 'Gordon Moore, Mitgründer von Intel, 1965 (damals: jedes Jahr; 1975 korrigiert auf zwei Jahre).'
            },
            {
                f: 'Nach wem ist der „Nobelpreis der Informatik“ benannt? Und welche Verschlüsselungsmaschine half diese Person im Zweiten Weltkrieg zu knacken?',
                a: 'Alan Turing (Turing Award), die Enigma.',
                info: 'Turing bewies 1936 auch, dass das Halteproblem nicht entscheidbar ist.'
            },
            {
                f: 'Am 19. Januar 2038 um 03:14:08 Uhr UTC droht vielen alten Systemen ein Fehler. Warum gerade dann?',
                a: 'Sie zählen die Zeit in Sekunden seit dem 1. 1. 1970, gespeichert als 32-Bit-Zahl mit Vorzeichen. Der größte Wert ist 2³¹ − 1 = 2 147 483 647, danach läuft die Zahl über ins Negative (zurück ins Jahr 1901).',
                info: 'Genau diesen Fall meldet das Überlauf-Flag O der Registermaschine. Abhilfe: 64-Bit-Zeitstempel.'
            }
        ]
    }
];

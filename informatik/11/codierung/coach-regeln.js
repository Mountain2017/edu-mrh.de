/* Regeln des IDE-Coachs für Informatik 11, Codierung (Station 4.3, Zaubertrick). Aufbau: Kopf von ../../coach/ide-coach.js */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {}, T = 'Tabelle.java';
    const ze = c => c.rumpf(T, 'roteInZeile'), sp = c => c.rumpf(T, 'roteInSpalte'), ort = (c, re) => ({ datei: T, zeile: c.zeile(T, re) });
    const zaehler = r => /\w+\s*\+\+|\+\+\s*\w+|(\w+)\s*=\s*\1\s*\+\s*1|\w+\s*\+=\s*1/.test(r);
    const beispiel = { code: '// Beispiel: Wie viele Lampen brennen im Stockwerk 3?\nint anzahl = 0;\nfor (int zimmer = 0; zimmer < 8; zimmer++) {\n   if (lampen[3][zimmer].an) {\n      anzahl++;\n   }\n}\nreturn anzahl;' };
    const merk = (c, name, jetzt) => { if (jetzt) c.gelaufen[name] = true; return !!c.gelaufen[name]; };
    R['i11-43-zaubertrick'] = {
        titel: 'Projekt Zaubertrick', testdatei: 'TabelleTest.java', abschluss: 'Dein Computer kann jetzt zaubern: Er findet jedes einzelne umgedrehte Feld.',
        schritte: [
            { nr: 's', kurz: 'Spielen', titel: 'Den Trick selbst ausprobieren', ziel: 'Starte, färbe Felder, klicke auf „Los“ und setze die Prüfbits von Hand.', ziel2: '„Los“ gedrückt', erledigt: c => merk(c, 'los', c.lauf && !c.lauf.testlauf && /Färbe die Prüfbits/.test(c.lauf.output || '')),
                hilfen: ['Klicke im Grafikfenster auf ein paar Felder, dann auf „Los“. In der Ausgabe steht, was mit den Prüfbits zu tun ist.'] },
            { nr: '1', titel: 'Rote Felder einer Zeile zählen', ziel: 'roteInZeile(zeile): alle 6 Felder, das Prüfbit zählt mit.',
                code: [{ t: 'eine Schleife', ok: c => /\b(for|while)\s*\(/.test(ze(c)) }, { t: 'das Feld in dieser Zeile wird angesehen', ok: c => /felder\s*\[\s*zeile\s*\]\s*\[/.test(ze(c)) }, { t: 'gezählt wird nur, wenn es rot ist', ok: c => /\.\s*rot\b/.test(ze(c)) && zaehler(ze(c)) }],
                tests: [['zeileZaehlen', 'Zwei rote Felder in Zeile 2', () => ['Lies die Meldung: Was hat deine Methode geliefert? Beginnt der Zähler bei 0, und gibst du ihn am Ende zurück?']], ['zeileMitPruefbit', 'Das Prüfbit rechts zählt mit', () => ['Es sind 6 Felder, mit den Nummern 0 bis 5. Hört deine Schleife zu früh auf?']]],
                hilfen: ['Ein Zähler, eine Schleife über die Spalten, ein if: Das Muster kennst du aus „Suchen in Arrays“ (Klasse 10).', 'Die Zeile ist fest (der Parameter), die Spalte läuft von 0 bis 5. felder[zeile][spalte] ist ein Rechteck, und .rot sagt, ob es rot ist.', beispiel] },
            { nr: '2', titel: 'Rote Felder einer Spalte zählen', ziel: 'roteInSpalte(spalte): jetzt läuft die Zeile.',
                code: [{ t: 'eine Schleife', ok: c => /\b(for|while)\s*\(/.test(sp(c)) }, { t: 'das Feld in dieser Spalte wird angesehen', ok: c => /felder\s*\[[^\]]+\]\s*\[\s*spalte\s*\]/.test(sp(c)) }, { t: 'gezählt wird nur, wenn es rot ist', ok: c => /\.\s*rot\b/.test(sp(c)) && zaehler(sp(c)) }],
                tests: [['spalteZaehlen', 'Drei rote Felder in Spalte 3', () => ['Welcher der beiden Indizes bleibt diesmal fest, und welcher läuft?']], ['spalteMitPruefbit', 'Das Prüfbit unten zählt mit', () => ['Auch hier sind es 6 Felder: die Zeilen 0 bis 5.']], ['computerFindetDasFeld', 'Der Computer findet das umgedrehte Feld', () => ['fehlerSuchen() ist fertig und benutzt deine beiden Methoden. Stimmen sie, klappt auch das.']]],
                hilfen: ['Fast dasselbe wie TODO 1. Diesmal ist die Spalte fest, und die Schleife geht die Zeilen durch.', beispiel] }
        ],
        muster: [
            { wenn: c => /\.\s*rot\s*=(?!=)/.test(ze(c) + sp(c)) && ort(c, /\.\s*rot\s*=(?!=)/), titel: 'Ein = färbt um, statt zu fragen', hilfen: ['Mit einem einzelnen = setzt du rot auf einen neuen Wert. rot ist schon ein Wahrheitswert: if (f.rot) genügt.'] },
            { schritt: '1', wenn: c => /felder\s*\[\s*(?!zeile\b)\w+\s*\]\s*\[\s*zeile\s*\]/.test(ze(c)), titel: 'Zeile und Spalte vertauscht', hilfen: ['Verabredet ist felder[zeile][spalte]: erst die Zeile, dann die Spalte.'] },
            { schritt: '2', wenn: c => /felder\s*\[\s*spalte\s*\]\s*\[/.test(sp(c)), titel: 'Zeile und Spalte vertauscht', hilfen: ['Verabredet ist felder[zeile][spalte]: erst die Zeile, dann die Spalte.'] },
            { wenn: c => /<\s*5\s*;/.test(ze(c) + sp(c)) && ort(c, /<\s*5\s*;\s*\w+\s*\+\+\s*\)\s*\{\s*if/), titel: 'Ohne Prüfbit?', hilfen: ['Mit < 5 endet die Schleife bei Feld 4. Das Prüfbit hat die Nummer 5.'] },
            { schritt: '1', wenn: c => /return[^;]*;\s*\}\s*\}\s*$/.test(ze(c).trim()) && /for/.test(ze(c)), titel: 'return steckt in der Schleife', hilfen: ['return beendet die Methode sofort. Zähle erst alle Felder, gib das Ergebnis danach zurück.'] }
        ],
        absturz: [{ muster: /von null/, text: () => ['Vor dem Klick auf „Los“ gibt es die Prüfbits noch nicht: Dort steht null. Klicke zuerst auf „Los“.'] }]
    };
})();

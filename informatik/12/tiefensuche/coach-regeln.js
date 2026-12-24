/*
 * Regeln des IDE-Coachs für Informatik 12, Tiefensuche (Station 2.5, Finale). Aufbau: Kopf von ../../coach/ide-coach.js
 * Das Lösungswort steht hier nur als Zeichencodes: Es darf auf der Seite nirgends im Klartext vorkommen.
 */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {}, G = 'Graph.java', WORT = String.fromCharCode(84, 65, 71, 69, 83, 76, 73, 67, 72, 84);
    const t = c => c.rumpf(G, 'tiefensucheRekursiv'), ort = (c, re) => ({ datei: G, zeile: c.zeile(G, re) });
    const weg = c => { const m = c.lauf && !c.lauf.testlauf && /Buchstaben auf dem Weg: ([A-Z]*)/.exec(c.lauf.output || ''); return m ? m[1] : null; };
    // Rumpf der Schleife über die Höhlen
    function schleife(c) {
        const r = t(c), m = /\b(?:for|while)\s*\((?:[^()]|\([^()]*\))*\)\s*\{/.exec(r);
        if (!m) return '';
        let n = 1, j = m.index + m[0].length; const a = j;
        for (; j < r.length && n; j++) { if (r[j] === '{') n++; else if (r[j] === '}') n--; }
        return r.slice(a, j - 1);
    }
    R['i12-25-tiefensuche'] = {
        titel: 'Finale: Der Ausgang', testdatei: 'TiefensucheTest.java', stapelGrenze: 2000,
        ueberlauf: () => ['Die Suche läuft im Kreis, wie Echo in Raum 3. Markierst du die Höhle als besucht, bevor du weitergehst?', 'Und prüfst du vor dem Weitergehen, ob die nächste Höhle noch unbesucht ist?'],
        abschluss: 'Du bist draußen! Gib das Lösungswort im Escape Room ein.',
        nachLauf: (c, lauf) => { if (!lauf.testlauf && weg(c) === WORT && /Ausgang gefunden!/.test(lauf.output)) c.gelaufen.frei = true; },
        schritte: [
            { nr: '1', titel: '① Höhle als besucht markieren', code: [{ t: 'besucht[aktuellerKnoten] wird true', ok: c => /besucht\s*\[\s*aktuellerKnoten\s*\]\s*=\s*true/.test(t(c)) }], tests: [['markiertDieHoehle', 'Nur die betretene Höhle wird markiert', () => ['Welcher Platz im Feld besucht gehört zu der Höhle, in der du gerade stehst?']]],
                hilfen: ['besucht ist das Gedächtnis der Suche: ein Feld mit einem Wahrheitswert je Höhle.', 'Es ist die erste Zeile der Methode. Warum so früh? Denk an Raum 3.'] },
            { nr: '2', titel: '② Ziel erreicht?', code: [{ t: 'aktuelle Höhle und Ziel werden verglichen', ok: c => /aktuellerKnoten\s*==\s*zielKnoten|zielKnoten\s*==\s*aktuellerKnoten/.test(t(c)) }, { t: 'dann kommt true zurück', ok: c => /return\s+true/.test(t(c)) }], tests: [['amZielTrue', 'Wer schon am Ziel steht: true', () => ['Vergleichst du die beiden Nummern mit ==, und steht im Rumpf return true?']], ['ohneGangFalse', 'Ohne Gang: false', () => ['Gibst du true zurück, obwohl das Ziel gar nicht erreicht ist?']]],
                hilfen: ['Das ist die Abbruchbedingung der Rekursion: Hier muss niemand mehr weitersuchen.'] },
            { nr: '3', titel: '③ ④ ⑤ Nachbarn durchsuchen', code: [{ t: '③ alle Höhlen werden durchgegangen', ok: c => /\b(for|while)\s*\(/.test(t(c)) }, { t: '④ gibt es einen Gang, und ist die Höhle noch unbesucht?', ok: c => /adja\s*\[\s*aktuellerKnoten\s*\]\s*\[\s*i\s*\]/.test(t(c)) && /!\s*besucht\s*\[\s*i\s*\]|besucht\s*\[\s*i\s*\]\s*==\s*false/.test(t(c)) }, { t: '⑤ dort wird weitergesucht', ok: c => /tiefensucheRekursiv\s*\(\s*i\s*,/.test(t(c)) }],
                tests: [['durchMehrereHoehlen', 'Durch drei Gänge zum Ziel', () => ['Eine Höhle weiter findet jemand das Ziel und meldet true. Gibst du diese Nachricht an die Höhle davor weiter?']], ['zurueckAusDerSackgasse', 'Nach einer Sackgasse geht es weiter', c => /return\s+false/.test(schleife(c)) || /return\s+tiefensucheRekursiv/.test(schleife(c)) ? ['Eine Sackgasse heißt nur: zurück und den nächsten Nachbarn probieren. Du beendest die Methode aber schon nach dem ersten.'] : ['Nach einer Sackgasse muss die Schleife mit der nächsten Höhle weitermachen.']], ['imKreisNichtEndlos', 'Drei Höhlen im Kreis', () => ['Prüfst du vor dem Weitergehen, ob die Höhle schon besucht ist?']]],
                hilfen: ['Vergleiche mit dem Code-Schloss in Raum 5: Die Schritte tragen dieselben Nummern.', '⑤ hat zwei Teile: weitersuchen und die Antwort auswerten. Nur wenn sie true ist, bist du fertig.', { code: '// Beispiel: Kennt jemand aus der Runde den Weg?\nfor (int i = 0; i < freunde.length; i++) {\n   if (freunde[i].kennstDuDenWeg()) {\n      return true;\n   }\n}\nreturn false;' }] },
            { nr: 'f', kurz: 'Finale', titel: 'Programm starten', ziel: 'Findet deine Suche den Ausgang?', ziel2: '„Ausgang gefunden!“ mit dem richtigen Weg', erledigt: c => !!c.gelaufen.frei, hilfen: ['Die Buchstaben an den Wänden ergeben auf dem Weg ein Wort.'] }
        ],
        muster: [
            { schritt: '3', wenn: c => /return\s+false/.test(schleife(c)) && ort(c, /return\s+false/), titel: 'return false in der Schleife', hilfen: ['Damit gibt die Suche schon nach dem ersten Nachbarn auf. Aufgeben darf sie erst, wenn alle durchprobiert sind (⑥).'] },
            { schritt: '3', wenn: c => /return\s+tiefensucheRekursiv\s*\(/.test(schleife(c)) && ort(c, /return\s+tiefensucheRekursiv/), titel: 'Zu schnell zurück', hilfen: ['So wird auch ein false sofort weitergegeben, und die übrigen Nachbarn kommen nie dran. Zurück geht es nur, wenn die Antwort true ist.'] },
            { schritt: '3', wenn: c => /^\s*tiefensucheRekursiv\s*\(/m.test(schleife(c)) && ort(c, /(?:^|\n)\s*tiefensucheRekursiv\s*\(\s*i/), titel: 'Die Antwort verhallt', hilfen: ['Du suchst dort weiter, hörst dir die Antwort aber nicht an. Alle Höhlen werden besucht, und trotzdem heißt es „Kein Weg“.'] },
            { schritt: 'f', wenn: c => weg(c) !== null && weg(c).length <= 1, titel: 'Nur die Starthöhle', hilfen: ['Die Suche geht noch nicht weiter. Fehlt die Schleife über alle Höhlen (③ bis ⑤)?'] },
            { schritt: 'f', wenn: c => weg(c) === WORT && !/Ausgang gefunden!/.test(c.lauf.output), titel: 'Richtiger Weg, aber „Kein Weg zum Ausgang“', hilfen: ['Alle Höhlen stimmen, doch die Methode meldet false. Gibst du true weiter, wenn der rekursive Aufruf das Ziel gefunden hat (⑤)?'] },
            { schritt: 'f', wenn: c => { const w = weg(c); return w && w.length > 1 && w !== WORT; }, titel: 'Ein anderer Weg', hilfen: c => WORT.indexOf(weg(c)) === 0 ? ['Die Suche hört zu früh auf. Eine Sackgasse heißt nur: zurück und den nächsten Nachbarn probieren.'] : ['Prüfe ④: Weiter geht es nur, wenn es einen Gang gibt und die Höhle noch unbesucht ist. Und ruft ⑤ die Suche mit der neuen Höhle auf?'] }
        ]
    };
})();

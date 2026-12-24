/*
 * Regeln des IDE-Coachs (Fassung 2) für die Sonderseite „Ein Spiel programmieren“ (Informatik 10).
 * Aufbau der Regeln: Kopf von ../../coach/ide-coach.js. Drei Spiele, gleiche Schritte: Regeln je Spiel aus regeln(g).
 * Schrittnummern wie im Skript „Programming a Game“ (1, 2.1 … 2.5, 3.1 … 3.5, Boni B1 …).
 * Codebeispiele in den Hilfen immer aus einem anderen Zusammenhang, nie die Lösung der Aufgabe.
 */
(function () {
    'use strict';
    const R = window.COACH_REGELN = window.COACH_REGELN || {};
    const H = 'Hauptprogramm.java', SP = 'Spieler.java', BI = 'Bilder.java';

    const SPIELE = {
        'j10-spiel-apfel': { titel: 'Apfelernte', fall: 'Apfel', var: 'a1', pixel: true, spielerBild: 'Bilder.korb()', fallBild: 'Bilder.apfel()', bilder: ['korb', 'apfel', 'goldapfel', 'wurmapfel'], der: 'der Apfel', Der: 'Der Apfel', den: 'den Apfel', er: 'er', farbe: 'Color.lightblue' },
        'j10-spiel-weihnachten': { titel: 'Geschenkeregen', fall: 'Geschenk', var: 'g1', pixel: true, spielerBild: 'Bilder.schlitten()', fallBild: 'Bilder.geschenk()', bilder: ['schlitten', 'geschenk', 'stern', 'kohle'], der: 'das Geschenk', Der: 'Das Geschenk', den: 'das Geschenk', er: 'es', farbe: 'Color.midnightblue' },
        'j10-spiel-weltraum': { titel: 'Kristalljagd', fall: 'Kristall', var: 'k1', pixel: false, spielerBild: 'SpriteLibrary.Space_Shooter_2, 4', fallBild: 'SpriteLibrary.Plattforms, 150', bilder: ['ufo'], der: 'der Kristall', Der: 'Der Kristall', den: 'den Kristall', er: 'er', farbe: 'Color.black' }
    };

    // ---------- Helfer ----------
    const anzahl = (text, re) => (text.match(re) || []).length;
    const merk = (c, name, jetzt) => { if (jetzt) c.gelaufen[name] = true; return !!c.gelaufen[name]; };
    const ort = (c, datei, re) => ({ datei, zeile: c.zeile(datei, re) });
    // Attribute einer Klasse: alles auf der obersten Ebene, Methodenrümpfe ausgeblendet
    function attribute(code) {
        let t = 0, aussen = '';
        for (const z of code) { if (z === '{') { t++; aussen += t === 1 ? z : ';'; } else if (z === '}') { t--; } else if (t <= 1 || z === '\n') aussen += z; }
        const liste = [], re = /(?:^|[;{\n])\s*(public\s+|private\s+|protected\s+)?(static\s+)?(final\s+)?(\w+(?:\s*\[\s*\])*)\s+(\w+)\s*(=[^;]*)?;/g;
        let m;
        while ((m = re.exec(aussen))) { re.lastIndex--; if (!/^(return|new|package|import)$/.test(m[4])) liste.push({ typ: m[4].replace(/\s/g, ''), name: m[5], wert: (m[6] || '').slice(1).trim() }); }
        return liste;
    }
    // Rumpf des if-Blocks, dessen Bedingung zu re passt (erster Treffer), sonst ''
    function ifRumpf(code, re) {
        const m = new RegExp('\\bif\\s*\\(\\s*' + re + '[^{]*\\{').exec(code);
        if (!m) { const k = new RegExp('\\bif\\s*\\(\\s*' + re + '[^;{]*\\)\\s*([^;{]*;)').exec(code); return k ? k[1] : ''; }
        let t = 1, j = m.index + m[0].length;
        const a = j;
        for (; j < code.length && t; j++) { if (code[j] === '{') t++; else if (code[j] === '}') t--; }
        return code.slice(a, j - 1);
    }
    const erhoeht = (rumpf, n) => new RegExp('\\b' + n + '\\s*(\\+\\+|\\+=|=\\s*' + n + '\\s*\\+)|\\+\\+\\s*' + n + '\\b').test(rumpf);
    const verringert = (rumpf, n) => new RegExp('\\b' + n + '\\s*(--|-=|=\\s*' + n + '\\s*-)|--\\s*' + n + '\\b').test(rumpf);
    const zeileVon = (c, datei, nr) => (c.datei(datei).split('\n')[nr - 1] || '');

    function regeln(g) {
        const F = g.fall + '.java', K = g.fall;
        const klasseSp = c => /\bclass\s+Spieler\s+extends\s+Sprite\b/.test(c.code(SP));
        const klasseFa = c => new RegExp('\\bclass\\s+' + K + '\\s+extends\\s+Sprite\\b').test(c.code(F));
        const konstr = (c, datei, name) => { const r = c.rumpf(datei, name); return /^\s*super\s*\(/.test(r) ? r : ''; };
        const bildIn = r => /super\s*\(\s*Bilder\s*\.\s*\w+\s*\(\s*\)\s*\)/.test(r) || /super\s*\([^;]*SpriteLibrary\s*\.\s*\w+/.test(r);
        const actSp = c => c.rumpf(SP, 'act'), actFa = c => c.rumpf(F, 'act');
        const fallAttr = c => attribute(c.code(F));
        const zahlAttr = (c, pruef) => fallAttr(c).filter(a => /^(int|double|long|float)$/.test(a.typ)).find(a => pruef(a.name));
        const gefangenRumpf = c => ifRumpf(actFa(c), 'collidesWith'), draussenRumpf = c => ifRumpf(actFa(c), 'isOutsideView');
        const fertig34 = c => klasseFa(c) && /\bmove\s*\(/.test(actFa(c)) && /collidesWith/.test(actFa(c)) && /isOutsideView\s*\(/.test(actFa(c));

        const schritte = [
            { nr: '1', kurz: '1 Welt', titel: 'Eine Welt erzeugen', ziel: 'Im Hauptprogramm: ein World-Objekt und eine Hintergrundfarbe.',
                code: [{ t: 'new World() im Hauptprogramm', ok: c => /\bnew\s+World\s*\(/.test(c.code(H)) }, { t: 'eine Hintergrundfarbe', ok: c => /\.\s*setBackgroundColor\s*\(/.test(c.code(H)) }],
                hilfen: ['Ein Objekt entsteht mit new. Links vom = steht der Datentyp und ein Name für die Variable.', 'Die Hintergrundfarbe setzt du über die Variable: Name der Welt, Punkt, setBackgroundColor(…). Tippe Color. und wähle eine Farbe aus den Vorschlägen.', { code: '// Beispiel aus einem anderen Projekt\nTurtle t = new Turtle();\nt.setBorderColor(Color.red);' }] },
            { nr: '2.1', kurz: '2.1 Klasse', titel: 'Die Klasse Spieler erbt von Sprite', ziel: 'In Spieler.java: class Spieler extends Sprite { … }',
                code: [{ t: 'class Spieler extends Sprite', ok: klasseSp }],
                hilfen: ['Die Klasse heißt genau Spieler, mit großem S. Hinter dem Namen steht extends und die Oberklasse.', 'Hinter den Kopf kommt eine öffnende geschweifte Klammer {, ganz am Ende der Datei die schließende }. Die TODOs 2.2 bis 2.5 stehen dazwischen.', { code: 'class Hund extends Tier {\n\n}' }] },
            { nr: '2.2', kurz: '2.2 Konstruktor', titel: 'Konstruktor mit super(…)', ziel: g.pixel ? 'Bild ' + g.spielerBild + ', danach moveTo(400, 530).' : 'super(400, 530, ' + g.spielerBild + ')',
                code: [{ t: 'Konstruktor Spieler()', ok: c => klasseSp(c) && /(?:^|[;{}\n])\s*(?:public\s+)?Spieler\s*\(\s*\)\s*\{/.test(c.code(SP)) }, { t: 'als Erstes super(…)', ok: c => !!konstr(c, SP, 'Spieler') }, { t: 'mit einem Bild (Bilder.… oder SpriteLibrary.…)', ok: c => bildIn(konstr(c, SP, 'Spieler')) },
                    { t: 'an seinem Platz unten (moveTo oder x, y in super)', ok: c => { const r = konstr(c, SP, 'Spieler'); return /moveTo\s*\(/.test(r) || /super\s*\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*SpriteLibrary/.test(r); } }],
                tests: [['spielerIstEinSprite', 'Der Spieler ist ein Sprite mit Bild'], ['spielerStehtUnten', 'Er steht unten in der Mitte', c => /moveTo\s*\(\s*200\s*,\s*200|super\s*\(\s*200\s*,\s*200/.test(c.code(SP)) ? ['200, 200 war im Skript nur zum Ausprobieren. Für das Spiel steht der Spieler unten in der Mitte: x = 400, y = 530.'] : !/moveTo|super\s*\(\s*[\d.]+\s*,/.test(c.rumpf(SP, 'Spieler')) ? ['Ein Sprite aus einem eigenen Bild entsteht links oben in der Ecke. Stelle es mit moveTo(…) an seinen Platz.'] : ['Lies die Meldung des Tests: Wo steht der Spieler gerade? Die y-Achse zeigt nach unten, unten ist also ein großes y (die Welt ist 600 hoch).']]],
                hilfen: ['Ein Konstruktor heißt wie die Klasse und hat keinen Rückgabetyp, auch kein void.', 'Die erste Zeile im Konstruktor ruft mit super(…) den Konstruktor von Sprite auf. Bei einem eigenen Bild steht in den Klammern nur das Bild, die Position kommt danach mit moveTo.', { code: '// Beispiel: ein Hund mit eigenem Bild\nHund() {\n   super(Bilder.hund());\n   moveTo(100, 300);\n}\n\n// Beispiel: eine Katze aus der Bibliothek\nKatze() {\n   super(100, 300, SpriteLibrary.Characters_1, 2);\n}' }] },
            { nr: '2.3', kurz: '2.3 Testen', titel: 'Einen Spieler erzeugen', ziel: 'Im Hauptprogramm bei TODO 2.3: Spieler s1 = new Spieler(); und starten.',
                code: [{ t: 'new Spieler() im Hauptprogramm', ok: c => /\bnew\s+Spieler\s*\(\s*\)/.test(c.code(H)) }, { t: 'nach der Welt', ok: c => { const k = rein(c.code(H)); return k.search(/new\s+World/) >= 0 && k.search(/new\s+World/) < k.search(/new\s+Spieler/); } }],
                hilfen: ['Genauso wie die Welt: Datentyp, Name, =, new, Klassenname, runde Klammern, Semikolon.', 'Die Welt muss zuerst da sein, deshalb steht der Spieler darunter.'] },
            { nr: '2.4', kurz: '2.4 act()', titel: 'Tasten in act() abfragen', ziel: 'Taste a ruft bewegeNachLinks() auf, Taste d bewegeNachRechts().',
                code: [{ t: 'Methode act() in Spieler', ok: c => klasseSp(c) && !!c.kopf(SP, 'act') }, { t: 'isKeyDown(…) in act()', ok: c => /isKeyDown\s*\(/.test(actSp(c)) }, { t: 'act() ruft bewegeNachLinks() auf', ok: c => /bewegeNachLinks\s*\(\s*\)/.test(actSp(c)) }, { t: 'act() ruft bewegeNachRechts() auf', ok: c => /bewegeNachRechts\s*\(\s*\)/.test(actSp(c)) }],
                hilfen: ['act() wird 30-mal pro Sekunde aufgerufen. Darin fragst du mit if nach, ob eine Taste gerade gedrückt ist.', 'Zwei if hintereinander: eins für a, eins für d. Die Methoden selbst schreibst du in 2.5. Bis dahin meldet die IDE, dass es sie noch nicht gibt.', { code: '// Beispiel: ein Aufzug\npublic void act() {\n   if (isKeyDown("h")) {\n      fahreHoch();\n   }\n}' }] },
            { nr: '2.5', kurz: '2.5 Methoden', titel: 'bewegeNachLinks() und bewegeNachRechts()', ziel: 'Je eine Methode mit move(…), nur waagrecht.',
                code: [{ t: 'Methode bewegeNachLinks()', ok: c => !!c.kopf(SP, 'bewegeNachLinks') }, { t: 'Methode bewegeNachRechts()', ok: c => !!c.kopf(SP, 'bewegeNachRechts') }, { t: 'beide benutzen move(…)', ok: c => /move\s*\(/.test(c.rumpf(SP, 'bewegeNachLinks')) && /move\s*\(/.test(c.rumpf(SP, 'bewegeNachRechts')) }],
                tests: [['links', 'bewegeNachLinks() geht nach links', () => ['move(dx, dy): Ist dx negativ, geht es nach links.']], ['rechts', 'bewegeNachRechts() geht nach rechts', () => ['Für rechts muss dx positiv sein.']], ['hinUndZurueck', 'Einmal links, einmal rechts: wieder am selben Platz', () => ['Gehen beide Methoden gleich weit? Vergleiche die Zahlen in move(…).']]],
                hilfen: ['Die Methode für links steht auf der Seite. Für rechts änderst du nur, was nötig ist.', 'Methoden stehen in der Klasse, aber außerhalb von act(). Prüfe, dass act() vorher mit } geschlossen ist.'] },
            { nr: '2.5b', kurz: 'Spiegeln', titel: 'In Laufrichtung schauen', zusatz: true, ziel: 'Attribut boolean isMirrored, mirrorX() in beiden Methoden.',
                code: [{ t: 'Attribut boolean isMirrored', ok: c => attribute(c.code(SP)).some(a => a.typ === 'boolean' && a.name === 'isMirrored') }, { t: 'mirrorX() in bewegeNachLinks()', ok: c => /mirrorX\s*\(/.test(c.rumpf(SP, 'bewegeNachLinks')) }, { t: 'mirrorX() in bewegeNachRechts()', ok: c => /mirrorX\s*\(/.test(c.rumpf(SP, 'bewegeNachRechts')) }],
                hilfen: ['Nach links: Nur wenn noch nicht gespiegelt ist, spiegeln und es sich merken. Nach rechts genau umgekehrt.', 'Das Attribut merkt sich, wie der Spieler gerade schaut. Ohne es würde bei jedem Schritt neu gespiegelt, und das Bild würde flackern.'] },
            { nr: '3.1', kurz: '3.1 Klasse', titel: 'Die Klasse ' + K + ' erbt von Sprite', ziel: 'In ' + F + ': class ' + K + ' extends Sprite { … }',
                code: [{ t: 'class ' + K + ' extends Sprite', ok: klasseFa }],
                hilfen: ['Genau wie beim Spieler, nur mit anderem Namen. Groß- und Kleinschreibung beachten.'] },
            { nr: '3.2', kurz: '3.2 Konstruktor', titel: 'Oben an einer zufälligen Stelle starten', ziel: g.pixel ? 'super(' + g.fallBild + '), dann moveTo(Random.randint(50, 750), 0)' : 'super(Random.randint(50, 750), 0, ' + g.fallBild + ')',
                code: [{ t: 'Konstruktor ' + K + '() mit super(…)', ok: c => klasseFa(c) && !!konstr(c, F, K) }, { t: 'mit einem Bild', ok: c => bildIn(konstr(c, F, K)) }, { t: 'zufällige Stelle mit Random.randint(…)', ok: c => /Random\s*\.\s*randint\s*\(/.test(konstr(c, F, K)) }],
                tests: [['startetOben', K + ' startet oben', c => !/moveTo|super\s*\([^;]*,\s*0\s*,/.test(konstr(c, F, K)) ? ['Ohne moveTo bleibt ' + g.der + ' dort, wo das Bild entsteht: links oben in der Ecke. Stelle ' + (g.er === 'es' ? 'es' : 'ihn') + ' an den oberen Rand: y = 0.'] : ['Oben ist y = 0. Welche Zahl steht bei dir an der Stelle von y?']], ['startetZufaellig', 'Startstelle zufällig zwischen 50 und 750', c => /moveTo\s*\(\s*0\s*,\s*Random/.test(konstr(c, F, K)) ? ['x und y sind vertauscht: Zuerst kommt x (waagrecht), dann y.'] : ['Die Zufallszahl gehört an die Stelle von x. Random.randint(50, 750) liefert jedes Mal eine andere ganze Zahl zwischen 50 und 750.']]],
                hilfen: ['Wie beim Spieler: super(…) als Erstes. Nur die Position ist diesmal zufällig.', 'Random.randint(a, b) liefert eine zufällige ganze Zahl von a bis b. Du kannst den Aufruf direkt in die Klammern von moveTo(…) schreiben.'] },
            { nr: '3.3', kurz: '3.3 Erzeugen', titel: 'Ein ' + K + '-Objekt im Hauptprogramm', ziel: K + ' ' + g.var + ' = new ' + K + '();',
                code: [{ t: 'new ' + K + '() im Hauptprogramm', ok: c => new RegExp('\\bnew\\s+' + K + '\\s*\\(\\s*\\)').test(c.code(H)) }],
                hilfen: ['Genau wie beim Spieler, im Hauptprogramm bei TODO 3.3.'] },
            { nr: '3.4', kurz: '3.4 act()', titel: 'Fallen, gefangen werden, verschwinden', ziel: 'act(): move(0, …), dann zweimal if mit moveTo(Random.randint(50, 750), 0).',
                code: [{ t: 'Methode act() in ' + K, ok: c => klasseFa(c) && !!c.kopf(F, 'act') }, { t: 'fällt mit move(0, …)', ok: c => /move\s*\(\s*0\s*,/.test(actFa(c)) }, { t: 'if (collidesWithAnyShape())', ok: c => /if\s*\(\s*!?\s*collidesWith(AnyShape)?\s*\(/.test(actFa(c)) }, { t: 'if (isOutsideView())', ok: c => /if\s*\(\s*isOutsideView\s*\(/.test(actFa(c)) }, { t: 'beide Male wieder oben: moveTo(…, 0)', ok: c => /moveTo\s*\(/.test(gefangenRumpf(c)) && /moveTo\s*\(/.test(draussenRumpf(c)) }],
                tests: [['faellt', K + ' fällt bei jedem act() ein Stück', () => ['Die y-Achse zeigt nach unten. Nach unten fallen heißt: y wird größer, also move(0, positive Zahl).']], ['gefangen', 'Berührt: wieder oben', c => /!\s*collidesWith/.test(actFa(c)) ? ['Das ! dreht die Bedingung um. So geht es gerade dann nach oben, wenn nichts berührt wird.'] : ['Was passiert, wenn collidesWithAnyShape() wahr ist? In den geschweiften Klammern dahinter muss ' + g.der + ' nach oben: moveTo(…, 0).']], ['verpasst', 'Unten aus dem Bild: wieder oben', () => ['Fehlt der zweite Teil? if (isOutsideView()) { … } mit demselben moveTo wie beim Fangen.']]],
                hilfen: ['Drei Teile: zuerst bewegen, dann prüfen, ob etwas berührt wird, dann prüfen, ob ' + g.der + ' unten aus dem Bild ist.', 'Die Bedingungen sind Methoden von Sprite, die true oder false liefern. Hinter ihren Namen gehören runde Klammern.', { code: '// Beispiel: ein Ball, der zurück an den Start springt\npublic void act() {\n   move(5, 0);\n   if (isOutsideView()) {\n      moveTo(0, 300);\n   }\n}' }] },
            { nr: '3.5', kurz: '3.5 Spielen', titel: 'Testen!', ziel: 'Starte das fertige Spiel. Klicke ins Grafikfenster und fange ein paar.',
                ziel2: 'Spiel gestartet, nachdem 3.4 fertig war',
                erledigt: c => { if (fertig34(c) && c.gelaufen.ab34 === undefined) c.gelaufen.ab34 = c.gelaufen.starts; return merk(c, 'gespielt', fertig34(c) && c.gelaufen.ab34 !== undefined && c.gelaufen.starts > c.gelaufen.ab34); },
                hilfen: ['Starte mit ▶ und klicke einmal ins Grafikfenster, damit die Tasten ankommen.', 'Fällt ' + g.der + ' zu schnell oder zu langsam? Probiere andere Zahlen in move(0, …).'] },
            // ---------- Boni ----------
            { nr: 'B1', kurz: 'Punkte', titel: 'Punkte zählen', zusatz: true, ziel: 'Ein int-Attribut, das beim Fangen wächst, und eine Ausgabe.',
                code: [{ t: 'ein Zahl-Attribut, das beim Fangen wächst', ok: c => !!zahlAttr(c, n => erhoeht(gefangenRumpf(c), n)) }, { t: 'Ausgabe mit println oder Text', ok: c => { const a = zahlAttr(c, n => erhoeht(gefangenRumpf(c), n)); return !!a && new RegExp('(println|setText|new\\s+Text)\\s*\\([^;]*\\b' + a.name + '\\b').test(c.code(F)); } }],
                hilfen: ['Das Attribut steht oben in der Klasse ' + K + ', außerhalb von act(). Sonst fängt es bei jedem act() wieder bei 0 an.', 'Erhöht wird dort, wo gefangen wird: in den geschweiften Klammern hinter if (collidesWithAnyShape()).', { code: '// Beispiel: ein Zähler für Klicks\nint klicks = 0;\n\npublic void onMouseUp(double x, double y, int taste) {\n   klicks = klicks + 1;\n   println("Klicks: " + klicks);\n}' }] },
            { nr: 'B2', kurz: 'Leben', titel: 'Leben verlieren', zusatz: true, ziel: 'Ein Zahl-Attribut, das beim Verpassen kleiner wird; bei 0 ist Schluss.',
                code: [{ t: 'ein Zahl-Attribut, das beim Verpassen sinkt', ok: c => !!zahlAttr(c, n => verringert(draussenRumpf(c), n)) }, { t: 'bei 0: Spielende (GAME OVER)', ok: c => { const a = zahlAttr(c, n => verringert(draussenRumpf(c), n)); return !!a && new RegExp('\\b' + a.name + '\\s*(==|<=|<)\\s*[01]\\b').test(c.code(F)); } }],
                hilfen: ['Abgezogen wird dort, wo ' + g.der + ' unten aus dem Bild fällt: hinter if (isOutsideView()).', 'Für das Ende: ein weiteres if, das prüft, ob keine Leben mehr da sind. Darin ein Text-Objekt und z. B. stopActing().', { code: 'new Text(250, 280, 60, "GAME OVER");' }] },
            { nr: 'B3', kurz: 'Tempo', titel: 'Immer schneller', zusatz: true, ziel: 'move(0, tempo) mit einem Attribut, das beim Fangen wächst.',
                code: [{ t: 'move(0, …) mit einem Attribut statt einer festen Zahl', ok: c => fallAttr(c).some(a => new RegExp('move\\s*\\(\\s*0\\s*,\\s*' + a.name + '\\s*\\)').test(actFa(c))) }, { t: 'das Attribut wird größer', ok: c => fallAttr(c).some(a => new RegExp('move\\s*\\(\\s*0\\s*,\\s*' + a.name + '\\s*\\)').test(actFa(c)) && erhoeht(actFa(c), a.name)) }],
                hilfen: ['Ersetze die 10 in move(0, 10) durch den Namen eines Attributs. Startwert 10, dann wächst es beim Fangen, z. B. um 1.', 'Für sanftes Beschleunigen passt double besser als int: tempo = tempo + 0.5;'] },
            { nr: 'B4', kurz: 'Mehr', titel: 'Mehr Fallobjekte', zusatz: true, ziel: 'Ein zweites Objekt oder eine weitere Klasse, die von ' + K + ' oder Sprite erbt.',
                code: [{ t: 'zweites Objekt oder eigene Klasse', ok: c => anzahl(c.code(H), new RegExp('\\bnew\\s+' + K + '\\s*\\(', 'g')) >= 2 || Object.keys(dateienVon(c)).some(n => n !== SP && n !== F && new RegExp('\\bclass\\s+\\w+\\s+extends\\s+(Sprite|' + K + ')\\b').test(c.code(n))) }],
                hilfen: ['Ein zweites Objekt: noch eine Zeile mit new im Hauptprogramm. Damit es später ankommt, stelle es mit moveTo höher, z. B. auf y = -300.', 'Eine eigene Klasse: neue Datei (das Plus bei den Dateien), z. B. class Bonus extends ' + K + '. Sie erbt act() und fällt sofort mit.', 'Erbt sie von ' + K + ' und soll ein anderes Bild haben? Dann braucht ' + K + ' einen zweiten Konstruktor, der das Bild als Parameter bekommt.'] },
            { nr: 'B5', kurz: 'Eigenes Bild', titel: 'Ein eigenes Bild', zusatz: true, ziel: 'In der Sprite-Werkstatt malen, Code in Bilder.java einfügen und benutzen.',
                code: [{ t: 'neue Methode in Bilder.java', ok: c => (c.code(BI).match(/static\s+Bitmap\s+(\w+)\s*\(/g) || []).map(x => /Bitmap\s+(\w+)/.exec(x)[1]).some(n => !g.bilder.includes(n)) },
                    { t: 'im Spiel benutzt', ok: c => { const neu = (c.code(BI).match(/static\s+Bitmap\s+(\w+)\s*\(/g) || []).map(x => /Bitmap\s+(\w+)/.exec(x)[1]).filter(n => !g.bilder.includes(n)); return neu.some(n => Object.keys(dateienVon(c)).some(d => d !== BI && new RegExp('Bilder\\s*\\.\\s*' + n + '\\s*\\(').test(c.code(d)))); } }],
                hilfen: ['In der Werkstatt unter der IDE: malen oder ein Bild laden, Namen eingeben, „Java-Code kopieren“. In Bilder.java vor die letzte } einfügen.', 'Dann im Konstruktor einer Klasse: super(Bilder.deinName()); und darunter moveTo(…).'] }
        ];
        if (!g.pixel) schritte.splice(schritte.findIndex(s => s.nr === '2.5b'), 1);

        const muster = [
            { schritt: '2.1', wenn: c => /\bclass\s+Spieler\b/.test(c.code(H)) && ort(c, H, /\bclass\s+Spieler\b/), titel: 'Die Klasse steht im Hauptprogramm', hilfen: ['Jede Klasse bekommt ihre eigene Datei. Schneide sie aus und füge sie in Spieler.java ein.'] },
            { schritt: '2.1', wenn: c => /\bextends\s+sprite\b/.test(c.code(SP)) && ort(c, SP, /extends\s+sprite/), titel: 'sprite oder Sprite?', hilfen: ['Klassennamen beginnen mit einem Großbuchstaben: Sprite.'] },
            { wenn: c => { for (const [d, n] of [[SP, 'Spieler'], [F, K]]) if (new RegExp('\\bvoid\\s+' + n + '\\s*\\(').test(c.code(d))) return ort(c, d, new RegExp('\\bvoid\\s+' + n + '\\s*\\(')); return false; }, titel: 'Vor dem Konstruktor steht void', hilfen: ['Mit void ist es kein Konstruktor mehr, sondern eine gewöhnliche Methode, die zufällig so heißt wie die Klasse. Sie wird beim Erzeugen nie aufgerufen. Die IDE meldet das nur als Warnung. Streiche das void.'] },
            { wenn: c => { for (const d of [SP, F]) if (/\bvoid\s+(Act|akt|Akt)\s*\(/.test(c.code(d))) return ort(c, d, /\bvoid\s+(Act|akt|Akt)\s*\(/); return false; }, titel: 'act() klein und genau so geschrieben', hilfen: ['Nur eine Methode, die genau act heißt, ruft die IDE 30-mal pro Sekunde auf. Eine Methode Act oder akt ist eine ganz andere und wird nie aufgerufen.'] },
            { schritt: '2.2', wenn: c => g.pixel && /Bilder\s*\./.test(konstr(c, SP, 'Spieler')) && !/moveTo\s*\(/.test(c.rumpf(SP, 'Spieler')), titel: 'Der Spieler steht noch links oben', hilfen: ['Ein Sprite aus einem eigenen Bild entsteht links oben in der Ecke, dort wird das Bild gemalt. Stelle es mit moveTo(400, 530) an seinen Platz.'] },
            { wenn: c => { for (const d of [SP, F]) if (/Bilder\s*\./.test(c.rumpf(d, d.replace('.java', ''))) && /\bscale\s*\(/.test(c.code(d)) && /mirrorX\s*\(/.test(c.code(d))) return ort(c, d, /\bscale\s*\(/); return false; }, titel: 'scale(…) und mirrorX() vertragen sich hier nicht', hilfen: ['Bei eigenen Bildern verrutscht das Bild, wenn es skaliert und dann gespiegelt wird (eine Eigenheit der Online-IDE). Ändere die Größe lieber in Bilder.java: Die letzte Zahl der Methode ist die Pixelgröße.'] },
            { schritt: '2.4', wenn: c => /isKeyDown\s*\(\s*"[A-Z]"/.test(actSp(c)) && ort(c, SP, /isKeyDown\s*\(\s*"[A-Z]"/), titel: 'Großbuchstabe bei der Taste', hilfen: ['Mit "A" reagiert das Programm nur, wenn auch die Umschalttaste gedrückt ist. Nimm den Kleinbuchstaben.'] },
            { schritt: '2.4', wenn: c => /move\s*\(/.test(actSp(c)) && !/bewegeNach/.test(actSp(c)), titel: 'act() bewegt selbst', hilfen: ['Das funktioniert, aber im Skript bekommt jede Bewegung eine eigene Methode (2.5). act() ruft sie nur auf. So bleibt act() übersichtlich, und die Tests finden die Methoden.'] },
            { schritt: '2.5', wenn: c => c.kopf(SP, 'bewegeNachLinks') && /move\s*\(\s*0\s*,/.test(c.rumpf(SP, 'bewegeNachLinks')), titel: 'Nach oben oder unten?', hilfen: ['move(dx, dy): Die erste Zahl ist waagrecht, die zweite senkrecht. Hier soll sich nur die erste ändern.'] },
            { schritt: '3.2', wenn: c => /moveTo\s*\(\s*[^,;]+,\s*Random/.test(konstr(c, F, K)) && ort(c, F, /moveTo\s*\(/), titel: 'Zufall bei y?', hilfen: ['Die zweite Zahl in moveTo(x, y) ist die Höhe. ' + g.Der + ' soll immer oben starten (y = 0) und nur waagrecht zufällig sein.'] },
            { schritt: '3.4', wenn: c => /move\s*\(\s*0\s*,\s*-/.test(actFa(c)) && ort(c, F, /move\s*\(\s*0\s*,\s*-/), titel: 'Fällt nach oben', hilfen: ['Auf dem Bildschirm zeigt die y-Achse nach unten. Mit einer negativen Zahl steigt ' + g.der + ' nach oben.'] },
            { wenn: c => /\bnew\s+Text\s*\(/.test(Object.keys(dateienVon(c)).map(d => c.code(d)).join('\n')) && /collidesWithAnyShape\s*\(/.test(actFa(c)), titel: 'Stolperstein: Auch der Text wird „gefangen“', art: 'warnung',
                hilfen: ['collidesWithAnyShape() fragt nach irgendeinem Grafikobjekt, also auch nach dem Text mit dem Punktestand. Fällt ' + g.der + ' am Text vorbei, zählt das als Fang.', 'Abhilfe 1: Stelle den Text an eine Stelle, an der nichts vorbeifällt? Das klappt nur halb. Besser: ' + g.Der + ' kennt den Spieler und fragt collidesWith(spieler). Wie ein Objekt ein anderes kennen lernt, steht auf der Seite beim Stolperstein (Station 2.1).'] },
            { wenn: c => anzahl(c.code(H), new RegExp('\\bnew\\s+' + K + '\\s*\\(', 'g')) >= 2 && /collidesWithAnyShape\s*\(/.test(actFa(c)), titel: 'Zwei ' + K + '-Objekte fangen sich gegenseitig', art: 'info',
                hilfen: ['Berühren sich die beiden, meldet collidesWithAnyShape() das auch. Selten, aber möglich. Genauer wird es mit collidesWith(spieler), siehe Stolperstein auf der Seite.'] },
            { schritt: 'B1', wenn: c => /\bint\s+\w+\s*=\s*0\s*;/.test(actFa(c)), titel: 'Der Zähler fängt immer wieder bei 0 an', hilfen: ['Eine Variable, die in act() deklariert wird, entsteht bei jedem Aufruf neu, also 30-mal pro Sekunde. Deklariere sie oben in der Klasse als Attribut.'] }
        ];

        const fehler = [
            { muster: new RegExp('Der Datentyp (Spieler|' + K + ') ist hier nicht definiert'), titel: 'Die Klasse gibt es noch nicht', art: 'info', nebenbei: ['1', '2.1', '3.1'],
                text: m => ['Das Hauptprogramm benutzt die Klasse ' + m[1] + ', aber in ' + m[1] + '.java steht sie noch nicht (oder anders geschrieben). Das ist ' + (m[1] === 'Spieler' ? 'TODO 2.1' : 'TODO 3.1') + '.'] },
            { muster: /kein Attribut mit dem Bezeichner (\w+)/, titel: 'Dieses Bild gibt es in dieser IDE nicht', text: (m, f, c) => /SpriteLibrary\s*\./.test(zeileVon(c, f.datei, f.zeile))
                ? ['Ein Bild „' + m[1] + '“ hat die Sprite-Bibliothek dieser IDE nicht. Hochgeladene Bilder gibt es nur in deinem Workspace der großen Online-IDE.', 'Hier nimmst du ein Bild aus Bilder.java, z. B. super(' + (g.pixel ? g.spielerBild : 'Bilder.ufo()') + '); und darunter moveTo(…). Oder ein Bild aus der Bibliothek: Tippe SpriteLibrary. und wähle aus den Vorschlägen.'] : null },
            { muster: /kein Attribut mit dem Bezeichner (\w+)/, titel: 'Hier fehlen runde Klammern', text: (m, f, c) => new RegExp('\\b' + m[1] + '\\b(?!\\s*\\()').test(zeileVon(c, f.datei, f.zeile)) && /^(collidesWithAnyShape|isOutsideView|isKeyDown|getCenterX|getCenterY)$|^[a-z]/.test(m[1]) && /Bilder\s*\.|collidesWithAnyShape|isOutsideView/.test(zeileVon(c, f.datei, f.zeile))
                ? ['„' + m[1] + '“ ist eine Methode. Hinter ihren Namen gehören runde Klammern: ' + m[1] + '().', /Bilder/.test(zeileVon(c, f.datei, f.zeile)) ? 'Die Methode malt das Bild erst, wenn sie aufgerufen wird. Ohne Klammern sucht Java ein Attribut mit diesem Namen.' : 'Die Methode liefert true oder false. Ohne Klammern sucht Java ein Attribut mit diesem Namen.'] : null },
            { muster: /Es konnte keine passende Methode/, titel: 'Die Methode gibt es (noch) nicht', art: 'info', nebenbei: ['2.4'], text: (m, f, c) => f.datei === SP && /bewegeNach(Links|Rechts)/.test(zeileVon(c, SP, f.zeile)) && !(c.kopf(SP, 'bewegeNachLinks') && c.kopf(SP, 'bewegeNachRechts')) ? ['act() ruft eine Methode auf, die du erst in 2.5 schreibst. Das ist an dieser Stelle richtig so.', 'Prüfe nur, ob der Name genau so geschrieben ist wie später die Methode.'] : null }
        ];

        return { titel: 'Projekt ' + g.titel, testdateien: ['TestSpieler.java', 'TestBewegung.java', 'Test' + K + '.java', 'Test' + K + 'Faellt.java'], klassen: [SP, F],
            abschluss: 'Das Grundspiel läuft! Jetzt die Boni: Punkte, Leben, Tempo, mehr Fallobjekte oder ein eigenes Bild.', dauerlauf: true, schritte, muster, fehler };
    }
    // Kommentare und Texte durch Leerzeichen ersetzen (wie im Coach), für Reihenfolge-Prüfungen
    function rein(code) { return (code || '').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"/g, m => m.replace(/[^\n]/g, ' ')); }
    // alle Dateien des Projekts (Tests ausgenommen), über die Fehlerliste und bekannte Namen
    function dateienVon(c) {
        const d = {};
        ['Hauptprogramm.java', 'Spieler.java', 'Bilder.java', 'Pixelbild.java'].concat(Object.values(SPIELE).map(g => g.fall + '.java')).forEach(n => { if (c.datei(n)) d[n] = true; });
        (c.dateien || []).forEach(n => { if (!/^Test/.test(n)) d[n] = true; });
        return d;
    }
    Object.entries(SPIELE).forEach(([id, g]) => { R[id] = regeln(g); });
})();

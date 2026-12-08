/*
 * Registermaschine – Simulator für Informatik 13, „Funktionsweise eines Rechners“
 *
 * Markup (beliebig oft pro Seite):
 *   <div class="rm" data-rm="<id>"                 id: Schlüssel für den gespeicherten Stand (localStorage)
 *        data-titel="…"                             Überschrift (optional)
 *        data-zellen="100-105"                      angezeigte Datenzellen (Standard 100-107; benutzte Zellen kommen dazu)
 *        data-speicher="100:7,101:5"                Startwerte der Datenzellen
 *        data-ansicht="kompakt"                     ohne Busse und Takt-Schritte (Standard: volle Ansicht)
 *        data-nurlesen                              Programm nicht veränderbar (Einstieg, Vorhersage)
 *        data-tests="100=7,101=5 -> 102=12 | 100=0 -> 102=0"   Testfälle (Eingabe -> erwartete Zellen)
 *        data-beispiele>                            Auswahlliste mit Beispielprogrammen (Simulator-Seite)
 *     <script type="text/plain">LOAD 100 …</script>   Ausgangsprogramm
 *   </div>
 *   <div data-rm-befehlssatz="LOAD,LOADI,…"></div>  Befehlstabelle (ohne Liste: alle Befehle; INDIREKT = Zeile für (x);
 *                                                   data-opcodes = Spalte Maschinencode plus Legende)
 *
 * Maschinenmodell (wie auf den Arbeitsblättern 2.2 bis 2.6):
 *   Speicher: Zellen 0 bis 255, je Zelle ein Befehl oder eine ganze Zahl (16 Bit: -32768 bis 32767).
 *   Programm ab Zelle 0, ein Befehl je Zelle; Daten üblicherweise ab Zelle 100.
 *   Register: Akkumulator A, Befehlsregister BR, Befehlszähler BZ, Statusregister SR mit
 *   N (negativ), Z (null), O (Überlauf). LOAD, LOADI und alle Rechenbefehle setzen N, Z, O
 *   nach ihrem Ergebnis, CMP/CMPI setzen N und Z nach dem Vergleich (A < Wert: N = 1,
 *   A = Wert: Z = 1), STORE und Sprünge lassen das Statusregister unverändert.
 *   Befehlszyklus: ① Holen (BR ← Inhalt von Zelle BZ, BZ ← BZ + 1), ② Dekodieren, ③ Ausführen.
 *   Syntax: ein Befehl je Zeile, Kommentar ab ; oder //, Sprungmarke „name:“ am Zeilenanfang.
 *   Indirekte Adressierung: LOAD (x), STORE (x), ADD (x) … CMP (x): In Zelle x steht die Adresse der Zelle,
 *   mit der gearbeitet wird (wie im Befehlssatz der Abituraufgaben).
 *   Maschinencode (Ansicht „01“): Befehlswort mit 16 Bit = 4 Bit Opcode | 2 Bit Adressierungsart
 *   (00 Adresse, 01 Zahl/unmittelbar, 10 indirekt) | 10 Bit Operand (Zahlen im Zweierkomplement −512 … 511;
 *   größere Zahlen wie DIVI 3600 passen nicht, die Ansicht weist darauf hin). Opcodes in OPCODE.
 *   Vereinfachungen gegenüber echten Prozessoren (auf den Seiten erklärt): Überlauf-Flag O statt V, kein C.
 *
 * Bedienung: ◀ Zurück (Verlauf aller Schritte), ▶ Takt, ▶▶ Befehl, Start/Stopp, Zurücksetzen; ⤢ vergrößert
 * Editor bzw. Speicher (Speicher dann als alle 256 Zellen ohne Einteilung in Programm und Daten).
 *
 * Keine Abhängigkeiten. Gespeichert wird nur im Browser (localStorage), nichts geht an einen Server.
 */
(function () {
    'use strict';

    var GROESSE = 256, MINW = -32768, MAXW = 32767;
    var SKRIPT_URL = document.currentScript ? document.currentScript.src : location.href;
    var ZK_URL = new URL('../hardware/e4-alu.html#einstieg', SKRIPT_URL).href;
    var LIMIT_LAUF = 5000, LIMIT_SOFORT = 100000;

    // art: adr = Speicheradresse, zahl = Zahl im Befehl, ziel = Sprungziel, keiner = ohne Operand
    var BEFEHLE = {
        LOAD:  { art: 'adr',  kurz: 'A ← (x)',      text: 'lädt den Inhalt von Zelle x in den Akkumulator' },
        LOADI: { art: 'zahl', kurz: 'A ← n',        text: 'lädt die Zahl n in den Akkumulator' },
        STORE: { art: 'adr',  kurz: '(x) ← A',      text: 'speichert den Inhalt des Akkumulators in Zelle x' },
        ADD:   { art: 'adr',  kurz: 'A ← A + (x)',  text: 'addiert den Inhalt von Zelle x zum Akkumulator' },
        ADDI:  { art: 'zahl', kurz: 'A ← A + n',    text: 'addiert die Zahl n zum Akkumulator' },
        SUB:   { art: 'adr',  kurz: 'A ← A − (x)',  text: 'subtrahiert den Inhalt von Zelle x vom Akkumulator' },
        SUBI:  { art: 'zahl', kurz: 'A ← A − n',    text: 'subtrahiert die Zahl n vom Akkumulator' },
        MUL:   { art: 'adr',  kurz: 'A ← A · (x)',  text: 'multipliziert den Akkumulator mit dem Inhalt von Zelle x' },
        MULI:  { art: 'zahl', kurz: 'A ← A · n',    text: 'multipliziert den Akkumulator mit der Zahl n' },
        DIV:   { art: 'adr',  kurz: 'A ← A : (x)',  text: 'dividiert den Akkumulator ganzzahlig durch den Inhalt von Zelle x (Rest fällt weg)' },
        DIVI:  { art: 'zahl', kurz: 'A ← A : n',    text: 'dividiert den Akkumulator ganzzahlig durch n (Rest fällt weg)' },
        MOD:   { art: 'adr',  kurz: 'A ← A mod (x)', text: 'ersetzt den Akkumulator durch den Rest der Division durch den Inhalt von Zelle x' },
        MODI:  { art: 'zahl', kurz: 'A ← A mod n',  text: 'ersetzt den Akkumulator durch den Rest der Division durch n' },
        CMP:   { art: 'adr',  kurz: 'A ? (x)',      text: 'vergleicht den Akkumulator mit dem Inhalt von Zelle x und setzt das Statusregister (A bleibt gleich)' },
        CMPI:  { art: 'zahl', kurz: 'A ? n',        text: 'vergleicht den Akkumulator mit der Zahl n und setzt das Statusregister (A bleibt gleich)' },
        JMP:   { art: 'ziel', kurz: 'BZ ← z',       text: 'springt immer zu Zelle z (jump)' },
        JEQ:   { art: 'ziel', kurz: 'wenn Z = 1',   text: 'springt zu z, wenn Z = 1: gleich bzw. Ergebnis 0 (jump if equal)' },
        JNE:   { art: 'ziel', kurz: 'wenn Z = 0',   text: 'springt zu z, wenn Z = 0: ungleich (jump if not equal)' },
        JGT:   { art: 'ziel', kurz: 'wenn N = 0 und Z = 0', text: 'springt zu z, wenn größer (jump if greater than)' },
        JGE:   { art: 'ziel', kurz: 'wenn N = 0',   text: 'springt zu z, wenn größer oder gleich (jump if greater or equal)' },
        JLT:   { art: 'ziel', kurz: 'wenn N = 1',   text: 'springt zu z, wenn kleiner (jump if less than)' },
        JLE:   { art: 'ziel', kurz: 'wenn N = 1 oder Z = 1', text: 'springt zu z, wenn kleiner oder gleich (jump if less or equal)' },
        HOLD:  { art: 'keiner', kurz: 'Ende',       text: 'hält die Maschine an (Programmende)' }
    };
    // Maschinencode: 4 Bit Opcode, 2 Bit Adressierungsart, 10 Bit Operand
    var OPCODE = { LOAD: 0, STORE: 1, ADD: 2, SUB: 3, MUL: 4, DIV: 5, MOD: 6, CMP: 7,
        JMP: 8, JEQ: 9, JNE: 10, JGT: 11, JGE: 12, JLT: 13, JLE: 14, HOLD: 15 };
    var MODUS = { '00': 'direkt: der Operand ist eine Adresse', '01': 'unmittelbar: der Operand ist die Zahl selbst', '10': 'indirekt: in der Zelle steht die Adresse' };
    var INDIREKT_TEXT = {
        LOAD:  'lädt den Inhalt der Zelle, deren Adresse in Zelle x steht, in den Akkumulator',
        STORE: 'speichert den Akkumulator in die Zelle, deren Adresse in Zelle x steht',
        ADD:   'addiert den Inhalt der Zelle, deren Adresse in Zelle x steht, zum Akkumulator',
        SUB:   'subtrahiert den Inhalt der Zelle, deren Adresse in Zelle x steht, vom Akkumulator',
        MUL:   'multipliziert den Akkumulator mit dem Inhalt der Zelle, deren Adresse in Zelle x steht',
        DIV:   'dividiert den Akkumulator ganzzahlig durch den Inhalt der Zelle, deren Adresse in Zelle x steht',
        MOD:   'ersetzt den Akkumulator durch den Rest der Division durch den Inhalt der Zelle, deren Adresse in Zelle x steht',
        CMP:   'vergleicht den Akkumulator mit dem Inhalt der Zelle, deren Adresse in Zelle x steht'
    };
    var INDIREKT_OK = Object.keys(INDIREKT_TEXT);
    var REIHENFOLGE = ['LOAD', 'LOADI', 'STORE', 'ADD', 'ADDI', 'SUB', 'SUBI', 'MUL', 'MULI', 'DIV', 'DIVI', 'MOD', 'MODI',
        'CMP', 'CMPI', 'JMP', 'JEQ', 'JNE', 'JGT', 'JGE', 'JLT', 'JLE', 'HOLD'];

    // ------------------------------------------------------------------
    // Assembler: Text -> Programm (ein Befehl je Zelle ab 0)
    // ------------------------------------------------------------------
    function assembliere(quelltext) {
        var zeilen = String(quelltext).replace(/\r/g, '').split('\n');
        var programm = [], marken = {}, fehler = [], zeilenAdresse = [], offeneMarken = [];
        zeilen.forEach(function (roh, i) {
            zeilenAdresse.push(null);
            var z = roh;
            var k = z.search(/;|\/\//);
            if (k >= 0) z = z.slice(0, k);
            z = z.trim();
            if (!z) return;
            var m = /^([A-Za-zÄÖÜäöüß_][A-Za-z0-9ÄÖÜäöüß_]*)\s*:\s*(.*)$/.exec(z);
            if (m) {
                var name = m[1].toLowerCase();
                if (BEFEHLE[m[1].toUpperCase()]) { fehler.push({ zeile: i, text: '„' + m[1] + '“ ist ein Befehlsname und kann keine Sprungmarke sein.' }); return; }
                if (marken.hasOwnProperty(name) || offeneMarken.indexOf(name) >= 0) fehler.push({ zeile: i, text: 'Die Sprungmarke „' + m[1] + '“ gibt es schon.' });
                else offeneMarken.push(name);
                z = m[2].trim();
                if (!z) return;
            }
            if (/^\d+\s*[:.]?\s+[A-Za-z]/.test(z)) {
                fehler.push({ zeile: i, text: 'Die Zeile beginnt mit einer Zahl. Schreibe nur den Befehl: Die Adresse zählt der Simulator selbst mit.' });
                return;
            }
            z = z.replace(/\s*\(\s*/g, ' (').replace(/\s*\)/g, ')');
            var teile = z.split(/[\s,]+/).filter(Boolean);
            var bef = teile[0].toUpperCase();
            var def = BEFEHLE[bef];
            if (!def) { fehler.push({ zeile: i, text: 'Unbekannter Befehl „' + teile[0] + '“.' + vorschlag(bef) }); return; }
            if (teile.length > 2) { fehler.push({ zeile: i, text: bef + ' hat höchstens einen Operanden.' }); return; }
            var op = teile[1], operand = null, indirekt = false;
            var klammer = op !== undefined ? /^\((.*)\)$/.exec(op) : null;
            if (klammer) {
                var innen = klammer[1];
                if (def.art !== 'adr') {
                    var basisBef = bef.replace(/I$/, '');
                    fehler.push({ zeile: i, text: bef + ' kann nicht indirekt adressieren. Klammern gibt es nur bei ' + INDIREKT_OK.join(', ') + '.' + (def.art === 'zahl' && INDIREKT_OK.indexOf(basisBef) >= 0 ? ' Meinst du ' + basisBef + ' (' + innen + ')?' : '') });
                    return;
                }
                if (!/^\d+$/.test(innen) || +innen >= GROESSE) { fehler.push({ zeile: i, text: 'In der Klammer muss eine Adresse von 0 bis ' + (GROESSE - 1) + ' stehen, nicht „' + innen + '“.' }); return; }
                operand = +innen; indirekt = true;
            } else if (def.art === 'keiner') {
                if (op !== undefined) { fehler.push({ zeile: i, text: bef + ' hat keinen Operanden.' }); return; }
            } else if (op === undefined) {
                fehler.push({ zeile: i, text: bef + ' braucht ' + (def.art === 'adr' ? 'eine Adresse.' : def.art === 'zahl' ? 'eine Zahl.' : 'ein Sprungziel (Adresse oder Sprungmarke).') });
                return;
            } else if (def.art === 'adr') {
                if (!/^\d+$/.test(op) || +op >= GROESSE) { fehler.push({ zeile: i, text: bef + ' braucht eine Adresse von 0 bis ' + (GROESSE - 1) + ', nicht „' + op + '“.' + (/I$/.test(bef) ? '' : (/^-?\d+$/.test(op) ? ' Meinst du ' + bef + 'I (mit Zahl)?' : '')) }); return; }
                operand = +op;
            } else if (def.art === 'zahl') {
                if (!/^[-+]?\d+$/.test(op) || +op < MINW || +op > MAXW) { fehler.push({ zeile: i, text: bef + ' braucht eine ganze Zahl von ' + MINW + ' bis ' + MAXW + ', nicht „' + op + '“.' }); return; }
                operand = +op;
            } else {
                if (/^\d+$/.test(op)) {
                    if (+op >= GROESSE) { fehler.push({ zeile: i, text: 'Sprungziel ' + op + ' gibt es nicht.' }); return; }
                    operand = +op;
                } else if (/^[A-Za-zÄÖÜäöüß_][A-Za-z0-9ÄÖÜäöüß_]*$/.test(op)) {
                    operand = op.toLowerCase();
                } else { fehler.push({ zeile: i, text: 'Ungültiges Sprungziel „' + op + '“.' }); return; }
            }
            var adresse = programm.length;
            offeneMarken.forEach(function (n) { marken[n] = adresse; });
            var markenHier = offeneMarken.slice();
            offeneMarken = [];
            zeilenAdresse[i] = adresse;
            programm.push({ befehl: bef, operand: operand, indirekt: indirekt, zeile: i, marken: markenHier, markeZiel: typeof operand === 'string' ? op : null });
        });
        offeneMarken.forEach(function (n) { marken[n] = programm.length; });
        programm.forEach(function (b) {
            if (typeof b.operand === 'string') {
                if (marken.hasOwnProperty(b.operand)) b.operand = marken[b.operand];
                else { fehler.push({ zeile: b.zeile, text: 'Die Sprungmarke „' + b.markeZiel + '“ gibt es nicht.' }); b.operand = 0; }
            }
        });
        if (programm.length > GROESSE) fehler.push({ zeile: 0, text: 'Das Programm ist zu lang.' });
        fehler.sort(function (a, b) { return a.zeile - b.zeile; });
        return { programm: programm, marken: marken, fehler: fehler, zeilenAdresse: zeilenAdresse };
    }

    function vorschlag(bef) {
        var best = null, d = 9;
        REIHENFOLGE.forEach(function (b) { var x = abstand(bef, b); if (x < d) { d = x; best = b; } });
        if (bef === 'JUMP' || bef === 'GOTO') return ' Meinst du JMP?';
        if (bef === 'HALT' || bef === 'END' || bef === 'STOP') return ' Meinst du HOLD?';
        return best && d <= 2 ? ' Meinst du ' + best + '?' : '';
    }
    function abstand(a, b) {
        var dp = [], i, j;
        for (i = 0; i <= a.length; i++) { dp[i] = [i]; }
        for (j = 1; j <= b.length; j++) dp[0][j] = j;
        for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        return dp[a.length][b.length];
    }

    function befehlText(b) {
        if (typeof b === 'number') return String(b);
        if (!b) return '';
        return b.befehl + (b.operand === null ? '' : b.indirekt ? ' (' + b.operand + ')' : ' ' + b.operand);
    }

    // 16-Bit-Muster einer Zahl (Zweierkomplement)
    function bits(v, n) {
        var m = Math.pow(2, n);
        return ((v % m) + m).toString(2).padStart(n, '0').slice(-n);
    }
    // Befehl -> { op, modus, arg (Bitfolgen), passt, zahl (dasselbe Muster als 16-Bit-Zahl) }
    function maschinencode(b) {
        var basis = b.befehl.replace(/I$/, ''), def = BEFEHLE[b.befehl];
        if (b.befehl === 'HOLD') basis = 'HOLD';
        var modus = def.art === 'zahl' ? '01' : b.indirekt ? '10' : '00';
        var wert = b.operand === null ? 0 : b.operand;
        var passt = def.art === 'zahl' ? wert >= -512 && wert <= 511 : wert >= 0 && wert < 1024;
        var r = { op: bits(OPCODE[basis], 4), modus: modus, arg: passt ? bits(wert, 10) : null, passt: passt };
        if (passt) {
            var u = parseInt(r.op + r.modus + r.arg, 2);
            r.zahl = u >= 32768 ? u - 65536 : u;
        }
        return r;
    }

    // ------------------------------------------------------------------
    // Die Maschine
    // ------------------------------------------------------------------
    function Maschine(programm, daten) {
        this.programm = programm;
        this.daten = daten || {};
        this.reset();
    }
    Maschine.prototype.reset = function () {
        var mem = [], i;
        for (i = 0; i < GROESSE; i++) mem.push(0);
        this.programm.forEach(function (b, a) { mem[a] = { befehl: b.befehl, operand: b.operand, indirekt: !!b.indirekt }; });
        var d = this.daten;
        Object.keys(d).forEach(function (a) { mem[+a] = d[a]; });
        this.mem = mem;
        this.A = 0; this.BZ = 0; this.BR = null; this.N = 0; this.Z = 0; this.O = 0;
        this.phase = 0;            // nächste Phase: 0 Holen, 1 Dekodieren, 2 Ausführen
        this.letztePhase = -1;
        this.status = 'bereit';    // bereit | fertig | fehler
        this.schritte = 0;         // vollständig ausgeführte Befehle
        this.takte = 0;
        this.meldung = 'Bereit. Der Befehlszähler steht auf 0: Als Erstes wird der Befehl aus Zelle 0 geholt.';
        this.bus = null; this.alu = ''; this.zugriff = null; this.zeiger = null; this.neu = {}; this.geaendert = {};
        this.protokoll = [];
        this.befehlsAdresse = null;
    };
    Maschine.prototype.klon = function () {
        var k = Object.create(Maschine.prototype), self = this;
        Object.keys(this).forEach(function (key) { k[key] = self[key]; });
        k.mem = this.mem.slice();
        k.protokoll = [];
        k.neu = {}; k.geaendert = {};
        return k;
    };
    // Abbild des ganzen Zustands für „◀ Zurück“ (Protokoll nur als Länge: es wächst nur durch push)
    Maschine.prototype.abbild = function () {
        var s = {}, self = this;
        Object.keys(this).forEach(function (key) { s[key] = self[key]; });
        s.mem = this.mem.slice();
        s.neu = Object.assign({}, this.neu);
        s.geaendert = Object.assign({}, this.geaendert);
        s.protokollLaenge = this.protokoll.length;
        return s;
    };
    Maschine.prototype.zurueck = function (s) {
        var self = this, prot = this.protokoll;
        Object.keys(s).forEach(function (key) { if (key !== 'protokollLaenge') self[key] = s[key]; });
        this.mem = s.mem.slice();
        this.neu = Object.assign({}, s.neu);
        this.geaendert = Object.assign({}, s.geaendert);
        this.protokoll = prot.slice(0, s.protokollLaenge);
    };
    Maschine.prototype.fehler = function (text) { this.status = 'fehler'; this.meldung = text; };
    Maschine.prototype.setze = function (r, ueberlauf) {
        this.N = r < 0 ? 1 : 0; this.Z = r === 0 ? 1 : 0; this.O = ueberlauf ? 1 : 0;
        this.neu.SR = true;
    };
    function begrenze(r) {
        if (r >= MINW && r <= MAXW) return { r: r, o: false };
        return { r: (((r - MINW) % 65536) + 65536) % 65536 + MINW, o: true };
    }
    Maschine.prototype.leseDaten = function (x) {
        var v = this.mem[x];
        if (typeof v !== 'number') {
            this.fehler('In Zelle ' + x + ' steht der Befehl „' + befehlText(v) + '“, keine Zahl. (Von Neumann: Befehle und Daten liegen im selben Speicher. Eine echte Maschine würde das Bitmuster des Befehls einfach als Zahl lesen' + (maschinencode(v).passt ? ', hier ' + maschinencode(v).zahl : '') + '.)');
            return null;
        }
        return v;
    };

    Maschine.prototype.takt = function () {
        if (this.status !== 'bereit') return;
        this.bus = null; this.alu = ''; this.zugriff = null; this.zeiger = null; this.neu = {};
        this.takte++;
        if (this.phase === 0) this.holen();
        else if (this.phase === 1) this.dekodieren();
        else this.ausfuehren();
    };
    Maschine.prototype.holen = function () {
        this.letztePhase = 0;
        if (this.BZ < 0 || this.BZ >= GROESSE) { this.fehler('Der Befehlszähler zeigt auf Zelle ' + this.BZ + '. Die gibt es nicht.'); return; }
        var inh = this.mem[this.BZ];
        this.befehlsAdresse = this.BZ;
        this.bus = { adr: this.BZ, steuer: 'lesen', daten: befehlText(inh), richtung: 'cpu' };
        this.zugriff = this.BZ;
        this.BR = inh;
        this.neu.BR = true;
        if (typeof inh === 'number') {
            this.fehler('① Holen: In Zelle ' + this.BZ + ' steht die Zahl ' + inh + ', kein Befehl. Fehlt ein HOLD am Ende, oder springt das Programm an die falsche Stelle? (Von Neumann: Der Speicher unterscheidet nicht zwischen Befehlen und Daten.)');
            return;
        }
        var alt = this.BZ;
        this.BZ = alt + 1;
        this.neu.BZ = true;
        this.meldung = '① Holen: Das Steuerwerk legt den Befehlszähler (' + alt + ') auf den Adressbus und sendet „lesen“ über den Steuerbus. Über den Datenbus kommt „' + befehlText(inh) + '“ ins Befehlsregister. Der Befehlszähler wird um 1 erhöht: ' + this.BZ + '.';
        this.phase = 1;
    };
    Maschine.prototype.dekodieren = function () {
        this.letztePhase = 1;
        var b = this.BR, def = BEFEHLE[b.befehl];
        var t = def.text.replace(/\bx\b/g, String(b.operand)).replace(/\bn\b/g, String(b.operand)).replace(/\bz\b/g, String(b.operand));
        if (b.indirekt) t = INDIREKT_TEXT[b.befehl].replace(/\bx\b/, String(b.operand));
        this.meldung = '② Dekodieren: Das Steuerwerk entschlüsselt „' + befehlText(b) + '“: Der Befehl ' + t + '.';
        if (this.binaer) {
            var mc = maschinencode(b);
            this.meldung = '② Dekodieren: Das Steuerwerk zerlegt das Bitmuster im Befehlsregister. Die ersten 4 Bit ' + mc.op + ' sind der Opcode: ' + b.befehl.replace(/I$/, '') +
                (b.befehl === 'HOLD' ? '' : '. Die nächsten 2 Bit ' + mc.modus + ' sind die Adressierungsart (' + MODUS[mc.modus] + ')') +
                (b.operand === null ? '' : mc.passt ? '. Die letzten 10 Bit ' + mc.arg + ' sind der Operand: ' + b.operand : '. Der Operand ' + b.operand + ' passt eigentlich nicht in 10 Bit (−512 bis 511); eine echte Maschine bräuchte dafür ein zweites Speicherwort') +
                '. Also: „' + befehlText(b) + '“, der Befehl ' + t + '.';
        }
        this.phase = 2;
    };
    Maschine.prototype.ausfuehren = function () {
        this.letztePhase = 2;
        var b = this.BR, x = b.operand, v, e, alt = this.A, eintrag = { aenderung: '', sprung: false };
        var name = b.befehl, basis = name.replace(/I$/, '');
        var self = this;
        var ziel = x, vorweg = '';   // ziel: Zelle, mit der gearbeitet wird (bei (x) die Adresse aus Zelle x)
        function adresse() {
            if (!b.indirekt) return x;
            var p = self.mem[x];
            if (typeof p !== 'number') { self.fehler('③ Ausführen: „' + befehlText(b) + '“ sucht in Zelle ' + x + ' eine Adresse, dort steht aber der Befehl „' + befehlText(p) + '“.'); return null; }
            if (p < 0 || p >= GROESSE) { self.fehler('③ Ausführen: „' + befehlText(b) + '“ liest in Zelle ' + x + ' die Adresse ' + p + '. Die Zelle gibt es nicht (0 bis ' + (GROESSE - 1) + ').'); return null; }
            self.zeiger = x; ziel = p;
            vorweg = 'Indirekt, also zwei Speicherzugriffe: Erst liest das Steuerwerk Zelle ' + x + ' und findet dort die Adresse ' + p + '. Dann: ';
            return p;
        }
        function wert() {   // Operand: Zahl im Befehl oder Inhalt einer Zelle (dann über die Busse)
            if (/I$/.test(name)) return x;
            var a = adresse();
            if (a === null) return null;
            var w = self.leseDaten(a);
            if (w === null) return null;
            self.bus = { adr: a, steuer: 'lesen', daten: String(w), richtung: 'cpu' };
            self.zugriff = a;
            return w;
        }
        var direkt = /I$/.test(name);
        function herkunft() { return direkt ? 'die Zahl ' + x + ' aus dem Befehl' : 'der Inhalt von Zelle ' + ziel; }
        function herkunftDat() { return direkt ? 'der Zahl ' + x + ' aus dem Befehl' : 'dem Inhalt von Zelle ' + ziel; }
        switch (basis) {
            case 'LOAD':
                v = wert(); if (v === null) return;
                this.A = v; this.setze(v, false); this.neu.A = true;
                this.meldung = '③ Ausführen: ' + vorweg + cap(herkunft()) + (direkt ? '' : ' (' + v + ')') + ' kommt in den Akkumulator.' + (direkt ? ' Der Speicher wird dafür nicht gebraucht.' : ' Adressbus: ' + ziel + ', Steuerbus: lesen, Datenbus: ' + v + '.');
                break;
            case 'STORE':
                if (adresse() === null) return;
                this.mem[ziel] = this.A; this.geaendert[ziel] = true;
                this.bus = { adr: ziel, steuer: 'schreiben', daten: String(this.A), richtung: 'mem' };
                this.zugriff = ziel;
                eintrag.aenderung = '(' + ziel + ') ← ' + this.A;
                this.meldung = '③ Ausführen: ' + vorweg + 'Das Steuerwerk legt ' + ziel + ' auf den Adressbus und sendet „schreiben“. Der Akkumulator (' + this.A + ') geht über den Datenbus in Zelle ' + ziel + '.';
                if (ziel < this.programm.length) this.meldung += ' Achtung: Zelle ' + ziel + ' gehört zum Programm. Der Befehl dort ist jetzt überschrieben!';
                break;
            case 'ADD': case 'SUB': case 'MUL': case 'DIV': case 'MOD':
                v = wert(); if (v === null) return;
                if ((basis === 'DIV' || basis === 'MOD') && v === 0) { this.fehler('③ Ausführen: Division durch 0. Die Maschine hält mit einem Fehler an.'); return; }
                var roh = basis === 'ADD' ? alt + v : basis === 'SUB' ? alt - v : basis === 'MUL' ? alt * v : basis === 'DIV' ? Math.trunc(alt / v) : alt % v;
                e = begrenze(roh);
                this.A = e.r; this.setze(e.r, e.o); this.neu.A = true;
                var zeichen = { ADD: '+', SUB: '−', MUL: '·', DIV: ':', MOD: 'mod' }[basis];
                this.alu = alt + ' ' + zeichen + ' ' + v + ' = ' + (e.o ? roh + ' → ' + e.r : e.r);
                this.meldung = '③ Ausführen: ' + vorweg + 'Das Rechenwerk rechnet mit dem Akkumulator und ' + herkunftDat() + ': ' + this.alu + '. Das Ergebnis steht im Akkumulator, das Statusregister zeigt N = ' + this.N + ', Z = ' + this.Z + ', O = ' + this.O + '.';
                if (e.o) this.meldung += ' Überlauf: Das Ergebnis passt nicht in 16 Bit (−32768 bis 32767), deshalb O = 1 und ein falscher Wert im Akkumulator.';
                break;
            case 'CMP':
                v = wert(); if (v === null) return;
                this.N = alt < v ? 1 : 0; this.Z = alt === v ? 1 : 0; this.O = 0; this.neu.SR = true;
                this.alu = alt + ' ' + (alt < v ? '<' : alt === v ? '=' : '>') + ' ' + v;
                this.meldung = '③ Ausführen: ' + vorweg + 'Das Rechenwerk vergleicht den Akkumulator mit ' + herkunftDat() + ': ' + this.alu + '. Statusregister: N = ' + this.N + ', Z = ' + this.Z + '. Der Akkumulator bleibt ' + alt + '.';
                break;
            case 'JMP': case 'JEQ': case 'JNE': case 'JGT': case 'JGE': case 'JLT': case 'JLE':
                var ok = sprungBedingung(name, this.N, this.Z);
                var bed = { JMP: 'immer', JEQ: 'Z = 1', JNE: 'Z = 0', JGT: 'N = 0 und Z = 0', JGE: 'N = 0', JLT: 'N = 1', JLE: 'N = 1 oder Z = 1' }[name];
                if (ok) {
                    this.BZ = x; this.neu.BZ = true; eintrag.sprung = true;
                    this.meldung = '③ Ausführen: ' + (name === 'JMP' ? 'Unbedingter Sprung' : 'Bedingung (' + bed + ') erfüllt') + ': Der Befehlszähler wird auf ' + x + ' gesetzt. Als Nächstes wird Zelle ' + x + ' geholt.';
                } else {
                    this.meldung = '③ Ausführen: Bedingung (' + bed + ') nicht erfüllt, denn N = ' + this.N + ', Z = ' + this.Z + '. Kein Sprung: Der Befehlszähler bleibt ' + this.BZ + '.';
                }
                break;
            case 'HOLD':
                this.status = 'fertig';
                this.meldung = '③ Ausführen: HOLD. Die Maschine hält an. Ergebnis: siehe Speicher.';
                break;
        }
        if (this.status === 'fehler') return;
        this.schritte++;
        this.phase = 0;
        eintrag.nr = this.schritte; eintrag.adr = this.befehlsAdresse; eintrag.text = befehlText(b);
        eintrag.A = this.A; eintrag.N = this.N; eintrag.Z = this.Z; eintrag.O = this.O; eintrag.BZ = this.BZ;
        if (this.protokoll.length < 2000) this.protokoll.push(eintrag);
    };
    function sprungBedingung(name, N, Z) {
        switch (name) {
            case 'JMP': return true;
            case 'JEQ': return Z === 1;
            case 'JNE': return Z === 0;
            case 'JGT': return N === 0 && Z === 0;
            case 'JGE': return N === 0;
            case 'JLT': return N === 1;
            case 'JLE': return N === 1 || Z === 1;
        }
        return false;
    }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    Maschine.prototype.befehl = function () {
        if (this.status !== 'bereit') return;
        var start = this.schritte;
        do { this.takt(); } while (this.status === 'bereit' && this.phase !== 0);
        return this.schritte > start;
    };
    Maschine.prototype.lauf = function (max) {
        var n = 0;
        while (this.status === 'bereit' && n < max) { this.befehl(); n++; }
        return n;
    };

    // Testfälle: "100=7,101=5 -> 102=12 | …"
    function leseTests(s) {
        if (!s) return [];
        return s.split('|').map(function (fall) {
            var t = fall.split(/->|→/);
            return { ein: zellwerte(t[0] || ''), aus: zellwerte(t[1] || '') };
        }).filter(function (f) { return Object.keys(f.aus).length; });
    }
    function zellwerte(s) {
        var o = {};
        s.split(',').forEach(function (p) {
            var m = /^\s*(\d+)\s*[=:]\s*(-?\d+)\s*$/.exec(p);
            if (m) o[+m[1]] = +m[2];
        });
        return o;
    }
    function zellText(o) {
        var k = Object.keys(o);
        return k.length ? k.map(function (a) { return '(' + a + ') = ' + o[a]; }).join(', ') : '–';
    }

    // ------------------------------------------------------------------
    // Beispielprogramme (Simulator-Seite): nur Programme, die auf den Stationsseiten
    // ohnehin vorgegeben sind, keine Lösungen von Aufgaben
    // ------------------------------------------------------------------
    var BEISPIELE = [
        { name: '2.2 Zwei Zahlen addieren', daten: { 100: 7, 101: 5 }, zellen: '100-102', text:
            '; Summe: (102) = (100) + (101)\nLOAD 100\nADD 101\nSTORE 102\nHOLD' },
        { name: '2.3 Umfang eines Rechtecks', daten: { 100: 4, 101: 3 }, zellen: '100-102', text:
            '; umfang = 2 * (laenge + breite)\n; laenge: 100, breite: 101, umfang: 102\nLOAD 100    ; ① A = laenge\nADD 101     ; ② A = A + breite\nMULI 2      ; ③ A = A * 2\nSTORE 102   ; ④ umfang = A\nHOLD' },
        { name: '2.4 Eintrittspreis', daten: { 100: 10 }, zellen: '100-101', text:
            '; alter: 100, preis: 101\n; Unter 14 Jahren 5 Euro, sonst 9 Euro.\n        LOAD 100\n        CMPI 14\n        JGE sonst     ; Bedingung umgekehrt: alter >= 14 -> sonst-Teil\n        LOADI 5       ; dann-Teil\n        STORE 101\n        JMP ende      ; sonst-Teil überspringen\nsonst:  LOADI 9\n        STORE 101\nende:   HOLD' },
        { name: '2.5 Summe 1 bis n', daten: { 100: 4 }, zellen: '100-102', text:
            '; n: 100, i: 101, summe: 102\n        LOADI 0\n        STORE 102     ; summe = 0\n        LOADI 1\n        STORE 101     ; i = 1\nkopf:   LOAD 101      ; ① Bedingung i <= n prüfen\n        CMP 100\n        JGT ende      ;    umgekehrt: i > n -> Schleife verlassen\n        LOAD 102      ; ② Rumpf: summe = summe + i\n        ADD 101\n        STORE 102\n        LOAD 101      ; ③ i = i + 1\n        ADDI 1\n        STORE 101\n        JMP kopf      ; ④ zurück zum Kopf\nende:   HOLD' },
        { name: '2.6 Rätselprogramm A', daten: { 100: 352 }, zellen: '100-101', text:
            'LOADI 0\nSTORE 101\nLOAD 100\nCMPI 0\nJEQ 12\nMODI 10\nADD 101\nSTORE 101\nLOAD 100\nDIVI 10\nSTORE 100\nJMP 2\nHOLD' },
        { name: 'Indirekt: drei Arten, mit 100 zu arbeiten', daten: { 100: 105, 105: 7 }, zellen: '100-105', text:
            '; Was steht nach jedem Befehl im Akkumulator?\nLOADI 100    ; die Zahl 100\nLOAD 100     ; der Inhalt von Zelle 100\nLOAD (100)   ; der Inhalt der Zelle, deren Adresse in Zelle 100 steht\nHOLD' },
        { name: 'Indirekt: Feld summieren', daten: { 102: 115, 110: 4, 111: 9, 112: 2, 113: 7, 114: 5 }, zellen: '100-102,110-114', text:
            '; zeiger: 100, summe: 101, ende: 102 (erste Adresse hinter dem Feld)\n; Feld: Zellen 110 bis 114\n        LOADI 110\n        STORE 100     ; zeiger = 110\n        LOADI 0\n        STORE 101     ; summe = 0\nkopf:   LOAD 100\n        CMP 102\n        JGE ende      ; zeiger >= ende -> fertig\n        LOAD 101\n        ADD (100)     ; summe + Inhalt der Zelle, auf die zeiger zeigt\n        STORE 101\n        LOAD 100\n        ADDI 1\n        STORE 100     ; zeiger = zeiger + 1\n        JMP kopf\nende:   HOLD' },
        { name: 'Überlauf: 32767 + 1', daten: {}, zellen: '100', text:
            '; Was zeigt das Statusregister? Was steht danach im Akkumulator?\nLOADI 32767\nADDI 1\nSTORE 100\nHOLD' },
        { name: 'Von Neumann: Programm überschreibt sich selbst', daten: { 100: 5 }, zellen: '100-101', text:
            '; Was passiert hier? Schau auf Zelle 4 im Speicher.\nLOAD 100\nADDI 1\nSTORE 101\nSTORE 4     ; schreibt in Zelle 4 ... dort steht doch HOLD!\nHOLD' },
        { name: 'Leeres Programm', daten: {}, zellen: '100-107', text: '; Dein Programm\n\nHOLD' }
    ];

    // ------------------------------------------------------------------
    // Oberfläche
    // ------------------------------------------------------------------
    function h(tag, attrs, kinder) {
        var e = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function (k) {
            if (k === 'text') e.textContent = attrs[k];
            else if (k === 'cls') e.className = attrs[k];
            else e.setAttribute(k, attrs[k]);
        });
        (kinder || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return e;
    }
    function leseBereich(s) {
        var r = [];
        String(s || '').split(',').forEach(function (t) {
            var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(t);
            if (!m) return;
            var a = +m[1], b = m[2] ? +m[2] : a;
            for (var i = a; i <= b && i < GROESSE; i++) r.push(i);
        });
        return r;
    }
    function speichern(id, wert) { try { localStorage.setItem('rm13-' + id, JSON.stringify(wert)); } catch (e) { /* privat */ } }
    function laden(id) { try { return JSON.parse(localStorage.getItem('rm13-' + id) || 'null'); } catch (e) { return null; } }
    function loeschen(id) { try { localStorage.removeItem('rm13-' + id); } catch (e) { /* privat */ } }

    var TEMPI = [
        { label: 'langsam (1 Takt/s)', takt: true, ms: 1000 },
        { label: 'mittel (3 Takte/s)', takt: true, ms: 330 },
        { label: 'schnell (10 Befehle/s)', ms: 100 },
        { label: 'sofort bis zum Ende', sofort: true }
    ];

    // Bitmuster einer Zelle in el schreiben: Befehl als Opcode | Art | Operand, Zahl als 16 Bit
    function fuelleBits(el, inh) {
        if (typeof inh === 'number') {
            el.appendChild(h('span', { cls: 'b-zahl', text: bits(inh, 16), title: inh + ' als 16-Bit-Zahl im Zweierkomplement (das erste Bit zählt −32768)' }));
            return el;
        }
        var mc = maschinencode(inh);
        el.appendChild(h('span', { cls: 'b-op', text: mc.op, title: 'Opcode ' + mc.op + ': ' + inh.befehl.replace(/I$/, '') }));
        el.appendChild(h('span', { cls: 'b-mod', text: mc.modus, title: 'Adressierungsart ' + mc.modus + ': ' + MODUS[mc.modus] }));
        if (mc.passt) el.appendChild(h('span', { cls: 'b-arg', text: mc.arg, title: (inh.operand === null ? 'kein Operand' : 'Operand ' + inh.operand) + ' · dasselbe Bitmuster als Zahl gelesen: ' + mc.zahl }));
        else el.appendChild(h('span', { cls: 'b-warn', text: '⚠ zu groß', title: 'Die Zahl ' + inh.operand + ' passt nicht in die 10 Bit des Operanden (−512 bis 511). Eine echte Maschine bräuchte dafür ein zweites Speicherwort oder die Zahl in einer Datenzelle.' }));
        return el;
    }

    function simulator(box) {
        var id = box.getAttribute('data-rm') || 'rm';
        var kompakt = box.getAttribute('data-ansicht') === 'kompakt';
        var nurLesen = box.hasAttribute('data-nurlesen');
        var skript = box.querySelector('script[type="text/plain"]');
        var original = { text: skript ? skript.textContent.replace(/^\n/, '').replace(/\s+$/, '') : 'HOLD', daten: zellwerte(box.getAttribute('data-speicher') || '') };
        var zellenStandard = box.getAttribute('data-zellen') || '100-107';
        var tests = leseTests(box.getAttribute('data-tests'));
        var gespeichert = nurLesen ? null : laden(id);
        var stand = gespeichert && typeof gespeichert.text === 'string' ? gespeichert : { text: original.text, daten: Object.assign({}, original.daten) };
        var zellenAnzeige = gespeichert && gespeichert.zellen ? gespeichert.zellen : zellenStandard;
        var asm = null, m = null, laeuft = false, timer = null, startSchritte = 0;
        var verlauf = [], VERLAUF_MAX = 2000;   // Abbilder vor jeder Aktion, für „◀ Zurück“
        var binaer = false;                     // Bitmuster-Ansicht
        var vb = null, vbRahmen = null, vbPlatz = null, vbHintergrund = null;   // Vollbild (Editor oder Speicher)
        var vorher = { an: false, richtig: 0, gesamt: 0 };
        if (kompakt) box.classList.add('kompakt');
        box.textContent = '';

        // --- Aufbau ---
        var titel = h('h4', { text: box.getAttribute('data-titel') || 'Registermaschine' });
        var kopf = h('div', { cls: 'rm-kopf' }, [titel]);
        var beispielWahl = null;
        if (box.hasAttribute('data-beispiele')) {
            beispielWahl = h('select', { 'aria-label': 'Beispielprogramm laden' }, [h('option', { value: '', text: 'Beispiel laden …' })]);
            BEISPIELE.forEach(function (b, i) { beispielWahl.appendChild(h('option', { value: String(i), text: b.name })); });
            kopf.appendChild(beispielWahl);
        }
        var rinne = h('pre', { cls: 'rm-rinne', 'aria-hidden': 'true' });
        var text = h('textarea', { cls: 'rm-text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'Assemblerprogramm' });
        if (nurLesen) text.setAttribute('readonly', '');
        text.value = stand.text;
        var fehlerBox = h('div', { cls: 'rm-fehler', 'aria-live': 'polite' });
        var fuss = h('div', { cls: 'rm-editor-fuss' });
        var zurueckOriginal = h('button', { type: 'button', cls: 'mini', text: '↺ Ausgangsprogramm' });
        if (!nurLesen) fuss.appendChild(zurueckOriginal);
        var kEdGross = h('button', { type: 'button', cls: 'mini', text: '⤢ Groß', title: 'Editor auf den ganzen Bildschirm vergrößern' });
        fuss.appendChild(kEdGross);
        var editorSpalte = h('div', { cls: 'rm-editor-spalte' }, [h('div', { cls: 'rm-editor' }, [rinne, text]), fehlerBox, fuss]);

        function reg(name, erkl, cls) {
            var w = h('span', { cls: 'rm-wert' + (cls ? ' ' + cls : '') });
            var zeile = h('div', { cls: 'rm-reg' }, [h('label', {}, [h('b', { text: name }), erkl ? h('span', { text: erkl }) : null]), w]);
            return { zeile: zeile, wert: w };
        }
        var brBits = h('div', { cls: 'rm-brbits', 'aria-live': 'polite' });
        var rBZ = reg('Befehlszähler', 'BZ'), rBR = reg('Befehlsregister', 'BR', 'br'), rA = reg('Akkumulator', 'A');
        var flags = {};
        var flagBox = h('span', { cls: 'rm-flags' });
        [['N', 'negativ'], ['Z', 'null'], ['O', 'Überlauf (in vielen Befehlssätzen V wie oVerflow)']].forEach(function (f) {
            var s = h('span', { text: '0' });
            var el = h('span', { cls: 'rm-flag', title: f[0] + ': ' + f[1] }, [h('small', { text: f[0] }), s]);
            flags[f[0]] = { el: el, wert: s };
            flagBox.appendChild(el);
        });
        var rSR = { zeile: h('div', { cls: 'rm-reg' }, [h('label', {}, [h('b', { text: 'Statusregister' }), h('span', { text: 'SR' })]), flagBox]) };
        var alu = h('div', { cls: 'rm-alu', 'aria-live': 'polite' });
        var cpu = h('div', { cls: 'rm-cpu' }, [
            h('div', { cls: 'rm-titel', text: 'Prozessor' }),
            h('div', { cls: 'rm-werk rm-sw' }, [h('div', { cls: 'rm-titel', text: 'Steuerwerk' }), rBZ.zeile, rBR.zeile, brBits]),
            h('div', { cls: 'rm-werk rm-rw' }, [h('div', { cls: 'rm-titel', text: 'Rechenwerk' }), rA.zeile, rSR.zeile, alu])
        ]);
        function bus(cls, name) {
            var last = h('span', { cls: 'rm-last' }), pfeil = h('span', { cls: 'rm-pfeil', text: '⟷' });
            var el = h('div', { cls: 'rm-bus ' + cls }, [h('b', { text: name }), last, pfeil]);
            return { el: el, last: last, pfeil: pfeil };
        }
        var bAdr = bus('adr', 'Adressbus'), bSteuer = bus('steuer', 'Steuerbus'), bDaten = bus('daten', 'Datenbus');
        var busse = h('div', { cls: 'rm-busse' }, [bAdr.el, bSteuer.el, bDaten.el]);
        var zellen = h('div', { cls: 'rm-zellen' });
        var kBits = h('button', { type: 'button', cls: 'mini rm-bits-knopf', text: '01', title: 'Bitmuster zeigen: Maschinencode der Befehle und Zahlen im Zweierkomplement', 'aria-pressed': 'false' });
        var kSpGross = h('button', { type: 'button', cls: 'mini', text: '⤢', title: 'Speicher groß: alle 256 Zellen ohne Einteilung' });
        var speicherHinweis = h('p', { cls: 'rm-sp-hinweis', text: 'Hier gibt es keine Einteilung in „Programm“ und „Daten“: Der Speicher besteht aus 256 gleichen Zellen. Die Trennung in der kleinen Ansicht ist nur eine Lesehilfe. Ob eine Zelle als Befehl oder als Zahl gilt, entscheidet erst ihre Verwendung: Was der Befehlszähler holt, wird als Befehl gelesen, was LOAD oder ADD lesen, als Zahl. Mit „01“ siehst du, dass jede Zelle nur ein 16-Bit-Muster enthält.' });
        var speicher = h('div', { cls: 'rm-speicher' }, [h('div', { cls: 'rm-sp-kopf' }, [h('div', { cls: 'rm-titel', text: 'Speicher' }), kBits, kSpGross]), speicherHinweis, zellen]);
        var maschine = h('div', { cls: 'rm-maschine' }, [cpu, busse, speicher]);
        var zyklus = h('div', { cls: 'rm-zyklus', 'aria-hidden': 'true' }, [h('span', { text: '① Holen' }), h('span', { text: '② Dekodieren' }), h('span', { text: '③ Ausführen' })]);
        var erkl = h('div', { cls: 'rm-erklaerung', 'aria-live': 'polite' });
        var erklMax = 0;   // größte bisherige Höhe: das Feld wächst, schrumpft aber nicht (Knöpfe darunter springen nicht)
        var vorherBox = h('div', { cls: 'rm-vorher' });

        var kZurueck = h('button', { type: 'button', cls: 'knopf', text: '◀ Zurück', title: 'den letzten Schritt zurücknehmen' });
        var kTakt = h('button', { type: 'button', cls: 'knopf', text: '▶ Takt', title: 'eine Phase des Befehlszyklus' });
        var kBefehl = h('button', { type: 'button', cls: 'knopf', text: '▶▶ Befehl', title: 'einen ganzen Befehl ausführen' });
        var kStart = h('button', { type: 'button', cls: 'knopf voll', text: '⏵ Start' });
        var kReset = h('button', { type: 'button', cls: 'knopf', text: '⟲ Zurücksetzen' });
        var vbTitel = h('b');
        var vbSchliessen = h('button', { type: 'button', cls: 'knopf', text: '✕ Schließen', title: 'Vollbild schließen (Esc)' });
        var vbProxies = [[kZurueck, '◀ Zurück'], kompakt ? null : [kTakt, '▶ Takt'], [kBefehl, '▶▶ Befehl'], [kReset, '⟲ Zurücksetzen']].filter(Boolean).map(function (p) {
            var b = h('button', { type: 'button', cls: 'knopf', text: p[1], title: p[0].title || '' });
            b.addEventListener('click', function () { p[0].click(); });
            return { b: b, orig: p[0] };
        });
        var vbLeiste = h('div', { cls: 'rm-vb-leiste' }, [vbTitel].concat(vbProxies.map(function (p) { return p.b; })).concat([vbSchliessen]));
        var tempo = h('select', { 'aria-label': 'Tempo' });
        TEMPI.forEach(function (t, i) { tempo.appendChild(h('option', { value: String(i), text: t.label })); });
        tempo.value = kompakt ? '2' : '1';
        var cbVorher = h('input', { type: 'checkbox' }), cbProt = h('input', { type: 'checkbox' });
        var zaehler = h('span', { cls: 'rm-zaehler' });
        var leiste = h('div', { cls: 'rm-leiste' }, [kZurueck, kompakt ? null : kTakt, kBefehl, kStart, kReset,
            h('label', {}, ['Tempo ', tempo]),
            h('label', { title: 'Vor jedem Befehl Akkumulator und Befehlszähler vorhersagen' }, [cbVorher, '🔮 Vorhersagen']),
            h('label', {}, [cbProt, 'Protokoll']), zaehler]);
        var kTest = null, testBox = h('div', { cls: 'rm-tests', 'aria-live': 'polite' });
        if (tests.length) {
            kTest = h('button', { type: 'button', cls: 'knopf', text: '✔ Testen (' + tests.length + ' Fälle)' });
            leiste.insertBefore(kTest, zaehler);
        }
        var protBox = h('div', { cls: 'rm-protokoll' });
        var maschinenSpalte = h('div', {}, [maschine, zyklus, erkl, vorherBox, leiste, testBox, protBox]);
        box.appendChild(kopf);
        box.appendChild(h('div', { cls: 'rm-raster' }, [editorSpalte, maschinenSpalte]));

        // --- Logik ---
        function sichern() {
            if (nurLesen) return;
            speichern(id, { text: text.value, daten: stand.daten, zellen: zellenAnzeige });
        }
        function stopp() { laeuft = false; clearTimeout(timer); kStart.textContent = '⏵ Start'; }
        function merke() {
            verlauf.push(m.abbild());
            if (verlauf.length > VERLAUF_MAX) verlauf.shift();
        }
        function vbTaste(e) { if (e.key === 'Escape') vollbildZu(); }
        function vollbildZu() {
            if (!vb) return;
            vbPlatz.parentNode.replaceChild(vb, vbPlatz);
            vbRahmen.remove(); vbHintergrund.remove();
            document.body.classList.remove('rm-vb-offen');
            document.removeEventListener('keydown', vbTaste);
            vb = null;
            kEdGross.textContent = '⤢ Groß'; kSpGross.textContent = '⤢';
            zeichne();
        }
        function vollbildAuf(el, titel) {
            vollbildZu();
            vb = el;
            vbTitel.textContent = titel;
            vbPlatz = h('div', { cls: 'rm-vb-platz' });
            vbPlatz.style.minHeight = el.offsetHeight + 'px';
            el.parentNode.replaceChild(vbPlatz, el);
            vbHintergrund = h('div', { cls: 'rm-vb-hintergrund' });
            vbHintergrund.addEventListener('click', vollbildZu);
            vbRahmen = h('div', { cls: 'rm rm-vollbild' + (kompakt ? ' kompakt' : ''), role: 'dialog', 'aria-label': titel }, [vbLeiste, el]);
            document.body.appendChild(vbHintergrund);
            document.body.appendChild(vbRahmen);
            document.body.classList.add('rm-vb-offen');
            document.addEventListener('keydown', vbTaste);
            if (el === editorSpalte) kEdGross.textContent = '⤡ Klein'; else kSpGross.textContent = '⤡';
            zeichne();
            vbSchliessen.focus();
        }
        function zurueck() {
            stopp();
            if (!verlauf.length) return;
            m.zurueck(verlauf.pop());
            m.binaer = binaer;
            vorherBox.textContent = '';
            zeichne();
        }
        function uebersetzen() {
            stopp();
            asm = assembliere(text.value);
            m = new Maschine(asm.programm, stand.daten);
            m.binaer = binaer;
            verlauf = [];
            vorherBox.textContent = '';
            fehlerBox.textContent = '';
            if (asm.fehler.length) {
                asm.fehler.slice(0, 4).forEach(function (f) { fehlerBox.appendChild(h('div', { text: 'Zeile ' + (f.zeile + 1) + ': ' + f.text })); });
                if (asm.fehler.length > 4) fehlerBox.appendChild(h('div', { text: '… und ' + (asm.fehler.length - 4) + ' weitere Fehler.' }));
            } else {
                var belegt = Object.keys(stand.daten).map(Number).filter(function (a) { return a < asm.programm.length; });
                if (belegt.length) fehlerBox.appendChild(h('div', { text: 'Achtung: Das Programm reicht bis Zelle ' + (asm.programm.length - 1) + ' und überschreibt die Datenzelle ' + belegt[0] + '.' }));
                if (!asm.programm.length) fehlerBox.appendChild(h('div', { text: 'Noch kein Befehl im Programm.' }));
            }
            testBox.textContent = '';
            zeichne();
        }
        function bereit() { return asm && !asm.fehler.length && asm.programm.length; }

        function datenAdressen() {
            var s = {};
            leseBereich(zellenAnzeige).forEach(function (a) { s[a] = 1; });
            Object.keys(stand.daten).forEach(function (a) { s[a] = 1; });
            if (asm) asm.programm.forEach(function (b) { if (BEFEHLE[b.befehl].art === 'adr' && b.operand >= asm.programm.length) s[b.operand] = 1; });
            tests.forEach(function (t) { Object.keys(t.ein).concat(Object.keys(t.aus)).forEach(function (a) { s[a] = 1; }); });
            return Object.keys(s).map(Number).filter(function (a) { return !asm || a >= asm.programm.length; }).sort(function (a, b) { return a - b; });
        }

        function zeichneRinne() {
            var zeilen = text.value.split('\n');
            text.rows = Math.max(8, Math.min(60, zeilen.length + 1));
            var fehlerZeilen = {};
            (asm ? asm.fehler : []).forEach(function (f) { fehlerZeilen[f.zeile] = 1; });
            rinne.textContent = zeilen.map(function (z, i) {
                if (fehlerZeilen[i]) return '⚠';
                var a = asm && asm.zeilenAdresse[i];
                if (a === null || a === undefined) return '';
                var zeiger = m && m.status === 'bereit' && m.BZ === a ? '▶' : '';
                return zeiger + a;
            }).join('\n');
        }

        function zeichneSpeicher() {
            zellen.textContent = '';
            if (vb === speicher) { zeichneDump(); return; }
            var tab = h('table'), tb = h('tbody');
            tab.appendChild(tb);
            var frei = m.status === 'bereit' && m.schritte === 0 && m.phase === 0 && !laeuft;
            var spalten = binaer ? '4' : '3';
            tb.appendChild(h('tr', { cls: 'trenner' }, [h('td', { colspan: spalten, text: 'Programm' })]));
            var n = asm.programm.length;
            for (var a = 0; a < Math.max(n, 1); a++) {
                var inh = m.mem[a];
                var tr = h('tr', {}, [h('td', { cls: 'adr', text: String(a) }), h('td', { cls: 'inh', text: n ? befehlText(inh) : '–' }),
                    binaer && n ? fuelleBits(h('td', { cls: 'bits' }), inh) : binaer ? h('td') : null,
                    h('td', { cls: 'marke', text: asm.programm[a] && asm.programm[a].marken.length ? asm.programm[a].marken.join(', ') : '' })]);
                if (m.status === 'bereit' && m.BZ === a && n) tr.classList.add('bz');
                if (m.zugriff === a) tr.classList.add('zugriff');
                if (m.zeiger === a) tr.classList.add('zeiger');
                if (m.geaendert[a]) tr.classList.add('geaendert');
                tb.appendChild(tr);
            }
            tb.appendChild(h('tr', { cls: 'trenner' }, [h('td', { colspan: spalten, text: 'Daten' })]));
            datenAdressen().forEach(function (a) {
                var inh = m.mem[a], zelle;
                if (typeof inh === 'number') {
                    zelle = h('input', { type: 'text', inputmode: 'numeric', value: String(inh), 'aria-label': 'Inhalt von Zelle ' + a });
                    if (!frei) zelle.disabled = true;
                    zelle.addEventListener('change', function () {
                        var v = parseInt(zelle.value, 10);
                        if (isNaN(v)) v = 0;
                        v = Math.max(MINW, Math.min(MAXW, v));
                        zelle.value = String(v);
                        stand.daten[a] = v;
                        m.mem[a] = v;
                        verlauf = [];
                        sichern();
                        if (binaer) zeichneSpeicher();
                    });
                } else zelle = document.createTextNode(befehlText(inh));
                var tr = h('tr', {}, [h('td', { cls: 'adr', text: String(a) }), h('td', { cls: 'inh' }, [zelle]),
                    binaer ? fuelleBits(h('td', { cls: 'bits' }), inh) : null, h('td', { cls: 'marke' })]);
                if (m.zugriff === a) tr.classList.add('zugriff');
                if (m.zeiger === a) tr.classList.add('zeiger');
                if (m.geaendert[a]) tr.classList.add('geaendert');
                tb.appendChild(tr);
            });
            zellen.appendChild(tab);
            var z = zellen.querySelector('tr.bz');
            if (z && laeuft) { var o = z.offsetTop - zellen.clientHeight / 2; if (Math.abs(zellen.scrollTop - o) > zellen.clientHeight / 3) zellen.scrollTop = o; }
        }

        // große Ansicht: alle Zellen, ohne Einteilung in Programm und Daten
        function zeichneDump() {
            var dump = h('div', { cls: 'rm-dump' + (binaer ? ' mit-bits' : '') });
            for (var a = 0; a < GROESSE; a++) {
                var inh = m.mem[a];
                var d = h('div', { cls: 'rm-dz' }, [h('span', { cls: 'adr', text: String(a) }), h('span', { cls: 'inh' + (inh === 0 ? ' leer' : ''), text: befehlText(inh) })]);
                if (binaer) d.appendChild(fuelleBits(h('span', { cls: 'bits' }), inh));
                if (m.status === 'bereit' && m.BZ === a) d.classList.add('bz');
                if (m.zugriff === a) d.classList.add('zugriff');
                if (m.zeiger === a) d.classList.add('zeiger');
                if (m.geaendert[a]) d.classList.add('geaendert');
                dump.appendChild(d);
            }
            zellen.appendChild(dump);
        }

        function halteHoehe() {
            erkl.style.minHeight = erklMax ? erklMax + 'px' : '';
            var hh = erkl.offsetHeight;
            if (hh > erklMax) { erklMax = hh; erkl.style.minHeight = hh + 'px'; }
        }
        window.addEventListener('resize', function () { erklMax = 0; erkl.style.minHeight = ''; halteHoehe(); });

        function setzeWert(el, wert, neu) {
            el.textContent = wert;
            el.classList.toggle('neu', !!neu);
        }

        function zeichne() {
            zeichneRinne();
            var ok = bereit();
            [kTakt, kBefehl, kStart].forEach(function (k) { k.disabled = !ok || m.status !== 'bereit'; });
            if (laeuft) kStart.disabled = false;
            kReset.disabled = !ok;
            kZurueck.disabled = !ok || !verlauf.length;
            vbProxies.forEach(function (p) { p.b.disabled = p.orig.disabled; });
            brBits.textContent = '';
            if (kTest) kTest.disabled = !ok || laeuft;
            if (!ok) {
                zellen.textContent = '';
                erkl.className = 'rm-erklaerung fehler';
                erkl.textContent = asm && asm.fehler.length ? 'Das Programm enthält Fehler (links). Erst wenn alle behoben sind, kommt es in den Speicher.' : 'Schreibe links ein Programm.';
                setzeWert(rBZ.wert, '–'); setzeWert(rBR.wert, '–'); setzeWert(rA.wert, '–');
                ['N', 'Z', 'O'].forEach(function (f) { flags[f].wert.textContent = '–'; flags[f].el.classList.remove('an'); });
                [bAdr, bSteuer, bDaten].forEach(function (b) { b.el.classList.remove('an'); b.last.textContent = ''; });
                zaehler.textContent = '';
                protBox.textContent = '';
                return;
            }
            setzeWert(rBZ.wert, String(m.BZ), m.neu.BZ);
            setzeWert(rBR.wert, m.BR === null ? '–' : befehlText(m.BR), m.neu.BR);
            setzeWert(rA.wert, String(m.A), m.neu.A);
            ['N', 'Z', 'O'].forEach(function (f) {
                flags[f].wert.textContent = String(m[f]);
                flags[f].el.classList.toggle('an', m[f] === 1);
            });
            alu.textContent = m.alu;
            var b = m.bus;
            bAdr.el.classList.toggle('an', !!b);
            bSteuer.el.classList.toggle('an', !!b);
            bDaten.el.classList.toggle('an', !!b);
            bAdr.last.textContent = b ? String(b.adr) : '';
            bAdr.pfeil.textContent = b ? '→' : '';
            bSteuer.last.textContent = b ? b.steuer : '';
            bSteuer.pfeil.textContent = b ? '→' : '';
            bDaten.last.textContent = b ? b.daten : '';
            bDaten.pfeil.textContent = b ? (b.richtung === 'cpu' ? '←' : '→') : '';
            Array.prototype.forEach.call(zyklus.children, function (s, i) { s.classList.toggle('an', m.letztePhase === i && m.status !== 'fehler'); });
            erkl.className = 'rm-erklaerung' + (m.status === 'fehler' ? ' fehler' : m.status === 'fertig' ? ' fertig' : '');
            erkl.textContent = m.meldung;
            if (m.status !== 'fehler' && m.O === 1 && m.neu.SR) {
                erkl.appendChild(document.createTextNode(' '));
                erkl.appendChild(h('a', { href: ZK_URL, target: '_blank', rel: 'noopener', cls: 'rm-warum', text: '❓ Warum ein falscher, oft negativer Wert? → Zweierkomplement (Exkurs E.4)' }));
            }
            if (binaer && m.BR !== null) fuelleBits(brBits, m.BR);
            halteHoehe();
            zeichneSpeicher();
            zaehler.textContent = 'Befehle: ' + m.schritte + (kompakt ? '' : ' · Takte: ' + m.takte) + (vorher.gesamt ? ' · Vorhersagen: ' + vorher.richtig + '/' + vorher.gesamt : '');
            zeichneProtokoll();
        }

        function zeichneProtokoll() {
            protBox.textContent = '';
            if (!cbProt.checked) return;
            var tab = h('table', {}, [h('thead', {}, [h('tr', {}, ['Nr.', 'Zelle', 'Befehl', 'A', 'N', 'Z', 'O', 'BZ danach', 'Speicher'].map(function (t) { return h('th', { text: t }); }))])]);
            var tb = h('tbody');
            m.protokoll.forEach(function (p) {
                tb.appendChild(h('tr', {}, [p.nr, p.adr, p.text, p.A, p.N, p.Z, p.O, p.BZ, p.aenderung].map(function (t, i) {
                    return h('td', { text: String(t), cls: i === 7 && p.sprung ? 'sprung' : '' });
                })));
            });
            tab.appendChild(tb);
            protBox.appendChild(tab);
            protBox.scrollTop = protBox.scrollHeight;
        }

        function schritt(nurTakt) {
            if (vorher.an && m.phase === 0 && m.status === 'bereit' && !laeuft) { frageVorher(); return; }
            merke();
            if (nurTakt) m.takt(); else m.befehl();
            zeichne();
        }

        function frageVorher() {
            vorherBox.textContent = '';
            var naechste = m.mem[m.BZ];
            var eA = h('input', { type: 'text', inputmode: 'numeric', 'aria-label': 'Akkumulator danach' });
            var eBZ = h('input', { type: 'text', inputmode: 'numeric', 'aria-label': 'Befehlszähler danach' });
            var pruef = h('button', { type: 'button', cls: 'knopf', text: 'Prüfen und ausführen' });
            vorherBox.appendChild(h('div', {}, [h('strong', { text: '🔮 Nächster Befehl: ' }), 'Zelle ' + m.BZ + ': ' + befehlText(naechste) + '. Was steht danach im Akkumulator und im Befehlszähler?']));
            vorherBox.appendChild(h('div', { cls: 'zeile' }, [h('label', {}, ['A = ', eA]), h('label', {}, ['BZ = ', eBZ]), pruef]));
            eA.focus();
            function los() {
                var k = m.klon();
                k.befehl();
                var okA = parseInt(eA.value, 10) === k.A, okBZ = parseInt(eBZ.value, 10) === k.BZ;
                if (k.status === 'fehler') { okA = okBZ = true; }
                vorher.gesamt++;
                if (okA && okBZ) vorher.richtig++;
                merke();
                m.befehl();
                zeichne();
                vorherBox.textContent = '';
                var r = h('div', { cls: 'rueck ' + (okA && okBZ ? 'ok' : 'nein') });
                r.textContent = (okA && okBZ ? '✓ Richtig vorhergesagt: ' : '✗ Nicht ganz: ') + 'A = ' + m.A + (okA ? ' ✓' : ' (du: ' + (eA.value || '–') + ')') + ', BZ = ' + m.BZ + (okBZ ? ' ✓' : ' (du: ' + (eBZ.value || '–') + ')') + '.';
                vorherBox.appendChild(r);
            }
            pruef.addEventListener('click', los);
            [eA, eBZ].forEach(function (e) { e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); los(); } }); });
        }

        function tick() {
            if (!laeuft) return;
            var t = TEMPI[+tempo.value];
            if (t.sofort) {
                merke();
                m.lauf(LIMIT_SOFORT);
                stopp();
                if (m.status === 'bereit') m.meldung = 'Nach ' + LIMIT_SOFORT.toLocaleString('de-DE') + ' Befehlen angehalten. Läuft das Programm in einer Endlosschleife?';
                zeichne();
                return;
            }
            merke();
            if (t.takt) m.takt(); else m.befehl();
            if (m.status !== 'bereit') { stopp(); zeichne(); return; }
            if (m.schritte - startSchritte >= LIMIT_LAUF) {
                stopp();
                m.meldung = 'Schon ' + LIMIT_LAUF.toLocaleString('de-DE') + ' Befehle ausgeführt: angehalten. Endlosschleife? Mit „Start“ geht es weiter.';
                zeichne();
                return;
            }
            zeichne();
            timer = setTimeout(tick, t.ms);
        }

        function testen() {
            stopp();
            testBox.textContent = '';
            var tab = h('table', {}, [h('thead', {}, [h('tr', {}, ['Eingabe', 'erwartet', 'erhalten', ''].map(function (t) { return h('th', { text: t }); }))])]);
            var tb = h('tbody'), alle = 0;
            tests.forEach(function (t) {
                var d = Object.assign({}, stand.daten, t.ein);
                var k = new Maschine(asm.programm, d);
                k.lauf(LIMIT_SOFORT);
                var erhalten = {}, ok = k.status === 'fertig';
                Object.keys(t.aus).forEach(function (a) {
                    erhalten[a] = k.mem[a];
                    if (k.mem[a] !== t.aus[a]) ok = false;
                });
                if (ok) alle++;
                var meldung = k.status === 'fehler' ? 'Fehler: ' + k.meldung.replace(/^[①②③] \w+: /, '') : k.status === 'bereit' ? 'kein HOLD erreicht (Endlosschleife?)' : zellText(erhalten);
                tb.appendChild(h('tr', { cls: ok ? 'ok' : 'nein' }, [h('td', { text: zellText(t.ein) }), h('td', { text: zellText(t.aus) }), h('td', { text: meldung }), h('td', { text: ok ? '✓' : '✗' })]));
            });
            tab.appendChild(tb);
            testBox.appendChild(h('div', { cls: 'rueck ' + (alle === tests.length ? 'ok' : 'nein'), text: alle === tests.length ? '✓ Alle ' + tests.length + ' Testfälle bestanden.' : alle + ' von ' + tests.length + ' Testfällen bestanden.' }));
            testBox.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        }

        // --- Ereignisse ---
        var verzoegerung = null;
        text.addEventListener('input', function () {
            stopp();
            zeichneRinne();
            clearTimeout(verzoegerung);
            verzoegerung = setTimeout(function () { uebersetzen(); sichern(); }, 350);
        });
        text.addEventListener('keydown', function (e) {
            if (e.key === 'Tab' && !e.shiftKey && !nurLesen) {
                e.preventDefault();
                var s = text.selectionStart;
                text.setRangeText('\t', s, text.selectionEnd, 'end');
                text.dispatchEvent(new Event('input'));
            }
        });
        kZurueck.addEventListener('click', zurueck);
        kEdGross.addEventListener('click', function () { if (vb === editorSpalte) vollbildZu(); else vollbildAuf(editorSpalte, 'Programm'); });
        kSpGross.addEventListener('click', function () { if (vb === speicher) vollbildZu(); else vollbildAuf(speicher, 'Speicher: alle 256 Zellen'); });
        vbSchliessen.addEventListener('click', vollbildZu);
        kBits.addEventListener('click', function () {
            binaer = !binaer;
            if (m) m.binaer = binaer;
            kBits.classList.toggle('an', binaer);
            kBits.setAttribute('aria-pressed', String(binaer));
            box.classList.toggle('rm-binaer', binaer);
            zeichne();
        });
        kTakt.addEventListener('click', function () { stopp(); schritt(true); });
        kBefehl.addEventListener('click', function () { stopp(); schritt(false); });
        kStart.addEventListener('click', function () {
            if (laeuft) { stopp(); zeichne(); return; }
            vorherBox.textContent = '';
            laeuft = true; startSchritte = m.schritte; kStart.textContent = '⏸ Stopp';
            tick();
        });
        kReset.addEventListener('click', function () { stopp(); m.reset(); verlauf = []; vorherBox.textContent = ''; zeichne(); });
        tempo.addEventListener('change', function () { if (laeuft) { clearTimeout(timer); tick(); } });
        cbVorher.addEventListener('change', function () { vorher.an = cbVorher.checked; vorherBox.textContent = ''; if (vorher.an) { stopp(); if (m && m.status === 'bereit') { if (m.phase !== 0) { merke(); m.befehl(); zeichne(); } frageVorher(); } } });
        cbProt.addEventListener('change', zeichneProtokoll);
        if (kTest) kTest.addEventListener('click', testen);
        zurueckOriginal.addEventListener('click', function () {
            if (text.value !== original.text && !window.confirm('Dein Programm wird durch das Ausgangsprogramm ersetzt. Fortfahren?')) return;
            text.value = original.text;
            stand = { text: original.text, daten: Object.assign({}, original.daten) };
            zellenAnzeige = zellenStandard;
            loeschen(id);
            uebersetzen();
        });
        if (beispielWahl) beispielWahl.addEventListener('change', function () {
            var b = BEISPIELE[+beispielWahl.value];
            beispielWahl.value = '';
            if (!b) return;
            if (text.value.trim() && text.value !== original.text && !window.confirm('Dein Programm wird durch das Beispiel „' + b.name + '“ ersetzt. Fortfahren?')) return;
            text.value = b.text;
            stand = { text: b.text, daten: Object.assign({}, b.daten) };
            zellenAnzeige = b.zellen;
            uebersetzen();
            sichern();
        });

        uebersetzen();
    }

    // Befehlstabelle: data-rm-befehlssatz="LOAD,…,INDIREKT" (ohne Liste: alle), data-opcodes = Spalte Maschinencode
    function befehlssatz(el) {
        var liste = (el.getAttribute('data-rm-befehlssatz') || '').split(',').map(function (s) { return s.trim().toUpperCase(); }).filter(Boolean);
        if (!liste.length) liste = REIHENFOLGE.concat(['INDIREKT']);
        var mitCode = el.hasAttribute('data-opcodes');
        var kopf = ['Befehl', 'Kurz', 'Bedeutung'].concat(mitCode ? ['Maschinencode'] : []);
        var tab = h('table', { cls: 'rm-tab befehlstab' }, [h('thead', {}, [h('tr', {}, kopf.map(function (t) { return h('th', { text: t }); }))])]);
        var tb = h('tbody');
        function code(op, modus) { return h('td', { cls: 'bits' }, [h('span', { cls: 'b-op', text: op }), h('span', { cls: 'b-mod', text: modus }), h('span', { cls: 'b-arg', text: modus === '' ? '' : '…' })]); }
        liste.forEach(function (b) {
            if (b === 'INDIREKT') {
                tb.appendChild(h('tr', { cls: 'indirekt' }, [h('td', { text: 'LOAD (x) …' }), h('td', { text: 'A ← ((x))' }),
                    h('td', { text: 'indirekt: In Zelle x steht nicht der Wert, sondern die Adresse der Zelle, mit der gearbeitet wird. Beispiel: Steht in Zelle 100 die Zahl 105, lädt LOAD (100) den Inhalt von Zelle 105. Geht ebenso mit STORE, ADD, SUB, MUL, DIV, MOD und CMP.' })].concat(mitCode ? [h('td', { cls: 'bits' }, ['Opcode wie oben, Art ', h('span', { cls: 'b-mod', text: '10' })])] : [])));
                return;
            }
            var d = BEFEHLE[b];
            if (!d) return;
            var op = { adr: ' x', zahl: ' n', ziel: ' z', keiner: '' }[d.art];
            var zeile = [h('td', { text: b + op }), h('td', { text: d.kurz }), h('td', { text: d.text })];
            if (mitCode) {
                var mc = maschinencode({ befehl: b, operand: d.art === 'keiner' ? null : 0, indirekt: false });
                zeile.push(code(mc.op, mc.modus));
            }
            tb.appendChild(h('tr', {}, zeile));
        });
        tab.appendChild(tb);
        el.appendChild(h('div', { cls: 'tab-scroll' }, [tab]));
        if (mitCode) el.appendChild(h('p', { cls: 'rm-code-legende' }, ['Ein Befehl belegt eine Speicherzelle mit 16 Bit: ', h('span', { cls: 'b-op', text: '4 Bit Opcode' }), ' (was?), ',
            h('span', { cls: 'b-mod', text: '2 Bit Adressierungsart' }), ' (00 Adresse, 01 Zahl, 10 indirekt), ', h('span', { cls: 'b-arg', text: '10 Bit Operand' }),
            ' (Adresse oder Zahl im Zweierkomplement, −512 bis 511). LOAD, LOADI und LOAD (x) sind also derselbe Opcode mit verschiedener Adressierungsart.']));
    }

    // für Tests (test-registermaschine.html) erreichbar
    window.Registermaschine = { assembliere: assembliere, Maschine: Maschine, befehlText: befehlText, leseTests: leseTests, BEFEHLE: BEFEHLE, maschinencode: maschinencode, bits: bits };

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('[data-rm]').forEach(simulator);
        document.querySelectorAll('[data-rm-befehlssatz]').forEach(befehlssatz);
    });
})();

/*
 * Nerd-Quiz Informatik 13 – Spiellogik
 *
 * Ratespiel mit Punktebrett für 2 bis 4 Teams, gedacht für den Beamer; die Lehrkraft bedient und wertet.
 * Fragen in fragen.js (window.NERDQUIZ_KATEGORIEN), davon werden fünf Kategorien gespielt (5 × 5 = 25 Fragen).
 *
 * Regeln:
 *   - Das Team am Zug wählt eine Frage. Richtig: + Wert, falsch (oder keine Antwort): − Wert, auch ins Minus.
 *   - Nach einer falschen Antwort darf jedes andere Team einmal „abstauben“: richtig + halber Wert, falsch − halber Wert.
 *     Es geht weiter, bis ein Team richtig liegt, alle versucht haben oder niemand mehr will.
 *   - Halbzeit: Sobald die Hälfte der Fragen (abgerundet, also 12 von 25) gespielt ist, zählen alle übrigen doppelt.
 *   - Wer als Nächstes wählt: reihum (Standard) oder das Team, das zuletzt richtig geantwortet hat.
 *
 * Stand und Verlauf (für „Rückgängig“) nur im Browser: localStorage 'nerdQuiz13'. Keine Abhängigkeiten.
 */
(function () {
    'use strict';

    var KEY = 'nerdQuiz13';
    var FARBEN = ['#22d3ee', '#f472b6', '#a3e635', '#fbbf24'];
    var BASIS = [100, 200, 300, 400, 500];
    var KATS = window.NERDQUIZ_KATEGORIEN || [];
    var ANZAHL_KAT = 5;
    var MAX_VERLAUF = 60;

    var S = null;          // Spielstand
    var verlauf = [];      // frühere Stände als JSON (Rückgängig)
    var uhr = { rest: 0, laeuft: false, id: null };
    var spickOffen = false;
    var letzteAnsicht = null;   // Lösungsblatt für die Lehrkraft (nur Anzeige, nicht im Spielstand)

    function $(sel, el) { return (el || document).querySelector(sel); }
    function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
    function esc(t) {
        return String(t).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function kat(id) { for (var i = 0; i < KATS.length; i++) if (KATS[i].id === id) return KATS[i]; return null; }
    function gesamt() { return S.kategorien.length * BASIS.length; }
    function halbzeit() { return Math.floor(gesamt() / 2); }
    function faktor() { return S.gespielt >= halbzeit() ? 2 : 1; }
    function vz(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n); }
    function punkteText(n) { return (n < 0 ? '−' : '') + Math.abs(n); }

    // ---------- Speichern ----------
    function speichern() {
        try { localStorage.setItem(KEY, JSON.stringify({ s: S, verlauf: verlauf })); } catch (e) { /* privat, voll */ }
    }
    function laden() {
        try {
            var d = JSON.parse(localStorage.getItem(KEY) || 'null');
            if (d && d.s && d.s.v === 1) { S = d.s; verlauf = d.verlauf || []; return true; }
        } catch (e) { /* defekt: neu */ }
        return false;
    }
    function merken() {
        verlauf.push(JSON.stringify(S));
        if (verlauf.length > MAX_VERLAUF) verlauf.shift();
    }
    function aendern(fn) { merken(); fn(); speichern(); zeigen(); }

    // ---------- Einrichten ----------
    var einr = { teams: 3, namen: ['Team Bit', 'Team Byte', 'Team Pixel', 'Team Qubit'], kategorien: null, modus: 'reihum', timer: 30 };

    function einrichtungUebernehmen() {   // Werte aus dem letzten Spiel vorbelegen
        if (!S) return;
        einr.teams = S.teams.length;
        S.teams.forEach(function (t, i) { einr.namen[i] = t.name; });
        einr.kategorien = S.kategorien.slice();
        einr.modus = S.modus; einr.timer = S.timer;
    }

    function einrichtungAufbauen() {
        if (!einr.kategorien) einr.kategorien = KATS.filter(function (k) { return k.standard; }).map(function (k) { return k.id; });

        // Teams
        var anz = $('#nqTeamAnzahl');
        anz.innerHTML = '';
        [2, 3, 4].forEach(function (n) {
            var b = document.createElement('button');
            b.type = 'button'; b.textContent = n + ' Teams'; b.className = 'nq-wahl' + (n === einr.teams ? ' an' : '');
            b.addEventListener('click', function () { formularLesen(); einr.teams = n; einrichtungAufbauen(); });
            anz.appendChild(b);
        });
        var namen = $('#nqTeamNamen');
        namen.innerHTML = '';
        for (var i = 0; i < einr.teams; i++) {
            (function (i) {
                var l = document.createElement('label');
                l.className = 'nq-name';
                l.style.setProperty('--team', FARBEN[i]);
                l.innerHTML = '<span class="nq-punkt"></span>';
                var inp = document.createElement('input');
                inp.type = 'text'; inp.maxLength = 20; inp.value = einr.namen[i];
                inp.setAttribute('aria-label', 'Name von Team ' + (i + 1));
                inp.addEventListener('input', function () { einr.namen[i] = inp.value; });
                l.appendChild(inp);
                namen.appendChild(l);
            })(i);
        }

        // Kategorien
        var liste = $('#nqKatWahl');
        liste.innerHTML = '';
        KATS.forEach(function (k) {
            var l = document.createElement('label');
            l.className = 'nq-katwahl';
            var cb = document.createElement('input');
            cb.type = 'checkbox'; cb.checked = einr.kategorien.indexOf(k.id) >= 0;
            cb.addEventListener('change', function () {
                einr.kategorien = KATS.filter(function (x, j) { return $$('input', liste)[j].checked; }).map(function (x) { return x.id; });
                katZaehler();
            });
            l.appendChild(cb);
            var s = document.createElement('span');
            s.innerHTML = '<b>' + k.emoji + ' ' + k.titel + '</b><small>' + esc(k.thema) + '</small>';
            l.appendChild(s);
            liste.appendChild(l);
        });
        katZaehler();

        $$('input[name="nqModus"]').forEach(function (r) { r.checked = r.value === einr.modus; });
        $('#nqTimer').value = String(einr.timer);

        var weiter = $('#nqWeiterspielen');
        weiter.hidden = !(S && !S.ende && S.gespielt > 0);
        if (!weiter.hidden) {
            $('#nqWeiterText').textContent = 'Frage ' + S.gespielt + ' von ' + gesamt() + ' gespielt · ' +
                S.teams.map(function (t) { return t.name + ' ' + punkteText(t.punkte); }).join(' · ');
        }
    }

    function katZaehler() {
        var n = einr.kategorien.length;
        var z = $('#nqKatZahl');
        z.textContent = n + ' von ' + ANZAHL_KAT + ' gewählt';
        z.classList.toggle('fehler', n !== ANZAHL_KAT);
        $('#nqStart').disabled = n !== ANZAHL_KAT;
    }

    function formularLesen() {
        einr.modus = ($('input[name="nqModus"]:checked') || {}).value || 'reihum';
        einr.timer = parseInt($('#nqTimer').value, 10) || 0;
    }

    function spielStarten() {
        if (einr.kategorien.length !== ANZAHL_KAT) return;
        formularLesen();
        if (S && !S.ende && S.gespielt > 0 &&
            !confirm('Das angefangene Spiel wird dabei gelöscht. Neues Spiel starten?')) return;
        S = {
            v: 1,
            teams: einr.namen.slice(0, einr.teams).map(function (n, i) {
                return { name: (n || '').trim() || 'Team ' + (i + 1), punkte: 0 };
            }),
            kategorien: einr.kategorien.slice(),
            modus: einr.modus,
            timer: einr.timer,
            amZug: 0,
            gespielt: 0,
            felder: {},          // 'k:i' -> { wert, ereignisse: [{t, d}] }
            offen: null,         // laufende Frage
            halbzeitGesehen: false,
            ende: false,
            korrektur: false,
            ansicht: 'brett'     // oder 'einrichten'
        };
        verlauf = [];
        speichern();
        zeigen();
    }

    // ---------- Spielzüge ----------
    function frageOeffnen(k, i) {
        if (S.offen || S.felder[k + ':' + i]) return;
        aendern(function () {
            S.offen = { k: k, i: i, wert: BASIS[i] * faktor(), doppelt: faktor() === 2, phase: 'frage',
                        waehler: S.amZug, versucht: [], ereignisse: [], richtig: null };
        });
        uhrStarten();
    }

    function werten(team, richtig) {
        var o = S.offen;
        if (!o || o.phase === 'loesung') return;
        aendern(function () {
            var halb = o.phase === 'abstauben';
            var d = (halb ? o.wert / 2 : o.wert) * (richtig ? 1 : -1);
            S.teams[team].punkte += d;
            o.ereignisse.push({ t: team, d: d });
            o.versucht.push(team);
            if (richtig) { o.richtig = team; o.phase = 'loesung'; }
            else if (o.versucht.length >= S.teams.length) o.phase = 'loesung';
            else o.phase = 'abstauben';
        });
        if (S.offen.phase === 'abstauben') uhrStarten(); else uhrStoppen();
    }

    function aufloesen() {   // niemand (mehr) will abstauben
        if (!S.offen || S.offen.phase === 'loesung') return;
        aendern(function () { S.offen.phase = 'loesung'; });
        uhrStoppen();
    }

    function ohneWertung() {
        if (!S.offen || S.offen.ereignisse.length) return;
        if (!confirm('Frage ohne Wertung schließen? Sie zählt dann als gespielt, niemand bekommt Punkte.')) return;
        aendern(function () { S.offen.phase = 'loesung'; S.offen.ohneWertung = true; });
        uhrStoppen();
    }

    function zurueckZumBrett() {
        var o = S.offen;
        if (!o || o.phase !== 'loesung') return;
        aendern(function () {
            S.felder[o.k + ':' + o.i] = { wert: o.wert, ereignisse: o.ereignisse, ohneWertung: !!o.ohneWertung };
            S.gespielt++;
            var n = S.teams.length;
            S.amZug = (S.modus === 'gewinner' && o.richtig !== null) ? o.richtig : (o.waehler + 1) % n;
            S.offen = null;
            if (S.gespielt >= gesamt()) S.ende = true;
        });
    }

    function amZugSetzen(t) {
        if (S.offen || S.amZug === t) return;
        aendern(function () { S.amZug = t; });
    }

    function korrigieren(t, d) {
        aendern(function () { S.teams[t].punkte += d; });
    }

    function rueckgaengig() {
        if (!verlauf.length) return;
        S = JSON.parse(verlauf.pop());
        speichern();
        uhrStoppen();
        zeigen();
    }

    // ---------- Uhr ----------
    function uhrStarten() {
        uhrStoppen();
        if (!S.timer) return;
        uhr.rest = S.timer;
        uhr.laeuft = true;
        uhr.id = setInterval(function () {
            if (!uhr.laeuft) return;
            uhr.rest = Math.max(0, uhr.rest - 0.25);
            uhrZeichnen();
            if (uhr.rest <= 0) { uhr.laeuft = false; }
        }, 250);
        uhrZeichnen();
    }
    function uhrStoppen() { if (uhr.id) clearInterval(uhr.id); uhr.id = null; uhr.laeuft = false; }
    function uhrZeichnen() {
        var box = $('#nqUhr');
        if (!box) return;
        if (!S || !S.timer || !S.offen || S.offen.phase === 'loesung') { box.hidden = true; return; }
        box.hidden = false;
        var anteil = uhr.rest / S.timer;
        $('.nq-uhr-balken i', box).style.width = (anteil * 100) + '%';
        $('.nq-uhr-zahl', box).textContent = uhr.rest > 0 ? Math.ceil(uhr.rest) + ' s' : 'Zeit!';
        box.classList.toggle('knapp', uhr.rest <= 5);
        box.classList.toggle('aus', uhr.rest <= 0);
        $('.nq-uhr-pause', box).textContent = uhr.laeuft ? '⏸' : '▶';
    }

    // ---------- Anzeige ----------
    function zeigen() {
        var ansicht = spickOffen ? 'spick' : (!S || S.ansicht === 'einrichten') ? 'einrichten' : S.ende ? 'ende' : 'brett';
        if (ansicht !== letzteAnsicht) { window.scrollTo(0, 0); letzteAnsicht = ansicht; }
        $('#nqEinrichten').hidden = ansicht !== 'einrichten';
        $('#nqBrett').hidden = ansicht !== 'brett';
        $('#nqEnde').hidden = ansicht !== 'ende';
        $('#nqSpick').hidden = ansicht !== 'spick';
        document.body.classList.toggle('nq-spick-modus', ansicht === 'spick');
        if (ansicht === 'einrichten') einrichtungAufbauen();
        if (ansicht === 'brett') { brettZeichnen(); frageZeichnen(); halbzeitPruefen(); }
        else { $('#nqFrage').hidden = true; $('#nqHalbzeit').hidden = true; }
        if (ansicht === 'ende') endeZeichnen();
        if (ansicht === 'spick') spickZeichnen();
        $('#nqUndo').disabled = !verlauf.length;
        $('#nqUndoEnde').disabled = !verlauf.length;
    }

    function brettZeichnen() {
        var brett = $('#nqGitter');
        brett.innerHTML = '';
        brett.style.setProperty('--spalten', S.kategorien.length);
        S.kategorien.forEach(function (id) {
            var k = kat(id), h = document.createElement('div');
            h.className = 'nq-kopf';
            h.innerHTML = '<span class="nq-emoji">' + k.emoji + '</span><b>' + k.titel + '</b><small>' + esc(k.thema) + '</small>';
            brett.appendChild(h);
        });
        var f = faktor();
        BASIS.forEach(function (w, i) {
            S.kategorien.forEach(function (id) {
                var feld = S.felder[id + ':' + i];
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'nq-feld' + (feld ? ' weg' : '') + (!feld && f === 2 ? ' doppelt' : '');
                if (feld) {
                    var gew = null;
                    feld.ereignisse.forEach(function (e) { if (e.d > 0) gew = e; });
                    b.innerHTML = gew
                        ? '<span class="nq-feld-team" style="--team:' + FARBEN[gew.t] + '">' + esc(S.teams[gew.t].name) + '</span><span class="nq-feld-klein">' + vz(gew.d) + '</span>'
                        : '<span class="nq-feld-klein">' + (feld.ohneWertung ? 'ohne Wertung' : 'niemand') + '</span>';
                    b.disabled = true;
                    b.setAttribute('aria-label', kat(id).titel.replace(/&shy;/g, '') + ', ' + w + ': gespielt');
                } else {
                    b.textContent = w * f;
                    b.setAttribute('aria-label', kat(id).titel.replace(/&shy;/g, '') + ' für ' + (w * f) + ' Punkte');
                    b.addEventListener('click', function () { frageOeffnen(id, i); });
                }
                brett.appendChild(b);
            });
        });

        // Stand
        var hz = halbzeit(), st = $('#nqStatus');
        if (S.gespielt < hz) {
            var rest = hz - S.gespielt;
            st.innerHTML = 'Frage <b>' + (S.gespielt + 1) + '</b> von ' + gesamt() + ' · noch ' + rest +
                (rest === 1 ? ' Frage' : ' Fragen') + ' bis zur Halbzeit, danach zählt alles <b>doppelt</b>';
            st.classList.remove('doppelt');
        } else {
            st.innerHTML = '<b>×2</b> Doppelte Punkte · Frage <b>' + Math.min(S.gespielt + 1, gesamt()) + '</b> von ' + gesamt();
            st.classList.add('doppelt');
        }

        // Teams
        var leiste = $('#nqTeams');
        leiste.innerHTML = '';
        leiste.classList.toggle('korrektur', !!S.korrektur);
        S.teams.forEach(function (t, i) {
            var d = document.createElement('div');
            d.className = 'nq-team' + (i === S.amZug ? ' amzug' : '');
            d.style.setProperty('--team', FARBEN[i]);
            d.innerHTML = '<button type="button" class="nq-team-name" title="Dieses Team ist am Zug">' + esc(t.name) +
                '<span class="nq-zug">am Zug</span></button>' +
                '<div class="nq-team-punkte' + (t.punkte < 0 ? ' minus' : '') + '">' + punkteText(t.punkte) + '</div>' +
                '<div class="nq-team-korr"><button type="button" data-d="-50">−50</button><button type="button" data-d="50">+50</button></div>';
            $('.nq-team-name', d).addEventListener('click', function () { amZugSetzen(i); });
            $$('.nq-team-korr button', d).forEach(function (b) {
                b.addEventListener('click', function () { korrigieren(i, parseInt(b.getAttribute('data-d'), 10)); });
            });
            leiste.appendChild(d);
        });
        $('#nqKorrektur').classList.toggle('an', !!S.korrektur);
    }

    function teamChip(t) {
        return '<span class="nq-chip" style="--team:' + FARBEN[t] + '">' + esc(S.teams[t].name) + '</span>';
    }

    function frageZeichnen() {
        var box = $('#nqFrage'), o = S.offen;
        if (!o) { box.hidden = true; uhrStoppen(); return; }
        box.hidden = false;
        var k = kat(o.k), q = k.fragen[o.i];
        $('#nqFrageKat').innerHTML = k.emoji + ' ' + k.titel;
        $('#nqFrageWert').innerHTML = o.wert + ' Punkte' + (o.doppelt ? ' <span class="nq-x2">×2</span>' : '');
        $('#nqFrageInhalt').innerHTML = '<div class="nq-frage-text">' + q.f + '</div>';
        var code = '';
        if (q.code) code += '<pre class="nq-code' + (q.code.split('\n').length > 12 ? ' lang' : '') + '">' + esc(q.code) + '</pre>';
        if (q.tab) code += q.tab;
        $('#nqFrageCode').innerHTML = code;
        $('.nq-frage', box).classList.toggle('mit-code', !!code);

        var akt = $('#nqAktionen'), html = '';
        var halb = o.wert / 2;
        if (o.phase === 'frage') {
            html = '<p class="nq-wer">' + teamChip(o.waehler) + ' antwortet</p>' +
                '<div class="nq-knoepfe">' +
                '<button type="button" class="nq-richtig" data-t="' + o.waehler + '" data-r="1">✓ Richtig <small>' + vz(o.wert) + '</small></button>' +
                '<button type="button" class="nq-falsch" data-t="' + o.waehler + '" data-r="0">✗ Falsch <small>' + vz(-o.wert) + '</small></button>' +
                '</div><button type="button" class="nq-leise" id="nqOhne">ohne Wertung schließen</button>';
        } else if (o.phase === 'abstauben') {
            html = '<p class="nq-wer"><b>Abstauben!</b> Wer traut sich? Es geht um ' + halb + ' Punkte, plus oder minus.</p><div class="nq-stauber">';
            S.teams.forEach(function (t, i) {
                if (o.versucht.indexOf(i) >= 0) return;
                html += '<div class="nq-stauber-zeile">' + teamChip(i) +
                    '<button type="button" class="nq-richtig" data-t="' + i + '" data-r="1">✓ <small>' + vz(halb) + '</small></button>' +
                    '<button type="button" class="nq-falsch" data-t="' + i + '" data-r="0">✗ <small>' + vz(-halb) + '</small></button></div>';
            });
            html += '</div><button type="button" class="nq-niemand" id="nqNiemand">Niemand mehr: Lösung zeigen</button>';
        } else {
            html = '<div class="nq-loesung"><h3>Lösung</h3><div class="nq-loesung-a">' + q.a + '</div>' +
                (q.info ? '<p class="nq-loesung-info">' + q.info + '</p>' : '') + '</div>';
            if (o.ereignisse.length) {
                html += '<p class="nq-bilanz">' + o.ereignisse.map(function (e) {
                    return teamChip(e.t) + ' <b class="' + (e.d > 0 ? 'plus' : 'minus') + '">' + vz(e.d) + '</b>';
                }).join(' · ') + '</p>';
            } else if (o.ohneWertung) {
                html += '<p class="nq-bilanz">ohne Wertung</p>';
            } else {
                html += '<p class="nq-bilanz">keine Punkte</p>';
            }
            html += '<button type="button" class="nq-weiter" id="nqWeiter">Zurück zum Brett ↵</button>';
        }
        akt.innerHTML = html;
        $$('button[data-t]', akt).forEach(function (b) {
            b.addEventListener('click', function () { werten(parseInt(b.getAttribute('data-t'), 10), b.getAttribute('data-r') === '1'); });
        });
        if ($('#nqOhne')) $('#nqOhne').addEventListener('click', ohneWertung);
        if ($('#nqNiemand')) $('#nqNiemand').addEventListener('click', aufloesen);
        if ($('#nqWeiter')) { $('#nqWeiter').addEventListener('click', zurueckZumBrett); $('#nqWeiter').focus(); }
        uhrZeichnen();
    }

    function halbzeitPruefen() {
        var box = $('#nqHalbzeit');
        var zeigen = !S.offen && !S.halbzeitGesehen && S.gespielt >= halbzeit() && S.gespielt < gesamt();
        box.hidden = !zeigen;
        if (zeigen) $('#nqHalbzeitLos').focus();
    }

    function endeZeichnen() {
        var reihe = S.teams.map(function (t, i) { return { t: t, i: i }; })
            .sort(function (a, b) { return b.t.punkte - a.t.punkte; });
        var platz = 0, vorher = null, html = '';
        reihe.forEach(function (r, j) {
            if (r.t.punkte !== vorher) platz = j + 1;
            vorher = r.t.punkte;
            html += '<li class="nq-platz p' + platz + '" style="--team:' + FARBEN[r.i] + '">' +
                '<span class="nq-platz-nr">' + (platz === 1 ? '🏆' : platz + '.') + '</span>' +
                '<span class="nq-platz-name">' + esc(r.t.name) + '</span>' +
                '<span class="nq-platz-punkte">' + punkteText(r.t.punkte) + '</span></li>';
        });
        $('#nqRangliste').innerHTML = html;
        var sieger = reihe.filter(function (r) { return r.t.punkte === reihe[0].t.punkte; });
        $('#nqSieger').textContent = sieger.length > 1
            ? 'Gleichstand an der Spitze: ' + sieger.map(function (r) { return r.t.name; }).join(' und ') + '!'
            : sieger[0].t.name + ' gewinnt!';
        konfetti();
    }

    function konfetti() {
        var feld = $('#nqKonfetti');
        feld.innerHTML = '';
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        for (var i = 0; i < 70; i++) {
            var s = document.createElement('i');
            s.style.left = (Math.random() * 100) + '%';
            s.style.background = FARBEN[i % FARBEN.length];
            s.style.animationDelay = (Math.random() * 2.5) + 's';
            s.style.animationDuration = (3 + Math.random() * 3) + 's';
            s.textContent = Math.random() < 0.5 ? '0' : '1';
            feld.appendChild(s);
        }
    }

    function spickZeichnen() {
        var ids = einr.kategorien && einr.kategorien.length ? einr.kategorien : KATS.map(function (k) { return k.id; });
        var html = '';
        ids.forEach(function (id) {
            var k = kat(id);
            html += '<section class="nq-spick-kat"><h2>' + k.emoji + ' ' + k.titel + ' <small>' + esc(k.thema) + '</small></h2><ol>';
            k.fragen.forEach(function (q, i) {
                html += '<li><span class="nq-spick-wert">' + BASIS[i] + ' / ' + (BASIS[i] * 2) + '</span><div><div class="nq-spick-f">' + q.f + '</div>' +
                    (q.code ? '<pre class="nq-code">' + esc(q.code) + '</pre>' : '') + (q.tab || '') +
                    '<div class="nq-spick-a"><b>Antwort:</b> ' + q.a + '</div>' +
                    (q.info ? '<div class="nq-spick-info">' + q.info + '</div>' : '') + '</div></li>';
            });
            html += '</ol></section>';
        });
        $('#nqSpickInhalt').innerHTML = html;
    }

    function zurEinrichtung() {
        S.ansicht = 'einrichten';
        einrichtungUebernehmen();
        speichern();
        zeigen();
    }

    // ---------- Bedienelemente ----------
    function verdrahten() {
        $('#nqStart').addEventListener('click', spielStarten);
        $('#nqWeiterspielen button').addEventListener('click', function () { S.ansicht = 'brett'; speichern(); zeigen(); });
        $('#nqSpickKnopf').addEventListener('click', function () { spickOffen = true; zeigen(); });
        $('#nqSpickZurueck').addEventListener('click', function () { spickOffen = false; zeigen(); });
        $('#nqSpickDrucken').addEventListener('click', function () { window.print(); });
        $('#nqUndo').addEventListener('click', rueckgaengig);
        $('#nqUndoEnde').addEventListener('click', rueckgaengig);
        $('#nqKorrektur').addEventListener('click', function () { S.korrektur = !S.korrektur; speichern(); zeigen(); });
        $('#nqMenue').addEventListener('click', zurEinrichtung);
        $('#nqNeu').addEventListener('click', zurEinrichtung);
        $('#nqVollbild').addEventListener('click', function () {
            var el = document.documentElement;
            if (document.fullscreenElement) document.exitFullscreen();
            else if (el.requestFullscreen) el.requestFullscreen();
        });
        $('#nqHalbzeitLos').addEventListener('click', function () { S.halbzeitGesehen = true; speichern(); zeigen(); });
        $('.nq-uhr-pause').addEventListener('click', function () {
            if (uhr.rest <= 0) { uhrStarten(); return; }
            if (!uhr.id) { uhrStarten(); return; }
            uhr.laeuft = !uhr.laeuft; uhrZeichnen();
        });
        $('.nq-uhr-neu').addEventListener('click', uhrStarten);

        document.addEventListener('keydown', function (e) {
            if (!S || S.ansicht !== 'brett' || e.target.tagName === 'INPUT') return;
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); rueckgaengig(); return; }
            if (e.key === 'Enter' && S.offen && S.offen.phase === 'loesung' && document.activeElement !== $('#nqWeiter')) {
                e.preventDefault(); zurueckZumBrett();
            }
        });
    }

    function start() {
        if (!KATS.length) return;
        verdrahten();
        if (laden()) {
            einrichtungUebernehmen();
            if (S.ansicht === 'brett' && S.offen && S.offen.phase !== 'loesung') uhrStarten();
        }
        zeigen();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();

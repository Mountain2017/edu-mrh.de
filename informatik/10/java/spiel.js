/*
 * Sonderseite „Ein Spiel programmieren“ (Informatik 10): Spielwahl, Namen je Spiel, Schritt-Reiter, Vorschaubilder, Klassendiagramm
 *
 *   Das gewählte Spiel steht in <html data-spiel="apfel|weihnachten|weltraum"> (Skript im Kopf der Seite) und in localStorage 'spielWahl'.
 *   <… data-nur="apfel weihnachten">        nur bei diesen Spielen sichtbar (Regel in spiel.css, ohne Flackern)
 *   <span data-g="Fall">Apfel</span>         bekommt den Namen aus SPIELE[spiel] (Schlüssel siehe unten)
 *   <a data-g-href="json">                   Link auf die Projektdatei des Spiels
 *   <button data-waehle="weihnachten">       wechselt das Spiel (Seite lädt neu, weil die IDE nur einmal startet)
 *   Reiter: <button data-schritt="2"> + <div class="sp-panel" id="schritt-2">; Links auf #schritt-2 öffnen den Reiter.
 *   Der Coach meldet geschaffte TODOs ('coach-schritt'), dann bekommt der Reiter ein Häkchen.
 * Daten bleiben im Browser (localStorage 'spielWahl', 'spielSchritt').
 */
(function () {
    'use strict';

    const SPIELE = {
        apfel: { titel: 'Apfelernte', Fall: 'Apfel', fall: 'Apfel', der: 'der Apfel', den: 'den Apfel', DerFall: 'Der Apfel', er: 'er', var: 'a1', spielerbild: 'korb', fallbild: 'apfel', json: '10-Spiel Apfelernte', ide: 'j10-spiel-apfel' },
        weihnachten: { titel: 'Geschenkeregen', Fall: 'Geschenk', fall: 'Geschenk', der: 'das Geschenk', den: 'das Geschenk', DerFall: 'Das Geschenk', er: 'es', var: 'g1', spielerbild: 'schlitten', fallbild: 'geschenk', json: '10-Spiel Geschenkeregen', ide: 'j10-spiel-weihnachten' },
        weltraum: { titel: 'Kristalljagd', Fall: 'Kristall', fall: 'Kristall', der: 'der Kristall', den: 'den Kristall', DerFall: 'Der Kristall', er: 'er', var: 'k1', spielerbild: 'ufo', fallbild: 'ufo', json: '10-Spiel Kristalljagd', ide: 'j10-spiel-weltraum' }
    };
    const wahl = SPIELE[document.documentElement.getAttribute('data-spiel')] ? document.documentElement.getAttribute('data-spiel') : 'apfel', S = SPIELE[wahl];
    window.SPIEL = { wahl, daten: S };

    // ---------- Namen und Links ----------
    document.querySelectorAll('[data-g]').forEach(e => { if (S[e.dataset.g] !== undefined) e.textContent = S[e.dataset.g]; });
    document.querySelectorAll('[data-g-href="json"]').forEach(a => { a.href = 'Online-IDE/' + encodeURIComponent(S.json) + '.json'; });
    document.querySelectorAll('[data-aktiv-bei]').forEach(e => e.classList.toggle('vorgesehen', e.dataset.aktivBei.split(' ').includes(wahl)));

    // ---------- Spielwahl ----------
    document.querySelectorAll('[data-waehle]').forEach(b => {
        const an = b.dataset.waehle === wahl;
        b.setAttribute('aria-pressed', String(an));
        b.classList.toggle('gewaehlt', an);
        b.addEventListener('click', () => {
            if (b.dataset.waehle === wahl) { document.getElementById('ide').scrollIntoView({ behavior: 'smooth' }); return; }
            try { localStorage.setItem('spielWahl', b.dataset.waehle); } catch (e) { /* kein Speicher */ }
            location.href = location.pathname + '?spiel=' + b.dataset.waehle + '#wahl';
        });
    });

    // ---------- Vorschaubilder ----------
    function male(ctx, name, x, y, g) {
        const B = (window.SPIEL_BILDER || {})[name];
        if (!B) return 0;
        B.zeilen.forEach((z, j) => [...z].forEach((ch, i) => { if (B.farben[ch]) { ctx.fillStyle = B.farben[ch]; ctx.fillRect(x + i * g, y + j * g, g, g); } }));
        return B.zeilen[0].length * g;
    }
    window.SPIEL_MALE = male;
    document.querySelectorAll('canvas[data-vorschau]').forEach(c => {
        const ctx = c.getContext('2d'), namen = c.dataset.vorschau.split(' '), g = 3;
        ctx.fillStyle = c.classList.contains('nacht') ? '#191970' : '#add8e6';
        ctx.fillRect(0, 0, c.width, c.height);
        const B = n => window.SPIEL_BILDER && window.SPIEL_BILDER[n];
        if (!B(namen[0])) return;
        // Spieler unten, Fallobjekte oben verteilt
        const sp = B(namen[0]);
        male(ctx, namen[0], (c.width - sp.zeilen[0].length * g) / 2, c.height - sp.zeilen.length * g - 6, g);
        namen.slice(1).forEach((n, k) => { if (B(n)) male(ctx, n, 30 + k * 150, 10 + k * 22, g); });
    });

    // ---------- Klassendiagramm ----------
    const uml = document.getElementById('sp-klassen');
    if (uml && window.UML) {
        window.UML.klassen(uml, { b: 700, h: 350, titel: 'Klassendiagramm: Spieler und ' + S.Fall + ' erben von Sprite',
            kaesten: [
                { id: 'sprite', x: 220, y: 10, b: 260, titel: 'Sprite', farbe: 2, methoden: ['move(dx, dy)', 'moveTo(x, y)', 'isKeyDown(taste): boolean', 'collidesWithAnyShape(): boolean', 'isOutsideView(): boolean', 'mirrorX()'] },
                { id: 'sp', x: 30, y: 200, b: 260, titel: 'Spieler', farbe: 0, attribute: wahl === 'weltraum' ? [] : ['isMirrored: boolean  ⭐'], methoden: ['Spieler()', 'act()', 'bewegeNachLinks()', 'bewegeNachRechts()'] },
                { id: 'fa', x: 450, y: 200, b: 220, titel: S.Fall, farbe: 1, methoden: [S.Fall + '()', 'act()'] }],
            linien: [
                { art: 'strich', p: [['sp', 'o', 130], [160, 178], [350, 178]] },
                { art: 'strich', p: [['fa', 'o', 110], [560, 178], [350, 178]] },
                { art: 'erbt', p: [[350, 178], ['sprite', 'u', 130]] }] });
    }

    // ---------- Schritt-Reiter ----------
    const reiter = [...document.querySelectorAll('[data-schritt]')], panels = [...document.querySelectorAll('.sp-panel')];
    function zeige(nr, scrollen) {
        if (!document.getElementById('schritt-' + nr)) return;
        reiter.forEach(b => { const an = b.dataset.schritt === String(nr); b.setAttribute('aria-selected', String(an)); b.tabIndex = an ? 0 : -1; });
        panels.forEach(p => { p.hidden = p.id !== 'schritt-' + nr; });
        try { localStorage.setItem('spielSchritt', String(nr)); } catch (e) { /* kein Speicher */ }
        if (scrollen) document.getElementById('bauen').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    reiter.forEach(b => {
        b.addEventListener('click', () => zeige(b.dataset.schritt));
        b.addEventListener('keydown', e => {
            const i = reiter.indexOf(b), n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9;
            if (n === -9) return;
            const z = reiter[(n + reiter.length) % reiter.length];
            zeige(z.dataset.schritt); z.focus(); e.preventDefault();
        });
    });
    document.querySelectorAll('[data-geh]').forEach(b => b.addEventListener('click', () => zeige(b.dataset.geh, true)));
    // Links auf #schritt-n (Seitenleiste, Phasenleiste) öffnen zuerst den Reiter; das Scrollen übernimmt danach sidebar-anker.js bzw. der Browser
    window.addEventListener('click', e => {
        const a = e.target.closest && e.target.closest('a[href^="#schritt-"]');
        if (a) zeige(a.getAttribute('href').slice(9));
    }, true);
    let start = (/^#schritt-(\d)$/.exec(location.hash) || [])[1];
    try { start = start || localStorage.getItem('spielSchritt'); } catch (e) { /* kein Speicher */ }
    zeige(start || 1);

    // Häkchen am Reiter, sobald der Coach alle Pflicht-TODOs dieses Schritts gemeldet hat
    const geschafft = new Set(), gruppe = nr => /^B/.test(nr) ? '4' : String(nr).charAt(0);
    window.addEventListener('coach-schritt', e => {
        if (!e.detail || e.detail.id !== S.ide) return;
        geschafft.add(e.detail.nr);
        const R = (window.COACH_REGELN || {})[S.ide];
        if (!R) return;
        reiter.forEach(b => {
            const teil = R.schritte.filter(s => gruppe(s.nr) === b.dataset.schritt), pflicht = teil.filter(s => !s.zusatz);
            const fertig = pflicht.length ? pflicht.every(s => geschafft.has(s.nr)) : teil.some(s => geschafft.has(s.nr));
            b.classList.toggle('fertig', fertig);
        });
    });
})();

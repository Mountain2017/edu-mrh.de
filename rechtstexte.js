/*
 * Einfache/formelle Sprache in impressum.html und datenschutz.html (Doku: rechtstexte.css)
 * Direkt nach den beiden Radio-Feldern einbinden, ohne defer: stellt die gemerkte oder verlinkte
 * Fassung ein, bevor der Text erscheint. Die Wahl gilt für beide Seiten und bleibt im Browser.
 */
(function () {
    var einfach = document.getElementById('fassung-einfach');
    var regulaer = document.getElementById('fassung-regulaer');
    var wahl = new URLSearchParams(location.search).get('fassung');
    if (!wahl) { try { wahl = localStorage.getItem('rechtstextFassung'); } catch (e) { /* Speicher gesperrt */ } }
    if (wahl === 'regulaer') regulaer.checked = true;

    function umgeschaltet(e) {
        var neu = e.target, alt = neu === einfach ? regulaer : einfach;
        try { localStorage.setItem('rechtstextFassung', neu.value); } catch (f) { /* Speicher gesperrt */ }
        if (/[?&]fassung=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);

        // Lesestelle halten: Der Abschnitt oder Punkt, der gerade oben steht, bleibt an seinem Platz
        alt.checked = true;
        var punkt = null;
        document.querySelectorAll('.recht-karte, .punkt').forEach(function (p) {
            if (p.getBoundingClientRect().top < 220) punkt = p;
        });
        var vorher = punkt && punkt.getBoundingClientRect().top;
        neu.checked = true;
        if (punkt) window.scrollBy({ top: punkt.getBoundingClientRect().top - Math.max(vorher, 150), behavior: 'instant' });
    }
    einfach.addEventListener('change', umgeschaltet);
    regulaer.addEventListener('change', umgeschaltet);
})();

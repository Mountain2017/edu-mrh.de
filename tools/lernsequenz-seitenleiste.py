#!/usr/bin/env python3
"""
lernsequenz-seitenleiste.py – erzeugt aus eingebundenen Lerneinheiten
(Ausgabe von fremdseite-einbinden.py) je eine Variante mit Seitenleiste im
edu-mrh-Stil: feste Leiste links mit den Kapiteln der Seite, auf dem Handy
ausklappbar über den runden Menü-Knopf. Lädt kein style.css (würde das Design
der Lerneinheit überschreiben), sondern bringt ein eigenes kleines CSS mit.

Aufruf im Repo-Root, nachdem die Grunddateien (neu) eingebunden wurden:
    python3 tools/lernsequenz-seitenleiste.py

Neue Lerneinheit: unten einen Block nach dem Muster der vorhandenen ergänzen.
"""
from pathlib import Path

ROOT = Path.cwd()

CSS = """<!-- Seitenleiste (Variante) -->
<style>
:root{--sbw:250px}
body>.edumrh-nav{position:sticky;top:0;z-index:60}
.sl{position:fixed;left:0;top:var(--emh,56px);bottom:0;width:var(--sbw);background:#fff;box-shadow:0 4px 6px -1px rgba(0,0,0,.1),0 2px 4px -1px rgba(0,0,0,.06);overflow-y:auto;z-index:55;padding:16px 0 24px;font:15px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.sl h3{margin:0 0 6px;padding:0 18px 10px;border-bottom:2px solid #f1f5f9;font:700 1.05rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1e293b}
.sl .sl-gr{padding:14px 18px 4px;font-size:.76rem;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:.05em}
.sl ul{list-style:none;margin:0;padding:0}
.sl li{margin:2px 0}
.sl a{display:block;padding:9px 18px;color:#64748b;text-decoration:none;border-left:4px solid transparent;font-weight:500;transition:background .15s,color .15s}
.sl a:hover{background:#f1f5f9;color:#3b82f6;border-left-color:#60a5fa}
.sl a.on{background:#60a5fa;color:#fff;border-left-color:#2563eb;font-weight:600}
.sl-btn{display:none;position:fixed;right:16px;bottom:16px;width:54px;height:54px;border-radius:50%;background:#3b82f6;border:0;box-shadow:0 10px 15px -3px rgba(0,0,0,.15);z-index:70;cursor:pointer;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:0;margin:0}
.sl-btn span{display:block;width:22px;height:2px;background:#fff;border-radius:2px}
@media (min-width:901px){body{padding-left:var(--sbw)}body>.edumrh-nav{margin-left:calc(-1 * var(--sbw))}}
@media (max-width:900px){.sl{transform:translateX(-100%);transition:transform .25s}.sl.open{transform:none}.sl-btn{display:flex}}
@media print{.sl,.sl-btn{display:none!important}body{padding-left:0!important}body>.edumrh-nav{margin-left:0}}
%EXTRA%
</style>
<!-- /Seitenleiste (Variante) -->
"""

JS_BASIS = """<!-- Seitenleiste (Variante) -->
<script>
(function(){
  var nav=document.querySelector('.edumrh-nav'),sl=document.getElementById('sl'),btn=document.getElementById('slBtn');
  function hoehe(){var h=nav?nav.offsetHeight:0;document.documentElement.style.setProperty('--emh',h+'px');%NAVH%}
  hoehe();window.addEventListener('resize',hoehe);window.addEventListener('load',hoehe);
  btn.addEventListener('click',function(){sl.classList.toggle('open');});
  sl.addEventListener('click',function(e){if(e.target.closest('a'))sl.classList.remove('open');});
%JS%
})();
</script>
<!-- /Seitenleiste (Variante) -->
"""


def sidebar(titel, gruppen, uebersicht):
    h = [f'<aside class="sl" id="sl" aria-label="Kapitel"><h3>{titel}</h3>']
    for gr, links in gruppen:
        if gr:
            h.append(f'<div class="sl-gr">{gr}</div>')
        h.append('<ul>' + ''.join(f'<li><a href="{href}"{attr}>{txt}</a></li>' for href, attr, txt in links) + '</ul>')
    h.append(f'<div class="sl-gr">edu-mrh</div><ul><li><a href="{uebersicht}">← Mathematik-Übersicht</a></li></ul></aside>')
    h.append('<button type="button" class="sl-btn" id="slBtn" aria-label="Kapitelmenü öffnen"><span></span><span></span><span></span></button>')
    return "<!-- Seitenleiste (Variante) -->\n" + "\n".join(h) + "\n<!-- /Seitenleiste (Variante) -->\n"


def variante(quelle, ziel, extra_css, leiste, js, navh=""):
    t = quelle.read_text(encoding="utf-8")
    t = t.replace("<!-- /edu-mrh:kopf -->", "<!-- /edu-mrh:kopf -->\n" + CSS.replace("%EXTRA%", extra_css), 1)
    t = t.replace("<!-- /edu-mrh:nav -->", "<!-- /edu-mrh:nav -->\n" + leiste, 1)
    i = t.rfind("<!-- edu-mrh:fuss -->")
    t = t[:i] + JS_BASIS.replace("%JS%", js).replace("%NAVH%", navh) + t[i:]
    ziel.write_text(t, encoding="utf-8")
    print("geschrieben:", ziel)


# ---------- Funktionenscharen (Abschnitte #s1 … #s7, scrollend)
fs = ROOT / "mathe/12/funktionenscharen"
abschnitte = [("s1", "1 Einstieg"), ("s2", "2 Erkundung"), ("s3", "3 Rechnung"), ("s4", "4 Merkkasten"),
              ("s5", "5 Sachkontext"), ("s6", "6 Selbstcheck"), ("s7", "7 Hausaufgabe")]
variante(
    fs / "funktionenscharen.html", fs / "funktionenscharen-seitenleiste.html",
    "body>nav:not(.edumrh-nav){display:none}\nmain section{scroll-margin-top:calc(var(--emh,56px) + 14px)}",
    sidebar("Funktionenscharen", [("Lerneinheit", [(f"#{i}", "", t) for i, t in abschnitte])], "../../mathe.html#jahrgang-12"),
    """  var links=[].slice.call(sl.querySelectorAll('a[href^="#s"]'));
  function aktiv(){var grenze=(nav?nav.offsetHeight:0)+90,id=null;
    links.forEach(function(a){var s=document.querySelector(a.getAttribute('href'));if(s&&s.getBoundingClientRect().top<=grenze)id=a.getAttribute('href');});
    if(!id&&links.length)id=links[0].getAttribute('href');
    links.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')===id);});}
  window.addEventListener('scroll',aktiv,{passive:true});aktiv();""")

# ---------- Schnittpunkte (Teil 1/2 mit je 5 Reitern, Tab-Logik der Seite)
sg = ROOT / "mathe/8/schnittpunkte-gleichungen"
reiter = ["Einstieg", "Erarbeitung", "Hefteintrag", "Beispielaufgaben", "Übungsaufgaben"]
variante(
    sg / "schnittpunkte-gleichungen.html", sg / "schnittpunkte-gleichungen-seitenleiste.html",
    "nav.tabbar{display:none}",
    sidebar("Schnittpunkte und lineare Gleichungen", [
        ("Teil 1 · Schnittpunkte berechnen", [("#", f' data-p="1" data-t="{k}"', f"{k + 1} {r}") for k, r in enumerate(reiter)]),
        ("Teil 2 · Gleichungen grafisch lösen", [("#", f' data-p="2" data-t="{k}"', f"{k + 1} {r}") for k, r in enumerate(reiter)]),
    ], "../../mathe.html#jahrgang-8"),
    """  sl.addEventListener('click',function(e){var a=e.target.closest('a[data-p]');if(!a)return;e.preventDefault();
    document.querySelector('.part[data-part="'+a.dataset.p+'"]').click();
    if(a.dataset.t!=='0')document.querySelector('.tab[data-tab="'+a.dataset.t+'"]').click();});
  function aktiv(){var p=document.querySelector('.panel.active'),m=p&&p.id.match(/^p(\\d)-(\\d)$/);
    sl.querySelectorAll('a[data-p]').forEach(function(a){a.classList.toggle('on',!!m&&a.dataset.p===m[1]&&a.dataset.t===m[2]);});}
  new MutationObserver(aktiv).observe(document.querySelector('main'),{subtree:true,attributes:true,attributeFilter:['class']});aktiv();""",
    # Lückentext-Begriffsleiste klebt sonst unter der (ausgeblendeten) Reiterleiste
    "document.documentElement.style.setProperty('--navh',h+'px');")

#!/usr/bin/env python3
"""
Gleicht eingebettete Java-Projekte mit ihren Dateien in Online-IDE/ ab. Quelle ist die SEITE:

  python3 tools/ide-abgleich.py SEITE.html [SEITE.html …]      schreibt je Einbettung mit 'jsonFilename'
        Online-IDE/<name>.json       alle Dateien der Seite (Ausgangsstand)
        Online-IDE/LSG <name>.json   nur nachgezogen: schreibgeschützte Dateien (Tests, Hilfsklassen) und Reihenfolge;
                                     die gelösten Dateien bleiben, wie sie dort stehen
  python3 tools/ide-abgleich.py --pruefen SEITE.html …         meldet nur Abweichungen (Exit 1)

Für Projekte ohne eigenen Generator (11 Graphen, Codierung, Verschlüsselung, 12 Rekursive Datenstrukturen).
Nicht für 10 Java, 12 Binärbäume und Tiefensuche, 12 Nebenläufigkeit, 13: Dort schreibt der jeweilige Generator Seite und JSON.
"""
import html, json, os, re, sys

arg = [a for a in sys.argv[1:] if a != '--pruefen']
nur = '--pruefen' in sys.argv
if not arg:
    sys.exit(__doc__)
abweichung = False


def eintrag(n, t):
    return {'name': n, 'text': t, 'identical_to_repository_version': False, 'repository_file_version': -1, 'isFolder': False}


def schreibe(pfad, name, dateien):
    """Format wie der Export der Online-IDE."""
    global abweichung
    alt = {m['name']: m['text'].strip() for m in json.load(open(pfad, encoding='utf-8'))['modules']} if os.path.isfile(pfad) else {}
    if alt == {n: t.strip() for n, t in dateien}:
        return
    abweichung = True
    geaendert = sorted({n for n, t in dateien if alt.get(n) != t.strip()} | (set(alt) - {n for n, _ in dateien}))
    print(('weicht ab: ' if nur else 'geschrieben: ') + pfad, '|', ', '.join(geaendert))
    if not nur:
        with open(pfad, 'w', encoding='utf-8') as f:
            json.dump({'name': name, 'modules': [eintrag(n, t) for n, t in dateien], 'settings': {'libraries': []}, 'isFolder': False}, f, ensure_ascii=False)


for seite in arg:
    s = open(seite, encoding='utf-8').read()
    for m in re.finditer(r'<div class="java-online"[^>]*data-java-online="([^"]*)"[^>]*>(.*?)</div>', s, re.S):
        k = re.search(r"'jsonFilename'\s*:\s*'([^']+)\.json'", html.unescape(m[1]))
        if not k:
            print('ohne jsonFilename, übersprungen:', seite); continue
        dateien, fest = [], set()
        for titel, attr, text in re.findall(r'<script type="text/plain" title="([^"]*)"([^>]*)>\n?(.*?)</script>', m[2], re.S):
            n = re.sub(r'\.java$', '', titel)
            dateien.append((n, text.rstrip() + '\n'))
            if 'readOnly' in attr:
                fest.add(n)
        ordner = os.path.join(os.path.dirname(seite), 'Online-IDE')
        schreibe(os.path.join(ordner, k[1] + '.json'), k[1], dateien)
        lsg = os.path.join(ordner, 'LSG ' + k[1] + '.json')
        if os.path.isfile(lsg):
            geloest = {x['name']: x['text'] for x in json.load(open(lsg, encoding='utf-8'))['modules']}
            neu = [(n, t if n in fest or n not in geloest else geloest[n]) for n, t in dateien]
            neu += [(n, t) for n, t in geloest.items() if n not in dict(dateien)]
            schreibe(lsg, 'LSG ' + k[1], neu)
        else:
            print('Lösung fehlt:', lsg); abweichung = True
sys.exit(1 if nur and abweichung else 0)

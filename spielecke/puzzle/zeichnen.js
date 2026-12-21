/*
 * Zeichnen fürs Puzzle: Tischflächen, Teile (Kante, Schatten), Auflege-Animation, Konfetti.
 * Alle Koordinaten sind Tisch-Koordinaten: Das fertige Bild liegt bei (0,0)–(W,H).
 *
 * Ein „Stück“ ist ein loses Teil oder mehrere verbundene Teile:
 *   { teile: [ids], px, py, x, y, rot }
 * (px,py) = Mitte im fertigen Bild, (x,y) = wo diese Mitte gerade liegt, rot = Drehschritte.
 */
(function () {
    'use strict';

    const { leinwand } = window.PuzzleMotive;
    const { zufall, text, kantenText } = window.PuzzleFormen;
    const RAND = 7;                       // Luft um jedes Teil im Zwischenbild

    const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
    const weich = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const aus = u => 1 - Math.pow(1 - u, 3);
    const federn = u => u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -9 * u) * Math.sin((u * 9 - 0.75) * (2 * Math.PI) / 3) + 1;

    /* ---------- Tischflächen ---------- */

    const FLAECHEN = {
        matte(c, g) {
            c.width = c.height = 400;
            g.fillStyle = '#1d4266';
            g.fillRect(0, 0, 400, 400);
            const r = zufall(3);
            for (let n = 0; n < 2600; n++) {
                g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.05)';
                g.fillRect(r() * 400, r() * 400, 2, 2);
            }
            for (let k = 0; k < 10; k++) {
                g.fillStyle = k % 5 ? 'rgba(150,200,235,.13)' : 'rgba(170,215,245,.36)';
                g.fillRect(k * 40, 0, k % 5 ? 1.5 : 2.5, 400);
                g.fillRect(0, k * 40, 400, k % 5 ? 1.5 : 2.5);
            }
        },
        holz(c, g) {
            c.width = 1200;
            c.height = 720;
            const r = zufall(9);
            for (let b = 0; b < 4; b++) {
                const y = b * 180, h = 30 + r() * 6, l = 60 + r() * 8;
                g.save();
                g.beginPath();
                g.rect(0, y, 1200, 180);
                g.clip();
                g.fillStyle = 'hsl(' + h + ' 42% ' + l + '%)';
                g.fillRect(0, y, 1200, 180);
                for (let n = 0; n < 46; n++) {
                    const yy = y + r() * 180, a = 2 + r() * 9, k = 1 + Math.floor(r() * 3);
                    g.strokeStyle = 'hsla(' + (h - 6) + ' 45% ' + (34 + r() * 16) + '% / ' + (0.08 + r() * 0.2) + ')';
                    g.lineWidth = 0.8 + r() * 2.4;
                    g.beginPath();
                    for (let x = 0; x <= 1200; x += 40) g.lineTo(x, yy + Math.sin(x / 1200 * Math.PI * 2 * k + n) * a);
                    g.stroke();
                }
                g.restore();
                g.fillStyle = 'rgba(70,40,15,.55)';
                g.fillRect(0, y, 1200, 3);
                g.fillStyle = 'rgba(255,240,210,.35)';
                g.fillRect(0, y + 3, 1200, 2);
                g.fillStyle = 'rgba(70,40,15,.5)';
                g.fillRect((b * 430 + 210) % 1200, y, 3, 180);
            }
        },
        filz(c, g) {
            c.width = c.height = 360;
            g.fillStyle = '#6d3048';
            g.fillRect(0, 0, 360, 360);
            const r = zufall(6);
            for (let n = 0; n < 5200; n++) {
                const x = r() * 360, y = r() * 360, w = r() * 6.3, l = 3 + r() * 7;
                g.strokeStyle = r() < 0.5 ? 'rgba(255,205,220,.09)' : 'rgba(30,0,15,.12)';
                g.lineWidth = 1;
                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l);
                g.stroke();
            }
        }
    };
    const kacheln = {};
    function flaeche(ctx, name) {
        if (!kacheln[name]) {
            const c = document.createElement('canvas');
            FLAECHEN[name](c, c.getContext('2d'));
            kacheln[name] = c;
        }
        return ctx.createPattern(kacheln[name], 'repeat');
    }

    /* ---------- Teile ---------- */

    function vorbereiten(netz) {
        netz.teile.forEach(t => { t.pfad = new Path2D(text(t)); });
        netz.kanten.forEach(k => {
            k.pfad = new Path2D(kantenText(k));
            k.mitte = (k.a[0] + k.b[0]) / 2 / netz.W * 0.5 + (k.a[1] + k.b[1]) / 2 / netz.H * 0.5;
        });
    }

    /* Zwischenbild eines Teils: Kante mit Licht von links oben (auch wenn das Teil gedreht liegt) */
    function bild(S, t, winkel) {
        const w = Math.round(winkel * 1000);
        if (t.bild && t.bildWinkel === w) return t.bild;
        const x = t.box.x0 - RAND, y = t.box.y0 - RAND;
        const c = leinwand(t.box.x1 - t.box.x0 + 2 * RAND, t.box.y1 - t.box.y0 + 2 * RAND), g = c.getContext('2d');
        const d = klemme(S.netz.groesse / 60, 1.3, 3.2);
        const lx = Math.cos(Math.PI / 4 - winkel) * d, ly = Math.sin(Math.PI / 4 - winkel) * d;
        g.translate(-x, -y);
        g.save();
        g.clip(t.pfad);
        if (!S.bewegt) g.drawImage(S.motiv, 0, 0);
        g.lineJoin = 'round';
        g.lineWidth = d * 1.7;
        g.save(); g.translate(lx * 0.7, ly * 0.7); g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(t.pfad); g.restore();
        g.save(); g.translate(-lx * 0.7, -ly * 0.7); g.strokeStyle = 'rgba(0,0,0,.36)'; g.stroke(t.pfad); g.restore();
        g.lineWidth = 1.4;
        g.strokeStyle = 'rgba(10,20,35,.5)';
        g.stroke(t.pfad);
        g.restore();
        t.bild = c;
        t.bildWinkel = w;
        return c;
    }

    function schatten(t) {
        if (t.schatten) return t.schatten;
        const m = 0.5, p = 14;
        const c = leinwand((t.box.x1 - t.box.x0 + 2 * p) * m, (t.box.y1 - t.box.y0 + 2 * p) * m), g = c.getContext('2d');
        g.shadowColor = 'rgba(4,12,24,.85)';
        g.shadowBlur = 7;
        g.shadowOffsetX = 5000;
        g.scale(m, m);
        g.translate(p - t.box.x0 - 5000 / m, p - t.box.y0);
        g.fill(t.pfad);
        t.schatten = c;
        return c;
    }

    function teil(ctx, S, t, winkel) {
        const b = bild(S, t, winkel);
        if (S.bewegt) {
            const x = Math.max(0, t.box.x0), y = Math.max(0, t.box.y0);
            const w = Math.min(S.W, t.box.x1) - x, h = Math.min(S.H, t.box.y1) - y;
            ctx.save();
            ctx.clip(t.pfad);
            ctx.drawImage(S.motiv, x, y, w, h, x, y, w, h);
            ctx.restore();
        }
        ctx.drawImage(b, t.box.x0 - RAND, t.box.y0 - RAND);
    }

    /* Stück zeichnen; o = { x, y, w (Winkel), m (Maßstab), hoch (0 liegt … 1 in der Hand), ohneSchatten } */
    function stueck(ctx, S, st, o) {
        const m = o.m || 1, hoch = o.hoch || 0;
        ctx.save();
        ctx.translate(o.x, o.y);
        if (!o.ohneSchatten) {
            ctx.save();
            const v = (S.netz.groesse * (0.035 + hoch * 0.12)) * m;
            ctx.translate(v * 0.7, v);
            ctx.rotate(o.w);
            ctx.scale(m, m);
            ctx.translate(-st.px, -st.py);
            ctx.globalAlpha *= 0.62 - hoch * 0.2;
            st.teile.forEach(id => {
                const t = S.netz.teile[id];
                ctx.drawImage(schatten(t), t.box.x0 - 14, t.box.y0 - 14, t.box.x1 - t.box.x0 + 28, t.box.y1 - t.box.y0 + 28);
            });
            ctx.restore();
        }
        ctx.rotate(o.w);
        ctx.scale(m * (1 + hoch * 0.05), m * (1 + hoch * 0.05));
        ctx.translate(-st.px, -st.py);
        // Kante bleibt an der Zielstellung ausgerichtet, sonst würde beim Drehen ständig neu gezeichnet
        const licht = o.licht === undefined ? o.w : o.licht;
        st.teile.forEach(id => teil(ctx, S, S.netz.teile[id], licht));
        ctx.restore();
    }

    /* ---------- Brett (Zielfeld) ---------- */

    function brett(ctx, S, now) {
        const { W, H } = S, r = S.netz.groesse;
        ctx.save();
        ctx.fillStyle = 'rgba(5,14,28,.34)';
        ctx.fillRect(-6, -6, W + 12, H + 12);
        ctx.strokeStyle = 'rgba(255,255,255,.28)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-6, -6, W + 12, H + 12);
        // Schnittmarken
        ctx.strokeStyle = '#ffc53d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        [[0, 0, -1, -1], [W, 0, 1, -1], [W, H, 1, 1], [0, H, -1, 1]].forEach(([x, y, a, b]) => {
            ctx.moveTo(x + a * 14, y); ctx.lineTo(x + a * 48, y);
            ctx.moveTo(x, y + b * 14); ctx.lineTo(x, y + b * 48);
        });
        ctx.stroke();
        if (S.vorlage) {
            ctx.globalAlpha = 0.24;
            ctx.drawImage(S.motiv, 0, 0);
            ctx.globalAlpha = 1;
        }
        if (S.modus === 'ueberall') {
            // Plätze andeuten, sonst wüsste man nicht, wo ein Teil einrasten kann
            ctx.fillStyle = 'rgba(255,255,255,.3)';
            S.netz.teile.forEach(t => {
                ctx.beginPath();
                ctx.arc(t.cx, t.cy, Math.max(3, r * 0.035), 0, 7);
                ctx.fill();
            });
        }
        ctx.restore();
    }

    /* Fest eingerastete Teile: einmal gemalt, bei bewegten Motiven über eine gemeinsame Maske */
    function festZeichnen(ctx, S) {
        if (!S.fest.size) return;
        if (!S.festBild) {
            S.festBild = leinwand(S.W, S.H);
            S.festPfad = new Path2D();
            const g = S.festBild.getContext('2d');
            S.fest.forEach(id => festDazu(S, S.netz.teile[id], g));
        }
        if (S.bewegt) {
            ctx.save();
            ctx.clip(S.festPfad);
            ctx.drawImage(S.motiv, 0, 0);
            ctx.restore();
        }
        ctx.drawImage(S.festBild, 0, 0);
    }
    function festDazu(S, t, g) {
        if (!S.festBild) return;
        g = g || S.festBild.getContext('2d');
        g.drawImage(bild(S, t, 0), t.box.x0 - RAND, t.box.y0 - RAND);
        S.festPfad.addPath(t.pfad);
    }

    /* ---------- Auflegen, zuschneiden oder strecken, stanzen, mischen ---------- */

    function introPlan(S, quelle) {
        const { W, H } = S, r = quelle.b / quelle.h;
        let von;
        if (quelle.modus === 'schneiden') {
            const k = W / quelle.sw;
            von = { x: -quelle.sx * k, y: -quelle.sy * k, w: quelle.b * k, h: quelle.h * k };
        } else {
            const w = Math.sqrt(W * H * r);
            von = { x: (W - w) / 2, y: (H - w / r) / 2, w, h: w / r };
        }
        const noetig = Math.abs(von.w - W) > W * 0.012 || Math.abs(von.h - H) > H * 0.012;
        const z = [450, 1250, noetig ? 1250 : 150, 1250, 260, 1550];
        const ab = z.reduce((a, d) => a.concat(a[a.length - 1] + d), [0]);
        const q = zufall(S.seed + 1);
        return {
            von, noetig, ab, ende: ab[6], quelle,
            flug: S.stuecke.map(() => ({ d: q() * 480, s: (q() < 0.5 ? -1 : 1) * Math.round(q() + 0.2) * Math.PI * 2 }))
        };
    }

    function klinge(ctx, x, y, w, g) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(w);
        ctx.scale(g, g);
        ctx.fillStyle = 'rgba(0,0,0,.25)';
        ctx.fillRect(6, -10, 70, 16);
        ctx.fillStyle = '#e8eef4';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, -13); ctx.lineTo(30, -13); ctx.lineTo(30, 1); ctx.fill();
        ctx.fillStyle = '#ffc53d';
        ctx.beginPath(); ctx.roundRect(26, -17, 78, 21, 8); ctx.fill();
        ctx.fillStyle = '#14273a';
        ctx.fillRect(44, -12, 26, 5);
        ctx.restore();
    }

    function intro(ctx, S, P, t) {
        const { W, H } = S, A = P.ab, q = P.quelle, R = P.von;
        const u = k => klemme((t - A[k]) / (A[k + 1] - A[k]), 0, 1);
        const motivIn = (x, y, w, h) => ctx.drawImage(q.bild(), x, y, w, h);
        const eck = Math.min(W, H) * 0.0016;

        if (t < A[5]) {
            // Rohling aus Pappe
            const a = aus(u(0));
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(W / 2, H / 2);
            ctx.scale(1.16 - 0.16 * a, 1.16 - 0.16 * a);
            ctx.translate(-W / 2, -H / 2);
            ctx.fillStyle = 'rgba(4,12,24,.35)';
            ctx.fillRect(10, 16, W, H);
            ctx.fillStyle = '#dfe3e2';
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = 'rgba(60,80,95,.22)';
            ctx.lineWidth = 2;
            S.netz.kanten.forEach(k => ctx.stroke(k.pfad));
            ctx.restore();
        }
        if (t >= A[1] && t < A[2]) {
            // Bild wird von links nach rechts ausgerollt
            const v = weich(u(1)), x = R.x + R.w * v, rad = R.h * 0.055 * (1 - v * 0.55) * Math.min(1, (1 - v) * 9);
            ctx.save();
            ctx.beginPath();
            ctx.rect(R.x, R.y, R.w * v, R.h);
            ctx.clip();
            motivIn(R.x, R.y, R.w, R.h);
            ctx.restore();
            if (rad > 0.5) {
                let g = ctx.createLinearGradient(x + rad, 0, x + rad * 3.4, 0);
                g.addColorStop(0, 'rgba(4,12,24,.45)');
                g.addColorStop(1, 'rgba(4,12,24,0)');
                ctx.fillStyle = g;
                ctx.fillRect(x + rad, R.y, rad * 2.4, R.h);
                g = ctx.createLinearGradient(x - rad * 2.2, 0, x - rad, 0);
                g.addColorStop(0, 'rgba(4,12,24,0)');
                g.addColorStop(1, 'rgba(4,12,24,.35)');
                ctx.fillStyle = g;
                ctx.fillRect(x - rad * 2.2, R.y, rad * 1.3, R.h);
                g = ctx.createLinearGradient(x - rad, 0, x + rad, 0);
                [[0, '#aab6c2'], [0.3, '#ffffff'], [0.62, '#e6ebf0'], [1, '#8e9cab']].forEach(f => g.addColorStop(f[0], f[1]));
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.roundRect(x - rad, R.y - 6, rad * 2, R.h + 12, rad * 0.35);
                ctx.fill();
            }
        }
        if (t >= A[2] && t < A[3]) {
            const v = u(2);
            if (!P.noetig) motivIn(0, 0, W, H);
            else if (q.modus === 'schneiden') {
                const s = klemme(v / 0.62, 0, 1), f = klemme((v - 0.62) / 0.38, 0, 1);
                if (f === 0) {
                    motivIn(R.x, R.y, R.w, R.h);
                    ctx.fillStyle = 'rgba(8,20,36,' + 0.45 * Math.min(1, v * 8) + ')';
                    ctx.beginPath();
                    ctx.rect(R.x, R.y, R.w, R.h);
                    ctx.rect(0, 0, W, H);
                    ctx.fill('evenodd');
                    // Schnitt einmal ums Brett
                    const l = weich(s) * 2 * (W + H), ecken = [[0, 0], [W, 0], [W, H], [0, H], [0, 0]];
                    let rest = l, p = [0, 0], w = 0;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    for (let k = 0; k < 4 && rest > 0; k++) {
                        const E = ecken[k], F = ecken[k + 1], L = Math.abs(F[0] - E[0]) + Math.abs(F[1] - E[1]), d = Math.min(1, rest / L);
                        p = [E[0] + (F[0] - E[0]) * d, E[1] + (F[1] - E[1]) * d];
                        w = Math.atan2(F[1] - E[1], F[0] - E[0]);
                        ctx.lineTo(p[0], p[1]);
                        rest -= L;
                    }
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 5;
                    ctx.stroke();
                    klinge(ctx, p[0], p[1], w + 0.7, eck * 1.1);
                } else {
                    motivIn(R.x, R.y, 0, 0);
                    const e = f * f;
                    [[R.x, R.y, -R.x, R.h, -1, 0], [W, R.y, R.x + R.w - W, R.h, 1, 0], [0, R.y, W, -R.y, 0, -1], [0, H, W, R.y + R.h - H, 0, 1]].forEach(([x, y, w, h, a, b], n) => {
                        if (w < 1 || h < 1) return;
                        ctx.save();
                        ctx.globalAlpha = 1 - f;
                        ctx.translate(x + w / 2 + a * e * 220, y + h / 2 + b * e * 220 + e * 90);
                        ctx.rotate((n % 2 ? 1 : -1) * e * 0.12);
                        ctx.translate(-x - w / 2, -y - h / 2);
                        ctx.beginPath();
                        ctx.rect(x, y, w, h);
                        ctx.clip();
                        motivIn(R.x, R.y, R.w, R.h);
                        ctx.restore();
                    });
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, 0, W, H);
                    ctx.clip();
                    motivIn(R.x, R.y, R.w, R.h);
                    ctx.restore();
                }
            } else {
                const e = federn(klemme((v - 0.12) / 0.88, 0, 1)), m = (a, b) => a + (b - a) * e;
                const x = m(R.x, 0), y = m(R.y, 0), w = m(R.w, W), h = m(R.h, H);
                motivIn(x, y, w, h);
                // gelbe Griffe an den Seiten, an denen gezogen wird
                ctx.fillStyle = '#ffc53d';
                ctx.globalAlpha = Math.min(1, v * 8, (1 - v) * 4);
                const l = Math.min(W, H) * 0.12, d = 14;
                ctx.fillRect(x - d, y + h / 2 - l / 2, d, l);
                ctx.fillRect(x + w, y + h / 2 - l / 2, d, l);
                ctx.fillRect(x + w / 2 - l / 2, y - d, l, d);
                ctx.fillRect(x + w / 2 - l / 2, y + h, l, d);
                ctx.globalAlpha = 1;
            }
        }
        if (t >= A[3] && t < A[5]) {
            // Stanzen: eine Welle läuft schräg übers Bild, dahinter sind die Teile getrennt
            const f = u(3) * 1.22 - 0.04;
            ctx.drawImage(S.motiv, 0, 0);
            S.netz.teile.forEach(x => {
                if ((x.cx / W + x.cy / H) / 2 < f - 0.03) teil(ctx, S, x, 0);
            });
            ctx.lineCap = 'round';
            S.netz.kanten.forEach(k => {
                if (k.p < 0 || k.q < 0) return;
                const d = f - k.mitte;
                if (d < 0 || d > 0.16) return;
                ctx.globalAlpha = 1 - d / 0.16;
                ctx.strokeStyle = d < 0.05 ? '#fffbe6' : '#ffc53d';
                ctx.lineWidth = 7;
                ctx.stroke(k.pfad);
            });
            ctx.globalAlpha = 1;
        }
        if (t >= A[5]) {
            const s = t - A[5], schritt = Math.PI * 2 / S.schritte;
            brett(ctx, S);
            const reihe = S.stuecke.map((st, i) => [st, i, klemme((s - P.flug[i].d) / 1000, 0, 1)]);
            reihe.sort((a, b) => (a[2] > 0 ? 1 : 0) - (b[2] > 0 ? 1 : 0));
            reihe.forEach(([st, i, v]) => {
                const e = weich(v), bogen = Math.sin(Math.PI * v);
                stueck(ctx, S, st, {
                    x: st.px + (st.x - st.px) * e, y: st.py + (st.y - st.py) * e - bogen * H * 0.06,
                    w: (st.rot * schritt + P.flug[i].s) * e, licht: v < 0.5 ? 0 : st.rot * schritt,
                    m: 1 + bogen * 0.22, hoch: bogen
                });
            });
        }
        return t >= P.ende;
    }

    /* ---------- Konfetti aus kleinen Puzzleteilen ---------- */

    function konfetti(S, b, h) {
        const r = Math.random, farben = [];
        const c = leinwand(12, 8), g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(S.motiv, 0, 0, 12, 8);
        const d = g.getImageData(0, 0, 12, 8).data;
        for (let k = 0; k < d.length; k += 4) farben.push('rgb(' + d[k] + ',' + d[k + 1] + ',' + d[k + 2] + ')');
        farben.push('#ffc53d', '#ffffff');
        const muster = window.PuzzleFormen.erzeuge({ form: 'klassisch', ziel: 9, W: 60, H: 60, seed: 4 });
        const pfade = muster.teile.map(t => ({ p: new Path2D(text(t)), x: t.cx, y: t.cy }));
        return Array.from({ length: 110 }, () => ({
            x: r() * b, y: -30 - r() * h * 0.7, v: 0.12 + r() * 0.16, s: (r() - 0.5) * 0.08, w: r() * 6, d: (r() - 0.5) * 0.008,
            m: 0.6 + r() * 0.7, f: farben[Math.floor(r() * farben.length)], q: pfade[Math.floor(r() * 9)], k: r() * 6
        }));
    }
    function konfettiZeichnen(ctx, liste, dt, h) {
        let da = false;
        liste.forEach(k => {
            k.y += k.v * dt; k.x += k.s * dt + Math.sin(k.y / 60 + k.k) * 0.5; k.w += k.d * dt;
            if (k.y > h + 40) return;
            da = true;
            ctx.save();
            ctx.translate(k.x, k.y);
            ctx.rotate(k.w);
            ctx.scale(k.m, k.m * (0.35 + 0.65 * Math.abs(Math.cos(k.w * 1.7 + k.k))));
            ctx.translate(-k.q.x, -k.q.y);
            ctx.fillStyle = k.f;
            ctx.fill(k.q.p);
            ctx.restore();
        });
        return da;
    }

    window.PuzzleZeichnen = { klemme, weich, aus, flaeche, vorbereiten, stueck, teil, brett, festZeichnen, festDazu, introPlan, intro, konfetti, konfettiZeichnen };
})();

/* W-Seminar "Time" – Viable data 2½: Pilot lab (pilot-lab.html).
   Plain JS, no libraries; uses window.VD from viable-data.js (charts, tooltip, helpers).
   Nothing leaves the browser: files are read with FileReader, the last data set and the
   settings are kept in localStorage ('wsLab'), the chosen goal in 'wsLabGoal'; the data
   type is shared with the other viable-data pages ('wsDataTrack').

   Parts:  1 stats + distributions   2 CSV reading + column types   3 guide (GOALS, RECIPES)
           4 lab: loading, first look, preview, controls   5 analyses (one per mode)
           6 own charts (horizontal bars, slope chart)   7 results as text
   Example data: data/lab-*.csv (invented, pilot-sized; each has a small problem to find). */
(function () {
    'use strict';
    var VD = window.VD;
    if (!VD) return;
    var $ = VD.$, h = VD.h, esc = VD.esc, fmt = VD.fmt, svgEl = VD.svgEl, S = VD.stats;
    var SERIES = VD.SERIES;

    /* ============================================================ 1 stats */
    function sum(v) { return v.reduce(function (a, b) { return a + b; }, 0); }
    function mean(v) { return sum(v) / v.length; }
    function variance(v) { if (v.length < 2) return NaN; var m = mean(v); return v.reduce(function (a, x) { return a + (x - m) * (x - m); }, 0) / (v.length - 1); }
    function sd(v) { return Math.sqrt(variance(v)); }
    function quant(v, q) { return S.quantile(v, q); }
    function median(v) { return quant(v, .5); }
    function pearson(x, y) {
        var mx = mean(x), my = mean(y), sxy = 0, sxx = 0, syy = 0;
        for (var i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); syy += (y[i] - my) * (y[i] - my); }
        return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
    }
    function ranks(v) {
        var idx = v.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return a[0] - b[0]; }), r = new Array(v.length);
        for (var i = 0; i < idx.length;) {
            var j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
            for (var k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1;
            i = j + 1;
        }
        return r;
    }
    function lgamma(x) {
        var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
        var y = x, t = x + 5.5, s = 1.000000000190015;
        t -= (x + 0.5) * Math.log(t);
        for (var j = 0; j < 6; j++) s += c[j] / ++y;
        return -t + Math.log(2.5066282746310005 * s / x);
    }
    function betacf(a, b, x) {
        var FP = 1e-300, qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
        if (Math.abs(d) < FP) d = FP; d = 1 / d; var hh = d;
        for (var m = 1; m <= 300; m++) {
            var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
            d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; hh *= d * c;
            aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
            d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d;
            var del = d * c; hh *= del; if (Math.abs(del - 1) < 3e-14) break;
        }
        return hh;
    }
    function ibeta(x, a, b) {   // regularised incomplete beta I_x(a, b)
        if (x <= 0) return 0; if (x >= 1) return 1;
        var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
        return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
    }
    function gammaQ(a, x) {   // regularised upper incomplete gamma Q(a, x)
        if (x <= 0) return 1;
        var gln = lgamma(a), n, del, s;
        if (x < a + 1) {
            var ap = a; s = del = 1 / a;
            for (n = 0; n < 500; n++) { ap++; del *= x / ap; s += del; if (Math.abs(del) < Math.abs(s) * 3e-14) break; }
            return 1 - s * Math.exp(-x + a * Math.log(x) - gln);
        }
        var b = x + 1 - a, c = 1e300, d = 1 / b, hh = d;
        for (n = 1; n < 500; n++) {
            var an = -n * (n - a); b += 2;
            d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
            d = 1 / d; del = d * c; hh *= del; if (Math.abs(del - 1) < 3e-14) break;
        }
        return Math.exp(-x + a * Math.log(x) - gln) * hh;
    }
    function pT(t, df) { return ibeta(df / (df + t * t), df / 2, .5); }              // two-sided
    function pF(F, d1, d2) { return F <= 0 ? 1 : ibeta(d2 / (d2 + d1 * F), d2 / 2, d1 / 2); }
    function pChi(x, df) { return gammaQ(df / 2, x / 2); }
    var Z975 = 1.959964, Z80 = 0.841621;

    function welch(a, b) {
        var va = variance(a) / a.length, vb = variance(b) / b.length, t = (mean(b) - mean(a)) / Math.sqrt(va + vb);
        var df = (va + vb) * (va + vb) / (va * va / (a.length - 1) + vb * vb / (b.length - 1));
        return { t: t, df: df, p: pT(t, df) };
    }
    function cohenD(a, b) {
        var n1 = a.length, n2 = b.length, sp = Math.sqrt(((n1 - 1) * variance(a) + (n2 - 1) * variance(b)) / (n1 + n2 - 2));
        var d = (mean(b) - mean(a)) / sp, se = Math.sqrt((n1 + n2) / (n1 * n2) + d * d / (2 * (n1 + n2)));
        return { d: d, lo: d - Z975 * se, hi: d + Z975 * se, sp: sp };
    }
    function permTwo(a, b, reps) {
        var all = a.concat(b), na = a.length, obs = Math.abs(mean(b) - mean(a)), rnd = S.rnd(20261203), hit = 0, tot = sum(all);
        for (var r = 0; r < reps; r++) {
            var arr = all.slice(), sa = 0;
            for (var i = 0; i < na; i++) { var j = i + Math.floor(rnd() * (arr.length - i)), tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; sa += arr[i]; }
            if (Math.abs((tot - sa) / (all.length - na) - sa / na) >= obs - 1e-12) hit++;
        }
        return hit / reps;
    }
    function permSign(diff, reps) {
        var obs = Math.abs(mean(diff)), rnd = S.rnd(20261204), hit = 0;
        for (var r = 0; r < reps; r++) {
            var s = 0; for (var i = 0; i < diff.length; i++) s += rnd() < .5 ? diff[i] : -diff[i];
            if (Math.abs(s / diff.length) >= obs - 1e-12) hit++;
        }
        return hit / reps;
    }
    function nPerGroup(d) { d = Math.abs(d); return d < .05 ? Infinity : Math.ceil(2 * Math.pow((Z975 + Z80) / d, 2)) + 1; }
    function nPaired(dz) { dz = Math.abs(dz); return dz < .05 ? Infinity : Math.ceil(Math.pow((Z975 + Z80) / dz, 2)) + 2; }
    function nCorr(r) { r = Math.abs(r); return r < .05 || r >= .999 ? Infinity : Math.ceil(Math.pow((Z975 + Z80) / atanh(r), 2) + 3); }
    function atanh(x) { return .5 * Math.log((1 + x) / (1 - x)); }
    function rCI(r, n) { if (n < 4 || Math.abs(r) >= 1) return null; var z = atanh(r), se = 1 / Math.sqrt(n - 3); return [Math.tanh(z - Z975 * se), Math.tanh(z + Z975 * se)]; }

    /* labels and wording */
    function fp(p) { return isNaN(p) ? 'p = –' : p < .001 ? 'p < .001' : 'p = ' + p.toFixed(3).replace(/^0/, ''); }
    function f2(x) { return fmt(x, 2); }
    function nice2(x) { if (!isFinite(x)) return '–'; if (Number.isInteger(x)) return String(x); var a = Math.abs(x); return a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : fmt(x, 2); }
    function dWord(d) { d = Math.abs(d); return d < .2 ? 'tiny' : d < .5 ? 'small' : d < .8 ? 'medium' : 'large'; }
    function rWord(r) { r = Math.abs(r); return r < .1 ? 'no' : r < .3 ? 'a weak' : r < .5 ? 'a medium' : 'a strong'; }
    function kWord(k) { return k < .4 ? 'poor' : k < .6 ? 'moderate' : k < .8 ? 'substantial – not quite there yet' : 'very good'; }
    function aWord(a) { return a < .5 ? 'not acceptable' : a < .6 ? 'poor' : a < .7 ? 'questionable' : a < .8 ? 'acceptable' : a < .9 ? 'good' : 'very good'; }
    function nWord(n) { return n === Infinity ? 'more than you can ever recruit (the effect is close to zero)' : 'about ' + n; }
    function pct(x) { return Math.round(100 * x) + ' %'; }
    function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

    /* ============================================================ 2 CSV */
    var MISSING = /^(|na|n\/a|nan|null|none|-|–|—|\.|\?)$/i;
    function detectDelim(text) {
        var line = text.split(/\r?\n/).filter(function (l) { return l.trim(); })[0] || '';
        var best = ',', max = 0;
        ['\t', ';', ','].forEach(function (d) { var n = line.split(d).length - 1; if (n > max) { max = n; best = d; } });
        return best;
    }
    function parseText(text) {
        text = text.replace(/^﻿/, '');
        var delim = detectDelim(text), rows = [], row = [], cell = '', q = false;
        for (var i = 0; i < text.length; i++) {
            var c = text[i];
            if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
            else if (c === '"' && cell.trim() === '') { q = true; cell = ''; }
            else if (c === delim) { row.push(cell); cell = ''; }
            else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
            else cell += c;
        }
        if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
        rows = rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
        if (rows.length < 2) throw new Error('I need a header row and at least one data row.');
        var head = rows.shift().map(function (x, j) { return x.trim() || 'col' + (j + 1); }), seen = {};
        head = head.map(function (x) { var k = x, n = 2; while (seen[k]) k = x + '_' + n++; seen[k] = 1; return k; });
        var width = Math.max.apply(null, rows.map(function (r) { return r.length; }).concat([head.length]));
        while (head.length < width) head.push('col' + (head.length + 1));
        return { delim: delim, head: head, rows: rows.map(function (r) { var o = []; for (var j = 0; j < width; j++) o.push(r[j] === undefined ? '' : r[j].trim()); return o; }) };
    }
    function toNum(s) {
        var t = s.replace(/\s+/g, '');
        if (/^[+-]?\d+,\d+$/.test(t)) t = t.replace(',', '.');
        return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t) ? Number(t) : null;
    }
    var D = null;    // { name, n, cols: [{ name, type, raw, num, bad, levels, idLike }] }
    var off = {};    // excluded rows (index → true)
    function buildData(name, text) {
        var p = parseText(text), n = p.rows.length;
        var cols = p.head.map(function (hd, j) {
            var raw = p.rows.map(function (r) { return MISSING.test(r[j]) ? null : r[j]; });
            var filled = raw.filter(function (x) { return x !== null; });
            var nums = raw.map(function (x) { return x === null ? null : toNum(x); });
            var okN = nums.filter(function (x) { return x !== null; }).length;
            var c = { name: hd, raw: raw, filled: filled.length };
            if (filled.length && okN / filled.length >= .8) {
                c.type = 'num'; c.num = nums;
                c.bad = raw.map(function (x, i) { return x !== null && nums[i] === null; });
            } else {
                c.type = 'cat'; c.num = null; c.bad = raw.map(function () { return false; });
                var uniq = {}; filled.forEach(function (x) { uniq[x] = 1; });
                var avg = filled.length ? sum(filled.map(function (x) { return x.length; })) / filled.length : 0;
                if (Object.keys(uniq).length === filled.length && avg > 22) c.type = 'text';
            }
            var lv = {};
            if (c.type === 'num') nums.forEach(function (x) { if (x !== null) lv[x] = 1; }); else filled.forEach(function (x) { lv[x] = 1; });
            c.distinct = Object.keys(lv).length;
            c.idLike = /^(id|nr|no|number|code|participant|respondent|row)$/i.test(hd) || (c.type === 'cat' && c.distinct === filled.length && filled.length > 3);
            return c;
        });
        return { name: name, n: n, cols: cols, delim: p.delim };
    }
    function col(name) { for (var i = 0; D && i < D.cols.length; i++) if (D.cols[i].name === name) return D.cols[i]; return null; }
    function isOn(i) { return !off[i]; }
    function numsOf(name) { var c = col(name); return c && c.num ? c.num.map(function (x, i) { return isOn(i) ? x : null; }) : []; }
    function catsOf(name) {
        var c = col(name); if (!c) return [];
        return c.raw.map(function (x, i) { if (!isOn(i) || x === null || c.bad[i]) return null; return c.type === 'num' ? String(c.num[i]) : x; });
    }
    function levelsOf(name) {
        var c = col(name), seen = [], v = catsOf(name);
        v.forEach(function (x) { if (x !== null && seen.indexOf(x) < 0) seen.push(x); });
        if (c && c.type === 'num') seen.sort(function (a, b) { return Number(a) - Number(b); });
        return seen;
    }
    function idCol() { for (var i = 0; i < D.cols.length; i++) if (D.cols[i].idLike) return D.cols[i].name; return null; }
    function rowName(i) { var id = idCol(); return id ? col(id).raw[i] : 'row ' + (i + 1); }

    /* ============================================================ 3 guide */
    var GOALS = {
        describe: { b: 'Describe my results', s: 'one group, no comparison' },
        two: { b: 'Compare two groups', s: 'A vs. B – different people' },
        multi: { b: 'Compare A, B and a control', s: 'three or more groups' },
        paired: { b: 'Compare the same people twice', s: 'before/after, or everyone does both conditions' },
        relate: { b: 'See if X goes with Y', s: 'two numbers per person' },
        cats: { b: 'Count categories', s: 'answers or codes instead of numbers' },
        scale: { b: 'Check my items', s: 'do my questions or test items work?' },
        agree: { b: 'Check two coders', s: 'same segments, coded by two people' },
        trend: { b: 'Follow a change over time', s: 'years, weeks, rounds' }
    };
    var FOR_TYPE = {
        survey: ['describe', 'two', 'multi', 'paired', 'relate', 'cats', 'scale'],
        test: ['scale', 'describe', 'two', 'multi', 'paired', 'relate'],
        experiment: ['two', 'multi', 'paired', 'describe', 'relate', 'cats'],
        interview: ['cats', 'agree', 'describe'],
        coding: ['cats', 'agree', 'trend'],
        existing: ['trend', 'describe', 'relate', 'two', 'cats']
    };
    var G = function (id, t) { return '<a class="gl" href="glossary.html#g-' + id + '" target="_blank" rel="noopener">' + (t || 'glossary') + ' ↗</a>'; };
    var RECIPES = {
        describe: {
            intro: 'Before you compare anything, look at what you have: where the values sit, how far they spread – and whether anything is odd.',
            m: [
                ['Mean and median', 'mean', 'The typical value. If the two are far apart, a few extreme values pull the mean.', 'Fine to report – as a description of these few people, not of “students”.'],
                ['Standard deviation and range', 'sd', 'How much people differ. SD close to 0 means everyone answered the same: the question can’t show differences.', 'A tiny SD is a warning sign – often a ceiling or floor.'],
                ['Floor and ceiling', 'ceiling', 'How many chose the lowest or the highest option of a rating scale.', 'More than about half at one end → reword the item or widen the scale.'],
                ['Outliers', 'outlier', 'Values far away from the rest.', 'Check every one: typo, wrong unit, misunderstood question? Fix the instruction, not just the number.'],
                ['Frequencies', 'freq', 'For categories: how often each one occurs.', 'With 8 people, give counts (“3 of 8”), not percentages.']
            ],
            c: [['Histogram or answer bars', 'hist', 'the shape: piled up at one end, two humps, one odd value?'], ['Box plot', 'boxplot', 'median, middle half and outliers at a glance']],
            layout: 'One row per person, one column per variable.',
            tips: { interview: 'For interviews, “describe” means counting: how many of your 4 people mention a code. Use “Count categories” with the person column.', existing: 'Check units and gaps first: 476 next to 7.9 is minutes next to hours.', test: 'Describe the total score – or first check the items (“Check my items” builds the total for you).' }
        },
        two: {
            intro: 'Two groups of different people – fast vs. slow music, Year 7 vs. Year 12. Two questions: how big is the difference – and could it be chance?',
            m: [
                ['Mean (and median) per group', 'mean', 'The difference in your own units: “the slow group estimated 0.4 minutes longer”.', 'This is the number you talk about.'],
                ['Cohen’s d', 'd', 'The difference in SD units: 0.2 small, 0.5 medium, 0.8 large. Independent of the scale, so you can compare it with published studies.', 'With 8 per group, d wobbles a lot – the lab shows the range it could plausibly be in.'],
                ['Permutation test', 'perm', 'Shuffle the group labels thousands of times: how often does chance alone produce a difference this big? That share is p.', 'p &gt; .05 does not mean “no effect”: a pilot is far too small to find most effects.'],
                ['t-test', 'ttest', 'The standard test in published papers. Gives almost the same p as the permutation test.', 'Same as above – read it, don’t trust it yet.'],
                ['How many people do I need?', 'power', 'From your pilot d: how many people per group you need to find a difference of this size reliably (80 % power).', 'The most useful number a pilot gives you.']
            ],
            c: [['Box plot with one dot per person', 'boxplot', 'both groups side by side – overlap, spread and outliers']],
            layout: 'One row per person; one column says the group, one column holds the measurement.',
            tips: { experiment: 'Add your manipulation check (e.g. how fast the music felt) as another column and compare it too: it should differ clearly – otherwise the experiment can’t work.', survey: 'Comparing a scale between groups? Build the score first: “Check my items” adds it as a new column.', test: 'Comparing test scores? “Check my items” adds the total as a new column.' }
        },
        multi: {
            intro: 'Three or more groups – often two versions plus a control group that gets nothing (silence, no training). The control shows the baseline: did either version change anything at all?',
            m: [
                ['Mean and SD per group', 'mean', 'Where each group lies and how much it varies.', 'Look for a group with a very different spread – a sign of a problem in that condition.'],
                ['Each group vs. the control', 'control', 'Difference and Cohen’s d of every group compared with your reference group.', 'These differences are what you plan the main study with.'],
                ['ANOVA (F test)', 'anova', 'One test for the question: do the groups differ at all?', 'Needs many people; in a pilot, read the differences, not p.'],
                ['η² (eta squared)', 'eta', 'Share of all differences that goes with the group: .01 small, .06 medium, .14 large.', 'Very rough with few people per group.']
            ],
            c: [['Box plots, one per group', 'boxplot', 'all groups and the control on one scale']],
            note: 'Every extra comparison is another chance of a fluke ' + G('multiple', 'multiple tests') + '. Decide in your data plan which comparisons matter.',
            layout: 'Same as for two groups: the group column simply has three (or more) values.',
            tips: { experiment: 'Random assignment matters even more with three groups – check that the groups are similar in age or year.' }
        },
        paired: {
            intro: 'Every person gives two values: before and after, Monday and Friday, or both music conditions. Each person is their own reference – that is why you need far fewer people.',
            m: [
                ['Mean difference', 'rawdiff', 'On average, how much higher is the second value?', 'Report it in your units.'],
                ['Up, down, same', 'paired', 'Simple and honest: “8 of 10 felt Friday’s lesson was longer”.', 'Often the clearest sentence a pilot gives you.'],
                ['Cohen’s d for pairs (d<sub>z</sub>)', 'd', 'Mean difference divided by the SD of the differences.', 'Use it to estimate how many people you need.'],
                ['Paired t-test / sign-flip test', 'paired', 'Could the average difference be chance? The sign-flip test randomly swaps “before” and “after” in each pair.', 'Read it as a first impression only.']
            ],
            c: [['Slope chart', 'linechart', 'one line per person: do most lines go up?'], ['Box plots of both measurements', 'boxplot', 'level and spread of each']],
            note: 'Same people twice can mean practice or boredom effects: let half of the people do the conditions in the other order ' + G('counter', 'counterbalancing') + '.',
            layout: 'One row per person, one column per measurement (before, after).',
            tips: { test: 'Pre/post test: make sure both versions are equally hard – otherwise you measure the test, not the learning.' }
        },
        relate: {
            intro: 'Two numbers per person – phone time and how fast the week felt. Do they go together?',
            m: [
                ['Pearson’s r', 'pearson', 'From −1 to +1: .1 weak, .3 medium, .5 strong. The sign shows the direction.', 'With 12 people, r = .5 could really be anything from about 0 to .8 – the lab shows the range.'],
                ['Spearman’s ρ', 'spearman', 'The same idea with ranks – better for 1–5 ratings and with outliers.', 'If r and ρ differ a lot, look for an outlier in the scatter plot.'],
                ['r² and p', 'r2', 'r² is the share of the variation the two have in common; p asks if r could be chance.', 'p means little with this n.']
            ],
            c: [['Scatter plot with trend line', 'scatter', 'one dot per person – the shape tells you more than r']],
            note: 'Correlation is not causation ' + G('causation', 'why') + ': phone time and the feeling of time may both depend on a third thing (stress, sleep).',
            layout: 'One row per person, one column for each measurement.',
            tips: {}
        },
        cats: {
            intro: 'Answers in categories (gaming, friends, sports) or codes from interviews and texts: you count.',
            m: [
                ['Frequencies', 'freq', 'How often each category occurs – as counts, and as % with larger samples.', 'Give counts: “5 of 16”. Look for categories nobody uses and an “other” that is too big.'],
                ['Cross table by group', 'crosstab', 'Do Year 7 and Year 12 choose different categories? Percentages within each group.', 'Compare the pattern, not single cells.'],
                ['χ² test and Cramér’s V', 'chi', 'Could the different pattern be chance? V is the effect size (.1 small, .3 medium, .5 large).', 'With fewer than 5 expected per cell, χ² is unreliable – the lab warns you. Then just describe.'],
                ['Count people, not mentions', 'theme', 'In interviews a talkative person produces many segments. Count how many people mention a code.', 'Choose the person column under “count each … once”.']
            ],
            c: [['Bar chart', 'bar', 'categories sorted by size; per group side by side']],
            layout: 'One row per person (or segment); the category written as a word – spelled the same way every time.',
            tips: { coding: 'Check your coding first: “Check two coders”.', interview: 'Check your coding first: “Check two coders”. Then count people per code.' }
        },
        scale: {
            intro: 'Several questions that should measure one thing (time pressure), or the items of your test. Do they agree with each other, and does every single one do its job?',
            m: [
                ['Cronbach’s α', 'cronbach', 'Do the items measure the same thing? .70 is the usual minimum; with 4–6 items .60 can be acceptable in a pilot.', 'α from 10 people is a rough guide.'],
                ['Item–rest correlation', 'itemrest', 'Does this item go with the others? Below .20 weak; negative = probably worded the other way round, or misunderstood.', 'A negative value is a clear signal even in a tiny pilot.'],
                ['α if item dropped', 'cronbach', 'Would the scale get better without this item?', 'Don’t drop items only because of the numbers – read the item first.'],
                ['Item mean / difficulty', 'difficulty', 'Rating items: where the answers sit. Test items: share correct – ideally between .20 and .80.', 'An item everyone gets right (or wrong) tells you nothing.'],
                ['Floor and ceiling', 'ceiling', 'How many chose the lowest or highest option.', 'An item with no spread can’t correlate with anything.']
            ],
            c: [['Bar chart of item–rest correlations', 'bar', 'the weak and negative items stand out']],
            note: 'When the items work, the lab adds the score (mean of the items, or the number correct) as a new column – then compare it between groups.',
            layout: 'One row per person, one column per item with the raw answer (1–5, or 1/0 for right/wrong).',
            tips: { test: 'Right/wrong items: write 1 and 0, not “correct”/“wrong”.' }
        },
        agree: {
            intro: 'Two people code the same segments independently. If they often disagree, your categories are not clear yet – fix the codebook before you code everything.',
            m: [
                ['Percent agreement', 'agree', 'Share of segments with the same code.', 'Easy to read, but some agreement happens by chance.'],
                ['Cohen’s κ', 'kappa', 'Agreement corrected for chance: 0 = chance level, 1 = perfect. Aim for .80; below .60 rework the codebook.', 'With 15 segments, one more disagreement changes κ a lot.'],
                ['Who disagrees about what?', 'catsystem', 'The agreement table shows which two codes get mixed up.', 'Each confusion points to a vague boundary in your codebook.']
            ],
            c: [['Agreement table', 'crosstab', 'coder A in rows, coder B in columns; the diagonal is agreement'], ['List of disagreements', 'codebook', 'go through them together and sharpen the definitions']],
            note: 'Then code a fresh set of segments and check again – not the same ones you have just discussed.',
            layout: 'One row per segment: id, (person), text, code of coder A, code of coder B.',
            tips: {}
        },
        trend: {
            intro: 'Values over time – years, weeks, rounds. What changed, how fast – and is there a jump that needs explaining?',
            m: [
                ['Change from first to last', 'rawdiff', 'The overall change in your units.', 'Depends heavily on the first and the last point – look at the whole line.'],
                ['Average change per step', 'regression', 'The slope of the trend line: per year, per week.', 'One unusual year can tilt it.'],
                ['r with time', 'pearson', 'How steadily the values rise or fall.', 'A trend is not an explanation.'],
                ['Biggest jump', 'linechart', 'The largest change between two neighbouring points.', 'Check whether the method or definition changed there.']
            ],
            c: [['Line chart', 'linechart', 'the development at a glance']],
            layout: 'One row per time point; if there are several rows per time point, the lab uses their mean.',
            tips: { coding: 'Counting codes per decade? Use one row per decade with the share of the code.' }
        }
    };
    /* practice data: file, label, preset selections per mode */
    var EXAMPLES = [
        { f: 'lab-two-groups.csv', l: 'Experiment: fast vs. slow music', s: '17 people · estimated length of a 3-minute wait', mode: 'two', sel: { two: { v: 'estimate', g: 'group', A: 'fast', B: 'slow' }, describe: { v: 'estimate' } } },
        { f: 'lab-control.csv', l: 'Experiment with a control group', s: '18 people · fast, slow, silence', mode: 'multi', sel: { multi: { v: 'estimate', g: 'group', ref: 'silence' } } },
        { f: 'lab-paired.csv', l: 'Same people twice', s: '10 people · felt length of a lesson, Monday vs. Friday', mode: 'paired', sel: { paired: { a: 'monday', b: 'friday' } } },
        { f: 'lab-relate.csv', l: 'Two measures per person', s: '12 people · phone time and how fast the week felt', mode: 'relate', sel: { relate: { x: 'phone_h', y: 'week_fast' } } },
        { f: 'lab-survey.csv', l: 'Survey scale', s: '12 people · 5 time-pressure items, Year 10 and 12', mode: 'scale', sel: { describe: { v: 'tp5' } } },
        { f: 'lab-test.csv', l: 'Test items', s: '10 people · 6 right/wrong items', mode: 'scale' },
        { f: 'lab-categories.csv', l: 'Answers in categories', s: '16 people · “When does time fly for you?”', mode: 'cats', sel: { cats: { c: 'answer', s: 'year', o: '' } } },
        { f: 'lab-interview-codes.csv', l: 'Interview codes, two coders', s: '4 people · 16 segments', mode: 'agree', sel: { agree: { a: 'coder_a', b: 'coder_b' }, cats: { c: 'coder_a', s: '', o: 'person' }, describe: { v: 'coder_a' } } },
        { f: 'lab-trend.csv', l: 'Values over time', s: '10 years · homework minutes per day', mode: 'trend', sel: { trend: { t: 'year', v: 'homework_min' } } }
    ];
    var GOAL_EX = {
        describe: { survey: 'lab-survey.csv', test: 'lab-test.csv', interview: 'lab-interview-codes.csv', coding: 'lab-interview-codes.csv', existing: 'lab-trend.csv', x: 'lab-two-groups.csv' },
        two: { x: 'lab-two-groups.csv' }, multi: { x: 'lab-control.csv' }, paired: { x: 'lab-paired.csv' }, relate: { x: 'lab-relate.csv' },
        cats: { interview: 'lab-interview-codes.csv', coding: 'lab-interview-codes.csv', x: 'lab-categories.csv' },
        scale: { test: 'lab-test.csv', x: 'lab-survey.csv' }, agree: { x: 'lab-interview-codes.csv' }, trend: { x: 'lab-trend.csv' }
    };

    var type = null, goal = VD.store('wsLabGoal');
    function renderGoals() {
        var box = $('goals'); box.innerHTML = '';
        var list = type && FOR_TYPE[type] ? FOR_TYPE[type] : Object.keys(GOALS);
        if (goal && list.indexOf(goal) < 0) goal = null;
        list.forEach(function (k) {
            var b = h('button', 'goal', '<b>' + GOALS[k].b + '</b>' + GOALS[k].s, box);
            b.type = 'button'; b.setAttribute('aria-pressed', k === goal ? 'true' : 'false');
            b.addEventListener('click', function () { goal = k; VD.store('wsLabGoal', k); renderGoals(); $('recipe').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
        });
        renderRecipe();
    }
    function renderRecipe() {
        var box = $('recipe');
        if (!goal) { box.hidden = true; return; }
        var r = RECIPES[goal], tl = type ? VD.TRACKS.filter(function (t) { return t.id === type; })[0] : null;
        box.hidden = false;
        var html = '<h3>' + GOALS[goal].b + (tl ? ' <small class="small" style="font-family:var(--sans)">· ' + tl.label.toLowerCase() + '</small>' : '') + '</h3><p>' + r.intro + '</p>';
        html += '<div class="rgrid"><div><h4>Numbers that fit</h4><ul class="mlist">';
        r.m.forEach(function (m) { html += '<li><b>' + m[0] + '</b>' + G(m[1]) + '<br>' + m[2] + '<span class="pl">' + m[3] + '</span></li>'; });
        html += '</ul></div><div><h4>Charts that fit</h4><ul class="mlist">';
        r.c.forEach(function (c) { html += '<li style="--k: var(--s3)"><b>' + c[0] + '</b>' + G(c[1]) + '<br>' + c[2] + '</li>'; });
        html += '</ul><h4 style="margin-top:1.1rem">Your table</h4><p class="small" style="margin:0">' + r.layout + ' <a href="#layout">Examples ↓</a></p>';
        if (r.note) html += '<div class="note">' + r.note + '</div>';
        if (type && r.tips[type]) html += '<div class="note"><b>' + tl.label + ':</b> ' + r.tips[type] + '</div>';
        html += '</div></div><div class="actions"><button class="btn-go" type="button" id="go-ex">Try it with practice data</button><button class="btn-go ghost" type="button" id="go-own">Use it with my data</button></div>';
        box.innerHTML = html;
        $('go-ex').addEventListener('click', function () {
            var ex = GOAL_EX[goal], f = (type && ex[type]) || ex.x;
            loadExample(f, goal);
            $('lab').scrollIntoView({ behavior: 'smooth' });
        });
        $('go-own').addEventListener('click', function () {
            state.mode = goal; save();
            if (D) { renderCtrl(); run(); $('lab').scrollIntoView({ behavior: 'smooth' }); }
            else { $('load').scrollIntoView({ behavior: 'smooth' }); $('loaded').innerHTML = '<span>Now load your table – the lab will open with “' + GOALS[goal].b + '”.</span>'; }
        });
    }

    /* ============================================================ 4 lab */
    var state = { mode: 'describe', sel: {}, show: {} };
    var stored = VD.store('wsLab');
    function save() {
        var o = { mode: state.mode, sel: state.sel, show: state.show };
        if (D && D.text && D.text.length < 300000) { o.name = D.name; o.text = D.text; o.off = Object.keys(off); }
        VD.store('wsLab', o);
    }

    function useText(name, text, preset) {
        try { D = buildData(name, text); D.text = text; }
        catch (e) { $('loaded').innerHTML = '<span style="color:var(--bad)">This could not be read: ' + esc(e.message) + '</span>'; return; }
        off = {};
        if (preset) {
            state.mode = preset.mode || state.mode;
            Object.keys(preset.sel || {}).forEach(function (m) { state.sel[m] = JSON.parse(JSON.stringify(preset.sel[m])); });
        }
        // forget selections that don't fit the new table
        Object.keys(state.sel).forEach(function (m) {
            var s = state.sel[m];
            Object.keys(s).forEach(function (k) { if (typeof s[k] === 'string' && s[k] && !col(s[k]) && ['A', 'B', 'ref'].indexOf(k) < 0) delete s[k]; });
            if (s.items) s.items = s.items.filter(col);
        });
        afterLoad();
    }
    function afterLoad() {
        var nn = D.cols.filter(function (c) { return c.type === 'num'; }).length;
        $('loaded').innerHTML = 'Loaded <b>' + esc(D.name) + '</b>: ' + plural(D.n, 'row') + ', ' + plural(D.cols.length, 'column') + ' (' + nn + ' with numbers). <button class="pill" type="button" id="clear" style="--c: var(--bad)">Remove data</button>';
        $('clear').addEventListener('click', function () { D = null; off = {}; save(); $('labgrid').hidden = true; $('loaded').innerHTML = 'Data removed from this browser.'; });
        $('labgrid').hidden = false;
        save(); renderFirstLook(); renderPreview(); renderCtrl(); run();
    }
    function loadExample(f, mode) {
        var ex = EXAMPLES.filter(function (e) { return e.f === f; })[0] || { f: f };
        fetch('data/' + f).then(function (r) { if (!r.ok) throw new Error(f); return r.text(); }).then(function (t) {
            var preset = { mode: mode || ex.mode, sel: ex.sel || {} };
            useText(f, t, preset);
        }).catch(function () { $('loaded').innerHTML = '<span style="color:var(--bad)">The practice file could not be loaded – open the page via the web server.</span>'; });
    }
    function initLoad() {
        var list = $('exlist');
        EXAMPLES.forEach(function (e) {
            var b = h('button', null, '<b>' + e.l + '</b><br><small>' + e.s + '</small>', list);
            b.type = 'button'; b.addEventListener('click', function () { loadExample(e.f); });
        });
        function readFile(file) {
            if (!file) return;
            if (/\.(xlsx|xls|ods|numbers)$/i.test(file.name)) { $('loaded').innerHTML = '<span style="color:var(--bad)">This is a spreadsheet file. In Excel: File → Save as → CSV UTF-8 – or copy the cells and paste them.</span>'; return; }
            var fr = new FileReader();
            fr.onload = function () { useText(file.name, String(fr.result)); };
            fr.readAsText(file);
        }
        $('file').addEventListener('change', function () { readFile(this.files[0]); this.value = ''; });
        var drop = $('drop');
        ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
        ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
        drop.addEventListener('drop', function (e) { readFile(e.dataTransfer.files[0]); });
        $('paste-go').addEventListener('click', function () { var t = $('paste').value; if (t.trim()) useText('pasted data', t); });
        if (stored) {
            state.mode = stored.mode || 'describe'; state.sel = stored.sel || {}; state.show = stored.show || {};
            if (stored.text) {
                try { D = buildData(stored.name, stored.text); D.text = stored.text; (stored.off || []).forEach(function (i) { off[i] = true; }); afterLoad(); } catch (e) { D = null; }
            }
        }
    }

    /* ---------- first look: what is in the table, what looks odd */
    function outlierInfo(v) {
        if (v.length < 4) return null;
        var q1 = quant(v, .25), q3 = quant(v, .75), iqr = q3 - q1;
        return { q1: q1, q3: q3, iqr: iqr, lo: q1 - 1.5 * iqr, hi: q3 + 1.5 * iqr, flo: q1 - 3 * iqr, fhi: q3 + 3 * iqr };
    }
    function renderFirstLook() {
        var box = $('firstlook'); box.innerHTML = '';
        h('summary', null, 'First look: what’s in your table?', box);
        var flags = [], tb = '<div class="scroll-x"><table class="dt"><thead><tr><th>column</th><th>kind</th><th class="num">filled</th><th class="num">empty</th><th>values</th></tr></thead><tbody>';
        D.cols.forEach(function (c) {
            var used = c.raw.filter(function (x, i) { return isOn(i); }), empty = used.filter(function (x) { return x === null; }).length;
            var kind = c.type === 'num' ? 'numbers' : c.type === 'text' ? 'text' : 'categories', desc;
            if (c.idLike) kind = 'id';
            if (c.type === 'num') {
                var v = numsOf(c.name).filter(function (x) { return x !== null; });
                desc = v.length ? nice2(Math.min.apply(null, v)) + ' to ' + nice2(Math.max.apply(null, v)) + ' · ' + c.distinct + ' different' : '–';
                var bad = c.raw.filter(function (x, i) { return isOn(i) && c.bad[i]; });
                if (bad.length) flags.push(['b', '<b>' + esc(c.name) + '</b>: ' + bad.map(function (x) { return '“' + esc(x) + '”'; }).slice(0, 4).join(', ') + ' ' + (bad.length === 1 ? 'is' : 'are') + ' not a number – left out. Remove units or text from the cell.']);
                var o = outlierInfo(v);
                if (o && o.iqr > 0) {
                    var far = []; c.num.forEach(function (x, i) { if (isOn(i) && x !== null && (x < o.flo || x > o.fhi)) far.push(esc(rowName(i)) + ': ' + x); });
                    if (far.length) flags.push(['b', '<b>' + esc(c.name) + '</b>: ' + far.join(', ') + ' – very far from all other values. Wrong unit? Typo? Untick the row below if you can’t fix it, and note it in your cleaning log.']);
                }
                if (v.length > 2 && c.distinct === 1) flags.push(['w', '<b>' + esc(c.name) + '</b>: everyone has the same value (' + v[0] + ') – this column can’t show any differences.']);
            } else {
                var lv = levelsOf(c.name);
                desc = c.type === 'text' ? 'free text' : lv.length + ' different: ' + lv.slice(0, 5).map(esc).join(', ') + (lv.length > 5 ? ', …' : '');
                if (c.type === 'cat' && !c.idLike) {
                    var norm = {}; lv.forEach(function (x) { var k = x.toLowerCase().replace(/\s+/g, ' ').trim(); (norm[k] = norm[k] || []).push(x); });
                    Object.keys(norm).forEach(function (k) { if (norm[k].length > 1) flags.push(['b', '<b>' + esc(c.name) + '</b>: ' + norm[k].map(function (x) { return '“' + esc(x) + '”'; }).join(' and ') + ' count as different categories. Write them the same way in your file.']); });
                    var single = lv.filter(function (x) { return catsOf(c.name).filter(function (y) { return y === x; }).length === 1; });
                    if (lv.length > 3 && single.length > lv.length / 2) flags.push(['w', '<b>' + esc(c.name) + '</b>: most categories occur only once. Too many categories – or free text that still needs coding?']);
                }
            }
            if (empty && c.type !== 'num' && empty > .7 * used.length) flags.push(['w', '<b>' + esc(c.name) + '</b>: mostly empty – fine for a notes column. Read the notes: they often explain odd values.']);
            else if (empty) flags.push(['w', '<b>' + esc(c.name) + '</b>: ' + plural(empty, 'empty cell') + '. Who skipped it – and why? An unclear question?']);
            tb += '<tr><td><code>' + esc(c.name) + '</code></td><td>' + kind + '</td><td class="num">' + (used.length - empty) + '</td><td class="num">' + empty + '</td><td>' + desc + '</td></tr>';
        });
        tb += '</tbody></table></div>';
        var on = D.n - Object.keys(off).length;
        if (on < D.n) flags.unshift(['w', plural(D.n - on, 'row') + ' left out by you. Say so in your method chapter.']);
        if (on < 10) flags.push(['w', 'Only ' + on + ' rows: enough to find problems, far too few to test your hypothesis.']);
        if (!flags.filter(function (f) { return f[0] !== 'g'; }).length) flags.push(['g', 'Nothing odd found: no text in number columns, no extreme values, no spelling variants.']);
        h('ul', 'flags', flags.map(function (f) { return '<li class="' + f[0] + '">' + f[1] + '</li>'; }).join(''), box);
        h('div', null, tb, box);
    }

    /* ---------- the table itself, with a switch per row */
    function renderPreview() {
        var box = $('preview'); box.innerHTML = '';
        var on = D.n - Object.keys(off).length;
        h('summary', null, 'Your table (' + on + ' of ' + D.n + ' rows used) – untick a row to leave it out', box);
        var flagged = {};
        D.cols.forEach(function (c) {
            if (c.type !== 'num') return;
            var v = c.num.filter(function (x, i) { return x !== null && isOn(i); }), o = outlierInfo(v);
            c.num.forEach(function (x, i) { if (c.bad[i] || (o && o.iqr > 0 && x !== null && (x < o.flo || x > o.fhi))) flagged[i + ':' + c.name] = 1; });
        });
        var html = '<div class="scroll-x"><table class="dt"><thead><tr><th>use</th>' + D.cols.map(function (c) { return '<th>' + esc(c.name) + '</th>'; }).join('') + '</tr></thead><tbody>';
        var max = Math.min(D.n, 300);
        for (var i = 0; i < max; i++) {
            html += '<tr' + (off[i] ? ' class="off"' : '') + '><td><input type="checkbox" data-row="' + i + '"' + (off[i] ? '' : ' checked') + ' aria-label="use row ' + (i + 1) + '"></td>';
            D.cols.forEach(function (c) {
                var x = c.raw[i], cls = flagged[i + ':' + c.name] ? ' class="flag"' : (c.type === 'num' ? ' class="num"' : '');
                var s = x === null ? '' : String(x); if (s.length > 40) s = s.slice(0, 38) + '…';
                html += '<td' + cls + (x && x.length > 40 ? ' title="' + esc(x) + '"' : '') + '>' + esc(s) + '</td>';
            });
            html += '</tr>';
        }
        html += '</tbody></table></div>' + (D.n > max ? '<p class="small">Showing the first ' + max + ' rows.</p>' : '');
        h('div', null, html, box);
        box.querySelectorAll('input[data-row]').forEach(function (cb) {
            cb.addEventListener('change', function () {
                var i = +cb.getAttribute('data-row');
                if (cb.checked) delete off[i]; else off[i] = true;
                cb.closest('tr').classList.toggle('off', !cb.checked);
                box.querySelector('summary').textContent = 'Your table (' + (D.n - Object.keys(off).length) + ' of ' + D.n + ' rows used) – untick a row to leave it out';
                save(); renderFirstLook(); run();
            });
        });
    }

    /* ---------- controls */
    var MODES = {
        describe: { f: [['v', 'Variable', 'any']], o: [['centre', 'Mean and median'], ['spread', 'SD, range, quartiles'], ['ends', 'Floor and ceiling (rating scales)'], ['outl', 'Outliers'], ['dist', 'Histogram / answer bars'], ['box', 'Box plot'], ['freq', 'Frequencies (categories)']] },
        two: { f: [['v', 'Measurement', 'num'], ['g', 'Group column', 'group']], o: [['desc', 'Numbers per group'], ['diff', 'Difference of the means'], ['d', 'Cohen’s d'], ['perm', 'Permutation test'], ['t', 't-test (Welch)'], ['power', 'People needed'], ['box', 'Box plot']] },
        multi: { f: [['v', 'Measurement', 'num'], ['g', 'Group column', 'group']], o: [['desc', 'Numbers per group'], ['ref', 'Each group vs. the reference'], ['anova', 'ANOVA and η²'], ['box', 'Box plot']] },
        paired: { f: [['a', 'First measurement (before)', 'num'], ['b', 'Second measurement (after)', 'num']], o: [['desc', 'Numbers for both'], ['updown', 'Up, down, same'], ['d', 'Cohen’s d (pairs)'], ['t', 'Paired t-test'], ['perm', 'Sign-flip test'], ['power', 'People needed'], ['slope', 'Slope chart'], ['box', 'Box plots']] },
        relate: { f: [['x', 'X (first measure)', 'num'], ['y', 'Y (second measure)', 'num']], o: [['r', 'Pearson’s r'], ['rho', 'Spearman’s ρ'], ['p', 'p and r²'], ['power', 'People needed'], ['scatter', 'Scatter plot']] },
        cats: { f: [['c', 'Category column', 'cat'], ['s', 'Split by group (optional)', 'groupopt'], ['o', 'Count each … once (optional)', 'idopt']], o: [['freq', 'Frequencies'], ['bars', 'Bar chart'], ['cross', 'Cross table'], ['chi', 'χ² test and Cramér’s V']] },
        scale: { f: [], o: [['alpha', 'Cronbach’s α'], ['items', 'Item table'], ['ichart', 'Item–rest chart'], ['dist', 'Distribution of the score']] },
        agree: { f: [['a', 'Coder A', 'cat'], ['b', 'Coder B', 'cat'], ['id', 'Segment id (optional)', 'idopt'], ['t', 'Text (optional)', 'idopt']], o: [['k', '% agreement and κ'], ['matrix', 'Agreement table'], ['list', 'List of disagreements']] },
        trend: { f: [['t', 'Time column', 'time'], ['v', 'Value', 'num']], o: [['change', 'Change and slope'], ['jump', 'Biggest jump'], ['line', 'Line chart']] }
    };
    function sel() { return state.sel[state.mode] || (state.sel[state.mode] = {}); }
    function shows(id) { var s = state.show[state.mode]; return !s || s[id] !== false; }

    function candidates(kind) {
        return D.cols.filter(function (c) {
            if (kind === 'num') return c.type === 'num';
            if (kind === 'group' || kind === 'groupopt') return c.type !== 'text' && c.distinct >= 2 && c.distinct <= 12 && !c.idLike;
            if (kind === 'cat') return c.type !== 'text' && c.distinct <= 40 && !(c.idLike && c.type !== 'num');
            if (kind === 'any') return c.type !== 'text';
            if (kind === 'time') return c.type === 'num' || c.type === 'cat';
            return true;   // idopt
        });
    }
    function defaultFor(kind, k, taken) {
        var cs = candidates(kind).filter(function (c) { return taken.indexOf(c.name) < 0; });
        if (kind === 'idopt') {
            if (state.mode === 'cats') { var p = cs.filter(function (c) { return /^(person|participant|name|interviewee|speaker)$/i.test(c.name); })[0]; return p ? p.name : ''; }
            if (k === 'id') { var ic = cs.filter(function (c) { return c.idLike; })[0]; return ic ? ic.name : ''; }
            if (k === 't') { var tc = cs.filter(function (c) { return c.type === 'text'; })[0]; return tc ? tc.name : ''; }
            return '';
        }
        if (kind === 'groupopt') {
            if (state.mode === 'cats') return '';
        }
        if (kind === 'num' || kind === 'any') {
            cs = cs.filter(function (c) { return !c.idLike; });
            cs.sort(function (a, b) { var ka = a.distinct >= 3 ? 0 : a.distinct === 2 ? 1 : 2, kb = b.distinct >= 3 ? 0 : b.distinct === 2 ? 1 : 2; return ka - kb; });
        }
        if (kind === 'group') {
            var fits = function (c) { return state.mode === 'multi' ? c.distinct >= 3 : c.distinct === 2; };
            var key = function (c) { return (c.type === 'cat' ? 0 : 2) + (fits(c) ? 0 : 1); };
            cs.sort(function (a, b) { return key(a) - key(b); });
        }
        if (kind === 'cat') cs = cs.filter(function (c) { return c.type === 'cat'; }).concat(cs.filter(function (c) { return c.type !== 'cat'; }));
        if (kind === 'time') { var tm = cs.filter(function (c) { return /year|date|week|time|month|round|decade|day/i.test(c.name); })[0]; if (tm) return tm.name; }
        if (state.mode === 'agree' && k === 'b') {
            var A = col(sel().a), la = A ? levelsOf(A.name) : [];
            cs.sort(function (x, y) { return overlap(levelsOf(y.name), la) - overlap(levelsOf(x.name), la); });
        }
        return cs.length ? cs[0].name : '';
    }
    function overlap(a, b) { return a.filter(function (x) { return b.indexOf(x) >= 0; }).length; }

    function field(box, label, opts, value, onchange, help) {
        var w = h('div', 'fld', null, box), id = 'f' + Math.random().toString(36).slice(2, 8);
        var lb = h('label', null, label, w); lb.setAttribute('for', id);
        var s = h('select', null, null, w); s.id = id;
        opts.forEach(function (o) { var op = h('option', null, null, s); op.value = o[0]; op.textContent = o[1]; });
        s.value = value; if (s.value !== value && opts.length) { s.value = opts[0][0]; }
        s.addEventListener('change', function () { onchange(s.value); });
        if (help) h('small', null, help, w);
        return s;
    }
    function colLabel(c) { return c.name + (c.type === 'num' ? ' (numbers)' : c.type === 'text' ? ' (text)' : ' (' + c.distinct + ' categories)'); }

    function renderCtrl() {
        var box = $('ctrl'); box.innerHTML = '';
        h('h3', null, 'I want to …', box);
        field(box, 'Analysis', Object.keys(GOALS).map(function (k) { return [k, GOALS[k].b]; }), state.mode, function (v) { state.mode = v; save(); renderCtrl(); run(); });
        h('hr', null, null, box);
        var md = MODES[state.mode], s = sel(), taken = [];
        h('h3', null, 'Columns', box);
        if (state.mode === 'scale') renderItems(box, s);
        md.f.forEach(function (f) {
            var k = f[0], kind = f[2], cs = candidates(kind), opts = cs.map(function (c) { return [c.name, colLabel(c)]; });
            if (kind === 'idopt' || kind === 'groupopt') opts.unshift(['', '— none —']);
            if (s[k] === undefined || (s[k] && !col(s[k])) || (s[k] && !cs.some(function (c) { return c.name === s[k]; }))) s[k] = defaultFor(kind, k, taken);
            if (s[k]) taken.push(s[k]);
            if (!opts.length) { h('p', 'small', f[1] + ': no fitting column in your table.', box); return; }
            var help = null;
            if (kind === 'group') help = 'The column that says which group each row belongs to.';
            if (k === 'o') help = 'Pick the person column to count people instead of mentions.';
            field(box, f[1], opts, s[k], function (v) { s[k] = v; if (k === 'g') { delete s.A; delete s.B; delete s.ref; } save(); renderCtrl(); run(); }, help);
        });
        if ((state.mode === 'two' || state.mode === 'multi') && s.g) {
            var lv = levelsOf(s.g), lo = lv.map(function (x) { return [x, x]; });
            if (state.mode === 'two' && lv.length >= 2) {
                if (lv.indexOf(s.A) < 0) s.A = lv[0];
                if (lv.indexOf(s.B) < 0 || s.B === s.A) s.B = lv.filter(function (x) { return x !== s.A; })[0];
                var r2 = h('div', 'row2', null, box);
                field(r2, 'Group A', lo, s.A, function (v) { s.A = v; if (s.B === v) s.B = lv.filter(function (x) { return x !== v; })[0]; save(); renderCtrl(); run(); });
                field(r2, 'Group B', lo, s.B, function (v) { s.B = v; if (s.A === v) s.A = lv.filter(function (x) { return x !== v; })[0]; save(); renderCtrl(); run(); });
            }
            if (state.mode === 'multi' && lv.length >= 2) {
                if (lv.indexOf(s.ref) < 0) s.ref = lv.filter(function (x) { return /control|silence|none|no_|baseline|ref/i.test(x); })[0] || lv[lv.length - 1];
                field(box, 'Reference (control) group', lo, s.ref, function (v) { s.ref = v; save(); run(); }, 'Every other group is compared with this one.');
            }
        }
        if (state.mode === 'describe' && s.v && col(s.v) && col(s.v).type === 'num') renderBounds(box, s, numsOf(s.v).filter(function (x) { return x !== null; }));
        h('hr', null, null, box);
        h('h3', null, 'Show', box);
        md.o.forEach(function (o) {
            var lab = h('label', 'chk', null, box), cb = h('input', null, null, lab);
            cb.type = 'checkbox'; cb.checked = shows(o[0]);
            h('span', null, o[1], lab);
            cb.addEventListener('change', function () { (state.show[state.mode] = state.show[state.mode] || {})[o[0]] = cb.checked; save(); run(); });
        });
    }
    function likert(v) { return v.length && v.every(function (x) { return Math.round(x) === x; }) && Math.max.apply(null, v) - Math.min.apply(null, v) <= 10; }
    function renderBounds(box, s, v) {
        if (!likert(v)) return;
        var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
        if (s.lo === undefined || s.lo === null) s.lo = lo;
        if (s.hi === undefined || s.hi === null) s.hi = hi;
        var w = h('div', 'fld', null, box);
        h('span', 'lb', 'Answer scale', w);
        var r = h('div', 'row2', null, w);
        [['lo', 'from'], ['hi', 'to']].forEach(function (b) {
            var lab = h('label', 'small', b[1] + ' ', r), inp = h('input', null, null, lab);
            inp.type = 'number'; inp.value = s[b[0]]; inp.step = 1;
            inp.addEventListener('change', function () { var x = Number(inp.value); if (isFinite(x)) { s[b[0]] = x; save(); run(); } });
        });
        h('small', null, 'Lowest and highest possible answer (e.g. 1 to 5) – the lab guessed it from your data.', w);
    }
    function renderItems(box, s) {
        var nums = D.cols.filter(function (c) { return c.type === 'num' && !c.idLike; });
        if (!s.items || !s.items.length) {
            var pat = nums.filter(function (c) { return /^[a-z_]*[a-z]_?\d+$/i.test(c.name) && c.distinct <= 11; });
            var byPre = {}; pat.forEach(function (c) { var p = c.name.replace(/_?\d+$/, ''); (byPre[p] = byPre[p] || []).push(c.name); });
            var best = Object.keys(byPre).sort(function (a, b) { return byPre[b].length - byPre[a].length; })[0];
            s.items = best && byPre[best].length >= 2 ? byPre[best] : nums.filter(function (c) { return c.distinct <= 11; }).map(function (c) { return c.name; });
            s.rev = [];
        }
        s.rev = s.rev || [];
        var w = h('div', 'fld', null, box);
        h('span', 'lb', 'Items that belong to one scale', w);
        var lst = h('div', 'itemlist', null, w);
        nums.forEach(function (c) {
            var r = h('div', 'ir', null, lst), l1 = h('label', 'chk', null, r), cb = h('input', null, null, l1);
            cb.type = 'checkbox'; cb.checked = s.items.indexOf(c.name) >= 0; h('span', null, esc(c.name), l1);
            var l2 = h('label', 'chk rev', null, r), rv = h('input', null, null, l2);
            rv.type = 'checkbox'; rv.checked = s.rev.indexOf(c.name) >= 0; rv.disabled = !cb.checked; h('span', null, 'reverse', l2);
            cb.addEventListener('change', function () {
                s.items = nums.map(function (x) { return x.name; }).filter(function (n) { return n === c.name ? cb.checked : s.items.indexOf(n) >= 0; });
                if (!cb.checked) s.rev = s.rev.filter(function (n) { return n !== c.name; });
                save(); renderCtrl(); run();
            });
            rv.addEventListener('change', function () {
                s.rev = s.rev.filter(function (n) { return n !== c.name; }); if (rv.checked) s.rev.push(c.name);
                save(); run();
            });
        });
        h('small', null, '“reverse” turns an item that is worded the other way round (“I usually have time to relax”): on a 1–5 scale, 5 becomes 1.', w);
        var all = []; s.items.forEach(function (n) { all = all.concat(numsOf(n).filter(function (x) { return x !== null; })); });
        if (all.length) renderBounds(box, s, all);
    }

    /* ============================================================ 5 analyses */
    var out, summary;
    function card(o) {
        var c = h('div', 'rc' + (o.wide ? ' wide' : ''), null, out);
        if (o.k) c.style.setProperty('--k', o.k);
        h('h4', null, esc(o.title) + (o.g ? ' <a href="glossary.html#g-' + o.g + '" target="_blank" rel="noopener">what is this? ↗</a>' : ''), c);
        if (o.big) h('div', 'big', o.big, c);
        if (o.html) h('div', null, o.html, c);
        if (o.means) h('p', 'means', '<b class="lbl">What it means: </b>' + o.means, c);
        if (o.careful) h('div', 'careful', o.careful, c);
        if (o.line) summary.push(o.line);
        return c;
    }
    function note(text) { card({ title: 'Not enough data', html: '<p>' + text + '</p>', wide: true, k: 'var(--warn)' }); }
    function table(head, rows, left) {
        var al = function (i) { return i && !left ? ' class="num"' : ''; };
        return '<div class="scroll-x"><table class="dt"><thead><tr>' + head.map(function (x, i) { return '<th' + al(i) + '>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
            rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + al(i) + '>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    function descRow(name, v) { return [esc(name), v.length, nice2(mean(v)), nice2(median(v)), v.length > 1 ? nice2(sd(v)) : '–', nice2(Math.min.apply(null, v)), nice2(Math.max.apply(null, v))]; }
    var DESC_HEAD = ['', 'n', 'mean', 'median', 'SD', 'min', 'max'];
    function small(n, per) { return n < 20 ? 'With ' + n + (per ? ' per group' : '') + ', this number is very uncertain. Use it to plan the main study, not as a finding.' : null; }

    function run() {
        out = $('results'); out.innerHTML = ''; summary = [];
        if (!D) return;
        $('res-head').hidden = false;
        $('res-title').textContent = 'Results: ' + GOALS[state.mode].b.toLowerCase();
        summary.push('Pilot lab – ' + D.name + ' – ' + GOALS[state.mode].b + ' (' + (D.n - Object.keys(off).length) + ' of ' + D.n + ' rows used)');
        try { A[state.mode](sel()); }
        catch (e) { note('Something went wrong with these settings: ' + esc(e.message)); }
        if (!out.children.length) h('div', 'hint-empty', 'Tick something under “Show” to see results.', out);
    }

    var A = {};
    A.describe = function (s) {
        var c = col(s.v); if (!c) return note('Choose a column.');
        if (c.type !== 'num') return A.cats({ c: s.v, s: '', o: '' }, true);
        var v = numsOf(s.v).filter(function (x) { return x !== null; }), miss = D.n - Object.keys(off).length - v.length;
        if (v.length < 2) return note('This column has fewer than two numbers.');
        var m = mean(v), md = median(v), sdv = sd(v), q1 = quant(v, .25), q3 = quant(v, .75);
        if (shows('centre')) {
            var skew = sdv > 0 && Math.abs(m - md) > .25 * sdv;
            card({ title: 'Centre', g: 'mean', big: 'M = ' + nice2(m) + ' <small>· median ' + nice2(md) + '</small>',
                means: 'The typical value of <code>' + esc(s.v) + '</code> is about ' + nice2(m) + ' (n = ' + v.length + (miss ? ', ' + miss + ' empty' : '') + '). ' + (skew ? 'Mean and median are quite far apart: a few extreme values pull the mean. Look at the outliers – the median is the safer number here.' : 'Mean and median are close: the values are fairly balanced.'),
                line: s.v + ': M = ' + nice2(m) + ', Mdn = ' + nice2(md) + ', n = ' + v.length });
        }
        if (shows('spread')) {
            card({ title: 'Spread', g: 'sd', big: 'SD = ' + nice2(sdv) + ' <small>· ' + nice2(Math.min.apply(null, v)) + ' to ' + nice2(Math.max.apply(null, v)) + '</small>',
                means: sdv === 0 ? 'Everyone gave the same value. This variable can’t show any differences – reword the question or change the scale.' : 'Most values lie roughly between ' + nice2(m - sdv) + ' and ' + nice2(m + sdv) + ' (M ± SD). The middle half lies between ' + nice2(q1) + ' and ' + nice2(q3) + ' (IQR ' + nice2(q3 - q1) + ').',
                line: s.v + ': SD = ' + nice2(sdv) + ', range ' + nice2(Math.min.apply(null, v)) + '–' + nice2(Math.max.apply(null, v)) });
        }
        if (shows('ends') && likert(v)) {
            var lo = s.lo !== undefined ? s.lo : Math.min.apply(null, v), hi = s.hi !== undefined ? s.hi : Math.max.apply(null, v);
            var nl = v.filter(function (x) { return x <= lo; }).length, nh = v.filter(function (x) { return x >= hi; }).length;
            var worst = Math.max(nl, nh) / v.length;
            card({ title: 'Floor and ceiling', g: 'ceiling', k: worst > .5 ? 'var(--bad)' : null, big: nh + ' of ' + v.length + ' at the top <small>· ' + nl + ' at the bottom</small>',
                means: worst > .5 ? 'More than half chose ' + (nh >= nl ? 'the highest' : 'the lowest') + ' option (' + (nh >= nl ? hi : lo) + '). Nearly everyone is at the end of the scale, so you can’t see differences between them. Make the statement more extreme, or the scale wider.' : worst > .3 ? 'Quite a few answers at one end – keep an eye on it.' : 'The answers use the scale well – no pile-up at either end.',
                line: s.v + ': ' + nh + '/' + v.length + ' at ' + hi + ', ' + nl + '/' + v.length + ' at ' + lo });
        }
        if (shows('outl')) {
            var o = outlierInfo(v), list = [];
            if (o) numsOf(s.v).forEach(function (x, i) { if (x !== null && (x < o.lo || x > o.hi)) list.push(esc(rowName(i)) + ': ' + x); });
            card({ title: 'Outliers', g: 'outlier', k: list.length ? 'var(--warn)' : null, big: list.length ? plural(list.length, 'value') : 'none',
                means: !o ? 'Too few values to decide.' : list.length ? list.join(', ') + ' – outside ' + nice2(o.lo) + ' to ' + nice2(o.hi) + ' (1.5 × IQR beyond the middle half). Check each one: typo, wrong unit, misunderstood question? Untick the row in the table if it is a mistake.' : 'No value lies far away from the others.',
                line: list.length ? s.v + ': outliers ' + list.join(', ').replace(/<[^>]+>/g, '') : null });
        }
        if (shows('dist')) {
            var cd = card({ title: likert(v) ? 'Answers' : 'Histogram', g: likert(v) ? 'bar' : 'hist', wide: true });
            if (likert(v)) {
                var a = s.lo !== undefined ? s.lo : Math.min.apply(null, v), b = s.hi !== undefined ? s.hi : Math.max.apply(null, v), labs = [], vals = [];
                for (var x = a; x <= b; x++) { labs.push(String(x)); vals.push(v.filter(function (y) { return y === x; }).length); }
                VD.chart(cd, 'bars', { labels: labs, values: vals, title: 'How often each answer was given', xlabel: s.v, ylabel: 'people' });
            } else VD.chart(cd, 'hist', { values: v, bins: Math.max(4, Math.min(12, Math.ceil(Math.sqrt(v.length)) + 1)), title: 'Distribution of ' + s.v, xlabel: s.v, ylabel: 'count' });
        }
        if (shows('box')) { var cb = card({ title: 'Box plot', g: 'boxplot', wide: true }); var gg = {}; gg[s.v] = v; VD.chart(cb, 'boxplot', { groups: gg, title: s.v }); h('p', 'small', 'Box = middle half, thick line = median, whiskers = the rest, red dots = outliers.', cb); }
    };

    function groupVals(v, g) {
        var vals = numsOf(v), labs = catsOf(g), out2 = {};
        vals.forEach(function (x, i) { if (x !== null && labs[i] !== null) (out2[labs[i]] = out2[labs[i]] || []).push(x); });
        return out2;
    }
    A.two = function (s) {
        if (!s.v || !s.g) return note('Choose a measurement and a group column.');
        if (!s.A || !s.B) return note('The group column needs at least two different groups.');
        var gv = groupVals(s.v, s.g), a = gv[s.A] || [], b = gv[s.B] || [];
        if (a.length < 2 || b.length < 2) return note('Each group needs at least two values (now: ' + s.A + ' ' + a.length + ', ' + s.B + ' ' + b.length + ').');
        var diff = mean(b) - mean(a), dd = cohenD(a, b), nmin = Math.min(a.length, b.length);
        var dir = diff >= 0 ? 'higher' : 'lower', gnum = col(s.g).type === 'num';
        var LA = gnum ? s.g + ' ' + s.A : s.A, LB = gnum ? s.g + ' ' + s.B : s.B;
        if (shows('desc')) card({ title: 'Numbers per group', g: 'mean', wide: true, html: table(DESC_HEAD, [descRow(LA, a), descRow(LB, b)]),
            line: s.v + ' – ' + s.A + ': M = ' + nice2(mean(a)) + ' (SD ' + nice2(sd(a)) + ', n = ' + a.length + '); ' + s.B + ': M = ' + nice2(mean(b)) + ' (SD ' + nice2(sd(b)) + ', n = ' + b.length + ')' });
        if (shows('diff')) card({ title: 'Difference of the means', g: 'rawdiff', big: (diff >= 0 ? '+' : '') + nice2(diff) + ' <small>' + esc(LB) + ' minus ' + esc(LA) + '</small>',
            means: 'On average, ' + esc(LB) + ' is ' + nice2(Math.abs(diff)) + ' ' + dir + ' than ' + esc(LA) + ' (in the units of <code>' + esc(s.v) + '</code>). Is that a lot? Compare it with the SD of about ' + nice2(dd.sp) + ' – that is what d does.', line: 'Difference ' + s.B + ' − ' + s.A + ' = ' + nice2(diff) });
        if (shows('d')) card({ title: 'Cohen’s d', g: 'd', big: 'd = ' + f2(dd.d) + ' <small>· ' + dWord(dd.d) + '</small>',
            means: 'The groups differ by ' + f2(Math.abs(dd.d)) + ' standard deviations – a ' + dWord(dd.d) + ' difference (0.2 small, 0.5 medium, 0.8 large). Plausible range (95 % CI): ' + f2(dd.lo) + ' to ' + f2(dd.hi) + '.',
            careful: dd.lo < 0 && dd.hi > 0 ? 'The range includes 0 and goes from “' + (dd.lo < -.2 ? 'the other way round' : 'no difference') + '” to “' + dWord(dd.hi) + '”. Your pilot can’t tell which – that is normal for ' + nmin + ' per group.' : small(nmin, true),
            line: 'Cohen’s d = ' + f2(dd.d) + ' (' + dWord(dd.d) + '), 95 % CI [' + f2(dd.lo) + ', ' + f2(dd.hi) + ']' });
        var pp = permTwo(a, b, 10000);
        if (shows('perm')) {
            card({ title: 'Permutation test', g: 'perm', big: fp(pp) + ' <small>· 10 000 shuffles</small>',
                means: 'If the group labels didn’t matter, a difference at least this big would turn up in ' + pct(pp) + ' of random shuffles. ' + (pp < .05 ? 'That is rare – chance is an unlikely explanation.' : 'That happens quite often by chance – your pilot can’t rule chance out.'),
                careful: pp >= .05 ? 'This does <b>not</b> mean there is no effect. With ' + nmin + ' per group, even a real medium effect gives p &gt; .05 most of the time.' : 'In a pilot, a small p can be luck too – and it doesn’t tell you how big the effect is. Look at d.',
                line: 'Permutation test: ' + fp(pp) });
        }
        if (shows('t')) {
            var w = welch(a, b);
            card({ title: 't-test (Welch)', g: 'ttest', big: 't(' + nice2(w.df) + ') = ' + f2(w.t) + ', ' + fp(w.p),
                means: 'The version you find in papers. ' + (Math.abs(w.p - pp) < .03 ? 'It gives about the same p as the permutation test (' + fp(pp) + ').' : 'Its p differs from the permutation test (' + fp(pp) + '): the t-test assumes roughly bell-shaped data – with outliers or few people, trust the permutation test more.'),
                line: 'Welch t-test: t(' + nice2(w.df) + ') = ' + f2(w.t) + ', ' + fp(w.p) });
        }
        if (shows('power')) {
            var np = nPerGroup(dd.d);
            card({ title: 'People needed', g: 'power', big: np === Infinity ? '∞' : np + ' <small>per group</small>',
                means: 'If the true difference is as big as in your pilot (d = ' + f2(dd.d) + '), you need ' + nWord(np) + ' people per group to find it with 80 % probability. ' + (np > 60 ? 'Too many for a W-Seminar? Make the manipulation stronger, the measurement more precise – or let every person do both conditions (paired design).' : 'That is realistic for a seminar paper.'),
                careful: 'Pilot d is rough – if the true d is smaller, you need even more. Plan with a bit of reserve.', line: 'People needed (80 % power, d = ' + f2(dd.d) + '): ' + (np === Infinity ? 'not feasible' : np + ' per group') });
        }
        if (shows('box')) { var cb = card({ title: 'Box plot', g: 'boxplot', wide: true }); var gg = {}; gg[LA] = a; gg[LB] = b; VD.chart(cb, 'boxplot', { groups: gg, title: s.v + ' by ' + s.g }); h('p', 'small', 'One dot per person. Lots of overlap between the boxes = a small difference compared with how much people vary.', cb); }
    };

    A.multi = function (s) {
        if (!s.v || !s.g) return note('Choose a measurement and a group column.');
        var gv = groupVals(s.v, s.g), lv = levelsOf(s.g).filter(function (x) { return gv[x] && gv[x].length; });
        if (lv.length < 2) return note('The group column needs at least two groups with values.');
        if (lv.some(function (x) { return gv[x].length < 2; })) return note('Every group needs at least two values.');
        var all = [], nmin = Infinity; lv.forEach(function (x) { all = all.concat(gv[x]); nmin = Math.min(nmin, gv[x].length); });
        if (shows('desc')) card({ title: 'Numbers per group', g: 'mean', wide: true, html: table(DESC_HEAD, lv.map(function (x) { return descRow(x, gv[x]); })),
            line: lv.map(function (x) { return x + ': M = ' + nice2(mean(gv[x])) + ' (n = ' + gv[x].length + ')'; }).join('; ') });
        if (shows('ref') && s.ref && gv[s.ref]) {
            var r = gv[s.ref], rows = [], lines = [];
            lv.filter(function (x) { return x !== s.ref; }).forEach(function (x) {
                var dd = cohenD(r, gv[x]);
                rows.push([esc(x) + ' vs. ' + esc(s.ref), (mean(gv[x]) - mean(r) >= 0 ? '+' : '') + nice2(mean(gv[x]) - mean(r)), f2(dd.d), dWord(dd.d), '[' + f2(dd.lo) + ', ' + f2(dd.hi) + ']']);
                lines.push(x + ' vs. ' + s.ref + ': d = ' + f2(dd.d));
            });
            card({ title: 'Each group vs. ' + s.ref, g: 'control', wide: true, html: table(['comparison', 'difference', 'd', 'size', '95 % range of d'], rows),
                means: 'Positive = higher than the reference group <code>' + esc(s.ref) + '</code>. If no group differs from the reference, your manipulation may be too weak – or the measurement too rough.',
                careful: small(nmin, true), line: lines.join('; ') });
        }
        if (shows('anova')) {
            var gm = mean(all), ssb = 0, ssw = 0;
            lv.forEach(function (x) { var m = mean(gv[x]); ssb += gv[x].length * (m - gm) * (m - gm); gv[x].forEach(function (y) { ssw += (y - m) * (y - m); }); });
            var d1 = lv.length - 1, d2 = all.length - lv.length, F = (ssb / d1) / (ssw / d2), p = pF(F, d1, d2), eta = ssb / (ssb + ssw);
            card({ title: 'ANOVA', g: 'anova', big: 'F(' + d1 + ', ' + d2 + ') = ' + f2(F) + ', ' + fp(p) + ' <small>· η² = ' + f2(eta) + '</small>',
                means: 'About ' + pct(eta) + ' of the differences between people go with the group (η²: .01 small, .06 medium, .14 large). ' + (p < .05 ? 'Chance is an unlikely explanation for the differences between the groups.' : 'Chance could explain the differences.'),
                careful: 'ANOVA only says “the groups differ somewhere”. Which groups differ, you see in the comparison with the reference. ' + (nmin < 20 ? 'With ' + nmin + ' per group, read η² as a rough guess.' : ''),
                line: 'ANOVA: F(' + d1 + ', ' + d2 + ') = ' + f2(F) + ', ' + fp(p) + ', η² = ' + f2(eta) });
        }
        if (shows('box')) { var cb = card({ title: 'Box plot', g: 'boxplot', wide: true }); var gg = {}; lv.forEach(function (x) { gg[x] = gv[x]; }); VD.chart(cb, 'boxplot', { groups: gg, title: s.v + ' by ' + s.g }); }
    };

    A.paired = function (s) {
        if (!s.a || !s.b || s.a === s.b) return note('Choose two different columns: the first and the second measurement.');
        var xa = numsOf(s.a), xb = numsOf(s.b), a = [], b = [], who = [];
        xa.forEach(function (x, i) { if (x !== null && xb[i] !== null) { a.push(x); b.push(xb[i]); who.push(rowName(i)); } });
        if (a.length < 3) return note('I need at least three people with both values.');
        var diff = b.map(function (x, i) { return x - a[i]; }), md = mean(diff), sdd = sd(diff), n = a.length;
        var dz = sdd > 0 ? md / sdd : NaN, se = Math.sqrt(1 / n + dz * dz / (2 * n));
        if (shows('desc')) card({ title: 'Numbers for both', g: 'mean', wide: true, html: table(DESC_HEAD, [descRow(s.a, a), descRow(s.b, b), descRow('difference', diff)]),
            means: 'On average the second value is ' + nice2(Math.abs(md)) + ' ' + (md >= 0 ? 'higher' : 'lower') + ' (' + s.b + ' minus ' + s.a + ').' + (xa.length - n > 0 ? ' Rows with only one value are left out.' : ''),
            line: s.a + ': M = ' + nice2(mean(a)) + '; ' + s.b + ': M = ' + nice2(mean(b)) + '; mean difference ' + nice2(md) + ', n = ' + n });
        if (shows('updown')) {
            var up = diff.filter(function (x) { return x > 0; }).length, dn = diff.filter(function (x) { return x < 0; }).length;
            card({ title: 'Up, down, same', g: 'paired', big: up + ' up · ' + dn + ' down · ' + (n - up - dn) + ' same',
                means: up + ' of ' + n + ' people have a higher value for <code>' + esc(s.b) + '</code> than for <code>' + esc(s.a) + '</code>. This sentence is often clearer than any test.', line: up + ' of ' + n + ' up, ' + dn + ' down' });
        }
        if (shows('d') && isFinite(dz)) card({ title: 'Cohen’s d for pairs (dz)', g: 'd', big: 'd<sub>z</sub> = ' + f2(dz) + ' <small>· ' + dWord(dz) + '</small>',
            means: 'The mean difference is ' + f2(Math.abs(dz)) + ' times the SD of the differences. Plausible range: ' + f2(dz - Z975 * se) + ' to ' + f2(dz + Z975 * se) + '.',
            careful: 'd<sub>z</sub> is usually larger than d between groups, because each person is their own reference. Compare it only with other paired studies. ' + (small(n) || ''), line: 'dz = ' + f2(dz) + ' [' + f2(dz - Z975 * se) + ', ' + f2(dz + Z975 * se) + ']' });
        if (shows('t') && sdd > 0) {
            var t = md / (sdd / Math.sqrt(n)), p = pT(t, n - 1);
            card({ title: 'Paired t-test', g: 'paired', big: 't(' + (n - 1) + ') = ' + f2(t) + ', ' + fp(p),
                means: p < .05 ? 'A mean difference this big would rarely come from chance alone.' : 'Chance could produce a mean difference like this.', careful: p >= .05 ? 'Not significant in a pilot does not mean “no effect”.' : 'A pilot result – check it in the main study.', line: 'Paired t-test: t(' + (n - 1) + ') = ' + f2(t) + ', ' + fp(p) });
        }
        if (shows('perm')) {
            var ps = permSign(diff, 10000);
            card({ title: 'Sign-flip test', g: 'perm', big: fp(ps) + ' <small>· 10 000 flips</small>',
                means: 'Randomly swapping “' + esc(s.a) + '” and “' + esc(s.b) + '” within each person produced a mean difference at least this big in ' + pct(ps) + ' of the cases.', line: 'Sign-flip test: ' + fp(ps) });
        }
        if (shows('power') && isFinite(dz)) {
            var np = nPaired(dz);
            card({ title: 'People needed', g: 'power', big: np === Infinity ? '∞' : np + ' <small>people</small>', means: 'With a true d<sub>z</sub> of ' + f2(dz) + ', you need ' + nWord(np) + ' people (each measured twice) for 80 % power.', line: 'People needed (paired, dz = ' + f2(dz) + '): ' + (np === Infinity ? 'not feasible' : np) });
        }
        if (shows('slope')) { var cs = card({ title: 'Slope chart', g: 'linechart', wide: true }); slopeChart(cs, s.a, s.b, a, b, who); }
        if (shows('box')) { var cb = card({ title: 'Box plots', g: 'boxplot', wide: true }); var gg = {}; gg[s.a] = a; gg[s.b] = b; VD.chart(cb, 'boxplot', { groups: gg, title: 'Both measurements' }); }
    };

    A.relate = function (s) {
        if (!s.x || !s.y || s.x === s.y) return note('Choose two different number columns.');
        var xs = numsOf(s.x), ys = numsOf(s.y), x = [], y = [];
        xs.forEach(function (v, i) { if (v !== null && ys[i] !== null) { x.push(v); y.push(ys[i]); } });
        if (x.length < 4) return note('I need at least four people with both values.');
        var r = pearson(x, y), n = x.length, rho = pearson(ranks(x), ranks(y)), ci = rCI(r, n);
        if (!isFinite(r)) return note('One of the columns has no variation – a correlation needs differences in both.');
        if (shows('r')) card({ title: 'Pearson’s r', g: 'pearson', big: 'r = ' + f2(r) + ' <small>· n = ' + n + '</small>',
            means: 'There is ' + rWord(r) + (Math.abs(r) >= .1 ? (r > 0 ? ' positive' : ' negative') : '') + ' relationship: ' + (Math.abs(r) < .1 ? 'the two hardly go together.' : r > 0 ? 'people with more <code>' + esc(s.x) + '</code> tend to have more <code>' + esc(s.y) + '</code>.' : 'people with more <code>' + esc(s.x) + '</code> tend to have less <code>' + esc(s.y) + '</code>.') + (ci ? ' Plausible range: ' + f2(ci[0]) + ' to ' + f2(ci[1]) + '.' : ''),
            careful: 'Correlation is not causation. ' + (n < 30 ? 'With ' + n + ' people, r is very uncertain – the range shows how much.' : ''), line: 'r(' + s.x + ', ' + s.y + ') = ' + f2(r) + (ci ? ' [' + f2(ci[0]) + ', ' + f2(ci[1]) + ']' : '') + ', n = ' + n });
        if (shows('rho')) card({ title: 'Spearman’s ρ', g: 'spearman', big: 'ρ = ' + f2(rho),
            means: Math.abs(rho - r) > .15 ? 'ρ and r differ noticeably. Usually an outlier or a curved pattern is the reason – check the scatter plot.' : 'ρ and r tell the same story.', line: 'Spearman ρ = ' + f2(rho) });
        if (shows('p')) {
            var t = r * Math.sqrt((n - 2) / Math.max(1e-12, 1 - r * r)), p = pT(t, n - 2);
            card({ title: 'p and r²', g: 'cortest', big: fp(p) + ' <small>· r² = ' + f2(r * r) + '</small>',
                means: 'r² = ' + f2(r * r) + ': ' + pct(r * r) + ' of the variation in one goes together with the other. ' + (p < .05 ? 'A correlation this strong would rarely come from chance with this n.' : 'With this n, chance could produce a correlation like this.'), line: 'r test: ' + fp(p) + ', r² = ' + f2(r * r) });
        }
        if (shows('power')) { var np = nCorr(r); card({ title: 'People needed', g: 'power', big: np === Infinity ? '∞' : np + ' <small>people</small>', means: 'To find a correlation of r = ' + f2(r) + ' reliably (80 % power), you need ' + nWord(np) + ' people.', line: 'People needed (r = ' + f2(r) + '): ' + (np === Infinity ? 'not feasible' : np) }); }
        if (shows('scatter')) { var cs = card({ title: 'Scatter plot', g: 'scatter', wide: true }); VD.chart(cs, 'scatter', { x: x, y: y, line: true, title: s.y + ' against ' + s.x, xlabel: s.x, ylabel: s.y }); h('p', 'small', 'One dot per person. One dot far away from the rest can make r much bigger or smaller.', cs); }
    };

    A.cats = function (s, fromDescribe) {
        if (!s.c) return note('Choose a category column.');
        var cv = catsOf(s.c), sv = s.s ? catsOf(s.s) : null, ov = s.o ? catsOf(s.o) : null;
        var unitWord = ov ? 'people' : 'rows';
        var lv = levelsOf(s.c), counts = {}, seen = {};
        lv.forEach(function (x) { counts[x] = 0; });
        cv.forEach(function (x, i) {
            if (x === null) return;
            if (ov) { if (ov[i] === null) return; var key = x + '\u0001' + ov[i]; if (seen[key]) return; seen[key] = 1; }
            counts[x]++;
        });
        var units = ov ? levelsOf(s.o).length : cv.filter(function (x) { return x !== null; }).length;
        var sorted = lv.slice().sort(function (a, b) { return counts[b] - counts[a]; });
        if (!units) return note('This column has no values.');
        if ((fromDescribe || shows('freq'))) {
            var rows = sorted.map(function (x) { return [esc(x), counts[x], units >= 20 ? pct(counts[x] / units) : counts[x] + ' of ' + units]; });
            card({ title: 'Frequencies', g: 'freq', html: table(['category', ov ? 'people' : 'count', 'share'], rows),
                means: ov ? 'Each person is counted once per category, however often they mention it (' + units + ' people). A person can appear in several categories.' : 'Most frequent: <b>' + esc(sorted[0]) + '</b> (' + counts[sorted[0]] + ' of ' + units + ').' + (lv.length > 6 ? ' Many categories for few ' + unitWord + ' – could some be merged?' : ''),
                careful: units < 20 ? 'With ' + units + ' ' + unitWord + ', give counts (“' + counts[sorted[0]] + ' of ' + units + '”), not percentages.' : null,
                line: s.c + ': ' + sorted.map(function (x) { return x + ' ' + counts[x]; }).join(', ') + (ov ? ' (people)' : '') });
        }
        if (fromDescribe || shows('bars')) {
            var cb = card({ title: 'Bar chart', g: 'bar', wide: !!sv });
            if (sv) {
                var gl = levelsOf(s.s), series = gl.map(function (g) {
                    var tot = 0, cc = {}; seen = {};
                    cv.forEach(function (x, i) { if (x === null || sv[i] !== g) return; if (ov) { if (ov[i] === null) return; var key = x + '\u0001' + ov[i]; if (seen[key]) return; seen[key] = 1; } cc[x] = (cc[x] || 0) + 1; tot++; });
                    var nPer = ov ? levelsOf(s.o).filter(function (p) { return ov.some(function (q, i) { return q === p && sv[i] === g; }); }).length : tot;
                    return { name: s.s + ' ' + g + ' (n = ' + nPer + ')', values: sorted.map(function (x) { return nPer ? 100 * (cc[x] || 0) / nPer : 0; }), counts: sorted.map(function (x) { return cc[x] || 0; }) };
                });
                hbars(cb, { title: 'Share within each group', cats: sorted, series: series, unit: '%' });
            } else hbars(cb, { title: s.c, cats: sorted, series: [{ name: s.c, values: sorted.map(function (x) { return counts[x]; }) }], unit: '' });
        }
        if (fromDescribe || !sv) return;
        var gl2 = levelsOf(s.s), tab = sorted.map(function (x) { return gl2.map(function (g) { return cv.filter(function (y, i) { return y === x && sv[i] === g; }).length; }); });
        if (shows('cross')) {
            var colTot = gl2.map(function (g, j) { return sum(tab.map(function (r) { return r[j]; })); });
            card({ title: 'Cross table', g: 'crosstab', html: table([esc(s.c) + ' \\ ' + esc(s.s)].concat(gl2.map(esc)), sorted.map(function (x, i) { return [esc(x)].concat(tab[i].map(function (c, j) { return c + (colTot[j] ? ' <small>(' + Math.round(100 * c / colTot[j]) + ' %)</small>' : ''); })); })),
                means: 'Read down each column: what share of each group chose each category? ' + (ov ? 'Note: here every row is counted, not every person.' : '') });
        }
        if (shows('chi')) {
            if (ov) { card({ title: 'χ² test', g: 'chi', means: 'Not possible when one person can appear in several rows – the rows are not independent. Compare the shares in the bar chart instead.' }); return; }
            var N = sum(tab.map(sum)), rt = tab.map(sum), ct = gl2.map(function (g, j) { return sum(tab.map(function (r) { return r[j]; })); });
            var rIdx = rt.map(function (x, i) { return x ? i : -1; }).filter(function (i) { return i >= 0; }), cIdx = ct.map(function (x, j) { return x ? j : -1; }).filter(function (j) { return j >= 0; });
            if (rIdx.length < 2 || cIdx.length < 2) { card({ title: 'χ² test', g: 'chi', means: 'Needs at least two categories and two groups with data.' }); return; }
            var chi = 0, lowE = 0, cells = 0;
            rIdx.forEach(function (i) { cIdx.forEach(function (j) { var e = rt[i] * ct[j] / N; cells++; if (e < 5) lowE++; chi += (tab[i][j] - e) * (tab[i][j] - e) / e; }); });
            var df = (rIdx.length - 1) * (cIdx.length - 1), p = pChi(chi, df), V = Math.sqrt(chi / (N * (Math.min(rIdx.length, cIdx.length) - 1)));
            card({ title: 'χ² test and Cramér’s V', g: 'chi', big: 'χ²(' + df + ') = ' + f2(chi) + ', ' + fp(p) + ' <small>· V = ' + f2(V) + '</small>',
                means: 'V = ' + f2(V) + ' is the size of the difference between the groups’ patterns (.1 small, .3 medium, .5 large). ' + (p < .05 ? 'Chance alone would rarely produce such different patterns.' : 'The different patterns could be chance.'),
                careful: lowE ? lowE + ' of ' + cells + ' cells expect fewer than 5 cases – too few for a reliable χ² test. In a pilot: describe the pattern and don’t report p (with more data: merge categories or use Fisher’s exact test).' : null,
                line: 'χ²(' + df + ') = ' + f2(chi) + ', ' + fp(p) + ', V = ' + f2(V) + (lowE ? ' (expected counts too small)' : '') });
        }
    };

    A.scale = function (s) {
        var items = (s.items || []).filter(col);
        if (items.length < 2) return note('Tick at least two items in the list on the left.');
        var cols = items.map(numsOf), rows = [], ids = [];
        for (var i = 0; i < D.n; i++) {
            if (!isOn(i)) continue;
            var r = cols.map(function (c) { return c[i]; });
            if (r.every(function (x) { return x !== null; })) { rows.push(r); ids.push(i); }
        }
        if (rows.length < 3) return note('I need at least three people who answered all ticked items.');
        var all = []; rows.forEach(function (r) { all = all.concat(r); });
        var lo = s.lo !== undefined ? s.lo : Math.min.apply(null, all), hi = s.hi !== undefined ? s.hi : Math.max.apply(null, all);
        var binary = all.every(function (x) { return x === 0 || x === 1; });
        var rev = s.rev || [];
        var X = rows.map(function (r) { return r.map(function (x, j) { return rev.indexOf(items[j]) >= 0 ? lo + hi - x : x; }); });
        var k = items.length, n = X.length;
        var colv = items.map(function (_, j) { return X.map(function (r) { return r[j]; }); });
        var total = X.map(sum);
        function alpha(idx) {
            if (idx.length < 2) return NaN;
            var tv = variance(X.map(function (r) { return sum(idx.map(function (j) { return r[j]; })); })), iv = sum(idx.map(function (j) { return variance(colv[j]); }));
            return tv > 0 ? idx.length / (idx.length - 1) * (1 - iv / tv) : NaN;
        }
        var allIdx = items.map(function (_, j) { return j; }), a = alpha(allIdx);
        var info = items.map(function (it, j) {
            var rest = X.map(function (r, i) { return total[i] - r[j]; }), irr = pearson(colv[j], rest);
            var aw = alpha(allIdx.filter(function (x) { return x !== j; }));
            var nl = colv[j].filter(function (x) { return x <= lo; }).length, nh = colv[j].filter(function (x) { return x >= hi; }).length;
            var flag = [];
            if (sd(colv[j]) === 0) flag.push('everyone gave the same answer');
            else if (irr < 0) flag.push(binary ? 'goes against the others – check the answer key and the wording' : 'goes against the others – worded the other way round? Try “reverse”');
            else if (irr < .2) flag.push('weak link to the others');
            if (binary) { var pc = mean(colv[j]); if (pc > .9) flag.push('too easy'); else if (pc < .1) flag.push('too hard'); }
            else if (Math.max(nl, nh) / n > .5) flag.push((nh >= nl ? 'ceiling' : 'floor') + ': ' + Math.max(nl, nh) + ' of ' + n + ' at the end');
            if (isFinite(aw) && isFinite(a) && aw > a + .05) flag.push('α rises to ' + f2(aw) + ' without it');
            return { it: it, m: mean(colv[j]), sd: sd(colv[j]), irr: irr, aw: aw, nl: nl, nh: nh, flag: flag };
        });
        if (shows('alpha')) card({ title: 'Cronbach’s α', g: binary ? 'kr20' : 'cronbach', k: a < .6 ? 'var(--bad)' : a < .7 ? 'var(--warn)' : 'var(--ok)', big: 'α = ' + (isFinite(a) ? f2(a) : '–') + ' <small>· ' + k + ' items, ' + n + ' people</small>',
            means: !isFinite(a) ? 'α can’t be calculated – the total score has no variation.' : 'How well the items agree with each other: ' + aWord(a) + ' (.70 is the usual minimum, .60 can be acceptable for a short scale in a pilot). ' + (a < 0 ? 'A negative α almost always means one item points the other way. ' : '') + (a < .7 ? 'Look at the item table: which item doesn’t fit?' : 'They seem to measure one thing.') + (rev.length ? ' Reversed: ' + rev.join(', ') + '.' : ''),
            careful: n < 30 ? 'With ' + n + ' people, α can easily be .15 higher or lower in the main study.' : null, line: 'Cronbach’s α = ' + f2(a) + ' (' + k + ' items: ' + items.join(', ') + (rev.length ? '; reversed: ' + rev.join(', ') : '') + '; n = ' + n + ')' });
        if (shows('items')) {
            var head = ['item', binary ? '% correct' : 'mean', 'SD', binary ? '' : 'bottom/top', 'item–rest r', 'α without', 'signal'];
            var trs = info.map(function (o) {
                return [esc(o.it) + (rev.indexOf(o.it) >= 0 ? ' <small>(rev.)</small>' : ''), binary ? pct(o.m) : nice2(o.m), nice2(o.sd), binary ? '' : o.nl + ' / ' + o.nh, isFinite(o.irr) ? f2(o.irr) : '–', isFinite(o.aw) ? f2(o.aw) : '–', o.flag.length ? '<span style="color:var(--bad)">' + o.flag.join('; ') + '</span>' : '<span style="color:var(--ok)">ok</span>'];
            });
            if (binary) { head.splice(3, 1); trs.forEach(function (r) { r.splice(3, 1); }); }
            card({ title: 'Item table', g: 'itemrest', wide: true, html: table(head, trs, true),
                means: 'Item–rest r: does the item go with the sum of the others? Below .20 weak, negative = it points the other way. ' + (binary ? '% correct: ideally between 20 % and 80 %.' : 'bottom/top: how many chose the lowest/highest option.') + ' Read every flagged item again – what could people have misunderstood?',
                line: info.filter(function (o) { return o.flag.length; }).map(function (o) { return o.it + ': ' + o.flag.join('; '); }).join(' | ') || 'All items ok' });
        }
        if (shows('ichart')) { var ci = card({ title: 'Item–rest correlations', g: 'itemrest', wide: true }); VD.chart(ci, 'bars', { labels: items, values: info.map(function (o) { return isFinite(o.irr) ? +o.irr.toFixed(2) : 0; }), title: 'Item–rest r (below .20 = weak)', ylabel: 'r' }); }
        var scoreName = binary ? 'total' : 'score';
        var scores = X.map(function (r) { return binary ? sum(r) : sum(r) / r.length; });
        if (shows('dist')) {
            var cd = card({ title: 'The ' + scoreName, g: 'hist', wide: true }), ttl = (binary ? 'Number correct' : 'Mean of the items') + ' per person';
            if (binary) { var labs = [], vals = []; for (var x = 0; x <= k; x++) { labs.push(String(x)); vals.push(scores.filter(function (y) { return y === x; }).length); } VD.chart(cd, 'bars', { labels: labs, values: vals, title: ttl, xlabel: scoreName, ylabel: 'people' }); }
            else VD.chart(cd, 'hist', { values: scores, bins: Math.max(4, Math.min(10, Math.ceil(Math.sqrt(n)) + 1)), title: ttl, xlabel: scoreName, ylabel: 'people' });
        }
        /* add the score as a new column */
        var c2 = h('div', 'rc wide', null, out);
        h('h4', null, 'Use the ' + scoreName + ' for your analysis', c2);
        h('p', 'means', 'Happy with the items? Add the ' + scoreName + ' (' + (binary ? 'number correct' : 'mean of the ticked items, reversed ones turned') + ') as a new column. Then choose “Compare two groups” or “See if X goes with Y” with this column. Only people who answered all items get a ' + scoreName + '.', c2);
        var bt = h('div', 'pills', null, c2), b1 = h('button', 'pill', 'Add “' + scoreName + '” as a column', bt), b2 = h('button', 'pill', 'Download the table with ' + scoreName + ' (.csv)', bt);
        b1.type = b2.type = 'button'; b1.style.setProperty('--c', 'var(--s4)'); b2.style.setProperty('--c', 'var(--s4)');
        function addScore() {
            var name = scoreName, k2 = 2; while (col(name)) name = scoreName + k2++;
            var vals = new Array(D.n).fill(''); ids.forEach(function (i, j) { vals[i] = String(Math.round(scores[j] * 1000) / 1000); });
            var dl = D.delim, q = function (x) { x = x === null ? '' : String(x); return x.indexOf(dl) >= 0 || /["\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
            if (dl === ';') vals = vals.map(function (x) { return x.replace('.', ','); });
            var lines = [D.cols.map(function (c) { return q(c.name); }).concat([name]).join(dl)];
            for (var i = 0; i < D.n; i++) lines.push(D.cols.map(function (c) { return q(c.raw[i]); }).concat([vals[i]]).join(dl));
            return { name: name, text: lines.join('\n') + '\n' };
        }
        b1.addEventListener('click', function () {
            var r = addScore(), keepOff = off;
            ['two', 'multi', 'describe'].forEach(function (m) { (state.sel[m] = state.sel[m] || {}).v = r.name; });
            (state.sel.relate = state.sel.relate || {}).x = r.name; delete state.sel.relate.y;
            useText(D.name, r.text); off = keepOff; save(); renderFirstLook(); renderPreview(); run();
            $('copy-msg').textContent = 'Column “' + r.name + '” added. Now choose an analysis with it.';
        });
        b2.addEventListener('click', function () { var r = addScore(); download(D.name.replace(/\.(csv|txt|tsv)$/i, '') + '-with-' + r.name + '.csv', r.text, 'text/csv'); });
    };

    A.agree = function (s) {
        if (!s.a || !s.b || s.a === s.b) return note('Choose the two coder columns.');
        var a = catsOf(s.a), b = catsOf(s.b), pairs = [];
        a.forEach(function (x, i) { if (x !== null && b[i] !== null) pairs.push([x, b[i], i]); });
        if (pairs.length < 3) return note('I need at least three segments coded by both.');
        var n = pairs.length, same = pairs.filter(function (p) { return p[0] === p[1]; }).length, po = same / n;
        var cats = levelsOf(s.a).concat(levelsOf(s.b)).filter(function (x, i, arr) { return arr.indexOf(x) === i; });
        var pe = sum(cats.map(function (c) { return (pairs.filter(function (p) { return p[0] === c; }).length / n) * (pairs.filter(function (p) { return p[1] === c; }).length / n); }));
        var kappa = pe < 1 ? (po - pe) / (1 - pe) : NaN;
        if (shows('k')) card({ title: 'Agreement and Cohen’s κ', g: 'kappa', k: kappa < .6 ? 'var(--bad)' : kappa < .8 ? 'var(--warn)' : 'var(--ok)', big: same + ' of ' + n + ' <small>(' + pct(po) + ')</small> · κ = ' + f2(kappa), wide: true,
            means: 'The coders agree on ' + same + ' of ' + n + ' segments. Some of that would happen by chance (' + pct(pe) + '); κ = ' + f2(kappa) + ' corrects for it: ' + kWord(kappa) + '. ' + (kappa < .8 ? 'Go through the disagreements together, sharpen the definitions in your codebook, then code a <b>new</b> set.' : 'Your categories work. Still discuss the few disagreements.'),
            careful: n < 30 ? 'With ' + n + ' segments, one more or one less disagreement changes κ by about ' + f2(1 / n / (1 - pe)) + '.' : null,
            line: 'Agreement ' + same + '/' + n + ' (' + pct(po) + '), Cohen’s κ = ' + f2(kappa) });
        if (shows('matrix')) {
            var hd = ['A ↓ · B →'].concat(cats.map(esc)), rows = cats.map(function (r) {
                return ['<b>' + esc(r) + '</b>'].concat(cats.map(function (c) { var v = pairs.filter(function (p) { return p[0] === r && p[1] === c; }).length; return r === c ? '<span style="font-weight:700;color:var(--ok)">' + v + '</span>' : v ? '<span style="font-weight:700;color:var(--bad)">' + v + '</span>' : '·'; }));
            });
            var worst = null, wv = 0; cats.forEach(function (r) { cats.forEach(function (c) { if (r === c) return; var v = pairs.filter(function (p) { return (p[0] === r && p[1] === c) || (p[0] === c && p[1] === r); }).length; if (v > wv) { wv = v; worst = [r, c]; } }); });
            card({ title: 'Agreement table', g: 'catsystem', html: table(hd, rows), means: 'Green = agreement, red = the two coders chose different codes. ' + (worst ? 'Most often mixed up: <b>' + esc(worst[0]) + '</b> and <b>' + esc(worst[1]) + '</b> (' + wv + '×). Write down where exactly the border between them lies.' : 'No confusions.'), line: worst ? 'Most often mixed up: ' + worst[0] + ' / ' + worst[1] + ' (' + wv + 'x)' : null });
        }
        if (shows('list')) {
            var dis = pairs.filter(function (p) { return p[0] !== p[1]; });
            var tcol = s.t ? col(s.t) : null, icol = s.id ? col(s.id) : null;
            card({ title: 'Disagreements', g: 'codebook', wide: true, html: dis.length ? table([icol ? esc(s.id) : 'row'].concat(tcol ? [esc(s.t)] : []).concat([esc(s.a), esc(s.b)]), dis.map(function (p) {
                return [icol ? esc(icol.raw[p[2]] || '') : String(p[2] + 1)].concat(tcol ? [esc(tcol.raw[p[2]] || '')] : []).concat([esc(p[0]), esc(p[1])]);
            }), true) : '<p>None – well done.</p>', means: dis.length ? 'For each one: which definition fits better – and how can you write the codebook so that both of you would decide the same way next time?' : null });
        }
    };

    A.trend = function (s) {
        if (!s.t || !s.v || s.t === s.v) return note('Choose a time column and a value column.');
        var tc = col(s.t), tv = tc.type === 'num' ? numsOf(s.t) : catsOf(s.t), vv = numsOf(s.v), by = {}, order = [];
        tv.forEach(function (t, i) { if (t === null || vv[i] === null) return; var k = String(t); if (!by[k]) { by[k] = []; order.push(t); } by[k].push(vv[i]); });
        if (tc.type === 'num') order.sort(function (a, b) { return a - b; });
        if (order.length < 3) return note('I need at least three time points with values.');
        var ys = order.map(function (t) { return mean(by[String(t)]); }), xs = tc.type === 'num' ? order : order.map(function (_, i) { return i; });
        var multi = order.some(function (t) { return by[String(t)].length > 1; });
        var gaps = [];
        if (tc.type === 'num') { var steps = order.slice(1).map(function (t, i) { return t - order[i]; }), st = Math.min.apply(null, steps); order.slice(1).forEach(function (t, i) { if (t - order[i] > st * 1.5) gaps.push(order[i] + '–' + t); }); }
        if (shows('change')) {
            var fit = S.fit(xs, ys), r = pearson(xs, ys), ch = ys[ys.length - 1] - ys[0];
            card({ title: 'Change and trend', g: 'regression', big: (ch >= 0 ? '+' : '') + nice2(ch) + ' <small>from ' + order[0] + ' to ' + order[order.length - 1] + '</small>', wide: true,
                means: 'From the first to the last point, <code>' + esc(s.v) + '</code> changed by ' + nice2(ch) + ' (' + nice2(ys[0]) + ' → ' + nice2(ys[ys.length - 1]) + '). The trend line ' + (fit.slope >= 0 ? 'rises' : 'falls') + ' by ' + nice2(Math.abs(fit.slope)) + ' per ' + (tc.type === 'num' ? 'unit of ' + esc(s.t) : 'step') + '; r with time = ' + f2(r) + ' (' + (Math.abs(r) > .7 ? 'a steady trend' : Math.abs(r) > .3 ? 'a trend with ups and downs' : 'hardly a trend') + ').' + (multi ? ' Several rows per time point: the lab used their mean.' : ''),
                careful: gaps.length ? 'Gaps in the time series: ' + gaps.join(', ') + '. Why are they missing? Don’t fill them with guesses.' : 'A trend describes – it doesn’t explain. Other things changed over the same time, too.',
                line: s.v + ': ' + nice2(ys[0]) + ' (' + order[0] + ') → ' + nice2(ys[ys.length - 1]) + ' (' + order[order.length - 1] + '), slope ' + nice2(fit.slope) + ' per step, r = ' + f2(r) });
        }
        if (shows('jump')) {
            var bj = 0, bi = 1; for (var i = 1; i < ys.length; i++) if (Math.abs(ys[i] - ys[i - 1]) > Math.abs(bj)) { bj = ys[i] - ys[i - 1]; bi = i; }
            var steps2 = ys.slice(1).map(function (y, i) { return Math.abs(y - ys[i]); }), typical = median(steps2);
            card({ title: 'Biggest jump', g: 'linechart', big: order[bi - 1] + ' → ' + order[bi] + ': ' + (bj >= 0 ? '+' : '') + nice2(bj), k: Math.abs(bj) > 2.5 * typical ? 'var(--warn)' : null,
                means: Math.abs(bj) > 2.5 * typical ? 'This jump is much bigger than the typical change (' + nice2(typical) + '). Find out what happened: a real event – or a change in how the data were collected or defined? Read the documentation of the source.' : 'No unusual jump: the typical change between two points is ' + nice2(typical) + '.', line: 'Biggest jump ' + order[bi - 1] + '→' + order[bi] + ': ' + nice2(bj) });
        }
        if (shows('line')) { var cl = card({ title: 'Line chart', g: 'linechart', wide: true }); var ser = {}; ser[s.v] = ys; VD.chart(cl, 'line', { x: order, series: ser, title: s.v + ' over ' + s.t, xlabel: s.t }); }
    };

    /* ============================================================ 6 own charts */
    function niceScale(lo, hi, n) {
        if (lo === hi) { hi = lo + 1; }
        var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = span / n / step;
        if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
        var a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, t = [];
        for (var v = a; v <= b + step / 2; v += step) t.push(Math.round(v / step) * step);
        return { lo: a, hi: b, ticks: t, step: step };
    }
    function hbars(box, sp) {
        var ns = sp.series.length, rowH = 10 + ns * 16, W = 600, maxLab = Math.max.apply(null, sp.cats.map(function (c) { return Math.min(24, c.length); }));
        var ml = Math.min(190, 16 + maxLab * 7), mt = 28, H = mt + sp.cats.length * rowH + 30;
        var fig = h('figure', 'chart', null, box); fig.style.margin = '.75rem 0 0';
        var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': sp.title }, fig);
        svgEl('text', { x: 0, y: 16, class: 'ttl' }, svg).textContent = sp.title;
        var max = 0; sp.series.forEach(function (s) { s.values.forEach(function (v) { if (v > max) max = v; }); });
        var sc = niceScale(0, max || 1, 5), x0 = ml, x1 = W - 40, sx = function (v) { return x0 + v / sc.hi * (x1 - x0); };
        sc.ticks.forEach(function (t) {
            svgEl('line', { x1: sx(t), x2: sx(t), y1: mt - 4, y2: H - 26, class: 'grid' }, svg);
            svgEl('text', { x: sx(t), y: H - 10, 'text-anchor': 'middle', class: 'ax' }, svg).textContent = (sp.unit === '%' ? Math.round(t) : (sc.step < 1 ? t.toFixed(1) : t)) + (sp.unit || '');
        });
        sp.cats.forEach(function (c, i) {
            var y = mt + i * rowH;
            svgEl('text', { x: x0 - 8, y: y + rowH / 2 + 1, 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'lbl2' }, svg).textContent = c.length > 24 ? c.slice(0, 23) + '…' : c;
            sp.series.forEach(function (s, j) {
                var v = s.values[i], by = y + 5 + j * 16, w = Math.max(0, sx(v) - x0);
                var r = Math.min(4, w / 2), d = 'M' + x0 + ',' + by + 'H' + (x0 + w - r) + 'Q' + (x0 + w) + ',' + by + ' ' + (x0 + w) + ',' + (by + r) + 'V' + (by + 12 - r) + 'Q' + (x0 + w) + ',' + (by + 12) + ' ' + (x0 + w - r) + ',' + (by + 12) + 'H' + x0 + 'Z';
                if (w > 0) svgEl('path', { d: d, fill: SERIES[j % SERIES.length], 'data-tip': (ns > 1 ? s.name + ' – ' : '') + c + ': ' + (sp.unit === '%' ? Math.round(v) + ' % (' + s.counts[i] + ')' : v) }, svg);
                svgEl('text', { x: x0 + w + 5, y: by + 6, 'dominant-baseline': 'middle', class: 'ax' }, svg).textContent = sp.unit === '%' ? Math.round(v) + '%' : v;
            });
        });
        svgEl('line', { x1: x0, x2: x0, y1: mt - 4, y2: H - 26, class: 'base' }, svg);
        if (ns > 1) { var lg = h('div', 'legend', null, fig); sp.series.forEach(function (s, j) { var e = h('span', null, null, lg); e.textContent = s.name; e.style.setProperty('--k', SERIES[j % SERIES.length]); }); }
    }
    function slopeChart(box, na, nb, a, b, who) {
        var W = 600, H = 320, mt = 30, mb = 34, x0 = 180, x1 = 420;
        var fig = h('figure', 'chart', null, box); fig.style.margin = '.75rem 0 0';
        var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Slope chart: one line per person from ' + na + ' to ' + nb }, fig);
        svgEl('text', { x: 0, y: 16, class: 'ttl' }, svg).textContent = 'One line per person';
        var all = a.concat(b), sc = niceScale(Math.min.apply(null, all), Math.max.apply(null, all), 5);
        var sy = function (v) { return H - mb - (v - sc.lo) / (sc.hi - sc.lo) * (H - mb - mt); };
        sc.ticks.forEach(function (t) {
            svgEl('line', { x1: x0 - 30, x2: x1 + 30, y1: sy(t), y2: sy(t), class: 'grid' }, svg);
            svgEl('text', { x: x0 - 38, y: sy(t) + 4, 'text-anchor': 'end', class: 'ax' }, svg).textContent = +t.toFixed(3);
        });
        var colr = { up: SERIES[0], down: SERIES[1], same: '#9ca3af' };
        a.forEach(function (va, i) {
            var vb = b[i], k = vb > va ? 'up' : vb < va ? 'down' : 'same';
            svgEl('line', { x1: x0, y1: sy(va), x2: x1, y2: sy(vb), stroke: colr[k], 'stroke-width': 2, 'stroke-opacity': .75, 'stroke-linecap': 'round' }, svg);
            svgEl('line', { x1: x0, y1: sy(va), x2: x1, y2: sy(vb), stroke: 'transparent', 'stroke-width': 10, 'data-tip': who[i] + ': ' + va + ' → ' + vb }, svg);
            svgEl('circle', { cx: x0, cy: sy(va), r: 4, fill: colr[k], stroke: '#fff', 'stroke-width': 1.5 }, svg);
            svgEl('circle', { cx: x1, cy: sy(vb), r: 4, fill: colr[k], stroke: '#fff', 'stroke-width': 1.5 }, svg);
        });
        svgEl('text', { x: x0, y: H - 10, 'text-anchor': 'middle', class: 'axl' }, svg).textContent = na;
        svgEl('text', { x: x1, y: H - 10, 'text-anchor': 'middle', class: 'axl' }, svg).textContent = nb;
        var lg = h('div', 'legend', null, fig);
        [['up', 'goes up'], ['down', 'goes down'], ['same', 'same']].forEach(function (p) { var e = h('span', null, null, lg); e.textContent = p[1]; e.style.setProperty('--k', colr[p[0]]); });
    }

    /* ============================================================ 7 results as text */
    function download(name, text, mime) {
        var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    function resultText() { return summary.filter(Boolean).map(function (l) { return l.replace(/<[^>]+>/g, ''); }).join('\n') + '\n(pilot data – not for the results chapter)\n'; }
    function initResultButtons() {
        $('copy-res').addEventListener('click', function () {
            var t = resultText();
            if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { $('copy-msg').textContent = 'Copied – paste it into your refinement log.'; }, function () { $('copy-msg').textContent = 'Copying is blocked here – use Download.'; });
            else $('copy-msg').textContent = 'Copying is blocked here – use Download.';
        });
        $('dl-res').addEventListener('click', function () { download('pilot-results.txt', resultText()); });
    }

    /* ============================================================ start */
    function init() {
        VD.onTrack(function (id) { type = id && id !== 'all' ? id : null; renderGoals(); });
        initLoad();
        initResultButtons();
        if (!D && goal) state.mode = goal;
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    // for checking the statistics in the browser console
    window.PilotLab = { welch: welch, cohenD: cohenD, pT: pT, pF: pF, pChi: pChi, pearson: pearson, ranks: ranks, permTwo: permTwo, nPerGroup: nPerGroup, parseText: parseText };
})();

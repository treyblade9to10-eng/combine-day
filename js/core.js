// Math: grading, projections, overall, draft classes, draft sim. No DOM in here.
const Core = (() => {
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const GRADES = [[1.5, 'A+'], [1, 'A'], [.5, 'A-'], [0, 'B+'], [-.5, 'B'], [-1, 'B-'], [-1.5, 'C+'], [-2, 'C'], [-2.5, 'C-'], [-3, 'D'], [-Infinity, 'F']];
  const grade = z => GRADES.find(g => z >= g[0])[1];
  const gradeColor = g => g[0] === 'A' ? 'a' : g[0] === 'B' ? 'b' : g[0] === 'C' ? 'c' : 'd';

  // raw -> { proj, z, grade, label }
  function score(drillId, raw, pos, age) {
    if (raw == null || isNaN(raw)) return null;
    let proj, z, fmt;
    if (drillId === 'forty' || drillId === 'shuttle' || drillId === 'cone') {
      proj = Math.max({ forty: 4.2, shuttle: 3.8, cone: 6.3 }[drillId], raw * ageF(SPEED_AGE, age));
      z = (NORMS[drillId][pos] - proj) / NORMS[drillId].sd; fmt = proj.toFixed(2) + 's';
    } else if (drillId === 'vert') {
      proj = Math.min(46, raw / ageF(VERT_AGE, age)); z = (proj - NORMS.vert[pos]) / NORMS.vert.sd; fmt = proj.toFixed(1) + '"';
    } else if (drillId === 'broad') {
      proj = Math.min(146, raw / ageF(BROAD_AGE, age)); z = (proj - NORMS.broad[pos]) / NORMS.broad.sd; fmt = ftIn(proj);
    } else if (drillId === 'bench') {
      proj = Math.min(45, raw * .45 * BENCH_POS[pos] / ageF(STR_AGE, age)); z = (proj - NORMS.bench[pos]) / NORMS.bench.sd; fmt = Math.round(proj) + ' reps';
    } else {
      const d = POS_DRILL[pos]; proj = raw; z = (raw - d.mean) / d.sd; fmt = d.time ? Math.round(raw) + 's' : raw + '/10';
    }
    z = clamp(z, -4, 3.5);
    return { raw, proj, z, grade: grade(z), fmt };
  }
  const ftIn = inches => Math.floor(inches / 12) + "'" + Math.round(inches % 12) + '"';
  const ORDER = ['forty', 'vert', 'broad', 'bench', 'shuttle', 'cone', 'pos'];

  function overall(results, pos) {
    const w = WEIGHTS[pos]; let sum = 0, wt = 0;
    ORDER.forEach((id, i) => { const r = results[id]; if (r && w[i] > 0) { sum += r.z * w[i]; wt += w[i]; } });
    if (!wt) return null;
    const z = sum / wt;
    const ovr = clamp(Math.round(68 + z * 9), 40, 99);
    // upside: younger + one elite tool = more potential
    const best = Math.max(...ORDER.map(id => results[id] ? results[id].z : -9));
    const pot = z + (best > 1.5 ? .6 : 0) > .6 ? 'A' : z > -1.2 ? 'B' : 'C';
    return { z, ovr, pot };
  }

  // ---- draft classes ----
  const SPD_POS = { QB: 82, RB: 90, WR: 91, TE: 84, OL: 68, DL: 78, LB: 85, CB: 92, S: 89, K: 70 };
  const fortyFromSpd = (spd, r) => +(4.25 + (99 - spd) * .03 + (r() - .5) * .06).toFixed(2);
  // rookie overalls like a Madden rookie rating: best guy ~84, end of round 1 ~73, late rounds mid-50s (re-scaled by board rank below)
  const boost = o => o;
  const classCache = {};
  function makeClass(year) {
    if (classCache[year]) return classCache[year].map(p => Object.assign({}, p));
    const r = rng(hash('class' + year));
    const out = [];
    const used = new Set();
    for (const p of (REAL_CLASSES[year] || [])) { out.push({ pos: p[0], name: p[1], ovr: boost(p[2]), spd: p[3], school: p[4], pot: p[5], forty: fortyFromSpd(p[3], r), real: true }); used.add(p[1]); }
    const bag = []; for (const k in POS_MIX) for (let i = 0; i < POS_MIX[k]; i++) bag.push(k);
    const counts = {}; out.forEach(p => counts[p.pos] = (counts[p.pos] || 0) + 1);
    for (const k in counts) for (let i = 0; i < counts[k]; i++) { const j = bag.indexOf(k); if (j >= 0) bag.splice(j, 1); }
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const schools = SCHOOLS.filter(s => s[1] > 0 || r() < .3);
    bag.forEach(pos => {
      const rank = out.length;
      const ovr = boost(Math.round(clamp(54 + 33 * Math.exp(-rank / 50) + (r() - .5) * 4, 47, 90)));
      let name; do { name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)]; } while (used.has(name)); used.add(name);
      let sc; do { sc = schools[Math.floor(r() * schools.length)]; } while (ovr > 72 && sc[1] < 2 && r() < .8);
      const spd = Math.round(clamp(SPD_POS[pos] + (r() - .5) * 10 + (ovr - 65) * .2, 55, 98));
      out.push({ pos, name, ovr, spd, school: sc[0], pot: r() < .25 ? 'A' : r() < .7 ? 'B' : 'C', forty: fortyFromSpd(spd, r) });
    });
    // re-scale to Madden-style rookie overalls by rank, keeping the order (small wiggle so ties look natural)
    out.sort((a, b) => b.ovr - a.ovr);
    out.forEach((p, i) => { p.ovr = Math.round(clamp(54 + 30 * Math.exp(-i / 70) + (r() - .5) * 2, 45, 84)); });
    // made-up classes: 0-2 blue chips at the top (85-86)
    if (!REAL_CLASSES[year]) { const n = r() < .35 ? 2 : r() < .6 ? 1 : 0; for (let i = 0; i < n; i++) { const p = out[i]; p.ovr = 85 + Math.floor(r() * 2); p.pot = 'A'; p.blue = true; } }
    // about 1 in 3 made-up classes has a generational freak (87-89) who goes #1 no matter what
    if (!REAL_CLASSES[year] && (r() < .4 || year === 2035)) { const p = out[0]; const GP = ['QB', 'QB', 'WR', 'DL', 'CB', 'RB', 'LB']; p.pos = GP[Math.floor(r() * GP.length)]; p.ovr = 87 + Math.floor(r() * 3); p.pot = 'A'; p.blue = true; p.gen = true; p.spd = Math.min(99, SPD_POS[p.pos] + 6 + Math.floor(r() * 3)); p.forty = fortyFromSpd(p.spd, r); if (SCHOOL_TIER[p.school] !== 3) p.school = SCHOOLS[Math.floor(r() * 15)][0]; }
    out.sort((a, b) => b.ovr - a.ovr);
    classCache[year] = out;
    return out.map(p => Object.assign({}, p));
  }
  const POT_BUMP = { A: 1.5, B: 0, C: -1.5 };
  const boardScore = p => p.ovr + POS_VALUE[p.pos] + POT_BUMP[p.pot] + (p.you ? TIER_BUMP[SCHOOL_TIER[p.school] ?? 1] : 0);

  // ---- team outlook for a draft year ----
  // Next draft: real standings decide the order. Further out: teams drift (good teams fall off, bad teams rise),
  // and aging rosters get worse. Needs come from each roster's position groups, aged forward to that year.
  const NEED_POS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K'];
  const QB_FIX = { BAL: [91, 29], PHI: [87, 28], LAC: [86, 28] }; // franchise QBs on IR right now (depth chart shows the backup)
  const agePen = (pos, age) => pos === 'QB' ? Math.max(0, age - 35) * 4 : pos === 'RB' ? Math.max(0, age - 28) * 4 : pos === 'K' ? Math.max(0, age - 39) * 2 : Math.max(0, age - 30) * 3;
  const gauss = r => (r() + r() + r() - 1.5) * 1.15;
  let AVG = null;
  function leagueAvg() {
    if (AVG) return AVG; AVG = {};
    for (const pos of NEED_POS) { const v = TEAMS.map(t => grp(t.abbr, pos)[0]); AVG[pos] = v.reduce((a, b) => a + b, 0) / v.length; }
    return AVG;
  }
  const grp = (ab, pos) => (pos === 'QB' && QB_FIX[ab]) || (TEAM_ROSTER[ab] && TEAM_ROSTER[ab][pos]) || [72, 27];
  const outlookCache = {};
  function outlook(year) {
    const key = year + ':' + STANDINGS.season + ':' + JSON.stringify(STANDINGS.teams).length;
    if (outlookCache[key]) return outlookCache[key];
    const base = STANDINGS.season + 1;          // the draft the real standings decide
    const dy = Math.max(0, year - base);          // seasons of drift after that
    const yrs = year - 2026;                      // roster ages are from the 2026 season
    const avg = leagueAvg();
    const keep = Math.pow(.55, dy);
    const teams = TEAMS.map((t, ti) => {
      const r = rng(hash('outlook' + year + t.abbr));
      const st = STANDINGS.teams[t.abbr] || [8, 8, 0, 0];
      const gp = Math.max(1, st[0] + st[1] + st[2]);
      const now = ((st[0] + st[2] / 2) / gp - .5) * 2.2 + st[3] / gp / 30;
      // position groups aged forward + regressed toward average the further out we go
      const need = {}; let rosterFuture = 0;
      for (const pos of NEED_POS) {
        const [o, a] = grp(t.abbr, pos);
        let proj = o - agePen(pos, a + yrs);
        proj = avg[pos] + (proj - avg[pos]) * Math.pow(.7, dy) + (dy ? gauss(r) * Math.min(8, dy * 3) : 0);
        need[pos] = proj;
        if (pos !== 'K') rosterFuture += (proj - avg[pos]) * (pos === 'QB' ? 3 : 1);
      }
      const strength = dy === 0 ? now : now * keep + (rosterFuture / 40) * .5 * keep + gauss(r) * Math.sqrt(1 - keep * keep) * .8;
      return { ti, abbr: t.abbr, strength, need, qbOk: need.QB >= 82, st, gp };
    });
    // projected record
    teams.forEach(T => {
      if (dy === 0) { const wp = (T.st[0] + T.st[2] / 2) / T.gp; T.w = Math.round(wp * 17); }
      else T.w = clamp(Math.round(17 / (1 + Math.exp(-1.6 * T.strength))), 2, 15);
      T.w = clamp(T.w, 0, 17); T.l = 17 - T.w;
      // top needs: biggest gap below the league average (QB counts double, K only if really bad)
      T.needList = NEED_POS.filter(p => p !== 'K' || T.need.K < avg.K - 4)
        .map(p => [p, (avg[p] - T.need[p]) * (p === 'QB' ? 1.6 : 1)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
      if (T.qbOk) T.needList = T.needList.filter(p => p !== 'QB');
    });
    // worst picks first; ties broken by strength
    const order = teams.slice().sort((a, b) => a.w - b.w || a.strength - b.strength).map(T => T.ti);
    const res = { year, real: dy === 0, base, teams, order };
    outlookCache[key] = res;
    return res;
  }

  // whole draft, decided up front; the UI reveals it pick by pick
  function runDraft(year, you, seed) {
    const r = rng(hash('draft' + year + ':' + seed));
    const pool = makeClass(year).concat([you]);
    const ol = outlook(year);
    const order = ol.order;
    const avg = leagueAvg();
    const teams = ol.teams.map(T => ({ need: Object.assign({}, T.need), needList: T.needList.slice(), qbOk: T.qbOk, took: {} }));
    const avail = pool.map(p => ({ p, base: boardScore(p) }));
    const picks = [];
    for (let rd = 1; rd <= 7; rd++) order.forEach((ti, k) => {
      const tm = teams[ti];
      let best = null, bs = -1e9;
      for (const a of avail) {
        if (a.taken) continue;
        const pos = a.p.pos;
        let s = a.base + (r() - .5) * 4;
        if (a.p.gen && picks.length === 0) s += 100;
        const gap = (avg[pos] - tm.need[pos]) / 6; // how weak the team is there
        s += clamp(gap, -1.5, 2.5) * 1.8;
        if (tm.needList.includes(pos)) s += 1.5;
        if (pos === 'QB' && tm.qbOk) s -= rd <= 3 ? 14 : 4;       // franchise QB in place
        if (pos === 'QB' && !tm.qbOk && tm.need.QB < 76) s += 3;   // desperate for a QB
        if (tm.took[pos]) s -= 3.5 * tm.took[pos];
        if (pos === 'K') s += tm.need.K < avg.K - 4 && rd >= 4 ? 9 : 0;
        if (s > bs) { bs = s; best = a; }
      }
      best.taken = true;
      const pos = best.p.pos;
      const filled = tm.needList.includes(pos);
      tm.took[pos] = (tm.took[pos] || 0) + 1;
      tm.need[pos] += best.p.ovr >= tm.need[pos] ? 8 : 3;
      tm.needList = tm.needList.filter(x => x !== pos);
      if (pos === 'QB' && rd <= 2) tm.qbOk = true;
      picks.push({ rd, pick: k + 1, overall: picks.length + 1, team: ti, p: best.p, need: filled });
    });
    let udfa = null;
    if (!picks.some(x => x.p.you)) {
      // signs where he has the best shot: weakest group at his position
      udfa = teams.map((t, i) => i).sort((a, b) => (teams[a].need[you.pos] - (teams[a].took[you.pos] || 0) * 4) - (teams[b].need[you.pos] - (teams[b].took[you.pos] || 0) * 4))[Math.floor(r() * 3)];
    }
    return { year, order, picks, udfa, pool, outlook: ol };
  }

  // where you sit on the big board before the draft (no randomness)
  function projection(year, you) {
    const cl = makeClass(year);
    const pool = cl.map(boardScore).sort((a, b) => b - a);
    const mine = boardScore(you);
    const rank = pool.filter(s => s > mine).length + 1;
    const posRank = cl.filter(p => p.pos === you.pos && boardScore(p) > mine).length + 1;
    let text;
    if (rank <= 10) text = 'Top 10 pick'; else if (rank <= 32) text = 'Round 1';
    else if (rank <= 224) { const rd = Math.ceil(rank / 32); text = 'Round ' + rd + (rank % 32 > 20 && rd < 7 ? '-' + (rd + 1) : ''); }
    else text = 'Undrafted free agent';
    return { rank, posRank, text };
  }

  return { rng, hash, score, overall, grade, gradeColor, makeClass, runDraft, projection, outlook, ftIn, ORDER, clamp };
})();

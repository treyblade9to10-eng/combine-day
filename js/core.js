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
  function makeClass(year) {
    const r = rng(hash('class' + year));
    const out = [];
    const used = new Set();
    for (const p of (REAL_CLASSES[year] || [])) { out.push({ pos: p[0], name: p[1], ovr: p[2], spd: p[3], school: p[4], pot: p[5], forty: fortyFromSpd(p[3], r), real: true }); used.add(p[1]); }
    const bag = []; for (const k in POS_MIX) for (let i = 0; i < POS_MIX[k]; i++) bag.push(k);
    const counts = {}; out.forEach(p => counts[p.pos] = (counts[p.pos] || 0) + 1);
    // remove positions already filled by real prospects
    for (const k in counts) for (let i = 0; i < counts[k]; i++) { const j = bag.indexOf(k); if (j >= 0) bag.splice(j, 1); }
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const schools = SCHOOLS.filter(s => s[1] > 0 || r() < .3);
    bag.forEach((pos, i) => {
      const rank = out.length;
      const ovr = Math.round(clamp(54 + 33 * Math.exp(-rank / 50) + (r() - .5) * 4, 47, 90));
      let name; do { name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)]; } while (used.has(name)); used.add(name);
      // better prospects tend to come from bigger programs
      let sc; do { sc = schools[Math.floor(r() * schools.length)]; } while (ovr > 72 && sc[1] < 2 && r() < .8);
      const spd = Math.round(clamp(SPD_POS[pos] + (r() - .5) * 10 + (ovr - 65) * .2, 55, 98));
      out.push({ pos, name, ovr, spd, school: sc[0], pot: r() < .25 ? 'A' : r() < .7 ? 'B' : 'C', forty: fortyFromSpd(spd, r) });
    });
    return out;
  }
  const POT_BUMP = { A: 1.5, B: 0, C: -1.5 };
  const boardScore = p => p.ovr + POS_VALUE[p.pos] + POT_BUMP[p.pot] + (p.you ? TIER_BUMP[SCHOOL_TIER[p.school] ?? 1] : 0);

  // whole draft, decided up front; the UI reveals it pick by pick
  function runDraft(year, you, seed) {
    const r = rng(hash('draft' + year + ':' + seed));
    const pool = makeClass(year).concat([you]);
    const order = TEAMS.map((t, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const needPos = POS.filter(p => p !== 'K');
    const teams = TEAMS.map(() => { const n = new Set(); while (n.size < 3) n.add(needPos[Math.floor(r() * needPos.length)]); return { needs: n, took: {}, k: r() < .2 }; });
    const avail = pool.map(p => ({ p, base: boardScore(p) }));
    const picks = [];
    for (let rd = 1; rd <= 7; rd++) order.forEach((ti, k) => {
      const tm = teams[ti];
      let best = null, bs = -1e9;
      for (const a of avail) {
        if (a.taken) continue;
        let s = a.base + (r() - .5) * 5;
        if (tm.needs.has(a.p.pos)) s += 2.5;
        if (tm.took[a.p.pos]) s -= 3 * tm.took[a.p.pos];
        if (a.p.pos === 'K' && tm.k && rd >= 4) s += 9;
        if (s > bs) { bs = s; best = a; }
      }
      best.taken = true;
      tm.took[best.p.pos] = (tm.took[best.p.pos] || 0) + 1; tm.needs.delete(best.p.pos);
      if (best.p.pos === 'K') tm.k = false;
      picks.push({ rd, pick: k + 1, overall: picks.length + 1, team: ti, p: best.p });
    });
    let udfa = null;
    if (!picks.some(x => x.p.you)) {
      const fits = teams.map((t, i) => i).filter(i => !teams[i].took[you.pos]);
      udfa = (fits.length ? fits : order)[Math.floor(r() * (fits.length || 32))];
    }
    return { year, order, picks, udfa, pool };
  }

  // where you sit on the big board before the draft (no randomness)
  function projection(year, you) {
    const pool = makeClass(year).map(boardScore).sort((a, b) => b - a);
    const mine = boardScore(you);
    const rank = pool.filter(s => s > mine).length + 1;
    const posRank = makeClass(year).filter(p => p.pos === you.pos && boardScore(p) > mine).length + 1;
    let text;
    if (rank <= 10) text = 'Top 10 pick'; else if (rank <= 32) text = 'Round 1';
    else if (rank <= 224) { const rd = Math.ceil(rank / 32); text = 'Round ' + rd + (rank % 32 > 20 && rd < 7 ? '-' + (rd + 1) : ''); }
    else text = 'Undrafted free agent';
    return { rank, posRank, text };
  }

  return { rng, hash, score, overall, grade, gradeColor, makeClass, runDraft, projection, ftIn, ORDER, clamp };
})();

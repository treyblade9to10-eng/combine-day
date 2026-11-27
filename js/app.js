// UI: screens, stopwatch/timer, reveals, draft room. Save in localStorage.
const VER = '1.1.0';
const KEY = 'combineday_v1';
const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BACK = '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';

let S = load();
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { cur: null, hist: [] }; } catch (e) { return { cur: null, hist: [] }; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

let timerStop = null; // cleanup for running stopwatch/timer
function show(html, after) {
  if (timerStop) { timerStop(); timerStop = null; }
  $app.innerHTML = '<div class="screen">' + html + '</div>';
  window.scrollTo(0, 0);
  if (after) after();
}
const bar = (title, back) => `<div class="bar"><button class="back" data-go="${back}">${BACK}</button><div class="h">${title}</div></div>`;
$app.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  ({ home, create, hub, results, draft, history: historyScreen })[b.dataset.go]();
});

const defaultYear = age => Math.min(2040, Math.max(2027, 2026 + Math.max(1, 21 - age) + (age >= 21 ? 0 : 1) - 1));
const drillDef = (id, pos) => id === 'pos' ? POS_DRILL[pos] : DRILLS.find(d => d.id === id);
const lc = g => 'l' + Core.gradeColor(g);

// track lanes running away into the distance, with a timing gate
function lanesSvg() {
  let l = '';
  for (let i = 0; i <= 6; i++) { const xb = -40 + i * 80, xt = 250 + (i - 3) * 22; l += `<line x1="${xb}" y1="300" x2="${xt}" y2="40" stroke="rgba(238,246,238,.16)" stroke-width="${i === 3 ? 3 : 2}"/>`; }
  for (const [y, n] of [[250, '40'], [170, '30'], [118, '20'], [84, '10']]) l += `<line x1="0" y1="${y}" x2="500" y2="${y}" stroke="rgba(238,246,238,.1)" stroke-width="2"/><text x="470" y="${y - 6}" fill="rgba(238,246,238,.18)" font-family="SH" font-weight="900" font-size="${y / 6}" text-anchor="end">${n}</text>`;
  return `<svg class="lanes" viewBox="0 0 500 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="fd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1f17" stop-opacity="1"/><stop offset=".5" stop-color="#0c1f17" stop-opacity="0"/></linearGradient></defs>${l}
    <rect x="360" y="60" width="6" height="200" fill="rgba(200,255,46,.5)"/><rect x="430" y="40" width="6" height="230" fill="rgba(200,255,46,.5)"/><line x1="363" y1="150" x2="433" y2="140" stroke="#c8ff2e" stroke-width="2" stroke-dasharray="4 5"/><rect width="500" height="300" fill="url(#fd)"/></svg>`;
}
function jerseySvg(num, pos) {
  return `<svg viewBox="0 0 100 100" width="74" height="74"><path d="M30 10 L42 6 Q50 14 58 6 L70 10 L92 24 L84 44 L74 40 L74 94 L26 94 L26 40 L16 44 L8 24 Z" fill="#c8ff2e" stroke="#0c1f17" stroke-width="2"/><path d="M42 6 Q50 14 58 6" fill="none" stroke="#0c1f17" stroke-width="4"/>
    <text x="50" y="74" text-anchor="middle" font-family="SH" font-weight="900" font-size="38" fill="#0c1f17">${esc(num === '' ? '--' : num)}</text><text x="50" y="30" text-anchor="middle" font-family="MONO" font-size="9" fill="#0c1f17">${pos}</text></svg>`;
}

// ---------- HOME ----------
function home() {
  const c = S.cur;
  const ARR = '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3.5"/></svg>';
  let k = 0; const mi = (id, label, sub, hot, go) => `<button class="mi ${hot ? 'hot' : ''}" ${id ? `id="${id}"` : `data-go="${go}"`}><span class="k">0${++k}</span><span class="l">${label}<small>${sub}</small></span><span class="ar">${ARR}</span></button>`;
  show(`
    <div class="hero">${lanesSvg()}
      <div class="t1">Combine</div><div class="t2">Day</div>
      <div class="tag2">REAL DRILLS / REAL GRADES / NFL DRAFT</div></div>
    <div class="sub">Pick your school and draft year, go do the drills for real, get graded on every one, then find out where you land in the NFL Draft.</div>
    <div class="menu">
      ${c ? mi('cont', 'Continue', esc(c.name) + ' / ' + c.pos + ' / ' + c.year, true) : ''}
      ${mi('', 'New Prospect', 'Name, number, position, school, draft year', !c, 'create')}
      ${S.hist.length ? mi('', 'Draft History', S.hist.length + ' draft' + (S.hist.length > 1 ? 's' : '') + ' saved', false, 'history') : ''}
    </div>
    <div class="panel hint"><b style="color:var(--chalk)">Before you start:</b> warm up, run on grass or a track (not a street), and get a friend to time and count for you. Grades compare you to real NFL combine numbers for your position, adjusted for your age.</div>
    <div class="foot">COMBINE DAY v${VER}. Projections are for fun, not real scouting.</div>`,
  () => { const b = document.getElementById('cont'); if (b) b.onclick = () => (c.draft ? draft() : c.done ? results() : hub()); });
}

// ---------- CREATE ----------
function create() {
  const c = S.cur && !S.cur.done ? S.cur : { name: '', num: '', pos: 'WR', age: 13, school: 'Wisconsin', year: 0 };
  let pos = c.pos;
  const ages = []; for (let a = 10; a <= 25; a++) ages.push(a);
  const years = []; for (let y = 2027; y <= 2040; y++) years.push(y);
  const custom = c.school && !(c.school in SCHOOL_TIER);
  const tierOpts = [3, 2, 1, 0].map(t => `<optgroup label="${TIER_NAME[t]}">` + SCHOOLS.filter(s => s[1] === t).map(s => `<option ${s[0] === c.school ? 'selected' : ''}>${esc(s[0])}</option>`).join('') + '</optgroup>').join('');
  show(`${bar('Create Prospect', 'home')}
    <div class="jersey"><span id="jsy">${jerseySvg(c.num, pos)}</span><div><div class="kick">Your prospect</div><div class="jn" id="jnm">${esc(c.name || 'Your Name')}</div><div class="hint" id="jsub"></div></div></div>
    <label class="f">Name<input class="in" id="nm" maxlength="22" placeholder="First and last" value="${esc(c.name)}" autocomplete="off"></label>
    <div class="row">
      <label class="f">Number<input class="in" id="num" inputmode="numeric" maxlength="2" placeholder="0-99" value="${esc(c.num)}"></label>
      <label class="f">Age right now<select class="in" id="age">${ages.map(a => `<option ${a === c.age ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
    </div>
    <label class="f">Position</label>
    <div class="chips" id="pos">${POS.map(p => `<button class="chip ${p === pos ? 'on' : ''}" data-p="${p}">${p}</button>`).join('')}</div>
    <label class="f">College<select class="in" id="sch">${tierOpts}<option value="__c" ${custom ? 'selected' : ''}>Other (type it)</option></select></label>
    <input class="in" id="schc" placeholder="Type your college" maxlength="30" value="${custom ? esc(c.school) : ''}" style="display:${custom ? 'block' : 'none'}">
    <div class="hint" id="tier"></div>
    <label class="f">Draft year<select class="in" id="yr">${years.map(y => `<option>${y}</option>`).join('')}</select></label>
    <div class="hint" id="yrh"></div>
    <button class="btn" id="go">Head to the Combine</button>`, () => {
    const g = id => document.getElementById(id);
    const yr = g('yr'); yr.value = c.year || defaultYear(c.age);
    g('pos').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; pos = b.dataset.p; g('pos').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); jsy(); };
    const jsy = () => { g('jsy').innerHTML = jerseySvg(g('num').value.replace(/\D/g, '').slice(0, 2), pos); g('jnm').textContent = g('nm').value.trim() || 'Your Name'; g('jsub').textContent = POS_NAME[pos] + ' / ' + (school() || 'College') + ' / Class of ' + yr.value; };
    g('nm').oninput = jsy; g('num').oninput = jsy;
    const school = () => g('sch').value === '__c' ? g('schc').value.trim() : g('sch').value;
    const upd = () => {
      g('schc').style.display = g('sch').value === '__c' ? 'block' : 'none';
      const t = SCHOOL_TIER[school()] ?? 1;
      g('tier').textContent = TIER_NAME[t] + ': ' + ['scouts see you less, so your draft stock takes a small hit.', 'decent exposure, tiny hit to draft stock.', 'good exposure, small boost to draft stock.', 'every scout is watching. Biggest draft stock boost.'][t];
      const y = +yr.value;
      g('yrh').textContent = REAL_CLASSES[y] ? `The ${y} class has the real top college prospects and recruits (like ${REAL_CLASSES[y][0][1]} and ${REAL_CLASSES[y][1][1]}), plus the rest of the field.` : `Real names only go up to 2030. The ${y} class is made-up players (the real ones are still kids right now).`;
      jsy();
    };
    g('sch').onchange = upd; g('schc').oninput = upd; yr.onchange = upd;
    g('age').onchange = () => { yr.value = defaultYear(+g('age').value); upd(); };
    upd();
    g('go').onclick = () => {
      const name = g('nm').value.trim().replace(/\s+/g, ' ');
      const num = g('num').value.replace(/\D/g, '');
      if (!name) { g('nm').focus(); g('nm').style.borderColor = 'var(--red)'; return; }
      if (num === '' || +num > 99) { g('num').focus(); g('num').style.borderColor = 'var(--red)'; return; }
      const sc = school() || 'Small School / D2';
      const keep = S.cur && !S.cur.done && S.cur.pos === pos && S.cur.age === +g('age').value ? S.cur.raw : {};
      S.cur = { id: Date.now(), name, num: String(+num), pos, age: +g('age').value, school: sc, year: +yr.value, raw: keep || {} };
      save(); hub();
    };
  });
}

// ---------- COMBINE HUB ----------
function scored(c) { const r = {}; for (const id of Core.ORDER) if (c.raw[id] != null) r[id] = Core.score(id, c.raw[id], c.pos, c.age); return r; }
function hub() {
  const c = S.cur; const res = scored(c);
  const n = Object.keys(res).length;
  const list = DRILLS.map(d => {
    const def = drillDef(d.id, c.pos); const r = res[d.id];
    const nm = d.id === 'pos' ? def.name : d.name;
    const sub = r ? `${fmtRaw(d.id, r.raw, c.pos)}  /  NFL: ${r.fmt}` : (d.id === 'pos' ? c.pos + ' drill, ' + def.unit : d.unit);
    return `<button class="drill ${r ? 'done' : ''}" data-d="${d.id}"><div class="ln">${DRILLS.indexOf(d) + 1}</div><div class="n"><b>${esc(nm)}</b><small>${esc(sub)}</small></div><div class="gr ${r ? Core.gradeColor(r.grade) : ''}">${r ? r.grade : '--'}</div></button>`;
  }).join('');
  show(`${bar(c.year + ' Combine', 'home')}
    <div class="panel"><div class="kick">#${esc(c.num)} ${c.pos} / ${esc(c.school)} / Age ${c.age}</div><div class="h" style="font-size:34px;line-height:1;margin-top:4px">${esc(c.name)}</div>
      <div class="prog"><i style="width:${n / 7 * 100}%"></i></div>
      <div class="hint" style="margin-top:8px">${n} of 7 drills done. Do at least 3 to get your overall. Tap a drill for how to do it.</div></div>
    ${list}
    <button class="btn" id="fin" ${n < 3 ? 'disabled' : ''}>Finish Combine</button>
    <button class="btn alt" data-go="create">Edit Prospect</button>`, () => {
    $app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => drill(b.dataset.d));
    document.getElementById('fin').onclick = () => { c.done = true; save(); results(true); };
  });
}
function fmtRaw(id, v, pos) {
  if (id === 'broad') return Core.ftIn(v);
  if (id === 'vert') return v + '"';
  if (id === 'bench') return v + ' push-ups';
  if (id === 'pos') { const d = POS_DRILL[pos]; return d.time ? v + 's' : v + '/10'; }
  return v.toFixed(2) + 's';
}

// ---------- DRILL ----------
function drill(id) {
  const c = S.cur; const d = drillDef(id, c.pos); const base = DRILLS.find(x => x.id === id);
  const isTime = base.kind === 'time' || (id === 'pos' && d.time);
  const countOf10 = id === 'pos' && !d.time;
  const prev = c.raw[id];
  let input;
  if (base.kind === 'broad') {
    const ft = prev != null ? Math.floor(prev / 12) : '', inch = prev != null ? Math.round(prev % 12) : '';
    input = `<div class="row"><label class="f">Feet<input class="in" id="v1" inputmode="numeric" value="${ft}"></label><label class="f">Inches<input class="in" id="v2" inputmode="numeric" value="${inch}"></label></div>`;
  } else if (countOf10) {
    input = `<label class="f">${esc(d.unit)}</label><div class="chips" id="cnt">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button class="chip ${prev === i ? 'on' : ''}" data-n="${i}">${i}</button>`).join('')}</div>`;
  } else {
    input = `<label class="f">Your result (${esc(id === 'pos' ? d.unit : base.unit)})<input class="in" id="v1" inputmode="decimal" placeholder="${isTime && id !== 'pos' ? 'e.g. 5.62' : ''}" value="${prev ?? ''}"></label>`;
  }
  const tool = isTime ? `<div class="board"><div class="kick">Timing board</div><div class="clock" id="clk">0.00</div>
      <button class="btn big-tap" id="sw">Start</button><div class="hint" style="margin-top:8px">The timer person taps START when you move and STOP when you finish. The time drops into the box.</div></div>`
    : base.tool === 'timer' ? `<div class="board"><div class="kick">60 second clock</div><div class="clock" id="clk">60</div>
      <button class="btn big-tap" id="tm">Start</button><div class="hint" style="margin-top:8px">Your phone buzzes at the end if it can. Count out loud!</div></div>` : '';
  show(`${bar(id === 'pos' ? d.name : base.name, 'hub')}
    <div class="panel"><div class="kick" style="margin-bottom:10px">How to do it</div><ol class="steps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
    ${tool}
    <div class="panel">${input}</div>
    <button class="btn" id="lock">Lock It In</button>
    ${prev != null ? '<button class="btn alt" id="clr">Clear This Drill</button>' : ''}`, () => {
    const g = x => document.getElementById(x);
    let count = prev;
    if (g('cnt')) g('cnt').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; count = +b.dataset.n; g('cnt').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); };
    if (g('sw')) stopwatch(g('clk'), g('sw'), t => { g('v1').value = id === 'pos' ? Math.round(t) : t.toFixed(2); });
    if (g('tm')) countdown(g('clk'), g('tm'));
    if (g('clr')) g('clr').onclick = () => { delete c.raw[id]; save(); hub(); };
    g('lock').onclick = () => {
      let v;
      if (base.kind === 'broad') { const f = +g('v1').value || 0, i = +g('v2').value || 0; v = f * 12 + i; if (!(v >= 24 && v <= 160)) return bad(g('v1')); }
      else if (countOf10) { if (count == null) return; v = count; }
      else {
        v = parseFloat(String(g('v1').value).replace(',', '.'));
        const lim = { forty: [3.8, 15], shuttle: [3.5, 14], cone: [5.5, 20], vert: [2, 50], bench: [0, 150], pos: [1, 900] }[id];
        if (!(v >= lim[0] && v <= lim[1])) return bad(g('v1'));
        if (id === 'bench' || id === 'pos') v = Math.round(v);
        if (id === 'vert') v = Math.round(v * 2) / 2;
      }
      c.raw[id] = v; save();
      const r = Core.score(id, v, c.pos, c.age);
      revealGrade(r, id === 'pos' ? d.name : base.name, fmtRaw(id, v, c.pos));
    };
  });
}
function bad(el) { el.style.borderColor = 'var(--red)'; el.focus(); }

function stopwatch(clk, btn, onStop) {
  let t0 = 0, raf = 0, on = false;
  const tick = () => { clk.textContent = ((performance.now() - t0) / 1000).toFixed(2); raf = requestAnimationFrame(tick); };
  btn.onclick = () => {
    if (!on) { on = true; t0 = performance.now(); clk.className = 'clock run'; btn.textContent = 'Stop'; btn.classList.add('red'); tick(); }
    else { on = false; cancelAnimationFrame(raf); const t = (performance.now() - t0) / 1000; clk.textContent = t.toFixed(2); clk.className = 'clock stop'; btn.textContent = 'Reset + Start'; btn.classList.remove('red'); onStop(t); }
  };
  timerStop = () => cancelAnimationFrame(raf);
}
function countdown(clk, btn) {
  let iv = 0;
  btn.onclick = () => {
    clearInterval(iv); const end = Date.now() + 60000; clk.className = 'clock run'; btn.textContent = 'Restart';
    iv = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); clk.textContent = left;
      if (left === 0) { clearInterval(iv); clk.className = 'clock done'; clk.textContent = 'TIME'; if (navigator.vibrate) navigator.vibrate([300, 120, 300]); }
    }, 100);
  };
  timerStop = () => clearInterval(iv);
}

const GRADE_LINE = { a: 'Scouts are circling your name.', b: 'Solid. That plays on Sundays.', c: 'Average day. Room to grow.', d: 'Rough one. Shake it off.' };
function revealGrade(r, name, raw) {
  const k = Core.gradeColor(r.grade);
  const el = document.createElement('div'); el.className = 'reveal';
  el.innerHTML = `<div class="box"><div class="kick">${esc(name)}</div><div class="letter ${lc(r.grade)}">${r.grade}</div>
    <div class="h" style="font-size:24px">${esc(raw)}</div><div class="sub">Projected at the NFL combine: <b style="color:var(--chalk)">${r.fmt}</b></div>
    <div class="sub" style="margin:6px 0 18px">${GRADE_LINE[k]}</div><button class="btn">Next</button></div>`;
  document.body.appendChild(el);
  el.querySelector('button').onclick = () => { el.remove(); hub(); };
}

// ---------- RESULTS ----------
function scoutNote(res, c, pr) {
  const ids = Object.keys(res).sort((a, b) => res[b].z - res[a].z);
  const nm = id => id === 'pos' ? POS_DRILL[c.pos].name.toLowerCase() : DRILLS.find(d => d.id === id).name.toLowerCase();
  const best = ids[0], worst = ids[ids.length - 1];
  let t = `Best tool: ${nm(best)} (${res[best].grade}).`;
  if (ids.length > 1 && res[worst].z < res[best].z - .5) t += ` Needs work: ${nm(worst)}.`;
  t += ` #${pr.rank} on our board, #${pr.posRank} ${c.pos} in the class.`;
  return t;
}
function you(c) { const o = Core.overall(scored(c), c.pos); return { pos: c.pos, name: c.name, ovr: o.ovr, pot: o.pot, school: c.school, you: true, forty: c.raw.forty != null ? Core.score('forty', c.raw.forty, c.pos, c.age).proj : null }; }
function results(fresh) {
  const c = S.cur; const res = scored(c); const o = Core.overall(res, c.pos); const me = you(c);
  const pr = Core.projection(c.year, me);
  const rows = DRILLS.map(d => {
    const r = res[d.id]; const nm = d.id === 'pos' ? POS_DRILL[c.pos].name : d.name;
    return `<tr><td>${esc(nm)}</td><td class="r">${r ? esc(fmtRaw(d.id, r.raw, c.pos)) + ' <span style="opacity:.5">/</span> <b style="color:var(--ink)">' + r.fmt + '</b>' : 'DNP'}</td><td class="g ${r ? lc(r.grade) : ''}">${r ? r.grade : '--'}</td></tr>`;
  }).join('');
  // 40 leaderboard at your position
  let board = '';
  if (me.forty) {
    const cl = Core.makeClass(c.year).filter(p => p.pos === c.pos).concat([me]).sort((a, b) => a.forty - b.forty);
    const i = cl.indexOf(me);
    board = `<div class="panel"><div class="kick" style="margin-bottom:6px">${c.year} ${c.pos} 40 times</div><table class="stats">${cl.slice(0, 5).concat(i >= 5 ? [me] : []).map(p => `<tr ${p.you ? 'style="color:var(--lime)"' : ''}><td>${cl.indexOf(p) + 1}. ${esc(p.name)}</td><td class="r">${esc(p.school)}</td><td class="g">${p.forty.toFixed(2)}</td></tr>`).join('')}</table></div>`;
  }
  show(`${bar('Combine Results', 'hub')}
    <div class="clip">
      <div class="rh">Scouting Report<span>${c.year} NFL COMBINE</span></div>
      <div class="ovrbox"><div class="ovrwrap"><div class="kick">Overall</div><div class="ovr" id="ovr">${fresh ? 40 : o.ovr}</div></div>
        <div style="flex:1;min-width:0"><div class="nm">${esc(c.name)}</div><div class="meta">#${esc(c.num)} ${POS_NAME[c.pos]}<br>${esc(c.school)} / Age ${c.age} now</div>
        <div class="meta">Potential <b style="color:var(--ink)">${o.pot}</b></div></div></div>
      <div class="stamp">${pr.text}</div>
      <div class="kick" style="margin:16px 0 4px">Drill grades (you / NFL projection)</div><table class="stats">${rows}</table>
      <div class="kick" style="margin:14px 0 4px">Scout notes</div><div class="hand">${esc(scoutNote(res, c, pr))}</div>
    </div>
    ${board}
    <button class="btn" id="dr">Start the ${c.year} NFL Draft</button>
    <button class="btn alt" id="redo">Redo Some Drills</button>`, () => {
    if (fresh) { let v = 40; const el = document.getElementById('ovr'); const iv = setInterval(() => { v = Math.min(o.ovr, v + 1); el.textContent = v; if (v >= o.ovr) clearInterval(iv); }, 28); timerStop = () => clearInterval(iv); }
    document.getElementById('dr').onclick = () => { c.draft = { seed: Math.floor(Math.random() * 1e9), shown: 0 }; save(); draft(); };
    document.getElementById('redo').onclick = () => { c.done = false; delete c.draft; save(); hub(); };
  });
}

// ---------- DRAFT ----------
let D = null;
function draft() {
  const c = S.cur; const me = you(c);
  if (!D || D.key !== c.id + ':' + c.draft.seed) D = Object.assign(Core.runDraft(c.year, me, c.draft.seed), { key: c.id + ':' + c.draft.seed });
  const myPick = D.picks.find(p => p.p.you);
  let tab = 'live';
  const render = () => {
    const shown = c.draft.shown; const done = shown >= D.picks.length;
    const next = D.picks[shown];
    const t = next ? TEAMS[next.team] : null;
    const head = done ? `<div class="clockbar" style="background:var(--panel)"><div class="tm">The ${c.year} Draft is complete</div></div>`
      : `<div class="clockbar" style="background:linear-gradient(100deg,${t.c1} 60%,${t.c2})"><div style="flex:1"><div class="kick" style="color:#fff;opacity:.8">On the clock / Round ${next.rd}, Pick ${next.pick}</div><div class="tm">${t.city} ${t.name}</div></div><div class="no">${next.overall}</div></div>`;
    let body = '';
    if (tab === 'live') {
      const list = D.picks.slice(0, shown).reverse();
      body = `<div class="picks">${list.map(pkRow).join('') || '<div class="hint" style="padding:10px">No picks yet. The commissioner is at the podium.</div>'}</div>`;
    } else {
      const left = D.pool.filter(p => !D.picks.slice(0, shown).some(x => x.p === p)).sort((a, b) => b.ovr - a.ovr).slice(0, 40);
      body = `<div class="picks">${left.map((p, i) => `<div class="pk ${p.you ? 'you' : ''}"><div class="num">${i + 1}</div><div class="who"><b>${esc(p.name)}</b><small>${p.pos} / ${esc(p.school)}</small></div><div class="o">${p.ovr}</div></div>`).join('')}</div>`;
    }
    const mineIn = myPick && shown > myPick.overall - 1;
    show(`${bar(c.year + ' NFL Draft', 'results')}
      ${head}
      <div class="tabs"><button data-t="live" class="${tab === 'live' ? 'on' : ''}">Picks</button><button data-t="avail" class="${tab === 'avail' ? 'on' : ''}">Best Available</button></div>
      ${body}
      ${done ? `<button class="btn" id="sum">See Where You Landed</button>` : `
      <div class="row"><button class="btn alt" id="n1">Next Pick</button><button class="btn alt" id="nr">Sim Round</button></div>
      ${!mineIn && myPick ? '<button class="btn" id="toMe">Sim To My Pick</button>' : '<button class="btn" id="all">Sim Whole Draft</button>'}`}`, () => {
      $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
      const g = x => document.getElementById(x);
      if (g('sum')) g('sum').onclick = summary;
      if (g('n1')) g('n1').onclick = () => advance(shown + 1);
      if (g('nr')) g('nr').onclick = () => advance(next.rd * 32);
      if (g('toMe')) g('toMe').onclick = () => advance(myPick.overall);
      if (g('all')) g('all').onclick = () => advance(D.picks.length);
    });
  };
  // stop on your own pick so you get the moment
  const advance = to => {
    if (myPick && c.draft.shown < myPick.overall && to >= myPick.overall) { c.draft.shown = myPick.overall; save(); render(); return pickIsIn(myPick, () => {}); }
    c.draft.shown = Math.min(D.picks.length, to); save();
    if (c.draft.shown >= D.picks.length) record();
    render();
  };
  const pkRow = x => { const t = TEAMS[x.team]; return `<div class="pk ${x.p.you ? 'you' : ''}" style="--tc:${t.c1}"><div class="num">${x.overall}</div><div class="ab">${t.abbr}</div><div class="who"><b>${esc(x.p.name)}</b><small>${x.p.pos} / ${esc(x.p.school)}</small></div><div class="o">${x.p.ovr}</div></div>`; };
  render();
}
function pickIsIn(pk, then) {
  const c = S.cur; const t = TEAMS[pk.team];
  const el = document.createElement('div'); el.className = 'reveal';
  el.innerHTML = `<div class="box"><div class="kick">Round ${pk.rd}, Pick ${pk.pick} (${ord(pk.overall)} overall)</div><div class="pickin" style="margin-top:8px">The pick<br><span>is in</span></div>
    <div id="rest" style="opacity:0;transition:opacity .5s"><div class="sub" style="margin-top:14px">With the ${ord(pk.overall)} pick in the ${c.year} NFL Draft, the</div>
    <div class="tmcard" style="background:linear-gradient(100deg,${t.c1} 55%,${t.c2})"><div class="c">${t.city}</div><div class="n">${t.name}</div></div>
    <div class="sub">select</div><div class="h" style="font-size:34px;color:var(--lime)">${esc(c.name)}</div><div class="sub">${POS_NAME[c.pos]}, ${esc(c.school)} / #${esc(c.num)}</div>
    <div style="height:16px"></div><button class="btn">Keep Drafting</button></div></div>`;
  document.body.appendChild(el);
  setTimeout(() => { const r = el.querySelector('#rest'); if (r) r.style.opacity = 1; }, 1300);
  el.querySelector('button').onclick = () => { el.remove(); then(); };
  if (navigator.vibrate) navigator.vibrate(200);
}
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function record() {
  const c = S.cur; if (c.recorded === c.draft.seed) return;
  const pk = D.picks.find(p => p.p.you); const me = you(c);
  S.hist.unshift({ name: c.name, num: c.num, pos: c.pos, school: c.school, year: c.year, ovr: me.ovr, rd: pk ? pk.rd : 0, overall: pk ? pk.overall : 0, team: TEAMS[pk ? pk.team : D.udfa].abbr, when: Date.now() });
  S.hist = S.hist.slice(0, 30); c.recorded = c.draft.seed; save();
}
function summary() {
  const c = S.cur; record();
  const pk = D.picks.find(p => p.p.you); const t = TEAMS[pk ? pk.team : D.udfa]; const me = you(c);
  const sameTeam = D.picks.filter(p => p.team === (pk ? pk.team : D.udfa));
  show(`${bar('Draft Recap', 'draft')}
    <div class="panel"><div class="kick">${pk ? `Round ${pk.rd}, Pick ${pk.pick} / ${ord(pk.overall)} overall` : 'Undrafted free agent'}</div>
      <div class="nm" style="margin-top:6px">${esc(c.name)}</div><div class="meta">#${esc(c.num)} ${c.pos} / ${esc(c.school)} / ${me.ovr} OVR</div>
      <div class="tmcard" style="background:linear-gradient(100deg,${t.c1} 55%,${t.c2});margin-bottom:0"><div class="c">${pk ? 'Drafted by' : 'Signs with'} ${t.city}</div><div class="n">${t.name}</div></div></div>
    ${pk ? '' : `<div class="panel hint">Nobody called your name, but the ${t.name} picked up the phone right after the draft. Tons of NFL starters were undrafted. Train up and run it back.</div>`}
    <div class="panel"><div class="kick" style="margin-bottom:6px">${t.name} draft class</div><table class="stats">${sameTeam.map(p => `<tr ${p.p.you ? 'style="color:var(--lime)"' : ''}><td>R${p.rd}</td><td style="font-family:B;font-style:normal;text-transform:none;font-size:15px">${esc(p.p.name)}</td><td class="r">${p.p.pos}</td><td class="g">${p.p.ovr}</td></tr>`).join('')}</table></div>
    <button class="btn" id="again">Redraft (new luck)</button>
    <button class="btn alt" id="redo">Redo Drills</button>
    <button class="btn alt" data-go="home">Home</button>`, () => {
    document.getElementById('again').onclick = () => { c.draft = { seed: Math.floor(Math.random() * 1e9), shown: 0 }; save(); draft(); };
    document.getElementById('redo').onclick = () => { c.done = false; delete c.draft; save(); hub(); };
  });
}
function historyScreen() {
  show(`${bar('Draft History', 'home')}
    ${S.hist.map(h => `<div class="hist"><div class="o">${h.ovr}</div><div class="t"><b>${esc(h.name)} / ${h.pos}</b><small>${h.year}: ${h.rd ? `Round ${h.rd}, #${h.overall} to ${h.team}` : 'Undrafted, signed with ' + h.team} / ${esc(h.school)}</small></div></div>`).join('')}
    <button class="btn alt" id="clr">Clear History</button>`, () => {
    document.getElementById('clr').onclick = () => { if (confirm('Clear all draft history?')) { S.hist = []; save(); home(); } };
  });
}
home();

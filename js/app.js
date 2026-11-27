// UI: screens, stopwatch/timer, reveals, draft room. Save in localStorage.
const VER = '2.2.0';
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

// ---- logos (ESPN CDN). White circle badge so every logo reads on any background; letters if it fails to load ----
const NCAA_ID = {Alabama:333,'Ohio State':194,Georgia:61,Texas:251,LSU:99,Michigan:130,USC:30,Oregon:2483,'Notre Dame':87,Clemson:228,Oklahoma:201,'Penn State':213,Florida:57,Miami:2390,'Florida State':52,Tennessee:2633,'Texas A&M':245,Auburn:2,'Ole Miss':145,'South Carolina':2579,Kentucky:96,Missouri:142,Arkansas:8,'Mississippi State':344,Vanderbilt:238,Wisconsin:275,Iowa:2294,Minnesota:135,Nebraska:158,'Michigan State':127,Indiana:84,Illinois:356,Northwestern:77,Purdue:2509,Maryland:120,Rutgers:164,UCLA:26,Washington:264,Colorado:38,Utah:254,BYU:252,Arizona:12,'Arizona State':9,'Kansas State':2306,Kansas:2305,'Iowa State':66,'Oklahoma State':197,'Texas Tech':2641,TCU:2628,Baylor:239,Houston:248,Cincinnati:2132,'West Virginia':277,UCF:2116,'North Carolina':153,'NC State':152,Duke:150,'Virginia Tech':259,Virginia:258,Louisville:97,Pitt:221,Syracuse:183,'Boston College':103,'Wake Forest':154,'Georgia Tech':59,SMU:2567,Stanford:24,California:25,'Boise State':68,Memphis:235,Tulane:2655,Navy:2426,Army:349,'Air Force':2005,'San Diego State':21,'Fresno State':278,Toledo:2649,Liberty:2335,'App State':2026,'James Madison':256,Marshall:276,'Northern Illinois':2459,'North Dakota State':2449,'South Dakota State':2571,Montana:149,'Jackson State':2296};
const initials = n => String(n).replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 3).toUpperCase() || '?';
function badge(url, text, color, size) {
  const fs = Math.round(size * (text.length > 2 ? .32 : .42));
  const mono = `<span class="mono" style="background:${color};font-size:${fs}px">${esc(text)}</span>`;
  return `<span class="logo" style="width:${size}px;height:${size}px">${url ? `<img src="${url}" alt="" loading="lazy" onerror="this.outerHTML=this.nextElementSibling.innerHTML"><template>${mono}</template>` : mono}</span>`;
}
const teamLogo = (ti, size = 36) => { const t = TEAMS[ti]; return badge(`https://a.espncdn.com/i/teamlogos/nfl/500/${t.abbr === 'WAS' ? 'wsh' : t.abbr.toLowerCase()}.png`, t.abbr, t.c1, size); };
const schoolLogo = (name, size = 30) => badge(NCAA_ID[name] ? `https://a.espncdn.com/i/teamlogos/ncaa/500/${NCAA_ID[name]}.png` : '', initials(name), '#0d0f14', size);

// ---------- HOME ----------
function home() {
  const c = S.cur;
  const ARR = '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3.5"/></svg>';
  let k = 0; const mi = (id, label, sub, hot, go) => `<button class="mi ${hot ? 'hot' : ''}" ${id ? `id="${id}"` : `data-go="${go}"`}><span class="k">0${++k}</span><span class="l">${label}<small>${sub}</small></span><span class="ar">${ARR}</span></button>`;
  show(`
    <div class="hero">
      <div class="kick">Real drills / real grades / real draft</div>
      <div class="t1" style="margin-top:8px">Combine</div>
      <div class="t2"><b>Day</b><div class="time">4.38<small>40 YD DASH</small></div></div>
      <div class="tape">${[0, 10, 20, 30, 40].map(n => `<span style="left:calc(${n / 40 * 100}% ${n === 40 ? '- 18px' : n ? '- 6px' : '+ 4px'})">${n}</span>`).join('')}</div></div>
    <div class="sub">Pick your school and draft year, go do the drills for real, get graded on every one, then find out where you land in the NFL Draft.</div>
    <div class="menu">
      ${c ? mi('cont', 'Continue', esc(c.name) + ' / ' + c.pos + ' / ' + c.year, true) : ''}
      ${mi('newp', 'New Prospect', 'Name, number, position, school, draft year', !c)}
      ${S.hist.length ? mi('', 'Draft History', S.hist.length + ' draft' + (S.hist.length > 1 ? 's' : '') + ' saved', false, 'history') : ''}
    </div>
    <div class="panel hint"><b style="color:var(--ink)">Before you start:</b> warm up, run on grass or a track (not a street), and get a friend to time and count for you. Grades compare you to real NFL combine numbers for your position, adjusted for your age.</div>
    <div class="foot">COMBINE DAY v${VER}. Projections are for fun, not real scouting.</div>`,
  () => { document.getElementById('newp').onclick = () => create(true); const b = document.getElementById('cont'); if (b) b.onclick = () => (c.draft ? draft() : c.done ? results() : hub()); });
}

// ---------- CREATE ----------
function create(fresh) {
  const c = !fresh && S.cur && !S.cur.done ? S.cur : { name: '', num: '', pos: 'WR', age: 13, school: 'Wisconsin', year: 0 };
  let pos = c.pos;
  const ages = []; for (let a = 10; a <= 25; a++) ages.push(a);
  const years = []; for (let y = 2027; y <= 2040; y++) years.push(y);
  const custom = c.school && !(c.school in SCHOOL_TIER);
  const tierOpts = [3, 2, 1, 0].map(t => `<optgroup label="${TIER_NAME[t]}">` + SCHOOLS.filter(s => s[1] === t).map(s => `<option ${s[0] === c.school ? 'selected' : ''}>${esc(s[0])}</option>`).join('') + '</optgroup>').join('');
  show(`${bar('Create Prospect', 'home')}
    <div class="jersey"><span class="jnum" id="jsy">${esc(c.num === '' ? '--' : c.num)}</span><span id="jlogo"></span><div style="flex:1;min-width:0"><div class="kick">Your prospect</div><div class="jn" id="jnm">${esc(c.name || 'Your Name')}</div><div class="hint" id="jsub"></div></div></div>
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
    const jsy = () => { g('jsy').textContent = g('num').value.replace(/\D/g, '').slice(0, 2) || '--'; g('jlogo').innerHTML = schoolLogo(school() || '?', 46); g('jnm').textContent = g('nm').value.trim() || 'Your Name'; g('jsub').textContent = POS_NAME[pos] + ' / ' + (school() || 'College') + ' / Class of ' + yr.value; };
    g('nm').oninput = jsy; g('num').oninput = jsy;
    const school = () => g('sch').value === '__c' ? g('schc').value.trim() : g('sch').value;
    const upd = () => {
      g('schc').style.display = g('sch').value === '__c' ? 'block' : 'none';
      const t = SCHOOL_TIER[school()] ?? 1;
      g('tier').textContent = TIER_NAME[t] + ': ' + ['scouts see you less, so your draft stock takes a small hit.', 'decent exposure, tiny hit to draft stock.', 'good exposure, small boost to draft stock.', 'every scout is watching. Biggest draft stock boost.'][t];
      const y = +yr.value;
      g('yrh').textContent = REAL_CLASSES[y] ? `The ${y} class has the real top college prospects and recruits (like ${REAL_CLASSES[y][0][1]} and ${REAL_CLASSES[y][1][1]}), plus the rest of the field.` : `Real names only go up to 2030. The ${y} class is made-up players (the real ones are still kids right now).` + (() => { const g = Core.makeClass(y).find(p => p.gen); return g ? ` Heads up: a generational ${g.pos}, ${g.name} from ${g.school} (${g.ovr} OVR), headlines this class.` : ''; })();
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
      const keep = !fresh && S.cur && !S.cur.done && S.cur.pos === pos && S.cur.age === +g('age').value ? S.cur.raw : {};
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
    <div class="panel"><div class="kick">#${esc(c.num)} ${c.pos} / ${esc(c.school)} / Age ${c.age}</div><div style="display:flex;align-items:center;gap:10px;margin-top:6px">${schoolLogo(c.school, 40)}<div class="h" style="font-size:22px;line-height:1">${esc(c.name)}</div></div>
      <div class="tape prog"><i style="width:${n / 7 * 100}%"></i></div>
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
    <div class="h" style="font-size:24px">${esc(raw)}</div><div class="sub">Projected at the NFL combine: <b style="color:var(--ink)">${r.fmt}</b></div>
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
    board = `<div class="panel"><div class="kick" style="margin-bottom:6px">${c.year} ${c.pos} 40 times</div>${cl.slice(0, 5).concat(i >= 5 ? [me] : []).map(p => `<div class="lb40 ${p.you ? 'you' : ''}"><div class="rk">${cl.indexOf(p) + 1}</div>${schoolLogo(p.school, 32)}<div class="who">${esc(p.name)}<small>${esc(p.school)}</small></div><div class="t">${p.forty.toFixed(2)}</div></div>`).join('')}</div>`;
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
    ${fitsPanel(c, pr)}
    ${board}
    <button class="btn" id="dr">Start the ${c.year} NFL Draft</button>
    <button class="btn alt" id="redo">Redo Some Drills</button>`, () => {
    if (fresh) { let v = 40; const el = document.getElementById('ovr'); const iv = setInterval(() => { v = Math.min(o.ovr, v + 1); el.textContent = v; if (v >= o.ovr) clearInterval(iv); }, 28); timerStop = () => clearInterval(iv); }
    document.getElementById('dr').onclick = () => startDraft(c);
    document.getElementById('redo').onclick = () => { c.done = false; delete c.draft; save(); hub(); };
  });
}

// ---------- DRAFT ----------
// live standings from ESPN (falls back to the snapshot baked into outlook_data.js)
const LIVE_KEY = 'combineday_standings';
try { const L = JSON.parse(localStorage.getItem(LIVE_KEY)); if (L && L.season >= STANDINGS.season) Object.assign(STANDINGS, L); } catch (e) {}
async function refreshStandings() {
  const now = new Date(); const season = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  try {
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 4500);
    let d = null;
    for (const host of ['site.web.api.espn.com', 'site.api.espn.com']) { try { d = await (await fetch(`https://${host}/apis/v2/sports/football/nfl/standings?season=${season}`, { signal: ctl.signal })).json(); break; } catch (e) {} }
    if (!d) return;
    const T = {}; let gp = 0;
    (function walk(o) { if (o && typeof o === 'object') { if (o.standings && o.standings.entries) for (const e of o.standings.entries) { const v = {}; e.stats.forEach(x => v[x.name] = x.value); const ab = e.team.abbreviation === 'WSH' ? 'WAS' : e.team.abbreviation; T[ab] = [v.wins || 0, v.losses || 0, v.ties || 0, v.pointDifferential ?? v.differential ?? 0]; gp += (v.wins || 0) + (v.losses || 0); } for (const k in o) walk(o[k]); } })(d);
    if (Object.keys(T).length >= 32 && gp > 0 && season >= STANDINGS.season) {
      Object.assign(STANDINGS, { season, asOf: now.toISOString().slice(0, 10), teams: T, live: true });
      localStorage.setItem(LIVE_KEY, JSON.stringify(STANDINGS));
    }
  } catch (e) {}
}
async function startDraft(c) {
  const b = document.getElementById('dr'); if (b) { b.disabled = true; b.textContent = 'Checking the standings...'; }
  await refreshStandings();
  c.draft = { seed: Math.floor(Math.random() * 1e9), shown: 0, st: JSON.parse(JSON.stringify(STANDINGS)) }; save(); draft();
}
const needTxt = T => T.needList.length ? T.needList.join(', ') : 'Best player available';
function fitsPanel(c, pr) {
  const ol = Core.outlook(c.year);
  const lo = Math.max(1, pr.rank - 12), hi = pr.rank + 12;
  const fits = [];
  for (let rd = 1; rd <= 7 && fits.length < 4; rd++) ol.order.forEach((ti, k) => { const n = (rd - 1) * 32 + k + 1; const T = ol.teams[ti]; if (n >= lo && n <= hi && T.needList.includes(c.pos) && fits.length < 4 && !fits.some(f => f.ti === ti)) fits.push({ ti, n }); });
  if (pr.rank > 224 || !fits.length) return '';
  return `<div class="panel"><div class="kick" style="margin-bottom:8px">Teams that need a ${c.pos} near your range</div>${fits.map(f => `<div class="lb40">${teamLogo(f.ti, 34)}<div class="who">${TEAMS[f.ti].city} ${TEAMS[f.ti].name}<small>Pick ${f.n} / ${ol.teams[f.ti].w}-${ol.teams[f.ti].l} / needs ${needTxt(ol.teams[f.ti])}</small></div></div>`).join('')}</div>`;
}
let D = null;
function draft() {
  const c = S.cur; const me = you(c);
  if (c.draft.st) Object.assign(STANDINGS, c.draft.st);
  if (!D || D.key !== c.id + ':' + c.draft.seed) D = Object.assign(Core.runDraft(c.year, me, c.draft.seed), { key: c.id + ':' + c.draft.seed });
  const myPick = D.picks.find(p => p.p.you);
  let tab = 'live';
  const render = () => {
    const shown = c.draft.shown; const done = shown >= D.picks.length;
    const next = D.picks[shown];
    const t = next ? TEAMS[next.team] : null;
    const head = done ? `<div class="clockbar" style="background:var(--ink)"><div class="tm">The ${c.year} Draft is complete</div></div>`
      : `<div class="clockbar" style="background:${t.c1}">${teamLogo(next.team, 54)}<div style="flex:1;min-width:0"><div class="kick">On the clock / Rd ${next.rd}, Pick ${next.pick}</div><div class="tm">${t.city} ${t.name}</div><div style="font-size:12px;margin-top:4px;opacity:.9">${D.outlook.teams[next.team].w}-${D.outlook.teams[next.team].l}${D.outlook.real ? ' pace' : ' projected'} / Needs: ${needTxt(D.outlook.teams[next.team])}</div></div><div class="no">${next.overall}</div></div>`;
    let body = '';
    if (tab === 'live') {
      const list = D.picks.slice(0, shown).reverse();
      body = `<div class="picks">${list.map(pkRow).join('') || '<div class="hint" style="padding:10px">No picks yet. The commissioner is at the podium.</div>'}</div>`;
    } else if (tab === 'order') {
      const ol = D.outlook;
      body = `<div class="panel hint" style="padding:10px">${ol.real ? `Real ${STANDINGS.season} standings${STANDINGS.live ? ' (live)' : ''} as of ${STANDINGS.asOf}. Record = where they're on pace to finish.` : `Projected ${c.year - 1} season. The further out the draft, the more teams change: some bad teams get good, some good teams fall off, old stars retire.`}</div>
        <div class="picks">${ol.order.map((ti, k) => { const T = ol.teams[ti]; return `<div class="pk" style="--tc:${TEAMS[ti].c1}"><div class="num">${k + 1}</div>${teamLogo(ti, 34)}<div class="who"><b>${TEAMS[ti].city} ${TEAMS[ti].name}</b><small>Needs: ${needTxt(T)}</small></div><div class="o">${T.w}-${T.l}</div></div>`; }).join('')}</div>`;
    } else {
      const left = D.pool.filter(p => !D.picks.slice(0, shown).some(x => x.p === p)).sort((a, b) => b.ovr - a.ovr).slice(0, 40);
      body = `<div class="picks">${left.map((p, i) => `<div class="pk ${p.you ? 'you' : ''}"><div class="num">${i + 1}</div>${schoolLogo(p.school, 30)}<div class="who"><b>${esc(p.name)}</b><small>${p.pos} / ${esc(p.school)}${p.gen ? ' <span class="need gen">GENERATIONAL</span>' : ''}</small></div><div class="o">${p.ovr}</div></div>`).join('')}</div>`;
    }
    const mineIn = myPick && shown > myPick.overall - 1;
    show(`${bar(c.year + ' NFL Draft', 'results')}
      ${head}
      <div class="tabs"><button data-t="live" class="${tab === 'live' ? 'on' : ''}">Picks</button><button data-t="avail" class="${tab === 'avail' ? 'on' : ''}">Available</button><button data-t="order" class="${tab === 'order' ? 'on' : ''}">Order</button></div>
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
  const pkRow = x => { const t = TEAMS[x.team]; return `<div class="pk ${x.p.you ? 'you' : ''}" style="--tc:${t.c1}"><div class="num">${x.overall}</div>${teamLogo(x.team, 34)}<div class="who"><b>${esc(x.p.name)}</b><small>${x.p.pos} / ${esc(x.p.school)}${x.p.gen ? ' <span class="need gen">GENERATIONAL</span>' : ''}${x.need ? ' <span class="need">NEED</span>' : ''}</small></div>${schoolLogo(x.p.school, 26)}<div class="o">${x.p.ovr}</div></div>`; };
  render();
}
function pickIsIn(pk, then) {
  const c = S.cur; const t = TEAMS[pk.team];
  const el = document.createElement('div'); el.className = 'reveal';
  el.innerHTML = `<div class="box"><div class="kick">Round ${pk.rd}, Pick ${pk.pick} (${ord(pk.overall)} overall)</div><div class="pickin" style="margin-top:8px">The pick<br><span>is in</span></div>
    <div id="rest" style="opacity:0;transition:opacity .5s"><div class="sub" style="margin-top:14px">With the ${ord(pk.overall)} pick in the ${c.year} NFL Draft, the</div>
    <div class="tmcard" style="background:${t.c1}">${teamLogo(pk.team, 72)}<div><div class="c">${t.city}</div><div class="n">${t.name}</div></div></div>
    <div class="sub">select</div><div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:6px">${schoolLogo(c.school, 40)}<div class="h" style="font-size:26px">${esc(c.name)}</div></div><div class="sub">${POS_NAME[c.pos]}, ${esc(c.school)} / #${esc(c.num)}</div>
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
function whyPanel(c, pk, me) {
  const pr = Core.projection(c.year, me); const T = D.outlook.teams[pk.team]; const d = pk.overall - pr.rank;
  const [tag, col, line] = d >= 15 ? ['Steal', 'var(--grn)', `Scouts had you at #${pr.rank} and you slid to #${pk.overall}. Somebody's getting a bargain.`]
    : d <= -15 ? ['Reach', 'var(--red)', `Scouts had you at #${pr.rank}, but the ${TEAMS[pk.team].name} loved you and went early at #${pk.overall}.`]
    : ['Right on value', 'var(--blue)', `Scouts had you at #${pr.rank}. You went #${pk.overall}, right where you were supposed to.`];
  return `<div class="panel"><div class="kick" style="margin-bottom:6px">Why they took you</div>
    <div class="stamp" style="background:${col};margin:0 0 8px">${tag}</div>
    <div class="meta" style="color:var(--ink)">${line} ${pk.need ? `${c.pos} was one of their biggest needs (${needTxt(T)}).` : `They weren't hunting a ${c.pos}, you were just the best player on their board.`} They were ${T.w}-${T.l}${D.outlook.real ? ' (on pace)' : ' (projected)'}.</div></div>`;
}
function summary() {
  const c = S.cur; record();
  const pk = D.picks.find(p => p.p.you); const t = TEAMS[pk ? pk.team : D.udfa]; const me = you(c);
  const sameTeam = D.picks.filter(p => p.team === (pk ? pk.team : D.udfa));
  show(`${bar('Draft Recap', 'draft')}
    <div class="panel"><div class="kick">${pk ? `Round ${pk.rd}, Pick ${pk.pick} / ${ord(pk.overall)} overall` : 'Undrafted free agent'}</div>
      <div class="nm" style="margin-top:6px">${esc(c.name)}</div><div class="meta">#${esc(c.num)} ${c.pos} / ${esc(c.school)} / ${me.ovr} OVR</div>
      <div class="tmcard" style="background:${t.c1};margin-bottom:0">${teamLogo(pk ? pk.team : D.udfa, 64)}<div><div class="c">${pk ? 'Drafted by' : 'Signs with'} ${t.city}</div><div class="n">${t.name}</div></div></div></div>
    ${pk ? whyPanel(c, pk, me) : ''}
    ${pk ? '' : `<div class="panel hint">Nobody called your name, but the ${t.name} picked up the phone right after the draft. Tons of NFL starters were undrafted. Train up and run it back.</div>`}
    <div class="panel"><div class="kick" style="margin-bottom:6px">${t.name} draft class</div><table class="stats">${sameTeam.map(p => `<tr ${p.p.you ? 'style="background:var(--yel)"' : ''}><td>R${p.rd}</td><td style="text-transform:none;font-size:15px;font-weight:700">${esc(p.p.name)}</td><td class="r">${p.p.pos}</td><td class="g">${p.p.ovr}</td></tr>`).join('')}</table></div>
    <button class="btn" id="again">Redraft (new luck)</button>
    <button class="btn alt" id="redo">Redo Drills</button>
    <button class="btn alt" data-go="home">Home</button>`, () => {
    document.getElementById('again').onclick = () => { c.draft = { seed: Math.floor(Math.random() * 1e9), shown: 0, st: c.draft.st }; save(); draft(); };
    document.getElementById('redo').onclick = () => { c.done = false; delete c.draft; save(); hub(); };
  });
}
function historyScreen() {
  show(`${bar('Draft History', 'home')}
    ${S.hist.map(h => `<div class="hist">${teamLogo(Math.max(0, TEAMS.findIndex(t => t.abbr === h.team)), 42)}<div class="o">${h.ovr}</div><div class="t"><b>${esc(h.name)} / ${h.pos}</b><small>${h.year}: ${h.rd ? `Round ${h.rd}, #${h.overall} to ${h.team}` : 'Undrafted, signed with ' + h.team} / ${esc(h.school)}</small></div></div>`).join('')}
    <button class="btn alt" id="clr">Clear History</button>`, () => {
    document.getElementById('clr').onclick = () => { if (confirm('Clear all draft history?')) { S.hist = []; save(); home(); } };
  });
}
home();

// ---- keep home-screen apps up to date ----
// sw.js fetches network-first, and on every open / return to the app we ask the server for the newest version.
// If it's newer than this copy, clear old caches and reload with a fresh URL (skips the 10-minute GitHub cache).
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
async function checkUpdate() {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const v = (await r.json()).v;
    if (!v || v === VER || sessionStorage.getItem('cd_upd') === v) return;
    sessionStorage.setItem('cd_upd', v);
    const t = document.createElement('div'); t.className = 'upd'; t.textContent = 'Updating to v' + v + '...'; document.body.appendChild(t);
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.update().catch(() => {});
    setTimeout(() => location.replace(location.pathname + '?v=' + v), 500);
  } catch (e) {}
}
checkUpdate();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });

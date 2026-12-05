/* The Season: calories, lifting guide, cup ties, press conferences, rival, play-offs, measurements,
   calendar sync, the boardroom and medical room, and the bridge to the 3D ground. */
'use strict';

/* ---------- keeping older saves working ---------- */
function migrate(){
  const g = G(); if (!g || g.cleared) return;
  g.cup = g.cup || []; g.press = g.press || []; g.seen = g.seen || {}; g.measures = g.measures || [];
  if (g.rival === undefined) g.rival = null;
}

/* ---------- calories: an estimate that adapts to your weight trend and food log ---------- */
function calorieTarget(iso){
  iso = iso || todayISO();
  const key = iso + '|' + (D() && D().fetchedAt) + '|' + (started() ? SEASON().focus : '');
  if (calorieTarget.c && calorieTarget.c.k === key) return calorieTarget.c.v;
  const rows = D() ? D().daily.filter(r => r.date < iso && r.date >= addDays(iso, -21)) : [];
  const kc = rows.filter(r => num(r.calories) >= 800), tr = rows.filter(r => num(r.trend) !== null);
  const w = tr.length ? num(tr[tr.length - 1].trend) : (G() && G().profile ? G().profile.startWeight : 90);
  let maint = w * 29, adaptive = false;
  if (kc.length >= 10 && tr.length >= 10) {
    const span = daysBetween(tr[0].date, tr[tr.length - 1].date);
    if (span >= 10) { const avg = kc.reduce((a, r) => a + num(r.calories), 0) / kc.length; maint = avg + (num(tr[0].trend) - num(tr[tr.length - 1].trend)) * 7700 / span; adaptive = true; }
  }
  maint = clamp(maint, 1800, 4500);
  const focus = started() ? SEASON().focus : 'composition';
  const adj = {composition: -.2, muscle: .05, physique: -.1, strength: 0, cardio: -.1, health: -.1}[focus];
  let target = adj < 0 ? Math.max(maint * (1 + adj), maint - 750) : maint * (1 + adj);
  target = Math.round(Math.max(target, 1700, w * 18) / 10) * 10;
  const v = {target, maint: Math.round(maint / 10) * 10, adaptive, days: kc.length};
  calorieTarget.c = {k: key, v};
  return v;
}

/* ---------- lifting guide: what to lift, from last time ---------- */
function lastSets(exercise, before){
  let best = null;
  Object.entries(G().sessions).forEach(([d, s]) => {
    if (d < before && s.sets && s.sets[exercise]) { const done = s.sets[exercise].filter(r => num(r.reps) !== null); if (done.length && (!best || d > best.date)) best = {date: d, sets: done}; }
  });
  if (!best && D()) { const ls = D().lifts.filter(l => l.exercise === exercise && l.date < before && num(l.reps) !== null); if (ls.length) { const d = ls.map(l => l.date).sort().pop(); best = {date: d, sets: ls.filter(l => l.date === d)}; } }
  return best;
}
function guideFor(e, iso){
  const last = lastSets(e.name, iso);
  const form = progressMode() === 'form';
  if (e.bw && (!last || !last.sets.some(r => num(r.weight)))) {
    if (!last) return {text: 'First time: clean reps up to the top of the range, and log them. Stop a set when the form slips.', weight: ''};
    const m0 = /(\d+)\s*×\s*(\d+)(?:–(\d+))?/.exec(e.rx), top0 = m0 ? Number(m0[3] || m0[2]) : 12;
    const all = last.sets.every(r => num(r.reps) >= top0);
    return {text: 'Last time ' + last.sets.map(r => r.reps).join(', ') + '. ' + (all ? 'Guide: slow the lowering to three seconds, or add a little weight.' : 'Guide: aim for ' + top0 + 's with clean form.'), weight: ''};
  }
  if (!last) return {text: 'First time: choose a weight you can move for the top of the range with clean form, and log it.', weight: ''};
  const m = /(\d+)\s*×\s*(\d+)(?:–(\d+))?/.exec(e.rx), top = m ? Number(m[3] || m[2]) : 12;
  const w = num(last.sets[0].weight), allTop = last.sets.every(r => num(r.reps) >= top);
  const reps = last.sets.map(r => r.reps).join(', ');
  const kg = /(\d+(?:\.\d+)?)/.exec(e.step || ''), stepKg = kg ? Number(kg[1]) : null;
  const lastTxt = 'Last time ' + (w ? w + ' kg × ' : '') + reps + '.';
  if (allTop && w) {
    const next = stepKg ? Math.round((w + stepKg) * 10) / 10 : w;
    return {text: lastTxt + ' Guide: ' + (stepKg ? next + ' kg' : 'the next plate up') + '.' + (form ? ' Only go up if every rep was clean; form comes first this season.' : ''), weight: next};
  }
  return {text: lastTxt + ' Guide: stay at ' + (w ? w + ' kg' : 'that weight') + ' and aim for ' + top + 's.' + (form ? ' Smooth reps beat heavy ones.' : ''), weight: w || ''};
}

/* ---------- cup ties: one optional week-long challenge roughly every month ---------- */
const CUP_ROUNDS = ['Quarter-final', 'Semi-final', 'Final'], CUP_WEEKS = [2, 6, 10];
const CHALLENGES = {
  steps: {text: n => '12,500 steps on ' + n + ' of 7 days', test: d => num((dayRow(d) || {}).steps) >= 12500},
  protein: {text: n => 'Protein target on ' + n + ' of 7 days', test: d => basics(d).protein},
  sleep: {text: n => 'In bed by ' + bedBy() + ' on ' + n + ' of 7 nights', test: d => (dayRow(d) || {}).bed === true},
  cook: {text: n => 'Dinner cooked at home on ' + n + ' of 7 days', test: d => (dayRow(d) || {}).cooked === true},
  walk: {text: n => 'An evening walk or extra session on ' + n + ' of 7 days', test: d => (dayRow(d) || {}).walk === true},
  basics: {text: n => 'All four daily basics on ' + n + ' of 7 days', test: d => basics(d).n === 4}
};
const cupText = t => CHALLENGES[t.challenge] ? CHALLENGES[t.challenge].text(t.target) : '';
function cupTies(n){ return G().cup.filter(t => t.season === (n || SEASON().n)); }
function cupCount(t){ let c = 0; for (let i = 0; i < 7; i++) { const d = addDays(t.week, i); if (d <= todayISO() && CHALLENGES[t.challenge].test(d)) c++; } return c; }
// the draw for the week starting the Monday after this Sunday, if one is due
function cupDraw(sunday){
  const s = SEASON(); if (s.status !== 'live') return null;
  const monday = addDays(sunday, 1), wk = Math.floor(daysBetween(weekStart(s.start), monday) / 7);
  const ties = cupTies(); const i = ties.length;
  if (i >= CUP_ROUNDS.length || CUP_WEEKS[i] !== wk) return null;
  if (ties.some(t => t.status === 'lost' || t.status === 'declined')) return null;
  const r = E.rng(G().gid + ':cup:' + s.n + ':' + i);
  const inLeague = s.teams.map(t => t.id);
  const pool = CLUBS.filter(c => inLeague.indexOf(c.id) < 0 && c.id !== G().profile.club);
  const opp = pool[Math.floor(r() * pool.length)];
  const keys = Object.keys(CHALLENGES).filter(k => !ties.some(t => t.challenge === k));
  const challenge = keys[Math.floor(r() * keys.length)];
  const diff = s.tier - opp.tier; // positive: opponent from a higher division
  const target = clamp([5, 6, 6][i] + (diff > 0 ? 1 : diff < -1 ? -1 : 0), 4, 7);
  return {season: s.n, round: CUP_ROUNDS[i], week: monday, opp: opp.id, home: r() < .5, challenge, target, status: 'drawn', drawn: todayISO()};
}
function cupSettle(sunday){
  const t = G().cup.find(x => x.status === 'accepted' && addDays(x.week, 6) <= sunday);
  if (!t) return null;
  const c = cupCount(t), won = c >= t.target;
  t.count = c; t.status = won ? 'won' : 'lost'; t.decided = todayISO();
  t.score = won ? (2 + c - t.target) + '–' + (c === t.target ? 1 : 0) : Math.max(0, c - t.target + 2) + '–' + Math.min(4, 2 + Math.max(0, t.target - c - 2));
  return t;
}
function cupActive(){ const t = todayISO(); return started() ? G().cup.find(x => x.status === 'accepted' && x.week <= t && addDays(x.week, 6) >= t) : null; }

/* ---------- press conferences after the big results ---------- */
function pressFor(m){
  const r = m.result; if (!r || r.auto) return null;
  const s = SEASON(), opp = teamClub(s, m.opp).short;
  const recent = allMatches().slice(-3);
  if (typeof m.k !== 'number') return r.won ? {q: 'Through at ' + (m.k === 'F' ? 'Wembley' : 'the semi-final stage') + '. How does it feel?', a: [
      {t: 'Proud of the work. Every early night and every logged meal got us here.', h: 'Manager hails the hidden work', d: 1},
      {t: 'We expected this. Now we finish the job.', h: '"We expected this"', d: 1},
      {t: 'Enjoy tonight, then back to basics tomorrow.', h: 'Feet on the ground', d: 0}]} : null;
  if (r.derby) return r.outcome === 'W' ? {q: 'A derby win over ' + opp + '. What does that mean to the fans?', a: [
      {t: 'Everything. But it counts for three points, same as any other.', h: 'Derby delight, measured words', d: 1},
      {t: 'This city is ours. Tell them we will do it again.', h: '"This city is ours"', d: 1},
      {t: 'I am just pleased the preparation paid off.', h: 'Preparation the key in derby win', d: 0}]}
    : {q: 'Beaten by ' + opp + ' in the derby. How do you respond?', a: [
      {t: 'I let the fans down. I will fix the basics this week.', h: 'Manager takes the blame', d: 1},
      {t: 'Derbies are lotteries. I am not worried.', h: '"Not worried" after derby defeat', d: -1},
      {t: 'We go again on the next matchday.', h: 'Manager wants a response', d: 0}]};
  if (r.us - r.them >= 3) return {q: r.us + '–' + r.them + '. What made the difference today?', a: [
      {t: 'The unglamorous stuff: sleep, protein, steps.', h: 'Manager credits the hidden work', d: 1},
      {t: 'We were simply too good for them.', h: '"Too good for them"', d: 0},
      {t: 'One game. The next one starts tomorrow.', h: 'Feet firmly on the ground', d: 1}]};
  if (r.them - r.us >= 3) return {q: 'A heavy defeat. What went wrong?', a: [
      {t: 'I did not prepare properly. That is on me.', h: 'Honest manager owns the defeat', d: 1},
      {t: 'One bad day does not define a season.', h: '"One bad day"', d: 0},
      {t: 'Ask me after a proper night\'s sleep.', h: 'Short answers after heavy loss', d: -1}]};
  if (recent.length === 3 && recent.every(x => x.result.outcome === 'L')) return {q: 'That is three defeats in a row. Is the pressure getting to you?', a: [
      {t: 'No. The process is right; I need to follow it.', h: 'Manager backs the process', d: 1},
      {t: 'The board know what I am building.', h: 'Manager points to the long game', d: 0},
      {t: 'Maybe. Something has to change this week.', h: 'Change promised', d: 1}]};
  if (r.outcome === 'W' && r.posAfter === 1 && allMatches().length >= 5) return {q: 'Top of the league. Can you stay there?', a: [
      {t: 'Only if we keep doing the boring things well.', h: 'Leaders stay grounded', d: 1},
      {t: 'Yes. Nobody can live with us.', h: '"Nobody can live with us"', d: 0},
      {t: 'Ask me in May.', h: 'Manager plays it down', d: 0}]};
  if (allMatches().filter(x => x.result.outcome === 'W').length === 1 && r.outcome === 'W') return {q: 'Your first win as manager. How does it feel?', a: [
      {t: 'Like the start of something. The work is paying off.', h: 'First win, first step', d: 1},
      {t: 'About time.', h: '"About time"', d: 0},
      {t: 'Good, but I want plenty more.', h: 'Manager hungry for more', d: 1}]};
  return null;
}
function answerPress(k, i){
  const m = findMatch(k), p = pressFor(m); if (!p) return;
  const a = p.a[i];
  m.result.press = {q: p.q, a: a.t, h: a.h};
  G().press.push({date: todayISO(), q: p.q, a: a.t, h: a.h, d: a.d});
  G().confidence = clamp((G().confidence == null ? 70 : G().confidence) + a.d, 0, 100);
  saveGame();
  const box = $('#press'); if (box) box.innerHTML = pressDone(m.result.press, a.d);
}
const pressDone = (p, d) => '<p class="kicker">In tomorrow\'s papers</p><p class="headline">' + esc(p.h) + '</p><p class="small muted">"' + esc(p.a) + '"' + (d ? ' Board confidence ' + (d > 0 ? 'up ' : 'down ') + Math.abs(d) + '.' : '') + '</p>';
function pressHtml(m){
  if (m.result.press) return '<div class="press" id="press">' + pressDone(m.result.press, 0) + '</div>';
  const p = pressFor(m); if (!p) return '';
  return '<div class="press" id="press"><p class="kicker">Press conference</p><p class="q">"' + esc(p.q) + '"</p>' + p.a.map((a, i) => '<button class="btn ghost wide ans" data-press="' + m.k + '" data-ans="' + i + '">' + esc(a.t) + '</button>').join('') + '</div>';
}

/* ---------- rival ---------- */
function openRival(){
  openSheet('rival', 'Your rival');
  const mine = G().profile.club;
  sheetBody('<h3 id="sheet-title">Choose your rival</h3><p class="muted">Whoever you pick follows you into every division. Derbies count double with the board.</p><label class="oblab" for="rv-club">Rival</label><select class="obin" id="rv-club"><option value="">Choose a club</option>' +
    TIERS.map((tn, ti) => '<optgroup label="' + tn + '">' + CLUBS.filter(x => x.tier === ti && x.id !== mine).slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => '<option value="' + x.id + '">' + esc(x.name) + '</option>').join('') + '</optgroup>').join('') + '</select><div class="row-btns"><button class="btn wide" data-rivalsave>Confirm rival</button></div>');
}
function saveRival(){
  const id = ($('#rv-club') || {}).value; if (!club(id)) return toast('Choose a club.');
  G().rival = id;
  if (SEASON().status === 'live') E.swapRival(SEASON(), id, CLUBS);
  saveGame(); closeSheet(); toast(club(id).short + ' are your rival. Derby days are circled.');
}

/* ---------- play-off bookings ---------- */
function openPoBook(){
  const s = SEASON(), m = poMatches(s).find(x => !x.result && !x.date); if (!m) return;
  const last = poMatches(s).filter(x => x.date).map(x => x.date).sort().pop();
  const after = d => d && d >= todayISO() ? addDays(d, 1) : todayISO();
  const from = last ? addDays(last, 1) : after(s.leagueEnd), to = addDays(offEnd(s), -1) > from ? addDays(offEnd(s), -1) : addDays(from, 3);
  state.pb = {k: m.k, pick: null, from, to};
  openSheet('pobook', matchName(m));
  renderPoBook();
}
function renderPoBook(){
  const s = SEASON(), m = findMatch(state.pb.k), b = state.pb;
  let chips = '<div class="daychips wrap">';
  for (let d = b.from; d <= b.to; d = addDays(d, 1)) chips += '<button type="button" data-pbday="' + d + '" aria-pressed="' + (b.pick === d) + '"><span>' + DOW[dowOf(d)] + '</span><b>' + dateOf(d).getDate() + '</b></button>';
  sheetBody('<p class="kicker">' + (m.k === 'F' ? 'Wembley' : 'The play-offs') + '</p><h3 id="sheet-title">' + esc(matchName(m)) + '</h3><p class="muted">' + esc(fixtureTitle(s, m)) + (m.neutral ? ' at Wembley' : '') + '. One match, winner takes all: a draw goes to penalties. Pick the gym day.</p>' + chips + '</div><div class="row-btns"><button class="btn wide" data-pbsave>Book it</button></div>');
}
function savePoBook(){
  const b = state.pb; if (!b.pick) return toast('Pick a day.');
  findMatch(b.k).date = b.pick; saveGame(); syncCalendar(b.pick, b.pick); closeSheet(); toast('Booked for ' + fmtDay(b.pick) + '.');
}

/* ---------- calendar: matchdays go into Google Calendar as plain workouts ---------- */
function syncCalendar(from, to){
  if (!state.cfg.url || !started()) return;
  const events = allMatchesOf(SEASON()).filter(m => m.date && m.date >= from && m.date <= to && !m.result)
    .map(m => ({date: m.date, title: 'Workout ' + m.workout, start: [0, 6].indexOf(dowOf(m.date)) >= 0 ? '08:00' : '07:00', minutes: 50}));
  api('POST', {action: 'calendar', from, to, events}).then(d => { setData(d); state.calendar = 'ok'; })
    .catch(e => { state.calendar = e.fatal && /Unknown action/i.test(e.message) ? 'script' : 'pending'; });
}

/* ---------- measurements and charts ---------- */
const MEASURES = [['waist', 'Waist', 'Halfway between your bottom rib and the top of your hip bone.'], ['chest', 'Chest', 'Across the nipples, arms relaxed, after breathing out.'], ['biceps', 'Biceps', 'Flexed, around the biggest part of your right arm.'], ['quads', 'Quads', 'Right thigh, halfway between hip and knee, standing relaxed.']];
function addMeasures(entry){
  const e = Object.assign({date: todayISO()}, entry), g = G();
  const i = g.measures.findIndex(x => x.date === e.date);
  if (i >= 0) g.measures[i] = Object.assign(g.measures[i], e); else g.measures.push(e);
  g.measures.sort((a, b) => a.date < b.date ? -1 : 1);
}
function measureRows(key){ return G().measures.filter(x => num(x[key]) !== null && x[key] !== '').map(x => ({date: x.date, v: num(x[key])})); }
function lineChart(points, opts){
  opts = opts || {};
  if (points.length < 2) return '<p class="small muted">' + (points.length ? 'One reading so far. The chart appears after the next.' : 'No readings yet.') + '</p>';
  const W = 340, H = 120, P = 6;
  const xs = points.map(p => dateOf(p.date).getTime()), vs = points.map(p => p.v).concat(opts.goal != null ? [opts.goal] : []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), v0 = Math.min(...vs), v1 = Math.max(...vs), sp = (v1 - v0) || 1;
  const X = t => P + (t - x0) / ((x1 - x0) || 1) * (W - 2 * P), Y = v => P + (1 - (v - v0) / sp) * (H - 2 * P);
  const seasons = started() ? G().seasons.map(s => s.start).filter(d => dateOf(d).getTime() > x0 && dateOf(d).getTime() < x1) : [];
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opts.label || 'Chart') + '">' +
    seasons.map(d => '<line x1="' + X(dateOf(d).getTime()) + '" x2="' + X(dateOf(d).getTime()) + '" y1="0" y2="' + H + '" class="sline"/>').join('') +
    (opts.goal != null ? '<line x1="0" x2="' + W + '" y1="' + Y(opts.goal) + '" y2="' + Y(opts.goal) + '" class="gline"/>' : '') +
    '<polyline points="' + points.map(p => X(dateOf(p.date).getTime()).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ') + '" fill="none" stroke="#FFB547" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' +
    points.map(p => '<circle cx="' + X(dateOf(p.date).getTime()).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="2.6" fill="#FFB547"/>').join('') + '</svg>' +
    '<div class="chart-axis"><span>' + fmtDay(points[0].date) + '</span><span>' + fmtDay(points[points.length - 1].date) + '</span></div>';
}
function renderMedical(){
  const p = G().profile, t = todayISO();
  const trend = D() ? D().daily.filter(r => r.date <= t && r.date >= p.start && num(r.trend) !== null).map(r => ({date: r.date, v: num(r.trend)})) : [];
  const wNow = trend.length ? trend[trend.length - 1].v : p.startWeight;
  let html = '<button class="link small back" data-view="home">‹ The ground</button><p class="kicker" style="margin-top:14px">Medical room</p><h2 style="margin-top:4px">The body</h2>' +
    '<p class="muted small">The weight trend smooths out daily swings. This season is about form and consistency, so treat weight as a guide, not the goal.</p>' +
    '<div class="mcard"><div class="mhead"><b>Weight trend</b><span>' + fmt1(wNow) + ' kg <small>' + signed1(wNow - p.startWeight) + ' since you started</small></span></div>' + lineChart(trend, {goal: p.goalWeight, label: 'Weight trend'}) + '</div>';
  MEASURES.forEach(([k, label, how]) => {
    const rows = measureRows(k), last = rows[rows.length - 1], first = rows[0];
    html += '<div class="mcard"><div class="mhead"><b>' + label + '</b><span>' + (last ? last.v + ' in' + (first && last !== first ? ' <small>' + signed1(last.v - first.v) + ' since ' + fmtDay(first.date) + '</small>' : '') : '<small>Not measured yet</small>') + '</span></div>' + lineChart(rows, {label}) + '</div>';
  });
  html += '<h2>Take measurements</h2><form id="measform" class="meas" autocomplete="off">' + MEASURES.map(([k, label, how]) => '<div class="field"><label for="m-' + k + '">' + label + '<span class="hint">' + how + '</span></label><input id="m-' + k + '" name="' + k + '" inputmode="decimal" placeholder="in"></div>').join('') +
    '<div class="savebar"><button class="btn wide" type="submit">Save measurements</button></div></form><p class="small muted">Every two weeks is plenty: same time of day, same tape, relaxed.</p>';
  $('#v-medical').innerHTML = html;
}
function saveMeasures(form){
  const f = new FormData(form), e = {};
  for (const [k] of MEASURES) { const v = String(f.get(k) || '').trim().replace(',', '.'); if (v === '') continue; const n = Number(v); if (!(n >= 6 && n <= 80)) return toast(k[0].toUpperCase() + k.slice(1) + ' looks wrong. Inches, please.'); e[k] = n; }
  if (!Object.keys(e).length) return toast('Add at least one measurement.');
  addMeasures(e); saveGame(); toast('Measurements saved.'); renderMedical();
}

/* ---------- the boardroom ---------- */
function expectations(s){
  const me = E.table(s).find(x => x.i === 0), t3 = E.table(s)[2], out = [];
  if (s.status === 'live') {
    const played = s.matches.some(m => m.result);
    if (played) out.push(me.pos <= 3 ? 'Stay in the top three. You are ' + ord(me.pos) + '.' : 'Close the gap to third: ' + plural(Math.max(0, t3.pts - me.pts), 'point') + ' behind ' + club(t3.id).short + '.');
    else out.push('Promotion: finish in the top three.');
    out.push('Hit the four daily basics on at least three days in four.');
    const derby = G().rival ? allMatchesOf(s).find(m => !m.result && isDerby(s, m)) : null;
    if (derby) out.push('Beat ' + teamClub(s, derby.opp).short + (derby.date ? ' on ' + fmtDay(derby.date) : '') + '. Derbies count double.');
    else if (!G().rival) out.push('Name a rival: the board want a derby to circle.');
  } else if (s.status === 'playoffs') out.push('Win the play-offs. One match at a time.');
  else out.push('Rest well and plan next season.');
  const ct = cupActive(); if (ct) out.push('Cup ' + ct.round.toLowerCase() + ': ' + cupText(ct) + '. ' + cupCount(ct) + ' so far.');
  return out;
}
function renderBoardroom(){
  const g = G(), s = SEASON(), c = g.confidence == null ? 70 : g.confidence, last = g.board[g.board.length - 1], due = boardDue();
  const thisSun = addDays(weekStart(todayISO()), 6), nextSun = boardDone(thisSun) ? addDays(thisSun, 7) : thisSun;
  let html = '<button class="link small back" data-view="home">‹ The ground</button><p class="kicker" style="margin-top:14px">The boardroom</p><h2 style="margin-top:4px">' + esc(E.verdict(c)) + '</h2>' +
    '<div class="meter big"><div class="meter-bar"><i style="width:' + c + '%"></i></div><div class="meter-row"><b>' + c + '</b><span>Board confidence</span></div></div>' +
    (due ? '<div class="row-btns"><button class="btn wide" data-board="' + due.mode + '">' + (due.mode === 'full' ? 'Start the board meeting' : due.mode === 'po' ? 'Book the play-off' : 'Book matchdays') + '</button></div>' : '<p class="small muted">Next meeting: ' + fmtDay(nextSun) + '.</p>') +
    '<h2>What the board expect</h2><ul class="expect">' + expectations(s).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  if (last && last.message) html += '<div class="chair"><p class="kicker">Last word from the chairman, ' + fmtDay(last.date) + '</p>' + last.message.map(x => '<p>' + esc(x) + '</p>').join('') + '</div>';
  const ties = g.cup.filter(t => t.season === s.n);
  html += '<h2>The cup</h2>' + (ties.length ? ties.map(t => '<div class="cuprow"><span>' + badge(t.opp, 20) + '</span><div><b>' + esc(t.round) + ' v ' + esc(club(t.opp).short) + '</b><span class="muted small">' + esc(cupText(t)) + '</span></div><span class="cs">' + ({won: 'Won ' + t.score, lost: 'Out ' + t.score, declined: 'Rested', accepted: 'This week', drawn: 'Drawn'})[t.status] + '</span></div>').join('') : '<p class="muted small">Cup ties are drawn at the Sunday meeting before weeks 3, 7 and 11 of the season. Each is an optional week-long challenge.</p>');
  html += '<h2>Minutes</h2>' + (g.board.length ? '<div class="minutes">' + g.board.slice().reverse().map((b, i) => '<button class="mrow" data-minutes="' + (g.board.length - 1 - i) + '"><span><b>' + fmtDay(b.date) + '</b><span class="muted small">' + (b.rating ? 'Your rating ' + b.rating + ' of 5' : 'Matchdays booked') + (b.record ? ', week ' + b.record.join('-') : '') + '</span></span><span class="conf">' + b.confidence + '</span></button>').join('') + '</div>' : '<p class="muted">Minutes from each Sunday meeting are filed here.</p>');
  if (g.press.length) html += '<h2>Press room</h2>' + g.press.slice().reverse().slice(0, 12).map(p => '<div class="presrow"><b>' + esc(p.h) + '</b><span class="muted small">' + fmtDay(p.date) + ': "' + esc(p.a) + '"</span></div>').join('');
  $('#v-boardroom').innerHTML = html;
}

/* ---------- the 3D ground ---------- */
const GROUNDS = {bou: 'Dean Court'};
const groundName = () => GROUNDS[G().profile.club] || myClub().short + ' stadium';
function clubInfo(c, extra){ return Object.assign({c1: c.c1, c2: c.c2, code: c.code, short: c.short}, extra || {}); }
function updateCampus(){
  if (!window.Scene3D || !Scene3D.ok || !started()) { document.body.classList.toggle('flat', !(window.Scene3D && Scene3D.ok)); return; }
  document.body.classList.remove('flat');
  const s = SEASON(), t = todayISO(), m = matchOn(t), me = E.table(s).find(x => x.i === 0), played = s.matches.some(x => x.result);
  Scene3D.setClub(clubInfo(myClub(), {ground: groundName()}));
  const nm = nextOpen(), live = m && !m.result;
  Scene3D.setMatchday(!!live, live ? [teamClub(s, m.home ? 0 : m.opp).code + ' v ' + teamClub(s, m.home ? m.opp : 0).code, 'MATCHDAY'] : [myClub().code, played ? ord(me.pos).toUpperCase() + ' · ' + me.pts + ' PTS' : divName(s).toUpperCase()]);
  const b = basics(t), ft = foodTotals(t), due = boardDue(), conf = G().confidence == null ? 70 : G().confidence;
  const lastM = G().measures.filter(x => x.waist || x.chest || x.biceps || x.quads).slice(-1)[0];
  const stadiumSub = live ? 'Matchday today v ' + esc(teamClub(s, m.opp).short) : nm ? (nm.date ? DOW[dowOf(nm.date)] + ' ' + dateOf(nm.date).getDate() + ' v ' : 'Next: v ') + esc(teamClub(s, nm.opp).short) + (played ? ' · ' + ord(me.pos) : '') : (s.status === 'ended' ? 'Off-season' : '');
  Scene3D.setLabels([
    {id: 'stadium', title: esc(groundName()), sub: stadiumSub, alert: !!live, big: true},
    {id: 'boardroom', title: 'Boardroom', sub: due && due.mode === 'full' ? 'Meeting today' : 'Confidence ' + conf, alert: !!(due && due.mode === 'full')},
    {id: 'training', title: 'Training ground', sub: b.n + ' of 4 basics today'},
    {id: 'canteen', title: 'Canteen', sub: g0(ft.protein) + ' / ' + proteinTarget() + ' g protein'},
    {id: 'medical', title: 'Medical room', sub: lastM ? 'Last measured ' + fmtDay(lastM.date) : 'Take measurements'},
    {id: 'club', title: 'Club offices', sub: 'Trophies ' + trophies().filter(x => x.won).length + ' of ' + trophies().length}
  ]);
}
function campusTap(id){
  const t = todayISO(), m = matchOn(t);
  if (id === 'stadium') { if (m && !m.result) { state.logDate = t; return show('today'); } state.leagueTab = 'fixtures'; return show('league'); }
  if (id === 'boardroom') return show('boardroom');
  if (id === 'training') { state.logDate = t; return show('today'); }
  if (id === 'canteen') { state.logDate = t; show('today'); const f = document.getElementById('food'); if (f) setTimeout(() => f.scrollIntoView({behavior: 'smooth', block: 'start'}), 60); return; }
  if (id === 'medical') return show('medical');
  if (id === 'club') return show('club');
}
function sceneMatch(m){
  const s = SEASON(), r = m.result, me = myClub(), opp = teamClub(s, m.opp);
  const home = m.home ? clubInfo(me) : clubInfo(opp), away = m.home ? clubInfo(opp) : clubInfo(me);
  const d = r.details || {};
  const events = r.events.map(e => ({min: e.min, side: (e.side === 'us') === m.home ? 'home' : 'away', label: PART[e.key] ? PART[e.key][e.side === 'us' ? 'us' : 'them'] : 'Goal', why: e.key === 'luck' ? '' : (d[e.key] || '')}));
  return {home, away, events, hs: m.home ? r.us : r.them, as: m.home ? r.them : r.us, outcome: r.pens ? (r.won ? 'W' : 'L') : r.outcome, userHome: m.home, label: (m.neutral ? 'Wembley, ' : '') + matchName(m) + (r.derby ? ', derby day' : '')};
}
function initScene(){
  if (!window.Scene3D || state.sceneInit) return;
  state.sceneInit = true;
  const ok = Scene3D.init($('#campus'));
  if (!ok) { document.body.classList.add('flat'); return; }
  Scene3D.onTap(campusTap);
  if (started()) updateCampus();
}

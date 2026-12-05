/* The Season: state, sync with the sheet, and the bridge between daily logs and the game. */
'use strict';
const E = window.Engine;

/* ---------- storage and state ---------- */
const LS = {
  get(k, d){ try{ const v = localStorage.getItem('season.'+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('season.'+k, JSON.stringify(v)); }catch(e){} }
};
const state = {
  cfg: LS.get('cfg', {url:'', token:'', name:''}),
  data: LS.get('data', null),
  queue: LS.get('queue', []),
  game: LS.get('game', null),
  backup: LS.get('backup', ''),
  demo: LS.get('demo', null),
  view: 'home', logDate: null, leagueTab: 'table',
  syncing: false, lastError: '',
  sess: null, food: null, ob: null, bm: null, draft: null, sheet: null
};

/* ---------- small helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2,'0');
const isoOf = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const todayISO = () => isoOf(new Date());
const dateOf = iso => { const [y,m,d] = iso.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (iso, n) => { const d = dateOf(iso); d.setDate(d.getDate()+n); return isoOf(d); };
const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
const dowOf = iso => dateOf(iso).getDay();
const weekStart = iso => addDays(iso, -((dowOf(iso)+6)%7));
const weekEnd = iso => addDays(weekStart(iso), 6);
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DAYNAME = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const fmtDay = iso => { const d = dateOf(iso); return DOW[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]; };
const fmtLong = iso => { const d = dateOf(iso); return d.getDate()+' '+MONTH[d.getMonth()]; };
const num = v => (v === '' || v === null || v === undefined || isNaN(Number(v))) ? null : Number(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt1 = v => (Math.round(v*10)/10).toFixed(1);
const signed1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt1(Math.abs(v));
const g0 = v => Math.round(v);
const fmtG = v => (Math.round(v*10)/10).toString();
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const ord = n => n + (n%100 >= 11 && n%100 <= 13 ? 'th' : ({1:'st',2:'nd',3:'rd'}[n%10] || 'th'));
const tickSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="#081521" stroke-width="2.4"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
const ballSvg = '<svg class="ball" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#EEF0EA"/><path d="M10 5.6l3.3 2.4-1.3 3.9H8l-1.3-3.9z" fill="#081521"/><path d="M10 5.6V1.8M13.3 8l3.4-1.4M12 11.9l2.3 3.3M8 11.9l-2.3 3.3M6.7 8L3.3 6.6" stroke="#081521" stroke-width="1.1"/></svg>';
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2800); }

/* ---------- sheet data ---------- */
const D = () => state.data;
const S = () => (D() && D().settings) || {};
function dayRow(iso){ return D() ? D().daily.find(r => r.date === iso) : null; }
function foodEntries(iso){ return D() ? (D().foodLog || []).filter(e => e.date === iso) : []; }
function foodTotals(iso){ const es = foodEntries(iso); return {n: es.length, protein: es.reduce((a,e) => a + (num(e.protein)||0), 0), kcal: es.reduce((a,e) => a + (num(e.kcal)||0), 0)}; }
const proteinTarget = () => num(S().proteinTarget) || (G() && G().profile ? Math.round(G().profile.goalWeight*1.6/5)*5 : 135);
const stepTarget = () => num(S().stepTarget) || 6000;
const bedBy = () => S().bedBy || '23:00';

/* the four daily basics: movement, protein, sleep, check-in */
function basics(iso){
  const r = dayRow(iso) || {}, ft = foodTotals(iso), st = num(r.steps);
  const move = r.walk === true || (st !== null && st >= stepTarget());
  const protein = r.protein === true || (ft.n > 0 && ft.protein >= proteinTarget());
  const bed = r.bed === true;
  const check = num(r.mood) !== null && num(r.energy) !== null;
  return {move, protein, bed, check, n: [move, protein, bed, check].filter(Boolean).length};
}
function loggedDay(iso){
  const r = dayRow(iso) || {};
  return num(r.weight) !== null || num(r.steps) !== null || num(r.mood) !== null || r.walk === true || r.protein === true || r.bed === true || r.cooked === true || foodTotals(iso).n > 0 || !!(G() && G().sessions[iso] && G().sessions[iso].status);
}

/* ---------- the game ---------- */
const G = () => state.game;
const started = () => !!(G() && !G().cleared && G().profile && G().seasons && G().seasons.length);
const SEASON = () => G().seasons[G().seasons.length - 1];
const myClub = () => club(G().profile.club);
const teamClub = (s, i) => club(s.teams[i].id);
const divName = s => TIERS[s.tier];

function newGame(profile){
  const prev = G();
  state.game = {v: 1, gid: Math.random().toString(36).slice(2, 10), rev: (prev && prev.rev || 0) + 1, updatedAt: '', profile, seasons: [], board: [], measures: [], sessions: {}, confidence: 70, kitchen: prev && prev.kitchen || undefined};
}
function startSeason(opts){
  const g = G(), n = g.seasons.length + 1;
  const s = E.buildSeason({clubs: CLUBS, tier: opts.tier, userClub: g.profile.club, rival: g.rival, carry: opts.carry || [], seed: g.gid + ':' + n, start: opts.start, focus: opts.focus, n});
  g.seasons.push(s);
  return s;
}
function saveGame(){ const g = G(); if (!g) return; g.rev = (g.rev || 0) + 1; g.updatedAt = new Date().toISOString(); LS.set('game', g); queueBackup(); }

/* matchdays and dates */
const poMatches = s => (s && s.po ? s.po.matches : []);
const allMatchesOf = s => s.matches.concat(poMatches(s));
function matchOn(iso){ if (!started()) return null; const all = allMatchesOf(SEASON()).filter(m => m.date === iso); return all.find(m => !m.result) || all[0] || null; }
function findMatch(k){ const s = SEASON(); return typeof k === 'number' ? s.matches[k] : poMatches(s).find(m => m.k === k) || null; }
const keyOf = v => (v === 'SF' || v === 'F') ? v : Number(v);
function nextOpen(){ if (!started()) return null; const s = SEASON(); return s.matches.find(m => !m.result) || poMatches(s).find(m => !m.result) || null; }
function lastPlayed(){ if (!started()) return null; const p = allMatchesOf(SEASON()).filter(m => m.result).sort((a, b) => a.result.date < b.result.date ? -1 : 1); return p[p.length - 1] || null; }
const matchName = m => typeof m.k === 'number' ? 'Matchday ' + (m.k + 1) : m.k === 'SF' ? 'Play-off semi-final' : 'Play-off final';
const isDerby = (s, m) => !!(G().rival && teamClub(s, m.opp).id === G().rival);
const offEnd = s => addDays(s.leagueEnd || s.end || todayISO(), 7);
// keep fixtures in round order: open matches take the open dates in date order
function reorderDates(){
  const open = SEASON().matches.filter(m => !m.result);
  const dates = open.map(m => m.date).filter(Boolean).sort();
  open.forEach((m, i) => { m.date = dates[i] || null; });
}
// replace the matchdays inside [from, to] with the given dates
function setDays(from, to, dates){
  const s = SEASON(); if (s.status !== 'live') return;
  s.matches.forEach(m => { if (!m.result && m.date && m.date >= from && m.date <= to) m.date = null; });
  const open = s.matches.filter(m => !m.result);
  const all = open.map(m => m.date).filter(Boolean).concat(dates.filter(d => d >= from && d <= to)).sort();
  open.forEach((m, i) => { m.date = all[i] || null; });
}
function daysIn(from, to){ if (!started()) return []; return SEASON().matches.filter(m => m.date && m.date >= from && m.date <= to).map(m => m.date).sort(); }
function opponentPos(s, i){ const t = E.table(s); const row = t.find(x => x.i === i); return row ? row.pos : null; }
const diffLevel = d => 1 + Math.round(clamp(d, 0, 1) * 4);

/* ---------- from a logged day to a match performance ---------- */
function e1rm(w, reps){ w = num(w); reps = num(reps); return w && reps ? w * (1 + reps / 30) : 0; }
function bestBefore(exercise, iso){
  let best = 0;
  (D() ? D().lifts : []).forEach(l => { if (l.exercise === exercise && l.date < iso) best = Math.max(best, num(l.e1rm) || e1rm(l.weight, l.reps)); });
  Object.entries(G().sessions).forEach(([d, s]) => { if (d < iso && s.sets && s.sets[exercise]) s.sets[exercise].forEach(x => { best = Math.max(best, e1rm(x.weight, x.reps)); }); });
  return best;
}
function sessionStats(iso){
  const s = G().sessions[iso]; if (!s || !s.sets) return {logged: 0, pbs: [], share: 0, rir: false};
  let logged = 0, rir = 0, sets = 0; const pbs = [];
  Object.entries(s.sets).forEach(([ex, rows]) => {
    const done = rows.filter(r => num(r.reps) !== null); if (done.length) logged++;
    sets += done.length; rir += done.filter(r => num(r.rir) !== null).length;
    const top = Math.max(0, ...done.map(r => e1rm(r.weight, r.reps))); const prev = bestBefore(ex, iso);
    if (top && prev && top > prev + 0.01) pbs.push(ex);
  });
  const lifts = s.planned || Math.max(1, Object.keys(s.sets).length);
  return {logged, pbs, share: logged / lifts, rir: sets > 0 && rir >= sets * 0.75};
}
// Season one is about form and turning up; once promoted, new bests start to count
const progressMode = () => G().seasons.some(x => x.final && x.final.zone === 'up') ? 'progress' : 'form';
function prepDays(iso){
  const s = SEASON(), played = s.matches.filter(m => m.result && m.date < iso).map(m => m.date).sort();
  const from = played.length ? addDays(played[played.length - 1], 1) : s.start;
  const out = []; for (let d = from; d < iso; d = addDays(d, 1)) if (d >= s.start) out.push(d);
  return out;
}
function prepShare(iso){
  const days = prepDays(iso);
  if (!days.length) return basics(iso).n / 4;
  return days.reduce((a, d) => a + basics(d).n / 4, 0) / days.length;
}
function perfInput(iso){
  const r = dayRow(iso) || {}, ft = foodTotals(iso), sess = G().sessions[iso] || {}, st = sessionStats(iso);
  return {
    focus: SEASON().focus,
    session: {status: sess.status || null, logged: st.logged > 0, loggedShare: st.share, rir: st.rir, pb: st.pbs.length > 0},
    mode: progressMode(), kcal: ft.n ? ft.kcal : 0, kcalTarget: calorieTarget(iso).target,
    proteinG: ft.protein, proteinTarget: proteinTarget(), proteinHit: r.protein === true || (ft.n > 0 && ft.protein >= proteinTarget()),
    foodN: ft.n, cooked: r.cooked === true, steps: num(r.steps), stepTarget: stepTarget(), walk: r.walk === true,
    bed: r.bed === true, weighed: num(r.weight) !== null, moodEnergy: num(r.mood) !== null && num(r.energy) !== null,
    prep: prepShare(iso)
  };
}
const PART = {
  gym: {label: 'Session', us: 'The session', them: 'No session'},
  fuel: {label: 'Food and protein', us: 'Protein and food', them: 'Food'},
  move: {label: 'Steps or walk', us: 'Steps', them: 'Steps'},
  rest: {label: 'Sleep', us: 'Early night', them: 'Late night'},
  check: {label: 'Check-in', us: 'The check-in', them: 'Check-in'},
  prep: {label: 'Training days', us: "The week's training", them: 'Training days'},
  luck: {label: 'Luck', us: 'Scrappy goal', them: 'Deflection'}
};
// words for what happened, used in goal lines and the breakdown
function partDetails(iso){
  const r = dayRow(iso) || {}, ft = foodTotals(iso), sess = G().sessions[iso] || {}, st = sessionStats(iso), x = perfInput(iso);
  const size = {full: 'full session', standard: 'standard session', floor: 'floor session'}[sess.status];
  const pDays = prepDays(iso), pHit = pDays.reduce((a, d) => a + basics(d).n, 0);
  const steps = num(r.steps), tgt = proteinTarget();
  return {
    gym: size ? (sess.workout ? 'Workout ' + sess.workout + ', ' : '') + size + (st.logged ? ', ' + plural(st.logged, 'exercise') + ' logged' : '') + (st.pbs.length ? ', new best on ' + st.pbs[0].toLowerCase() : '') : 'No session',
    fuel: (ft.n ? g0(ft.protein) + ' of ' + tgt + ' g protein' : x.proteinHit ? 'Protein target hit' : 'No food logged') + (r.cooked === true ? ', dinner cooked' : ''),
    move: r.walk === true ? 'Evening walk' + (steps !== null ? ', ' + steps.toLocaleString('en-GB') + ' steps' : '') : steps !== null ? steps.toLocaleString('en-GB') + ' of ' + stepTarget().toLocaleString('en-GB') + ' steps' : 'No steps logged',
    rest: r.bed === true ? 'In bed by ' + bedBy() + ' the night before' : 'Not in bed by ' + bedBy(),
    check: [num(r.weight) !== null ? 'weighed in' : 'no weigh-in', x.moodEnergy ? 'mood and energy logged' : 'no mood check'].join(', ').replace(/^./, c => c.toUpperCase()),
    prep: pDays.length ? pHit + ' of ' + (pDays.length * 4) + ' basics on ' + plural(pDays.length, 'training day') : 'Back-to-back matchdays: today counted instead'
  };
}
function sessionReady(iso){ const s = G().sessions[iso]; return !!(s && s.status); }
function dayReady(iso){ const r = dayRow(iso) || {}; return num(r.mood) !== null && num(r.energy) !== null && (num(r.steps) !== null || r.walk === true); }
function playMatch(m, auto){
  const s = SEASON(), iso = m.date;
  const sess = G().sessions[iso] = Object.assign({k: m.k, workout: m.workout}, G().sessions[iso] || {});
  if (!sess.status) sess.status = 'missed';
  const perf = E.perform(perfInput(iso));
  const extra = {date: iso, auto: !!auto, details: partDetails(iso), derby: isDerby(s, m)};
  const res = typeof m.k === 'number' ? E.resolve(s, m.k, perf, extra) : E.resolvePO(s, m, perf, extra);
  res.posAfter = E.table(s).find(x => x.i === 0).pos;
  if (typeof m.k === 'number' && s.status !== 'live' && !s.leagueEnd) s.leagueEnd = iso;
  if (s.status === 'ended' && !s.end) s.end = iso;
  sendLifts(iso, m);
  saveGame();
  return res;
}
function sendLifts(iso, m){
  const sess = G().sessions[iso]; if (!sess || !sess.sets || sess.liftsSent) return;
  const sets = [];
  Object.entries(sess.sets).forEach(([ex, rows]) => rows.forEach((r, i) => { if (r.weight !== '' || r.reps !== '') sets.push({exercise: ex, set: i + 1, weight: r.weight, reps: r.reps, rir: r.rir}); }));
  sess.liftsSent = true;
  if (!sets.length) return;
  const label = 'Workout ' + m.workout + ', matchday ' + (m.k + 1) + ' v ' + teamClub(SEASON(), m.opp).short;
  const p = {action: 'lifts', date: iso, session: label, sets};
  api('POST', p).then(d => setData(d)).catch(e => { if (!e.fatal){ state.queue.push(p); LS.set('queue', state.queue); } });
}
// Matches more than a day old that were never played are settled with what was logged
function settleOld(){
  if (!started() || SEASON().status === 'ended') return [];
  const cut = addDays(todayISO(), -1), out = [];
  allMatchesOf(SEASON()).forEach(m => { if (!m.result && m.date && m.date < cut) out.push(playMatch(m, true)); });
  return out;
}

/* ---------- the board ---------- */
function boardSunday(){ const t = todayISO(), d = dowOf(t); return d === 0 ? t : d === 1 ? addDays(t, -1) : null; }
function boardDone(sunday){ return G().board.some(b => b.sunday === sunday); }
function boardDue(){
  if (!started()) return null;
  const sun = boardSunday();
  if (sun && !boardDone(sun) && sun >= weekStart(G().profile.start)) return {mode: 'full', sunday: sun};
  const s = SEASON();
  if (s.status === 'live' && !s.matches.some(m => !m.result && m.date && m.date >= todayISO())) return {mode: 'days', sunday: null};
  if (s.status === 'playoffs' && poMatches(s).some(m => !m.result && !m.date)) return {mode: 'po', sunday: null};
  return null;
}
function weekReview(sunday){
  const s = SEASON(), ws = addDays(sunday, -6), start = G().profile.start;
  const games = allMatchesOf(s).filter(m => m.result && m.date >= ws && m.date <= sunday);
  // derbies count double with the board
  const weight = m => m.result.derby ? 2 : 1;
  const points = games.reduce((a, m) => a + ({W: 3, D: 1, L: 0})[m.result.outcome] * weight(m), 0);
  const maxPoints = games.reduce((a, m) => a + 3 * weight(m), 0);
  const days = []; for (let d = ws; d <= sunday; d = addDays(d, 1)) if (d >= start && d <= todayISO()) days.push(d);
  const b = days.length ? days.reduce((a, d) => a + basics(d).n / 4, 0) / days.length : 0;
  const logged = days.filter(loggedDay).length;
  const me = E.table(s).find(x => x.i === 0);
  const anyPlayed = s.matches.some(m => m.result);
  const score = E.boardWeek({points, maxPoints, basics: b, pos: anyPlayed ? me.pos : null, loggedDays: logged * 7 / Math.max(1, days.length)});
  return {ws, games, points: games.reduce((a, m) => a + ({W: 3, D: 1, L: 0})[m.result.outcome], 0), basics: b, logged, days: days.length, pos: anyPlayed ? me.pos : null, score, derbies: games.filter(m => m.result.derby),
    record: ['W','D','L'].map(o => games.filter(m => m.result.outcome === o).length)};
}
function moodFlag(){
  const t = todayISO(), from = addDays(t, -13);
  const rows = D() ? D().daily.filter(r => r.date >= from && r.date <= t && num(r.mood) !== null) : [];
  if (rows.length < 10) return '';
  const avg = rows.reduce((s, r) => s + num(r.mood), 0) / rows.length;
  return avg < (num(S().moodFloor) || 2.5) ? 'Your mood has averaged ' + fmt1(avg) + ' over two weeks. That is worth a conversation with your GP, or you can refer yourself to NHS Talking Therapies.' : '';
}

/* ---------- trophies and ratings ---------- */
function allMatches(){ return started() ? G().seasons.flatMap(s => allMatchesOf(s).filter(m => m.result).map(m => Object.assign({season: s.n}, m))).sort((a, b) => a.result.date < b.result.date ? -1 : 1) : []; }
function trophies(){
  const ms = allMatches(), list = [];
  const first = (f) => { const m = ms.find(f); return m ? m.result.date : null; };
  let run = 0, unbeaten10 = null; ms.forEach(m => { run = m.result.outcome === 'L' ? 0 : run + 1; if (run >= 10 && !unbeaten10) unbeaten10 = m.result.date; });
  let wins = 0, streak3 = null; ms.forEach(m => { wins = m.result.outcome === 'W' ? wins + 1 : 0; if (wins >= 3 && !streak3) streak3 = m.result.date; });
  const promo = G().seasons.find(s => s.final && s.final.zone === 'up');
  const champs = G().seasons.find(s => s.final && s.final.pos === 1);
  const board90 = G().board.find(b => b.confidence >= 90);
  list.push({name: 'First win', how: 'Win your first match', won: first(m => m.result.outcome === 'W')});
  list.push({name: 'Clean sheet', how: 'Win without conceding: nothing slipped all day', won: first(m => m.result.outcome === 'W' && m.result.them === 0)});
  list.push({name: 'Hat-trick', how: 'Score three or more in a match', won: first(m => m.result.us >= 3)});
  list.push({name: 'Winning run', how: 'Win three in a row', won: streak3});
  list.push({name: 'Unbeaten run', how: 'Ten matches without defeat', won: unbeaten10});
  list.push({name: 'Personal best', how: 'Set a new best on any lift on a matchday', won: first(m => /new best/.test((m.result.details || {}).gym || ''))});
  list.push({name: 'Board favourite', how: 'Board confidence of 90 or more', won: board90 ? board90.date : null});
  list.push({name: 'Promotion', how: 'Finish in the top three', won: promo ? promo.end : null});
  list.push({name: 'Champions', how: 'Win the league', won: champs ? champs.end : null});
  const pow = G().seasons.find(s => s.final && s.final.playoff === 'won');
  list.push({name: 'Wembley winners', how: 'Win the play-off final', won: pow ? pow.end : null});
  list.push({name: 'Derby day', how: 'Beat your rival', won: first(m => m.result.derby && m.result.outcome === 'W')});
  const cupWin = (G().cup || []).find(t => t.round === 'Final' && t.status === 'won');
  list.push({name: 'Cup winners', how: 'Win the cup final', won: cupWin ? cupWin.decided : null});
  return list;
}
function ratings(){
  const t = todayISO(), start = started() ? SEASON().start : t;
  const from14 = addDays(t, -13) < start ? start : addDays(t, -13);
  const days = []; for (let d = from14; d <= t; d = addDays(d, 1)) if (d < t || loggedDay(d)) days.push(d);
  const rows = days.map(d => dayRow(d) || {});
  const n = Math.max(days.length, 0);
  const cnt = f => days.filter(f).length;
  const steps = rows.map(r => num(r.steps)).filter(v => v !== null);
  const moods = rows.map(r => num(r.mood)).filter(v => v !== null);
  const out = {};
  out.Engine = steps.length ? clamp(Math.round(40 + (steps.reduce((a,b)=>a+b,0)/steps.length - 4000)/8000*50 + Math.min(8, rows.filter(r => r.walk === true).length)), 1, 99) : 40;
  const lifts = (D() ? D().lifts : []).filter(l => num(l.e1rm) !== null || e1rm(l.weight, l.reps));
  const byEx = {}; lifts.forEach(l => { (byEx[l.exercise] = byEx[l.exercise] || []).push(l); });
  const prog = Object.values(byEx).map(ls => { ls.sort((a,b) => a.date < b.date ? -1 : 1); const v = l => num(l.e1rm) || e1rm(l.weight, l.reps); const first = v(ls[0]); const best = Math.max(...ls.map(v)); return first ? best/first - 1 : 0; });
  out.Strength = prog.length ? clamp(Math.round(50 + prog.reduce((a,b)=>a+b,0)/prog.length*100), 1, 99) : 50;
  out.Fuel = n ? clamp(Math.round(30 + 69*(0.6*cnt(d => basics(d).protein)/n + 0.4*rows.filter(r => r.cooked === true).length/n)), 1, 99) : 40;
  out.Recovery = n ? clamp(Math.round(30 + 69*rows.filter(r => r.bed === true).length/n), 1, 99) : 40;
  out.Mind = moods.length ? clamp(Math.round(20 + (moods.reduce((a,b)=>a+b,0)/moods.length - 1)*19.75), 1, 99) : 50;
  const recent = allMatches().filter(m => m.result.date >= addDays(t, -27));
  out.Discipline = recent.length ? clamp(Math.round(30 + 69*recent.reduce((s, m) => s + ({W: 1, D: .6, L: 0})[m.result.outcome], 0)/recent.length), 1, 99) : 40;
  const overall = Math.round(Object.values(out).reduce((a,b)=>a+b,0)/6);
  return {attrs: out, overall, tier: overall >= 75 ? 'gold' : overall >= 60 ? 'silver' : 'bronze'};
}

/* ---------- API and sync ---------- */
async function api(method, payload){
  if (state.demo && method !== 'GET') return demoPost(payload);
  return realApi(method, payload);
}
async function realApi(method, payload){
  const c = state.cfg;
  if (!c.url || !c.token) throw new Error('not-configured');
  let res;
  if (method === 'GET') res = await fetch(c.url + (c.url.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(c.token), {cache:'no-store'});
  else res = await fetch(c.url, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(Object.assign({token:c.token}, payload))});
  if (!res.ok) { const e = new Error('The sheet link replied with status ' + res.status + '.'); e.fatal = true; throw e; }
  const text = await res.text();
  let j;
  try { j = JSON.parse(text); }
  catch(_) {
    const m = /<div[^>]*>([^<]{8,200})</i.exec(text) || /<title>([^<]*)<\/title>/i.exec(text);
    const e = new Error('The sheet link replied with a page instead of data' + (m ? ': "' + m[1].trim() + '"' : '') + '.'); e.fatal = true; throw e;
  }
  if (!j.ok) { const e = new Error(j.error || 'The sheet refused the request.'); e.fatal = true; throw e; }
  return j.data;
}
const normD = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) ? isoOf(new Date(v)) : v;
const normT = v => { if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) { const d = new Date(v); return pad(d.getHours())+':'+pad(d.getMinutes()); } return v; };
function normalise(d){
  if (!d) return d;
  d.settings = d.settings || {};
  d.settings.kickoff = normD(d.settings.kickoff); d.settings.bedBy = normT(d.settings.bedBy);
  d.daily = d.daily || []; d.lifts = d.lifts || []; d.foods = d.foods || []; d.foodLog = d.foodLog || [];
  d.daily.forEach(r => r.date = normD(r.date));
  d.lifts.forEach(r => r.date = normD(r.date));
  d.foodLog.forEach(r => r.date = normD(r.date));
  return d;
}
function setData(d){
  if (d && d.__sandbox) { delete d.__sandbox; state.data = normalise(d); LS.set('data', state.data); return; }
  let remote = null;
  if (d && d.game) { try { remote = JSON.parse(d.game); } catch(e){} delete d.game; }
  if (state.demo) {
    // a demo started from the sheet ends when the sheet's flag is cleared; otherwise the sandbox is left alone
    if (state.demo.remote && !(remote && remote.demoMode === state.demo.id)) exitDemo();
    else return;
  }
  if (remote && remote.demoMode && remote.demoMode !== LS.get('demoDone', '')) { enterDemo(remote.demoMode, remote, normalise(d)); return; }
  if (remote) delete remote.demoMode;
  if (remote && (!G() || (remote.rev || 0) > (G().rev || 0))) { state.game = remote; LS.set('game', remote); }
  state.data = normalise(d); LS.set('data', state.data);
}
function setBackup(v){ state.backup = v; LS.set('backup', v); }
let backupTimer = null;
function queueBackup(){ clearTimeout(backupTimer); backupTimer = setTimeout(pushGame, 1500); }
async function pushGame(){
  if (!state.cfg.url || !G()) return;
  try { setData(await api('POST', {action: 'game', state: JSON.stringify(G()), tables: sheetTables()})); setBackup('ok'); }
  catch(e){ if (e.fatal && /Unknown action/i.test(e.message)) setBackup('script'); else if (e.fatal) setBackup('error'); else setBackup('pending'); }
  if (typeof status === 'function') status();
}
function sheetTables(){
  if (!started()) return {};
  const results = [['Season', 'Division', 'Matchday', 'Date', 'Venue', 'Opponent', 'Score', 'Result', 'Performance', 'Difficulty', 'Position after']];
  G().seasons.forEach(s => allMatchesOf(s).forEach(m => { if (!m.result) return; const r = m.result;
    results.push([s.n, divName(s), typeof m.k === 'number' ? m.k + 1 : m.k === 'SF' ? 'Play-off semi' : 'Play-off final', r.date, m.neutral ? 'Wembley' : m.home ? 'Home' : 'Away', teamClub(s, m.opp).name + (r.derby ? ' (derby)' : ''), r.us + '–' + r.them + (r.pens ? ' (' + r.pens + ' pens)' : ''), r.outcome, r.P, r.D, r.posAfter || '']); }));
  const board = [['Date', 'Week ending', 'Your rating (1–5)', 'Went well', 'Got in the way', 'Body (1–5)', 'Priority', 'Waist (in)', 'Next matchdays', 'Week score', 'Board confidence', 'Verdict']];
  G().board.forEach(b => board.push([b.date, b.sunday || '', b.rating || '', b.well || '', b.blockers || '', b.body || '', b.priority || '', b.waist || '', (b.days || []).join(', '), b.weekScore == null ? '' : b.weekScore, b.confidence, b.verdict || '']));
  const s = SEASON();
  const lt = [['Pos', 'Club', 'P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts']].concat(E.table(s).map(x => [x.pos, club(x.id).name + (x.i === 0 ? ' (you)' : ''), x.p, x.w, x.d, x.l, x.gf, x.ga, x.gd, x.pts]));
  const meas = [['Date', 'Weight (kg)', 'Waist (in)', 'Chest (in)', 'Biceps (in)', 'Quads (in)']].concat((G().measures || []).map(x => [x.date, x.weight || '', x.waist || '', x.chest || '', x.biceps || '', x.quads || '']));
  const cup = [['Season', 'Round', 'Week from', 'Opponent', 'Challenge', 'Target', 'Result', 'Score']].concat((G().cup || []).map(t => [t.season, t.round, t.week, club(t.opp) ? club(t.opp).name : '', cupText(t), t.target, t.status, t.score || '']));
  const press = [['Date', 'Question', 'Answer']].concat((G().press || []).map(x => [x.date, x.q, x.a]));
  return {Results: results, Boardroom: board, 'League Table': lt, Measurements: meas, Cup: cup, 'Press Room': press};
}
async function refresh(quiet){
  if (!state.cfg.url) { render(); return; }
  state.syncing = true; status();
  try { await flushQueue(); setData(await api('GET')); state.lastError = ''; if (started() && state.backup !== 'ok' && state.backup !== 'script') queueBackup(); }
  catch(e){ state.lastError = e.message === 'not-configured' ? '' : (e.fatal ? e.message : 'offline'); }
  state.syncing = false; render();
  if (!quiet && state.lastError && state.lastError !== 'offline') toast(state.lastError);
}
async function send(payload, okMsg){
  try { setData(await api('POST', payload)); state.lastError = ''; render(); if (okMsg) toast(okMsg); return true; }
  catch(e){
    if (e.fatal) { toast(e.message); return false; }
    state.queue.push(payload); LS.set('queue', state.queue); applyLocal(payload); render();
    toast('Saved on this phone. It will sync when you are back online.'); return true;
  }
}
async function flushQueue(){
  while (state.queue.length){
    const p = state.queue[0];
    setData(await api('POST', p));
    state.queue.shift(); LS.set('queue', state.queue);
  }
}
function applyLocal(p){
  if (!D()) return;
  if (p.action === 'day'){ const r = dayRow(p.date); if (r) Object.assign(r, p.fields); }
  if (p.action === 'food_add'){ D().foodLog.push(Object.assign({row: null, date: p.date}, p.entry)); }
  LS.set('data', D());
}

/* ---------- demo mode: a fresh club in a sandbox. Nothing reaches the sheet or the calendar, and your own club comes back afterwards ---------- */
const LOGGED = ['weight', 'steps', 'mood', 'energy', 'spend', 'calories', 'notes', 'proteinG', 'basics', 'tg', 'trend'];
function demoData(d){
  const c = JSON.parse(JSON.stringify(d || {settings: {}, daily: [], foods: [], foodLog: [], lifts: []}));
  normalise(c);
  c.daily.forEach(r => { LOGGED.forEach(k => { if (k in r) r[k] = ''; }); ['walk', 'protein', 'bed', 'cooked'].forEach(k => { if (k in r) r[k] = false; }); });
  c.foodLog = []; c.lifts = []; c.fetchedAt = new Date().toISOString(); delete c.game;
  return c;
}
function enterDemo(id, remoteGame, freshData){
  if (state.demo) return;
  let real = G();
  if (remoteGame && (!real || (remoteGame.rev || 0) > (real.rev || 0))) { real = Object.assign({}, remoteGame); delete real.demoMode; }
  LS.set('real', {game: real, data: state.data, queue: state.queue});
  state.demo = {id, remote: !!remoteGame, since: new Date().toISOString()}; LS.set('demo', state.demo);
  state.game = null; LS.set('game', null);
  state.queue = []; LS.set('queue', []);
  state.data = demoData(freshData || state.data); LS.set('data', state.data);
  state.ob = null; state.view = 'home';
}
function exitDemo(){
  if (!state.demo) return;
  const real = LS.get('real', null) || {};
  LS.set('demoDone', state.demo.id);
  state.demo = null;
  try { localStorage.removeItem('season.demo'); localStorage.removeItem('season.real'); } catch(e){}
  state.game = real.game || null; LS.set('game', state.game);
  state.queue = real.queue || []; LS.set('queue', state.queue);
  if (real.data) { state.data = real.data; LS.set('data', state.data); }
  state.ob = null; document.body.classList.remove('onboarding');
  const ob = $('#ob'); if (ob) { ob.hidden = true; ob.innerHTML = ''; }
  if (typeof closeSheetQuiet === 'function') closeSheetQuiet();
  state.view = 'home';
}
let demoRow = 0;
function demoTotals(iso){ const t = foodTotals(iso), r = dayRow(iso); if (!r) return; r.calories = t.n ? Math.round(t.kcal) : ''; if (t.n) r.protein = t.protein >= proteinTarget(); }
function demoPost(p){
  const d = D(); if (!d) return {__sandbox: true};
  if (p.action === 'day') { const r = dayRow(p.date); if (r) Object.keys(p.fields || {}).forEach(k => { let v = p.fields[k]; if (['walk', 'protein', 'bed', 'cooked'].includes(k)) v = v === true; else if (v === null || v === undefined) v = ''; r[k] = v; }); }
  if (p.action === 'food_add') { d.foodLog.push(Object.assign({}, p.entry, {row: -(++demoRow + Date.now() % 1e7), date: p.date})); demoTotals(p.date); }
  if (p.action === 'food_delete') { d.foodLog = d.foodLog.filter(e => !(e.row === p.row && e.date === p.date)); demoTotals(p.date); }
  if (p.action === 'food_save' && p.food) d.foods.push({food: p.food.food, serving: p.food.serving || '1 serving', protein: Number(p.food.protein) || 0, kcal: Number(p.food.kcal) || 0, source: 'Saved'});
  if (p.action === 'lifts') (p.sets || []).forEach(x => d.lifts.push({date: p.date, session: p.session, exercise: x.exercise, set: x.set, weight: x.weight, reps: x.reps, rir: x.rir, e1rm: (num(x.weight) && num(x.reps)) ? Math.round(num(x.weight) * (1 + num(x.reps) / 30) * 10) / 10 : '', notes: ''}));
  d.fetchedAt = new Date().toISOString();
  return Object.assign(JSON.parse(JSON.stringify(d)), {__sandbox: true});
}

/* The Season: the four main screens and the header. */
'use strict';

/* ---------- badges, chips, small pieces ---------- */
function lightColour(hex){ const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (r*299 + g*587 + b*114) / 1000 > 165; }
function badge(id, size){
  const c = club(id); if (!c) return '';
  size = size || 28;
  const light = lightColour(c.c1), ink = light ? (lightColour(c.c2) ? '#0E2233' : c.c2) : (lightColour(c.c2) ? c.c2 : '#FFFFFF');
  return '<svg class="badge" width="'+size+'" height="'+Math.round(size*1.15)+'" viewBox="0 0 40 46" aria-hidden="true">' +
    '<g clip-path="url(#shield)"><rect width="40" height="46" fill="'+c.c1+'"/><rect y="31" width="40" height="5" fill="'+c.c2+'"/></g>' +
    '<path d="M20 1.5l17 5.5v15c0 11-7.6 19-17 22.5C10.6 41 3 33 3 22V7z" fill="none" stroke="'+(light ? '#8FA0AE' : 'rgba(0,0,0,.28)')+'" stroke-width="1.6"/>' +
    '<text x="20" y="24" text-anchor="middle" font-family="Shoulders,Arial Narrow,sans-serif" font-size="12.5" font-weight="800" fill="'+ink+'">'+c.code+'</text></svg>';
}
const chip = o => '<span class="chip '+o+'">'+o+'</span>';
const dots = d => { const n = diffLevel(d); return '<span class="dots" aria-label="Difficulty '+n+' of 5">' + [1,2,3,4,5].map(i => '<i'+(i <= n ? ' class="on"' : '')+'></i>').join('') + '</span>'; };
const diffWord = d => ['Easy', 'Fair', 'Testing', 'Tough', 'Big game'][diffLevel(d) - 1];
function teamLine(s, i, pos){ const c = teamClub(s, i); return '<span class="tl">'+badge(c.id, 22)+'<span>'+esc(c.short)+(pos ? ' <small>'+ord(pos)+'</small>' : '')+'</span></span>'; }
function fixtureTitle(s, m){ const opp = teamClub(s, m.opp).short, me = myClub().short; return m.home ? me + ' v ' + opp : opp + ' v ' + me; }
const derbyTag = (s, m) => isDerby(s, m) ? ' <span class="tag derby">Derby</span>' : '';

/* ---------- header and status ---------- */
function status(){
  const el = $('#status'); el.classList.remove('warn');
  if (state.demo) { el.textContent = 'Demo mode. Nothing is saved to your sheet or calendar.'; return; }
  if (!state.cfg.url) { el.textContent = started() ? 'Not connected to your sheet. Your club is saved on this phone.' : ''; return; }
  if (state.syncing) { el.textContent = 'Syncing with your sheet'; return; }
  const q = state.queue.length;
  if (state.lastError && state.lastError !== 'offline') { el.classList.add('warn'); el.textContent = state.lastError; return; }
  if (state.lastError === 'offline') { el.classList.add('warn'); el.textContent = 'Offline. Showing what was last synced' + (q ? ', with ' + plural(q, 'change') + ' waiting.' : '.'); return; }
  if (D() && D().fetchedAt){ const m = Math.round((Date.now() - Date.parse(D().fetchedAt))/60000); el.textContent = 'Synced ' + (m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m/60) + ' h ago'); }
}
function header(){
  const b = $('#brandmark'), t = $('#brand'), sub = $('#subtitle');
  if (!started()) { b.innerHTML = ''; t.textContent = 'The Season'; sub.innerHTML = '&nbsp;'; return; }
  const s = SEASON(), c = myClub();
  b.innerHTML = badge(c.id, 34); t.textContent = c.short;
  if (s.status === 'ended') sub.textContent = divName(s) + ', season ' + s.n + ' complete';
  else if (s.status === 'playoffs') sub.textContent = divName(s) + ', play-offs';
  else { const played = s.matches.filter(m => m.result).length; sub.textContent = divName(s) + ', ' + (played ? 'played ' + played + ' of 38' : 'season ' + s.n); }
}

/* ---------- scoreboard ---------- */
function scoreboard(s, m, opts){
  opts = opts || {};
  const r = m.result, h = m.home ? 0 : m.opp, a = m.home ? m.opp : 0;
  const hs = opts.hs != null ? opts.hs : (m.home ? r.us : r.them), as = opts.as != null ? opts.as : (m.home ? r.them : r.us);
  return '<div class="board'+(opts.cls ? ' ' + opts.cls : '')+'" '+(opts.id ? 'id="'+opts.id+'"' : '')+'>' +
    '<div class="board-top"><span>'+esc(opts.top || (matchName(m) + (r && r.date ? ', ' + fmtDay(r.date) : '')))+'</span><span id="'+(opts.id ? opts.id + '-clock' : '')+'">'+esc(opts.clock || 'FT')+'</span></div>' +
    '<div class="board-row"><div class="side">'+badge(teamClub(s, h).id, 40)+'<span class="who">'+esc(teamClub(s, h).short)+'</span></div>' +
    '<span class="num" '+(opts.id ? 'id="'+opts.id+'-h"' : '')+'>'+hs+'</span><span class="colon">:</span><span class="num" '+(opts.id ? 'id="'+opts.id+'-a"' : '')+'>'+as+'</span>' +
    '<div class="side right">'+badge(teamClub(s, a).id, 40)+'<span class="who">'+esc(teamClub(s, a).short)+'</span></div></div>' +
    (r && r.pens && !opts.id ? '<p class="board-cap pens">'+(r.won ? 'Won ' : 'Lost ')+r.pens+' on penalties</p>' : '') + (opts.cap ? '<p class="board-cap">'+opts.cap+'</p>' : '') + '</div>';
}
function summaryLine(r){
  const best = r.parts.filter(p => p.key !== 'prep').sort((a, b) => b.score - a.score)[0];
  const worst = r.parts.filter(p => p.max >= 5).sort((a, b) => (b.max - b.pts) - (a.max - a.pts))[0];
  let head;
  if (r.missed) head = 'No session, so the team never really turned up.';
  else if (r.pens) head = r.won ? 'Through on penalties. Nerves held.' : 'Out on penalties. Cruel, but the margins were thin.';
  else if (r.outcome === 'W') head = r.margin >= 20 ? 'A statement win.' : r.margin >= 10 ? 'A comfortable win.' : 'Job done, just.';
  else if (r.outcome === 'D') head = r.margin >= 0 ? 'A point, and it could have been three.' : 'A point earned.';
  else head = r.margin <= -15 ? 'A heavy defeat.' : 'Beaten, narrowly.';
  const bits = [];
  if (best && best.score >= 0.8 && !r.missed) bits.push('Best: ' + PART[best.key].label.toLowerCase() + '.');
  if (worst && worst.max - worst.pts >= 4) bits.push('Cost you: ' + PART[worst.key].label.toLowerCase() + '.');
  return head + (bits.length ? ' ' + bits.join(' ') : '');
}

/* ---------- Home ---------- */
function renderHome(){
  const s = SEASON(), t = todayISO();
  let html = '';
  if (!G().rival) html += '<div class="note"><b>Every club needs a rival.</b><p>Pick one and they follow you into every division. Derbies count double with the board.</p><button class="btn small" data-rival>Choose your rival</button></div>';
  if (s.status === 'ended') html += seasonEndCard(s);
  else if (s.status === 'playoffs') html += playoffCard(s);
  if (s.status !== 'ended') {
    const pending = allMatchesOf(s).find(m => !m.result && m.date && m.date < t);
    if (pending) html += pendingCard(s, pending);
    const today = matchOn(t);
    if (today && !today.result) html += matchdayHero(s, today);
    else if (today && today.result) html += scoreboard(s, today, {cap: esc(summaryLine(today.result)) + ' <button class="link" data-report="'+today.k+'">Match report</button>'});
    else {
      const lp = lastPlayed();
      if (lp && lp.result.date >= addDays(t, -2)) html += scoreboard(s, lp, {cap: esc(summaryLine(lp.result)) + ' <button class="link" data-report="'+lp.k+'">Match report</button>'});
      if (s.status === 'live') html += nextCard(s);
    }
  }
  const ct = cupActive(); if (ct) html += '<div class="note cup"><b>Cup week: '+esc(ct.round)+' v '+esc(club(ct.opp).short)+'</b><p>'+esc(cupText(ct))+'. '+cupCount(ct)+' done so far; the result comes at Sunday\'s meeting.</p></div>';
  const due = boardDue(); if (due) html += boardCard(due);
  const flag = moodFlag(); if (flag) html += '<div class="flag">'+esc(flag)+'</div>';
  html += '<h2>'+esc(divName(s))+'</h2>' + miniTable(s) + '<button class="link small" data-view="league" style="margin-top:10px">Full table and fixtures</button>';
  html += confidenceBlock();
  html += weightBlock();
  $('#v-home').innerHTML = html;
  updateCampus();
}
function playoffCard(s){
  const po = s.po, mine = po.matches;
  let html = '<div class="hero end"><div class="hero-top"><span>'+esc(divName(s))+' play-offs</span><span>Finished '+ord(s.final.pos)+'</span></div><p class="end-word">Play-offs</p><p class="end-line">One match at a time: a semi-final, then the final at Wembley. A draw goes to penalties.</p>';
  html += mine.map(m => '<div class="porow">'+(m.result ? chip(m.result.won ? 'W' : 'L') : '<span class="tag small">'+(m.k === 'F' ? 'Final' : 'Semi')+'</span>')+'<span>'+esc(fixtureTitle(s, m))+(m.neutral ? ', Wembley' : '')+'</span><span class="muted small">'+(m.result ? m.result.us+'–'+m.result.them+(m.result.pens ? ' ('+m.result.pens+' pens)' : '') : m.date ? fmtDay(m.date) : 'Not booked')+'</span></div>').join('');
  return html + '</div>';
}
function matchdayHero(s, m){
  const iso = m.date, sess = G().sessions[iso] || {}, r = dayRow(iso) || {}, ft = foodTotals(iso), b = basics(iso);
  const ph = E.phaseOf(m.k);
  const checks = [
    ['Session', !!sess.status, sess.status ? ({full: 'Full', standard: 'Standard', floor: 'Floor', missed: 'Missed'})[sess.status] : 'Workout ' + m.workout],
    ['Food and protein', b.protein, ft.n ? g0(ft.protein) + ' of ' + proteinTarget() + ' g' : (r.protein === true ? 'Hit' : proteinTarget() + ' g')],
    ['Steps or walk', b.move, r.walk === true ? 'Walk done' : num(r.steps) !== null ? num(r.steps).toLocaleString('en-GB') : stepTarget().toLocaleString('en-GB')],
    ['Sleep last night', b.bed, 'By ' + bedBy()],
    ['Mood and energy', b.check, b.check ? r.mood + ' and ' + r.energy : '']
  ];
  const ready = sessionReady(iso) && dayReady(iso);
  return '<div class="hero">' +
    '<div class="hero-top"><span>'+esc(matchName(m))+(typeof m.k === 'number' ? ' of 38' : '')+'</span><span>'+(isDerby(s, m) ? '<b class="derbyword">Derby day</b>' : esc(ph.name))+'</span></div>' +
    '<div class="vs">'+vsSide(s, m.home ? 0 : m.opp)+'<span class="v">v</span>'+vsSide(s, m.home ? m.opp : 0)+'</div>' +
    '<p class="hero-meta">'+(m.home ? 'Home' : 'Away')+', '+diffWord(m.diff).toLowerCase()+' fixture '+dots(m.diff)+'<br>Workout '+m.workout+', '+esc(ph.name.toLowerCase())+'</p>' +
    '<ul class="basics">' + checks.map(c => '<li><span class="tick'+(c[1]?' on':'')+'">'+tickSvg+'</span><span>'+esc(c[0])+'</span><span class="val">'+esc(c[2])+'</span></li>').join('') + '</ul>' +
    '<div class="row-btns"><button class="btn wide'+(sess.status ? ' ghost' : '')+'" data-session="'+iso+'">'+(sess.status ? 'Edit session' : 'Team talk and session')+'</button>' +
    '<button class="btn wide ghost" data-logday="'+iso+'">Log the day</button>' +
    '<button class="btn wide whistle" data-whistle="'+m.k+'"'+(ready ? '' : ' disabled')+'>Blow the final whistle</button></div>' +
    '<p class="small muted" style="margin:10px 0 0">'+(ready ? 'Everything that counts is in. Blow the whistle when your day is done.' : 'The score is released once the session, your steps or walk, and mood and energy are logged.')+'</p></div>';
}
function vsSide(s, i){ const c = teamClub(s, i), pos = opponentPos(s, i), played = s.matches.some(m => m.result); return '<div class="vs-side">'+badge(c.id, 54)+'<b>'+esc(c.short)+'</b><small>'+(played ? ord(pos) : divName(s))+'</small></div>'; }
function pendingCard(s, m){
  const ready = sessionReady(m.date) && dayReady(m.date);
  return '<div class="note"><b>'+esc(fixtureTitle(s, m))+' on '+fmtDay(m.date)+' has not kicked off.</b><p>Finish logging that day, then blow the whistle. Tomorrow it will be settled with whatever is logged.</p>' +
    '<div class="row-btns"><button class="btn small ghost" data-logday="'+m.date+'">Log '+fmtDay(m.date)+'</button>'+(sessionReady(m.date) ? '' : '<button class="btn small ghost" data-session="'+m.date+'">Session</button>')+'<button class="btn small" data-whistle="'+m.k+'"'+(ready ? '' : ' disabled')+'>Final whistle</button></div></div>';
}
function nextCard(s){
  const m = nextOpen(); if (!m) return '';
  const ph = E.phaseOf(m.k);
  return '<h2>Next match</h2><div class="fixture big"><div class="datebox">'+(m.date ? '<div class="m">'+DOW[dowOf(m.date)]+'</div><div class="d">'+dateOf(m.date).getDate()+'</div><div class="m">'+MON[dateOf(m.date).getMonth()]+'</div>' : '<div class="d">TBC</div>')+'</div>' +
    '<div><div class="what">'+teamLine(s, m.opp, s.matches.some(x => x.result) ? opponentPos(s, m.opp) : null)+' <span class="muted small">'+(m.home ? 'home' : 'away')+'</span></div>' +
    '<div class="meta">'+esc(matchName(m))+', '+esc(ph.name)+', Workout '+m.workout+' '+dots(m.diff)+derbyTag(s, m)+'</div>' +
    (m.date ? '' : '<div class="meta">Date to be set at the board meeting.</div>') + '</div></div>';
}
function boardCard(due){
  if (due.mode === 'po') return '<div class="note board-call"><b>Play-offs: book the next match.</b><p>Pick the gym day for the '+(poMatches(SEASON()).some(m => m.k === 'F') ? 'final at Wembley' : 'semi-final')+'.</p><button class="btn small" data-board="po">Book it</button></div>';
  if (due.mode === 'days') return '<div class="note"><b>No matchdays booked.</b><p>Pick this week\'s matchdays so the fixtures can go ahead.</p><button class="btn small" data-board="days">Book matchdays</button></div>';
  return '<div class="note board-call"><b>The chairman wants a word.</b><p>Sunday board meeting: review the week, set next week\'s matchdays and hear the board\'s verdict. About two minutes.</p><button class="btn small" data-board="full">Go to the boardroom</button></div>';
}
function miniTable(s){
  const t = E.table(s), me = t.find(x => x.i === 0);
  const keep = new Set([1, 2, 3, me.pos - 1, me.pos, me.pos + 1].filter(p => p >= 1 && p <= 20));
  let last = 0, html = '<table class="lt mini"><thead><tr><th>#</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>';
  t.forEach(x => { if (!keep.has(x.pos)) return; if (x.pos > last + 1) html += '<tr class="gap"><td colspan="5"></td></tr>'; last = x.pos; html += tableRow(s, x, true); });
  return html + '</tbody></table>';
}
function tableRow(s, x, mini){
  const z = E.zone(s.tier, x.pos), c = club(x.id);
  return '<tr class="'+(x.i === 0 ? 'me ' : '')+(z ? 'z-' + z : '')+'"><td>'+x.pos+'</td><td class="cl">'+badge(c.id, 18)+'<span>'+esc(c.short)+'</span></td><td>'+x.p+'</td>' +
    (mini ? '' : '<td>'+x.w+'</td><td>'+x.d+'</td><td>'+x.l+'</td>') + '<td>'+(x.gd > 0 ? '+' : '')+x.gd+'</td><td class="pts">'+x.pts+'</td></tr>';
}
function confidenceBlock(){
  const c = G().confidence == null ? 70 : G().confidence, last = G().board[G().board.length - 1];
  return '<h2>Board confidence</h2><div class="meter"><div class="meter-bar"><i style="width:'+c+'%"></i></div><div class="meter-row"><b>'+c+'</b><span>'+esc(E.verdict(c))+'</span></div></div>' +
    '<p class="small muted" style="margin-top:6px">'+(last ? 'Last reviewed '+fmtDay(last.date)+'. ' : '')+'The board meets every Sunday.</p>';
}
function weightBlock(){
  if (!D()) return '';
  const t = todayISO(), p = G().profile;
  const rows = D().daily.filter(r => r.date <= t && num(r.trend) !== null), last = rows[rows.length - 1];
  const wk = last ? rows.find(r => r.date === addDays(last.date, -7)) : null;
  const cur = last ? num(last.trend) : p.startWeight;
  const sp = rows.slice(-60).map(r => num(r.trend));
  let spark = '';
  if (sp.length >= 2) { const lo = Math.min(...sp), hi = Math.max(...sp), span = (hi - lo) || 1; spark = '<svg class="spark" viewBox="0 0 320 64" preserveAspectRatio="none" role="img" aria-label="Trend weight"><polyline points="'+sp.map((v, i) => (i/(sp.length-1)*320).toFixed(1)+','+(6 + (1-(v-lo)/span)*52).toFixed(1)).join(' ')+'" fill="none" stroke="#FFB547" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>'; }
  return '<h2>Fitness</h2><div class="stats"><div class="stat"><div class="v">'+fmt1(cur)+'</div><div class="l">'+(last ? 'Trend, kg' : 'Start, kg')+'</div></div>' +
    '<div class="stat"><div class="v">'+(last && wk && num(wk.trend) !== null ? signed1(cur - num(wk.trend)) : '–')+'</div><div class="l">This week, kg</div></div>' +
    '<div class="stat"><div class="v">'+fmt1(Math.max(0, cur - p.goalWeight))+'</div><div class="l">To '+fmt1(p.goalWeight)+' kg</div></div></div>' +
    (spark || '<p class="small muted" style="margin-top:10px">Weigh in each morning; the trend line appears after a few days.</p>');
}
function seasonEndCard(s){
  const f = s.final, t = todayISO(), offEnd = addDays(s.leagueEnd || s.end || t, 7);
  const word = {up: 'Promoted', down: 'Relegated', champions: 'Champions', top: 'Top three'}[f.zone] || 'Season over';
  let html = '<div class="hero end"><div class="hero-top"><span>Season '+s.n+', '+esc(divName(s))+'</span><span>Full time</span></div>' +
    '<p class="end-word">'+esc(word)+'</p><p class="end-line">Finished '+ord(f.pos)+' with '+f.pts+' points. Won '+f.w+', drew '+f.d+', lost '+f.l+'.</p>' +
    '<button class="btn wide ghost" data-review>Season review</button></div>';
  if (f.playoff) html = html.replace('<button class="btn wide ghost" data-review>', '<p class="end-line">'+(f.playoff === 'won' ? 'Promoted through the play-offs at Wembley.' : 'Beaten in the play-offs.')+'</p><button class="btn wide ghost" data-review>');
  if (t < offEnd) html += '<div class="note"><b>Off-season: '+plural(daysBetween(t, offEnd), 'day')+' left.</b><p>Rest, keep logging the basics, and come back fresh. Pre-season planning opens on '+fmtDay(offEnd)+'.</p></div>';
  else html += '<div class="note board-call"><b>Pre-season.</b><p>Set your focus for next season and book the first matchdays.</p><button class="btn small" data-preseason>Plan next season</button></div>';
  return html;
}

/* ---------- Today ---------- */
function renderToday(){
  const el = $('#v-today');
  if (!state.cfg.url || !state.cfg.token) { el.innerHTML = connectHtml(); return; }
  if (!D()) { el.innerHTML = '<div class="empty"><h2>Fetching your log</h2><p class="muted">This takes a few seconds the first time.</p></div>'; return; }
  const t = todayISO(), min = G().profile.start < t ? G().profile.start : t;
  if (!state.logDate) state.logDate = t;
  const iso = state.logDate, r = dayRow(iso) || {}, m = matchOn(iso), s = SEASON();
  if (!dayRow(iso)) { el.innerHTML = dayNav(iso, min, t) + '<p class="muted">Your sheet has no row for this day.</p>'; return; }
  let html = dayNav(iso, min, t);
  html += m ? matchSection(s, m) : trainingSection(s, iso);
  html += foodSection(iso);
  const ft = foodTotals(iso);
  const tog = (key, label, hint) => '<button type="button" class="toggle" data-toggle="'+key+'" aria-pressed="'+(r[key] === true)+'"><span><span class="lab">'+label+'</span>'+(hint?'<span class="hint">'+hint+'</span>':'')+'</span><span class="tick'+(r[key]===true?' on':'')+'">'+tickSvg+'</span></button>';
  const seg = (key, label, lo, hi) => '<div class="seg-wrap"><span class="lab">'+label+'</span><div class="seg" role="radiogroup" aria-label="'+label+'">' +
    [1,2,3,4,5].map(n => '<button type="button" role="radio" data-seg="'+key+'" data-v="'+n+'" aria-checked="'+(num(r[key])===n)+'">'+n+'</button>').join('') + '</div><div class="seg-labels"><span>'+lo+'</span><span>'+hi+'</span></div></div>';
  html += '<h2>The basics</h2><form id="dayform" autocomplete="off">' +
    '<div class="field"><label for="f-weight">Weight<span class="hint">kg, first thing</span></label><input id="f-weight" name="weight" inputmode="decimal" value="'+(num(r.weight)!==null?esc(r.weight):'')+'" placeholder="–"></div>' +
    '<div class="field"><label for="f-steps">Steps<span class="hint">From the Health app. Target '+stepTarget().toLocaleString('en-GB')+'</span></label><input id="f-steps" name="steps" inputmode="numeric" value="'+(num(r.steps)!==null?esc(r.steps):'')+'" placeholder="–"></div>' +
    tog('walk', 'Evening walk or extra training', '30 minutes or more. Counts as your movement for the day') +
    (ft.n ? '<div class="toggle" aria-live="polite"><span><span class="lab">Protein target</span><span class="hint">From your food log: '+g0(ft.protein)+' of '+proteinTarget()+' g</span></span><span class="tick'+(basics(iso).protein?' on':'')+'">'+tickSvg+'</span></div>'
      : tog('protein', 'Protein target hit', proteinTarget() + ' g. Ticks itself once your food log gets there')) +
    tog('bed', 'In bed by ' + bedBy() + ' last night', 'Sleep before the day counts towards it') +
    tog('cooked', 'Cooked dinner at home', '') +
    seg('mood', 'Mood', 'Very low', 'Very good') + seg('energy', 'Energy', 'Empty', 'Sharp') +
    '<div class="field"><label for="f-spend">Food spend<span class="hint">£ today. Budget £'+(num(S().foodBudget)||70)+' a week</span></label><input id="f-spend" name="spend" inputmode="decimal" value="'+(num(r.spend)!==null?esc(r.spend):'')+'" placeholder="–"></div>' +
    '<div class="field" style="display:block"><label for="f-notes">Notes</label><textarea id="f-notes" name="notes" placeholder="Anything worth remembering about today">'+esc(r.notes||'')+'</textarea></div>' +
    '<div class="savebar"><button class="btn wide" type="submit">Save day</button></div></form>';
  if (m && !m.result) {
    const ready = sessionReady(iso) && dayReady(iso);
    html += '<div class="whistle-box"><button class="btn wide whistle" data-whistle="'+m.k+'"'+(ready ? '' : ' disabled')+'>Blow the final whistle</button><p class="small muted">'+(ready ? 'Save the day first if you have changed anything.' : 'Needs the session, steps or walk, and mood and energy.')+'</p></div>';
  }
  el.innerHTML = html;
  state.draft = {walk: r.walk === true, protein: r.protein === true, bed: r.bed === true, cooked: r.cooked === true, mood: num(r.mood), energy: num(r.energy)};
}
function dayNav(iso, min, max){
  return '<div class="daynav"><button data-day="-1" aria-label="Previous day" '+(iso <= min ? 'disabled' : '')+'><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<div class="t">'+(iso === max ? 'Today' : fmtDay(iso))+'<small>'+(iso === max ? fmtDay(iso) : DAYNAME[dowOf(iso)])+'</small></div>' +
    '<button data-day="1" aria-label="Next day" '+(iso >= max ? 'disabled' : '')+'><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5l7 7-7 7"/></svg></button></div>';
}
function matchSection(s, m){
  const sess = G().sessions[m.date] || {};
  let html = '<div class="dayhead match"><span class="tag">'+esc(matchName(m))+'</span>'+derbyTag(s, m)+'<b>'+esc(fixtureTitle(s, m))+'</b><span class="muted small">'+(m.home ? 'Home' : 'Away')+', '+esc(E.phaseOf(m.k).name)+' '+dots(m.diff)+'</span></div>';
  if (m.result) return html + scoreboard(s, m, {cap: esc(summaryLine(m.result)) + ' <button class="link" data-report="'+m.k+'">Match report</button>'});
  const st = sessionStats(m.date);
  html += '<div class="sess">' + (sess.status ?
    '<div><b>Workout '+m.workout+': '+({full: 'full session', standard: 'standard session', floor: 'floor session', missed: 'missed'})[sess.status]+'</b><div class="muted small">'+(st.logged ? plural(st.logged, 'exercise') + ' logged' : 'No sets logged')+(st.pbs.length ? ', new best on ' + esc(st.pbs.join(', ').toLowerCase()) : '')+'</div></div><button class="btn small ghost" data-session="'+m.date+'">Edit</button>'
    : '<div><b>Team talk</b><div class="muted small">Rate your energy and the session sizes itself.</div></div><button class="btn small" data-session="'+m.date+'">Start</button>') + '</div>';
  return html;
}
function trainingSection(s, iso){
  const t = todayISO();
  if (s.status === 'ended') return '<div class="dayhead"><span class="tag">Off-season</span><b>Rest week</b><span class="muted small">No fixtures. Keep the basics ticking over.</span></div>';
  const nm = nextOpen();
  let html = '<div class="dayhead"><span class="tag">Training ground</span><b>No match today</b><span class="muted small">Rest or train lightly. Today\'s basics count towards your next match.</span></div>';
  if (iso === t && nm && nm.date !== t && iso >= s.start && typeof nm.k === 'number') html += '<p class="small"><button class="link" data-bring="'+nm.k+'">Went to the gym? Bring matchday '+(nm.k + 1)+' forward to today</button></p>';
  return html;
}
function connectHtml(){
  return '<div class="empty"><h2>Connect your sheet</h2><p class="muted">Daily logging reads and writes The Season: Engine. Add the web app address and token in settings.</p><button class="btn" data-view="settings">Open settings</button></div>';
}

/* ---------- League ---------- */
function renderLeague(){
  const s = SEASON(), tab = state.leagueTab;
  let html = '<div class="segtabs" role="tablist">' + [['table', 'Table'], ['fixtures', 'Fixtures'], ['round', 'Results']].map(([k, l]) => '<button role="tab" data-ltab="'+k+'" aria-selected="'+(tab === k)+'">'+l+'</button>').join('') + '</div>';
  if (tab === 'table') {
    html += '<h2>'+esc(divName(s))+', season '+s.n+'</h2><table class="lt"><thead><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>' + E.table(s).map(x => tableRow(s, x, false)).join('') + '</tbody></table>' +
      '<div class="key"><i class="k-up"></i>'+(s.tier === 0 ? 'Top three' : 'Promotion')+(s.tier > 0 ? '<i class="k-po"></i>Play-offs' : '')+(s.tier < 3 ? '<i class="k-down"></i>Relegation' : '')+'</div>' +
      '<p class="small muted">Top three go up'+(s.tier > 0 ? ', fourth to seventh play off for one more place' : '')+(s.tier < 3 ? ', bottom three go down' : '')+'.'+(s.tier === 3 ? ' League Two is the floor: there is no drop below it.' : '')+'</p>';
  } else if (tab === 'fixtures') {
    html += '<h2>Your fixtures</h2>' + s.matches.map(m => fixtureRow(s, m)).join('') + (poMatches(s).length ? '<h2>Play-offs</h2>' + poMatches(s).map(m => fixtureRow(s, m)).join('') : '');
  } else {
    const done = s.results.map((r, k) => r ? k : -1).filter(k => k >= 0);
    if (!done.length) html += '<p class="muted" style="margin-top:20px">No rounds played yet. Results from across the division appear after each final whistle.</p>';
    else { const k = state.roundPick != null && s.results[state.roundPick] ? state.roundPick : done[done.length - 1];
      html += '<div class="roundnav"><button data-round="'+(done[done.indexOf(k) - 1] != null ? done[done.indexOf(k) - 1] : '')+'" '+(done.indexOf(k) <= 0 ? 'disabled' : '')+' aria-label="Earlier round">‹</button><b>Round '+(k + 1)+'</b><button data-round="'+(done[done.indexOf(k) + 1] != null ? done[done.indexOf(k) + 1] : '')+'" '+(done.indexOf(k) >= done.length - 1 ? 'disabled' : '')+' aria-label="Later round">›</button></div>' + roundHtml(s, k); }
  }
  $('#v-league').innerHTML = html;
}
function fixtureRow(s, m){
  const r = m.result, t = todayISO();
  const when = m.date ? fmtDay(m.date) : 'TBC';
  const right = r ? '<span class="res">'+chip(r.pens ? (r.won ? 'W' : 'L') : r.outcome)+' <b>'+r.us+'–'+r.them+'</b></span>' : (m.date && m.date >= t && m.date !== t && typeof m.k === 'number' ? '<button class="link small" data-move="'+m.k+'">Move</button>' : m.date === t ? '<span class="tag small">Today</span>' : '');
  return '<div class="frow'+(r ? ' played' : '')+(isDerby(s, m) ? ' derby' : '')+'" '+(r ? 'data-report="'+m.k+'" role="button" tabindex="0"' : '')+'><span class="fk">'+(typeof m.k === 'number' ? m.k + 1 : m.k)+'</span><div class="fmid"><div>'+teamLine(s, m.opp)+' <span class="muted small">'+(m.neutral ? 'Wembley' : m.home ? 'H' : 'A')+'</span>'+derbyTag(s, m)+'</div><div class="muted small">'+when+', Workout '+m.workout+' '+dots(m.diff)+'</div></div>'+right+'</div>';
}
function roundHtml(s, k){
  return '<div class="round">' + s.rounds[k].map((p, j) => { const sc = s.results[k][j], mine = p[0] === 0 || p[1] === 0;
    return '<div class="rrow'+(mine ? ' me' : '')+'"><span class="rh">'+esc(teamClub(s, p[0]).short)+' '+badge(teamClub(s, p[0]).id, 18)+'</span><b>'+sc[0]+' – '+sc[1]+'</b><span class="ra">'+badge(teamClub(s, p[1]).id, 18)+' '+esc(teamClub(s, p[1]).short)+'</span></div>'; }).join('') + '</div>';
}

/* ---------- Club ---------- */
function renderClub(){
  const g = G(), s = SEASON(), c = myClub(), me = E.table(s).find(x => x.i === 0), r = ratings();
  const order = ['Engine','Strength','Fuel','Recovery','Mind','Discipline'];
  let html = '<div class="clubhead">'+badge(c.id, 64)+'<div><b>'+esc(c.name)+'</b><span class="muted">Manager: '+esc(g.profile.name)+(g.rival ? ', rival: '+esc(club(g.rival).short) : '')+'</span><span class="muted">'+esc(divName(s))+', season '+s.n+', focus: '+esc(E.FOCI[s.focus].name.toLowerCase())+'</span></div></div>';
  html += '<div class="stats four"><div class="stat"><div class="v">'+(s.matches.some(m => m.result) ? ord(me.pos) : '–')+'</div><div class="l">Position</div></div><div class="stat"><div class="v">'+me.pts+'</div><div class="l">Points</div></div><div class="stat"><div class="v">'+me.w+'-'+me.d+'-'+me.l+'</div><div class="l">W-D-L</div></div><div class="stat"><div class="v">'+(g.confidence == null ? 70 : g.confidence)+'</div><div class="l">Board</div></div></div>';
  html += '<h2>Manager card</h2><div class="card '+r.tier+'" role="img" aria-label="Manager card: overall '+r.overall+'"><div class="head"><div><div class="ovr">'+r.overall+'</div><div class="tier">'+r.tier[0].toUpperCase()+r.tier.slice(1)+'</div></div>'+badge(c.id, 50)+'</div>' +
    '<div class="nm">'+esc(g.profile.name)+'</div><div class="club">'+esc(c.short)+', '+esc(divName(s))+'</div><div class="attrs">' + order.map(k => '<div class="attr"><b>'+r.attrs[k]+'</b><span>'+k+'</span></div>').join('') + '</div></div>' +
    '<p class="small muted" style="text-align:center;margin-top:12px">Ratings move with the last two to four weeks. Silver from 60, gold from 75.</p>';
  html += '<div class="row-btns"><button class="btn ghost" data-view="boardroom">Boardroom</button><button class="btn ghost" data-view="medical">Medical room</button><button class="btn ghost" data-library>Exercise library</button><button class="btn ghost" data-openfocus>Change focus</button>'+(g.rival ? '' : '<button class="btn ghost" data-rival>Choose a rival</button>')+'</div>';
  html += '<h2>Trophy cabinet</h2>' + trophies().sort((a, b) => (b.won ? 1 : 0) - (a.won ? 1 : 0)).map(x => '<div class="trophy'+(x.won ? '' : ' locked')+'">'+cupSvg(!!x.won)+'<div><div class="tn">'+esc(x.name)+'</div><div class="th">'+(x.won ? 'Won '+fmtDay(x.won) : esc(x.how))+'</div></div></div>').join('');
  const past = g.seasons.filter(x => x.final);
  if (past.length) html += '<h2>History</h2>' + past.map(x => '<div class="hrow"><b>Season '+x.n+'</b><span>'+esc(divName(x))+'</span><span>'+ord(x.final.pos)+', '+x.final.pts+' pts</span><span class="muted">'+({up: 'Promoted', down: 'Relegated', champions: 'Champions', top: 'Top three'}[x.final.zone] || '')+'</span></div>').join('');
  const ph = s.status === 'live' && nextOpen() ? E.phaseOf(nextOpen().k) : null;
  html += '<h2>The programme</h2><p>'+(ph ? '<b>'+esc(ph.name)+'.</b> '+esc(ph.aim) : 'Off-season.')+'</p><p class="muted small">Workouts A and B alternate on matchdays. Big games line up with the heavy phases; the weakest opponents arrive in the winter-break deload.</p>' +
    '<details class="explain"><summary>How a match is decided</summary><p class="small">Each matchday gets a performance score out of 100 from everything you logged. This season\'s focus sets the weights:</p><dl>' +
    Object.entries(E.FOCI[s.focus].w).map(([k, w]) => '<dt>'+PART[k].label+': '+w+'</dt><dd>'+({gym: 'Full session 85%, standard 75%, floor 40%, missed 0 and an automatic defeat. Logging most of your sets adds 10%. '+(progressMode() === 'form' ? 'This season the last 5% is for logging reps in reserve: form and honesty over heavy weights.' : 'Now you have been promoted, the last 5% is for a new best.'), fuel: 'Protein target (half of it), calories within about 12% of your target, at least two foods logged, and a home-cooked dinner.', move: 'Steps against your target, or an evening walk or extra training.', rest: 'In bed by '+bedBy()+' the night before.', check: 'Weigh-in, plus mood and energy.', prep: 'How many of the four daily basics you hit on the training days since your last match.'})[k]+'</dd>').join('') +
    '</dl><p class="small">The opponent sets the bar: weaker sides need less, the best teams need a near-perfect day, and away games are a little harder. A small amount of luck decides the close ones. Goals are credited to what you did well; goals against come from what slipped.</p></details>';
  html += '<div class="row-btns" style="margin-top:26px"><button class="btn ghost" data-view="settings">Settings</button></div>';
  $('#v-club').innerHTML = html;
}
const cupSvg = on => '<svg viewBox="0 0 28 28" fill="none" stroke="'+(on?'#FFB547':'#93A6B5')+'" stroke-width="1.8"><path d="M8 4h12v6a6 6 0 0 1-12 0z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M20 6h4v2a4 4 0 0 1-4 4M14 16v4M9 24h10M11 20h6v4h-6z"/></svg>';

/* ---------- Settings ---------- */
function renderSettings(){
  const c = state.cfg, q = state.queue.length, b = state.backup;
  const bmsg = {ok: 'Your club is backed up to the sheet.', script: 'The sheet script needs updating before your club can be backed up. Until then it is saved on this phone only.', pending: 'Backup waiting for a connection.', error: 'The last backup failed. It will retry on the next sync.'}[b] || 'Your club is saved on this phone.';
  $('#v-settings').innerHTML = '<form class="set" id="setform"><h2 style="margin-top:12px">Settings</h2>' +
    (started() ? '<label for="s-name">Manager name</label><input id="s-name" name="name" value="'+esc(G().profile.name)+'" autocomplete="name">' : '') +
    '<label for="s-url">Web app address</label><input id="s-url" name="url" value="'+esc(c.url)+'" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec">' +
    '<label for="s-token">Token</label><input id="s-token" name="token" value="'+esc(c.token)+'" autocapitalize="off" spellcheck="false">' +
    '<p>Both stay on this phone. '+esc(bmsg)+'</p>' + (q ? '<p>'+plural(q, 'change')+' waiting to sync.</p>' : '') +
    '<div class="row-btns"><button class="btn" type="submit">Save and sync</button><button class="btn ghost" type="button" data-view="'+(started() ? 'club' : 'home')+'">Back</button></div></form>' +
    (state.demo ? '<h2>Demo mode</h2><p class="muted small">A fresh club for showing someone the app. Nothing in it is saved to your sheet or calendar. Ending the demo brings your own club back exactly as it was.</p><button class="btn" type="button" data-demo="end">End the demo</button>'
      : '<h2>Demo</h2><p class="muted small">Start a fresh club to show someone how it works, with today as the first matchday. Nothing is saved to your sheet or calendar, and your own club comes back when you end it.</p><button class="btn ghost" type="button" data-demo="start">Start a demo</button>') +
    (started() && !state.demo ? '<h2>Start again</h2><p class="muted small">Clears your club, seasons and board minutes. Your daily log in the sheet is not touched.</p><button class="btn ghost danger" data-reset="'+(state.resetArm ? 'go' : 'arm')+'">'+(state.resetArm ? 'Tap again to clear everything' : 'Start a new career')+'</button>' : '');
}

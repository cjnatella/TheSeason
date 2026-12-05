/* The Season: rendering, navigation, events and start-up. */
'use strict';

function show(view){
  state.view = view;
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + view);
  document.querySelectorAll('.tabs button').forEach(b => { if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.body.classList.toggle('on-home', view === 'home');
  if (window.Scene3D && Scene3D.ok) Scene3D.setVisible(view === 'home');
  render(); window.scrollTo(0, 0);
}
function render(){
  migrate(); status(); header();
  document.body.classList.toggle('on-home', state.view === 'home');
  if (started() && state.ob) { state.ob = null; document.body.classList.remove('onboarding'); $('#ob').hidden = true; }
  if (!started()) {
    if (state.view === 'settings') { document.body.classList.remove('onboarding'); $('#ob').hidden = true; return renderSettings(); }
    if (!state.ob) startOnboarding();
    return;
  }
  const settled = settleOld();
  if (settled.length) { const r = settled[settled.length - 1]; toast((settled.length > 1 ? plural(settled.length, 'match') + ' settled from what was logged.' : 'Matchday settled from what was logged: ') + (settled.length === 1 ? ({W: 'won ', D: 'drew ', L: 'lost '})[r.outcome] + r.us + '–' + r.them + '.' : '')); }
  const v = state.view;
  const fn = {home: renderHome, today: renderToday, league: renderLeague, club: renderClub, settings: renderSettings, boardroom: renderBoardroom, medical: renderMedical}[v] || renderHome;
  fn();
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-report]'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.view) { if (d.view === 'today') state.logDate = null; closeSheetQuiet(); return show(d.view); }
  if (b.id === 'gear') return show('settings');
  if (b.id === 'sheet-close' || 'close' in d) return closeSheet();
  // onboarding
  if (d.ob === 'next') return obNext();
  if (d.ob === 'back') { obCollect(); state.ob.step--; return renderOnboarding(); }
  if (d.ob === 'sign') return obSign();
  if (d.obday) { toggleDay(state.ob.days, d.obday, 4); return renderOnboarding(); }
  // matchday
  if (d.session) return startSession(d.session);
  if (d.logday) { state.logDate = d.logday; return show('today'); }
  if (d.energy) { const n = Number(d.energy); Object.assign(state.sess, {energy: n, size: sizeFor(n), step: 'plan'}); return renderSession(); }
  if ('reenergy' in d) { state.sess.step = 'energy'; return renderSession(); }
  // exercise choice and the gym coach
  if (d.kit) return setKit(d.kit);
  if (d.swap) { state.sess.swapOpen = state.sess.swapOpen === d.swap ? null : d.swap; return renderSession(); }
  if (d.swappick) return pickSwap(d.swappick);
  if (d.usual) return makeUsual(d.usual);
  if (d.coach) return openCoach(d.coach, {slot: d.slot || ''});
  if (d.coachview) return coachView(d.coachview);
  if (d.coachuse) return coachUse(d.coachuse);
  if ('coachclose' in d) return closeCoach();
  if ('library' in d) return openLibrary();
  if ('openfocus' in d) return openFocus();
  if (d.setfocus) return applyFocus(d.setfocus);
  if (d.logsets) { state.sess.sets[d.logsets] = Array.from({length: Number(d.n)}, () => ({weight: '', reps: '', rir: ''})); return renderSession(); }
  if (d.sstatus) return saveSession(d.sstatus);
  if (d.whistle) return whistle(keyOf(d.whistle));
  if ('skip' in d) return revealDone();
  if (d.report) return openReport(keyOf(d.report));
  if (d.press !== undefined && d.ans !== undefined) return answerPress(keyOf(d.press), Number(d.ans));
  if ('rival' in d) return openRival();
  if ('rivalsave' in d) return saveRival();
  if (d.pbday) { state.pb.pick = d.pbday; return renderPoBook(); }
  if ('pbsave' in d) return savePoBook();
  if (d.cup) return cupChoice(d.cup);
  if (d.move) return openMove(Number(d.move));
  if (d.mvday) { state.mv.pick = d.mvday; return renderMove(); }
  if ('mvsave' in d) return saveMove();
  if (d.bring) return bringForward(Number(d.bring));
  // board
  if (d.board) return openBoard(d.board);
  if (d.bm === 'next') return bmNext();
  if (d.bm === 'book') return bookDays();
  if (d.bmrate) { state.bm.rating = Number(d.bmrate); return renderBoard(); }
  if (d.bmbody) { state.bm.body = Number(d.bmbody); return renderBoard(); }
  if (d.bmday) { toggleDay(state.bm.days, d.bmday, 4); return renderBoard(); }
  if (d.minutes) return openMinutes(Number(d.minutes));
  // seasons
  if ('review' in d) return openReview();
  if ('preseason' in d) return openPreseason();
  if (d.focus) { state.ps.focus = d.focus; return renderPreseason(); }
  if (d.ps === 'next') return psNext();
  if (d.ps === 'go') return psGo();
  if (d.psday) { toggleDay(state.ps.days, d.psday, 4); return renderPreseason(); }
  // league
  if (d.ltab) { state.leagueTab = d.ltab; return renderLeague(); }
  if (d.round !== undefined && d.round !== '') { state.roundPick = Number(d.round); return renderLeague(); }
  // food
  if (d.addfood) return openFood(d.addfood);
  if (d.delfood) return deleteFood(Number(d.delfood));
  if (d.pick !== undefined && state.food) { const F = state.food, f = F.list[Number(d.pick)]; if (!f) return;
    F.pick = f; F.delArm = null; if (F.mode === 'book' || f.recipe) { F.step = 'recipe'; return renderFood(); }
    Object.assign(F, {step: 'amount', servings: 1, grams: f.per100 ? (f.servingG || 100) : 100}); return renderFood(); }
  if ('canteenbook' in d) return openBook();
  if ('kcreate' in d) return openCreate();
  if (d.kedit) return openCreate(d.kedit);
  if (d.kdel) return deleteMine(d.kdel);
  if ('kback' in d) { const F = state.food; F.step = F.edit ? 'recipe' : F.mode === 'book' ? 'book' : 'search'; F.edit = null; return renderFood(); }
  if (d.kkind) return setKind(d.kkind);
  if (d.kmeal) return toggleKMeal(d.kmeal, b);
  if (d.bookf) { state.food.filter = d.bookf; return renderFood(); }
  if ('allfoods' in d) { state.food.all = !state.food.all; return renderFoodResults(); }
  if ('recipeview' in d) { state.food.step = 'recipe'; return renderFood(); }
  if ('recipeadd' in d && state.food) { const F = state.food, f = F.pick; Object.assign(F, {step: 'amount', servings: 1, grams: f.per100 ? (f.servingG || 100) : 100}); return renderFood(); }
  if ('offsearch' in d) return searchOFF();
  if ('quickadd' in d) { state.food.step = 'quick'; return renderFood(); }
  if ('foodback' in d) { const F = state.food; F.step = F.mode === 'book' ? (F.step === 'amount' && F.pick ? 'recipe' : 'book') : 'search'; F.delArm = null; return renderFood(); }
  if (d.meal && state.food) { state.food.meal = d.meal; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.meal === state.food.meal)); const a = document.querySelector('[data-addit], [data-recipeadd], #qaform [type=submit]'); if (a) a.textContent = 'Add to ' + state.food.meal.toLowerCase(); return; }
  if (d.step && state.food) { state.food.servings = Math.max(0.5, Math.round((state.food.servings + Number(d.step))*2)/2); return renderFood(); }
  if (d.grams) { state.food.grams = Number(d.grams); return renderFood(); }
  if ('addit' in d) { const F = state.food, f = F.pick, t = amountTotals(); if (!(t.protein >= 0) || (f.per100 && !(num(F.grams) > 0))) { toast('Enter an amount first.'); return; }
    const sv = $('#fsave'); const save = sv && sv.checked && f.per100 ? {food: f.food, per100: true, servingG: f.servingG || null, protein: f.protein, kcal: f.kcal} : null;
    return commitFood({meal: F.meal, food: f.food, servings: t.servings, serving: t.serving, protein: Math.round(t.protein*10)/10, kcal: Math.round(t.kcal), source: f.source}, save); }
  // day log
  if (d.day) { state.logDate = addDays(state.logDate, Number(d.day)); return renderToday(); }
  if (d.toggle) { const k = d.toggle; state.draft[k] = !state.draft[k]; b.setAttribute('aria-pressed', state.draft[k]); b.querySelector('.tick').classList.toggle('on', state.draft[k]); return; }
  if (d.seg) { const k = d.seg, v = Number(d.v); state.draft[k] = state.draft[k] === v ? null : v; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', Number(x.dataset.v) === state.draft[k])); return; }
  // settings
  if (d.demo === 'start') { enterDemo('local-' + Date.now(), null, null); toast('Demo started. Nothing is saved to your sheet.'); return show('home'); }
  if (d.demo === 'end') { exitDemo(); toast('Demo ended. Your club is back.'); show('home'); return refresh(true); }
  if (d.reset === 'arm') { state.resetArm = true; return renderSettings(); }
  if (d.reset === 'go') { state.resetArm = false; state.game = {cleared: true, rev: (G() && G().rev || 0) + 1, kitchen: G() && G().kitchen || undefined}; LS.set('game', state.game); pushGame(); state.ob = null; return show('home'); }
});
function closeSheetQuiet(){ if (state.sheet) { $('#sheet').classList.remove('open'); clearInterval(state.rvTimer); state.sheet = null; state.sess = null; state.food = null; state.bm = null; state.ps = null; } }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.coach) return closeCoach();
  if (e.key === 'Escape' && state.sheet) closeSheet();
  if (e.key === 'Enter' && e.target.id === 'fq') { e.preventDefault(); searchOFF(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-report][role=button]')) { e.preventDefault(); openReport(Number(e.target.dataset.report)); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'fq') { state.food.q = el.value; state.food.off = []; state.food.offState = ''; renderFoodResults(); return; }
  if (el.id === 'fg') { state.food.grams = el.value.replace(',', '.'); const t = amountTotals(); $('#adds').innerHTML = 'Adds <b>'+g0(t.protein)+' g protein</b>, '+g0(t.kcal)+' kcal'; return; }
  if (el.dataset.set && state.sess) state.sess.sets[el.dataset.set][Number(el.dataset.i)][el.dataset.k] = el.value.trim().replace(',', '.');
});
document.addEventListener('change', e => {
  if (e.target.id === 'ob-club') { state.ob.club = e.target.value; if (state.ob.rival === state.ob.club) state.ob.rival = ''; renderOnboarding(); }
  if (e.target.id === 'ob-rival') { state.ob.rival = e.target.value; renderOnboarding(); }
});
// the walk-out plays the first time you open the team talk on a matchday
function startSession(iso){
  const m = matchOn(iso), key = 'walkout:' + iso;
  if (m && !m.result && iso === todayISO() && window.Scene3D && Scene3D.ok && !G().seen[key]) {
    G().seen[key] = 1; saveGame();
    const s = SEASON(), me = clubInfo(myClub(), {isUser: true}), opp = clubInfo(teamClub(s, m.opp));
    return Scene3D.play('walkout', {home: m.home ? me : opp, away: m.home ? opp : me, label: (m.neutral ? 'Wembley, ' : '') + matchName(m) + (isDerby(s, m) ? ', derby day' : '')}).then(() => openSession(iso));
  }
  openSession(iso);
}
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'dayform') return saveDay(e.target);
  if (e.target.id === 'measform') return saveMeasures(e.target);
  if (e.target.id === 'kform') return saveCreate(e.target);
  if (e.target.id === 'qaform') {
    const f = new FormData(e.target), p = num(String(f.get('protein')).replace(',', '.')), k = num(f.get('kcal')) || 0;
    const name = String(f.get('food')||'').trim(), serving = String(f.get('serving')||'').trim() || '1 serving';
    if (!name || p === null) { toast('Add a name and the protein.'); return; }
    return commitFood({meal: state.food.meal, food: name, servings: 1, serving, protein: p, kcal: k, source: 'Quick add'}, f.get('save') ? {food: name, serving, protein: p, kcal: k} : null);
  }
  if (e.target.id === 'setform') {
    const f = new FormData(e.target);
    state.cfg = {name: String(f.get('name') || state.cfg.name || '').trim(), url: String(f.get('url')||'').trim(), token: String(f.get('token')||'').trim()};
    LS.set('cfg', state.cfg);
    if (started() && f.get('name')) { G().profile.name = String(f.get('name')).trim(); saveGame(); }
    toast('Settings saved'); show(started() ? 'club' : 'home'); refresh();
  }
});
window.addEventListener('online', () => refresh(true));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && (!D() || Date.now() - Date.parse(D().fetchedAt) > 5*60000)) refresh(true);
});

/* ---------- start ---------- */
(function setupFromLink(){
  const h = location.hash;
  if (!h.startsWith('#setup')) return;
  const p = new URLSearchParams(h.slice(h.indexOf('?')+1));
  if (p.get('url') && p.get('token')) {
    state.cfg = {url: p.get('url'), token: p.get('token'), name: p.get('name') || state.cfg.name || ''};
    LS.set('cfg', state.cfg);
    setTimeout(() => toast('Connected to your sheet'), 400);
  }
  history.replaceState(null, '', location.pathname);
})();
render();
refresh(true);
if (window.Scene3D) initScene(); else window.addEventListener('scene3d-ready', () => { initScene(); if (state.view === 'home') render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');

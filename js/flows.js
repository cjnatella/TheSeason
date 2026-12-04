/* The Season: step-by-step flows. Onboarding, session, food, board meeting, final whistle, reports, season changeover. */
'use strict';

function openSheet(kind, crumb){ state.sheet = kind; $('#sheet-crumb').textContent = crumb || ''; const sh = $('#sheet'); sh.classList.add('open'); sh.scrollTop = 0; }
function closeSheet(){
  const was = state.sheet;
  $('#sheet').classList.remove('open'); clearInterval(state.rvTimer); state.sheet = null; state.sess = null; state.food = null; state.bm = null; state.ps = null; render();
  if (was === 'reveal' && state.celebrate && window.Scene3D && Scene3D.ok) { const c = state.celebrate; state.celebrate = null; Scene3D.play('celebrate', c); }
}
function sheetBody(html){ $('#sheet-body').innerHTML = html; }
function segHtml(key, val, lo, hi){ return '<div class="seg" role="radiogroup">' + [1,2,3,4,5].map(n => '<button type="button" role="radio" data-'+key+'="'+n+'" aria-checked="'+(val === n)+'">'+n+'</button>').join('') + '</div><div class="seg-labels"><span>'+lo+'</span><span>'+hi+'</span></div>'; }
function dayChips(attr, from, to, picked, max){
  let html = '<div class="daychips">';
  for (let d = from; d <= to; d = addDays(d, 1)) { const on = picked.indexOf(d) >= 0; html += '<button type="button" data-'+attr+'="'+d+'" aria-pressed="'+on+'"><span>'+DOW[dowOf(d)]+'</span><b>'+dateOf(d).getDate()+'</b></button>'; }
  return html + '</div><p class="small muted">'+plural(picked.length, 'matchday')+' picked'+(max ? ', up to '+max : '')+'.'+(picked.length === 0 ? ' No matches: an international break.' : picked.length < 3 ? ' A light week.' : '')+'</p>';
}
function toggleDay(list, d, max){ const i = list.indexOf(d); if (i >= 0) list.splice(i, 1); else if (list.length < max) list.push(d); else toast('Four matchdays a week is the limit.'); list.sort(); }

/* ---------- onboarding ---------- */
function startOnboarding(){
  state.ob = {step: 0, name: (state.cfg.name || '').trim(), club: '', rival: '', height: '', weight: '', waist: '', chest: '', biceps: '', quads: '', goal: '', days: state.demo ? [todayISO()] : []};
  renderOnboarding();
}
function clubSelect(id, val, exclude){
  return '<select class="obin" id="'+id+'"><option value="">Choose a club</option>' + TIERS.map((tn, ti) => '<optgroup label="'+tn+'">' + CLUBS.filter(x => x.tier === ti && x.id !== exclude).slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => '<option value="'+x.id+'"'+(x.id === val ? ' selected' : '')+'>'+esc(x.name)+'</option>').join('') + '</optgroup>').join('') + '</select>';
}
function renderOnboarding(){
  const o = state.ob, el = $('#ob'), t = todayISO();
  document.body.classList.add('onboarding'); el.hidden = false;
  const dotsRow = '<div class="obdots">' + [0,1,2,3,4,5,6].map(i => '<i'+(i <= o.step ? ' class="on"' : '')+'></i>').join('') + '</div>';
  const back = o.step > 0 ? '<button type="button" class="link small" data-ob="back">Back</button>' : '';
  const kick = n => '<p class="kicker">Step '+n+' of 5</p>';
  let body = '';
  if (o.step === 0) body = '<p class="kicker">The Season</p><h1>You\'re the new manager.</h1>' +
    '<p>Pick a club. Wherever they are now, they start in League Two. Each season is 38 matches; every gym day is a matchday.</p>' +
    '<ul class="obl"><li><b>Matchdays</b> are your 3 or 4 gym days a week. The score is released once the day is logged.</li><li><b>Everything counts:</b> the session, protein and calories, steps, sleep and checking in. The days in between are training days that set up the next match.</li><li><b>The table</b> fills in with real clubs. The top three go up; fourth to seventh go into the play-offs.</li><li><b>Every Sunday</b> the board meets: you review the week, book next week\'s matchdays and hear their verdict.</li></ul>' +
    '<button class="btn wide" data-ob="next">Take the job</button>';
  if (o.step === 1) body = kick(1) + '<h1>Name on the office door</h1><label class="oblab" for="ob-name">Your name</label><input class="obin" id="ob-name" value="'+esc(o.name)+'" autocomplete="given-name" autocapitalize="words"><button class="btn wide" data-ob="next">Next</button>';
  if (o.step === 2) { const c = o.club ? club(o.club) : null;
    body = kick(2) + '<h1>Choose your club</h1><label class="oblab" for="ob-club">Club</label>' + clubSelect('ob-club', o.club) +
      (c ? '<div class="obclub">'+badge(c.id, 64)+'<div><b>'+esc(c.name)+'</b><span class="muted">'+(c.tier === 3 ? 'Already in League Two, so no culture shock.' : 'Currently in the ' + TIERS[c.tier] + '. In your career they start in League Two and have to climb.')+'</span></div></div>' : '') +
      '<button class="btn wide" data-ob="next"'+(c ? '' : ' disabled')+'>Next</button>'; }
  if (o.step === 3) { const r = o.rival ? club(o.rival) : null;
    body = kick(3) + '<h1>Name your rival</h1><p>They follow you into every division. Derby days count double with the board.</p><label class="oblab" for="ob-rival">Rival</label>' + clubSelect('ob-rival', o.rival, o.club) +
      (r ? '<div class="obclub">'+badge(r.id, 64)+'<div><b>'+esc(r.name)+'</b><span class="muted">Circle the dates.</span></div></div>' : '') +
      '<button class="btn wide" data-ob="next"'+(r ? '' : ' disabled')+'>Next</button>'; }
  if (o.step === 4) { const st = S(); if (o.height === '') o.height = num(st.heightCm) || ''; if (o.weight === '') o.weight = num(st.startWeight) || ''; if (o.goal === '') o.goal = num(st.goalWeight) || '';
    body = kick(4) + '<h1>The medical</h1><p class="muted">Your starting point. Only you and your sheet see these.</p>' +
      '<div class="two"><div><label class="oblab" for="ob-h">Height, cm</label><input class="obin" id="ob-h" inputmode="decimal" value="'+esc(o.height)+'"></div><div><label class="oblab" for="ob-w">Weight, kg</label><input class="obin" id="ob-w" inputmode="decimal" value="'+esc(o.weight)+'"></div></div>' +
      '<div class="two"><div><label class="oblab" for="ob-g">Goal weight, kg</label><input class="obin" id="ob-g" inputmode="decimal" value="'+esc(o.goal)+'"></div><div><label class="oblab" for="ob-waist">Waist, in</label><input class="obin" id="ob-waist" inputmode="decimal" value="'+esc(o.waist)+'"></div></div>' +
      '<div class="three"><div><label class="oblab" for="ob-chest">Chest, in</label><input class="obin" id="ob-chest" inputmode="decimal" value="'+esc(o.chest)+'"></div><div><label class="oblab" for="ob-biceps">Biceps, in</label><input class="obin" id="ob-biceps" inputmode="decimal" value="'+esc(o.biceps)+'"></div><div><label class="oblab" for="ob-quads">Quads, in</label><input class="obin" id="ob-quads" inputmode="decimal" value="'+esc(o.quads)+'"></div></div>' +
      '<p class="small muted">Tape measurements are optional; add any you have. Waist halfway between bottom rib and hip bone; chest across the nipples; biceps flexed; quads halfway up the thigh.</p><button class="btn wide" data-ob="next">Next</button>'; }
  if (o.step === 5) body = kick(5) + '<h1>First matchdays</h1><p>Which days will you train at the gym this week? From next week you\'ll pick them at the Sunday board meeting.</p>' + dayChips('obday', t, weekEnd(t), o.days, 4) + '<button class="btn wide" data-ob="next">Next</button>';
  if (o.step === 6) { const c = club(o.club);
    body = '<p class="kicker">The contract</p><div class="contract" id="contract">'+badge(c.id, 72)+'<h1>'+esc(c.name)+'</h1><p>Manager: <b>'+esc(o.name)+'</b></p><p>Division: League Two, 38 matches</p><p>Objective: promotion. Top three, or win the play-offs.</p><p>Rival: '+esc(club(o.rival).short)+'</p><p>Season focus: form and consistency, losing fat while keeping muscle</p><p>'+(o.days.length ? 'First match: ' + fmtDay(o.days[0]) : 'First matchdays booked at Sunday\'s board meeting')+'</p>' +
      '<div class="sigline"><span class="sig" id="sig">'+esc(o.name)+'</span><svg class="pen" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 34l4-12L28 4l8 8-18 18z" fill="#1B2530"/><path d="M6 34l4-12 8 8z" fill="#C9A44C"/></svg></div><p class="small" style="margin-top:4px">Signed, manager</p></div>' +
      '<button class="btn wide" data-ob="sign">Sign the contract</button>'; }
  const demoNote = state.demo ? '<p class="small muted" style="margin-top:18px">Demo mode: nothing is saved to your sheet or calendar. <button type="button" class="link small" data-demo="end">End the demo</button></p>' : '';
  el.innerHTML = '<div class="obwrap">' + dotsRow + body + '<p style="margin-top:14px">'+back+'</p>' + demoNote + '</div>';
}
function obCollect(){
  const o = state.ob, v = id => { const x = document.getElementById(id); return x ? x.value.trim().replace(',', '.') : ''; };
  if (o.step === 1) o.name = v('ob-name');
  if (o.step === 2) o.club = v('ob-club');
  if (o.step === 3) o.rival = v('ob-rival');
  if (o.step === 4) { o.height = v('ob-h'); o.weight = v('ob-w'); o.waist = v('ob-waist'); o.goal = v('ob-g'); o.chest = v('ob-chest'); o.biceps = v('ob-biceps'); o.quads = v('ob-quads'); }
}
function obNext(){
  const o = state.ob; obCollect();
  if (o.step === 1 && !o.name) return toast('Add your name.');
  if (o.step === 2 && !club(o.club)) return toast('Choose a club.');
  if (o.step === 3 && (!club(o.rival) || o.rival === o.club)) return toast('Choose a rival.');
  if (o.step === 4) {
    const h = num(o.height), w = num(o.weight), g = num(o.goal);
    if (!(h >= 120 && h <= 230)) return toast('Height in centimetres, please.');
    if (!(w >= 40 && w <= 250)) return toast('Weight in kilograms, please.');
    if (!(g >= 40 && g <= 250)) return toast('Add a goal weight in kilograms.');
    for (const k of ['waist', 'chest', 'biceps', 'quads']) if (o[k] !== '' && !(num(o[k]) >= 6 && num(o[k]) <= 80)) return toast(k[0].toUpperCase() + k.slice(1) + ' in inches, please.');
  }
  o.step++; renderOnboarding(); window.scrollTo(0, 0);
}
async function obSign(){
  const o = state.ob, t = todayISO();
  const btn = document.querySelector('[data-ob=sign]'); if (btn) btn.disabled = true;
  const ct = $('#contract'); if (ct) ct.classList.add('signing');
  if (window.Scene3D) Scene3D.sound('pen');
  await new Promise(r => setTimeout(r, 1700));
  const profile = {name: o.name, club: o.club, height: num(o.height), startWeight: num(o.weight), startWaist: num(o.waist), goalWeight: num(o.goal), start: t};
  newGame(profile);
  G().rival = o.rival; migrate();
  startSeason({tier: 3, start: t, focus: 'composition'});
  if (o.days.length) setDays(t, weekEnd(t), o.days);
  const m = {date: t, weight: profile.startWeight};
  ['waist', 'chest', 'biceps', 'quads'].forEach(k => { if (num(o[k])) m[k] = num(o[k]); });
  G().measures.push(m);
  state.cfg.name = o.name; LS.set('cfg', state.cfg);
  saveGame(); pushProfile(); if (o.days.length) syncCalendar(t, weekEnd(t));
  state.ob = null; document.body.classList.remove('onboarding'); $('#ob').hidden = true; $('#ob').innerHTML = '';
  show('home');
  if (window.Scene3D && Scene3D.ok) { updateCampus(); await Scene3D.play('contract', {club: myClub().name, code: myClub().code, name: o.name}); }
  toast('Contract signed. Welcome to ' + myClub().short + '.');
}
function pushProfile(){
  if (!state.cfg.url) return;
  const p = G().profile;
  api('POST', {action: 'profile', profile: {height: p.height, startWeight: p.startWeight, goalWeight: p.goalWeight}}).then(d => { setData(d); render(); }).catch(() => {});
}

/* ---------- session (team talk) ---------- */
const ENERGY = ['Running on empty', 'Low', 'Fine', 'Good', 'Sharp'];
const sizeFor = e => e >= 4 ? 'Full' : e >= 2 ? 'Standard' : 'Floor';
function openSession(iso){
  const m = matchOn(iso); if (!m) return;
  const prev = G().sessions[iso] || {};
  state.sess = {iso, k: m.k, energy: prev.energy || null, size: prev.size || null, sets: JSON.parse(JSON.stringify(prev.sets || {})), step: prev.energy ? 'plan' : 'energy'};
  openSheet('session', fmtDay(iso) + ', ' + matchName(m).toLowerCase());
  renderSession();
}
function renderSession(){
  const S_ = state.sess, s = SEASON(), m = findMatch(S_.k);
  if (S_.step === 'energy') {
    sheetBody('<h3 id="sheet-title">Team talk</h3><p class="muted">'+esc(fixtureTitle(s, m))+'. How is your energy right now? It picks the size of today\'s session.</p><div class="energy">' +
      [5,4,3,2,1].map(n => '<button data-energy="'+n+'"><b>'+n+'</b><span>'+ENERGY[n-1]+'<br><span class="small muted">'+sizeFor(n)+' session</span></span></button>').join('') + '</div>');
    return;
  }
  const p = E.programme(s.focus, m.k, m.workout, S_.size, m.diff);
  S_.planned = p.exercises.filter(e => !e.timed).length;
  const rows = p.exercises.map(e => {
    const open = S_.sets[e.name], gd = e.timed ? null : guideFor(e, S_.iso);
    return '<div class="ex"><div class="ex-top"><span class="ex-name">'+esc(e.name)+'</span><span class="ex-rx">'+esc(e.rx)+'</span></div><div class="ex-prog">'+esc(e.progress)+'</div>' + (gd ? '<div class="guide">'+esc(gd.text)+'</div>' : '') +
      (e.timed ? '' : open ? '<div class="sethead"><span></span><span>kg</span><span>Reps</span><span>Reps left</span></div><div class="sets">' + open.map((r, i) => '<div class="setrow"><span>Set '+(i+1)+'</span>' + ['weight','reps','rir'].map(k2 => '<input inputmode="decimal" aria-label="Set '+(i+1)+' '+k2+'" data-set="'+esc(e.name)+'" data-i="'+i+'" data-k="'+k2+'" value="'+esc(r[k2])+'"'+(k2 === 'weight' && gd && gd.weight ? ' placeholder="'+gd.weight+'"' : '')+'>').join('') + '</div>').join('') + '</div>'
        : '<button class="link small" style="margin-top:8px" data-logsets="'+esc(e.name)+'" data-n="'+e.sets+'">Log sets</button>') + '</div>';
  }).join('');
  const st = S_.size === 'Full' ? 'full' : S_.size === 'Standard' ? 'standard' : 'floor';
  sheetBody('<h3 id="sheet-title">Workout '+m.workout+'</h3><span class="size">'+S_.size+' session, energy '+S_.energy+'</span> <button class="link small" data-reenergy style="margin-left:8px">Change</button>' +
    '<p class="phase"><b>'+esc(p.phase.name)+'.</b> '+esc(p.note)+'</p><p class="small muted">Warm up for 5 minutes on a bike or an incline walk first.</p>' + rows +
    (p.finisher ? '<div class="ex"><div class="ex-top"><span class="ex-name">Finisher</span></div><div class="ex-prog">'+esc(p.finisher)+'</div></div>' : '') +
    (S_.size === 'Floor' ? '<p class="small muted" style="margin-top:10px">'+esc(p.floorAlt)+'</p>' : '') +
    '<h2>How did it go?</h2><div class="results">' +
      '<button class="btn" data-sstatus="'+st+'">Session done<small>'+S_.size+'</small></button>' +
      (st !== 'floor' ? '<button class="btn ghost" data-sstatus="floor">Floor session instead<small>Something beats nothing</small></button>' : '') +
      '<button class="btn ghost" data-sstatus="missed">Missed it<small>An automatic defeat</small></button></div>');
}
function saveSession(status){
  const S_ = state.sess, m = findMatch(S_.k);
  G().sessions[S_.iso] = Object.assign(G().sessions[S_.iso] || {}, {k: S_.k, workout: m.workout, energy: S_.energy, size: S_.size, status, sets: S_.sets, planned: S_.planned});
  saveGame(); closeSheet();
  toast(status === 'missed' ? 'Logged as missed.' : 'Session in. Now log the rest of the day.');
}

/* ---------- food (search, Open Food Facts, quick add) ---------- */
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
function foodSection(iso){
  const ft = foodTotals(iso), target = proteinTarget(), pct = target ? Math.min(100, ft.protein/target*100) : 0, es = foodEntries(iso);
  const meals = MEALS.map(m => {
    const list = es.filter(e => e.meal === m), mp = list.reduce((a,e) => a + (num(e.protein)||0), 0);
    return '<div class="meal"><div class="meal-h"><span><b>'+m+'</b>'+(list.length ? '<span class="mp">'+g0(mp)+' g</span>' : '')+'</span><button type="button" data-addfood="'+m+'">Add food</button></div>' +
      list.map(e => '<div class="entry"><div><div class="en">'+esc(e.food)+'</div><div class="es">'+(num(e.servings) && num(e.servings) !== 1 ? esc(e.servings)+' × ' : '')+esc(e.serving)+', '+g0(num(e.kcal)||0)+' kcal</div></div><span class="ep">'+g0(num(e.protein)||0)+' g</span>' +
        (e.row ? '<button type="button" aria-label="Remove '+esc(e.food)+'" data-delfood="'+e.row+'"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>' : '<span class="es">Syncing</span>') + '</div>').join('') + '</div>';
  }).join('');
  const ck = calorieTarget(iso), cr = ck.target ? ft.kcal / ck.target : 0;
  return '<h2 id="food">The canteen</h2><div class="fuel"><div class="fuel-top"><div class="fuel-num">'+g0(ft.protein)+'<small> / '+target+' g protein</small></div></div>' +
    '<div class="bar'+(ft.protein >= target ? ' done' : '')+'"><i style="width:'+pct.toFixed(1)+'%"></i></div>' +
    '<div class="kcal"><span><b>'+g0(ft.kcal).toLocaleString('en-GB')+'</b> / '+ck.target.toLocaleString('en-GB')+' kcal</span><span class="'+(cr >= .88 && cr <= 1.12 ? 'ok' : cr > 1.12 ? 'over' : '')+'">'+(ft.n ? (cr >= .88 && cr <= 1.12 ? 'On target' : cr > 1.12 ? g0(ft.kcal - ck.target) + ' over' : g0(ck.target - ft.kcal) + ' to go') : '')+'</span></div>' +
    '<div class="bar thin"><i style="width:'+Math.min(100, cr * 100).toFixed(1)+'%;background:'+(cr > 1.12 ? 'var(--brick)' : cr >= .88 ? 'var(--turf)' : '#8FA9C2')+'"></i></div>' +
    '<p class="small muted" style="margin:6px 0 0">'+(ck.adaptive ? 'Calorie target adapted from your last ' + ck.days + ' logged days and weight trend (maintenance about ' + ck.maint.toLocaleString('en-GB') + ').' : 'Calorie target is an estimate for now; it adapts once you have logged food on about ten days alongside your weigh-ins.')+'</p></div>' + meals;
}
function openFood(meal){
  state.food = {meal, step: 'search', q: '', list: [], off: [], offState: '', pick: null, servings: 1, grams: 100, save: false};
  openSheet('food', fmtDay(state.logDate)); renderFood();
  setTimeout(() => { const i = $('#fq'); if (i) i.focus(); }, 320);
}
function recentFoods(){
  const seen = new Set(), out = [];
  (D().foodLog || []).slice().sort((a,b) => a.date < b.date ? 1 : -1).forEach(e => {
    if (seen.has(e.food) || out.length >= 8) return; seen.add(e.food);
    const sv = num(e.servings) || 1;
    out.push({food: e.food, serving: e.serving, protein: (num(e.protein)||0)/sv, kcal: (num(e.kcal)||0)/sv, source: e.source || 'Recent'});
  });
  return out;
}
function foodMatches(q){
  const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
  const pool = [...D().foods, ...recentFoods().filter(r => !D().foods.some(f => f.food === r.food))];
  return pool.filter(f => toks.every(t => f.food.toLowerCase().includes(t))).slice(0, 30);
}
function itemHtml(f, i){ return '<button type="button" class="food-item" data-pick="'+i+'"><div class="fn">'+esc(f.food)+'</div><div class="fs">'+(f.per100 ? 'per 100 g' : esc(f.serving))+', <span class="fp">'+fmtG(f.protein)+' g protein</span>, '+g0(f.kcal)+' kcal</div></button>'; }
function renderFoodResults(){
  const F = state.food, box = $('#fres'); if (!box) return;
  let html = ''; F.list = [];
  const add = (title, arr) => { if (!arr.length) return; html += '<p class="fgroup">'+title+'</p>' + arr.map(f => { F.list.push(f); return itemHtml(f, F.list.length-1); }).join(''); };
  if (!F.q.trim()){ add('Recent', recentFoods()); add('Canteen', D().foods.filter(f => f.source === 'Canteen')); add('Common foods', D().foods.filter(f => f.source !== 'Canteen')); }
  else {
    const m = foodMatches(F.q); add('Matches', m);
    if (!m.length) html += '<p class="muted" style="margin-top:14px">Nothing in your foods matches that.</p>';
    html += '<div class="row-btns"><button type="button" class="btn ghost small" data-offsearch>'+(F.offState === 'loading' ? 'Searching Open Food Facts' : 'Search Open Food Facts')+'</button><button type="button" class="btn ghost small" data-quickadd>Quick add</button></div>';
    if (F.offState === 'error') html += '<p class="muted small" style="margin-top:10px">Open Food Facts did not respond. Try again in a minute, or use quick add.</p>';
    if (F.offState === 'done' && !F.off.length) html += '<p class="muted small" style="margin-top:10px">No UK products found with protein listed.</p>';
    add('Open Food Facts (UK products, crowd-sourced)', F.off);
  }
  box.innerHTML = html;
}
async function searchOFF(){
  const F = state.food; if (!F.q.trim() || F.offState === 'loading') return;
  F.offState = 'loading'; renderFoodResults();
  try {
    const u = 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + encodeURIComponent(F.q.trim()) + '&search_simple=1&action=process&json=1&page_size=24&fields=code,product_name,brands,serving_size,serving_quantity,nutriments&tagtype_0=countries&tag_contains_0=contains&tag_0=united-kingdom';
    const j = await (await fetch(u)).json();
    F.off = (j.products || []).map(p => {
      const n = p.nutriments || {}, pr = num(n.proteins_100g), kc = num(n['energy-kcal_100g']);
      if (pr === null || !p.product_name) return null;
      const brand = (p.brands || '').split(',')[0].trim();
      return {food: p.product_name.trim() + (brand ? ', ' + brand : ''), serving: '100 g', protein: pr, kcal: kc || 0, per100: true, servingG: num(p.serving_quantity), source: 'Open Food Facts'};
    }).filter(Boolean).slice(0, 15);
    F.offState = 'done';
  } catch(e){ F.offState = 'error'; }
  if (state.food === F) renderFoodResults();
}
function amountTotals(){ const F = state.food, f = F.pick, mult = f.per100 ? (num(F.grams) || 0)/100 : F.servings; return {protein: f.protein*mult, kcal: f.kcal*mult, servings: f.per100 ? 1 : F.servings, serving: f.per100 ? (num(F.grams)||0) + ' g' : f.serving}; }
function renderFood(){
  const F = state.food;
  const mealChips = '<div class="chips" role="group" aria-label="Meal">' + MEALS.map(m => '<button type="button" data-meal="'+m+'" aria-pressed="'+(F.meal===m)+'">'+m+'</button>').join('') + '</div>';
  if (F.step === 'search'){ sheetBody('<h3 id="sheet-title">Add to '+F.meal.toLowerCase()+'</h3><input id="fq" class="fsearch" type="search" placeholder="Search foods" autocomplete="off" value="'+esc(F.q)+'"><div id="fres"></div>'); renderFoodResults(); return; }
  if (F.step === 'quick'){
    sheetBody('<h3 id="sheet-title">Quick add</h3><form class="qa" id="qaform" autocomplete="off"><label for="qa-name">Food</label><input id="qa-name" name="food" value="'+esc(F.q)+'" required>' +
      '<label for="qa-serv">Serving</label><input id="qa-serv" name="serving" placeholder="1 serving"><div class="two"><div><label for="qa-p">Protein, g</label><input id="qa-p" name="protein" inputmode="decimal" required></div><div><label for="qa-k">Calories, kcal</label><input id="qa-k" name="kcal" inputmode="numeric"></div></div>' +
      mealChips + '<label class="check"><input type="checkbox" name="save"> Save to my foods</label><div class="row-btns"><button class="btn wide" type="submit">Add to '+F.meal.toLowerCase()+'</button></div><p><button type="button" class="link small" data-foodback>Back to search</button></p></form>');
    return;
  }
  const f = F.pick, t = amountTotals();
  const control = f.per100 ? '<div class="amt"><label for="fg" class="lab" style="display:block;margin-top:16px">Amount in grams</label><input id="fg" inputmode="decimal" value="'+esc(F.grams)+'"></div>' + (f.servingG ? '<div class="chips"><button type="button" data-grams="'+f.servingG+'">1 serving ('+fmtG(f.servingG)+' g)</button><button type="button" data-grams="100">100 g</button></div>' : '')
    : '<div class="stepper"><button type="button" data-step="-0.5" aria-label="Less">−</button><span class="sv">'+fmtG(F.servings)+'</span><button type="button" data-step="0.5" aria-label="More">+</button><span class="muted">× '+esc(f.serving)+'</span></div>';
  sheetBody('<h3 id="sheet-title">'+esc(f.food)+'</h3><p class="muted">'+(f.per100 ? 'Per 100 g' : esc(f.serving))+': '+fmtG(f.protein)+' g protein, '+g0(f.kcal)+' kcal'+(f.source==='Open Food Facts' ? '. Crowd-sourced, so check against the packet.' : '')+'</p>' +
    control + '<p class="adds" id="adds">Adds <b>'+g0(t.protein)+' g protein</b>, '+g0(t.kcal)+' kcal</p>' + mealChips +
    (f.source === 'Open Food Facts' ? '<label class="check"><input type="checkbox" id="fsave"'+(F.save?' checked':'')+'> Save to my foods</label>' : '') +
    '<div class="row-btns"><button type="button" class="btn wide" data-addit>Add to '+F.meal.toLowerCase()+'</button></div><p><button type="button" class="link small" data-foodback>Back to search</button></p>');
}
async function commitFood(entry, saveFood){
  const date = state.logDate; closeSheet();
  if (saveFood) { try { await api('POST', {action:'food_save', food: saveFood}); } catch(e){} }
  await send({action:'food_add', date, entry}, entry.food.length > 28 ? 'Added' : entry.food + ' added');
}
async function deleteFood(row){
  const e = D().foodLog.find(x => x.row === row); if (!e) return;
  if (state.lastError === 'offline') { toast('Removing needs a connection. Try again when you are online.'); return; }
  await send({action:'food_delete', row, date: e.date, food: e.food}, 'Removed');
}
async function saveDay(form){
  const f = new FormData(form), dr = state.draft;
  const clean = v => { v = String(v||'').trim().replace(',', '.'); return v === '' ? '' : Number(v); };
  const fields = {weight: clean(f.get('weight')), steps: clean(f.get('steps')), spend: clean(f.get('spend')), notes: String(f.get('notes')||'').trim(), walk: dr.walk, protein: dr.protein, bed: dr.bed, cooked: dr.cooked, mood: dr.mood || '', energy: dr.energy || ''};
  if (foodTotals(state.logDate).n) delete fields.protein;
  for (const k of ['weight','steps','spend']) if (fields[k] !== '' && isNaN(fields[k])) { toast('Check the ' + k + ' value: numbers only.'); return; }
  if (fields.weight !== '' && (fields.weight < 40 || fields.weight > 250)) { toast('That weight looks wrong. Enter it in kg.'); return; }
  const btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Saving';
  await send({action:'day', date: state.logDate, fields}, 'Day saved');
}

/* ---------- final whistle ---------- */
function whistle(k){
  const s = SEASON(), m = findMatch(k);
  if (!m || m.result) return;
  if (!(sessionReady(m.date) && dayReady(m.date))) return toast('Log the session, steps or walk, and mood and energy first.');
  const before = E.table(s).find(x => x.i === 0).pos;
  playMatch(m, false);
  state.rv = {k, before, min: 0, shown: 0};
  if (s.status === 'ended') { const f = s.final; if (f.zone === 'up' || f.zone === 'champions' || (f.zone === 'top' && f.pos === 1)) state.celebrate = {text: f.pos === 1 ? 'Champions' : f.playoff === 'won' ? 'Promoted at Wembley' : 'Promoted', kicker: divName(s) + ', season ' + s.n, n: s.n}; }
  if (window.Scene3D && Scene3D.ok) {
    Scene3D.play('match', sceneMatch(m)).then(played => { openSheet('reveal', matchName(m)); renderReveal(!played); });
  } else { openSheet('reveal', matchName(m)); renderReveal(true); }
}
function renderReveal(start){
  const s = SEASON(), m = findMatch(state.rv.k), r = m.result;
  sheetBody(scoreboard(s, m, {id: 'rv', hs: 0, as: 0, clock: "0'", top: matchName(m) + ', ' + (m.neutral ? 'Wembley' : m.home ? 'home' : 'away')}) +
    '<ol class="events" id="rv-ev"></ol><div id="rv-after"></div><div class="row-btns" id="rv-skip"><button class="btn ghost small" data-skip>Skip to full time</button></div>');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !start) return revealDone();
  const evs = r.events; let hs = 0, as = 0, i = 0, min = 0;
  clearInterval(state.rvTimer);
  state.rvTimer = setInterval(() => {
    min += 1;
    const clock = $('#rv-clock'); if (!clock) return clearInterval(state.rvTimer);
    clock.textContent = Math.min(min, 90) + (min > 90 ? '+' + (min - 90) : '') + "'";
    while (i < evs.length && evs[i].min <= min) {
      const e = evs[i++], homeGoal = (e.side === 'us') === m.home;
      if (homeGoal) hs++; else as++;
      $('#rv-h').textContent = hs; $('#rv-a').textContent = as;
      $('#rv-ev').insertAdjacentHTML('beforeend', eventLine(s, m, e, true));
      const el = homeGoal ? $('#rv-h') : $('#rv-a'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    }
    if (min >= 93) revealDone();
  }, 55);
}
function eventLine(s, m, e, fresh){
  if (!m.result) return '';
  const r = m.result, d = r.details || {}, who = e.side === 'us' ? myClub().short : teamClub(s, m.opp).short;
  const label = PART[e.key] ? PART[e.key][e.side === 'us' ? 'us' : 'them'] : 'Goal';
  const why = e.key === 'luck' ? (e.side === 'us' ? 'Fortune favours the prepared.' : 'Nothing you could do.') : (d[e.key] || '');
  return '<li class="'+(e.side === 'us' ? 'good' : 'bad')+(fresh ? ' fresh' : '')+'"><span class="emin">'+(e.min > 90 ? '90+' + (e.min - 90) : e.min)+'\'</span>'+ballSvg+'<span><b>'+esc(who)+'</b>, '+esc(label)+'<span class="ewhy">'+esc(why)+'</span></span></li>';
}
function revealDone(){
  clearInterval(state.rvTimer);
  const s = SEASON(), m = findMatch(state.rv.k), r = m.result;
  if (!$('#rv')) return;
  $('#rv-clock').textContent = 'FT';
  $('#rv-h').textContent = m.home ? r.us : r.them; $('#rv-a').textContent = m.home ? r.them : r.us;
  $('#rv-ev').innerHTML = r.events.map(e => eventLine(s, m, e, false)).join('') || '<li class="quiet">No goals.</li>';
  const skip = $('#rv-skip'); if (skip) skip.remove();
  const after = E.table(s).find(x => x.i === 0).pos, moved = state.rv.before - after;
  const league = typeof m.k === 'number';
  const where = !league ? (r.won ? (m.k === 'F' ? 'Promoted through the play-offs.' : 'Through to the final at Wembley.') : 'Out of the play-offs.') : s.status === 'playoffs' ? 'The league is done: you finished ' + ord(s.final.pos) + ' and go into the play-offs.' : s.status === 'ended' ? 'That was the final day of the season.' : 'You are now '+ord(after)+(league && m.k === 0 ? '' : moved > 0 ? ', up '+plural(moved, 'place') : moved < 0 ? ', down '+plural(-moved, 'place') : '')+'.';
  $('#rv-after').innerHTML = '<p class="verdict '+(r.pens ? (r.won ? 'W' : 'L') : r.outcome)+'">'+(r.pens ? (r.won ? 'Through on penalties, ' : 'Out on penalties, ') + r.pens : ({W: 'Win', D: 'Draw', L: 'Defeat'})[r.outcome])+'. '+esc(summaryLine(r))+'</p>' +
    '<p class="muted">'+esc(where)+'</p>' + pressHtml(m) +
    breakdownHtml(r) + (league ? '<h2>Elsewhere in '+esc(divName(s))+'</h2>' + roundHtml(s, m.k) : '') +
    '<div class="row-btns"><button class="btn wide" data-close>'+(s.status !== 'live' && league ? 'See the final table' : 'Back to the dressing room')+'</button></div>';
}
function breakdownHtml(r){
  return '<h2>How the day scored</h2><div class="perf"><div class="perf-top"><b>'+g0(r.P)+'</b><span>performance out of 100<br>the bar for this opponent: '+r.D+'</span></div>' +
    r.parts.map(p => '<div class="prow"><div class="prow-h"><span>'+PART[p.key].label+'</span><span>'+fmtG(p.pts)+' / '+p.max+'</span></div><div class="bar'+(p.score >= 0.8 ? ' done' : '')+'"><i style="width:'+Math.round(p.score*100)+'%"></i></div><div class="small muted">'+esc((r.details || {})[p.key] || '')+'</div></div>').join('') +
    '<p class="small muted">'+(r.luck >= 0 ? 'Luck was with you, +' : 'Luck went against you, ')+fmt1(r.luck)+'.'+(r.auto ? ' Settled automatically from what was logged.' : '')+'</p></div>';
}
function openReport(k){
  const s = SEASON(), m = findMatch(k); if (!m || !m.result) return;
  state.rv = {k};
  openSheet('report', matchName(m) + ', ' + fmtDay(m.result.date));
  sheetBody(scoreboard(s, m, {}) + '<ol class="events">' + (m.result.events.map(e => eventLine(s, m, e, false)).join('') || '<li class="quiet">No goals.</li>') + '</ol>' +
    '<p class="verdict '+(m.result.pens ? (m.result.won ? 'W' : 'L') : m.result.outcome)+'">'+esc(summaryLine(m.result))+'</p>' + pressHtml(m) + breakdownHtml(m.result) + (typeof k === 'number' ? '<h2>Round '+(k + 1)+'</h2>' + roundHtml(s, k) : ''));
}

/* ---------- moving a match ---------- */
function openMove(k){
  const s = SEASON(), m = s.matches[k], t = todayISO();
  state.mv = {k, pick: m.date};
  openSheet('move', 'Matchday ' + (k + 1));
  renderMove();
}
function renderMove(){
  const s = SEASON(), m = s.matches[state.mv.k], t = todayISO();
  const taken = s.matches.filter(x => !x.result && x.date && x.k !== m.k).map(x => x.date);
  let chips = '<div class="daychips wrap">';
  for (let d = t; d <= addDays(t, 13); d = addDays(d, 1)) { const busy = taken.indexOf(d) >= 0; chips += '<button type="button" data-mvday="'+d+'" aria-pressed="'+(state.mv.pick === d)+'"'+(busy ? ' disabled' : '')+'><span>'+DOW[dowOf(d)]+'</span><b>'+dateOf(d).getDate()+'</b></button>'; }
  chips += '</div>';
  sheetBody('<h3 id="sheet-title">Move the match</h3><p class="muted">'+esc(fixtureTitle(s, m))+', currently '+fmtDay(m.date)+'. Fixtures stay in order, so moving one past another swaps their dates.</p>' + chips + '<div class="row-btns"><button class="btn wide" data-mvsave>Move it</button></div>');
}
function saveMove(){
  const s = SEASON(), m = s.matches[state.mv.k];
  const was = m.date; m.date = state.mv.pick; reorderDates(); saveGame(); syncCalendar(was < m.date ? was : m.date, addDays(was > m.date ? was : m.date, 14)); closeSheet(); toast('Match moved.');
}
function bringForward(k){
  const m = SEASON().matches[k]; if (!m || m.result) return;
  m.date = todayISO(); reorderDates(); saveGame(); syncCalendar(todayISO(), addDays(todayISO(), 14)); render(); toast('Matchday ' + (k + 1) + ' is today. Start with the team talk.');
}

/* ---------- Sunday board meeting ---------- */
async function openBoard(mode){
  const due = boardDue() || {mode: mode, sunday: boardSunday()};
  if (due.mode === 'po') return openPoBook();
  const s = SEASON(), t = todayISO();
  const range = due.mode === 'full' ? [addDays(due.sunday, 1), addDays(due.sunday, 7)] : [t, weekEnd(t)];
  const cupResult = due.mode === 'full' ? cupSettle(due.sunday) : null;
  if (cupResult) saveGame();
  state.bm = {mode: due.mode, sunday: due.sunday, step: due.mode === 'full' ? 0 : 4, rating: null, body: null, well: '', blockers: '', priority: '', m: {waist: '', chest: '', biceps: '', quads: ''}, range, days: daysIn(range[0], range[1]),
    review: due.mode === 'full' ? weekReview(due.sunday) : null, cupResult, draw: due.mode === 'full' ? cupDraw(due.sunday) : null, cupChoice: null};
  if (due.mode === 'full' && window.Scene3D && Scene3D.ok) await Scene3D.play('board');
  openSheet('board', due.mode === 'full' ? 'Board meeting, ' + fmtDay(due.sunday) : 'Book matchdays');
  renderBoard();
}
function renderBoard(){
  const b = state.bm, s = SEASON(), live = s.status === 'live';
  if (b.step === 0) { const r = b.review, ct = b.cupResult;
    sheetBody('<p class="kicker">The boardroom</p><h3 id="sheet-title">The week in review</h3>' +
      '<div class="stats four"><div class="stat"><div class="v">'+(r.games.length ? r.record.join('-') : '–')+'</div><div class="l">W-D-L</div></div><div class="stat"><div class="v">'+r.points+'</div><div class="l">Points</div></div><div class="stat"><div class="v">'+Math.round(r.basics*100)+'%</div><div class="l">Basics hit</div></div><div class="stat"><div class="v">'+(r.pos ? ord(r.pos) : '–')+'</div><div class="l">Position</div></div></div>' +
      (r.games.length ? '<div class="minilist">' + r.games.map(m => '<div>'+chip(m.result.pens ? (m.result.won ? 'W' : 'L') : m.result.outcome)+' '+esc(fixtureTitle(s, m))+' <b>'+m.result.us+'–'+m.result.them+'</b>'+(m.result.derby ? ' <span class="tag derby">Derby</span>' : '')+'</div>').join('') + '</div>' : '<p class="muted">No matches this week.</p>') +
      (ct ? '<div class="note cup"><b>Cup '+esc(ct.round.toLowerCase())+' v '+esc(club(ct.opp).short)+': '+(ct.status === 'won' ? 'won ' : 'lost ')+ct.score+'</b><p>'+esc(cupText(ct))+': you managed '+ct.count+'.'+(ct.status === 'won' && ct.round === 'Final' ? ' The cup is yours.' : ct.status === 'won' ? ' Through to the next round.' : ' Out of the cup this season.')+'</p></div>' : '') +
      '<p class="muted small">Logged on '+r.logged+' of '+r.days+' days.</p><div class="row-btns"><button class="btn wide" data-bm="next">Take a seat</button></div>');
  }
  if (b.step === 1) sheetBody('<p class="kicker">Question 1 of 3</p><h3 id="sheet-title">How do you rate the team this week?</h3>' + segHtml('bmrate', b.rating, 'Poor', 'Excellent') +
    '<h2>And how does your body feel?</h2>' + segHtml('bmbody', b.body, 'Sore and flat', 'Fresh') + '<div class="row-btns"><button class="btn wide" data-bm="next">Next</button></div>');
  if (b.step === 2) sheetBody('<p class="kicker">Question 2 of 3</p><h3 id="sheet-title">Talk the board through it</h3>' +
    '<label class="oblab" for="bm-well">What went well?</label><textarea id="bm-well" placeholder="A session, a meal, a habit that held">'+esc(b.well)+'</textarea>' +
    '<label class="oblab" for="bm-block">What got in the way?</label><textarea id="bm-block" placeholder="Travel, sleep, cravings, work">'+esc(b.blockers)+'</textarea>' +
    '<label class="oblab" for="bm-pri">One priority for next week</label><input class="obin" id="bm-pri" value="'+esc(b.priority)+'" placeholder="Be specific: bed by 23:00 on work nights">' +
    '<div class="row-btns"><button class="btn wide" data-bm="next">Next</button></div>');
  if (b.step === 3) { const last = k => { const r = measureRows(k); return r.length ? r[r.length - 1] : null; };
    sheetBody('<p class="kicker">Question 3 of 3</p><h3 id="sheet-title">The medical</h3><p class="muted">Optional. Every two weeks is plenty. Leave blank anything you did not measure.</p>' +
      MEASURES.map(([k, label, how]) => { const l = last(k); return '<div class="field"><label for="bm-'+k+'">'+label+', in<span class="hint">'+(l ? 'Last: '+l.v+' on '+fmtDay(l.date) : how)+'</span></label><input id="bm-'+k+'" inputmode="decimal" value="'+esc(b.m[k])+'"></div>'; }).join('') +
      '<div class="row-btns"><button class="btn wide" data-bm="next">Next</button></div>'); }
  if (b.step === 4) {
    if (!live) { b.step = b.draw ? 5 : 6; return renderBoard(); }
    sheetBody('<p class="kicker">'+(b.mode === 'full' ? 'Fixtures' : 'Book matchdays')+'</p><h3 id="sheet-title">'+(b.mode === 'full' ? 'Next week\'s matchdays' : 'This week\'s matchdays')+'</h3><p class="muted">Pick the days you will train at the gym, '+fmtDay(b.range[0])+' to '+fmtDay(b.range[1])+'. Three or four is the target. They go into your calendar as plain workouts.</p>' +
      dayChips('bmday', b.range[0] < todayISO() ? todayISO() : b.range[0], b.range[1], b.days, 4) + '<div class="row-btns"><button class="btn wide" data-bm="'+(b.mode === 'full' ? 'next' : 'book')+'">'+(b.mode === 'full' ? (b.draw ? 'Next: the cup draw' : 'Hear the verdict') : 'Book them')+'</button></div>');
  }
  if (b.step === 5) { const d = b.draw, oc = club(d.opp);
    sheetBody('<p class="kicker">The cup draw</p><h3 id="sheet-title">'+esc(d.round)+'</h3><div class="drawcard">'+badge(oc.id, 56)+'<div><b>'+esc(d.home ? myClub().short + ' v ' + oc.short : oc.short + ' v ' + myClub().short)+'</b><span class="muted small">'+esc(TIERS[oc.tier])+' opposition</span></div></div>' +
      '<p>The tie is a week-long challenge, '+fmtDay(d.week)+' to '+fmtDay(addDays(d.week, 6))+':</p><p class="challenge">'+esc(cupText(d))+'</p><p class="small muted">Optional. Accept and it runs alongside the league week; the result comes at next Sunday\'s meeting. Rest the squad and you go out, with no penalty.</p>' +
      '<div class="results"><button class="btn" data-cup="accept">Accept the tie<small>Go for it</small></button><button class="btn ghost" data-cup="decline">Rest the squad<small>Out of the cup</small></button></div>'); }
  if (b.step === 6) {
    if (!b.saved) saveBoard();
    const mins = G().board[G().board.length - 1];
    sheetBody('<p class="kicker">The verdict</p><h3 id="sheet-title">'+esc(mins.verdict)+'</h3><div class="meter big"><div class="meter-bar"><i style="width:'+mins.confidence+'%"></i></div><div class="meter-row"><b>'+mins.confidence+'</b><span>Board confidence'+(mins.prev != null ? ', '+(mins.confidence >= mins.prev ? 'up ' : 'down ')+Math.abs(mins.confidence - mins.prev)+' from '+mins.prev : '')+'</span></div></div>' +
      '<div class="chair"><p class="kicker">From the chairman</p>' + mins.message.map(x => '<p>'+esc(x)+'</p>').join('') + '</div>' +
      (moodFlag() ? '<div class="flag">'+esc(moodFlag())+'</div>' : '') +
      '<p class="small muted">Minutes filed in the Boardroom.</p><div class="row-btns"><button class="btn wide" data-close>Leave the boardroom</button></div>');
  }
}
function bmCollect(){
  const b = state.bm, v = id => { const x = document.getElementById(id); return x ? x.value.trim() : null; };
  if (b.step === 2) { b.well = v('bm-well'); b.blockers = v('bm-block'); b.priority = v('bm-pri'); }
  if (b.step === 3) MEASURES.forEach(([k]) => { b.m[k] = (v('bm-' + k) || '').replace(',', '.'); });
}
function bmNext(){
  const b = state.bm; bmCollect();
  if (b.step === 1 && (!b.rating || !b.body)) return toast('Answer both, then carry on.');
  if (b.step === 3) for (const [k, label] of MEASURES) if (b.m[k] !== '' && !(num(b.m[k]) >= 6 && num(b.m[k]) <= 80)) return toast(label + ' in inches, please.');
  b.step = b.step === 4 && !b.draw ? 6 : b.step + 1;
  renderBoard(); $('#sheet').scrollTop = 0;
}
function cupChoice(choice){ const b = state.bm; b.cupChoice = choice; b.step = 6; renderBoard(); $('#sheet').scrollTop = 0; }
function chairmanMessage(b, r, conf, prev){
  const s = SEASON(), out = [];
  if (r.games.length) out.push('Results: ' + r.record.join('-') + ', ' + r.points + ' points from a possible ' + (r.games.length * 3) + '.');
  else out.push('No matches this week, so the board judged you on the training ground.');
  r.derbies.forEach(m => out.push(m.result.outcome === 'W' ? 'And you beat ' + teamClub(s, m.opp).short + '. The board will not forget that in a hurry.' : m.result.outcome === 'D' ? 'A draw in the derby with ' + teamClub(s, m.opp).short + '. Acceptable, not memorable.' : 'Losing the derby to ' + teamClub(s, m.opp).short + ' hurt. It counted double.'));
  const pct = Math.round(r.basics * 100);
  out.push('Daily basics: ' + pct + '% hit. ' + (pct >= 75 ? 'That is the platform for promotion.' : pct >= 50 ? 'Decent, but the basics are where cheap points are dropped.' : 'This is the area to fix first; matches are won on the days between them.'));
  if (r.pos && s.status === 'live') { const z = E.zone(s.tier, r.pos); out.push('League position: ' + ord(r.pos) + '. ' + (z === 'up' || z === 'top' || z === 'champions' ? 'In the promotion places. Stay there.' : z === 'po' ? 'In the play-off places. The board want automatic.' : r.pos >= 18 && s.tier < 3 ? 'In danger. The board expect a reaction.' : r.pos >= 15 ? 'Near the foot of the table. The board expect a reaction.' : 'Mid-table is not the objective.')); }
  if (b.rating && b.rating <= 2 && r.score >= 65) out.push('You were harder on yourself than the numbers suggest. The board saw a good week.');
  else if (b.rating && b.rating >= 4 && r.score < 50) out.push('The board see it differently: the effort was there, but the basics slipped.');
  if (b.cupResult && b.cupResult.status === 'won' && b.cupResult.round === 'Final') out.push('Cup winners. Silverware in the cabinet.');
  if (b.draw && b.cupChoice === 'accept') out.push('Good luck in the cup: ' + cupText(b.draw).toLowerCase() + '.');
  if (b.draw && b.cupChoice === 'decline') out.push('Resting the squad for the cup is your call. The league comes first.');
  if (b.priority) out.push('Your priority for next week: "' + b.priority + '". The board will ask about it on Sunday.');
  if (b.days && b.days.length === 0 && s.status === 'live') out.push('No matchdays booked next week. Enjoy the international break.');
  return out;
}
function saveBoard(){
  const b = state.bm, g = G(), t = todayISO();
  if (b.mode === 'full') {
    const r = b.review, prev = g.confidence == null ? 70 : g.confidence;
    const cupBonus = b.cupResult ? (b.cupResult.status === 'won' ? 3 : -1) : 0;
    const conf = clamp(E.confidence(prev, r.score) + cupBonus, 0, 100);
    g.confidence = conf;
    const meas = {}; MEASURES.forEach(([k]) => { if (num(b.m[k])) meas[k] = num(b.m[k]); });
    if (Object.keys(meas).length) addMeasures(meas);
    if (b.draw && b.cupChoice) g.cup.push(Object.assign({}, b.draw, {status: b.cupChoice === 'accept' ? 'accepted' : 'declined'}));
    g.board.push({date: t, sunday: b.sunday, rating: b.rating, body: b.body, well: b.well, blockers: b.blockers, priority: b.priority, waist: meas.waist || '', days: b.days.slice(), record: r.games.length ? r.record : null, weekScore: r.score, prev, confidence: conf, verdict: E.verdict(conf), message: chairmanMessage(b, r, conf, prev)});
  }
  if (SEASON().status === 'live') { setDays(b.range[0], b.range[1], b.days); syncCalendar(b.range[0], b.range[1]); }
  b.saved = true; saveGame();
}
function bookDays(){ const b = state.bm; setDays(b.range[0], b.range[1], b.days); saveGame(); syncCalendar(b.range[0], b.range[1]); closeSheet(); toast(b.days.length ? plural(b.days.length, 'matchday') + ' booked.' : 'No matchdays this week.'); }
function openMinutes(i){
  const b = G().board[i]; if (!b) return;
  openSheet('minutes', 'Minutes, ' + fmtDay(b.date));
  sheetBody('<p class="kicker">Board meeting minutes</p><h3 id="sheet-title">'+fmtLong(b.date)+'</h3><div class="meter"><div class="meter-bar"><i style="width:'+b.confidence+'%"></i></div><div class="meter-row"><b>'+b.confidence+'</b><span>'+esc(b.verdict)+'</span></div></div>' +
    '<dl class="mins">' + [['Your rating', b.rating ? b.rating + ' of 5' : ''], ['Body', b.body ? b.body + ' of 5' : ''], ['Week', b.record ? b.record.join('-') + ' (W-D-L)' : ''], ['What went well', b.well], ['What got in the way', b.blockers], ['Priority', b.priority], ['Waist', b.waist ? b.waist + ' in' : ''], ['Matchdays booked', (b.days || []).map(fmtDay).join(', ')]].filter(x => x[1]).map(x => '<dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd>').join('') + '</dl>' +
    '<div class="chair"><p class="kicker">From the chairman</p>' + (b.message || []).map(x => '<p>'+esc(x)+'</p>').join('') + '</div>');
}

/* ---------- season review and pre-season ---------- */
function openReview(){
  const s = G().seasons.filter(x => x.final).slice(-1)[0]; if (!s) return;
  const f = s.final, p = G().profile;
  const trendRows = D() ? D().daily.filter(r => r.date >= s.start && r.date <= (s.end || todayISO()) && num(r.trend) !== null) : [];
  const w0 = trendRows[0] ? num(trendRows[0].trend) : null, w1 = trendRows.length ? num(trendRows[trendRows.length - 1].trend) : null;
  const ws = G().measures.filter(x => x.waist && x.date >= s.start), wa0 = ws[0], wa1 = ws[ws.length - 1];
  const played = allMatchesOf(s).filter(m => m.result), avgP = played.reduce((a, m) => a + m.result.P, 0) / Math.max(1, played.length);
  const best = played.filter(m => m.result.outcome === 'W').sort((a, b) => (b.result.us - b.result.them) - (a.result.us - a.result.them))[0];
  openSheet('review', 'Season ' + s.n + ' review');
  sheetBody('<p class="kicker">Season '+s.n+', '+esc(divName(s))+'</p><h3 id="sheet-title">'+esc({up: 'Promoted', down: 'Relegated', champions: 'Champions', top: 'A top-three finish'}[f.zone] || ord(f.pos) + ' place')+'</h3>' +
    '<div class="stats four"><div class="stat"><div class="v">'+ord(f.pos)+'</div><div class="l">Final position</div></div><div class="stat"><div class="v">'+f.pts+'</div><div class="l">Points</div></div><div class="stat"><div class="v">'+f.w+'-'+f.d+'-'+f.l+'</div><div class="l">W-D-L</div></div><div class="stat"><div class="v">'+g0(avgP)+'</div><div class="l">Avg performance</div></div></div>' +
    '<h2>The body</h2><div class="stats"><div class="stat"><div class="v">'+(w0 != null && w1 != null ? signed1(w1 - w0) : '–')+'</div><div class="l">Weight, kg</div></div><div class="stat"><div class="v">'+(wa0 && wa1 && wa1 !== wa0 ? signed1(wa1.waist - wa0.waist) : '–')+'</div><div class="l">Waist, in</div></div><div class="stat"><div class="v">'+(w1 != null ? fmt1(w1) : '–')+'</div><div class="l">Now, kg</div></div></div>' +
    (best ? '<p>Best win: '+esc(fixtureTitle(s, best))+', '+best.result.us+'–'+best.result.them+' on '+fmtDay(best.result.date)+'.</p>' : '') +
    '<h2>Final table</h2><table class="lt"><thead><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>' + E.table(s).map(x => tableRow(s, x, false)).join('') + '</tbody></table>');
}
function openPreseason(){
  const prev = SEASON();
  state.ps = {step: 0, focus: prev.focus, goal: G().profile.goalWeight, waist: '', days: []};
  openSheet('preseason', 'Pre-season'); renderPreseason();
}
function renderPreseason(){
  const ps = state.ps, prev = SEASON(), tier = E.nextTier(prev), t = todayISO();
  if (prev.n === 1 && ps.step === 0 && progressMode() === 'progress' && !ps.noted) { ps.noted = true; toast('Promoted: from now on new bests count towards your match score.'); }
  if (ps.step === 0) sheetBody('<p class="kicker">Pre-season, season '+(prev.n + 1)+'</p><h3 id="sheet-title">Recalibrate: what is this season for?</h3><p class="muted">The focus changes the training programme and how matches are scored.</p><div class="focus">' +
    Object.entries(E.FOCI).map(([k, f]) => '<button type="button" data-focus="'+k+'" aria-pressed="'+(ps.focus === k)+'"><b>'+esc(f.name)+'</b><span>'+({composition: 'Fat loss while keeping muscle. Protein and steps weigh heavily.', muscle: 'More volume and arm work. The session and protein matter most.', strength: 'Lower reps on the big lifts. Sleep counts for more.', cardio: 'Conditioning finishers. Steps and walks carry the most weight.', health: 'Balanced: a bit of everything, with sleep valued highly.'})[k]+'</span></button>').join('') + '</div><div class="row-btns"><button class="btn wide" data-ps="next">Next</button></div>');
  if (ps.step === 1) sheetBody('<p class="kicker">Pre-season</p><h3 id="sheet-title">New targets</h3><label class="oblab" for="ps-goal">Goal weight, kg</label><input class="obin" id="ps-goal" inputmode="decimal" value="'+esc(ps.goal)+'"><label class="oblab" for="ps-waist">Waist today, inches (optional)</label><input class="obin" id="ps-waist" inputmode="decimal" value="'+esc(ps.waist)+'"><div class="row-btns"><button class="btn wide" data-ps="next">Next</button></div>');
  if (ps.step === 2) sheetBody('<p class="kicker">Pre-season</p><h3 id="sheet-title">First matchdays</h3><p class="muted">Which days this week will you train?</p>' + dayChips('psday', t, weekEnd(t), ps.days, 4) + '<div class="row-btns"><button class="btn wide" data-ps="next">Next</button></div>');
  if (ps.step === 3) sheetBody('<p class="kicker">Season '+(prev.n + 1)+'</p><h3 id="sheet-title">'+esc(TIERS[tier])+'</h3><p>'+(tier < prev.tier ? 'Promoted. A step up: the opponents demand more from every day.' : tier > prev.tier ? 'Relegated. A chance to regroup and come straight back up.' : prev.final.pos === 1 && tier === 0 ? 'Defending champions.' : 'Another go at this division.')+'</p><p>Focus: <b>'+esc(E.FOCI[ps.focus].name)+'</b>. Objective: '+(tier === 0 ? 'finish in the top three' : 'promotion')+'.</p><div class="row-btns"><button class="btn wide" data-ps="go">Kick off the new season</button></div>');
}
function psNext(){
  const ps = state.ps, v = id => { const x = document.getElementById(id); return x ? x.value.trim().replace(',', '.') : ''; };
  if (ps.step === 1) { ps.goal = v('ps-goal'); ps.waist = v('ps-waist'); if (!(num(ps.goal) >= 40 && num(ps.goal) <= 250)) return toast('Goal weight in kilograms, please.'); if (ps.waist !== '' && !(num(ps.waist) >= 20 && num(ps.waist) <= 70)) return toast('Waist in inches, please.'); }
  ps.step++; renderPreseason(); $('#sheet').scrollTop = 0;
}
function psGo(){
  const ps = state.ps, prev = SEASON(), t = todayISO();
  G().profile.goalWeight = num(ps.goal);
  if (ps.waist !== '') G().measures.push({date: t, waist: num(ps.waist)});
  startSeason({tier: E.nextTier(prev), carry: E.carryFor(prev), start: t, focus: ps.focus});
  if (ps.days.length) setDays(t, weekEnd(t), ps.days);
  saveGame(); pushProfile(); if (ps.days.length) syncCalendar(t, weekEnd(t)); closeSheet(); show('home'); toast('Season ' + SEASON().n + ' is under way.');
}

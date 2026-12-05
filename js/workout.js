/* The Season: choosing exercises in the team talk (kit filter, swaps, your usual), the gym coach screen and the exercise library. */
'use strict';
const XL = () => window.EXLIB;
const PLAY = '<svg class="play" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.4 5.2l4.4 2.8-4.4 2.8z" fill="currentColor"/></svg>';
const eqText = x => x.eq.map(t => XL().EQ[t]).join(' · ');
const slotDefault = slot => XL().SLOTS[slot].opts[0];

/* ---------- which exercise fills each slot ---------- */
function pickFor(S_, slot, defId){
  const L = XL(); if (!L || !slot || !L.SLOTS[slot]) return defId;
  if (S_.swaps && S_.swaps[slot]) return S_.swaps[slot];
  const usual = (G().usual || {})[slot], kit = S_.kit || 'gym';
  return [usual, defId].concat(L.SLOTS[slot].opts).filter(Boolean).find(id => L.X[id] && L.allowed(L.X[id], kit)) || defId;
}
function sessionExercises(S_, p){
  const L = XL();
  return p.exercises.map(e => {
    const def = L ? L.byName(e.name) : null, defId = def ? def.id : null;
    if (!L || !e.slot) return Object.assign({}, e, {id: defId, bw: !!(def && /^bw/.test(def.ty))});
    const id = pickFor(S_, e.slot, defId), x = L.X[id];
    if (!x || id === defId) return Object.assign({}, e, {id: defId, bw: !!(def && /^bw/.test(def.ty))});
    const pr = L.prescribe(e.main ? p.rxMain : p.rxAcc, x, p.carrySets);
    let rx = pr.rx, sets = pr.sets;
    if (!pr.timed && S_.size === 'Standard') { rx = rx.replace(/^(\d+)/, m => String(Math.max(2, Number(m) - 1))); sets = Math.max(2, sets - 1); }
    if (!pr.timed && S_.size === 'Floor') { rx = rx.replace(/^(\d+)/, '2'); sets = 2; }
    return {name: x.n, id, slot: e.slot, step: x.step, rx, progress: pr.progress, sets, main: e.main, timed: pr.timed, bw: /^bw/.test(x.ty)};
  });
}
function kitRow(S_){
  const L = XL(); if (!L) return '';
  return '<div class="kitrow" role="group" aria-label="Kit free today"><span>Kit free</span>' + Object.entries(L.KIT).map(([k, v]) => '<button type="button" data-kit="'+k+'" aria-pressed="'+((S_.kit || 'gym') === k)+'">'+v.n+'</button>').join('') + '</div>';
}
function exCard(e, S_){
  const L = XL(), x = L && e.id ? L.X[e.id] : null;
  const open = S_.sets[e.name], gd = e.timed ? null : guideFor(e, S_.iso);
  let html = '<div class="ex"><div class="ex-top">' + (x ? '<button type="button" class="ex-name ex-link" data-coach="'+x.id+'" data-slot="'+(e.slot || '')+'">'+esc(e.name)+PLAY+'</button>' : '<span class="ex-name">'+esc(e.name)+'</span>') + '<span class="ex-rx">'+esc(e.rx)+'</span></div>' +
    (x ? '<div class="ex-eq">'+esc(eqText(x))+'</div>' : '') + '<div class="ex-prog">'+esc(e.progress)+'</div>' + (gd ? '<div class="guide">'+esc(gd.text)+'</div>' : '');
  if (!e.timed && open) html += '<div class="sethead"><span></span><span>kg</span><span>Reps</span><span>Reps left</span></div><div class="sets">' + open.map((r, i) => '<div class="setrow"><span>Set '+(i+1)+'</span>' + ['weight','reps','rir'].map(k2 => '<input inputmode="decimal" aria-label="Set '+(i+1)+' '+k2+'" data-set="'+esc(e.name)+'" data-i="'+i+'" data-k="'+k2+'" value="'+esc(r[k2])+'"'+(k2 === 'weight' && gd && gd.weight ? ' placeholder="'+gd.weight+'"' : '')+'>').join('') + '</div>').join('') + '</div>';
  html += '<div class="ex-acts">' + (!e.timed && !open ? '<button type="button" class="link small" data-logsets="'+esc(e.name)+'" data-n="'+e.sets+'">Log sets</button>' : '') +
    (x ? '<button type="button" class="link small" data-coach="'+x.id+'" data-slot="'+(e.slot || '')+'">How to do it</button>' : '') +
    (e.slot && L ? '<button type="button" class="link small" data-swap="'+e.slot+'" aria-expanded="'+(S_.swapOpen === e.slot)+'">'+(S_.swapOpen === e.slot ? 'Close' : 'Swap')+'</button>' : '') + '</div>';
  if (S_.swapOpen === e.slot && L) html += swapList(e, S_);
  return html + '</div>';
}
function swapList(e, S_){
  const L = XL(), kit = S_.kit || 'gym', cur = e.id, usual = (G().usual || {})[e.slot] || slotDefault(e.slot);
  const rows = L.SLOTS[e.slot].opts.map(id => { const x = L.X[id], ok = L.allowed(x, kit);
    return '<div class="alt'+(id === cur ? ' on' : '')+(ok ? '' : ' off')+'"><button type="button" class="alt-pick" data-swappick="'+e.slot+':'+id+'" aria-pressed="'+(id === cur)+'"><b>'+esc(x.n)+'</b><span>'+esc(eqText(x))+(ok ? '' : ', not in today\'s kit')+'</span></button><button type="button" class="alt-watch" data-coach="'+id+'" data-slot="'+e.slot+'" aria-label="Watch '+esc(x.n)+'">'+PLAY+'</button></div>'; }).join('');
  return '<div class="swaps">' + rows + (cur && cur !== usual ? '<button type="button" class="link small" data-usual="'+e.slot+':'+cur+'">Make '+esc(L.X[cur].n.toLowerCase())+' my usual</button>' : '<p class="small muted">This is your usual for this slot.</p>') + '</div>';
}
function setKit(k){
  const S_ = state.sess, L = XL(); S_.kit = k;
  Object.keys(S_.swaps).forEach(sl => { const x = L.X[S_.swaps[sl]]; if (!x || !L.allowed(x, k)) delete S_.swaps[sl]; });
  renderSession();
}
function pickSwap(v){ const [slot, id] = v.split(':'); state.sess.swaps[slot] = id; state.sess.swapOpen = null; renderSession(); toast(XL().X[id].n + ' it is.'); }
function makeUsual(v){ const [slot, id] = v.split(':'); const g = G(); g.usual = g.usual || {}; g.usual[slot] = id; saveGame(); renderSession(); toast('Saved as your usual.'); }

/* ---------- the gym coach screen ---------- */
function clubLook(){ if (!started()) return {}; const c = myClub(); return {c1: c.c1, c2: c.c2, short: c.short, code: c.code}; }
function openCoach(id, ctx){
  const L = XL(); if (!L || !L.X[id]) return;
  const inSession = !!(state.sess && ctx && ctx.slot);
  state.coach = {id, slot: ctx && ctx.slot || '', base: inSession ? currentIn(ctx.slot) : null};
  let el = $('#coach');
  if (!el) { el = document.createElement('div'); el.id = 'coach'; el.className = 'coach'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
  el.innerHTML = '<div class="coach-top" id="coach-top"></div><div class="coach-stage" id="coach-stage"><div class="coach-cap" aria-live="off"></div><div class="coach-hint">Drag to turn</div></div><div class="coach-body" id="coach-body"></div>';
  renderCoachText();
  requestAnimationFrame(() => el.classList.add('open'));
  if (window.Scene3D && Scene3D.ok) Scene3D.setVisible(false);
  const st = $('#coach-stage');
  const go = () => { if (!state.coach || !window.Coach) return; if (!Coach.mount(st, state.coach.id, clubLook())) st.classList.add('flat'); };
  if (window.Coach) go(); else window.addEventListener('coach-ready', go, {once: true});
}
function currentIn(slot){
  const S_ = state.sess; if (!S_) return null;
  const m = findMatch(S_.k), p = E.programme(SEASON().focus, m.k, m.workout, S_.size, m.diff);
  const e = sessionExercises(S_, p).find(x => x.slot === slot);
  return e ? {id: e.id, rx: e.rx} : null;
}
function renderCoachText(){
  const L = XL(), c = state.coach, x = L.X[c.id];
  $('#coach-top').innerHTML = '<button type="button" class="coach-x" data-coachclose aria-label="Close">'+'<svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4l8 8M12 4l-8 8"/></svg></button><div><b>'+esc(x.n)+'</b><span>'+esc(c.slot ? L.SLOTS[c.slot].n : 'Exercise library')+'</span></div>';
  const base = c.base, others = c.slot ? L.SLOTS[c.slot].opts.filter(i => i !== x.id) : [];
  const kit = state.sess ? state.sess.kit || 'gym' : 'gym';
  let top = '';
  if (base && base.id === x.id) top = '<p class="coach-rx">In today\'s session: <b>'+esc(base.rx)+'</b></p>';
  else if (base) top = '<button type="button" class="btn wide" data-coachuse="'+c.slot+':'+x.id+'">Use this today instead of '+esc(L.X[base.id].n.toLowerCase())+'</button>';
  $('#coach-body').innerHTML = '<div class="coach-eq">'+x.eq.map(t => '<span>'+esc(L.EQ[t])+'</span>').join('')+'</div>' + top +
    '<p class="small muted">Works: '+esc(x.mu)+'</p>' +
    '<h4>Set up</h4><p>'+esc(x.set)+'</p>' +
    '<h4>How to do it</h4><ol class="coach-how">'+x.how.map(s => '<li>'+esc(s)+'</li>').join('')+'</ol>' +
    '<h4>Good form</h4><ul class="coach-cues">'+x.cue.map(s => '<li>'+esc(s)+'</li>').join('')+'</ul>' +
    '<h4>Avoid</h4><ul class="coach-avoid">'+x.avoid.map(s => '<li>'+esc(s)+'</li>').join('')+'</ul>' +
    (others.length ? '<h4>Swap for</h4><div class="swaps">' + others.map(id => { const o = L.X[id], ok = L.allowed(o, kit); return '<div class="alt'+(ok ? '' : ' off')+'"><button type="button" class="alt-pick" data-coachview="'+id+'"><b>'+esc(o.n)+'</b><span>'+esc(eqText(o))+'</span></button><button type="button" class="alt-watch" data-coachview="'+id+'" aria-label="Watch '+esc(o.n)+'">'+PLAY+'</button></div>'; }).join('') + '</div>' : '');
}
function coachView(id){
  state.coach.id = id; renderCoachText();
  const b = $('#coach-body'); if (b) b.scrollTop = 0; const el = $('#coach'); if (el) el.scrollTop = 0;
  if (window.Coach && Coach.ok) Coach.set(id);
}
function coachUse(v){ const [slot, id] = v.split(':'); if (state.sess) { state.sess.swaps[slot] = id; state.sess.swapOpen = null; } closeCoach(); if (state.sess) renderSession(); toast(XL().X[id].n + ' it is.'); }
function closeCoach(){
  if (window.Coach) Coach.unmount();
  const el = $('#coach'); if (el) el.remove();
  state.coach = null;
  if (window.Scene3D && Scene3D.ok) Scene3D.setVisible(state.view === 'home' && !state.sheet);
}

/* ---------- the exercise library ---------- */
const LIB_GROUPS = [['Legs', ['squat', 'legs']], ['Push', ['pushH', 'pushI', 'pushV']], ['Pull', ['pullV', 'pullH']], ['Hips and back', ['hinge', 'glutes', 'backext']], ['Core and carries', ['coreA', 'coreB', 'carry']], ['Arms and shoulders', ['biceps', 'biceps2', 'triceps', 'triceps2', 'lateral']]];
function openLibrary(){
  const L = XL(); if (!L) return;
  openSheet('library', 'Exercise library');
  sheetBody('<h3 id="sheet-title">Exercise library</h3><p class="muted">Every exercise in the programme and its swaps. Tap one to watch it and read how to do it well.</p>' +
    LIB_GROUPS.map(([n, slots]) => { const ids = [...new Set(slots.flatMap(s => L.SLOTS[s].opts))]; return '<h2>'+n+'</h2><div class="swaps lib">' + ids.map(id => '<div class="alt"><button type="button" class="alt-pick" data-coach="'+id+'"><b>'+esc(L.X[id].n)+'</b><span>'+esc(eqText(L.X[id]))+'</span></button><button type="button" class="alt-watch" data-coach="'+id+'" aria-label="Watch '+esc(L.X[id].n)+'">'+PLAY+'</button></div>').join('') + '</div>'; }).join(''));
}

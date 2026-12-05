/* The Season: the canteen. Recipe cards (ingredients and method), meal-aware food lists, and your own foods and
   recipes, kept in the game save so they sync to the sheet and stay put. */
const MEAL_CODE = {Breakfast: 'B', Lunch: 'L', Dinner: 'D', Snacks: 'S'};
const sheetFoods = () => (D() && D().foods) || [];
function recipeFor(name){ return (window.RECIPES || []).find(r => r.name === name) || null; }
function myItems(){ return (G() && G().kitchen && G().kitchen.items) || []; }
function myItem(id){ return myItems().find(k => k.id === id) || null; }
function foodMeals(f){
  if (f.meals && f.meals.length) return f.meals;
  if (f.source === 'Canteen') { const r = recipeFor(f.food); return r ? r.meals : MEALS; }
  const code = (window.FOOD_MEALS || {})[f.food];
  return code ? MEALS.filter(m => code.includes(MEAL_CODE[m])) : MEALS;
}
const suits = (f, meal) => !meal || foodMeals(f).includes(meal);
function canteenFoods(){
  const rows = sheetFoods().filter(f => f.source === 'Canteen').map(f => Object.assign({}, f, {recipe: !!recipeFor(f.food)}));
  (window.RECIPES || []).forEach(r => { if (!rows.some(x => x.food === r.name)) rows.push({food: r.name, serving: '1 portion', protein: r.protein, kcal: r.kcal, source: 'Canteen', recipe: true}); });
  return rows;
}
function mineAsFood(k){
  return {food: k.name, serving: k.per100 ? '100 g' : (k.serving || '1 serving'), protein: num(k.protein) || 0, kcal: num(k.kcal) || 0,
    per100: !!k.per100, servingG: k.servingG || null, source: 'Your canteen', kid: k.id, recipe: k.kind === 'recipe', meals: k.meals && k.meals.length ? k.meals : MEALS};
}
function mineFoods(){
  const own = myItems().map(mineAsFood);
  return own.concat(sheetFoods().filter(f => f.source === 'Saved' && !own.some(o => o.food === f.food)));
}
const commonFoods = () => sheetFoods().filter(f => f.source !== 'Canteen' && f.source !== 'Saved');
function recentFoods(meal){
  const seen = new Set(), out = [];
  ((D() && D().foodLog) || []).slice().sort((a,b) => a.date < b.date ? 1 : -1).forEach(e => {
    if ((meal && e.meal !== meal) || seen.has(e.food) || out.length >= 8) return; seen.add(e.food);
    const sv = num(e.servings) || 1;
    out.push({food: e.food, serving: e.serving, protein: (num(e.protein)||0)/sv, kcal: (num(e.kcal)||0)/sv, source: e.source || 'Recent'});
  });
  return out;
}
function foodMatches(q, meal){
  const toks = q.toLowerCase().split(/\s+/).filter(Boolean), seen = new Set();
  const pool = [...mineFoods(), ...canteenFoods(), ...commonFoods(), ...recentFoods()].filter(f => { if (seen.has(f.food)) return false; seen.add(f.food); return true; });
  const hits = pool.filter(f => toks.every(t => f.food.toLowerCase().includes(t)));
  return hits.filter(f => suits(f, meal)).concat(hits.filter(f => !suits(f, meal))).slice(0, 30);
}
function itemHtml(f, i){
  return '<button type="button" class="food-item" data-pick="'+i+'"><div class="fn">'+esc(f.food)+(f.recipe ? '<span class="rtag">Recipe</span>' : '')+'</div><div class="fs">'+(f.per100 ? 'per 100 g' : esc(f.serving))+', <span class="fp">'+fmtG(f.protein)+' g protein</span>, '+g0(f.kcal)+' kcal</div></button>';
}
function listAdder(F){
  let html = ''; F.list = [];
  const add = (title, arr) => { if (!arr.length) return; html += '<p class="fgroup">'+title+'</p>' + arr.map(f => { F.list.push(f); return itemHtml(f, F.list.length-1); }).join(''); };
  return {add, out: () => html, raw: s => { html += s; }};
}

/* ---------- the picker you get from "Add food" ---------- */
function renderFoodResults(){
  const F = state.food, box = $('#fres'); if (!box) return;
  const L = listAdder(F), low = F.meal.toLowerCase(), meal = F.all ? null : F.meal;
  if (!F.q.trim()){
    L.add(F.all ? 'Recent' : 'Recent at ' + low, recentFoods(meal));
    L.add('Canteen recipes', canteenFoods().filter(f => suits(f, meal)));
    L.add('Your foods and recipes', mineFoods().filter(f => suits(f, meal)));
    L.add(F.all ? 'Everyday foods' : 'Everyday ' + low + ' foods', commonFoods().filter(f => suits(f, meal)));
    L.raw('<div class="row-btns"><button type="button" class="btn ghost small" data-kcreate>Add your own food or recipe</button><button type="button" class="btn ghost small" data-allfoods>'+(F.all ? 'Only ' + low + ' foods' : 'Show all foods')+'</button></div>');
  } else {
    const m = foodMatches(F.q, F.meal); L.add('Matches', m);
    if (!m.length) L.raw('<p class="muted" style="margin-top:14px">Nothing in your foods matches that.</p>');
    L.raw('<div class="row-btns"><button type="button" class="btn ghost small" data-offsearch>'+(F.offState === 'loading' ? 'Searching Open Food Facts' : 'Search Open Food Facts')+'</button><button type="button" class="btn ghost small" data-quickadd>Quick add</button><button type="button" class="btn ghost small" data-kcreate>Add your own</button></div>');
    if (F.offState === 'error') L.raw('<p class="muted small" style="margin-top:10px">Open Food Facts did not respond. Try again in a minute, or use quick add.</p>');
    if (F.offState === 'done' && !F.off.length) L.raw('<p class="muted small" style="margin-top:10px">No UK products found with protein listed.</p>');
    L.add('Open Food Facts (UK products, crowd-sourced)', F.off);
  }
  box.innerHTML = L.out();
}

/* ---------- the recipe book you get from the canteen ---------- */
function suggestMeal(){ const h = new Date().getHours() + new Date().getMinutes()/60; return h < 10.5 ? 'Breakfast' : h < 14.5 ? 'Lunch' : h < 17 ? 'Snacks' : 'Dinner'; }
function openBook(step){
  if (!G()) { toast('Start your club first.'); return; }
  state.logDate = state.logDate || todayISO();
  state.food = {mode: 'book', step: 'book', filter: 'All', meal: suggestMeal(), q: '', list: [], off: [], offState: '', pick: null, servings: 1, grams: 100, save: false};
  openSheet('food', 'The canteen');
  if (step === 'create') return openCreate();
  renderFood();
}
function renderBook(){
  const F = state.food, L = listAdder(F), flt = F.filter;
  const chips = '<div class="chips" role="group" aria-label="Show">' + ['All', ...MEALS, 'Yours'].map(x => '<button type="button" data-bookf="'+x+'" aria-pressed="'+(flt === x)+'">'+x+'</button>').join('') + '</div>';
  const meal = MEALS.includes(flt) ? flt : null;
  if (flt !== 'Yours') L.add('Canteen recipes', canteenFoods().filter(f => suits(f, meal)));
  const mine = mineFoods().filter(f => suits(f, meal));
  if (mine.length) L.add('Your foods and recipes', mine);
  else if (flt === 'Yours') L.raw('<p class="muted" style="margin-top:14px">Nothing of your own yet. Add a food or recipe once and it stays here, and in the food search, from then on.</p>');
  sheetBody('<h3 id="sheet-title">The canteen</h3><p class="muted">Tap a recipe for the ingredients and method.</p>' + chips +
    '<div class="row-btns"><button type="button" class="btn small" data-kcreate>Add your own food or recipe</button></div>' + L.out());
}

/* ---------- a recipe card ---------- */
function recipeView(f){
  const k = f.kid ? myItem(f.kid) : null, r = k ? null : recipeFor(f.food);
  if (k) return {name: k.name, portions: num(k.portions) || null, time: k.time || '', cost: null, protein: num(k.protein) || 0, kcal: num(k.kcal) || 0, serving: k.per100 ? '100 g' : (k.serving || '1 serving'),
    meals: k.meals && k.meals.length ? k.meals : MEALS, ingredients: k.ingredients || [], steps: k.steps || [], tip: k.notes || '', mine: true, id: k.id, kind: k.kind};
  return {name: f.food, portions: r ? r.portions : null, time: r ? r.time : '', cost: r ? r.cost : null, protein: f.protein, kcal: f.kcal, serving: f.serving,
    meals: foodMeals(f), ingredients: r ? r.ingredients : [], steps: r ? r.steps : [], tip: r ? r.tip : '', mine: f.source === 'Saved', id: null, kind: r ? 'recipe' : 'food'};
}
function renderRecipe(){
  const F = state.food, v = recipeView(F.pick);
  if (!v.meals.includes(F.meal) && F.mode === 'book') F.meal = v.meals.includes(suggestMeal()) ? suggestMeal() : v.meals[0];
  const isRecipe = v.kind === 'recipe' || v.ingredients.length || v.steps.length;
  const meta = [v.portions ? (v.portions === 1 ? 'Makes 1 portion' : 'Makes ' + v.portions + ' portions') : '', v.time, v.cost ? 'about £' + v.cost.toFixed(2) + ' a portion' : ''].filter(Boolean).join(' · ');
  const per = isRecipe ? 'a portion' : (v.serving.startsWith('per') ? v.serving : 'per ' + v.serving);
  const mealChips = '<div class="chips" role="group" aria-label="Meal">' + MEALS.map(m => '<button type="button" data-meal="'+m+'" aria-pressed="'+(F.meal===m)+'">'+m+'</button>').join('') + '</div>';
  let html = '<h3 id="sheet-title">'+esc(v.name)+'</h3>' + (meta ? '<p class="rmeta">'+esc(meta)+'</p>' : '') +
    '<div class="rnut"><span><b>'+fmtG(v.protein)+' g</b> protein</span><span><b>'+g0(v.kcal)+'</b> kcal</span><span class="muted">'+esc(per)+'</span></div>' +
    '<p class="small muted" style="margin:8px 0 0">Suits '+v.meals.map(m => m.toLowerCase()).join(', ')+'</p>' +
    (F.mode === 'book' ? mealChips : '') +
    '<div class="row-btns"><button type="button" class="btn wide" data-recipeadd>Add to '+F.meal.toLowerCase()+'</button></div>';
  if (v.ingredients.length) html += '<h4 class="rh">Ingredients</h4>' + (v.portions && v.portions > 1 ? '<p class="small muted" style="margin:0 0 4px">For the whole batch of '+v.portions+'</p>' : '') + '<ul class="ingr">' + v.ingredients.map(x => '<li>'+esc(x)+'</li>').join('') + '</ul>';
  if (v.steps.length) html += '<h4 class="rh">Method</h4><ol class="steps">' + v.steps.map(x => '<li>'+esc(x)+'</li>').join('') + '</ol>';
  if (!isRecipe && !v.mine) html += '<p class="small muted">An everyday food rather than a recipe, so there is no method.</p>';
  if (v.tip) html += '<p class="rtip">'+esc(v.tip)+'</p>';
  if (v.id) html += '<div class="row-btns"><button type="button" class="btn ghost small" data-kedit="'+v.id+'">Edit</button><button type="button" class="btn ghost small'+(F.delArm === v.id ? ' danger' : '')+'" data-kdel="'+v.id+'">'+(F.delArm === v.id ? 'Tap again to delete' : 'Delete')+'</button></div>';
  html += '<p><button type="button" class="link small" data-foodback>'+(F.mode === 'book' ? 'Back to the canteen' : 'Back to search')+'</button></p>';
  sheetBody(html);
}

/* ---------- adding and editing your own ---------- */
function openCreate(id){
  const F = state.food; if (!F) return openBook('create');
  if (!G()) { toast('Start your club first.'); return; }
  const k = id ? myItem(id) : null;
  F.edit = k ? k.id : null; F.delArm = null;
  F.ck = k ? {kind: k.kind, meals: (k.meals || []).slice()} : {kind: 'food', meals: F.mode === 'log' ? [F.meal] : []};
  F.step = 'create'; renderFood();
}
function renderCreate(){
  const F = state.food, k = F.edit ? myItem(F.edit) : null, ck = F.ck, v = (x) => esc(x == null ? '' : String(x));
  const kindChips = '<div class="chips" role="group" aria-label="Type">' + [['food', 'A food'], ['recipe', 'A recipe']].map(([id, t]) => '<button type="button" data-kkind="'+id+'" aria-pressed="'+(ck.kind === id)+'">'+t+'</button>').join('') + '</div>';
  const mealChips = '<div class="chips" role="group" aria-label="Meals it suits">' + MEALS.map(m => '<button type="button" data-kmeal="'+m+'" aria-pressed="'+ck.meals.includes(m)+'">'+m+'</button>').join('') + '</div>';
  sheetBody('<h3 id="sheet-title">'+(k ? 'Edit ' + esc(k.name) : 'Add your own')+'</h3><p class="muted">Add it once and it stays in your canteen and the food search.</p>' +
    '<form id="kform" class="qa kform'+(ck.kind === 'recipe' ? ' is-recipe' : '')+'" autocomplete="off">' + kindChips +
    '<label for="k-name">Name</label><input id="k-name" name="name" required value="'+v(k && k.name)+'">' +
    '<p class="lab" style="margin:16px 0 0;font-weight:700">Meals it suits</p>' + mealChips +
    '<label for="k-serv">Serving</label><input id="k-serv" name="serving" placeholder="'+(ck.kind === 'recipe' ? '1 portion' : 'For example 1 bar, 150 g or 1 bowl')+'" value="'+v(k && !k.per100 ? k.serving : '')+'">' +
    '<div class="two"><div><label for="k-p">Protein per serving, g</label><input id="k-p" name="protein" inputmode="decimal" required value="'+v(k && k.protein)+'"></div><div><label for="k-k">Calories per serving, kcal</label><input id="k-k" name="kcal" inputmode="numeric" value="'+v(k && k.kcal)+'"></div></div>' +
    (k && k.per100 ? '<p class="small muted">Saved from Open Food Facts with figures per 100 g. Saving here switches it to the serving above.</p>' : '') +
    '<div class="ronly"><div class="two"><div><label for="k-por">Portions it makes</label><input id="k-por" name="portions" inputmode="numeric" value="'+v(k && k.portions)+'"></div><div><label for="k-time">Time</label><input id="k-time" name="time" placeholder="30 min" value="'+v(k && k.time)+'"></div></div>' +
    '<label for="k-ing">Ingredients, one per line</label><textarea id="k-ing" name="ingredients" rows="6" placeholder="500 g chicken thighs&#10;1 can chopped tomatoes">'+v(k && (k.ingredients || []).join('\n'))+'</textarea>' +
    '<label for="k-steps">Method, one step per line</label><textarea id="k-steps" name="steps" rows="6" placeholder="Brown the chicken for 5 minutes&#10;Add the tomatoes and simmer for 20 minutes">'+v(k && (k.steps || []).join('\n'))+'</textarea></div>' +
    '<label for="k-notes">Notes (optional)</label><textarea id="k-notes" name="notes" rows="2">'+v(k && k.notes)+'</textarea>' +
    '<div class="row-btns"><button class="btn wide" type="submit">'+(k ? 'Save changes' : 'Save to my canteen')+'</button></div>' +
    '<p><button type="button" class="link small" data-kback>Cancel</button></p></form>');
}
function setKind(kind){
  const F = state.food; F.ck.kind = kind;
  const form = $('#kform'); if (!form) return;
  form.classList.toggle('is-recipe', kind === 'recipe');
  form.querySelectorAll('[data-kkind]').forEach(x => x.setAttribute('aria-pressed', x.dataset.kkind === kind));
  const s = $('#k-serv'); if (s) s.placeholder = kind === 'recipe' ? '1 portion' : 'For example 1 bar, 150 g or 1 bowl';
}
function toggleKMeal(m, btn){
  const ms = state.food.ck.meals, i = ms.indexOf(m);
  if (i >= 0) ms.splice(i, 1); else ms.push(m);
  btn.setAttribute('aria-pressed', ms.includes(m));
}
function upsertMine(item){
  const g = G(); g.kitchen = g.kitchen || {items: []};
  const items = g.kitchen.items, at = items.findIndex(x => x.id === item.id);
  if (at >= 0) items[at] = item; else items.push(item);
  saveGame();
}
const newKid = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function saveCreate(form){
  const F = state.food, fd = new FormData(form), ck = F.ck, old = F.edit ? myItem(F.edit) : null;
  const name = String(fd.get('name') || '').trim(), p = num(String(fd.get('protein') || '').replace(',', '.')), kc = num(String(fd.get('kcal') || '').replace(',', '.'));
  if (!name) { toast('Give it a name.'); return; }
  if (p === null || p < 0) { toast('Add the protein per serving.'); return; }
  if (myItems().some(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== F.edit)) { toast('You already have something called ' + name + '.'); return; }
  const lines = s => String(s || '').split('\n').map(x => x.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
  const isR = ck.kind === 'recipe';
  const item = {id: F.edit || newKid(), kind: ck.kind, name, meals: ck.meals.length ? MEALS.filter(m => ck.meals.includes(m)) : MEALS.slice(),
    serving: String(fd.get('serving') || '').trim() || (isR ? '1 portion' : '1 serving'), protein: Math.round(p * 10) / 10, kcal: kc === null ? 0 : Math.round(kc),
    portions: isR ? (num(fd.get('portions')) || null) : null, time: isR ? String(fd.get('time') || '').trim() : '',
    ingredients: isR ? lines(fd.get('ingredients')) : [], steps: isR ? lines(fd.get('steps')) : [], notes: String(fd.get('notes') || '').trim(),
    added: old && old.added || new Date().toISOString(), updated: new Date().toISOString()};
  upsertMine(item);
  toast(old ? 'Changes saved' : name + ' saved to your canteen');
  F.edit = null;
  if (F.mode === 'book' || old) { F.pick = mineAsFood(item); F.step = 'recipe'; }
  else { F.step = 'search'; F.q = ''; }
  renderFood();
}
function deleteMine(id){
  const F = state.food;
  if (F.delArm !== id) { F.delArm = id; return renderFood(); }
  const g = G(); g.kitchen.items = g.kitchen.items.filter(x => x.id !== id); saveGame();
  F.delArm = null; F.pick = null; F.step = F.mode === 'book' ? 'book' : 'search';
  toast('Deleted'); renderFood();
}
/* foods saved from quick add or Open Food Facts go into your canteen, tagged with the meal you added them to */
function saveFoodToMine(s, meal){
  if (!G() || !s || !s.food) return;
  const old = myItems().find(x => x.name.toLowerCase() === s.food.toLowerCase());
  const meals = old ? Array.from(new Set([...(old.meals || []), meal].filter(Boolean))) : (meal ? [meal] : MEALS.slice());
  upsertMine(Object.assign({}, old || {}, {id: old ? old.id : newKid(), kind: old ? old.kind : 'food', name: s.food, meals, serving: s.per100 ? '100 g' : (s.serving || '1 serving'),
    protein: s.protein, kcal: s.kcal, per100: !!s.per100, servingG: s.servingG || null, added: old && old.added || new Date().toISOString(), updated: new Date().toISOString()}));
}

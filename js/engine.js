/* The Season: game engine. Pure functions, no DOM. Works in the browser and in node for testing.
   A season is 20 clubs, 38 rounds (home and away). The user's club is always team 0.
   The user's results come from how they lived each matchday; every other result is simulated. */
(function (root) {
  'use strict';
  const N = 20, ROUNDS = 38, HALF = 19;
  const TIER_BASE = [74, 70, 66, 62];   // difficulty of the weakest opponent, by division
  const SPREAD = 24;                     // extra difficulty for the strongest opponent
  const AWAY = 3;                        // away games are a little harder
  const PROMOTE = 3, RELEGATE = 3;

  /* ---------- randomness (seeded, so every result can be reproduced) ---------- */
  function hash(str) { let h = 2166136261; const s = String(str); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    let a = (typeof seed === 'number' ? seed : hash(seed)) >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function poisson(lambda, r) { const L = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 12); return k - 1; }
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- the shape of a season (periodisation) ----------
     Each value is how hard that match's opponent should be (0 weakest, 1 strongest).
     Hard fixtures line up with the heavy training phases; the weakest sides fall in the winter-break deload. */
  const CURVE1 = [0.15, 0.25, 0.2, 0.35, 0.3, 0.45, 0.4, 0.55, 0.5, 0.6, 0.65, 0.7, 0.6, 0.75, 0.8, 0.7, 0.85, 0.9, 0.0];
  const CURVE2 = [0.0, 0.3, 0.4, 0.5, 0.45, 0.6, 0.65, 0.55, 0.7, 0.75, 0.8, 0.65, 0.85, 0.9, 0.7, 0.95, 0.85, 0.9, 1.0];
  const PHASES = [
    { from: 0, to: 8, key: 'opening', name: 'Opening weeks', aim: 'Learn the movements and find your working weights. Leave three reps in the tank.' },
    { from: 9, to: 17, key: 'autumn', name: 'Autumn', aim: 'Build. Add a rep or a little weight whenever every set reaches the top of the range.' },
    { from: 18, to: 19, key: 'break', name: 'Winter break', aim: 'Deload. Lighter sessions against the weaker sides so your body catches up.' },
    { from: 20, to: 34, key: 'spring', name: 'Spring push', aim: 'Heavier and harder. Finish sets with one or two reps left.' },
    { from: 35, to: 37, key: 'runin', name: 'The run-in', aim: 'Peak. Beat your best numbers in the biggest games of the season.' }
  ];
  const phaseOf = k => typeof k !== 'number' ? PHASES[4] : (PHASES.find(p => k >= p.from && k <= p.to) || PHASES[0]);

  /* ---------- training programme ---------- */
  const FOCI = {
    composition: { name: 'Lose fat, keep muscle', short: 'Body composition', w: { gym: 35, fuel: 25, move: 15, rest: 10, check: 5, prep: 10 }, finisher: 'walk' },
    muscle: { name: 'Build muscle size', short: 'Muscle', w: { gym: 40, fuel: 25, move: 10, rest: 12, check: 3, prep: 10 }, finisher: null },
    physique: { name: 'Chest, arms and legs', short: 'Physique', w: { gym: 40, fuel: 25, move: 10, rest: 12, check: 3, prep: 10 }, finisher: null },
    strength: { name: 'Get stronger', short: 'Strength', w: { gym: 42, fuel: 20, move: 8, rest: 15, check: 5, prep: 10 }, finisher: null },
    cardio: { name: 'Fitness and cardio', short: 'Engine', w: { gym: 30, fuel: 15, move: 30, rest: 10, check: 5, prep: 10 }, finisher: 'intervals' },
    health: { name: 'All-round health', short: 'Health', w: { gym: 30, fuel: 20, move: 20, rest: 15, check: 5, prep: 10 }, finisher: 'walk' }
  };
  const LIFTS = {
    A: [
      { n: 'Goblet squat', main: true, step: '2 kg', slot: 'squat' }, { n: 'Machine chest press', main: true, step: 'one plate', slot: 'pushH' },
      { n: 'Lat pulldown', main: true, step: 'one plate', slot: 'pullV' }, { n: 'Dumbbell Romanian deadlift', step: '2 kg', slot: 'hinge' },
      { n: "Farmer's carry", carry: true, slot: 'carry' }, { n: 'Plank', hold: true, slot: 'coreA' }
    ],
    B: [
      { n: 'Leg press', main: true, step: '10 kg', slot: 'legs' }, { n: 'Seated cable row', main: true, step: 'one plate', slot: 'pullH' },
      { n: 'Dumbbell shoulder press', main: true, step: '1–2 kg', slot: 'pushV' }, { n: 'Hip thrust machine', step: 'one plate', slot: 'glutes' },
      { n: 'Back extension', bw: true, slot: 'backext' }, { n: 'Dead bug', core: true, slot: 'coreB' }
    ]
  };
  // the physique focus: a full chest, arm and leg plan. Chest and arms get direct work on both days; legs stay in on both.
  // The order matters: a Standard day keeps the first four, so the chest and arm priorities come early.
  const PHYSIQUE = {
    A: [
      { n: 'Goblet squat', main: true, step: '2 kg', slot: 'squat' }, { n: 'Machine chest press', main: true, step: 'one plate', slot: 'pushH' },
      { n: 'Incline dumbbell press', main: true, step: '2 kg', slot: 'pushI' }, { n: 'Lat pulldown', main: true, step: 'one plate', slot: 'pullV' },
      { n: 'Dumbbell Romanian deadlift', step: '2 kg', slot: 'hinge' }, { n: 'Dumbbell biceps curl', step: '1–2 kg', slot: 'biceps' },
      { n: 'Overhead dumbbell extension', step: '2 kg', slot: 'triceps2' }
    ],
    B: [
      { n: 'Leg press', main: true, step: '10 kg', slot: 'legs' }, { n: 'Seated cable row', main: true, step: 'one plate', slot: 'pullH' },
      { n: 'Dumbbell shoulder press', main: true, step: '1–2 kg', slot: 'pushV' }, { n: 'Cable triceps pushdown', step: 'one plate', slot: 'triceps' },
      { n: 'Hip thrust machine', step: 'one plate', slot: 'glutes' }, { n: 'Hammer curl', step: '1–2 kg', slot: 'biceps2' },
      { n: 'Dumbbell lateral raise', step: '1 kg', slot: 'lateral' }, { n: 'Dead bug', core: true, slot: 'coreB' }
    ]
  };
  const MUSCLE_EXTRA = { A: [{ n: 'Dumbbell biceps curl', step: '1–2 kg', slot: 'biceps' }], B: [{ n: 'Cable triceps pushdown', step: 'one plate', slot: 'triceps' }, { n: 'Dumbbell lateral raise', step: '1 kg', slot: 'lateral' }] };
  // sets × reps by focus and phase, for main lifts and accessories, plus reps in reserve
  const RX = {
    composition: { opening: ['3 × 10–12', '2 × 12', 3], autumn: ['3 × 8–12', '2 × 10–12', 2], break: ['2 × 10', '2 × 10', 4], spring: ['3 × 8–10', '3 × 10', 2], runin: ['3 × 6–8', '3 × 8–10', 1] },
    health: { opening: ['3 × 10–12', '2 × 12', 3], autumn: ['3 × 8–12', '2 × 10–12', 2], break: ['2 × 10', '2 × 10', 4], spring: ['3 × 8–10', '3 × 10', 2], runin: ['3 × 8', '3 × 10', 1] },
    muscle: { opening: ['3 × 10–12', '3 × 12', 3], autumn: ['4 × 8–12', '3 × 10–12', 2], break: ['2 × 10', '2 × 12', 4], spring: ['4 × 8–10', '3 × 10–12', 1], runin: ['4 × 6–10', '3 × 10', 1] },
    physique: { opening: ['3 × 10–12', '3 × 12', 3], autumn: ['4 × 8–12', '3 × 10–12', 2], break: ['2 × 10', '2 × 12', 4], spring: ['4 × 6–10', '3 × 10–12', 1], runin: ['4 × 6–10', '3 × 10', 1] },
    strength: { opening: ['3 × 8', '2 × 10', 3], autumn: ['4 × 6', '3 × 8–10', 2], break: ['2 × 5', '2 × 8', 4], spring: ['4 × 5', '3 × 8', 2], runin: ['5 × 3–5', '3 × 8', 1] },
    cardio: { opening: ['2 × 12', '2 × 12', 3], autumn: ['3 × 10–12', '2 × 12', 2], break: ['2 × 10', '2 × 10', 4], spring: ['3 × 8–10', '2 × 10–12', 2], runin: ['3 × 8–10', '2 × 10', 2] }
  };
  const FINISH = {
    walk: { opening: 'Incline treadmill walk, 10 min', autumn: 'Incline treadmill walk, 12 min', break: 'Easy walk, 10 min', spring: 'Incline treadmill walk, 15 min', runin: 'Incline treadmill walk, 15 min' },
    intervals: { opening: 'Bike, 12 min steady', autumn: 'Bike intervals: 6 × 30 s hard, 90 s easy', break: 'Bike, 10 min easy', spring: 'Bike intervals: 8 × 30 s hard, 90 s easy', runin: 'Bike intervals: 10 × 30 s hard, 90 s easy' }
  };
  function programme(focus, k, workout, size, diff) {
    const f = FOCI[focus] ? focus : 'composition';
    const ph = phaseOf(k), rx = RX[f][ph.key];
    let list = (f === 'physique' ? PHYSIQUE : LIFTS)[workout].slice();
    if (f === 'muscle') list = list.slice(0, 4).concat(MUSCLE_EXTRA[workout]).concat(list.slice(4));
    const ex = list.map(l => {
      let r = l.main ? rx[0] : rx[1];
      let progress = 'Add ' + (l.step || 'a little weight') + ' when every set reaches the top of the range.';
      if (l.carry) { r = (rx[2] >= 3 ? '2' : '3') + ' × 40 m'; progress = 'Heavier dumbbells when 40 m feels easy.'; }
      if (l.hold) { r = '2 × 20–45 s'; progress = 'Add 5 seconds a session, up to 45.'; }
      if (l.core) { r = '2 × 8 each side'; progress = 'Slow it down before adding reps.'; }
      if (l.bw) { r = '2 × 10–15'; progress = 'Hold a plate once 15 feels easy.'; }
      return { name: l.n, slot: l.slot, step: l.step || '', rx: r, progress, sets: Number((/^(\d+)/.exec(r) || [0, 2])[1]), main: !!l.main, timed: !!(l.carry || l.hold || l.core) };
    });
    let out = ex;
    if (size === 'Standard') out = ex.slice(0, 4).map(e => Object.assign({}, e, { rx: e.rx.replace(/^(\d+)/, m => String(Math.max(2, Number(m) - 1))), sets: Math.max(2, e.sets - 1) }));
    if (size === 'Floor') out = ex.filter(e => e.main).slice(0, 2).map(e => Object.assign({}, e, { rx: e.rx.replace(/^(\d+)/, '2'), sets: 2 }));
    const fin = FOCI[f].finisher && size !== 'Floor' ? FINISH[FOCI[f].finisher][ph.key] : null;
    let note = ph.aim;
    const big = Math.max(1, rx[2] - 1);
    if (diff >= 0.8 && ph.key !== 'break') note = 'Big game. On your first exercise, try to beat last time by one rep or a little weight. Leave ' + big + ' rep' + (big === 1 ? '' : 's') + ' in reserve on the rest.';
    else if (diff <= 0.2) note = 'Easier fixture. Keep it clean and controlled; leave ' + Math.max(3, rx[2]) + ' reps in the tank.';
    return { phase: ph, rir: rx[2], rxMain: rx[0], rxAcc: rx[1], carrySets: rx[2] >= 3 ? 2 : 3, exercises: out, finisher: fin, note, floorAlt: '10 minutes of brisk incline walking also counts as a floor session.' };
  }

  /* ---------- building a season ---------- */
  // clubs: the full club list; carry: [{id, s}] clubs that move with the user (promoted or relegated together)
  function buildSeason(opts) {
    const r = rng(opts.seed + ':build');
    const carry = (opts.carry || []).slice();
    if (opts.rival && opts.rival !== opts.userClub && !carry.some(c => c.id === opts.rival)) {
      const rc = opts.clubs.find(c => c.id === opts.rival);
      if (rc) carry.push({ id: rc.id, s: Math.max(.85, Math.min(1.3, 1.05 + .08 * (opts.tier - rc.tier))) });
    }
    const carryIds = carry.map(c => c.id);
    const pool = opts.clubs.filter(c => c.tier === opts.tier && c.id !== opts.userClub && carryIds.indexOf(c.id) < 0);
    const need = HALF - carry.length;
    const picked = shuffle(pool, r).slice(0, need).sort((a, b) => a.pos - b.pos);
    const opps = picked.map((c, i) => ({ id: c.id, s: round2(1.38 - (i / Math.max(1, picked.length - 1)) * 0.56 + (r() - 0.5) * 0.12) }))
      .concat(carry.map(c => ({ id: c.id, s: round2(c.s) })));
    // rank by strength: 0 strongest
    const byS = opps.slice().sort((a, b) => b.s - a.s);
    byS.forEach((o, i) => { o.diff = round2(1 - i / (HALF - 1)); });
    // first half: assign opponents to the curve, weakest to the easiest slot
    const assign = curve => {
      const slots = curve.map((v, i) => ({ i, v: v + i * 1e-4 })).sort((a, b) => a.v - b.v);
      const weakFirst = byS.slice().reverse();
      const out = new Array(HALF);
      slots.forEach((sl, j) => { out[sl.i] = weakFirst[j]; });
      return out;
    };
    const first = assign(CURVE1), second = assign(CURVE2);
    const teams = [{ id: opts.userClub, s: null, diff: null }].concat(first); // opponent in first-half round k is team k+1
    // circle method: team 0 fixed, plays team k+1 in round k
    const rounds = [];
    for (let k = 0; k < HALF; k++) {
      const rot = []; for (let i = 0; i < HALF; i++) rot.push(1 + ((i + k) % HALF));
      const pairs = [k % 2 === 0 ? [0, rot[0]] : [rot[0], 0]];
      for (let i = 1; i <= 9; i++) { const a = rot[i], b = rot[HALF - i]; pairs.push((k + i) % 2 === 0 ? [a, b] : [b, a]); }
      rounds.push(pairs);
    }
    const idxOf = id => teams.findIndex(t => t.id === id);
    for (let k = 0; k < HALF; k++) {
      const fr = idxOf(second[k].id) - 1; // the first-half round in which the user met this opponent
      rounds.push(rounds[fr].map(p => [p[1], p[0]]));
    }
    const matches = rounds.map((pairs, k) => {
      const p = pairs.find(x => x[0] === 0 || x[1] === 0);
      const opp = p[0] === 0 ? p[1] : p[0], home = p[0] === 0;
      const diff = teams[opp].diff;
      return { k, opp, home, diff, D: Math.round(TIER_BASE[opts.tier] + SPREAD * diff + (home ? 0 : AWAY)), workout: k % 2 === 0 ? 'A' : 'B', date: null, result: null };
    });
    return { n: opts.n || 1, tier: opts.tier, seed: String(opts.seed), start: opts.start, focus: opts.focus || 'composition', teams, rounds, results: new Array(ROUNDS).fill(null), matches, status: 'live', end: null, final: null };
  }

  /* ---------- simulating other games ---------- */
  function simGame(sh, sa, r) {
    const lh = 1.38 * Math.pow(sh / sa, 1.35), la = 1.08 * Math.pow(sa / sh, 1.35);
    return [poisson(lh, r), poisson(la, r)];
  }
  function playRound(season, k, userScore) {
    const r = rng(season.seed + ':round:' + k);
    season.results[k] = season.rounds[k].map(p => {
      if (p[0] === 0 || p[1] === 0) return [userScore[0], userScore[1]]; // already in home–away order
      return simGame(season.teams[p[0]].s, season.teams[p[1]].s, r);
    });
  }

  /* ---------- how the user's day becomes a performance ----------
     input: {session:{status:'full'|'standard'|'floor'|'missed'|null, logged, pb}, proteinG, proteinTarget, proteinHit, foodN, cooked,
             steps, stepTarget, walk, bed, weighed, moodEnergy, prep (0–1), focus} */
  function perform(x) {
    const W = (FOCI[x.focus] || FOCI.composition).w;
    const st = x.session && x.session.status;
    // the session: size first; then logging the sets; then either form (season one) or a new best (once promoted)
    const gymBase = { full: 0.85, standard: 0.75, floor: 0.4 }[st] || 0;
    const ses = x.session || {};
    const logBonus = !gymBase ? 0 : ses.loggedShare >= 0.75 ? 0.1 : ses.logged ? 0.05 : 0;
    const extra = !gymBase ? 0 : x.mode === 'progress' ? (ses.pb ? 0.05 : 0) : (ses.rir ? 0.05 : 0);
    const gym = Math.min(1, gymBase + logBonus + extra);
    // food: protein, then calories against the target, logging, and cooking at home
    let protein = 0;
    if (x.proteinHit) protein = 0.5;
    else if (x.foodN > 0 && x.proteinTarget) protein = 0.5 * Math.min(1, (x.proteinG || 0) / x.proteinTarget) * 0.85;
    let cal = 0;
    if (x.foodN >= 2 && x.kcalTarget && x.kcal) { const r = x.kcal / x.kcalTarget; cal = r >= 0.88 && r <= 1.12 ? 0.2 : r >= 0.75 && r <= 1.25 ? 0.1 : 0; }
    const fuel = Math.min(1, protein + cal + (x.foodN >= 2 ? 0.15 : 0) + (x.cooked ? 0.15 : 0));
    const stepShare = x.steps != null && x.stepTarget ? Math.min(1, x.steps / x.stepTarget) : 0;
    const move = x.walk ? Math.max(0.85, Math.pow(stepShare, 1.3)) : Math.pow(stepShare, 1.3);
    const rest = x.bed ? 1 : 0;
    const check = (x.weighed ? 0.4 : 0) + (x.moodEnergy ? 0.6 : 0);
    const prep = x.prep == null ? 0.5 : x.prep;
    const sc = { gym, fuel, move, rest, check, prep };
    const parts = Object.keys(sc).map(key => ({ key, score: round2(sc[key]), max: W[key], pts: round1(W[key] * sc[key]) }));
    const P = round1(parts.reduce((a, p) => a + p.pts, 0));
    return { P, parts, missed: !st || st === 'missed' };
  }

  /* ---------- deciding the user's match ---------- */
  function decide(season, k, perf) {
    const m = season.matches[k];
    const r = rng(season.seed + ':user:' + k);
    const luck = round1((r() * 2 - 1) * 5);
    const margin = round1(perf.P - m.D + luck);
    let outcome = margin >= 4 ? 'W' : margin <= -6 ? 'L' : 'D';
    if (perf.missed) outcome = 'L';
    else if (perf.P >= 90 && outcome === 'L') outcome = 'D';
    let us, them;
    if (outcome === 'W') {
      const gd = 1 + (margin >= 12 ? 1 : 0) + (margin >= 20 ? 1 : 0) + (margin >= 28 ? 1 : 0);
      them = margin >= 20 ? (r() < 0.75 ? 0 : 1) : (r() < 0.45 ? 0 : r() < 0.8 ? 1 : 2);
      us = them + gd;
    } else if (outcome === 'D') {
      const x = r(); us = them = x < 0.3 ? 0 : x < 0.78 ? 1 : 2;
    } else {
      const gd = 1 + (margin <= -16 ? 1 : 0) + (margin <= -26 ? 1 : 0) + (perf.missed ? 1 : 0);
      us = perf.missed ? 0 : (r() < 0.5 ? 0 : 1);
      them = us + Math.min(4, gd);
    }
    return { us, them, outcome, P: perf.P, D: m.D, luck, margin, parts: perf.parts, missed: perf.missed };
  }
  // Records the result, plays the rest of the round and returns the result
  function resolve(season, k, perf, extra) {
    const m = season.matches[k];
    const res = Object.assign(decide(season, k, perf), extra || {});
    res.events = goalEvents(res, season.seed + ':ev:' + k);
    m.result = res;
    playRound(season, k, m.home ? [res.us, res.them] : [res.them, res.us]);
    if (season.matches.every(x => x.result)) finish(season);
    return res;
  }

  /* Goals are credited to what you did well; goals against come from what slipped. */
  function goalEvents(res, seed) {
    const r = rng(seed);
    const good = res.parts.filter(p => p.score >= 0.6).sort((a, b) => b.pts - a.pts);
    const bad = res.parts.filter(p => p.score < 0.6 && p.max >= 5).sort((a, b) => (b.max - b.pts) - (a.max - a.pts));
    const pick = (list, i) => list.length ? list[(i + Math.floor(r() * 2)) % list.length].key : 'luck';
    const ev = [];
    for (let i = 0; i < res.us; i++) ev.push({ side: 'us', key: pick(good, i) });
    for (let i = 0; i < res.them; i++) ev.push({ side: 'them', key: res.missed && i === 0 ? 'gym' : pick(bad, i) });
    const mins = new Set();
    ev.forEach(e => { let m; do { m = 1 + Math.floor(r() * 93); } while (mins.has(m)); mins.add(m); e.min = m; });
    return ev.sort((a, b) => a.min - b.min);
  }

  /* ---------- the table ---------- */
  function table(season) {
    const rows = season.teams.map((t, i) => ({ i, id: t.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] }));
    season.results.forEach((res, k) => {
      if (!res) return;
      season.rounds[k].forEach((p, j) => {
        const [hg, ag] = res[j], h = rows[p[0]], a = rows[p[1]];
        h.p++; a.p++; h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
        if (hg > ag) { h.w++; a.l++; h.pts += 3; h.form.push('W'); a.form.push('L'); }
        else if (hg < ag) { a.w++; h.l++; a.pts += 3; h.form.push('L'); a.form.push('W'); }
        else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('D'); a.form.push('D'); }
      });
    });
    rows.forEach(x => { x.gd = x.gf - x.ga; x.form = x.form.slice(-5); });
    rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || (a.i === 0 ? -1 : b.i === 0 ? 1 : a.i - b.i));
    rows.forEach((x, n) => { x.pos = n + 1; });
    return rows;
  }
  function zone(tier, pos) {
    if (pos <= PROMOTE) return tier === 0 ? (pos === 1 ? 'champions' : 'top') : 'up';
    if (pos > N - RELEGATE && tier < 3) return 'down';
    if (tier > 0 && pos >= 4 && pos <= 7) return 'po';
    return '';
  }
  function finish(season) {
    const t = table(season), me = t.find(x => x.i === 0);
    const z = zone(season.tier, me.pos);
    season.final = { pos: me.pos, pts: me.pts, w: me.w, d: me.d, l: me.l, gf: me.gf, ga: me.ga, zone: z === 'po' ? '' : z, table: t.map(x => ({ id: x.id, pos: x.pos, pts: x.pts, s: season.teams[x.i].s })) };
    if (season.tier > 0) setupPlayoffs(season);
    season.status = season.po && season.po.matches.length ? 'playoffs' : 'ended';
  }

  /* ---------- play-offs: 4th v 7th and 5th v 6th, single legs, then the final at Wembley ---------- */
  function knockout(sa, sb, r) {
    const g = simGame(sa, sb, r);
    if (g[0] !== g[1]) return { g, w: g[0] > g[1] ? 0 : 1 };
    return { g, w: r() < sa / (sa + sb) ? 0 : 1, pens: true };
  }
  function poMatch(season, k, opp, home, workout) {
    const diff = season.teams[opp].diff;
    return { k, opp, home: k === 'F' ? true : home, neutral: k === 'F', diff, D: Math.round(TIER_BASE[season.tier] + SPREAD * diff + (k === 'F' ? 4 : home ? 1 : AWAY + 1)), workout, date: null, result: null };
  }
  function finalAI(season, r) {
    const po = season.po, a = po.semiRes[0].w, b = po.semiRes[1].w;
    const k = knockout(season.teams[a].s, season.teams[b].s, r);
    po.finalRes = { teams: [a, b], g: k.g, w: k.w ? b : a, pens: k.pens };
    po.winner = po.finalRes.w;
  }
  function setupPlayoffs(season) {
    const t = table(season), seeds = t.slice(3, 7).map(x => x.i);
    const po = season.po = { seeds, semis: [[seeds[0], seeds[3]], [seeds[1], seeds[2]]], semiRes: [null, null], finalRes: null, matches: [], winner: null };
    const r = rng(season.seed + ':po');
    po.semis.forEach((p, j) => { if (p[0] !== 0 && p[1] !== 0) { const k = knockout(season.teams[p[0]].s, season.teams[p[1]].s, r); po.semiRes[j] = { g: k.g, w: k.w ? p[1] : p[0], pens: k.pens }; } });
    const mine = po.semis.findIndex(p => p.indexOf(0) >= 0);
    const lastW = season.matches[ROUNDS - 1].workout;
    if (mine < 0) finalAI(season, r);
    else { const p = po.semis[mine]; po.matches.push(poMatch(season, 'SF', p[0] === 0 ? p[1] : p[0], p[0] === 0, lastW === 'A' ? 'B' : 'A')); }
  }
  // decides a knockout match: a draw goes to penalties
  function resolvePO(season, m, perf, extra) {
    const r = rng(season.seed + ':po:' + m.k);
    const luck = round1((r() * 2 - 1) * 5);
    const margin = round1(perf.P - m.D + luck);
    const base = decide(Object.assign({}, season, { matches: [m], seed: season.seed + ':po' + m.k }), 0, perf);
    const res = Object.assign(base, extra || {});
    res.won = res.outcome === 'W';
    if (res.outcome === 'D') {
      const shoot = margin + (r() * 2 - 1) * 6;
      res.won = !perf.missed && shoot >= 0;
      res.pens = res.won ? (r() < .5 ? '4–3' : '5–4') : (r() < .5 ? '3–4' : '4–5');
    }
    res.events = goalEvents(res, season.seed + ':poev:' + m.k);
    m.result = res;
    const po = season.po;
    if (m.k === 'SF') {
      const j = po.semis.findIndex(p => p.indexOf(0) >= 0);
      po.semiRes[j] = { g: m.home ? [res.us, res.them] : [res.them, res.us], w: res.won ? 0 : m.opp, pens: !!res.pens };
      if (res.won) po.matches.push(poMatch(season, 'F', po.semiRes[1 - j].w, true, m.workout === 'A' ? 'B' : 'A'));
      else { finalAI(season, r); season.status = 'ended'; }
    } else {
      po.finalRes = { teams: [0, m.opp], g: [res.us, res.them], w: res.won ? 0 : m.opp, pens: !!res.pens };
      po.winner = po.finalRes.w;
      season.final.zone = res.won ? 'up' : '';
      season.final.playoff = res.won ? 'won' : 'lost';
      season.status = 'ended';
    }
    return res;
  }
  // put a rival into a season that has already started, in the slot closest to their strength
  function swapRival(season, rivalId, clubs) {
    if (season.teams.some(t => t.id === rivalId)) return false;
    const rc = clubs.find(c => c.id === rivalId); if (!rc) return false;
    const want = Math.max(.85, Math.min(1.3, 1.05 + .08 * (season.tier - rc.tier)));
    let best = 1; season.teams.forEach((t, i) => { if (i && Math.abs(t.s - want) < Math.abs(season.teams[best].s - want)) best = i; });
    season.teams[best].id = rivalId;
    return true;
  }
  // The next division and who comes with you
  function nextTier(season) {
    const z = season.final.zone;
    if (z === 'up') return season.tier - 1;
    if (z === 'down') return season.tier + 1;
    return season.tier;
  }
  function carryFor(season) {
    const z = season.final.zone, t = season.final.table.filter(x => x.id !== season.teams[0].id);
    if (z === 'up') return t.slice(0, 2).map(x => ({ id: x.id, s: 0.92 + Math.min(0.2, (x.s - 1) * 0.5) }));
    if (z === 'down') return t.slice(-2).map(x => ({ id: x.id, s: 1.18 + Math.min(0.12, (x.s - 0.8) * 0.3) }));
    return [];
  }

  /* ---------- the board ----------
     week: {points, maxPoints, basics (0–1 average), pos, tier, loggedDays (0–7)} */
  function boardWeek(w) {
    const results = w.maxPoints ? w.points / w.maxPoints : 0.6;
    const pos = w.pos == null ? 0.6 : w.pos <= PROMOTE ? 1 : w.pos <= 7 ? 0.75 : w.pos <= 12 ? 0.5 : w.pos <= 17 ? 0.3 : 0.15;
    const logged = (w.loggedDays || 0) / 7;
    return Math.round(100 * (0.4 * results + 0.3 * (w.basics || 0) + 0.2 * pos + 0.1 * logged));
  }
  function confidence(prev, week) { return Math.round(0.5 * (prev == null ? 70 : prev) + 0.5 * week); }
  function verdict(c) {
    if (c >= 85) return 'The board are delighted';
    if (c >= 70) return 'Full backing from the board';
    if (c >= 55) return 'The board are patient, but watching';
    if (c >= 40) return 'The board are concerned';
    return 'The board want a response';
  }

  const round1 = v => Math.round(v * 10) / 10;
  const round2 = v => Math.round(v * 100) / 100;

  root.Engine = { N, ROUNDS, HALF, TIER_BASE, FOCI, PHASES, phaseOf, programme, buildSeason, perform, decide, resolve, resolvePO, swapRival, playRound, table, zone, finish, nextTier, carryFor, boardWeek, confidence, verdict, rng, hash };
})(typeof window !== 'undefined' ? window : globalThis);

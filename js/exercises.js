/* The Season: exercise library. Slots in the programme, the alternatives for each, coaching text and the poses the gym coach animates.
   Poses: body faces +z, its left is +x. P = pelvis position, R = pelvis rotation (Euler XYZ, or a list of world-axis turns),
   sp = spine bend, hd = head nod. Hands (lh, rh) and feet (lf, rf) are targets in a frame: 'w' world, 'c' chest, 'p' pelvis.
   le/re and lk/rk say which way elbows and knees point; lt/rt toes; lu/ru top of the foot; lg/rg the grip axis of what is held. */
'use strict';
(function (root) {
  const PI = Math.PI, H = PI / 2;
  const W = (x, y, z) => ['w', x, y, z], C = (x, y, z) => ['c', x, y, z], P = (x, y, z) => ['p', x, y, z];
  const mir = v => [v[0], -v[1], v[2], v[3]];
  const both = (k, v) => ({ ['l' + k]: v, ['r' + k]: mir(v) });
  const B = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, c = 'frame') => ({ s: [w, h, d], p: [x, y, z], r: [rx, ry, rz], c });
  const merge = (...o) => Object.assign({}, ...o);
  const DB2 = [{ t: 'db', h: 'l' }, { t: 'db', h: 'r' }];
  const NEUTRAL = merge(both('g', C(0, 0, 1)));
  const TOES_FWD = both('t', W(.15, 0, 1));
  const ON_TOES = merge(both('t', W(0, -.94, .35)), both('u', W(0, .35, .94)));
  const LACES_DOWN = merge(both('t', W(0, -.2, -1)), both('u', W(0, -1, .2)));
  const MAT = B(.7, .02, 2.1, 0, .01, -.3, 0, 0, 0, 'mat');
  const FLOOR = { y: .6, p: .32, d: 3.3, t: [0, .35, -.15] };
  const SIDE = { y: .2, p: .14, d: 4.2, t: [0, .95, 0] };
  const RACK = [B(.06, 2.0, .06, .62, 1.0, -.38), B(.06, 2.0, .06, -.62, 1.0, -.38), B(.05, .05, .16, .62, 1.36, -.3, 0, 0, 0, 'metal'), B(.05, .05, .16, -.62, 1.36, -.3, 0, 0, 0, 'metal'), B(1.4, .06, .7, 0, .03, -.3)];
  const FLAT_BENCH = z => [B(.3, .07, 1.25, 0, .42, z, 0, 0, 0, 'pad'), B(.08, .38, .08, 0, .19, z - .5), B(.08, .38, .08, 0, .19, z + .5), B(.5, .04, .08, 0, .02, z - .5), B(.5, .04, .08, 0, .02, z + .5)];
  const COLUMN = (x, z, h, py, pz) => [B(.3, h, .22, x, h / 2, z), B(.1, .1, .1, x, py, pz, 0, 0, 0, 'metal'), B(.5, .05, .5, x, .025, z)];
  const BAR_RIG = (y, z) => [B(.08, y + .3, .08, .72, (y + .3) / 2, z), B(.08, y + .3, .08, -.72, (y + .3) / 2, z), B(1.6, .04, .04, 0, y, z, 0, 0, 0, 'metal')];
  const SEAT = (y, z) => [B(.42, .08, .42, 0, y, z, 0, 0, 0, 'pad'), B(.08, y, .08, 0, y / 2, z), B(.5, .04, .5, 0, .02, z)];
  const SEATED = merge({ P: [0, .57, -.05] }, both('f', W(.24, .065, .38)), both('t', W(.15, 0, 1)), both('k', W(.3, .5, 1)));

  const EQ = { machine: 'Machine', cable: 'Cable', dumbbell: 'Dumbbells', barbell: 'Barbell', kettlebell: 'Kettlebell', trapbar: 'Trap bar', smith: 'Smith machine', bench: 'Bench', box: 'Box', bar: 'Bar', wheel: 'Ab wheel', none: 'Bodyweight' };
  const KIT = {
    gym: { n: 'Full gym', ok: Object.keys(EQ) },
    db: { n: 'Dumbbells', ok: ['dumbbell', 'kettlebell', 'bench', 'box', 'bar', 'wheel', 'none'] },
    bw: { n: 'No kit', ok: ['none', 'bench', 'box', 'bar'] }
  };

  const X = {};
  const ex = (id, d) => { X[id] = Object.assign({ id, ty: 'reps', step: '' }, d); };

  /* ---------- squats and legs ---------- */
  const GOB = merge(both('f', W(.17, .065, .05)), both('t', P(.3, 0, 1)), both('k', P(.4, 0, 1)));
  ex('goblet', { n: 'Goblet squat', eq: ['dumbbell'], step: '2 kg', mu: 'Quads, glutes, upper back',
    set: 'Hold one dumbbell upright against your chest, hands cupped under the top end. Feet just wider than your hips, toes turned out a little.',
    how: ['Breathe in and brace as if about to be tapped in the stomach.', 'Sit down between your heels, knees travelling out over your toes, chest tall.', 'Go as low as you can keep your back flat, then drive up through the whole foot.'],
    cue: ['Elbows point down and brush the inside of your knees at the bottom.', 'Weight spread over heel, big toe and little toe.', 'The dumbbell stays touching your chest all the way.'],
    avoid: ['Knees caving inwards as you stand up.', 'Heels lifting or the chest folding forwards.'],
    anim: { props: [{ t: 'db', at: C(0, .3, .25), axis: C(0, 1, 0) }], base: merge(GOB, both('h', C(.075, .28, .2)), both('e', C(.4, -1, .15))),
      a: { P: [0, .92, 0] }, b: { P: [0, .5, -.2], R: [.32, 0, 0], sp: [.12, 0, 0], hd: -.4 } } });
  ex('bwsquat', { n: 'Bodyweight squat', eq: ['none'], ty: 'bw', mu: 'Quads, glutes',
    set: 'Feet just wider than your hips, toes turned out a little, arms by your sides.',
    how: ['Brace, then sit down between your heels as your arms reach forwards for balance.', 'Go as deep as you can with a flat back and heels down.', 'Stand up by driving the floor away, arms back to your sides.'],
    cue: ['Take three seconds on the way down once ordinary reps feel easy.', 'Knees track over your middle toes.', 'Chest stays proud; look straight ahead.'],
    avoid: ['Rushing: bouncing out of the bottom.', 'Rising on to your toes.'],
    anim: { base: GOB, a: { P: [0, .92, 0] }, b: merge({ P: [0, .5, -.2], R: [.32, 0, 0], sp: [.12, 0, 0], hd: -.4 }, both('h', C(.15, .5, .5)), both('e', C(.3, -1, 0))) } });
  ex('bbsquat', { n: 'Barbell back squat', eq: ['barbell'], step: '5 kg', mu: 'Quads, glutes, adductors, trunk',
    set: 'Set the bar at mid-chest height in the rack. Step under it so it sits on the meaty part of your upper back, hands just outside your shoulders. Stand it up and take two steps back.',
    how: ['Big breath into your stomach and brace hard.', 'Sit down and slightly back, knees out, until your hip crease is level with or below your knees.', 'Drive up, pushing your back into the bar, and breathe out at the top.'],
    cue: ['Squeeze the bar and pull your elbows down to lock your upper back tight.', 'Bar stays over the middle of your foot the whole rep.', 'Set the safety bars just below your bottom position.'],
    avoid: ['Hips shooting up first so it turns into a good morning.', 'Losing the brace at the bottom.'],
    anim: { props: [{ t: 'bar', plates: 1 }], st: RACK, base: merge(both('f', W(.16, .065, .03)), both('t', P(.25, 0, 1)), both('k', P(.35, 0, 1)), both('h', C(.44, .46, -.15)), both('e', C(.3, -1, -.6))),
      a: { P: [0, .92, 0] }, b: { P: [0, .52, -.25], R: [.42, 0, 0], sp: [.14, 0, 0], hd: -.5 } } });
  ex('smithsquat', { n: 'Smith machine squat', eq: ['smith'], step: '5 kg', mu: 'Quads, glutes',
    set: 'Bar on your upper back, feet a little in front of the bar so you can sit straight down. Unhook by twisting the bar.',
    how: ['Brace and sit straight down, knees going forwards over your toes.', 'Lower until your thighs are at least level with the floor.', 'Drive up and re-hook the bar at the end of the set.'],
    cue: ['Set the stoppers just below your lowest point.', 'Feet forward lets you stay upright and puts the work in your quads.', 'Push through the whole foot, not just the toes.'],
    avoid: ['Feet directly under the bar, which forces your knees too far forward.', 'Half reps.'],
    anim: { props: [{ t: 'bar', plates: 1 }], st: [B(.07, 2.1, .07, .78, 1.05, -.15), B(.07, 2.1, .07, -.78, 1.05, -.15), B(1.7, .08, .7, 0, .04, -.1), B(1.7, .07, .07, 0, 2.1, -.15)],
      base: merge(both('f', W(.16, .065, .2)), both('t', P(.2, 0, 1)), both('k', P(.3, 0, 1)), both('h', C(.44, .46, -.15)), both('e', C(.3, -1, -.6))),
      a: { P: [0, .9, .02] }, b: { P: [0, .52, -.1], R: [.22, 0, 0], sp: [.05, 0, 0], hd: -.25 } } });
  ex('legpress', { n: 'Leg press', eq: ['machine'], step: '10 kg', mu: 'Quads, glutes',
    set: 'Sit with your lower back flat against the pad. Feet hip-width in the middle of the platform. Push it up and release the safety handles.',
    how: ['Lower the platform under control until your knees come in towards your chest.', 'Stop before your lower back starts to curl off the pad.', 'Press back up through your heels and mid-foot without snapping your knees straight.'],
    cue: ['Hold the side handles to keep your hips down.', 'Knees follow the line of your toes.', 'Keep a soft bend at the top of every rep.'],
    avoid: ['Bum lifting off the seat at the bottom.', 'Locking the knees out hard at the top.'],
    anim: { cam: { y: .12, p: .14, d: 3.7, t: [0, .8, .2] }, ph: ['Lower', 'Press'],
      props: [{ t: 'follow', anchor: 'feet', box: [.75, .55, .05], rot: [-.61, 0, 0], off: [0, .046, .066], c: 'metal' }],
      st: [B(.5, .1, .5, 0, .42, -.05, 0, 0, 0, 'pad'), B(.55, .8, .08, 0, .57, -.42, -.9, 0, 0, 'pad'), B(.06, .06, 1.3, .45, .9, .65, -.61), B(.06, .06, 1.3, -.45, .9, .65, -.61), B(1.1, .08, 1.7, 0, .04, .3), B(.1, .45, .1, 0, .22, -.05)],
      base: merge({ P: [0, .55, -.12], R: [-.9, 0, 0] }, both('h', P(.3, 0, .08)), both('e', C(1, -.3, 0)), both('k', W(.35, 1, .1)), both('t', W(.1, .82, -.57)), both('u', W(0, -.57, -.82))),
      a: both('f', W(.15, .95, .58)), b: both('f', W(.15, .76, .32)) } });
  ex('splitsquat', { n: 'Dumbbell split squat', eq: ['dumbbell'], ty: 'each', step: '2 kg', mu: 'Quads, glutes',
    set: 'Dumbbells at your sides. Take a long stride: front foot flat, back foot on the ball of the foot, both pointing forwards.',
    how: ['Drop your back knee straight down towards the floor.', 'Stop just before it touches, front shin fairly upright.', 'Push through the front heel to come back up. Finish all reps, then switch legs.'],
    cue: ['Feet stay hip-width apart, like on train tracks, not a tightrope.', 'Torso tall, ribs down.', 'Most of the weight on the front foot.'],
    avoid: ['Front knee collapsing inwards.', 'Pushing off the back foot to cheat up.'],
    anim: { alt: true, cam: SIDE, props: DB2, base: merge(NEUTRAL, { lf: W(.12, .065, .3), rf: W(-.12, .11, -.45), rt: W(0, -.5, .87), ru: W(0, .87, .5), lk: W(0, 0, 1), rk: W(0, -.5, 1) }),
      a: { P: [0, .86, -.04] }, b: { P: [0, .5, -.08], R: [.06, 0, 0] } } });
  ex('hacksquat', { n: 'Hack squat', eq: ['machine'], step: '10 kg', mu: 'Quads, glutes',
    set: 'Back and shoulders against the pads, feet shoulder-width in the middle of the platform. Stand up and release the safety catches.',
    how: ['Sink down under control, knees travelling forwards over your toes.', 'Go until your thighs are at least level with the platform.', 'Drive back up, keeping your back flat on the pad.'],
    cue: ['Grip the handles and keep your head back on the pad.', 'Feet lower on the platform works the quads more; higher shares it with the glutes.', 'Smooth turnaround at the bottom, no bounce.'],
    avoid: ['Heels lifting.', 'Lower back peeling away from the pad.'],
    anim: { cam: SIDE, props: [{ t: 'follow', anchor: 'chest', box: [.5, .8, .08], off: [0, .3, -.18], c: 'pad' }, { t: 'follow', anchor: 'chest', box: [.12, .08, .22], off: [.19, .56, -.04], c: 'pad' }, { t: 'follow', anchor: 'chest', box: [.12, .08, .22], off: [-.19, .56, -.04], c: 'pad' }],
      st: [B(.06, .06, 1.6, .42, 1.0, -.25, .97), B(.06, .06, 1.6, -.42, 1.0, -.25, .97), B(.75, .08, .55, 0, .04, .28), B(1.2, .06, 1.6, 0, .03, -.1)],
      base: merge({ R: [-.6, 0, 0] }, both('f', W(.15, .13, .27)), both('t', P(.2, 0, 1)), both('k', P(.3, 0, 1)), both('h', C(.28, .5, .1)), both('e', C(.6, -1, .2))),
      a: { P: [0, .92, -.15] }, b: { P: [0, .63, .05] } } });
  ex('bulgarian', { n: 'Bulgarian split squat', eq: ['dumbbell', 'bench'], ty: 'each', step: '2 kg', mu: 'Quads, glutes',
    set: 'Stand a long stride in front of a bench. Rest the top of your back foot on it. Dumbbells at your sides.',
    how: ['Lower straight down until your front thigh is about level with the floor.', 'Keep your front heel down and shin fairly upright.', 'Drive up through the front foot. Finish the set, then switch.'],
    cue: ['Find your stance with a practice rep before picking up the weights.', 'A slight forward lean is fine and brings the glutes in.', 'Back leg is only for balance.'],
    avoid: ['Standing too close to the bench, so your knee shoots past your toes.', 'Twisting the hips.'],
    anim: { alt: true, cam: SIDE, props: DB2, st: [B(.36, .07, 1.1, -.06, .42, -1.15, 0, 0, 0, 'pad'), B(.08, .38, .08, -.06, .19, -.75), B(.08, .38, .08, -.06, .19, -1.55)],
      base: merge(NEUTRAL, { lf: W(.12, .065, .28), rf: W(-.1, .5, -.66), rt: W(0, -.3, -.95), ru: W(0, -.95, .3), lk: W(.05, 0, 1), rk: W(0, -1, .3) }),
      a: { P: [0, .85, -.1] }, b: { P: [0, .52, -.14], R: [.15, 0, 0], sp: [.05, 0, 0] } } });
  ex('stepup', { n: 'Dumbbell step-up', eq: ['box', 'dumbbell'], ty: 'each', step: '2 kg', mu: 'Quads, glutes',
    set: 'A box or bench about knee height. Dumbbells at your sides. Whole foot of the working leg on the box.',
    how: ['Lean slightly forwards and drive through the heel on the box.', 'Stand tall on top, bringing the other knee up.', 'Step back down slowly with the same trailing leg. Finish the set, then switch.'],
    cue: ['Let the top leg do the work: no springing off the floor foot.', 'Knee stays over your middle toes.', 'Lower box if you can not control the way down.'],
    avoid: ['Pushing off the back foot.', 'Box so high your hips tuck under.'],
    anim: { alt: true, cam: { y: .55, p: .16, d: 4.0, t: [0, 1.0, .15] }, ph: ['Step up', 'Step down'], props: DB2, st: [B(.6, .45, .5, 0, .225, .42, 0, 0, 0, 'wood')],
      base: merge(NEUTRAL, { lf: W(.1, .515, .38), lk: P(.1, 0, 1), rk: P(-.1, 0, 1) }),
      a: { P: [0, .9, -.12], rf: W(-.1, .065, -.08) }, b: { P: [0, 1.33, .28], R: [.05, 0, 0], rf: W(-.1, .9, .55) } } });
  ex('lunge', { n: 'Reverse lunge', eq: ['none'], ty: 'bweach', mu: 'Quads, glutes',
    set: 'Stand tall, hands on your hips. Hold dumbbells by your sides once bodyweight is easy.',
    how: ['Step one foot back and drop that knee towards the floor.', 'Both knees end at about a right angle.', 'Push through the front heel to bring the back foot home. Alternate legs.'],
    cue: ['Step back far enough that your front shin stays fairly vertical.', 'Keep your hips square to the front.', 'Control the knee down; never bang it.'],
    avoid: ['Short steps that push the front knee forwards.', 'Leaning back.'],
    anim: { alt: true, cam: SIDE, arc: { rf: .1 }, base: merge(both('h', P(.19, .04, .03)), both('e', C(1, -.2, -.4)), { lf: W(.11, .065, .05), lk: W(0, 0, 1) }),
      a: { P: [0, .92, 0], rf: W(-.11, .065, 0), rk: P(-.1, 0, 1) }, b: { P: [0, .5, -.3], R: [.1, 0, 0], rf: W(-.12, .11, -.78), rt: W(0, -.5, .87), ru: W(0, .87, .5), rk: W(0, -.5, 1) } } });

  /* ---------- horizontal push ---------- */
  const LIE = merge({ P: [0, .58, .18], R: [-H, 0, 0] }, both('f', W(.27, .065, .6)), both('t', W(.2, 0, 1)), both('k', W(.3, 1, .2)));
  const BENCH_CAM = { y: .75, p: .3, d: 3.2, t: [0, .65, -.05] };
  ex('chestpress', { n: 'Machine chest press', eq: ['machine'], step: 'one plate', mu: 'Chest, front shoulders, triceps',
    set: 'Set the seat so the handles line up with the middle of your chest. Back flat against the pad, feet planted.',
    how: ['Press the handles forwards until your arms are nearly straight.', 'Let them come back slowly until you feel a stretch across your chest.', 'Press again without letting the weights touch down.'],
    cue: ['Shoulder blades pulled back and down into the pad.', 'Elbows about 45 degrees from your body, not flared straight out.', 'Breathe out as you press.'],
    avoid: ['Shoulders rolling forwards off the pad at the end of the press.', 'Bouncing the stack between reps.'],
    anim: { cam: { y: .9, p: .16, d: 3.8, t: [0, .95, 0] }, ph: ['Return', 'Press'], props: [{ t: 'lever', h: 'l', pivot: W(.7, 1.45, -.3) }, { t: 'lever', h: 'r', pivot: W(-.7, 1.45, -.3) }],
      st: [].concat(SEAT(.45, -.08), [B(.5, .75, .08, 0, 1.0, -.34, 0, 0, 0, 'pad'), B(.08, 1.6, .08, .42, .8, -.42), B(.08, 1.6, .08, -.42, .8, -.42), B(.92, .08, .08, 0, 1.6, -.42)]),
      base: merge({ P: [0, .55, -.17], R: [-.05, 0, 0] }, both('f', W(.2, .065, .36)), both('k', W(.2, .6, 1)), both('t', W(.1, 0, 1))),
      a: merge(both('h', C(.2, .38, .6)), both('e', C(1, -.4, -.3))), b: merge(both('h', C(.27, .36, .12)), both('e', C(1, -.6, -1))) } });
  ex('dbbench', { n: 'Dumbbell bench press', eq: ['dumbbell', 'bench'], step: '2 kg', mu: 'Chest, front shoulders, triceps',
    set: 'Sit on the end of the bench with the dumbbells on your thighs. Lie back, kicking them up to your chest. Feet flat on the floor.',
    how: ['Press the dumbbells up over your shoulders.', 'Lower them slowly to the sides of your chest, elbows at about 45 degrees.', 'Press back up, bringing them slightly together at the top.'],
    cue: ['Shoulder blades squeezed together and tucked into the bench.', 'Wrists stacked over elbows.', 'A small arch in the lower back is fine; bum stays on the bench.'],
    avoid: ['Elbows flaring to 90 degrees.', 'Dropping the dumbbells to the floor from full lockout overhead.'],
    anim: { cam: BENCH_CAM, ph: ['Lower', 'Press'], props: DB2, st: FLAT_BENCH(-.1), base: LIE,
      a: merge(both('h', C(.2, .43, .55)), both('e', C(1, -.3, -.5))), b: merge(both('h', C(.33, .36, .1)), both('e', C(1, -.2, -1))) } });
  ex('bbbench', { n: 'Barbell bench press', eq: ['barbell', 'bench'], step: '2.5 kg', mu: 'Chest, front shoulders, triceps',
    set: 'Eyes under the bar, hands a little wider than shoulder-width. Squeeze your shoulder blades together and plant your feet. Use the safety arms or a spotter.',
    how: ['Unrack and hold the bar over your shoulders.', 'Lower it to your lower chest, elbows tucked at about 45 degrees.', 'Press up and slightly back towards the rack.'],
    cue: ['Bend the bar: it keeps your upper back tight.', 'Touch, do not bounce.', 'Drive your feet into the floor as you press.'],
    avoid: ['Bum lifting off the bench.', 'Pressing with your shoulders rolled forwards.'],
    anim: { cam: BENCH_CAM, ph: ['Lower', 'Press'], props: [{ t: 'bar', plates: 1 }], st: FLAT_BENCH(-.1).concat([B(.06, 1.2, .06, .62, .6, -.55), B(.06, 1.2, .06, -.62, .6, -.55), B(.05, .05, .14, .62, 1.0, -.5, 0, 0, 0, 'metal'), B(.05, .05, .14, -.62, 1.0, -.5, 0, 0, 0, 'metal')]),
      base: LIE, a: merge(both('h', C(.42, .43, .53)), both('e', C(1, -.3, -.4))), b: merge(both('h', C(.42, .32, .14)), both('e', C(1, -.2, -1))) } });
  ex('inclinedb', { n: 'Incline dumbbell press', eq: ['dumbbell', 'bench'], step: '2 kg', mu: 'Upper chest, front shoulders, triceps',
    set: 'Set the bench to 30 degrees. Sit back with the dumbbells at your shoulders, feet planted.',
    how: ['Press up over your upper chest.', 'Lower slowly until the dumbbells are level with the top of your chest.', 'Press again, keeping your shoulder blades back.'],
    cue: ['Low incline: 30 degrees works the chest; steeper turns it into a shoulder press.', 'Forearms vertical at the bottom.', 'Control the last few centimetres.'],
    avoid: ['Arching off the bench to make it a flat press.', 'Clashing the dumbbells at the top.'],
    anim: { cam: BENCH_CAM, ph: ['Lower', 'Press'], props: DB2, st: [B(.32, .08, .42, 0, .45, .22, 0, 0, 0, 'pad'), B(.32, .9, .08, 0, .64, -.23, -.95, 0, 0, 'pad'), B(.08, .42, .08, 0, .21, .2), B(.5, .04, 1.1, 0, .02, -.05)],
      base: merge({ P: [0, .6, .12], R: [-.95, 0, 0] }, both('f', W(.25, .065, .55)), both('t', W(.2, 0, 1)), both('k', W(.3, 1, .2))),
      a: merge(both('h', C(.18, .43, .55)), both('e', C(1, -.3, -.5))), b: merge(both('h', C(.32, .35, .1)), both('e', C(1, -.2, -1))) } });
  const PUSHUP = merge(both('f', W(.1, .11, -.97)), ON_TOES, both('k', W(0, -1, 0)));
  ex('pushup', { n: 'Push-up', eq: ['none'], ty: 'bw', mu: 'Chest, front shoulders, triceps, trunk',
    set: 'Hands just wider than your shoulders, body in a straight line from head to heels. Hands on a bench makes it easier.',
    how: ['Brace your stomach and squeeze your glutes.', 'Lower your chest to just above the floor, elbows at about 45 degrees.', 'Push the floor away until your arms are straight.'],
    cue: ['Body moves as one plank: hips neither sag nor pike.', 'Screw your hands into the floor to set your shoulders.', 'Raise your hands on a bench if you can not reach the bottom with good form.'],
    avoid: ['Hips sagging.', 'Elbows flared straight out to the sides.'],
    anim: { cam: { y: .9, p: .25, d: 3.5, t: [0, .3, -.2] }, ph: ['Lower', 'Push'], base: merge(PUSHUP, both('h', W(.27, .045, .3)), both('e', W(.7, .3, -1))),
      a: { P: [0, .423, -.157], R: [1.22, 0, 0] }, b: { P: [0, .168, -.086], R: [1.505, 0, 0], hd: -.1 } } });

  /* ---------- vertical pull ---------- */
  ex('pulldown', { n: 'Lat pulldown', eq: ['cable'], step: 'one plate', mu: 'Lats, upper back, biceps',
    set: 'Thighs locked under the pads. Hands a little wider than shoulder-width on the bar, palms facing away.',
    how: ['Lean back slightly and pull the bar to the top of your chest.', 'Lead with your elbows, driving them down into your back pockets.', 'Let the bar rise slowly until your arms are straight.'],
    cue: ['Shoulders down away from your ears before you pull.', 'Chest up to meet the bar.', 'Full stretch at the top of every rep.'],
    avoid: ['Swinging back to yank the weight.', 'Pulling the bar behind your neck.'],
    anim: { cam: { y: .3, p: .1, d: 4.3, t: [0, 1.15, 0] }, ph: ['Pull', 'Return'], props: [{ t: 'cbar', len: 1.2 }, { t: 'cable', from: W(0, 2.36, .18), to: 'mid' }],
      st: [].concat(SEAT(.45, 0), [B(.5, .09, .09, 0, .68, .2, 0, 0, 0, 'pad'), B(.3, 2.5, .22, 0, 1.25, .85), B(.2, .1, .75, 0, 2.45, .5), B(.08, .12, .12, 0, 2.38, .18, 0, 0, 0, 'metal'), B(.06, .25, .06, 0, .55, .2)]),
      base: merge({ P: [0, .57, 0], R: [-.12, 0, 0], hd: -.15 }, both('f', W(.16, .065, .42)), both('t', W(.1, 0, 1)), both('k', W(.2, .4, 1))),
      a: merge(both('h', C(.46, 1.0, .25)), both('e', C(1, 0, 0))), b: merge(both('h', C(.43, .5, .24)), both('e', C(1, -1, -.3))) } });
  const HANG_BAR = merge(both('k', P(0, 0, 1)));
  ex('assisted', { n: 'Assisted pull-up', eq: ['machine'], step: 'less assistance', mu: 'Lats, upper back, biceps',
    set: 'Choose the counterweight (more weight means more help). Grip the handles a little wider than your shoulders and kneel on the pad.',
    how: ['Start from a dead hang with your arms straight.', 'Pull your chest up until your chin clears the handles.', 'Lower slowly all the way to straight arms.'],
    cue: ['Progress by reducing the assistance a plate at a time.', 'Squeeze your shoulder blades down first.', 'Keep your ribs down; no big arch.'],
    avoid: ['Half reps from bent arms.', 'Kicking with the legs.'],
    anim: { cam: { y: .7, p: .06, d: 4.3, t: [0, 1.6, 0] }, ph: ['Pull', 'Lower'], props: [{ t: 'follow', anchor: 'knees', box: [.55, .06, .38], off: [0, -.08, -.12], c: 'pad' }],
      st: BAR_RIG(2.35, 0).concat([B(1.6, .06, .8, 0, .03, 0)]),
      base: merge(HANG_BAR, both('h', W(.4, 2.36, 0)), both('e', C(1, -.3, .4)), both('f', P(.1, -.46, -.42)), both('t', P(0, -.4, -1)), both('u', P(0, -1, .3))),
      a: { P: [0, 1.38, 0] }, b: { P: [0, 1.75, .02], sp: [-.08, 0, 0] } } });
  ex('chinup', { n: 'Chin-up', eq: ['bar'], ty: 'bw', reps: '3–8', mu: 'Lats, biceps, upper back',
    set: 'Hang from a bar with your palms facing you, hands shoulder-width apart.',
    how: ['Pull your shoulders down, then pull until your chin is over the bar.', 'Pause briefly at the top.', 'Lower slowly to straight arms.'],
    cue: ['If you can not do one yet, jump up and lower yourself slowly over five seconds.', 'Legs still, slightly in front of you.', 'Think of pulling the bar to your chest.'],
    avoid: ['Kipping and swinging.', 'Stopping short of straight arms.'],
    anim: { cam: { y: .7, p: .06, d: 4.3, t: [0, 1.6, 0] }, ph: ['Pull', 'Lower'], st: BAR_RIG(2.35, 0),
      base: merge(HANG_BAR, both('h', W(.17, 2.36, 0)), both('e', C(.4, -.3, 1)), both('f', P(.08, -.8, -.12)), both('t', P(0, -.6, .8)), both('u', P(0, .8, .6))),
      a: { P: [0, 1.38, 0] }, b: { P: [0, 1.75, .04] } } });
  ex('straightarm', { n: 'Straight-arm pulldown', eq: ['cable'], step: 'one plate', mu: 'Lats, triceps (long head), trunk',
    set: 'High pulley with a straight bar. Step back, hinge forwards slightly and hold the bar at head height with straight arms.',
    how: ['Sweep the bar down in an arc to your thighs, arms almost straight.', 'Squeeze your lats at the bottom.', 'Let it rise slowly back to head height.'],
    cue: ['Only your shoulders move; elbows stay soft and fixed.', 'Ribs down, stomach braced.', 'Light weight, slow reps.'],
    avoid: ['Bending the elbows so it becomes a triceps pushdown.', 'Rocking the torso.'],
    anim: { cam: { y: .25, p: .12, d: 4.3, t: [0, 1.05, .2] }, ph: ['Pull', 'Return'], props: [{ t: 'cbar', len: .9 }, { t: 'cable', from: W(0, 1.95, .8), to: 'mid' }],
      st: COLUMN(0, .95, 2.4, 1.95, .82), base: merge({ P: [0, .9, -.1], R: [.28, 0, 0] }, both('f', W(.13, .065, 0)), both('k', P(.2, 0, 1)), both('e', C(.2, 0, -1))),
      a: both('h', C(.26, .86, .37)), b: both('h', C(.22, -.08, .14)) } });
  ex('ytraise', { n: 'Prone Y-raise', eq: ['none'], ty: 'bw', mu: 'Lower traps, rear shoulders, upper back',
    set: 'Lie face down, arms overhead in a Y shape, thumbs pointing to the ceiling.',
    how: ['Squeeze your shoulder blades down and back.', 'Lift your arms a few centimetres off the floor.', 'Hold for a second, then lower slowly.'],
    cue: ['Keep your forehead just off the floor, neck long.', 'Small range, big squeeze.', 'Hold light dumbbells once 15 is easy.'],
    avoid: ['Shrugging up towards your ears.', 'Arching the lower back to lift higher.'],
    anim: { cam: FLOOR, ph: ['Raise', 'Lower'], st: [MAT], base: merge({ P: [0, .12, -.2], R: [H, 0, 0] }, both('f', W(.1, .07, -1.06)), LACES_DOWN, both('k', W(0, -1, 0)), both('e', C(.3, 0, -1))),
      a: both('h', C(.4, .95, .1)), b: merge(both('h', C(.42, .95, -.14)), { sp: [-.12, 0, 0], hd: -.15 }) } });

  /* ---------- hinge ---------- */
  const HINGE = merge(both('f', W(.11, .065, 0)), both('k', P(.15, 0, 1)), both('e', C(.1, 0, -1)));
  const HINGE_B = { P: [0, .86, -.22], R: [1.0, 0, 0], sp: [.05, 0, 0], hd: -.2 };
  ex('dbrdl', { n: 'Dumbbell Romanian deadlift', eq: ['dumbbell'], step: '2 kg', mu: 'Hamstrings, glutes, back',
    set: 'Stand tall with a dumbbell in each hand in front of your thighs, feet hip-width, knees soft.',
    how: ['Push your hips back as if shutting a car door with your bum.', 'Slide the dumbbells down your thighs until you feel a strong hamstring stretch, usually around mid-shin.', 'Drive your hips forwards to stand tall.'],
    cue: ['Back flat and neck long the whole time.', 'Knees stay softly bent, not locked and not squatting.', 'Dumbbells close to your legs.'],
    avoid: ['Rounding the back to reach lower.', 'Leaning back at the top.'],
    anim: { props: DB2, base: HINGE, a: merge({ P: [0, .93, 0] }, both('h', W(.15, .88, .1))), b: merge(HINGE_B, both('h', W(.17, .54, .2))) } });
  ex('bbrdl', { n: 'Barbell Romanian deadlift', eq: ['barbell'], step: '5 kg', mu: 'Hamstrings, glutes, back',
    set: 'Hold the bar at hip height, hands just outside your thighs, feet hip-width.',
    how: ['Hinge at the hips, sliding the bar down your thighs.', 'Stop when your hamstrings are fully stretched and your back is still flat.', 'Squeeze your glutes to stand up.'],
    cue: ['Bar stays in contact with your legs.', 'Shoulders slightly in front of the bar.', 'Lats tight: imagine bending the bar around your legs.'],
    avoid: ['Turning it into a squat.', 'Losing the flat back at the bottom.'],
    anim: { props: [{ t: 'bar', plates: 1 }], base: HINGE, a: merge({ P: [0, .93, 0] }, both('h', W(.24, .88, .1))), b: merge(HINGE_B, both('h', W(.24, .55, .2))) } });
  ex('kbdl', { n: 'Kettlebell deadlift', eq: ['kettlebell'], step: '4 kg', mu: 'Glutes, hamstrings, back',
    set: 'Kettlebell on the floor between your feet, feet a little wider than hips.',
    how: ['Hinge back and bend your knees to grip the handle with both hands, back flat.', 'Stand up by driving the floor away and pushing your hips forwards.', 'Hinge back down and touch the bell to the floor.'],
    cue: ['Shoulders over the bell, arms straight like ropes.', 'Brace before every lift.', 'Finish tall with glutes squeezed.'],
    avoid: ['Squatting it up with the back rounded.', 'Yanking the bell off the floor.'],
    anim: { props: [{ t: 'kb', h: 'mid' }], base: merge(HINGE, both('f', W(.18, .065, 0)), both('t', P(.25, 0, 1)), both('k', P(.35, 0, 1)), both('e', C(.2, 0, -1))),
      a: merge({ P: [0, .92, 0] }, both('h', W(.05, .88, .12))), b: merge({ P: [0, .62, -.25], R: [.95, 0, 0], sp: [.05, 0, 0], hd: -.3 }, both('h', W(.05, .37, .12))) } });
  ex('trapdl', { n: 'Trap bar deadlift', eq: ['trapbar'], step: '5 kg', mu: 'Glutes, quads, hamstrings, back',
    set: 'Stand in the middle of the trap bar, feet hip-width. Grip the handles at the centre.',
    how: ['Hips down, chest up, arms straight.', 'Push the floor away and stand up tall.', 'Hinge and bend to lower it under control.'],
    cue: ['Brace hard before every rep.', 'Hips and shoulders rise together.', 'Easier on the back than a straight bar, so a good one to learn with.'],
    avoid: ['Hips rising first.', 'Over-leaning back at the top.'],
    anim: { props: [{ t: 'trap' }], base: merge(NEUTRAL, both('f', W(.12, .065, 0)), both('t', P(.15, 0, 1)), both('k', P(.2, 0, 1)), both('e', C(.1, 0, -1))),
      a: merge({ P: [0, .92, 0] }, both('h', W(.25, .87, .02))), b: merge({ P: [0, .55, -.15], R: [.85, 0, 0], sp: [.05, 0, 0], hd: -.35 }, both('h', W(.25, .38, .05))) } });
  ex('pullthrough', { n: 'Cable pull-through', eq: ['cable'], step: 'one plate', mu: 'Glutes, hamstrings',
    set: 'Low pulley with a rope. Face away, rope between your legs, and walk out two steps. Feet wider than hips.',
    how: ['Hinge back, letting the rope pull your hands between your legs.', 'Drive your hips forwards to stand up.', 'Squeeze your glutes hard at the top.'],
    cue: ['Arms are just hooks; the hips do the work.', 'Back flat, knees soft.', 'Great when the deadlift kit is taken.'],
    avoid: ['Pulling with the arms.', 'Leaning back at the top.'],
    anim: { cam: SIDE, props: [{ t: 'rope' }, { t: 'cable', from: W(0, .28, -.9), to: 'mid' }], st: COLUMN(0, -1.05, 2.0, .28, -.92),
      base: merge(both('f', W(.2, .065, 0)), both('t', P(.25, 0, 1)), both('k', P(.35, 0, 1)), both('e', C(.1, 0, -1))),
      a: merge({ P: [0, .93, 0] }, both('h', W(.05, .9, .15))), b: merge({ P: [0, .84, -.2], R: [1.05, 0, 0], sp: [.05, 0, 0], hd: -.2 }, both('h', W(.04, .58, -.02))) } });
  ex('slrdl', { n: 'Single-leg Romanian deadlift', eq: ['none'], ty: 'bweach', mu: 'Hamstrings, glutes, balance',
    set: 'Stand on one leg with a soft knee. Hold a dumbbell in the opposite hand when bodyweight gets easy.',
    how: ['Hinge forwards as the free leg reaches straight back.', 'Go until your body is close to level with the floor.', 'Squeeze the standing glute to come back up.'],
    cue: ['Hips stay square to the floor: point the back toes down.', 'Body and back leg move as one straight line.', 'Hold something for balance at first.'],
    avoid: ['Hips opening up to the side.', 'Rounding to reach the floor.'],
    anim: { alt: true, cam: SIDE, base: merge({ lf: W(.1, .065, 0), lk: P(.15, 0, 1), rk: P(-.1, 0, 1), rt: P(-.1, 0, 1) }),
      a: merge({ P: [0, .93, 0], rf: P(-.1, -.84, -.06) }, both('h', W(.18, .88, .1))), b: merge({ P: [0, .88, -.08], R: [1.3, 0, 0], sp: [.05, 0, 0], hd: -.15, rf: P(-.1, -.82, -.1) }, both('h', W(.19, .47, .4))) } });

  /* ---------- carries and holds ---------- */
  const CARRY_CAM = { y: .95, p: .16, d: 5.4, t: [0, .9, 0] };
  ex('farmer', { n: "Farmer's carry", eq: ['dumbbell'], ty: 'carry', mu: 'Grip, traps, trunk',
    set: 'Pick up a heavy dumbbell in each hand with a flat back.',
    how: ['Stand tall, shoulders back and down.', 'Walk with short, quick, controlled steps.', 'Turn carefully at the end; put the weights down with a flat back.'],
    cue: ['Squeeze the handles as hard as you can.', 'Head up, eyes forward.', 'No leaning to either side.'],
    avoid: ['Shrugging up.', 'Rushing the turn.'],
    anim: { walk: true, cam: CARRY_CAM, props: DB2, base: merge(NEUTRAL, both('h', C(.24, -.1, .03)), both('e', C(.1, 0, -1))) } });
  ex('suitcase', { n: 'Suitcase carry', eq: ['dumbbell'], ty: 'carry', mu: 'Obliques, grip, trunk',
    set: 'One heavy dumbbell in one hand, like carrying a suitcase.',
    how: ['Stand tall without leaning towards the weight.', 'Walk with controlled steps.', 'Swap hands for the second length.'],
    cue: ['Your trunk fights to stay upright; that is the exercise.', 'Free arm relaxed or slightly out.', 'Shoulders level.'],
    avoid: ['Leaning away or towards the weight.', 'Letting the weight swing.'],
    anim: { walk: true, cam: CARRY_CAM, props: [{ t: 'db', h: 'r' }], base: merge(NEUTRAL, { lh: C(.26, -.06, .06), rh: C(-.24, -.1, .03) }, both('e', C(.1, 0, -1))) } });
  ex('kbcarry', { n: 'Kettlebell carry', eq: ['kettlebell'], ty: 'carry', mu: 'Grip, traps, trunk',
    set: 'A kettlebell in each hand at your sides.',
    how: ['Stand tall and brace.', 'Walk with short, controlled steps.', 'Turn and walk back.'],
    cue: ['Bells stay still, not swinging.', 'Grip hard.', 'Shoulders down and back.'],
    avoid: ['Shrugging.', 'Leaning back.'],
    anim: { walk: true, cam: CARRY_CAM, props: [{ t: 'kb', h: 'l' }, { t: 'kb', h: 'r' }], base: merge(both('h', C(.24, -.1, .03)), both('e', C(.1, 0, -1))) } });
  ex('bearhold', { n: 'Bear hold', eq: ['none'], ty: 'hold', mu: 'Trunk, shoulders, quads',
    set: 'On hands and knees: hands under shoulders, knees under hips, toes tucked.',
    how: ['Brace and lift your knees about two centimetres off the floor.', 'Hold with a flat back and steady breathing.', 'Lower the knees gently to finish.'],
    cue: ['Push the floor away with your hands.', 'Back flat enough to balance a cup on it.', 'Breathe behind the brace.'],
    avoid: ['Hips rising into a pike.', 'Holding your breath.'],
    anim: { hold: true, cam: FLOOR, st: [MAT], base: merge({ R: [1.37, 0, 0] }, both('h', W(.25, .045, .42)), both('f', W(.1, .12, -.55)), ON_TOES, both('k', W(0, -1, .4)), both('e', W(.3, 0, -1))),
      a: { P: [0, .5, -.1] }, b: { P: [0, .51, -.1] } } });
  ex('plank', { n: 'Plank', eq: ['none'], ty: 'hold', mu: 'Trunk, shoulders',
    set: 'Forearms on the floor, elbows under shoulders, legs straight on your toes.',
    how: ['Squeeze your glutes and brace your stomach.', 'Hold a straight line from head to heels.', 'Breathe steadily; stop when the shape goes.'],
    cue: ['Pull your elbows towards your toes to switch the stomach on.', 'Neck long, eyes to the floor.', 'Quality seconds only.'],
    avoid: ['Hips sagging or piking up.', 'Holding your breath.'],
    anim: { hold: true, cam: FLOOR, st: [MAT], base: merge({ R: [H - .14, 0, 0], hd: .1 }, both('f', W(.1, .12, -1.04)), ON_TOES, both('h', W(.13, .05, .56)), both('e', W(.1, -1, -.25)), both('k', W(0, -1, 0))),
      a: { P: [0, .27, -.18] }, b: { P: [0, .275, -.18] } } });
  ex('sideplank', { n: 'Side plank', eq: ['none'], ty: 'holdeach', mu: 'Obliques, glutes, shoulders',
    set: 'Lie on your side, forearm on the floor under your shoulder, feet stacked.',
    how: ['Lift your hips until your body is in a straight line.', 'Top arm up or hand on your hip.', 'Hold, then switch sides.'],
    cue: ['Push the floor away through your forearm.', 'Hips forward, not sitting back.', 'Bend the bottom knee to make it easier.'],
    avoid: ['Hips drooping.', 'Rolling forwards or back.'],
    anim: { hold: true, cam: { y: .45, p: .25, d: 3.4, t: [0, .4, -.3] }, st: [MAT], base: { R: [['z', H], ['y', H], ['x', -.3]], rh: W(.26, .05, .3), re: W(-.3, -1, 0), lh: C(.75, .45, 0), le: C(0, 0, -1), lf: W(0, .17, -1.03), rf: W(0, .065, -1.05), lt: W(1, 0, 0), rt: W(1, 0, 0), lu: W(0, .3, .95), ru: W(0, .3, .95), lk: W(1, 0, 0), rk: W(1, 0, 0) },
      a: { P: [0, .41, -.25] }, b: { P: [0, .415, -.25] } } });
  ex('hollow', { n: 'Hollow hold', eq: ['none'], ty: 'hold', mu: 'Abdominals',
    set: 'Lie on your back, arms overhead, legs straight.',
    how: ['Press your lower back firmly into the floor.', 'Lift your shoulders, arms and legs a few centimetres.', 'Hold the banana shape and breathe.'],
    cue: ['Lower back stays glued down; raise the legs higher if it lifts.', 'Arms by your sides or knees bent makes it easier.', 'Chin slightly tucked.'],
    avoid: ['Lower back arching off the floor.', 'Straining the neck.'],
    anim: { hold: true, cam: FLOOR, st: [MAT], base: merge({ P: [0, .12, 0], R: [-H, 0, 0], hd: .25 }, both('h', C(.16, 1.0, .15)), both('e', C(.3, 0, -1)), both('t', W(0, .25, .97)), both('u', W(0, .97, -.25)), both('k', W(0, 1, 0))),
      a: merge({ sp: [.22, 0, 0] }, both('f', W(.07, .22, .88))), b: merge({ sp: [.24, 0, 0] }, both('f', W(.07, .24, .88))) } });
  ex('abwheel', { n: 'Ab wheel rollout', eq: ['wheel'], ty: 'bw', reps: '6–10', mu: 'Abdominals, lats',
    set: 'Kneel on a mat with the wheel under your shoulders.',
    how: ['Brace and roll forwards slowly, hips and shoulders moving together.', 'Go only as far as you can without your lower back sagging.', 'Pull back with your stomach, not your hips.'],
    cue: ['Tuck your pelvis slightly, like squeezing a coin between your glutes.', 'Start with short rollouts and build range.', 'Rolling towards a wall caps the range.'],
    avoid: ['Lower back arching at the far point.', 'Leading with the hips on the way back.'],
    anim: { cam: { y: .15, p: .22, d: 3.4, t: [0, .35, .35] }, ph: ['Roll out', 'Pull back'], props: [{ t: 'wheel' }], st: [MAT],
      base: merge(both('f', W(.1, .08, -.5)), LACES_DOWN, both('k', W(0, -1, .1)), both('e', W(0, 0, -1))),
      a: merge({ P: [0, .485, .055], R: [1.15, 0, 0] }, both('h', W(.08, .12, .5))), b: merge({ P: [0, .346, .278], R: [1.3, 0, 0], hd: -.1 }, both('h', W(.08, .12, 1.18))) } });

  /* ---------- rows ---------- */
  ex('cablerow', { n: 'Seated cable row', eq: ['cable'], step: 'one plate', mu: 'Upper back, lats, biceps',
    set: 'Feet on the plate, knees slightly bent. Hold the V-handle with arms straight and sit tall.',
    how: ['Pull the handle to your stomach, driving your elbows back.', 'Squeeze your shoulder blades together for a second.', 'Let your arms straighten slowly, reaching a little forward.'],
    cue: ['Chest up; a small lean forward and back is fine, a big rock is not.', 'Elbows close to your sides.', 'Think elbows back, not hands in.'],
    avoid: ['Rocking to swing the weight.', 'Shrugging the shoulders up.'],
    anim: { cam: SIDE, ph: ['Pull', 'Return'], props: [{ t: 'vbar' }, { t: 'cable', from: W(0, .46, .85), to: 'mid' }],
      st: [B(.35, .08, .6, 0, .3, -.3, 0, 0, 0, 'pad'), B(.1, .26, .1, 0, .13, -.3), B(.5, .3, .05, 0, .38, .6, 0, 0, 0, 'metal'), B(.3, 1.6, .22, 0, .8, 1.0), B(.1, .1, .1, 0, .46, .86, 0, 0, 0, 'metal'), B(.12, .06, 1.6, 0, .03, .2)],
      base: merge({ P: [0, .42, -.25] }, NEUTRAL, both('f', W(.12, .38, .5)), both('t', W(0, 1, .2)), both('u', W(0, 0, -1)), both('k', W(.1, 1, 0))),
      a: merge({ R: [.12, 0, 0] }, both('h', W(.05, .85, .32)), both('e', C(.2, -1, 0))), b: merge({ R: [-.15, 0, 0] }, both('h', W(.06, .72, -.12)), both('e', C(.3, 0, -1))) } });
  ex('sadbrow', { n: 'Single-arm dumbbell row', eq: ['dumbbell', 'bench'], ty: 'each', step: '2 kg', mu: 'Lats, upper back, biceps',
    set: 'Left knee and left hand on a bench, right foot on the floor, back flat. Dumbbell in the right hand, arm straight.',
    how: ['Row the dumbbell up towards your hip.', 'Pause with your elbow past your body.', 'Lower slowly to a full stretch. Finish the set, then switch sides.'],
    cue: ['Pull to the hip, not the shoulder.', 'Back stays flat and level; no twisting.', 'Let the shoulder blade move: reach at the bottom, squeeze at the top.'],
    avoid: ['Rotating the torso to heave it up.', 'Jerking the weight.'],
    anim: { cam: { y: 2.5, p: .22, d: 3.6, t: [0, .75, 0] }, ph: ['Row', 'Lower'], props: [{ t: 'db', h: 'r' }], st: [B(.32, .07, 1.2, .13, .42, .1, 0, 0, 0, 'pad'), B(.08, .38, .08, .13, .19, -.4), B(.08, .38, .08, .13, .19, .6)],
      base: { P: [0, .9, -.15], R: [1.45, 0, 0], lh: W(.15, .5, .42), le: W(.2, 0, -1), lf: W(.13, .52, -.62), lt: W(0, -.2, -1), lu: W(0, -1, .1), lk: W(0, -1, .2), rf: W(-.25, .065, -.16), rk: W(-.2, 0, 1), rt: W(-.15, 0, 1), rg: W(0, 0, 1) },
      a: { rh: W(-.25, .45, .32), re: W(-.2, .2, -1) }, b: { rh: W(-.24, .84, .1), re: W(-.1, 1, -.6) } } });
  ex('csrow', { n: 'Chest-supported dumbbell row', eq: ['dumbbell', 'bench'], step: '2 kg', mu: 'Upper back, lats, rear shoulders',
    set: 'Set a bench to about 30 degrees and lie face down on it, chest on the pad, a dumbbell in each hand hanging straight down.',
    how: ['Row both dumbbells up, elbows driving back.', 'Squeeze your shoulder blades together at the top.', 'Lower to a full stretch.'],
    cue: ['The bench stops you cheating, so the back does all the work.', 'Chest stays on the pad.', 'Neck relaxed, chin tucked.'],
    avoid: ['Lifting the chest off the pad.', 'Shrugging the weight up.'],
    anim: { cam: { y: .55, p: .2, d: 3.6, t: [0, .8, 0] }, ph: ['Row', 'Lower'], props: DB2, st: [B(.32, .08, .35, 0, .5, -.45, 0, 0, 0, 'pad'), B(.34, .9, .06, 0, .84, .06, 1.02, 0, 0, 'pad'), B(.08, .5, .08, 0, .25, -.3), B(.5, .04, 1.0, 0, .02, -.2)],
      base: merge({ P: [0, .82, -.28], R: [1.02, 0, 0], hd: -.2 }, NEUTRAL, both('f', W(.15, .065, -.72)), both('t', W(0, -.4, .9)), both('u', W(0, .9, .4)), both('k', P(.2, 0, 1))),
      a: merge(both('h', W(.2, .53, .28)), both('e', C(.2, 0, -1))), b: merge(both('h', W(.24, .78, .15)), both('e', W(.4, .8, -1))) } });
  ex('bbrow', { n: 'Barbell bent-over row', eq: ['barbell'], step: '2.5 kg', mu: 'Upper back, lats, lower back',
    set: 'Hold the bar just outside your thighs. Hinge forwards to about 45 degrees with a flat back, knees soft.',
    how: ['Row the bar to your lower ribs.', 'Squeeze your shoulder blades together.', 'Lower under control to straight arms.'],
    cue: ['Torso angle stays fixed: only the arms move.', 'Brace as for a deadlift.', 'Elbows at about 45 degrees from your body.'],
    avoid: ['Standing up to heave the bar.', 'Rounding the back.'],
    anim: { ph: ['Row', 'Lower'], props: [{ t: 'bar', plates: 1 }], base: merge({ P: [0, .86, -.15], R: [.85, 0, 0], sp: [.05, 0, 0], hd: -.25 }, both('f', W(.13, .065, 0)), both('k', P(.25, 0, 1))),
      a: merge(both('h', W(.25, .62, .25)), both('e', C(.2, 0, -1))), b: merge(both('h', W(.25, .92, .06)), both('e', W(.4, 1, -.8))) } });
  ex('invrow', { n: 'Inverted row', eq: ['bar'], ty: 'bw', reps: '6–12', mu: 'Upper back, lats, biceps',
    set: 'Set a bar about waist height in a rack or Smith machine. Hang underneath it with straight arms, heels on the floor, body straight.',
    how: ['Pull your chest up to the bar.', 'Squeeze your shoulder blades together.', 'Lower slowly to straight arms.'],
    cue: ['The more upright you are, the easier it is.', 'Body rigid as a plank.', 'Bend your knees to make it easier.'],
    avoid: ['Hips sagging.', 'Poking your chin forwards to reach the bar.'],
    anim: { cam: { y: .6, p: .2, d: 3.6, t: [0, .6, -.2] }, ph: ['Pull', 'Lower'], st: BAR_RIG(1.0, -.68),
      base: merge(both('f', W(.1, .06, .55)), both('t', W(0, .9, .4)), both('u', W(0, .35, -.94)), both('k', W(0, 1, 0)), both('h', W(.4, 1.0, -.68))),
      a: merge({ P: [0, .326, -.295], R: [-H + .3, 0, 0] }, both('e', C(1, 0, 0))), b: merge({ P: [0, .537, -.191], R: [-H + .57, 0, 0] }, both('e', C(1, 0, -1))) } });

  /* ---------- overhead press ---------- */
  ex('dbpress', { n: 'Dumbbell shoulder press', eq: ['dumbbell', 'bench'], step: '1–2 kg', mu: 'Shoulders, triceps',
    set: 'Sit on an upright bench with your back supported. Dumbbells at shoulder height, palms facing forwards.',
    how: ['Press the dumbbells up until your arms are straight overhead.', 'Lower slowly back to shoulder height.', 'Press again.'],
    cue: ['Ribs down: do not lean back into an arch.', 'Forearms vertical throughout.', 'Breathe out on the way up.'],
    avoid: ['Arching the lower back.', 'Bouncing the dumbbells off your shoulders.'],
    anim: { cam: { y: .75, p: .12, d: 4.1, t: [0, 1.05, 0] }, ph: ['Press', 'Lower'], props: DB2, st: SEAT(.45, -.02).concat([B(.4, .8, .08, 0, .9, -.27, 0, 0, 0, 'pad')]),
      base: merge(SEATED, { hd: -.05 }), a: merge(both('h', C(.3, .5, .1)), both('e', C(1, -.6, .2))), b: merge(both('h', C(.18, 1.0, .06)), both('e', C(1, 0, 0))) } });
  ex('machinepress', { n: 'Machine shoulder press', eq: ['machine'], step: 'one plate', mu: 'Shoulders, triceps',
    set: 'Set the seat so the handles start at shoulder height. Back against the pad.',
    how: ['Press the handles overhead until your arms are nearly straight.', 'Lower slowly to shoulder height.', 'Press again without resting the stack.'],
    cue: ['Head back against the pad.', 'Elbows slightly in front of your body.', 'Full range every rep.'],
    avoid: ['Pushing your head forwards.', 'Half reps at the top.'],
    anim: { cam: { y: .75, p: .12, d: 4.1, t: [0, 1.05, 0] }, ph: ['Press', 'Lower'], props: [{ t: 'lever', h: 'l', pivot: W(.78, 1.05, -.3) }, { t: 'lever', h: 'r', pivot: W(-.78, 1.05, -.3) }],
      st: SEAT(.45, -.02).concat([B(.4, .8, .08, 0, .9, -.27, 0, 0, 0, 'pad'), B(.08, 1.8, .08, .5, .9, -.34), B(.08, 1.8, .08, -.5, .9, -.34), B(1.08, .08, .08, 0, 1.8, -.34)]),
      base: SEATED, a: merge(both('h', C(.28, .52, .13)), both('e', C(1, -.6, .2))), b: merge(both('h', C(.22, .98, .12)), both('e', C(1, 0, 0))) } });
  ex('standpress', { n: 'Standing dumbbell press', eq: ['dumbbell'], step: '1–2 kg', mu: 'Shoulders, triceps, trunk',
    set: 'Stand tall, feet hip-width, dumbbells at shoulder height.',
    how: ['Squeeze your glutes and brace.', 'Press the dumbbells straight up overhead.', 'Lower slowly to your shoulders.'],
    cue: ['Standing makes your trunk work to stay still.', 'Head through the window at the top.', 'Ribs down the whole time.'],
    avoid: ['Leaning back.', 'Pushing with the knees.'],
    anim: { cam: { y: .7, p: .12, d: 4.5, t: [0, 1.15, 0] }, ph: ['Press', 'Lower'], props: DB2, base: both('f', W(.13, .065, 0)),
      a: merge(both('h', C(.3, .5, .1)), both('e', C(1, -.6, .2))), b: merge(both('h', C(.18, 1.0, .06)), both('e', C(1, 0, 0))) } });
  ex('pike', { n: 'Pike push-up', eq: ['none'], ty: 'bw', reps: '5–10', mu: 'Shoulders, triceps',
    set: 'Start in a push-up, then walk your feet in so your hips go high, making an upside-down V.',
    how: ['Bend your elbows and lower the top of your head towards the floor between your hands.', 'Stop just before it touches.', 'Press back up to straight arms.'],
    cue: ['Hips stay high: the steeper the V, the harder it is.', 'Elbows angle back, not straight out.', 'Feet on a bench to make it harder.'],
    avoid: ['Turning it into a normal push-up.', 'Crashing the head down.'],
    anim: { cam: SIDE, ph: ['Lower', 'Push'], base: merge(both('f', W(.12, .08, -.6)), both('t', W(0, -.3, .95)), both('u', W(0, .95, .3)), both('h', W(.25, .045, .45)), both('k', W(0, 0, 1)), both('e', W(.5, .4, -1))),
      a: { P: [0, .8, -.18], R: [2.21, 0, 0] }, b: { P: [0, .74, -.14], R: [2.45, 0, 0] } } });

  /* ---------- glutes ---------- */
  const THRUST = merge(both('f', W(.16, .065, .48)), both('t', W(.15, 0, 1)), both('k', W(.25, 1, .3)), { hd: .3 });
  const THRUST_A = { P: [0, .3, -.05], R: [-1.0, 0, 0] }, THRUST_B = { P: [0, .47, .04], R: [-1.57, 0, 0] };
  const THRUST_BENCH = [B(1.2, .07, .38, 0, .39, -.62, 0, 0, 0, 'pad'), B(.08, .36, .08, .5, .18, -.62), B(.08, .36, .08, -.5, .18, -.62)];
  ex('hipthrustm', { n: 'Hip thrust machine', eq: ['machine'], step: 'one plate', mu: 'Glutes, hamstrings',
    set: 'Upper back against the pad, belt or pad across your hips, feet flat about hip-width apart.',
    how: ['Drive through your heels to lift your hips until your body is flat from shoulders to knees.', 'Squeeze your glutes hard for a second.', 'Lower slowly.'],
    cue: ['Shins vertical at the top.', 'Chin tucked, eyes forwards rather than at the ceiling.', 'Tilt your pelvis under at the top.'],
    avoid: ['Arching the lower back instead of using the glutes.', 'Feet so close that your quads take over.'],
    anim: { cam: { y: .25, p: .18, d: 3.3, t: [0, .45, 0] }, ph: ['Drive', 'Lower'], tempo: [1.0, .6, 1.6, .3], props: [{ t: 'follow', anchor: 'pelvis', box: [.62, .12, .16], off: [0, -.04, .19], c: 'pad' }],
      st: THRUST_BENCH.concat([B(.08, .9, .08, .55, .45, .05), B(.08, .9, .08, -.55, .45, .05), B(1.3, .05, 1.2, 0, .025, 0)]),
      base: merge(THRUST, both('h', P(.36, -.04, .19)), both('e', W(1, -1, 0))), a: THRUST_A, b: THRUST_B } });
  ex('bbthrust', { n: 'Barbell hip thrust', eq: ['barbell', 'bench'], step: '5 kg', mu: 'Glutes, hamstrings',
    set: 'Sit on the floor with your upper back against a bench. Roll a padded bar over your hips. Feet flat, hip-width.',
    how: ['Drive through your heels to lift the bar until your body is flat from shoulders to knees.', 'Squeeze your glutes at the top.', 'Lower under control.'],
    cue: ['Bench edge just under your shoulder blades.', 'Use a bar pad.', 'Ribs and chin down.'],
    avoid: ['Over-arching at the top.', 'Pushing through your toes.'],
    anim: { cam: { y: .25, p: .18, d: 3.4, t: [0, .45, 0] }, ph: ['Drive', 'Lower'], tempo: [1.0, .6, 1.6, .3], props: [{ t: 'bar', plates: 1, at: P(0, -.04, .2), axis: P(1, 0, 0) }], st: THRUST_BENCH,
      base: merge(THRUST, both('h', P(.38, -.04, .2)), both('e', W(1, -1, 0))), a: THRUST_A, b: THRUST_B } });
  const BRIDGE = merge(both('t', W(.15, 0, 1)), both('k', W(.2, 1, .3)), both('h', W(.26, .05, .02)), both('e', W(1, .2, 0)), { hd: .2 });
  ex('glutebridge', { n: 'Glute bridge', eq: ['none'], ty: 'bw', mu: 'Glutes, hamstrings',
    set: 'Lie on your back, knees bent, feet flat and hip-width. Rest a dumbbell on your hips to load it.',
    how: ['Drive through your heels to lift your hips.', 'Squeeze your glutes at the top for two seconds.', 'Lower slowly.'],
    cue: ['Push your knees slightly out.', 'Shoulders stay on the floor.', 'Two-second squeeze every rep.'],
    avoid: ['Arching the lower back.', 'Lifting with the toes.'],
    anim: { cam: { y: .3, p: .25, d: 3.2, t: [0, .25, 0] }, ph: ['Drive', 'Lower'], tempo: [1.0, .8, 1.4, .3], st: [MAT], base: merge(BRIDGE, both('f', W(.15, .065, .55))),
      a: { P: [0, .12, .02], R: [-1.62, 0, 0] }, b: { P: [0, .36, 0], R: [-2.1, 0, 0] } } });
  ex('slbridge', { n: 'Single-leg glute bridge', eq: ['none'], ty: 'bweach', mu: 'Glutes, hamstrings',
    set: 'Lie on your back, one foot flat and the other leg straight.',
    how: ['Drive through the planted heel to lift your hips.', 'Keep your hips level at the top.', 'Lower slowly. Finish the set, then switch.'],
    cue: ['The straight leg stays in line with your body.', 'Squeeze for two seconds at the top.', 'Do it from the floor before trying a bench.'],
    avoid: ['Hips dipping to one side.', 'Pushing through the toes.'],
    anim: { alt: true, cam: { y: .3, p: .25, d: 3.2, t: [0, .25, 0] }, ph: ['Drive', 'Lower'], tempo: [1.0, .8, 1.4, .3], st: [MAT],
      base: merge(BRIDGE, { lf: W(.13, .065, .55), rf: P(-.09, -.84, .02), rt: P(0, 0, 1), ru: P(0, 1, 0), rk: P(0, 0, 1) }),
      a: { P: [0, .12, .02], R: [-1.62, 0, 0] }, b: { P: [0, .36, 0], R: [-2.1, 0, 0] } } });
  ex('kickback', { n: 'Cable kickback', eq: ['cable'], ty: 'each', step: 'one plate', mu: 'Glutes',
    set: 'Ankle strap on a low pulley. Face the machine, hold the frame and hinge forwards slightly.',
    how: ['Kick the strapped leg back and up, leading with the heel.', 'Squeeze your glute at the top.', 'Return slowly. Finish the set, then switch.'],
    cue: ['Move from the hip; the back stays still.', 'Small knee bend is fine.', 'Light weight, full squeeze.'],
    avoid: ['Arching the back to lift higher.', 'Swinging the leg.'],
    anim: { cam: { y: .15, p: .12, d: 4.3, t: [0, .9, 0] }, ph: ['Kick back', 'Return'], props: [{ t: 'cable', from: W(0, .16, .6), to: 'rf' }],
      st: COLUMN(0, .75, 2.2, .16, .62).concat([B(.6, .05, .05, 0, 1.15, .58, 0, 0, 0, 'metal')]),
      base: merge({ P: [0, .9, -.05], R: [.45, 0, 0], sp: [.05, 0, 0], hd: -.2, lf: W(.1, .065, 0), lk: P(.15, 0, 1), rt: P(-.1, 0, 1) }, both('h', W(.22, 1.15, .55)), both('e', C(.4, -1, -.4))),
      a: { rf: P(-.1, -.84, .08), rk: P(-.1, 0, 1) }, b: { rf: P(-.1, -.7, -.5), rk: P(-.1, -.4, 1) } } });

  /* ---------- lower back ---------- */
  ex('backext', { n: 'Back extension', eq: ['bench'], ty: 'bw', mu: 'Lower back, glutes, hamstrings',
    set: 'Set the pad just below your hip bones on a 45-degree back extension bench, feet locked in. Cross your arms on your chest.',
    how: ['Lower your torso by bending at the hips, back flat.', 'Rise until your body is in a straight line with your legs.', 'Squeeze your glutes at the top; do not go past straight.'],
    cue: ['Hold a plate to your chest once 15 is easy.', 'Hinge from the hips, not by rounding.', 'Smooth and controlled.'],
    avoid: ['Over-arching at the top.', 'Pad too high so it blocks your hips.'],
    anim: { cam: SIDE, ph: ['Lower', 'Raise'], st: [B(.5, .1, .35, 0, .73, .11, -.8, 0, 0, 'pad'), B(.5, .04, .3, 0, .18, -.58, .4), B(.06, .06, 1.1, .28, .45, -.22, -.8), B(.06, .06, 1.1, -.28, .45, -.22, -.8), B(.7, .05, 1.2, 0, .025, -.2)],
      base: merge(both('f', W(.12, .25, -.55)), both('t', W(0, -.4, .9)), both('u', W(0, .9, .4)), both('k', P(.1, 0, 1)), { lh: C(-.1, .38, .18), rh: C(.1, .36, .2), le: C(.6, -1, .3), re: C(-.6, -1, .3) }),
      a: { P: [0, .873, .042], R: [.77, 0, 0] }, b: { P: [0, .806, .055], R: [1.98, 0, 0], hd: .2 } } });
  ex('superman', { n: 'Superman', eq: ['none'], ty: 'bw', mu: 'Lower back, glutes, upper back',
    set: 'Lie face down, arms straight overhead, legs straight.',
    how: ['Squeeze your glutes and lift your arms, chest and legs a few centimetres.', 'Hold for two seconds.', 'Lower slowly.'],
    cue: ['Lift from the glutes and upper back together.', 'Eyes on the floor, neck long.', 'Small and controlled beats high and jerky.'],
    avoid: ['Cranking the neck back.', 'Swinging up for height.'],
    anim: { cam: FLOOR, ph: ['Lift', 'Lower'], tempo: [1.0, 1.0, 1.4, .4], st: [MAT], base: merge({ P: [0, .12, -.1], R: [H, 0, 0] }, LACES_DOWN, both('k', W(0, -1, 0)), both('e', C(.2, 0, -1))),
      a: merge(both('f', W(.12, .07, -.96)), both('h', C(.25, 1.0, .08))), b: merge({ sp: [-.2, 0, 0], hd: -.15 }, both('f', W(.12, .24, -.92)), both('h', C(.25, .98, -.16))) } });
  ex('birddog', { n: 'Bird dog', eq: ['none'], ty: 'coreeach', mu: 'Trunk, glutes, lower back',
    set: 'On hands and knees, hands under shoulders and knees under hips.',
    how: ['Reach one arm forwards and the opposite leg back until both are level with your body.', 'Hold for two seconds without your hips moving.', 'Return and switch sides.'],
    cue: ['Imagine a glass of water on your lower back.', 'Reach long rather than high.', 'Move slowly.'],
    avoid: ['Hips rotating open.', 'Arching the lower back.'],
    anim: { alt: true, cam: FLOOR, ph: ['Reach', 'Return'], tempo: [1.2, 1.2, 1.2, .5], st: [MAT],
      base: merge({ P: [0, .5, -.12], R: [H - .2, 0, 0] }, both('f', W(.1, .08, -.58)), LACES_DOWN, both('k', W(0, -1, .1)), both('h', W(.24, .045, .4)), both('e', W(.2, 0, -1))),
      a: {}, b: { lh: W(.18, .62, .98), rf: W(-.1, .5, -.92), rt: W(0, -1, 0), ru: W(0, 0, 1), rk: W(0, -1, 0) } } });
  ex('goodmorning', { n: 'Good morning', eq: ['barbell'], step: '2.5 kg', mu: 'Hamstrings, lower back, glutes',
    set: 'A light bar on your upper back as for a squat, feet hip-width, knees soft.',
    how: ['Push your hips back and lean forwards with a flat back.', 'Stop when your hamstrings are tight, usually before your torso is level.', 'Drive your hips forwards to stand.'],
    cue: ['Keep it light: this is a control exercise.', 'Bar stays over your mid-foot.', 'Neck neutral.'],
    avoid: ['Rounding the back.', 'Bending the knees into a squat.'],
    anim: { props: [{ t: 'bar', plates: 1 }], base: merge(both('f', W(.14, .065, 0)), both('h', C(.44, .46, -.15)), both('e', C(.3, -1, -.6)), both('k', P(.2, 0, 1))),
      a: { P: [0, .93, 0] }, b: { P: [0, .86, -.2], R: [1.1, 0, 0], sp: [.05, 0, 0], hd: -.3 } } });

  /* ---------- trunk ---------- */
  ex('deadbug', { n: 'Dead bug', eq: ['none'], ty: 'coreeach', mu: 'Abdominals',
    set: 'Lie on your back, arms straight up, knees bent at 90 degrees over your hips.',
    how: ['Press your lower back into the floor.', 'Lower one arm overhead and the opposite leg towards the floor.', 'Return and switch sides.'],
    cue: ['Lower back stays pressed down the whole time.', 'Breathe out as you extend.', 'Slow is the point.'],
    avoid: ['Back arching off the floor.', 'Rushing through reps.'],
    anim: { alt: true, cam: { y: .55, p: .35, d: 3.0, t: [0, .3, 0] }, ph: ['Extend', 'Return'], tempo: [1.6, .3, 1.2, .4], st: [MAT],
      base: merge({ P: [0, .11, 0], R: [-H, 0, 0], hd: .05 }, both('h', C(.2, .45, .55)), both('e', C(.5, 0, -1)), both('f', W(.1, .5, .48)), both('t', W(0, 1, 0)), both('u', W(0, 0, -1)), both('k', W(0, 1, 0))),
      a: {}, b: { lh: C(.2, 1.0, .12), rf: W(-.1, .18, .86), rt: W(0, .6, .8), ru: W(0, .8, -.6) } } });
  ex('pallof', { n: 'Pallof press', eq: ['cable'], step: 'one plate', mu: 'Obliques, deep abdominals',
    set: 'Cable at chest height. Stand side-on to the machine, holding the handle at your chest with both hands, and step out.',
    how: ['Brace and press the handle straight out in front of your chest.', 'Hold for two seconds without letting the cable twist you.', 'Bring it back to your chest. Finish the set, then face the other way.'],
    cue: ['Hips and shoulders stay square to the front.', 'Soft knees, glutes on.', 'Further from the machine makes it harder.'],
    avoid: ['Rotating towards the machine.', 'Leaning away from it.'],
    anim: { cam: { y: 1.25, p: .12, d: 3.6, t: [.2, 1.0, 0] }, ph: ['Press out', 'Bring in'], tempo: [1.0, 1.4, 1.0, .4], props: [{ t: 'dh', h: 'mid' }, { t: 'cable', from: W(.8, 1.2, 0), to: 'mid' }],
      st: [B(.22, 2.0, .3, .95, 1.0, 0), B(.1, .1, .1, .82, 1.2, 0, 0, 0, 0, 'metal'), B(.5, .05, .5, .95, .025, 0)],
      base: merge({ P: [0, .86, -.03] }, both('f', W(.16, .065, 0)), both('k', P(.3, 0, 1)), both('t', P(.15, 0, 1))),
      a: merge(both('h', C(.035, .32, .2)), both('e', C(.5, -1, -.4))), b: merge(both('h', C(.03, .35, .58)), both('e', C(.5, -1, 0))) } });

  /* ---------- arms and shoulders ---------- */
  const STANDF = both('f', W(.12, .065, 0));
  ex('dbcurl', { n: 'Dumbbell biceps curl', eq: ['dumbbell'], step: '1–2 kg', mu: 'Biceps, forearms',
    set: 'Stand tall with a dumbbell in each hand, arms straight, palms facing forwards.',
    how: ['Curl the dumbbells up, keeping your elbows by your sides.', 'Squeeze at the top.', 'Lower slowly all the way down.'],
    cue: ['Elbows stay pinned; only the forearms move.', 'Three seconds down.', 'Wrists straight.'],
    avoid: ['Swinging the body.', 'Elbows drifting forwards at the top.'],
    anim: { cam: { y: .55, p: .1, d: 4.0, t: [0, 1.05, 0] }, ph: ['Curl', 'Lower'], tempo: [1.0, .3, 1.6, .3], props: DB2, base: merge(STANDF, both('e', C(.05, -.2, -1))),
      a: both('h', C(.21, -.09, .07)), b: both('h', C(.2, .4, .18)) } });
  ex('hammer', { n: 'Hammer curl', eq: ['dumbbell'], step: '1–2 kg', mu: 'Biceps, brachialis, forearms',
    set: 'Stand tall, dumbbells at your sides with palms facing your legs.',
    how: ['Curl up keeping your palms facing in, like holding a hammer.', 'Squeeze at the top.', 'Lower slowly.'],
    cue: ['Elbows stay by your sides.', 'No rocking.', 'Thumbs lead the way up.'],
    avoid: ['Swinging.', 'Cutting the range short.'],
    anim: { cam: { y: .55, p: .1, d: 4.0, t: [0, 1.05, 0] }, ph: ['Curl', 'Lower'], tempo: [1.0, .3, 1.6, .3], props: [{ t: 'db', h: 'l', grip: 'ham' }, { t: 'db', h: 'r', grip: 'ham' }], base: merge(STANDF, both('e', C(.05, -.2, -1))),
      a: both('h', C(.22, -.09, .06)), b: both('h', C(.21, .4, .18)) } });
  ex('cablecurl', { n: 'Cable curl', eq: ['cable'], step: 'one plate', mu: 'Biceps',
    set: 'Low pulley with a straight bar. Stand close, arms straight, palms up.',
    how: ['Curl the bar up to your chest, elbows by your sides.', 'Squeeze.', 'Lower slowly to straight arms.'],
    cue: ['The cable keeps tension at the bottom, so do not rush it.', 'Stand tall.', 'Elbows fixed.'],
    avoid: ['Leaning back.', 'Letting the stack slam.'],
    anim: { cam: { y: .45, p: .1, d: 4.0, t: [0, 1.0, .1] }, ph: ['Curl', 'Lower'], tempo: [1.0, .3, 1.6, .3], props: [{ t: 'cbar', len: .55 }, { t: 'cable', from: W(0, .15, .6), to: 'mid' }], st: COLUMN(0, .75, 2.0, .15, .62),
      base: merge(STANDF, both('e', C(.05, -.2, -1))), a: both('h', C(.17, -.09, .09)), b: both('h', C(.16, .4, .19)) } });
  ex('pushdown', { n: 'Cable triceps pushdown', eq: ['cable'], step: 'one plate', mu: 'Triceps',
    set: 'High pulley with a bar or rope. Stand close, elbows tucked at your sides, forearms level with the floor.',
    how: ['Push down until your arms are straight.', 'Squeeze the backs of your arms.', 'Let the bar rise slowly to forearms level.'],
    cue: ['Elbows glued to your sides.', 'Slight forward lean, chest up.', 'Wrists straight.'],
    avoid: ['Elbows flaring or drifting forwards.', 'Leaning over to push with your body weight.'],
    anim: { cam: { y: .35, p: .12, d: 4.1, t: [0, 1.05, .1] }, ph: ['Push down', 'Return'], props: [{ t: 'cbar', len: .5 }, { t: 'cable', from: W(0, 2.0, .64), to: 'mid' }], st: COLUMN(0, .78, 2.4, 2.0, .65),
      base: merge({ R: [.15, 0, 0] }, STANDF, both('e', C(.05, -.3, -1))), a: both('h', C(.12, .32, .27)), b: both('h', C(.12, -.06, .17)) } });
  ex('ohext', { n: 'Overhead dumbbell extension', eq: ['dumbbell'], step: '2 kg', mu: 'Triceps (long head)',
    set: 'Stand or sit tall holding one dumbbell overhead with both hands under the top end.',
    how: ['Lower the dumbbell behind your head by bending your elbows.', 'Go until you feel a stretch in the backs of your arms.', 'Straighten your arms to press it back up.'],
    cue: ['Elbows point forwards, close to your head.', 'Ribs down; do not arch.', 'Slow on the way down.'],
    avoid: ['Elbows flaring wide.', 'Arching the lower back.'],
    anim: { cam: { y: .3, p: .1, d: 4.5, t: [0, 1.2, 0] }, ph: ['Lower', 'Extend'], props: [{ t: 'db', h: 'mid', grip: 'along', shift: .1 }], base: merge(STANDF, both('e', C(.15, 1, .35))),
      a: both('h', C(.045, 1.0, .03)), b: both('h', C(.045, .6, -.2)) } });
  ex('benchdip', { n: 'Bench dip', eq: ['bench'], ty: 'bw', mu: 'Triceps, chest',
    set: 'Hands on the edge of a bench behind you, fingers forwards, legs out in front with heels on the floor.',
    how: ['Bend your elbows to lower your body until your upper arms are about level with the floor.', 'Keep your back close to the bench.', 'Push back up to straight arms.'],
    cue: ['Bend your knees to make it easier.', 'Elbows point straight back.', 'Shoulders down away from your ears.'],
    avoid: ['Going so deep that your shoulders hurt.', 'Drifting away from the bench.'],
    anim: { cam: { y: .3, p: .14, d: 3.3, t: [0, .55, .1] }, ph: ['Lower', 'Push'], st: [B(1.0, .07, .35, 0, .42, -.42, 0, 0, 0, 'pad'), B(.08, .38, .08, .4, .19, -.42), B(.08, .38, .08, -.4, .19, -.42)],
      base: merge(both('h', W(.2, .47, -.3)), both('e', W(.2, .2, -1)), both('f', W(.12, .07, .62)), both('t', W(0, .95, .3)), both('u', W(0, .3, -.95)), both('k', W(0, 1, .3))),
      a: { P: [0, .5, -.1] }, b: { P: [0, .27, -.07], R: [.08, 0, 0] } } });
  ex('diamond', { n: 'Close-grip push-up', eq: ['none'], ty: 'bw', mu: 'Triceps, chest',
    set: 'Push-up position with your hands close together under your chest.',
    how: ['Lower your chest towards your hands, elbows brushing your sides.', 'Stop just above the floor.', 'Push back up to straight arms.'],
    cue: ['Elbows point back, not out.', 'Body in one straight line.', 'Hands on a bench to make it easier.'],
    avoid: ['Hips sagging.', 'Elbows flaring.'],
    anim: { cam: { y: .9, p: .25, d: 3.5, t: [0, .3, -.2] }, ph: ['Lower', 'Push'], base: merge(PUSHUP, both('h', W(.08, .045, .32)), both('e', W(.2, .3, -1))),
      a: { P: [0, .423, -.157], R: [1.22, 0, 0] }, b: { P: [0, .168, -.086], R: [1.505, 0, 0], hd: -.1 } } });
  ex('latraise', { n: 'Dumbbell lateral raise', eq: ['dumbbell'], step: '1 kg', mu: 'Side shoulders',
    set: 'Stand tall, dumbbells at your sides, a slight bend in the elbows.',
    how: ['Raise your arms out to the sides until they are level with your shoulders.', 'Pause briefly.', 'Lower slowly.'],
    cue: ['Lead with your elbows, as if pouring water from two jugs.', 'Light weights; this muscle is small.', 'Shoulders stay down.'],
    avoid: ['Shrugging up.', 'Swinging the weights up with your body.'],
    anim: { cam: { y: 1.3, p: .1, d: 4.2, t: [0, 1.05, 0] }, ph: ['Raise', 'Lower'], tempo: [1.0, .3, 1.6, .3], props: DB2, base: merge(STANDF, NEUTRAL, both('e', C(.3, 1, -.3))),
      a: both('h', C(.21, -.06, .12)), b: both('h', C(.74, .4, .12)) } });
  ex('cablelat', { n: 'Cable lateral raise', eq: ['cable'], ty: 'each', step: 'one plate', mu: 'Side shoulders',
    set: 'Low pulley with a single handle. Stand side-on to the machine and take the handle in the far hand.',
    how: ['Raise the arm out to the side to shoulder height.', 'Pause.', 'Lower slowly across your body. Finish the set, then switch.'],
    cue: ['The cable keeps the muscle working at the bottom too.', 'Slight bend in the elbow.', 'Hold the machine with your free hand.'],
    avoid: ['Leaning away to cheat.', 'Shrugging.'],
    anim: { cam: { y: 1.3, p: .1, d: 4.2, t: [0, 1.05, 0] }, ph: ['Raise', 'Lower'], tempo: [1.0, .3, 1.6, .3], props: [{ t: 'dh', h: 'r' }, { t: 'cable', from: W(.6, .15, 0), to: 'rh' }],
      st: [B(.22, 2.0, .3, .75, 1.0, 0), B(.1, .1, .1, .62, .15, 0, 0, 0, 0, 'metal'), B(.5, .05, .5, .75, .025, 0)],
      base: merge(both('f', W(.14, .065, 0)), { lh: W(.62, 1.05, .05), le: C(1, -1, 0), rg: C(0, 0, 1) }), a: { rh: C(-.05, -.05, .16), re: C(-.3, 1, -.3) }, b: { rh: C(-.74, .4, .12), re: C(-.3, 1, -.3) } } });

  /* ---------- slots in the programme ---------- */
  const SLOTS = {
    squat: { n: 'Squat', opts: ['goblet', 'bbsquat', 'smithsquat', 'legpress', 'splitsquat', 'bwsquat'] },
    legs: { n: 'Legs', opts: ['legpress', 'hacksquat', 'bulgarian', 'stepup', 'goblet', 'lunge'] },
    pushH: { n: 'Chest press', opts: ['chestpress', 'dbbench', 'bbbench', 'inclinedb', 'pushup'] },
    pullV: { n: 'Pull down', opts: ['pulldown', 'assisted', 'chinup', 'straightarm', 'ytraise'] },
    hinge: { n: 'Hinge', opts: ['dbrdl', 'bbrdl', 'kbdl', 'trapdl', 'pullthrough', 'slrdl'] },
    carry: { n: 'Carry', opts: ['farmer', 'suitcase', 'kbcarry', 'bearhold'] },
    coreA: { n: 'Core', opts: ['plank', 'sideplank', 'hollow', 'abwheel', 'bearhold'] },
    pullH: { n: 'Row', opts: ['cablerow', 'sadbrow', 'csrow', 'bbrow', 'invrow'] },
    pushV: { n: 'Overhead press', opts: ['dbpress', 'machinepress', 'standpress', 'pike'] },
    glutes: { n: 'Glutes', opts: ['hipthrustm', 'bbthrust', 'glutebridge', 'slbridge', 'kickback'] },
    backext: { n: 'Lower back', opts: ['backext', 'superman', 'birddog', 'goodmorning'] },
    coreB: { n: 'Core', opts: ['deadbug', 'pallof', 'birddog', 'sideplank', 'hollow'] },
    pushI: { n: 'Incline press', opts: ['inclinedb', 'dbbench', 'chestpress', 'pushup'] },
    biceps: { n: 'Biceps', opts: ['dbcurl', 'hammer', 'cablecurl', 'chinup'] },
    biceps2: { n: 'Biceps, second move', opts: ['hammer', 'cablecurl', 'dbcurl', 'chinup'] },
    triceps: { n: 'Triceps', opts: ['pushdown', 'ohext', 'benchdip', 'diamond'] },
    triceps2: { n: 'Triceps, second move', opts: ['ohext', 'pushdown', 'benchdip', 'diamond'] },
    lateral: { n: 'Side shoulders', opts: ['latraise', 'cablelat', 'ytraise'] }
  };
  const byName = n => Object.values(X).find(e => e.n === n) || null;
  const allowed = (e, kit) => e.eq.every(t => (KIT[kit] || KIT.gym).ok.includes(t));
  const TIMED = ['hold', 'holdeach', 'carry', 'coreeach'];
  // the prescription for an exercise placed in a slot: same sets and reps as the programme asks of that slot, adjusted to the exercise type
  function prescribe(slotRx, e, carrySets) {
    const sets = Number((/^(\d+)/.exec(slotRx) || [0, 2])[1]);
    let rx = slotRx, progress = 'Add ' + (e.step || 'a little weight') + ' when every set reaches the top of the range.';
    if (e.ty === 'each') rx = slotRx + ' each side';
    if (e.ty === 'bw' || e.ty === 'bweach') { rx = (e.reps ? sets + ' × ' + e.reps : slotRx) + (e.ty === 'bweach' ? ' each side' : ''); progress = e.step ? 'Add ' + e.step + ' when every set reaches the top of the range.' : 'When every set reaches the top of the range, slow the lowering to three seconds, then add weight.'; }
    if (e.ty === 'hold') { rx = '2 × 20–45 s'; progress = 'Add 5 seconds a session, up to 45.'; }
    if (e.ty === 'holdeach') { rx = '2 × 15–40 s each side'; progress = 'Add 5 seconds a session, up to 40.'; }
    if (e.ty === 'carry') { rx = (carrySets || 2) + ' × 40 m'; progress = 'Heavier weights when 40 m feels easy.'; }
    if (e.ty === 'coreeach') { rx = '2 × 8 each side'; progress = 'Slow it down before adding reps.'; }
    return { rx, progress, sets: TIMED.includes(e.ty) ? 2 : sets, timed: TIMED.includes(e.ty) };
  }
  root.EXLIB = { X, SLOTS, EQ, KIT, byName, allowed, prescribe, TIMED };
})(window);

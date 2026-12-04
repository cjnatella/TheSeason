/* The Season: the gym coach. A footballer in your club's kit demonstrates each exercise in the training-ground gym.
   Poses come from js/exercises.js; arms and legs are placed with two-bone IK so hands and feet land where the exercise needs them. */
import * as THREE from 'three';

const LEN = { up: .29, fo: .268, th: .42, sh: .40 };
const BASE = {
  P: [0, .93, 0], R: [0, 0, 0], sp: [0, 0, 0], hd: 0,
  lf: ['w', .11, .065, 0], rf: ['w', -.11, .065, 0], lh: ['c', .22, -.1, .04], rh: ['c', -.22, -.1, .04],
  le: ['c', .2, 0, -1], re: ['c', -.2, 0, -1], lk: ['p', .15, 0, 1], rk: ['p', -.15, 0, 1],
  lt: ['p', .12, 0, 1], rt: ['p', -.12, 0, 1], lu: null, ru: null, lg: ['c', 1, 0, 0], rg: ['c', 1, 0, 0]
};
const CONC = ['Pull', 'Press', 'Row', 'Curl', 'Raise', 'Drive', 'Push down', 'Kick back', 'Step up', 'Lift', 'Reach', 'Extend', 'Press out'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0), UPV = V(0, 1, 0);
const ease = t => t * t * (3 - 2 * t);
const C = { ok: false };

/* ---------- materials and the gym ---------- */
function mats(club) {
  const c1 = club.c1 || '#C8102E', c2 = club.c2 || '#ffffff';
  const d = (a, b) => { const x = new THREE.Color(a), y = new THREE.Color(b); return Math.hypot(x.r - y.r, x.g - y.g, x.b - y.b); };
  const shorts = d(c1, c2) < .25 ? (new THREE.Color(c1).getHSL({}).l > .5 ? '#16181D' : '#F4F4F4') : c2;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .62 }, o));
  return {
    shirt: std(c1), shorts: std(shorts), socks: std(c1), skin: std('#C99472', { roughness: .55 }), hair: std('#231711', { roughness: .9 }), boot: std('#141518', { roughness: .4 }),
    frame: std('#2C3036', { roughness: .5, metalness: .3 }), pad: std('#17191C', { roughness: .7 }), metal: std('#A9B1BA', { roughness: .28, metalness: .8 }),
    wood: std('#8A6440', { roughness: .8 }), mat: std('#23262A', { roughness: .95 }), rubber: std('#1C1E22', { roughness: .8 }), club: std(c1, { roughness: .5 }), cable: std('#0E0F11', { roughness: .5 })
  };
}
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function buildGym(club) {
  const g = new THREE.Group(), c1 = club.c1 || '#C8102E';
  const floorTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#2A2D32'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.12)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * w / 4, 0); x.lineTo(i * w / 4, h); x.stroke(); x.beginPath(); x.moveTo(0, i * h / 4); x.lineTo(w, i * h / 4); x.stroke(); } });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  // a strip of artificial turf with a white line, as in a training-ground gym
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 16), new THREE.MeshStandardMaterial({ color: '#2F7A36', roughness: 1 }));
  turf.rotation.x = -Math.PI / 2; turf.position.set(-3.1, .004, 0); turf.receiveShadow = true; g.add(turf);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(.06, 16), new THREE.MeshBasicMaterial({ color: '#E8ECEA' })); line.rotation.x = -Math.PI / 2; line.position.set(-2.5, .006, 0); g.add(line);
  const wallTex = canvasTex(2048, 512, (x, w, h) => {
    x.fillStyle = '#23272D'; x.fillRect(0, 0, w, h); x.fillStyle = c1; x.fillRect(0, h * .56, w, h * .1); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(0, h * .68, w, h * .02);
    x.fillStyle = '#EEF1F4'; x.font = '800 104px Shoulders, "Arial Narrow", sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillText(((club.short || 'The club') + ' performance centre').toUpperCase(), w * .5, h * .36);
    x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '700 40px Shoulders, "Arial Narrow", sans-serif'; x.fillText('EARN THE RIGHT TO PLAY', w * .5, h * .5);
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshStandardMaterial({ map: wallTex, roughness: .9 }));
  back.rotation.y = Math.PI / 2; back.position.set(-4.2, 2, 0); back.receiveShadow = true; g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshStandardMaterial({ color: '#2A2E34', roughness: .9 }));
  side.position.set(0, 2, -4.2); g.add(side);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.9), new THREE.MeshStandardMaterial({ color: '#8D9AA8', roughness: .08, metalness: .95 }));
  mirror.position.set(.6, 1.3, -4.18); g.add(mirror);
  // dumbbell rack along the mirror wall
  const rack = new THREE.Mesh(new THREE.BoxGeometry(3.2, .06, .5), new THREE.MeshStandardMaterial({ color: '#2C3036', metalness: .3, roughness: .5 })); rack.position.set(.6, .55, -3.85); g.add(rack);
  const rack2 = rack.clone(); rack2.position.y = .85; rack2.position.z = -3.95; g.add(rack2);
  const dbm = new THREE.MeshStandardMaterial({ color: '#1C1E22', roughness: .8 });
  for (let i = 0; i < 10; i++) { const s = .8 + i * .05; const dd = makeDB(dbm, new THREE.MeshStandardMaterial({ color: '#A9B1BA', metalness: .8, roughness: .3 }), s); dd.position.set(-.85 + i * .32, (i % 2 ? .93 : .63), (i % 2 ? -3.95 : -3.85)); dd.rotation.y = Math.PI / 2; g.add(dd); }
  return g;
}
function makeDB(head, metal, s = 1) {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .16, 10), metal); h.rotation.z = Math.PI / 2; g.add(h);
  [-1, 1].forEach(k => { const e = new THREE.Mesh(new THREE.CylinderGeometry(.052 * s, .052 * s, .07 * s, 6), head); e.rotation.z = Math.PI / 2; e.position.x = k * (.08 + .035 * s); e.castShadow = true; g.add(e); });
  return g;
}

/* ---------- the player ---------- */
const hang = (g, len) => { g.translate(0, -len / 2, 0); return g; };
const capsule = (r, len) => hang(new THREE.CapsuleGeometry(r, len, 4, 12), len + 2 * r);
const lathe = (pts, depth) => { const g = new THREE.LatheGeometry(pts.map(([y, r]) => new THREE.Vector2(r, y)), 22); g.scale(1, 1, depth); g.computeVertexNormals(); return g; };
function buildBody(M) {
  const mk = (geo, m, shadow = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; return o; };
  const b = {
    torso: mk(lathe([[0, .146], [.1, .152], [.22, .166], [.34, .184], [.42, .198], [.47, .2], [.505, .182], [.53, .13], [.548, .07], [.56, .052]], .64), M.shirt),
    collar: mk((() => { const g = new THREE.TorusGeometry(.056, .012, 8, 20); g.rotateX(Math.PI / 2); g.translate(0, .545, .006); return g; })(), M.shorts, false),
    shorts: mk(lathe([[.075, .15], [0, .158], [-.09, .166], [-.16, .17]], .72), M.shorts),
    neck: mk((() => { const g = new THREE.CylinderGeometry(.05, .058, .15, 12); g.translate(0, .075, 0); return g; })(), M.skin),
    head: mk((() => { const g = new THREE.SphereGeometry(.112, 24, 18); g.scale(.86, 1.1, .97); return g; })(), M.skin),
    hair: mk((() => { const g = new THREE.SphereGeometry(.119, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5); g.scale(.9, 1.06, 1.03); g.rotateX(-.45); g.translate(0, .014, -.01); return g; })(), M.hair, false),
    nose: mk((() => { const g = new THREE.BoxGeometry(.026, .044, .036); g.translate(0, -.014, .104); return g; })(), M.skin, false)
  };
  ['l', 'r'].forEach(s => {
    b[s + 'sl'] = mk(hang(new THREE.CylinderGeometry(.092, .088, .17, 14), .17), M.shorts);
    b[s + 'th'] = mk(capsule(.066, .3), M.skin);
    b[s + 'sh'] = mk(capsule(.053, .3), M.socks);
    b[s + 'bt'] = mk((() => { const g = new THREE.BoxGeometry(.098, .072, .27, 1, 1, 2); g.translate(0, -.03, .048); return g; })(), M.boot);
    b[s + 'ua'] = mk(capsule(.054, .19), M.shirt);
    b[s + 'fa'] = mk(capsule(.042, .17), M.skin);
    b[s + 'hd'] = mk((() => { const g = new THREE.SphereGeometry(.05, 12, 10); g.scale(.72, 1.15, .58); return g; })(), M.skin, false);
    b[s + 'ear'] = mk((() => { const g = new THREE.SphereGeometry(.024, 8, 6); g.scale(.5, 1, .8); g.translate(s === 'l' ? .096 : -.096, -.005, 0); return g; })(), M.skin, false);
  });
  return b;
}

/* ---------- pose evaluation ---------- */
const mirrorV = v => v && [v[0], -v[1], v[2], v[3]];
function merged(anim, which, mirror) {
  const o = Object.assign({}, BASE, anim.base || {}, (which === 'a' ? anim.a : anim.b) || {});
  if (!mirror) return o;
  const m = Object.assign({}, o);
  ['h', 'f', 'e', 'k', 't', 'u', 'g'].forEach(k => { m['l' + k] = mirrorV(o['r' + k]); m['r' + k] = mirrorV(o['l' + k]); });
  m.P = [-o.P[0], o.P[1], o.P[2]];
  m.R = Array.isArray(o.R[0]) ? o.R.map(([ax, a]) => [ax, ax === 'x' ? a : -a]) : [o.R[0], -o.R[1], -o.R[2]];
  m.sp = [o.sp[0], -o.sp[1], -o.sp[2]];
  return m;
}
function quatR(R) {
  const q = new THREE.Quaternion();
  if (Array.isArray(R[0])) { R.forEach(([ax, a]) => q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax === 'x' ? V(1, 0, 0) : ax === 'y' ? V(0, 1, 0) : V(0, 0, 1), a))); return q; }
  return q.setFromEuler(new THREE.Euler(R[0], R[1], R[2], 'XYZ'));
}
function framesOf(P, R, sp) {
  const Mp = new THREE.Matrix4().compose(V(P[0], P[1], P[2]), quatR(R), V(1, 1, 1));
  const Ms = Mp.clone().multiply(new THREE.Matrix4().makeTranslation(0, .035, 0)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(sp[0], sp[1], sp[2], 'XYZ')));
  return { Mp, Ms };
}
const lerpN = (a, b, u) => a + (b - a) * u;
const lerpA = (a, b, u) => a.map((v, i) => lerpN(v, b[i], u));
function lerpR(a, b, u) { if (Array.isArray(a[0])) return a.map((s, i) => [s[0], lerpN(s[1], (b[i] || s)[1], u)]); return lerpA(a, b, u); }
function ptIn(F, s) { const v = V(s[1], s[2], s[3]); if (s[0] === 'p') v.applyMatrix4(F.Mp); else if (s[0] === 'c') v.applyMatrix4(F.Ms); return v; }
function dirIn(F, s) { const v = V(s[1], s[2], s[3]); if (s[0] === 'p') v.transformDirection(F.Mp); else if (s[0] === 'c') v.transformDirection(F.Ms); return v.normalize(); }

function ik(root, target, a, b, pole) {
  const d = target.clone().sub(root); let dist = d.length() || 1e-4; const n = d.clone().divideScalar(dist);
  dist = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-3, dist));
  const cosA = (a * a + dist * dist - b * b) / (2 * a * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const q = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n)));
  if (q.lengthSq() < 1e-6) q.set(0, 0, 1).sub(n.clone().multiplyScalar(n.z));
  q.normalize();
  const mid = root.clone().add(n.clone().multiplyScalar(a * cosA)).add(q.multiplyScalar(a * sinA));
  return { mid, end: root.clone().add(n.multiplyScalar(dist)) };
}

/* ---------- props ---------- */
function makeProp(p, M) {
  const g = new THREE.Group(); g.matrixAutoUpdate = false;
  const cyl = (r, l, m, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), m); o.rotation.z = Math.PI / 2; o.castShadow = true; return o; };
  if (p.t === 'db') { g.add(makeDB(M.rubber, M.metal)); }
  if (p.t === 'kb') {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(.085, 18, 14), M.rubber); bell.position.y = -.13; bell.scale.y = .92; bell.castShadow = true; g.add(bell);
    const hdl = new THREE.Mesh(new THREE.TorusGeometry(.055, .013, 8, 18, Math.PI), M.rubber); hdl.position.y = -.07; g.add(hdl);
  }
  if (p.t === 'bar') {
    g.add(cyl(.014, 2.0, M.metal));
    [-1, 1].forEach(k => { const sl = cyl(.026, .4, M.metal); sl.position.x = k * .9; g.add(sl); if (p.plates) { const pl = cyl(.225, .05, M.club, 28); pl.position.x = k * .74; g.add(pl); const pl2 = cyl(.2, .04, M.rubber, 28); pl2.position.x = k * .79; g.add(pl2); } });
  }
  if (p.t === 'cbar') { g.add(cyl(.015, p.len || 1.1, M.metal)); [-1, 1].forEach(k => { const gr = cyl(.019, .14, M.rubber); gr.position.x = k * ((p.len || 1.1) / 2 - .09); g.add(gr); }); }
  if (p.t === 'rope') { const r = cyl(.017, .3, M.cable); r.name = 'rope'; g.add(r); }
  if (p.t === 'vbar') { g.add(cyl(.016, .2, M.metal)); const st = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .12), M.metal); st.position.z = .05; g.add(st); }
  if (p.t === 'dh') { g.add(cyl(.016, .13, M.rubber)); const loop = new THREE.Mesh(new THREE.TorusGeometry(.07, .008, 6, 16, Math.PI), M.metal); loop.position.y = .0; loop.rotation.z = 0; g.add(loop); }
  if (p.t === 'trap') {
    const r = .42; for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI * 2 + Math.PI / 6, a1 = (i + 1) / 6 * Math.PI * 2 + Math.PI / 6; const p0 = V(Math.cos(a0) * r, 0, Math.sin(a0) * r), p1 = V(Math.cos(a1) * r, 0, Math.sin(a1) * r); const seg = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, p0.distanceTo(p1), 8), M.metal); seg.position.copy(p0.clone().add(p1).multiplyScalar(.5)); seg.quaternion.setFromUnitVectors(UPV, p1.clone().sub(p0).normalize()); g.add(seg); }
    [-1, 1].forEach(k => { const h = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .26, 8), M.metal); h.rotation.x = Math.PI / 2; h.position.x = k * .25; g.add(h); const sl = cyl(.026, .38, M.metal); sl.position.x = k * .62; g.add(sl); const pl = cyl(.225, .05, M.club, 28); pl.position.x = k * .55; g.add(pl); });
  }
  if (p.t === 'wheel') { const w = new THREE.Mesh(new THREE.TorusGeometry(.085, .035, 10, 24), M.rubber); w.rotation.y = Math.PI / 2; w.castShadow = true; g.add(w); g.add(cyl(.012, .36, M.metal)); }
  if (p.t === 'lever') { const grip = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .15, 10), M.rubber); g.add(grip); g.userData.arm = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 1), M.frame); g.userData.arm.matrixAutoUpdate = false; g.userData.arm.castShadow = true; }
  if (p.t === 'cable') { const c = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 6), M.cable); c.matrixAutoUpdate = false; g.userData.line = c; }
  if (p.t === 'follow') { const o = new THREE.Mesh(new THREE.BoxGeometry(...p.box), M[p.c] || M.pad); o.castShadow = true; o.receiveShadow = true; g.add(o); }
  return g;
}

/* ---------- mount, animate, unmount ---------- */
function mount(holder, id, club, opts = {}) {
  unmount();
  const lib = window.EXLIB; if (!lib) return false;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    holder.insertBefore(r.domElement, holder.firstChild);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#15181C'); scene.fog = new THREE.Fog('#15181C', 7, 16);
    const cam = new THREE.PerspectiveCamera(36, 1, .05, 60);
    scene.add(new THREE.HemisphereLight('#E9EEF5', '#2C3036', 1.05));
    const key = new THREE.DirectionalLight('#FFF4E4', 2.3); key.position.set(2.8, 5.5, 3.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 15 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; scene.add(key);
    const fill = new THREE.DirectionalLight('#BFD3FF', .55); fill.position.set(-3, 2.5, -1.5); scene.add(fill);
    const M = mats(club || {});
    scene.add(buildGym(club || {}));
    const body = buildBody(M); Object.values(body).forEach(o => scene.add(o));
    Object.assign(C, { r, scene, cam, holder, M, body, club, props: [], stat: null, t0: performance.now(), raf: 0, yaw: 0, pitch: 0, frozen: opts.freeze != null ? opts.freeze : null, ok: true, cap: holder.querySelector('.coach-cap') });
    bindDrag(r.domElement);
    C.ro = new ResizeObserver(resize); C.ro.observe(holder); resize();
    set(id);
    const loop = now => { C.raf = requestAnimationFrame(loop); frame(now); };
    C.raf = requestAnimationFrame(loop);
    return true;
  } catch (e) { console.error('Coach failed', e); return false; }
}
function resize() { if (!C.r) return; const w = C.holder.clientWidth || 360, h = C.holder.clientHeight || 300; C.r.setSize(w, h, false); C.r.domElement.style.width = '100%'; C.r.domElement.style.height = '100%'; C.cam.aspect = w / h; C.cam.updateProjectionMatrix(); }
function bindDrag(el) {
  let down = null;
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: C.yaw, pitch: C.pitch }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!down) return; C.yaw = down.yaw - (e.clientX - down.x) * .008; C.pitch = Math.max(-.25, Math.min(.6, down.pitch + (e.clientY - down.y) * .004)); });
  const up = () => { down = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.style.touchAction = 'none';
}
function set(id) {
  const lib = window.EXLIB, ex = lib.X[id]; if (!ex || !C.r) return;
  C.ex = ex; C.t0 = performance.now(); C.yaw = 0; C.pitch = 0;
  C.props.forEach(p => { C.scene.remove(p.g); if (p.g.userData.arm) C.scene.remove(p.g.userData.arm); if (p.g.userData.line) C.scene.remove(p.g.userData.line); });
  if (C.stat) C.scene.remove(C.stat);
  const an = ex.anim || {};
  C.props = (an.props || []).map(p => { const g = makeProp(p, C.M); C.scene.add(g); if (g.userData.arm) C.scene.add(g.userData.arm); if (g.userData.line) C.scene.add(g.userData.line); return { p, g }; });
  C.stat = new THREE.Group();
  (an.st || []).forEach(b => { const o = new THREE.Mesh(new THREE.BoxGeometry(...b.s), C.M[b.c] || C.M.frame); o.position.set(...b.p); o.rotation.set(...b.r); o.castShadow = true; o.receiveShadow = true; C.stat.add(o); });
  C.scene.add(C.stat);
  // poses and their frames, plain and mirrored
  C.pose = [false, true].map(m => { const a = merged(an, 'a', m), b = merged(an, 'b', m); return { a, b, fa: framesOf(a.P, a.R, a.sp), fb: framesOf(b.P, b.R, b.sp) }; });
  const conc = an.ph && CONC.includes(an.ph[0]);
  C.tempo = an.hold ? [2.2, 0, 2.2, 0] : an.tempo || (conc ? [1.0, .4, 1.7, .4] : [1.7, .3, 1.0, .5]);
  C.ph = an.hold ? ['Hold', 'Hold'] : an.ph || ['Lower', 'Drive'];
  C.cam0 = Object.assign({ y: .65, p: .14, d: 4.3, t: [0, 1.0, 0] }, an.cam || {});
}
function timing(t) {
  const [d1, h1, d2, h2] = C.tempo, T = d1 + h1 + d2 + h2, n = Math.floor(t / T), k = t - n * T;
  let u, lab, secs;
  if (k < d1) { u = ease(k / d1); lab = C.ph[0]; secs = d1; }
  else if (k < d1 + h1) { u = 1; lab = 'Pause'; secs = h1; }
  else if (k < d1 + h1 + d2) { u = 1 - ease((k - d1 - h1) / d2); lab = C.ph[1]; secs = d2; }
  else { u = 0; lab = C.ex.anim && C.ex.anim.hold ? 'Hold' : 'Reset'; secs = h2; }
  return { u, n, lab, secs };
}
function frame(now) {
  if (!C.ex) return;
  const an = C.ex.anim || {}, t = C.frozen != null ? (an.walk ? C.frozen * 4 : 0) : (now - C.t0) / 1000;
  let u, n = 0, lab = '', secs = 0;
  if (C.frozen != null && !an.walk) u = C.frozen; else ({ u, n, lab, secs } = timing(t));
  const mirror = !!an.alt && (n % 2 === 1);
  const S = C.pose[mirror ? 1 : 0];
  const pose = solve(S, u, an.walk ? t : null, an);
  place(pose);
  // camera
  const c = C.cam0, yaw = c.y + C.yaw, pit = c.p + C.pitch, tg = V(...c.t), d = c.d * (C.cam.aspect < 1 ? 1 + (1 - C.cam.aspect) * .6 : 1);
  C.cam.position.set(tg.x + d * Math.cos(pit) * Math.cos(yaw), tg.y + d * Math.sin(pit), tg.z + d * Math.cos(pit) * Math.sin(yaw));
  C.cam.lookAt(tg);
  if (C.cap && !an.walk) { const txt = lab + (secs >= .5 ? ' <span>' + (Math.round(secs * 2) / 2) + ' s</span>' : ''); if (C.cap.dataset.t !== txt) { C.cap.innerHTML = txt; C.cap.dataset.t = txt; } }
  else if (C.cap && C.cap.dataset.t !== 'walk') { C.cap.innerHTML = 'Walk tall <span>short steps</span>'; C.cap.dataset.t = 'walk'; }
  C.r.render(C.scene, C.cam);
}
function solve(S, u, walkT, an) {
  const { a, b, fa, fb } = S;
  let P = lerpA(a.P, b.P, u), R = lerpR(a.R, b.R, u);
  const sp = lerpA(a.sp, b.sp, u), hd = lerpN(a.hd, b.hd, u);
  let feet = null;
  if (walkT != null) {
    // up and down the gym with short steps, turning at each end
    const L = 2.4, v = .8, tw = L / v, tt = 1.0, cyc = 2 * (tw + tt), tc = walkT % cyc;
    let z, yaw, moving = 1;
    if (tc < tw) { z = -L / 2 + v * tc; yaw = 0; }
    else if (tc < tw + tt) { z = L / 2; yaw = Math.PI * ease((tc - tw) / tt); moving = 0; }
    else if (tc < 2 * tw + tt) { z = L / 2 - v * (tc - tw - tt); yaw = Math.PI; }
    else { z = -L / 2; yaw = Math.PI + Math.PI * ease((tc - 2 * tw - tt) / tt); moving = 0; }
    const ph = walkT * Math.PI * 2 / .72, stride = moving ? .3 : .05;
    P = [0, .92 - .012 * Math.abs(Math.cos(ph)), z]; R = [0, yaw, 0];
    const Hm = new THREE.Matrix4().compose(V(0, 0, z), new THREE.Quaternion().setFromAxisAngle(UPV, yaw), V(1, 1, 1));
    const foot = (x, p) => V(x, .065 + Math.max(0, Math.cos(p)) * (moving ? .07 : .04), stride * Math.sin(p)).applyMatrix4(Hm);
    feet = { l: foot(.11, ph), r: foot(-.11, ph + Math.PI), hm: Hm };
  }
  const F = framesOf(P, R, sp);
  const pt = k => { const sa = a[k], sb = b[k]; if (sa[0] === sb[0]) return ptIn(F, [sa[0], lerpN(sa[1], sb[1], u), lerpN(sa[2], sb[2], u), lerpN(sa[3], sb[3], u)]); return ptIn(fa, sa).lerp(ptIn(fb, sb), u); };
  const dir = k => { const sa = a[k], sb = b[k]; if (!sa || !sb) return null; if (sa[0] === sb[0]) return dirIn(F, [sa[0], lerpN(sa[1], sb[1], u), lerpN(sa[2], sb[2], u), lerpN(sa[3], sb[3], u)]); return dirIn(fa, sa).lerp(dirIn(fb, sb), u).normalize(); };
  const out = { F, hd, arms: {}, legs: {} };
  ['l', 'r'].forEach(s => {
    const sg = s === 'l' ? 1 : -1;
    const sh = V(sg * .206, .452, 0).applyMatrix4(F.Ms), hip = V(sg * .092, -.06, 0).applyMatrix4(F.Mp);
    const hand = pt(s + 'h'), arm = ik(sh, hand, LEN.up, LEN.fo, dir(s + 'e'));
    let ank = feet ? feet[s] : pt(s + 'f');
    const arcK = an.arc && an.arc[s + 'f']; if (arcK) ank.y += Math.sin(Math.PI * u) * arcK;
    const kneePole = feet ? V(sg * .1, 0, 1).transformDirection(feet.hm) : dir(s + 'k');
    const leg = ik(hip, ank, LEN.th, LEN.sh, kneePole);
    let toe = feet ? V(sg * .1, 0, 1).transformDirection(feet.hm) : dir(s + 't');
    let up = dir(s + 'u');
    if (!up) up = leg.end.y < .13 ? UPV.clone() : leg.mid.clone().sub(leg.end).normalize();
    out.arms[s] = { sh, el: arm.mid, hand: arm.end, grip: dir(s + 'g') };
    out.legs[s] = { hip, kn: leg.mid, ank: leg.end, toe, up };
  });
  return out;
}
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), ONE = V(1, 1, 1);
function bone(mesh, from, to) { _q.setFromUnitVectors(DOWN, to.clone().sub(from).normalize()); mesh.matrix.compose(from, _q, ONE); mesh.matrixWorldNeedsUpdate = true; }
function place(o) {
  const B = C.body, F = o.F;
  B.shorts.matrix.copy(F.Mp); B.torso.matrix.copy(F.Ms); B.collar.matrix.copy(F.Ms);
  B.neck.matrix.copy(F.Ms).multiply(_m.makeTranslation(0, .5, .008));
  const Mh = F.Ms.clone().multiply(_m.makeTranslation(0, .665, .018)).multiply(new THREE.Matrix4().makeRotationX(o.hd));
  ['head', 'hair', 'nose', 'lear', 'rear'].forEach(k => B[k].matrix.copy(Mh));
  ['l', 'r'].forEach(s => {
    const A = o.arms[s], L = o.legs[s];
    bone(B[s + 'ua'], A.sh, A.el); bone(B[s + 'fa'], A.el, A.hand); bone(B[s + 'hd'], A.hand, A.hand.clone().add(A.hand.clone().sub(A.el)));
    bone(B[s + 'sl'], L.hip, L.kn); bone(B[s + 'th'], L.hip, L.kn); bone(B[s + 'sh'], L.kn, L.ank);
    const up = L.up.clone().normalize(), toe = L.toe.clone().sub(up.clone().multiplyScalar(L.toe.dot(up)));
    if (toe.lengthSq() < 1e-4) toe.copy(V(0, 0, 1).sub(up.clone().multiplyScalar(up.z)));
    toe.normalize();
    const x = new THREE.Vector3().crossVectors(up, toe);
    B[s + 'bt'].matrix.makeBasis(x, up, toe).setPosition(L.ank);
  });
  Object.values(B).forEach(m => { m.matrixWorldNeedsUpdate = true; });
  C.props.forEach(pr => placeProp(pr, o));
}
function handOf(o, h) { return h === 'l' ? o.arms.l.hand : h === 'r' ? o.arms.r.hand : o.arms.l.hand.clone().add(o.arms.r.hand).multiplyScalar(.5); }
function foreDir(o, h) { const f = s => o.arms[s].hand.clone().sub(o.arms[s].el).normalize(); return h === 'l' || h === 'r' ? f(h) : f('l').add(f('r')).normalize(); }
function placeProp(pr, o) {
  const p = pr.p, g = pr.g, F = o.F, side = V(1, 0, 0).transformDirection(F.Ms);
  let pos = null, axis = null;
  if (p.t === 'db' || p.t === 'kb' || p.t === 'dh') {
    const h = p.h || 'mid';
    pos = p.at ? ptIn(F, p.at) : handOf(o, h);
    if (p.shift) pos.add(foreDir(o, h).multiplyScalar(p.shift));
    if (p.t === 'kb') axis = side.clone().setY(0).normalize();
    else if (p.axis) axis = dirIn(F, p.axis);
    else if (p.grip === 'ham') axis = new THREE.Vector3().crossVectors(side, foreDir(o, h)).normalize();
    else if (p.grip === 'along') axis = foreDir(o, h);
    else axis = (h === 'r' ? o.arms.r.grip : o.arms.l.grip) || side;
  }
  if (p.t === 'bar' || p.t === 'cbar' || p.t === 'rope' || p.t === 'vbar' || p.t === 'trap' || p.t === 'wheel') {
    pos = p.at ? ptIn(F, p.at) : handOf(o, 'mid');
    const span = o.arms.l.hand.clone().sub(o.arms.r.hand);
    axis = p.axis ? dirIn(F, p.axis) : span.length() > .12 ? span.normalize() : side;
    if (p.t === 'trap' || p.t === 'wheel') axis.setY(0).normalize();
    if (p.t === 'wheel') pos.y = .12;
    if (p.t === 'rope') { const r = g.getObjectByName('rope'); if (r) r.scale.y = Math.max(.3, o.arms.l.hand.distanceTo(o.arms.r.hand) / .3); }
  }
  if (pos) {
    _q.setFromUnitVectors(V(1, 0, 0), axis);
    if (p.t === 'kb') _q.setFromAxisAngle(UPV, Math.atan2(-axis.z, axis.x));
    g.matrix.compose(pos, _q, ONE); g.matrixWorldNeedsUpdate = true;
  }
  if (p.t === 'lever') {
    const hand = handOf(o, p.h), piv = V(p.pivot[1], p.pivot[2], p.pivot[3]);
    g.matrix.compose(hand, new THREE.Quaternion(), ONE); g.matrixWorldNeedsUpdate = true;
    const arm = g.userData.arm, d = hand.distanceTo(piv); _q.setFromUnitVectors(V(0, 0, 1), hand.clone().sub(piv).normalize());
    arm.matrix.compose(piv.clone().add(hand).multiplyScalar(.5), _q, V(1, 1, d)); arm.matrixWorldNeedsUpdate = true;
  }
  if (p.t === 'cable') {
    const from = V(p.from[1], p.from[2], p.from[3]);
    const to = p.to === 'rf' ? o.legs.r.ank.clone() : p.to === 'lf' ? o.legs.l.ank.clone() : handOf(o, p.to === 'mid' ? 'mid' : p.to[0]);
    const line = g.userData.line, d = Math.max(.01, from.distanceTo(to));
    _q.setFromUnitVectors(UPV, to.clone().sub(from).normalize());
    line.matrix.compose(from.clone().add(to).multiplyScalar(.5), _q, V(1, d, 1)); line.matrixWorldNeedsUpdate = true;
  }
  if (p.t === 'follow') {
    let m;
    if (p.anchor === 'pelvis' || p.anchor === 'chest') m = (p.anchor === 'pelvis' ? F.Mp : F.Ms).clone().multiply(new THREE.Matrix4().makeTranslation(...p.off));
    else {
      const a = p.anchor === 'feet' ? o.legs.l.ank.clone().add(o.legs.r.ank).multiplyScalar(.5) : o.legs.l.kn.clone().add(o.legs.r.kn).multiplyScalar(.5);
      m = new THREE.Matrix4().makeTranslation(a.x + p.off[0], a.y + p.off[1], a.z + p.off[2]);
    }
    if (p.rot) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)));
    g.matrix.copy(m); g.matrixWorldNeedsUpdate = true;
  }
}
function unmount() {
  if (!C.r) return;
  cancelAnimationFrame(C.raf); if (C.ro) C.ro.disconnect();
  C.r.domElement.remove(); C.r.dispose();
  C.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  Object.assign(C, { r: null, scene: null, ex: null, props: [], ok: false });
}
function freeze(u) { C.frozen = u; }
window.Coach = { mount, set, unmount, freeze, get ok() { return !!C.r; } };
window.dispatchEvent(new Event('coach-ready'));

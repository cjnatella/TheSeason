/* The Season: the 3D club ground and the cinematic sequences.
   A Dean Court-style stadium with the training ground, canteen and medical room next door.
   Exposes window.Scene3D. If WebGL is not available the app falls back to its flat screens. */
import * as THREE from 'three';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';

const PW = 68, PL = 105;                 // pitch, metres
const HOME_POS = new THREE.Vector3(30, 262, 196), HOME_TGT = new THREE.Vector3(-8, 0, -58);
const rand = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.max(0, Math.min(1, t));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const wait = ms => new Promise(r => setTimeout(r, ms));

const S = {
  ok: false, renderer: null, scene: null, camera: null, composer: null, bloom: null, holder: null, labelBox: null,
  club: { c1: '#DA291C', c2: '#000000', code: 'BOU', short: 'Bournemouth' }, opp: null,
  hot: {}, anchors: {}, labels: [], onTap: null, mats: {}, flood: 0, floodTarget: 0, night: 0,
  floodMats: [], windowMats: [], lampMats: [], floodLights: [], crowd: null, crowdData: [], cheer: 0, cheerSide: 0,
  players: null, heads: null, ball: null, sim: null, fx: [], flags: [], clouds: [], screen: null, screenCtx: null,
  orbit: { az: 0, el: 0, vaz: 0 }, camPos: HOME_POS.clone(), camTgt: HOME_TGT.clone(), cine: null, skip: false,
  last: 0, frame: 0, visible: true, idleMatchday: false, audio: null, muted: false, sun: null, hemi: null, sky: null
};

/* ---------- materials and textures ---------- */
function mat(key, color, o) {
  if (S.mats[key]) return S.mats[key];
  return (S.mats[key] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .85, metalness: .05 }, o || {})));
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function pitchTexture() {
  return canvasTex(1024, 1580, (g, w, h) => {
    const sx = w / (PW + 8), sz = h / (PL + 8), ox = 4 * sx, oz = 4 * sz;
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#3E8E3A' : '#47A043'; g.fillRect(0, i * h / 18, w, h / 18 + 1); }
    // grain
    for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.03)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 0.16 * sx;
    const X = v => ox + v * sx, Z = v => oz + v * sz;
    g.strokeRect(X(0), Z(0), PW * sx, PL * sz);
    g.beginPath(); g.moveTo(X(0), Z(PL / 2)); g.lineTo(X(PW), Z(PL / 2)); g.stroke();
    g.beginPath(); g.ellipse(X(PW / 2), Z(PL / 2), 9.15 * sx, 9.15 * sz, 0, 0, Math.PI * 2); g.stroke();
    [0, PL].forEach(end => {
      const d = end ? -1 : 1;
      g.strokeRect(X(PW / 2 - 20.16), end ? Z(PL - 16.5) : Z(0), 40.32 * sx, 16.5 * sz);
      g.strokeRect(X(PW / 2 - 9.16), end ? Z(PL - 5.5) : Z(0), 18.32 * sx, 5.5 * sz);
      g.beginPath(); g.ellipse(X(PW / 2), Z(end ? PL - 11 : 11), 9.15 * sx, 9.15 * sz, 0, d > 0 ? .29 * Math.PI : 1.29 * Math.PI, d > 0 ? .71 * Math.PI : 1.71 * Math.PI); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(X(PW / 2), Z(end ? PL - 11 : 11), .25 * sx, 0, 7); g.fill();
    });
    g.beginPath(); g.arc(X(PW / 2), Z(PL / 2), .3 * sx, 0, 7); g.fill();
  });
}
function trainingTexture() {
  return canvasTex(512, 340, (g, w, h) => {
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#4C9A45' : '#55A84D'; g.fillRect(i * w / 10, 0, w / 10 + 1, h); }
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
    g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2, h - 14); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 40, 0, 7); g.stroke();
    g.strokeRect(14, h / 2 - 60, 60, 120); g.strokeRect(w - 74, h / 2 - 60, 60, 120);
  });
}
function roofTexture() {
  const t = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, y, w, 2); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); return t;
}
function softDot(color) {
  return canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, color); r.addColorStop(.35, color); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
}

/* ---------- sky and light ---------- */
function makeSky() {
  const geo = new THREE.SphereGeometry(1400, 32, 16);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color('#5A8FCB') }, mid: { value: new THREE.Color('#A9C8E6') }, bot: { value: new THREE.Color('#DCE6EE') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : bot; c = mix(bot, c, smoothstep(-0.02, 0.08, h)); gl_FragColor = vec4(c, 1.0); }' });
  S.sky = new THREE.Mesh(geo, m); S.scene.add(S.sky);
  const pts = [];
  for (let i = 0; i < 700; i++) { const y = .12 + Math.random() * .88, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - y * y); pts.push(Math.cos(a) * r * 1300, y * 1300, Math.sin(a) * r * 1300); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  S.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#DCE6FF', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  S.scene.add(S.stars);
}
function sunState(d) {
  const start = new Date(d.getFullYear(), 0, 0), day = Math.floor((d - start) / 864e5);
  const daylen = 12.2 + 4.4 * Math.cos(2 * Math.PI * (day - 172) / 365);
  const noon = 12.1 + (d.getTimezoneOffset() === -60 ? 1 : 0);
  const h = d.getHours() + d.getMinutes() / 60, rise = noon - daylen / 2, set = noon + daylen / 2;
  const peak = 38.5 + 23.5 * Math.cos(2 * Math.PI * (day - 172) / 365);
  let elev;
  if (h < rise - 1.2 || h > set + 1.2) elev = -20;
  else elev = Math.sin(Math.PI * clamp01((h - (rise - .4)) / (daylen + .8))) * peak - 4;
  return { elev, morning: h < noon };
}
// palette for a given sun elevation (degrees); night 1 = fully dark
function applyLight(elev, forceNight) {
  const e = forceNight != null ? forceNight : elev;
  const night = clamp01((4 - e) / 10), dusk = clamp01(1 - Math.abs(e - 2) / 10);
  S.night = night;
  const top = new THREE.Color('#4E86C6').lerp(new THREE.Color('#2A3F6B'), dusk * .6).lerp(new THREE.Color('#0F2147'), night);
  const mid = new THREE.Color('#A6C6E6').lerp(new THREE.Color('#F2A46A'), dusk * .85).lerp(new THREE.Color('#1F3A6B'), night);
  const bot = new THREE.Color('#D9E4EC').lerp(new THREE.Color('#F7C08A'), dusk * .7).lerp(new THREE.Color('#2E4B7C'), night);
  S.sky.material.uniforms.top.value.copy(top); S.sky.material.uniforms.mid.value.copy(mid); S.sky.material.uniforms.bot.value.copy(bot);
  S.scene.fog.color.copy(bot);
  const az = THREE.MathUtils.degToRad(210), el = THREE.MathUtils.degToRad(Math.max(6, e + 8));
  S.sun.position.set(Math.cos(el) * Math.cos(az) * 300, Math.sin(el) * 300, Math.cos(el) * Math.sin(az) * -300);
  S.sun.color.set('#FFF3DF').lerp(new THREE.Color('#FFB070'), dusk).lerp(new THREE.Color('#B4C6EE'), night);
  S.sun.intensity = lerp(2.6, 1.35, night);
  S.hemi.intensity = lerp(1.15, 1.7, night);
  S.hemi.color.set('#DDEBFF').lerp(new THREE.Color('#8197CF'), night);
  S.hemi.groundColor.set('#4A5A3A').lerp(new THREE.Color('#33405E'), night);
  S.renderer.toneMappingExposure = lerp(1, 1.3, night);
  if (S.stars) S.stars.material.opacity = night * .9;
  S.windowMats.forEach(m => { m.emissiveIntensity = lerp(.15, 1.6, night); });
  S.lampMats.forEach(m => { m.emissiveIntensity = night > .4 ? 3 : 0; });
  if (S.bloom) S.bloom.threshold = lerp(.92, .55, night);
}

/* ---------- building the ground ---------- */
function box(w, h, d, m, x, y, z, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; return mesh;
}
// A stand built outward along local +x from the touchline, length along local z
function stand(o) {
  const g = new THREE.Group();
  const seatA = mat('seatA', S.club.c1), seatB = mat('seatB', new THREE.Color(S.club.c1).multiplyScalar(.82)), riser = mat('riser', '#7E8790'), conc = mat('conc', '#B9BEC3'), clad = mat('clad', '#D8DCDF'), roofM = mat('roof', '#C3C9CF', { roughness: .45, metalness: .35, map: roofTexture() });
  let topH = 0;
  for (let i = 0; i < o.rows; i++) {
    const h = 1.2 + (i + 1) * o.rowH; topH = h;
    const m = [conc, riser, i % 2 ? seatB : seatA, conc, conc, conc];
    const b = new THREE.Mesh(new THREE.BoxGeometry(o.rowD, h, o.len), m);
    b.position.set(i * o.rowD + o.rowD / 2, h / 2, 0); b.castShadow = true; b.receiveShadow = true; g.add(b);
    S.crowdRows.push({ g, x: i * o.rowD + o.rowD * .55, y: h, len: o.len, away: o.away });
  }
  const depth = o.rows * o.rowD;
  g.add(box(1.2, topH + 5.5, o.len, clad, depth + .6, (topH + 5.5) / 2, 0));
  const roof = box(depth * .72 + 2, .7, o.len + 2, roofM, depth - depth * .36 + .4, topH + 6.2, 0);
  roof.rotation.z = THREE.MathUtils.degToRad(-3.5); g.add(roof);
  const front = depth * .28 - .6;
  const fascia = box(1, 1.8, o.len + 2, mat('fascia', '#2A2F36'), front, topH + 6.1, 0); g.add(fascia);
  const fl = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#FFF6DA', emissiveIntensity: 0 });
  S.floodMats.push(fl);
  const n = Math.floor(o.len / 7);
  for (let i = 0; i < n; i++) g.add(box(2.2, .5, 1.2, fl, front - .2, topH + 5.05, -o.len / 2 + (i + .5) * o.len / n, false));
  for (let i = 0; i < 5; i++) g.add(box(.5, topH + 5.5, .5, mat('post', '#4B525A'), depth + 1.6, (topH + 5.5) / 2, -o.len / 2 + i * o.len / 4));
  if (o.exec) {
    const glass = new THREE.MeshStandardMaterial({ color: '#2B3A48', emissive: '#FFC983', emissiveIntensity: .2, roughness: .2, metalness: .4 });
    S.windowMats.push(glass);
    g.add(box(3, 3.2, o.len - 16, glass, depth - 1.6, topH + 2.6, 0));
  }
  g.userData.topH = topH; g.userData.depth = depth;
  return g;
}
function buildStadium() {
  const st = new THREE.Group(); S.scene.add(st);
  S.crowdRows = [];
  // pitch
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(PW + 12, PL + 12), mat('surround', '#3B8A38'));
  grass.rotation.x = -Math.PI / 2; grass.position.y = .03; grass.receiveShadow = true; st.add(grass);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(PW + 8, PL + 8), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: .95 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.y = .06; pitch.receiveShadow = true; st.add(pitch);
  // goals
  [-1, 1].forEach(s => {
    const gm = mat('goal', '#ffffff', { emissive: '#ffffff', emissiveIntensity: .25 });
    const z = s * PL / 2;
    st.add(box(.25, 2.44, .25, gm, -3.66, 1.22, z), box(.25, 2.44, .25, gm, 3.66, 1.22, z), box(7.6, .25, .25, gm, 0, 2.44, z));
    const net = new THREE.Mesh(new THREE.BoxGeometry(7.3, 2.4, 2), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: .35 }));
    net.position.set(0, 1.2, z + s * 1); st.add(net);
  });
  // ad boards
  const adA = new THREE.MeshStandardMaterial({ color: S.club.c1, emissive: S.club.c1, emissiveIntensity: .35 }); S.mats.adA = adA;
  const adB = new THREE.MeshStandardMaterial({ color: '#1C2833', emissive: '#22445F', emissiveIntensity: .4 });
  for (let i = 0; i < 12; i++) { st.add(box(.3, 1, PL / 12 - .4, i % 2 ? adA : adB, -PW / 2 - 3, .5, -PL / 2 + (i + .5) * PL / 12, false)); st.add(box(.3, 1, PL / 12 - .4, i % 2 ? adB : adA, PW / 2 + 3, .5, -PL / 2 + (i + .5) * PL / 12, false)); }
  for (let i = 0; i < 6; i++) { st.add(box(PW / 6 - .4, 1, .3, i % 2 ? adA : adB, -PW / 2 + (i + .5) * PW / 6, .5, -PL / 2 - 3.2, false)); st.add(box(PW / 6 - .4, 1, .3, i % 2 ? adB : adA, -PW / 2 + (i + .5) * PW / 6, .5, PL / 2 + 3.2, false)); }
  // dugouts
  [-12, 12].forEach(z => st.add(box(3, 2, 8, mat('dug', '#5C6874', { roughness: .3, metalness: .5 }), -PW / 2 - 5.5, 1, z)));
  // stands: main (west), east, north, south
  const main = stand({ len: 116, rows: 13, rowD: 1.25, rowH: .78, exec: true }); main.rotation.y = Math.PI; main.position.set(-PW / 2 - 8, 0, 0); st.add(main);
  const east = stand({ len: 116, rows: 12, rowD: 1.2, rowH: .74 }); east.position.set(PW / 2 + 7, 0, 0); st.add(east);
  const north = stand({ len: 80, rows: 11, rowD: 1.2, rowH: .74, away: true }); north.rotation.y = Math.PI / 2; north.position.set(0, 0, -PL / 2 - 7); st.add(north);
  const south = stand({ len: 80, rows: 12, rowD: 1.2, rowH: .76 }); south.rotation.y = -Math.PI / 2; south.position.set(0, 0, PL / 2 + 7); st.add(south);
  // corner infills (one corner left open for the screen, as at Dean Court)
  const cm = mat('cornerSeat', new THREE.Color(S.club.c1).multiplyScalar(.75));
  [[-1, -1], [1, -1], [-1, 1]].forEach(([sx, sz]) => { const c = box(14, 8, 14, cm, sx * (PW / 2 + 15), 4, sz * (PL / 2 + 15)); c.rotation.y = Math.PI / 4; st.add(c); const r = box(18, .7, 18, mat('roof'), sx * (PW / 2 + 16), 14, sz * (PL / 2 + 16)); r.rotation.y = Math.PI / 4; st.add(r); });
  // big screen in the open south-east corner
  S.screenTex = canvasTex(512, 224, () => {}); S.screenCtx = S.screenTex.image.getContext('2d');
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.1), new THREE.MeshBasicMaterial({ map: S.screenTex, toneMapped: false }));
  scr.position.set(PW / 2 + 15, 13, PL / 2 + 15); scr.rotation.y = -Math.PI * .75; st.add(scr);
  st.add(box(15, 7, .6, mat('screenFrame', '#1B1F24'), PW / 2 + 15.25, 13, PL / 2 + 15.25)); st.children[st.children.length - 1].rotation.y = -Math.PI * .75;
  st.add(box(.8, 10, .8, mat('post'), PW / 2 + 16, 5, PL / 2 + 16));
  setScreen(['THE SEASON', '']);
  // boardroom: a lit glass box on top of the main stand
  const bm = new THREE.MeshStandardMaterial({ color: '#33414E', emissive: '#FFD27A', emissiveIntensity: .6, roughness: .15, metalness: .5 });
  S.windowMats.push(bm); S.mats.board = bm;
  const board = box(6, 4.2, 22, bm, -PW / 2 - 8 - main.userData.depth + 2.6, main.userData.topH + 8.6, 0); st.add(board);
  st.add(box(7, .5, 23, mat('trim', '#C9A44C', { metalness: .7, roughness: .3 }), board.position.x, board.position.y + 2.35, 0));
  S.hot.boardroom = [board]; S.anchors.boardroom = new THREE.Vector3(board.position.x, board.position.y + 4, 0);
  S.hot.stadium = [pitch, grass, east.children[3], south.children[3], north.children[3]];
  S.anchors.stadium = new THREE.Vector3(10, 4, 6);
  // floodlight points (only switched on when the floods are)
  [[-25, -40], [25, -40], [-25, 40], [25, 40]].forEach(([x, z]) => { const l = new THREE.PointLight('#FFF4DC', 0, 140, 1.4); l.position.set(x, 32, z); st.add(l); S.floodLights.push(l); });
  return st;
}
function setScreen(lines, accent) {
  const g = S.screenCtx; if (!g) return;
  g.fillStyle = '#050A10'; g.fillRect(0, 0, 512, 224);
  g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < 224; y += 4) g.fillRect(0, y, 512, 1);
  g.fillStyle = accent || '#FFB547'; g.textAlign = 'center';
  g.font = '800 64px Shoulders, "Arial Narrow", sans-serif'; g.fillText(lines[0] || '', 256, 104);
  g.fillStyle = '#EEF0EA'; g.font = '700 38px Shoulders, "Arial Narrow", sans-serif'; g.fillText(lines[1] || '', 256, 170);
  S.screenTex.needsUpdate = true;
}
function buildCampus() {
  // ground, roads, car park
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), mat('park', '#4E7A3E'));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.scene.add(ground);
  const road = mat('road', '#3D4247'), path = mat('path', '#B4AFA2');
  S.scene.add(box(900, .1, 12, road, 0, .05, 118, false), box(12, .1, 900, road, -122, .05, 0, false), box(260, .1, 10, road, 0, .05, -92, false));
  S.scene.add(box(PW + 46, .04, PL + 54, path, 0, 0, 0, false));
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(44, 76), new THREE.MeshStandardMaterial({ map: canvasTex(128, 380, (g, w, h) => { g.fillStyle = '#4A4F55'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; for (let y = 6; y < h; y += 14) { g.beginPath(); g.moveTo(4, y); g.lineTo(52, y); g.moveTo(76, y); g.lineTo(124, y); g.stroke(); } }) }));
  lot.rotation.x = -Math.PI / 2; lot.position.set(-92, .07, -27); lot.receiveShadow = true; S.scene.add(lot);
  const carGeo = new THREE.BoxGeometry(4.2, 1.5, 2), cars = new THREE.InstancedMesh(carGeo, new THREE.MeshStandardMaterial({ roughness: .4, metalness: .4 }), 60);
  const cc = ['#C9CED3', '#1D2733', '#8A1C1C', '#E8E8E8', '#2E4C7A', '#575F66'], m4 = new THREE.Matrix4(); let ci = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 15; j++) { if (Math.random() < .3) continue; m4.makeTranslation(-92 + (i ? 11 : -11), .8, -62 + j * 4.8); cars.setMatrixAt(ci, m4); cars.setColorAt(ci, new THREE.Color(cc[ci % cc.length])); ci++; }
  cars.count = ci; cars.castShadow = true; S.scene.add(cars);
  // training ground: two pitches behind the north stand
  const tt = trainingTexture();
  [-36, 36].forEach(x => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(62, 42), new THREE.MeshStandardMaterial({ map: tt, roughness: .95 }));
    p.rotation.x = -Math.PI / 2; p.position.set(x, .06, -168); p.receiveShadow = true; S.scene.add(p);
    (S.hot.training = S.hot.training || []).push(p);
    const gm = mat('goal');
    [-1, 1].forEach(s => S.scene.add(box(.2, 2, 5, gm, x + s * 29, 1, -168)));
  });
  S.anchors.training = new THREE.Vector3(36, 3, -172);
  const fence = mat('fence', '#2F4A36', { transparent: true, opacity: .7 });
  S.scene.add(box(150, 2.4, .2, fence, 0, 1.2, -140, false), box(150, 2.4, .2, fence, 0, 1.2, -196, false), box(.2, 2.4, 56, fence, -75, 1.2, -168, false), box(.2, 2.4, 56, fence, 75, 1.2, -168, false));
  const cones = new THREE.InstancedMesh(new THREE.ConeGeometry(.35, .8, 8), mat('cone', '#FF7A1A'), 40);
  for (let i = 0; i < 40; i++) { m4.makeTranslation(-56 + (i % 10) * 2.4 + (i > 19 ? 70 : 0), .4, -176 + Math.floor((i % 20) / 10) * 14); cones.setMatrixAt(i, m4); }
  S.scene.add(cones);
  const dummies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.35, 1.3, 2, 8), mat('dummy', '#F2D33B'), 8);
  for (let i = 0; i < 8; i++) { m4.makeTranslation(18 + (i % 4) * 3, 1, -160 + Math.floor(i / 4) * 3); dummies.setMatrixAt(i, m4); }
  dummies.castShadow = true; S.scene.add(dummies);
  // training centre with the canteen (east wing) and the medical room (west wing)
  const white = mat('white', '#E9ECEE'), dark = mat('darkclad', '#2C333A'), glassC = new THREE.MeshStandardMaterial({ color: '#2B3A48', emissive: '#FFC98A', emissiveIntensity: .3, roughness: .1, metalness: .5 });
  S.windowMats.push(glassC);
  S.scene.add(box(30, 8, 16, dark, 0, 4, -118));
  S.scene.add(box(28, .6, 17, mat('roof'), 0, 8.3, -118));
  const canteen = box(24, 6, 15, glassC, 27, 3, -118); S.scene.add(canteen);
  S.scene.add(box(26, .6, 17, white, 27, 6.3, -118));
  [-4, 0, 4].forEach(dx => S.scene.add(box(2, 2.2, 2, mat('table', '#9C6B3E'), 27 + dx * 2, 1.1, -108)));
  const medicalGlass = new THREE.MeshStandardMaterial({ color: '#CFE3EA', emissive: '#BFF0FF', emissiveIntensity: .15, roughness: .2, metalness: .3 });
  S.windowMats.push(medicalGlass);
  const medical = box(24, 6, 15, white, -27, 3, -118); S.scene.add(medical);
  S.scene.add(box(20, 3, .3, medicalGlass, -27, 3.4, -110.4));
  const cross = mat('cross', '#2BB673', { emissive: '#2BB673', emissiveIntensity: .8 });
  S.scene.add(box(1.4, 4.4, .3, cross, -17, 4, -110.3, false), box(4.4, 1.4, .3, cross, -17, 4, -110.3, false));
  S.hot.canteen = [canteen]; S.anchors.canteen = new THREE.Vector3(30, 8, -112);
  S.hot.medical = [medical]; S.anchors.medical = new THREE.Vector3(-30, 8, -112);
  // club offices and trophy room, with flags
  const off = box(16, 10, 28, mat('offices', '#F1F1EE'), -94, 5, 40); S.scene.add(off);
  const offGlass = new THREE.MeshStandardMaterial({ color: '#2B3A48', emissive: '#FFD9A0', emissiveIntensity: .3, roughness: .1, metalness: .5 }); S.windowMats.push(offGlass);
  S.scene.add(box(.3, 2.2, 24, offGlass, -85.8, 6.5, 40, false), box(.3, 2.2, 24, offGlass, -85.8, 2.6, 40, false));
  S.scene.add(box(17, .6, 29, mat('accent', S.club.c1), -94, 10.3, 40));
  S.hot.club = [off]; S.anchors.club = new THREE.Vector3(-94, 11, 40);
  [0, 1, 2].forEach(i => {
    S.scene.add(box(.3, 14, .3, mat('pole', '#CCCCCC', { metalness: .8, roughness: .3 }), -80, 7, 28 + i * 6));
    const fg = new THREE.PlaneGeometry(4.5, 3, 12, 6);
    const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: i === 1 ? S.club.c2 : S.club.c1, side: THREE.DoubleSide, roughness: .9 }));
    flag.position.set(-80, 12.4, 28 + i * 6 + 2.3); flag.rotation.y = -Math.PI / 2; flag.castShadow = true; S.scene.add(flag);
    S.flags.push({ mesh: flag, base: fg.attributes.position.array.slice(), i });
  });
  // street lamps along the roads
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#FFD9A0', emissiveIntensity: 0 }); S.lampMats.push(lampMat);
  for (let i = -6; i <= 6; i++) { S.scene.add(box(.3, 7, .3, mat('pole'), i * 32, 3.5, 112, false), box(1.2, .4, 1.2, lampMat, i * 32, 7, 112, false)); }
  // trees: a park around the ground
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .7, 5, 6), mat('trunk', '#5B4433'), 260);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(4.5, 0), new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), 260);
  const greens = ['#3F6B34', '#4C7A3A', '#355E2E', '#58864A'];
  const clear = [[-140, 120, -100, 110], [-80, 100, -210, -86], [-115, -66, -70, 70], [-15, 15, 100, 130]];
  let ti = 0;
  for (let tries = 0; ti < 260 && tries < 3000; tries++) {
    const x = rand(-330, 330), z = rand(-330, 260);
    if (Math.abs(x) < 70 && Math.abs(z) < 92) continue;
    if (clear.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
    if (Math.abs(z - 118) < 9 || Math.abs(x + 122) < 9) continue;
    const s = rand(.8, 1.5);
    m4.compose(new THREE.Vector3(x, 2.5 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); trunks.setMatrixAt(ti, m4);
    m4.compose(new THREE.Vector3(x, 7 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(0, 3), 0)), new THREE.Vector3(s, s * rand(1, 1.4), s)); crowns.setMatrixAt(ti, m4);
    crowns.setColorAt(ti, new THREE.Color(greens[ti % 4])); ti++;
  }
  trunks.count = crowns.count = ti; trunks.castShadow = crowns.castShadow = true; S.scene.add(trunks, crowns);
  // distant hills
  for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(rand(140, 240), 12, 6), mat('hill', '#55794A', { flatShading: true })); h.scale.y = .22; const a = i / 9 * Math.PI * 2; h.position.set(Math.cos(a) * 820, -10, Math.sin(a) * 820); S.scene.add(h); }
}

/* ---------- crowd, players and the ball ---------- */
function buildCrowd() {
  const geo = new THREE.CylinderGeometry(.24, .3, 1, 5); geo.translate(0, .5, 0);
  const max = 5200;
  S.crowd = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .9 }), max);
  S.crowd.frustumCulled = false;
  const v = new THREE.Vector3();
  S.crowdData = [];
  S.crowdRows.forEach(r => {
    for (let z = -r.len / 2 + 1; z < r.len / 2 - 1; z += .8) {
      if (S.crowdData.length >= max) return;
      v.set(r.x, r.y, z); r.g.updateMatrixWorld(true); v.applyMatrix4(r.g.matrixWorld);
      const away = r.away && z > 12;
      S.crowdData.push({ x: v.x, y: v.y, z: v.z, ph: Math.random() * 6.3, away, seat: Math.random() });
    }
  });
  S.crowd.count = 0; S.scene.add(S.crowd);
  recolourCrowd();
}
function recolourCrowd() {
  if (!S.crowd) return;
  const c1 = new THREE.Color(S.club.c1), c2 = new THREE.Color(S.club.c2), dark = new THREE.Color('#2A2F36'), o1 = new THREE.Color(S.opp ? S.opp.c1 : '#7D8B96');
  S.crowdData.forEach((d, i) => { const r = d.seat; S.crowd.setColorAt(i, d.away ? (r < .7 ? o1 : dark) : r < .62 ? c1 : r < .78 ? c2 : r < .9 ? dark : new THREE.Color('#D9D2C3')); });
  if (S.crowd.instanceColor) S.crowd.instanceColor.needsUpdate = true;
}
function setCrowd(density) {
  if (!S.crowd) return;
  const m = new THREE.Matrix4(); let n = 0;
  S.crowdData.forEach((d, i) => { d.on = d.seat < density || d.away && d.seat < density * .9; });
  S.crowdData.forEach((d, i) => { if (!d.on) return; m.makeTranslation(d.x, d.y, d.z); S.crowd.setMatrixAt(n, m); if (S.crowd.instanceColor) S.crowd.setColorAt(n, colourFor(d)); d.n = n; n++; });
  S.crowd.count = n; S.crowd.instanceMatrix.needsUpdate = true; if (S.crowd.instanceColor) S.crowd.instanceColor.needsUpdate = true;
}
function colourFor(d) {
  const r = d.seat; const c1 = S.club.c1, c2 = S.club.c2;
  if (d.away) return new THREE.Color(r < .7 ? (S.opp ? S.opp.c1 : '#7D8B96') : '#2A2F36');
  return new THREE.Color(r < .62 ? c1 : r < .78 ? c2 : r < .9 ? '#2A2F36' : '#D9D2C3');
}
function animateCrowd(t) {
  if (!S.crowd || !S.crowd.count) return;
  if (S.cheer < .01 && !S.cine) return;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const cheer = S.cheer;
  S.crowdData.forEach(d => {
    if (!d.on) return;
    const mine = S.cheerSide === 0 || (S.cheerSide === 1 ? !d.away : d.away);
    const amp = (mine ? cheer : cheer * .1) * (.6 + d.seat * .6);
    const y = d.y + Math.max(0, Math.sin(t * 9 + d.ph)) * amp * .9 + Math.sin(t * 2 + d.ph) * .04;
    p.set(d.x, y, d.z); sc.set(1, 1 + amp * .15, 1); m.compose(p, q, sc); S.crowd.setMatrixAt(d.n, m);
  });
  S.crowd.instanceMatrix.needsUpdate = true;
}
/* ---------- players: jointed footballers built from instanced parts, posed every frame ---------- */
const PK = 1.7;   // drawn a little larger than life so they read from the TV gantry
const SKIN = ['#F3CDAE', '#E6B48F', '#CD9874', '#AC7552', '#82553A', '#5E3C28'];
const HAIR = ['#17110D', '#2A1C13', '#3F2A1C', '#62432A', '#9C7448', '#C9A46A', '#101010'];
const BOOTS = ['#111214', '#111214', '#F2F2F2', '#E8442E', '#1F6FEB', '#F5D90A', '#111214'];
const hang = (g, len) => { g.translate(0, -len / 2, 0); return g; };
const capsule = (r, len) => hang(new THREE.CapsuleGeometry(r, len, 4, 12), len + 2 * r);
const latheShape = (pts, depth, seg = 20) => { const g = new THREE.LatheGeometry(pts.map(([y, r]) => new THREE.Vector2(r, y)), seg); g.scale(1, 1, depth); g.computeVertexNormals(); return g; };
function buildPlayers() {
  const kitM = new THREE.MeshStandardMaterial({ roughness: .62 });
  const skinM = new THREE.MeshStandardMaterial({ roughness: .58 });
  const hairM = new THREE.MeshStandardMaterial({ roughness: .9 });
  const bootM = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .1 });
  const g = (fn) => fn();
  const defs = {
    torso: [latheShape([[0, .146], [.1, .152], [.22, .166], [.34, .184], [.42, .198], [.47, .2], [.505, .182], [.53, .13], [.548, .07], [.56, .052]], .64), kitM, 1, true],
    shorts: [latheShape([[.075, .15], [0, .158], [-.09, .166], [-.16, .17]], .72), kitM, 1, true],
    shortLeg: [hang(new THREE.CylinderGeometry(.092, .088, .17, 14), .17), kitM, 2, true],
    thigh: [capsule(.066, .3), skinM, 2, true],
    shin: [capsule(.053, .3), kitM, 2, true],
    boot: [g(() => { const b = new THREE.BoxGeometry(.098, .072, .27, 1, 1, 2); b.translate(0, -.03, .048); return b; }), bootM, 2, true],
    arm: [capsule(.054, .19), kitM, 2, true],
    fore: [capsule(.042, .17), skinM, 2, false],
    hand: [g(() => { const h = new THREE.SphereGeometry(.05, 10, 8); h.scale(.72, 1.15, .58); return h; }), skinM, 2, false],
    neck: [g(() => { const n = new THREE.CylinderGeometry(.05, .058, .15, 12); n.translate(0, .075, 0); return n; }), skinM, 1, false],
    head: [g(() => { const h = new THREE.SphereGeometry(.112, 20, 16); h.scale(.86, 1.1, .97); return h; }), skinM, 1, true],
    hair: [g(() => { const h = new THREE.SphereGeometry(.119, 20, 10, 0, Math.PI * 2, 0, Math.PI * .5); h.scale(.9, 1.06, 1.03); h.rotateX(-.45); h.translate(0, .014, -.01); return h; }), hairM, 1, false],
    nose: [g(() => { const n = new THREE.BoxGeometry(.026, .044, .036); n.translate(0, -.014, .104); return n; }), skinM, 1, false],
    ears: [g(() => { const e = new THREE.SphereGeometry(.024, 8, 6); e.scale(.5, 1, .8); const a = e.clone(); a.translate(.096, -.005, 0); e.translate(-.096, -.005, 0); return mergeTwo(a, e); }), skinM, 1, false]
  };
  S.players = new THREE.Group(); S.pl = { mesh: {}, mult: {}, anim: [] };
  Object.entries(defs).forEach(([k, [geo, m, mult, shadow]]) => {
    const im = new THREE.InstancedMesh(geo, m, 22 * mult);
    im.castShadow = shadow; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 22 * mult; i++) im.setColorAt(i, new THREE.Color('#ffffff'));
    S.pl.mesh[k] = im; S.pl.mult[k] = mult; S.players.add(im);
  });
  for (let i = 0; i < 22; i++) S.pl.anim.push({ phase: Math.random() * 6, speed: 0, face: 0, cel: 0, init: false });
  S.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .45, emissive: '#ffffff', emissiveIntensity: .12, flatShading: true }));
  S.ball.castShadow = true;
  S.players.visible = S.ball.visible = false;
  S.scene.add(S.players, S.ball);
}
function mergeTwo(a, b) {
  const pa = a.attributes.position.array, pb = b.attributes.position.array, na = a.attributes.normal.array, nb = b.attributes.normal.array;
  const ia = a.index.array, ib = b.index.array, off = a.attributes.position.count;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute([...pa, ...pb], 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute([...na, ...nb], 3));
  out.setIndex([...ia, ...Array.from(ib, x => x + off)]);
  return out;
}
const hexDist = (a, b) => { const x = new THREE.Color(a), y = new THREE.Color(b); return Math.hypot(x.r - y.r, x.g - y.g, x.b - y.b); };
const lum = c => { const x = new THREE.Color(c); return .3 * x.r + .59 * x.g + .11 * x.b; };
// home kit: shirt in the first colour, shorts in the second; the away side changes if the shirts would clash
function kitsFor(home, away) {
  const hc1 = home.c1 || '#C8102E', hc2 = home.c2 || '#ffffff';
  const hk = { shirt: hc1, shorts: hexDist(hc1, hc2) < .25 ? (lum(hc1) > .5 ? '#16181D' : '#F4F4F4') : hc2, socks: hc1 };
  let as = away.c1 || '#1D428A', ash = away.c2 || '#ffffff';
  if (hexDist(as, hc1) < .45) { const alt = [ash, '#F4F4F4', '#16213A', '#E9C531']; as = alt.find(c => hexDist(c, hc1) >= .5) || '#F4F4F4'; ash = hexDist(as, '#F4F4F4') < .3 ? '#16213A' : '#F4F4F4'; }
  const ak = { shirt: as, shorts: hexDist(as, ash) < .25 ? (lum(as) > .5 ? '#16181D' : '#F4F4F4') : ash, socks: as };
  return [hk, ak];
}
function dressPlayers(home, away) {
  const [hk, ak] = kitsFor(home, away);
  const gks = [{ shirt: '#22A866', shorts: '#16181D', socks: '#22A866' }, { shirt: hexDist('#E8C43A', hk.shirt) < .3 ? '#7B3FC4' : '#E8C43A', shorts: '#16181D', socks: '#E8C43A' }];
  const seed = (S.club && S.club.code || 'X').charCodeAt(0);
  const set = (k, idx, c) => S.pl.mesh[k].setColorAt(idx, new THREE.Color(c));
  for (let t = 0; t < 2; t++) for (let i = 0; i < 11; i++) {
    const n = t * 11 + i, kit = i === 0 ? gks[t] : (t ? ak : hk);
    const r = (k) => Math.abs(Math.sin((n + 1) * 12.9898 + k * 78.233 + seed) * 43758.5453) % 1;
    const skin = SKIN[Math.floor(r(1) * SKIN.length)], hair = HAIR[Math.floor(r(2) * HAIR.length)], boot = BOOTS[Math.floor(r(3) * BOOTS.length)];
    ['torso', 'shorts', 'neck', 'head', 'hair', 'nose', 'ears'].forEach(k => set(k, n, { torso: kit.shirt, shorts: kit.shorts, hair }[k] || skin));
    for (let side = 0; side < 2; side++) {
      const j = n * 2 + side;
      set('shortLeg', j, kit.shorts); set('thigh', j, skin); set('shin', j, kit.socks); set('boot', j, boot);
      set('arm', j, kit.shirt); set('fore', j, i === 0 ? kit.shirt : skin); set('hand', j, i === 0 ? '#F0F0F0' : skin);
    }
    S.pl.anim[n] = { phase: r(4) * 6, speed: 0, face: 0, cel: 0, init: false };
  }
  Object.values(S.pl.mesh).forEach(m => { m.instanceColor.needsUpdate = true; });
}
const _J = { t: new THREE.Matrix4(), root: new THREE.Matrix4(), hip: new THREE.Matrix4(), torso: new THREE.Matrix4(), head: new THREE.Matrix4(), a: new THREE.Matrix4(), b: new THREE.Matrix4(), c: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(PK, PK, PK), up: new THREE.Vector3(0, 1, 0) };
function jt(out, parent, x, y, z, rx, rz, ry) {
  out.copy(parent).multiply(_J.t.makeTranslation(x, y, z));
  if (ry) out.multiply(_J.t.makeRotationY(ry));
  if (rx) out.multiply(_J.t.makeRotationX(rx));
  if (rz) out.multiply(_J.t.makeRotationZ(rz));
  return out;
}
function posePlayers(dt, t) {
  const sim = S.sim, M = S.pl.mesh;
  sim.P.forEach((p, n) => {
    const a = S.pl.anim[n];
    if (!a.init) { a.px = p.x; a.pz = p.z; a.face = p.face || 0; a.init = true; }
    const sp = dt > 0 ? Math.hypot(p.x - a.px, p.z - a.pz) / dt : 0; a.px = p.x; a.pz = p.z;
    a.speed += (Math.min(sp, 12) - a.speed) * Math.min(1, dt * 6);
    let df = (p.face || 0) - a.face; df = Math.atan2(Math.sin(df), Math.cos(df)); a.face += df * Math.min(1, dt * 8);
    const celebrating = sim.celebrate > 0 && p.team === sim.celebrateTeam;
    a.cel += ((celebrating ? 1 : 0) - a.cel) * Math.min(1, dt * 4);
    const move = clamp01(a.speed / 1.4), run = clamp01((a.speed - 2.6) / 4), cel = a.cel;
    a.phase += dt * (move ? 4.2 + a.speed * .9 : 0);
    const ph = a.phase, keeper = p.i === 0 && !sim.walk;
    const ready = keeper ? (1 - move) : 0;   // goalkeeper set position when standing
    const lean = .04 + .2 * run + .32 * ready - .08 * cel, twist = .14 * run * Math.sin(ph);
    const bob = (.025 + .06 * run) * move * Math.abs(Math.cos(ph)) + Math.abs(Math.sin(t * 7.5 + n)) * .32 * cel - .06 * ready;
    _J.q.setFromAxisAngle(_J.up, a.face); _J.v.set(p.x, bob * PK, p.z);
    _J.root.compose(_J.v, _J.q, _J.s);
    const hip = jt(_J.hip, _J.root, 0, .94, 0, 0, 0, -twist * .6);
    M.shorts.setMatrixAt(n, hip);
    const torso = jt(_J.torso, hip, 0, .035, 0, lean + Math.sin(t * 1.6 + n) * .015 * (1 - move), 0, twist);
    M.torso.setMatrixAt(n, torso);
    M.neck.setMatrixAt(n, jt(_J.a, torso, 0, .5, .008));
    const head = jt(_J.head, torso, 0, .665, .018, -lean * .7 + Math.sin(t * .9 + n * 2) * .05 * (1 - move), 0, Math.sin(t * .6 + n) * .25 * (1 - move) * (1 - cel));
    M.head.setMatrixAt(n, head); M.hair.setMatrixAt(n, head); M.nose.setMatrixAt(n, head); M.ears.setMatrixAt(n, head);
    for (let side = 0; side < 2; side++) {
      const sgn = side ? -1 : 1, lp = side ? ph + Math.PI : ph, j = n * 2 + side;
      const swingT = (.28 * move + .42 * run) * (1 - cel * .6);
      let thighA = -swingT * Math.sin(lp) - .45 * ready;
      let knee = move * (.1 + (.45 + 1.0 * run) * Math.max(0, Math.cos(lp + .7))) + .62 * ready;
      if (cel > .01) { const kick = Math.max(0, Math.sin(t * 7.5 + n + side * 1.6)); thighA -= kick * .5 * cel; knee += kick * .9 * cel; }
      const thigh = jt(_J.a, hip, sgn * .092, -.06, 0, thighA, sgn * (.035 + .05 * ready));
      M.shortLeg.setMatrixAt(j, thigh); M.thigh.setMatrixAt(j, thigh);
      const shin = jt(_J.b, thigh, 0, -.42, 0, knee);
      M.shin.setMatrixAt(j, shin);
      M.boot.setMatrixAt(j, jt(_J.c, shin, 0, -.4, 0, -(thighA + knee) * .75 + .05 * run));
      const swingA = (.22 * move + .6 * run) * Math.sin(lp);
      const armX = swingA * (1 - cel) - 2.65 * cel - .75 * ready;
      const elbow = -(.2 + .25 * move + 1.0 * run) * (1 - cel) - .25 * cel - .5 * ready;
      const shoulder = jt(_J.a, torso, sgn * .206, .452, 0, armX, sgn * (.1 + .12 * run + .38 * cel + .25 * ready));
      M.arm.setMatrixAt(j, shoulder);
      const fore = jt(_J.b, shoulder, 0, -.29, 0, elbow);
      M.fore.setMatrixAt(j, fore);
      M.hand.setMatrixAt(j, jt(_J.c, fore, 0, -.268, 0));
    }
  });
  Object.values(M).forEach(m => { m.instanceMatrix.needsUpdate = true; });
}
const FORM = [[0, -48], [-22, -34], [-8, -36], [8, -36], [22, -34], [-24, -16], [-8, -18], [8, -18], [24, -16], [-8, -2], [8, -2]];
function startSim(home, away) {
  const P = [];
  for (let t = 0; t < 2; t++) for (let i = 0; i < 11; i++) { const [fx, fz] = FORM[i]; const dir = t ? -1 : 1; P.push({ team: t, i, fx: fx, fz: fz * dir, x: fx, z: fz * dir, vx: 0, vz: 0, face: t ? Math.PI : 0 }); }
  dressPlayers(home || {}, away || {});
  S.sim = { P, ball: { x: 0, z: 0, y: .3, tx: 0, tz: 0, owner: 10, speed: 18 }, goal: null, celebrate: 0 };
  S.players.visible = S.ball.visible = true;
}
function stepSim(dt) {
  const sim = S.sim; if (!sim) return;
  const b = sim.ball;
  const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
  if (sim.walk) { /* the ball waits on the centre spot */ }
  else if (d > .4) { const s = Math.min(d, b.speed * dt); b.x += dx / d * s; b.z += dz / d * s; b.y = .45 + Math.sin(Math.min(1, s / Math.max(.01, d)) * Math.PI) * 0; }
  else if (!sim.goal) {
    // pass to a team-mate, mostly forwards
    const owner = sim.P[b.owner], team = owner.team, dir = team ? -1 : 1;
    const mates = sim.P.filter(p => p.team === team && p !== owner && p.i);
    let pick = mates[Math.floor(Math.random() * mates.length)];
    if (Math.random() < .22) { const opp = sim.P.filter(p => p.team !== team && p.i); pick = opp[Math.floor(Math.random() * opp.length)]; }
    b.owner = sim.P.indexOf(pick); b.tx = pick.x + rand(-2, 2); b.tz = pick.z + dir * rand(0, 4); b.speed = rand(14, 24);
  }
  sim.P.forEach((p, idx) => {
    let tx, tz;
    if (sim.walk) {
      const ddx = p.lx - p.x, ddz = p.lz - p.z, dd = Math.hypot(ddx, ddz), sp = Math.min(dd, 3.9 * dt);
      if (dd > .08) { p.x += ddx / dd * sp; p.z += ddz / dd * sp; p.face = Math.atan2(ddx, ddz); } else p.face = -Math.PI / 2;
      return;
    }
    if (sim.celebrate > 0 && p.team === sim.celebrateTeam) { tx = sim.cx + (p.i % 4) * 1.6; tz = sim.cz + Math.floor(p.i / 4) * 1.6; }
    else if (p.i === 0) { tx = clampV(b.x * .25, -6, 6); tz = p.fz; }
    else { tx = p.fx * .85 + b.x * .2; tz = p.fz + b.z * .55; if (idx === b.owner || Math.hypot(p.x - b.x, p.z - b.z) < 7) { tx = b.x; tz = b.z; } }
    const ddx = tx - p.x, ddz = tz - p.z, dd = Math.hypot(ddx, ddz), sp = Math.min(dd, (sim.celebrate > 0 ? 9 : 6.5) * dt);
    if (dd > .1) { p.x += ddx / dd * sp; p.z += ddz / dd * sp; p.face = Math.atan2(ddx, ddz); }
    p.x = clampV(p.x, -PW / 2 - 2, PW / 2 + 2); p.z = clampV(p.z, -PL / 2 - 2, PL / 2 + 2);
  });
  if (sim.celebrate > 0) sim.celebrate -= dt;
  posePlayers(dt, performance.now() / 1000);
  S.ball.position.set(b.x, .3, b.z); S.ball.rotation.x += dt * Math.min(20, b.speed) * (d > .4 ? 1 : 0);
}
const clampV = (v, a, b) => Math.max(a, Math.min(b, v));
function scoreGoal(team) {
  const sim = S.sim; if (!sim) return;
  const end = team === 0 ? PL / 2 : -PL / 2;
  sim.goal = true; sim.ball.tx = rand(-2.5, 2.5); sim.ball.tz = end + Math.sign(end) * 1.2; sim.ball.speed = 34;
  sim.celebrateTeam = team; sim.cx = PW / 2 - 6; sim.cz = end - Math.sign(end) * 4;
  setTimeout(() => { if (S.sim === sim) { sim.celebrate = 3; } }, 500);
  setTimeout(() => { if (S.sim === sim) { sim.goal = false; sim.ball.x = sim.ball.tx = 0; sim.ball.z = sim.ball.tz = 0; sim.ball.owner = team ? 10 : 21; } }, 3200);
}
function stopSim() { S.sim = null; if (S.players) S.players.visible = S.ball.visible = false; }

/* ---------- effects: fireworks, confetti, rain, smoke ---------- */
function firework(x, y, z, colours) {
  const n = 170, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = [];
  const c = colours.map(h => new THREE.Color(h));
  for (let i = 0; i < n; i++) {
    pos.set([x, y, z], i * 3); const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), sp = rand(16, 24);
    vel.push(new THREE.Vector3(r * Math.cos(a) * sp, u * sp, r * Math.sin(a) * sp));
    const cc = c[i % c.length]; col.set([cc.r, cc.g, cc.b], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: 2.4, map: S.dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pts = new THREE.Points(g, m); S.scene.add(pts);
  S.fx.push({ kind: 'fw', obj: pts, vel, life: 0, max: 2.4 });
  sound('pop');
}
function fireworksShow(dur, colours) {
  const start = performance.now();
  const tick = () => { if (performance.now() - start > dur || S.skip) return; firework(rand(-60, 60), rand(55, 90), rand(-70, 40), colours); setTimeout(tick, rand(220, 520)); };
  tick();
}
function confetti(colours, count = 700) {
  const g = new THREE.PlaneGeometry(.7, .42), m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6, emissive: '#222' });
  const inst = new THREE.InstancedMesh(g, m, count); inst.frustumCulled = false;
  const parts = []; const cc = colours.map(c => new THREE.Color(c));
  for (let i = 0; i < count; i++) { parts.push({ p: new THREE.Vector3(rand(-50, 50), rand(30, 70), rand(-60, 60)), v: new THREE.Vector3(rand(-2, 2), rand(-6, -3), rand(-2, 2)), r: new THREE.Euler(rand(0, 6), rand(0, 6), 0), s: rand(2, 6) }); inst.setColorAt(i, cc[i % cc.length]); }
  S.scene.add(inst); S.fx.push({ kind: 'conf', obj: inst, parts, life: 0, max: 9 });
}
function rain(on) {
  if (on && !S.rain) {
    const n = 2200, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = rand(-90, 90), y = rand(0, 80), z = rand(-90, 90); pos.set([x, y, z, x + .2, y - 1.6, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    S.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#AFC4D8', transparent: true, opacity: .45 })); S.scene.add(S.rain);
  } else if (!on && S.rain) { S.scene.remove(S.rain); S.rain.geometry.dispose(); S.rain = null; }
}
function flares(colour, n = 14) {
  const tex = softDot('rgba(255,255,255,1)');
  for (let i = 0; i < n; i++) {
    const d = S.crowdData[Math.floor(Math.random() * S.crowdData.length)]; if (!d) continue;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: colour, transparent: true, opacity: .0, depthWrite: false }));
    sp.position.set(d.x, d.y + 1, d.z); sp.scale.set(3, 3, 1); S.scene.add(sp);
    S.fx.push({ kind: 'smoke', obj: sp, life: -rand(0, 1.5), max: 6, vy: rand(1.5, 3) });
  }
}
function stepFx(dt) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  S.fx = S.fx.filter(f => {
    f.life += dt;
    if (f.kind === 'fw') {
      const a = f.obj.geometry.attributes.position;
      for (let i = 0; i < f.vel.length; i++) { const v = f.vel[i]; v.multiplyScalar(.965); v.y -= 9.8 * dt * .6; a.array[i * 3] += v.x * dt; a.array[i * 3 + 1] += v.y * dt; a.array[i * 3 + 2] += v.z * dt; }
      a.needsUpdate = true; f.obj.material.opacity = 1 - f.life / f.max; f.obj.material.size = 2.4 * (1 - f.life / f.max * .5);
    } else if (f.kind === 'conf') {
      f.parts.forEach((p, i) => { p.v.y = Math.max(p.v.y - 2 * dt, -5); p.p.addScaledVector(p.v, dt); p.p.x += Math.sin(f.life * p.s) * dt * 2; p.r.x += dt * p.s; p.r.y += dt * p.s * .7; if (p.p.y < .2) p.p.y = .2; q.setFromEuler(p.r); m4.compose(p.p, q, one); f.obj.setMatrixAt(i, m4); });
      f.obj.instanceMatrix.needsUpdate = true;
    } else if (f.kind === 'smoke') {
      if (f.life > 0) { f.obj.position.y += f.vy * dt; const s = 3 + f.life * 3; f.obj.scale.set(s, s, 1); f.obj.material.opacity = Math.min(.55, f.life) * (1 - f.life / f.max); }
    }
    if (f.life > f.max) { S.scene.remove(f.obj); f.obj.geometry && f.obj.geometry.dispose && f.kind !== 'smoke' && f.obj.geometry.dispose(); return false; }
    return true;
  });
  if (S.rain) { const a = S.rain.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) { a.array[i * 3 + 1] -= 60 * dt; a.array[i * 3 + 4] -= 60 * dt; if (a.array[i * 3 + 1] < 0) { a.array[i * 3 + 1] += 80; a.array[i * 3 + 4] += 80; } } a.needsUpdate = true; }
}

/* ---------- sound (synthesised, no files) ---------- */
function audio() {
  if (S.muted) return null;
  if (!S.audio) { try { const C = window.AudioContext || window.webkitAudioContext; S.audio = new C(); } catch (e) { return null; } }
  if (S.audio.state === 'suspended') S.audio.resume();
  return S.audio;
}
function noiseBuffer(ac) { if (S.noise) return S.noise; const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (S.noise = b); }
function sound(kind, opts) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime, out = ac.createGain(); out.connect(ac.destination);
  if (kind === 'whistle') {
    const blasts = (opts && opts.blasts) || 1;
    for (let k = 0; k < blasts; k++) {
      const st = t + k * .55, len = k === blasts - 1 ? .7 : .32;
      [2900, 3150].forEach(f => { const o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); o.frequency.value = f; lfo.frequency.value = 38; lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.06, st + .02); g.gain.setValueAtTime(.06, st + len - .05); g.gain.linearRampToValueAtTime(0, st + len); o.connect(g); g.connect(out); o.start(st); lfo.start(st); o.stop(st + len); lfo.stop(st + len); });
    }
  } else if (kind === 'crowd' || kind === 'roar' || kind === 'groan') {
    const src = ac.createBufferSource(); src.buffer = noiseBuffer(ac); src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 'groan' ? 380 : 900; bp.Q.value = .7;
    const g = ac.createGain(), peak = kind === 'roar' ? .5 : kind === 'groan' ? .18 : .1, dur = (opts && opts.dur) || (kind === 'crowd' ? 6 : 3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + (kind === 'roar' ? .15 : .8)); g.gain.linearRampToValueAtTime(peak * .5, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(bp); bp.connect(g); g.connect(out); src.start(t); src.stop(t + dur);
  } else if (kind === 'pop') {
    const src = ac.createBufferSource(); src.buffer = noiseBuffer(ac); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; const g = ac.createGain();
    g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .6); src.connect(lp); lp.connect(g); g.connect(out); src.start(t); src.stop(t + .6);
  } else if (kind === 'pen') {
    const src = ac.createBufferSource(); src.buffer = noiseBuffer(ac); const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; const g = ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .1); g.gain.linearRampToValueAtTime(.03, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.4); src.connect(hp); hp.connect(g); g.connect(out); src.start(t); src.stop(t + 1.5);
  }
}

/* ---------- camera ---------- */
function setCam(pos, tgt) { S.camera.position.copy(pos); S.camera.lookAt(tgt); S.curTgt = tgt.clone(); }
function fly(path, targets, dur, easing = ease) {
  const curve = new THREE.CatmullRomCurve3(path), tcurve = new THREE.CatmullRomCurve3(targets.length > 1 ? targets : [targets[0], targets[0].clone()]);
  return new Promise(res => {
    const t0 = performance.now();
    S.director = (now) => {
      if (S.skip) { S.director = null; return res(); }
      const k = easing(clamp01((now - t0) / dur));
      setCam(curve.getPoint(k), tcurve.getPoint(k));
      if (k >= 1) { S.director = null; res(); }
    };
  });
}
function homeCam() {
  const r = HOME_POS.clone().sub(HOME_TGT), sph = new THREE.Spherical().setFromVector3(r);
  sph.theta += S.orbit.az; sph.phi = clampV(sph.phi + S.orbit.el, .35, 1.25);
  const p = new THREE.Vector3().setFromSpherical(sph).add(HOME_TGT);
  setCam(p, HOME_TGT);
}

/* ---------- loop ---------- */
function loop(now) {
  requestAnimationFrame(loop);
  if (!S.ok) return;
  const active = S.cine || S.fx.length || S.director || S.sim || Math.abs(S.orbit.vaz) > .0001 || Math.abs(S.flood - S.floodTarget) > .01;
  if (!S.visible && !S.cine) return;
  S.frame++;
  if (!active && S.frame % 2) return;  // 30 fps when idle
  const dt = Math.min(.05, (now - (S.last || now)) / 1000); S.last = now;
  const t = now / 1000;
  // floods
  S.flood += (S.floodTarget - S.flood) * Math.min(1, dt * 2.5);
  S.floodMats.forEach((m, i) => { m.emissiveIntensity = S.flood * 6 * (S.floodStagger ? clamp01((S.flood * 5) - i * .6) : 1); });
  S.floodLights.forEach(l => { l.intensity = S.flood * 110; });
    // idle motion
  S.flags.forEach(f => { const a = f.mesh.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = f.base[i * 3]; a.array[i * 3 + 2] = Math.sin(x * 1.3 + t * 3 + f.i) * (x + 2.25) * .12; } a.needsUpdate = true; f.mesh.geometry.computeVertexNormals(); });
  if (!S.cine && !S.director) { S.orbit.az += S.orbit.vaz; S.orbit.vaz *= .92; homeCam(); }
  if (S.director) S.director(now);
  if (S.cine && S.cine.track) S.cine.track(dt, t);
  stepSim(dt); stepFx(dt); animateCrowd(t);
  S.cheer *= Math.pow(.6, dt);
  if (S.useBloom) S.composer.render(); else S.renderer.render(S.scene, S.camera);
  if (!S.cine) placeLabels();
}

/* ---------- labels and taps ---------- */
function placeLabels() {
  if (!S.labelBox) return;
  const w = S.holder.clientWidth, h = S.holder.clientHeight, v = new THREE.Vector3();
  S.labels.forEach(l => {
    const a = S.anchors[l.id]; if (!a || !l.el) return;
    v.copy(a).project(S.camera);
    const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
    const vis = v.z < 1 && x > -40 && x < w + 40 && y > -20 && y < h + 20;
    l.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)';
    l.el.style.opacity = vis ? 1 : 0;
  });
}
function setLabels(list) {
  if (!S.labelBox) return;
  S.labelBox.innerHTML = '';
  S.labels = list.map(l => {
    const el = document.createElement('button');
    el.className = 'pin' + (l.alert ? ' alert' : '') + (l.big ? ' big' : '');
    el.dataset.hot = l.id;
    el.innerHTML = '<b>' + l.title + '</b>' + (l.sub ? '<span>' + l.sub + '</span>' : '');
    S.labelBox.appendChild(el);
    return Object.assign({}, l, { el });
  });
  placeLabels();
}
function pick(clientX, clientY) {
  const r = S.renderer.domElement.getBoundingClientRect();
  const m = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(m, S.camera);
  let best = null;
  Object.entries(S.hot).forEach(([id, meshes]) => { const hit = ray.intersectObjects(meshes, false)[0]; if (hit && (!best || hit.distance < best.d)) best = { id, d: hit.distance }; });
  return best && best.id;
}
function bindInput(el) {
  let down = null, lastX = 0;
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, moved: false }; lastX = e.clientX; });
  el.addEventListener('pointermove', e => {
    if (!down || S.cine) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
    if (down.moved) { const dx = e.clientX - lastX; S.orbit.az = clampV(S.orbit.az - dx * .005, -.9, .9); S.orbit.vaz = -dx * .0006; lastX = e.clientX; }
  });
  el.addEventListener('pointerup', e => {
    if (!down || S.cine) { down = null; return; }
    if (!down.moved) { const id = pick(e.clientX, e.clientY); if (id && S.onTap) { flash(id); setTimeout(() => S.onTap(id), 220); } }
    down = null;
  });
}
function flash(id) {
  (S.hot[id] || []).forEach(m => { const mm = Array.isArray(m.material) ? m.material[2] : m.material; if (!mm || !mm.emissive) return; const was = mm.emissiveIntensity, wc = mm.emissive.clone(); mm.emissive.set('#FFB547'); mm.emissiveIntensity = 1.2; setTimeout(() => { mm.emissive.copy(wc); mm.emissiveIntensity = was; }, 320); });
}

/* ---------- cinematic overlay ---------- */
function enterCine(kind) {
  const ov = document.createElement('div'); ov.className = 'cine ' + kind;
  ov.innerHTML = '<div class="cine-stage"></div><div class="cine-hud"></div><div class="cine-title"></div><div class="cine-lower"></div><button class="cine-skip">Skip</button><button class="cine-mute" aria-label="Sound">' + (S.muted ? 'Sound off' : 'Sound on') + '</button>';
  document.body.appendChild(ov);
  ov.querySelector('.cine-stage').appendChild(S.renderer.domElement);
  S.skip = false;
  ov.querySelector('.cine-skip').onclick = () => { S.skip = true; };
  ov.querySelector('.cine-mute').onclick = e => { S.muted = !S.muted; e.target.textContent = S.muted ? 'Sound off' : 'Sound on'; if (S.muted && S.audio) S.audio.suspend(); };
  S.cine = { ov, kind, track: null };
  resize(); S.useBloom = true;
  requestAnimationFrame(() => ov.classList.add('on'));
  return ov;
}
async function exitCine() {
  const c = S.cine; if (!c) return;
  c.ov.classList.add('out'); await wait(450);
  S.holder.insertBefore(S.renderer.domElement, S.holder.firstChild);
  c.ov.remove(); S.cine = null; S.director = null; S.skip = false;
  stopSim(); rain(false); S.cheer = 0;
  S.fx.forEach(f => S.scene.remove(f.obj)); S.fx = [];
  restoreLighting(); setCrowd(S.idleMatchday ? .7 : 0); S.floodTarget = homeFloods();
  resize(); homeCam();
}
function title(html, cls) { const el = S.cine && S.cine.ov.querySelector('.cine-title'); if (!el) return; el.className = 'cine-title ' + (cls || ''); el.innerHTML = html; void el.offsetWidth; el.classList.add('show'); }
function clearTitle() { const el = S.cine && S.cine.ov.querySelector('.cine-title'); if (el) el.classList.remove('show'); }
function lower(html) { const el = S.cine && S.cine.ov.querySelector('.cine-lower'); if (!el) return; el.innerHTML = html; el.classList.remove('show'); void el.offsetWidth; if (html) el.classList.add('show'); }
function hud(html) { const el = S.cine && S.cine.ov.querySelector('.cine-hud'); if (el) el.innerHTML = html; }
function eveningLight() { S.savedLight = true; applyLight(-12); }
function homeFloods() { return S.night > .3 ? (S.idleMatchday ? 1 : .4) : 0; }
function restoreLighting() { const s = sunState(new Date()); applyLight(s.elev); S.useBloom = S.night > .3; if (!S.cine) S.floodTarget = homeFloods(); }
const swatch = c => '<i style="background:' + c.c1 + ';box-shadow:inset 0 -4px 0 ' + c.c2 + '"></i>';
function bug(home, away, hs, as, clock) {
  return '<div class="bug">' + swatch(home) + '<b>' + home.code + '</b><span class="bs">' + hs + '<em>–</em>' + as + '</span><b>' + away.code + '</b>' + swatch(away) + '<span class="clk">' + clock + '</span></div>';
}
const sleep = ms => new Promise(r => { const t0 = performance.now(); const f = () => { if (S.skip || performance.now() - t0 > ms) r(); else requestAnimationFrame(f); }; f(); });

/* ---------- the sequences ---------- */
async function playContract(o) {
  enterCine('contract');
  eveningLight(); setCrowd(.55); S.floodTarget = 0; S.flood = 0; S.floodStagger = true;
  setScreen([o.code || S.club.code, 'WELCOME ' + (o.name || '').toUpperCase()]);
  setCam(new THREE.Vector3(260, 300, 420), new THREE.Vector3(0, 0, 0));
  sound('crowd', { dur: 7 });
  title('<small>New manager</small>' + o.club, 'big');
  const f = fly([new THREE.Vector3(260, 300, 420), new THREE.Vector3(150, 120, 190), new THREE.Vector3(60, 34, 92), new THREE.Vector3(-8, 14, 62)], [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 6, 0)], 6200);
  await sleep(1400); S.floodTarget = 1;
  await sleep(1200); fireworksShow(4200, [S.club.c1, S.club.c2 === '#000000' ? '#ffffff' : S.club.c2, '#FFD27A']); S.cheer = 1; sound('roar', { dur: 3 });
  await sleep(1500); title('<small>Manager</small>' + o.name, 'big');
  await f; await sleep(1800);
  S.floodStagger = false;
  await exitCine();
}
async function playWalkout(o) {
  S.opp = o.away.isUser ? o.home : o.away; recolourCrowd();
  enterCine('walkout'); eveningLight(); setCrowd(.92); S.flood = 0; S.floodTarget = 1;
  setScreen([o.home.code + ' v ' + o.away.code, (o.label || 'MATCHDAY').toUpperCase()]);
  startSim(o.home, o.away);
  // two files come out of the tunnel and fan into one line along the halfway line, facing the main stand
  S.sim.walk = true; S.ball.visible = false;
  S.sim.P.forEach(p => { p.x = -26.5 - p.i * .78; p.z = p.team ? 1.1 : -1.1; p.lx = -15; p.lz = (p.team ? 1 : -1) * (1.5 + p.i * 1.38); p.face = Math.PI / 2; });
  sound('crowd', { dur: 6 });
  hud(bug(o.home, o.away, 0, 0, 'KO'));
  title('<small>' + (o.label || 'Matchday') + '</small>' + o.home.short + ' <em>v</em> ' + o.away.short);
  const f = fly([new THREE.Vector3(-170, 70, -40), new THREE.Vector3(-100, 50, 12), new THREE.Vector3(-50, 30, 16), new THREE.Vector3(-31, 4.2, 8.5)], [new THREE.Vector3(-22, 2, 0), new THREE.Vector3(-15, 2.5, -2)], 5600);
  await sleep(1200); flares(o.home.c1); flares(o.home.c2 === '#000000' ? '#dddddd' : o.home.c2, 8); S.cheer = .8;
  await f; await sleep(1200); clearTitle();
  await exitCine();
}
async function playMatch(o) {
  // o: {home, away, events:[{min, side:'home'|'away', label, why}], hs, as, outcome:'W'|'D'|'L', userHome, label}
  S.opp = o.userHome ? o.away : o.home; recolourCrowd();
  enterCine('match'); eveningLight(); setCrowd(.92); S.flood = 1; S.floodTarget = 1;
  startSim(o.home, o.away);
  let hs = 0, as = 0, min = 0;
  hud(bug(o.home, o.away, 0, 0, "0'")); setScreen([o.home.code + ' 0 – 0 ' + o.away.code, "KICK-OFF"]);
  title('<small>' + (o.label || 'Kick-off') + '</small>Kick-off', 'mid'); sound('whistle'); sound('crowd', { dur: 14 });
  setCam(new THREE.Vector3(-56, 40, 34), new THREE.Vector3(0, 0, 0));
  // broadcast camera on the gantry at the front of the main stand roof, following the ball
  const camT = new THREE.Vector3(), camP = new THREE.Vector3(-48, 36, 0);
  S.cine.track = (dt) => { if (!S.sim || S.director) return; const b = S.sim.ball; camT.lerp(new THREE.Vector3(b.x * .45 + 4, 0, b.z), Math.min(1, dt * 2)); camP.lerp(new THREE.Vector3(-48, 36, b.z * .65), Math.min(1, dt * 1.5)); setCam(camP, camT); };
  await sleep(900); clearTitle();
  const evs = (o.events || []).slice().sort((a, b) => a.min - b.min);
  const perMin = 110; // ms per match minute
  let ei = 0;
  while (min < 94 && !S.skip) {
    await sleep(perMin); min++;
    hud(bug(o.home, o.away, hs, as, (min > 90 ? "90+" + (min - 90) : min) + "'"));
    while (ei < evs.length && evs[ei].min <= min && !S.skip) {
      const e = evs[ei++], homeGoal = e.side === 'home';
      scoreGoal(homeGoal ? 0 : 1);
      await sleep(500);
      if (homeGoal) hs++; else as++;
      const userGoal = homeGoal === o.userHome;
      S.cheer = 1.2; S.cheerSide = userGoal ? 1 : 2; sound(userGoal ? 'roar' : 'groan', { dur: 2.6 });
      if (userGoal) flares((o.userHome ? o.home : o.away).c1, 6);
      hud(bug(o.home, o.away, hs, as, (min > 90 ? "90+" + (min - 90) : min) + "'"));
      setScreen([o.home.code + ' ' + hs + ' – ' + as + ' ' + o.away.code, 'GOAL']);
      lower('<b>' + (min > 90 ? '90+' + (min - 90) : min) + "' Goal, " + (homeGoal ? o.home.short : o.away.short) + '</b><span>' + e.label + (e.why ? ': ' + e.why : '') + '</span>');
      const end = homeGoal ? PL / 2 : -PL / 2;
      await fly([S.camera.position.clone(), new THREE.Vector3(18, 9, end + Math.sign(end) * 16)], [S.curTgt.clone(), new THREE.Vector3(0, 2, end)], 900);
      await sleep(1600); lower(''); S.cheerSide = 0;
    }
  }
  if (S.skip) { hs = o.hs; as = o.as; S.skip = false; }
  stopSim(); S.cine.track = null;
  hud(bug(o.home, o.away, hs, as, 'FT')); setScreen([o.home.code + ' ' + hs + ' – ' + as + ' ' + o.away.code, 'FULL TIME']);
  sound('whistle', { blasts: 3 });
  title('<small>Full time</small>' + o.home.code + ' ' + hs + '<em>–</em>' + as + ' ' + o.away.code, 'big ' + o.outcome);
  const orbit = fly([new THREE.Vector3(-70, 30, 70), new THREE.Vector3(0, 46, 96), new THREE.Vector3(70, 34, 60)], [new THREE.Vector3(0, 0, 0)], 4200, t => t);
  if (o.outcome === 'W') { S.cheer = 1.4; S.cheerSide = 1; sound('roar', { dur: 4 }); fireworksShow(3600, [S.club.c1, S.club.c2 === '#000000' ? '#ffffff' : S.club.c2, '#FFD27A']); confetti([S.club.c1, S.club.c2, '#ffffff', '#FFD27A']); }
  else if (o.outcome === 'D') { S.cheer = .4; sound('crowd', { dur: 3 }); }
  else { S.floodTarget = .45; rain(true); sound('groan', { dur: 3 }); }
  await orbit; await sleep(600);
  await exitCine();
}
async function playBoard() {
  enterCine('board'); applyLight(1); S.useBloom = true; S.floodTarget = .3;
  title('<small>Sunday</small>The boardroom', 'mid');
  const b = S.anchors.boardroom;
  await fly([new THREE.Vector3(-260, 120, 140), new THREE.Vector3(-150, 60, 50), new THREE.Vector3(b.x - 34, b.y - 2, 10)], [new THREE.Vector3(-40, 10, 0), new THREE.Vector3(b.x, b.y - 6, 0)], 3000);
  await sleep(500); await exitCine();
}
async function playCelebration(o) {
  enterCine('celebrate'); eveningLight(); setCrowd(.95); S.flood = 1; S.floodTarget = 1;
  setScreen([S.club.code, (o.text || 'PROMOTED').toUpperCase()]);
  title('<small>' + (o.kicker || 'Season ' + (o.n || '')) + '</small>' + o.text, 'big W');
  sound('roar', { dur: 5 });
  fireworksShow(6500, [S.club.c1, S.club.c2 === '#000000' ? '#ffffff' : S.club.c2, '#FFD27A', '#ffffff']); confetti([S.club.c1, S.club.c2, '#FFD27A', '#ffffff'], 900); flares(S.club.c1, 20); S.cheer = 1.5;
  await fly([new THREE.Vector3(0, 30, 90), new THREE.Vector3(80, 60, 40), new THREE.Vector3(60, 90, -80), new THREE.Vector3(-40, 70, -60)], [new THREE.Vector3(0, 6, 0)], 7000, t => t);
  await exitCine();
}

/* ---------- set-up ---------- */
function resize() {
  if (!S.renderer) return;
  const el = S.cine ? S.cine.ov : S.holder;
  const w = S.cine ? window.innerWidth : el.clientWidth, h = S.cine ? window.innerHeight : el.clientHeight;
  if (!w || !h) return;
  S.renderer.setSize(w, h, false); S.renderer.domElement.style.width = w + 'px'; S.renderer.domElement.style.height = h + 'px';
  S.camera.aspect = w / h; S.camera.fov = S.cine ? (w / h < .8 ? 58 : 42) : (w / h < .8 ? 40 : 32); S.camera.updateProjectionMatrix();
  if (S.composer) { S.composer.setSize(w, h); S.bloom.resolution.set(w / 2, h / 2); }
}
function init(holder) {
  try {
    S.holder = holder;
    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    S.renderer = r; holder.insertBefore(r.domElement, holder.firstChild);
    S.scene = new THREE.Scene(); S.scene.fog = new THREE.Fog('#DCE6EE', 380, 1300);
    S.camera = new THREE.PerspectiveCamera(40, 1, 1, 3000);
    makeSky();
    S.hemi = new THREE.HemisphereLight('#DDEBFF', '#4A5A3A', 1.1); S.scene.add(S.hemi);
    S.sun = new THREE.DirectionalLight('#FFF3DF', 2.6); S.sun.castShadow = true;
    S.sun.shadow.mapSize.set(2048, 2048); const sc = S.sun.shadow.camera; sc.left = -230; sc.right = 230; sc.top = 230; sc.bottom = -230; sc.near = 10; sc.far = 800; S.sun.shadow.bias = -.0006; S.sun.shadow.normalBias = .6;
    S.scene.add(S.sun); S.scene.add(S.sun.target); S.sun.target.position.set(0, 0, -40);
    S.dot = softDot('rgba(255,255,255,1)');
    buildStadium(); buildCampus(); buildCrowd(); buildPlayers();
    S.composer = new EffectComposer(r);
    S.composer.addPass(new RenderPass(S.scene, S.camera));
    S.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .75, .55, .85); S.composer.addPass(S.bloom);
    S.composer.addPass(new OutputPass());
    S.labelBox = document.createElement('div'); S.labelBox.className = 'pins'; holder.appendChild(S.labelBox);
    S.labelBox.addEventListener('click', e => { const b = e.target.closest('[data-hot]'); if (b && S.onTap) { flash(b.dataset.hot); setTimeout(() => S.onTap(b.dataset.hot), 200); } });
    bindInput(r.domElement);
    new ResizeObserver(resize).observe(holder); window.addEventListener('resize', resize);
    resize(); restoreLighting(); homeCam();
    setInterval(() => { if (!S.cine) restoreLighting(); }, 5 * 60000);
    S.ok = true; requestAnimationFrame(loop);
    return true;
  } catch (e) { console.error('Scene failed', e); return false; }
}
function setClub(c) {
  if (!c) return;
  S.club = c;
  const c1 = new THREE.Color(c.c1);
  ['seatA', 'cornerSeat', 'accent'].forEach(k => S.mats[k] && S.mats[k].color.copy(c1).multiplyScalar(k === 'cornerSeat' ? .75 : 1));
  if (S.mats.seatB) S.mats.seatB.color.copy(c1).multiplyScalar(.82);
  if (S.mats.adA) { S.mats.adA.color.copy(c1); S.mats.adA.emissive.copy(c1); }
  S.flags.forEach(f => f.mesh.material.color.set(f.i === 1 ? c.c2 : c.c1));
  recolourCrowd();
  setScreen([c.code, c.ground ? c.ground.toUpperCase() : c.short.toUpperCase()]);
}
function setMatchday(on, screenLines) {
  S.idleMatchday = !!on;
  if (!S.cine) { setCrowd(on ? .7 : 0); S.floodTarget = homeFloods(); }
  if (screenLines) setScreen(screenLines);
}
let queue = Promise.resolve();
function play(kind, opts) {
  if (!S.ok || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve(false);
  const fn = { contract: playContract, walkout: playWalkout, match: playMatch, board: playBoard, celebrate: playCelebration }[kind];
  if (!fn) return Promise.resolve(false);
  queue = queue.then(() => fn(opts || {}).catch(e => { console.error(e); return exitCine(); })).then(() => true);
  return queue;
}
document.addEventListener('visibilitychange', () => { S.visible = document.visibilityState === 'visible' && (!S.holder || S.holder.offsetParent !== null); });
function setVisible(v) { S.visible = v; }

window.Scene3D = { init, setClub, setLabels, setMatchday, setScreen, play, setVisible, onTap: fn => { S.onTap = fn; }, sound, get ok() { return S.ok; } };
window.dispatchEvent(new Event('scene3d-ready'));

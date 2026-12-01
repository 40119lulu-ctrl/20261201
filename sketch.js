import * as THREE from 'three';

// ==================== 調色盤集中定義 ====================
const PALETTES = [
  { name: '經典暖橘', accent: 0xe8743b, accentHex: '#e8743b' },
  { name: '莓果粉紅', accent: 0xe05279, accentHex: '#e05279' },
  { name: '湖水青藍', accent: 0x2b9eb3, accentHex: '#2b9eb3' },
  { name: '向日葵紫', accent: 0x7b61ff, accentHex: '#7b61ff' }
];
let paletteIdx = 0;

const C = {
  waterDay: 0x8fd3e0,
  waterNight: 0x16263b,
  orange: PALETTES[0].accent,
  yellow: 0xf2c230,
  dark: 0x2f3640,
  concrete: 0x9aa3ad,
  tile: 0xe6dfd3,
  wood: 0xb07d52,
  white: 0xfaf8f5,
  red: 0xd94e4e,
  greenStamp: 0x38b764,
  leaves: [0x9cc77a, 0x86b86a, 0xb3d68f]
};

// ==================== Three.js 場景與攝影機初始化 ====================
const threeContainer = document.getElementById('three-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(C.waterDay);
scene.fog = new THREE.FogExp2(C.waterDay, 0.0055);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
threeContainer.appendChild(renderer.domElement);

// 正交攝影機設定（支援滑鼠左鍵旋轉視角與滾輪縮放）
let viewSize = 26;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 350);
let camYaw = Math.PI / 4;
let camPitch = 0.615;
const CAM_DIST = 52;
const camTarget = new THREE.Vector3(0, 0, 0);

function updateCameraFrustum() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.left = (-viewSize * aspect) / 2;
  camera.right = (viewSize * aspect) / 2;
  camera.top = viewSize / 2;
  camera.bottom = -viewSize / 2;
  camera.updateProjectionMatrix();
}
updateCameraFrustum();

// ==================== 燈光與陰影 ====================
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x9fbfa0, 1.45);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff2dd, 1.65);
sun.position.set(25, 42, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const dShadow = 46;
sun.shadow.camera.left = -dShadow;
sun.shadow.camera.right = dShadow;
sun.shadow.camera.top = dShadow;
sun.shadow.camera.bottom = -dShadow;
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 120;
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);

// ==================== 程序化貼圖工具 ====================
function canvasTex(drawFn, rx = 4, ry = 4) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  drawFn(ctx, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const textures = {
  tile: canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#e8e2d5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d3cbbd';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
  }, 6, 6),
  grass: canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#a3cf7e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#92c06d';
    for (let i = 0; i < 18; i++) {
      ctx.fillRect((i * 29) % 116, (i * 47) % 116, 10, 10);
    }
  }, 5, 5),
  sand: canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#efe0b9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e3d0a1';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc((i * 37) % 120 + 4, (i * 53) % 120 + 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 5, 5),
  deck: canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#c89666';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a8784a';
    for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 3);
  }, 4, 6),
  market: canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#dfd8cc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#cfc6b6';
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
  }, 5, 5),
  secretGrass: canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#8ec98c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b4e1a8';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect((i * 31) % 112, (i * 43) % 112, 8, 8);
    }
  }, 3, 3),
  hazard: canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#f2c230';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2f3640';
    for (let i = -w; i < w * 2; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i + 16, 0);
      ctx.lineTo(i - 16, h); ctx.lineTo(i - 32, h);
      ctx.closePath();
      ctx.fill();
    }
  }, 10, 1)
};

// ==================== 基本形狀萬用小工具 ====================
const accentMaterials = [];
const lampHeads = [];

function makeMat(color, opts = {}) {
  const isAccent = opts.isAccent || false;
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.05,
    flatShading: opts.flatShading ?? false,
    map: opts.map ?? null,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0
  });
  if (isAccent) accentMaterials.push(mat);
  return mat;
}

function box(w, h, d, color, x = 0, y = 0, z = 0, parent = scene, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  parent.add(m);
  return m;
}

function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, parent = scene, seg = 12, opts = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), makeMat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  parent.add(m);
  return m;
}

function ball(r, color, x = 0, y = 0, z = 0, parent = scene, detail = 1, opts = {}) {
  const m = new THREE.Mesh(
    new THREE.IcosahedronGeometry(r, detail),
    makeMat(color, { flatShading: true, ...opts })
  );
  m.position.set(x, y, z);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  parent.add(m);
  return m;
}

// ==================== 碰撞區域管理 ====================
const walkRects = [];     // { minX, maxX, minZ, maxZ }
const blockRects = [];    // { minX, maxX, minZ, maxZ }
const blockCircles = [];  // { x, z, r }

function addWalkRect(cx, cz, w, d) {
  walkRects.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
}
function addBlockRect(cx, cz, w, d, pad = 0.35) {
  blockRects.push({ minX: cx - w / 2 - pad, maxX: cx + w / 2 + pad, minZ: cz - d / 2 - pad, maxZ: cz + d / 2 + pad });
}
function addBlockCircle(x, z, r) {
  blockCircles.push({ x, z, r });
}

// ==================== 場景道具建構函式 ====================
function tree(x, z, scale = 1, parent = scene, worldX = x, worldZ = z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  cyl(0.18, 0.26, 1.5, 0x7c5338, 0, 0.75, 0, g, 8);
  ball(1.05, C.leaves[0], 0, 2.0, 0, g, 1);
  ball(0.78, C.leaves[1], 0.55, 1.75, 0.35, g, 1);
  ball(0.72, C.leaves[2], -0.5, 1.85, -0.3, g, 1);
  parent.add(g);
  addBlockCircle(worldX, worldZ, 0.45 * scale);
  return g;
}

function bench(x, z, rotY = 0, parent = scene) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  box(1.7, 0.1, 0.55, C.wood, 0, 0.45, 0, g);
  box(1.7, 0.42, 0.08, C.wood, 0, 0.72, -0.23, g);
  for (const s of [-0.65, 0.65]) {
    box(0.08, 0.45, 0.48, C.dark, s, 0.22, 0, g);
  }
  parent.add(g);
}

function lamp(x, z, parent = scene, worldX = x, worldZ = z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  cyl(0.08, 0.12, 0.25, C.dark, 0, 0.125, 0, g, 8);
  cyl(0.05, 0.06, 2.9, C.dark, 0, 1.6, 0, g, 8);
  const head = box(0.42, 0.32, 0.42, 0xfff3b0, 0, 3.15, 0, g, {
    emissive: 0xffd166,
    emissiveIntensity: 0.15
  });
  lampHeads.push(head);
  parent.add(g);
  addBlockCircle(worldX, worldZ, 0.25);
}

function cone(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  box(0.46, 0.06, 0.46, C.orange, 0, 0.03, 0, g, { isAccent: true });
  cyl(0.06, 0.18, 0.55, C.orange, 0, 0.3, 0, g, 10, { isAccent: true });
  cyl(0.11, 0.14, 0.14, C.white, 0, 0.32, 0, g, 10);
  scene.add(g);
}

function mailbox(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  cyl(0.07, 0.09, 0.9, C.dark, -0.22, 0.45, 0, g, 8);
  box(0.32, 0.65, 0.28, C.red, -0.22, 1.05, 0, g);
  box(0.22, 0.05, 0.04, C.dark, -0.22, 1.2, 0.14, g);
  cyl(0.07, 0.09, 0.9, C.dark, 0.22, 0.45, 0, g, 8);
  box(0.32, 0.65, 0.28, 0x2e8b57, 0.22, 1.05, 0, g);
  box(0.22, 0.05, 0.04, C.dark, 0.22, 1.2, 0.14, g);
  scene.add(g);
  addBlockCircle(x, z, 0.38);
}

function trashCan(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  cyl(0.22, 0.19, 0.68, 0x4a6fa5, -0.25, 0.34, 0, g, 12);
  cyl(0.24, 0.24, 0.08, C.dark, -0.25, 0.7, 0, g, 12);
  cyl(0.22, 0.19, 0.68, 0xe09f3e, 0.25, 0.34, 0, g, 12);
  cyl(0.24, 0.24, 0.08, C.dark, 0.25, 0.7, 0, g, 12);
  scene.add(g);
  addBlockCircle(x, z, 0.36);
}

function bike(color = C.orange, isAccent = true) {
  const g = new THREE.Group();
  const wheelGeo = new THREE.TorusGeometry(0.28, 0.055, 8, 16);
  const wheelMat = makeMat(C.dark);
  const wFront = new THREE.Mesh(wheelGeo, wheelMat);
  wFront.position.set(0, 0.32, 0.48);
  wFront.rotation.y = Math.PI / 2;
  const wBack = wFront.clone();
  wBack.position.z = -0.48;
  g.add(wFront, wBack);

  box(0.08, 0.08, 0.95, color, 0, 0.52, 0, g, { isAccent });
  box(0.07, 0.48, 0.07, color, 0, 0.62, 0.32, g, { isAccent });
  box(0.55, 0.06, 0.06, C.white, 0, 0.86, 0.34, g);
  box(0.22, 0.07, 0.26, C.dark, 0, 0.72, -0.18, g);
  return g;
}

function bus(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  box(2.5, 1.55, 4.8, C.orange, 0, 1.05, 0, g, { isAccent: true });
  box(2.54, 0.24, 4.84, C.white, 0, 1.02, 0, g);
  box(2.2, 0.12, 4.4, C.white, 0, 1.88, 0, g);
  box(2.1, 0.62, 0.08, 0x8ecae6, 0, 1.42, 2.41, g);
  for (const side of [-1.26, 1.26]) {
    for (const wz of [-1.4, -0.35, 0.7, 1.65]) {
      box(0.06, 0.52, 0.75, 0x8ecae6, side, 1.42, wz, g);
    }
  }
  for (const hl of [-0.8, 0.8]) {
    cyl(0.14, 0.14, 0.08, 0xfff3b0, hl, 0.55, 2.42, g, 10);
  }
  for (const wx of [-1.15, 1.15]) {
    for (const wz of [-1.45, 1.45]) {
      const w = cyl(0.38, 0.38, 0.26, C.dark, wx, 0.38, wz, g, 14);
      w.rotation.z = Math.PI / 2;
    }
  }
  scene.add(g);
  addBlockRect(x, z, 2.6, 4.9, 0.35);
}

function bridge(x1, z1, x2, z2, width = 2.6, parent = scene) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const angle = Math.atan2(dx, dz);

  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  g.rotation.y = angle;

  box(width, 0.32, len + 0.6, 0x5c6470, 0, -0.08, 0, g);
  const sideOff = width / 2 - 0.12;
  for (const s of [-sideOff, sideOff]) {
    box(0.12, 0.12, len + 0.4, C.yellow, s, 0.72, 0, g);
    const steps = Math.max(2, Math.floor(len / 1.6));
    for (let i = 0; i <= steps; i++) {
      const pz = -len / 2 + (len * i) / steps;
      box(0.12, 0.72, 0.12, C.yellow, s, 0.36, pz, g);
    }
  }
  parent.add(g);

  if (Math.abs(dx) >= Math.abs(dz)) {
    addWalkRect(cx, cz, len + 1.2, width - 0.3);
  } else {
    addWalkRect(cx, cz, width - 0.3, len + 1.2);
  }
  return g;
}

// ==================== 水面背景 ====================
const waterMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(340, 340),
  new THREE.MeshStandardMaterial({ color: C.waterDay, roughness: 0.45, metalness: 0.1 })
);
waterMesh.rotation.x = -Math.PI / 2;
waterMesh.position.y = -0.65;
waterMesh.receiveShadow = true;
scene.add(waterMesh);

for (let i = 0; i < 28; i++) {
  const rx = ((i * 53) % 90) - 45;
  const rz = ((i * 71) % 90) - 45;
  box(2.4, 0.04, 0.18, 0xbbe6ee, rx, -0.62, rz, scene, { castShadow: false });
}

// ==================== 島嶼平台建立函式 ====================
function buildIslandMesh(p) {
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  box(p.w, 1.1, p.d, C.concrete, 0, -0.56, 0, g);
  box(p.w + 0.04, 0.18, p.d + 0.04, C.yellow, 0, -0.18, 0, g, { map: textures.hazard });
  box(p.w - 0.15, 0.12, p.d - 0.15, 0xffffff, 0, 0.02, 0, g, { map: textures[p.top] });
  scene.add(g);
  addWalkRect(p.x, p.z, p.w - 0.6, p.d - 0.6);
  return g;
}

// 1. 五大主島嶼
const platforms = [
  { no: '03', name: '交通樞紐', x: 0,   z: 0,   w: 16, d: 14, top: 'tile',   labelY: 3.2 },
  { no: '08', name: '綠意公園', x: -22, z: 1,   w: 14, d: 14, top: 'grass',  labelY: 3.4 },
  { no: '05', name: '陽光學校', x: 1,   z: -20, w: 16, d: 11, top: 'sand',   labelY: 4.5 },
  { no: '15', name: '活力水岸', x: 21,  z: -1,  w: 12, d: 16, top: 'deck',   labelY: 3.2 },
  { no: '06', name: '小鎮市場', x: 0,   z: 19,  w: 15, d: 11, top: 'market', labelY: 3.5 }
];

for (const p of platforms) {
  buildIslandMesh(p);
}

// 主島嶼之間的連通橋樑
bridge(-8, 1, -15, 1, 2.6);     // 交通 <-> 公園
bridge(1, -7, 1, -14.5, 2.8);    // 交通 <-> 學校
bridge(8, -1, 15, -1, 2.6);      // 交通 <-> 水岸
bridge(0, 7, 0, 13.5, 2.8);      // 交通 <-> 市場

// 2. 四座連接小島嶼（固定在各自座標，建築直接建在各小島群組上）
const subIslands = [
  {
    no: '08-A',
    name: '樹屋秘境',
    x: -39, z: 1, w: 8, d: 8,
    top: 'secretGrass',
    labelY: 3.5,
    bridgeFrom: [-29, 1],
    bridgeTo: [-35, 1]
  },
  {
    no: '05-A',
    name: '天文觀測台',
    x: 1, z: -34.5, w: 8, d: 7,
    top: 'tile',
    labelY: 3.7,
    bridgeFrom: [1, -25.5],
    bridgeTo: [1, -31]
  },
  {
    no: '15-A',
    name: '燈塔礁岩',
    x: 36, z: -1, w: 8, d: 8,
    top: 'deck',
    labelY: 4.7,
    bridgeFrom: [27, -1],
    bridgeTo: [32, -1]
  },
  {
    no: '06-A',
    name: '烘焙小棧',
    x: 0, z: 33.5, w: 8, d: 7,
    top: 'sand',
    labelY: 3.5,
    bridgeFrom: [0, 24.5],
    bridgeTo: [0, 30]
  }
];

for (const sub of subIslands) {
  buildIslandMesh(sub);
  bridge(sub.bridgeFrom[0], sub.bridgeFrom[1], sub.bridgeTo[0], sub.bridgeTo[1], 2.2);
}

// --- 小島 08-A（樹屋秘境 x=-39, z=1）上的建築與道具 ---
{
  const g = new THREE.Group();
  g.position.set(-39, 0, 1);
  scene.add(g);
  tree(-2.2, -2.0, 1.1, g, -39 - 2.2, 1 - 2.0);
  tree(2.2, 2.2, 0.95, g, -39 + 2.2, 1 + 2.2);
  box(2.4, 0.2, 2.4, C.wood, 0.3, 0.1, -0.8, g);
  for (const px of [-0.7, 1.3]) {
    for (const pz of [-1.8, 0.2]) {
      cyl(0.08, 0.08, 2.0, C.wood, px, 1.0, pz, g, 8);
    }
  }
  const roof = cyl(0.1, 2.1, 1.2, C.orange, 0.3, 2.5, -0.8, g, 4, { isAccent: true });
  roof.rotation.y = Math.PI / 4;
  bench(-2.1, 1.6, Math.PI / 2, g);
  addBlockRect(-39 + 0.3, 1 - 0.8, 2.4, 2.4, 0.25);
}

// --- 小島 05-A（天文觀測台 x=1, z=-34.5）上的建築與道具 ---
{
  const g = new THREE.Group();
  g.position.set(1, 0, -34.5);
  scene.add(g);
  cyl(1.6, 1.8, 1.5, C.white, 0, 0.75, -0.5, g, 16);
  ball(1.55, C.orange, 0, 1.5, -0.5, g, 2, { isAccent: true });
  box(0.3, 0.3, 1.2, C.dark, 0.6, 2.1, 0.6, g);
  lamp(-2.6, 1.5, g, 1 - 2.6, -34.5 + 1.5);
  bench(2.5, 1.5, -Math.PI / 2, g);
  addBlockRect(1, -34.5 - 0.5, 3.2, 3.2, 0.25);
}

// --- 小島 15-A（燈塔礁岩 x=36, z=-1）上的建築與道具 ---
{
  const g = new THREE.Group();
  g.position.set(36, 0, -1);
  scene.add(g);
  cyl(0.75, 1.0, 1.4, C.white, 0.6, 0.7, 0, g, 14);
  cyl(0.6, 0.75, 1.2, C.red, 0.6, 2.0, 0, g, 14);
  cyl(0.5, 0.6, 1.0, C.white, 0.6, 3.1, 0, g, 14);
  const beacon = cyl(0.42, 0.42, 0.55, 0xfff3b0, 0.6, 3.85, 0, g, 12, {
    emissive: 0xffd166,
    emissiveIntensity: 0.55
  });
  lampHeads.push(beacon);
  cyl(0.05, 0.55, 0.5, C.red, 0.6, 4.35, 0, g, 12);
  for (const bz of [-2.4, -0.8, 0.8, 2.4]) {
    cyl(0.14, 0.16, 1.2, C.wood, 3.3, 0.3, bz, g, 8);
  }
  tree(-2.2, 2.0, 0.85, g, 36 - 2.2, -1 + 2.0);
  addBlockCircle(36 + 0.6, -1, 0.9);
}

// --- 小島 06-A（烘焙小棧 x=0, z=33.5）上的建築與道具 ---
{
  const g = new THREE.Group();
  g.position.set(0, 0, 33.5);
  scene.add(g);
  box(3.2, 1.8, 2.4, C.white, 0, 0.9, 0.4, g);
  box(3.5, 0.35, 2.7, C.wood, 0, 1.95, 0.4, g);
  box(0.8, 0.9, 0.08, C.orange, -0.7, 0.45, -0.82, g, { isAccent: true });
  box(1.1, 0.65, 0.08, 0x8ecae6, 0.6, 0.95, -0.82, g);
  bench(-2.4, -1.5, Math.PI / 2, g);
  lamp(2.5, -1.5, g, 2.5, 33.5 - 1.5);
  addBlockRect(0, 33.5 + 0.4, 3.2, 2.4, 0.25);
}

// ==================== 佈置五大主島嶼場景道具 ====================
// 1. 03 交通區
bus(-3.6, -2.5);
cone(-1.4, -4.6);
cone(-1.4, -2.4);
cone(-1.4, -0.2);
lamp(6.2, -5.2);
lamp(6.2, 4.8);
bench(4.8, 2.5, -Math.PI / 2);
mailbox(5.5, -2.2, -Math.PI / 2);
trashCan(5.5, 0.5, -Math.PI / 2);

// 2. 08 公園區
tree(-26.5, -3.8, 1.2);
tree(-25.8, 4.5, 1.0);
tree(-17.8, -4.2, 0.95);
tree(-18.2, 4.8, 1.15);
bench(-22, -3.5, 0);
bench(-22, 4.6, Math.PI);
lamp(-16.5, -1.5);
lamp(-27.2, 1.2);
trashCan(-19.5, -3.5, 0);

// 3. 05 學校區
const school = new THREE.Group();
school.position.set(1, 0, -22.2);
box(8.8, 3.2, 3.6, C.white, 0, 1.6, 0, school);
box(9.2, 0.45, 4.0, C.orange, 0, 3.4, 0, school, { isAccent: true });
box(1.5, 1.6, 0.15, C.wood, 0, 0.8, 1.82, school);
for (const wx of [-2.8, -1.5, 1.5, 2.8]) {
  box(0.85, 0.85, 0.1, 0x8ecae6, wx, 2.1, 1.82, school);
  box(0.85, 0.75, 0.1, 0x8ecae6, wx, 0.95, 1.82, school);
}
cyl(0.65, 0.65, 0.15, C.dark, 0, 2.55, 1.85, school, 16);
cyl(0.55, 0.55, 0.18, C.white, 0, 2.56, 1.85, school, 16);
scene.add(school);
addBlockRect(1, -22.2, 8.9, 3.7, 0.35);

cyl(0.05, 0.05, 4.2, C.white, -5.2, 2.1, -18.5, scene, 8);
box(1.1, 0.65, 0.05, C.orange, -4.65, 3.8, -18.5, scene, { isAccent: true });
tree(6.8, -17.5, 1.0);
lamp(-6.2, -16.2);

// 4. 15 水岸區
for (let pz = -7; pz <= 5; pz += 3) {
  cyl(0.16, 0.18, 1.5, C.wood, 26.8, 0.35, pz, scene, 8);
  if (pz < 5) box(0.1, 0.1, 3, C.wood, 26.8, 0.9, pz + 1.5);
}
bench(23.5, -5.2, -Math.PI / 2);
bench(23.5, 3.5, -Math.PI / 2);
lamp(16.8, -6.5);
lamp(16.8, 5.2);
tree(18.2, 5.5, 0.9);
trashCan(23.5, -0.8, -Math.PI / 2);

// 5. 06 市場區
function marketStall(sx, sz, canopyColor) {
  const g = new THREE.Group();
  g.position.set(sx, 0, sz);
  box(2.4, 0.85, 1.3, C.wood, 0, 0.42, 0, g);
  box(2.1, 0.25, 1.0, C.yellow, 0, 0.95, 0, g);
  for (const px of [-1.05, 1.05]) {
    for (const pz of [-0.55, 0.55]) {
      cyl(0.05, 0.05, 1.3, C.dark, px, 1.45, pz, g, 6);
    }
  }
  box(2.6, 0.22, 1.6, canopyColor, 0, 2.15, 0, g);
  scene.add(g);
  addBlockRect(sx, sz, 2.4, 1.3, 0.3);
}
marketStall(-4.2, 21.5, C.orange);
marketStall(4.2, 21.5, 0x38b764);
lamp(-6.2, 15.2);
lamp(6.2, 15.2);
mailbox(5.8, 17.5, -Math.PI / 2);

// ==================== 大頭公仔角色系統 ====================
function makeChibi({ shirt = C.orange, pants = 0x3b4d6b, hair = 0x2b1d14, helmet = null, bag = null, isAccentShirt = false } = {}) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.34, 6, 12),
    makeMat(shirt, { isAccent: isAccentShirt })
  );
  torso.position.y = 0.72;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.32;
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 14),
    makeMat(0xffdfc4)
  );
  head.castShadow = true;
  headGroup.add(head);

  for (const ex of [-0.13, 0.13]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), makeMat(0x1f242b));
    eye.position.set(ex, 0.02, 0.35);
    headGroup.add(eye);
  }

  if (helmet) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.41, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      makeMat(helmet)
    );
    cap.position.y = 0.03;
    cap.castShadow = true;
    headGroup.add(cap);
    cyl(0.43, 0.43, 0.06, helmet, 0, 0.04, 0.04, headGroup, 16);
  } else {
    const hairMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      makeMat(hair)
    );
    hairMesh.rotation.x = -0.22;
    hairMesh.position.set(0, 0.04, -0.03);
    hairMesh.castShadow = true;
    headGroup.add(hairMesh);
  }

  if (bag) {
    box(0.36, 0.42, 0.2, bag, 0, 0.74, -0.32, bodyGroup);
  }

  function makeLimb(x, y, r, len, color) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), makeMat(color));
    limb.position.y = -len / 2 - r * 0.5;
    limb.castShadow = true;
    pivot.add(limb);
    bodyGroup.add(pivot);
    return pivot;
  }

  const armL = makeLimb(-0.36, 0.92, 0.085, 0.28, shirt);
  const armR = makeLimb(0.36, 0.92, 0.085, 0.28, shirt);
  const legL = makeLimb(-0.14, 0.48, 0.095, 0.28, pants);
  const legR = makeLimb(0.14, 0.48, 0.095, 0.28, pants);

  root.userData = { bodyGroup, headGroup, armL, armR, legL, legR, phase: Math.random() * 6 };
  scene.add(root);
  return root;
}

function animateWalk(ch, amount, dt) {
  const u = ch.userData;
  if (amount > 0.02) {
    u.phase += dt * 11 * amount;
    const sw = Math.sin(u.phase) * 0.72 * amount;
    u.legL.rotation.x = sw;
    u.legR.rotation.x = -sw;
    u.armL.rotation.x = -sw;
    u.armR.rotation.x = sw;
    u.bodyGroup.position.y = Math.abs(Math.sin(u.phase)) * 0.08 * amount;
  } else {
    u.legL.rotation.x *= 0.82;
    u.legR.rotation.x *= 0.82;
    u.armL.rotation.x *= 0.82;
    u.armR.rotation.x *= 0.82;
    u.bodyGroup.position.y *= 0.82;
  }
}

// 1. 玩家主角
const player = makeChibi({
  shirt: C.orange,
  hair: 0x2b1d14,
  bag: 0x5b8def,
  isAccentShirt: true
});
player.position.set(1.5, 0, 2.5);

// 2. 水岸區港務員
const harborWorker = makeChibi({
  shirt: C.white,
  pants: 0x2b3440,
  helmet: C.red,
  bag: C.yellow
});
harborWorker.position.set(22.2, 0, -1.2);
harborWorker.rotation.y = -Math.PI / 2;

// 3. 路人巡邏陣列
const walkers = [
  {
    chibi: makeChibi({ shirt: 0xf2a6b8, helmet: C.yellow, bag: C.orange }),
    speed: 2.2,
    idx: 0,
    path: [
      new THREE.Vector3(-4, 0, -17.5),
      new THREE.Vector3(6, 0, -17.5),
      new THREE.Vector3(6, 0, -15.8),
      new THREE.Vector3(-4, 0, -15.8)
    ]
  },
  {
    chibi: makeChibi({ shirt: 0x56cfe1, hair: 0x4a2c18, bag: 0xf2c230 }),
    speed: 2.0,
    idx: 0,
    path: [
      new THREE.Vector3(-25.5, 0, -1.8),
      new THREE.Vector3(-18.5, 0, -1.8),
      new THREE.Vector3(-18.5, 0, 3.0),
      new THREE.Vector3(-25.5, 0, 3.0)
    ]
  },
  {
    chibi: makeChibi({ shirt: 0x80ed99, hair: 0x1d1e22 }),
    speed: 1.9,
    idx: 0,
    path: [
      new THREE.Vector3(-5.5, 0, 17.5),
      new THREE.Vector3(5.5, 0, 17.5),
      new THREE.Vector3(5.5, 0, 19.5),
      new THREE.Vector3(-5.5, 0, 19.5)
    ]
  }
];
for (const w of walkers) w.chibi.position.copy(w.path[0]);

// 4. 單車騎士
const cyclistGroup = new THREE.Group();
const cyclistBike = bike(C.orange, true);
const cyclistChibi = makeChibi({ shirt: 0x4ea8de, helmet: C.white });
scene.remove(cyclistChibi);
cyclistChibi.position.set(0, 0.34, -0.15);
cyclistChibi.userData.armL.rotation.x = -1.15;
cyclistChibi.userData.armR.rotation.x = -1.15;
cyclistGroup.add(cyclistBike, cyclistChibi);
scene.add(cyclistGroup);

const bikePath = [
  new THREE.Vector3(2.8, 0, 5.2),
  new THREE.Vector3(2.8, 0, -5.2),
  new THREE.Vector3(0.5, 0, -5.2),
  new THREE.Vector3(0.5, 0, 5.2)
];
let bikeIdx = 0;
cyclistGroup.position.copy(bikePath[0]);

// ==================== 集章點與旋轉金幣 ====================
const stamps = [
  { id: '03', title: '交通樞紐', x: 1.8,   z: -3.2,  collected: false },
  { id: '08', title: '綠意公園', x: -22.0, z: 0.5,   collected: false },
  { id: '05', title: '陽光學校', x: 1.0,   z: -18.2, collected: false },
  { id: '15', title: '活力水岸', x: 20.5,  z: -1.0,  collected: false },
  { id: '06', title: '小鎮市場', x: 0.0,   z: 18.2,  collected: false }
];

for (const st of stamps) {
  const ringGeo = new THREE.RingGeometry(0.68, 0.95, 24);
  const ringMat = makeMat(C.orange, { isAccent: true, emissive: C.orange, emissiveIntensity: 0.25 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(st.x, 0.09, st.z);
  scene.add(ring);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 24),
    makeMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.2 })
  );
  core.rotation.x = -Math.PI / 2;
  core.position.set(st.x, 0.085, st.z);
  scene.add(core);

  st.ring = ring;
  st.core = core;
}

const coinSpots = [
  [-11.5, 1], [1, -10.5], [11.5, -1], [0, 10.5],
  [-22, 6], [24.5, 4.5], [-5.5, 22.5], [5.5, -19.5],
  [-39, 1], [1, -34.5], [36, -1], [0, 33.5]
];
const coins = coinSpots.map(([cx, cz]) => {
  const mesh = cyl(0.32, 0.32, 0.1, 0xffd166, cx, 0.85, cz, scene, 16, {
    emissive: 0xffb703,
    emissiveIntensity: 0.35
  });
  mesh.rotation.z = Math.PI / 2;
  return { x: cx, z: cz, mesh, taken: false };
});

// ==================== 碰撞偵測與滑牆移動 ====================
function isWalkable(x, z) {
  const onFloor = walkRects.some(
    (r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ
  );
  if (!onFloor) return false;

  for (const b of blockRects) {
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return false;
  }
  for (const c of blockCircles) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + 0.32) return false;
  }
  return true;
}

function tryMove(dx, dz) {
  const nx = player.position.x + dx;
  const nz = player.position.z + dz;
  if (isWalkable(nx, nz)) {
    player.position.set(nx, 0, nz);
    return true;
  }
  if (isWalkable(nx, player.position.z)) {
    player.position.x = nx;
    return true;
  }
  if (isWalkable(player.position.x, nz)) {
    player.position.z = nz;
    return true;
  }
  return false;
}

// ==================== p5.js 實例模式 ====================
let isNight = false;
let isDraggingCam = false;
let lastMouseX = 0;
let lastMouseY = 0;

function toggleNightMode() {
  isNight = !isNight;
  const bgHex = isNight ? C.waterNight : C.waterDay;
  scene.background.setHex(bgHex);
  scene.fog.color.setHex(bgHex);
  waterMesh.material.color.setHex(bgHex);
  hemiLight.intensity = isNight ? 0.42 : 1.45;
  sun.intensity = isNight ? 0.25 : 1.65;
  for (const h of lampHeads) {
    h.material.emissiveIntensity = isNight ? 1.5 : 0.15;
  }
  document.getElementById('btn-night').classList.toggle('active', isNight);
}

function resetCameraView() {
  camYaw = Math.PI / 4;
  camPitch = 0.615;
  viewSize = 26;
  updateCameraFrustum();
}

new p5((p) => {
  let lastTime = performance.now();

  p.setup = () => {
    const cnv = p.createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent('p5-container');
    p.textFont('Noto Sans TC, Microsoft JhengHei, sans-serif');
  };

  p.windowResized = () => {
    p.resizeCanvas(window.innerWidth, window.innerHeight);
    renderer.setSize(window.innerWidth, window.innerHeight);
    updateCameraFrustum();
  };

  p.mouseWheel = (event) => {
    viewSize = p.constrain(viewSize + event.delta * 0.015, 13, 46);
    updateCameraFrustum();
  };

  p.mousePressed = (event) => {
    if (event.target.closest('.toolbar')) return;
    if (p.mouseButton === p.LEFT) {
      isDraggingCam = true;
      lastMouseX = p.mouseX;
      lastMouseY = p.mouseY;
    }
  };

  p.mouseDragged = () => {
    if (!isDraggingCam) return;
    const dx = p.mouseX - lastMouseX;
    const dy = p.mouseY - lastMouseY;
    lastMouseX = p.mouseX;
    lastMouseY = p.mouseY;

    camYaw -= dx * 0.0075;
    camPitch = p.constrain(camPitch + dy * 0.006, 0.28, 1.25);
  };

  p.mouseReleased = () => {
    isDraggingCam = false;
  };

  p.doubleClicked = (event) => {
    if (event.target.closest('.toolbar')) return;
    resetCameraView();
  };

  p.keyPressed = () => {
    if (p.key === 'n' || p.key === 'N') toggleNightMode();
    if (p.key === 'r' || p.key === 'R') resetCameraView();
  };

  function updateSimulation(dt, elapsed) {
    // 1. 純鍵盤移動（WASD 或上下左右方向鍵，依據目前攝影機水平角度計算方向）
    let kx = 0;
    let ky = 0;
    if (p.keyIsDown(p.LEFT_ARROW) || p.keyIsDown(65)) kx -= 1;
    if (p.keyIsDown(p.RIGHT_ARROW) || p.keyIsDown(68)) kx += 1;
    if (p.keyIsDown(p.UP_ARROW) || p.keyIsDown(87)) ky += 1;
    if (p.keyIsDown(p.DOWN_ARROW) || p.keyIsDown(83)) ky -= 1;

    const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)).normalize();
    const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw)).normalize();

    let moveVec = new THREE.Vector3();
    if (kx !== 0 || ky !== 0) {
      moveVec.addScaledVector(right, kx).addScaledVector(forward, ky).normalize();
    }

    const speed = 7.4;
    if (moveVec.lengthSq() > 0.001) {
      const moved = tryMove(moveVec.x * speed * dt, moveVec.z * speed * dt);
      const targetAngle = Math.atan2(moveVec.x, moveVec.z);
      let diff = targetAngle - player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.rotation.y += diff * Math.min(1, dt * 14);
      animateWalk(player, moved ? 1 : 0.35, dt);
    } else {
      animateWalk(player, 0, dt);
    }

    // 2. 更新巡邏路人
    for (const w of walkers) {
      const target = w.path[w.idx];
      const toTarget = new THREE.Vector3().subVectors(target, w.chibi.position);
      toTarget.y = 0;
      if (toTarget.length() < 0.25) {
        w.idx = (w.idx + 1) % w.path.length;
      } else {
        toTarget.normalize();
        w.chibi.position.addScaledVector(toTarget, w.speed * dt);
        w.chibi.rotation.y = Math.atan2(toTarget.x, toTarget.z);
        animateWalk(w.chibi, 0.85, dt);
      }
    }

    // 3. 更新單車騎士
    const bTarget = bikePath[bikeIdx];
    const toBike = new THREE.Vector3().subVectors(bTarget, cyclistGroup.position);
    toBike.y = 0;
    if (toBike.length() < 0.3) {
      bikeIdx = (bikeIdx + 1) % bikePath.length;
    } else {
      toBike.normalize();
      cyclistGroup.position.addScaledVector(toBike, 4.2 * dt);
      cyclistGroup.rotation.y = Math.atan2(toBike.x, toBike.z);
      const pedal = Math.sin(elapsed * 10) * 0.45;
      cyclistChibi.userData.legL.rotation.x = pedal - 0.5;
      cyclistChibi.userData.legR.rotation.x = -pedal - 0.5;
    }

    // 4. 港務員揮手小動畫
    harborWorker.userData.armR.rotation.z = -0.35 + Math.sin(elapsed * 4) * 0.25;

    // 5. 集章點偵測
    for (const st of stamps) {
      if (!st.collected) {
        const dist = Math.hypot(player.position.x - st.x, player.position.z - st.z);
        st.ring.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.08);
        if (dist < 1.35) {
          st.collected = true;
          st.ring.material.color.setHex(C.greenStamp);
          st.ring.material.emissive.setHex(C.greenStamp);
          st.ring.scale.setScalar(1);
        }
      }
    }

    // 6. 金幣旋轉與收集
    for (const c of coins) {
      if (!c.taken) {
        c.mesh.rotation.y += dt * 3.2;
        c.mesh.position.y = 0.85 + Math.sin(elapsed * 4 + c.x) * 0.12;
        if (Math.hypot(player.position.x - c.x, player.position.z - c.z) < 1.1) {
          c.taken = true;
          c.mesh.visible = false;
        }
      }
    }

    // 7. 攝影機平滑跟隨玩家並套用滑鼠旋轉角度
    camTarget.lerp(player.position, Math.min(1, dt * 7));
    const horizDist = CAM_DIST * Math.cos(camPitch);
    const vertDist = CAM_DIST * Math.sin(camPitch);
    camera.position.set(
      camTarget.x + horizDist * Math.sin(camYaw),
      camTarget.y + vertDist,
      camTarget.z + horizDist * Math.cos(camYaw)
    );
    camera.lookAt(camTarget);

    sun.position.set(camTarget.x + 25, 42, camTarget.z + 20);
    sun.target.position.copy(camTarget);
  }

  function worldToScreen(wx, wy, wz) {
    const v = new THREE.Vector3(wx, wy, wz).project(camera);
    return {
      x: ((v.x + 1) / 2) * p.width,
      y: ((1 - v.y) / 2) * p.height,
      visible: v.z <= 1
    };
  }

  function drawIslandTag(no, name, sx, sy, done, isSub = false) {
    p.push();
    p.translate(sx, sy);

    p.stroke(43, 52, 64, 180);
    p.strokeWeight(2);
    p.line(0, 14, 0, 34);

    const labelText = `${no} ${name}`;
    p.textSize(isSub ? 12 : 13);
    p.textStyle(p.BOLD);
    const tw = p.textWidth(labelText) + 34;

    p.fill(255, 255, 255, 242);
    p.stroke(43, 52, 64);
    p.strokeWeight(2);
    p.rect(-tw / 2, -14, tw, 28, 14);

    p.noStroke();
    if (done) {
      p.fill('#38b764');
    } else if (isSub) {
      p.fill('#3a86ff');
    } else {
      p.fill(PALETTES[paletteIdx].accentHex);
    }
    p.circle(-tw / 2 + 14, 0, 16);

    p.fill(255);
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(10);
    p.text(done ? '✓' : (isSub ? '★' : '●'), -tw / 2 + 14, 0.5);

    p.fill('#2b3440');
    p.textAlign(p.LEFT, p.CENTER);
    p.textSize(isSub ? 12 : 13);
    p.text(labelText, -tw / 2 + 26, 0.5);
    p.pop();
  }

  function drawHUD() {
    for (const plat of platforms) {
      const st = stamps.find((s) => s.id === plat.no);
      const pos = worldToScreen(plat.x, plat.labelY, plat.z);
      if (pos.visible) {
        drawIslandTag(plat.no, plat.name, pos.x, pos.y, st?.collected, false);
      }
    }

    for (const sub of subIslands) {
      const pos = worldToScreen(sub.x, sub.labelY, sub.z);
      if (pos.visible) {
        drawIslandTag(sub.no, sub.name, pos.x, pos.y, false, true);
      }
    }

    const collectedCount = stamps.filter((s) => s.collected).length;
    const coinCount = coins.filter((c) => c.taken).length;

    p.push();
    p.translate(16, 16);
    p.fill(255, 253, 248, 238);
    p.stroke('#2b3440');
    p.strokeWeight(2.5);
    p.rect(0, 0, 272, 134, 16);

    p.noStroke();
    p.fill('#2b3440');
    p.textSize(16);
    p.textStyle(p.BOLD);
    p.textAlign(p.LEFT, p.TOP);
    p.text('🏝️ 島嶼小鎮漫遊集章卡', 16, 14);

    p.textSize(12);
    p.textStyle(p.NORMAL);
    p.fill('#5a6577');
    p.text(`集章進度：${collectedCount}/${stamps.length}   小島數量：${subIslands.length}   金幣：${coinCount}/${coins.length}`, 16, 40);

    stamps.forEach((st, i) => {
      const cx = 34 + i * 50;
      const cy = 84;
      p.stroke('#2b3440');
      p.strokeWeight(2);
      p.fill(st.collected ? '#38b764' : '#f1ece1');
      p.circle(cx, cy, 36);

      p.noStroke();
      p.fill(st.collected ? '#ffffff' : '#7f8c9b');
      p.textAlign(p.CENTER, p.CENTER);
      p.textStyle(p.BOLD);
      p.textSize(12);
      p.text(st.collected ? '✓' : st.id, cx, cy);

      p.fill('#2b3440');
      p.textSize(10);
      p.textStyle(p.NORMAL);
      p.text(st.title.slice(0, 2), cx, cy + 26);
    });
    p.pop();

    p.push();
    const hint = '⌨️ 移動：WASD / 方向鍵 ｜ 🖱️ 旋轉視角：左鍵按住拖曳（雙擊重設）｜ 🔍 縮放：滾輪 ｜ 🌙 夜晚：N';
    p.textSize(12);
    const hw = p.textWidth(hint) + 28;
    p.fill(43, 52, 64, 218);
    p.noStroke();
    p.rect(16, p.height - 44, hw, 28, 14);
    p.fill('#fffdf8');
    p.textAlign(p.LEFT, p.CENTER);
    p.text(hint, 30, p.height - 30);
    p.pop();
  }

  p.draw = () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now / 1000;

    p.clear();
    updateSimulation(dt, elapsed);
    renderer.render(scene, camera);
    drawHUD();
  };
});

// ==================== 右上角 UI 按鈕事件 ====================
document.getElementById('btn-palette').addEventListener('click', () => {
  paletteIdx = (paletteIdx + 1) % PALETTES.length;
  const next = PALETTES[paletteIdx];
  C.orange = next.accent;
  for (const mat of accentMaterials) {
    mat.color.setHex(next.accent);
    if (mat.emissive && mat.emissive.getHex() !== 0x000000) {
      mat.emissive.setHex(next.accent);
    }
  }
  for (const st of stamps) {
    if (!st.collected) {
      st.ring.material.color.setHex(next.accent);
      st.ring.material.emissive.setHex(next.accent);
    }
  }
});

document.getElementById('btn-night').addEventListener('click', toggleNightMode);
document.getElementById('btn-reset-cam').addEventListener('click', resetCameraView);
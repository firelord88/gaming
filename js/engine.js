/* LIFE SENTENCE — engine: renderer, world, characters, controls, camera, audio
   The earlier game, with the original map and look, lives on its own in classic/. */
(function () {
  'use strict';
  const T = THREE;
  const G = (window.G = {});

  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  G.isTouch = isTouch;

  // ---------------------------------------------------------------- renderer
  const canvas = document.getElementById('scene');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 1.6);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  const scene = new T.Scene();
  scene.fog = new T.Fog(0xcfdfe8, 40, 210);
  const camera = new T.PerspectiveCamera(58, 1, 0.08, 400);
  G.scene = scene; G.camera = camera; G.renderer = renderer;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 72 : 56;
    camera.updateProjectionMatrix();
    G.portrait = w < h;
  }
  window.addEventListener('resize', resize);

  // ------------------------------------------------------------------ lights
  const hemi = new T.HemisphereLight(0xdfe9f5, 0x8a7a62, 0.4);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff4dd, 1.2), shadowR = isTouch ? 20 : 27;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(isTouch ? 1024 : 2048);
  { const s = sun.shadow.camera; s.left = s.bottom = -shadowR; s.right = s.top = shadowR; s.near = 1; s.far = 130; }
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2;
  scene.add(sun, sun.target);
  const sunDir = new T.Vector3(0.45, 1, 0.35).normalize();

  // ================================================================= visuals
  const WD = window.LS_WORLD, TX = WD.tex;
  // ---- shader additions shared by every lit surface: rooms get their own ambient light, soft contact
  // shading gathers in corners, and ceiling lights stay inside the room they belong to
  const SC = T.ShaderChunk;
  SC.common += '\nvarying vec3 vLsW;\n';
  SC.project_vertex += '\n{ vec4 lsP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nlsP = instanceMatrix * lsP;\n#endif\nvLsW = (modelMatrix * lsP).xyz; }\n';
  SC.lights_pars_begin += `
  float lsBox(vec3 p, vec2 a, vec2 b, float h) { return step(a.x, p.x) * step(p.x, b.x) * step(a.y, p.z) * step(p.z, b.y) * step(p.y, h); }
  float lsIndoor(vec3 p) { float a = abs(p.x); return min(1.0, lsBox(p, vec2(-56.3, -42.3), vec2(18.3, -12.12), 10.25) + lsBox(p, vec2(19.7, -42.3), vec2(44.3, -12.12), 4.55) + lsBox(p, vec2(45.7, -42.3), vec2(62.3, -12.12), 4.25)
    + lsBox(vec3(a, p.yz), vec2(28.12, -8.3), vec2(70.3, 12.3), 4.55) + lsBox(p, vec2(-72.0, -12.12), vec2(72.0, -8.3), 4.45) + lsBox(p, vec2(-28.12, -8.3), vec2(28.12, -6.87), 4.45)); }
  float lsOcc(float d, float k, float nd) { return 1.0 - 0.62 * (0.5 - 0.5 * nd) * exp(-max(d, 0.0) / k); }
  float lsAO(vec3 p, vec3 n) {
    float o = lsOcc(p.y, 0.42, n.y);
    vec3 c = vec3(0.0), h; float cell = 0.0;
    float a = abs(p.x);
    if (p.z < -12.12 && p.x > -56.3 && p.x < 18.3) { c = vec3(p.x < -19.0 ? -38.0 : 0.0, 0.0, -27.0); h = vec3(18.0, 10.2, 15.0); cell = step(13.0, abs(p.x - c.x)); }
    else if (p.z < -12.12 && p.x > 19.7 && p.x < 44.3) { c = vec3(32.0, 0.0, -27.25); h = vec3(12.0, 4.5, 14.75); }
    else if (p.z < -12.12 && p.x > 45.7 && p.x < 62.3) { c = vec3(54.0, 0.0, -27.25); h = vec3(8.0, 4.2, 14.75); }
    else if (a > 28.12 && a < 70.3 && p.z > -8.3 && p.z < 12.3) { c = vec3(sign(p.x) * (a > 49.0 ? 60.0 : 38.0), 0.0, 2.0); h = vec3(10.0, 4.5, 10.0); }
    else if (a < 72.0 && p.z > -12.12 && p.z < -6.87) { c = vec3(0.0, 0.0, a < 28.1 ? -9.5 : -10.25); h = vec3(72.0, 4.4, a < 28.1 ? 2.5 : 1.75); }
    else return o;
    vec3 q = p - c;
    o *= lsOcc(h.x - q.x, 0.6, -n.x) * lsOcc(h.x + q.x, 0.6, n.x) * lsOcc(h.z - q.z, 0.6, -n.z) * lsOcc(h.z + q.z, 0.6, n.z) * lsOcc(h.y - p.y, 0.8, -n.y);
    if (cell > 0.5) { float f = mod(p.z + 42.0, 6.0); o *= lsOcc(f - 0.12, 0.5, n.z) * lsOcc(5.88 - f, 0.5, -n.z); if (p.y < 3.25) o *= lsOcc(3.2 - p.y, 0.7, -n.y) * 0.82; }
    return o;
  }\n`;
  SC.lights_fragment_begin = SC.lights_fragment_begin.replace(/getPointLightInfo\([^;]*;/, function (m) { return m + ' directLight.color *= lsIndoor(vLsW);'; });
  SC.aomap_fragment += `
  #ifdef STANDARD
  { vec3 lsN = inverseTransformDirection(normal, viewMatrix); float lsI = lsIndoor(vLsW), lsO = lsAO(vLsW, lsN);
    vec3 lsA = mix(vec3(0.30, 0.27, 0.235), vec3(0.62, 0.61, 0.57), 0.5 + 0.5 * lsN.y);
    reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, material.diffuseColor * lsA, lsI) * lsO;
    reflectedLight.indirectSpecular *= mix(1.0, 0.8, lsI) * lsO; }
  #endif\n`;

  // ---------------------------------------------------------------- textures
  let pending = 0; const waiters = [];
  const dataTex = {};
  function tex(key, srgb, clampIt) {
    if (dataTex[key]) return dataTex[key];
    const t = dataTex[key] = new T.Texture(); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = false; t.anisotropy = isTouch ? 4 : 8;
    t.wrapT = clampIt ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.wrapS = T.RepeatWrapping;
    const s = atob(TX[key]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    pending++;
    createImageBitmap(new Blob([a], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(function (b) { t.image = b; t.needsUpdate = true; }).catch(function (e) { console.warn('texture', key, e); }).then(function () { if (!--pending) waiters.splice(0).forEach(function (f) { f(); }); });
    return t;
  }
  function canvasTex(c, rep) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  function mk2d(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function chainTex() {
    const k = mk2d(128, 128), x = k[1];
    [['rgba(40,44,47,.85)', 7, 1.5], ['#9ba3a7', 4.6, 0], ['#d3d9db', 1.6, -1]].forEach(function (s) {
      x.strokeStyle = s[0]; x.lineWidth = s[1]; x.beginPath();
      for (let i = -128; i <= 256; i += 64) { x.moveTo(i, s[2]); x.lineTo(i + 128, 128 + s[2]); x.moveTo(i + 128, s[2]); x.lineTo(i, 128 + s[2]); } x.stroke();
    });
    const t = canvasTex(k[0], true); return t;
  }
  function textTex(text, opt) {
    opt = opt || {};
    const k = mk2d(opt.w || 512, opt.h || 96), c = k[0], x = k[1];
    if (opt.bg) { x.fillStyle = opt.bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 3; x.strokeRect(5, 5, c.width - 10, c.height - 10); }
    x.font = (opt.font || '700 54px') + ' "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (opt.stroke) { x.lineWidth = 8; x.strokeStyle = opt.stroke; x.strokeText(text, c.width / 2, c.height / 2 + 2); }
    x.fillStyle = opt.fg || '#fff'; x.fillText(text, c.width / 2, c.height / 2 + 2, c.width * 0.93);
    if (opt.bg) for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(20,18,14,' + Math.random() * 0.14 + ')'; x.fillRect(Math.random() * c.width, Math.random() * c.height, Math.random() * 14, Math.random() * 3); }
    return canvasTex(c);
  }

  // --------------------------------------------------------------- materials
  const TILE = { block: 1.7, slab: 3.4, floor: 3, floor2: 3.2, court: 4, yard: 3.4, gravel: 4.5, wood: 1.3, boards: 2.1, paint: 2.6, iron: 1.6, lino: 1.6 };
  function surf(k, o) {
    const m = new T.MeshStandardMaterial(Object.assign({ map: tex(k, true), normalMap: tex(k + '_n', false), vertexColors: true, roughness: 0.9 }, o || {}));
    if (TX[k + '_r']) { m.roughnessMap = tex(k + '_r', false); m.roughness = 1; }
    if (m.normalMap) m.normalScale = new T.Vector2(0.8, -0.8);
    m.userData.tile = TILE[k]; return m;
  }
  const plain = function (r, metal, o) { return new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: r, metalness: metal || 0 }, o || {})); };
  const S_ = {}; let M;
  function buildMaterials() {
    M = {
      block: surf('block'), slab: surf('slab'), floor: surf('floor'), floor2: surf('floor2'), court: surf('court'), yard: surf('yard'), gravel: surf('gravel'),
      wood: surf('wood'), boards: surf('boards', { roughness: 0.62 }), paint: surf('paint', { roughness: 0.55 }), iron: surf('iron', { roughness: 0.6, metalness: 0.35 }), lino: surf('lino'),
      metal: plain(0.45, 0.25), steel: plain(0.34, 0.55), matte: plain(0.86), cloth: plain(0.95), gloss: plain(0.3), roof: surf('slab'),
      glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      decal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true, opacity: 0.8, depthWrite: false }),
    };
    Object.keys(M).forEach(function (k) { M[k].name = k; });
  }

  // ------------------------------------------------------- geometry helpers
  const colliders = []; G.colliders = colliders;
  let solid2D = [];
  const world = new T.Group(); scene.add(world);
  const parts = {}, tmpC = new T.Color(), V3 = T.Vector3, tmpO = new T.Object3D();
  let region = 'out', OX = 0, OY = 0; // OX and OY shift everything being built, along x and upwards
  const COL = { steel: 0x7d868c, dark: 0x3b4247, black: 0x1b1d20, bar: 0x5d6a72, trim: 0x39515c, wall: 0xffffff, white: 0xe4e1d7, red: 0x93302a, yellow: 0xd2a63a, wood: 0xffffff };
  // every static piece is baked into one mesh per material and area; textures are laid out in world space
  function put(geo, mat, col, o) {
    o = o || {}; const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, ns = o.noShadow || OY > 0, key = region + (OY ? 'u' : '') + '|' + mat + (ns ? '|n' : ''); // upstairs is built lighter and casts no shadows
    const b = parts[key] || (parts[key] = { p: [], n: [], u: [], c: [], mat: mat, ns: ns }), tile = M[mat].userData.tile || 1; tmpC.setHex(col == null ? 0xffffff : col);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + OX, y = p.getY(i) + OY, z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      b.p.push(x, y, z); b.n.push(nx, ny, nz); b.c.push(tmpC.r, tmpC.g, tmpC.b);
      if (o.uv) b.u.push(g.attributes.uv.getX(i) * o.uv, g.attributes.uv.getY(i) * o.uv); else if (ay >= ax && ay >= az) b.u.push(x / tile, z / tile); else if (ax >= az) b.u.push(z / tile, -y / tile); else b.u.push(x / tile, -y / tile);
    }
  }
  function bake() {
    // big pieces are cut into blocks of floor, so what is behind you is not sent to the graphics card
    Object.keys(parts).forEach(function (k) {
      const b = parts[k], n = b.p.length / 9; if (n < 4000 || b.mat === 'roof') return; const ox = /^bb/.test(k) ? -38 : 0, big = /^(blk|bb)/.test(k) ? 1 : 2, cut = {};
      for (let i = 0; i < n; i++) { const a = i * 9, x = (b.p[a] + b.p[a + 3] + b.p[a + 6]) / 3, z = (b.p[a + 2] + b.p[a + 5] + b.p[a + 8]) / 3, q = k + '|#' + Math.floor((x - ox) / (18 * big)) + ',' + Math.floor((z + 27) / (15 * big)), c = cut[q] || (cut[q] = { p: [], n: [], u: [], c: [], mat: b.mat, ns: b.ns }); for (let j = 0; j < 9; j++) { c.p.push(b.p[a + j]); c.n.push(b.n[a + j]); c.c.push(b.c[a + j]); } for (let j = 0; j < 6; j++) c.u.push(b.u[i * 6 + j]); }
      delete parts[k]; Object.assign(parts, cut);
    });
    Object.keys(parts).forEach(function (k) {
      const b = parts[k], g = new T.BufferGeometry(), f = function (a) { return new T.BufferAttribute(new Float32Array(a), 3); };
      g.setAttribute('position', f(b.p)); g.setAttribute('normal', f(b.n)); g.setAttribute('color', f(b.c)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b.u), 2));
      const m = new T.Mesh(g, M[b.mat]), lit = b.mat !== 'glow' && b.mat !== 'decal'; m.castShadow = lit && !b.ns; m.receiveShadow = lit || b.mat === 'decal'; m.name = k; m.matrixAutoUpdate = false; if (b.mat === 'roof') S_.roofs.push(m);
      world.add(m); delete parts[k];
    });
  }
  const move = function (g, x, y, z, rx, ry, rz) { tmpO.position.set(x, y, z); tmpO.rotation.set(rx || 0, ry || 0, rz || 0); tmpO.scale.set(1, 1, 1); tmpO.updateMatrix(); return g.applyMatrix4(tmpO.matrix); };
  function roundBox(w, h, d, r, seg) {
    r = Math.min(r, w / 2, h / 2, d / 2); if (r < 0.004 || OY && Math.min(w, h, d) < 0.12) return new T.BoxGeometry(w, h, d);
    seg = OY ? 1 : seg || 1; const s = seg * 2 + 1, g = new T.BoxGeometry(1, 1, 1, s, s, s).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, hs = 0.5 / s, v = new V3(), q = new V3(), bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.copy(v); q.x -= Math.sign(q.x) * hs; q.y -= Math.sign(q.y) * hs; q.z -= Math.sign(q.z) * hs; q.normalize(); p.setXYZ(i, bx * Math.sign(v.x) + q.x * r, by * Math.sign(v.y) + q.y * r, bz * Math.sign(v.z) + q.z * r); n.setXYZ(i, q.x, q.y, q.z); }
    return g;
  }
  function addCollider(x, y0, z, w, h, d) { x += OX; y0 += OY;
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: y0, maxY: y0 + h, minZ: z - d / 2, maxZ: z + d / 2 });
  }
  // box centered on x,z with its base at y0
  function box(w, h, d, x, y0, z, mat, o) {
    o = o || {}; const r = o.r == null ? Math.min(0.02, Math.min(w, h, d) * 0.3) : o.r;
    put(move(roundBox(w, h, d, r, o.seg), x, y0 + h / 2, z, o.rx, o.ry, o.rz), mat, o.c, { noShadow: o.shadow === false, uv: o.uv });
    if (o.collide) addCollider(x, y0, z, w, h, d);
  }
  const wall = function (w, h, d, x, y0, z, mat, c) { box(w, h, d, x, y0, z, mat || 'block', { r: 0, collide: true, c: c }); };
  function plane(w, d, x, y, z, mat, c, seg) { const g = new T.PlaneGeometry(w, d, seg || 1, seg || 1); put(move(g, x, y, z, -Math.PI / 2), mat, c, { noShadow: true }); }
  function cyl(r, h, x, y0, z, mat, o) {
    o = o || {}; const g = new T.CylinderGeometry(o.r2 == null ? r : o.r2, r, h, OY ? 8 : o.seg || 16, 1, !!o.open); put(move(g, x, y0 + h / 2, z, o.rx, 0, o.rz), mat, o.c, { noShadow: o.shadow === false });
  }
  function pipe(a, b, r, mat, c, seg) { // straight tube between two points
    const p = new V3(a[0], a[1], a[2]), q = new V3(b[0], b[1], b[2]), g = new T.CylinderGeometry(r, r, p.distanceTo(q), OY ? 5 : seg || 10), k = new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), q.clone().sub(p).normalize());
    g.applyQuaternion(k); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); put(g, mat || 'metal', c);
  }
  function tube(pts, r, mat, c, n) { put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], p[1], p[2]); }), false, 'catmullrom', 0.1), OY ? 8 : n || 24, r, OY ? 5 : 10), mat || 'metal', c); }
  function lathe(prof, x, y, z, mat, c, seg) { const g = new T.LatheGeometry(prof.map(function (p) { return new T.Vector2(p[0], p[1]); }), OY ? 9 : seg || 24); put(move(g, x, y, z), mat, c); }
  function sign(text, w, h, x, y, z, rotY, opt) {
    const s = Math.sin(rotY || 0), c = Math.cos(rotY || 0), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: textTex(text, Object.assign({ bg: '#22272b', fg: '#e8e2cf' }, opt || {})), roughness: 0.6 }));
    m.position.set(OX + x + s * 0.035, OY + y, z + c * 0.035); m.rotation.y = rotY || 0; m.receiveShadow = true; world.add(m);
    put(move(roundBox(w + 0.08, h + 0.08, 0.05, 0.012), x, y, z, 0, rotY || 0), 'metal', COL.dark);
  }
  const propM = {}, prop1 = {};
  function prop(id, x, y, z, ry, s, only) { // scanned props
    (prop1[id] = prop1[id] || []).push([x + OX, y + OY, z, ry || 0, s || 1, only]);
  }
  // which room, and which part of it, a small thing belongs to. Anything high up on the hallway side is on an outside wall
  function patch(x, y, z) { const r = roomOf(x, z), k = r === 'hall' && y > 4.35 ? 'out' : r; return k + '|' + (k === 'blk' || k === 'bb' || k === 'out' || k === 'hall' ? Math.floor((x - (k === 'bb' ? -38 : 0)) / 18) + ',' + Math.floor((z + 27) / 15) : 0); }
  function bakeProps() {
    const dec = function (b, C) { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new C(a.buffer); };
    const split = {}; Object.keys(prop1).forEach(function (id) { prop1[id].forEach(function (l) { const k = id + '|' + patch(l[0], l[1], l[2]); (split[k] = split[k] || []).push(l); }); });
    Object.keys(split).forEach(function (sk) { const id = sk.split('|')[0], all = split[sk];
      WD.props[id].forEach(function (p, pi) {
        const list = all.filter(function (l) { return l[5] == null || l[5] === pi; }); if (!list.length || (!p.d && /lamp/.test(id))) return;
        let g = p.g3; if (!g) { const q = dec(p.p, Uint16Array), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = p.lo[i % 3] + q[i] / 65535 * p.s;
        g = p.g3 = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(dec(p.n, Int8Array), 3, true)); g.setAttribute('uv', new T.BufferAttribute(dec(p.u, Float32Array), 2)); g.setIndex(new T.BufferAttribute(dec(p.i, Uint16Array), 1)); }
        const o = { roughness: 0.7 }; if (p.d) o.map = tex(p.d, true); else o.color = 0x222426; if (p.nm) o.normalMap = tex(p.nm, false); if (p.arm) { o.roughnessMap = o.metalnessMap = tex(p.arm, false); o.roughness = 1; o.metalness = 0.9; }
        const m = new T.InstancedMesh(g, propM[p.d] || (propM[p.d] = new T.MeshStandardMaterial(o)), list.length);
        const ox = id === 'metal_trash_can' ? (pi ? 0.567 : -0.44) : 0;
        list.forEach(function (l, i) { tmpO.position.set(l[0] + Math.cos(l[3]) * ox * l[4], l[1], l[2] - Math.sin(l[3]) * ox * l[4]); tmpO.rotation.set(0, l[3], 0); tmpO.scale.setScalar(l[4]); tmpO.updateMatrix(); m.setMatrixAt(i, tmpO.matrix); });
        m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.room = sk.split('|')[1]; m.userData.at = m.boundingSphere.center.clone(); m.userData.r = m.boundingSphere.radius; if (g.boundingSphere.radius < 0.3) m.castShadow = false; world.add(m);
      });
    });
  }
  const barList = []; // [x, y0, z, h]
  const coilList = []; // [x, y, z, rotY]
  function barRun(x0, z0, x1, z1, y0, h) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 0.13));
    for (let i = 0; i <= n; i++) barList.push([OX + x0 + (x1 - x0) * i / n, OY + y0, z0 + (z1 - z0) * i / n, h]);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    [y0 + 0.08, y0 + h * 0.5, y0 + h - 0.08].forEach(function (yy) { box(alongX ? len + 0.06 : 0.05, 0.065, alongX ? 0.05 : len + 0.06, cx, yy, cz, 'metal', { c: COL.bar, r: 0.012 }); });
  }
  const fences = [];
  function fence(x0, z0, x1, z1, h) {
    h = h || 4.2;
    const len = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const g = new T.PlaneGeometry(len, h); for (let i = 0; i < 4; i++) g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * len * 2.6, g.attributes.uv.getY(i) * h * 2.6);
    if (!alongX) g.rotateY(Math.PI / 2); g.translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2); fences.push(g);
    addCollider((x0 + x1) / 2, 0, (z0 + z1) / 2, alongX ? len : 0.2, h, alongX ? 0.2 : len);
    const n = Math.max(1, Math.round(len / 4));
    for (let i = 0; i <= n; i++) {
      const px = x0 + (x1 - x0) * i / n, pz = z0 + (z1 - z0) * i / n; cyl(0.05, h + 0.15, px, 0, pz, 'metal', { c: 0x8e979b, seg: 10 }); lathe([[0, 0.05], [0.055, 0.03], [0.065, 0]], px, h + 0.15, pz, 'metal', 0x8e979b, 10); cyl(0.16, 0.06, px, 0, pz, 'slab', { r2: 0.13, seg: 12 });
      const ox = alongX ? 0 : 0.3, oz = alongX ? 0.3 : 0; pipe([px, h, pz], [px + ox, h + 0.42, pz + oz], 0.018, 'metal', 0x8e979b, 6); pipe([px, h, pz], [px - ox, h + 0.42, pz - oz], 0.018, 'metal', 0x8e979b, 6);
    }
    pipe([x0, h, z0], [x1, h, z1], 0.028, 'metal', 0x8e979b, 8); pipe([x0, 0.06, z0], [x1, 0.06, z1], 0.02, 'metal', 0x8e979b, 6);
    const cn = Math.round(len / 0.34);
    for (let i = 0; i < cn; i++) coilList.push([x0 + (x1 - x0) * (i + 0.5) / cn, h + 0.36, z0 + (z1 - z0) * (i + 0.5) / cn, alongX ? Math.PI / 2 : 0]);
  }
  function table(x, z) { // steel dayroom table with four fixed stools
    const r = Math.PI / 4;
    put(move(roundBox(1.5, 0.05, 1.5, 0.025, 2), x, 0.765, z), 'steel', 0x9aa2a6); put(move(roundBox(1.36, 0.05, 1.36, 0.01), x, 0.725, z), 'metal', COL.dark);
    cyl(0.09, 0.72, x, 0, z, 'metal', { c: COL.bar }); cyl(0.3, 0.03, x, 0, z, 'metal', { c: COL.bar, r2: 0.28, seg: 20 });
    put(move(new T.PlaneGeometry(0.42, 0.42), x, 0.792, z, -Math.PI / 2, 0, r * 2), 'decal', 0x4b5559, { noShadow: true });
    [[1.35, 0], [-1.35, 0], [0, 1.35], [0, -1.35]].forEach(function (o) {
      lathe([[0, 0.055], [0.16, 0.05], [0.195, 0.035], [0.2, 0.01], [0.18, 0], [0, 0]], x + o[0], 0.445, z + o[1], 'steel', 0x9aa2a6, 24);
      pipe([x + o[0], 0.44, z + o[1]], [x + o[0], 0.2, z + o[1]], 0.035, 'metal', COL.bar); pipe([x + o[0], 0.2, z + o[1]], [x, 0.2, z], 0.035, 'metal', COL.bar); lathe([[0, 0.036], [0.036, 0]], x + o[0], 0.2, z + o[1], 'metal', COL.bar, 10);
    });
    addCollider(x, 0, z, 1.7, 0.9, 1.7);
  }
  const glows = [];
  function halo(x, y, z, s, always) { glows.push([x + OX, y + OY, z, s, always]); }
  function lamp(x, z, h) {
    cyl(0.1, h, x, 0, z, 'metal', { c: 0x59636a, r2: 0.065 }); cyl(0.26, 0.4, x, 0, z, 'slab', { r2: 0.22 });
    box(1.7, 0.07, 0.07, x, h, z, 'metal', { c: 0x59636a });
    [-0.6, 0.6].forEach(function (o) { box(0.52, 0.14, 0.34, x + o, h - 0.13, z, 'metal', { c: COL.dark, r: 0.04, seg: 2 }); box(0.44, 0.02, 0.26, x + o, h - 0.145, z, 'glow', { c: 0xfff1d0, shadow: false }); });
    halo(x, h - 0.2, z, 5); addCollider(x, 0, z, 0.3, h, 0.3);
  }
  function tubeLight(x, y, z, len, alongZ) { // fluorescent batten
    const w = alongZ ? 0.24 : len, d = alongZ ? len : 0.24; box(w, 0.07, d, x, y, z, 'matte', { c: 0xd9d8d0, r: 0.02, shadow: false });
    [-0.05, 0.05].forEach(function (o) { put(move(new T.CylinderGeometry(0.018, 0.018, len * 0.94, 8), x + (alongZ ? o : 0), y - 0.02, z + (alongZ ? 0 : o), alongZ ? Math.PI / 2 : 0, 0, alongZ ? 0 : Math.PI / 2), 'glow', 0xfffbee, { noShadow: true }); });
    halo(x, y - 0.1, z, 1.5, true);
  }
  function wainscot(w, d, x, z, face, c) { // painted lower band on inside walls
    const g = new T.PlaneGeometry(face % 2 ? d : w, 1.25); move(g, x, 0.625, z, 0, face * Math.PI / 2); put(g, 'paint', c || 0xffffff, { noShadow: true });
    const l = new T.PlaneGeometry(face % 2 ? d : w, 0.05); move(l, x, 1.275, z, 0, face * Math.PI / 2); put(l, 'matte', 0x2e444c, { noShadow: true });
    const k = roundBox(face % 2 ? 0.02 : w, 0.11, face % 2 ? d : 0.02, 0.006); move(k, x, 0.055, z); put(k, 'matte', 0x24282b, { noShadow: true });
  }
  function windowSlit(x, y, z, w, h, face) { // frosted daylight window with bars
    const s = Math.sin(face * Math.PI / 2), c = Math.cos(face * Math.PI / 2);
    const g = new T.PlaneGeometry(w, h); move(g, OX + x + s * 0.012, OY + y, z + c * 0.012, 0, face * Math.PI / 2); (S_.win = S_.win || []).push(g);
    const f = roundBox(w + 0.14, 0.09, 0.12, 0.015); move(f, x, y - h / 2 - 0.03, z, 0, face * Math.PI / 2); put(f, 'slab', 0xffffff);
    const f2 = roundBox(w + 0.14, 0.06, 0.08, 0.012); move(f2, x, y + h / 2 + 0.02, z, 0, face * Math.PI / 2); put(f2, 'metal', COL.bar);
    for (let i = 0, n = Math.max(1, Math.round(w / 0.16)); i <= n; i++) { const o = (i / n - 0.5) * w; barList.push([OX + x + c * o + s * 0.05, OY + y - h / 2, z - s * o + c * 0.05, h]); }
  }
  function mattress(x, y, z, c1, c2, s, made) {
    box(0.92, 0.13, 2.0, x, y, z, 'cloth', { c: c1, r: 0.05, seg: 2 });
    const g = roundBox(0.6, 0.11, 0.36, 0.05, 2); move(g, x, y + 0.17, z - 0.76, 0.06); put(g, 'cloth', 0xd9d6cc);
    // blanket: a soft sheet with folds
    const w = 0.98, d = made ? 1.35 : 1.05, b = new T.PlaneGeometry(w + 0.16, d, OY ? 8 : 16, OY ? 8 : 22), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), e = Math.max(0, Math.abs(u) - 0.45); p.setZ(i, 0.012 + 0.012 * Math.sin(u * 13 + v * 7 + x) + 0.01 * Math.sin(v * 19 - u * 5 + z) - e * e * 24); p.setX(i, Math.sign(u) * Math.min(Math.abs(u), 0.475 + e * 0.12)); }
    b.computeVertexNormals(); move(b, x, y + 0.135, z + 0.98 - d / 2, -Math.PI / 2); M.cloth.side = T.DoubleSide; put(b, 'cloth', c2);
    const fold = roundBox(0.97, 0.05, 0.2, 0.024, 2); move(fold, x, y + 0.155, z + 0.98 - d); put(fold, 'cloth', made ? 0xd2cfc4 : c2);
  }
  function books(x, y, z, len, alongZ, dir, rnd) { // row of individual books
    const P = [0x6e2b2a, 0x2c4568, 0x3b5d42, 0xa4803a, 0x51385f, 0x8a8474, 0x2b2c31, 0x99522c, 0x47616b, 0xbdb5a0]; let p = 0;
    while (p < len - 0.03) { const t = 0.018 + rnd() * 0.034, h = 0.19 + rnd() * 0.1, d = 0.14 + rnd() * 0.05; if (rnd() < 0.06) { p += 0.06; continue; }
      const lean = rnd() < 0.08 ? 0.16 : 0, g = new T.BoxGeometry(alongZ ? d : t, h, alongZ ? t : d); move(g, x + (alongZ ? dir * 0.02 : p + t / 2), y + h / 2, z + (alongZ ? p + t / 2 : dir * 0.02), alongZ ? lean : 0, 0, alongZ ? 0 : -lean); put(g, 'matte', P[(rnd() * P.length) | 0], { noShadow: true }); p += t + 0.002; }
  }
  function shelfUnit(w, h, d, x, z, rnd) { // open bookcase
    const aZ = d > w, L = aZ ? d : w, D = aZ ? w : d, both = D > 0.55 && Math.abs(x) < 47 && z > -7;
    const bx = function (l, hh, dd, o, y, off) { if (aZ) box(dd, hh, l, x + off, y, z + o, 'wood'); else box(l, hh, dd, x + o, y, z + off, 'wood'); };
    const n = Math.max(2, Math.round(L / 1.2)), rows = Math.floor((h - 0.1) / 0.42);
    for (let i = 0; i <= n; i++) bx(0.04, h, D, (i / n - 0.5) * (L - 0.04), 0, 0);
    for (let r = 0; r <= rows; r++) bx(L, 0.035, D, 0, 0.06 + r * (h - 0.1) / rows, 0);
    if (!both) bx(L, h, 0.02, 0, 0, (aZ ? (x < -40 ? -1 : 1) : -1) * (D / 2 - 0.02)); else bx(L, h, 0.02, 0, 0, 0);
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) (both ? [1, -1] : [aZ ? 1 : 1]).forEach(function (s) {
      const y = 0.1 + r * (h - 0.1) / rows, o = (i / n - 0.5) * (L - 0.04) + 0.03, off = both ? s * D * 0.27 : s * 0.1;
      if (aZ) books(x + off, y, z + o, L / n - 0.07, true, s, rnd); else books(x + o, y, z + off, L / n - 0.07, false, s, rnd);
    });
    addCollider(x, 0, z, w, h, d);
  }
  function chair(x, z, ry) {
    const s = Math.sin(ry), c = Math.cos(ry), P = function (a, y, b) { return [x + a * c + b * s, y, z - a * s + b * c]; };
    const sh = 0x56423a; let g = roundBox(0.42, 0.035, 0.42, 0.017, 2); move(g, x, 0.45, z, 0, ry); put(g, 'gloss', sh);
    g = roundBox(0.42, 0.34, 0.03, 0.014, 2); const q = P(0, 0.76, -0.215); move(g, q[0], q[1], q[2], 0, ry); put(g, 'gloss', sh);
    [-1, 1].forEach(function (k) { tube([P(k * 0.2, 0, 0.22), P(k * 0.19, 0.44, 0.17), P(k * 0.19, 0.44, -0.18), P(k * 0.19, 0.9, -0.24)], 0.012, 'steel', 0xa3abaf, 14); tube([P(k * 0.2, 0, -0.24), P(k * 0.19, 0.42, -0.1)], 0.012, 'steel', 0xa3abaf, 4); });
  }
  function toilet(s, x, z) { // steel combination unit: basin on top, bowl facing the cell
    box(0.5, 0.95, 0.42, x + s * 0.02, 0, z + 0.05, 'steel', { c: 0x9aa3a7, r: 0.05, seg: 2 });
    const prof = [[0, 0.02], [0.12, 0.03], [0.16, 0.2], [0.21, 0.36], [0.225, 0.41], [0.205, 0.425], [0.17, 0.4], [0.12, 0.27], [0, 0.22]], g = new T.LatheGeometry(prof.map(function (p) { return new T.Vector2(p[0], p[1]); }), OY ? 11 : 26); g.scale(1.25, 1, 0.92); move(g, x - s * 0.36, 0, z + 0.05); put(g, 'steel', 0xaab2b5);
    lathe([[0.17, 0.03], [0.15, 0.025], [0.11, -0.05], [0, -0.07]], x, 0.945, z + 0.05, 'steel', 0x6f787c); tube([[x + s * 0.17, 0.95, z + 0.05], [x + s * 0.17, 1.09, z + 0.05], [x + s * 0.06, 1.1, z + 0.05], [x + s * 0.04, 1.05, z + 0.05]], 0.012, 'steel', 0xc3c9cb, 14);
    box(0.02, 0.62, 0.4, x + s * 0.27, 1.25, z + 0.05, 'steel', { c: 0xc9d0d3 }); // polished steel mirror
  }
  function rng(a) { return function () { a = (a * 16807) % 2147483647; return a / 2147483647; }; }

  // ------------------------------------------------------------------- world
  // everything goes to the graphics card once, behind the loading screen, so nothing hitches or pops in the first time you see it
  function warm() { const hid = []; scene.traverse(function (o) { if (o.material) [].concat(o.material).forEach(function (m) { ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach(function (k) { if (m[k] && m[k].image) renderer.initTexture(m[k]); }); }); if (!o.visible && !o.isSprite) { o.visible = true; hid.push(o); } }); try { renderer.compile(scene, camera); } catch (e) { console.warn('warm', e); } hid.forEach(function (o) { o.visible = false; }); }
  function buildWorld() {
    S_.roofs = []; const rnd = rng(90210);
    region = 'out'; plane(400, 400, 0, 0, 0, 'gravel', 0xd8cfbd);

    // ===== CELL BLOCKS : interior 36 x 30, three tiers =====
    const H = 10.2, cellblock = function (ox, B) {
    OX = ox; const R = B.r;
    region = R;
    plane(36, 30, 0, 0.02, -27, 'floor');
    region = R + 'x'; wall(37, H, 0.5, 0, 0, -42.25); wall(0.5, H, 30.5, -18.25, 0, -27); wall(0.5, H, 30.5, 18.25, 0, -27);
    wall(16.5, H, 0.5, -10.25, 0, -12.25); wall(16.5, H, 0.5, 10.25, 0, -12.25); wall(4, H - 3, 0.5, 0, 3, -12.25);
    wall(37.5, 0.3, 31, 0, H, -27, 'roof', 0xc9c6be);
    region = R + 'x'; // outside face trim
    box(38, 0.35, 0.7, 0, H + 0.15, -12.2, 'slab', { c: 0xd9d5ca }); box(38, 0.18, 0.12, 0, 0, -11.96, 'slab', { c: 0x9d9a92 });
    [-17.6, -9.5, 9.5, 17.6].forEach(function (x) { box(0.6, H + 0.1, 0.25, x, 0, -11.9, 'slab', { c: 0xd9d5ca }); });
    [-13.5, -5.5, 5.5, 13.5].forEach(function (x) { windowSlit(x, 7.6, -11.99, 2.2, 0.9, 0); });
    [-2.11, 2.11].forEach(function (x) { box(0.28, 3.1, 0.66, x, 0, -12.25, 'metal', { c: COL.trim }); }); box(4.56, 0.26, 0.7, 0, 2.97, -12.25, 'metal', { c: COL.trim }); // door frames stand proud of the wall ends: two surfaces in the same place flicker
    prop('industrial_wall_lamp', -2.9, 3.1, -11.99, 0, 1.3); prop('industrial_wall_lamp', 2.9, 3.1, -11.99, 0, 1.3); halo(-2.9, 3.1, -11.8, 2.2); halo(2.9, 3.1, -11.8, 2.2);
    region = R;
    sign(B.name, 3, 0.56, 0, 3.55, -11.96, 0); if (B.k === 'A') sign('HARLAN CREEK UNIT  ·  TDCJ', 9, 0.9, 0, 6.1, -11.96, 0, { w: 1024, font: '600 50px' });
    wainscot(26, 0, 0, -41.985, 0); wainscot(16.4, 0, -10.2, -12.515, 2); wainscot(16.4, 0, 10.2, -12.515, 2);
    [-9.6, -5.6, 5.6, 9.6].forEach(function (x) { windowSlit(x, 5.3, -41.99, 2.4, 1.1, 0); });
    // painted walking lanes
    [-10.2, 10.2].forEach(function (x) { plane(0.1, 28.5, x, 0.026, -27, 'decal', 0xd9ad3c); }); plane(20.4, 0.1, 0, 0.026, -41.2, 'decal', 0xd9ad3c); [-6.2, 6.2].forEach(function (x) { plane(8, 0.1, x, 0.026, -12.8, 'decal', 0xd9ad3c); });
    // roof trusses, duct, conduit
    for (let i = 0; i < 6; i++) { const z = -39.5 + i * 5; box(36, 0.12, 0.2, 0, H - 0.14, z, 'metal', { c: 0x6c7478 }); box(23, 0.08, 0.14, 0, H - 0.7, z, 'metal', { c: 0x6c7478 }); for (let k = -5; k <= 5; k++) pipe([k * 2.2 - 1.1, H - 0.66, z], [k * 2.2, H - 0.12, z], 0.025, 'metal', 0x6c7478, 6), pipe([k * 2.2 + 1.1, H - 0.66, z], [k * 2.2, H - 0.12, z], 0.025, 'metal', 0x6c7478, 6); }
    [-3.2, 3.2].forEach(function (x) { put(move(new T.CylinderGeometry(0.34, 0.34, 29, 24), x, H - 0.5, -27, Math.PI / 2), 'iron', 0xffffff); for (let i = 0; i < 9; i++) put(move(new T.CylinderGeometry(0.37, 0.37, 0.07, 24), x, H - 0.5, -40 + i * 3.3, Math.PI / 2), 'metal', 0x9ba2a5); });

    [-1, 1].forEach(function (s) {
      // upper tier slab + rail
      [0, 3.2].forEach(function (U) {
        box(6.5, 0.25, 29.6, s * 14.75, 3.2 + U, -27.25, 'slab', { r: 0 }); addCollider(s * 14.75, 3.2 + U, -27, 6.5, 0.25, 30);
        box(0.1, 0.3, 29.5, s * 11.47, 3.17 + U, -27.25, 'metal', { c: COL.yellow }); box(0.04, 0.12, 29.5, s * 11.5, 3.45 + U, -27.25, 'metal', { c: COL.bar });
        const zE = s < 0 ? -15 : -12.5; [3.8, 4.12, 4.45].forEach(function (y, i) { pipe([s * 11.5, y + U, -40.6], [s * 11.5, y + U, zE], i === 2 ? 0.032 : 0.018, 'metal', COL.bar, 8); });
        for (let i = 0; i <= 13; i++) { const z = -40.6 + i * (zE + 40.6) / 13; pipe([s * 11.5, 3.45 + U, z], [s * 11.5, 4.45 + U, z], 0.026, 'metal', COL.bar, 6); }
        for (let i = 0; i <= 5; i++) box(0.12, 2.95, 0.12, s * 11.62, 3.45 + U, Math.min(-12.7, Math.max(-41.8, -42 + i * 6)), 'metal', { c: COL.trim, r: 0 });
      });
      for (let i = 0; i <= 5; i++) { const z = Math.min(-12.7, Math.max(-41.8, -42 + i * 6)); box(0.24, 3.2, 0.24, s * 11.62, 0, z, 'paint', { c: 0xf0f0f0, r: 0.03 }); box(0.4, 0.12, 0.4, s * 11.62, 0, z, 'matte', { c: 0x2c3134 }); }
      for (let k = 0; k < 5; k++) {
        const z0 = -42 + 6 * k, zc = z0 + 3, xf = s * 13;
        [0, 3.45, 6.65].forEach(function (U, f) { OY = U; const ht = f ? 2.95 : 3.2, up = f > 0, shut = up && B.k === 'B'; // B-Block's upper men are G5: their doors stay shut
        if (k > 0 || up) wall(5, ht, 0.25, s * 15.5, 0, z0 + (k ? 0 : 0.05)); if (up && k === 4) wall(5, ht, 0.1, s * 15.5, 0, z0 + 5.98); if (up) { wall(0.1, ht, 6, s * 17.96, 0, zc); plane(4.9, 5.8, s * 15.5, 0.012, zc, 'floor', 0xe2dfd6); } if (f === 2) box(5.2, 0.12, 5.97, s * 15.4, ht, zc, 'slab', { r: 0 });
        barRun(xf, z0 + 0.1, xf, zc - 0.75, 0, ht); barRun(xf, zc + 0.75, xf, z0 + 5.9, 0, ht);
        addCollider(xf, 0, (z0 + zc - 0.75) / 2, 0.16, ht, zc - 0.75 - z0); addCollider(xf, 0, (zc + 0.75 + z0 + 6) / 2, 0.16, ht, z0 + 6 - zc - 0.75);
        barRun(xf, zc - 0.75, xf, zc + 0.75, 2.25, ht - 2.25);
        box(0.12, 0.16, 5.9, xf, 2.24, zc, 'metal', { c: COL.trim }); // door track housing
        [-0.78, 0.78].forEach(function (o) { box(0.12, 2.3, 0.08, xf, 0, zc + o, 'metal', { c: COL.trim }); });
        if (!up) doorSpecs.push([B.k, OX + xf + s * 0.12, zc]); else { const o = shut ? -0.7 : 0.8; barRun(xf + s * 0.12, zc + o, xf + s * 0.12, zc + o + 1.4, 0.05, 2.15); box(0.09, 0.26, 0.2, xf + s * 0.12, 0.95, zc + o + 0.15, 'metal', { c: 0x9a7f3c }); if (shut) addCollider(xf, 0, zc, 0.16, 2.3, 1.6); }
        // ---- cell
        const bx = s * 17.25, bz = z0 + 1.35, wc = [0xffffff, 0xf3efe2, 0xe8efe9][(k + f) % 3];
        wainscot(0, 5.75, s * 17.985, zc, s > 0 ? 3 : 1, wc); wainscot(4.9, 0, s * 15.5, z0 + (k ? 0.14 : 0.015), 0, wc); wainscot(4.9, 0, s * 15.5, z0 + (k < 4 ? 5.86 : 5.985), 2, wc);
        [0.34, 1.42].forEach(function (y, u) {
          box(1.02, 0.05, 2.12, bx, y + 0.03, bz, 'metal', { c: COL.trim }); [-1.05, 1.05].forEach(function (o) { box(1.02, 0.13, 0.04, bx, y, bz + o, 'metal', { c: COL.trim }); }); box(0.04, 0.13, 2.12, bx - s * 0.5, y, bz, 'metal', { c: COL.trim });
          mattress(bx, y + 0.08, bz, 0x6e7a72, [0x7c7a5f, 0x5f6e78, 0x7a5f56, 0x64705c][(k * 2 + u + f + (s > 0 ? 1 : 0)) % 4], s, (k + u + f) % 2 === 0);
        });
        [[-0.5, -1.05], [0.5, -1.05], [-0.5, 1.05], [0.5, 1.05]].forEach(function (o) { box(0.055, 1.95, 0.055, bx + o[0], 0, bz + o[1], 'metal', { c: COL.trim }); });
        for (let i = 0; i < 4; i++) pipe([bx - s * 0.52, 0.55 + i * 0.27, bz + 0.62], [bx - s * 0.52, 0.55 + i * 0.27, bz + 1.02], 0.012, 'metal', COL.trim, 6);
        addCollider(bx, 0, bz, 1.1, 1.9, 2.2);
        toilet(s, s * 17.6, z0 + 5.4); addCollider(s * 17.6, 0, z0 + 5.5, 0.55, 0.85, 0.55);
        box(0.6, 0.04, 1.1, s * 17.62, 0.76, z0 + 3.9, 'steel', { c: 0x8d969a }); pipe([s * 17.9, 0.45, z0 + 3.5], [s * 17.4, 0.75, z0 + 3.5], 0.015, 'metal', COL.bar); pipe([s * 17.9, 0.45, z0 + 4.3], [s * 17.4, 0.75, z0 + 4.3], 0.015, 'metal', COL.bar); // desk
        addCollider(s * 17.55, 0, z0 + 3.9, 0.6, 0.8, 1.1);
        lathe([[0, 0.45], [0.15, 0.445], [0.175, 0.42], [0.16, 0.4], [0.03, 0.39], [0.03, 0.03], [0.14, 0.01], [0.14, 0]], s * 16.9, 0, z0 + 3.9, 'steel', 0x8d969a);
        box(0.24, 0.03, 0.95, s * 17.86, 1.55, z0 + 3.9, 'metal', { c: COL.trim }); books(s * 17.86, 1.585, z0 + 3.5, 0.3 + rnd() * 0.45, true, -s, rnd);
        lathe([[0, 0], [0.035, 0], [0.04, 0.09], [0.036, 0.09], [0.03, 0.01]], s * 17.6, 0.8, z0 + 3.55, 'gloss', [0xb9472f, 0xd8d4c6, 0x3f6f8a][(k + f) % 3], 14); box(0.16, 0.03, 0.22, s * 17.55, 0.8, z0 + 4, 'matte', { c: 0xe6e0cf, ry: 0.3 });
        // letters and photos taped to the wall
        for (let i = 0; i < 6; i++) { const q = new T.PlaneGeometry(0.1 + rnd() * 0.09, 0.13 + rnd() * 0.07); move(q, s * 17.975, 1.35 + rnd() * 0.55, z0 + 2.65 + rnd() * 0.65, 0, -s * Math.PI / 2, (rnd() - 0.5) * 0.2); put(q, 'matte', [0xe9e2cf, 0xc4a884, 0x7d95a3, 0xd9c9a9, 0x9a6f5a][(rnd() * 5) | 0], { noShadow: true }); }
        windowSlit(s * 17.99, 2.45, z0 + 4.4, 1.1, 0.28, s > 0 ? 3 : 1);
        box(0.42, 0.06, 0.2, s * 15.6, ht - 0.07, zc, 'matte', { c: 0xd9d8d0, shadow: false }); box(0.36, 0.015, 0.15, s * 15.6, ht - 0.08, zc, 'glow', { c: 0xfff3d9, shadow: false }); if (!up) halo(s * 15.6, 3.08, zc, 1.1, true);
        put(move(roundBox(0.06, 0.42, 0.7, 0.012), xf - s * 0.1, 2.72, zc), 'metal', COL.dark); sign((B.k === 'B' ? 'B' : '') + (s < 0 ? 'W-' : 'E-') + (up ? (f + 1) * 10 + k + 1 : k + 1), 0.7, 0.32, xf - s * 0.13, 2.72, zc, s < 0 ? Math.PI / 2 : -Math.PI / 2, { w: 128, h: 64, font: '700 40px', bg: '#2c3338' });
        if (up) lived(B.k + s + k + f, s, z0, rnd);
        OY = 0; });
      }
    });
    // dayroom
    [[-5, -34], [5, -34], [-5, -24], [5, -24]].forEach(function (p) { table(p[0], p[1]); });
    box(2.3, 0.06, 0.5, 0, 1.6, -41.75, 'metal', { c: COL.dark }); [-0.9, 0.9].forEach(function (o) { pipe([o, 1.15, -41.98], [o, 1.6, -41.55], 0.02, 'metal', COL.dark); });
    box(2.2, 1.3, 0.1, 0, 1.7, -41.7, 'gloss', { c: COL.black, r: 0.03, seg: 2 });
    { // television picture
      const k = mk2d(256, 144), x = k[1], g = x.createLinearGradient(0, 0, 0, 144); g.addColorStop(0, '#5f8fc0'); g.addColorStop(0.6, '#c7b98f'); g.addColorStop(0.61, '#4f7a44'); g.addColorStop(1, '#335a30'); x.fillStyle = g; x.fillRect(0, 0, 256, 144);
      x.fillStyle = '#e9e4d8'; for (let i = 0; i < 7; i++) { x.fillRect(20 + i * 33, 86 + (i % 3) * 14, 7, 17); x.fillStyle = i % 2 ? '#8e2f2b' : '#e9e4d8'; } x.fillStyle = 'rgba(12,16,28,.85)'; x.fillRect(0, 120, 256, 24); x.fillStyle = '#fff'; x.font = '700 15px Arial'; x.fillText('4TH QTR   HOU 21   DAL 24', 12, 137);
      const m = new T.Mesh(new T.PlaneGeometry(2.04, 1.15), new T.MeshBasicMaterial({ map: canvasTex(k[0]) })); m.position.set(OX, 2.35, -41.645); world.add(m); halo(0, 2.35, -41.5, 3, true);
    }
    for (let i = 0; i < 3; i++) prop('korean_public_payphone_01', 6 + i * 1.1, 1.05, -12.63, Math.PI, 0.9), box(0.04, 1.5, 0.55, 6.55 + i * 1.1, 0.75, -12.78, 'steel', { c: 0x8d969a });
    prop('metal_office_desk', -6, 0, -14.2, Math.PI, 1.08); addCollider(-6, 0, -14.2, 2.2, 1.05, 0.9); prop('Television_01', -5.4, 0.85, -14.2, Math.PI, 0.72); box(0.24, 0.02, 0.32, -6.2, 0.86, -14.2, 'matte', { c: 0xe2dcc9, ry: 0.2 }); box(0.23, 0.02, 0.3, -6.5, 0.86, -14.1, 'matte', { c: 0x7a3a30, ry: -0.3 });
    sign('OFFICER STATION  ·  NO INMATES PAST LINE', 2.8, 0.3, -6, 2.1, -12.53, Math.PI, { w: 1024, h: 110, font: '600 52px', bg: '#7a2e2e' });
    sign('NO RUNNING ON THE TIER', 2.4, 0.3, 5.4, 2.35, -41.96, 0, { w: 768, h: 96, bg: '#c49a35', fg: '#1d1a12' }); sign('PHONES  ·  15 MINUTES  ·  CALLS ARE RECORDED', 3, 0.26, 7.3, 2.62, -12.53, Math.PI, { w: 1024, h: 90, font: '600 46px' });
    prop('korean_fire_extinguisher_01', -3.1, 0, -12.8, Math.PI, 0.9); prop('WetFloorSign_01', 7.2, 0.02, -39.4, 0.6, 1); prop('metal_trash_can', 9.5, 0.02, -13.2, 0.4, 0.85, 0); prop('metal_trash_can', -4.6, 0.02, -41.4, 2, 0.85, 1);
    prop('security_camera_01', -9.8, 5.9, -12.8, 2.6, 1.2); prop('security_camera_01', 9.8, 5.9, -41.7, -0.6, 1.2);
    for (let i = 0; i < 4; i++) { tubeLight(0, H - 0.9, -39 + i * 8, 3.6); tubeLight(-7.5, H - 0.9, -39 + i * 8, 2.4); tubeLight(7.5, H - 0.9, -39 + i * 8, 2.4); }
    // stairs to the tiers, and the shower stalls at the back
[0, 3.45].forEach(function (y0, f) { // a switchback: up along the dayroom side, turn on the landing, back along the wall
      const rise = f ? 1.6 : 1.725, step = function (x, y, z) { box(0.34, 0.05, 1.16, x, y - 0.05, z, 'metal', { c: 0x59636a, r: 0 }); box(0.04, 0.06, 1.16, x + (z < -13.7 ? -0.17 : 0.17), y - 0.055, z, 'metal', { c: COL.yellow, r: 0 }); };
      for (let i = 0; i < 9; i++) { step(-11.23 + i * 0.345, y0 + (i + 1) * rise / 10, -14.38); step(-8.47 - i * 0.345, y0 + rise + (i + 1) * rise / 10, -13.12); }
      box(1.4, 0.12, 2.5, -7.6, y0 + rise - 0.12, -13.72, 'metal', { c: 0x59636a, r: 0 }); [[-6.965, -14.905], [-6.965, -12.57], [-8.3, -14.905]].forEach(function (q) { box(0.1, y0 + rise - 0.01, 0.1, q[0], 0, q[1], 'metal', { c: COL.trim, r: 0 }); });
      const rail = function (a, b, y1, y2, z) { [0.5, 1].forEach(function (h, i) { pipe([a, y1 + h, z], [b, y2 + h, z], i ? 0.028 : 0.016, 'metal', i ? COL.yellow : COL.bar, 8); }); pipe([a, y1 - 0.08, z], [b, y2 - 0.08, z], 0.05, 'metal', COL.trim); [0, 0.5, 1].forEach(function (t) { const x = a + (b - a) * t, y = y1 + (y2 - y1) * t; pipe([x, y - 0.05, z], [x, y + 1, z], 0.02, 'metal', COL.bar, 6); }); };
      rail(-11.35, -8.3, y0, y0 + rise, -14.96); rail(-11.35, -8.3, y0, y0 + rise, -13.78); rail(-8.3, -11.35, y0 + rise, y0 + rise * 2, -13.7); rail(-8.3, -6.95, y0 + rise, y0 + rise, -14.96); [0.5, 1].forEach(function (h) { pipe([-6.95, y0 + rise + h, -14.96], [-6.95, y0 + rise + h, -12.52], 0.025, 'metal', COL.yellow, 8); });
    });
    const guard = function (x, y0, z, w, h, d) { addCollider(x, y0, z, w, h, d); colliders[colliders.length - 1].noCam = true; }; // stops feet, not the camera
    guard(-9.1, 0, -14.98, 4.4, 9, 0.08); guard(-9.8, 0, -13.75, 2.9, 9, 0.08); guard(-6.92, 0, -13.7, 0.08, 9, 2.6); guard(-11.3, 0, -13.1, 0.1, 1.2, 1.2); box(0.05, 1.1, 1.15, -11.3, 0, -13.1, 'metal', { c: COL.trim });
    [3.45, 6.65].forEach(function (y, f) { // catwalk along the back joins the two sides; railings keep you on the tier
      box(23.2, 0.2, 1.4, 0, y - 0.2, -41.3, 'slab', { r: 0 }); addCollider(0, y - 0.25, -41.3, 23, 0.2, 1.4); box(23, 0.25, 0.08, 0, y - 0.24, -40.58, 'metal', { c: COL.yellow }); [0.35, 0.67, 1].forEach(function (h, i) { pipe([-11.5, y + h, -40.6], [11.5, y + h, -40.6], i === 2 ? 0.032 : 0.018, 'metal', COL.bar, 8); }); for (let i = 0; i <= 12; i++) pipe([-11.5 + i * 1.917, y, -40.6], [-11.5 + i * 1.917, y + 1, -40.6], 0.024, 'metal', COL.bar, 6);
      guard(0, y, -40.6, 23, 1.1, 0.08); guard(-11.5, y, -27.8, 0.08, 1.1, 25.6); guard(11.5, y, -26.5, 0.08, 1.1, 28.2); if (f) guard(-11.4, y, -14.38, 0.08, 1.1, 1.2);
    });
    { const ry = 6.65; [0.5, 1].forEach(function (h) { pipe([-11.4, ry + h, -14.98], [-11.4, ry + h, -13.78], 0.025, 'metal', COL.yellow, 8); }); }
    sign('STAIRS', 1.1, 0.26, -11.36, 2.7, -14.4, -Math.PI / 2, { w: 256, h: 64, font: '700 44px' });
    for (let i = 0; i <= 3; i++) box(0.12, 1.9, 1.5, -9.9 + i * 1.45, 0, -41.2, 'block', { c: 0xd9e4e4, r: 0, collide: true }); for (let i = 0; i < 3; i++) { const x = -9.18 + i * 1.45; plane(1.3, 1.5, x, 0.035, -41.2, 'lino', 0xb9cdd0); pipe([x, 2.2, -41.95], [x, 2.2, -41.6], 0.018, 'steel', 0xb7bdbf); lathe([[0, 0.05], [0.03, 0.05], [0.07, 0], [0, 0]], x, 2.12, -41.6, 'steel', 0xb7bdbf, 14); }
    sign('SHOWERS', 1.3, 0.26, -7.7, 2.62, -41.96, 0, { w: 384, h: 80, font: '700 46px' });
    OX = 0; };
    cellblock(0, { k: 'A', r: 'blk', name: 'A-BLOCK' }); cellblock(-38, { k: 'B', r: 'bb', name: 'B-BLOCK  ·  G4 / G5' });

    // ===== YARD : x -28..28, z -12..30 =====
    region = 'yard';
    plane(56, 42, 0, 0.015, 9, 'yard', 0xdcd6cc); plane(14, 9, 15, 0.03, 19, 'court');
    [[14, 0.08, 15, 14.6], [14, 0.08, 15, 23.4], [0.08, 8.8, 8.1, 19], [0.08, 8.8, 21.9, 19], [0.08, 8.8, 15, 19], [4.9, 0.07, 19.4, 17.2], [4.9, 0.07, 19.4, 20.8], [0.07, 3.6, 16.95, 19]].forEach(function (l) { plane(l[0], l[1], l[2], 0.036, l[3], 'decal', 0xe9e6da); });
    put(move(new T.RingGeometry(1.75, 1.83, 40, 1, 0, Math.PI), 16.95, 0.037, 19, -Math.PI / 2, 0, Math.PI / 2), 'decal', 0xe9e6da, { noShadow: true });
    cyl(0.11, 3.5, 22.9, 0, 19, 'metal', { c: 0x59636a, r2: 0.09 }); addCollider(22.6, 0, 19, 0.3, 3.4, 0.3); tube([[22.9, 3.2, 19], [22.6, 3.5, 19], [22.25, 3.4, 19]], 0.05, 'metal', 0x59636a, 10); pipe([22.9, 2.6, 19], [22.26, 3.0, 19], 0.03, 'metal', 0x59636a);
    box(0.06, 1.05, 1.75, 22.2, 2.8, 19, 'gloss', { c: 0xe4e1d6, r: 0.02 }); [[0.05, 1.78, 2.79], [0.05, 1.78, 3.81]].forEach(function (b) { box(0.07, b[0], b[1], 22.19, b[2], 19, 'gloss', { c: COL.red }); }); [[18.8], [19.2]].forEach(function (z) { box(0.07, 0.45, 0.04, 22.185, 3.05, z[0] + (z[0] < 19 ? -0.1 : 0.1), 'gloss', { c: COL.red }); }); box(0.07, 0.04, 0.64, 22.185, 3.48, 19, 'gloss', { c: COL.red });
    put(move(new T.TorusGeometry(0.235, 0.013, 10, 32), 21.85, 3.05, 19, Math.PI / 2), 'metal', 0xc4512c); box(0.14, 0.05, 0.16, 22.12, 3.02, 19, 'metal', { c: 0xc4512c });
    for (let i = 0; i < 10; i++) for (let k = 0; k < 2; k++) { const p = []; for (let j = 0; j <= 4; j++) { const a = (i + (k ? 1 : -1) * j * 0.5) / 10 * 6.2832, r = 0.235 - 0.035 * j + (j === 4 ? 0.03 : 0); p.push([21.85 + Math.cos(a) * r, 3.04 - j * 0.105, 19 + Math.sin(a) * r]); } tube(p, 0.004, 'cloth', 0xe8e4da, 5); }
    fence(-28, 30, -2, 30); fence(2, 30, 28, 30); fence(-28, 12, -28, 30); fence(28, 12, 28, 30);
    // picnic tables: separate planks on bent steel frames
    [[-9, 4], [9, 4]].forEach(function (p) {
      for (let i = 0; i < 5; i++) box(2.3, 0.045, 0.17, p[0], 0.735, p[1] - 0.37 + i * 0.185, 'wood', { c: [0xffe6c8, 0xf3d9b8, 0xffecd2][i % 3], r: 0.01 });
      [-1, 1].forEach(function (s) { [0, 1].forEach(function (i) { box(2.3, 0.045, 0.16, p[0], 0.43, p[1] + s * (0.72 + i * 0.175), 'wood', { c: i ? 0xffe6c8 : 0xf0d6b4, r: 0.01 }); });
        const x = p[0] + s * 0.8; [-1, 1].forEach(function (k) { tube([[x, 0.72, p[1] + k * 0.34], [x, 0.42, p[1] + k * 0.5], [x, 0.0, p[1] + k * 0.72]], 0.028, 'metal', 0x4e585e, 10); }); pipe([x, 0.41, p[1] - 0.95], [x, 0.41, p[1] + 0.95], 0.028, 'metal', 0x4e585e); pipe([x, 0.71, p[1] - 0.42], [x, 0.71, p[1] + 0.42], 0.024, 'metal', 0x4e585e); });
      addCollider(p[0], 0, p[1], 2.2, 0.8, 2.0);
    });
    // weight pit
    plane(10, 8, -19, 0.03, 20, 'court', 0x9a9a9a);
    for (let i = 0; i < 3; i++) {
      const bx = -22 + i * 3; addCollider(bx, 0, 20, 0.45, 0.45, 1.5);
      box(0.34, 0.1, 1.35, bx, 0.42, 20.05, 'gloss', { c: i === 1 ? 0x5c1f1c : 0x23262a, r: 0.045, seg: 2 }); [19.55, 20.55].forEach(function (z) { box(0.05, 0.4, 0.05, bx, 0, z, 'metal', { c: 0x4e585e }); box(0.5, 0.05, 0.05, bx, 0, z, 'metal', { c: 0x4e585e }); }); box(0.06, 0.05, 1.2, bx, 0.38, 20.05, 'metal', { c: 0x4e585e });
      [-0.55, 0.55].forEach(function (o) { box(0.06, 1.14, 0.06, bx + o, 0, 19.5, 'metal', { c: 0x4e585e }); box(0.06, 0.05, 0.7, bx + o, 0, 19.5, 'metal', { c: 0x4e585e }); box(0.05, 0.08, 0.04, bx + o, 1.08, 19.56, 'metal', { c: 0x4e585e }); }); box(1.1, 0.05, 0.05, bx, 0.3, 19.5, 'metal', { c: 0x4e585e });
      barbell(bx, 1.15, 19.5, i !== 1);
      [0, 1, 2].forEach(function (k) { if ((i + k) % 2) plate(bx + 0.9 + k * 0.16, 0.2, 21.4 + k * 0.1, 0.2, 0.25); });
    }
    [-15.6].forEach(function (x) { box(0.5, 0.05, 1.8, x, 0.35, 20, 'metal', { c: 0x4e585e }); box(0.5, 0.05, 1.8, x, 0.75, 20, 'metal', { c: 0x4e585e }); [-0.85, 0.85].forEach(function (o) { box(0.05, 0.8, 0.4, x, 0, 20 + o, 'metal', { c: 0x4e585e }); }); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const z = 19.3 + i * 0.28, y = 0.46 + r * 0.4, q = 0.045 + i * 0.006; pipe([x - 0.14, y, z], [x + 0.14, y, z], 0.014, 'steel', 0xb0b6b8, 8); [-1, 1].forEach(function (s) { put(move(new T.CylinderGeometry(q, q, 0.09, 8), x + s * 0.15, y, z, 0, 0, Math.PI / 2), 'matte', 0x222427); }); } });
    // pull-up bars
    [[-21.2, 10], [-18.8, 10]].forEach(function (p) { cyl(0.055, 2.5, p[0], 0, p[1], 'metal', { c: 0x4e585e }); cyl(0.14, 0.05, p[0], 0, p[1], 'slab'); addCollider(p[0], 0, p[1], 0.2, 2.5, 0.2); });
    pipe([-21.25, 2.45, 10], [-18.75, 2.45, 10], 0.022, 'steel', 0xb0b6b8, 12);
    // bleachers
    for (let i = 0; i < 3; i++) {
      const x = 24.6 + i, h = 0.45 * (i + 1); addCollider(x, 0, 6, 1.0, h, 6);
      [-0.17, 0.17].forEach(function (o) { box(0.3, 0.05, 6, x - 0.12 + o, h - 0.05, 6, 'steel', { c: 0xa8b0b4 }); }); if (i) box(0.42, 0.04, 6, x - 0.62, h - 0.42, 6, 'steel', { c: 0x8d969a });
      for (let k = 0; k < 4; k++) { const z = 3.3 + k * 1.8; box(0.05, h - 0.05, 0.05, x + 0.3, 0, z, 'metal', { c: 0x59636a }); box(0.05, h - 0.05, 0.05, x - 0.4, 0, z, 'metal', { c: 0x59636a }); pipe([x - 0.4, 0.05, z], [x + 0.3, h - 0.05, z], 0.018, 'metal', 0x59636a, 6); }
    }
    lamp(-26, -4, 7); lamp(26, 26, 7); lamp(-26, 26, 7); lamp(6, 28.5, 7);
    prop('metal_trash_can', -6.2, 0.01, 5.4, 1, 0.9, 1); prop('metal_trash_can', 12.2, 0.01, 4.6, 2.2, 0.9, 0); prop('boombox', -16.1, 0.79, 20.35, 1.57, 0.5);
    // dry grass along the fences and in the dirt
    grass(rnd);

    // ===== LIBRARY (west) : x -48..-28, z -8..12 =====
    region = 'lib';
    plane(20, 20, -38, 0.02, 2, 'boards'); shell(-1);
    sign('LIBRARY  ·  CHAPEL  ·  SCHOOL', 5.2, 0.6, -27.94, 3.6, 1.5, Math.PI / 2, { font: '700 46px' });
    shelfUnit(14, 2.6, 0.6, -40, -7.6, rnd); shelfUnit(0.6, 2.6, 15, -47.6, 3, rnd); shelfUnit(0.6, 2.2, 5, -43, 7.5, rnd); shelfUnit(0.6, 2.2, 5, -39.5, 7.5, rnd);
    [[-34, 8], [-41, -2.5]].forEach(function (p) {
      box(2.4, 0.05, 1.2, p[0], 0.75, p[1], 'wood', { r: 0.02 }); box(2.2, 0.08, 1.0, p[0], 0.67, p[1], 'wood'); [[-1.05, -0.45], [1.05, -0.45], [-1.05, 0.45], [1.05, 0.45]].forEach(function (o) { box(0.07, 0.7, 0.07, p[0] + o[0], 0, p[1] + o[1], 'wood'); });
      addCollider(p[0], 0, p[1], 2.4, 0.8, 1.2); prop('book_encyclopedia_set_01', p[0] - 0.95, 0.8, p[1] + 0.1, 0.2, 0.9);
      // open book under a reading lamp
      [-1, 1].forEach(function (s) { const g = roundBox(0.16, 0.018, 0.23, 0.006); move(g, p[0] + 0.3 + s * 0.08, 0.815, p[1] - 0.15, 0, 0.1, s * 0.09); put(g, 'matte', 0xe8e0cb); });
      cyl(0.08, 0.02, p[0] + 0.85, 0.8, p[1], 'gloss', { c: 0x2d3a31 }); tube([[p[0] + 0.85, 0.81, p[1]], [p[0] + 0.85, 1.1, p[1]], [p[0] + 0.72, 1.18, p[1]]], 0.01, 'steel', 0xb79a55, 12); lathe([[0.02, 0.07], [0.05, 0.06], [0.1, 0], [0.095, 0], [0.045, 0.052]], p[0] + 0.7, 1.1, p[1], 'gloss', 0x2f5a42); halo(p[0] + 0.7, 1.1, p[1], 0.8, true);
    });
    [[-34.6, 7.05, 0], [-33.4, 7.05, 0.2], [-41.6, -3.45, 0], [-40.4, -3.45, -0.15]].forEach(function (c) { chair(c[0], c[1], c[2]); });
    // book cart
    [0.12, 0.55, 0.95].forEach(function (y) { box(0.46, 0.03, 0.96, -34.3, y, -4.6, 'metal', { c: COL.trim }); if (y < 0.9) books(-34.3, y + 0.03, -5.04, 0.86, true, 1, rnd); }); books(-34.3, 0.98, -5.04, 0.6, true, 1, rnd); [[-0.21, -0.46], [0.21, -0.46], [-0.21, 0.46], [0.21, 0.46]].forEach(function (o) { pipe([-34.3 + o[0], 0.05, -4.6 + o[1]], [-34.3 + o[0], 1.12, -4.6 + o[1]], 0.014, 'steel', 0xa3abaf, 8); put(move(new T.CylinderGeometry(0.045, 0.045, 0.025, 14), -34.3 + o[0], 0.045, -4.6 + o[1], 0, 0, Math.PI / 2), 'matte', 0x202224); });
    addCollider(-34.3, 0, -4.6, 0.5, 1.0, 1.0);
    // chapel corner
    box(0.12, 1.5, 0.06, -35.5, 2.0, 11.95, 'wood', { c: 0xffd9a8 }); box(0.85, 0.12, 0.06, -35.5, 2.95, 11.95, 'wood', { c: 0xffd9a8 }); plane(3.4, 2.4, -34.2, 0.03, 8, 'cloth', 0x5c2f2b);
    sign('QUIET. READING IS FREE.', 2.6, 0.32, -35, 2.7, -7.96, 0, { w: 768, h: 96, bg: '#2f4a3c' });
    tubeLight(-38, 4.38, 2, 3.4); tubeLight(-43.5, 4.38, 2, 2.4); tubeLight(-33, 4.38, 2, 2.4); tubeLight(-41, 4.38, -4.5, 2.4); tubeLight(-36, 4.38, 8, 2.4);

    // ===== CHOW HALL + COMMISSARY (east) : x 28..48, z -8..12 =====
    region = 'chow';
    plane(20, 20, 38, 0.02, 2, 'lino', 0xe8e4da); shell(1);
    sign('CHOW HALL  ·  COMMISSARY', 5.2, 0.6, 27.94, 3.6, 1.5, -Math.PI / 2, { w: 768, font: '700 46px' });
    box(8, 1.02, 0.66, 38, 0, -5.6, 'paint', { c: 0xdfe6e6 }); box(8.1, 0.05, 0.86, 38, 1.05, -5.6, 'steel', { c: 0xa3abaf }); addCollider(38, 0, -5.6, 8, 1.1, 0.8);
    [35.2, 40.8].forEach(function (x) { box(2.5, 1.65, 0.08, x, 1.1, -5.6, 'metal', { c: COL.trim }); for (let i = 0; i < 7; i++) box(2.4, 0.02, 0.1, x, 1.25 + i * 0.22, -5.6, 'metal', { c: 0x2c4049 }); }); box(8, 0.2, 0.2, 38, 2.72, -5.6, 'metal', { c: COL.trim });
    barRun(36.5, -5.6, 39.5, -5.6, 1.75, 0.95);
    sign('COMMISSARY', 3.4, 0.6, 38, 3.3, -5.5, 0, { bg: '#7a2e2e' });
    // stocked shelves behind the window
    [0.5, 1.0, 1.5, 2.0].forEach(function (y, r) { box(7, 0.03, 0.42, 38, y, -7.75, 'metal', { c: 0x8d969a }); for (let i = 0; i < 26; i++) { const x = 34.7 + i * 0.26, c = [0xb8432f, 0xd9a92f, 0x3b7a9a, 0x5a8a4a, 0xe3ddcc, 0xc56f2c, 0x6a3f7a][(i * 3 + r * 2) % 7]; if (rnd() < 0.12) continue; if ((i + r) % 3 === 0) lathe([[0, 0], [0.055, 0], [0.055, 0.17], [0.05, 0.19], [0, 0.19]], x, y + 0.03, -7.72, 'gloss', c, 14); else box(0.16 + rnd() * 0.06, 0.14 + rnd() * 0.16, 0.12, x, y + 0.03, -7.7, 'gloss', { c: c, r: 0.012 }); } });
    prop('cardboard_box_01', 42.6, 0.02, -7.2, 0.3, 1); prop('cardboard_box_01', 42.6, 0.36, -7.2, 1.2, 0.9); prop('cardboard_box_01', 43.2, 0.02, -7.4, 2, 1); prop('cardboard_box_01', 44.3, 0.02, -6.6, 0.25, 1.1); prop('cardboard_box_01', 44.3, 0.39, -6.6, 0.5, 0.95); prop('cardboard_box_01', 45, 0.02, -6.9, 1.3, 1);
    [33.5, 38, 42.5].forEach(function (x) {
      box(1.0, 0.05, 5, x, 0.75, 5.5, 'steel', { c: 0xa3abaf, r: 0.024, seg: 2 }); [-0.85, 0.85].forEach(function (o) { box(0.36, 0.045, 5, x + o, 0.44, 5.5, 'steel', { c: 0x9aa2a6, r: 0.02, seg: 2 }); });
      [3.6, 5.5, 7.4].forEach(function (z) { box(0.12, 0.75, 0.1, x, 0, z, 'metal', { c: COL.trim }); pipe([x - 0.85, 0.42, z], [x + 0.85, 0.42, z], 0.03, 'metal', COL.trim); box(0.9, 0.04, 0.16, x, 0.02, z, 'metal', { c: COL.trim }); });
      for (let i = 0; i < 3; i++) if (rnd() < 0.75) tray(x + (i % 2 ? 0.26 : -0.26), 0.8, 3.7 + i * 1.6 + rnd() * 0.3, rnd);
      addCollider(x, 0, 5.5, 2.1, 0.8, 5);
    });
    sign('ONE TRAY PER MAN  ·  NO TALKING IN LINE', 4, 0.36, 38, 2.9, 11.96, Math.PI, { w: 1024, h: 96, font: '600 50px' });
    prop('metal_trash_can', 47, 0.02, 10.8, 0, 0.95, 0); prop('metal_trash_can', 46.2, 0.02, 11, 1, 0.95, 0); prop('WetFloorSign_01', 45.6, 0.02, 2.6, 0.9, 1); prop('korean_fire_extinguisher_01', 33, 0, -7.7, 0.4, 0.9);
    tubeLight(38, 4.38, 2, 3.4); [33.5, 42.5].forEach(function (x) { tubeLight(x, 4.38, 5.5, 3, true); tubeLight(x, 4.38, -1.5, 2.4); });

    buildUnit(rnd);

    // ===== perimeter =====
    region = 'out'; const PX = 78, N = -54, Sz = 74, PW = PX * 2, PD = Sz - N, PC = (Sz + N) / 2;
    [[Sz, -1], [N, 1]].forEach(function (p) { wall(PW, 8, 1, 0, 0, p[0], 'slab'); box(PW, 0.25, 1.3, 0, 8, p[0], 'slab', { c: 0xb9b5aa }); box(PW, 0.5, 0.16, 0, 0, p[0] + p[1] * 0.55, 'slab', { c: 0x8f8c84 }); for (let i = 0; i <= 19; i++) box(0.5, 8, 0.24, -76 + i * 8, 0, p[0] + p[1] * 0.55, 'slab', { c: 0xd6d1c4 }); });
    [-PX, PX].forEach(function (x) { wall(1, 8, PD, x, 0, PC, 'slab'); box(1.3, 0.25, PD, x, 8, PC, 'slab', { c: 0xb9b5aa }); for (let i = 0; i < 16; i++) box(0.24, 8, 0.5, x - Math.sign(x) * 0.55, 0, N + 4 + i * 8, 'slab', { c: 0xd6d1c4 }); });
    for (let i = 0; i < PW / 0.56; i++) [N, Sz].forEach(function (z) { coilList.push([-PX + i * 0.56, 8.6, z, Math.PI / 2]); }); for (let i = 0; i < PD / 0.56; i++) [-PX, PX].forEach(function (x) { coilList.push([x, 8.6, N + i * 0.56, 0]); });
    [[-36, 34], [36, 34], [-72, -48], [72, -48], [-70, 68], [70, 68]].forEach(function (p) {
      addCollider(p[0], 0, p[1], 3, 10, 3); cyl(1.62, 10, p[0], 0, p[1], 'slab', { r2: 1.4, seg: 8 }); cyl(1.4, 0.7, p[0], 9.6, p[1], 'slab', { r2: 2.7, seg: 8, c: 0xc9c5ba });
      cyl(2.75, 0.25, p[0], 10.3, p[1], 'slab', { seg: 8 }); cyl(2.1, 1.0, p[0], 10.55, p[1], 'iron', { seg: 8, c: 0x8fa3ab }); cyl(2.05, 1.15, p[0], 11.55, p[1], 'gloss', { seg: 8, c: 0x1c2a33, r2: 2.25 }); cyl(3.0, 0.16, p[0], 12.7, p[1], 'metal', { seg: 8, c: 0x4d575c }); cyl(2.9, 0.9, p[0], 12.85, p[1], 'iron', { seg: 8, r2: 0.15, c: 0x7d888d });
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.2832, b = (i + 1.5) / 8 * 6.2832, r = 2.65, q = function (t, y) { return [p[0] + Math.sin(t) * r, y, p[1] + Math.cos(t) * r]; }; pipe(q(a, 10.5), q(a, 11.5), 0.025, 'metal', 0x59636a, 6); pipe(q(a, 11.5), q(b, 11.5), 0.025, 'metal', 0x59636a, 6); pipe(q(a, 11.05), q(b, 11.05), 0.015, 'metal', 0x59636a, 6); pipe([p[0] + Math.sin(a) * 2.2, 11.5, p[1] + Math.cos(a) * 2.2], [p[0] + Math.sin(a) * 2.35, 12.7, p[1] + Math.cos(a) * 2.35], 0.05, 'metal', 0x4d575c, 6); }
      cyl(0.03, 2.4, p[0], 13.6, p[1], 'metal', { c: 0x59636a, seg: 6 }); put(move(new T.CylinderGeometry(0.28, 0.2, 0.5, 18), p[0] - Math.sign(p[0]) * 1.9, 11.7, p[1] + (p[1] > 0 ? -1.9 : 1.9), Math.PI / 2.6, 0, 0), 'metal', 0x2c3338); halo(p[0] - Math.sign(p[0]) * 2, 11.8, p[1] + (p[1] > 0 ? -2.1 : 2.1), 6);
    });

    // Nickels' folding table and his cardboard sign, one in each house
    Object.keys(G.TRADE).forEach(function (k) {
      const q = G.TRADE[k], x = q[0], z = q[1] - 0.85; region = k; box(1.5, 0.05, 0.62, x, 0.72, z, 'wood', { r: 0.01 }); [-0.66, 0.66].forEach(function (o) { box(0.05, 0.72, 0.5, x + o, 0, z, 'metal', { c: 0x59636a, r: 0 }); }); addCollider(x, 0, z, 1.5, 0.78, 0.62);
      for (let i = 0; i < 18; i++) box(0.11, 0.045, 0.13, x - 0.55 + (i % 6) * 0.12, 0.77 + Math.floor(i / 6) * 0.046, z + 0.05, 'gloss', { c: i % 5 === 2 ? 0x3b7a9a : 0xd2542b, r: 0.006 });
      box(0.3, 0.09, 0.2, x + 0.45, 0.77, z + 0.02, 'metal', { c: 0x4e6a4a, r: 0.01 }); sign('SOUPS = CASH  ·  40¢ EACH', 1.3, 0.34, x, 0.5, z - 0.33, Math.PI, { w: 700, h: 180, bg: '#b08a57', fg: '#1d1a12', font: '700 62px' });
    });
    // laundry carts (work post) and the lockable door of cell W-3
    region = 'blk';
    [[10.4, -40.2, 0x8f9aa0], [8.2, -40.6, 0x5f7480]].forEach(function (p) {
      addCollider(p[0], 0, p[1], 0.8, 0.9, 1.4); const g = roundBox(0.8, 0.66, 1.4, 0.09, 2); move(g, p[0], 0.5, p[1]); put(g, 'cloth', p[2]); [[-0.38, -0.68], [0.38, -0.68], [-0.38, 0.68], [0.38, 0.68]].forEach(function (o) { pipe([p[0] + o[0], 0.1, p[1] + o[1]], [p[0] + o[0], 0.88, p[1] + o[1]], 0.016, 'steel', 0xa3abaf, 8); put(move(new T.CylinderGeometry(0.06, 0.06, 0.03, 16), p[0] + o[0], 0.07, p[1] + o[1], 0, 0, Math.PI / 2), 'matte', 0x202224); });
      for (let i = 0; i < 9; i++) { const q = roundBox(0.3 + rnd() * 0.2, 0.12, 0.3 + rnd() * 0.25, 0.055, 2); move(q, p[0] + (rnd() - 0.5) * 0.4, 0.82 + rnd() * 0.13, p[1] + (rnd() - 0.5) * 0.95, rnd() * 0.5, rnd() * 3, rnd() * 0.5); put(q, 'cloth', [0xe4e0d5, 0xd6d1c4, 0xeeebe2][i % 3]); }
    });
    bake(); bakeProps(); instances();
    G.cellDoorBuild();
    solid2D = colliders.filter(function (c) { return c.minY < 1.6 && c.maxY > 0.15; });
  }
  // ---------------------------------------------------- the rest of the unit
  function buildUnit(rnd) {
    const TR = 0x39515c;
    // ===== MAIN HALLWAY : x -72..72 =====
    region = 'hallx';
    const N = function (a, b) { wall(b - a, 4.4, 0.5, (a + b) / 2, 0, -12.25); }, So = function (a, b, z) { wall(b - a, 4.4, 0.5, (a + b) / 2, 0, z); };
    N(-72, -56.4); N(-19.7, -18.4); N(18.4, 19.7); N(44.3, 45.7); N(62.3, 72); So(-72, -70.3, -8.25); So(-49.7, -48.3, -8.25); So(48.3, 49.7, -8.25); So(70.3, 72, -8.25);
    [-72, 72].forEach(function (x) { wall(0.5, 4.4, 4.5, x, 0, -10.25); }); [-1, 1].forEach(function (s) { wall(0.5, 4.4, 1.75, s * 28.25, 0, -7.6); wall(26.25, 4.4, 0.5, s * 15.12, 0, -6.75); }); wall(4, 1.4, 0.5, 0, 3, -6.75);
    wall(144.5, 0.25, 5.7, 0, 4.4, -9.55, 'roof', 0xc9c6be);
    [-2.11, 2.11].forEach(function (x) { box(0.28, 3.1, 0.66, x, 0, -6.75, 'metal', { c: COL.trim }); }); box(4.56, 0.26, 0.7, 0, 2.97, -6.75, 'metal', { c: COL.trim }); sign('REC YARD', 2.4, 0.5, 0, 3.7, -6.99, Math.PI); sign('HARLAN CREEK UNIT', 5, 0.6, 0, 3.75, -6.47, 0, { w: 1024, font: '600 60px' });
    prop('industrial_wall_lamp', -2.9, 2.7, -6.48, 0, 1.2); prop('industrial_wall_lamp', 2.9, 2.7, -6.48, 0, 1.2); [-20, -12, 12, 20].forEach(function (x) { windowSlit(x, 3.1, -6.47, 2, 0.8, 0); });
    region = 'hall';
    plane(144, 3.8, 0, 0.022, -10.2, 'lino', 0xd9d6cc); plane(56, 1.6, 0, 0.022, -7.6, 'lino', 0xd9d6cc);
    [-11.4, -9.2].forEach(function (z) { plane(143, 0.09, 0, 0.034, z, 'decal', 0xd9ad3c); }); // stay between the wall and the line
    [[-72, -56.4], [-54, -40.3], [-35.7, -19.7], [-16, -2.3], [2.3, 29.7], [34.3, 51.7], [56.3, 72]].forEach(function (p) { wainscot(p[1] - p[0], 0, (p[0] + p[1]) / 2, -11.985, 0); });
    [[-72, -58.3], [-53.7, -32.1], [32.1, 53.7], [58.3, 72]].forEach(function (p) { wainscot(p[1] - p[0], 0, (p[0] + p[1]) / 2, -8.515, 2); }); [[-28, -2.3], [2.3, 28]].forEach(function (p) { wainscot(p[1] - p[0], 0, (p[0] + p[1]) / 2, -7.015, 2); });
    for (let i = 0; i < 17; i++) tubeLight(-68 + i * 8.5, 4.28, -10, 2.2); [-0.4, 0, 0.5].forEach(function (o, i) { pipe([-71.7, 4.1, -11.6 + o * 0.5], [71.7, 4.1, -11.6 + o * 0.5], [0.07, 0.045, 0.03][i], 'metal', [0x9a978d, 0x8a3a30, 0x59636a][i]); });
    // gates across the hall, standing open
    [-46.5, -19, 19, 46.5].forEach(function (x) { const wide = Math.abs(x) < 28, z1 = wide ? -7.05 : -8.5; box(0.14, 0.2, z1 + 12, x, 3.1, (z1 - 12) / 2, 'metal', { c: TR }); barRun(x, -12, x, z1, 3.3, 1.05); barRun(x, -11.95, x, -11.3, 0, 3.1); addCollider(x, 0, -11.65, 0.14, 3.1, 0.7); barRun(x + 0.12, z1 - (wide ? 1.4 : 0.5), x + 0.12, z1 - 0.05, 0, 3.1); addCollider(x, 0, z1 - (wide ? 0.72 : 0.27), 0.14, 3.1, wide ? 1.4 : 0.5); });
    [['INFIRMARY  ·  VISITATION', -56, 2], ['LIBRARY  ·  CHAPEL', -30.4, 2], ['CHOW HALL', 30.4, 2], ['LAUNDRY  ·  SHOPS', 56, 2]].forEach(function (q) { sign(q[0], 2.9, 0.42, q[1], 3.5, -8.53, Math.PI, { w: 768, h: 110, font: '700 64px' }); });
    sign('WALK ON THE RIGHT  ·  NO TALKING IN THE HALL', 4.4, 0.32, -9, 2.6, -11.98, 0, { w: 1200, h: 90, bg: '#c49a35', fg: '#1d1a12', font: '700 50px' }); sign('G1 DORM', 2.4, 0.5, 32, 3.55, -11.96, 0); sign('ADMINISTRATIVE SEGREGATION', 3.6, 0.44, 54, 3.55, -11.96, 0, { bg: '#7a2e2e', w: 1024, h: 120, font: '700 62px' });
    prop('security_camera_01', -18.6, 3.9, -11.8, 0.6, 1.1); prop('security_camera_01', 18.6, 3.9, -11.8, -0.6, 1.1);

    // a plain building: walls, roof, one door on the hallway
    const house = function (r, x0, x1, z0, z1, h, doorN, dx, dw, floor, fc) {
      region = r + 'x'; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, zd = doorN ? z0 - 0.25 : z1 + 0.25, zo = doorN ? z1 + 0.25 : z0 - 0.25;
      wall(W + 1, h, 0.5, cx, 0, zo); wall(0.5, h, D + 1, x0 - 0.25, 0, cz); wall(0.5, h, D + 1, x1 + 0.25, 0, cz); const a = dx - dw / 2, b = dx + dw / 2; wall(a - x0 + 0.5, h, 0.5, (x0 - 0.5 + a) / 2, 0, zd); wall(x1 + 0.5 - b, h, 0.5, (x1 + 0.5 + b) / 2, 0, zd); wall(dw, h - 2.9, 0.5, dx, 2.9, zd); wall(W + 0.98, 0.3, D + 0.96, cx, h, cz, 'roof', 0xc9c6be);
      [a, b].forEach(function (x) { box(0.18, 2.95, 0.62, x, 0, zd, 'metal', { c: TR }); }); box(dw + 0.34, 0.22, 0.66, dx, 2.82, zd, 'metal', { c: TR });
      region = r; plane(W, D, cx, 0.02, cz, floor, fc); wainscot(W, 0, cx, doorN ? z1 - 0.015 : z0 + 0.015, doorN ? 2 : 0); wainscot(0, D, x0 + 0.015, cz, 1); wainscot(0, D, x1 - 0.015, cz, 3); const zi = doorN ? z0 + 0.015 : z1 - 0.015; wainscot(a - x0 - 0.1, 0, (x0 + a - 0.1) / 2, zi, doorN ? 0 : 2); wainscot(x1 - b - 0.1, 0, (x1 + b + 0.1) / 2, zi, doorN ? 0 : 2);
    };
    const desk = function (x, z, ry) { prop('metal_office_desk', x, 0, z, ry, 1.08); addCollider(x, 0, z, Math.abs(Math.sin(ry)) > 0.5 ? 0.9 : 2.2, 1.05, Math.abs(Math.sin(ry)) > 0.5 ? 2.2 : 0.9); };

    // ===== G1 DORM : forty double bunks, a dayroom at the front =====
    house('dorm', 20, 44, -42, -12.5, 4.5, false, 32, 4, 'floor', 0xe9e6dc);
    for (let c = 0; c < 5; c++) for (let r = 0; r < 8; r++) {
      const x = 22 + c * 5, z = -40.4 + r * 2.75; [0.36, 1.36].forEach(function (y, u) { box(0.94, 0.05, 2, x, y, z, 'metal', { c: TR, r: 0 }); box(0.86, 0.12, 1.92, x, y + 0.05, z, 'cloth', { c: 0x6e7a72, r: 0 }); box(0.9, 0.05, 1.3, x, y + 0.15, z + 0.3, 'cloth', { c: [0x7c7a5f, 0x5f6e78, 0x7a5f56, 0x64705c][(c + r + u) % 4], r: 0 }); box(0.55, 0.1, 0.32, x, y + 0.16, z - 0.74, 'cloth', { c: 0xd9d6cc, r: 0.03 }); });
      [[-0.46, -0.98], [0.46, -0.98], [-0.46, 0.98], [0.46, 0.98]].forEach(function (o) { box(0.05, 1.8, 0.05, x + o[0], 0, z + o[1], 'metal', { c: TR, r: 0 }); }); addCollider(x, 0, z, 1, 1.5, 2.05); box(0.42, 0.5, 0.5, x + 0.78, 0, z - 0.6, 'metal', { c: 0x59636a, r: 0.01 }); addCollider(x + 0.78, 0, z - 0.6, 0.42, 0.5, 0.5);
    }
    table(24, -15.4); table(40, -15.4); desk(35.8, -13.7, Math.PI); sign('SIGN OUT BEFORE YOU LEAVE', 2.4, 0.3, 36, 2.3, -12.53, Math.PI, { w: 900, h: 110, bg: '#c49a35', fg: '#1d1a12', font: '700 56px' });
    box(1.6, 0.95, 0.09, 20.12, 2.3, -15.4, 'gloss', { c: COL.black, ry: Math.PI / 2 }); prop('korean_public_payphone_01', 43.85, 1.05, -16.5, -Math.PI / 2, 0.9); [25, 32, 39].forEach(function (x) { tubeLight(x, 4.38, -15.5, 2.4); [-36, -27].forEach(function (z) { tubeLight(x, 4.38, z, 2.4, true); }); }); [-38, -30, -22].forEach(function (z) { windowSlit(20.01, 3, z, 1.8, 0.7, 1); windowSlit(43.99, 3, z, 1.8, 0.7, 3); }); prop('WetFloorSign_01', 30, 0.02, -19, 0.4, 1);

    // ===== SEGREGATION : steel doors, one man to a cell =====
    house('seg', 46, 62, -42, -12.5, 4.2, false, 54, 2.6, 'lino', 0xcfd4d2);
    [-1, 1].forEach(function (s) {
      const xf = 54 + s * 2.6; for (let k = 0; k < 6; k++) {
        const z0 = -42 + k * 4, zc = z0 + 2; if (k) wall(5.2, 4.2, 0.2, 54 + s * 5.3, 0, z0); wall(0.22, 4.2, 1.44, xf, 0, z0 + 0.72); wall(0.22, 4.2, 1.44, xf, 0, z0 + 3.28); wall(0.22, 1.9, 1.12, xf, 2.3, zc); doorSpecs.push(['S', xf, zc]);
        sign('S-' + (s < 0 ? k + 1 : k + 7), 0.5, 0.26, xf - s * 0.12, 2.62, zc, -s * Math.PI / 2, { w: 128, h: 64, font: '700 40px', bg: '#7a2e2e' }); box(0.95, 0.42, 2.1, 54 + s * 7.45, 0, z0 + 1.25, 'slab', { c: 0xb9b5aa }); addCollider(54 + s * 7.45, 0, z0 + 1.25, 0.95, 0.6, 2.1); box(0.86, 0.1, 2, 54 + s * 7.45, 0.42, z0 + 1.25, 'cloth', { c: 0x5f6e78, r: 0.04 }); box(0.5, 0.1, 0.3, 54 + s * 7.45, 0.52, z0 + 0.45, 'cloth', { c: 0xd9d6cc, r: 0.03 });
        toilet(s, 54 + s * 7.6, z0 + 3.4); addCollider(54 + s * 7.6, 0, z0 + 3.45, 0.55, 0.85, 0.55); box(0.5, 0.05, 0.8, 54 + s * 5.2, 0.75, z0 + 3.8, 'steel', { c: 0x8d969a }); box(0.36, 0.05, 0.36, 54 + s * 4.4, 0.44, z0 + 3.75, 'steel', { c: 0x8d969a }); windowSlit(54 + s * 7.99, 3, zc, 0.7, 0.24, s > 0 ? 3 : 1); wainscot(0, 3.8, 54 + s * 7.985, zc, s > 0 ? 3 : 1); box(0.4, 0.05, 0.2, 54 + s * 5, 4.1, zc, 'glow', { c: 0xfff3d9, shadow: false }); halo(54 + s * 5, 4, zc, 1, true);
      }
    });
    wall(5.2, 4.2, 0.2, 48.7, 0, -18); wall(5.2, 4.2, 0.2, 59.3, 0, -18); desk(49.2, -14, Math.PI / 2); sign('EYES FORWARD  ·  HANDS OFF THE DOORS', 2.6, 0.3, 54, 3.1, -41.96, 0, { w: 1024, h: 110, bg: '#7a2e2e', font: '600 50px' });
    box(0.06, 2.5, 3.4, 57.1, 0, -15.6, 'metal', { c: TR, r: 0 }); [-39, -33, -27, -21, -15].forEach(function (z) { tubeLight(54, 4.08, z, 2, true); }); // riot gear rack by the desk
    [0, 1, 2, 3].forEach(function (i) { box(0.05, 1.15, 0.55, 57.2, 0.75, -16.9 + i * 0.8, 'gloss', { c: 0x2a3338, r: 0.02 }); put(move(new T.SphereGeometry(0.17, 16, 10), 57.3, 2.15, -16.9 + i * 0.8), 'gloss', 0x1d2327); });

    // ===== INFIRMARY + VISITATION =====
    house('inf', -70, -50, -8, 12, 4.5, true, -56, 3.4, 'lino', 0xe6ecec);
    wall(16, 3, 0.2, -62, 0, 4); for (let i = 0; i < 4; i++) { const x = -68.5 + i * 2.7; box(0.95, 0.12, 2, x, 0.55, 2.6, 'cloth', { c: 0xeef0ec }); box(0.55, 0.1, 0.35, x, 0.67, 3.35, 'cloth', { c: 0xffffff, r: 0.04 }); [[-0.42, -0.9], [0.42, -0.9], [-0.42, 0.9], [0.42, 0.9]].forEach(function (o) { box(0.05, 0.55, 0.05, x + o[0], 0, 2.6 + o[1], 'steel', { c: 0xb0b6b8 }); }); box(0.9, 0.5, 0.05, x, 0.6, 3.62, 'steel', { c: 0xb0b6b8 }); addCollider(x, 0, 2.6, 1, 0.8, 2.1); pipe([x + 0.75, 0, 3.4], [x + 0.75, 1.9, 3.4], 0.016, 'steel', 0xb0b6b8); box(0.12, 0.2, 0.05, x + 0.75, 1.65, 3.4, 'gloss', { c: 0xd9e9ea }); }
    desk(-53, 0.6, -Math.PI / 2); box(3, 1.9, 0.45, -66, 0, -7.6, 'steel', { c: 0xc9d0d3 }); addCollider(-66, 0, -7.6, 3, 1.9, 0.45); box(0.7, 0.7, 0.03, -66, 2.4, -7.95, 'gloss', { c: 0xe9e6da }); box(0.44, 0.13, 0.04, -66, 2.69, -7.93, 'gloss', { c: COL.red }); box(0.13, 0.44, 0.04, -66, 2.53, -7.925, 'gloss', { c: COL.red });
    // visiting booths: glass, two phones, a stool on each side
    box(19, 0.9, 0.5, -60.3, 0, 8, 'paint', { c: 0xdfe6e6 }); addCollider(-60.3, 0, 8, 19.4, 3, 0.5); for (let i = 0; i < 6; i++) { const x = -68 + i * 3; box(0.08, 2.4, 1.3, x - 1.5, 0, 8, 'metal', { c: TR }); put(move(new T.PlaneGeometry(2.8, 1.3), x, 1.6, 8), 'glow', 0x2c3a40, { noShadow: true }); box(0.09, 0.24, 0.06, x + 0.9, 1.25, 7.68, 'gloss', { c: 0x1b1d20 }); lathe([[0, 0.5], [0.16, 0.49], [0.18, 0.45], [0.03, 0.43], [0.03, 0.02], [0.15, 0]], x, 0, 6.9, 'steel', 0x8d969a, 20); }
    sign('VISITATION', 2, 0.4, -52, 2.5, 4.12, 0); sign('INFIRMARY', 2, 0.4, -64, 2.6, -7.96, 0, { bg: '#2f4a3c' }); [-66, -60, -54].forEach(function (x) { tubeLight(x, 4.38, -2, 2.4); tubeLight(x, 4.38, 7, 2.4); }); [-65, -58].forEach(function (x) { windowSlit(x, 3.2, 11.99, 1.8, 0.7, 2); });
    // ===== LAUNDRY + SHOPS =====
    house('lau', 50, 70, -8, 12, 4.5, true, 56, 3.4, 'floor', 0xe2dfd6);
    for (let i = 0; i < 5; i++) { const z = -5.6 + i * 1.9; box(1, 1.35, 1.5, 69.4, 0, z, 'steel', { c: 0xb4bcbf, r: 0.03 }); addCollider(69.4, 0, z, 1, 1.35, 1.6); put(move(new T.CylinderGeometry(0.42, 0.42, 0.05, 28), 68.88, 0.72, z, 0, 0, Math.PI / 2), 'metal', 0x59636a); put(move(new T.CylinderGeometry(0.33, 0.33, 0.06, 28), 68.86, 0.72, z, 0, 0, Math.PI / 2), 'gloss', 0x1c2a33); box(0.03, 0.12, 0.8, 68.88, 1.18, z, 'gloss', { c: 0x2c3338 }); }
    [[62, -2], [62, 1.6]].forEach(function (p) { box(3.4, 0.05, 1.2, p[0], 0.86, p[1], 'steel', { c: 0xa3abaf }); [[-1.6, -0.5], [1.6, -0.5], [-1.6, 0.5], [1.6, 0.5]].forEach(function (o) { box(0.05, 0.86, 0.05, p[0] + o[0], 0, p[1] + o[1], 'steel', { c: 0x8d969a }); }); addCollider(p[0], 0, p[1], 3.4, 0.9, 1.2); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) box(0.55, 0.05, 0.42, p[0] - 1.2 + i * 0.8, 0.91 + k * 0.05, p[1], 'cloth', { c: [0xe9e6da, 0xe4e0d5, 0xd9762e, 0xf0ede4][(i + p[1]) & 3], r: 0.02 }); });
    box(8, 0.05, 0.6, 58, 1.5, 11.6, 'wood'); box(8, 0.05, 0.6, 58, 0.8, 11.6, 'wood'); for (let i = 0; i < 9; i++) box(0.3 + rnd() * 0.3, 0.15 + rnd() * 0.3, 0.35, 54.6 + i * 0.85, i % 2 ? 0.85 : 1.55, 11.6, 'metal', { c: [0x8a3a30, 0x59636a, 0xd2a63a][i % 3] }); addCollider(58, 0, 11.6, 8, 1.6, 0.6);
    // barber's corner
    plane(4, 4, 53, 0.03, 8, 'court', 0xcfcabb); cyl(0.3, 0.05, 53, 0.02, 8, 'steel', { c: 0x8d969a }); cyl(0.06, 0.45, 53, 0.05, 8, 'steel', { c: 0x8d969a }); box(0.62, 0.12, 0.62, 53, 0.5, 8, 'gloss', { c: 0x6e2b2a, r: 0.05, seg: 2 }); box(0.12, 0.75, 0.58, 53.33, 0.6, 8, 'gloss', { c: 0x6e2b2a, r: 0.05, seg: 2 }); addCollider(53, 0, 8, 0.8, 1.2, 0.8); box(0.03, 1.1, 1.6, 50.06, 1.2, 8, 'steel', { c: 0xc9d0d3 });
    sign('LAUNDRY', 1.8, 0.4, 64, 2.7, -7.96, 0); sign('BARBER', 1.4, 0.32, 50.04, 2.65, 8, Math.PI / 2, { bg: '#7a2e2e' }); sign('MAINTENANCE SHOP', 2.6, 0.34, 58, 2.5, 11.96, Math.PI, { w: 768, font: '700 60px' }); [54, 60, 66].forEach(function (x) { tubeLight(x, 4.38, -2, 2.4); tubeLight(x, 4.38, 7, 2.4); }); [54, 63].forEach(function (x) { windowSlit(x, 3.5, 11.99, 1.8, 0.6, 2); });

    // ===== THE FIELDS : the hoe squad's rows, past the back gate =====
    region = 'out'; [-2.12, 2.12].forEach(function (x) { cyl(0.09, 4.4, x, 0, 30, 'metal', { c: 0x8e979b }); }); barRun(-4.3, 30.25, -2.2, 30.25, 0, 3.2); sign('FIELD SQUADS  ·  BACK GATE', 3.2, 0.4, 0, 3.8, 29.9, Math.PI, { w: 1024, h: 120, font: '700 60px' });
    plane(120, 38, 0, 0.018, 52, 'yard', 0xd2ab7e); for (let i = 0; i < 20; i++) { const g = new T.CylinderGeometry(0.34, 0.34, 100, 7, 1); g.scale(1, 1, 0.42); move(g, 0, 0.02, 36.5 + i * 1.6, 0, 0, Math.PI / 2); put(g, 'yard', i % 2 ? 0xc79c70 : 0xd0a678, { noShadow: true }); }
    const lf = []; for (let i = 0; i < 20; i++) for (let k = 0; k < 66; k++) lf.push([-49.5 + k * 1.5 + rnd() * 0.5, 36.5 + i * 1.6, 0.6 + rnd() * 0.7, rnd() * 6]); S_.crop = lf;
    box(2.2, 0.9, 1, -6, 0.45, 33.6, 'gloss', { c: 0xd2832e, r: 0.12, seg: 2 }); addCollider(-6, 0, 33.6, 2.2, 1.4, 1); [-0.8, 0.8].forEach(function (o) { box(0.1, 0.45, 0.9, -6 + o, 0, 33.6, 'metal', { c: 0x4e585e }); }); // water cooler on a stand
    for (let i = 0; i < 7; i++) pipe([4 + i * 0.22, 0.02, 33.2], [4 + i * 0.22, 1.5, 33.7], 0.014, 'wood', 0xd9b98a, 6), box(0.14, 0.02, 0.1, 4 + i * 0.22, 1.48, 33.72, 'metal', { c: 0x59636a }); box(1.9, 0.07, 0.07, 4.66, 1.0, 33.55, 'metal', { c: 0x4e585e }); addCollider(4.66, 0, 33.5, 1.9, 1.2, 0.5);
  }
  // personal things in the upper cells. id: block, side, cell, tier
  function lived(id, s, z0, rnd) {
    const n = (id.charCodeAt(0) * 5 + (s + 1) * 3 + +id.slice(-2, -1) * 7 + +id.slice(-1) * 4) % 9, X = function (v) { return s * v; }, poster = function (x, y, z, w, h, c) { const q = new T.PlaneGeometry(w, h); move(q, X(17.9), y, z, 0, -s * Math.PI / 2); put(q, 'matte', c, { noShadow: true }); };
    pipe([X(17.8), 2.05, z0 + 2.7], [X(13.5), 2.15, z0 + 2.9], 0.006, 'cloth', 0xe8e4da, 4); for (let i = 0; i < 2 + n % 3; i++) box(0.4, 0.55, 0.03, X(16.9 - i * 0.62), 1.55, z0 + 2.75 + i * 0.03, 'cloth', { c: [0xe9e6da, 0xc9ccc4, 0xf0ede4, 0x8f9aa0][(n + i) % 4], r: 0.012 }); // clothes line
    box(0.5, 0.42, 0.7, X(16.2), 0, z0 + 0.5, 'metal', { c: 0x59636a, r: 0.015 }); box(0.09, 0.09, 0.04, X(16.2), 0.24, z0 + 0.87, 'metal', { c: 0xc9a13a }); addCollider(X(16.2), 0, z0 + 0.5, 0.5, 0.42, 0.7); // lock box
    [[-0.12, 0x2b2d31], [0.12, 0x2b2d31]].forEach(function (o) { box(0.1, 0.09, 0.27, X(16.35) + o[0], 0, z0 + 2.05, 'gloss', { c: n % 2 ? 0xe9e6da : o[1], r: 0.03 }); }); // shoes
    if (n % 3 === 0) { box(0.3, 0.2, 0.14, X(17.6), 0.8, z0 + 4.3, 'gloss', { c: 0xbfd0d6, r: 0.02 }); cyl(0.004, 0.4, X(17.7), 1.0, z0 + 4.33, 'metal', { c: 0xc3c9cb, seg: 5 }); } // clear radio
    if (n % 3 === 1) { lathe([[0, 0], [0.1, 0], [0.115, 0.16], [0.1, 0.17], [0.03, 0.18], [0.03, 0.2], [0, 0.2]], X(17.55), 0.8, z0 + 4.28, 'gloss', 0xe4e1d6, 16); } // hot pot
    if (n % 3 === 2) { put(move(new T.TorusGeometry(0.13, 0.012, 6, 20), X(17.5), 1.0, z0 + 4.3, 0, Math.PI / 2), 'metal', 0xe4e1d6); cyl(0.05, 0.12, X(17.5), 0.8, z0 + 4.3, 'gloss', { c: 0xe4e1d6 }); [0, 1, 2].forEach(function (i) { box(0.02, 0.2, 0.05, X(17.5), 0.9, z0 + 4.3, 'gloss', { c: 0x9fb6c0, rx: i * 2.09 }); }); } // fan
    [[0.55, 0.75], [0.4, 0.55], [0.5, 0.35]].forEach(function (d, i) { if ((n + i) % 2) poster(0, 1.75 + (i % 2) * 0.35, z0 + 1.0 + i * 0.62, d[0], d[1], [0x35506b, 0x8a3a30, 0xc9a55a, 0x466349, 0xd9d0b8][(n + i) % 5]); }); // pictures by the bunk
    if (n % 4 === 1) plane(0.7, 1.3, X(15.2), 0.016, z0 + 3.2, 'cloth', 0x5c2f2b); if (n % 4 === 2) for (let i = 0; i < 4; i++) lathe([[0, 0], [0.032, 0], [0.032, 0.11], [0, 0.115]], X(17.65), 0.8, z0 + 3.75 + i * 0.075, 'gloss', [0xb8432f, 0x3b7a9a, 0xd9a92f][i % 3], 10);
    if (id === 'A-111') { for (let i = 0; i < 16; i++) { const q = new T.PlaneGeometry(0.22, 0.28); move(q, X(17.88), 1.35 + (i % 4) * 0.32, z0 + 2.75 + Math.floor(i / 4) * 0.32, 0, -s * Math.PI / 2, (rnd() - 0.5) * 0.1); put(q, 'matte', [0xe9e2cf, 0xded4ba, 0xf0ebdc][i % 3], { noShadow: true }); } [[0, 0x2f4d8a], [0.1, 0x1d1f22], [0.2, 0x7a2e2e]].forEach(function (q) { cyl(0.03, 0.09, X(15.55), 0.45, z0 + 0.95 + q[0], 'gloss', { c: q[1] }); }); box(0.42, 0.45, 0.42, X(15.55), 0, z0 + 1.05, 'wood'); box(0.4, 0.45, 0.4, X(15.75), 0, z0 + 1.75, 'metal', { c: 0x59636a }); }
    if (id === 'A111') { box(0.62, 0.62, 0.62, X(15.95), 0, z0 + 1.35, 'wood'); for (let i = 0; i < 6; i++) box(0.05, 0.014, 0.1, X(15.95) + (i - 2.5) * 0.08, 0.62, z0 + 1.35 + (i % 2) * 0.05, 'gloss', { c: 0xf4eedb, r: 0.003 }); box(0.4, 0.46, 0.4, X(15.1), 0, z0 + 1.35, 'metal', { c: 0x59636a }); }
    if (id === 'A-122') { for (let i = 0; i < 8; i++) box(0.12, 0.1, 0.12, X(17.86), 1.6 + Math.floor(i / 4) * 0.12, z0 + 3.55 + (i % 4) * 0.16, 'gloss', { c: [0xd2542b, 0xd9a92f, 0x5a8a4a, 0xb8432f][i % 4], r: 0.01 }); lathe([[0, 0], [0.1, 0], [0.115, 0.16], [0.1, 0.17], [0, 0.19]], X(17.5), 0.8, z0 + 3.95, 'gloss', 0xe4e1d6, 16); }
    if (id === 'A122') { for (let i = 0; i < 10; i++) { const q = new T.PlaneGeometry(0.26, 0.34); move(q, X(17.88), 1.35 + (i % 2) * 0.42, z0 + 2.7 + Math.floor(i / 2) * 0.33, 0, -s * Math.PI / 2, (rnd() - 0.5) * 0.08); put(q, 'matte', [0xefe8d6, 0xd9c9a9, 0xc9d3cf][i % 3], { noShadow: true }); } }
  }
  function shell(s) { // the two side buildings share a plan
    const X = function (x) { return s * x; };
    region += 'x'; // the walls are seen from the hallway and the yard as well
    wall(0.5, 4.5, 8.2, X(28.25), 0, -4.1); wall(0.5, 4.5, 9.2, X(28.25), 0, 7.6); wall(0.5, 1.5, 3, X(28.25), 3, 1.5);
    wall(0.75, 4.5, 0.5, X(28.38), 0, -8.25); wall(16.25, 4.5, 0.5, X(40.13), 0, -8.25); wall(3.25, 1.5, 0.5, X(30.38), 3, -8.25); wall(20.5, 4.5, 0.5, X(38), 0, 12.25); wall(0.5, 4.5, 21, X(48.25), 0, 2); wall(21, 0.3, 21, X(38), 4.5, 2, 'roof', 0xc9c6be);
    region = region.slice(0, -1);
    const c = s < 0 ? 0xe9dcc4 : 0xffffff;
    wainscot(16, 0, X(40), -7.985, 0, c); wainscot(20, 0, X(38), 11.985, 2, c); wainscot(0, 20, X(47.985), 2, s > 0 ? 3 : 1, c); wainscot(0, 8, X(28.515), -4, s > 0 ? 1 : 3, c); wainscot(0, 9, X(28.515), 7.5, s > 0 ? 1 : 3, c);
    [-5, -1.5, 5.5, 9].forEach(function (z) { windowSlit(X(47.99), 3.1, z, 1.7, 0.8, s > 0 ? 3 : 1); windowSlit(X(27.99), 3.3, z === -1.5 ? -2.2 : z, 1.5, 0.6, s > 0 ? 3 : 1); });
    [33, 38, 43].forEach(function (x) { windowSlit(X(x), 3.3, 11.99, 1.8, 0.7, 2); });
    region += 'x'; box(21.2, 0.3, 21.2, X(38), 4.62, 2, 'slab', { c: 0xd9d5ca }); [-0.15, 3.15].forEach(function (z) { box(0.64, 3.05, 0.2, X(28.25), 0, z, 'metal', { c: COL.trim }); }); box(0.64, 0.2, 3.4, X(28.25), 2.95, 1.5, 'metal', { c: COL.trim }); prop('industrial_wall_lamp', X(27.99), 2.6, 4.1, -s * Math.PI / 2, 1.2); halo(X(27.7), 2.6, 4.1, 2); region = region.slice(0, -1);
    for (let i = 0; i < 5; i++) box(19.9, 0.2, 0.14, X(38), 4.3, -6 + i * 4, 'metal', { c: 0x6c7478, shadow: false });
  }
  function plate(x, y, z, r, tilt) { put(move(new T.CylinderGeometry(r, r, 0.045, 30), x, y, z, 0, 0, Math.PI / 2 + (tilt || 0)), 'matte', 0x1c1d1f); }
  function barbell(x, y, z, big) { pipe([x - 0.98, y, z], [x + 0.98, y, z], 0.014, 'steel', 0xb7bdbf, 10); [-1, 1].forEach(function (s) { plate(x + s * 0.76, y, z, 0.225); if (big) plate(x + s * 0.83, y, z, 0.18); put(move(new T.CylinderGeometry(0.03, 0.03, 0.05, 12), x + s * 0.89, y, z, 0, 0, Math.PI / 2), 'steel', 0x8d9396); }); }
  function tray(x, y, z, rnd) {
    box(0.3, 0.025, 0.4, x, y, z, 'gloss', { c: 0x9b7f5c, r: 0.01 }); [[-0.07, -0.11, 0xb0713a], [0.07, -0.11, 0x7f9a4e], [-0.07, 0.03, 0xe5d9ae], [0.07, 0.04, 0x9a4b2c]].forEach(function (q) { const g = new T.SphereGeometry(0.05, 12, 6, 0, 6.3, 0, 1.57); g.scale(1, 0.45, 1); move(g, x + q[0], y + 0.024, z + q[1], 0, rnd() * 3); put(g, 'matte', q[2]); });
    lathe([[0, 0], [0.032, 0], [0.038, 0.1], [0.034, 0.1], [0.028, 0.01]], x + 0.23, y, z - 0.1, 'gloss', 0xc9d4d6, 14);
  }
  function grass(rnd) {
    const k = mk2d(128, 128), x = k[1]; x.fillStyle = 'rgba(158,148,92,.02)'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 60; i++) { const a = 14 + rnd() * 100, h = 40 + rnd() * 80, b = (rnd() - 0.5) * 46; x.strokeStyle = ['#8c8648', '#a39a58', '#77793c', '#b5a866'][i % 4]; x.lineWidth = 1.6 + rnd() * 2; x.beginPath(); x.moveTo(a, 128); x.quadraticCurveTo(a, 128 - h * 0.6, a + b, 128 - h); x.stroke(); }
    const g = new T.BufferGeometry(), P = [], U = [], N = []; for (let q = 0; q < 3; q++) { const a = q * Math.PI / 3, c = Math.cos(a) * 0.3, s = Math.sin(a) * 0.3; [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1], [1, 0], [-1, 0], [1, 1], [1, 1], [-1, 0], [-1, 1]].forEach(function (v) { P.push(v[0] * c, v[1] * 0.34, v[0] * s); U.push(v[0] * 0.5 + 0.5, v[1]); N.push(0, 1, 0); }); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    const spots = []; const add = function (x, z) { spots.push([x, z, 0.5 + rnd() * 0.8, rnd() * 3]); };
    for (let i = 0; i < 190; i++) add(-27.7 + rnd() * 55.4, 29.8 - rnd() * rnd() * 2.4); for (let i = 0; i < 90; i++) { add(-27.8 + rnd() * rnd() * 2.5, 12.5 + rnd() * 17); add(27.8 - rnd() * rnd() * 2.5, 12.5 + rnd() * 17); } for (let i = 0; i < 70; i++) { add(-27.6 + rnd() * 24, -6.5 + rnd() * rnd() * 1.5); add(4 + rnd() * 23.6, -6.5 + rnd() * rnd() * 1.5); }
    for (let i = 0; i < 70; i++) { const a = -26 + rnd() * 52, b = -9 + rnd() * 37; if ((a > 7 && a < 23 && b > 13.5 && b < 24.5) || (a < -13 && b > 15 && b < 25) || Math.abs(a) < 2.4) continue; add(a, b); } for (let i = 0; i < 260; i++) { const a = -60 + rnd() * 120; add(a, 31 + rnd() * 14); }
    S_.grass = [g, new T.MeshStandardMaterial({ map: canvasTex(k[0]), alphaTest: 0.3, roughness: 1 }), spots];
  }
  function instances() {
    const inst = function (g, m, n, f, cast) { const by = {}; for (let i = 0; i < n; i++) { tmpO.rotation.set(0, 0, 0); tmpO.scale.set(1, 1, 1); f(i, tmpO); tmpO.updateMatrix(); const k = patch(tmpO.position.x, tmpO.position.y, tmpO.position.z); (by[k] = by[k] || []).push(tmpO.matrix.clone()); } Object.keys(by).forEach(function (k) { const l = by[k], q = new T.InstancedMesh(g, m, l.length); l.forEach(function (x, i) { q.setMatrixAt(i, x); }); q.castShadow = !!cast; q.receiveShadow = true; q.userData.room = k.split('|')[0]; q.computeBoundingSphere(); world.add(q); }); };
    const barM = new T.MeshStandardMaterial({ color: COL.bar, roughness: 0.45, metalness: 0.3 }); S_.barM = barM;
    const bg = new T.CylinderGeometry(0.0165, 0.0165, 1, 8, 1, true);
    inst(bg, barM, barList.length, function (i, o) { const b = barList[i]; o.position.set(b[0], b[1] + b[3] / 2, b[2]); o.scale.set(1, b[3], 1); }, true);
    // razor wire: one loop with blades, repeated and tilted
    const P = [], N = [], loop = new T.TorusGeometry(0.32, 0.007, 4, 18).toNonIndexed(), v = new V3(), lp = loop.attributes.position, ln = loop.attributes.normal;
    for (let i = 0; i < lp.count; i++) { P.push(lp.getX(i), lp.getY(i), lp.getZ(i)); N.push(ln.getX(i), ln.getY(i), ln.getZ(i)); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, c = Math.cos(a), s = Math.sin(a); [[-0.045, 0, 0], [0, 0.026, 0], [0.045, 0, 0], [-0.045, 0, 0], [0.045, 0, 0], [0, -0.026, 0]].forEach(function (t) { v.set(0.32 + t[1], t[0], 0); P.push(v.x * c - v.y * s, v.x * s + v.y * c, 0); N.push(0, 0, 1); }); }
    const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); cg.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    inst(cg, new T.MeshStandardMaterial({ color: 0xb9c1c5, roughness: 0.3, metalness: 0.85, side: T.DoubleSide }), coilList.length, function (i, o) { const b = coilList[i]; o.position.set(b[0], b[1], b[2]); o.rotation.set(0, b[3] + (i % 2 ? 0.32 : -0.32), 0); });
    inst(S_.grass[0], S_.grass[1], S_.grass[2].length, function (i, o) { const b = S_.grass[2][i]; o.position.set(b[0], 0.01, b[1]); o.rotation.y = b[3]; o.scale.setScalar(b[2]); });
    inst(S_.grass[0], new T.MeshStandardMaterial({ map: S_.grass[1].map, alphaTest: 0.3, roughness: 1, color: 0xb9dc80 }), S_.crop.length, function (i, o) { const b = S_.crop[i]; o.position.set(b[0], 0.12, b[1]); o.rotation.y = b[3]; o.scale.setScalar(b[2]); });
    const fm = new T.MeshStandardMaterial({ map: chainTex(), transparent: true, alphaTest: 0.08, side: T.DoubleSide, roughness: 0.5, metalness: 0.4, depthWrite: false }); fences.forEach(function (g) { const m = new T.Mesh(g, fm); m.receiveShadow = true; m.userData.room = 'out'; world.add(m); });
    // windows glow with the colour of the sky outside
    S_.winM = new T.MeshBasicMaterial({ color: 0xcfe0ee, toneMapped: false }); { const m = new T.Mesh(mergeGeo(S_.win), S_.winM); m.userData.room = '*'; world.add(m); }
    // light halos
    const k = mk2d(128, 128), x = k[1], gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,244,214,1)'); gr.addColorStop(0.12, 'rgba(255,232,180,.45)'); gr.addColorStop(0.4, 'rgba(255,215,150,.12)'); gr.addColorStop(1, 'rgba(255,205,130,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const ht = canvasTex(k[0]); S_.halo = [0, 1].map(function (q) { return new T.SpriteMaterial({ map: ht, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: q ? 0.5 : 0, toneMapped: false }); });
    glows.forEach(function (g) { const s = new T.Sprite(S_.halo[g[4] ? 1 : 0]); s.position.set(g[0], g[1], g[2]); s.scale.setScalar(g[3]); world.add(s); });
    // pools of light under the yard lamps after dark
    const pg = []; S_.pool = new T.MeshBasicMaterial({ map: ht, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    [[-26, -4, 15], [26, 26, 15], [-26, 26, 15], [6, 28.5, 15], [0, -9.6, 9], [-26, 4.1, 6], [26, 4.1, 6]].forEach(function (p) { const m = new T.Mesh(new T.PlaneGeometry(p[2], p[2]), S_.pool); m.rotation.x = -Math.PI / 2; m.position.set(p[0], 0.05, p[1]); world.add(m); });
    // soft contact shadow used under every person
    const c2 = mk2d(64, 64), y = c2[1], g2 = y.createRadialGradient(32, 32, 2, 32, 32, 31); g2.addColorStop(0, 'rgba(0,0,0,.62)'); g2.addColorStop(0.45, 'rgba(0,0,0,.3)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g2; y.fillRect(0, 0, 64, 64);
    S_.blob = new T.MeshBasicMaterial({ map: canvasTex(c2[0]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); S_.blobG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  }
  // every cell door slides. G.setDoor('A' | 'B' | 'S', cell, open); west cells are 0-4, east cells 5-9
  const doorSpecs = [], doors = { A: [], B: [], S: [] };
  function mergeGeo(list) { const P = [], N = []; list.forEach(function (g) { const q = g.index ? g.toNonIndexed() : g; P.push.apply(P, q.attributes.position.array); N.push.apply(N, q.attributes.normal.array); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; }
  G.cellDoorBuild = function () {
    const L = []; for (let i = 0; i < 12; i++) L.push(move(new T.CylinderGeometry(0.0165, 0.0165, 2.2, 6), 0, 1.12, -0.72 + i * 0.131)); [0.08, 1.1, 2.14].forEach(function (y) { L.push(move(roundBox(0.05, 0.065, 1.5, 0.012), 0, y, 0)); }); L.push(move(roundBox(0.09, 0.26, 0.2, 0.02), 0, 1.08, 0.6));
    const barsG = mergeGeo(L), steel = new T.MeshStandardMaterial({ color: 0x55636b, roughness: 0.5, metalness: 0.45 }), K = [move(roundBox(0.09, 2.25, 1.12, 0.015), 0, 1.13, 0)]; [[0.12, 0.34, 0.16, 1.55], [0.14, 0.05, 0.5, 0.98], [0.13, 0.12, 0.44, 0.86], [0.13, 0.2, 0.1, 1.15]].forEach(function (q, i) { K.push(move(roundBox(q[0], q[1], q[2], 0.01), 0, q[3], i === 3 ? 0.45 : 0)); });
    const solidG = mergeGeo(K);
    doorSpecs.forEach(function (d) { const S1 = d[0] === 'S', m = new T.Mesh(S1 ? solidG : barsG, S1 ? steel : S_.barM), w = S1 ? 0.56 : 0.78, c = { minX: d[1] - 0.1, maxX: d[1] + 0.1, minY: 0, maxY: 2.4, minZ: d[2] - w, maxZ: d[2] + w }; m.position.set(d[1], 0, d[2]); m.castShadow = m.receiveShadow = true; world.add(m); colliders.push(c); doors[d[0]].push({ m: m, c: c, x: d[1], z: d[2], w: w, open: d[0] === 'A', at: d[0] === 'A' ? 1 : 0 }); });
    Object.keys(doors).forEach(function (k) { doors[k].forEach(placeDoor); });
  };
  function placeDoor(d) { d.m.position.z = d.z + d.at * d.w * 1.94; d.m.updateMatrixWorld(true); const shut = d.at < 0.6; d.c.minX = shut ? d.x - 0.1 : 1e4; d.c.maxX = shut ? d.x + 0.1 : 1e4; }
  function stepDoors(dt) { for (const k in doors) for (let i = 0; i < doors[k].length; i++) { const d = doors[k][i], t = d.open ? 1 : 0; if (d.at === t) continue; d.at = d.at < t ? Math.min(t, d.at + dt * 0.9) : Math.max(t, d.at - dt * 0.9); placeDoor(d); } }
  G.doors = doors; G.setDoor = function (k, i, open, now) { const l = i == null ? doors[k] : [doors[k][i]]; l.forEach(function (d) { d.open = !!open; if (now) { d.at = open ? 1 : 0; placeDoor(d); } }); };
  G.cellDoor = function (on) { G.setDoor('A', 2, !on, true); };

  // --------------------------------------------------------------------- sky
  const SKIES = {
    dawn: { fog: 0xb9a7ab, sun: 0xffc48f, si: 2.3, env: 0.75, lamp: 0.55, amb: 0.35 }, day: { fog: 0xa9bfd6, sun: 0xfff1d8, si: 3.5, env: 0.95, lamp: 0, amb: 0.35 },
    overcast: { fog: 0xa3a8ae, sun: 0xe6ecf2, si: 1.1, env: 1.25, lamp: 0.15, amb: 0.5 }, hot: { fog: 0xc3c6c2, sun: 0xffecc4, si: 4.1, env: 0.95, lamp: 0, amb: 0.4 },
    dusk: { fog: 0x9c8078, sun: 0xffa468, si: 2.3, env: 0.7, lamp: 0.7, amb: 0.3 }, evening: { fog: 0x4a4350, sun: 0xff9c78, si: 0.75, env: 0.6, lamp: 1, amb: 0.3 },
  };
  const SKV = 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }';
  const SKF = 'varying vec3 vD; uniform sampler2D map; uniform vec3 low; uniform float lin; void main() { vec3 d = normalize(vD); vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.31830989 / 0.546875); vec3 c = texture2D(map, vec2(uv.x, clamp(uv.y, 0.004, 0.905))).rgb; if (lin > 0.5) { c = pow(c, vec3(2.2)); c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.5); c = mix(low, c * 1.5 + 2.0 * pow(c, vec3(4.0)), smoothstep(-0.05, 0.02, d.y)); } gl_FragColor = vec4(c, 1.0); }';
  const skyU = { map: { value: null }, low: { value: new T.Color(0.2, 0.17, 0.13) }, lin: { value: 0 } }, envU = { map: { value: null }, low: { value: new T.Color(0.24, 0.2, 0.15) }, lin: { value: 1 } };
  const dome = new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({ vertexShader: SKV, fragmentShader: SKF, uniforms: skyU, side: T.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({ vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SKF, uniforms: envU, side: T.BackSide })));
  let pmrem = new T.PMREMGenerator(renderer), envs = {}; let skyName = null, sky = SKIES.day, ready = false;
  function applySky() {
    if (!ready || !skyName) return; const t = dataTex['sky_' + skyName]; skyU.map.value = t;
    if (!envs[skyName]) { envU.map.value = t; envs[skyName] = pmrem.fromScene(envScene, 0, 0.1, 50).texture; }
    scene.environment = envs[skyName];
  }
  // phones drop the graphics context in the background; the baked sky light has to be drawn again afterwards
  canvas.addEventListener('webglcontextrestored', function () { setTimeout(function () { pmrem = new T.PMREMGenerator(renderer); envs = {}; applySky(); }, 0); });
  G.setSky = function (name) {
    const s = sky = SKIES[name] || SKIES.day, k = SKIES[name] ? name : 'day', m = WD.sky[k]; skyName = k;
    const a = (m.u - 0.5) * Math.PI * 2, el = Math.max(m.el, k === 'day' || k === 'hot' ? 38 : 21) * Math.PI / 180; sunDir.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    scene.fog.color.setHex(s.fog); if (S_.winM) S_.winM.color.setRGB(m.hz[0] / 255, m.hz[1] / 255, m.hz[2] / 255, T.SRGBColorSpace).lerp(new T.Color(1, 1, 1), 0.25 * (1 - s.lamp)); if (S_.halo) { S_.halo[0].opacity = s.lamp * 0.85; S_.pool.opacity = s.lamp * 0.3; }
    G.skyBase = { hi: s.amb, hemi: hemi.color.getHex() }; inside = null; applySky();
  };

  // ------------------------------------------------- light that follows you
  const roomL = []; for (let i = 0; i < 4; i++) { const p = new T.PointLight(0xfff0d6, 0, 26, 1.6); p.position.set(0, 6, -36 + i * 9); scene.add(p); roomL.push(p); }
  let inside = null, fade = 1;
  // name: [x0, x1, z0, z1, lamp height, brightness, how close you must be before the inside is drawn]
  const ROOMS = { blk: [-18.3, 18.3, -42.3, -12.1, 8, 40, 40], bb: [-56.3, -19.7, -42.3, -12.1, 8, 40, 16], dorm: [19.7, 44.3, -42.3, -12.1, 3.7, 26, 14], seg: [45.7, 62.3, -42.3, -12.1, 3.6, 20, 12], lib: [-48.4, -28.1, -8.3, 12.3, 3.7, 26, 32], chow: [28.1, 48.4, -8.3, 12.3, 3.7, 26, 32], inf: [-70.3, -49.7, -8.3, 12.3, 3.7, 26, 12], lau: [49.7, 70.3, -8.3, 12.3, 3.7, 26, 12], hall: [-72, 72, -12.1, -7, 3.6, 18, 999] };
  G.ROOMS = ROOMS;
  function roomOf(x, z) { if (z < -8.3 || z > -12.1) for (const k in ROOMS) { const r = ROOMS[k]; if (k !== 'hall' && x > r[0] && x < r[1] && z > r[2] && z < r[3]) return k; } return z < (Math.abs(x) < 28 ? -7 : -8.3) && z > -12.2 && Math.abs(x) < 72 ? 'hall' : 'out'; }
  G.roomAt = roomOf; const away = function (r, x, z) { return Math.hypot(Math.max(r[0] - x, 0, x - r[1]), Math.max(r[2] - z, 0, z - r[3])); };
  // ------------------------------------------------- what gets drawn
  // The open doorways between rooms: the two sides, then x0, x1, y1, z for a door facing north or south, or x, z0, z1, y1.
  // Every frame, a room is drawn if it can be seen from the camera through a chain of these, and not otherwise.
  const DOORS = [['blk', 'hall', -2, 2, 3, -12.25], ['bb', 'hall', -40, -36, 3, -12.25], ['dorm', 'hall', 30, 34, 2.9, -12.25], ['seg', 'hall', 52.7, 55.3, 2.9, -12.25], ['chow', 'hall', 28.75, 32, 3, -8.25], ['lib', 'hall', -32, -28.75, 3, -8.25], ['lau', 'hall', 54.3, 57.7, 2.9, -8.25], ['inf', 'hall', -57.7, -54.3, 2.9, -8.25], ['hall', 'out', -2, 2, 3, -6.75], ['chow', 'out', null, 28.25, 0, 3, 3], ['lib', 'out', null, -28.25, 0, 3, 3]].map(function (d) {
    const c = d[2] === null ? [[d[3], 0, d[4]], [d[3], 0, d[5]], [d[3], d[6], d[4]], [d[3], d[6], d[5]]] : [[d[2], 0, d[5]], [d[3], 0, d[5]], [d[2], d[4], d[5]], [d[3], d[4], d[5]]]; return { a: d[0], b: d[1], c: c.map(function (q) { return new T.Vector4(q[0], q[1], q[2], 1); }) };
  }), pv = new T.Matrix4(), v4 = new T.Vector4(), seenR = {}; G.seen = seenR;
  function through(room, x0, y0, x1, y1, from, depth) {
    seenR[room] = true; if (depth > 4) return;
    DOORS.forEach(function (d) {
      const to = d.a === room ? d.b : d.b === room ? d.a : null; if (!to || to === from) return; let a = 9, b = 9, e = -9, f = -9, back = 0, near = false;
      d.c.forEach(function (q) { v4.copy(q).applyMatrix4(pv); if (v4.w < 0.1) { back++; return; } const x = v4.x / v4.w, y = v4.y / v4.w; a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); });
      if (back === 4) { const m = (d.c[0].x + d.c[3].x) / 2, n = (d.c[0].z + d.c[3].z) / 2; if (Math.hypot(m - camera.position.x, n - camera.position.z) > 3) return; near = true; }
      if (back || near) { a = b = -1; e = f = 1; } a = Math.max(a - 0.03, x0); b = Math.max(b - 0.03, y0); e = Math.min(e + 0.03, x1); f = Math.min(f + 0.03, y1); if (a >= e || b >= f) return; through(to, a, b, e, f, room, depth + 1);
    });
  }
  const NEAR3 = [[0, 0], [0, 0.7], [0, -0.7]];
  function tagRooms() { // once, after everything is built: which room each piece belongs to
    const c = new V3(); world.children.forEach(function (m) {
      const u = m.userData; if (u.room) return; if (/\|/.test(m.name)) { const k = m.name.split('|')[0].replace(/^(blk|bb)u$/, '$1'); u.shell = /x$/.test(k) && k !== 'x'; u.room = u.shell ? k.slice(0, -1) : k === 'yard' ? 'out' : k; if (/^out\|gravel/.test(m.name)) u.room = '*'; return; } // the ground runs under every doorway
      if (m.isSprite) { c.copy(m.position); u.r = m.scale.x * 0.35; } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.updateMatrix(); c.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrix); u.r = m.geometry.boundingSphere.radius; } u.at = c.clone(); u.room = patch(c.x, c.y, c.z).split('|')[0];
    });
  }
  function cull() {
    camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); for (const k in seenR) seenR[k] = false;
    const a = roomOf(camera.position.x, camera.position.z), b = roomOf(player.x, player.z); through(a, -1, -1, 1, 1, null, 0); if (b !== a) through(b, -1, -1, 1, 1, null, 0);
    const outer = seenR.out || seenR.hall; world.children.forEach(function (m) { const u = m.userData; m.visible = (u.room === '*' || seenR[u.room] || !!u.shell && !!outer) && (!u.at || u.at.distanceToSquared(camera.position) * 0.000036 < u.r * u.r); }); // and nothing smaller than a few dots dome.visible = !!seenR.out;
    // people: whoever is in a room you can see, with less detail the further away they are
    const px = camera.position.x, pz = camera.position.z, body = function (c) {
      const me = c === player.c, d = Math.hypot(c.g.position.x - px, c.g.position.z - pz), on = me || !!c.fight || c.g.visible && d < 75 && NEAR3.some(function (o) { return seenR[roomOf(c.g.position.x + o[0], c.g.position.z + o[1])]; });
      c.root.visible = on; c.g.matrixWorldAutoUpdate = on; if (!on) { c.blob.visible = false; return; } if (c.pose !== 'pull') c.blob.visible = true;
      const s = level > 2 ? 0.7 : 1, l = c.lod || 0, q = me || c.fight ? 0 : d < (l > 0 ? 7 : 8.5) * s ? 0 : d < (l > 1 ? 17 : 19) * s ? 1 : 2; people.detail(c, q); const near = d < 13, cast = me || d < (level > 2 ? 12 : 20);
      if (c.nr !== near) { c.nr = near; c.small.forEach(function (m) { m.visible = near; }); } if (c.cs !== cast) { c.cs = cast; c.meshes.forEach(function (m) { m.castShadow = cast; }); }
    };
    if (player.c) body(player.c); for (let i = 0; i < walkers.length; i++) body(walkers[i]); for (const k in npcs) body(npcs[k]);
  }
  function stepLight(dt) {
    const r = roomOf(player.x, player.z);
    if (r !== inside) { if (inside === null) { inside = r; fade = 1; } else { fade -= dt * 5; if (fade <= 0) { inside = r; fade = 0; } } } else fade = Math.min(1, fade + dt * 4);
    const ind = inside !== 'out'; S_.roofs.forEach(function (m) { m.castShadow = !ind; });
    // indoors the one shadow-casting light becomes the ceiling lights; outdoors it is the sun
    if (ind) { sun.color.setHex(0xfff3e0); sun.intensity = 1.55 * fade; tgt2.set(0.16, 1, 0.12).normalize(); } else { sun.color.setHex(sky.sun); sun.intensity = sky.si * fade; tgt2.copy(sunDir); }
    const cx = player.x - Math.sin(cam.yaw) * 6, cz = player.z - Math.cos(cam.yaw) * 6, tx = shadowR * 2 / sun.shadow.mapSize.x; // keep shadow edges still while walking
    sun.target.position.set(Math.round(cx / tx) * tx, 0, Math.round(cz / tx) * tx); sun.position.copy(sun.target.position).addScaledVector(tgt2, 70);
    let near = r, bd = 1e9; if (!ROOMS[r] || r === 'hall') for (const k in ROOMS) if (k !== 'hall') { const d = away(ROOMS[k], player.x, player.z); if (d < bd) { bd = d; near = k; } }
    const q = ROOMS[near], cx2 = (q[0] + q[1]) / 2, big = near === 'blk' || near === 'bb', warm = near === 'lib' ? 0xffdcae : 0xfff3dd;
    [0, 1].forEach(function (i) { roomL[i].position.set(cx2, q[4], q[2] + (q[3] - q[2]) * (i ? 0.78 : 0.25)); roomL[i].intensity = q[5] * (big ? 1 : 0.75); roomL[i].color.setHex(warm); });
    roomL[2].position.set(Math.max(-66, Math.min(66, player.x)), 3.5, -9.8); roomL[2].intensity = r === 'out' ? 10 : 18;
    const rel = player.x - cx2, cell = big && Math.abs(rel) > 12.4 && r === near; roomL[3].position.set(cx2 + Math.sign(rel) * 15.4, player.y + 2.75, -39 + 6 * Math.max(0, Math.min(4, Math.floor((player.z + 42) / 6)))); roomL[3].distance = 7; roomL[3].intensity += ((cell ? 7 : 0) - roomL[3].intensity) * Math.min(1, dt * 6);
  }
  const tgt2 = new V3();

  // -------------------------------------------------------------- characters
  let people = null, frameNo = 0; const eye = new V3(), fwd = new V3();
  function makeChar(id, scale, look) {
    const c = people.make(id, scale, look); scene.add(c.g);
    c.blob = new T.Mesh(S_.blobG, S_.blob); c.blob.scale.set(0.95, 1, 0.8); c.blob.position.y = 0.045; c.blob.renderOrder = 1; c.g.add(c.blob);
    c.turn = (Math.random() * 4) | 0; c.lag = 0; return c;
  }
  function animChar(c, dt, moving) {
    // people far off or behind the camera are animated less often
    if (!c.root.visible && !c.fight && c !== player.c) { c.lag = 0; c.px = null; return; } // nobody can see him
    c.lag += dt; const dx = c.x - camera.position.x, dz = c.z - camera.position.z, d = Math.hypot(dx, dz), behind = dx * fwd.x + dz * fwd.z < -1;
    const far = level >= 4 ? 15 : 28, every = c === player.c || c.fight ? 1 : behind && d > 3 ? 6 : d > far * 1.7 ? 3 : d > far ? 2 : 1;
    if ((frameNo + c.turn) % every) return;
    if (c !== player.c) { const q = Math.hypot(player.x - c.x, player.z - c.z); c.look = q < 3.4 && !c.fight ? player : null; }
    const step = Math.min(0.12, c.lag); c.lag = 0; people.anim(c, step, moving);
    const flat = c.fight && c.fight.d; c.blob.visible = c.pose !== 'pull'; c.blob.scale.set(flat ? 1.3 : c.pose === 'sit' ? 1.1 : 0.95, 1, flat || c.pose === 'floorwork' ? 1.9 : c.pose === 'floor' ? 1.5 : 0.8);
    if (c.pose === 'lift' && !c.bar) c.bar = makeBar(c.g);
    if (c.bar) { c.bar.visible = c.pose === 'lift'; if (c.bar.visible) people.hands(c, c.bar.position); }
  }
  function nameTag(text) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: textTex(text, { w: 384, h: 80, font: '700 44px', stroke: 'rgba(0,0,0,.85)', fg: '#f3ecd8' }), depthTest: false, transparent: true }));
    sp.scale.set(1.35, 0.28, 1); sp.renderOrder = 5; sp.visible = false;
    return sp;
  }


  const CAST = { raymond: 'Raymond', nathan: 'Nathan', alvarez: 'Officer Alvarez', briggs: 'Officer Briggs', tiny: 'Tiny', cutter: 'Cutter', rowA: 'Row soldier', rowB: 'Row soldier', duke: 'Duke', clerk: 'Ms. Okafor', dee: "Lil' Dee", dom2: 'Old Man Suggs', f1: 'Inmate', f2: 'Inmate' };
  const STYLE = { alvarez: 2, briggs: 1, cutter: 1, rowB: 1, clerk: 2, f2: 1 };
  const npcs = {}; G.npcs = npcs;
  function buildCast() {
    Object.keys(CAST).forEach(function (id) {
      const c = makeChar(id);
      c.id = id; c.name = CAST[id]; c.x = 0; c.z = 0; c.rot = 0; c.known = false; c.style = STYLE[id] || 0;
      c.tag = nameTag(c.name); c.tag.position.y = c.d.h + 0.24; c.g.add(c.tag);
      c.g.visible = false; npcs[id] = c;
    });
  }
  // the person named in the dialogue box moves their hands while the line is up
  G.talk = function (name) { Object.keys(npcs).forEach(function (id) { const c = npcs[id]; if (c.g.visible && c.name === name) c.talk = 3.2; }); };
  // place: {id:[x,z,rot,pose]} — anyone not listed is hidden
  G.placeCast = function (place) {
    Object.keys(npcs).forEach(function (id) {
      const c = npcs[id], p = place[id];
      c.flail = 0; c.walkTo = null;
      if (!p) { c.g.visible = false; return; }
      c.g.visible = true; c.x = p[0]; c.z = p[1]; c.rot = p[2] || 0; c.pose = p[3] || 'stand';
      c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.rot;
    });
  };
  G.moveNpc = function (id, x, z, rot, pose) {
    const c = npcs[id]; c.g.visible = true; c.x = x; c.z = z; if (rot != null) c.rot = rot; if (pose) c.pose = pose;
    c.g.position.set(x, 0, z); c.g.rotation.y = c.rot;
  };
  G.npcWalk = function (id, x, z, speed) { npcs[id].walkTo = { x: x, z: z, s: speed || 2.4 }; };

  // ambient population. 0-12 the men of A-Block, 13-14 yard officers, 15-19 B-Block, 20-22 the dorm, 23+ officers on rounds
  const ZONES = { day: [-10, 10, -39.6, -16.2], yard: [-25, 25, -5, 27], bb: [-47, -29, -39, -16.2], dorm: [23, 41, -18, -13.5] };
  const TIER = function (ox, y, s) { const a = ox + s * 12.3; return [[a, -41], [a, -13.6], [ox + s * 11.9, -13.6], [ox + s * 11.9, -41]]; };
  const BLOCK = function (ox) { return [[ox - 12.1, -16.6], [ox - 12.1, -40], [ox - 3, -40.2], [ox + 3, -40.2], [ox + 12.1, -40], [ox + 12.1, -14.5], [ox - 3, -14.5], [ox - 3.6, -16.6]]; };
  const ROUNDS = [ // [name of the post, floor height, route]
    ['A-Block floor', 0, BLOCK(0)], ['A-Block tier 2', 3.45, TIER(0, 3.45, -1)], ['A-Block tier 3', 6.65, TIER(0, 6.65, 1)], ['B-Block floor', 0, BLOCK(-38)], ['B-Block tier 2', 3.45, TIER(-38, 3.45, 1)],
    ['Main hallway', 0, [[-66, -10.6], [66, -10.6], [66, -9.6], [-66, -9.6]]], ['Dorm', 0, [[32, -14], [29.6, -16], [29.6, -40.5], [34.4, -40.5], [34.4, -16]]], ['Seg', 0, [[54, -14], [54, -40.5]]], ['Yard fence', 0, [[-26.5, -5.4], [26.5, -5.4], [26.5, 28.6], [-26.5, 28.6]]],
  ];
  // men who spend the day in their cells upstairs: x, height, z, facing, body, pose
  const CELLMEN = [[-16.95, 3.45, -34.4, 1.57, 'w7', 'sit'], [16.95, 3.45, -34.65, -1.57, 'w2', 'sit'], [15.1, 3.45, -34.65, 1.57, 'w0', 'sit'], [-15.2, 3.45, -20.6, 0, 'w6', 'floorwork'], [16.95, 3.45, -22.6, -1.57, 'w3', 'sit'], [-16.95, 6.65, -26.75, -1.57, 'w4', 'stand'], [16.9, 6.65, -26.1, 1.57, 'w5', 'sit'], [-16.95, 6.65, -16.6, 1.57, 'w1', 'sit'],
    // B-Block, behind doors that stay shut (the last value). Some stand at the bars, where you can talk to them
    [-51.55, 3.45, -32.3, 1.57, 'w6', 'stand', 1], [-54.95, 3.45, -22.6, 1.57, 'w4', 'sit', 1], [-22.9, 3.45, -26.4, 0, 'w0', 'floorwork', 1], [-24.45, 3.45, -14.4, -1.57, 'w7', 'stand', 1], [-54.9, 6.65, -26.1, -1.57, 'w3', 'sit', 1], [-24.45, 6.65, -32.3, -1.57, 'w5', 'stand', 1], [-51.55, 6.65, -20.3, 1.57, 'w2', 'stand', 1], [-21.05, 6.65, -16.6, -1.57, 'w1', 'sit', 1]];
  // the soup trader stands downstairs in whichever house you live in
  G.TRADE = { blk: [4.4, -14.9], bb: [-41.8, -14.9], dorm: [36.6, -14.9] }; CELLMEN.push([4.4, 0, -14.9, Math.PI, 'w1', 'stand']);
  const CAP = { cap: 1, badge: 1 }, COPB = { 13: ['alvarez', { tone: 1.18, hair: 'blond', height: 0.97 }], 14: ['briggs', { tone: 0.8 }], 23: ['clerk', { tone: 1.1, x: CAP }], 24: ['g0', null], 25: ['alvarez', { tone: 0.92, hair: 'black' }], 26: ['alvarez', { tone: 1.28, hair: 'red', height: 1.03 }], 27: ['briggs', { tone: 1.05, height: 0.97 }], 28: ['g0', { tone: 0.72 }], 29: ['clerk', { tone: 0.85, height: 1.03, weight: 1.06, x: CAP }], 30: ['briggs', { tone: 0.95, height: 1.04 }], 31: ['alvarez', { tone: 0.72, hair: 'black', height: 1.02 }] };
  const walkers = []; G.walkers = walkers; G.ROUNDS = ROUNDS;
  function buildWalkers() {
    for (let i = 0; i < 27 + ROUNDS.length + CELLMEN.length; i++) {
      const last = i === 23 + ROUNDS.length, plus = i - 24 - ROUNDS.length, fem = [13, 23, 25, 26, 29, 31].indexOf(i) >= 0, cell = i - 27 - ROUNDS.length, cop = !last && plus < 0 && (i === 13 || i === 14 || i > 22), zone = i < 6 || plus >= 0 ? 'day' : i < 15 ? 'yard' : i < 20 ? 'bb' : 'dorm', c = makeChar(fem || cop ? COPB[i][0] : cell >= 0 ? CELLMEN[cell][4] : plus >= 0 ? ['w4', 'w5', 'w1'][plus] : 'w' + (i * (i > 14 ? 3 : 1)) % 8, plus === 0 ? 1.06 : i % 3 === 1 && i > 7 ? 0.975 : 1, fem || cop ? COPB[i][1] : null), z = ZONES[zone];
      c.zone = zone; c.x = z[0] + Math.random() * (z[1] - z[0]); c.z = z[2] + Math.random() * (z[3] - z[2]); c.style = i % 5 === 1 ? 1 : i % 5 === 3 ? 2 : 0; c.y = 0;
      c.wait = Math.random() * 5; c.tx = c.x; c.tz = c.z; c.speed = 1.15 + Math.random() * 0.5; c.sp = 0; c.rot = 0; c.path = null; if (i > 14) c.on = true; c.fem = fem;
      if (last) { c.zone = 'ink'; c.y = 3.45; c.x = -15.75; c.z = -34.25; c.rot = -Math.PI / 2 - 0.25; c.still = true; c.pose = 'sit'; } if (cell >= 0) { const q = CELLMEN[cell]; c.zone = 'cell'; c.x = q[0]; c.y = q[1]; c.z = q[2]; c.rot = q[3]; c.pose = q[5]; c.still = true; c.behind = !!q[6]; if (cell === CELLMEN.length - 1) { c.frozen = true; c.tag = nameTag('Nickels: soups for cash'); c.tag.scale.set(1.9, 0.4, 1); c.tag.position.y = c.d.h + 0.3; c.g.add(c.tag); } }
      if (cop && i > 22) { const r = ROUNDS[i - 23]; c.post = r[0]; c.y = r[1]; c.route = r[2]; c.leg = (Math.random() * r[2].length) | 0; c.x = r[2][c.leg][0]; c.z = r[2][c.leg][1]; c.speed = 1.25; c.zone = 'round'; }
      walkers.push(c);
    }
  }
  G.setCrowd = function (mode) { // 'normal' | 'none' | 'lockdown' | 'few'
    walkers.forEach(function (c, i) {
      if (c.route) { c.on = true; return; } if (c.still) { c.on = true; return; } // they are in their cells whatever the day is
      const z = c.turf || ZONES[c.zone], far = i > 14;
      c.path = null; c.done = false; const show = mode === 'normal' || (mode === 'lockdown' && !far) || (mode === 'few' && i % 3 === 0); if (far) c.on = show; c.g.visible = show;
      if (mode === 'normal' || mode === 'few') { c.x = z[0] + Math.random() * (z[1] - z[0]); c.z = z[2] + Math.random() * (z[3] - z[2]); c.tx = c.x; c.tz = c.z; c.speed = 1.2 + Math.random() * 0.6; }
      if (mode === 'lockdown' && !far) {
        const s = i % 2 ? 1 : -1, k = i % 5;
        c.path = c.zone === 'yard' ? [[(Math.random() - 0.5) * 2, -6], [(Math.random() - 0.5) * 2, -10], [(Math.random() - 0.5) * 2, -15]] : [];
        c.path.push([s * 11.6, -39 + 6 * k], [s * 14, -39 + 6 * k]);
        c.speed = 3.6 + Math.random() * 1.6; c.wait = Math.random() * 2.5;
      }
    });
  };
  // turning speeds up and slows down instead of snapping to a new direction
  function steer(c, want, dt, top) { const d = lerpAngle(0, Math.atan2(Math.sin(want - c.rot), Math.cos(want - c.rot)), 1), w = clamp(d * 6.5, -top, top); c.tr = (c.tr || 0) + (w - (c.tr || 0)) * Math.min(1, dt * 11); c.rot += c.tr * dt; }
  function turnTo(c, dt) { if (c.turnTo == null) return; steer(c, c.turnTo, dt, 5.5); if (Math.abs(Math.atan2(Math.sin(c.turnTo - c.rot), Math.cos(c.turnTo - c.rot))) < 0.02) { c.turnTo = null; c.tr = 0; } }
  // bumping into things moves a man in small steps; what is drawn glides between them
  function glide(c, dt) { const e = 1 - Math.exp(-dt * 18); if (c.gx == null || Math.abs(c.x - c.gx) + Math.abs(c.z - c.gz) > 1) { c.gx = c.x; c.gz = c.z; } else { c.gx += (c.x - c.gx) * e; c.gz += (c.z - c.gz) * e; } c.g.position.set(c.gx, c.y, c.gz); c.g.rotation.y = c.rot; }
  function coast(c, dt) { c.sp *= Math.exp(-dt * 6); if (c.sp < 0.05) { c.sp = 0; return false; } c.x += Math.sin(c.rot) * c.sp * dt; c.z += Math.cos(c.rot) * c.sp * dt; if (!c.y) resolve(c, 0.3); return true; }
  function stepWalker(c, dt) {
    if (c.on != null) c.g.visible = c.on && Math.hypot(c.x - player.x, c.z - player.z) < 46;
    if (!c.g.visible && !c.route) return;
    if (c.frozen || c.still) { turnTo(c, dt); c.gx = c.x; c.gz = c.z; c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.rot; animChar(c, dt, false); return; }
    let moving = false;
    if (c.route && c.g.visible) { // walk up to an officer and he stops for a moment
      const px = player.x - c.x, pz = player.z - c.z; c.halt = (c.halt == null ? 5 : c.halt) + dt * 0.35; if (Math.hypot(px, pz) < 1.9 && Math.abs(player.y - c.y) < 1 && c.halt > 0.5) { c.halt = Math.min(5, c.halt) - dt * 1.35; const mv = coast(c, dt); if (!mv) steer(c, Math.atan2(px, pz), dt, 4); glide(c, dt); animChar(c, dt, mv); return; } c.halt = Math.min(5, c.halt);
    }
    if (c.wait > 0) { c.wait -= dt; moving = coast(c, dt); if (!moving) c.tr = 0; }
    else {
      if (c.path) {
        if (!c.path.length) { c.g.visible = false; return; }
        c.tx = c.path[0][0]; c.tz = c.path[0][1];
      }
      if (c.route) { c.tx = c.route[c.leg][0]; c.tz = c.route[c.leg][1]; }
      const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
      if (d < 0.4) {
        if (c.path) c.path.shift();
        else if (c.route) { c.leg = (c.leg + 1) % c.route.length; c.wait = Math.random() < 0.5 ? 1 + Math.random() * 3 : 0; }
        else { const z = c.turf || ZONES[c.zone]; c.tx = z[0] + Math.random() * (z[1] - z[0]); c.tz = z[2] + Math.random() * (z[3] - z[2]); c.wait = 1 + Math.random() * 7; }
      } else {
        // turn first, then go: he walks where he is facing, easing in and out
        const ox = c.x, oz = c.z, want = Math.atan2(dx, dz), off = Math.abs(Math.atan2(Math.sin(want - c.rot), Math.cos(want - c.rot))), sure = c.path || c.route;
        const top = c.speed * Math.max(0.12, Math.cos(Math.min(1.5, off))) * (sure ? 1 : Math.min(1, 0.35 + d * 0.6)); c.sp += (top - c.sp) * Math.min(1, dt * 4);
        steer(c, want, dt, sure ? 5.5 : 3.6); const f = off < 0.5 ? 0 : 1, hx = f ? Math.sin(c.rot) : dx / d, hz = f ? Math.cos(c.rot) : dz / d;
        c.x += hx * c.sp * dt; c.z += hz * c.sp * dt;
        if (!c.y && c.g.visible) resolve(c, 0.3);
        if (!sure && c.sp > 0.5 && Math.hypot(c.x - ox, c.z - oz) < c.sp * dt * 0.3) { c.tx = c.x; c.tz = c.z; }
        moving = true;
      }
    }
    glide(c, dt);
    if (c.g.visible) animChar(c, dt, moving, c.speed * 3.2);
  }

  // --------------------------------------------------------------- collision
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
  function resolve(p, r) {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < solid2D.length; i++) {
        const c = solid2D[i];
        if (p.x < c.minX - r || p.x > c.maxX + r || p.z < c.minZ - r || p.z > c.maxZ + r) continue;
        const cx = clamp(p.x, c.minX, c.maxX), cz = clamp(p.z, c.minZ, c.maxZ);
        const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
        else {
          const l = p.x - c.minX, rr = c.maxX - p.x, t = p.z - c.minZ, b = c.maxZ - p.z, m = Math.min(l, rr, t, b);
          if (m === l) p.x = c.minX - r; else if (m === rr) p.x = c.maxX + r; else if (m === t) p.z = c.minZ - r; else p.z = c.maxZ + r;
        }
      }
    }
  }
  // Height of the floor under a point: the highest surface you could step onto from height y.
  G.floorAt = function (x, z, y) {
    if (z > -12.3 || z < -42.2) return 0; const l = Math.abs(x) < 18.3 ? x : Math.abs(x + 38) < 18.3 ? x + 38 : null; if (l == null) return 0;
    let best = 0; const top = y + 0.62, on = function (h) { if (h <= top && h > best) best = h; }, a = Math.abs(l), k = clamp((l + 11.4) / 3.1, 0, 1);
    for (let f = 0; f < 2; f++) { const b = f ? 3.45 : 0, r = f ? 1.6 : 1.725; if (a > 11.38 || z < -40.55) on(b + r * 2); if (l < -6.9 && l > -11.4 && z > -15.05) { if (l > -8.3) on(b + r); else if (z < -13.75) on(b + r * k); else on(b + r + r * (1 - k)); } }
    return best;
  };
  function resolveUp(p, r) { // the same as resolve, for someone who is off the ground floor
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i]; if (c.minY > p.y + 1.6 || c.maxY < p.y + 0.3 || p.x < c.minX - r || p.x > c.maxX + r || p.z < c.minZ - r || p.z > c.maxZ + r) continue;
      const cx = clamp(p.x, c.minX, c.maxX), cz = clamp(p.z, c.minZ, c.maxZ), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r || d2 < 1e-8) continue; const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r;
    }
  }
  function pointBlocked(x, y, z) {
    const e = 0.22;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i]; if (c.noCam) continue;
      if (x > c.minX - e && x < c.maxX + e && z > c.minZ - e && z < c.maxZ + e && y > c.minY - e && y < c.maxY + e) return true;
    }
    return false;
  }

  // ------------------------------------------------------------------ player
  const player = { x: 0, y: 0, z: -14, rot: Math.PI, c: null, vx: 0, vz: 0 };
  G.player = player;
  const cam = { yaw: 0, pitch: 0.28, dist: 4.4, cur: 4.4 };
  G.cam = cam;
  G.teleport = function (x, z, rot, yaw, y) { player.y = y || 0;
    player.x = x; player.z = z; player.rot = rot || 0;
    cam.yaw = yaw != null ? yaw : player.rot + Math.PI; cam.pitch = 0.28;
  };

  // ------------------------------------------------------------------- input
  const keys = {};
  const input = { mx: 0, my: 0, run: false };
  G.input = input; G.locked = true; // locked = player control disabled
  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return; // typing
    keys[e.code] = true;
    if (G.gameKey) { if (!e.repeat) G.gameKey(e); if (e.code === 'Space') e.preventDefault(); return; }
    if (G.onKey) G.onKey(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0 && !e.target.closest('button')) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; if (G.gameKeyUp) G.gameKeyUp(e); });
  window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; });

  // pointer: mouse drag = look. touch: left half = move stick, right half = look
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let look = { id: null, x: 0, y: 0 };
  const stickEl = document.getElementById('stick'), nubEl = document.getElementById('nub');
  canvas.addEventListener('pointerdown', function (e) {
    if (G.audioInit) G.audioInit();
    if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45 && stick.id === null) {
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
      stickEl.hidden = false; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; nubEl.style.transform = '';
    } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* optional */ }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerId === stick.id) {
      let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy), max = 56;
      if (d > max) { dx *= max / d; dy *= max / d; }
      stick.x = dx / max; stick.y = dy / max; nubEl.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    } else if (e.pointerId === look.id) {
      const k = e.pointerType === 'touch' ? 0.007 : 0.005;
      cam.yaw -= (e.clientX - look.x) * k; cam.pitch = clamp(cam.pitch + (e.clientY - look.y) * k * 0.8, -0.15, 1.1);
      look.x = e.clientX; look.y = e.clientY;
    }
  });
  function pUp(e) {
    if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stickEl.hidden = true; }
    if (e.pointerId === look.id) look.id = null;
  }
  canvas.addEventListener('pointerup', pUp); canvas.addEventListener('pointercancel', pUp);
  canvas.addEventListener('wheel', function (e) { cam.dist = clamp(cam.dist + e.deltaY * 0.004, 2.2, 7); }, { passive: true });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ------------------------------------------------------------------- audio
  let ac = null, master = null, sirenNodes = null, muted = false;
  G.audioInit = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
      // room tone
      const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = ac.createGain(); g.gain.value = 0.16; src.connect(g); g.connect(master); src.start();
    } catch (err) { ac = null; }
  };
  G.setMuted = function (m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; };
  function noiseBurst(dur, freq, gain, q) {
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    const g = ac.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(master); s.start();
  }
  function tone(freq, dur, gain, type, when) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (when || 0);
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  G.sfx = {
    step: function () { noiseBurst(0.07, 500 + Math.random() * 300, 0.12, 1.2); },
    blip: function () { tone(660, 0.06, 0.05, 'triangle'); },
    good: function () { tone(520, 0.12, 0.06, 'triangle'); tone(780, 0.16, 0.05, 'triangle', 0.09); },
    bad: function () { tone(180, 0.22, 0.09, 'sawtooth'); },
    hit: function (hard) { noiseBurst(hard ? 0.2 : 0.12, hard ? 240 : 420, hard ? 0.7 : 0.45, 0.8); if (hard) tone(70, 0.2, 0.25); },
    clang: function () { noiseBurst(0.5, 900, 0.5, 3); tone(93, 1.6, 0.35); tone(187, 1.1, 0.18); tone(411, 0.7, 0.08); },
    siren: function (on) {
      if (!ac) return;
      if (on && !sirenNodes) {
        const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
        o.type = 'square'; o.frequency.value = 620; l.frequency.value = 0.9; lg.gain.value = 180;
        l.connect(lg); lg.connect(o.frequency); g.gain.value = 0.07; o.connect(g); g.connect(master); o.start(); l.start();
        sirenNodes = [o, l];
      } else if (!on && sirenNodes) { sirenNodes.forEach(function (n) { try { n.stop(); } catch (e) { /* stopped */ } }); sirenNodes = null; }
    },
  };

  // ---------------------------------------------------------- marker beacon
  const beacon = new T.Group();
  const beam = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 7, 16, 1, true),
    new T.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
  beam.position.y = 3.5;
  const ring = new T.Mesh(new T.RingGeometry(0.55, 0.75, 24), new T.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
  beacon.add(beam, ring); beacon.visible = false; scene.add(beacon);
  G.marker = null;
  G.setMarker = function (p) { G.marker = p; beacon.visible = !!p; if (p) beacon.position.set(p.x, p.y || 0, p.z); };

  // barbell held during a lifting set
  function makeBar(parent) {
    const g = new T.Group(), st = new T.MeshStandardMaterial({ color: 0xb7bdbf, metalness: 0.9, roughness: 0.28 }), rb = new T.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.8 });
    const add = function (r, h, x, m) { const q = new T.Mesh(new T.CylinderGeometry(r, r, h, 30), m); q.rotation.z = Math.PI / 2; q.position.x = x; q.castShadow = true; g.add(q); };
    add(0.014, 1.9, 0, st); [-1, 1].forEach(function (s) { add(0.21, 0.045, s * 0.72, rb); add(0.17, 0.045, s * 0.78, rb); add(0.03, 0.05, s * 0.84, st); });
    parent.add(g); return g;
  }

  // basketball: one shot arcs from the free-throw spot to the rim
  const ball = (function () {
    const k = mk2d(256, 128), x = k[1]; x.fillStyle = '#c1622b'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 2600; i++) { x.fillStyle = i % 2 ? 'rgba(60,24,8,.18)' : 'rgba(255,190,130,.12)'; x.fillRect(Math.random() * 256, Math.random() * 128, 1.5, 1.5); }
    x.strokeStyle = '#24150e'; x.lineWidth = 3; [0, 64, 128, 192, 256].forEach(function (u) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, 128); x.stroke(); }); x.beginPath(); x.moveTo(0, 64); x.lineTo(256, 64); x.stroke();
    return new T.Mesh(new T.SphereGeometry(0.12, 28, 20), new T.MeshStandardMaterial({ map: canvasTex(k[0]), roughness: 0.75 }));
  })(); ball.castShadow = true; ball.visible = false; scene.add(ball);
  let shot = null;
  G.shootBall = function (ok) { shot = { t: 0, ok: ok, dx: ok ? 0 : (Math.random() < 0.5 ? -0.45 : 0.35), dz: ok ? 0 : (Math.random() - 0.5) * 0.7 }; ball.visible = true; };
  function stepBall(dt) {
    if (!shot) return;
    shot.t += dt * (G.fast ? 6 : 1); const k = shot.t / 0.85, x1 = 21.85 + shot.dx, z1 = 19 + shot.dz;
    ball.rotation.z += dt * 9; if (k < 1) ball.position.set(16.9 + (x1 - 16.9) * k, 1.95 + 1.1 * k + 2.4 * 4 * k * (1 - k) * 0.6, 19 + (z1 - 19) * k);
    else { const q = shot.t - 0.85; ball.position.set(x1 - (shot.ok ? 0 : q * 2.2), Math.max(0.13, 3.05 - 4.9 * q * q), z1 + (shot.ok ? 0 : q * shot.dz * 3)); if (q > 1.2) { ball.visible = false; shot = null; } }
  }

  // -------------------------------------------------------------------- loop
  G.alarm = false;
  G.updates = [];
  let last = 0, stepAcc = 0, alarmed = false;
  // keep the frame rate playable: lower the internal resolution, then the shadow detail, on slow devices
  let slow = 0, seen = 0, level = 0, was = 0, vain = 0; G.quality = 'auto'; G.level = function () { return level; };
  function adapt(ms) { // below about 48 frames a second, give something up; if twice running that did not help, the graphics are not the problem
    if (G.quality !== 'auto' || document.hidden || ms > 400 || level >= 6) return; if (++seen < 40) return;
    slow = slow ? slow * 0.96 + ms * 0.04 : ms; if (seen < 130) return; if (was && seen === 130) { vain = slow > was * 0.94 ? vain + 1 : 0; was = 0; } if (slow < 21 || vain >= 2 && slow < 36) return; was = slow; seen = 0; slow = 0; level++;
    if (level <= 3) { ratio = Math.max(0.6, ratio * 0.78); renderer.setPixelRatio(ratio); resize(); }
    else if (level === 4) { sun.shadow.mapSize.setScalar(1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.needsUpdate = true; renderer.shadowMap.type = T.PCFShadowMap; scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; }); }
    else if (level === 5) walkers.concat(Object.keys(npcs).map(function (i) { return npcs[i]; })).forEach(function (c) { c.meshes.forEach(function (m) { m.castShadow = false; }); });
  }
  const tgt = new T.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last, dt = Math.min(0.05, raw / 1000 || 0.016); last = now; frameNo++; camera.getWorldDirection(fwd); adapt(raw);

    // movement
    let ix = 0, iy = 0;
    if (!G.locked) {
      if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
      if (keys.KeyD) ix += 1; if (keys.KeyA) ix -= 1;
      if (keys.ArrowLeft) cam.yaw += dt * 2.2; if (keys.ArrowRight) cam.yaw -= dt * 2.2;
      ix += stick.x; iy -= stick.y;
    }
    const mag = Math.hypot(ix, iy);
    let moving = false, run = false, wx = 0, wz = 0;
    if (mag > 0.12) {
      const n = Math.min(1, mag); ix /= mag; iy /= mag;
      run = !G.noRun && (keys.ShiftLeft || keys.ShiftRight || (stick.id !== null && mag > 0.92));
      const sp = (run ? 5.6 * (1 + (G.S && G.S.skill ? G.S.skill.wind : 0) / 300) * (G.shoes || 1) : 3.1) * n;
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      wx = (fx * iy + rx * ix) * sp; wz = (fz * iy + rz * ix) * sp;
    }
    // speed builds up and falls off instead of switching on and off
    if (player.c.fight || player.c.pose !== 'stand') player.vx = player.vz = 0;
    const ease = 1 - Math.exp(-dt * (mag > 0.12 ? 8 : 13)); player.vx += (wx - player.vx) * ease; player.vz += (wz - player.vz) * ease;
    const vel = Math.hypot(player.vx, player.vz); if (vel < 0.08 && mag <= 0.12) player.vx = player.vz = 0;
    else { moving = true; player.x += player.vx * dt; player.z += player.vz * dt; if (mag > 0.12) { const w = Math.atan2(player.vx, player.vz), d = Math.atan2(Math.sin(w - player.rot), Math.cos(w - player.rot)); player.tr = (player.tr || 0) + (clamp(d * 13, -15, 15) - (player.tr || 0)) * Math.min(1, dt * 24); player.rot += player.tr * dt; player.turnTo = null; } }
    if (mag <= 0.12) { player.tr = 0; turnTo(player, dt); }
    // push out of people, then world
    const push = function (c, r) {
      if (!c.g.visible || Math.abs((c.y || 0) - player.y) > 1.2) return;
      const dx = player.x - c.x, dz = player.z - c.z, d = Math.hypot(dx, dz);
      if (d < r && d > 1e-4) { player.x = c.x + dx / d * r; player.z = c.z + dz / d * r; }
    };
    for (const id in npcs) push(npcs[id], 0.62);
    for (let i = 0; i < walkers.length; i++) push(walkers[i], 0.55);
    if (player.y > 0.25) resolveUp(player, 0.3); else resolve(player, 0.34);
    { const f = G.floorAt(player.x, player.z, player.y), d = f - player.y; player.y = Math.abs(d) < 0.004 ? f : player.y + d * Math.min(1, dt * (d < -0.7 ? 7 : 16)); }
    player.c.x = player.x; player.c.z = player.z; player.c.rot = player.rot;
    player.c.g.position.set(player.x, player.y, player.z); player.c.g.rotation.y = player.rot;
    player.c.limp = G.S && G.S.stats && G.S.stats.health < 35 ? 0.5 + (35 - G.S.stats.health) / 70 : 0;
    animChar(player.c, dt, moving); if (player.c.step !== stepAcc) { stepAcc = player.c.step; if (moving) G.sfx.step(); }

    // cast
    for (const id in npcs) {
      const c = npcs[id]; if (!c.g.visible) continue;
      let mv = !!c.marching;
      if (c.walkTo) {
        const dx = c.walkTo.x - c.x, dz = c.walkTo.z - c.z, d = Math.hypot(dx, dz);
        if (d < 0.15) { c.walkTo = null; c.sp = 0; }
        else { c.sp = (c.sp || 0) + (c.walkTo.s * Math.min(1, 0.4 + d) - (c.sp || 0)) * Math.min(1, dt * 6); c.x += dx / d * Math.min(d, c.sp * dt); c.z += dz / d * Math.min(d, c.sp * dt); steer(c, Math.atan2(dx, dz), dt, 6); mv = true; }
      } else turnTo(c, dt);
      c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.rot;
      animChar(c, dt, mv, 8);
      c.tag.visible = c.known && c.root.visible && Math.hypot(player.x - c.x, player.z - c.z) < 9;
    }
    for (let i = 0; i < walkers.length; i++) stepWalker(walkers[i], dt);

    stepBall(dt);
    // camera
    tgt.set(player.x, player.y + 1.55, player.z);
    const cp = Math.cos(cam.pitch), ox = Math.sin(cam.yaw) * cp, oy = Math.sin(cam.pitch), oz = Math.cos(cam.yaw) * cp;
    const want = cam.dist * (G.portrait ? 1.3 : 1);
    let d = want;
    for (let s = 0.5; s <= want; s += 0.2) {
      if (pointBlocked(tgt.x + ox * s, tgt.y + oy * s, tgt.z + oz * s)) { d = Math.max(0.5, s - 0.3); break; }
    }
    cam.cur += (d - cam.cur) * Math.min(1, dt * (d < cam.cur ? 30 : 5));
    camera.position.set(tgt.x + ox * cam.cur, tgt.y + oy * cam.cur, tgt.z + oz * cam.cur);
    camera.lookAt(tgt);
    player.c.g.visible = cam.cur > 0.9;
    if (G.stage) { const q = G.stage, a = player.rot + q.turn, y = q.face ? 1.62 * (player.c.g.scale.y || 1) : 1.02, r = q.face ? 0.95 : 3.1, w = G.portrait ? 0 : (q.face ? 0.32 : 0.95), h = G.portrait ? (q.face ? -0.2 : -0.75) : 0; player.c.g.visible = true; camera.position.set(player.x + Math.sin(a) * r, y + 0.05, player.z + Math.cos(a) * r); camera.lookAt(player.x - Math.cos(a) * w, y + h, player.z + Math.sin(a) * w); }

    stepLight(dt); stepDoors(dt); cull(); dome.position.copy(camera.position);

    if (G.alarm) { // red beacons sweep the rooms
      const p = 0.5 + 0.5 * Math.sin(now / 160);
      hemi.color.setRGB(1, 0.55 + 0.35 * (1 - p), 0.5 + 0.4 * (1 - p)); hemi.intensity = G.skyBase.hi * (0.75 + 0.5 * p);
      roomL.forEach(function (l, i) { l.color.setRGB(1, 0.2 + 0.6 * (1 - p), 0.14 + 0.6 * (1 - p)); l.intensity *= 0.7 + p; }); if (inside !== 'out') sun.color.setRGB(1, 0.45 + 0.4 * (1 - p), 0.4 + 0.4 * (1 - p)); alarmed = true;
    } else { if (alarmed) { alarmed = false; roomL.forEach(function (l) { l.color.setHex(0xfff0d6); }); } hemi.color.setHex(0xdfe9f5); hemi.intensity = G.skyBase.hi; }

    if (beacon.visible) { ring.scale.setScalar(1 + 0.15 * Math.sin(now / 250)); beam.material.opacity = 0.13 + 0.05 * Math.sin(now / 400); }
    for (let i = 0; i < G.updates.length; i++) G.updates[i](dt, now);
    if (frameNo % (level > 3 ? 3 : 2) === 0) sun.shadow.needsUpdate = true; // shadows are redrawn every other frame
    renderer.render(scene, camera);
  }

  // swaps the body you play. look: { face, tone, hair, height, weight, glasses }
  G.setLook = function (look) {
    const o = player.c; if (o) { scene.remove(o.g); }
    player.c = makeChar(look && people.defs[look.face] ? look.face : 'player', 1, look); player.c.x = player.x; player.c.z = player.z; player.c.g.position.set(player.x, 0, player.z); player.c.g.rotation.y = player.rot; if (o) { player.c.pose = 'stand'; } if (G.inkList) G.setInk(G.inkList);
  };
  G.inkList = null; G.setInk = function (l) { G.inkList = l; people.ink(player.c, l, G.inkStrokes); };
  G.stage = null; // the character creator points the camera at your face

  G.boot = function () {
    G.people = people = window.LSPeople(T, { aniso: isTouch ? 4 : 8, small: isTouch });
    buildMaterials(); Object.keys(WD.sky).forEach(function (k) { tex('sky_' + k, false, true); });
    buildWorld(); people.preload(); buildCast(); buildWalkers(); tagRooms(); world.updateMatrixWorld(true); world.matrixWorldAutoUpdate = false;
    G.setLook(null);
    G.setSky('dawn'); G.setCrowd('normal'); resize();
    G.teleport(0, -6, Math.PI, 0.5); cam.pitch = 0.2;
    const go = function () { people.ready(function () { ready = true; applySky(); warm(); requestAnimationFrame(frame); requestAnimationFrame(function () { if (G.onReady) G.onReady(); }); }); };
    if (pending) waiters.push(go); else go();
  };
})();

/* LIFE SENTENCE — people: loads the packed characters, builds skinned meshes and animates them in code.
   Bodies, clothes, hair and skin are derived from MakeHuman data (CC0). */
window.LSPeople = function (T, opt) {
  'use strict';
  const D = window.LS_PEOPLE, TX = window.LS_PTEX, BN = D.bones, B = {}; BN.forEach(function (n, i) { B[n] = i; });
  const raw = atob(D.bin), bin = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i); D.bin = null;
  const defs = {}; D.chars.forEach(function (c) { defs[c.id] = c; });
  const P = { defs: defs };

  // ------------------------------------------------------------- textures
  let pending = 0; const waiters = [];
  function tex(key, srgb, onReady) {
    const t = new T.Texture(); t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = opt.aniso || 4;
    const s = atob(TX[key]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    TX[key] = null; pending++;
    createImageBitmap(new Blob([a], { type: 'image/webp' }), Object.assign({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, opt.small ? { resizeWidth: key === 'detail' ? 1024 : 512, resizeHeight: key === 'detail' ? 1024 : 512, resizeQuality: 'high' } : {})).then(function (b) { t.image = b; t.needsUpdate = true; if (onReady) onReady(t); }).catch(function (e) { console.warn('texture', key, e); }).then(function () { if (!--pending) waiters.forEach(function (f) { f(); }); });
    return t;
  }
  P.preload = function () { D.chars.forEach(function (d) { skinMat(d); d.meshes.forEach(function (m) { if (m.m.slice(0, 5) === 'cloth') clothMat(m.m.slice(6)); }); }); };
  P.ready = function (f) { if (pending) waiters.push(f); else f(); };
  const mats = {}, dm = tex('detail', true);
  const detail = new T.MeshStandardMaterial({ map: dm, vertexColors: true, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.62 });
  function clothMat(k) { return mats[k] || (mats[k] = new T.MeshStandardMaterial({ map: tex(k, true), normalMap: tex(k + '_n', false), normalScale: new T.Vector2(0.9, 0.9), vertexColors: true, roughness: 0.92, side: T.DoubleSide })); }
  const skinTex = {};
  function skinMat(d) {
    const k = d.skin + d.tint; if (mats[k]) return mats[k];
    const m = mats[k] = new T.MeshStandardMaterial({ map: skinTex[d.skin] || (skinTex[d.skin] = tex('skin_' + d.skin, true)), vertexColors: true, roughness: 0.56 });
    m.color.setRGB(d.tint[0], d.tint[1], d.tint[2], T.SRGBColorSpace);
    // soft red scatter where light wraps around skin
    m.onBeforeCompile = function (s) {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);\noutgoingLight += diffuseColor.rgb * vec3(0.30, 0.20, 0.16) * rimF * (0.12 + reflectedLight.indirectDiffuse);\n#include <opaque_fragment>');
    };
    return m;
  }

  // ------------------------------------------------------------- geometry
  const lin = new Float32Array(256); for (let i = 0; i < 256; i++) lin[i] = i < 11 ? i / 3294.6 : Math.pow((i / 255 + 0.055) / 1.055, 2.4);
  const geos = {};
  function geo(d) {
    if (geos[d.id]) return geos[d.id];
    return (geos[d.id] = d.meshes.map(function (m, mi) {
      const g = new T.BufferGeometry(), b = bin.buffer, n = m.n;
      const q = new Uint16Array(b, m.p, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = m.lo[i % 3] + q[i] / 65535 * m.s;
      const c = new Uint8Array(b, m.c, n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) col[i] = lin[c[i]];
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, m.no, n * 3), 3, true));
      g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(b, m.uv, n * 2), 2, true));
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(b, m.si, n * 4), 4));
      g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(b, m.sw, n * 4), 4, true));
      g.setIndex(new T.BufferAttribute(new Uint16Array(b, m.i, m.t), 1));
      g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7); g.boundingBox = new T.Box3(new T.Vector3(-1.2, -0.2, -1.2), new T.Vector3(1.2, 2.8, 1.2));
      if (lodB) light.set(g.index, LOD.m[d.id][mi].map(function (e) { return new T.BufferAttribute(new Uint16Array(lodB, e[0] * 2, e[1]), 1); }));
      return { g: g, m: m.m };
    }));
  }

  // your own man: skin a little lighter or darker, and his hair another colour
  // Lighter copies of a body for when it is further away. Only the list of triangles differs (assets/people-lod.js), so they
  // share everything else with the full body.
  const LOD = window.LS_LOD, lodB = LOD && (function () { const r = atob(LOD.b), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); LOD.b = null; return a.buffer; })(), light = new Map();
  function slim(g, l) { if (!l || !lodB) return g; const q = g.userData.slim || (g.userData.slim = []); if (!q[l]) { const n = new T.BufferGeometry(), e = light.get(g.index); if (!e) return g; for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(e[l - 1]); n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox; q[l] = n; } return q[l]; }
  // 0 up close, 1 across a room, 2 across the yard
  P.detail = function (c, l) { if (c.lod === l) return; c.lod = l; c.meshes.forEach(function (m) { m.geometry = slim(m.userData.g, l); }); };
  function toned(d, tone) { const m = skinMat(d).clone(), k = tone == null ? 1 : tone; m.onBeforeCompile = skinMat(d).onBeforeCompile; m.color.setRGB(Math.min(1.35, d.tint[0] * k), Math.min(1.35, d.tint[1] * k * (k < 1 ? 0.97 : 1)), Math.min(1.35, d.tint[2] * k * (k < 1 ? 0.93 : 1)), T.SRGBColorSpace); return m; }
  const HAIR = P.HAIR = { own: null, black: [0.02, 0.018, 0.016], brown: [0.1, 0.052, 0.026], blond: [0.5, 0.32, 0.13], red: [0.33, 0.085, 0.025], gray: [0.36, 0.35, 0.34], white: [0.75, 0.74, 0.7] };
  function dyed(d, g, name) {
    const to = HAIR[name]; if (!to) return g; const n = g.clone(); n.setIndex(g.index); const p = n.attributes.position, c = n.attributes.color.clone(), low = d.bot[1] - 0.05; n.setAttribute('color', c); n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox;
    let sum = 0, k = 0; const pick = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < low) continue; if (Math.hypot(Math.abs(x) - Math.abs(d.eye[0]), (y - d.eye[1]) * 1.3, z - d.eye[2]) < 0.024) continue; if (Math.abs(x) < 0.05 && y < d.eye[1] - 0.045 && y > d.bot[1] && z < d.top[2] - 0.022 && z > 0.05) continue; pick.push(i); sum += c.getX(i) + c.getY(i) + c.getZ(i); k += 3; }
    const m = Math.max(0.004, sum / Math.max(1, k)); pick.forEach(function (i) { const l = Math.min(2.2, (c.getX(i) + c.getY(i) + c.getZ(i)) / 3 / m); c.setXYZ(i, to[0] * l, to[1] * l, to[2] * l); }); c.needsUpdate = true; return n;
  }

  // ---- tattoos: drawn into a private copy of the skin picture, mapped through the body's own texture layout
  P.ink = function (c, list, strokes) {
    const mesh = c.meshes.find(function (m, i) { return c.d.meshes[i].m === 'skin'; }), mat = mesh.material, base = skinTex[c.d.skin].image, d = defs.player, g = geo(d)[0].g; // every body shares one texture layout, so it is measured on the most detailed one
     if (!base) return;
    if (!c.plain) c.plain = mat.map; if (c.inkTex) { c.inkTex.dispose(); c.inkTex = null; } const show = list.filter(function (a) { return a.slot !== 'chest'; }); if (!show.length) { mat.map = c.plain; mat.needsUpdate = true; return; }
    const W = base.width, H = base.height, k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d'); x.drawImage(base, 0, 0); x.lineCap = x.lineJoin = 'round';
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, J = function (b) { return V(d.j[B[b]]); };
    show.forEach(function (a) {
      const s = a.slot.slice(-1), side = s === 'L' ? 0 : 2; let at, out, up, size;
      if (a.slot === 'neck') { at = J('neck').lerp(J('head'), 0.45); out = new T.Vector3(1, 0, 0.12).normalize(); up = new T.Vector3(0, 1, 0); size = 0.066; }
      else { const h = J('hand' + s), f3 = J('fa3' + s), fa = f3.clone().sub(h).normalize(); out = V(d.fx[side]).cross(fa).normalize().negate(); if (a.slot.slice(0, 3) === 'arm') { const e = J('fore' + s); at = e.clone().lerp(h, 0.52); up = e.clone().sub(h).normalize(); size = 0.1; } else { at = h.clone().lerp(f3, 0.58); up = fa.clone().negate(); size = 0.056; } }
      out.addScaledVector(up, -out.dot(up)).normalize(); const right = up.clone().cross(out).normalize();
      // nearest skin in that direction, then a straight-line fit from inches on the body to the picture
      let best = -1, bv = -1e9; const q = new T.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).sub(at); const r = Math.hypot(q.dot(up), q.dot(right)), o = q.dot(out); if (r < 0.022 && o > 0 && o < 0.12 && o - r > bv) { bv = o - r; best = i; } } if (best < 0) return;
      const u0 = u.getX(best), v0 = u.getY(best), M = [0, 0, 0, 0, 0, 0, 0, 0, 0], R1 = [0, 0, 0], R2 = [0, 0, 0]; let cnt = 0;
      for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).sub(at); const X = q.dot(right), Y = q.dot(up), o = q.dot(out); if (o < 0 || o > 0.12 || Math.abs(X) > size * 0.55 || Math.abs(Y) > size * 0.62) continue; if (n.getX(i) * out.x + n.getY(i) * out.y + n.getZ(i) * out.z < 0.25) continue; const U = u.getX(i) - u0, Q = u.getY(i) - v0; if (Math.hypot(U, Q) > 0.09) continue; const r = [1, X, Y]; for (let y = 0; y < 3; y++) { for (let z = 0; z < 3; z++) M[y * 3 + z] += r[y] * r[z]; R1[y] += r[y] * U; R2[y] += r[y] * Q; } cnt++; }
      if (cnt < 5) return; const inv = new T.Matrix3().set(M[0], M[1], M[2], M[3], M[4], M[5], M[6], M[7], M[8]).invert().elements, sol = function (r) { return [0, 1, 2].map(function (i) { return inv[i] * r[0] + inv[i + 3] * r[1] + inv[i + 6] * r[2]; }); }, A1 = sol(R1), A2 = sol(R2);
      const ppm = Math.hypot(A1[1] * W, A2[1] * H) * 0.5 + Math.hypot(A1[2] * W, A2[2] * H) * 0.5;
      const wob = (1 - (a.q == null ? 0.9 : a.q)) * 0.05, dark = c.d.tint[0] < 0.7 || /african/.test(c.d.skin), rot = a.slot.slice(0, 3) === 'arm' && a.k === 'name'; let sd = 7; const rn = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647 - 0.5; };
      [[3.1, dark ? 'rgba(6,8,14,.35)' : 'rgba(30,44,66,.3)'], [1.7, dark ? 'rgba(4,5,9,.9)' : 'rgba(22,30,44,.86)']].forEach(function (st) { x.lineWidth = Math.max(st[0] * 0.55, st[0] * ppm * size * 0.011); x.strokeStyle = st[1]; strokes(a.k, a.t).forEach(function (l) { x.beginPath(); l.forEach(function (z, i) { let X = (z[0] - 0.5 + rn() * wob) * size, Y = (0.5 - z[1] + rn() * wob) * size; if (rot) { const w = X; X = Y; Y = -w; } const U = u0 + A1[0] + A1[1] * X + A1[2] * Y, Q = v0 + A2[0] + A2[1] * X + A2[2] * Y; x[i ? 'lineTo' : 'moveTo'](U * W, Q * H); }); x.stroke(); }); });
    });
    const t = new T.CanvasTexture(k); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = c.plain.anisotropy; t.wrapS = c.plain.wrapS; t.wrapT = c.plain.wrapT; c.inkTex = t; mat.map = t; mat.needsUpdate = true;
  };

  // ------------------------------------------------------------ character
  const V = function (a) { return new T.Vector3(a[0], a[1], a[2]); }, DOWN = new T.Vector3(0, -1, 0);
  P.make = function (id, scale, look) {
    const d = look ? Object.assign({}, defs[id], { x: Object.assign({}, defs[id].x, look.x || { glasses: !!look.glasses }) }) : defs[id], g = new T.Group(), root = new T.Group(); g.add(root);
    const bones = BN.map(function (n, i) { const b = new T.Bone(), p = D.parent[i]; b.name = n; b.position.set(d.j[i][0] - (p < 0 ? 0 : d.j[p][0]), d.j[i][1] - (p < 0 ? 0 : d.j[p][1]), d.j[i][2] - (p < 0 ? 0 : d.j[p][2])); return b; });
    bones.forEach(function (b, i) { if (D.parent[i] < 0) root.add(b); else bones[D.parent[i]].add(b); });
    root.updateMatrixWorld(true);
    const sk = new T.Skeleton(bones), meshes = [];
    geo(d).forEach(function (e) {
      const mat = e.m === 'skin' ? look ? toned(d, look.tone) : id === 'player' ? toned(d, 1) : skinMat(d) : e.m === 'detail' ? detail : clothMat(e.m.slice(6));
      const m = new T.SkinnedMesh(look && e.m === 'detail' ? dyed(d, e.g, look.hair) : e.g, mat); m.castShadow = true; m.receiveShadow = true; m.boundingSphere = e.g.boundingSphere; m.userData.g = m.geometry;
      root.add(m); m.bind(sk, new T.Matrix4()); meshes.push(m);
    });
    // the source body stands with its arms held out: these turn "arm straight down" into zero
    const Q = {}, acc = {};
    ['L', 'R'].forEach(function (s) {
      const v = function (a, b) { return V(d.j[B[b + s]]).sub(V(d.j[B[a + s]])).normalize(); }, out = new T.Vector3(s === 'L' ? 0.1 : -0.1, -1, 0).normalize();
      acc['arm' + s] = new T.Quaternion().setFromUnitVectors(v('arm', 'fore'), out);
      const f = v('fore', 'hand').applyQuaternion(acc['arm' + s]); acc['fore' + s] = new T.Quaternion().setFromUnitVectors(f, DOWN).multiply(acc['arm' + s]);
      const h = v('hand', 'fa3').applyQuaternion(acc['fore' + s]); acc['hand' + s] = new T.Quaternion().setFromUnitVectors(h, DOWN).multiply(acc['fore' + s]);
      // turn the palm in towards the thigh, sharing the twist between forearm and wrist
      const fi = s === 'L' ? 0 : 2, fx = V(d.fx[fi]), palm = fx.clone().cross(v('hand', 'fa3')).applyQuaternion(acc['hand' + s]), tw = Math.atan2(palm.x * 0 - palm.z * (s === 'L' ? -1 : 1), palm.x * (s === 'L' ? -1 : 1)), Y = new T.Vector3(0, 1, 0);
      acc['fore' + s].premultiply(new T.Quaternion().setFromAxisAngle(Y, -tw * 0.5)); acc['hand' + s].premultiply(new T.Quaternion().setFromAxisAngle(Y, -tw)); Q['fx' + s] = fx; Q['tx' + s] = V(d.fx[fi + 1]);
      ['arm', 'fore', 'hand'].forEach(function (n, i) { Q[n + s] = acc[n + s]; Q['i' + n + s] = i ? acc[['arm', 'fore'][i - 1] + s].clone().invert() : null; });
      Q['ih' + s] = acc['hand' + s].clone().invert();
      acc['thigh' + s] = new T.Quaternion().setFromUnitVectors(v('thigh', 'shin'), DOWN);
      acc['shin' + s] = new T.Quaternion().setFromUnitVectors(v('shin', 'foot').applyQuaternion(acc['thigh' + s]), DOWN).multiply(acc['thigh' + s]);
      Q['thigh' + s] = acc['thigh' + s]; Q['shin' + s] = acc['shin' + s]; Q['ithigh' + s] = acc['thigh' + s].clone().invert(); Q['ishin' + s] = acc['shin' + s].clone().invert();
    });
    const L = function (a, b) { return V(d.j[B[b]]).distanceTo(V(d.j[B[a]])); };
    const c = {
      g: g, body: root, root: root, bones: bones, Q: Q, d: d, meshes: meshes, id0: id,
      lt: L('thighL', 'shinL'), ls: L('shinL', 'footL'), fh: d.j[B.footL][1], hipDrop: d.j[B.hips][1] - d.j[B.thighL][1],
      sh: d.j[B.armL][1] - d.j[B.hips][1], la: L('armL', 'foreL'), lf: L('foreL', 'handL') + 0.07,
      cur: new Float32Array(NP), tar: new Float32Array(NP), seed: Math.random() * 100, phase: Math.random() * 6, v: 0, px: null, pz: 0, pose: 'stand', flail: 0, rate: 12,
    };
    c.cur[HY] = c.tar[HY] = d.j[B.hips][1]; c.small = []; c.lod = 0;
    accessories(c, d);
    if (scale) g.scale.setScalar(scale); if (look) g.scale.set(look.weight || 1, look.height || 1, look.weight || 1);
    return c;
  };

  const std = function (c, r, m) { return new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0 }); };
  const capM = std(0x23282e, 0.85), blackM = std(0x121314, 0.4), goldM = std(0xd0a73c, 0.35, 0.8), rimM = std(0x2a2420, 0.35), glassM = new T.MeshStandardMaterial({ color: 0xbfd4de, transparent: true, opacity: 0.16, roughness: 0.05 });
  function accessories(c, d) {
    const head = c.bones[B.head], hj = d.j[B.head], rel = function (m, x, y, z, bone, j) { m.position.set(x - j[0], y - j[1], z - j[2]); m.castShadow = m.material === capM; if (m.material !== capM) c.small.push(m); bone.add(m); return m; };
    const mk = function (g, m) { return new T.Mesh(g, m); };
    if (d.x.glasses) {
      const y = d.eye[1], z = d.eye[2] + 0.032, e = Math.abs(d.eye[0]);
      [-1, 1].forEach(function (s) {
        const r = mk(new T.TorusGeometry(0.0195, 0.0018, 8, 28), rimM); r.scale.set(1.12, 0.92, 1); rel(r, s * e, y, z, head, hj);
        const l = mk(new T.CircleGeometry(0.0195, 24), glassM); l.scale.set(1.12, 0.92, 1); rel(l, s * e, y, z, head, hj).castShadow = false;
        const t = mk(new T.CylinderGeometry(0.0017, 0.0017, 0.1, 6), rimM); t.rotation.x = Math.PI / 2; t.rotation.z = s * 0.1; rel(t, s * (e + 0.026), y + 0.004, z - 0.05, head, hj);
      });
      const b = mk(new T.CylinderGeometry(0.0018, 0.0018, 0.02, 6), rimM); b.rotation.z = Math.PI / 2; rel(b, 0, y + 0.004, z, head, hj);
    }
    if (d.x.cap) {
      const w = (d.top[0] - d.bot[0]) / 2 * 0.9, dep = (d.top[2] - d.bot[2]) / 2, cz = (d.top[2] + d.bot[2]) / 2 - 0.004, y = d.eye[1] + 0.052, h = d.top[1] - y + 0.022;
      const pr = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pr.push(new T.Vector2(Math.cos(a) * 1.05, Math.pow(Math.sin(a), 0.8))); }
      const crown = mk(new T.LatheGeometry(pr, 36), capM); crown.material.side = T.DoubleSide; crown.scale.set(w + 0.008, h, dep * 0.98); rel(crown, 0, y, cz, head, hj);
      const sh = new T.Shape(); sh.absellipse(0, 0, w * 0.86, 0.075, 0, Math.PI); const vis = new T.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 24 });
      const p = vis.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.pow(p.getX(i) / w, 2) * 0.03); vis.computeVertexNormals();
      const v = mk(vis, capM); v.rotation.x = Math.PI / 2 + 0.12; rel(v, 0, y + 0.012, cz + dep * 0.86, head, hj);
      const bg = mk(new T.CircleGeometry(0.014, 6), goldM); bg.rotation.x = -0.25; rel(bg, 0, y + h * 0.42, cz + dep * 0.98, head, hj);
    }
    if (d.x.badge) {
      const cm = d.meshes[1], q = new Uint16Array(bin.buffer, cm.p, cm.n * 3), cj = d.j[B.chest], by = cj[1] + 0.13, sample = function (tx, ty, rx, ry) { let z = -9; for (let i = 0; i < cm.n; i++) { const x = cm.lo[0] + q[i * 3] / 65535 * cm.s, y = cm.lo[1] + q[i * 3 + 1] / 65535 * cm.s, zz = cm.lo[2] + q[i * 3 + 2] / 65535 * cm.s; if (Math.abs(x - tx) < rx && Math.abs(y - ty) < ry) z = Math.max(z, zz); } return z; };
      const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + 1.5708, r = i % 2 ? 0.017 : 0.03; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const b = mk(new T.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }), goldM); rel(b, 0.095, by, sample(0.095, by, 0.03, 0.03) + 0.002, c.bones[B.chest], cj);
      // duty belt with radio and pouches
      const hjn = d.j[B.hips], y = hjn[1] + 0.06; let mx = 0, z0 = 9, z1 = -9;
      for (let i = 0; i < cm.n; i++) { const yy = cm.lo[1] + q[i * 3 + 1] / 65535 * cm.s; if (Math.abs(yy - y) < 0.03) { const x = cm.lo[0] + q[i * 3] / 65535 * cm.s, z = cm.lo[2] + q[i * 3 + 2] / 65535 * cm.s; if (Math.abs(x) < 0.3) { mx = Math.max(mx, Math.abs(x)); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } } }
      const bl = mk(new T.CylinderGeometry(1, 1, 0.05, 40, 1, true), blackM); blackM.side = T.DoubleSide; bl.scale.set(mx + 0.008, 1, (z1 - z0) / 2 + 0.008); rel(bl, 0, y, (z0 + z1) / 2, c.bones[B.hips], hjn);
      [[-0.95, 0.05, 0.1], [0.8, 0.045, 0.075], [2.3, 0.05, 0.075], [-2.2, 0.05, 0.08]].forEach(function (a) { const m = mk(new T.BoxGeometry(0.035, a[2], a[1]), blackM); m.rotation.y = -a[0]; rel(m, Math.cos(a[0]) * (mx + 0.02), y - 0.012, (z0 + z1) / 2 + Math.sin(a[0]) * ((z1 - z0) / 2 + 0.02), c.bones[B.hips], hjn); });
      const bk = mk(new T.BoxGeometry(0.045, 0.036, 0.008), goldM); rel(bk, 0, y, z1 + 0.012, c.bones[B.hips], hjn);
    }
  }

  // ------------------------------------------------------------ animation
  // Pose vector: every joint angle the animator drives. Poses are blended by easing towards a target vector.
  var HY = 0, HZ = 1, HRX = 2, HRY = 3, HRZ = 4, SPX = 5, SPY = 6, SPZ = 7, CHX = 8, CHY = 9, HDX = 10, HDY = 11, HDZ = 12, AL = 13, AR = 21, LL = 29, LR = 35, NP = 41;
  // arm: x, z(out), y(twist), elbow, forearm twist, wrist, curl, thumb | leg: x, z(out), knee, ankle, toe, y(turn)
  const HEEL = 0.055, BALL = 0.13, FT = { z: 0, y: 0, f: 0 };
  const smooth = function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  // Where the ankle is while the foot is on the ground. q: 0 heel strike .. 1 toe off. The point of contact moves back at exactly walking speed, so feet do not slide.
  function stance(c, w, q, o) {
    const zc = w.front - w.travel * q, up = w.strike * (1 - smooth(q / 0.2)), dn = w.push * Math.pow(Math.max(0, (q - w.rise) / (1 - w.rise)), 1.5);
    if (dn > 0) { o.z = zc + BALL - BALL * Math.cos(dn) + c.fh * Math.sin(dn); o.y = BALL * Math.sin(dn) + c.fh * Math.cos(dn); o.f = dn; }
    else { o.z = zc - HEEL + HEEL * Math.cos(up) - c.fh * Math.sin(up); o.y = HEEL * Math.sin(up) + c.fh * Math.cos(up); o.f = -up; }
  }
  const S0 = { z: 0, y: 0, f: 0 }, S1 = { z: 0, y: 0, f: 0 };
  function foot(c, w, p, o) { // p: 0 heel strike .. 1
    if (p < w.duty) { stance(c, w, p / w.duty, o); return; }
    const s = (p - w.duty) / (1 - w.duty), s2 = s * s, s3 = s2 * s, m = -w.travel * (1 - w.duty) / w.duty; stance(c, w, 1, S1); stance(c, w, 0, S0);
    o.z = (2 * s3 - 3 * s2 + 1) * S1.z + (s3 - 2 * s2 + s) * m * 0.45 + (3 * s2 - 2 * s3) * S0.z + (s3 - s2) * m * 0.35;
    o.y = S1.y + (S0.y - S1.y) * smooth(s) + w.lift * Math.sin(Math.PI * Math.pow(s, 0.8)); const e = smooth(s * 1.35); o.f = S1.f * (1 - e) + S0.f * e;
  }
  function solve(c, t, o, z, y, f, lean, out) { // hip-to-ankle offset and foot pitch -> joint angles
    const a = c.lt, b = c.ls, D = Math.min((a + b) * 0.9985, Math.max(0.25, Math.hypot(z, y))), line = Math.atan2(-z, y);
    const kn = Math.PI - Math.acos((a * a + b * b - D * D) / (2 * a * b)), th = line - Math.acos((a * a + D * D - b * b) / (2 * a * D));
    t[o] = th - lean; t[o + 1] = out; t[o + 2] = kn; t[o + 3] = f - th - kn; t[o + 4] = -Math.max(0, Math.min(0.75, f * 0.85)); t[o + 5] = 0.07;
  }
  // how each man carries himself: stride, stance width, arm swing, roll of the hips, forward lean, elbow
  const GAIT = {
    plain: [1, 0.02, 1, 1, 0, 0], heavy: [0.95, 0.075, 1.05, 1.9, -0.02, 0.12], stiff: [0.82, 0.045, 0.45, 0.6, 0.09, 0.3], loose: [1.05, 0.035, 1.4, 1.6, -0.03, 0],
    guard: [1, 0.05, 0.7, 0.7, -0.03, 0.1], quiet: [0.93, 0.01, 0.6, 0.8, 0.05, 0.15], quick: [0.9, 0.015, 1.15, 0.9, 0.05, 0.25],
  }, WHO = { tiny: 'heavy', cutter: 'heavy', rowA: 'heavy', rowB: 'guard', dom2: 'stiff', raymond: 'stiff', dee: 'loose', duke: 'quick', alvarez: 'guard', briggs: 'guard', g0: 'guard', clerk: 'quiet', nathan: 'quiet', f1: 'quick', f2: 'loose', w0: 'plain', w1: 'loose', w2: 'heavy', w3: 'stiff', w4: 'quick', w5: 'plain', w6: 'quiet', w7: 'loose' };
  const gs = function (p, m, s) { let d = p - m; d -= Math.round(d); return Math.exp(-d * d / (2 * s * s)); };
  function arm(t, o, x, z, tw, el, ft, wr, cu, th) { t[o] = x; t[o + 1] = z; t[o + 2] = tw; t[o + 3] = el; t[o + 4] = ft; t[o + 5] = wr; t[o + 6] = cu; t[o + 7] = th == null ? 0.2 : th; }
  function legs(t, o, x, z, kn, an, y) { t[o] = x; t[o + 1] = z; t[o + 2] = kn; t[o + 3] = an; t[o + 4] = 0; t[o + 5] = y == null ? 0.12 : y; }
  // height the hips need so the lower foot just touches the ground
  function plant(c, t) {
    let y = -9; const p = t[HRX];
    [LL, LR].forEach(function (o) {
      const a = p + t[o], b = a + t[o + 2], f = b + t[o + 3], cz = Math.cos(t[o + 1]);
      const ank = (c.lt * Math.cos(a) + c.ls * Math.cos(b)) * cz, s = Math.sin(f), h = c.fh * Math.cos(f);
      y = Math.max(y, ank + h + Math.max(0.15 * s, -0.055 * s));
    });
    return y + c.hipDrop * Math.cos(p);
  }
  // small things people do while they wait: look around, rub the neck, check the hands, roll the shoulders, shift, fold the arms
  const GT = [3.4, 2.8, 3, 2, 2.6, 9];
  function idle(c, dt) {
    if (c.gest) { c.gest.t += dt; if (c.gest.t >= c.gest.d) { c.gest = null; c.gw8 = 4 + Math.random() * 11; } return c.gest; }
    c.gw8 = (c.gw8 == null ? 2 + Math.random() * 12 : c.gw8) - dt; if (c.gw8 > 0) return null; let k = (Math.random() * 6) | 0; if (k === 5 && (c.pose !== 'stand' || c.style)) k = 0; return (c.gest = { k: k, t: 0, d: GT[k], s: Math.random() < 0.5 ? 1 : -1 });
  }
  const A2 = new Float32Array(NP);
  function gesture(c, t, g, now) {
    const q = Math.min(1, g.t / 0.7, (g.d - g.t) / 0.8), y = smooth(q), sit = c.pose === 'sit', mix = function (o) { for (let i = 0; i < 8; i++) t[o + i] += (A2[o + i] - t[o + i]) * y; };
    if (g.k === 0) { const a = Math.sin(g.t / g.d * 6.283) * g.s; t[HDY] += 0.7 * a; t[CHY] += 0.14 * a; t[HDX] -= 0.05 * y; }
    if (g.k === 1) { arm(A2, AR, -2.05, 0.42, 0.75, -2.2 + 0.09 * Math.sin(now * 6), 0.3, 0.1, 0.55, 0.3); mix(AR); t[HDX] += 0.2 * y; t[HDZ] += 0.16 * y; t[SPZ] += 0.04 * y; }
    if (g.k === 2) { arm(A2, AL, -0.62, 0.1, 0.5, -1.45, -0.7, 0.1, 0.3, 0.2); arm(A2, AR, -0.7, 0.1, 0.55, -1.38, -0.6, 0.1, 0.55 + 0.3 * Math.sin(now * 3), 0.3); mix(AL); mix(AR); t[HDX] += 0.34 * y; }
    if (g.k === 3) { const a = Math.sin(g.t * 5) * y; t[AL + 1] += 0.13 * y; t[AR + 1] += 0.13 * y; t[AL] += 0.13 * a; t[AR] -= 0.13 * a; t[CHX] -= 0.1 * y; t[HDZ] += 0.14 * a; }
    if (g.k === 4) { if (sit) { t[SPX] += 0.16 * y; t[HDX] -= 0.1 * y; } else { t[HRZ] += 0.05 * g.s * y; t[HRY] += 0.14 * g.s * y; t[CHY] -= 0.1 * g.s * y; const o = g.s > 0 ? LL : LR; t[o] -= 0.16 * y; t[o + 2] += 0.3 * y; t[o + 3] -= 0.12 * y; } }
  }
  const e1 = new T.Euler(), q1 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3();
  P.anim = function (c, dt, moving) {
    const t = c.tar, u = c.cur, now = performance.now() / 1000 + c.seed; let k = 11, fast = false;
    // real speed over the ground sets cadence and stride
    if (c.px === null || Math.abs(c.x - c.px) + Math.abs(c.z - c.pz) > 1.5) { c.px = c.x; c.pz = c.z; }
    if (dt > 0 && c.x != null) { const sp = Math.hypot(c.x - c.px, c.z - c.pz) / dt; c.v += ((moving ? Math.min(sp, 8) : 0) - c.v) * Math.min(1, dt * 10); c.px = c.x; c.pz = c.z; }
    t.fill(0); t[HY] = null;
    const br = Math.sin(now * 1.5), sway = Math.sin(now * 0.43), sway2 = Math.sin(now * 0.29 + 2);
    let ground = true;
    if (c.fight) {
      const f = c.fight, ext = Math.sin(Math.min(1, f.p) * Math.PI), b = f.b, bob = Math.sin(now * 5.2);
      fast = true; k = 26;
      if (f.d) {
        ground = false; k = 7; t[HY] = 0.13; t[HRX] = -1.5; t[HZ] = -0.25; t[SPX] = 0.1; t[HDX] = -0.05; t[HDY] = 0.5; arm(t, AL, -0.35, 0.9, 0, -0.5, 0, 0, 0.5); arm(t, AR, -0.1, 0.55, 0, -0.9, 0, 0, 0.4); legs(t, LL, -0.75, 0.15, 1.25, 0.2, 0.3); legs(t, LR, -0.12, 0.18, 0.2, 0.3, 0.4);
      } else {
        // lead hand: jab and hook. rear hand: cross and body shot. w winds up, ext throws.
        const mv = f.mv || (f.side ? 'jab' : 'cross'), W = f.w || 0, J = mv === 'jab' ? ext : 0, X = mv === 'cross' ? ext : 0, K = mv === 'hook' ? ext : 0, Bd = mv === 'body' ? ext : 0;
        const wl = f.side ? W * (mv === 'hook' ? 1 : 0.35) : 0, wr = f.side ? 0 : W, sl = f.s || 0, ti = f.tired || 0, fw = f.fw || 0, lt = f.lt || 0, low = Math.max(Bd, mv === 'body' ? W * 0.7 : 0), R = Math.max(X, Bd);
        t[HRY] = -0.42 + 0.5 * R - 0.12 * J - 0.34 * K - 0.2 * wr + 0.3 * wl; t[HRX] = 0.1 + 0.12 * low; t[SPX] = 0.12 + 0.1 * (J + X + K) - 0.35 * f.h + 0.1 * b + 0.36 * low + 0.1 * ti; t[CHX] = 0.1 - 0.22 * f.h + 0.06 * ti; t[CHY] = -0.1 + 0.42 * R - 0.3 * J - 0.62 * K - 0.36 * wr + 0.42 * wl;
        t[HDX] = 0.1 + 0.12 * b - 0.4 * f.h - 0.25 * low; t[HDY] = 0.42 - 0.3 * R + 0.35 * J + 0.62 * K + 0.42 * wr - 0.4 * wl; t[HDZ] = 0.25 * f.h; t[HZ] = 0.16 * (J + X + K) + 0.1 * Bd - 0.14 * f.h - 0.05 * W; t[HRZ] = 0.1 * sl; t[SPZ] = -0.42 * sl; if (Math.abs(sl) > 0.02) t[SPX] += 0.16 * Math.abs(sl);
        const L1 = function (a, z, y) { return a + (z - a) * y; }, dr = 0.22 * ti;
        arm(t, AL, L1(L1(L1(L1(-0.78 + dr, -1.98, J), -1.42, K), -0.62, wl), -1.35, b), L1(L1(L1(0.2, 0.02, J), 1.12, K), 0.75, wl) - 0.12 * b, L1(0.25, 0.75, K), L1(L1(L1(L1(-2.15, -0.1, J), -1.35, K), -1.7, wl), -2.45, b), L1(0.5, 1.4, Math.max(J, K)), 0, 1.55, 0.9);
        arm(t, AR, L1(L1(L1(L1(-0.62 + dr, -2.02, X), -1.45, Bd), 0.4, wr), -1.25, b), L1(0.18, 0.02, R) + 0.28 * wr - 0.12 * b, 0.25, L1(L1(L1(L1(-2.3, -0.08, X), -0.55, Bd), -1.95, wr), -2.5, b), L1(0.5, 1.4, R), 0, 1.55, 0.9);
        // small quick steps that follow the way he is moving
        const sp = Math.min(1, Math.hypot(fw, lt) / 1.6); c.fph = (c.fph || 0) + dt * (2.2 + 5.5 * sp) * (sp > 0.06 ? 1 : 0); const s1 = Math.sin(c.fph * 3), s2 = Math.sin(c.fph * 3 + Math.PI), l1 = Math.max(0, Math.cos(c.fph * 3)), l2 = Math.max(0, Math.cos(c.fph * 3 + Math.PI)), fa = 0.17 * Math.max(-1, Math.min(1, fw / 1.4)), la = 0.13 * Math.max(-1, Math.min(1, lt / 1.4));
        const cr = 0.05 * bob * (1 - sp) + 0.12 * b + 0.26 * low + 0.2 * Math.abs(sl) + 0.05 * ti; legs(t, LL, -0.55 - cr - fa * s1 - 0.22 * l1 * sp, 0.12 - la * s1, 0.55 + cr * 1.7 + 0.5 * l1 * sp, -0.02 - 0.2 * l1 * sp, 0.1); legs(t, LR, 0.28 - cr - fa * s2 - 0.22 * l2 * sp, 0.14 + la * s2, 0.5 + cr * 1.7 + 0.5 * l2 * sp, -0.36 + 0.1 * l2 * sp, 0.55);
      }
    } else if (c.pose === 'lift') {
      c.rep = Math.max(0, (c.rep || 0) - dt * 1.7); const r = Math.sin(Math.min(1, c.rep) * Math.PI); k = 22;
      const a = -0.72 - 2.28 * r, e = -2.2 + 2.1 * r; arm(t, AL, a, 0.2 - 0.05 * r, 0, e, 0, 0.0, 1.5, 0.8); arm(t, AR, a, 0.2 - 0.05 * r, 0, e, 0, 0.0, 1.5, 0.8);
      t[SPX] = -0.07 - 0.05 * r; t[HDX] = -0.05 - 0.1 * r; legs(t, LL, -0.12 + 0.08 * r, 0.14, 0.2 - 0.14 * r, -0.08, 0.2); legs(t, LR, -0.12 + 0.08 * r, 0.14, 0.2 - 0.14 * r, -0.08, 0.2);
    } else if (c.pose === 'pull') {
      c.rep = Math.max(0, (c.rep || 0) - dt * 1.7); const r = Math.sin(Math.min(1, c.rep) * Math.PI); k = 22; ground = false;
      const a = -3.05 + 2.1 * r, e = -0.06 - 2.25 * r; arm(t, AL, a, 0.16, 0, e, 0, 0, 1.6, 0.8); arm(t, AR, a, 0.16, 0, e, 0, 0, 1.6, 0.8);
      const h = -(c.la * Math.cos(a) + c.lf * Math.cos(a + e)); t[HY] = 2.45 - c.sh - h; t[HZ] = c.la * Math.sin(a) + c.lf * Math.sin(a + e); t[SPX] = 0.08 - 0.16 * r; t[HDX] = -0.25 * r;
      legs(t, LL, -0.1, 0.02, 1.15, 0.4, 0); legs(t, LR, -0.2, 0.02, 1.3, 0.4, 0);
    } else if (c.pose === 'floorwork') {
      c.rep = Math.max(0, (c.rep || 0) - dt * 1.7); const r = Math.sin(Math.min(1, c.rep) * Math.PI), a = Math.min(1, r * 2.2), b = Math.max(0, Math.min(1, (r - 0.42) * 2.4)); k = 20; ground = b < 0.05;
      const sq = a * (1 - b); t[HRX] = 0.75 * sq + 1.32 * b; t[SPX] = 0.5 * sq + 0.05 * b; t[HDX] = -0.5 * a;
      const ax = -1.35 * sq - 1.42 * b, el = -0.2 - 0.1 * b; arm(t, AL, ax, 0.15, 0, el, 0, -0.9 * a, 0.1); arm(t, AR, ax, 0.15, 0, el, 0, -0.9 * a, 0.1);
      const th = -2.35 * sq + 0.05 * b, kn = 2.35 * sq + 0.02 * b; legs(t, LL, th, 0.12, kn, -0.75 * sq - 0.1 * b); legs(t, LR, th, 0.12, kn, -0.75 * sq - 0.1 * b);
      if (!ground) t[HY] = 0.5;
    } else if (c.shoot > 0) {
      c.shoot = Math.max(0, c.shoot - dt * 1.4); const s = 1 - c.shoot, r = Math.min(1, s * 2.6); k = 20;
      arm(t, AR, -1.9 - 0.85 * r, 0.05, 0, -1.75 + 1.6 * r, 0.3, -0.9 + 1.7 * r, 0.35); arm(t, AL, -1.85 - 0.6 * r, 0.12, 0, -1.6 + 1.1 * r, 0, -0.3, 0.3);
      const b = (1 - r) * 0.5; legs(t, LL, -b * 0.8, 0.09, b * 1.5, -b * 0.7 + r * 0.45); legs(t, LR, -b * 0.8, 0.09, b * 1.5, -b * 0.7 + r * 0.45); t[HDX] = -0.25;
    } else if (c.pose === 'sit') {
      ground = false; k = 6; t[HY] = c.ls + c.fh + c.hipDrop - 0.01; t[HRX] = -0.08; t[SPX] = 0.2 + 0.015 * br; t[CHX] = 0.16; t[HDX] = 0.12 + 0.06 * sway2; t[HDY] = 0.35 * sway * Math.max(0, sway2);
      const m = Math.sin(now * 0.7) * 0.05; arm(t, AL, -0.82 + m, 0.2, 0.35, -1.05 - m, 0.3, 0.05, 0.45); arm(t, AR, -0.92 - m, 0.18, 0.4, -0.95 + m, 0.3, 0.05, 0.5);
      legs(t, LL, -1.49, 0.13, 1.62, -0.05, 0.1); legs(t, LR, -1.49, 0.17, 1.46, 0.1, 0.15); const gz = idle(c, dt); if (gz && !c.carry) gesture(c, t, gz, now);
    } else if (c.pose === 'floor') {
      ground = false; k = 6; t[HY] = 0.12; t[HRX] = -0.22; t[SPX] = 0.12 + 0.015 * br; t[CHX] = 0.14; t[HDX] = 0.28 + 0.1 * sway; arm(t, AL, -1.0, 0.28, 0.3, -0.85, 0, 0.3, 0.4); arm(t, AR, -0.25, 0.3, 0, -0.55, 0, 0, 0.35); legs(t, LL, -2.25, 0.12, 2.25, 0.0, 0.1); legs(t, LR, -1.42, 0.18, 0.14, 0, 0.35);
    } else if (c.flail > 0) {
      k = 16; const a = Math.sin(now * 11), b = Math.cos(now * 9.4); t[HRY] = 0.2 * a; t[SPX] = 0.22; t[CHY] = 0.45 * a; t[HDX] = 0.1;
      arm(t, AL, -1.15 - 0.5 * a, 0.2, 0.2, -1.3 + 1.1 * a, 0.6, 0, 1.55, 0.9); arm(t, AR, -1.15 + 0.5 * a, 0.2, 0.2, -1.3 - 1.1 * b, 0.6, 0, 1.55, 0.9);
      legs(t, LL, -0.45 + 0.15 * b, 0.12, 0.55, -0.1); legs(t, LR, 0.2 - 0.15 * b, 0.14, 0.45, -0.3);
    } else if (c.v > 0.12) {
      c.gest = null; const v = c.v, G_ = GAIT[WHO[c.id0]] || GAIT.plain, run = smooth((v - 2.3) / 2.1), L = c.lt + c.ls, sc = L / 0.82, lp = c.limp || 0, W = c.w || (c.w = {});
      const load = c.carry === 'sack' || c.carry === 'laundry' ? 1 : 0, stride = Math.max(0.42, (0.62 + 0.5 * v) * sc * (G_[0] + (1 - G_[0]) * run) * (1 - 0.1 * load));
      const old = c.phase; c.phase = (c.phase + dt * v / stride) % 1; const p = c.phase, w = 6.28318 * p; c.wt = (c.wt || 0) + dt; k = 16 + 120 * Math.min(1, c.wt / 0.3);
      const half = 0.5 + 0.05 * lp; if (p < old || (old < half && p >= half)) c.step = (c.step || 0) + 1;
      const amp = Math.min(1, 0.35 + v * 0.5); W.lift = (0.035 + 0.2 * run) * amp; W.strike = 0.34 * amp * (1 - run) + 0.02; W.push = (0.85 + 0.2 * run) * amp; W.rise = 0.52 - 0.1 * run;
      const legd = function (hurt) { W.duty = Math.min(0.61, 0.8 * sc / stride) * (1 - 0.22 * hurt); W.travel = stride * W.duty; W.front = W.travel * (0.44 - 0.04 * run); };
      const Hs = function () { return c.fh + 0.012 + Math.sqrt(Math.max(0.2, Math.pow(0.988 * L, 2) - W.front * W.front)); };
      legd(0); const hip = Math.min(Hs() + 0.02 * (1 - run) - 0.022 * run, L * 0.985 + c.fh) + (1 - run) * 0.017 * amp * Math.cos(2 * w - 12.566 * 0.3) - run * 0.035 * Math.cos(2 * w - 6.283 * W.duty) - lp * 0.035 * gs(p, half + 0.2, 0.12) - 0.01 * load;
      const lean = 0.02 + 0.1 * run + G_[4] * 0.3 - 0.05 * load; t[HRX] = lean;
      const side = 0.02 * (1 - run * 0.7) * G_[3] * Math.sin(w + 0.35), yw = -0.125 * Math.cos(w) * amp * (1 - 0.5 * load);
      foot(c, W, p, FT); solve(c, t, LL, FT.z, hip - FT.y, FT.f, lean, G_[1] - side / L);
      legd(lp); foot(c, W, (p + 1 - half) % 1, FT); solve(c, t, LR, FT.z, hip - FT.y, FT.f, lean, G_[1] + side / L);
      c.side = side; c.hipW = hip + c.hipDrop * Math.cos(lean);
      const sw = Math.cos(w + 0.22) * amp, late = Math.cos(w - 0.45) * amp, sa = (0.45 * (1 - run) + 0.76 * run) * G_[2], eb = 0.2 + G_[5]; // the forearm trails the upper arm
      arm(t, AL, sw * sa + 0.03 - 0.1 * run, 0.06 + G_[1] * 1.4 + 0.07 * run, 0.12 + 0.25 * run, -(eb + 0.36 * Math.max(0, -late) + 0.03) * (1 - run) - (1.5 - 0.28 * late) * run, 0.25, 0.06 * late, 0.45 + 0.65 * run, 0.35);
      arm(t, AR, -sw * sa + 0.03 - 0.1 * run, 0.06 + G_[1] * 1.4 + 0.07 * run, 0.12 + 0.25 * run, -(eb + 0.36 * Math.max(0, late) + 0.03) * (1 - run) - (1.5 + 0.28 * late) * run, 0.25, -0.06 * late, 0.45 + 0.65 * run, 0.35);
      const rl = 0.045 * G_[3] * Math.sin(w + 0.5) * amp; t[HRY] = yw; t[HRZ] = rl; t[SPZ] = -rl * 1.15 - 0.09 * lp * gs(p, half + 0.18, 0.14); t[SPY] = -yw * 0.9; t[CHY] = -yw * (1.35 + 0.7 * run) * G_[2]; t[HDY] = yw * 0.6; t[HDZ] = -rl * 0.3;
      t[SPX] = 0.03 + 0.08 * run + G_[4] * 0.7 + 0.1 * lp - 0.05 * load + 0.012 * Math.cos(2 * w); t[CHX] = G_[4] * 0.6 + 0.02 * Math.cos(2 * w - 0.6); t[HDX] = -0.06 * run + 0.015 * Math.cos(2 * w - 1);
    } else {
      // standing: breathing, weight on one leg then the other, and a resting style per person
      const s = Math.max(-1, Math.min(1, sway * 1.6)), gz = idle(c, dt), st = gz && gz.k === 5 ? 1 : c.style == null ? 0 : c.style; k = 7;
      t[HRZ] = 0.065 * s; t[SPZ] = -0.078 * s; t[HRY] = 0.05 * s; t[SPX] = 0.02 + 0.016 * br; t[CHX] = 0.04 - 0.034 * br; t[HDY] = 0.3 * sway2 * Math.abs(sway); t[HDX] = 0.03 * br;
      legs(t, LL, -0.05 - 0.1 * Math.max(0, -s), 0.07 - 0.045 * s, 0.08 + 0.2 * Math.max(0, -s), -0.03 - 0.1 * Math.max(0, -s), 0.16); legs(t, LR, -0.05 - 0.1 * Math.max(0, s), 0.07 + 0.045 * s, 0.08 + 0.2 * Math.max(0, s), -0.03 - 0.1 * Math.max(0, s), 0.2);
      if (st === 1) { arm(t, AL, -0.62, 0.12, 0.95, -1.75, 0.5, 0, 0.6); arm(t, AR, -0.72, 0.1, 0.95, -1.62, 0.5, 0, 0.5); }
      else if (st === 2) { arm(t, AL, -0.2, 0.06, 0.72, -0.62, 0.4, 0.1, 0.6); arm(t, AR, -0.26, 0.06, 0.78, -0.66, 0.4, 0.1, 0.6); }
      else { arm(t, AL, 0.02 + 0.02 * br, 0.06, 0.1, -0.2 - 0.04 * sway, 0.25, 0, 0.42); arm(t, AR, 0.03 - 0.02 * br, 0.06, 0.1, -0.24 + 0.04 * sway2, 0.25, 0, 0.45); }
      if (gz && !(c.talk > 0) && !c.carry) gesture(c, t, gz, now);
      if (Math.abs(c.trn || 0) > 0.35) { // turning on the spot: he picks his feet up
        const a = Math.min(1, Math.abs(c.trn) / 2.2); c.tph = (c.tph || 0) + dt * (5 + 3 * a); const l1 = Math.max(0, Math.sin(c.tph)) * a, l2 = Math.max(0, -Math.sin(c.tph)) * a; t[LL] -= 0.3 * l1; t[LL + 2] += 0.55 * l1; t[LL + 3] -= 0.2 * l1; t[LR] -= 0.3 * l2; t[LR + 2] += 0.55 * l2; t[LR + 3] -= 0.2 * l2; t[HDY] += Math.max(-0.45, Math.min(0.45, c.trn * 0.16)); t[CHY] += Math.max(-0.2, Math.min(0.2, c.trn * 0.07)); k = 14;
      }
      if (c.talk > 0) { // hands move while speaking
        c.talk -= dt; const a = Math.sin(now * 2.3), b = Math.sin(now * 3.1 + 1), g = Math.min(1, c.talk * 2);
        arm(t, AR, -0.5 - 0.22 * a * g, 0.16, 0.45, -1.25 - 0.3 * b * g, -0.7, 0.1 * a, 0.25, 0.1); if (Math.sin(now * 0.6) > 0) arm(t, AL, -0.42 + 0.18 * b * g, 0.15, 0.4, -1.15 + 0.25 * a * g, -0.6, 0, 0.3, 0.1);
        t[HDX] = 0.07 * Math.sin(now * 2.9); t[HDY] *= 0.2;
      }
    }
    if (c.carry && !c.fight && c.pose === 'stand' && !(c.shoot > 0) && !(c.flail > 0)) {
      const b = c.v > 0.12 ? 0.03 * Math.cos(2 * 6.28318 * c.phase - 1) : 0.008 * br;
      if (c.carry === 'note') arm(t, AR, -0.5 + b, 0.1, 0.35, -1.25, 0.5, 0, 0.95, 0.75);
      else if (c.carry === 'mop') { const m = c.mop > 0 ? Math.sin(now * 5) : 0, m2 = c.mop > 0 ? Math.cos(now * 5) : 0; if (c.mop > 0) { t[SPX] += 0.2; t[CHX] += 0.08; t[HDX] += 0.25; t[HRY] += 0.2 * m; t[CHY] += 0.16 * m2; } arm(t, AR, -0.42 + 0.28 * m + b, 0.12, 0.42, -1.75 - 0.2 * m, 0.2, 0, 1.45, 0.8); arm(t, AL, -0.72 + 0.3 * m + b, 0.02, 0.5, -0.5 - 0.15 * m, 0.2, 0, 1.45, 0.8); }
      else { const w = c.carry === 'laundry' ? 0 : 1; arm(t, AL, -0.42 + b, 0.13, 0.62, -1.42 + 0.1 * w, 0.5, -0.1, 0.45, 0.2); arm(t, AR, -0.5 + b, 0.13, 0.62, -1.3 + 0.1 * w, 0.5, -0.1, 0.45, 0.2); }
    }
    if (c.crowd > 0 && !c.fight && c.pose === 'stand') { // the circle: shouting, pumping a fist, shoving men back in
      const q = Math.min(1, c.crowd), m = Math.floor(c.seed) % 3, u1 = Math.sin(now * (5 + m)), u2 = Math.sin(now * 3.1 + m); k = 12; t[SPX] = 0.1 + 0.07 * u2 * q; t[HRZ] = 0.05 * u2; t[HDX] = -0.05; t[HDY] = 0.15 * u2; legs(t, LL, -0.2, 0.1, 0.25, -0.05, 0.16); legs(t, LR, 0.05, 0.12, 0.2, -0.2, 0.25);
      if (c.shove > 0.05) { const z = Math.sin(Math.min(1, c.shove) * Math.PI); k = 24; t[SPX] = 0.35 * z; arm(t, AL, -1.45, 0.08, 0.1, -1.4 + 1.3 * z, 0.4, 0.9, 0.2, 0.1); arm(t, AR, -1.45, 0.08, 0.1, -1.4 + 1.3 * z, 0.4, 0.9, 0.2, 0.1); }
      else if (m === 0) { arm(t, AR, -2.35 - 0.35 * u1 * q, 0.22, 0.2, -0.9 + 0.55 * u1 * q, 0, 0, 1.5, 0.8); arm(t, AL, -0.35, 0.16, 0.2, -1.1, 0, 0, 1.2, 0.5); }
      else if (m === 1) { arm(t, AR, -1.05 - 0.3 * u1 * q, 0.2, 0.3, -1.5 + 0.3 * u1, 0, 0, 0.9, 0.3); arm(t, AL, -0.95 + 0.3 * u1 * q, 0.2, 0.3, -1.5 - 0.3 * u1, 0, 0, 0.9, 0.3); }
      else { const z = c.crowd > 1 ? 1 : 0; arm(t, AL, L2(-1.35, -2.3, z), 0.35 - 0.2 * z, 0.75, -1.9 + 0.6 * z, 0, 0, 0.4, 0.2); arm(t, AR, L2(-1.35, -2.2, z), 0.35 - 0.2 * z, 0.75, -1.9 + 0.6 * z, 0, 0, 0.4, 0.2); }
    }
    if (c.look && !c.fight && c.pose !== 'lift' && c.pose !== 'pull' && c.pose !== 'floorwork') { // turn the head towards whoever is close
      let a = Math.atan2(c.look.x - c.x, c.look.z - c.z) - c.rot; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) < 1.9) { a = Math.max(-1.05, Math.min(1.05, a)); t[HDY] = a * 0.72; t[CHY] += a * 0.2; }
    }
    if (ground) t[HY] = 0;
    // lean into a turn, forward when speeding up and back when slowing down
    const walking = c.v > 0.12 && !c.fight && ground && c.hipW, dr = c.pr == null || dt <= 0 ? 0 : Math.atan2(Math.sin(c.rot - c.pr), Math.cos(c.rot - c.pr)) / dt, ac = dt > 0 ? (c.v - (c.pv || 0)) / dt : 0; c.pr = c.rot; c.pv = c.v;
    const lz = walking ? Math.max(-0.17, Math.min(0.17, -dr * c.v * 0.014)) : 0, lx = walking ? Math.max(-0.07, Math.min(0.09, ac * 0.012)) : 0, el = Math.min(1, dt * 7);
    c.lz = (c.lz || 0) + (lz - (c.lz || 0)) * el; c.lx = (c.lx || 0) + (lx - (c.lx || 0)) * el; root_(c); if (!walking) c.wt = 0;
    const e = 1 - Math.exp(-dt * k), eh = 1 - Math.exp(-dt * (fast ? 14 : 7));
    // fighting and lifting follow their targets directly. Everything else has weight: each joint is a damped spring, so
    // it builds speed, slows down, and the arms and head arrive a little after the body does.
    const snap = fast || c.pose === 'lift' || c.pose === 'pull' || c.pose === 'floorwork' || c.shoot > 0 || c.flail > 0, vel = c.vel || (c.vel = new Float32Array(NP)); c.trn = (c.trn || 0) + (dr - (c.trn || 0)) * Math.min(1, dt * 12);
    for (let i = 1; i < NP; i++) {
      if (snap || i >= LL) { u[i] += (t[i] - u[i]) * (i >= HDX && i <= HDZ ? eh : e); vel[i] = 0; continue; }
      const o = i >= HDX && i <= HDZ ? 9 : walking ? (i >= AL ? 27 : 24) * (0.28 + 0.72 * smooth(c.wt / 0.7)) : i >= AL ? (k > 7 ? k : 6.5) : Math.max(8, k), d = u[i] - t[i], q = (vel[i] + o * d) * dt, x = Math.exp(-o * dt); vel[i] = (vel[i] - o * q) * x; u[i] = t[i] + (d + q) * x;
    }
    // the hips follow the feet when standing or walking, and an explicit height otherwise
    c.gw = (c.gw == null ? 1 : c.gw) + ((ground ? 1 : 0) - (c.gw == null ? 1 : c.gw)) * Math.min(1, dt * 9);
    if (!ground) c.hy = c.hy == null ? t[HY] : c.hy + (t[HY] - c.hy) * (c.pose === 'pull' ? 1 : e);
    // while walking the hips follow the planned path; the planned feet meet the floor by themselves
    c.ww = (c.ww || 0) + ((walking ? 1 : 0) - (c.ww || 0)) * Math.min(1, dt * 12); c.sx = (c.sx || 0) + ((walking ? c.side : 0) - (c.sx || 0)) * e;
    if (walking) c.hw = c.hw == null || c.ww < 0.05 ? c.hipW : c.hw + (c.hipW - c.hw) * e;
    const low = plant(c, u), pl = Math.max(low - 0.004, low + ((c.hw == null ? low : c.hw) - low) * c.ww); if (c.hy == null) c.hy = pl;
    u[HY] = pl * c.gw + c.hy * (1 - c.gw);
    apply(c, u);
  };
  function root_(c) { c.root.rotation.set(c.lx, 0, c.lz); }
  const L2 = function (a, b, y) { return a + (b - a) * y; };
  function setQ(b, x, y, z) { e1.set(x, y, z, 'YXZ'); b.quaternion.setFromEuler(e1); }
  function apply(c, u) {
    const b = c.bones, h = b[B.hips], j = c.d.j;
    h.position.set(c.sx || 0, u[HY], j[0][2] + u[HZ]); setQ(h, u[HRX], u[HRY], u[HRZ]);
    setQ(b[B.spine], u[SPX], u[SPY], u[SPZ]); setQ(b[B.chest], u[CHX], u[CHY], 0); setQ(b[B.neck], u[HDX] * 0.4 - (u[SPX] + u[CHX] + u[HRX]) * 0.35 * (Math.abs(u[HRX]) < 0.6 ? 1 : 0), u[HDY] * 0.4, u[HDZ] * 0.4); setQ(b[B.head], u[HDX] * 0.6 - (u[SPX] + u[CHX] + u[HRX]) * 0.45 * (Math.abs(u[HRX]) < 0.6 ? 1 : 0), u[HDY] * 0.6, u[HDZ] * 0.6);
    for (let s = 0; s < 2; s++) {
      const S = s ? 'R' : 'L', o = s ? AR : AL, g = s ? -1 : 1, Q = c.Q, up = Math.max(0, -u[o] - 1.2);
      // the shoulder girdle rises as the arm goes overhead
      setQ(b[B['clav' + S]], 0, 0, g * (0.05 + up * 0.17));
      e1.set(u[o], -g * u[o + 2], g * u[o + 1], 'XYZ'); b[B['arm' + S]].quaternion.setFromEuler(e1).multiply(Q['arm' + S]);
      e1.set(u[o + 3], -g * u[o + 4] * 0.5, 0, 'XYZ'); q1.setFromEuler(e1); b[B['fore' + S]].quaternion.copy(Q['ifore' + S]).multiply(q1).multiply(Q['fore' + S]);
      e1.set(u[o + 5], -g * u[o + 4] * 0.5, 0, 'XYZ'); q1.setFromEuler(e1); b[B['hand' + S]].quaternion.copy(Q['ihand' + S]).multiply(q1).multiply(Q['hand' + S]);
for (let k = 2; k < 6; k++) { b[B['fa' + k + S]].quaternion.setFromAxisAngle(Q['fx' + S], u[o + 6] * (0.86 + k * 0.05)); b[B['fb' + k + S]].quaternion.setFromAxisAngle(Q['fx' + S], u[o + 6] * 1.45); }
      b[B['thumb' + S]].quaternion.setFromAxisAngle(Q['tx' + S], u[o + 7] * 0.8);
      const l = s ? LR : LL; e1.set(u[l], g * u[l + 5], g * u[l + 1], 'XYZ'); b[B['thigh' + S]].quaternion.setFromEuler(e1).multiply(Q['thigh' + S]);
      e1.set(u[l + 2], 0, 0); q1.setFromEuler(e1); b[B['shin' + S]].quaternion.copy(Q['ithigh' + S]).multiply(q1).multiply(Q['shin' + S]); e1.set(u[l + 3], 0, -g * u[l + 1] * 0.8); q1.setFromEuler(e1); b[B['foot' + S]].quaternion.copy(Q['ishin' + S]).multiply(q1); e1.set(u[l + 4], 0, 0); b[B['toe' + S]].quaternion.setFromEuler(e1);
    }
  }
  // midpoint and spread of the fists, in the character's own space (used to hold a barbell)
  P.hands = function (c, out) {
    c.g.updateMatrixWorld(true); v1.setFromMatrixPosition(c.bones[B.fa3L].matrixWorld); v2.setFromMatrixPosition(c.bones[B.fa3R].matrixWorld);
    return c.g.worldToLocal(out.copy(v1).add(v2).multiplyScalar(0.5));
  };
  return P;
};

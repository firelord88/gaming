/* LIFE SENTENCE — things you can see and carry on an errand: bread sack, spills, mop and bucket, folded note, laundry bag.
   Everything is worked out from the save each frame, so a reload in the middle of a favor still looks right. */
(function () {
  'use strict';
  const G = window.G, T = window.THREE, V = T.Vector3, classic = window.LS_LOOK === 'classic';
  const mat = function (c, r, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, o)); };
  const M = {};
  const m = function (k, c, r, o) { return M[k] || (M[k] = mat(c, r, o)); };
  const mesh = function (g, mt, x, y, z, p) { const q = new T.Mesh(g, mt); q.position.set(x || 0, y || 0, z || 0); q.castShadow = true; q.receiveShadow = true; if (p) p.add(q); return q; };
  const hash = function (a, b, c) { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) - 0.5; };
  const crumple = function (g, k) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = function (a) { return Math.round(a * 500); }; p.setXYZ(i, x + hash(r(x), r(y), r(z)) * k, y + hash(r(y), r(z), r(x)) * k * 0.6, z + hash(r(z), r(x), r(y)) * k); } g.computeVertexNormals(); return g; };

  const MAKE = {
    sack: function () { // brown paper sack, two loaves and an apple
      const g = new T.Group(), paper = m('paper', 0xb98d58, 0.95, { side: T.DoubleSide }), b = new T.BoxGeometry(0.34, 0.36, 0.22, 7, 7, 5), p = b.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.36, f = 1 + 0.1 * Math.cos(y * 3); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * (f + 0.05)); }
      b.deleteAttribute('uv'); const idx = [], q = b.index.array, gp = b.groups[2]; for (let i = 0; i < q.length; i++) if (i < gp.start || i >= gp.start + gp.count) idx.push(q[i]); b.setIndex(idx); // no lid
      mesh(crumple(b, 0.016), paper, 0, 0.18, 0, g);
      const cuff = new T.BoxGeometry(0.375, 0.05, 0.26, 8, 1, 6); const cq = cuff.index.array, ci = [], t = cuff.groups[2], u = cuff.groups[3]; for (let i = 0; i < cq.length; i++) if (!((i >= t.start && i < t.start + t.count) || (i >= u.start && i < u.start + u.count))) ci.push(cq[i]); cuff.setIndex(ci); mesh(crumple(cuff, 0.012), paper, 0, 0.345, 0, g);
      const inside = mesh(new T.PlaneGeometry(0.31, 0.2), m('dark', 0x4a3520, 1), 0, 0.3, 0, g); inside.rotation.x = -Math.PI / 2;
      [[-0.075, 0.37, 0.01, 0.16, 0xc98a45], [0.055, 0.39, -0.03, -0.22, 0xb87634]].forEach(function (l, i) {
        const loaf = new T.Group(); loaf.position.set(l[0], l[1], l[2]); loaf.rotation.set(0.12, i, l[3]); g.add(loaf); const s = new T.SphereGeometry(1, 20, 14); mesh(s, m('crust' + i, l[4], 0.75), 0, 0, 0, loaf).scale.set(0.056, 0.15, 0.056);
        [0.03, 0.075, 0.115].forEach(function (y) { const c = mesh(new T.TorusGeometry(0.05 * Math.sqrt(1 - y * y / 0.0225), 0.006, 6, 14, 2.2), m('crumb', 0xe9cf9c, 0.9), 0, y, 0.004, loaf); c.rotation.set(Math.PI / 2 + 0.35, 0, -0.5); });
      });
      mesh(new T.SphereGeometry(0.042, 18, 14), m('apple', 0x9f2b22, 0.35), 0.105, 0.365, 0.06, g).scale.y = 0.9; mesh(new T.CylinderGeometry(0.003, 0.004, 0.03, 6), m('stem', 0x4a3520, 1), 0.107, 0.41, 0.06, g);
      return g;
    },
    laundry: function () { // a small tied cloth bag; nobody says what is in it
      const g = new T.Group(), c = m('cloth', 0x59646b, 1), pr = [[0, 0], [0.09, 0.004], [0.125, 0.04], [0.135, 0.1], [0.115, 0.17], [0.06, 0.22], [0.028, 0.24], [0.034, 0.262], [0.06, 0.3], [0.052, 0.305], [0, 0.28]].map(function (a) { return new T.Vector2(a[0], a[1]); });
      const l = new T.LatheGeometry(pr, 26); const p = l.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), f = 1 + 0.07 * Math.sin(a * 9) * (y > 0.16 ? 1.8 : 0.35) + 0.05 * Math.sin(a * 3 + y * 30); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } l.computeVertexNormals(); c.side = T.DoubleSide; mesh(l, c, 0, 0, 0, g);
      const r = mesh(new T.TorusGeometry(0.031, 0.006, 8, 20), m('cord', 0xd9d2bd, 0.9), 0, 0.243, 0, g); r.rotation.x = Math.PI / 2; mesh(new T.CylinderGeometry(0.004, 0.004, 0.1, 6), M.cord, 0.034, 0.2, 0.012, g).rotation.z = 0.25;
      return g;
    },
    note: function () { const g = new T.Group(), w = m('note', 0xf1ecdc, 0.9, { side: T.DoubleSide }); [-1, 1].forEach(function (s) { const a = mesh(new T.BoxGeometry(0.055, 0.075, 0.0015), w, s * 0.026, 0, 0, g); a.rotation.y = s * 0.28; }); const l = m('fold', 0xc9c1a8, 1); mesh(new T.BoxGeometry(0.108, 0.0015, 0.004), l, 0, 0.004, 0.004, g); return g; },
    spill: function () {
      const g = new T.Group(), blob = function (r, seed) { const s = new T.Shape(), n = 40; for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, q = r * (1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 5 + seed * 2) + 0.05 * Math.sin(a * 9)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new T.ShapeGeometry(s); };
      const wet = m('wet', 0x6f5a3c, 0.06, { transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), rim = m('rim', 0x4b3b26, 0.3, { transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      [[0, 0, 0.62, 1], [0.78, 0.3, 0.13, 3], [-0.7, 0.42, 0.09, 5], [0.35, -0.75, 0.1, 2]].forEach(function (b) { [[1.05, rim, 0], [1, wet, 0.002]].forEach(function (k) { const q = mesh(blob(b[2] * k[0], b[3]), k[1], b[0], 0.03 + k[2], b[1], g); q.rotation.x = -Math.PI / 2; q.castShadow = false; q.renderOrder = 2; }); });
      return g;
    },
    bucket: function () { const g = new T.Group(), y = m('yel', 0xd8a921, 0.5, { side: T.DoubleSide }), d = m('grey', 0x4c5257, 0.6); mesh(new T.CylinderGeometry(0.19, 0.15, 0.3, 24, 1, true), y, 0, 0.21, 0, g); mesh(new T.CylinderGeometry(0.15, 0.15, 0.01, 24), y, 0, 0.065, 0, g); mesh(new T.CircleGeometry(0.18, 24), m('water', 0x59665f, 0.1), 0, 0.31, 0, g).rotation.x = -Math.PI / 2; mesh(new T.BoxGeometry(0.3, 0.1, 0.14), d, 0, 0.4, -0.09, g); mesh(new T.CylinderGeometry(0.01, 0.01, 0.34, 8), d, 0.16, 0.52, -0.09, g).rotation.z = -0.4; const h = mesh(new T.TorusGeometry(0.19, 0.007, 8, 24, Math.PI), d, 0, 0.36, 0, g); h.rotation.x = 1.2; [[-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11]].forEach(function (w) { mesh(new T.SphereGeometry(0.03, 10, 8), d, w[0], 0.03, w[1], g); }); return g; },
    mop: function () { // origin at the floor end, shaft along +y
      const g = new T.Group(); mesh(new T.CylinderGeometry(0.0125, 0.0125, 1.66, 12), m('wood', 0xb98f5c, 0.7), 0, 0.93, 0, g); mesh(new T.CylinderGeometry(0.022, 0.03, 0.1, 12), m('grey', 0x4c5257, 0.6), 0, 0.12, 0, g); const s = m('yarn', 0xc9c3b2, 1), a = new T.Group(); a.name = 'yarn'; g.add(a);
      for (let i = 0; i < 40; i++) { const t = i * 2.4, r = 0.02 + (i % 5) * 0.02, q = mesh(new T.CylinderGeometry(0.012, 0.017, 0.13, 7), s, Math.cos(t) * r * 0.75, 0.045, Math.sin(t) * r * 0.75, a); q.rotation.set(Math.sin(t) * r * 5.5, 0, -Math.cos(t) * r * 5.5); } return g;
    },
  };
  const made = {}, get = function (id, kind) { let p = made[id]; if (!p) { p = made[id] = MAKE[kind](); p.visible = false; (id[0] === '@' ? G.player.c.g : G.scene).add(p); } return p; };

  // ---------------------------------------------------- what should be visible
  const P = G.props = { errand: null, held: null }; let mopping = null, last = null, bn = null;
  const TABLE = [-4.55, classic ? 0.822 : 0.792, -23.55];
  P.want = function () {
    const S = G.S, f = S && S.favor, w = { world: [], hold: null }; if (!S) return w;
    const first = f && f.steps[0] ? f.steps[0].l : '';
    if (first === 'Pick up the sack') { if (f.i === 0) w.world.push(['sack', 'sack', f.steps[0].x, 0, f.steps[0].z, 0.5]); else w.hold = 'sack'; }
    if (first === 'Mop the spill') { w.hold = 'mop'; f.steps.forEach(function (s, i) { if (i >= f.i) w.world.push(['spill' + i, 'spill', s.x, 0, s.z, i * 2, i === f.i && mopping ? Math.max(0.001, 1 - mopping.t / mopping.d) : 1]); }); const s = f.steps[f.i]; if (s) w.world.push(['bucket', 'bucket', s.x + 0.95, 0, s.z + 0.75, 0.6]); }
    if (first === 'Hand over the note') w.hold = 'note';
    if (S.done && S.done.sack) w.world.push(['sackT', 'sack', TABLE[0], TABLE[1], TABLE[2], -0.5]);
    if (P.errand) { if (P.errand.held) w.hold = 'laundry'; else w.world.push(['bag', 'laundry', P.errand.x, P.errand.y, P.errand.z, 0]); }
    return w;
  };
  // Stand over the spill and mop until it is gone.
  P.mop = function (s) {
    const p = G.player; p.rot = Math.atan2(s.x - p.x, s.z - p.z); const ms = G.fast ? 120 : 2400; mopping = { t: 0, d: ms / 1000 };
    return new Promise(function (r) { setTimeout(function () { if (mopping) mopping.t = mopping.d; G.player.c.mop = 0; r(); }, ms); });
  };
  P.mopDone = function () { mopping = null; };

  const a = new V(), b = new V(), d = new V(), UP = new V(0, 1, 0);
  function hands(c) { // both hands in the body's own space
    if (!bn) bn = { l: c.bones.find(function (q) { return q.name === 'fa3L'; }), r: c.bones.find(function (q) { return q.name === 'fa3R'; }) };
    c.g.updateMatrixWorld(true); c.g.worldToLocal(a.setFromMatrixPosition(bn.l.matrixWorld)); c.g.worldToLocal(b.setFromMatrixPosition(bn.r.matrixWorld));
  }
  G.updates.push(function (dt) {
    const c = G.player.c; if (!c) return; if (mopping) { mopping.t = Math.min(mopping.d, mopping.t + dt); c.mop = mopping.t < mopping.d ? 1 : 0; }
    const w = P.want(), on = {}; w.world.forEach(function (q) { const o = get(q[0], q[1]); on[q[0]] = 1; o.visible = true; o.position.set(q[2], q[3], q[4]); o.rotation.y = q[5]; const s = q[6] == null ? 1 : q[6]; o.scale.set(s, 1, s); });
    const free = !c.fight && c.pose === 'stand' && !(c.shoot > 0), hold = w.hold && free ? w.hold : null; if (hold) { on['@' + hold] = 1; get('@' + hold, hold); }
    for (const k in made) if (!on[k]) made[k].visible = false;
    P.held = hold; c.carry = hold; G.noRun = hold === 'sack' || hold === 'laundry';
    if (classic && G.noRun && last) { const x = G.player.x - last.x, z = G.player.z - last.z, r = Math.hypot(x, z), top = 3.15 * dt; if (r > top && r < 0.6) { G.player.x = last.x + x / r * top; G.player.z = last.z + z / r * top; c.g.position.set(G.player.x, 0, G.player.z); } }
    last = last || {}; last.x = G.player.x; last.z = G.player.z;
    if (!hold) return;
    const o = made['@' + hold]; o.visible = true;
    if (classic) {
      const two = hold !== 'note', y = c.body.position.y, sw = hold === 'mop' && c.mop ? Math.sin(performance.now() / 200) * 0.2 : 0; c.aR.rotation.x = -1.05 + sw; if (two) { c.aL.rotation.x = -1.05 + sw; c.aL.rotation.z = 0.28; c.aR.rotation.z = -0.28; }
      if (hold === 'sack') o.position.set(0, 0.93 + y, 0.44); else if (hold === 'laundry') o.position.set(0, 1.02 + y, 0.46); else if (hold === 'note') { o.position.set(0.33, 1.16 + y, 0.56); o.rotation.x = -0.4; } else { o.position.set(0.1 + sw, 0.03, 0.95 + sw); o.rotation.set(-0.42, 0, 0.08); }
      return;
    }
    hands(c); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2;
    if (hold === 'sack') { o.position.set(mx, my - 0.15, mz + 0.01); o.rotation.set(-0.06, 0, (a.y - b.y) * 0.25); }
    else if (hold === 'laundry') { o.position.set(mx, my - 0.1, mz + 0.02); }
    else if (hold === 'note') { o.position.set(b.x + 0.012, b.y + 0.045, b.z + 0.03); o.rotation.set(-0.5, 0.2, 0.1); }
    else { d.copy(b).sub(a).normalize(); d.x *= 0.45; d.z = Math.max(-0.5, Math.min(d.z, -0.25)); d.y = Math.max(d.y, 0.85); d.normalize(); const n = Math.min(1.35, (a.y - 0.02) / d.y); o.position.copy(a).addScaledVector(d, -n); o.quaternion.setFromUnitVectors(UP, d); }
  });

  // the kitchen range and the dish sink stand in the chow hall all the time
  (function () {
    const steel = mat(0xa3abaf, 0.35, { metalness: 0.55 }), dark = mat(0x2a2f32, 0.6), pot = mat(0x8d969a, 0.3, { metalness: 0.7 }), g = new T.Group(), B = function (w, h, d, x, y, z, k) { return mesh(new T.BoxGeometry(w, h, d), k || steel, x, y + h / 2, z, g); };
    const Y = function (r, h, x, y, z, k, r2) { return mesh(new T.CylinderGeometry(r, r2 || r, h, 28), k || pot, x, y + h / 2, z, g); };
    B(0.72, 0.86, 2.1, 47.55, 0.06, -2.6); B(0.76, 0.05, 2.14, 47.55, 0.92, -2.6, dark); B(0.06, 0.6, 2.14, 47.9, 0.95, -2.6); B(0.6, 0.06, 1.95, 47.57, 0, -2.6, dark);
    [-3.32, -2.72].forEach(function (z) { Y(0.22, 0.27, 47.5, 0.97, z); Y(0.2, 0.01, 47.5, 1.215, z, mat(z < -3 ? 0xe6cf8a : 0x7c3f28, 0.8)); [-1, 1].forEach(function (s) { const h = mesh(new T.TorusGeometry(0.045, 0.01, 8, 16), dark, 47.5, 1.16, z + s * 0.245, g); h.rotation.y = Math.PI / 2; }); });
    B(0.5, 0.035, 0.78, 47.5, 0.97, -2.0, mat(0x3a4043, 0.4, { metalness: 0.5 })); [-3.4, -3, -2.6, -2.2, -1.8].forEach(function (z) { const k = Y(0.032, 0.03, 47.17, 0.77, z, dark); k.rotation.z = Math.PI / 2; }); [-3.1, -2.1].forEach(function (z) { B(0.02, 0.44, 0.84, 47.185, 0.2, z, mat(0x8d969a, 0.4, { metalness: 0.5 })); const h = Y(0.012, 0.7, 47.15, 0.25, z, pot); h.rotation.x = Math.PI / 2; });
    B(0.9, 0.3, 2.3, 47.5, 2.25, -2.6); // hood
    // sink: a deep tub, a tap and a rack of trays
    B(0.7, 0.05, 2.2, 47.55, 0.55, 4.4); B(0.05, 0.38, 2.2, 47.2, 0.56, 4.4); B(0.05, 0.5, 2.2, 47.9, 0.56, 4.4); [3.32, 4.35, 5.48].forEach(function (z) { B(0.68, 0.36, 0.05, 47.55, 0.56, z); }); [3.36, 5.44].forEach(function (z) { [47.25, 47.86].forEach(function (x) { Y(0.025, 0.56, x, 0, z, pot); }); });
    const wt = B(0.62, 0.01, 0.98, 47.55, 0.84, 3.84, mat(0x9fc4cc, 0.08)); wt.castShadow = false; Y(0.02, 0.42, 47.82, 0.95, 3.84); const sp = Y(0.017, 0.3, 47.68, 1.21, 3.84); sp.rotation.z = Math.PI / 2;
    for (let i = 0; i < 7; i++) { const t = B(0.36, 0.3, 0.022, 47.55, 0.66, 4.5 + i * 0.13, m('traytan', 0xb98f63, 0.6)); t.rotation.x = 0.14; }
    G.scene.add(g);
    [[-2.6, 1.07], [4.4, 1.12]].forEach(function (q) { G.colliders.push({ minX: 47.16, maxX: 48, minY: 0, maxY: 1, minZ: q[0] - q[1], maxZ: q[0] + q[1] }); });
  })();
})();

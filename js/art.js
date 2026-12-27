/* LIFE SENTENCE — drawn pieces for the card tables and shops: item pictures, playing cards, tiles, faces. */
(function () {
  'use strict';
  const G = window.G, A = G.Art = {};
  const svg = function (body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + body + '</svg>'; };
  const PIC = {
    ramen: '<path d="M11 13q2-3 4 0t4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 2 0v38q-2 3-4 0t-4 0-4 0-4 0-4 0-4 0-4 0-4 0-4 0-4 0-2 0z" fill="#d2542b"/><path d="M11 22h42v20H11z" fill="#f3d9a0"/><path d="M15 27q3-4 6 0t6 0 6 0 6 0 6 0 4 0M15 32q3-4 6 0t6 0 6 0 6 0 6 0 4 0M15 37q3-4 6 0t6 0 6 0 6 0 6 0 4 0" fill="none" stroke="#c98a2e" stroke-width="2.4" stroke-linecap="round"/><path d="M11 15h6v36h-6z" fill="#fff" opacity=".14"/><path d="M22 47h20" stroke="#f7e6c4" stroke-width="3" stroke-linecap="round"/>',
    coffee: '<rect x="17" y="8" width="30" height="10" rx="2" fill="#8d2a22"/><path d="M19 12h26M19 15h26" stroke="#6b1d17" stroke-width="1"/><path d="M19 18h26v4q5 2 5 8v22q0 5-5 5H19q-5 0-5-5V30q0-6 5-8z" fill="#4a2d1b"/><path d="M14 32h36v16H14z" fill="#e9dcc0"/><path d="M32 34c-6 3-6 9 0 12 6-3 6-9 0-12z" fill="#5b371f"/><path d="M32 35q-3 5 0 10" stroke="#e9dcc0" stroke-width="1.4" fill="none"/><path d="M18 24v28" stroke="#fff" stroke-width="2.5" opacity=".18" stroke-linecap="round"/>',
    tuna: '<path d="M10 14h44l-3 38q-19 4-38 0z" fill="#3f7397"/><path d="M10 14h44l-.4 5H10.4z" fill="#b9c6cd"/><path d="M12 47h40l-.6 5q-19 4-38 0z" fill="#b9c6cd"/><path d="M17 34q10-10 22-1l8-6q-2 7 0 13l-8-5q-12 9-22-1z" fill="#eef3f4"/><circle cx="23" cy="33" r="1.7" fill="#24475e"/><path d="M15 21l2 24" stroke="#fff" stroke-width="2" opacity=".25" stroke-linecap="round"/>',
    soap: '<rect x="8" y="26" width="36" height="22" rx="6" fill="#dfe9dc"/><rect x="8" y="26" width="36" height="17" rx="6" fill="#f4f8ef"/><path d="M17 35h18" stroke="#b9cbb2" stroke-width="3" stroke-linecap="round"/><path d="M44 14l10 3-6 32-9-2z" fill="#3d86a8"/><path d="M46.5 7l5.500 1.600-1.500 7.500-6-1.700z" fill="#f2f2ec"/><path d="M44 26l8.500 2" stroke="#f2f2ec" stroke-width="4"/><circle cx="15" cy="18" r="3.500" fill="none" stroke="#dfe9dc" stroke-width="1.600"/><circle cx="23" cy="13" r="2.200" fill="none" stroke="#dfe9dc" stroke-width="1.400"/>',
    stamps: '<path d="M6 18h46v32H6z" fill="#efe7d2"/><path d="M6 18l23 18 23-18" fill="none" stroke="#b9ab8a" stroke-width="2"/><path d="M6 50l17-18M52 50L35 32" stroke="#cfc3a5" stroke-width="1.600"/><path d="M39 9h18v21H39z" fill="#fbf7ea" stroke="#d6cbb0" stroke-width="1.500" stroke-dasharray="2 1.500"/><path d="M42 12h12v15H42z" fill="#a43a31"/><path d="M48 14l1.700 3.600 3.800.5-2.800 2.700.7 3.800-3.400-1.900-3.400 1.900.7-3.800-2.800-2.700 3.800-.5z" fill="#fbf7ea"/>',
    smokes: '<path d="M14 16h36v36q-18 5-36 0z" fill="#6b4a2c"/><path d="M14 16h36l-4-6H18z" fill="#8a6238"/><path d="M20 26h24v14H20z" fill="#e3d2a6"/><path d="M24 33h16M27 29h10" stroke="#6b4a2c" stroke-width="2"/><path d="M40 8l14 5-1 4-15-5z" fill="#f3ead2"/><path d="M53 13l3 1-1 4-3-1z" fill="#d2542b"/>',
    hooch: '<path d="M18 14q14-6 28 0l4 30q-2 10-18 10t-18-10z" fill="#c98f3a" opacity=".9"/><path d="M17 26q15 5 30 0l3 18q-2 10-18 10t-18-10z" fill="#a4611f"/><path d="M26 6h12l-2 8h-8z" fill="#dfe5e6"/><path d="M25 14h14" stroke="#3b4247" stroke-width="3"/><circle cx="27" cy="38" r="2.500" fill="#e8c48a"/><circle cx="37" cy="44" r="2" fill="#e8c48a"/>',
    pills: '<path d="M8 20h48v30H8z" fill="#dfe8ea" opacity=".55"/><path d="M8 20h48v5H8z" fill="#3f7397"/><g stroke="#8d969a"><rect x="14" y="31" width="16" height="8" rx="4" fill="#fff" transform="rotate(-18 22 35)"/><rect x="32" y="36" width="16" height="8" rx="4" fill="#e9c1b8" transform="rotate(14 40 40)"/><circle cx="24" cy="44" r="4" fill="#f4f1e4"/><circle cx="42" cy="31" r="3.500" fill="#cfe0ea"/></g>',
    shank: '<path d="M44 8l6 6-24 26-6-4z" fill="#aab3b7"/><path d="M50 14L26 40l-3-2z" fill="#6f797e"/><path d="M27 33l6 6-15 17-8-8z" fill="#d8d0ba"/><path d="M24 37l6 6M19 42l6 6M14 47l7 7" stroke="#9c927a" stroke-width="2"/>',
    phone: '<rect x="18" y="6" width="28" height="52" rx="5" fill="#15181b"/><rect x="21" y="12" width="22" height="34" fill="#2f5f86"/><path d="M21 34l8-8 6 6 8-10v24H21z" fill="#6fa06a"/><circle cx="32" cy="52" r="2.600" fill="#59636a"/><path d="M28 9h8" stroke="#59636a" stroke-width="1.500"/>',
    cash: '<path d="M7 20l45-6 5 28-45 6z" fill="#7f9c74"/><path d="M7 22h50v26H7z" fill="#a4bd95"/><path d="M11 26h42v18H11z" fill="none" stroke="#5f7d56" stroke-width="1.600"/><circle cx="32" cy="35" r="7" fill="#cfdcc3" stroke="#5f7d56" stroke-width="1.500"/><path d="M34.500 32q-5-2-5 1t5 2.500-5 2.500M32 30v10" fill="none" stroke="#45603d" stroke-width="1.500"/>',
  };
  (function () { // paper and paint grain, for the panels
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 160; const d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i + 3] = v * v * 26; } x.putImageData(d, 0, 0); document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL() + ')');
  })();
  A.icon = function (k) { const s = document.createElement('span'); s.className = 'pic'; s.innerHTML = svg(PIC[k] || ''); return s; };
  A.el = function (tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const el = A.el;

  // ------------------------------------------------------------ playing cards
  const SU = ['♠\ufe0e', '♥\ufe0e', '♦\ufe0e', '♣\ufe0e'], RK = ['', '', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SN = ['spades', 'hearts', 'diamonds', 'clubs'], RN = { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
  const Lx = 27, Rx = 73, PIP = { // x, y in percent
    2: [[50, 16], [50, 84]], 3: [[50, 16], [50, 50], [50, 84]], 4: [[Lx, 16], [Rx, 16], [Lx, 84], [Rx, 84]], 5: [[Lx, 16], [Rx, 16], [50, 50], [Lx, 84], [Rx, 84]], 6: [[Lx, 16], [Rx, 16], [Lx, 50], [Rx, 50], [Lx, 84], [Rx, 84]],
    7: [[Lx, 16], [Rx, 16], [50, 33], [Lx, 50], [Rx, 50], [Lx, 84], [Rx, 84]], 8: [[Lx, 16], [Rx, 16], [50, 33], [Lx, 50], [Rx, 50], [50, 67], [Lx, 84], [Rx, 84]],
    9: [[Lx, 14], [Rx, 14], [Lx, 38], [Rx, 38], [50, 50], [Lx, 62], [Rx, 62], [Lx, 86], [Rx, 86]], 10: [[Lx, 14], [Rx, 14], [50, 26], [Lx, 38], [Rx, 38], [Lx, 62], [Rx, 62], [50, 74], [Lx, 86], [Rx, 86]],
  };
  // o: hide, button, anim ('deal' | 'flip'), order
  A.card = function (c, o) {
    o = o || {}; const e = el(o.button ? 'button' : 'div', 'pc' + (o.hide ? ' down' : '') + (c.s === 1 || c.s === 2 ? ' redc' : '') + (o.anim ? ' ' + o.anim : '')); e.style.setProperty('--i', o.order || 0);
    if (o.button) e.type = 'button';
    if (o.hide) { e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'face-down card'); return e; }
    e.setAttribute('aria-label', (RN[c.r] || c.r) + ' of ' + SN[c.s]); if (!o.button) e.setAttribute('role', 'img');
    [0, 1].forEach(function (i) { const k = el('span', 'ix' + (i ? ' b' : '')); k.append(el('b', '', RK[c.r]), el('i', '', SU[c.s])); e.appendChild(k); });
    const m = el('span', 'mid');
    if (c.r === 14) m.appendChild(el('i', 'ace', SU[c.s]));
    else if (c.r > 10) { const f = el('span', 'court'); f.append(el('b', '', RK[c.r]), el('i', '', SU[c.s])); m.appendChild(f); }
    else PIP[c.r].forEach(function (q) { const i = el('i', 'pip', SU[c.s]); i.style.left = q[0] + '%'; i.style.top = q[1] + '%'; if (q[1] > 50) i.classList.add('up'); m.appendChild(i); });
    e.appendChild(m); return e;
  };

  // ------------------------------------------------------------- item tiles
  // o: k, name, sub, price, qty, own, less(), more(). Returns { el, set(qty, canMore, warn) }.
  A.tile = function (o) {
    const t = el('div', 'tile'), top = el('div', 'tpic'); top.appendChild(A.icon(o.k));
    if (o.price) top.appendChild(el('span', 'price', o.price));
    if (o.own != null) top.appendChild(el('span', 'own', o.own));
    const name = el('b', 'tname', o.name), sub = el('small', '', o.sub), row = el('div', 'step');
    const mk = function (txt, lab, f) { const q = el('button', 'q', txt); q.type = 'button'; q.setAttribute('aria-label', lab + ' ' + o.name); q.onclick = f; return q; };
    const a = mk('−', 'less', o.less), b = mk('+', 'more', o.more), n = el('span', 'qty', '0'); n.setAttribute('aria-live', 'polite');
    row.append(a, n, b); t.append(top, name, sub, row);
    return { el: t, set: function (q, can) { n.textContent = o.fmt ? o.fmt(q) : q; t.classList.toggle('on', q > 0); a.classList.toggle('off', !q); b.classList.toggle('off', !can); } };
  };
  // a heap of the real things that are at stake
  A.pile = function (items) {
    const w = el('div', 'pile'), all = []; Object.keys(items).forEach(function (k) { for (let i = 0; i < items[k]; i++) all.push(k); });
    const max = 11; all.slice(0, max).forEach(function (k, i) { const p = A.icon(k), a = (i * 137.5) % 360; p.style.transform = 'translateY(' + (Math.sin(a) * 5).toFixed(1) + 'px) rotate(' + ((i * 53) % 44 - 22) + 'deg)'; w.appendChild(p); });
    if (all.length > max) w.appendChild(el('span', 'more', '+' + (all.length - max)));
    return w;
  };

  // --------------------------------------------------------------- portraits
  // Takes a head shot of someone in the room, so the man across the table is the man across the table.
  const shots = {}; let cam = null;
  // the photograph on your ID card: you, against a plain wall
  A.mug = function () {
    const T = window.THREE, c = G.player && G.player.c; if (!c || !G.renderer || !c.bones) return null; const hid = [], sc = G.scene, bg = sc.background, fog = sc.fog; let url = null;
    try {
      const hb = c.bones.find(function (b) { return b.name === 'head'; }), v = new T.Vector3(), d = new T.Vector3(Math.sin(c.g.rotation.y), 0, Math.cos(c.g.rotation.y)); c.g.updateMatrixWorld(true); v.setFromMatrixPosition(hb.matrixWorld);
      sc.children.forEach(function (o) { if (o !== c.g && o.visible && !o.isLight) { o.visible = false; hid.push(o); } }); const was = c.g.visible; c.g.visible = true; sc.background = new T.Color(0xa9b4b2); sc.fog = null;
      const src = G.renderer.domElement, k = new T.PerspectiveCamera(26, src.width / src.height, 0.1, 50); k.position.copy(v).addScaledVector(d, 1.05); k.position.y += 0.05; k.lookAt(v.x, v.y + 0.02, v.z); G.renderer.render(sc, k);
      const o = document.createElement('canvas'), s = Math.min(src.width, src.height), x = o.getContext('2d'); o.width = 132; o.height = 150; x.drawImage(src, (src.width - s * 0.88) / 2, (src.height - s) / 2, s * 0.88, s, 0, 0, 132, 150); url = o.toDataURL('image/jpeg', 0.88); c.g.visible = was;
    } catch (e) { /* no picture: the plain wall stays */ }
    hid.forEach(function (o) { o.visible = true; }); sc.background = bg; sc.fog = fog; return url;
  };
  A.face = function (name) {
    const box = el('span', 'face'); box.appendChild(el('b', '', name.replace(/^(Lil'|Old Man|Officer|Big|Little) /, '').charAt(0)));
    const show = function (url) { box.textContent = ''; const i = el('img'); i.src = url; i.alt = ''; box.appendChild(i); };
    if (shots[name]) { show(shots[name]); return box; }
    const T = window.THREE, all = G.walkers.concat(Object.keys(G.npcs).map(function (k) { return G.npcs[k]; })), c = all.find(function (q) { return q.name === name && q.g.visible; });
    if (!c || !G.renderer) return box;
    const hid = [];
    try {
      const v = new T.Vector3(), d = new T.Vector3(Math.sin(c.rot), 0, Math.cos(c.rot)), hb = c.bones && c.bones.find(function (b) { return b.name === 'head'; }); c.g.updateMatrixWorld(true);
      if (hb) { v.setFromMatrixPosition(hb.matrixWorld); v.y += 0.075; } else { c.body.localToWorld(v.set(0, 1.64, 0)); }
      all.concat([G.player.c]).forEach(function (q) { if (q !== c && q.g.visible) { q.g.visible = false; hid.push(q.g); } if (q.tag && q.tag.visible) { q.tag.visible = false; hid.push(q.tag); } });
      const src = G.renderer.domElement; cam = cam || new T.PerspectiveCamera(24, 1, 0.1, 200); cam.aspect = src.width / src.height; cam.updateProjectionMatrix();
      const side = new T.Vector3(d.z, 0, -d.x); cam.position.copy(v).addScaledVector(d, 0.86).addScaledVector(side, 0.22); cam.position.y += 0.03; cam.lookAt(v.x, v.y - 0.02, v.z);
      G.renderer.render(G.scene, cam); // drawn and copied in one go; the game repaints before the screen does
      const o = document.createElement('canvas'), s = Math.min(src.width, src.height), x = o.getContext('2d'); o.width = o.height = 144; x.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, 144, 144);
      shots[name] = o.toDataURL('image/jpeg', 0.86); show(shots[name]);
    } catch (e) { /* no picture: the initial stays */ }
    hid.forEach(function (g) { g.visible = true; });
    return box;
  };
})();

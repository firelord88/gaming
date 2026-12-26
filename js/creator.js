/* LIFE SENTENCE — make your own man: name, age, face, skin, hair, height and build, with a live preview. */
(function () {
  'use strict';
  const G = window.G, $ = function (id) { return document.getElementById(id); };
  const FACES = ['player', 'w1', 'rowA', 'rowB', 'w4', 'w5', 'f1', 'w2', 'w0', 'dee', 'w6', 'w3'], HAIRS = [['own', 'Natural', '#6b5a48'], ['black', 'Black', '#17130f'], ['brown', 'Brown', '#5a3a22'], ['blond', 'Blond', '#c9a25e'], ['red', 'Red', '#9a4a22'], ['gray', 'Gray', '#9b9a97'], ['white', 'White', '#e4e2dc']];
  const TONES = [0.5, 0.64, 0.78, 0.9, 1, 1.14, 1.28], DEF = G.DEFAULT_ME = { first: '', last: '', age: 30, look: null };
  const el = function (t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const clean = function (s, d) { s = String(s).replace(/[^\p{L}\p{M}' .-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return s || d; };
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], TENS = { 2: 'twenty', 3: 'thirty', 4: 'forty', 5: 'fifty', 6: 'sixty', 7: 'seventy' };
  G.ageWord = function (n) { return n === 18 ? 'eighteen' : n === 19 ? 'nineteen' : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''); };

  // Resolves to { first, last, age, look }, or null if you back out.
  G.creator = function (me, opt) {
    opt = opt || {}; me = JSON.parse(JSON.stringify(me || DEF)); const L = me.look = Object.assign({ face: 'player', tone: 1, hair: 'own', height: 1, weight: 1, glasses: false }, me.look || {});
    return new Promise(function (done) {
      const box = $('maker'), body = $('mk-body'); body.textContent = ''; box.hidden = false; $('hud').hidden = true; $('prompt').hidden = true;
      const p = G.player, keep = [p.x, p.z, p.rot, G.locked]; G.locked = true; p.x = 0; p.z = -20; p.rot = 0; G.stage = { turn: 0.35, face: true };
      const show = function () { G.setLook(L); };
      const row = function (t) { const r = el('div', 'mk-row'); r.appendChild(el('span', 'mk-l', t)); body.appendChild(r); return r; };
      const names = row('Name'), f = el('input'), l = el('input'); [[f, me.first, 'First name'], [l, me.last, 'Last name']].forEach(function (q) { q[0].type = 'text'; q[0].maxLength = 14; q[0].value = q[1]; q[0].placeholder = q[2]; q[0].setAttribute('aria-label', q[2]); q[0].autocomplete = 'off'; q[0].spellcheck = false; names.appendChild(q[0]); });
      const range = function (t, a, b, s, v, fmt, set) { const r = row(t), i = el('input'), o = el('b', 'mk-v', fmt(v)); i.type = 'range'; i.min = a; i.max = b; i.step = s; i.value = v; i.setAttribute('aria-label', t); i.oninput = function () { o.textContent = fmt(+i.value); set(+i.value); }; r.append(i, o); return i; };
      range('Age', 18, 70, 1, me.age, String, function (v) { me.age = v; });
      const pickRow = function (t, list, cur, draw, set) { const r = row(t), g = el('div', 'mk-opts'); list.forEach(function (o, i) { const b = el('button', 'mk-o'); b.type = 'button'; draw(b, o, i); const on = function () { b.classList.toggle('on', cur() === o); b.setAttribute('aria-pressed', cur() === o); }; b.onclick = function () { set(o); G.sfx.blip(); g.querySelectorAll('.mk-o').forEach(function (x) { x.upd(); }); show(); }; b.upd = on; on(); g.appendChild(b); }); r.appendChild(g); return g; };
      pickRow('Face', FACES, function () { return L.face; }, function (b, o, i) { b.textContent = i + 1; b.setAttribute('aria-label', 'Face ' + (i + 1)); }, function (o) { L.face = o; });
      pickRow('Skin', TONES, function () { return L.tone; }, function (b, o, i) { b.style.background = ['#5a3b28', '#75503a', '#96694c', '#b5835f', '#d2a17c', '#e6bd9a', '#f3d3b6'][i]; b.classList.add('sw'); b.setAttribute('aria-label', 'Skin ' + (i + 1)); }, function (o) { L.tone = o; });
      pickRow('Hair', HAIRS.map(function (h) { return h[0]; }), function () { return L.hair; }, function (b, o, i) { b.style.background = HAIRS[i][2]; b.classList.add('sw'); b.setAttribute('aria-label', HAIRS[i][1] + ' hair'); if (!i) b.textContent = 'A'; }, function (o) { L.hair = o; });
      const ft = function (v) { const d = Math.round(G.player.c.d.h * v * 39.37); return Math.floor(d / 12) + '′' + d % 12 + '″'; };
      const hi = range('Height', 0.92, 1.07, 0.01, L.height, ft, function (v) { L.height = v; G.player.c.g.scale.y = v; }); range('Build', 0.9, 1.18, 0.01, L.weight, function (v) { return v < 0.96 ? 'Lean' : v < 1.05 ? 'Average' : v < 1.12 ? 'Broad' : 'Heavy'; }, function (v) { L.weight = v; G.player.c.g.scale.x = G.player.c.g.scale.z = v; });
      pickRow('Glasses', [false, true], function () { return L.glasses; }, function (b, o) { b.textContent = o ? 'Yes' : 'No'; b.classList.add('wide'); }, function (o) { L.glasses = o; });
      const show0 = show; body.addEventListener('click', function () { hi.oninput(); }); show0();
      // turn him with a drag
      let drag = null; const cv = $('scene'), dn = function (e) { drag = e.clientX; }, mv = function (e) { if (drag == null) return; G.stage.turn -= (e.clientX - drag) * 0.01; drag = e.clientX; }, up = function () { drag = null; }; cv.addEventListener('pointerdown', dn); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      G.gameKey = function () { return true; };
      const end = function (r) { cv.removeEventListener('pointerdown', dn); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); G.gameKey = null; box.hidden = true; G.stage = null; p.x = keep[0]; p.z = keep[1]; p.rot = keep[2]; G.locked = keep[3]; done(r); };
      $('mk-view').onclick = function () { G.stage.face = !G.stage.face; $('mk-view').textContent = G.stage.face ? 'Show whole body' : 'Show face'; }; $('mk-view').textContent = 'Show whole body';
      const NF = ['Marcus', 'Danny', 'Luis', 'Troy', 'Eli', 'Andre', 'Cole', 'Hector', 'Wes', 'Terrell'], NL = ['Hayes', 'Rivera', 'Boone', 'Tran', 'Mercer', 'Watts', 'Salas', 'Pruett', 'Grant', 'Lowe']; $('mk-err').textContent = ''; $('mk-back').hidden = !!opt.must; f.oninput = l.oninput = function () { $('mk-err').textContent = ''; };
      $('mk-rand').onclick = function () { const r = function (a) { return a[(Math.random() * a.length) | 0]; }, next = { first: f.value.trim() || r(NF), last: l.value.trim() || r(NL), age: me.age, look: { face: r(FACES), tone: r(TONES), hair: r(HAIRS)[0], height: Math.round((0.94 + Math.random() * 0.11) * 100) / 100, weight: Math.round((0.93 + Math.random() * 0.2) * 100) / 100, glasses: Math.random() < 0.2 } }, tell = done; done = function () { /* handed to the next one */ }; end(null); G.creator(next, opt).then(tell); };
      $('mk-back').textContent = opt.back || 'Back'; $('mk-back').onclick = function () { end(null); }; $('mk-go').textContent = opt.go || 'Begin the sentence';
      $('mk-go').onclick = function () { const a = clean(f.value, ''), b = clean(l.value, ''); if (!a || !b) { $('mk-err').textContent = a ? 'He needs a last name.' : 'He needs a name.'; (a ? l : f).focus(); G.sfx.bad(); return; } end({ first: a, last: b, age: me.age, look: L }); };
    });
  };
})();

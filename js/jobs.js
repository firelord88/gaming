/* LIFE SENTENCE — prison jobs. One shift a day: cook, wash dishes, run the laundry or push the library cart.
   Every job has a lesson: the same work with the clock stopped, one instruction at a time.
   Every shift ends on its own clock, so walking away from the screen never strands the day. */
(function () {
  'use strict';
  const G = window.G, $ = function (id) { return document.getElementById(id); };
  const rnd = function (a, b) { return a + Math.random() * (b - a); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  const mix = function (a, b, t) { const q = function (h, s) { return parseInt(h.substr(s, 2), 16); }; t = clamp(t, 0, 1); return 'rgb(' + [1, 3, 5].map(function (s) { return Math.round(q(a, s) + (q(b, s) - q(a, s)) * t); }).join(',') + ')'; };
  const el = function (tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = function (cls, text, on) { const b = el('button', cls, text); b.type = 'button'; b.onclick = on; return b; };
  const TITLES = ['New man', 'Steady hand', 'Lead man'], NEED = [3, 8];

  // kind: pot wants stirring, griddle wants one flip. cook: seconds at medium heat. salt/pepper/chili: what the card asks for.
  const FOOD = {
    grits: { n: 'Grits', kind: 'pot', cook: 17, sea: { salt: 2 }, raw: '#efe9d2', done: '#e6cf8a' },
    beans: { n: 'Pinto beans', kind: 'pot', cook: 22, chop: 'onions', sea: { salt: 1, chili: 2 }, raw: '#c9a183', done: '#7c3f28' },
    stew: { n: 'Beef stew', kind: 'pot', cook: 25, chop: 'carrots', sea: { salt: 1, pepper: 2 }, raw: '#b9654f', done: '#6a3a20' },
    eggs: { n: 'Eggs', kind: 'griddle', cook: 13, sea: { pepper: 1 }, raw: '#f6f0dc', done: '#f1c24a' },
    patty: { n: 'Sausage patties', kind: 'griddle', cook: 18, sea: { pepper: 1 }, raw: '#d48d80', done: '#7a4227' },
    hash: { n: 'Potatoes', kind: 'griddle', cook: 17, chop: 'potatoes', sea: { salt: 1, pepper: 1 }, raw: '#f0e2a8', done: '#c98b34' },
  };
  const TICKETS = [['grits', 'eggs'], ['patty', 'eggs'], ['beans', 'hash'], ['stew', 'patty'], ['grits', 'hash'], ['beans', 'patty']];
  const HEAT = [0.35, 0.65, 1, 1.45], HN = ['Off', 'Low', 'Med', 'High'];

  G.Jobs = function (x, A) {
    const S = x.S, J = {};
    const work = function () { const s = S(); if (!s.work) s.work = {}; return s.work; };
    const rec = function (id) { const w = work(); return w[id] || (w[id] = { n: 0, good: 0, lv: 0 }); };
    const mine = function (id) { const j = S().job; return j === id || (j === 'kitchen' && (id === 'cook' || id === 'dishes')); };
    J.SITES = { cook: [46.2, -2.6], dishes: [46.2, 4.4], laundry: [66.2, -1], library: [-36.6, -2.2] };
    const NAME = { cook: 'KITCHEN', dishes: 'DISH ROOM', laundry: 'LAUNDRY', library: 'LIBRARY' };
    J.can = function () { return !!S().job && S().day >= 8 && !S().done.shift && !x.cur().lockdown; };
    J.label = function (id) { return !J.can() ? null : { cook: 'Work a shift: cook', dishes: 'Work a shift: dishes', laundry: 'Work a shift: laundry', library: 'Work a shift: library cart' }[id]; };
    J.title = function (id) { return TITLES[rec(id).lv]; };
    // $3 to $12: up to 5 for the work, 2 for raises, 2 for the job on your card
    J.pay = function (id, score) { return Math.round(3 + 5 * clamp(score, 0, 1)) + rec(id).lv + (mine(id) ? 2 : 0); };

    // ------------------------------------------------------------ screen
    function screen(title, cls) { x.closeDialog(); $('game').hidden = false; $('game').className = 'work ' + (cls || ''); $('g-title').textContent = title; $('g-body').textContent = ''; $('g-btns').textContent = ''; return $('g-body'); }
    function close() { $('game').hidden = true; G.gameKey = G.gameKeyUp = null; J.game = null; }
    function ask(list) {
      return new Promise(function (res) {
        const box = $('g-btns'); box.textContent = ''; const els = list.map(function (o, i) { const b = btn('choice', null, function () { G.gameKey = null; box.textContent = ''; G.sfx.blip(); res(o.id); }); b.append(el('span', 'k', i + 1), el('span', '', o.t)); box.appendChild(b); return b; });
        G.gameKey = function (e) { const n = parseInt(e.key, 10); if (n >= 1 && n <= els.length) els[n - 1].click(); return true; };
      });
    }
    // runs step(dt) until it returns true
    function loop(step) { return new Promise(function (done) { const t = function (dt0) { if (step(Math.min(0.3, dt0 * (G.fast ? 6 : 1)))) { G.updates.splice(G.updates.indexOf(t), 1); done(); } }; G.updates.push(t); }); }
    const head = function (box, left) { const h = el('div', 'j-head'), a = el('span', '', left), n = el('span', 'j-note'), t = el('b', 'j-clock'); n.setAttribute('aria-live', 'polite'); h.append(a, n, t); box.appendChild(h); return { left: a, note: function (s, c) { n.textContent = s; n.className = 'j-note ' + (c || ''); }, clock: function (s) { const v = Math.max(0, Math.ceil(s)); t.textContent = Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); t.className = 'j-clock' + (v <= 15 ? ' hot' : ''); } }; };

    // The lesson. steps: { t: text, at: the thing to touch, ok: done yet? } — a step without ok waits for "Got it".
    // The first step that isn't satisfied is the one shown, so a mistake simply brings its instruction back.
    function coach(g, steps) {
      const e = el('div', 'coach'), n = el('b'), t = el('span'), k = btn('c-ok', 'Got it', function () { steps[last].ack = true; G.sfx.blip(); }), q = btn('c-skip', 'Skip', function () { g.quit = true; }); t.setAttribute('aria-live', 'polite'); e.append(n, t, k, q); $('g-body').insertBefore(e, $('g-body').firstChild); let last = -1, aim = null, idle = 0;
      const val = function (v) { return typeof v === 'function' ? v() : v; }, set = function (a) { if (a === aim) return; if (aim) aim.classList.remove('aim'); aim = a || null; if (aim) { aim.classList.add('aim'); if (aim.scrollIntoView && !G.fast) aim.scrollIntoView({ block: 'nearest' }); } };
      return function (dt) {
        const i = steps.findIndex(function (s) { return s.ok ? !s.ok() : !s.ack; }); idle += dt; if (i < 0 || g.quit || idle > 150) { set(null); e.remove(); g.passed = i < 0; return true; }
        if (i !== last) { if (last >= 0 && i > last) G.sfx.good(); last = i; idle = 0; n.innerHTML = 'STEP<br>' + (i + 1) + ' / ' + steps.length; k.hidden = !!steps[i].ok; }
        const w = val(steps[i].t); if (t.textContent !== w) t.textContent = w; set(val(steps[i].at)); return false;
      };
    }
    const ICON = { dn: '<path d="M15 25q-7-3-5-9 1-4 5-8 0 5 3 6 1-2 0-4 5 4 4 9t-7 6z" fill="#4f8fd6"/>', up: '<path d="M15 28q-10-3-8-12 1-6 7-13 0 7 4 9 2-3 1-7 7 6 6 13t-10 10z" fill="#e8622c"/><path d="M15 26q-4-2-3-6 1-2 3-5 1 3 3 4 1 5-3 7z" fill="#ffd34d"/>', turn: '<path d="M4 6q8-6 18 2l-3 3 9 2-1-9-3 2Q12-3 2 4z" fill="#f4efe0"/><path d="M13 13h4l1 14q-3 3-6 0z" fill="#c79a5b"/>', plate: '<ellipse cx="15" cy="19" rx="13" ry="6" fill="#f4efe0"/><ellipse cx="15" cy="18" rx="8" ry="3.400" fill="#c9c2ab"/><path d="M15 3v8m-3-3l3 4 3-4" stroke="#7fc277" stroke-width="2.500" fill="none"/>', salt: '<path d="M9 10h12l2 17H7z" fill="#f7f7f2"/><path d="M10 4h10l1 6H9z" fill="#9aa5a9"/><text x="15" y="23" font-size="11" font-weight="700" text-anchor="middle" fill="#333">S</text>', pepper: '<path d="M9 10h12l2 17H7z" fill="#4b4238"/><path d="M10 4h10l1 6H9z" fill="#9aa5a9"/><text x="15" y="23" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">P</text>', chili: '<path d="M9 10h12l2 17H7z" fill="#b8321f"/><path d="M10 4h10l1 6H9z" fill="#9aa5a9"/><text x="15" y="23" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">C</text>' };
    const icon = function (b, k) { const s = el('i'); s.innerHTML = '<svg viewBox="0 0 30 30" aria-hidden="true">' + ICON[k] + '</svg>'; b.insertBefore(s, b.firstChild); };

    // -------------------------------------------------------------- cook
    const panSvg = function (kind) {
      const inner = kind === 'pot' ? '<circle cx="60" cy="50" r="42" fill="#8d969a"/><circle cx="60" cy="50" r="38" fill="#4c5458"/><rect x="2" y="44" width="16" height="12" rx="4" fill="#6b7478"/><rect x="102" y="44" width="16" height="12" rx="4" fill="#6b7478"/><circle class="fd" cx="60" cy="50" r="34"/><g class="bub">' + [[44, 40], [70, 36], [58, 58], [78, 56], [42, 62], [62, 44]].map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (3 + i % 3) + '" style="animation-delay:' + -i * 0.21 + 's"/>'; }).join('') + '</g><path class="spoon" d="M58 52L92 8l6 4L64 56q-6 6-9 3t3-7z" fill="#c79a5b"/>'
        : '<rect x="6" y="10" width="108" height="80" rx="6" fill="#5b6468"/><rect x="11" y="15" width="98" height="70" rx="4" fill="#2f3437"/><g class="flip">' + [[34, 34], [66, 32], [88, 52], [36, 66], [64, 64]].map(function (p) { return '<ellipse class="fd" cx="' + p[0] + '" cy="' + p[1] + '" rx="13" ry="11"/>'; }).join('') + '</g>';
      return '<svg viewBox="0 0 120 100" aria-hidden="true">' + inner + '<g class="smoke"><path d="M40 40q-8-12 0-22t0-20M62 38q8-12 0-22t0-20M84 42q-8-12 0-22t0-20"/></g></svg>';
    };
    async function cook(learn) {
      const lv = rec('cook').lv, body = screen('KITCHEN', 'cook'), hd = head(body, 'Chow opens in'), rail = el('div', 'rail'), range = el('div', 'range'), board = el('div', 'board'), bar = el('div', 'j-bar');
      board.hidden = true; body.append(rail, range, board, bar);
      const order = learn ? [['beans', 'eggs']] : TICKETS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4), g = J.game = { id: 'cook', clock: 105, sel: 0, tickets: [], st: [], chop: null, out: [], spoiled: 0 };
      const seaText = function (f) { return Object.keys(f.sea).map(function (k) { return k + ' ×' + f.sea[k]; }).join(', '); };
      // stations
      ['pot', 'pot', 'griddle', 'griddle'].forEach(function (kind, i) {
        const b = btn('stn', null, function () { select(i); }); b.innerHTML = '<span class="s-h"><i>' + (i + 1) + '</i><em></em><u></u></span>' + panSvg(kind) + '<span class="gauge"><b></b><i></i></span><span class="s-w"></span>'; range.appendChild(b);
        g.st.push({ i: i, kind: kind, heat: 2, it: null, el: b, name: b.querySelector('em'), hl: b.querySelector('u'), fd: b.querySelectorAll('.fd'), mk: b.querySelector('.gauge i'), warn: b.querySelector('.s-w') });
      });
      const select = function (i) { g.sel = i; g.st.forEach(function (s) { s.el.classList.toggle('on', s.i === i); s.el.setAttribute('aria-pressed', s.i === i); }); tools(); };
      const cur = function () { return g.st[g.sel]; };
      function addTicket(names) {
        const t = { items: names.map(function (k) { return { k: k, f: FOOD[k], state: 'new', q: 0, cut: 1 }; }), age: 0, el: el('div', 'tkt'), n: g.tickets.length + 1 };
        t.el.appendChild(el('b', '', 'Line ' + t.n)); t.items.forEach(function (it) { it.t = t; it.b = btn('it', null, function () { take(it); }); t.el.appendChild(it.b); });
        t.b = btn('serve', 'Send it out', function () { serve(t); }); t.el.appendChild(t.b); rail.appendChild(t.el); g.tickets.push(t); paint(t);
      }
      function paint(t) { t.items.forEach(function (it) { it.b.textContent = ''; it.b.append(el('span', '', it.f.n), el('small', '', { new: it.f.chop ? 'chop ' + it.f.chop : 'ready to cook', cut: 'ready to cook', on: 'cooking: ' + seaText(it.f), done: it.word }[it.state])); it.b.className = 'it ' + it.state + (it.state === 'done' ? (it.q > 0.75 ? ' good' : it.q < 0.4 ? ' bad' : '') : ''); it.b.disabled = it.state === 'on' || it.state === 'done' || t.sent; }); t.b.disabled = t.sent || !t.items.every(function (i) { return i.state === 'done'; }); }
      function take(it) {
        if (g.chop) { hd.note('Finish the cutting board first', 'bad'); return; }
        if (it.f.chop && it.state === 'new') { startChop(it); return; }
        const s = g.st.find(function (q) { return q.kind === it.f.kind && !q.it; }); if (!s) { hd.note('No free ' + it.f.kind, 'bad'); G.sfx.bad(); return; }
        it.state = 'on'; it.a = 0; it.b2 = 0; it.side = 0; it.stick = 0; it.sea = { salt: 0, pepper: 0, chili: 0 }; it.scorch = 0; s.it = it; s.heat = 2; s.flip = 0; G.sfx.step(); paint(it.t); select(s.i); hd.note(it.f.n + ': ' + seaText(it.f));
      }
      function startChop(it) {
        const need = 6; g.chop = { it: it, n: 0, hit: 0, need: need, ph: 0, z: rnd(0.15, 0.7) }; board.hidden = false; board.textContent = '';
        const c = g.chop; c.name = el('span', 'b-n', 'Chop ' + it.f.chop + ' 1 / ' + need); c.track = el('span', 'b-t'); c.zone = el('b'); c.kn = el('i'); c.track.append(c.zone, c.kn); board.append(c.name, c.track, c.go = btn('btn', 'Chop', chop)); c.zone.style.left = c.z * 100 + '%'; tools();
      }
      function chop() { const c = g.chop; if (!c) return; const p = 0.5 - 0.5 * Math.cos(c.ph), ok = p >= c.z - 0.02 && p <= c.z + 0.2; c.n++; if (ok) c.hit++; (ok ? G.sfx.blip : G.sfx.bad)(); if (c.n >= c.need) { c.it.cut = c.hit / c.need; c.it.state = 'cut'; g.chop = null; board.hidden = true; paint(c.it.t); hd.note(c.it.cut > 0.8 ? 'Even cuts' : c.it.cut > 0.4 ? 'Good enough' : 'Ragged. It will cook uneven.', c.it.cut > 0.4 ? 'good' : 'bad'); tools(); return; } c.z = rnd(0.05, 0.75); c.zone.style.left = c.z * 100 + '%'; c.name.textContent = 'Chop ' + c.it.f.chop + ' ' + (c.n + 1) + ' / ' + c.need; }
      const turn = function () { const s = cur(), it = s.it; if (!it) return; if (s.kind === 'pot') { it.stick = Math.max(0, it.stick - 0.7); s.stir = 0.5; it.turned = true; } else { it.side = 1 - it.side; s.flip = (s.flip || 0) + 1; s.el.querySelector('.flip').style.transform = 'rotateX(' + s.flip * 180 + 'deg)'; } G.sfx.step(); };
      const heat = function (d) { const s = cur(); s.heat = clamp(s.heat + d, 0, 3); if (s.it && d > 0) s.it.hot = true; G.sfx.blip(); tools(); };
      const shake = function (k) { const it = cur().it; if (!it) return; it.sea[k]++; const want = it.f.sea[k] || 0; hd.note(k[0].toUpperCase() + k.slice(1) + ' ' + it.sea[k] + ' of ' + want, it.sea[k] > want ? 'bad' : 'good'); G.sfx.step(); tools(); };
      const done = function (it) { return it.f.kind === 'pot' ? it.a : (it.a + it.b2) / 2; };
      function judge(it) {
        const one = function (d) { return d < 0.55 ? 0 : d < 0.9 ? (d - 0.55) / 0.35 * 0.8 : d <= 1.22 ? 1 : d < 1.6 ? 1 - (d - 1.22) / 0.38 : 0; }, c = it.f.kind === 'pot' ? one(it.a) : Math.min(one(it.a), one(it.b2)) * 0.7 + (one(it.a) + one(it.b2)) * 0.15;
        let off = 0; ['salt', 'pepper', 'chili'].forEach(function (k) { off += Math.abs(it.sea[k] - (it.f.sea[k] || 0)); }); const d = done(it);
        it.q = clamp(c * (1 - 0.16 * Math.min(4, off)) * (0.75 + 0.25 * it.cut) * (1 - 0.6 * it.scorch), 0, 1); it.word = c === 0 ? (d < 0.9 ? 'raw' : 'burnt') : it.scorch > 0.5 ? 'scorched' : d < 0.9 ? 'underdone' : d > 1.25 ? 'overdone' : off > 1 ? 'needs seasoning' : it.q > 0.9 ? 'perfect' : 'good';
      }
      function plate() { const s = cur(), it = s.it; if (!it) return; judge(it); it.state = 'done'; s.it = null; s.warn.textContent = ''; if (it.q < 0.15) { g.spoiled++; it.state = 'new'; it.cut = 1; hd.note(it.f.n + ' ' + it.word + '. In the trash. Start over.', 'bad'); G.sfx.bad(); } else { hd.note(it.f.n + ': ' + it.word, it.q > 0.6 ? 'good' : ''); (it.q > 0.6 ? G.sfx.good : G.sfx.blip)(); } paint(it.t); tools(); }
      function serve(t) { if (t.sent || !t.items.every(function (i) { return i.state === 'done'; })) return; t.sent = true; t.score = t.items.reduce(function (a, i) { return a + i.q; }, 0) / t.items.length * (t.age < 60 ? 1 : 0.88); g.out.push(t.score); t.el.classList.add('sent'); hd.note(t.score > 0.85 ? 'Line ' + t.n + ' is eating well' : t.score > 0.5 ? 'Line ' + t.n + ' served' : 'Line ' + t.n + ' is complaining', t.score > 0.5 ? 'good' : 'bad'); G.sfx.good(); paint(t); }
      const nextItem = function () { for (const t of g.tickets) for (const i of t.items) if ((i.state === 'new' || i.state === 'cut') && (i.f.chop && i.state === 'new' || g.st.some(function (s) { return s.kind === i.f.kind && !s.it; }))) return take(i); };
      const ready = function () { return g.tickets.find(function (t) { return !t.sent && t.items.every(function (i) { return i.state === 'done'; }); }); };
      const T = {}; [['dn', 'Heat −', 'A', function () { heat(-1); }], ['up', 'Heat +', 'D', function () { heat(1); }], ['turn', 'Stir', 'S', turn], ['plate', 'Take off', 'E', plate], ['salt', 'Salt', 'Z', function () { shake('salt'); }], ['pepper', 'Pepper', 'X', function () { shake('pepper'); }], ['chili', 'Chili', 'C', function () { shake('chili'); }]].forEach(function (q) { const b = btn('tool', q[1], q[3]); const k = el('kbd', '', q[2]); b.textContent = ''; b.append(el('span', '', q[1]), k); icon(b, q[0]); T[q[0]] = b; bar.appendChild(b); });
      function tools() { const s = cur(), it = s.it; T.turn.children[1].textContent = s.kind === 'pot' ? 'Stir' : 'Flip'; ['turn', 'plate', 'salt', 'pepper', 'chili'].forEach(function (k) { T[k].disabled = !it; }); T.dn.disabled = s.heat === 0; T.up.disabled = s.heat === 3; ['salt', 'pepper', 'chili'].forEach(function (k) { T[k].classList.toggle('want', !!it && it.sea[k] < (it.f.sea[k] || 0)); }); }
      const KEY = { KeyA: 'dn', KeyD: 'up', KeyS: 'turn', KeyE: 'plate', KeyZ: 'salt', KeyX: 'pepper', KeyC: 'chili' };
      G.gameKey = function (e) { const n = parseInt(e.key, 10); if (n >= 1 && n <= 4) select(n - 1); else if (KEY[e.code] && !T[KEY[e.code]].disabled) T[KEY[e.code]].click(); else if (e.code === 'Space') { e.preventDefault(); if (g.chop) chop(); else { const t = ready(); if (t) serve(t); else nextItem(); } } return true; };
      Object.assign(g, { take: take, chopNow: chop, select: select, turn: turn, heat: heat, shake: shake, plate: plate, serve: serve, next: nextItem, ready: ready, prog: done });
      addTicket(order[0]); select(0); hd.note(learn ? 'Practice: the clock is stopped' : 'Tap the first item on the ticket'); let next = 1, at = 7;
      const tk = g.tickets[0], X = tk.items[0], Y = tk.items[1], isOn = function (i) { return i.state === 'on'; }, dn = function (i) { return i.state === 'done' || tk.sent; };
      const teach = learn && coach(g, [
        { t: 'Each ticket feeds one line of men. Tap Pinto beans to start.', at: function () { return X.b; }, ok: function () { return X.state !== 'new' || !!g.chop; } },
        { t: 'Beans need onions. Tap Chop when the knife is over the green part. Six cuts.', at: function () { return g.chop && g.chop.go; }, ok: function () { return X.state !== 'new'; } },
        { t: 'Now tap Pinto beans again to put them in a pot.', at: function () { return X.b; }, ok: function () { return isOn(X) || dn(X); } },
        { t: 'Season it the way the ticket says: 1 salt, 2 chili. The buttons it still needs are yellow.', at: function () { return bar.querySelector('.want'); }, ok: function () { return dn(X) || isOn(X) && X.sea.salt >= 1 && X.sea.chili >= 2; } },
        { t: 'A pot sticks if you leave it alone. Stir it.', at: function () { return T.turn; }, ok: function () { return dn(X) || X.turned; } },
        { t: 'Turn the heat up. High is faster, but it burns faster too.', at: function () { return T.up; }, ok: function () { return dn(X) || X.hot; } },
        { t: function () { return X.a >= 0.9 ? 'It\'s in the green. Take it off now!' : X.stick > 0.65 ? 'It\'s about to stick. Stir it.' : 'Watch the white marker. Take the pot off when it reaches the green.'; }, at: function () { return X.a >= 0.9 ? T.plate : X.stick > 0.65 ? T.turn : g.st[0].el; }, ok: function () { return dn(X); } },
        { t: 'Now the eggs. Tap them and they go on the griddle.', at: function () { return Y.b; }, ok: function () { return isOn(Y) || dn(Y); } },
        { t: 'Eggs want 1 pepper.', at: function () { return T.pepper; }, ok: function () { return dn(Y) || isOn(Y) && Y.sea.pepper >= 1; } },
        { t: function () { return Y.a >= 0.9 ? 'Flip them now!' : 'The griddle cooks one side at a time. Wait for "Flip now".'; }, at: function () { return Y.a >= 0.9 ? T.turn : g.st[2].el; }, ok: function () { return dn(Y) || Y.side === 1 || Y.b2 > 0; } },
        { t: function () { return Y.b2 >= 0.9 ? 'Both sides are done. Take them off!' : 'Second side cooking. Wait for the green.'; }, at: function () { return Y.b2 >= 0.9 ? T.plate : g.st[2].el; }, ok: function () { return dn(Y); } },
        { t: 'Everything on the ticket is ready. Send it out.', at: function () { return tk.b; }, ok: function () { return !!tk.sent; } },
        { t: 'On a real shift four tickets come in and you run several pans at once. Keep an eye on all four burners.', at: function () { return range; } },
      ]);
      await loop(function (dt) {
        if (!learn) { g.clock -= dt; at -= dt; } if (at <= 0 && next < order.length) { addTicket(order[next++]); at = next === 2 ? 15 : 19; hd.note('New ticket'); G.sfx.blip(); }
        g.tickets.forEach(function (t) { if (!t.sent) t.age += dt; });
        if (g.chop) { const c = g.chop; c.ph += dt * (2.6 - lv * 0.25); c.kn.style.left = (0.5 - 0.5 * Math.cos(c.ph)) * 100 + '%'; }
        g.st.forEach(function (s) {
          const it = s.it, h = s.heat ? HEAT[s.heat] : 0; s.hl.textContent = HN[s.heat]; s.el.dataset.h = s.heat; s.el.classList.toggle('empty', !it); s.name.textContent = it ? it.f.n : s.kind === 'pot' ? 'Pot' : 'Griddle'; s.stir = Math.max(0, (s.stir || 0) - dt); s.el.classList.toggle('stir', s.stir > 0);
          if (!it) { s.mk.style.left = '0%'; s.el.classList.remove('hot', 'boil'); return; }
          const r = dt * h / it.f.cook; if (s.kind === 'pot') { it.a += r; it.stick += dt * h * 0.085; if (it.stick > 1) it.scorch = Math.min(1, it.scorch + dt * 0.12 * h); } else if (it.side) it.b2 += r * 2; else it.a += r * 2;
          const d = done(it), side = s.kind === 'pot' ? d : it.side ? it.b2 : it.a, burn = side > 1.22; s.mk.style.left = clamp(side / 1.7, 0, 1) * 100 + '%'; const c = side < 1 ? mix(it.f.raw, it.f.done, side) : mix(it.f.done, '#1d1410', (side - 1) / 0.7); s.fd.forEach(function (f) { f.style.fill = c; });
          s.el.classList.toggle('hot', burn || it.stick > 1); s.el.classList.toggle('boil', s.kind === 'pot' && s.heat > 1);
          const w = burn ? (s.kind === 'griddle' && (it.side ? it.a : it.b2) < 0.55 ? 'FLIP IT!' : 'BURNING') : it.stick > 1 ? 'STICKING, STIR!' : s.kind === 'griddle' ? (side >= 0.9 ? ((it.side ? it.a : it.b2) < 0.9 ? 'Flip now' : 'Ready') : (it.side ? 'Second side' : 'First side')) : side >= 0.9 ? 'Ready' : it.stick > 0.65 ? 'Stir soon' : 'Cooking'; if (s.warn.textContent !== w) s.warn.textContent = w; s.warn.className = 's-w' + (burn || it.stick > 1 ? ' bad' : side >= 0.9 ? ' good' : '');
        });
        hd.clock(g.clock); if (learn) return teach(dt); return g.clock <= 0 || (next >= order.length && g.tickets.every(function (t) { return t.sent; }));
      });
      const score = g.out.reduce(function (a, b) { return a + b; }, 0) / order.length - g.spoiled * 0.03;
      return { score: score, early: !g.out.length, lines: [g.out.length + ' of ' + order.length + ' lines fed' + (g.spoiled ? ', ' + g.spoiled + ' in the trash' : ''), score > 0.85 ? `Nobody complains. In here that's a standing ovation.` : score > 0.5 ? `It's hot and it's food. Men go back to their tables and eat it.` : `Somebody holds up a tray so the whole room can see it.`] };
    }

    // ------------------------------------------------------------ dishes
    async function dishes(learn) {
      const lv = rec('dishes').lv, body = screen('DISH ROOM', 'dish'), hd = head(body, 'Shift ends in'), W = 480, H = 280, cv = el('canvas', 'tub'), c = cv.getContext('2d'), belt = el('div', 'belt'), bar = el('div', 'j-bar three'); cv.width = W; cv.height = H; cv.setAttribute('aria-label', 'Dirty tray. Drag to scrub, or move the sponge with the arrow keys.');
      body.append(belt, cv, bar);
      const g = J.game = { id: 'dishes', clock: 70, line: 3, clean: 0, back: 0, spots: [], suds: 0, sx: 240, sy: 140, stage: 'scrub', slide: 1 }, MAX = 9, target = 12 + lv; let inT = 4.6, down = false, ph = 0, over = false; const held = {};
      const fresh = function () { g.spots = []; const n = 9 + (Math.random() * 6 | 0); for (let i = 0; i < n; i++) { const hard = Math.random() < 0.28; g.spots.push({ x: rnd(62, W - 62), y: rnd(50, H - 50), r: rnd(15, 30), hp: hard ? 2 : 1, max: hard ? 2 : 1, c: hard ? '#4a2a18' : pick(['#a3512b', '#c78a35', '#7d6a2c', '#b43f2a']), s: Math.random() * 6 }); } g.suds = 0; g.stage = 'scrub'; g.slide = 0; };
      const left = function () { return g.spots.reduce(function (a, s) { return a + Math.max(0, s.hp) / s.max; }, 0) / (g.spots.length || 1); };
      const scrub = function (x1, y1) { const d = Math.hypot(x1 - g.sx, y1 - g.sy); g.sx = clamp(x1, 20, W - 20); g.sy = clamp(y1, 20, H - 20); if (d < 0.5 || g.slide < 1) return; const p = Math.min(d, 60) / 55 * (1 + lv * 0.12); g.spots.forEach(function (s) { if (s.hp > 0 && Math.hypot(s.x - g.sx, s.y - g.sy) < s.r + 24) { s.hp -= p; g.suds = Math.min(1, g.suds + p * 0.05); } }); };
      const rinse = function () { if (g.stage !== 'scrub' || g.slide < 1) return; if (left() > 0.5) { hd.note('Still caked on. Keep scrubbing.', 'bad'); return; } g.stage = 'rinse'; g.rt = 0.55; G.sfx.step(); };
      const rack = function () {
        if (g.slide < 1 || g.stage === 'rinse') return; const l = left(); if (l > 0.06 || g.stage !== 'rinsed') { g.back++; hd.note(l > 0.06 ? 'Food still on it. Sent back.' : 'Rinse it first. Sent back.', 'bad'); G.sfx.bad(); g.stage = 'scrub'; return; }
        g.clean++; g.line--; hd.note('Clean', 'good'); G.sfx.good(); if (g.line > 0) fresh(); else { g.spots = []; g.stage = 'wait'; }
      };
      const b1 = btn('tool', 'Rinse', rinse), b2 = btn('tool', 'Rack it', rack); b1.append(el('kbd', '', 'R')); b2.append(el('kbd', '', 'E')); bar.append(b1, b2);
      const at = function (e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
      cv.onpointerdown = function (e) { down = true; const p = at(e); g.sx = p[0]; g.sy = p[1]; try { cv.setPointerCapture(e.pointerId); } catch (q) { /* optional */ } }; cv.onpointermove = function (e) { if (down) { const p = at(e); scrub(p[0], p[1]); } }; cv.onpointerup = cv.onpointercancel = function () { down = false; };
      G.gameKey = function (e) { held[e.code] = true; if (e.code === 'KeyR') rinse(); if (e.code === 'KeyE') rack(); if (/^Arrow/.test(e.code)) e.preventDefault(); return true; }; G.gameKeyUp = function (e) { held[e.code] = false; }; const clr = function () { for (const k in held) held[k] = false; down = false; }; window.addEventListener('blur', clr);
      Object.assign(g, { scrub: scrub, rinse: rinse, rack: rack, left: left });
      const rr = function (a, b, w, h, r) { c.beginPath(); c.moveTo(a + r, b); c.arcTo(a + w, b, a + w, b + h, r); c.arcTo(a + w, b + h, a, b + h, r); c.arcTo(a, b + h, a, b, r); c.arcTo(a, b, a + w, b, r); c.closePath(); };
      const draw = function () {
        c.fillStyle = '#39464c'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(150,200,215,.16)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(W * (i + 0.5) / 7, H - 12 + Math.sin(ph + i) * 4, 48, 12, 0, 0, 7); c.fill(); }
        c.save(); c.translate((1 - Math.min(1, g.slide)) * -W, 0);
        if (g.stage !== 'wait') {
          rr(28, 20, W - 56, H - 40, 20); c.fillStyle = '#b98f63'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#d3ac80'; c.stroke(); [[46, 38, 176, 108], [238, 38, 194, 108], [46, 160, 118, 84], [180, 160, 118, 84], [314, 160, 118, 84]].forEach(function (q) { rr(q[0], q[1], q[2], q[3], 12); c.fillStyle = '#a57c52'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#8b6540'; c.stroke(); });
          g.spots.forEach(function (s) { if (s.hp <= 0) return; c.globalAlpha = 0.25 + 0.7 * s.hp / s.max; c.fillStyle = s.c; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283, r = s.r * (0.82 + 0.2 * Math.sin(a * 3 + s.s) + 0.1 * Math.sin(a * 5 + s.s * 2)); c[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.8); } c.fill(); }); c.globalAlpha = 1;
          if (g.suds > 0) for (let i = 0; i < g.suds * 60; i++) { const a = i * 2.4, r = 14 + i * 3.1; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.55, 5 + i % 6, 0, 7); c.fill(); }
          if (g.stage === 'rinse') { c.fillStyle = 'rgba(160,215,235,.5)'; c.fillRect(W * (1 - g.rt / 0.55) - 50, 0, 100, H); }
          if (g.stage === 'rinsed') { c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(120, 24); c.lineTo(190, 24); c.lineTo(100, H - 24); c.lineTo(30, H - 24); c.fill(); }
        }
        c.restore();
        if (g.stage === 'scrub') { rr(g.sx - 28, g.sy - 18, 56, 36, 8); c.fillStyle = '#e8c33f'; c.fill(); c.fillStyle = '#4c8a4a'; c.fillRect(g.sx - 28, g.sy + 8, 56, 9); }
      };
      fresh(); g.slide = 1; hd.note(learn ? 'Practice: the clock is stopped' : 'Drag to scrub'); if (learn) g.line = 4;
      const teach = learn && coach(g, [
        { t: function () { return left() < 0.5 ? 'Keep going. Dark spots are burnt on and take more scrubbing.' : 'Drag the sponge back and forth over every spot of food.'; }, at: cv, ok: function () { return g.clean > 0 || g.stage !== 'scrub' || left() <= 0.06; } },
        { t: 'No food left, but it\'s covered in suds. Rinse it.', at: b1, ok: function () { return g.clean > 0 || g.stage !== 'scrub'; } },
        { t: 'Clean and shining. Rack it. A dirty tray gets sent back and costs you.', at: b2, ok: function () { return g.clean > 0; } },
        { t: 'These are the trays waiting for you. A new one comes every few seconds. If all nine spaces fill up, the shift is over.', at: belt },
      ]);
      await loop(function (dt) {
        ph += dt; if (!learn) { g.clock -= dt; inT -= dt; } if (inT <= 0) { g.line++; inT = Math.max(3.6, 5.6 - g.clean * 0.08); } if (g.stage === 'wait' && g.line > 0) fresh();
        g.slide = Math.min(1, g.slide + dt * 4); if (g.stage === 'rinse') { g.rt -= dt; g.suds = Math.max(0, g.suds - dt * 2.4); if (g.rt <= 0) { g.stage = 'rinsed'; g.suds = 0; } }
        const kx = (held.ArrowRight || held.KeyD ? 1 : 0) - (held.ArrowLeft || held.KeyA ? 1 : 0), ky = (held.ArrowDown || held.KeyS ? 1 : 0) - (held.ArrowUp || held.KeyW ? 1 : 0); if (kx || ky) scrub(g.sx + kx * dt * 420, g.sy + ky * dt * 420);
        b1.disabled = g.stage !== 'scrub' || left() > 0.5; b2.disabled = g.stage !== 'rinsed'; b1.classList.toggle('want', g.stage === 'scrub' && left() <= 0.06); b2.classList.toggle('want', g.stage === 'rinsed');
        const n = Math.min(MAX, g.line); if (belt.childElementCount !== MAX) { belt.textContent = ''; for (let i = 0; i < MAX; i++) belt.appendChild(el('i')); belt.appendChild(el('span')); } for (let i = 0; i < MAX; i++) belt.children[i].className = i < n ? (n >= 7 ? 'on hot' : 'on') : ''; belt.lastChild.textContent = g.clean + ' clean';
        draw(); hd.clock(g.clock); if (learn) return teach(dt); if (g.line >= MAX) over = true; return over || g.clock <= 0;
      });
      window.removeEventListener('blur', clr);
      return { score: clamp(g.clean / target - g.back * 0.03, 0, 1), early: over && g.clean < 5, lines: [g.clean + ' trays clean' + (g.back ? ', ' + g.back + ' sent back' : ''), over ? `Trays stack past the window and onto the floor. The line stops. Everybody looks at you.` : `Your hands look ten years older than the rest of you.`] };
    }

    // ----------------------------------------------------------- laundry
    const CLOTH = {
      white: { n: 'State whites', bin: 0, c: '#eceae2', k: '#c9c5b8' }, sheet: { n: 'Bed sheet', bin: 0, c: '#f4f2ea', k: '#cfcabb' }, color: { n: 'Orange jumpsuit', bin: 1, c: '#d9762e', k: '#a4531b' }, green: { n: 'Kitchen greens', bin: 1, c: '#5d8a5b', k: '#3f633e' }, officer: { n: 'Officer shirt', bin: 2, c: '#7e8a94', k: '#56616a' }, trouser: { n: 'Officer trousers', bin: 2, c: '#4a545e', k: '#2f373e' },
    };
    const cloth = function (k) { const q = CLOTH[k], b = k === 'sheet' ? '<rect x="18" y="16" width="64" height="70" rx="3"/><path d="M18 34h64M18 52h64M18 70h64" class="ln"/>' : k === 'trouser' ? '<path d="M30 12h40l6 76H56l-6-50-6 50H24z"/><path d="M50 14v24M30 20h40" class="ln"/>' : k === 'color' ? '<path d="M34 10h32l18 14-8 16-8-5v53H54l-4-24-4 24H32V35l-8 5-8-16z"/><path d="M50 10v54" class="ln"/>' : '<path d="M36 14q14 10 28 0l22 14-9 18-9-5v45H32V41l-9 5-9-18z"/>' + (k === 'officer' ? '<path d="M50 20v66" class="ln"/><rect x="56" y="38" width="12" height="13" class="ln"/><path d="M36 34l4 5 6 1-4 4 1 6-7-3-6 3 1-6-4-4 6-1z" fill="#e0b64a" stroke="none"/>' : ''); return '<svg viewBox="0 0 100 100" aria-hidden="true" fill="' + q.c + '" stroke="' + q.k + '" stroke-width="2.5" stroke-linejoin="round">' + b + '</svg>'; };
    const WASH = [{ n: 'Whites', t: 2, a: 1, tag: 'Tag: HOT, bleach safe' }, { n: 'Colors', t: 0, a: 0, tag: 'Tag: COLD, no bleach' }, { n: 'Officers', t: 1, a: 2, tag: 'Tag: WARM, starch the collar' }], ARW = ['←', '→', '↑', '↓'];
    async function laundry(learn) {
      const lv = rec('laundry').lv, body = screen('LAUNDRY', 'wash'), hd = head(body, 'Shift ends in'), area = el('div', 'l-area'); body.appendChild(area);
      const g = J.game = { id: 'laundry', clock: 95, stage: 'sort', right: 0, wrong: 0, wash: 0, folds: 0, foldOk: 0, press: 0, mix: [0, 0, 0] }, N = learn ? 3 : 14, F = learn ? 1 : 5, LOADS = learn ? 1 : 3; let piece = null, tick = null;
      const nextStage = {};
      const sort = function () {
        g.i = 0; const show = function () { if (g.i >= N) return wash(); g.k = piece = learn ? ['white', 'color', 'officer'][g.i] : pick(Object.keys(CLOTH)); area.textContent = ''; const p = el('div', 'piece'); p.innerHTML = cloth(g.k); p.appendChild(el('span', '', CLOTH[g.k].n)); const r = el('div', 'bins sortc'); WASH.forEach(function (w, i) { const b = btn('bin', w.n, function () { g.bin(i); }); b.append(el('kbd', '', i + 1)); r.appendChild(b); }); area.append(el('p', 'g-line', 'Sort the cart: ' + (g.i + 1) + ' of ' + N), p, r); };
        g.bin = function (i) { if (g.stage !== 'sort') return; const ok = CLOTH[g.k].bin === i; if (ok) { g.right++; G.sfx.blip(); } else { g.wrong++; g.mix[i]++; hd.note('Wrong cart', 'bad'); G.sfx.bad(); } g.i++; show(); }; show();
      };
      const wash = function () {
        g.stage = 'wash'; g.l = 0; const show = function () {
          if (g.l >= LOADS) return fold(); const w = WASH[g.l]; g.t = g.a = -1; area.textContent = ''; area.append(el('p', 'g-line', 'Load ' + (g.l + 1) + ' of ' + LOADS + ': ' + w.n), el('p', 'tag', w.tag));
          const drum = el('div', 'drum'); drum.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="4" y="4" width="112" height="112" rx="8" fill="#a9b2b6"/><circle cx="60" cy="64" r="44" fill="#6b757a"/><circle cx="60" cy="64" r="36" fill="#26343b"/><g class="spin"><path d="M36 58q12-20 26-6t26 4q-4 30-28 30T36 58z" fill="' + ['#eceae2', '#d9762e', '#7e8a94'][g.l] + '"/><circle cx="48" cy="76" r="5" fill="#ffffff55"/><circle cx="74" cy="82" r="7" fill="#ffffff44"/></g><circle cx="16" cy="14" r="4" fill="#c8372d"/></svg>'; area.appendChild(drum);
          const row = function (names, key, off) { const r = el('div', 'bins'); names.forEach(function (n, i) { const b = btn('bin', n, function () { g[key] = i; Array.prototype.forEach.call(r.children, function (q, j) { q.classList.toggle('on', j === i); }); go.disabled = g.t < 0 || g.a < 0; G.sfx.blip(); }); b.append(el('kbd', '', i + 1 + off)); r.appendChild(b); }); area.appendChild(r); return r; };
          const go = btn('btn', 'Start the wash', function () { g.run(); }); go.disabled = true; g.rows = [row(['Cold', 'Warm', 'Hot'], 't', 0), row(['Soap only', 'Bleach', 'Starch'], 'a', 3)]; area.appendChild(go); g.go = go;
        };
        g.run = function () { if (g.t < 0 || g.a < 0 || g.stage !== 'wash') return; const w = WASH[g.l], ok = (g.t === w.t ? 0.5 : 0) + (g.a === w.a ? 0.5 : 0); g.wash += ok; hd.note(ok === 1 ? (g.mix[g.l] ? 'Washed, with a wrong piece in it' : 'Clean load') : g.l === 0 && g.a !== 1 ? 'Still gray' : g.l === 1 ? 'The colors ran' : 'The captain will notice', ok === 1 ? 'good' : 'bad'); (ok === 1 ? G.sfx.good : G.sfx.bad)(); g.l++; show(); }; show();
      };
      const fold = function () {
        g.stage = 'fold'; g.f = 0; const show = function () {
          if (g.f >= F) { g.stage = 'end'; return; } g.stage = 'fold'; g.seq = []; for (let i = 0; i < 4 + (g.f > 2 ? 1 : 0); i++) g.seq.push(Math.random() * 4 | 0); g.p = 0; g.miss = 0; const k = pick(['white', 'officer', 'green']); area.textContent = ''; const p = el('div', 'piece fold'); p.innerHTML = cloth(k); g.svg = p.firstChild; const s = el('div', 'seq'); g.seq.forEach(function (d) { s.appendChild(el('span', '', ARW[d])); }); s.firstChild.className = 'cur'; g.sq = s;
          const r = el('div', 'bins four'); ARW.forEach(function (a, i) { const b = btn('bin', a, function () { g.dir(i); }); b.setAttribute('aria-label', ['Fold left', 'Fold right', 'Fold up', 'Fold down'][i]); r.appendChild(b); }); area.append(el('p', 'g-line', 'Fold and press: ' + (g.f + 1) + ' of ' + F), p, s, r);
        };
        g.dir = function (i) { if (g.stage !== 'fold') return; const ok = g.seq[g.p] === i; g.sq.children[g.p].className = ok ? 'ok' : 'no'; if (!ok) g.miss++; (ok ? G.sfx.blip : G.sfx.bad)(); g.p++; g.svg.style.transform = 'scale(' + (1 - g.p * 0.07) + ',' + (1 - g.p * 0.05) + ') rotate(' + (i < 2 ? (i ? 3 : -3) : 0) + 'deg)'; if (g.p >= g.seq.length) { g.foldOk += 1 - g.miss / g.seq.length; press(); } else g.sq.children[g.p].className = 'cur'; };
        const press = function () { g.stage = 'press'; g.steam = 0; g.hold = false; area.querySelector('.bins').remove(); const t = el('div', 'steam'); t.append(el('b'), el('i')); g.bar = t.lastChild; const b = btn('btn', 'Hold to press', null); b.onpointerdown = function (e) { if (e.preventDefault) e.preventDefault(); g.grab(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = function () { g.let(); }; b.append(el('kbd', '', 'Space')); area.append(t, b); hd.note('Let go in the yellow'); };
        g.grab = function () { if (g.stage === 'press') g.hold = true; }; g.let = function () { if (g.stage !== 'press' || !g.hold) return; g.hold = false; const q = g.steam, ok = q > 0.62 && q < 0.86; g.press += ok ? 1 : q >= 0.86 ? 0 : 0.4; hd.note(ok ? 'Sharp crease' : q >= 0.86 ? 'Scorched it' : 'Still wrinkled', ok ? 'good' : 'bad'); (ok ? G.sfx.good : G.sfx.bad)(); g.f++; show(); }; show();
      };
      G.gameKey = function (e) { const n = parseInt(e.key, 10), d = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 }[e.code]; if (g.stage === 'sort' && n >= 1 && n <= 3) g.bin(n - 1); else if (g.stage === 'wash' && n >= 1 && n <= 6) g.rows[n > 3 ? 1 : 0].children[(n - 1) % 3].click(); else if (g.stage === 'wash' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); g.run(); } else if (g.stage === 'fold' && d != null) { e.preventDefault(); g.dir(d); } else if (g.stage === 'press' && e.code === 'Space') { e.preventDefault(); g.grab(); } return true; };
      G.gameKeyUp = function (e) { if (g.stage === 'press' && e.code === 'Space') g.let(); };
      sort(); hd.note(learn ? 'Practice: the clock is stopped' : 'Read the piece, pick the cart');
      const past = function () { return Array.prototype.slice.call(arguments).indexOf(g.stage) >= 0; }, bins = function (i) { return area.querySelectorAll('.bin')[i]; };
      const teach = learn && coach(g, [
        { t: function () { return { white: 'State whites and bed sheets go in the white cart.', color: 'Orange jumpsuits and kitchen greens go in with the colors.', officer: 'Officer uniforms get a cart of their own.' }[g.k]; }, at: function () { return bins(CLOTH[g.k].bin); }, ok: function () { return g.stage !== 'sort'; } },
        { t: 'Every load has a tag, and the tag tells you how to wash it. This one says HOT.', at: function () { return bins(2); }, ok: function () { return past('fold', 'press', 'end') || g.t === 2; } },
        { t: 'It also says bleach safe, so give it bleach. Never bleach the colors.', at: function () { return bins(4); }, ok: function () { return past('fold', 'press', 'end') || g.a === 1; } },
        { t: 'Water and soap match the tag. Start the wash.', at: function () { return g.go; }, ok: function () { return past('fold', 'press', 'end'); } },
        { t: 'Fold it by following the arrows, left to right.', at: function () { return bins(g.seq[g.p]); }, ok: function () { return past('press', 'end'); } },
        { t: 'Hold the press button and let go while the marker is in the yellow. Too long and you scorch it.', at: function () { return area.querySelector('.btn'); }, ok: function () { return g.stage === 'end'; } },
      ]);
      await loop(function (dt) { if (!learn) g.clock -= dt; if (g.stage === 'press') { if (g.hold) { g.steam = Math.min(1, g.steam + dt * (0.62 - lv * 0.05)); if (g.steam >= 1) g.let(); } if (g.bar && g.stage === 'press') g.bar.style.left = g.steam * 100 + '%'; } hd.clock(g.clock); if (learn) return teach(dt); return g.stage === 'end' || g.clock <= 0; });
      const score = 0.35 * g.right / N + 0.25 * g.wash / 3 + 0.2 * g.foldOk / F + 0.2 * g.press / F;
      return { score: score, early: g.stage === 'sort' && g.right < 5, lines: [g.right + ' of ' + N + ' sorted right, ' + Math.round(g.press) + ' of ' + F + ' pressed sharp', g.mix[0] ? `One orange sock in the whites. Forty men are wearing pink, and they all know who did it.` : score > 0.8 ? `You could cut yourself on the creases.` : `It's clean. Mostly.`] };
    }

    // ----------------------------------------------------------- library
    const SHELF = {
      west: { n: 'Western', c: '#8a4a22', b: ['Dry Creek Justice', 'The Last Wagon', 'Six Miles to Abilene'], q: [`You got anything with horses in it? And a gunfight. My granddad read those.`, `Something with a sheriff who isn't any good at it.`] },
      law: { n: 'Law', c: '#1f3550', b: ['Texas Criminal Procedure', 'Filing Your Own Appeal', 'The Jailhouse Lawyer'], q: [`I've got a deadline on my appeal. What do you have on procedure?`, `My lawyer quit writing back. I need to do this motion myself.`] },
      myst: { n: 'Mystery', c: '#4b2a55', b: ['The Quiet Tenant', 'Murder at Low Tide', 'Nine Locked Doors'], q: [`Give me one where you don't know who did it till the end.`, `A detective story. I like to guess, and I'm always wrong.`] },
      sci: { n: 'Science fiction', c: '#1f6a6e', b: ['Signal from Europa', 'The Long Orbit', 'Machines of Autumn'], q: [`Anything on another planet. The farther the better.`, `Robots. Spaceships. Somewhere that isn't Texas.`] },
      rel: { n: 'Religion', c: '#d8cfb4', d: 1, b: ['Daily Psalms', 'Letters from Paul', 'The Quiet Hour'], q: [`Something for Sunday. I'm supposed to lead the prayer.`, `My mother wants me reading scripture. Help me not lie to her.`] },
      poe: { n: 'Poetry', c: '#a23a4e', b: ['Small Hours', 'Songs for the Yard', 'Rain, and Other Poems'], q: [`I'm writing to my wife and I need to steal some good lines.`, `Short ones. The kind that don't go all the way across the page.`] },
      hist: { n: 'History', c: '#5a6b2f', b: ['Rome in Ten Battles', 'The Dust Years', 'A Short History of Texas'], q: [`Something that really happened. Wars, kings, all that.`, `I want to know how Rome fell. I've got a theory about this place.`] },
      how: { n: 'How-to', c: '#c8892b', d: 1, b: ['Small Engine Repair', 'Drawing for Beginners', 'Pass Your GED'], q: [`I get out in the spring. I need to learn to fix something.`, `Teach me to do a thing with my hands. Not that. A trade.`] },
    };
    async function library(learn) {
      const body = screen('LIBRARY CART', 'lib'), hd = head(body, 'Back by'), g = J.game = { id: 'library', clock: 85, i: 0, n: learn ? 1 : 8, right: 0, dates: 0, stage: 'pick' }, due = S().day + 14, order = learn ? ['west'] : Object.keys(SHELF).sort(function () { return Math.random() - 0.5; });
      const slip = el('div', 'slipq'), who = el('b'), say = el('p'), shelf = el('div', 'shelf'), row = el('div', 'stampr'); slip.append(who, say); body.append(slip, shelf, row);
      const stop = function () {
        if (g.i >= g.n) { g.stage = 'end'; return; } g.stage = 'pick'; const k = g.want = order[g.i % order.length]; who.textContent = pick(['W', 'E']) + '-' + (1 + (Math.random() * 3 | 0)) + (1 + (Math.random() * 5 | 0)); say.textContent = '"' + pick(SHELF[k].q) + '"';
        g.books = Object.keys(SHELF).filter(function (q) { return q !== k; }).sort(function () { return Math.random() - 0.5; }).slice(0, 5).concat(k).sort(function () { return Math.random() - 0.5; }); shelf.textContent = ''; row.textContent = ''; row.appendChild(el('p', 'stampl', 'Stop ' + (g.i + 1) + ' of ' + g.n + '. Today is day ' + S().day + '.'));
        g.books.forEach(function (q, i) { const f = SHELF[q], b = btn('spine', null, function () { g.pick(i); }); b.style.background = f.c; b.style.color = f.d ? '#1f2328' : '#fbf3df'; b.append(el('span', '', pick(f.b)), el('small', '', f.n.split(' ')[0])); b.setAttribute('aria-label', f.n); shelf.appendChild(b); });
      };
      g.pick = function (i) {
        if (g.stage !== 'pick' || !g.books[i]) return; const ok = g.books[i] === g.want; Array.prototype.forEach.call(shelf.children, function (b, j) { b.disabled = true; b.classList.toggle('pick', j === i); }); if (ok) g.right++; hd.note(ok ? 'He smiles at the cover' : 'He takes it, but it isn\'t what he asked for', ok ? 'good' : 'bad'); (ok ? G.sfx.good : G.sfx.bad)();
        g.stage = 'stamp'; g.opts = [due, due - 7, due + 14].sort(function () { return Math.random() - 0.5; }); row.textContent = ''; g.opts.forEach(function (d, j) { row.appendChild(btn('stamp', 'DUE DAY ' + d, function () { g.stamp(j); })); });
      };
      g.stamp = function (j) { if (g.stage !== 'stamp' || g.opts[j] == null) return; const ok = g.opts[j] === due; if (ok) g.dates++; hd.note(ok ? 'Stamped' : 'Wrong date. Books are out for 14 days.', ok ? 'good' : 'bad'); (ok ? G.sfx.step : G.sfx.bad)(); g.i++; stop(); }; g.due = due;
      G.gameKey = function (e) { const n = parseInt(e.key, 10); if (g.stage === 'pick' && n >= 1 && n <= 6) g.pick(n - 1); else if (g.stage === 'stamp' && n >= 1 && n <= 3) g.stamp(n - 1); return true; };
      stop(); hd.note(learn ? 'Practice: the clock is stopped' : 'What does he want to read?');
      const teach = learn && coach(g, [
        { t: 'Every cell has a slip. Read what he\'s asking for: horses and a sheriff means a Western.', at: slip },
        { t: 'The label on each spine says what kind of book it is. Hand him the Western.', at: function () { return shelf.children[g.books.indexOf('west')]; }, ok: function () { return g.stage !== 'pick'; } },
        { t: 'Now stamp it. Books go out for 14 days. Today is day ' + S().day + ', so it\'s due day ' + due + '.', at: function () { return row.children[g.opts.indexOf(due)]; }, ok: function () { return g.stage === 'end'; } },
      ]);
      await loop(function (dt) { if (!learn) g.clock -= dt; hd.clock(g.clock); if (learn) return teach(dt); return g.stage === 'end' || g.clock <= 0; });
      const sc = (g.right * 0.75 + g.dates * 0.25) / g.n; if (!learn) S().bond.nathan = Math.min(100, S().bond.nathan + 1);
      return { score: sc, early: g.i < 1, lines: [g.right + ' of ' + g.n + ' men got the right book', sc > 0.85 ? `Men who never speak to you on the yard ask, quietly, if you've got anything good.` : sc > 0.5 ? `Nobody throws one back at you.` : `Somebody on two row is reading Small Engine Repair out loud, angrily.`] };
    }

    const HOW = {
      library: ['Read each man\'s slip and work out what kind of book he wants.', 'Pick it off the cart. The label on the spine tells you the kind.', 'Stamp the right date: 14 days from today.'],
      cook: ['Tap an item on a ticket to start it. Some need chopping first.', 'Pots stick if you don\'t stir. The griddle needs one flip.', 'Season to the card, take it off in the green, then send the line out.'],
      dishes: ['Drag the sponge to scrub every spot. Dark spots take longer.', 'Rinse the suds off, then rack the tray.', 'If the line backs up to nine trays, the shift is over.'],
      laundry: ['Sort the cart: whites, colors, officers.', 'Read each tag and set the water and the soap.', 'Fold in order, then press and let go in the yellow.'],
    };
    const PLAY = { cook: cook, dishes: dishes, laundry: laundry, library: library };
    async function settle(id, r) {
      const w = rec(id), s = clamp(r.score, 0, 1), pay = r.early ? 1 : J.pay(id, s), was = w.lv; w.n++; if (s >= 0.7) w.good++; if (w.lv < 2 && w.good >= NEED[w.lv]) w.lv++;
      const body = screen('CLOCK OUT', 'slip'), stars = Math.round(s * 5); body.append(el('p', 'stars', '★'.repeat(stars) + '☆'.repeat(5 - stars))); body.lastChild.setAttribute('aria-label', stars + ' out of 5'); r.lines.forEach(function (t) { body.appendChild(el('p', 'g-line', t)); }); if (r.early) body.appendChild(el('p', 'g-line', 'The boss sends you home early.'));
      const t = el('div', 'slipt'); const row = function (a, b, c) { const q = el('div', c || ''); q.append(el('span', '', a), el('b', '', b)); t.appendChild(q); };
      if (r.early) row('Sent home', '$1'); else { row('Shift', '$3'); row('Quality', '$' + Math.round(5 * s)); if (was) row(TITLES[was], '$' + was); if (mine(id)) row('Your assigned job', '$2'); } row('Paid', '$' + pay, 'tot'); body.appendChild(t);
      if (w.lv > was) body.appendChild(el('p', 'g-line raise', 'Raise: you are a ' + TITLES[w.lv].toLowerCase() + ' now. $1 more a shift.')); else if (w.lv < 2) body.appendChild(el('p', 'g-line dim', NEED[w.lv] - w.good + ' more good shift' + (NEED[w.lv] - w.good === 1 ? '' : 's') + ' to a raise.'));
      S().done.shift = true; x.cash(pay); if (s >= 0.7 && !r.early) x.adj('mind', 2); if (r.early) x.adj('rep', -1); if (id === 'library') x.adj('mind', 2); if (id === 'cook' || id === 'dishes') { if (!S().done.ate) { S().done.ate = true; x.adj('health', 2); } }
      await ask([{ id: 1, t: 'Clock out' }]); close(); x.objectives(); x.hud();
    }
    J.open = async function (id) {
      if (!J.can()) return;
      const w = rec(id); let c;
      do {
        const body = screen(NAME[id], 'slip'), card = el('div', 'jobcard'), ol = el('ol', 'how'); body.appendChild(card);
        card.appendChild(el('p', 'g-line', J.title(id) + '. Pays $' + J.pay(id, 0) + ' to $' + J.pay(id, 1) + (mine(id) ? ', with $2 extra because this is your assigned job.' : '.'))); HOW[id].forEach(function (h) { ol.appendChild(el('li', '', h)); }); card.appendChild(ol); if (w.n) card.appendChild(el('p', 'g-line dim', w.n + ' shift' + (w.n === 1 ? '' : 's') + ' worked.')); if (w.quit === false) card.appendChild(el('p', 'g-line', 'You\'ve got it. Ready when you are.'));
        const go = { id: 'y', t: 'Start the shift' }, ln = { id: 'l', t: w.taught ? 'Practice again (no clock)' : 'Show me how first (free, no clock)' };
        c = await ask((w.taught || w.n ? [go, ln] : [ln, go]).concat([{ id: 'n', t: 'Not today' }])); if (c === 'l') { await PLAY[id](true); w.taught = true; w.quit = J.game && J.game.passed ? false : undefined; J.game = null; G.gameKey = G.gameKeyUp = null; }
      } while (c === 'l');
      delete w.quit; close(); if (c !== 'y') return;
      await x.spend(async function () { const r = await PLAY[id](); J.game = null; G.gameKey = G.gameKeyUp = null; await settle(id, r); });
    };
    return J;
  };
})();

/* LIFE SENTENCE — tattoos: getting one, learning to give them, and the work itself. Finished ink stays on your skin. */
(function () {
  'use strict';
  const G = window.G, $ = function (id) { return document.getElementById(id); }, rnd = function (a, b) { return a + Math.random() * (b - a); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const el = function (t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const arc = function (cx, cy, r, a, b, n) { const p = []; for (let i = 0; i <= (n || 24); i++) { const t = a + (b - a) * i / (n || 24); p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return p; }, TAU = Math.PI * 2;
  const curve = function (p, n) { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < (n || 7); k++) { const t = k / (n || 7), f = function (j) { return 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); }; o.push([f(0), f(1)]); } } o.push(p[p.length - 1]); return o; };
  // every design is a list of strokes in a 0..1 square
  const D = G.INK = {
    star: { n: 'Lone star', hard: 1, s: function () { const p = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 0.18 : 0.44; p.push([0.5 + Math.cos(a) * r, 0.52 + Math.sin(a) * r]); } return [p]; } },
    cross: { n: 'Cross', hard: 1, s: function () { return [[[0.42, 0.06], [0.58, 0.06], [0.58, 0.28], [0.82, 0.28], [0.82, 0.44], [0.58, 0.44], [0.58, 0.94], [0.42, 0.94], [0.42, 0.44], [0.18, 0.44], [0.18, 0.28], [0.42, 0.28], [0.42, 0.06]]]; } },
    clock: { n: 'Clock with no hands', hard: 2, s: function () { const o = [arc(0.5, 0.5, 0.44, 0, TAU, 40), arc(0.5, 0.5, 0.36, 0, TAU, 36)]; for (let i = 0; i < 12; i += 1) { const a = i / 12 * TAU, r = i % 3 ? 0.3 : 0.25; o.push([[0.5 + Math.cos(a) * 0.34, 0.5 + Math.sin(a) * 0.34], [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r]]); } return o; } },
    web: { n: 'Spider web', hard: 3, s: function () { const o = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; o.push([[0.5, 0.5], [0.5 + Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46]]); } [0.14, 0.27, 0.41].forEach(function (r) { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, b = a + TAU / 16; p.push([0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r]); if (i < 8) p.push([0.5 + Math.cos(b) * r * 0.82, 0.5 + Math.sin(b) * r * 0.82]); } o.push(curve(p, 3)); }); return o; } },
    swallow: { n: 'Swallow', hard: 2, s: function () { return [curve([[0.06, 0.36], [0.2, 0.3], [0.34, 0.38], [0.42, 0.2], [0.62, 0.05], [0.56, 0.3], [0.62, 0.46], [0.94, 0.94], [0.62, 0.72], [0.56, 0.95], [0.46, 0.68], [0.3, 0.6], [0.22, 0.46], [0.06, 0.36]], 5), curve([[0.42, 0.44], [0.3, 0.72], [0.14, 0.9], [0.4, 0.78], [0.5, 0.6]], 5), arc(0.2, 0.37, 0.015, 0, TAU, 8)]; } },
    bars: { n: 'Cell window', hard: 1, s: function () { const o = [[[0.12, 0.14], [0.88, 0.14], [0.88, 0.86], [0.12, 0.86], [0.12, 0.14]]]; [0.31, 0.5, 0.69].forEach(function (x) { o.push([[x, 0.14], [x, 0.86]]); }); o.push(arc(0.62, 0.36, 0.12, 0, TAU, 20)); return o; } },
    rose: { n: 'Rose', hard: 3, s: function () { const p = []; for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU * 2.4, r = 0.03 + 0.2 * i / 44; p.push([0.5 + Math.cos(a) * r, 0.32 + Math.sin(a) * r * 0.9]); } return [p, arc(0.5, 0.33, 0.26, 0.5, 2.64, 14), curve([[0.5, 0.58], [0.48, 0.74], [0.54, 0.96]], 6), curve([[0.5, 0.76], [0.66, 0.62], [0.84, 0.66], [0.7, 0.8], [0.5, 0.78]], 5), curve([[0.5, 0.84], [0.34, 0.7], [0.16, 0.76], [0.3, 0.9], [0.51, 0.87]], 5)]; } },
    name: { n: 'Your last name', hard: 3, s: function (t) { return lettering(t); } },
  };
  // block capitals made of strokes, squeezed to fit
  const F = { A: '0,6 2,0 4,6|1,4 3,4', B: '0,0 0,6 3,6 4,5 4,4 3,3 0,3|0,0 3,0 4,1 4,2 3,3', C: '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5', D: '0,0 0,6 2,6 4,4 4,2 2,0 0,0', E: '4,0 0,0 0,6 4,6|0,3 3,3', F: '4,0 0,0 0,6|0,3 3,3', G: '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3 2,3', H: '0,0 0,6|4,0 4,6|0,3 4,3', I: '2,0 2,6', J: '4,0 4,5 3,6 1,6 0,5', K: '0,0 0,6|4,0 0,3 4,6', L: '0,0 0,6 4,6', M: '0,6 0,0 2,3 4,0 4,6', N: '0,6 0,0 4,6 4,0', O: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0', P: '0,6 0,0 3,0 4,1 4,2 3,3 0,3', Q: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0|3,4 4,6', R: '0,6 0,0 3,0 4,1 4,2 3,3 0,3|2,3 4,6', S: '4,1 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5', T: '0,0 4,0|2,0 2,6', U: '0,0 0,5 1,6 3,6 4,5 4,0', V: '0,0 2,6 4,0', W: '0,0 1,6 2,3 3,6 4,0', X: '0,0 4,6|4,0 0,6', Y: '0,0 2,3 4,0|2,3 2,6', Z: '0,0 4,0 0,6 4,6' };
  function lettering(t) { const w = String(t || 'LIFE').normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 9) || 'LIFE', o = [], u = 0.94 / (w.length * 5.4 - 1.4), h = Math.min(0.09, u * 1.5); w.split('').forEach(function (c, i) { F[c].split('|').forEach(function (s) { o.push(s.split(' ').map(function (q) { const v = q.split(','); return [0.03 + (i * 5.4 + +v[0]) * u, 0.5 + (+v[1] - 3) * h]; })); }); }); return o; }
  const strokes = G.inkStrokes = function (k, t) { return D[k].s(t); };
  const SLOTS = [['armR', 'Right forearm'], ['armL', 'Left forearm'], ['handR', 'Right hand'], ['handL', 'Left hand'], ['neck', 'Side of the neck'], ['chest', 'Chest (under the shirt)']];

  G.Ink = function (x, A) {
    const S = x.S, I = {}, narr = x.narr, say = x.say, choose = x.choose, adj = x.adj;
    const st = I.state = function () { const s = S(); if (!s.ink) s.ink = { art: [], kit: false, skill: 0, done: 0 }; return s.ink; };
    I.wear = function () { G.setInk(st().art); };
    const art = function (k, t) { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-.03 -.03 1.06 1.06'); s.setAttribute('aria-hidden', 'true'); strokes(k, t).forEach(function (p) { const e = document.createElementNS(NS, 'polyline'); e.setAttribute('points', p.map(function (q) { return q[0].toFixed(3) + ',' + q[1].toFixed(3); }).join(' ')); s.appendChild(e); }); return s; };
    const sheet = function (title, cls) { x.closeDialog(); $('game').hidden = false; $('game').className = 'work ' + cls; $('g-title').textContent = title; $('g-body').textContent = $('g-btns').textContent = ''; return $('g-body'); }, shut = function () { $('game').hidden = true; G.gameKey = G.gameKeyUp = null; };
    // the flash on the wall: pick a design
    I.pickDesign = function (title) {
      return new Promise(function (res) { const b = sheet(title, 'flash'), g = el('div', 'flashes'); Object.keys(D).forEach(function (k) { const c = el('button', 'fl'); c.type = 'button'; c.append(art(k, S().me.last), el('span', '', D[k].n)); c.onclick = function () { G.sfx.blip(); shut(); res(k); }; g.appendChild(c); }); b.appendChild(g); const n = el('button', 'choice'); n.type = 'button'; n.append(el('span', 'k', '1'), el('span', '', 'None of these')); n.onclick = function () { shut(); res(null); }; $('g-btns').appendChild(n); G.gameKey = function (e) { if (e.key === '1' || e.code === 'Escape') n.click(); return true; }; });
    };

    // ------------------------------------------------------------ the needle
    // Trace the stencil. Resolves { q: 0..1, caught: bool }. o: risk (officers per minute), warn (seconds you get), practice
    I.trace = function (k, o) {
      return new Promise(function (done) {
        const W = 420, P = 30, body = sheet(o.title || 'TATTOO', 'trace'), hd = el('div', 'j-head'), nt = el('span', 'j-note'), ck = el('b', 'j-clock'), cv = el('canvas', 'skin'), bar = el('div', 'j-bar three'); nt.setAttribute('role', 'status'); cv.width = cv.height = W; cv.setAttribute('aria-label', 'Stencil. Drag along the lines, or move with the arrow keys and hold Space.'); hd.append(nt, ck); body.append(hd, cv, bar);
        const c = cv.getContext('2d'), ink = el('canvas'), ic = ink.getContext('2d'); ink.width = ink.height = W; ic.lineCap = ic.lineJoin = 'round'; ic.strokeStyle = '#1c2634';
        const lines = strokes(k, o.text).map(function (s) { return s.map(function (p) { return [P + p[0] * (W - 2 * P), P + p[1] * (W - 2 * P)]; }); }), pts = []; lines.forEach(function (s) { for (let i = 0; i < s.length - 1; i++) { const a = s[i], b = s[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let j = 0; j < n; j++) pts.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 0]); } pts.push([s[s.length - 1][0], s[s.length - 1][1], 0]); });
        let clock = 60 + D[k].hard * 8, good = 0, bad = 0, px = W / 2, py = W / 2, on = false, hid = false, cop = o.risk ? rnd(9, 20) : 1e9, near = 0, over = null; const held = {};
        const dist = function (a, b) { let m = 1e9; for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - a, pts[i][1] - b); if (d < m) m = d; if (d < 8) pts[i][2] = 1; } return m; };
        const covered = function () { let n = 0; pts.forEach(function (p) { n += p[2]; }); return n / pts.length; };
        const to = function (a, b, draw) { const L = Math.hypot(a - px, b - py), n = Math.max(1, Math.ceil(L / 4)); if (draw && !hid && !over) { for (let i = 1; i <= n; i++) { const d = dist(px + (a - px) * i / n, py + (b - py) * i / n), w = Math.min(4, L / n); if (d < 6) good += w; else bad += w * (d > 14 ? 1.8 : 1); } ic.lineWidth = 3.4 + Math.random(); ic.beginPath(); ic.moveTo(px, py); ic.lineTo(a, b); ic.stroke(); } px = clamp(a, 0, W); py = clamp(b, 0, W); };
        const quality = I.quality = function () { const cvr = covered(), cln = good + bad > 1 ? good / (good + bad) : 0; return clamp(Math.pow(cvr, 1.3) * Math.pow(cln, 1.3) * 1.05, 0, 1); };
        const hide = function () { hid = !hid; on = false; b1.firstChild.nodeValue = hid ? 'Back to work' : 'Hide it'; cv.classList.toggle('hid', hid); G.sfx.step(); }, fin = function () { if (covered() < 0.3) { nt.textContent = 'You have barely started'; nt.className = 'j-note bad'; return; } over = 'done'; };
        const b1 = el('button', 'tool', 'Hide it'), b2 = el('button', 'tool', 'Finished'); b1.type = b2.type = 'button'; b1.append(el('kbd', '', 'H')); b2.append(el('kbd', '', 'Enter')); b1.onclick = hide; b2.onclick = fin; bar.append(b1, b2);
        const at = function (e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * W]; };
        cv.onpointerdown = function (e) { const q = at(e); to(q[0], q[1], false); on = true; try { cv.setPointerCapture(e.pointerId); } catch (z) { /* optional */ } }; cv.onpointermove = function (e) { const q = at(e); to(q[0], q[1], on); }; cv.onpointerup = cv.onpointercancel = function () { on = false; };
        G.gameKey = function (e) { held[e.code] = true; if (e.code === 'KeyH') hide(); if (e.code === 'Enter') { e.preventDefault(); fin(); } if (/^Arrow|Space/.test(e.code)) e.preventDefault(); return true; }; G.gameKeyUp = function (e) { held[e.code] = false; }; const clr = function () { for (const q in held) held[q] = false; on = false; }; window.addEventListener('blur', clr);
        I.now = { pts: pts, lines: lines, to: to, hide: hide, finish: fin, get hid() { return hid; }, get near() { return near; } };
        const tick = function (dt0) {
          const dt = dt0 * (G.fast ? 6 : 1); clock -= dt; const vx = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), vy = (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0); if (vx || vy) to(px + vx * dt * 85, py + vy * dt * 85, held.Space);
          cop -= dt; if (cop <= 0 && !near) { near = o.warn + 2.6; nt.textContent = 'KEYS! Hide it!'; nt.className = 'j-note bad'; G.sfx.clang(); } if (near) { near -= dt; if (near <= 2.6 && near > 0 && !hid) { over = 'caught'; } if (near <= 0) { near = 0; cop = rnd(60 / o.risk * 0.6, 60 / o.risk * 1.4); nt.textContent = 'He is gone. Back to work.'; nt.className = 'j-note good'; } }
          c.fillStyle = o.practice ? '#e39a3c' : o.skin || '#c99672'; c.fillRect(0, 0, W, W); const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(0.25, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
          c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(92,70,150,.42)'; c.lineWidth = 7; lines.forEach(function (s) { c.beginPath(); s.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); }); c.drawImage(ink, 0, 0);
          c.fillStyle = on || held.Space ? '#f2c14e' : '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, 4.5, 0, 7); c.fill(); c.stroke();
          const v = Math.max(0, Math.ceil(clock)); ck.textContent = Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') + '  ' + Math.round(covered() * 100) + '%'; if (clock <= 0 && !over) over = 'done'; if (covered() > 0.985 && !over) { nt.textContent = 'Every line is in. Finish up.'; nt.className = 'j-note good'; }
          if (over) { G.updates.splice(G.updates.indexOf(tick), 1); window.removeEventListener('blur', clr); I.now = null; const q = quality(); shut(); done({ q: q, caught: over === 'caught' }); }
        };
        nt.textContent = o.risk ? 'Follow the purple lines. Hide it when you hear keys.' : 'Follow the purple lines.'; G.updates.push(tick);
      });
    };

    // -------------------------------------------------------- in the chair
    const hygiene = async function (who) { // a clean needle is worth a bar of soap
      const c = await choose([{ id: 's', t: 'Hand over a bar of soap first. Clean hands, clean needle.', if: S().inv.soap > 0 }, { id: 'n', t: 'Trust that it\'s clean' }]); if (c === 's') { x.item('soap', -1); return true; } return Math.random() > 0.13;
    };
    I.sit = async function (who, skill, price) {
      const free = SLOTS.filter(function (q) { return !st().art.some(function (a) { return a.slot === q[0]; }); }); if (!free.length) { await say(who, `I'm looking for skin and you're all out.`); return; }
      const k = await I.pickDesign('PICK ONE OFF THE WALL'); if (!k) return; const cost = price + D[k].hard * 2; await say(who, `${D[k].n}. ${cost} soups, or ten dollars on somebody's books. Where do you want it?`);
      const slot = await choose(free.map(function (q) { return { id: q[0], t: q[1] }; }).concat([{ id: 'no', t: 'Let me think about it' }])); if (slot === 'no') return;
      const pay = await choose([{ id: 'r', t: 'Pay ' + cost + ' soups', if: S().inv.ramen >= cost }, { id: 'c', t: 'Pay $10', if: S().money >= 10 }, { id: 'no', t: 'I don\'t have it' }]); if (pay === 'no') return;
      await x.spend(async function () {
        const clean = await hygiene(who); if (pay === 'r') x.item('ramen', -cost); else x.cash(-10);
        await narr(`He works with his back to the door and one ear on the tier. It feels like a cat scratch that doesn't stop.`);
        if (Math.random() < 0.12) { await narr(`"Keys." Everything vanishes under the mattress in one motion. You sit there bleeding a little and reading a magazine upside down until the boots go by.`); adj('mind', -1); }
        st().art.push({ slot: slot, k: k, t: S().me.last, q: skill }); I.wear(); await narr(slot === 'chest' ? `He wipes it down. Nobody will see it unless you let them.` : `He wipes it down, and there it is. It'll be there when you're seventy.`); adj('rep', 2); adj('mind', 2); if (slot === 'neck' || slot === 'handL' || slot === 'handR') adj('heat', 2);
        if (!clean) { await narr(`Three days of heat and swelling. The needle wasn't clean. The nurse doesn't ask what it is.`); adj('health', -9); }
      });
    };
    I.visit = async function (who, skill, price) { // Paint upstairs, Lefty on B-Block
      const s = st(); await say(who, s.art.length ? x.pick([`Let me see how that healed.`, `Back again. They always come back.`]) : `You want something, or are you just admiring?`);
      const c = await choose([{ id: 'get', t: `"I want some ink."` }, { id: 'learn', t: `"Teach me."`, if: !s.kit && s.art.length > 0 }, { id: 'practice', t: 'Practice on an orange', if: s.kit }, { id: 'no', t: `"Just looking."` }]);
      if (c === 'get') return I.sit(who, skill, price);
      if (c === 'practice') return x.spend(async function () { const r = await I.trace(x.pick(['star', 'cross', 'bars', 'swallow']), { title: 'PRACTICE', practice: true }); s.skill = Math.min(10, s.skill + 0.6 + r.q * 0.6); await say(who, r.q > 0.8 ? `That orange has a nicer tattoo than you do.` : r.q > 0.5 ? `Steady. You rush the corners.` : `If that was a man, he'd be hitting you.`); });
      if (c === 'learn') {
        await say(who, `Everybody wants to learn. Hardly anybody wants to practice. Thirty dollars gets you a kit and the first lesson. After that it's between you, the needle and the officer.`);
        const k = await choose([{ id: 'y', t: 'Pay $30 for the kit', if: S().money >= 30 }, { id: 'n', t: 'Not today' }]); if (k !== 'y') return;
        await x.spend(async function () { x.cash(-30); s.kit = true; const r = await I.trace('star', { title: 'FIRST LESSON', practice: true }); s.skill = 1 + r.q; await say(who, r.q > 0.7 ? `Alright. You've got hands. Keep it hidden, keep it clean, and somebody watching the tier.` : `It's a start. Oranges are cheap. Come back and practice.`); x.caption('You can take customers now: use the desk in your cell.', 6000); });
      }
    };
    // ----------------------------------------------------- your own customers
    I.work = async function () {
      const s = st(), who = x.pick(['Pope', 'Little Ray', 'Ocho', 'Wendell', 'Tex', 'Junebug', 'Cricket', 'Trey']), ks = Object.keys(D).filter(function (k) { return D[k].hard <= 1 + s.skill / 2.5; }), k = x.pick(ks), text = x.pick(['MAMA', 'ROSA', 'LIFE', 'TEXAS', 'JOY']), pay = 3 + D[k].hard * 3 + Math.floor(s.skill / 2);
      await narr(`${who} leans in the door and rolls up a sleeve. "${k === 'name' ? 'Just the word. ' + text : D[k].n}. ${pay} soups if it's straight."`);
      const c = await choose([{ id: 'w', t: 'Sit him down, with a man on the tier to watch (2 soups)', if: S().inv.ramen >= 2 }, { id: 'y', t: 'Sit him down. No lookout.' }, { id: 'n', t: 'Not today' }]); if (c === 'n') return;
      await x.spend(async function () {
        if (c === 'w') x.item('ramen', -2); const clean = S().inv.soap > 0; if (clean) x.item('soap', -1); s.done++; A.bump('ink');
        const r = await I.trace(k, { title: who.toUpperCase() + ': ' + D[k].n.toUpperCase(), text: text, risk: c === 'w' ? 2.2 : 3, warn: c === 'w' ? 4.2 : 2.3, skin: x.pick(['#c99672', '#8d5f43', '#e0b591', '#6d4631']) });
        if (r.caught) { s.kit = false; await say('Officer Webb', `Don't move. Either of you.`); await narr(`The kit goes in an evidence bag, and ${who} goes back to his cell with half a tattoo.`); A.custody.case('Tattooing', 2); A.ledger.trust(A.ledger.byName(who), -8); return; }
        s.skill = Math.min(10, s.skill + 0.4 + r.q * 0.5); const q = r.q;
        if (q >= 0.62) { const tip = q > 0.88 ? 3 : 0; x.item('ramen', pay + tip); x.toast('+' + (pay + tip) + ' soups', 'good'); await narr(q > 0.88 ? `He holds it up to the light and doesn't say anything for a while. Then he pays you extra.` : `He nods at it in the mirror. "That's straight."`); adj('rep', q > 0.88 ? 3 : 1); A.ledger.trust(A.ledger.byName(who), 6); }
        else if (q >= 0.38) { const h = Math.ceil(pay / 2); x.item('ramen', h); x.toast('+' + h + ' soups', ''); await narr(`"That's crooked." It is. He pays half, and he's going to tell people.`); adj('rep', -1); }
        else { await narr(`He looks at his arm. He looks at you. "What is that supposed to be?"`); const f = await choose([{ id: 'p', t: 'Pay him ' + pay + ' soups to forget it', if: S().inv.ramen >= pay }, { id: 'f', t: `"It's art." (fight)` }]); if (f === 'p') { x.item('ramen', -pay); adj('rep', -2); } else { const w = G.walkers.find(function (z) { return z.name === who; }); await A.fight(A.foeWalker(w)); } }
        if (!clean && Math.random() < 0.16) { await narr(`${who}'s arm swells up twice its size, and he tells the infirmary line exactly whose needle it was.`); adj('trust', -6); adj('heat', 4); }
      });
    };
    I.shakedown = async function () { const s = st(); if (!s.kit || Math.random() > 0.4) return; s.kit = false; await narr(`They find the kit. Of course they find the kit.`); A.custody.case('Tattoo contraband', 2); };
    return I;
  };
})();

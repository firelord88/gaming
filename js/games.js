/* LIFE SENTENCE — table games: dominoes (Fives), partner spades and chess. Each resolves 1 won, 0 draw, -1 lost. */
(function () {
  'use strict';
  const G = window.G, $ = function (id) { return document.getElementById(id); };
  const el = function (t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  const shuffle = function (a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  // ================================================================ chess engine
  // Board: 64 squares, a8 = 0, h1 = 63. Upper case is white. Moves are { f, t, p (promotion), c (castle), e (en passant) }.
  const Chess = G.Chess = function (fen) {
    const B = { sq: [], w: true, castle: '', ep: -1, half: 0, seen: {} }; const P = (fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1').split(' ');
    P[0].split('/').forEach(function (r) { r.split('').forEach(function (c) { if (+c) for (let i = 0; i < +c; i++) B.sq.push(''); else B.sq.push(c); }); });
    B.w = P[1] === 'w'; B.castle = P[2] === '-' ? '' : P[2]; B.ep = P[3] === '-' ? -1 : 'abcdefgh'.indexOf(P[3][0]) + (8 - +P[3][1]) * 8; B.half = +P[4] || 0;
    const white = function (c) { return c !== '' && c < 'a'; };
    const N = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], K = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    B.attacked = function (s, byW) {
      const x = s % 8, y = s >> 3, q = B.sq, at = function (a, b) { return a < 0 || b < 0 || a > 7 || b > 7 ? null : q[b * 8 + a]; }, me = function (c) { return byW ? c : c.toLowerCase(); };
      for (let i = 0; i < 8; i++) { if (at(x + N[i][0], y + N[i][1]) === me('N')) return true; if (at(x + K[i][0], y + K[i][1]) === me('K')) return true; }
      const d = byW ? 1 : -1; if (at(x - 1, y + d) === me('P') || at(x + 1, y + d) === me('P')) return true;
      for (let i = 0; i < 8; i++) for (let k = 1; k < 8; k++) { const c = at(x + K[i][0] * k, y + K[i][1] * k); if (c === null) break; if (c === '') continue; if (c === me('Q') || c === me(i < 4 ? 'R' : 'B')) return true; break; }
      return false;
    };
    B.king = function (w) { return B.sq.indexOf(w ? 'K' : 'k'); }; B.check = function () { return B.attacked(B.king(B.w), !B.w); };
    const pseudo = function (caps) {
      const m = [], q = B.sq, w = B.w; for (let s = 0; s < 64; s++) {
        const c = q[s]; if (c === '' || white(c) !== w) continue; const u = c.toUpperCase(), x = s % 8, y = s >> 3;
        if (u === 'P') {
          const d = w ? -1 : 1, y1 = y + d, last = y1 === 0 || y1 === 7, add = function (t, e) { if (last) 'QRBN'.split('').forEach(function (p) { m.push({ f: s, t: t, p: w ? p : p.toLowerCase() }); }); else m.push({ f: s, t: t, e: e }); };
          if (y1 < 0 || y1 > 7) continue; if (!caps || last) if (q[y1 * 8 + x] === '') { add(y1 * 8 + x); if (!caps && y === (w ? 6 : 1) && q[(y + 2 * d) * 8 + x] === '') m.push({ f: s, t: (y + 2 * d) * 8 + x, d: 1 }); }
          [-1, 1].forEach(function (o) { if (x + o < 0 || x + o > 7) return; const t = y1 * 8 + x + o; if (q[t] !== '' && white(q[t]) !== w) add(t); else if (t === B.ep) add(t, 1); }); continue;
        }
        const L = u === 'N' ? N : K, one = u === 'N' || u === 'K'; for (let i = 0; i < 8; i++) { if (u === 'R' && i > 3 || u === 'B' && i < 4) continue; for (let k = 1; k < 8; k++) { const a = x + L[i][0] * k, b = y + L[i][1] * k; if (a < 0 || b < 0 || a > 7 || b > 7) break; const t = b * 8 + a; if (q[t] === '') { if (!caps) m.push({ f: s, t: t }); } else { if (white(q[t]) !== w) m.push({ f: s, t: t }); break; } if (one) break; } }
        if (u === 'K' && !caps) { const r = w ? 56 : 0; if (s === r + 4 && !B.attacked(s, !w)) { if (B.castle.indexOf(w ? 'K' : 'k') >= 0 && !q[r + 5] && !q[r + 6] && !B.attacked(r + 5, !w)) m.push({ f: s, t: r + 6, c: 1 }); if (B.castle.indexOf(w ? 'Q' : 'q') >= 0 && !q[r + 3] && !q[r + 2] && !q[r + 1] && !B.attacked(r + 3, !w)) m.push({ f: s, t: r + 2, c: 1 }); } }
      } return m;
    };
    B.make = function (m) {
      const q = B.sq, u = { m: m, cap: q[m.t], castle: B.castle, ep: B.ep, half: B.half, pc: q[m.f] }; q[m.t] = m.p || u.pc; q[m.f] = ''; if (m.e) { u.epSq = m.t + (B.w ? 8 : -8); u.epP = q[u.epSq]; q[u.epSq] = ''; }
      if (m.c) { const r = m.t > m.f ? [m.f + 3, m.f + 1] : [m.f - 4, m.f - 1]; q[r[1]] = q[r[0]]; q[r[0]] = ''; u.r = r; } B.ep = m.d ? (m.f + m.t) / 2 : -1; B.half = u.cap || u.pc.toUpperCase() === 'P' ? 0 : B.half + 1;
      if (B.castle) { let k = B.castle; if (m.f === 60) k = k.replace(/[KQ]/g, ''); if (m.f === 4) k = k.replace(/[kq]/g, ''); [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(function (z) { if (m.f === z[0] || m.t === z[0]) k = k.replace(z[1], ''); }); B.castle = k; } B.w = !B.w; return u;
    };
    B.undo = function (u) { const q = B.sq, m = u.m; B.w = !B.w; q[m.f] = u.pc; q[m.t] = u.cap; if (m.e) q[u.epSq] = u.epP; if (u.r) { q[u.r[0]] = q[u.r[1]]; q[u.r[1]] = ''; } B.castle = u.castle; B.ep = u.ep; B.half = u.half; };
    B.moves = function (caps) { return pseudo(caps).filter(function (m) { const u = B.make(m), ok = !B.attacked(B.king(!B.w), B.w); B.undo(u); return ok; }); };
    B.perft = function (d) { const m = B.moves(); if (d === 1) return m.length; let n = 0; m.forEach(function (z) { const u = B.make(z); n += B.perft(d - 1); B.undo(u); }); return n; };
    B.key = function () { return B.sq.map(function (c) { return c || '.'; }).join('') + B.w + B.castle + B.ep; };
    B.play = function (m) { B.make(m); const k = B.key(); B.seen[k] = (B.seen[k] || 0) + 1; };
    B.over = function () { if (!B.moves().length) return B.check() ? 'mate' : 'stale'; if (B.half >= 100) return 'fifty'; if (B.seen[B.key()] >= 3) return 'three'; const r = B.sq.filter(function (c) { return c && c.toUpperCase() !== 'K'; }); return !r.length || r.length === 1 && 'NB'.indexOf(r[0].toUpperCase()) >= 0 ? 'bare' : null; };
    const V = { P: 100, N: 310, B: 325, R: 500, Q: 900, K: 0 };
    B.score = function () { let v = 0, men = 0; const q = B.sq; for (let s = 0; s < 64; s++) if (q[s]) men++; for (let s = 0; s < 64; s++) { const c = q[s]; if (!c) continue; const w = white(c), u = w ? c : c.toUpperCase(), x = s % 8, y = w ? s >> 3 : 7 - (s >> 3), mid = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); let p = V[u]; if (u === 'P') p += (6 - y) * (men < 14 ? 14 : 5) + (x > 1 && x < 6 ? (6 - y) * 4 : 0); else if (u === 'N' || u === 'B') p += mid * 11 - (y === 7 ? 14 : 0); else if (u === 'R') p += y === 1 ? 18 : 0; else if (u === 'Q') p += mid * 3; else p += men < 14 ? mid * 12 : y === 7 ? (x === 6 || x === 2 ? 28 : 0) : -30; v += w ? p : -p; } return B.w ? v : -v; };
    const order = function (l) { l.forEach(function (m) { const c = B.sq[m.t]; m.o = (c ? 10 * V[c.toUpperCase()] - V[B.sq[m.f].toUpperCase()] : 0) + (m.p ? 800 : 0); }); return l.sort(function (a, b) { return b.o - a.o; }); };
    let stopAt = 0; const search = function (d, a, b) {
      if (Date.now() > stopAt) throw stopAt; if (d <= 0) { const s = B.score(); if (s >= b) return b; if (s > a) a = s; if (d < -4) return a; const l = order(B.moves(true)); for (const m of l) { const u = B.make(m), v = -search(d - 1, -b, -a); B.undo(u); if (v >= b) return b; if (v > a) a = v; } return a; }
      const l = order(B.moves()); if (!l.length) return B.check() ? -90000 - d : 0; for (const m of l) { const u = B.make(m), v = -search(d - 1, -b, -a); B.undo(u); if (v >= b) return b; if (v > a) a = v; } return a;
    };
    // deeper = stronger; slop makes him miss things
    B.think = function (depth, slop, ms) {
      const l = shuffle(B.moves()); let best = l[0]; const save = JSON.stringify([B.sq, B.w, B.castle, B.ep, B.half]); stopAt = Date.now() + (ms || 900);
      try { for (let d = 1; d <= depth; d++) { let top = -1e9, b = null; l.forEach(function (m) { const u = B.make(m); let v = -search(d - 1, -1e9, -(top - slop)); if (B.seen[B.key()] >= 2) v = Math.min(v, 0); B.undo(u); v += Math.random() * slop; if (v > top) { top = v; b = m; } }); best = b; l.splice(l.indexOf(b), 1); l.unshift(b); } } catch (e) { if (e !== stopAt) throw e; const r = JSON.parse(save); B.sq = r[0]; B.w = r[1]; B.castle = r[2]; B.ep = r[3]; B.half = r[4]; }
      return best;
    };
    B.seen[B.key()] = 1; return B;
  };

  G.Tables = function (x, A) {
    const T = {}, wait = function (ms) { return x.sleep(ms); };
    const open = function (title, cls) { x.closeDialog(); $('game').hidden = false; $('game').className = 'work ' + cls; $('g-title').textContent = title; $('g-body').textContent = ''; $('g-btns').textContent = ''; return $('g-body'); };
    // Buttons under the table. Returns a function that removes them.
    const btns = function (list) { const box = $('g-btns'); box.textContent = ''; list.forEach(function (o, i) { const b = el('button', 'choice'); b.type = 'button'; b.append(el('span', 'k', i + 1), el('span', '', o.t)); b.onclick = function () { G.sfx.blip(); o.f(); }; box.appendChild(b); }); G.gameKey = function (e) { const n = parseInt(e.key, 10); if (n >= 1 && n <= list.length && box.children[n - 1]) box.children[n - 1].click(); return true; }; };
    const done = function () { G.gameKey = null; $('g-btns').textContent = ''; T.now = null; };
    const again = function (label) { return new Promise(function (r) { btns([{ t: label || 'Settle up', f: r }]); }).then(done); };

    // ================================================================ dominoes
    const PIPS = { 0: [], 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] };
    const bone = function (a, b, vert, back) { // svg markup, 24 x 48 (vertical) or 48 x 24
      const W = vert ? 24 : 48, H = vert ? 48 : 24; let s = '<rect x=".7" y=".7" width="' + (W - 1.4) + '" height="' + (H - 1.4) + '" rx="3.6" fill="' + (back ? '#2a3034' : '#f4eedb') + '" stroke="#141618" stroke-width="1"/>'; if (back) return s + '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="3" fill="#d2a63a"/>';
      s += vert ? '<path d="M4 24h16" stroke="#8d8672"/>' : '<path d="M24 4v16" stroke="#8d8672"/>'; [a, b].forEach(function (n, i) { PIPS[n].forEach(function (p) { const u = vert ? p : [p[1], 2 - p[0]]; s += '<circle cx="' + ((vert ? 0 : i * 24) + 6 + u[0] * 6) + '" cy="' + ((vert ? i * 24 : 0) + 6 + u[1] * 6) + '" r="2.05" fill="#191b1d"/>'; }); }); return s;
    };
    T.dominoes = async function (who, opt) {
      opt = opt || {}; const goal = 50, face = A.face(who), g = T.now = { name: 'dominoes', score: [0, 0], turn: 0 }; let lead = -1, over = null, note = '';
      const sum = function (h) { return h.reduce(function (s, t) { return s + t[0] + t[1]; }, 0); };
      const ends = function (c) { if (!c.length) return null; return [c[0][0], c[c.length - 1][1]]; };
      const count = function (c) { if (!c.length) return 0; if (c.length === 1) return c[0][0] + c[0][1]; const a = c[0], b = c[c.length - 1]; return (a[0] === a[1] ? 2 : 1) * a[0] + (b[0] === b[1] ? 2 : 1) * b[1]; };
      const put = function (c, t, side) { const n = c.slice(); if (!n.length) n.push(t.slice()); else if (side === 0) n.unshift(t[1] === n[0][0] ? t.slice() : [t[1], t[0]]); else { const e = n[n.length - 1][1]; n.push(t[0] === e ? t.slice() : [t[1], t[0]]); } return n; };
      const sides = function (c, t) { const e = ends(c); if (!e) return [1]; const s = []; if (t[0] === e[0] || t[1] === e[0]) s.push(0); if (t[0] === e[1] || t[1] === e[1]) s.push(1); return s; };
      const pts = function (c) { const n = count(c); return n && n % 5 === 0 ? n : 0; };
      const chainSvg = function (c, last) { // the line runs right, turns down, runs back left
        const W = 640; let cx = 12, cy = 40, dir = 1, out = '', maxY = 64; c.forEach(function (t, i) {
          const d = t[0] === t[1], w = d ? 24 : 48; if (dir > 0 ? cx + w > W - 12 : cx - w < 12) { const bx = dir > 0 ? cx - 24 : cx; out += '<g transform="translate(' + bx + ',' + (cy + 13) + ')"' + (i === last ? ' class="nw"' : '') + '>' + bone(t[0], t[1], true) + '</g>'; cy += 74; dir = -dir; cx = dir > 0 ? bx : bx + 24; maxY = cy + 26; return; }
          const X = dir > 0 ? cx : cx - w; out += '<g transform="translate(' + X + ',' + (cy - (d ? 24 : 12)) + ')"' + (i === last ? ' class="nw"' : '') + '>' + (d ? bone(t[0], t[1], true) : dir > 0 ? bone(t[0], t[1], false) : bone(t[1], t[0], false)) + '</g>'; cx += dir * (w + 1); maxY = Math.max(maxY, cy + 26); });
        return '<svg viewBox="0 0 ' + W + ' ' + Math.max(128, maxY + 8) + '" role="img" aria-label="' + (c.length ? 'Line of ' + c.length + ' tiles, open ends ' + ends(c).join(' and ') : 'Empty table') + '">' + out + '</svg>'; };
      const body = open('DOMINOES', 'dom');
      while (!over) {
        const yard = shuffle((function () { const a = []; for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) a.push([i, j]); return a; })()), hands = [yard.splice(0, 7), yard.splice(0, 7)]; let c = [], passes = 0, last = -1;
        if (lead < 0) { let best = -1; lead = 0; hands.forEach(function (h, p) { h.forEach(function (t) { const v = t[0] === t[1] ? 100 + t[0] : t[0] + t[1]; if (v > best) { best = v; lead = p; } }); }); } g.turn = lead; g.hands = hands; g.yard = yard;
        const draw = function (want, sel) {
          body.textContent = ''; const top = el('div', 'd-top'); [[who, 1], ['You', 0]].forEach(function (q) { const s = el('div', 'd-sc' + (g.turn === q[1] ? ' on' : '')); if (q[1]) s.appendChild(face); s.append(el('span', '', q[0]), el('b', '', g.score[q[1]])); top.appendChild(s); }); top.appendChild(el('span', 'd-goal', 'First to ' + goal));
          const his = el('div', 'd-his'); hands[1].forEach(function () { const s = el('span'); s.innerHTML = '<svg viewBox="0 0 24 48" aria-hidden="true">' + bone(0, 0, true, true) + '</svg>'; his.appendChild(s); }); his.setAttribute('aria-label', who + ' holds ' + hands[1].length); his.appendChild(el('em', '', yard.length + ' in the boneyard'));
          const line = el('div', 'd-line'); line.innerHTML = chainSvg(c, last); const m = el('p', 'j-note', note); m.setAttribute('role', 'status'); if (c.length) line.appendChild(el('span', 'd-count', 'Ends count ' + count(c)));
          const mine = el('div', 'd-me'); hands[0].forEach(function (t) { const s = sides(c, t), b = el('button', 'bone' + (want && s.length ? ' ok' : '') + (sel === t ? ' sel' : '')); b.type = 'button'; b.disabled = !want || !s.length; b.innerHTML = '<svg viewBox="0 0 24 48" aria-hidden="true">' + bone(t[0], t[1], true) + '</svg>'; b.setAttribute('aria-label', t[0] + ' ' + t[1]); b.onclick = function () { want(t, s); }; mine.appendChild(b); }); body.append(top, his, line, m, mine);
        };
        let end = null; while (!end && !over) {
          const p = g.turn, h = hands[p], can = h.filter(function (t) { return sides(c, t).length; });
          if (!can.length) {
            if (yard.length) { h.push(yard.pop()); note = p ? who + ' draws' : 'Nothing fits. You draw'; draw(); G.sfx.step(); await wait(p ? 420 : 520); continue; }
            note = p ? who + ' passes' : 'You pass'; draw(); await wait(700); if (++passes > 1) { end = 'block'; break; } g.turn = 1 - p; continue;
          }
          passes = 0; let mv;
          if (p) { draw(); await wait(750); let bs = -1e9; can.forEach(function (t) { sides(c, t).forEach(function (s) { const n = put(c, t, s), left = h.filter(function (q) { return q !== t; }), e = ends(n); let v = pts(n) * 4 + (t[0] + t[1]) * 0.35 + (t[0] === t[1] ? 1.5 : 0) + left.filter(function (q) { return q.indexOf(e[0]) >= 0 || q.indexOf(e[1]) >= 0; }).length * 0.8 + Math.random() * (opt.soft ? 14 : 8); if (left.length === 0) v += 50; if (v > bs) { bs = v; mv = [t, s]; } }); }); }
          else mv = await new Promise(function (res) {
            const give = function () { btns([{ t: 'Throw it in (you lose)', f: function () { res(null); } }]); }; note = note || 'Your turn';
            const want = function (t, s) { if (s.length === 1 || c.length && ends(c)[0] === ends(c)[1]) return res([t, s[s.length - 1]]); draw(want, t); btns([{ t: 'Play it on the ' + ends(c)[0] + ' (start of the line)', f: function () { res([t, 0]); } }, { t: 'Play it on the ' + ends(c)[1] + ' (end of the line)', f: function () { res([t, 1]); } }, { t: 'Pick another tile', f: function () { draw(want); give(); } }]); };
            g.play = function (t, s) { res([t, s]); }; g.can = can; g.sides = function (t) { return sides(c, t); }; draw(want); give();
          });
          g.play = null; $('g-btns').textContent = ''; if (!mv) { over = -1; break; }
          c = put(c, mv[0], mv[1]); last = mv[1] ? c.length - 1 : 0; h.splice(h.indexOf(mv[0]), 1); const got = pts(c); g.score[p] += got; G.sfx.hit(false); note = got ? (p ? who + ' scores ' : 'You score ') + got : ''; if (got && !p) G.sfx.good(); draw(); await wait(got ? 800 : 260);
          if (g.score[p] >= goal) over = p ? -1 : 1; else if (!h.length) end = 'out'; g.turn = 1 - p;
        }
        if (end) { const a = sum(hands[0]), b = sum(hands[1]), w = end === 'out' ? (hands[0].length ? 1 : 0) : a === b ? -1 : a < b ? 0 : 1, n = w < 0 ? 0 : Math.round((w ? (end === 'out' ? a : a - b) : end === 'out' ? b : b - a) / 5) * 5; if (w >= 0) { g.score[w] += n; lead = w; } note = (end === 'block' ? 'Locked. ' : w ? who + ' goes out. ' : 'Domino! ') + (w < 0 ? 'Nobody scores.' : (w ? who + ' takes ' : 'You take ') + n); draw(); if (g.score[0] >= goal || g.score[1] >= goal) over = g.score[0] > g.score[1] ? 1 : -1; else { await again('Shuffle and deal'); T.now = g; note = ''; } }
        if (over) { note = over > 0 ? 'You win, ' + g.score[0] + ' to ' + g.score[1] : who + ' wins, ' + g.score[1] + ' to ' + g.score[0]; g.turn = -1; draw(); await again(); }
      }
      done(); return over;
    };

    // ================================================================== spades
    const SUIT = ['spades', 'hearts', 'diamonds', 'clubs'];
    // the winner of a trick: highest spade, or highest card of the suit led
    const top = T.trickTop = function (tr) { let b = 0; tr.forEach(function (q, i) { const a = tr[b].c, c = q.c; if (c.s === a.s ? c.r > a.r : c.s === 0) b = i; }); return b; };
    T.legal = function (hand, tr, broke) { if (tr.length) { const f = hand.filter(function (c) { return c.s === tr[0].c.s; }); return f.length ? f : hand; } if (!broke) { const f = hand.filter(function (c) { return c.s !== 0; }); if (f.length) return f; } return hand; };
    T.bid = function (h) { let b = 0; const n = [0, 0, 0, 0]; h.forEach(function (c) { n[c.s]++; }); h.forEach(function (c) { if (c.s === 0) { if (c.r >= 12 || c.r === 11 && n[0] > 3) b += 0.95; } else if (c.r === 14) b += 0.9; else if (c.r === 13 && n[c.s] > 1) b += 0.65; else if (c.r === 12 && n[c.s] > 2) b += 0.25; }); b += Math.max(0, n[0] - 3) * 0.7; [1, 2, 3].forEach(function (s) { if (n[s] < 2 && n[0] > 2) b += 0.45; }); return Math.max(1, Math.min(8, Math.round(b))); };
    T.aiCard = function (p, hand, tr, broke) {
      const L = T.legal(hand, tr, broke), low = function (l) { return l.slice().sort(function (a, b) { return (a.s === 0) - (b.s === 0) || a.r - b.r; })[0]; }; if (L.length === 1) return L[0];
      if (!tr.length) { const a = L.filter(function (c) { return c.r === 14 && c.s; }); if (a.length) return a[0]; const k = L.filter(function (c) { return c.s; }); return low(k.length ? k : L); }
      const b = top(tr), mate = tr[b].p % 2 === p % 2, wins = L.filter(function (c) { return top(tr.concat([{ p: p, c: c }])) === tr.length; }).sort(function (a, c) { return (a.s === 0) - (c.s === 0) || a.r - c.r; });
      if (mate && (tr.length === 3 || tr[b].c.r >= 12 || tr[b].c.s === 0)) return low(L); if (!wins.length) return low(L); return tr.length === 3 ? wins[0] : wins[wins.length - 1].s === tr[0].c.s ? wins[wins.length - 1] : wins[0];
    };
    T.spades = async function (who, opt) {
      opt = opt || {}; const mate = pick(['Raymond', 'Pope', 'Doc', 'Wendell'].filter(function (n) { return n !== who; })), opp2 = pick(['Ocho', 'Tex', 'Smoke', 'Big Sal'].filter(function (n) { return n !== who; })), names = ['You', who, mate, opp2], g = T.now = { name: 'spades', score: [0, 0] }; let dealer = (Math.random() * 4) | 0, round = 0, quit = false, note = '';
      const body = open('SPADES', 'spd');
      while (round < 3 && Math.max(g.score[0], g.score[1]) < 150 && !quit) {
        round++; dealer = (dealer + 1) % 4; const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r < 15; r++) d.push({ s: s, r: r }); shuffle(d); const H = [0, 1, 2, 3].map(function (i) { return d.slice(i * 13, i * 13 + 13).sort(function (a, b) { return a.s - b.s || b.r - a.r; }); }), bids = [null, null, null, null], won = [0, 0, 0, 0]; let tr = [], broke = false, turn = (dealer + 1) % 4; g.hands = H;
        const draw = function (want, bidding) {
          body.textContent = ''; const sc = el('div', 'd-top'); [['You and ' + mate, 0], [who + ' and ' + opp2, 1]].forEach(function (q) { const e = el('div', 'd-sc'); e.append(el('span', '', q[0]), el('b', '', g.score[q[1]])); const b = bids[q[1]], b2 = bids[q[1] + 2]; if (b != null && b2 != null) e.appendChild(el('small', '', (won[q[1]] + won[q[1] + 2]) + ' of ' + (b + b2) + ' bid')); sc.appendChild(e); }); sc.appendChild(el('span', 'd-goal', 'Hand ' + round + ' of 3'));
          const tb = el('div', 'felt s-tab'); [2, 1, 3, 0].forEach(function (p) { const s = el('div', 's-seat p' + p + (turn === p ? ' on' : '')); s.append(el('b', '', names[p]), el('small', '', bids[p] == null ? '' : won[p] + ' / ' + bids[p])); const q = tr.find(function (z) { return z.p === p; }); if (q) { const c = A.art.card(q.c, { anim: q.n ? 'deal' : '' }); q.n = false; if (tr.length === 4 && tr[top(tr)].p === p) c.classList.add('win'); s.appendChild(c); } else s.appendChild(el('span', 'slot')); tb.appendChild(s); });
          const n = el('p', 'j-note', note); n.setAttribute('role', 'status'); const me = el('div', 's-hand'), L = want ? T.legal(H[0], tr, broke) : []; H[0].forEach(function (c) { const ok = L.indexOf(c) >= 0, e = A.art.card(c, { button: true }); e.disabled = !ok; if (want && !ok) e.classList.add('no'); e.onclick = function () { want(c); }; me.appendChild(e); }); body.append(sc, tb, n, me);
        };
        for (let k = 0; k < 4 && !quit; k++) { const p = (dealer + 1 + k) % 4; turn = p; if (p) { bids[p] = T.bid(H[p]); note = names[p] + ' bids ' + bids[p]; draw(); await wait(480); } else { note = 'How many tricks will you take?'; draw(); g.want = 'bid'; const b = await new Promise(function (res) { g.bid = res; const r = el('div', 's-bids'); for (let i = 1; i <= 9; i++) { const q = el('button', 'mk-o' + (i === T.bid(H[0]) ? ' on' : ''), i); q.type = 'button'; q.onclick = function () { G.sfx.blip(); res(i); }; r.appendChild(q); } body.insertBefore(r, body.lastChild); btns([{ t: 'Bid ' + T.bid(H[0]) + ' (what your cards say)', f: function () { res(T.bid(H[0])); } }, { t: 'Throw it in (you lose)', f: function () { res(-1); } }]); }); g.want = null; $('g-btns').textContent = ''; if (b < 0) quit = true; else bids[0] = b; } }
        turn = (dealer + 1) % 4; note = '';
        for (let t = 0; t < 13 && !quit; t++) {
          tr = []; for (let k = 0; k < 4; k++) {
            let c; if (turn) { draw(); await wait(430); c = T.aiCard(turn, H[turn], tr, broke); } else { note = tr.length ? 'Your card' : 'Your lead'; g.want = 'card'; c = await new Promise(function (res) { g.card = res; g.legal = T.legal(H[0], tr, broke); draw(res); btns([{ t: 'Throw it in (you lose)', f: function () { res(null); } }]); }); g.want = null; $('g-btns').textContent = ''; if (!c) { quit = true; break; } }
            H[turn].splice(H[turn].indexOf(c), 1); if (c.s === 0) broke = true; tr.push({ p: turn, c: c, n: true }); G.sfx.step(); note = ''; turn = (turn + 1) % 4;
          } if (quit) break; const w = tr[top(tr)].p; won[w]++; turn = w; note = (w ? names[w] + ' takes' : 'You take') + ' it'; draw(); await wait(780);
        }
        if (quit) break; tr = []; [0, 1].forEach(function (q) { const b = bids[q] + bids[q + 2], n = won[q] + won[q + 2]; g.score[q] += n >= b ? b * 10 + (n - b) : -b * 10; }); const mine = won[0] + won[2] >= bids[0] + bids[2]; note = mine ? 'You made your bid.' : 'Set. You came up short.'; (mine ? G.sfx.good : G.sfx.bad)(); draw(); if (round < 3 && Math.max(g.score[0], g.score[1]) < 150) await again('Deal the next hand'); T.now = g;
      }
      const r = quit ? -1 : Math.sign(g.score[0] - g.score[1]); if (!quit) { note = $('g-body').textContent = ''; const p = el('div', 'felt s-end'); p.append(el('b', '', r > 0 ? 'You and ' + mate + ' win' : r < 0 ? who + ' and ' + opp2 + ' win' : 'Dead even'), el('span', '', g.score[0] + ' to ' + g.score[1])); $('g-body').appendChild(p); await again(); } done(); return r;
    };

    // =================================================================== chess
    const LEVEL = { Raymond: [2, 45], 'Old Man Suggs': [3, 12], Rook: [3, 25], Nathan: [2, 30] };
    T.chess = async function (who, opt) {
      const B = Chess(), lv = LEVEL[who] || [2, 70], g = T.now = { name: 'chess', B: B }, face = A.face(who), glyph = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }, NM = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' }; let sel = -1, last = null, note = 'You are white. Your move', over = null; const body = open('CHESS', 'chs');
      const sqn = function (s) { return 'abcdefgh'[s % 8] + (8 - (s >> 3)); };
      const draw = function (want) {
        const mv = want ? B.moves() : [], to = sel >= 0 ? mv.filter(function (m) { return m.f === sel; }) : []; body.textContent = ''; const h = el('div', 'who'); h.append(face, el('span', 'nm', who)); const n = el('p', 'j-note', note); n.setAttribute('role', 'status'); const bd = el('div', 'c-bd'); const chk = B.check() ? B.king(B.w) : -1;
        const lost = el('span', 'c-lost'), full = 'QRRBBNNPPPPPPPP'; ['q', 'Q'].forEach(function (_, i) { const left = B.sq.filter(function (c) { return c && (i ? c < 'a' : c >= 'a'); }).map(function (c) { return c.toUpperCase(); }), out = []; full.split('').forEach(function (c) { const k = left.indexOf(c); if (k >= 0) left.splice(k, 1); else out.push(c); }); const s = el('span', i ? 'w' : 'b', out.map(function (c) { return glyph[c] + '\ufe0e'; }).join('')); lost.appendChild(s); }); h.appendChild(lost);
        for (let s = 0; s < 64; s++) { const c = B.sq[s], b = el('button', 'c-sq' + ((s % 8 + (s >> 3)) % 2 ? ' dk' : '') + (s === sel ? ' sel' : '') + (last && (last.f === s || last.t === s) ? ' last' : '') + (to.some(function (m) { return m.t === s; }) ? c ? ' hit' : ' to' : '') + (s === chk ? ' chk' : '')); b.type = 'button'; b.setAttribute('aria-label', sqn(s) + (c ? ', ' + (c < 'a' ? 'white ' : 'black ') + NM[c.toUpperCase()] : '')); if (c) b.appendChild(el('span', c < 'a' ? 'w' : 'b', glyph[c.toUpperCase()] + '\ufe0e')); b.onclick = function () { if (!want) return; const m = to.find(function (q) { return q.t === s; }); if (m) return want(m); sel = c && c < 'a' && s !== sel ? s : -1; draw(want); }; bd.appendChild(b); }
        body.append(h, bd, n);
      };
      while (over == null) {
        const e = B.over(); if (e) { over = e === 'mate' ? (B.w ? -1 : 1) : 0; note = e === 'mate' ? (B.w ? 'Checkmate. ' + who + ' turns your king over.' : 'Checkmate. You win.') : { stale: 'Stalemate. A draw.', fifty: 'Fifty moves without a capture. A draw.', three: 'The same position three times. A draw.', bare: 'Nobody can win this. A draw.' }[e]; break; }
        if (B.w) { sel = -1; const m = await new Promise(function (res) { draw(res); g.move = res; btns([{ t: 'Offer a draw', f: function () { const s = B.score(); if (s > 60) res('draw'); else { note = who + ' shakes his head. "Play."'; draw(res); } } }, { t: 'Tip your king over (resign)', f: function () { res(null); } }]); }); g.move = null; $('g-btns').textContent = ''; if (m === 'draw') { over = 0; note = who + ' shrugs and shakes your hand. A draw.'; break; } if (!m) { over = -1; note = 'You tip your king over.'; break; } B.play(m); last = m; sel = -1; note = who + ' is thinking…'; G.sfx.step(); draw(); }
        else { await wait(450); const m = B.think(G.fast ? 1 : lv[0], lv[1], 1200); B.play(m); last = m; G.sfx.step(); note = B.check() && B.moves().length ? 'Check. Your move' : 'Your move'; }
      }
      sel = -1; draw(); (over > 0 ? G.sfx.good : over < 0 ? G.sfx.bad : G.sfx.blip)(); await again(); done(); return over;
    };
    return T;
  };
})();

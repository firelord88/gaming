/* LIFE SENTENCE — Nickels, the man who turns soups into cash and cash into soups, at the commissary's own
   price, both ways, any day of the week. He sets up in whichever house you live in. */
(function () {
  'use strict';
  const G = window.G;
  G.Trade = function (x, A) {
    const S = x.S, P = G.STORE.items.find(function (i) { return i.inv === 'ramen'; }).p / 100, K = 'w52', T = { KEY: K }, el = A.art.el, W = function () { return G.walkers[52]; }, soup = function (n) { return n + (n === 1 ? ' soup' : ' soups'); };
    T.open = function () { return !A.custody.locked() && !x.cur().lockdown && A.ledger.man(K).hole <= S().day; };
    // he follows you: A-Block, B-Block or the dorm
    T.place = function () { const w = W(), h = A.custody.home().house, q = G.TRADE[h === 'seg' ? 'blk' : h] || G.TRADE.blk; if (w.x !== q[0]) { w.x = q[0]; w.z = q[1]; w.tx = w.x; w.tz = w.z; w.rot = Math.PI; w.turnTo = null; } return w; };
    T.at = function () { const w = T.place(); return [w.x, w.z - 1.5]; };
    T.talk = async function () {
      const s = S(); A.ledger.meet(K); if (!T.open()) { await x.say('Nickels', `Not today. Come see me when they stop counting.`); return; }
      if (!s.flags.nickels2) { s.flags.nickels2 = true; await x.say('Nickels', `Nickels. Soups in, money out. ${G.usd(P)} a soup, same as the store, and I'm open every day. Works the other way too.`); } else if (!s.done.nick) await x.say('Nickels', x.pick([`${G.usd(P)} a soup. How many?`, `Reed. Buying or selling?`, `I don't haggle and I don't lend. It's why I'm still here.`])); s.done.nick = true;
      return counter();
    };
    async function counter() {
      const s = S(); let sell = s.inv.ramen > 0, n = 0; const body = A.ui.sheet('SOUPS FOR CASH') || document.getElementById('g-body'); document.getElementById('game').className = 'xch';
      const max = function () { return sell ? s.inv.ramen : Math.floor(s.money / P + 1e-6); };
      const top = el('div', 'x-top'), box = function (icon, label) { const b = el('div', 'x-box'), v = el('b'); b.append(A.art.icon(icon), v, el('small', '', label)); top.appendChild(b); return v; }, vs = box('ramen', 'soups you have'), vc = box('cash', 'on your books');
      const dir = el('div', 'x-dir'), mk = function (t, on) { const b = el('button', 'tb', t); b.type = 'button'; b.onclick = function () { sell = on; n = Math.min(max(), Math.max(1, n)); G.sfx.blip(); draw(); }; dir.appendChild(b); return b; }, d1 = mk('Sell soups', true), d2 = mk('Buy soups', false);
      const row = el('div', 'x-row'), r = el('input'), out = el('output', 'x-n'), st = function (t, k) { const b = el('button', 'q', t); b.type = 'button'; b.setAttribute('aria-label', k < 0 ? 'One less' : 'One more'); b.onclick = function () { n = Math.max(0, Math.min(max(), n + k)); G.sfx.blip(); draw(); }; return b; }; r.type = 'range'; r.min = 0; r.setAttribute('aria-label', 'How many'); r.oninput = function () { n = +r.value; draw(); }; row.append(st('−', -1), r, st('+', 1), out);
      const pre = el('div', 'x-pre'); [5, 10, 25, 'All'].forEach(function (k) { const b = el('button', 'tb', String(k)); b.type = 'button'; b.onclick = function () { n = k === 'All' ? max() : Math.min(max(), k); G.sfx.blip(); draw(); }; pre.appendChild(b); });
      const say = el('p', 'x-say'); say.setAttribute('aria-live', 'polite'); body.append(top, dir, row, pre, say); n = Math.min(max(), 1);
      const go = el('button', 'btn x-go'); go.type = 'button'; body.appendChild(go);
      go.onclick = function () { if (!n) return; if (sell) { x.item('ramen', -n); x.cash(n * P); } else { x.cash(-n * P); x.item('ramen', n); } G.sfx.good(); A.ledger.trust(K, 1, true); n = Math.min(max(), n); draw(); x.hud(); };
      function draw() { const m = max(); vs.textContent = s.inv.ramen; vc.textContent = G.usd(s.money); d1.classList.toggle('on', sell); d2.classList.toggle('on', !sell); r.max = m; r.value = n; r.disabled = !m; out.textContent = n; go.disabled = !n; go.textContent = !n ? 'Pick how many' : sell ? 'Give ' + soup(n) + ', get ' + G.usd(n * P) : 'Pay ' + G.usd(n * P) + ', get ' + soup(n); say.textContent = m ? G.usd(P) + ' a soup, the same as the commissary. No limit.' : sell ? 'You have no soups to sell.' : 'You need at least ' + G.usd(P) + ' on your books.'; }
      draw(); await A.ui.buttons([{ id: 'ok', t: 'Done' }]); A.ui.closeSheet(); x.objectives();
    }
    // the first free morning after he turns up, he introduces himself and the arrow points to him
    T.morning = async function () { const s = S(); if (s.flags.nickels || !T.open()) return; s.flags.nickels = true; await x.narr(`There's a folding table by the door that wasn't there last week, and a man behind it stacking soups like poker chips. The cardboard sign says SOUPS = CASH.`); await x.say('Nickels', `You're the one with a box full of noodles. ${G.usd(P)} apiece, store price, straight onto your books. Come see me.`); A.ledger.meet(K); const q = T.at(); x.goTo({ x: q[0], z: q[1], y: 0 }); };
    return T;
  };
})();

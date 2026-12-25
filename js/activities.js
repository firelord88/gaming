/* LIFE SENTENCE — daily activities: cards and betting, fights, favors, workouts, laps, hoops, trading.
   main.js calls G.Activities(ctx) once and wires the returned functions into the world. */
(function () {
  'use strict';
  const G = window.G;
  const $ = function (id) { return document.getElementById(id); };
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const WORTH = { ramen: 1, coffee: 5, tuna: 3, soap: 4, stamps: 6 };
  const Art = G.Art;
  const LABEL = { ramen: 'Ramen soup', coffee: 'Instant coffee', tuna: 'Tuna pouch', soap: 'Soap', stamps: 'Stamps' };

  G.Activities = function (x) {
    const say = x.say, narr = x.narr, choose = x.choose, adj = x.adj, item = x.item, toast = x.toast, pick = x.pick;
    const S = function () { return x.S(); };
    const A = {};

    // Doing the same thing all day pays less each time.
    function bump(key) { const d = S().done; d['n_' + key] = (d['n_' + key] || 0) + 1; }
    function gain(key, stat, n) { const f = [1, 0.5, 0.25][(S().done['n_' + key] || 1) - 1] || 0, v = Math.round(n * f); if (v) adj(stat, v); }
    A.bump = bump; A.gain = gain;
    function skill(k, n) {
      const s = S().skill, was = Math.floor(s[k]); s[k] = clamp(s[k] + n, 0, 100);
      if (Math.floor(s[k]) > was) toast('+' + (Math.floor(s[k]) - was) + (k === 'str' ? ' Strength' : ' Wind'), 'good');
      x.hud();
    }
    A.lockerWorth = function () { let t = 0; for (const k in WORTH) t += (S().inv[k] || 0) * WORTH[k]; return t; };

    // ------------------------------------------------------------ sheet UI
    function sheet(title) { $('game').hidden = false; $('game').className = ''; $('g-title').textContent = title; $('g-body').textContent = ''; $('g-btns').textContent = ''; x.closeDialog(); }
    function closeSheet() { $('game').hidden = true; G.gameKey = null; }
    function buttons(list) {
      return new Promise(function (res) {
        const box = $('g-btns'); box.textContent = ''; const els = [];
        list.filter(function (o) { return o.if !== false; }).forEach(function (o, i) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'choice';
          const k = document.createElement('span'); k.className = 'k'; k.textContent = i + 1;
          const t = document.createElement('span'); t.textContent = o.t; b.append(k, t);
          b.onclick = function () { G.gameKey = null; box.textContent = ''; G.sfx.blip(); res(o.id); };
          box.appendChild(b); els.push(b);
        });
        G.gameKey = function (e) { const n = parseInt(e.key, 10); if (n >= 1 && n <= els.length) els[n - 1].click(); return true; };
      });
    }
    function line(text, cls) { const p = document.createElement('p'); p.className = cls || 'g-line'; p.textContent = text; $('g-body').appendChild(p); return p; }

    // -------------------------------------------------------------- stakes
    // Resolves to a stake, or null if you get up from the table.
    function bet(title, opt) {
      opt = opt || {};
      const cap = opt.cap || 20, put = {}, inv = S().inv;
      return new Promise(function (res) {
        sheet(title); $('game').className = 'store';
        const total = function () { let t = 0; for (const k in put) t += put[k] * WORTH[k]; return t; };
        const broke = A.lockerWorth() === 0;
        const draw = function () {
          $('g-body').textContent = '';
          if (broke) line('Your locker is empty. You can still sit down, but you put up something else.');
          else {
            line('Put up commissary. Table limit is ' + cap + ' soups\' worth.');
            const grid = Art.el('div', 'tiles'), ts = {}; $('g-body').appendChild(grid);
            const pot = Art.el('div', 'potline'); $('g-body').appendChild(pot);
            const upd = function () { Object.keys(ts).forEach(function (k) { ts[k].set(put[k] || 0, (put[k] || 0) < inv[k] && total() + WORTH[k] <= cap); }); pot.textContent = ''; pot.append(Art.pile(put), Art.el('b', '', total() ? total() + ' soups\' worth on the table' : 'Nothing on the table yet')); ask(); };
            Object.keys(WORTH).forEach(function (k) {
              if (!inv[k]) return;
              const mv = function (d) { return function () { const n = (put[k] || 0) + d; if (n < 0 || n > inv[k] || (d > 0 && total() + WORTH[k] > cap)) return G.sfx.bad(); put[k] = n; upd(); }; };
              ts[k] = Art.tile({ k: k, name: LABEL[k], own: 'Have ' + inv[k], sub: 'Worth ' + WORTH[k] + (WORTH[k] === 1 ? ' soup' : ' soups'), less: mv(-1), more: mv(1) }); grid.appendChild(ts[k].el);
            });
            upd(); return;
          }
          ask();
        };
        const ask = function () {
          buttons([
            { id: 'bet', t: 'Bet it', if: total() > 0 },
            { id: 'favor', t: 'Bet a favor — lose and you work for him', if: broke && !opt.friendly && !S().favor },
            { id: 'fists', t: 'Bet your hands — lose and you fight for it', if: broke && !opt.friendly },
            { id: 'credit', t: 'Play on credit — lose and you owe 7 soups', if: broke && !opt.friendly },
            { id: 'fun', t: 'Play for nothing' },
            { id: 'leave', t: 'Get up from the table' },
          ]).then(function (id) {
            if (id === 'leave') return res(null);
            if (id === 'fun') return res({ type: 'none', value: 0 });
            if (id === 'bet') { const it = Object.assign({}, put); for (const k in it) item(k, -it[k]); return res({ type: 'items', items: it, value: total(), mult: 1 }); }
            res({ type: id, value: 5 });
          });
        };
        draw();
      });
    }
    const canDouble = function (st) { if (st.type !== 'items') return false; for (const k in st.items) if (S().inv[k] < st.items[k]) return false; return true; };
    function doubleUp(st) { for (const k in st.items) item(k, -st.items[k]); st.mult = 2; }
    const stakeText = function (st) { return st.type === 'items' ? 'Pot: ' + st.value * st.mult * 2 + ' soups\' worth' : st.type === 'none' ? 'Playing for nothing' : st.type === 'favor' ? 'Your stake: a favor' : st.type === 'fists' ? 'Your stake: your hands' : 'Your stake: credit'; };

    // Pays or collects. Returns net soups' worth, plus whether the sitting has to end.
    async function settle(st, r, who) {
      if (r === 0) { if (st.type === 'items') for (const k in st.items) item(k, st.items[k] * st.mult); return { net: 0 }; }
      if (r > 0) {
        if (st.type === 'items') { for (const k in st.items) item(k, st.items[k] * st.mult * 2); toast('Won ' + st.value * st.mult + ' soups\' worth', 'good'); G.sfx.good(); return { net: st.value * st.mult }; }
        if (st.type !== 'none') { item('ramen', 5); toast('Won 5 soups', 'good'); G.sfx.good(); return { net: 5 }; }
        return { net: 0 };
      }
      G.sfx.bad();
      if (st.type === 'items') { toast('Lost ' + st.value * st.mult + ' soups\' worth', 'bad'); return { net: -st.value * st.mult }; }
      if (st.type === 'none') return { net: 0 };
      closeSheet();
      if (st.type === 'credit') { S().debt += 7; x.hud(); await say(who, `That's seven you owe. Tiny comes around Friday.`); adj('mind', -2); }
      if (st.type === 'favor') { await say(who, `You put up a favor. I'm calling it in right now.`); await A.offerFavor(who, true); }
      if (st.type === 'fists') {
        await say(who, `No soups, no favor. You said your hands. So stand up.`);
        const f = await A.fight(A.foe('tiny'), { why: 'table' });
        if (f === 'win') await say(who, `Alright. Alright! We're square.`);
        else { await say(who, `Paid in full. Put some ice on that.`); }
      }
      return { net: 0, stop: true };
    }

    // --------------------------------------------------------------- cards
    function deck() {
      const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push({ r: r, s: s });
      for (let i = d.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, t = d[i]; d[i] = d[j]; d[j] = t; }
      return d;
    }
    // The table: him across from you, the pot between you. Cards remember how they were last shown, so only new ones are dealt and only turned ones flip.
    let shown = new WeakMap();
    function table(st, who, him, me, o) {
      o = o || {}; const body = $('g-body'); body.textContent = ''; $('game').className = 'table'; let n = 0;
      const t = Art.el('div', 'felt' + (o.res == null ? '' : o.res > 0 ? ' win' : o.res < 0 ? ' lose' : ' push'));
      const seat = function (cls, name, note, cards, hide, toggle) {
        const w = Art.el('div', 'seat ' + cls), h = Art.el('div', 'who'); if (cls === 'him') h.appendChild(o.face || (o.face = Art.face(name))); const l = Art.el('span', 'nm', name); h.appendChild(l); if (note != null) h.appendChild(Art.el('span', 'note', note)); w.appendChild(h);
        const row = Art.el('div', 'row'); cards.forEach(function (c, i) {
          const down = !!hide && (hide === true || hide.indexOf(i) >= 0), was = shown.get(c), an = was === undefined ? 'deal' : was && !down ? 'flip' : '', e = Art.card(c, { hide: down, anim: an, order: an ? n++ : 0, button: !!toggle }); shown.set(c, down);
          if (toggle) { e.setAttribute('aria-pressed', 'false'); e.onclick = function () { toggle(i, e); }; } row.appendChild(e);
        }); w.appendChild(row); return w;
      };
      const pot = Art.el('div', 'pot'), its = {}; if (st.type === 'items') for (const k in st.items) its[k] = st.items[k] * st.mult * 2; else if (st.type !== 'none') its.ramen = 5;
      pot.append(Art.pile(its), Art.el('span', 'plabel', stakeText(st)));
      t.append(seat('him', who, o.himNote, him, o.hide), pot, seat('me', 'You', o.meNote, me, o.hideMe, o.toggle)); if (o.msg) { const m = Art.el('div', 'msg', o.msg); m.setAttribute('role', 'status'); t.appendChild(m); } if (n) G.sfx.step(); body.appendChild(t);
    }
    function bjVal(h) { let t = 0, a = 0; h.forEach(function (c) { if (c.r === 14) { a++; t += 11; } else t += Math.min(10, c.r); }); while (t > 21 && a) { t -= 10; a--; } return t; }
    async function twentyOne(st, who) {
      const d = deck(), me = [d.pop(), d.pop()], him = [d.pop(), d.pop()]; let first = true;
      const face = Art.face(who), draw = function (open, res, msg) { table(st, who, him, me, { face: face, hide: open ? null : [0], himNote: open ? bjVal(him) : null, meNote: bjVal(me), res: res, msg: msg }); };
      sheet('TWENTY-ONE');
      while (bjVal(me) < 21) {
        draw(false);
        const c = await buttons([{ id: 'hit', t: 'Hit' }, { id: 'stand', t: 'Stand' }, { id: 'dbl', t: 'Double your bet, take one card', if: first && canDouble(st) }]);
        first = false;
        if (c === 'stand') break;
        if (c === 'dbl') { doubleUp(st); me.push(d.pop()); break; }
        me.push(d.pop());
      }
      const m = bjVal(me);
      if (m <= 21) while (bjVal(him) < 17) him.push(d.pop());
      const h = bjVal(him), r = m > 21 ? -1 : h > 21 || m > h ? 1 : m === h ? 0 : -1;
      draw(true, r, m > 21 ? 'You bust.' : h > 21 ? who + ' busts. You win.' : r > 0 ? 'You win, ' + m + ' to ' + h + '.' : r === 0 ? 'Push. Everybody takes their stake back.' : who + ' wins, ' + h + ' to ' + m + '.');
      await buttons([{ id: 'ok', t: 'Settle up' }]);
      return r;
    }
    const PN = ['High card', 'A pair', 'Two pair', 'Three of a kind', 'A straight', 'A flush', 'A full house', 'Four of a kind', 'A straight flush'];
    function rank5(h) {
      const n = {}; h.forEach(function (c) { n[c.r] = (n[c.r] || 0) + 1; });
      const g = Object.keys(n).map(Number).sort(function (a, b) { return n[b] - n[a] || b - a; });
      const fl = h.every(function (c) { return c.s === h[0].s; });
      const u = h.map(function (c) { return c.r; }).sort(function (a, b) { return b - a; });
      let st = g.length === 5 && u[0] - u[4] === 4 ? u[0] : 0; if (g.length === 5 && u[0] === 14 && u[1] === 5) st = 5;
      const a = n[g[0]], b = n[g[1]] || 0;
      const cat = st && fl ? 8 : a === 4 ? 7 : a === 3 && b === 2 ? 6 : fl ? 5 : st ? 4 : a === 3 ? 3 : a === 2 && b === 2 ? 2 : a === 2 ? 1 : 0;
      return [cat].concat(st ? [st] : g);
    }
    function cmp(a, b) { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); return 0; }
    A._cards = { rank5: rank5, cmp: cmp, bjVal: bjVal };
    async function draw5(st, who) {
      const d = deck(); let me = d.splice(0, 5), him = d.splice(0, 5);
      const srt = function (h) { h.sort(function (a, b) { return b.r - a.r; }); }; srt(me);
      const toss = {}, face = Art.face(who);
      sheet('FIVE-CARD DRAW'); table(st, who, him, me, { face: face, hide: true, meNote: 'Tap the cards you want to throw away', toggle: function (i, el) { toss[i] = !toss[i]; el.classList.toggle('toss', toss[i]); el.setAttribute('aria-pressed', String(!!toss[i])); } });
      await buttons([{ id: 'draw', t: 'Draw' }]);
      me = me.map(function (c, i) { return toss[i] ? d.pop() : c; }); srt(me);
      const n = {}; him.forEach(function (c) { n[c.r] = (n[c.r] || 0) + 1; });
      if (rank5(him)[0] < 4) { const top = Math.max.apply(null, him.map(function (c) { return c.r; })), pair = rank5(him)[0] > 0; him = him.map(function (c) { return (pair ? n[c.r] > 1 : c.r === top) ? c : d.pop(); }); }
      const mr = rank5(me), hr = rank5(him);
      if (canDouble(st) && (hr[0] >= 2 || Math.random() < 0.25)) {
        table(st, who, him, me, { face: face, hide: true, meNote: PN[mr[0]], msg: who + ' pushes more in. "Double it."' });
        const c = await buttons([{ id: 'call', t: 'Call. Double the bet.' }, { id: 'fold', t: 'Fold and lose what is out there' }]);
        if (c === 'fold') return -1;
        doubleUp(st);
      }
      const r = Math.sign(cmp(mr, hr));
      table(st, who, him, me, { face: face, himNote: PN[hr[0]], meNote: PN[mr[0]], res: r, msg: r > 0 ? 'You take the pot.' : r < 0 ? who + ' takes the pot.' : 'Dead even. Split it.' });
      await buttons([{ id: 'ok', t: 'Settle up' }]);
      return r;
    }
    async function highCard(st, who) {
      const d = deck(), a = d.pop(), b = d.pop(), r = Math.sign(a.r - b.r);
      const face = Art.face(who); sheet('HIGH CARD'); table(st, who, [b], [a], { face: face, hide: true, hideMe: true });
      await buttons([{ id: 'ok', t: 'Turn them over' }]);
      table(st, who, [b], [a], { face: face, res: r, msg: r > 0 ? 'You win it.' : r < 0 ? who + ' wins it.' : 'Same card. Nobody pays.' });
      await buttons([{ id: 'ok', t: 'Settle up' }]);
      return r;
    }
    const GAMES = { bj: twentyOne, draw: draw5, high: highCard };

    // One sitting: up to five hands for one block of time.
    A.cardTable = async function (who, opt) {
      opt = opt || {};
      const g = await choose([
        { id: 'bj', t: 'Twenty-one' }, { id: 'draw', t: 'Five-card draw' }, { id: 'high', t: 'High card. Quick and stupid.' },
        { id: 'no', t: 'Not today' },
      ]);
      if (g === 'no') return;
      await x.spend(async function () {
        bump('cards'); let net = 0, hands = 0;
        while (hands < 5) {
          const st = await bet(who.toUpperCase() + '\'S TABLE', opt);
          if (!st) break;
          hands++;
          const r = await GAMES[g](st, who), o = await settle(st, r, who);
          net += o.net;
          if (o.stop) { closeSheet(); return; }
        }
        closeSheet();
        if (!hands) { await narr(`You watch a few hands and keep what you have.`); return; }
        gain('cards', 'mind', 4);
        if (opt.friendly) { await say(who, net > 0 ? `You're getting better at that. I don't like it.` : `Slow down. You play like you've got somewhere to be.`); return; }
        if (net >= 15 && Math.random() < 0.35) {
          await say(who, `Nobody runs like that. Turn out your sleeves.`);
          const c = await choose([{ id: 'a', t: 'Turn out your sleeves. Let the table look.' }, { id: 'b', t: 'Give a few soups back and call it luck.', if: S().inv.ramen >= 4 }, { id: 'c', t: `"You want it back? Come take it."` }]);
          if (c === 'a') { await narr(`Nothing up there but arm. The table laughs at him instead of you.`); adj('trust', 2); adj('rep', 1); }
          if (c === 'b') { item('ramen', -4); await narr(`It costs four soups to walk back to your cell without looking over your shoulder. Cheap.`); adj('trust', 2); }
          if (c === 'c') { const f = await A.fight(A.foe('tiny'), { why: 'table' }); if (f !== 'win') { const n = Math.min(S().inv.ramen, 10); item('ramen', -n); await narr(`When you get up, the soups are gone.`); } }
        } else if (net > 0) adj('rep', 1);
      });
    };

    // -------------------------------------------------------------- fights
    A.foe = function (id) {
      const P = {
        tiny: { hp: 62, pow: 8, gap: 1.35 }, cutter: { hp: 135, pow: 15, gap: 1.25 }, rowA: { hp: 100, pow: 12, gap: 1.2 }, rowB: { hp: 95, pow: 12, gap: 1.2 },
        duke: { hp: 60, pow: 8, gap: 1.4 }, dee: { hp: 70, pow: 9, gap: 1.35 },
      }[id] || { hp: 75, pow: 9, gap: 1.3 };
      return Object.assign({ c: G.npcs[id], name: G.npcs[id].name }, P);
    };
    A.foeWalker = function (c) { return { c: c, name: c.name, hp: 65 + c.tough * 45, pow: 7 + c.tough * 5, gap: 1.45 - c.tough * 0.25 }; };
    function arena() {
      const p = G.player;
      if (p.x < -28) return [-33, 2]; if (p.x > 28) return [38, -1];
      return p.z > -12 ? [0, 10] : [0, -29];
    }
    // Resolves 'win', 'lose', 'broken' (officers got there) or 'quit'.
    A.fight = async function (o, opt) {
      opt = opt || {};
      x.closeDialog(); closeSheet();
      const p = G.player, c = o.c, ar = arena(), sk = S().skill, cam = G.cam, camDist = cam.dist;
      const old = { x: c.x, z: c.z, rot: c.rot, pose: c.pose, vis: c.g.visible };
      c.walkTo = null; c.frozen = true; c.pose = 'stand'; c.g.visible = true;
      let k = 0; // the nearest men make a ring
      G.walkers.forEach(function (w) {
        if (w === c || w.guard || !w.g.visible || k >= 6 || Math.hypot(w.x - ar[0], w.z - ar[1]) > 40 || (w.zone === 'yard') !== (ar[1] > -12)) return;
        const a = Math.PI * (1.08 + 0.168 * k++); w.x = ar[0] + Math.cos(a) * 3.2; w.z = ar[1] + Math.sin(a) * 2.8;
        w.rot = Math.atan2(ar[0] - w.x, ar[1] - w.z); w.frozen = true;
      });
      const place = function () { p.x = ar[0] - 0.62; p.z = ar[1]; p.rot = Math.PI / 2; c.x = ar[0] + 0.62; c.z = ar[1]; c.rot = -Math.PI / 2; };
      place(); cam.yaw = 0.25; cam.pitch = 0.16; cam.dist = 3.6;
      const mf = p.c.fight = { p: 0, w: 0, h: 0, d: 0, b: 0 }, hf = c.fight = { p: 0, w: 0, h: 0, d: 0, b: 0 };
      const maxMe = 45 + S().stats.health * 0.55 + sk.str * 0.4; let me = maxMe, him = o.hp, stam = 100, clock = 34, cd = 0, blocking = false;
      let st = 'wait', t = rnd(0.9, 1.4), wind = 0.7, taken = 0, over = null, heavyT = 0;
      $('fightui').hidden = false; $('f-name').textContent = o.name;
      const msg = function (s, cls) { $('f-msg').textContent = s; $('f-msg').className = cls || ''; };
      msg('Block when he winds up. Hit him right after.');
      const hurtHim = function (dmg, heavy) {
        let d = dmg; if (st === 'open') d *= 1.7; else if (hf.b > 0.5) d *= 0.3;
        him -= d; hf.h = 1; G.sfx.hit(heavy);
        if (st === 'wind' && heavy) { st = 'open'; t = 0.7; hf.w = 0; msg('You beat him to it!', 'good'); } else if (st === 'open') msg('Clean hit', 'good'); else if (hf.b > 0.5) msg('He covers up');
      };
      const act = {
        jab: function () { if (over || cd > 0 || blocking || stam < 10) return; stam -= 10; cd = 0.34; mf.p = 1; mf.side = 1; hurtHim(6 + sk.str * 0.09, false); },
        heavy: function () { if (over || cd > 0 || blocking || stam < 28) { if (stam < 28) msg('You\'re gassed. Breathe.', 'bad'); return; } stam -= 28; cd = 0.95; heavyT = 0.26; mf.w = 1; },
        blockOn: function () { blocking = true; }, blockOff: function () { blocking = false; },
        quit: function () { if (!over) over = 'quit'; },
      };
      const wire = function (id, on, off) { const b = $(id); b.onpointerdown = function (e) { e.preventDefault(); on(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = off || null; b.onclick = function (e) { if (e.detail === 0) { on(); if (off) setTimeout(off, 500); } }; };
      wire('f-jab', act.jab); wire('f-heavy', act.heavy); wire('f-block', act.blockOn, act.blockOff); wire('f-quit', act.quit);
      G.gameKey = function (e) { if (e.code === 'KeyJ' || e.key === '1') act.jab(); if (e.code === 'KeyK' || e.key === '2') act.heavy(); if (e.code === 'KeyL' || e.key === '3' || e.code === 'Space') act.blockOn(); return true; };
      G.gameKeyUp = function (e) { if (e.code === 'KeyL' || e.key === '3' || e.code === 'Space') act.blockOff(); };
      const res = await new Promise(function (done) {
        const tickF = function (dt0) {
          const dt = dt0 * (G.fast ? 6 : 1);
          place(); clock -= dt; cd -= dt; stam = clamp(stam + dt * (blocking ? 6 : 17 + sk.wind * 0.12), 0, 100);
          mf.b += ((blocking ? 1 : 0) - mf.b) * Math.min(1, dt * 14);
          [mf, hf].forEach(function (f) { f.p = Math.max(0, f.p - dt * 4); f.h = Math.max(0, f.h - dt * 4); });
          if (heavyT > 0) { heavyT -= dt; if (heavyT <= 0) { mf.w = 0; mf.p = 1; mf.side = 0; hurtHim(15 + sk.str * 0.2, true); } }
          t -= dt;
          if (st === 'wait' && t <= 0) { st = 'wind'; hf.b = 0; wind = rnd(0.5, 0.85) * (o.gap / 1.3); t = wind; msg('BLOCK!', 'warn'); }
          else if (st === 'wind') { hf.w = 1 - t / wind; if (t <= 0) {
            hf.w = 0; hf.p = 1; hf.side = Math.random() < 0.5 ? 1 : 0; let d = o.pow * rnd(0.85, 1.25);
            if (blocking && stam > 8) { d *= 0.15; stam -= 9; st = 'open'; t = 0.85; msg('Blocked. Hit him now!', 'good'); G.sfx.hit(false); }
            else { st = 'rec'; t = 0.45; mf.h = 1; msg('He caught you', 'bad'); G.sfx.hit(true); }
            me -= d; taken += d; } }
          else if ((st === 'open' || st === 'rec') && t <= 0) { st = 'wait'; t = rnd(0.5, 1.1) * o.gap; hf.b = Math.random() < 0.3 ? 1 : 0; }
          $('f-me').style.width = clamp(me / maxMe * 100, 0, 100) + '%'; $('f-him').style.width = clamp(him / o.hp * 100, 0, 100) + '%'; $('f-stam').style.width = stam + '%';
          $('f-clock').textContent = 'Officers in ' + Math.max(0, Math.ceil(clock)) + 's';
          if (!over) { if (him <= 0) over = 'win'; else if (me <= 0) over = 'lose'; else if (clock <= 0) over = 'broken'; }
          if (over) { G.updates.splice(G.updates.indexOf(tickF), 1); done(over); }
        };
        G.updates.push(tickF);
      });
      $('fightui').hidden = true; G.gameKey = G.gameKeyUp = null; mf.w = mf.b = hf.w = hf.b = 0;
      if (res === 'win') hf.d = 1; if (res === 'lose') mf.d = 1;
      await x.sleep(900);
      const hurt = Math.round(clamp(taken / maxMe, 0, 1) * 12);
      F().fights = F().fights || { w: 0, l: 0 };
      if (res === 'win') { F().fights.w++; await narr(pick([`He goes down and stays there. Nobody cheers. They just start walking, fast, in every direction.`, `It's over before your hands start hurting. Then they start hurting.`, `He looks up at you like he's doing the math again. You're gone before he finishes it.`])); if (hurt) adj('health', -hurt); adj('rep', 6); adj('heat', 5); skill('str', 0.5); }
      if (res === 'lose') { F().fights.l++; await narr(pick([`The floor comes up. Somebody says your name, then somebody says "leave him."`, `You taste metal. By the time you can see straight, everybody is somewhere else.`])); adj('health', -Math.max(8, hurt)); adj('rep', opt.why === 'table' ? 1 : -2); adj('heat', 4); }
      if (res === 'broken') { await narr(`"ON THE GROUND!" Boots, a radio, a knee in your back. Officers got here before either of you finished it. That's a disciplinary case for both of you.`); if (hurt) adj('health', -hurt); adj('heat', 11); adj('rep', 2); if (S().stats.heat > 40) x.cash(-Math.min(S().money, 10)); }
      if (res === 'quit') { await narr(`You put your hands down and back out of the ring. Somebody laughs. You still have all your teeth.`); if (hurt) adj('health', -hurt); adj('rep', -4); adj('heat', 1); }
      S().done.fought = true; A.ledger.onFight(c);
      p.c.fight = c.fight = null; c.frozen = false; cam.dist = camDist;
      c.x = old.x; c.z = old.z; c.rot = old.rot; c.pose = old.pose; if (!old.vis) c.g.visible = false;
      G.walkers.forEach(function (w) { w.frozen = false; w.tx = w.x; w.tz = w.z; w.wait = rnd(0, 2); });
      p.z += 0.8; x.closeDialog();
      return res;
    };
    const F = function () { return S().flags; };

    // -------------------------------------------------------- timing meter
    // opts: title, tip, label, tries, speed, zone (0-1 width), onTry(ok)
    function meter(o) {
      x.closeDialog();
      return new Promise(function (done) {
        let i = 0, hits = 0, ph = 0, z0 = 0, wait = 0, idle = 0, width = o.zone;
        $('meter').hidden = false; $('m-title').textContent = o.title; $('m-tip').textContent = o.tip; $('m-go').textContent = o.label;
        const next = function () { width = Math.max(0.1, o.zone * (1 - i * 0.05)); z0 = rnd(0.12, 0.88 - width); idle = 0; $('m-zone').style.left = z0 * 100 + '%'; $('m-zone').style.width = width * 100 + '%'; $('m-count').textContent = (i + 1) + ' / ' + o.tries; };
        const pos = function () { return 0.5 - 0.5 * Math.cos(ph); };
        const go = function () {
          if (wait > 0) return;
          const q = pos(), ok = q >= z0 - 0.012 && q <= z0 + width + 0.012; if (ok) hits++;
          $('m-tip').textContent = ok ? o.good || 'Good.' : o.bad || 'Off.'; (ok ? G.sfx.good : G.sfx.bad)();
          if (o.onTry) o.onTry(ok); i++; wait = o.rest || 0.55;
        };
        $('m-go').onpointerdown = function (e) { e.preventDefault(); go(); }; $('m-go').onclick = function (e) { if (e.detail === 0) go(); };
        G.gameKey = function (e) { if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); go(); } return true; };
        const tickM = function (dt0) {
          const dt = dt0 * (G.fast ? 6 : 1);
          if (wait > 0) { wait -= dt; if (wait <= 0) { if (i >= o.tries) { G.updates.splice(G.updates.indexOf(tickM), 1); $('meter').hidden = true; G.gameKey = null; return done(hits); } next(); } return; }
          ph += dt * o.speed * (1 + i * 0.05); idle += dt; $('m-mark').style.left = pos() * 100 + '%';
          if (idle > 9) go();
        };
        next(); G.updates.push(tickM);
      });
    }
    async function workout(key, pose, o, done) {
      const p = G.player; p.c.pose = pose; p.c.rep = 0;
      const h = await meter(Object.assign({}, o, { onTry: function (ok) { p.c.rep = ok ? 1 : 0.45; } }));
      p.c.pose = 'stand'; bump(key); await done(h);
    }
    A.weights = async function () {
      const s = S().skill.str;
      const c = await choose([
        { id: 'l', t: 'Light. Warm up.' }, { id: 'm', t: 'Medium. A working set.' }, { id: 'h', t: 'Heavy' + (s < 15 ? '. (You need Strength 15 for this.)' : '. Bad form hurts.'), if: true }, { id: 'no', t: 'Leave it' },
      ]);
      if (c === 'no') return;
      if (c === 'h' && s < 15) { await narr(`You get it an inch off the rack. An old-timer takes the other end without a word and helps you put it back.`); return; }
      const P = { l: { zone: 0.3, speed: 2.4, g: 1.0 }, m: { zone: 0.23, speed: 2.9, g: 1.8 }, h: { zone: 0.17, speed: 3.4, g: 3.0 } }[c];
      await x.spend(function () {
        return workout('gym', 'lift', { title: 'WEIGHT PIT', tip: 'Press when the marker is in the yellow.', label: 'Lift', tries: 8, zone: P.zone, speed: P.speed, good: 'Clean rep.', bad: 'Ugly rep.' }, async function (h) {
          const rep = [1, 0.5, 0.2][(S().done.n_gym || 1) - 1] || 0.1;
          if (c === 'h' && h <= 2) { await narr(`Something in your shoulder says no, loudly.`); adj('health', -6); return; }
          const tuna = S().inv.tuna > 0 && h >= 4;
          await narr(h + ' clean reps out of 8. ' + (h >= 6 ? `You rack it and nobody says anything, which is the compliment.` : h >= 3 ? `Tomorrow will hurt. Good.` : `Not your day. You did it anyway.`));
          if (tuna) { item('tuna', -1); await narr(`You eat a pouch of tuna standing up. Muscle has to come from somewhere.`); }
          skill('str', P.g * (h / 8) * rep * (tuna ? 1.5 : 1)); gain('gym', 'health', tuna ? 6 : 4); if (h >= 6) gain('gym', 'rep', 1);
        });
      });
    };
    A.pullups = function () {
      return x.spend(function () {
        return workout('pull', 'pull', { title: 'PULL-UP BAR', tip: 'Press when the marker is in the yellow.', label: 'Pull', tries: 10, zone: 0.24, speed: 3.1, good: 'Chin over the bar.', bad: 'Halfway.' }, async function (h) {
          await narr(h + ' good ones out of 10.'); skill('str', 1.3 * h / 10); skill('wind', 0.5 * h / 10); gain('pull', 'health', 4);
        });
      });
    };
    A.floor = function () {
      return x.spend(function () {
        return workout('floor', 'floorwork', { title: 'BURPEES', tip: 'Find the rhythm. Press in the yellow.', label: 'Down and up', tries: 10, zone: 0.27, speed: 3.0, good: 'Good.', bad: 'Sloppy.' }, async function (h) {
          await narr(h + ` good ones out of 10. Six feet of floor is enough gym for anybody.`); skill('str', 0.8 * h / 10); skill('wind', 1.0 * h / 10); gain('floor', 'health', 3); gain('floor', 'mind', 2);
        });
      });
    };
    A.hoops = async function () {
      const st = await bet('FIVE SHOTS', { cap: 10 }); closeSheet();
      if (!st) return;
      await x.spend(async function () {
        const p = G.player; p.x = 16.5; p.z = 19; p.rot = Math.PI / 2; G.cam.yaw = -Math.PI / 2 + 0.25; G.cam.pitch = 0.12; bump('hoops');
        const h = await meter({ title: 'FREE THROWS', tip: st.type === 'none' ? 'Release in the yellow.' : 'Release in the yellow. Make 3 of 5 to win.', label: 'Shoot', tries: 5, zone: 0.2, speed: 3.2, rest: 1.25, good: 'Good.', bad: 'Off the rim.', onTry: function (ok) { p.c.shoot = 1; G.shootBall(ok); } });
        await narr(h + ' of 5. ' + (h >= 4 ? `Two men on the fence stop talking to watch.` : h >= 3 ? `Good enough.` : `The rim has no give in it. Neither does anything else here.`));
        await settle(st, st.type === 'none' ? 0 : h >= 3 ? 1 : -1, 'Man on the court');
        closeSheet(); gain('hoops', 'mind', 5); skill('wind', 0.6); if (h >= 4) gain('hoops', 'rep', 2);
      });
    };

    // ---------------------------------------------------------------- laps
    // Laps are run for real: the player keeps control and chases the markers.
    const TRACK = [[18, -4], [18, 26], [-13, 26], [-13, -4], [-4, -5]];
    A.mission = null;
    A.laps = async function () {
      const c = await choose([{ id: '1', t: 'One lap. 34 seconds.' }, { id: '2', t: 'Two laps. 62 seconds.' }, { id: 'no', t: 'Not now' }]);
      if (c === 'no') return;
      await x.spend(async function () { bump('laps'); A.mission = { laps: +c, i: 0, n: TRACK.length * +c, t: c === '1' ? 34 : 62 }; });
      if (!A.mission) return;
      G.cam.yaw = -Math.PI / 2; G.player.rot = Math.PI / 2;
      x.caption(G.isTouch ? 'Push the stick all the way to run. Follow the arrow.' : 'Hold Shift to run. Follow the arrow.', 5000);
    };
    // A walk with something in your arms: go to each point in turn, then finish.
    A.errand = function (bag, stops, done) { G.props.errand = bag; A.mission = { stops: stops, i: 0, done: done }; };
    A.tickMission = function (dt) {
      const m = A.mission; if (!m) return false;
      if (m.stops) {
        const q = m.stops[m.i], p = G.player; if (m.busy) return true;
        if (!G.marker || G.marker.x !== q.x || G.marker.z !== q.z) G.setMarker({ x: q.x, z: q.z });
        if (Math.hypot(p.x - q.x, p.z - q.z) < 1.3) { m.busy = true; x.run(async function () { await q.fn(); m.i++; m.busy = false; if (m.i >= m.stops.length) { A.mission = null; G.props.errand = null; await m.done(); } }); }
        return true;
      }
      const q = TRACK[m.i % TRACK.length], p = G.player; m.t -= dt;
      if (!G.marker || G.marker.x !== q[0] || G.marker.z !== q[1]) G.setMarker({ x: q[0], z: q[1] });
      $('timer').hidden = false; $('timer').textContent = 'LAP ' + (Math.floor(m.i / TRACK.length) + 1) + '/' + m.laps + '   ' + Math.max(0, Math.ceil(m.t)) + 's';
      if (Math.hypot(p.x - q[0], p.z - q[1]) < 2.4) { m.i++; G.sfx.blip(); }
      if (m.i >= m.n || m.t <= 0) {
        const ok = m.i >= m.n; A.mission = null; $('timer').hidden = true;
        x.run(async function () {
          if (ok) { await narr(pick([`You finish with your lungs on fire. For a minute the fence was just something going past.`, `Nobody chases you. That's still a strange feeling.`])); skill('wind', 1.2 * m.laps); gain('laps', 'health', 3 + m.laps); gain('laps', 'mind', 3 + m.laps); }
          else { await narr(`You run out of air before you run out of yard. Hands on your knees. Tomorrow, then.`); skill('wind', 0.5); gain('laps', 'health', 2); }
        });
      }
      return true;
    };

    // -------------------------------------------------------------- favors
    A.offerFavor = async function (who, owed, debt) {
      const s = S(), vis = ['nathan', 'dom2', 'raymond', 'dee', 'cutter'].filter(function (k) { const n = G.npcs[k]; return n.g.visible && n.name !== who; });
      const opts = [
        { kind: 'mop', ask: `Dayroom detail's mine today. Now it's yours. Three spills. Mop 'em.`, text: 'Favor: mop up the spills in the dayroom', steps: [{ x: 2, z: -20, l: 'Mop the spill', n: `Bleach water and gray string. It smears before it cleans.` }, { x: 10, z: -28, l: 'Mop the spill', n: `Somebody walks straight through it. You do it again.` }, { x: -9.5, z: -31, l: 'Mop the spill', n: `Done. The floor looks exactly the same as it did.` }], pay: 4 },
        { kind: 'haul', ask: `There's a sack of extra bread by the back tables in the chow hall. Get it to Dee's table.`, text: 'Favor: carry the bread sack to the card table', steps: [{ x: 43.6, z: 8.7, l: 'Pick up the sack', n: `Two loaves and somebody's apple. You get both arms around it and walk like it's laundry.` }, { npc: 'dee', l: 'Hand over the sack', n: `Dee weighs it in one hand and nods.` }], pay: 6, heat: 2 },
        { kind: 'watch', ask: `Stand at the block door and watch for the officer. She gets close, you whistle. That's the whole job.`, text: 'Favor: keep watch at the block door', steps: [{ x: 1, z: -14.4, l: 'Keep watch', watch: true }], pay: 8, heat: 3 },
      ];
      if (vis.length) { const k = pick(vis); opts.push({ kind: 'note', ask: `Take this to ${G.npcs[k].name}. Don't read it. Don't lose it.`, text: 'Favor: take the folded note to ' + G.npcs[k].name, steps: [{ npc: k, l: 'Hand over the note', n: `The note disappears into a palm. "You didn't give me anything." Right.` }], pay: 5, heat: 1 }); }
      const f = pick(opts);
      await say(who, f.ask);
      if (!owed) {
        const c = await choose([{ id: 'y', t: 'Do it for ' + f.pay + ' soups' }, { id: 'n', t: `"I'll pass."` }]);
        if (c === 'n') { await say(who, `Then what are you standing here for?`); return false; }
      }
      s.favor = { who: who, text: f.text, steps: f.steps, i: 0, pay: owed ? 0 : f.pay, heat: f.heat || 0, debt: debt || 0 };
      x.objectives(); return true;
    };
    A.favorPos = function () { const f = S().favor; if (!f) return null; const s = f.steps[f.i]; if (s.npc) { const n = G.npcs[s.npc]; return n.g.visible ? n : { x: -6.35, z: -24 }; } return s; };
    A.favorLabel = function () { const f = S().favor; return f ? f.steps[f.i].l : null; };
    A.favorAct = async function () {
      const f = S().favor, s = f.steps[f.i]; let ok = true;
      if (s.watch) ok = await lookout(); else { if (s.l === 'Mop the spill') { x.closeDialog(); await G.props.mop(s); } await narr(s.n); }
      if (!ok) { S().favor = null; const bk = Lg.byName(f.who); if (bk) Lg.trust(bk, -8); await say(f.who, `One job. You had one job.`); adj('rep', -3); if (f.debt) { S().debt += f.debt; x.hud(); } else if (!f.pay) { S().debt += 5; x.hud(); toast('You owe 5 soups', 'bad'); } return; }
      f.i++; G.props.mopDone(); if (s.l === 'Hand over the sack') S().done.sack = true;
      if (f.i < f.steps.length) return;
      S().favor = null; const gk = Lg.byName(f.who); if (gk) Lg.trust(gk, 5); if (f.heat) adj('heat', f.heat);
      if (f.pay) { item('ramen', f.pay); toast('+' + f.pay + ' soups', 'good'); } else await narr(`Word gets back before you do. You and ${f.who} are square.`);
      adj('rep', 1);
    };
    async function lookout() {
      const p = G.player, o = G.npcs.alvarez, old = { x: o.x, z: o.z, rot: o.rot, vis: o.g.visible };
      x.closeDialog(); p.x = 1.2; p.z = -14; p.rot = 0; G.cam.yaw = Math.PI; G.cam.pitch = 0.1;
      G.moveNpc('alvarez', 0, 17, Math.PI, 'stand');
      const fake = Math.random() < 0.65 ? rnd(-2, 5) : null; let turned = fake === null, back = 0, pressed = false, sp = rnd(2.8, 4);
      $('meter').hidden = false; $('m-title').textContent = 'KEEP WATCH'; $('m-tip').textContent = 'Whistle when she is closer than 8 m. Too early is a false alarm.'; $('m-go').textContent = 'Whistle'; $('m-bar').hidden = true;
      const go = function () { pressed = true; };
      $('m-go').onpointerdown = function (e) { e.preventDefault(); go(); }; $('m-go').onclick = function (e) { if (e.detail === 0) go(); };
      G.gameKey = function (e) { if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); go(); } return true; };
      const r = await new Promise(function (done) {
        const f = function (dt0) {
          const dt = dt0 * (G.fast ? 6 : 1), dir = back > 0 ? 1 : -1; back -= dt; o.walkTo = null;
          o.z += dir * sp * dt; o.x += (Math.sin(o.z) * 0.6 - o.x) * dt; o.rot = dir > 0 ? 0 : Math.PI; o.marching = true;
          if (!turned && o.z < fake) { turned = true; back = rnd(1, 2.2); }
          const d = Math.hypot(o.x - p.x, o.z - p.z); $('m-count').textContent = Math.round(d) + ' m';
          if (pressed || d < 3.4) { G.updates.splice(G.updates.indexOf(f), 1); done(!pressed ? 'late' : d < 8.6 ? 'ok' : 'early'); }
        };
        G.updates.push(f);
      });
      $('meter').hidden = true; $('m-bar').hidden = false; G.gameKey = null; o.marching = false;
      if (r === 'ok') await narr(`You whistle two notes of nothing. Behind you, whatever was happening stops happening. Alvarez walks past and gives you a long look.`);
      if (r === 'early') await narr(`You whistle. Everything stops. She was still halfway across the yard. Nobody is amused.`);
      if (r === 'late') { await say('Officer Alvarez', `Waiting on somebody, Reed?`); adj('heat', 5); }
      G.moveNpc('alvarez', old.x, old.z, old.rot); o.g.visible = old.vis;
      return r === 'ok';
    }

    // ------------------------------------------------------ the other men
    const NAMES = ['Pope', 'Little Ray', 'Hutch', 'Doc', 'Ocho', 'Preacher', 'Wendell', 'Smoke', 'Tex', 'Junebug', 'Big Sal', 'Mouse', 'Cricket', 'Officer Pruitt', 'Officer Hale'];
    G.walkers.forEach(function (w, i) { w.name = NAMES[i]; w.guard = i >= 13; w.tough = (i * 7 % 10) / 10; });
    const TALK = [
      `Chow's edible today. Write that down.`, `They say the ice machine's getting fixed. They said that in March.`, `Never play cards with Dee on a Thursday. He's always short on a Thursday.`,
      `You want to stay out of trouble? Be boring. I've been boring eleven years.`, `My daughter had a baby. I got a picture. You want to see it? You're going to see it.`, `Watch his shoulder, not his hands. That's all fighting is.`,
      `Heavy weight with bad form. That's how I got this elbow.`, `Alvarez is fair. Don't mistake that for soft.`, `Man told me once you do the time or it does you. He was very annoying about it.`, `Tuna after you lift. Otherwise you're just tired.`,
    ];
    async function trade(w) {
      const inv = S().inv, a = [];
      const lot = w.tough * 10 | 0, d = S().day; // his offers hold for the day
      const buy = ['coffee', 'tuna', 'stamps', 'soap'][(lot + d) % 4], sell = ['tuna', 'coffee', 'soap', 'stamps'][(lot * 3 + d) % 4];
      const up = WORTH[buy] + 1 + (d + lot) % 2, dn = WORTH[sell] + (d + lot) % 2;
      a.push({ id: 'sell', t: 'Sell him one ' + LABEL[buy].toLowerCase() + ' for ' + up + ' soups', if: inv[buy] > 0 });
      a.push({ id: 'buy', t: 'Buy his ' + LABEL[sell].toLowerCase() + ' for ' + dn + ' soups', if: inv.ramen >= dn && !S().done['b_' + w.name] });
      if (!inv[buy] && (inv.ramen < dn || S().done['b_' + w.name])) { await say(w.name, `I'm paying ${up} soups for ${LABEL[buy].toLowerCase()} today. Come back when you have some.`); return; }
      await say(w.name, `Let's see what you've got.`);
      sheet('TRADING WITH ' + w.name.toUpperCase()); $('game').className = 'store'; const deals = Art.el('div', 'deals'), hd = Art.el('div', 'who'); hd.append(Art.face(w.name), Art.el('span', 'nm', 'You have ' + inv.ramen + (inv.ramen === 1 ? ' soup' : ' soups'))); $('g-body').append(hd, deals);
      const side = function (l, k, n) { const e = Art.el('div', 'side'); const p = Art.el('div', 'tpic'); p.append(Art.icon(k), Art.el('span', 'price', '×' + n)); e.append(Art.el('small', '', l), p, Art.el('b', 'tname', LABEL[k])); return e; };
      const deal = function (ok, gk, gn, tk, tn, why) { const e = Art.el('div', 'offer' + (ok ? '' : ' no')); e.append(side('You give', gk, gn), Art.el('span', 'swap', '→'), side('You get', tk, tn)); if (!ok) e.appendChild(Art.el('p', 'why', why)); deals.appendChild(e); };
      deal(inv[buy] > 0, buy, 1, 'ramen', up, 'You have no ' + LABEL[buy].toLowerCase() + ' to sell.');
      deal(a[1].if, 'ramen', dn, sell, 1, S().done['b_' + w.name] ? 'He only had one. Try tomorrow.' : 'You are ' + (dn - inv.ramen) + (dn - inv.ramen === 1 ? ' soup' : ' soups') + ' short.');
      const c = await buttons(a.concat([{ id: 'no', t: 'No deal' }])); closeSheet();
      if (c === 'sell') { item(buy, -1); item('ramen', up); toast('+' + up + ' soups', 'good'); }
      if (c === 'buy') { item('ramen', -dn); item(sell, 1); S().done['b_' + w.name] = true; toast('+1 ' + LABEL[sell].toLowerCase(), 'good'); }
    }
    A.ui = { sheet: sheet, closeSheet: closeSheet, buttons: buttons, line: line };
    const Lg = A.ledger = G.Ledger(x, A);
    A.talkWalker = async function (w) {
      Lg.meet(w.lk);
      if (w.guard) { if (!S().done['c_' + w.name]) { S().done['c_' + w.name] = true; Lg.trust(w.lk, S().stats.heat < 30 ? 2 : -1, true); } await say(w.name, pick([`Keep moving.`, `Shirt tucked in, Reed.`, `You got somewhere to be? Then be there.`])); return; }
      await say(w.name, pick([`Reed, right?`, `What's up.`, `You need something?`, `Talk to me.`]));
      const c = await choose([
        { id: 'chat', t: 'Pass some time' },
      ].concat(Lg.opts(w.lk), [
        { id: 'trade', t: `"You trading?"` }, { id: 'card', t: 'Bet him on a high card' },
        { id: 'work', t: `"Need anything done?" (earn soups)`, if: !S().favor }, { id: 'fight', t: 'Step to him' }, { id: 'no', t: 'Move on' },
      ]));
      if (await Lg.open(w.lk, c)) return;
      if (c === 'chat') { await say(w.name, pick(TALK)); if (!S().done['c_' + w.name]) { S().done['c_' + w.name] = true; bump('chat'); gain('chat', 'trust', 1); Lg.trust(w.lk, 3); } }
      if (c === 'trade') await trade(w);
      if (c === 'work') await A.offerFavor(w.name, false);
      if (c === 'card') await x.spend(async function () { const st = await bet('HIGH CARD', { cap: 10 }); if (!st) { closeSheet(); return; } const r = await highCard(st, w.name); await settle(st, r, w.name); closeSheet(); bump('cards'); gain('cards', 'mind', 2); });
      if (c === 'fight') {
        const k = await choose([{ id: 'y', t: 'Swing first.' }, { id: 'l', t: 'Talk trash and keep walking.' }, { id: 'n', t: 'Think better of it.' }]);
        if (k === 'l') { await say(w.name, `Yeah, keep walking.`); adj('rep', Math.random() < 0.5 ? 1 : -1); }
        if (k === 'y') await x.spend(async function () { await A.fight(A.foeWalker(w)); });
      }
    };

    // ------------------------------------------------- food, television
    A.eat = async function () {
      if (S().done.ate) { await narr(`One tray a man. They count.`); return; }
      S().done.ate = true;
      await narr(pick([`Beans, rice, a square of something brown. You eat all of it.`, `Meatloaf day. A man at the end of the table says grace over it, and means it.`, `Eggs that arrived as a powder. Hot, though. Hot counts.`]));
      adj('health', 3); x.objectives();
    };
    A.tv = function () { return x.spend(async function () { bump('tv'); await narr(pick([`A game show. Forty men shouting the price of a dishwasher none of them will ever buy.`, `Weather for a city you used to live in. Sixty percent chance of rain.`, `The game's on. For three hours everybody on the block has the same enemy.`])); gain('tv', 'mind', 4); }); };
    A.locker = async function () {
      const s = S(), c = await choose([
        { id: 'ramen', t: 'Cook a soup (health)', if: s.inv.ramen > 0 && !s.done.u_ramen }, { id: 'coffee', t: 'Make coffee (mind)', if: s.inv.coffee > 0 && !s.done.u_coffee },
        { id: 'soap', t: 'Wash up properly (trust)', if: s.inv.soap > 0 && !s.done.u_soap }, { id: 'no', t: 'Close the locker' },
      ]);
      if (c === 'no') return; s.done['u_' + c] = true; item(c, -1);
      if (c === 'ramen') { await narr(`Hot tap water, a bowl with a lid, four minutes. Better than the tray.`); adj('health', 3); }
      if (c === 'coffee') { await narr(`Instant, black, too strong. Yours.`); adj('mind', 3); }
      if (c === 'soap') { await narr(`Clean shirt, clean hands. People notice. They notice faster when you don't.`); adj('trust', 2); }
    };

    // ------------------------------------------------------- end of a day
    A.nightfall = async function () {
      const f = S().favor; if (!f) return; S().favor = null; const nk = Lg.byName(f.who); if (nk) Lg.trust(nk, -8);
      await narr(`You never did what ${f.who} asked. He'll have noticed.`); adj('rep', -4);
      const o = f.debt ? Math.ceil(f.debt * 1.5) : f.pay ? 0 : 8; if (o) { S().debt += o; toast('You owe ' + o + ' soups', 'bad'); x.hud(); }
    };
    A.night = function () { adj('mind', -2); const fed = S().done.ate || S().done.u_ramen; if (!fed) toast('Went to bed hungry', 'bad'); adj('health', fed ? 1 : -2); if (!S().done.fought && S().stats.heat > 5) adj('heat', -1); };

    // ------------------------------------------------------------ planner
    A.planner = async function () {
      const n = G.npcs, vis = function (k) { return n[k].g.visible; }, lk = x.cur().lockdown || (S().day === 14 && S().done.cell);
      const L = lk ? [['Work out on the cell floor', -14, -28.9], ['Cards or a talk with Raymond', n.raymond.x, n.raymond.z], ['Desk and locker', -16.9, -26.1]] : [
        ['Eat a tray', 44.5, 0, !S().done.ate], ['Cards at Dee\'s table', n.dee.x, n.dee.z, vis('dee')], ['Lift weights', -19, 21.4], ['Pull-ups', -20, 9], ['Run laps', -4, -5], ['Shoot hoops', 16.5, 19],
        ['Find Nathan', n.nathan.x, n.nathan.z, vis('nathan')], ['Find Raymond', n.raymond.x, n.raymond.z, vis('raymond')], ['Call home ($3)', 7.1, -13.4], ['Read in the library', -40, -6.4], ['Watch television', 0, -40],
        ['Desk and locker', -16.9, -26.1], ['Your bunk', -16.3, -28.6]];
      const owe = lk ? [] : Lg.places();
      sheet('THINGS TO DO'); $('game').className = 'two';
      line(lk ? 'You are locked in. This is the whole world today.' : 'Pick one and the arrow takes you there. You can also walk up to any man on the block or the yard to talk, trade, lend, borrow, bet, work or fight.');
      const list = L.filter(function (l) { return l[3] !== false; });
      const id = await buttons(list.map(function (l, i) { return { id: i, t: l[0] }; }).concat(owe.map(function (o, i) { return { id: 100 + i, t: o.t }; }),[{ id: -1, t: 'Never mind' }]));
      closeSheet(); return id < 0 ? null : id >= 100 ? owe[id - 100].to : { x: list[id][1], z: list[id][2] };
    };
    return A;
  };
})();

/* LIFE SENTENCE — people and debts: a name and lasting stats for everyone, lending, borrowing, collecting.
   activities.js calls G.Ledger(ctx, activities) once. State lives in the save as S.men, S.loans and S.word. */
(function () {
  'use strict';
  const G = window.G, T = window.THREE;
  const $ = function (id) { return document.getElementById(id); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // rel: how often he pays what he owes. tem: how fast he swings. t: how far he trusts you on day one.
  const PEOPLE = {
    raymond: { n: 'Raymond', rel: 92, tem: 20, t: 25, kind: 'friend', bio: 'Your cellmate. Nineteen years down.' },
    nathan: { n: 'Nathan', rel: 88, tem: 10, t: 20, kind: 'friend', bio: 'Runs the library cart. Draws.' },
    dee: { n: "Lil' Dee", rel: 60, tem: 45, t: 15, kind: 'shark', bio: 'Runs the table. Lends to anyone, two for one.' },
    dom2: { n: 'Old Man Suggs', rel: 80, tem: 15, t: 20, bio: 'Forty-one years. Remembers every debt he ever saw.' },
    tiny: { n: 'Tiny', rel: 38, tem: 70, t: 10, bio: 'Collects for Dee. Borrows for himself.' },
    cutter: { n: 'Cutter', rel: 75, tem: 60, t: 10, bio: 'Speaks for the Row.' },
    rowA: { n: 'Boone', rel: 50, tem: 85, t: 5, bio: 'Row soldier. Starts what Cutter finishes.' },
    rowB: { n: 'Whit', rel: 58, tem: 65, t: 5, bio: 'Row soldier. The quieter one.' },
    duke: { n: 'Duke', rel: 12, tem: 25, t: 40, bio: 'All teeth and patience.' },
    f1: { n: 'Denny', rel: 35, tem: 80, t: 10, bio: 'Owes somebody on the court.' }, f2: { n: 'Marlow', rel: 45, tem: 80, t: 10, bio: 'The somebody.' },
    alvarez: { n: 'Officer Alvarez', rel: 85, tem: 25, t: 20, kind: 'staff', bio: 'Fair. Do not mistake it for soft.' },
    briggs: { n: 'Officer Briggs', rel: 20, tem: 60, t: 15, kind: 'staff', bio: 'Always has something to sell.' },
    clerk: { n: 'Ms. Okafor', rel: 95, tem: 15, t: 20, kind: 'staff', bio: 'Runs the commissary window. Counts once.' },
    w0: { n: 'Pope', rel: 84, tem: 25, t: 15, bio: 'Leads the Sunday study. Hates owing.' },
    w1: { n: 'Little Ray', rel: 42, tem: 55, t: 20, bio: 'Always one store day away from being fine.' },
    w2: { n: 'Hutch', rel: 66, tem: 70, t: 10, bio: 'Old boxer. Bad elbow, long memory.' },
    w3: { n: 'Doc', rel: 78, tem: 15, t: 20, bio: 'Was a pharmacist. Keeps lists.' },
    w4: { n: 'Ocho', rel: 55, tem: 50, t: 15, bio: 'Eighth of nine kids. Shares everything, including yours.' },
    w5: { n: 'Preacher', rel: 30, tem: 20, t: 35, bio: 'Beautiful talker.' },
    w6: { n: 'Wendell', rel: 88, tem: 10, t: 15, bio: 'Folds his whites. Pays early.' },
    w7: { n: 'Smoke', rel: 25, tem: 75, t: 10, bio: 'Borrows angry.' },
    w8: { n: 'Tex', rel: 62, tem: 60, t: 15, bio: 'From Ohio.' },
    w9: { n: 'Junebug', rel: 48, tem: 30, t: 30, bio: 'Twenty-two. Cannot hold a soup overnight.' },
    w10: { n: 'Big Sal', rel: 74, tem: 45, t: 10, bio: 'Kitchen crew. Good for it when the kitchen is.' },
    w11: { n: 'Mouse', rel: 36, tem: 12, t: 20, bio: 'Hard to find when you are looking.' },
    w12: { n: 'Cricket', rel: 58, tem: 40, t: 25, bio: 'Talks through every movie.' },
    w13: { n: 'Officer Pruitt', rel: 60, tem: 50, t: 10, kind: 'staff', bio: 'New. Writes everything down.' },
    w14: { n: 'Officer Reyes', rel: 72, tem: 30, t: 15, kind: 'staff', bio: 'Two years from his pension.' },
    w15: { n: 'Lefty', rel: 70, tem: 40, t: 15, bio: 'B-Block. Steady hands. Men line up at his cell.' }, w16: { n: 'Rook', rel: 46, tem: 65, t: 10, bio: 'B-Block. Chess, and grudges.' }, w17: { n: 'Bishop', rel: 80, tem: 30, t: 15, bio: 'Runs the B-Block table. Hoe squad lead row.' },
    w18: { n: 'Cowboy', rel: 40, tem: 80, t: 10, bio: 'G4 for the third time.' }, w19: { n: 'Trey', rel: 55, tem: 55, t: 20, bio: 'Twenty-four. Fast talker, faster feet.' },
    w20: { n: 'Marcus', rel: 86, tem: 15, t: 20, bio: 'Dorm. Nine years without a case.' }, w21: { n: 'Pops', rel: 90, tem: 10, t: 25, bio: 'Dorm. Waters one tomato plant.' }, w22: { n: 'Ellis', rel: 64, tem: 25, t: 20, bio: 'Dorm. Studying for something.' },
    w23: { n: 'Officer Hale', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'A-Block floor. Remembers names.' },
    w24: { n: 'Officer Webb', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'Second tier. Always chewing something.' },
    w25: { n: 'Officer Cruz', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'Third tier. Quiet shoes.' },
    w26: { n: 'Officer Vance', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'B-Block floor. Searches everybody twice.' },
    w27: { n: 'Officer Boyd', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'B-Block, second tier.' },
    w28: { n: 'Officer Tran', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'The main hallway, end to end, all day.' },
    w29: { n: 'Officer Dunn', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'The dorm desk. Writes down where you go.' },
    w30: { n: 'Sergeant Mackey', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'Seg. Runs the extraction team.' },
    w31: { n: 'Officer Lopez', rel: 65, tem: 35, t: 10, kind: 'staff', bio: 'The yard fence.' },
    w32: { n: 'Paint', rel: 82, tem: 25, t: 20, bio: 'A-Block, second tier. Tattoos. Drew cartoons for a living once.' },
    w33: { n: 'Vaughn', rel: 40, tem: 80, t: 5, bio: 'Generous to new arrivals. Ask anybody what it costs.' }, w34: { n: 'Dutch', rel: 45, tem: 70, t: 5, bio: 'Stands where Vaughn tells him to.' }, w35: { n: 'Sims', rel: 65, tem: 25, t: 15, bio: 'New. First time down.' },
    w36: { n: 'Lonnie', rel: 60, tem: 35, t: 15, bio: 'W-22 most days. One more sleeve to finish.' }, w37: { n: 'Slim', rel: 72, tem: 30, t: 15, bio: 'E-22. Plays bones from breakfast to count.' }, w38: { n: 'Deuce', rel: 58, tem: 45, t: 15, bio: 'E-22. Owes Slim four thousand points.' }, w39: { n: 'Coach', rel: 86, tem: 25, t: 20, bio: 'W-24. A thousand push-ups a day.' },
    w40: { n: 'Professor', rel: 90, tem: 10, t: 20, bio: 'E-24. Has read everything twice.' }, w41: { n: 'Gus', rel: 84, tem: 20, t: 20, bio: 'W-33. Best cook on the block.' }, w42: { n: 'Mateo', rel: 80, tem: 15, t: 20, bio: 'E-33. Draws your people from a photograph.' }, w43: { n: 'Static', rel: 50, tem: 30, t: 15, bio: 'W-35. Headphones on. Knows every score.' },
    w44: { n: 'Reaper', rel: 45, tem: 85, t: 8, bio: 'G5, B-Block. Named himself.' }, w45: { n: 'Cheese', rel: 55, tem: 40, t: 15, bio: 'G5, B-Block. Sleeps through count.' }, w46: { n: 'Bam', rel: 60, tem: 75, t: 10, bio: 'G5, B-Block. Push-ups until the lights go out.' }, w47: { n: 'Solo', rel: 78, tem: 30, t: 12, bio: 'G5, B-Block. Prefers it in there.' },
    w48: { n: 'Old School', rel: 88, tem: 15, t: 20, bio: 'G5, B-Block. Down since 1991. Writes letters for other men.' }, w49: { n: 'Tick', rel: 28, tem: 60, t: 10, bio: 'G5, B-Block. Cannot stand still.' }, w50: { n: 'Jersey', rel: 52, tem: 55, t: 15, bio: 'G5, B-Block. From El Paso.' }, w51: { n: 'Whisper', rel: 70, tem: 20, t: 12, bio: 'G5, B-Block. You have to lean in.' },
    w52: { n: 'Nickels', rel: 96, tem: 15, t: 25, bio: 'Buys and sells soups at the store price. Never haggles.' },
  };
  const GOODS = {
    ramen: { n: 'Soups', one: 'soup', many: 'soups', v: 1, step: 1 }, cash: { n: 'Cash', v: 2, step: 5 },
    soap: { n: 'Soap', one: 'soap', many: 'soaps', v: 4, step: 1 }, stamps: { n: 'Mail supplies', one: 'mail set', many: 'mail sets', v: 6, step: 1 },
  };
  const RATE = { even: 0, std: 0.4, steep: 1 };
  const WEEK = ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

  G.Ledger = function (x, A) {
    const say = x.say, narr = x.narr, choose = x.choose, adj = x.adj, toast = x.toast, pick = x.pick, ui = A.ui;
    const L = {}, S = function () { return x.S(); };

    // ---------------------------------------------------------- the people
    function ensure() {
      const s = S();
      if (!s.men) s.men = {}; if (!s.loans) s.loans = []; if (s.word == null) s.word = 50; if (!s.loanId) s.loanId = 1;
      Object.keys(PEOPLE).forEach(function (k) {
        if (s.men[k]) return; const p = PEOPLE[k], j = p.kind ? 0 : Math.round((Math.random() - 0.5) * 20); // nobody is quite the same man in a new game
        const b = k === 'raymond' || k === 'nathan' ? s.bond[k] || 0 : 0;
        s.men[k] = { t: clamp(p.t + b, 0, 100), r: clamp(p.rel + j, 5, 95), seen: 0, deals: 0, met: false, hole: 0 };
      });
      return s;
    }
    const man = function (k) { return ensure().men[k]; };
    const name = function (k) { return PEOPLE[k].n; };
    const body = function (k) { return /^w\d/.test(k) ? G.walkers[+k.slice(1)] : G.npcs[k]; };
    const keyOf = function (c) { return c && c.lk; };
    const byName = function (n) { return Object.keys(PEOPLE).find(function (k) { return PEOPLE[k].n === n; }); };
    function trust(k, n, quiet) {
      const m = man(k), was = m.t; m.t = clamp(Math.round(m.t + n), 0, 100);
      if (!quiet && Math.abs(m.t - was) >= 3) toast(name(k) + (n > 0 ? ' trusts you more' : ' trusts you less'), n > 0 ? 'good' : 'bad');
    }
    const rely = function (k, n) { const m = man(k); m.r = clamp(m.r + n, 5, 95); };
    const word = function (n) { ensure(); S().word = clamp(S().word + n, 0, 100); if (Math.abs(n) >= 4) toast(n > 0 ? 'Your word is worth more' : 'Your word is worth less', n > 0 ? 'good' : 'bad'); };
    L.man = man; L.trust = function (k, n, q) { if (PEOPLE[k]) trust(k, n, q); }; L.byName = byName; L.keyOf = keyOf; L.meet = function (k) { man(k).met = true; };
    L.onFight = function (c) { const k = keyOf(c); if (k) { man(k).met = true; trust(k, -15); } };

    // name tags: same drawing in both looks
    function tagTex(text) {
      const c = document.createElement('canvas'); c.width = 384; c.height = 80; const g = c.getContext('2d');
      g.font = '700 44px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(text, 192, 42, 360); g.fillStyle = '#f3ecd8'; g.fillText(text, 192, 42, 360);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    Object.keys(PEOPLE).forEach(function (k) {
      const c = body(k); if (!c) return; c.lk = k;
      if (c.name !== name(k) && c.tag) { c.tag.material.map = tagTex(name(k)); c.tag.material.needsUpdate = true; }
      c.name = name(k);
      if (!c.tag) {
        c.tag = new T.Sprite(new T.SpriteMaterial({ map: tagTex(c.name), depthTest: false, transparent: true }));
        c.tag.scale.set(1.35, 0.28, 1); c.tag.renderOrder = 5; c.tag.visible = false; c.tag.position.y = (c.d && c.d.h || 1.82) + 0.24; c.g.add(c.tag);
      }
    });
    G.updates.push(function () {
      const s = S(); if (!s || !s.men) return; const p = G.player;
      G.walkers.forEach(function (w) { if (w.lk === 'w52') { w.tag.visible = w.root.visible && !p.y && G.roomAt(p.x, p.z) === G.roomAt(w.x, w.z) && Math.hypot(w.x - p.x, w.z - p.z) < 13; return; } w.tag.visible = w.root.visible && !!(s.men[w.lk] && s.men[w.lk].met) && Math.hypot(w.x - p.x, w.z - p.z) < 6; });
    });

    // --------------------------------------------------------------- goods
    const have = function (k) { return k === 'cash' ? S().money : S().inv[k]; };
    const fmt = function (k, n) { return k === 'cash' ? G.usd(n) : n + ' ' + (n === 1 ? GOODS[k].one : GOODS[k].many); };
    const owed = function (l) { return [l.n ? fmt(l.k, l.n) : '', l.x ? fmt('ramen', l.x) : ''].filter(Boolean).join(' and '); };
    const worth = function (l) { return l.n * GOODS[l.k].v + l.x; };
    function move(k, n) { if (!n) return; if (k === 'cash') x.cash(n); else { x.item(k, n); toast((n > 0 ? '+' : '−') + fmt(k, Math.abs(n)), n > 0 ? 'good' : 'bad'); } }
    // interest on soups and cash comes in kind; on soap and mail supplies it is paid in soups
    function terms(k, n, rate) { const i = Math.round(n * GOODS[k].v * RATE[rate]); return k === 'ramen' || k === 'cash' ? { n: n + i, x: 0 } : { n: n, x: i }; }
    const day = function (n) { return n === S().day ? 'today' : n === S().day + 1 ? 'tomorrow' : WEEK[(n + 4) % 7] + (n - S().day > 6 ? ', day ' + n : ''); };
    const dueIn = function (d) { const u = S().day + d; return u >= 14 && u <= 22 ? 23 : u; }; // nobody collects through a locked door
    const hash = function (k, salt) { const s = k + ':' + S().day + ':' + salt; let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h ^ h >>> 13) >>> 0) % 100; };
    const loan = function (k, dir) { return ensure().loans.find(function (l) { return l.who === k && l.dir === dir; }); };
    const drop = function (l) { const a = S().loans, i = a.indexOf(l); if (i >= 0) a.splice(i, 1); };
    const list = function (dir) { return ensure().loans.filter(function (l) { return l.dir === dir; }); };
    const closed = function () { return x.cur().lockdown || S().day === 14 || S().day < 3; };
    L.owedValue = function () { return list('in').reduce(function (t, l) { return t + worth(l); }, 0); };

    // the odds he pays on the day. There is always some chance he doesn't.
    function odds(k, v, rate) {
      const m = man(k);
      return clamp(0.02 + m.r * 0.0075 + m.t * 0.0022 + S().stats.rep * 0.0012 + (rate === 'even' ? 0.04 : rate === 'steep' ? -0.16 : 0) - Math.max(0, v / limit(k) - 0.5) * 0.25, 0.08, 0.93);
    }
    const limit = function (k) { const m = man(k); return 8 + m.r / 10 + m.t / 6; };
    const relWord = function (r) { return r >= 78 ? 'Solid' : r >= 60 ? 'Mostly good' : r >= 42 ? 'Shaky' : 'Bad'; };
    const riskWord = function (k, v, rate) {
      if (!man(k).seen) return 'Risk: unknown. Nobody has told you what his word is worth.';
      const p = odds(k, v, rate); return p >= 0.78 ? 'Risk: low. Never none.' : p >= 0.62 ? 'Risk: fair. He probably pays.' : p >= 0.45 ? 'Risk: high. Call it a coin flip.' : 'Risk: very high. Do not lend what you need.';
    };
    L.odds = odds;

    // An officer may see the hand-off. Returns true if the goods are gone.
    async function seen(k) {
      const p = 0.05 + 0.02 * S().loans.length + (k === 'cash' ? 0.04 : 0); if (Math.random() > p) return false;
      const o = pick(['alvarez', 'w13', 'w14']), m = man(o); m.met = true;
      await say(name(o), `Hands. Both of you. What was that?`);
      if (Math.random() < m.t / 90) { await say(name(o), `I didn't see it. I won't not see it twice.`); trust(o, -4, true); return false; }
      await narr(`Trading and trafficking. It goes in a bag, and the bag goes in a drawer.`); adj('heat', 5); trust(o, -4, true); return true;
    }

    // Choose one kind of goods and how many. cap is in soups' worth. foot(k, n) gives the lines, opts(k, n) the buttons.
    function goodsSheet(title, intro, cap, stock, foot, opts) {
      let k = Object.keys(GOODS).find(function (g) { return stock(g) >= GOODS[g].step && GOODS[g].v * GOODS[g].step <= cap; }), n = k ? (k === 'ramen' ? Math.min(5, stock(k), cap) : GOODS[k].step) : 0;
      return new Promise(function (res) {
        const draw = function () {
          ui.sheet(title); ui.line(intro);
          Object.keys(GOODS).forEach(function (g) {
            const o = GOODS[g], mine = stock(g); if (mine < o.step) return;
            const r = document.createElement('div'); r.className = 'srow'; r.appendChild(G.Art.icon(g)); const info = document.createElement('div'); info.className = 'sinfo';
            const b = document.createElement('b'); b.textContent = o.n; const sm = document.createElement('small'); sm.textContent = (g === 'cash' ? G.usd(mine) : mine) + ' available' + (o.v > 1 ? ' · worth ' + o.v + ' soups each' : ''); info.append(b, sm);
            const mk = function (t, d) { const q = document.createElement('button'); q.type = 'button'; q.className = 'q'; q.textContent = t; q.setAttribute('aria-label', (d > 0 ? 'more ' : 'less ') + o.n);
              q.onclick = function () { const c = (g === k ? n : 0) + d * o.step; if (c < 0 || c > mine || c * o.v > cap) return G.sfx.bad(); k = g; n = c; draw(); }; return q; };
            const q = document.createElement('span'); q.className = 'qty'; q.textContent = g === k ? (g === 'cash' ? '$' : '') + n : 0; r.append(info, mk('−', -1), q, mk('+', 1)); $('g-body').appendChild(r);
          });
          foot(n ? k : null, n).forEach(function (t, i) { ui.line(t, i ? 'g-line' : 'g-big'); });
          ui.buttons((n ? opts(k, n) : []).concat([{ id: 'no', t: 'Never mind' }])).then(function (id) { ui.closeSheet(); res(id === 'no' ? null : { k: k, n: n, rate: id }); });
        };
        draw();
      });
    }

    // ------------------------------------------------------------- lending
    async function lend(k, want) {
      const m = man(k), nm = name(k);
      if (m.r < 5 || loan(k, 'out')) return;
      if (!want && hash(k, 'need') >= 70) { await say(nm, pick([`I'm good today. Ask me tomorrow.`, `Don't need nothing I can't pay for. Not today.`])); return; }
      if (!Object.keys(GOODS).some(function (g) { return have(g) >= GOODS[g].step; })) { await narr(`You have nothing to lend.`); return; }
      const due = dueIn(2 + hash(k, 'due') % 4), cap = Math.floor(limit(k));
      const r = await goodsSheet('LEND TO ' + nm.toUpperCase(), 'He says he will have it back by ' + day(due) + '. He will take up to ' + cap + ' soups\' worth.', cap, have,
        function (g, n) { return g ? ['Lending ' + fmt(g, n), riskWord(k, n * GOODS[g].v, 'std') + ' Higher rates make it worse.'] : ['Pick something to lend']; },
        function (g, n) { return ['even', 'std', 'steep'].filter(function (q) { const t = terms(g, n, q); return q === 'even' || t.n + t.x > n; }).map(function (q) { return { id: q, t: { even: 'Even. ', std: 'Standard. ', steep: 'Two for one. ' }[q] + 'You get back ' + owed(Object.assign({ k: g }, terms(g, n, q))) }; }); });
      if (!r) return;
      if (r.rate === 'steep' && m.r > 62 && hash(k, 'steep') < m.r) { await say(nm, `Two for one? I'm hungry, I'm not stupid. Try somebody desperate.`); trust(k, -2, true); return; }
      move(r.k, -r.n);
      if (await seen(r.k)) return;
      const t = terms(r.k, r.n, r.rate);
      S().loans.push({ id: S().loanId++, dir: 'out', who: k, k: r.k, lent: r.n, n: t.n, x: t.x, rate: r.rate, due: due, ext: 0 });
      trust(k, r.rate === 'even' ? 6 : r.rate === 'std' ? 3 : -3);
      await say(nm, `${owed(S().loans[S().loans.length - 1])}, ${day(due)}. ${pick([`You got my word.`, `I'm good for it.`, `Don't come looking before then.`])}`);
      if (list('out').length === 1 && !S().flags.lentOnce) { S().flags.lentOnce = true; await narr(`Nothing is written down. That's the whole system: you remember, and he knows you remember.`); }
    }
    function receive(l, part) {
      const m = man(l.who); if (!part) { move(l.k, l.n); move('ramen', l.x); drop(l); m.deals++; m.seen = Math.max(m.seen, m.deals > 1 ? 2 : 1); return; }
      const n = l.k === 'soap' || l.k === 'stamps' ? 0 : Math.floor(l.n / 2), e = n ? 0 : Math.max(1, Math.floor(worth(l) / 2)); // half, in soups if the goods can't be split
      if (n) { move(l.k, n); l.n -= n; } else { move('ramen', e); l.x = Math.max(1, worth(l) - e); l.n = 0; }
    }
    async function paid(l, line) { await say(name(l.who), line); receive(l); trust(l.who, l.rate === 'even' ? 5 : 3); rely(l.who, 3); }
    async function gone(l) { const m = man(l.who); drop(l); m.seen = Math.max(m.seen, 1); m.deals++; rely(l.who, -4); }

    async function collect(k) {
      const l = loan(k, 'out'), nm = name(k), s = S(), m = man(k), tried = 'col_' + l.id, late = s.day > l.due;
      if (s.day < l.due) { await say(nm, `${day(l.due).replace(/^./, function (c) { return c.toUpperCase(); })}. That's what we said.`); return; }
      const c = await choose([
        { id: 'ask', t: `"${owed(l)}. It's time."`, if: !s.done[tried] }, { id: 'lean', t: 'Stand close and lean on him', if: !s.done[tried] },
        { id: 'half', t: 'Take half and call it square', if: worth(l) > 1 }, { id: 'time', t: 'Give him three more days', if: l.ext < 2 },
        { id: 'fight', t: 'Take it out of his hide (fight)' }, { id: 'let', t: 'Forget the debt' }, { id: 'no', t: 'Leave it for now' },
      ]);
      if (c === 'ask' || c === 'lean') s.done[tried] = true;
      if (c === 'ask') {
        if (Math.random() < odds(k, worth(l), l.rate) * 0.6) await paid(l, `Alright, alright. Count it.`);
        else { await say(nm, pick([`I ain't got it. You want to search me?`, `Store day. I swear on my mother.`, `What soups?`])); if (late) adj('rep', -1); m.seen = Math.max(m.seen, 1); }
      }
      if (c === 'lean') {
        trust(k, -8);
        if (Math.random() < 0.25 + (s.stats.rep + s.skill.str) / 260 + (50 - PEOPLE[k].tem) / 200) { await paid(l, `Okay. Okay! Take it.`); adj('rep', 2); trust(k, -4, true); }
        else if (Math.random() * 100 < PEOPLE[k].tem) { await narr(`He looks at your hands, then your feet, and decides.`); await fightFor(l); }
        else { await say(nm, `You going to do something, or you going to stand there?`); adj('rep', -2); }
      }
      if (c === 'half') {
        if (Math.random() < 0.8) { await say(nm, `Half I can do.`); receive(l, true); await gone(l); trust(k, 2); } else { await say(nm, `Half of nothing is nothing, Reed.`); m.seen = Math.max(m.seen, 1); }
      }
      if (c === 'time') { l.due = dueIn(3); l.ext++; await say(nm, `${day(l.due)}. That's real decent of you.`); trust(k, 4); if (l.ext > 1) adj('rep', -2); }
      if (c === 'fight') await x.spend(function () { return fightFor(l); });
      if (c === 'let') { await gone(l); await narr(`You tell him it's gone. He waits for the rest of the sentence. There isn't one.`); trust(k, 14); adj('rep', -2); adj('trust', 2); }
    }
    const foe = function (k) { return /^w/.test(k) ? A.foeWalker(body(k)) : A.foe(k); };
    async function fightFor(l) {
      const r = await A.fight(foe(l.who), { why: 'debt' });
      if (r === 'win') { await narr(`He pays from the floor.`); if (Math.random() < 0.6) receive(l); else { receive(l, true); await gone(l); await narr(`Half. It's all he had. It's all he was ever going to have.`); } }
      else if (r === 'lose') { await gone(l); await narr(`That was the last conversation about what he owes you.`); }
    }

    // ----------------------------------------------------------- borrowing
    async function borrow(k) {
      const m = man(k), nm = name(k), p = PEOPLE[k], s = S();
      if (p.kind !== 'shark' && (list('in').length >= 3 || s.word < 15)) { await say(nm, `You're into half the block, Reed. Fix that first.`); return; }
      if (p.kind !== 'shark' && m.t < 15) { await say(nm, `I don't know you like that.`); return; }
      const rate = p.kind === 'friend' ? 'even' : p.kind === 'shark' ? 'steep' : m.t >= 70 ? 'even' : 'std', due = dueIn(p.kind === 'friend' ? 7 : 4 + hash(k, 'bd') % 3);
      const cap = Math.floor(p.kind === 'shark' ? 20 : 3 + m.t / 6 + s.word / 10);
      const stock = function (g) { return g === 'ramen' || hash(k, 'has' + g) < 60 ? Math.floor(cap / GOODS[g].v / GOODS[g].step) * GOODS[g].step : 0; };
      const r = await goodsSheet('BORROW FROM ' + nm.toUpperCase(), 'He will carry you for up to ' + cap + ' soups\' worth, until ' + day(due) + '.', cap, stock,
        function (g, n) { return g ? ['You pay back ' + owed(Object.assign({ k: g }, terms(g, n, rate))), p.kind === 'friend' ? 'No interest. You would be spending something else.' : 'Miss the day and the number grows. Then somebody comes for it.'] : ['Pick something to borrow']; },
        function () { return [{ id: rate, t: 'Take it' }]; });
      if (!r) return;
      const t = terms(r.k, r.n, r.rate); s.loans.push({ id: s.loanId++, dir: 'in', who: k, k: r.k, lent: r.n, n: t.n, x: t.x, rate: r.rate, due: due, ext: 0 });
      await say(nm, p.kind === 'friend' ? `Pay me when you can. But pay me.` : `${owed(s.loans[s.loans.length - 1])}. ${day(due).replace(/^./, function (c) { return c.toUpperCase(); })}. I don't chase.`);
      if (await seen(r.k)) { await narr(`You never even got it to your locker. You still owe for it.`); return; }
      move(r.k, r.n);
    }
    const canPay = function (l) { return l.k === 'ramen' ? have('ramen') >= l.n + l.x : have(l.k) >= l.n && have('ramen') >= l.x; };
    async function repay(l) {
      const late = S().day > l.due; move(l.k, -l.n); move('ramen', -l.x); drop(l); man(l.who).deals++;
      if (late) { word(2); trust(l.who, 1); await say(name(l.who), `Late. But it's here.`); } else { word(6); trust(l.who, 7); adj('rep', 1); await say(name(l.who), pick([`Right on time. I'll remember it.`, `Didn't even have to ask. Look at you.`])); }
    }
    // hand over locker goods until the debt is covered
    async function strip(l) {
      let v = worth(l); const s = S(), got = [];
      [['ramen', 1], ['tuna', 3], ['soap', 4], ['coffee', 5], ['stamps', 6]].forEach(function (g) { let n = 0; while (v > 0 && s.inv[g[0]] > n) { n++; v -= g[1]; } if (n) { x.item(g[0], -n); got.push(n); } });
      if (v > 0 && s.money) { const c = Math.min(s.money, v); x.cash(-c); v -= c; }
      return v <= 0;
    }
    async function overdue(l) {
      const k = l.who, nm = name(k), s = S(), p = PEOPLE[k];
      if (p.kind === 'friend') { await narr(`${nm} doesn't mention the ${owed(l)}. You both notice him not mentioning it.`); trust(k, -5); s.bond[k] = Math.max(-20, s.bond[k] - 2); word(-3); if (s.day - l.due >= 5) { drop(l); await say(nm, `Forget it. I should have known better.`); s.bond[k] = Math.max(-20, s.bond[k] - 8); trust(k, -10); } return; }
      word(-4); await say(p.kind === 'shark' ? 'Tiny' : nm, p.kind === 'shark' ? `Dee sent me. ${owed(l)}. Now.` : `${owed(l)}. You said a day, and the day came.`);
      const c = await choose([
        { id: 'pay', t: `Pay the ${owed(l)}`, if: canPay(l) }, { id: 'strip', t: 'Open your locker and let him take it in goods' },
        { id: 'time', t: 'Ask for three more days (the number grows)', if: !l.ext }, { id: 'no', t: `"I'm not paying." (fight)` },
      ]);
      if (c === 'pay') await repay(l);
      if (c === 'strip') { if (await strip(l)) { drop(l); await narr(`He counts out loud, so the tier can hear it. You're square.`); trust(k, -3); } else { drop(l); await narr(`He takes all of it and it still isn't enough. He makes up the difference with his hands.`); adj('health', -10); adj('rep', -3); trust(k, -8); } }
      if (c === 'time') { const v = Math.ceil(worth(l) * 0.4); if (l.k === 'ramen' || l.k === 'cash') l.n += v; else l.x += v; l.ext++; l.due = dueIn(3); await say(p.kind === 'shark' ? 'Tiny' : nm, `Then it's ${owed(l)}. ${day(l.due)}. There isn't another one after that.`); }
      if (c === 'no') {
        const r = await A.fight(foe(p.kind === 'shark' ? 'tiny' : k), { why: 'debt' }); word(-10); trust(k, -20);
        if (r === 'win') { drop(l); await narr(`Nobody will ask you for it again. Nobody will lend to you for a while, either.`); if (k === 'cutter' || /^row/.test(k)) s.flags.enemy = true; }
        else if (r === 'lose') { await strip(l); drop(l); await narr(`When you get back to your cell, your locker has already been settled.`); }
      }
    }

    // ----------------------------------------------------- talking to a man
    // extra lines for anyone's conversation menu; open() runs whichever was picked
    L.opts = function (k) {
      if (!PEOPLE[k] || PEOPLE[k].kind === 'staff') return []; if (closed()) return A.tier.opts(k); // an errand can still be handed in
      const o = loan(k, 'out'), i = loan(k, 'in'), a = A.crews.opts(k).concat(A.store.opts(k), A.blood.opts(k), A.snitch.opts(k), A.prey.opts(k), A.tier.opts(k), A.heart.opts(k), A.eyes.opts(k));
      if (o) a.push({ id: 'L_col', t: S().day >= o.due ? `"You owe me ${owed(o)}."` : `Ask about the ${owed(o)} he owes (due ${day(o.due)})` });
      if (i) a.push({ id: 'L_pay', t: canPay(i) ? `Pay back the ${owed(i)}` : `You owe him ${owed(i)} (due ${S().day > i.due ? 'already' : day(i.due)})` });
      if (!o) a.push({ id: 'L_lend', t: 'Offer him a loan' }); if (!i) a.push({ id: 'L_bor', t: 'Ask to borrow' });
      if (!S().done.askedRound && ['raymond', 'nathan', 'dom2'].indexOf(k) >= 0) a.push({ id: 'L_word', t: 'Ask whose word is good' });
      return a;
    };
    L.open = async function (k, c) {
      if (c === 'L_col') await collect(k); if (c === 'L_lend') await lend(k); if (c === 'L_bor') await borrow(k);
      if (c === 'L_pay') { const l = loan(k, 'in'); if (canPay(l)) await repay(l); else await say(name(k), `Then why are you talking to me about it?`); }
      if (c === 'L_word') await askRound(k);
      if (c === 'R_wire') { await A.snitch.wire(k); return true; } if (/^H_/.test(c)) { await A.heart.act(k, c); return true; } if (/^E_/.test(c)) { await A.eyes.act(k, c); return true; } if (/^T_/.test(c)) { await A.tier.act(k, c); return true; } if (/^P_/.test(c)) { await A.prey.open(k, c); return true; } if (/^B_/.test(c)) { await A.blood.open(k, c); return true; } if (/^G_/.test(c)) { await A.store.act(k, c); return true; } if (/^K_/.test(c)) return A.crews.open(k, c); return /^L_/.test(c);
    };
    L.nameOf = name; L.keys = function () { ensure(); return Object.keys(PEOPLE); }; L.temper = function (k) { return PEOPLE[k] ? PEOPLE[k].tem : 0; }; L.rename = function (k, n) { PEOPLE[k].n = n; };
    async function askRound(k) {
      const u = Object.keys(PEOPLE).filter(function (q) { return q !== k && !PEOPLE[q].kind && !man(q).seen && !/^f\d/.test(q) && (q !== 'duke' || S().day >= 180); });
      if (!u.length) { await say(name(k), `You know everybody I know.`); return; }
      u.sort(function (a, b) { return man(b).met - man(a).met || hash(a, 'o') - hash(b, 'o'); });
      ui.sheet('WHOSE WORD IS GOOD?'); ui.line('One name a day. Ask more than that and people start asking why.');
      const id = await ui.buttons(u.slice(0, 6).map(function (q) { return { id: q, t: name(q) + (man(q).met ? '' : ' (you have not met)') }; }).concat([{ id: 'no', t: 'Never mind' }])); ui.closeSheet();
      if (id === 'no') return; S().done.askedRound = true; const m = man(id); m.seen = 1;
      await say(name(k), { Solid: `${name(id)}? If he says a day, that's the day.`, 'Mostly good': `${name(id)} pays. Sometimes you have to stand near him first.`, Shaky: `${name(id)} means it when he says it. That's not the same as paying.`, Bad: `${name(id)}? Call it a gift and save yourself the walk.` }[relWord(m.r)]);
    }

    // a man comes to you
    const askers = function () { return Object.keys(PEOPLE).filter(function (k) { return /^w/.test(k) && !PEOPLE[k].kind && !loan(k, 'out') && man(k).hole <= S().day; }); };
    L.canAsk = function () { return !closed() && (S().inv.ramen >= 2 || S().money >= 5 || S().inv.soap > 0 || S().inv.stamps > 0) && askers().length > 0; };
    L.ask = async function () {
      const k = pick(askers()), nm = name(k); man(k).met = true;
      await say(nm, pick([`Reed. You got anything you can spare till I'm right?`, `I'm short. You know how it is. I'd owe you.`, `Heard you keep a decent locker. I could use some help.`]));
      const c = await choose([{ id: 'y', t: 'Hear him out' }, { id: 'g', t: `Give him two soups. "It's not a loan."`, if: S().inv.ramen >= 2 }, { id: 'n', t: `"I don't lend. Nothing personal."` }]);
      if (c === 'y') await lend(k, true); if (c === 'g') { move('ramen', -2); trust(k, 9); adj('trust', 1); } if (c === 'n') { await say(nm, `Can't blame a man for asking.`); trust(k, -1, true); }
    };

    // --------------------------------------------------------- every morning
    L.dayCast = function () {
      ensure(); A.prey.state(); A.prey.dress(); const d = S().day;
      G.walkers.forEach(function (w) { if (man(w.lk).hole > d) { w.g.visible = false; if (w.on) w.on = false; } });
      ['rowA', 'rowB', 'f1', 'f2'].forEach(function (k) { G.npcs[k].known = man(k).met; });
      ['raymond', 'nathan', 'alvarez', 'briggs', 'cutter', 'duke', 'dee', 'dom2', 'tiny'].forEach(function (k) { if (G.npcs[k].known) man(k).met = true; });
    };
    L.morning = async function () {
      if (closed()) return; const s = ensure(), d = s.day;
      const out = list('out').filter(function (l) { return d >= l.due && man(l.who).hole <= d; });
      for (const l of out) {
        const k = l.who, m = man(k), nm = name(k), p = odds(k, worth(l), l.rate);
        if (Math.random() < (d === l.due ? p : p * p * 0.15)) { await narr(`${nm} is at your bars before chow.`); await paid(l, pick([`${owed(l)}. Count it.`, `Told you ${WEEK[(l.due + 4) % 7]}.`, `Here. We're square.`])); continue; }
        if (d === l.due) {
          const q = Math.random();
          if (q < 0.14 && /^w/.test(k)) { m.hole = dueIn(5 + (Math.random() * 3 | 0)); l.due = m.hole; body(k).g.visible = false; await narr(`${nm} went to the hole last night. So did the ${owed(l)} he owes you. Back ${day(m.hole)}, they say.`); rely(k, -2); }
          else if (q < 0.14 + m.r / 350 && worth(l) > 2) { await say(nm, `Here's half. I'll have the rest. I will.`); receive(l, true); l.due = dueIn(2); l.ext++; }
          else if (q > 0.88 && k !== 'raymond' && k !== 'nathan') { await narr(`Somebody hit ${nm}'s locker overnight. Everything he had, including what was yours. He looks sorry. He looks relieved, too.`); await gone(l); adj('mind', -2); }
          else { await narr(`${nm} owes you ${owed(l)} today. He hasn't come by.`); rely(k, -2); }
        } else if (d - l.due >= 10) { await narr(`You stop counting on the ${owed(l)} from ${nm}. So does everyone who was watching.`); await gone(l); adj('rep', -2); }
        else if (d - l.due === 2) { await narr(`${nm} is two days late, and people know it. A man who doesn't collect gets asked for more.`); adj('rep', -2); }
      }
      for (const l of list('in')) { if (S().stats.health <= 0) return; if (d === l.due) x.caption('You owe ' + name(l.who) + ' ' + owed(l) + ' today. Go find him.', 6500); else if (d > l.due) await overdue(l); }
      if (d % 7 === 3 && list('out').length >= 4) {
        await say('Tiny', `Dee hears you're running a store. There's one store on this block.`);
        const c = await choose([{ id: 'a', t: 'Pay Dee his cut (4 soups)', if: s.inv.ramen >= 4 }, { id: 'b', t: `"Then he should have better prices."` }, { id: 'c', t: `"I'm just helping people out."` }]);
        if (c === 'a') { move('ramen', -4); trust('dee', 5); } if (c === 'b') { adj('rep', 3); trust('dee', -10); trust('tiny', -6, true); if (Math.random() < 0.5) { await narr(`Tiny has been hoping you'd say that.`); await A.fight(A.foe('tiny'), { why: 'debt' }); } }
        if (c === 'c') { await narr(`He helps himself to your locker on the way out.`); const n = Math.min(s.inv.ramen, 6); if (n) move('ramen', -n); adj('rep', -2); }
      } else if (Math.random() < 0.2 && L.canAsk()) await L.ask();
    };
    // shown under the day's objectives
    L.today = function () {
      if (!S().loans || closed()) return []; const d = S().day;
      return S().loans.filter(function (l) { return d >= l.due && man(l.who).hole <= d; }).map(function (l) { return l.dir === 'out' ? 'Collect ' + owed(l) + ' from ' + name(l.who) : 'Pay ' + name(l.who) + ' ' + owed(l) + (d > l.due ? ' (late)' : ''); });
    };
    // places for the "things to do" arrow; the arrow follows the man
    L.places = function () {
      if (closed()) return []; const d = S().day;
      return ensure().loans.filter(function (l) { return (l.dir === 'in' || d >= l.due) && body(l.who).g.visible; }).slice(0, 5).map(function (l) { return { t: (l.dir === 'out' ? 'Collect from ' : 'Pay back ') + name(l.who), to: body(l.who) }; });
    };

    // --------------------------------------------------- the people sheet
    L.show = async function () {
      const s = ensure(), d = s.day; ui.sheet('PEOPLE AND DEBTS'); $('g-body').className = 'ledger';
      const el = function (tag, cls, text) { const e = document.createElement(tag); e.className = cls || ''; if (text != null) e.textContent = text; return e; };
      const head = function (t) { $('g-body').appendChild(el('h4', '', t)); };
      const bar = function (label, v, text) { const r = el('div', 'lbar'); r.append(el('span', '', label)); const i = el('i'), b = el('b'); b.style.width = (v == null ? 0 : v) + '%'; i.append(b); r.append(i, el('span', 'v', text != null ? text : Math.round(v))); return r; };
      const debts = function (dir, none) {
        const a = list(dir); if (!a.length) { ui.line(none); return; }
        a.forEach(function (l) { const r = el('div', 'debt' + (d > l.due ? ' late' : '')); const h = man(l.who).hole > d; r.append(el('b', '', name(l.who)), el('span', '', owed(l)), el('em', '', h ? 'in the hole' : d > l.due ? (d - l.due) + (d - l.due === 1 ? ' day late' : ' days late') : 'due ' + day(l.due))); $('g-body').appendChild(r); });
      };
      head('Owed to you'); debts('out', 'Nobody owes you anything.');
      head('You owe'); if (list('in').length || !s.debt) debts('in', 'You don\'t owe anybody.'); if (s.debt) ui.line('Dee\'s table: ' + s.debt + ' soups. Tiny collects Fridays.');
      $('g-body').appendChild(bar('Your word', s.word)); ui.line('Pay on time and it rises. It decides who lends to you, and how much.');
      head('How they see you'); const me = A.eyes.my(); $('g-body').appendChild(el('p', 'seen ' + me, A.eyes.WORD[me])); ui.line(A.eyes.line());
      head('People');
      const ks = Object.keys(PEOPLE).filter(function (k) { return s.men[k].met; }).sort(function (a, b) { return s.men[b].t - s.men[a].t; });
      if (!ks.length) ui.line('You don\'t know anybody yet. Walk up and talk.');
      ks.forEach(function (k) {
        const m = s.men[k], c = el('div', 'man'); const sn = el('b', '', name(k)); if (A.eyes.isMan(k) && A.eyes.seen(k) !== 'none') sn.append(' ', el('span', 'seen ' + A.eyes.seen(k), A.eyes.WORD[A.eyes.seen(k)] + (A.eyes.state().wing[k] ? ', protected by you' : ''))); c.append(sn, el('small', '', PEOPLE[k].bio + (m.hole > 9000 ? ' Dead.' : m.hole > 7000 ? ' Gone.' : m.hole > d ? ' In the hole.' : '')));
        c.append(bar('Trust', m.t), m.seen > 1 ? bar('Reliability', m.r) : m.seen ? bar('Reliability', [20, 50, 68, 87][['Bad', 'Shaky', 'Mostly good', 'Solid'].indexOf(relWord(m.r))], relWord(m.r)) : bar('Reliability', null, 'Unknown'), bar('Temper', PEOPLE[k].tem)); $('g-body').appendChild(c);
      });
      const left = Object.keys(PEOPLE).length - ks.length; if (left && ks.length) ui.line(left + ' more you haven\'t met.');
      await ui.buttons([{ id: 'ok', t: 'Close' }]); $('g-body').className = ''; ui.closeSheet();
    };
    L._ = { collect: collect, lend: lend, borrow: borrow, terms: terms, owed: owed, overdue: overdue, list: list, PEOPLE: PEOPLE };
    return L;
  };
})();

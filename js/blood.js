/* LIFE SENTENCE — weapons, attacks and what comes after. A shank here is a story object with a price and a risk;
   nothing says what it is made of or how. The weight is on the consequences: investigations, revenge, trials, sleep. */
(function () {
  'use strict';
  const G = window.G, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  G.Blood = function (x, A) {
    let fem = false; const isF = function (n) { const w = G.walkers.find(function (q) { return q.name === n; }); return !!(w && w.fem); }; const S = x.S, B = {}, narr = function (t) { return x.narr(fem ? G.she(t) : t); }, say = x.say, choose = x.choose, adj = x.adj, p = G.player;
    const st = B.state = function () { const s = S(); return s.blood || (s.blood = { dead: {}, kills: 0, hurt: 0, inq: null, proven: 0, flag: false, trial: 0, last: 0, foe: null, known: 0 }); };
    const crew = function () { return A.crews.state(); }, stash = function () { return crew().stash; }, day = function () { return S().day; }, name = function (k) { return A.ledger.nameOf(k); };
    B.armed = function () { return !!S().done.armed && stash().shank > 0; };
    B.lose = function () { stash().shank = Math.max(0, stash().shank - 1); S().done.armed = false; };
    B.dead = function (k) { return !!st().dead[k]; };
    const same = function (w) { return w.g.visible && Math.abs((w.y || 0) - p.y) < 1.2; };
    const eyesOn = function (t) { return G.walkers.filter(function (w) { return w !== t && !w.guard && same(w) && Math.hypot(w.x - p.x, w.z - p.z) < 9; }).length; };
    const badge = function (t) { let m = 99; G.walkers.forEach(function (w) { if (w !== t && w.guard && same(w)) m = Math.min(m, Math.hypot(w.x - p.x, w.z - p.z)); }); return m; };

    // ------------------------------------------------------------- the menus
    B.opts = function (k) {
      const w = /^w/.test(k) ? G.walkers[+k.slice(1)] : null, a = []; if (!x.cur().free) return a; if (w && !w.guard && !w.behind && B.armed()) a.push({ id: 'B_hit', t: 'Use the shank on him' });
      if ((w && !w.guard || k === 'cutter') && !st().job && (A.ledger.temper(k) >= 60 || isLead(k))) a.push({ id: 'B_hire', t: '"I need somebody handled." (pay or use your pull)' }); if (w && !w.guard && fallable()) a.push({ id: 'B_fall', t: '"I need you to take the blame for something."' }); return a;
    };
    B.open = async function (k, c) { if (c === 'B_hit') await B.act(k); if (c === 'B_hire') await hire(k); if (c === 'B_fall') await B.fall(k); };

    // ------------------------------------------ having somebody else do it
    const isLead = function (k) { const q = A.crews.of(k); return !!q && A.crews.data[q].lead === k; }, mineQ = function (k) { const q = A.crews.of(k); return !!q && q === crew().in; }, rankOf = function (k) { return mineQ(k) ? crew().rank : 0; };
    const picks = function (not) { return G.walkers.filter(function (w) { return !w.guard && w.lk && w.lk !== not && w.lk !== 'w52' && A.ledger.man(w.lk).met && !B.dead(w.lk) && A.ledger.man(w.lk).hole <= day(); }); };
    const pickMan = async function (title, line, list) { A.ui.sheet(title); A.ui.line(line); const r = await A.ui.buttons(list.map(function (l) { return { id: l[0], t: l[1] }; }).concat([{ id: 'no', t: 'Never mind' }])); A.ui.closeSheet(); return r; };
    async function hire(k) {
      const N = name(k), q = A.crews.of(k), m = S().men[k], b = st(); if (q === 'deacons') { await say(N, `No. And I'm going to forget you asked me that, because I'd have to do something about it.`); return; }
      await say(N, x.pick([`Handled how?`, `Say a name. Quietly.`, `Everybody wants somebody handled. Not everybody can afford it.`]));
      const cops = G.walkers.filter(function (w) { return w.route && A.ledger.man(w.lk).met && !(crew().cops[w.name] && crew().cops[w.name].gone); }).slice(0, 4), list = picks(k).filter(function (w) { return !q || A.crews.of(w.lk) !== q; }).slice(0, 12).map(function (w) { return [w.lk, w.name]; }).concat(cops.map(function (w) { return [w.lk, w.name + ' (staff)']; })); if (!list.length) { await narr(`You don't know enough people to want one of them gone.`); return; }
      const t = await pickMan('WHO?', 'He waits. Whatever name you say, you can\'t unsay it.', list); if (t === 'no') { await say(N, `That's what I thought.`); return; }
      const staff = G.walkers[+t.slice(1)].guard, rep = S().stats.rep, rk = rankOf(k), c1 = staff ? 160 : 50, c2 = 150, big = rep >= 75 || rk >= 3, some = rep >= 55 || rk >= 2;
      const c = await choose([{ id: 'hp', t: 'Hurt him: pay $' + c1, if: S().money >= c1 }, { id: 'hf', t: 'Hurt him: use your pull', if: staff ? big : some }, { id: 'kp', t: 'Kill him: pay $' + c2, if: !staff && S().money >= c2 }, { id: 'kf', t: 'Kill him: use your pull', if: !staff && big }, { id: 'no', t: 'Take it back' }]); if (c === 'no') { await say(N, (S().money < c1 && !some) ? `Come back when you've got $${c1} or a name that scares people.` : `Then don't waste my time.`); return; }
      const pull = c[1] === 'f', kill = c[0] === 'k'; if (pull) { if (rk >= 2) crew().std[crew().in] = Math.max(16, crew().std[crew().in] - (kill ? 22 : 10)); else adj('rep', kill ? -14 : -7); } else x.cash(kill ? -c2 : -c1);
      b.job = { by: k, k: t, kill: kill, staff: staff, due: day() + 1 + (Math.random() * 3 | 0) }; adj('mind', kill ? -8 : -3); await say(N, pull ? `For you? Yeah. Don't be anywhere near it.` : `You'll hear about it. Don't come talk to me after.`); x.objectives();
    }
    async function jobDone() {
      const b = st(), j = b.job, d = day(), m = S().men[j.by], by = name(j.by), who = name(j.k), roll = Math.random(); if (!B.dead(j.by) && j.k && !B.dead(j.k) && A.ledger.man(j.k).hole > d) { j.due = d + 2; return; } b.job = null; x.objectives(); if (B.dead(j.by) || B.dead(j.k)) return;
      if (roll < (100 - m.r) / 260) { await narr(`Three days, and ${who} is still walking around, laughing at something. ${by} won't look at you. You paid for a story he was never going to tell.`); A.ledger.trust(j.by, -15); return; }
      const w = G.walkers[+j.k.slice(1)], q = A.crews.of(j.k), miss = Math.random() < 0.17;
      if (miss) { await narr(`It went wrong. ${who} was faster than he looked, and ${by} ran his mouth while he was swinging. "This is from" and then your name.`); if (!j.staff) { S().men[j.k].t = 0; b.foe = q || 'friends'; b.last = Math.min(b.last || d, d - 2); if (q && q !== crew().in) crew().std[q] = Math.min(crew().std[q], 5); } caught(j, 50); return; }
      if (j.staff) { const c = crew(); c.cops[w.name] = Object.assign(c.cops[w.name] || { r: 0 }, { gone: true, on: false, load: null, back: d + 9 }); w.g.visible = false; if (w.on != null) w.on = false; await narr(`Every radio on the unit goes off at once. Somebody caught ${who} on the stairs. He'll live. The whole block spends the day face down on the floor, and you were on your bunk the entire time, exactly as planned.`); adj('heat', 6); adj('mind', -5); b.ordered = (b.ordered || 0) + 1; caught(j, 45); if (S().stats.health > 0 && Math.random() < 0.5) await A.crews.shakedown(); return; }
      b.ordered = (b.ordered || 0) + 1; remove(j.k, j.kill); if (j.kill) { b.kills++; adj('mind', -9); } b.known = clamp(b.known + (j.kill ? 18 : 8), 0, 100); if (q && q !== crew().in) crew().std[q] = Math.max(0, crew().std[q] - 10); if (Math.random() < 0.3) { b.foe = q || 'friends'; b.last = d; }
      await narr(j.kill ? `They find ${who} before breakfast. You hear it the way everybody hears it, passed down the tier from cell to cell. You put on a surprised face. You practiced it.` : `${who} went out on a stretcher last night, holding his own jaw. Nobody saw a thing. ${by} nods at you across the chow hall, once.`); caught(j, j.kill ? 42 : 26);
    }
    // the man you sent may be caught, and may talk
    function caught(j, ev) { if (Math.random() > 0.5) return; const m = S().men[j.by]; if (/^w/.test(j.by)) { away(j.by, j.kill ? 60 : 18); } x.caption(name(j.by) + ' got caught. Now it depends on what he says.', 6000); if (Math.random() * 100 < 62 - m.t / 3 - m.r / 4 && !st().inq) open(j.k, j.staff ? 'staff' : j.kill ? 'killed' : 'hurt', ev); }
    const away = function (k, n) { const w = G.walkers[+k.slice(1)]; S().men[k].hole = day() + n; w.g.visible = false; if (w.on) w.on = false; };
    const remove = function (k, dead) { if (dead) { st().dead[k] = day(); away(k, 9999); S().men[k].hole = 9999; if (S().loans) S().loans = S().loans.filter(function (l) { return l.who !== k; }); } else { away(k, 9 + (Math.random() * 8 | 0)); S().men[k].t = Math.max(0, S().men[k].t - 5); } A.crews.dress(); };

    // ------------------------------------------- somebody else's name on it
    const CARRY = /Contraband|contraband|weapon$|Tattoo|Excess|Trafficking|Fishing/;
    const lastCase = function () { return A.custody.data().cases.filter(function (c) { return !c.used && CARRY.test(c.t) && c.t !== 'Assault with a weapon' && day() - c.d < 15; }).pop(); }; const fallable = B.fallable = function () { return !!(st().inq || lastCase()); };
    B.fall = async function (k) {
      const N = name(k), m = S().men[k], b = st(), cs = lastCase(), i = b.inq; await say(N, `Take what for you?`);
      const w = i && cs ? await choose([{ id: 'i', t: 'What happened to ' + name(i.k) }, { id: 'c', t: 'My case: ' + cs.t.toLowerCase() }, { id: 'no', t: '"Nothing. Forget it."' }]) : i ? 'i' : 'c'; if (w === 'no') return;
      if (A.crews.of(k) === 'deacons') { await say(N, `I'll carry your groceries. I won't carry your sins.`); return; } if (m.t < 12) { await say(N, `I don't even like you.`); return; }
      const kill = w === 'i' && i.kind === 'killed', cost = w === 'c' ? 12 + cs.s * 14 : kill ? 180 : i.kind === 'staff' ? 220 : 70, off = m.t >= 60 ? 0.7 : 1, price = Math.round(cost * off), can = rankOf(k) >= 2 && !isLead(k) || m.t >= 75 && S().stats.rep >= 45, soups = price * 2;
      await say(N, kill ? `That's a life sentence. Lucky for you I've already got one. I've got two, actually. The third one's going to cost you.` : w === 'c' ? `So it was mine the whole time. How much was it mine for?` : `That's years, man. That's real years.`);
      const c = await choose([{ id: 'pay', t: 'Pay him $' + price, if: S().money >= price }, { id: 'soup', t: 'Pay him ' + soups + ' soups', if: S().inv.ramen >= soups }, { id: 'pull', t: rankOf(k) >= 2 ? 'Tell him it isn\'t a question (use your rank)' : 'Call in everything he owes you (use your pull)', if: can }, { id: 'no', t: '"Never mind."' }]);
      if (c === 'no') { if (S().money < price && !can) x.caption('You need $' + price + ', or enough pull that he can\'t say no.', 5000); return; } if (c === 'pay') x.cash(-price); if (c === 'soup') x.item('ramen', -soups); if (c === 'pull') { A.ledger.trust(k, -22); if (rankOf(k) >= 2) crew().std[crew().in] = Math.max(16, crew().std[crew().in] - 10); }
      b.fell = (b.fell || 0) + 1; adj('mind', kill ? -10 : w === 'c' ? -2 : -6);
      if (w === 'c') { const q = A.custody.data(); cs.used = 1; if (q.lv === 'SEG') q.until = Math.min(q.until, day() + 1); else q.next = null; adj('heat', -5); away(k, 3 + cs.s * 3); await narr(`"It was mine," he tells the sergeant, bored, as if he's reading it off a cereal box. The sergeant looks at him, and then at you, and writes down what he was told.${q.lv === 'SEG' ? ' They\'ll let you out in the morning.' : ''}`); }
      else { b.inq = null; adj('heat', -10); away(k, kill ? 400 : 70); (b.owe = b.owe || []).push({ k: k, v: i.k, kind: i.kind, next: day() + 7, n: 0 }); await narr(`He asks for the investigators himself. He tells it well. He even gets the part about the stairs right. They walk him past your cell in chains, and he winks at you, and that is somehow the worst thing that has happened all year.`); await narr(`He'll need money on his books every week for a while. If he feels forgotten, he might remember things differently.`); }
      x.hud(); x.objectives();
    };
    // from behind a door you send word instead
    B.fallMenu = async function () { const list = picks().filter(function (w) { return A.ledger.man(w.lk).t >= 12 && A.crews.of(w.lk) !== 'deacons'; }).slice(0, 10).map(function (w) { return [w.lk, w.name]; }); if (!list.length) { await narr(`You can't think of one man who'd do that for you.`); return; } const k = await pickMan('WHO WOULD CARRY IT?', 'A note goes down the run, and an answer comes back.', list); if (k !== 'no') await B.fall(k); };
    async function upkeep() {
      const b = st(); for (const o of (b.owe || []).slice()) {
        if (day() < o.next) continue; const N = name(o.k), m = S().men[o.k]; await narr(`A note from ${N}, in seg, on the back of a lunch menu. "Still holding it for you. Books are light."`);
        const c = await choose([{ id: 'p', t: 'Send him $15', if: S().money >= 15 }, { id: 'c', t: 'Have your crew look after him', if: crew().rank >= 2 }, { id: 'n', t: 'Don\'t answer' }]); if (c === 'p') x.cash(-15); if (c === 'c') crew().std[crew().in] = Math.max(16, crew().std[crew().in] - 4); o.next = day() + 7; o.n++;
        if (c === 'n') { m.t = Math.max(0, m.t - 20); if (Math.random() * 100 < 105 - m.r) { b.owe.splice(b.owe.indexOf(o), 1); m.hole = day() + 3; if (b.inq) { b.inq.ev = Math.min(95, b.inq.ev + 30); } else open(o.v, o.kind, 72); await narr(`Two days later he asks for the investigators again. This time he tells it the way it really happened.`); continue; } }
        if (o.n >= 4) { b.owe.splice(b.owe.indexOf(o), 1); await narr(`${N} was sentenced over a video screen this week. It's his now, for good. You don't have to send anything anymore, and you find that you keep thinking about it.`); }
      }
    }
    B.act = async function (k) {
      const w = G.walkers[+k.slice(1)], n = eyesOn(w), o = badge(w), q = A.crews.of(k);
      await narr(`${name(k)} is talking. You aren't listening. ${o < 11 ? 'There is an officer close enough to hear a shoe squeak.' : n > 4 ? `There are ${n} men who would have to see nothing.` : n ? 'Hardly anybody is looking this way.' : 'Nobody is looking. Nobody at all.'}`);
      const c = await choose([{ id: 'n', t: 'Keep your hand in your pocket and walk on' }, { id: 'y', t: 'Do it' }]); if (c !== 'y') { await narr(`Your hand is shaking. He never knows.`); return; }
      const h = await A.meter({ title: 'NOW', tip: 'Press in the yellow.', label: 'Now', tries: 3, zone: 0.2, speed: 3.5, good: 'Closer.', bad: 'He shifts his weight.' });
      if (h === 0) { await say(name(k), `What's in your hand? What's in your hand!`); await A.fight(A.foeWalker(w), { why: 'debt' }); if (!st().inq) open(k, 'tried', 30 + n * 5); return; }
      let dead = false; if (h >= 2) { await narr(`He goes down on one knee, looking surprised more than anything.`); const e = await choose([{ id: 's', t: 'Stop. Walk away.' }, { id: 'k', t: 'Finish it' }]); dead = e === 'k'; } else await narr(`He twists. It catches him along the ribs, and he's gone, yelling.`);
      await after(k, dead, { seen: n, badge: o < 11 }); if (q && q !== crew().in) crew().std[q] = Math.min(crew().std[q], dead ? 0 : 8);
    };
    // a fight in which the shank came out
    B.fight = async function (c, won) { const k = c.lk || c.id; if (c.guard || c.route) return B.officerHurt(c.name, won && Math.random() < 0.35); if (!won) { open(k, 'hurt', 70); return; } const dead = Math.random() < 0.4; await narr(dead ? `He doesn't get up. The circle understands it before you do. Then there isn't a circle.` : `He's holding his side, and there's a lot of it. Somebody is shouting for a nurse.`); await after(k, dead, { seen: 9, badge: false }); };

    async function after(k, dead, o) {
      const b = st(), m = S().men[k], d = day(), npc = !/^w/.test(k); b.last = d; const w = npc ? null : G.walkers[+k.slice(1)];
      if (dead && !npc) { b.dead[k] = d; b.kills++; m.hole = 9999; if (S().loans) S().loans = S().loans.filter(function (l) { return l.who !== k; }); } else { b.hurt++; if (m) { m.hole = d + 9 + (Math.random() * 8 | 0); m.t = 0; } } if (w) { w.g.visible = false; if (w.on) w.on = false; } A.crews.dress();
      const q = A.crews.of(k); b.foe = q || 'friends'; b.known = clamp(b.known + (dead ? 40 : 18), 0, 100); A.snitch.talk(dead ? -30 : -16); adj('rep', dead ? 16 : 8); adj('mind', dead ? -18 : -8); adj('heat', dead ? 14 : 8); S().bond.nathan = Math.max(-20, S().bond.nathan - (dead ? 14 : 5)); S().bond.raymond = Math.max(-20, S().bond.raymond - (dead ? 6 : 2));
      if (o.badge) { await narr(`"DROP IT! DROP IT!" You're on your face before you hear the end of it.`); B.lose(); await proven(k, dead ? 'killed' : 'hurt', true); return; }
      let ev = 18 + o.seen * 6 - S().stats.rep / 5; const c = await choose([{ id: 'dump', t: 'Get rid of it. Down the first drain you pass.' }, { id: 'crew', t: 'Pass it to your crew', if: !!crew().in && crew().in !== 'deacons' }, { id: 'keep', t: 'Keep it. You might need it.' }]); if (c === 'dump') { B.lose(); ev -= 10; } if (c === 'crew') { B.lose(); ev -= 20; } if (c === 'keep') ev += 14;
      open(k, dead ? 'killed' : 'hurt', ev); await narr(dead ? `The sirens go up. Every door on the unit slams inside of a minute. You sit on your bunk with your hands between your knees, and you count them. Two. Still two.` : `The alarm goes. Everybody down, everybody quiet. When they let you up, you walk back to your cell with everyone else and look at the same floor they do.`);
      S().ap = 0; x.light(); A.custody.enter(true);
    }
    function open(k, kind, ev) { const b = st(); b.inq = { k: k, kind: kind, ev: clamp(ev, 6, 95), d: day(), due: day() + 2 + (Math.random() * 3 | 0), asked: false }; x.objectives(); }
    async function proven(k, kind, red) {
      const b = st(); b.inq = null; b.proven++; const dead = kind === 'killed', who = name(k); if (kind === 'staff') { await narr(`Somebody finally said who paid for it. Ordering an assault on an officer counts the same as doing it, and they add twenty years.`); S().extra = (S().extra || 0) + 20; x.hud(); b.flag = true; A.custody.case('Ordered an assault on staff', 3); A.custody.toSeg(40); await A.custody.seize(); return; }
      if (dead) { b.flag = true; await narr(red ? `They read it to you in the infirmary while a nurse washes your hands. Murder. ${who}.` : `Two investigators in ties. A folder. A photograph of ${who} that you don't look at. "We have three statements and your shirt." Murder.`); S().murders = (S().murders || 0) + 1; if (S().murders >= 2) return capital(`the second man`); S().life = true; x.hud(); await narr(`The judge does it over a video screen, in eleven minutes. Life. The fifteen years you walked in with was the short version. Forty days in seg, and a mark on your card that keeps you in closed custody for as long as you're here.`); A.custody.case('Murder', 3); A.custody.toSeg(40); await A.custody.seize(); }
      else { await narr(red ? `Aggravated assault, with six witnesses who are paid to be witnesses.` : `The folder is thin, but it's enough. Aggravated assault on ${who}. He signed it with his left hand.`); S().extra = (S().extra || 0) + 10; x.hud(); await narr(`They add ten years to the number you came in with.`); A.custody.case('Assault with a weapon', 3); A.custody.toSeg(18); await A.custody.seize(); }
    }
    async function capital(what) { const b = st(); b.trial = day() + 14; S().life = true; x.hud(); b.flag = true; A.custody.case('Capital murder', 3); A.custody.toSeg(60); await narr(`The district attorney drives out from the county seat. In Texas there is one thing past any number of years, and they are going to ask a jury for it. Because of ${what}.`); await A.custody.seize(); x.caption('Your trial is in 14 days. You will spend them in seg.', 7000); }

    // -------------------------------------------------------------- officers
    B.copOpts = function (n) { return n !== 'Officer Briggs' && n !== 'Officer Alvarez' && x.cur().free && !A.custody.locked() ? [{ id: 'swing', t: 'Swing on him (this ends in seg)' }, { id: 'stick', t: 'Use the shank on him (there is no way back from this)', if: B.armed() }] : []; };
    B.cop = async function (n, kind) { fem = isF(n); try { return await cop_(n, kind); } finally { fem = false; } };
    const cop_ = async function (n, kind) {
      const w = G.walkers.find(function (q) { return q.name === n; }); if (!w) return; if (kind === 'swing') { const c = await choose([{ id: 'n', t: 'Unclench your fist' }, { id: 'y', t: 'Swing' }]); if (c !== 'y') return; await narr(`He gets his hand to his radio before he gets it to his face.`); const r = await A.fight({ c: w, name: n, hp: 100, pow: 13, spd: 1.02, aggr: 0.7, guard: 0.3, dodge: 0.04, combo: 0.35, pref: 1.32, like: [3, 3, 2, 1], tip: 'The others are already running.' }, { team: true }); await narr(r === 'win' ? `He's down for about as long as it takes six more to arrive.` : `You never had a chance, and that was never the point.`); adj('health', -14); adj('rep', r === 'win' ? 10 : 5); A.custody.case('Assault on staff', 3); A.custody.toSeg(20); await A.custody.seize(); return; }
      const c = await choose([{ id: 'n', t: 'Walk away' }, { id: 'y', t: 'Do it' }]); if (c !== 'y') { await narr(`He says "keep moving," the way he always does. You keep moving.`); return; }
      const h = await A.meter({ title: 'NOW', tip: 'Press in the yellow.', label: 'Now', tries: 3, zone: 0.17, speed: 3.7, good: 'Closer.', bad: 'He turns his shoulder.' }); await B.officerHurt(n, h >= 3); await A.custody.seize();
    };
    B.officerHurt = async function (n, dead) { fem = isF(n); try { return await officerHurt_(n, dead); } finally { fem = false; } };
    const officerHurt_ = async function (n, dead) {
      const b = st(), c = crew(); B.lose(); c.cops[n] = Object.assign(c.cops[n] || { r: 0 }, { gone: true, on: false, load: null, back: day() + 7 }); b.last = day(); b.known = 100; A.snitch.talk(-50); adj('heat', 25); adj('rep', dead ? 14 : 10); adj('mind', dead ? -22 : -12); adj('health', -22);
      if (dead) { b.kills++; await narr(`He had a daughter who played softball. You know because he told you once, on a slow night, through the bars. Every officer on the unit is running, and none of them are shouting.`); await capital(n); } else { await narr(`He lives. You find that out four days later, from the way they stop coming into your cell at night. Aggravated assault on a public servant, and twenty more years. Your card will say it forever.`); b.flag = true; S().extra = (S().extra || 0) + 20; x.hud(); A.custody.case('Stabbing an officer', 3); A.custody.toSeg(45); }
    };

    // ------------------------------------------------------- every morning
    // Resolves true if the day should not go on as usual.
    B.morning = async function () {
      const b = st(), d = day(), q = b.inq; if (b.known) b.known = Math.max(b.kills ? 35 : 0, b.known - 1);
      if (b.trial && d >= b.trial) { await narr(`The jury is out for fifty minutes.`); x.ending('capital'); return true; }
      if (b.job && d >= b.job.due) { await jobDone(); if (S().stats.health <= 0) return false; } if (b.owe && b.owe.length) await upkeep();
      if (b.kills && d - b.last > 0 && (d - b.last <= 10 || Math.random() < 0.06)) { adj('mind', -2); if (Math.random() < 0.5) await narr(x.pick([`You dream about the look on his face. He was only surprised.`, `You wash your hands until the officer asks you what you're doing.`, `Somebody laughs down the tier, and for one second it's his laugh.`, `You wake up on one knee, on the floor, and you don't know how long you've been there.`])); }
      if (q) {
        if (!q.asked && d > q.d) {
          q.asked = true; await narr(`Internal Affairs has a room with a table and no clock. "${name(q.k)}. Tell me where you were."`); const c = await choose([{ id: 'q', t: 'Say nothing at all' }, { id: 'a', t: '"In my cell. Ask Raymond."' }, { id: 's', t: 'Give them somebody else\'s name' }, { id: 'c', t: 'Tell the truth' }]);
          if (c === 'a') { if (S().bond.raymond >= 14 && A.custody.home().house === 'blk') { q.ev -= 18; S().bond.raymond -= 5; await narr(`Raymond tells them you never left your bunk. He doesn't speak to you for two days.`); } else { q.ev += 10; await narr(`They asked him before they asked you.`); } } if (c === 's') { q.ev -= 14; A.snitch.talk(24); adj('rep', -10); adj('trust', -10); await narr(`You watch the pen write a name that isn't yours. A man goes to seg that night, and he knows who put him there.`); } if (c === 'c') { adj('mind', 10); await narr(`It takes four minutes to say. It's the lightest you've felt in a week.`); await proven(q.k, q.kind); return false; } if (c === 'q') await narr(`"That's fine," the investigator says. "Everybody's quiet on the first day."`);
        } else if (d >= q.due) { if (Math.random() * 100 < q.ev) await proven(q.k, q.kind); else { b.inq = null; await narr(`The investigation closes without a name on it. Forty men saw nothing. You know what that cost them, and so do they.`); adj('heat', -5); } x.objectives(); return false; }
      }
      if (b.foe && d - b.last > 1 && !A.custody.locked() && Math.random() < 0.14) { // somebody loved him
        const f = b.foe, men = f === 'friends' ? [] : A.crews.data[f].men; const t = G.walkers.find(function (w) { return !w.guard && w.g.visible && !w.y && !w.frozen && w.lk && !B.dead(w.lk) && (f === 'friends' ? !A.crews.of(w.lk) : men.indexOf(w.lk) >= 0); }); if (!t) return false; b.foe = Math.random() < 0.5 ? null : f;
        await narr(x.pick([`The dayroom goes quiet in one corner. You notice a half second too late.`, `Somebody bumps you in the doorway and doesn't say excuse me.`])); const c = await choose([{ id: 'turn', t: 'Turn into him' }, { id: 'run', t: 'Run for the officer\'s desk' }]); if (c === 'run') { adj('rep', -10); adj('health', -9); await narr(`It catches your back, not your kidney. The officer writes it up as a fall.`); } else { const cut = 20 + (Math.random() * 14 | 0) - Math.round(S().skill.str / 5); adj('health', -Math.max(8, cut)); await say(t.name, `That's for him.`); if (S().stats.health > 0) await A.fight(A.foeWalker(t), { why: 'debt' }); }
      }
      return false;
    };
    B.today = function () { const b = st(), a = []; if (b.trial) a.push('Your trial is in ' + Math.max(0, b.trial - day()) + ' days'); if (b.inq) a.push('Investigators are asking about ' + name(b.inq.k) + '. Keep your head down, or find someone to take the blame'); if (b.job) a.push('Waiting for word about ' + name(b.job.k)); if (B.armed()) a.push('You are carrying a shank'); return a; };
    B.greet = function () { const b = st(); return b.known >= 35 ? x.pick([`...`, `I don't want any trouble, Reed.`, `We're good. Right? We're good.`, `I didn't see anything. I never do.`]) : null; };
    B.epitaph = function () { const b = st(), n = Object.keys(b.dead).length; return n ? `You carry ${n === 1 ? name(Object.keys(b.dead)[0]) : n + ' men'} with you. ${n === 1 ? 'He' : 'They'} had people, too. Somewhere there's a phone that stopped ringing on Sundays. Of everything this place took, that's the part you gave it.` : b.fell ? `Somebody else is doing time with your name on it. You paid what he asked. It was the best bargain you ever made, and you've never once slept through the night since.` : null; };
    return B;
  };
})();

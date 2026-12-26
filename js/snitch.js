/* LIFE SENTENCE — telling. What you know, who you tell, what it buys, and what your name is worth afterwards. */
(function () {
  'use strict';
  const G = window.G, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  G.Snitch = function (x, A) {
    const S = x.S, R = {}, narr = x.narr, say = x.say, choose = x.choose, adj = x.adj, LT = 'Lieutenant Garza', day = function () { return S().day; }, name = function (k) { return A.ledger.nameOf(k); };
    // jacket: how sure the unit is that you tell. word: how far the officers believe you.
    const st = R.state = function () { const s = S(); return s.rat || (s.rat = { jacket: 0, word: 20, tips: 0, intel: [], ci: false, ask: null, seen: 0 }); };
    const talk = R.talk = function (n) { const r = st(); r.jacket = clamp(r.jacket + n, 0, 100); };
    const D = function () { return A.crews.data; }, men = function () { return G.walkers.filter(function (w) { return !w.guard && w.lk && !w.frozen && w.g.visible && !A.blood.dead(w.lk) && A.ledger.man(w.lk).hole <= day(); }); };
    const away = function (k, n) { const w = G.walkers[+k.slice(1)]; A.ledger.man(k).hole = day() + n; A.ledger.man(k).t = Math.max(0, A.ledger.man(k).t - 25); w.g.visible = false; if (w.on) w.on = false; };

    // ------------------------------------------------------ what you know
    R.hear = async function (from) { // now and then a man says more than he should
      const r = st(); if (r.intel.length >= 5 || Math.random() > 0.34) return; const pool = men().filter(function (w) { return w.lk !== from && !r.intel.some(function (i) { return i.k === w.lk; }); }); if (!pool.length) return;
      const w = x.pick(pool), t = x.pick(['has a cell phone behind his light', 'is running a store out of his mattress', 'has something sharp taped under his bunk', 'is moving pills at chow', 'has hooch working in his locker']); r.intel.push({ k: w.lk, t: t, ok: Math.random() < 0.75, d: day() });
      await narr(`Before you go he drops his voice. ${w.name} ${t}, he says. Then he looks like he wishes he hadn't.`); x.caption('You know something now. You could keep it to yourself, or you could tell.', 5000);
    };
    const topics = function () {
      const c = A.crews.state(), a = []; st().intel.forEach(function (i, n) { if (!A.blood.dead(i.k) && A.ledger.man(i.k).hole <= day()) a.push({ id: 'i' + n, t: name(i.k) + ' ' + i.t, kind: 'man', k: i.k, ok: i.ok, n: n }); });
      Object.keys(D()).forEach(function (q) { if (q !== 'deacons' && (c.in === q || c.std[q] >= 45)) a.push({ id: 'c' + q, t: (c.in === q ? 'Your own crew: ' : '') + D()[q].n + ' and what they move', kind: 'crew', k: q, ok: true }); });
      Object.keys(c.cops).forEach(function (n) { if (c.cops[n].on && !c.cops[n].gone && n !== 'Officer Briggs') a.push({ id: 'o' + n, t: n + ', who carries for you', kind: 'cop', k: n, ok: true }); }); return a;
    };

    // -------------------------------------------------------------- telling
    // how: { who, leak: exposure, dirty: true if this officer sells what he hears }
    R.tell = async function (how) {
      const r = st(), s = S(); if (s.done.told) { await say(how.who, `Not twice in one day. People count.`); return; }
      const T = topics(), c = await choose(T.slice(0, 6).map(function (t) { return { id: t.id, t: t.t }; }).concat([{ id: 'lie', t: 'Make something up about somebody' }, { id: 'no', t: 'Say nothing after all' }])); if (c === 'no') return; let t = T.find(function (q) { return q.id === c; });
      if (c === 'lie') { const m = men().filter(function (w) { return A.ledger.man(w.lk).met; }).slice(0, 7); if (!m.length) { await narr(`You don't know anybody well enough to lie about.`); return; } const k = await choose(m.map(function (w) { return { id: w.lk, t: w.name }; }).concat([{ id: 'no', t: 'No. Not like that.' }])); if (k === 'no') return; t = { kind: 'man', k: k, ok: Math.random() < 0.3, lie: true }; }
      const q = A.custody.data(), open = q.cases.filter(function (z) { return !z.used; }), inq = s.blood && s.blood.inq, big = t.kind !== 'man'; await say(how.who, `And what do you want for it?`);
      const w = await choose([{ id: 'heat', t: 'Ease off me (heat down)' }, { id: 'case', t: 'Lose my last case: ' + (open.length ? open[open.length - 1].t.toLowerCase() : ''), if: open.length > 0 }, { id: 'inq', t: 'Help with the investigation', if: !!inq }, { id: 'time', t: 'Time off my seg', if: q.lv === 'SEG' }, { id: 'up', t: 'Better custody', if: big && q.lv !== 'G1' && q.lv !== 'SEG' && !(s.blood && s.blood.flag) }, { id: 'cash', t: 'Money on my books ($' + (big ? 40 : 15) + ')' }, { id: 'none', t: 'Nothing. He just needs to be stopped.' }]);
      s.done.told = true; r.last = day(); if (t.n != null) r.intel.splice(t.n, 1); const near = how.quiet ? 0 : G.walkers.filter(function (m) { return !m.guard && m.g.visible && Math.abs((m.y || 0) - G.player.y) < 1.2 && Math.hypot(m.x - G.player.x, m.z - G.player.z) < 8; }).length; talk(how.leak + near * 2 + (big ? 7 : 0)); if (near > 2) await narr(`You keep your voice low. ${near} men are close enough to see your mouth move.`);
      if (how.dirty) { await narr(`He nods and doesn't write any of it down. An hour later he's laughing with the very people you named. Some officers sell things. You just gave him something to sell.`); talk(26); const o = t.kind === 'crew' ? t.k : A.crews.of(t.k); if (o) A.crews.state().std[o] = Math.min(6, A.crews.state().std[o]); return; }
      if (!t.ok) { r.word = clamp(r.word - 12, 0, 100); await narr(`They tear his cell down to the paint and find nothing at all.`); if (t.kind === 'man') A.ledger.trust(t.k, -20); if (t.lie && Math.random() < 0.5 || r.word < 8) { await say(LT, `You wasted a whole shift on me, Reed.`); A.custody.case('False information', 1); } return; }
      r.tips++; r.word = clamp(r.word + (big ? 18 : 11), 0, 100);
      if (t.kind === 'man') { away(t.k, 8 + (Math.random() * 8 | 0)); const o = A.crews.of(t.k); if (o) A.crews.state().std[o] = Math.max(0, A.crews.state().std[o] - 5); await narr(`They hit his cell at four in the morning, and they go straight to it. ${name(t.k)} walks past your door in cuffs. He looks into every cell on the way.`); }
      if (t.kind === 'crew') await bust(t.k, 2);
      if (t.kind === 'cop') { const o = A.crews.state().cops[t.k]; o.gone = true; o.on = false; o.load = null; o.back = day() + 6; await narr(`${t.k} doesn't come in for the next shift, or the one after that.${o.love ? ' You told them the rest of it, too. You were allowed to. You feel sick anyway.' : ''}`); if (o.love) adj('mind', -4); }
      if (w === 'heat') adj('heat', big ? -28 : -16); if (w === 'case') { open[open.length - 1].used = 1; if (q.next && q.next !== 'SEG' || big) q.next = null; x.toast('Case dropped: ' + open[open.length - 1].t, 'good'); } if (w === 'inq') { inq.ev = Math.max(4, inq.ev - (big ? 45 : 28)); await say(LT, `I can't make it go away. I can make it slow.`); } if (w === 'time') { q.until = Math.max(day() + 1, q.until - (big ? 12 : 5)); x.toast('Seg: ' + (q.until - day()) + ' days left', 'good'); } if (w === 'up') { const L = ['G1', 'G2', 'G3', 'G4', 'G5']; r.up = L[Math.max(0, L.indexOf(q.lv) - 1)]; await say(LT, `Classification meets in the morning.`); } if (w === 'cash') x.cash(big ? 40 : 15); if (w === 'none') { adj('mind', 3); r.word = clamp(r.word + 6, 0, 100); }
      if (w !== 'none') adj('mind', -3); x.objectives();
    };
    async function bust(q, n) { const c = A.crews.state(), W = D()[q], hit = W.men.concat(W.lead).filter(function (k) { return /^w/.test(k) && !A.blood.dead(k) && A.ledger.man(k).hole <= day(); }).slice(0, n); hit.forEach(function (k) { away(k, 14 + (Math.random() * 10 | 0)); }); c.std[q] = Math.max(0, c.std[q] - 12); if (c.war && c.war.indexOf(q) >= 0) c.war = null; await narr(hit.length ? `Dogs, bolt cutters, a line of men facing the wall. ${hit.map(name).join(' and ')} ${hit.length > 1 ? 'go' : 'goes'} to seg, and ${W.n} ${/s$/.test(W.n) ? 'have' : 'has'} one question left: who.` : `They come up with product and no people. ${W.n} start asking questions.`); }

    // ----------------------------------------------- where you can do it from
    R.officer = function (n, kind, on) { return R.tell({ who: n, leak: 9, dirty: kind === 'greedy' || on }); };
    R.alvarez = async function () { const c = await choose([{ id: 'n', t: 'Move along' }, { id: 'more', t: 'Stay and talk to her' }, { id: 'y', t: 'Tell her something (snitch)' }, { id: 'pc', t: '"I need protection."', if: st().jacket >= 40 && !A.custody.locked() }]); if (c === 'more') return A.crews.officer('Officer Alvarez'); if (c === 'y') return R.tell({ who: 'Officer Alvarez', leak: 7 }); if (c === 'pc') return R.protect('Officer Alvarez'); };
    R.kite = async function () { await narr(`A kite is a folded note with no name on it. The box by the door is for sick call and grievances, and for this. Everybody knows it's for this.`); return R.tell({ who: LT, leak: 4, quiet: true }); };
    R.protect = async function (who) { await say(who, `Say it out loud, so I can write it down.`); const c = await choose([{ id: 'y', t: 'Ask for protective custody (20 days in seg)' }, { id: 'n', t: '"Forget it."' }]); if (c !== 'y') return; talk(12); adj('rep', -12); A.custody.toSeg(20); await narr(`You carry your mattress down the main hall in front of everyone. Nobody says a word, and that's how you know.`); await A.custody.seize(); };

    // --------------------------------------------------- working for Garza
    R.opts = function (k) { const r = st(), q = A.crews.of(k); return r.ci && r.ask && r.ask.q === q && D()[q].lead === k ? [{ id: 'R_wire', t: 'Get him talking, with the wire on' }] : []; };
    R.wire = async function (k) {
      const r = st(), q = r.ask.q; await narr(`It's the size of a shirt button, and it weighs as much as a car. You ask him about Friday, the way a man would who only wanted to know about Friday.`); const h = await A.meter({ title: 'KEEP HIM TALKING', tip: 'Sound bored. Press in the yellow.', label: 'Nod', tries: 6, zone: 0.22, speed: 3.1, good: 'He keeps going.', bad: 'He stops and looks at you.' }); r.ask = null;
      if (h >= 4) { await narr(`He gives you all of it: names, days, the hiding place. He even thanks you for listening.`); r.tips++; r.word = clamp(r.word + 20, 0, 100); talk(16); await bust(q, 3); x.cash(60); adj('heat', -15); adj('mind', -6); }
      else { await say(name(k), `Why do you keep touching your collar?`); await narr(`He opens your shirt himself. It's very quiet, and then it isn't.`); talk(100); adj('health', -24); if (S().stats.health > 0 && /^w/.test(k)) await A.fight(A.foeWalker(G.walkers[+k.slice(1)])); A.crews.state().std[q] = 0; } x.objectives();
    };

    // -------------------------------------------------------- every morning
    R.morning = async function () {
      const r = st(), d = day(), j = r.jacket, c = A.crews.state(), lock = A.custody.locked(), home = A.custody.home().house === 'blk';
      if (r.up) { const q = A.custody.data(); if (q.lv !== 'SEG' && !q.next) { q.next = r.up; x.caption('Classification approved your move to ' + r.up + '. You go tomorrow.', 5500); } r.up = null; }
      if (j > 0 && d - (r.last || 0) > 2) r.jacket = Math.max(0, j - (j < 60 ? 2 : 1)); r.intel = r.intel.filter(function (i) { return d - i.d < 14; }); if (S().stats.health <= 0) return;
      if (r.ask && d > r.ask.due) { r.ask = null; r.word = clamp(r.word - 15, 0, 100); await say(LT, `I gave you a week. If you can't help me, I can't help you.`); }
      if (!r.ci && !r.no && r.word >= 50 && r.tips >= 3 && !lock) { await narr(`Sick call. You aren't sick. ${LT} is sitting on the exam table, eating an orange.`); await say(LT, `You've been right every time. I'd like to stop pretending that's luck. Twenty dollars every Friday, and your cases get lost in the mail. In return, you find out what I ask you to find out.`); const a = await choose([{ id: 'y', t: 'Work for the lieutenant' }, { id: 'n', t: `"I'm done telling."` }]); if (a === 'y') { r.ci = true; talk(5); await narr(`You shake hands. The orange peel is still on your palm when you get back to the block.`); } else { r.no = true; adj('mind', 5); } }
      if (r.ci && d % 7 === 3) { x.cash(20); if (!r.ask && !lock) { const L = Object.keys(D()).filter(function (q) { const w = G.walkers[+D()[q].lead.slice(1)]; return q !== 'deacons' && !A.crews.hostile(q) && (D()[q].lead === 'cutter' || w && w.g.visible && !w.y); }); if (L.length) { r.ask = { q: x.pick(L), due: d + 7 }; await narr(`A note comes back inside your library book. "${D()[r.ask.q].n}. Get ${name(D()[r.ask.q].lead)} on the wire. One week."`); } } }
      if (j >= 25 && r.seen < 1) { r.seen = 1; await (home ? say('Raymond', `Your name's in people's mouths. I'm not asking if it's true. I'm telling you I heard it.`) : narr(`Somebody has scratched a small rat into the paint by your door. It's pretty good.`)); }
      if (j >= 50 && r.seen < 2 && !lock) { r.seen = 2; await paperwork(); return; }
      if (j >= 75 && r.seen < 3) { r.seen = 3; await narr(`SNITCH. Four-inch letters, on the wall over your bunk. Whoever did it had to walk past three officers and forty men.`); adj('mind', -8); if (home) S().bond.raymond -= 6; if (c.in) { const q = c.in; await say(name(D()[q].lead), q === 'deacons' ? `I prayed on it. You can't sit with us.` : `Take the cloth off. Or I'll take the hand it's on.`); A.crews.quit(q, 0); if (q !== 'deacons') adj('health', -16); } }
      if (j < 20) r.seen = 0;
      if (j >= 60 && !lock && d !== r.hit && S().stats.health > 0 && Math.random() < 0.05 + (j - 60) / 260) {
        r.hit = d; const m = men().filter(function (w) { return !w.y; }), w = x.pick(m); if (!w) return; await narr(x.pick([`The shower goes quiet, and then it empties. You're the last one to notice.`, `Your door rolls early. It isn't an officer standing in it.`, `The man in front of you in the chow line turns around. So does the man behind you.`])); const a = await choose([{ id: 'f', t: 'Fight your way out' }, { id: 'r', t: 'Yell for the officers' }, { id: 'b', t: 'Cover up and take it' }]);
        if (a === 'f') { adj('health', -8); if (S().stats.health > 0) { const f = await A.fight(A.foeWalker(w)); if (f === 'win') talk(-8); } } if (a === 'r') { adj('health', -7); talk(9); await narr(`They come. You notice how fast they come, and so does everybody else.`); } if (a === 'b') { adj('health', -18); talk(-12); await narr(`You don't call out, and you don't give a name at the infirmary. It counts for something. It doesn't count for much.`); }
      }
    };
    async function paperwork() {
      const r = st(), lead = x.pick(['Hutch', 'Tex', 'Big Sal', 'Doc']); await narr(`${lead} sits down across from you without asking. Two men stand behind you.`); await say(lead, `People are saying things. If they're wrong, you won't mind showing your paperwork.`);
      const c = await choose([{ id: 'show', t: 'Hand it over and hold his eye' }, { id: 'pay', t: 'Pay him to have read it already (25 soups)', if: S().inv.ramen >= 25 }, { id: 'other', t: 'Put it on somebody else' }, { id: 'swing', t: 'Swing on him for asking (fight)' }]);
      if (c === 'show') { const ok = Math.random() * 100 < 72 - r.tips * 9 + S().stats.rep / 4; if (ok) { talk(-30); await say(lead, `Huh. Alright. I'll put it out there that you're clean.`); } else { talk(24); await narr(`He turns to the third page and stops. There's a line somebody forgot to black out.`); } }
      if (c === 'pay') { x.item('ramen', -25); talk(-18); await say(lead, `Clean as a whistle.`); } if (c === 'swing') { const w = G.walkers.find(function (z) { return z.name === lead; }), f = w ? await A.fight(A.foeWalker(w)) : 'lose'; talk(f === 'win' ? -22 : 8); }
      if (c === 'other') { const m = men().filter(function (w) { return !w.y && w.name !== lead; }), k = m.length ? x.pick(m) : null; if (!k) return talk(10); talk(-34); adj('mind', -9); away(k.lk, 20); await narr(`You say a name. ${k.name}. It comes out easily, and that's the worst part. They find him in the stairwell that night. He'll live, and he never told anybody anything.`); }
    }

    // ------------------------------------------------------- how it shows
    R.greet = function () { const j = st().jacket; return j >= 75 ? x.pick([`I don't talk to you.`, `Watch what you say. He's listening.`, `Squeak, squeak.`]) : j >= 50 ? x.pick([`Say it from over there.`, `Careful who you're seen with, right?`, `Got nothing for you to repeat.`]) : null; };
    R.shut = function (k) { const j = st().jacket; return j >= 75 && ['raymond', 'nathan'].indexOf(k) < 0; };
    R.level = function () { const j = st().jacket; return j >= 75 ? 'Everybody knows' : j >= 50 ? 'Under suspicion' : j >= 25 ? 'Whispers' : j > 0 ? 'A few looks' : 'Clean'; };
    R.today = function () { const r = st(), a = []; if (r.ask) a.push('For the lieutenant: get ' + name(D()[r.ask.q].lead) + ' talking on the wire (' + Math.max(0, r.ask.due - day()) + ' days left)'); if (r.jacket >= 75) a.push('They think you are a snitch. Watch your back'); return a; };
    R.epitaph = function () { const r = st(); return r.tips && r.jacket < 50 ? `Nobody ever found out who was talking. ${r.tips === 1 ? 'One man' : r.tips + ' times somebody'} walked past your door in cuffs, and you looked at your book. Some of it was even right. You're the only one who will ever know the count.` : null; };
    return R;
  };
})();

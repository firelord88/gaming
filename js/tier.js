/* LIFE SENTENCE — the men upstairs: what each one is doing in his cell, and how to join in. */
(function () {
  'use strict';
  const G = window.G;
  G.Tier = function (x, A) {
    const S = x.S, T = {}, narr = x.narr, say = x.say, adj = x.adj, done = function (k) { const d = S().done; if (d['t_' + k]) return true; d['t_' + k] = true; return false; };
    const DO = {
      w36: ['Watch the needle work', async function () { await narr(x.pick([`Paint doesn't look up. The line goes on a quarter inch at a time, and Lonnie counts ceiling tiles with his jaw set.`, `"Does it hurt?" you ask. "Only the whole time," Lonnie says.`])); if (!done('w36')) adj('mind', 1); }],
      w37: ['Sit in on the bones game', function () { return A.cardTable('Slim'); }], w38: ['Sit in on the bones game', function () { return A.cardTable('Deuce'); }],
      w39: ['Work out with him', async function () { await say('Coach', x.pick([`Down. Slower. Slower than that. Now you're working.`, `I'll count. You suffer.`])); await A.floor(); }],
      w40: ['Borrow a book and read a while', function () { return x.spend(async function () { await say('Professor', x.pick([`This one's about a whale. It isn't about a whale.`, `Bring it back with the corners flat.`])); A.bump('read'); A.gain('read', 'mind', 6 + A.store.read()); }); }],
      w41: ['Buy a plate (5 soups)', async function () { if (S().inv.ramen < 5) { await say('Gus', `Five soups a plate. I'm a cook, not a church.`); return; } if (done('w41')) { await say('Gus', `One plate a man. I've got a line.`); return; } x.item('ramen', -5); S().done.ate = true; await say('Gus', x.pick([`Tamale pie. Don't ask what the tamale was.`, `Orange chicken. The orange is real.`])); adj('health', 7); adj('mind', 4); x.objectives(); }],
      w42: ['Have him draw your family (6 soups)', async function () { if (S().inv.ramen < 6) { await say('Mateo', `Six soups. Ten if there's a horse in it.`); return; } if (done('w42')) { await say('Mateo', `My hand's done for today, brother.`); return; } x.item('ramen', -6); await narr(`You describe your sister, and then the dog, and then the porch. He draws it as if he'd been standing there. You carry it back to your cell flat against your chest.`); adj('mind', 9); S().flags.family = (S().flags.family || 0) + 1; }],
      w43: ['Listen to the game with him', function () { return x.spend(async function () { await narr(x.pick([`He gives you the left earbud. Bottom of the ninth, two on. You both stop breathing at the same time.`, `He does all the voices of the announcers. They aren't good. You laugh until your side hurts.`])); A.bump('tv'); A.gain('tv', 'mind', 5); }); }],
    };
    // ------------------------------------------------- what they want from you
    const p = G.player, W = function (k) { return G.walkers[+k.slice(1)]; }, nm = function (k) { return A.ledger.nameOf(k); }, day = function () { return S().day; }, choose = x.choose, soup = function (n) { return n + (n === 1 ? ' soup' : ' soups'); };
    const st = T.state = function () { const s = S(); return s.tier || (s.tier = { job: null, mad: null }); };
    // how you look to a man behind bars: 'strong', 'fair' or 'weak'
    T.score = function () { const s = S(); return s.stats.rep + s.skill.str * 0.6 + (A.crews.member() ? 8 + A.crews.state().rank * 6 : 0) + (s.blood && s.blood.known > 20 ? 14 : 0) - (A.snitch.state().jacket >= 50 ? 20 : 0) - (s.prey && s.prey.stage === 2 ? 14 : 0) - (s.stats.health < 35 ? 8 : 0); }; T.look = function () { const v = T.score(); return v >= 52 ? 'strong' : v < 24 ? 'weak' : 'fair'; };
    const RATE = { strong: 1.6, fair: 1.15, weak: 0.6 }, WANT = [['coffee', 1, 'a coffee', 12], ['tuna', 2, 'two tuna', 10], ['soap', 1, 'a bar of soap', 4], ['stamps', 1, 'a stamp and an envelope', 6]], block = function (w) { return w.x < -19 ? 'B' : 'A'; };
    const reach = function (w) { return w.still && w.y > 1 && (!w.behind || Math.min(Math.abs(w.x + 51.55), Math.abs(w.x + 24.45)) < 0.1); };
    const HEY = {
      strong: [`Hey. Reed. When you've got a minute, and only if you've got a minute.`, `Reed! Respect, man. Can I put something in front of you?`, `They say you're a man who gets things done. I pay what a thing is worth.`],
      fair: [`Ey. Ey, you. Come here a second. I'm not going to bite, I've got bars.`, `You going downstairs? Then you could do me a favor.`, `Psst. You want to make a couple soups?`],
      weak: [`Look at this one. Hey, sweetheart, you're running an errand for me.`, `You. Little man. Did I say keep walking?`, `Fresh meat! Come over here so I don't have to yell your business.`] };
    async function ask(w) {
      const k = w.lk, L = T.look(), r = RATE[L], b = block(w), N = nm(k), j = { k: k, d: day(), L: L }; A.ledger.meet(k); w.known = true;
      const others = G.walkers.filter(function (q) { return q !== w && reach(q) && block(q) === b && !(Math.abs(q.x - w.x) < 3 && Math.abs(q.z - w.z) < 3 && Math.abs(q.y - w.y) < 1) && q.lk && A.ledger.man(q.lk).hole <= day(); }), marks = G.walkers.filter(function (q) { return !q.guard && !q.y && q.lk && q.g && q.on !== false && A.ledger.man(q.lk).hole <= day() && !A.blood.dead(q.lk) && ['w33', 'w34', 'w35'].indexOf(q.lk) < 0 && (b === 'B' ? q.zone === 'bb' : q.zone === 'day' || q.zone === 'yard'); });
      const kinds = ['fetch', 'fetch', 'watch', 'letter']; if (others.length) kinds.push('pass', 'pass', 'pass'); if (marks.length) kinds.push('hurt'); if (A.crews.state().stash.smokes > 0) kinds.push('smoke', 'smoke'); if (G.hardOn() && L !== 'strong' && !S().done.company && S().prey.hurt < 6) kinds.push('body'); j.kind = x.pick(kinds);
      await say(N, x.pick(HEY[L]));
      if (j.kind === 'fetch') { const q = x.pick(WANT); j.item = q[0]; j.n = q[1]; j.pay = Math.max(2, Math.round(q[3] * r)); j.text = 'Bring ' + N + ' ' + q[2]; await say(N, L === 'weak' ? `Bring me ${q[2]}. I'll give you ${soup(j.pay)}. Maybe.` : `I need ${q[2]}. ${soup(j.pay)} when it's in my hand.`); }
      if (j.kind === 'pass') { const o = x.pick(others); j.to = o.lk; j.pay = Math.max(2, Math.round((5 + Math.random() * 4) * r)); j.text = 'Take the folded paper to ' + nm(o.lk); await say(N, `Take this to ${nm(o.lk)}, ${b === 'A' ? 'over in ' : 'down in '}${cellNo(o)}. ${L === 'weak' ? `If it's been opened, I'll know, and I'll be out of here one day.` : `Don't open it. ${soup(j.pay)}.`}`); }
      if (j.kind === 'watch') { j.pay = Math.max(2, Math.round(6 * r)); await say(N, `Stand right there and watch the stairs for me. Two minutes. ${soup(j.pay)}${L === 'weak' ? `, if I feel like it` : ``}.`); }
      if (j.kind === 'letter') { j.pay = Math.max(2, Math.round(7 * r)); await say(N, L === 'weak' ? `You can write, right? Write my mother. Make me sound good. ${soup(j.pay)}.` : `I don't write so good. My mother's seventy-one. Would you put it down for me, the way I say it? ${soup(j.pay)}.`); }
      if (j.kind === 'smoke') { j.pay = Math.max(4, Math.round(9 * r * 1.2)); await say(N, `I can smell it on you. One pouch of tobacco, ${soup(j.pay)}.`); }
      if (j.kind === 'hurt') { const o = x.pick(marks); j.to = o.lk; j.pay = Math.max(6, Math.round(18 * r)); j.text = 'Put hands on ' + nm(o.lk) + ' for ' + N; await say(N, `${nm(o.lk)}. He said something about my sister, and I'm in here and he's out there. Put him on the floor for me. ${soup(j.pay)}.`); }
      if (j.kind === 'body') { j.pay = L === 'weak' ? 6 : 12; await narr(`He says it quietly, looking you up and down. He wants your company after count, when the officer on the desk can be paid to forget a door. He names a price: ${soup(j.pay)}.`); }
      const opts = [{ id: 'y', t: j.kind === 'body' ? 'Agree to it' : 'Do it for ' + soup(j.pay) }]; if (j.kind !== 'body') opts.push({ id: 'up', t: L === 'strong' ? 'Name your own price' : 'Ask for more' }); opts.push({ id: 'n', t: L === 'weak' ? '"No." Keep walking' : '"Not today."' }); let c = await choose(opts);
      if (c === 'up') { const ok = Math.random() < { strong: 0.85, fair: 0.45, weak: 0.12 }[L]; if (ok) { j.pay = Math.round(j.pay * 1.5) + 1; await say(N, L === 'strong' ? `Fair. ${soup(j.pay)}. I'm not going to argue with you.` : `Damn. Alright, ${soup(j.pay)}.`); c = 'y'; } else { await say(N, L === 'weak' ? `You hear this? He's negotiating.` : `That's the price. Take it or don't.`); c = await choose([{ id: 'y', t: 'Fine. Do it for ' + soup(j.pay) }, { id: 'n', t: 'Walk away' }]); } }
      if (c === 'n') return refuse(k, L);
      if (j.kind === 'watch') return x.spend(async function () { const h = await A.meter({ title: 'WATCH THE STAIRS', tip: 'Look like you are doing nothing. Press in the yellow.', label: 'Look', tries: 4, zone: 0.25, speed: 2.9, good: 'Nobody yet.', bad: 'You looked away.' }); if (h >= 2) await paid(j); else { await narr(`An officer comes up behind you while you're watching the wrong end. "Enjoying the view?"`); adj('heat', 4); A.ledger.trust(k, -5); } });
      if (j.kind === 'letter') return x.spend(async function () { await narr(x.pick([`He talks and you write. He stops for a long time in the middle, and you don't look up.`, `"Tell her I'm eating," he says. "Tell her I got tall." He's forty-six.`])); adj('mind', 3); await paid(j); });
      if (j.kind === 'smoke') { A.crews.state().stash.smokes--; A.crews.state().lead = Math.min(100, A.crews.state().lead + 3); return paid(j); }
      if (j.kind === 'body') { S().done.company = true; return x.spend(async function () { x.closeDialog(); await x.fade(true); await x.sleep(900); await x.fade(false); await narr(L === 'weak' ? `It isn't what you'd have chosen, and he knows it. You walk back along the tier with your eyes on the floor.` : `He keeps to what he said. You go back to your cell the long way.`); adj('mind', L === 'weak' ? -8 : -4); await paid(j); }); }
      st().job = j; x.objectives(); x.caption(j.text + '.', 5000);
    }
    const cellNo = function (w) { const e = w.x > (block(w) === 'B' ? -38 : 0), t = w.y > 5 ? 3 : 2; return (block(w) === 'B' ? 'B' : '') + (e ? 'E-' : 'W-') + t + (Math.floor((w.z + 42) / 6) + 1); };
    async function refuse(k, L) {
      const N = nm(k); if (L === 'strong') { await say(N, `No problem. You know where I am. I'm always where I am.`); return; } if (L === 'fair') { await say(N, x.pick([`Your loss.`, `Alright, alright. Somebody will.`])); return; }
      await say(N, `No? He said no. Everybody hear that?`); adj('rep', -1); if (Math.random() < 0.45) { st().mad = { k: k, d: day() + 1 }; await narr(`He laughs, but he doesn't stop looking at you. Men in cells have friends who aren't.`); }
    }
    async function paid(j) { // a man who thinks you are weak may decide not to
      const N = nm(j.k); st().job = null; if (j.L === 'weak' && T.look() === 'weak' && Math.random() < 0.38) {
        await say(N, `Soups? What soups?`); const c = await choose([{ id: 's', t: 'Stand there until he pays' }, { id: 'b', t: 'Tell the whole tier he doesn\'t pay' }, { id: 'n', t: 'Let it go' }]);
        if (c === 's' && Math.random() * 60 < S().stats.rep + S().skill.str + 12) { x.item('ramen', j.pay); x.toast('+' + soup(j.pay), 'good'); adj('rep', 4); await narr(`It takes eleven minutes of silence. Then the soups come out, one at a time.`); } else if (c === 'b') { adj('rep', 3); A.ledger.trust(j.k, -15); await narr(`You say it loud. Somebody two cells down says, "That's cold, ${N}." He won't get another errand run this month.`); } else { adj('rep', -3); await narr(c === 's' ? `He turns his back and lies down. You're the one who has to walk away.` : `You let it go, and everybody on the tier writes it down.`); } x.objectives(); return; }
      x.item('ramen', j.pay); x.toast('+' + soup(j.pay), 'good'); A.ledger.trust(j.k, 5); adj('rep', j.L === 'weak' ? 1 : 2); await say(N, x.pick(j.L === 'strong' ? [`Pleasure doing business.`, `Count it. It's right.`] : [`Not bad.`, `Here. Don't get used to it.`])); x.objectives();
    }
    T.give = async function (k) {
      const j = st().job; if (!j) return;
      if (j.kind === 'pass' && k === j.to) { await narr(`The paper goes from your hand to his and is gone. He reads it, and laughs, and doesn't tell you why.`); if (Math.random() < 0.12) { await narr(`"Hold it right there." The officer was one landing up.`); A.custody.case('Passing contraband', 1); st().job = null; x.objectives(); return; } j.done = true; j.text = 'Go back to ' + nm(j.k) + ' for your pay'; x.objectives(); return; }
      if (k !== j.k) return; if (j.kind === 'fetch') x.item(j.item, -j.n); return paid(j);
    };
    T.onFight = function (c, res) { const j = st().job, k = c.lk || c.id; if (j && j.kind === 'hurt' && k === j.to && !j.done && res === 'win') { j.done = true; j.text = 'Tell ' + nm(j.k) + ' it is handled, and get paid'; } };
    // they call out as you go by
    let cool = 6; T.step = function (dt) {
      cool -= dt; const s = S(); if (cool > 0 || p.y < 1 || !x.cur().free || st().job || s.ap <= 0 || (s.done.calls || 0) >= 3 || A.crews.state().run) return false; const w = G.walkers.find(function (q) { return q.lk && q.lk !== 'w32' && reach(q) && q.g.visible && !s.done['call_' + q.lk] && Math.abs(q.y - p.y) < 1 && Math.abs(q.z - p.z) < 2 && Math.abs(q.x - p.x) < (q.behind ? 2.3 : 5); }); if (!w) return false;
      s.done['call_' + w.lk] = true; cool = 14; if (Math.random() > (T.look() === 'fair' ? 0.6 : 0.75)) return false; s.done.calls = (s.done.calls || 0) + 1; x.run(function () { return ask(w); }); return true;
    };
    T.morning = async function () {
      const t = st(), d = day(), j = t.job; if (j && !x.cur().free) j.d++; if (j && d - j.d > 3) { t.job = null; A.ledger.trust(j.k, -8); adj('rep', j.L === 'weak' ? -3 : -2); await narr(`You never finished that errand for ${nm(j.k)}. He's told everybody within shouting distance, which is everybody.`); if (j.L === 'weak') t.mad = { k: j.k, d: d + 1 }; x.objectives(); }
      if (t.mad && d >= t.mad.d && !A.custody.locked()) { const N = nm(t.mad.k); t.mad = null; if (T.look() === 'strong') return; const w = G.walkers.find(function (q) { return !q.guard && !q.y && !q.frozen && q.g.visible && q.lk && !A.crews.of(q.lk) && ['w33', 'w34', 'w35'].indexOf(q.lk) < 0; }); if (!w) return; await say(w.name, `${N} says you've got a problem with the word yes.`); const c = await choose([{ id: 'p', t: 'Pay him to go away (6 soups)', if: S().inv.ramen >= 6 }, { id: 'f', t: 'Show him what no looks like (fight)' }, { id: 't', t: 'Stand there and take it' }]); if (c === 'p') { x.item('ramen', -6); adj('rep', -2); } if (c === 't') { adj('health', -9); adj('rep', -3); } if (c === 'f') { const f = await A.fight(A.foeWalker(w)); if (f === 'win') { adj('rep', 5); await narr(`Word goes up the stairs ahead of you. The next time you walk past ${N}'s cell, he says good morning.`); } } }
    };
    // moved to another block: nobody expects you to finish it
    T.today = function () { const t = st(); if (x.cur().lockdown) return []; if (t.job && !A.custody.can(W(t.job.k))) t.job = null; const j = t.job; return j ? [j.text + (j.done ? '' : ' (' + soup(j.pay) + ')')] : []; };
    T.marker = function () { const j = st().job; if (!j) return null; const need = j.kind === 'fetch' ? (S().inv[j.item] || 0) >= j.n : j.done, w = W(need ? j.k : j.to || j.k); if (j.kind === 'fetch' && !need) return null; return w && (w.g.visible || w.on) ? { x: w.still ? w.x + (w.behind ? 1.2 : 2.6) * (w.x > (w.x < -19 ? -38 : 0) ? -1 : 1) : w.x, z: w.still && !w.behind ? -39 + 6 * Math.round((w.z + 39) / 6) : w.z, y: w.y || 0 } : null; };
    T.opts = function (k) { const a = [], j = st().job; if (x.cur().lockdown || x.lock && x.lock()) return a; if (j && (j.kind === 'pass' && !j.done && k === j.to)) a.push({ id: 'T_give', t: 'Pass him the folded paper' }); if (j && k === j.k && (j.done || j.kind === 'fetch' && (S().inv[j.item] || 0) >= j.n)) a.push({ id: 'T_give', t: j.done ? '"It\'s done." (get paid)' : 'Hand over what he asked for' }); if (DO[k] && x.cur().free) a.push({ id: 'T_do', t: DO[k][0] }); return a; };
    T.act = function (k, c) { return c === 'T_give' ? T.give(k) : DO[k][1](); };
    return T;
  };
})();

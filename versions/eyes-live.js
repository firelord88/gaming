/* LIFE SENTENCE — how men size each other up. Everybody on the block, you included, is seen as prey, as a predator, or as
   neither, and it moves with what people do in front of witnesses. Preying here means taking a man's food, money and peace. */
(function () {
  'use strict';
  const G = window.G, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const WOLF = { tiny: 48, rowA: 55, duke: 46, w7: 50, w18: 55, w33: 85, w34: 60, w44: 65 }, LAMB = { nathan: -36, w1: -42, w9: -50, w11: -60, w12: -34, w35: -65, w42: -36, w45: -34 }, ELDER = ['raymond', 'dom2', 'w0', 'w21', 'w48', 'w20'];
  G.Eyes = function (x, A) {
    const S = x.S, Y = {}, narr = x.narr, say = x.say, choose = x.choose, adj = x.adj, day = function () { return S().day; }, nm = function (k) { return A.ledger.nameOf(k); }, W = function (k) { return /^w/.test(k) ? G.walkers[+k.slice(1)] : null; }, soup = function (n) { return n + (n === 1 ? ' soup' : ' soups'); };
    const st = Y.state = function () { const s = S(); return s.eyes || (s.eyes = { men: {}, menace: 0, push: 0, was: 'none', wing: {}, took: 0, quiet: 0 }); };
    const word = function (v) { return v >= 40 ? 'predator' : v <= -30 ? 'prey' : 'none'; };
    Y.WORD = { predator: 'Predator', prey: 'Prey', none: 'Neither' };
    Y.isMan = function (k) { const w = W(k); return k !== 'alvarez' && k !== 'briggs' && k !== 'clerk' && k !== 'f1' && k !== 'f2' && !(w && w.guard); };
    const base = function (k) { return WOLF[k] || LAMB[k] || (ELDER.indexOf(k) >= 0 ? 12 : (A.ledger.temper(k) - 45) * 0.5); };
    Y.of = function (k) { return clamp(base(k) + (st().men[k] || 0), -100, 100); }; Y.seen = function (k) { return word(Y.of(k)); };
    Y.shift = function (k, n) { if (k && Y.isMan(k)) st().men[k] = clamp(Y.of(k) + n, -100, 100) - base(k); };
    // you: strength alone earns respect. It takes preying on people to be seen as a predator
    const mine = function () { return (A.tier.score() - 48) * 0.8 + st().menace * 0.9; };
    Y.me = function () { return Math.round(clamp(mine() + st().push, -100, 100)); }; Y.my = function () { return word(Y.me()); };
    Y.setMe = function (v) { st().push = clamp(v, -100, 100) - mine(); st().was = Y.my(); }; Y.set = function (k, w) { Y.shift(k, { predator: 65, prey: -60, none: 0 }[w] - Y.of(k)); };
    const menace = function (n) { st().menace = clamp(st().menace + n, 0, 100); };
    Y.tag = function (k) { if (!Y.isMan(k)) return ''; const w = Y.seen(k); return w === 'none' ? '' : ' (' + w + ')'; };
    const alive = function (k) { return !A.blood.dead(k) && A.ledger.man(k).hole <= day(); };

    // the block makes up its mind about you, out loud
    async function verdict() {
      const e = st(), n = Y.my(), o = e.was; if (n === o) return; e.was = n;
      if (n === 'prey') await narr(`Conversations don't stop when you walk by anymore. They get quieter, and somebody laughs. You've been sized up, and you came out small. They see you as prey.`);
      if (n === 'predator') await narr(`A man gets up from the table when you sit down at it. Then another one. Nobody says why. They see you as a predator now, and the ones who aren't scared of you are curious.`);
      if (n === 'none') await narr(o === 'prey' ? `Somebody asks to sit at your table, instead of telling you to leave it. You aren't prey anymore.` : `A man holds a door for you without checking your hands first. It's been long enough. They've stopped seeing a predator.`);
      adj('mind', n === 'prey' ? -3 : n === 'none' ? 3 : 0);
    }

    // ------------------------------------------------- talking to a man
    Y.greet = function (k) {
      const w = W(k), me = Y.my(), him = Y.seen(k); if (!w || w.behind || Math.random() < 0.3) return null;
      if (st().wing[k]) return x.pick([`Nobody's bothered me all week. That's you, isn't it?`, `I saved you a seat.`]);
      if (me === 'predator') return him === 'prey' ? x.pick([`I don't have anything today. I swear.`, `Please. I already gave.`, `Okay. Okay. What do you want?`]) : him === 'predator' ? x.pick([`Look who it is. There's enough here for both of us, long as you know which half is mine.`, `I like how you work.`]) : x.pick([`Whatever you're selling, no.`, `Say it from there. I can hear you fine.`]);
      if (me === 'prey') return him === 'predator' ? x.pick([`There he is. My favorite customer.`, `You lost, little man? Good.`]) : him === 'prey' ? x.pick([`They got you too, huh?`, `Stay close to the wall. It helps.`]) : x.pick([`Stand up straight. They're watching.`, `You eating? You look like you're not eating.`]); return null;
    };
    Y.opts = function (k) {
      const w = W(k), d = S().done; if (!w || w.guard || w.behind || w.still || !x.cur().free || k === 'w35') return []; const him = Y.seen(k), a = [], e = st();
      if (him === 'prey' && !e.wing[k]) a.push({ id: 'E_wing', t: 'Tell him he\'s under your protection' });
      if (!e.wing[k] && !A.crews.of(k) && him !== 'predator' && !d['e_' + k]) a.push({ id: 'E_take', t: him === 'prey' ? 'Shake him down. He\'s easy prey' : 'Try to shake him down' });
      if (him === 'predator' && !d['e_' + k]) a.push({ id: 'E_stare', t: 'Stare him down' }); if (e.wing[k] && !d['ef_' + k]) a.push({ id: 'E_owe', t: 'Ask what he can do for you' }); return a;
    };
    Y.act = async function (k, c) {
      const s = S(), e = st(), N = nm(k), w = W(k); s.done['e_' + k] = true;
      if (c === 'E_wing') { e.wing[k] = day(); A.ledger.trust(k, 15); Y.shift(k, 14); menace(-10); adj('trust', 2); adj('mind', 3); await say(N, x.pick([`Why? What do you want for it?`, `For real? You mean that?`])); await narr(`You tell him nothing, and that he should sit where people can see the two of you. It's a promise. Somebody will test it.`); return verdict(); }
      if (c === 'E_owe') {
        s.done['ef_' + k] = true; await say(N, x.pick([`You're the reason I sleep at night. Name it.`, `I don't have much. What do you need?`]));
        const q = await choose([{ id: 's', t: 'A few soups' }, { id: 'w', t: 'Do your laundry and clean your cell' }, { id: 'b', t: 'Company after count', if: G.hardOn() && !s.done.company && !(s.prey && s.prey.hurt > 6) }, { id: 'n', t: '"Nothing. Keep your head down."' }]);
        if (q === 's') { const n = 1 + Math.floor(Math.random() * 3); x.item('ramen', n); x.toast('+' + soup(n), 'good'); A.ledger.trust(k, -2); await narr(`He counts them out of his box without arguing. It's what protection costs in here, and you both know the price.`); }
        if (q === 'w') { adj('mind', 3); await narr(`By evening your blues are folded square and the floor of your cell has been scrubbed. He did the corners twice.`); }
        if (q === 'b') { s.done.company = true; await x.spend(async function () { await narr(`He nods too quickly. After count he's at your door, and he doesn't look at you while he waits.`); x.closeDialog(); await x.fade(true); await x.sleep(900); await x.fade(false); await narr(`Afterwards he goes back to his own cell without a word. The protection holds. Whatever else was between you is harder to name now.`); adj('mind', -2); A.ledger.trust(k, -8); }); }
        if (q === 'n') { A.ledger.trust(k, 8); adj('mind', 3); await narr(`He looks at you like he's waiting for the catch. There isn't one. He'll remember that longer than anything you could have taken.`); }
        return verdict();
      }
      if (c === 'E_take') {
        const p = 0.45 + (A.tier.score() - 35) / 130 - Y.of(k) / 160; menace(12); A.ledger.trust(k, -25); adj('heat', 5); adj('mind', -2); s.bond.nathan -= 2; s.bond.raymond -= 2;
        if (Math.random() < p) { const n = 2 + Math.floor(Math.random() * 4); x.item('ramen', n); x.toast('+' + soup(n), 'good'); Y.shift(k, -10); adj('rep', 2); e.took++; await narr(x.pick([`You stand a little too close and don't say anything. ${N} looks for an officer, and there isn't one, and he empties his shirt.`, `"That's a nice box," you tell ${N}. "Heavy." He opens it himself. He's done this before, with somebody else.`])); return verdict(); }
        await say(N, Y.seen(k) === 'prey' ? `No. Not you too. No.` : `You got the wrong one.`); const q = await choose([{ id: 'f', t: 'Take it from him (fight)' }, { id: 'n', t: 'Laugh it off' }]);
        if (q === 'n') { adj('rep', -3); Y.shift(k, 8); await narr(`You laugh. He doesn't. Everybody who was watching goes back to what they were doing, a little disappointed in you.`); return verdict(); }
        const f = await A.fight(A.foeWalker(w)); if (s.stats.health <= 0) return; if (f === 'win') { const n = 3 + Math.floor(Math.random() * 4); x.item('ramen', n); x.toast('+' + soup(n), 'good'); menace(8); } return verdict();
      }
      if (c === 'E_stare') {
        if (Math.random() < 0.3 + (A.tier.score() - 30) / 110 - (Y.of(k) - 50) / 200) { adj('rep', 4); Y.shift(k, -6); await narr(`It goes on for a long time. Then ${N} finds something interesting on the television. The whole dayroom saw who looked away.`); return verdict(); }
        await say(N, `You got something on your mind?`); const q = await choose([{ id: 'f', t: 'Show him (fight)' }, { id: 'n', t: 'Look away' }]); if (q === 'f') await A.fight(A.foeWalker(w)); else { adj('rep', -4); await narr(`You look away first. It's a small thing, and everybody writes it down.`); } if (s.stats.health > 0) return verdict();
      }
    };

    // ------------------------------------------------- what happens around you
    const near = function (r) { const p = G.player; return G.walkers.filter(function (w) { return !w.guard && !w.still && !w.y && !w.path && !w.frozen && w.lk && w.g.visible && p.y < 1 && alive(w.lk) && Math.hypot(w.x - p.x, w.z - p.z) < r; }); };
    async function pressed(w) { // a predator thinks you are easy
      const k = w.lk, N = nm(k), s = S(), n = Math.min(s.inv.ramen, 3 + Math.floor(Math.random() * 4)); A.ledger.meet(k); w.known = true;
      await say(N, n ? x.pick([`Hold up. What's in the shirt? Call it ${soup(n)} and you can keep walking.`, `You eat too much, Reed. Let me help you with that. ${soup(n)}.`]) : `Nothing on you? Then you owe me. I'll remember it.`);
      const pal = near(9).find(function (q) { return q !== w && A.ledger.man(q.lk).t >= 45; }), c = await choose([{ id: 'p', t: 'Give him the ' + soup(n), if: n > 0 }, { id: 'no', t: '"No." Don\'t move' }, { id: 'f', t: 'Hit him first (fight)' }, { id: 'pal', t: 'Look over at ' + (pal ? nm(pal.lk) : ''), if: !!pal }, { id: 'crew', t: 'Tell him who you run with', if: !!A.crews.member() }, { id: 'w', t: 'Walk away fast' }]);
      if (c === 'p') { x.item('ramen', -n); adj('rep', -3); Y.shift(k, 4); await narr(`He pats your cheek. He'll be back, because it worked.`); }
      if (c === 'w') { adj('rep', -2); await narr(`You can hear him laughing all the way to the stairs.`); }
      if (c === 'pal') { A.ledger.trust(pal.lk, -4); Y.shift(k, -4); await narr(`${nm(pal.lk)} gets up slowly and comes and stands next to you, and doesn't say anything at all. ${N} counts two of you, and remembers he's late for something.`); }
      if (c === 'crew') { if (Math.random() < 0.8) await narr(`He looks at the cloth on your wrist and does some arithmetic. "Didn't see it," he says. "No disrespect."`); else { await say(N, `They're not here, though.`); await A.fight(A.foeWalker(w)); } }
      if (c === 'no') { if (Math.random() < 0.35 + A.tier.score() / 150) { adj('rep', 5); Y.shift(k, -6); await narr(`You don't raise your voice and you don't step back. It takes him a while to understand that you mean it. "Alright," he says. "Just asking."`); } else { await narr(`He takes that as an answer to a different question.`); const f = await A.fight(A.foeWalker(w)); if (f === 'win') adj('rep', 4); } }
      if (c === 'f') { const f = await A.fight(A.foeWalker(w)); if (f === 'win') adj('rep', 6); } if (S().stats.health > 0) await verdict();
    }
    async function hunting(w, q) { // one man preying on another, with you in the room
      const k = w.lk, v = q.lk, N = nm(k), M = nm(v), e = st(), mine_ = !!e.wing[v]; w.known = q.known = true; A.ledger.meet(k); A.ledger.meet(v);
      await narr(mine_ ? `${N} has ${M} backed up against the wall by the phones. ${M} is looking straight at you. You made him a promise.` : x.pick([`${N} sits down next to ${M} and starts eating off his tray. ${M} lets him.`, `${N} has a hand on the back of ${M}'s neck, like they're friends. ${M} is emptying his pockets.`]));
      const c = await choose([{ id: 'in', t: mine_ ? 'Keep your promise. Step in' : 'Step in' }, { id: 'pay', t: 'Pay ' + N + ' to leave him alone (5 soups)', if: S().inv.ramen >= 5 }, { id: 'cut', t: 'Ask ' + N + ' for a share', if: !mine_ }, { id: 'no', t: 'Mind your business' }]);
      if (c === 'in') { let ok = Math.random() < 0.2 + A.tier.score() / 130; if (ok) await narr(`"He's done giving," you say. ${N} looks you over, and then he gets up as if it was his idea.`); else { await say(N, `Then I'll take it from you.`); ok = await A.fight(A.foeWalker(w)) === 'win'; if (S().stats.health <= 0) return; if (!ok) await narr(`It didn't go your way. But ${M} got out the door while it was happening, and he saw who did that for him.`); } A.ledger.trust(v, ok ? 16 : 10); if (ok) { Y.shift(k, -10); Y.shift(v, 8); adj('rep', 5); } menace(-8); adj('mind', 4); }
      if (c === 'pay') { x.item('ramen', -5); A.ledger.trust(v, 10); Y.shift(k, 3); await narr(`${N} counts them. "Pleasure," he says. You've bought ${M} a week, maybe.`); }
      if (c === 'cut') { x.item('ramen', 2); x.toast('+2 soups', 'good'); menace(10); A.ledger.trust(k, 6); A.ledger.trust(v, -20); Y.shift(v, -8); adj('mind', -3); await narr(`${N} grins and slides you two. ${M} doesn't look at him anymore. He looks at you.`); }
      if (c === 'no') { Y.shift(v, -8); Y.shift(k, 4); adj('mind', -2); if (mine_) { delete e.wing[v]; A.ledger.trust(v, -35); adj('trust', -5); adj('rep', -4); await narr(`You look at the floor. When you look up, ${M} is still looking at you, and then he isn't, ever again.`); } else await narr(`You mind your business. So does everybody else. That's how it works, and that's how it keeps working.`); } await verdict();
    }
    let cool = 9, shy = 0; Y.step = function (dt) {
      if (!x.cur().free) return false; cool -= dt; shy -= dt;
      if (shy <= 0 && Y.my() === 'predator') { shy = 2.5; const p = G.player; near(5).forEach(function (w) { if (w.route || Y.seen(w.lk) !== 'prey' || st().wing[w.lk]) return; const d = Math.hypot(w.x - p.x, w.z - p.z) || 1; if (d < 2.2) return; w.tx = w.x + (w.x - p.x) / d * 3; w.tz = w.z + (w.z - p.z) / d * 3; w.wait = 0; }); } // the scared ones drift away from you
      const s = S(); if (cool > 0 || s.ap <= 0 || A.crews.state().run) return false; cool = 7; const e = st(), me = Y.my(), L = near(7).filter(function (w) { return Y.seen(w.lk) === 'predator' && ['w33', 'w34'].indexOf(w.lk) < 0; }); if (!L.length) return false; const w = x.pick(L), crew = A.crews.member();
      if (me === 'prey' && !s.done.pressed && day() >= e.quiet && !(crew && A.crews.of(w.lk) === crew) && Math.random() < 0.5) { s.done.pressed = true; e.quiet = day() + 2; x.run(function () { return pressed(w); }); return true; }
      const V = near(12).filter(function (q) { return Y.seen(q.lk) === 'prey' && Math.hypot(q.x - w.x, q.z - w.z) < 9; }); if (V.length && !s.done.hunting && Math.random() < (V.some(function (q) { return e.wing[q.lk]; }) ? 0.35 : 0.2)) { s.done.hunting = true; x.run(function () { return hunting(w, V.find(function (q) { return e.wing[q.lk]; }) || V[0]); }); return true; } return false;
    };
    Y.onFight = function (c, res) { const k = c.lk || c.id; if (!k || !Y.isMan(k) || !(W(k) || A.ledger.keys().indexOf(k) >= 0)) return; if (res === 'win') { if (Y.seen(k) === 'prey') menace(6); Y.shift(k, -12); } else if (res !== 'broken') Y.shift(k, 8); };
    Y.morning = async function () {
      const e = st(), me = Y.my(), s = S(); e.menace = Math.max(0, e.menace - 3); for (const k in e.wing) { if (!alive(k)) { delete e.wing[k]; continue; } Y.shift(k, 1); } if (A.custody.locked()) return; await verdict();
      const ws = Object.keys(e.wing); if (ws.length && Math.random() < 0.15) { const k = x.pick(ws); x.item('ramen', 2); await narr(`Two soups under your pillow, and a note in careful capitals: THANKS. ${nm(k)} won't quite meet your eye at chow.`); }
      if (me === 'predator' && e.took >= 3 && Math.random() < 0.09) { const L = G.walkers.filter(function (w) { return !w.guard && !w.still && !w.y && w.g.visible && w.lk && w.lk !== 'w35' && alive(w.lk) && Y.seen(w.lk) === 'prey' && !e.wing[w.lk]; }); if (L.length) { e.took = 0; const w = L[0]; await narr(`${nm(w.lk)} is standing in your way, shaking, with a lock tied in a sock. There are three more behind him. You took from every one of them.`); const f = await A.fight(A.foeWalker(w)); if (s.stats.health <= 0) return; if (f !== 'win') { adj('rep', -8); e.menace = Math.max(0, e.menace - 25); } Y.shift(w.lk, 30); await verdict(); return; } }
      if (me === 'predator' && Math.random() < 0.1) { x.item('ramen', 2); adj('heat', 3); await narr(`Two soups on your bunk, and nobody around. You didn't ask for them. Somebody is paying you not to notice him.`); }
      if (me === 'prey' && Math.random() < 0.12) { const good = A.ledger.keys().find(function (k) { return ELDER.indexOf(k) >= 0 && A.ledger.man(k).met && alive(k); }); if (good) { await say(nm(good), x.pick([`They think you're food. Lift something. Win something. Sit with somebody. Do one of those before Friday.`, `It isn't about being bad. It's about not being alone. Come eat with us.`])); adj('mind', 2); } }
    };
    Y.line = function () { return { prey: 'They see you as prey. Win fights, get stronger, make friends or join a crew to change it.', predator: 'They see you as a predator. Weak men hide from you, officers watch you, and somebody may try to stop you.', none: 'They see you as neither prey nor predator.' }[Y.my()]; };
    return Y;
  };
})();

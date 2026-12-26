/* LIFE SENTENCE — the man who picks out new arrivals, and what it takes to live with or past him. Everyone here is an adult.
   Nothing sexual is shown or described: scenes cut away, and the writing stays with what it costs. The whole storyline can be
   switched off on the title screen. The player can squeeze weaker men for commissary, and cannot assault anyone. */
(function () {
  'use strict';
  const G = window.G, KEY = 'lifesentence.hard', clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  G.hardOn = function () { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
  G.setHard = function (on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* storage blocked */ } };
  // the officer lines are written for a man; this turns one round for a woman
  G.she = function (t) { return String(t).replace(/\bhimself\b/g, 'herself').replace(/\bhe\b/g, 'she').replace(/\bHe\b/g, 'She').replace(/\bhim\b/g, 'her').replace(/\bhis\b/g, 'her').replace(/\bHis\b/g, 'Her'); };
  const V = 'w33', D = 'w34', N = 'w35', NEW = [['Sims', 24], ['Colby', 27], ['Whitlock', 31], ['Ames', 26], ['Farris', 29]];
  G.Prey = function (x, A) {
    const S = x.S, P = {}, narr = x.narr, say = x.say, choose = x.choose, adj = x.adj, day = function () { return S().day; }, W = function (k) { return G.walkers[+k.slice(1)]; }, man = function (k) { return A.ledger.man(k); };
    // stage: 0 not yet, 1 turned down, 2 under him, 3 paying somebody, 4 finished
    const st = P.state = function () { const s = S(); if (!s.prey) { s.prey = { stage: 0, next: 0, asks: 0, hurt: 0, crisis: 0, nu: null, nuDay: 0, n: 0 }; if (s.men) { man(N).hole = 8000; } } return s.prey; };
    const up = function () { return !A.blood.dead(V) && man(V).hole <= day(); }, home = function () { return A.custody.home().house === 'blk'; }, hide = function (k, d) { man(k).hole = day() + d; W(k).g.visible = false; W(k).on = false; };
    const foe = function (k, hp, pow, tip) { return { c: W(k), name: W(k).name, hp: hp, pow: pow, spd: 1, aggr: 0.62, guard: 0.26, dodge: 0.06, combo: 0.3, pref: 1.3, like: [2, 3, 2, 2], tip: tip }; };
    P.dress = function () { const p = st(); if (p.nu) { W(N).name = p.nu; A.ledger.rename(N, p.nu); } };

    // ------------------------------------------------------- the approach
    async function approach() {
      const p = st(); man(V).met = true; p.next = day() + 3 + (Math.random() * 3 | 0);
      if (A.crews.member()) { p.stage = 4; await narr(`A big man you've seen but never spoken to sits down across from you, smiling. Then he sees the cloth on your wrist. "My mistake," Vaughn says, and takes his smile to somebody else's table.`); return; }
      await narr(`There's a bag of commissary on your bunk: soups, shower shoes, a honey bun. A big man is leaning in your doorway, watching you look at it.`); await say('Vaughn', `That's from me. Man comes in here alone, he needs somebody. I look after my friends, and my friends look after me.`);
      await narr(`He looks at you a little too long, and you understand exactly what he's asking for. Behind him a man named Dutch is watching the tier. You've heard about this. Everybody has.`); return answer(false);
    }
    async function answer(again) {
      const p = st(), c = await choose([{ id: 'no', t: again ? '"The answer is still no."' : '"Take it back. I\'m not that."' }, { id: 'hit', t: 'End it now. Hit him first (fight)' }, { id: 'pay', t: 'Say you\'ll get protection' }, { id: 'tell', t: 'Report him to an officer' }, { id: 'yes', t: 'Give in, and get his protection' }]);
      if (c === 'hit') return strike(); if (c === 'pay') return protect(); if (c === 'tell') return report(false); p.asks++;
      if (c === 'yes') { p.stage = 2; p.nuDay = day() + 12 + (Math.random() * 8 | 0); await narr(`You say yes the way a man hands over his wallet. The door closes.`); await cut(); await narr(`Afterwards you wash until the water runs out. Nobody will lay a hand on you now. That was the price, and you'll be paying it until he finds somebody newer.`); adj('mind', -14); adj('rep', -8); p.hurt = Math.max(p.hurt, 3); return; }
      p.stage = 1; await say('Vaughn', again ? `I'm not asking anymore. I'm telling you what day it is.` : `Think about it. I'm patient.`); await narr(again ? `He isn't smiling now. Dutch cracks his neck.` : `He leaves the bag. He's still smiling, but his eyes have stopped.`); adj('mind', -3); if (!again) adj('rep', 2);
    }
    const cut = async function () { x.closeDialog(); await x.fade(true); await x.sleep(900); await x.fade(false); };
    async function strike() {
      const p = st(); await narr(`You don't let him finish the sentence.`); const f = await A.fight(foe(V, 118, 13, 'Big, slow and sure of himself. Make him miss.')); if (S().stats.health <= 0) return;
      if (f === 'win') { p.stage = 4; adj('rep', 14); adj('mind', 6); if (up()) hide(V, 6); await narr(`Word goes down the tier faster than you can walk it. When Vaughn comes back he eats at a different table, facing the other way.`); return; } p.stage = 1; p.next = day() + 3; await narr(f === 'broken' ? `They pull the two of you apart. "This isn't over," he says, and he sounds pleased about it.` : `He stands over you, breathing. "See, now you owe me," he says.`);
    }
    async function protect() {
      const p = st(), s = S(), d = A.crews.state(), L = ['row', 'cuervos', 'bayou'].filter(function (q) { return !A.crews.hostile(q); }), c = await choose([{ id: 'w', t: 'Pay a crew to stand near you ($15 a week)', if: s.money >= 15 && L.length > 0 }, { id: 's', t: 'Pay them in soups (30 a week)', if: s.inv.ramen >= 30 && L.length > 0 }, { id: 'd', t: 'Ask the Deacons for help (free, if they trust you)', if: d.std.deacons >= 20 && s.stats.trust >= 15 }, { id: 'r', t: 'Ask Raymond to speak to him', if: s.bond.raymond >= 14 && home() }, { id: 'no', t: 'You have nothing to offer anybody' }]);
      if (c === 'no') { p.stage = 1; await say('Vaughn', `Protection from who?`); return; }
      if (c === 'r') { s.bond.raymond -= 6; if (Math.random() < 0.6) { p.stage = 4; await narr(`Raymond is gone eleven minutes. When he comes back he sits down and picks up his book. "He won't bother you," he says. "Don't ask me what that cost."`); adj('mind', 5); } else { p.stage = 1; await narr(`Raymond comes back with a split lip and his glasses in two pieces. "I tried, youngster."`); adj('mind', -4); } return; }
      p.stage = 3; p.by = c === 'd' ? 'deacons' : x.pick(L); p.due = day() + 7; p.soup = c === 's'; if (c === 'w') x.cash(-15); if (c === 's') x.item('ramen', -30); d.std[p.by] = clamp(d.std[p.by] + 4, 0, 100); await narr(c === 'd' ? `Pope hears you out with his eyes closed. "You'll eat with us until he loses interest," he says. "Bring nothing. Owe nothing."` : `Two men start walking a few steps behind you. Vaughn sees them, and he tips his head, like a man who's been outbid.`); adj('mind', 3);
    }
    async function report(after) {
      const p = st(); await say('Officer Alvarez', after ? `Sit down. You don't have to say it standing up. I believe you.` : `There's a federal law about this, and I've read it. Tell me his name.`); A.snitch.talk(after ? 5 : 10); if (up()) hide(V, 30); if (man(D).hole <= day()) hide(D, 14); p.stage = 4; adj('mind', after ? 10 : 5); adj('trust', 3);
      await narr(after ? `She stays past the end of her shift. There's a nurse, a kit, a form with your number on it and not your name. Vaughn is off the block before supper. It doesn't undo anything. It's the first thing all week that somebody did for you.` : `They walk him off the block that afternoon for thirty days. A few men look at you differently. A few of them look grateful.`);
    }

    // ---------------------------------------------------------- the attack
    async function jump() {
      const p = st(), s = S(); await narr(x.pick([`The shower empties out all at once. Somebody is standing in the doorway with his arms folded, and Vaughn is behind him.`, `Your door rolls at the wrong time. Two men come in. Vaughn pulls a blanket across the bars.`]));
      const dutch = !A.blood.dead(D) && man(D).hole <= day(), a = dutch ? await A.fight(foe(D, 88, 11, 'He only has to hold you. Put him down fast.')) : 'win'; if (s.stats.health <= 0) return; let f = a, hp = dutch ? A.lastHp : 1; if (a === 'win' && !A.blood.dead(V) && man(V).hole <= day()) f = await A.fight(foe(V, 108, 13, 'You are tired, and he is counting on it.'), { start: Math.max(0.45, hp) }); if (s.stats.health <= 0) return;
      if (f === 'win') { p.stage = 4; adj('rep', 18); adj('mind', 5); if (up()) hide(V, 12); if (man(D).hole <= day()) hide(D, 8); await narr(`Neither one of them gets up. You stand there shaking until your legs work, and then you walk out past everybody. Nobody ever tries that again.`); return; }
      if (f === 'broken') { p.next = day() + 3; await narr(`Whistles, boots, pepper spray. For once the officers are early. Vaughn looks back at you while they cuff him, like he's marking a page.`); return; }
      // cut away: no description
      await cut(); s.stats.health = Math.max(12, s.stats.health); p.hurt = 14; p.was = true; p.stage = 1; p.next = day() + 8 + (Math.random() * 5 | 0); adj('health', -Math.min(14, s.stats.health - 6)); adj('mind', -26);
      await narr(`You're on the floor, and it's over, and the water is still running. They raped you. You make yourself think the word once, so that it's true and you didn't imagine it.`); await narr(`It wasn't something you did. It wasn't something you failed to do. Two men decided it, and they are the only ones who did.`);
      const c = await choose([{ id: 'tell', t: 'Tell Officer Alvarez' }, { id: 'nurse', t: 'Go to the infirmary, and say as little as you can' }, { id: 'friend', t: s.bond.nathan >= s.bond.raymond ? 'Tell Nathan' : 'Tell Raymond' }, { id: 'none', t: 'Tell nobody' }]);
      if (c === 'tell') { p.told = true; return report(true); }
      if (c === 'nurse') { p.told = true; adj('health', 10); p.hurt -= 4; await say('Nurse Ibarra', `I'm not going to ask you anything you don't want to answer. I'm going to sit here, and the door is locked from our side. You can come back tomorrow. You can come back every day.`); }
      if (c === 'friend') { p.told = true; p.hurt -= 4; adj('mind', 7); const w = s.bond.nathan >= s.bond.raymond ? 'nathan' : 'raymond'; s.bond[w] = Math.min(100, s.bond[w] + 6); await say(w === 'nathan' ? 'Nathan' : 'Raymond', w === 'nathan' ? `I'm not going to say anything smart. I'm just going to stay here. Is that all right?` : `Happened to me in '09. I never told anybody that. You're still you. Took me four years to find that out, so I'm telling you today.`); }
      if (c === 'none') { adj('mind', -4); await narr(`You carry it back to your cell by yourself. It's heavier that way, but you don't know that yet.`); }
    }

    // when it gets to be too much. Returns true if it took the place of an ending
    P.breaking = async function () {
      const p = st(), s = S(); if (p.crisis || !p.hurt || s.stats.mind > 12) return false; p.crisis = day();
      await narr(`You've been very calm since this morning. You gave your soups away. You wrote your sister a letter and didn't seal it. You've decided something, and nobody knows.`); const c = await choose([{ id: 's', t: 'Say it out loud to somebody' }, { id: 'n', t: 'Say nothing' }]);
      await narr(c === 's' ? `"I don't think I should be by myself tonight." It comes out so quietly that you're not sure you said it. But a chair scrapes, and somebody is already on his way to you, and somebody else is calling for the nurse.` : `Somebody notices the letter. That's all it takes: one man reading an envelope and deciding to be nosy. There's a hand on your shoulder, and it doesn't let go, and there are voices calling for the nurse.`);
      await cut(); await narr(`You wake up in the infirmary with a light on and a woman in a cardigan sitting by the bed. She's a counselor. She asks what you'd like to be called, and then she waits, as if she has all day. It turns out that she does.`); await say('Ms. Adler', `You wanted it to stop. That makes sense to me. There are other ways to make it stop, and they're slower, and I'll do them with you. Tuesdays and Fridays. Deal?`);
      x.caption('This is a story. If any of it is close to home, you can talk to someone right now: in the US, call or text 988, any time.', 12000); s.stats.mind = 46; s.stats.health = Math.max(50, s.stats.health); p.hurt = Math.ceil(p.hurt / 2); p.counsel = true; if (p.stage < 4) { p.stage = 4; if (up()) hide(V, 60); await narr(`She wrote a name down, too, without asking you for it. Vaughn is off the block by morning.`); } x.hud(); return true;
    };
    P.canTalk = function () { const p = st(); return (p.hurt > 0 || p.counsel) && p.last !== day(); };
    P.counsel = async function () { const p = st(); p.last = day(); p.counsel = true; await x.spend(async function () { await narr(x.pick([`You talk about your sister's dog for forty minutes. In the last five you talk about the other thing. Ms. Adler doesn't write anything down.`, `She teaches you to name five things you can see. It sounds stupid. That night, at two in the morning, it works.`, `"What would you tell him," she says, "if it had happened to a friend?" You think about it all the way back down the hall.`])); adj('mind', 10); p.hurt = Math.max(0, p.hurt - 4); if (!p.hurt && p.was && !p.well) { p.well = true; await narr(`You notice, on some ordinary afternoon, that you've gone a whole day without thinking about it. It isn't gone. It just isn't driving anymore.`); adj('mind', 6); } }); };

    // -------------------------------------------------------- the new man
    async function arrival() {
      const p = st(), n = NEW[p.n % NEW.length], was = p.stage === 2; p.n++; p.nu = n[0]; p.deal = null; p.nuDay = day() + 24 + (Math.random() * 14 | 0); const m = man(N); m.hole = 0; m.met = true; m.t = 15; P.dress(); W(N).on = true; if (p.was || was) adj('mind', -2);
      await narr(`A new man is standing in the dayroom with his property bag. ${n[0]}, ${n[1]} years old, first time down. He's trying to look like he isn't looking at anything.`); if (!G.hardOn() || !up()) { x.caption('You could look out for ' + n[0] + ', or you could squeeze him. Walk up and talk to him.', 6000); return; }
      await narr(`Vaughn is already looking at him.${was ? ' He walks past you without a word. Just like that, you don\'t belong to him anymore.' : ''}`); if (was) { p.stage = 4; adj('mind', 8); }
      const c = await choose([{ id: 'warn', t: 'Warn him, and tell him where to sit' }, { id: 'stand', t: 'Get between them (fight)' }, { id: 'tell', t: 'Tell Officer Alvarez before anything happens' }, { id: 'no', t: 'Look at your shoes' }]);
      if (c === 'warn') { m.t += 25; adj('mind', 5); adj('trust', 3); await say(n[0], `Why are you telling me this?`); await say('Stefan', `Because nobody told me.`); } if (c === 'tell') { m.t += 10; return report(false); }
      if (c === 'stand') { const f = await A.fight(foe(V, 112, 13, 'He did not expect anybody to stand up.')); if (S().stats.health <= 0) return; m.t += 35; if (f === 'win') { p.stage = 4; adj('rep', 12); adj('mind', 10); if (up()) hide(V, 20); await narr(`Vaughn goes to the infirmary, and ${n[0]} sits down at your table without asking. He's still shaking. You push him half your tray.`); } else { adj('mind', 5); await narr(`You lose. But it took long enough, and it was loud enough, that every officer on the block is standing there when it ends. He'll have to pick another day.`); } }
      if (c === 'no') { adj('mind', -9); await narr(`You look at your shoes. They're good shoes. Two mornings later ${n[0]} won't look at anybody either.`); }
    }
    P.broke = function () { return S().money < 15 && S().inv.ramen < 10; };
    async function flash() { if (Math.random() < 0.13) { await narr(`A flashlight in the bars. "Both of you. Up."`); A.custody.case('Sexual misconduct', 1); } }
    P.opts = function (k) {
      const p = st(), a = [], w = /^w/.test(k) ? W(k) : null; if (!x.cur().free || !w) return a;
      if (k === N && p.nu) { if (p.deal !== 'look') a.push({ id: 'P_look', t: 'Look out for him' }); if (p.deal !== 'rent') a.push({ id: 'P_rent', t: 'Charge him rent (4 soups a week, or else)' }); }
      if (k === V && p.stage === 1) a.push({ id: 'P_hit', t: 'Settle it right here (fight)' }); if (['w6', 'w8', 'w12', 'w19', 'w20'].indexOf(k) >= 0 && !S().done.company && !(p.hurt > 6) && G.hardOn()) {
        if (man(k).t >= 40) a.push({ id: 'P_co', t: 'Ask if he\'d like some company' }); else if (['w8', 'w19'].indexOf(k) >= 0 && S().inv.ramen >= 8) a.push({ id: 'P_buy', t: 'Pay him for his company (8 soups)' }); if (P.broke() && man(k).met) a.push({ id: 'P_sell', t: 'You have no money. Offer him another kind of trade' });
      } return a;
    };
    P.open = async function (k, c) {
      const p = st(), m = man(k), nm = A.ledger.nameOf(k);
      if (c === 'P_hit') return strike(); if (c === 'P_look') { p.deal = 'look'; m.t += 20; adj('trust', 3); adj('mind', 3); await narr(`You tell him the short version, the one Raymond told you. He listens like it's the only thing holding the roof up.`); return; }
      if (c === 'P_rent') { p.deal = 'rent'; m.t = Math.max(0, m.t - 25); adj('rep', 4); adj('mind', -5); S().bond.raymond -= 4; S().bond.nathan -= 5; await say(nm, `Rent on what?`); await say('Stefan', `On breathing. Fridays.`); await narr(`He counts out what he has. Across the dayroom, Raymond has seen the whole thing. He folds his newspaper and goes inside.`); return; }
      if (c === 'P_buy') { S().done.company = true; x.item('ramen', -8); await say(nm, `Eight's fair. Come by after count.`); await x.spend(async function () { await cut(); await narr(`It was friendly, and it was business. He counts the soups twice, and wishes you a good night like he means it.`); adj('mind', 5); A.ledger.trust(k, 3); await flash(); }); return; }
      if (c === 'P_sell') { const g = await choose([{ id: 'r', t: 'For 12 soups' }, { id: 'c', t: 'For $15 on your books' }, { id: 'f', t: 'For a coffee, two tuna and a soap' }, { id: 'no', t: 'Change your mind' }]); if (g === 'no') { await narr(`You ask him about the weather instead.`); return; } S().done.company = true; await say(nm, x.pick([`You sure? Then alright.`, `I can do that. Nobody hears it from me.`])); await x.spend(async function () { await cut(); if (g === 'r') { x.item('ramen', 12); x.toast('+12 soups', 'good'); } if (g === 'c') x.cash(15); if (g === 'f') { x.item('coffee', 1); x.item('tuna', 2); x.item('soap', 1); } p.sold = (p.sold || 0) + 1; await narr(p.sold === 1 ? `He keeps his word, and he doesn't make it strange. You put everything in your lock box and sit there for a minute. You needed it, and now you have it. Both of those are true.` : `It's easier than the first time. You try not to think about whether that's good.`); adj('mind', -4); if (p.sold > 2 && Math.random() < 0.4) { adj('rep', -4); await narr(`People talk. They were always going to.`); } await flash(); }); return; }
      if (c === 'P_co') { S().done.company = true; if (Math.random() > 0.72) { await say(nm, `I like you, Reed. Not like that. We're good, though.`); return; } await say(nm, x.pick([`Took you long enough to ask.`, `...Yeah. I'd like that.`])); await x.spend(async function () { await cut(); await narr(x.pick([`It's quiet afterwards, and nobody owes anybody anything. In here, that's rarer than the rest of it.`, `You talk until count, mostly about food. For an hour or two nobody was a number.`])); adj('mind', 9); A.ledger.trust(k, 6); if (S().flags.nathan === 'love') { S().bond.nathan -= 8; await narr(`Nathan doesn't say anything at breakfast. He doesn't have to.`); } await flash(); }); }
    };

    // ------------------------------------------------------- every morning
    P.morning = async function () {
      const p = st(), d = day(), s = S(), on = G.hardOn(); P.dress(); if (p.hurt > 0) { adj('mind', -Math.min(4, 1 + Math.ceil(p.hurt / 4))); if (Math.random() < 0.3) await narr(x.pick([`You sleep in your boots with your back against the wall.`, `A hand on your shoulder in the chow line, and you're across the room before you know you moved.`, `You haven't used the shower in three days. Nobody says anything. That's almost worse.`])); if (p.told || p.counsel) p.hurt = Math.max(0, p.hurt - 1); else if (d % 3 === 0) p.hurt = Math.max(1, p.hurt - 1); }
      if (await P.breaking()) return; if (A.custody.locked() || !home() || d < 6) return;
      if (d % 7 === 3 && p.nu && man(N).hole <= d) { if (p.deal === 'rent') { const r = Math.random(); if (r < 0.14) { await say(p.nu, `I'm done. I'd rather get hit.`); p.deal = null; const f = await A.fight(foe(N, 74, 9, 'He is terrified, and he has nothing to lose.')); if (f !== 'win') adj('rep', -10); return; } if (r < 0.26) { p.deal = null; await narr(`${p.nu} told somebody. Good for him, you think, before you can stop yourself.`); A.custody.case('Extortion', 2); return; } x.item('ramen', 4); x.toast('+4 soups from ' + p.nu, ''); adj('mind', -2); } if (p.deal === 'look') { adj('mind', 2); if (Math.random() < 0.5) { x.item('ramen', 1); await narr(`${p.nu} leaves one soup on your bunk. He doesn't have many. You eat it like it's worth something.`); } } }
      if (p.nuDay && d >= p.nuDay) return arrival(); if (!p.nuDay) p.nuDay = d + 18;
      if (!on || p.stage === 4) return; if (A.blood.dead(V)) { if (p.stage) { p.stage = 4; await narr(`Vaughn's bunk is stripped to the springs. You stand and look at it for a while. You sleep that night, all the way through.`); adj('mind', 6); } return; } if (!up()) return;
      if (p.stage === 0 && (p.next ? d >= p.next : d >= 6 && Math.random() < 0.4)) return approach();
      if (p.stage === 1 && A.crews.member()) { p.stage = 4; await narr(`Vaughn looks at the cloth on your wrist for a long moment, and then he finds somewhere else to be.`); return; }
      if (p.stage === 1 && d >= p.next) { p.next = d + 3 + (Math.random() * 3 | 0); if (p.asks >= 2 || p.was || p.asks && Math.random() < 0.4) return jump(); await narr(`Vaughn sits down next to you in the chow hall. Not across. Next to.`); return answer(true); }
      if (p.stage === 3 && p.by !== 'deacons' && d >= p.due) { const have = p.soup ? s.inv.ramen >= 30 : s.money >= 15, c = await choose([{ id: 'y', t: 'Pay ' + A.crews.data[p.by].n + ' for another week (' + (p.soup ? '30 soups' : '$15') + ')', if: have }, { id: 'n', t: 'Stop paying' }]); if (c === 'y') { if (p.soup) x.item('ramen', -30); else x.cash(-15); p.due = d + 7; p.weeks = (p.weeks || 0) + 1; if (p.weeks >= 3) { p.stage = 4; await narr(`"He's moved on," one of them tells you. "Keep your money."`); } } else { p.stage = 1; p.next = d + 2; await narr(`The two men behind you aren't there anymore. You notice the quiet first.`); } }
      if (p.stage === 3 && p.by === 'deacons' && d >= p.due + 7) { p.stage = 4; await narr(`Vaughn has stopped looking your way. "Told you," Pope says. "Pass the salt."`); }
      if (p.stage === 2 && Math.random() < 0.3) { adj('mind', -6); const c = await choose([{ id: 's', t: 'Keep your head down until he finds somebody newer' }, { id: 'hit', t: 'No more. Fight him' }, { id: 'tell', t: 'Tell Officer Alvarez' }, { id: 'pay', t: 'Find protection somewhere else' }]); if (c === 's') p.hurt = Math.min(14, p.hurt + 1); if (c === 'hit') return strike(); if (c === 'tell') return report(true); if (c === 'pay') return protect(); }
    };
    P.today = function () { const p = st(), a = []; if (p.stage === 1 && up() && p.asks) a.push('Vaughn is not taking no for an answer. Get protection, tell someone, or be ready to fight'); if (P.canTalk() && p.hurt) a.push('You can talk to the counselor in the infirmary'); return a; };
    P.epitaph = function () { const p = st(); return p.was ? `There's a thing that happened to you this year, and you didn't let it be the only thing. ${p.told || p.counsel ? 'You told someone. That was the hardest thing you did in here, harder than any fight.' : 'You still haven\'t told anyone. Some night you will.'}` : null; };
    return P;
  };
})();

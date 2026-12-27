/* LIFE SENTENCE — game state, UI, and story */
(function () {
  'use strict';
  const G = window.G;
  const $ = function (id) { return document.getElementById(id); };
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, G.fast ? ms / 25 : ms); }); };
  const SAVE_KEY = 'lifesentence.save.v1';

  // ------------------------------------------------------------------ state
  let S;
  function newState() {
    return {
      day: 1,
      stats: { health: 90, mind: 85, rep: 10, trust: 10, heat: 5 },
      money: 0, debt: 0, ap: 0, job: null,
      inv: { ramen: 0, coffee: 0, tuna: 0, soap: 0, stamps: 0 },
      bond: { nathan: 0, raymond: 0 },
      skill: { str: 5, wind: 5 }, favor: null,
      flags: {}, done: {}, me: JSON.parse(JSON.stringify(G.DEFAULT_ME)),
    };
  }
  const F = function () { return S.flags; };
  const STAT_NAMES = { health: 'Health', mind: 'Mind', rep: 'Reputation', trust: 'Trust', heat: 'Heat' };

  // the script uses stand-in names (Stefan, Reed) and an age; the player's own go in as each line is shown
  function me(t) {
    if (t == null || !S || !S.me) return t; const m = S.me; t = String(t);
    if (!m.first) return t; return t.replace(/thirty-two years old/g, G.ageWord(m.age) + ' years old').replace(/\b(Stefan|Reed)\b/g, function (w) { return w === 'Stefan' ? m.first : m.last; });
  }
  // fifteen years to start with; what you do inside can add to it
  function term() { return S.life || S.murders ? 'LIFE' : (15 + (S.extra || 0)) + ' YEARS'; }

  function save() {
    if (!S || lock || endingShown) return false;
    S.pos = [G.player.x, G.player.z, G.player.rot, G.player.y];
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
  }
  function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stats && s.day == null) s.day = [1, 3, 5, 8, 14, 30, 180, 365][s.di || 0]; return s && s.stats ? s : null; } catch (e) { return null; } }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage unavailable */ } }

  // --------------------------------------------------------------------- UI
  function toast(text, cls) {
    const d = document.createElement('div'); d.className = 'toast ' + (cls || ''); d.textContent = me(text);
    $('toasts').appendChild(d); setTimeout(function () { d.remove(); }, 3000);
  }
  function adj(stat, n) {
    if (!n) return;
    S.stats[stat] = Math.max(0, Math.min(100, S.stats[stat] + n));
    const good = stat === 'heat' ? n < 0 : n > 0;
    toast((n > 0 ? '+' : '') + n + ' ' + STAT_NAMES[stat], good ? 'good' : 'bad');
    (good ? G.sfx.good : G.sfx.bad)();
    hud();
  }
  function bond(who, n) {
    S.bond[who] = Math.max(-20, Math.min(100, S.bond[who] + n));
    if (A && A.ledger) A.ledger.trust(who, n / 2, true);
    toast((who === 'nathan' ? 'Nathan' : 'Raymond') + (n > 0 ? ' will remember that' : ' pulls back a little'), n > 0 ? 'good' : 'bad');
  }
  function cash(n) { S.money = Math.max(0, Math.round((S.money + n) * 100) / 100); toast((n > 0 ? '+' : '−') + G.usd(Math.abs(n)) + ' on your books', n > 0 ? 'good' : 'bad'); hud(); }
  function item(k, n) { S.inv[k] = Math.max(0, S.inv[k] + n); hud(); }

  let lastTurn = '';
  let mugOf = null; // a new photograph whenever your face changes, taken inside a frame so it is painted over before anybody sees it
  function mugshot() { const k = JSON.stringify(S.me && S.me.look || 0) + S.me.last; if (k === mugOf || $('hud').hidden) return; mugOf = k; setTimeout(function () { const f = function () { G.updates.splice(G.updates.indexOf(f), 1); const u = G.Art.mug(); if (u) $('mug').style.backgroundImage = 'url(' + u + ')'; }; G.updates.push(f); }, 1300);
 }
  function hud() {
    ['health', 'mind', 'rep', 'trust', 'heat'].forEach(function (k) {
      $('b-' + k).style.width = S.stats[k] + '%'; $('v-' + k).textContent = S.stats[k];
    });
    mugshot(); S.money = Math.round(S.money * 100) / 100; $('money').textContent = G.usd(S.money); $('myname').textContent = (S.me.last + ', ' + S.me.first).toUpperCase(); $('term').textContent = term(); $('custody').textContent = A && A.custody ? A.custody.name() : '';
    const inv = [];
    if (S.inv.ramen) inv.push(S.inv.ramen + ' soups'); if (S.inv.coffee) inv.push(S.inv.coffee + ' coffee');
    if (S.inv.tuna) inv.push(S.inv.tuna + ' tuna'); if (S.inv.soap) inv.push('soap'); if (S.inv.stamps) inv.push(S.inv.stamps + ' stamps');
    if (A && A.store && A.store.count()) inv.push(A.store.count() + ' other things'); if (S.debt) inv.push('OWES ' + S.debt + ' soups');
    $('skills').textContent = 'Strength ' + Math.floor(S.skill.str) + ' · Wind ' + Math.floor(S.skill.wind);
    $('inv').textContent = inv.join(' · ') || 'Nothing in your lock box';
    const d = cur();
    $('daylabel').textContent = 'DAY ' + d.n; $('daytitle').textContent = d.title;
    $('ap').textContent = (d.free ? CLOCK[Math.max(0, Math.min(6, 6 - S.ap))] + '  ' : '') + (S.ap > 0 ? '●'.repeat(S.ap) + '○'.repeat(Math.max(0, d.ap - S.ap)) : 'Day is done');
  }

  // dialog
  let dlgResolve = null, typeTimer = null, fullText = '', choiceBtns = [];
  function say(who, text) { who = me(who); text = me(text);
    return new Promise(function (res) {
      $('dialog').hidden = false; $('choices').innerHTML = ''; choiceBtns = [];
      $('speaker').textContent = who || ''; $('speaker').hidden = !who; if (who && G.talk) G.talk(who);
      const el = $('dtext'); el.className = who ? '' : 'narr';
      fullText = text; let i = 0; el.textContent = '';
      $('dnext').hidden = false;
      clearInterval(typeTimer);
      typeTimer = setInterval(function () {
        i += 2; el.textContent = fullText.slice(0, i);
        if (i >= fullText.length) { clearInterval(typeTimer); typeTimer = null; }
      }, 16);
      dlgResolve = res;
    });
  }
  const narr = function (text) { return say(null, text); };
  function advance() {
    if (!dlgResolve) return;
    if (typeTimer) { clearInterval(typeTimer); typeTimer = null; $('dtext').textContent = fullText; return; }
    const r = dlgResolve; dlgResolve = null; G.sfx.blip(); r();
  }
  function choose(opts) {
    return new Promise(function (res) {
      opts = opts.filter(function (o) { return o.if !== false; });
      $('dialog').hidden = false; $('dnext').hidden = true;
      const box = $('choices'); box.innerHTML = ''; choiceBtns = [];
      opts.forEach(function (o, i) {
        const b = document.createElement('button'); b.className = 'choice';
        b.innerHTML = '<span class="k">' + (i + 1) + '</span><span></span>'; b.lastChild.textContent = me(o.t);
        b.onclick = function () { box.innerHTML = ''; choiceBtns = []; G.sfx.blip(); res(o.id); };
        box.appendChild(b); choiceBtns.push(b);
      });
    });
  }
  function closeDialog() { $('dialog').hidden = true; $('choices').innerHTML = ''; }
  $('dialog').addEventListener('click', function (e) { if (!e.target.closest('.choice')) advance(); });

  function caption(text, ms) {
    const el = $('caption'); el.textContent = me(text); el.classList.add('on');
    clearTimeout(caption.t); caption.t = setTimeout(function () { el.classList.remove('on'); }, ms || 5200);
  }
  async function fade(on) { $('fade').classList.toggle('on', on); await sleep(650); }
  async function card(big, small, ms) {
    $('card-big').textContent = big; $('card-small').textContent = small || '';
    $('card').classList.add('on'); await sleep(ms || 2600); $('card').classList.remove('on'); await sleep(500);
  }
  async function prose(lines) {
    for (let i = 0; i < lines.length; i++) {
      $('card-big').textContent = ''; $('card-small').textContent = me(lines[i]); $('card').classList.add('on', 'prose');
      await new Promise(function (r) {
        const done = function () { $('card').removeEventListener('click', done); proseSkip = null; r(); };
        proseSkip = done; $('card').addEventListener('click', done);
      });
      $('card').classList.remove('on'); await sleep(350);
    }
    $('card').classList.remove('prose');
  }
  let proseSkip = null;

  // run a blocking scene
  let busy = true;
  async function run(fn) {
    if (busy && run.depth) return fn();
    busy = true; G.locked = true; run.depth = 1; $('prompt').hidden = true;
    try { await fn(); } catch (e) { console.error(e); }
    run.depth = 0; closeDialog();
    if (endingShown) return;
    const st = S.stats;
    if (st.health <= 0) return ending('infirmary');
    if (st.mind <= 12 && cur().free) { run.depth = 1; try { await A.prey.breaking(); } catch (e) { console.error(e); } run.depth = 0; closeDialog(); }
    if (st.mind <= 0) return ending('walls');
    if (st.heat >= 100) { run.depth = 1; try { await A.custody.overheat(); } catch (e) { console.error(e); } run.depth = 0; closeDialog(); }
    objectives(); busy = false; G.locked = false; save();
  }
  function face(npc) {
    const p = G.player, dx = npc.x - p.x, dz = npc.z - p.z;
    p.turnTo = Math.atan2(dx, dz);
    if (npc.pose === 'stand') npc.turnTo = Math.atan2(-dx, -dz);
  }

  // ------------------------------------------------------------- objectives
  const BUNK = { x: -16.3, z: -28.6 }, CELL = { x: -15.2, z: -27 };
  function complete(id) { if (!S.done[id]) { S.done[id] = true; G.sfx.good(); } objectives(); }
  function activeObj() { return cur().obj.filter(function (o) { return !o.if || o.if(); }); }
  function allDone() { return activeObj().every(function (o) { return o.opt || S.done[o.id]; }); }
  function objectives() { A.trade.place();
    const list = activeObj(), ul = $('objlist'); ul.innerHTML = '';
    let target = null;
    list.forEach(function (o) {
      const li = document.createElement('li'); li.textContent = o.text + (o.opt ? ' (optional)' : '');
      if (S.done[o.id]) li.className = 'done'; else if (!o.opt && !target) { target = o; li.className = 'cur'; }
      ul.appendChild(li);
    });
    if (!lock) A.ledger.today().forEach(function (t) { const li = document.createElement('li'); li.className = 'cur'; li.textContent = t; ul.appendChild(li); });
    if (S.favor && !lock) { const li = document.createElement('li'); li.className = 'cur'; li.textContent = S.favor.text; ul.prepend(li); }
    if (!target && !lock) {
      const li = document.createElement('li'); li.className = 'cur'; li.textContent = cur().free ? 'Your time is your own. Return to your bunk to end the day' : 'Return to your bunk to end the day'; ul.appendChild(li);
      G.setMarker(BUNK);
    } else if (target) {
      const p = typeof target.at === 'string' ? G.npcs[target.at] : target.at;
      G.setMarker(p ? { x: p.x, z: p.z } : null);
    }
    if (!lock) A.crews.today().forEach(function (t) { const li = document.createElement('li'); li.className = 'cur'; li.textContent = me(t); ul.prepend(li); });
    if (!lock && waypoint) G.setMarker(waypoint);
    else if (!lock && S.favor) { const q = A.favorPos(); G.setMarker({ x: q.x, z: q.z }); }
    else if (!lock && cur().free) { const q = [A.crews.marker(), A.tier.marker()].find(function (z) { return z && A.custody.can(z); }); if (q) G.setMarker(q); }
    hud();
  }

  // ------------------------------------------------------- free activities
  // One block of the day passes. On ordinary days the light moves with it.
  const CLOCK = ['6:00 AM', '8:00 AM', '10:00 AM', '1:00 PM', '4:00 PM', '6:30 PM', '9:00 PM'], LIGHT = ['dawn', 'day', 'day', 'hot', 'day', 'dusk', 'evening'];
  function daylight() { if (cur().free) G.setSky(LIGHT[Math.max(0, Math.min(6, 6 - S.ap))]); }
  function tick() { S.ap = Math.max(0, S.ap - 1); daylight(); hud(); if (A && A.custody) A.custody.onTick(); }
  let waypoint = null, A = null;
  async function spend(fn) {
    if (S.ap <= 0) { await narr(`There's no time left today. Count is coming.`); return false; }
    tick(); await fn(); hud();
    if (cur().free && !A.mission && S.stats.health > 0 && HOUSE() && Math.random() < 0.18) { const ev = pick(EVENTS.filter(function (e) { return !e.if || e.if(); })); await ev.fn(); }
    return true;
  }
  const HOUSE = function () { const l = A.custody.eff(); return l === 'G2' || l === 'G3'; }; // still living on A-Block
  // ------------------------------------------------------------------ talks
  const D = function () { return cur().n; };
  const talk = {};

  talk.raymond = async function () {
    const d = D(), R = 'Raymond';
    if (d === 1 && !S.done.raymond) {
      await narr(`He's maybe fifty-two, reading glasses pushed up on his forehead. He looks at your property bag before he looks at you.`);
      await say(R, `New guy?`);
      await say('Stefan', `Yeah.`);
      await say(R, `How much time you got?`);
      await narr(`You hesitate. You have not said the number out loud since the courtroom.`);
      await say('Stefan', `Fifteen years.`);
      await narr(`Raymond closes his book on one finger.`);
      await say(R, `Well, then. You better learn how to live in here. Bottom bunk's yours. Don't touch my stuff, and I won't touch yours.`);
      await say(R, `So what's your situation? You got people outside? Money coming? Anybody waiting on you in here?`);
      await narr(`You can't tell whether he's interested or testing you.`);
      const c = await choose([
        { id: 'a', t: `"First time. I don't know anybody here. I'm just trying to do my time."` },
        { id: 'b', t: `"I'd rather not talk about my personal life."` },
        { id: 'c', t: `"I'm going to be fine. I can take care of myself."` },
        { id: 'd', t: `"I'm new. Maybe you can show me how things work around here."` },
      ]);
      if (c === 'a') { await say(R, `Good answer. True, and short. Keep answering like that.`); bond('raymond', 10); adj('trust', 5); adj('rep', 2); }
      if (c === 'b') { await say(R, `Fair. A man who keeps his business to himself gets to keep his business.`); bond('raymond', 4); adj('rep', 3); }
      if (c === 'c') { await say(R, `Mm. Everybody's fine on day one. Don't say that out on the tier — somebody will make you prove it.`); bond('raymond', -5); adj('rep', -3); }
      if (c === 'd') { await say(R, `I'm not a tour guide. But ask a real question and I'll give a real answer. That's more than most get.`); bond('raymond', 7); adj('trust', 3); }
      await say(R, `You want the short version of how to live in here, or you want to find out the long way?`);
      const r = await choose([{ id: 'y', t: `"Give me the short version."` }, { id: 'n', t: `"I'll figure it out."` }]);
      if (r === 'y') {
        await say(R, `There's the rules in the handbook and the rules people live by. Learn both.`);
        await say(R, `Don't touch another man's property. Don't borrow what you can't pay back. Don't take a gift you can't explain. Nothing in here is free.`);
        await say(R, `Stay clean. Keep your word. Mind your business — not every argument needs you in it.`);
        await say(R, `And don't pretend to be tougher than you are. Your biggest mistake will be thinking you have to prove something to everybody.`);
        F().rules = true; adj('mind', 3); bond('raymond', 3);
      } else { await say(R, `Long way it is.`); }
      await say(R, `Count's in ten minutes. Be on your bunk.`);
      G.npcs.raymond.known = true; complete('raymond'); return;
    }
    if (d === 8 && F().briggsAsked && !F().briggsDone) {
      await say(R, `Briggs? That man's been walking packages through this block six years. Know who caught cases for it? Not Briggs.`);
      await say(R, `Fifty dollars. That's what a man gets for turning fifteen years into twenty-five, and doing them in a cage inside the cage. Tell him no. Say it polite. Say it once. And don't ever be alone with him.`);
      F().briggsAdvice = true; bond('raymond', 3); return;
    }
    if (d === 14 && !S.done.meet) { return lockdownStart(); }
    if (d === 30 && !S.done.rep) {
      await say(R, `Thirty days. You want to know what the building says about you?`);
      await narr(`You do, and you don't.`);
      const st = S.stats;
      if (F().gang) await say(R, `They say you belong to Cutter now. Notice the word I picked. Belong.`);
      else if (F().enemy) await say(R, `They say you got a mouth on you, and the Row has a long memory. Walk with your eyes up.`);
      else if (st.rep >= 28) await say(R, `They say you're solid. You mind your business, you don't run your mouth, you didn't fold when the alarm went. That's about the best a new man gets.`);
      else if (F().mark) await say(R, `They say you're green. Green isn't a crime. But somebody's going to test it.`);
      else await say(R, `Mostly they don't say anything at all. In here, that's a compliment.`);
      if (S.debt > 0) await say(R, `And they say you owe. A man who owes isn't a man in here. He's an account. Fix it.`);
      if (st.heat >= 40) await say(R, `The officers know your name, too. That's never the kind of famous you want.`);
      if (F().savedNathan) await say(R, `I heard what you did for the library man during the lockdown. Not smart. But I'd rather cell with not-smart than with a man who steps over somebody.`);
      await say(R, `One month. A hundred and seventy-nine to go. Don't count them. I only do it because I'm old.`);
      bond('raymond', 4); complete('rep'); return;
    }
    if (d === 180 && !F().dukeDone) {
      await say(R, `Duke found you, huh. Everybody in here has a story, youngster. Some people sell dreams. Some sell lies. And some are trying to get you killed.`);
      await say(R, `Ask yourself why a man who knows the way out is still standing in the yard.`);
      F().dukeWarned = true; complete('advice'); return;
    }
    if (d === 365 && !S.done.ray365) {
      await narr(`Raymond is sitting with a cup of coffee going cold. He pushes the other stool out with his foot.`);
      await say(R, `One year today. You know what the biggest mistake new guys make?`);
      await narr(`You shake your head.`);
      await say(R, `They think prison is about being the toughest person in the building.`);
      await narr(`He smiles. It takes ten years off him.`);
      await say(R, `It's not. It's about making it through another day without giving this place more of your life than it already took.`);
      const c = await choose([
        { id: 'a', t: `"I think I finally understand that."` },
        { id: 'b', t: `"I couldn't have done the year without you."` },
        { id: 'c', t: `Say nothing. Just sit with him.` },
      ]);
      if (c === 'a') await say(R, `Understanding it's the easy part. You have to understand it again tomorrow.`);
      if (c === 'b') { await say(R, `Yes you could. You'd have just been dumber about it.`); bond('raymond', 5); }
      if (c === 'c') await narr(`The television plays to nobody. The two of you sit until the coffee is gone.`);
      adj('mind', 5); complete('ray365'); return;
    }
    // generic
    const lines = [
      `Read something. Lift something. Write somebody. That's the whole secret, and nobody believes it.`,
      `Watch who's friendly for no reason. Friendly isn't loyal.`,
      `You hear a rumor, let it die with you. Don't carry another man's story around.`,
      `Some officers are professional. Some aren't. Some inmates are decent. Some aren't. Don't judge by the uniform — either one.`,
    ];
    await say(R, lines[(S.day + S.ap) % lines.length]);
    const c = await choose([{ id: 'cards', t: `"Deal the cards, old man." (friendly game)` }, { id: 'help', t: `"I'm broke. How do I eat?"`, if: A.lockerWorth() === 0 }].concat(A.ledger.opts('raymond'), [{ id: 'no', t: `Leave him to his book` }]));
    if (await A.ledger.open('raymond', c)) return;
    if (c === 'cards') { await A.cardTable(R, { friendly: true, cap: 5 }); S.bond.raymond = Math.min(100, S.bond.raymond + 1); }
    if (c === 'help') { await say(R, `Three ways. Work for somebody, play for it, or fight for it. The first one's slow and it's the only one I'd do twice.`); await say(R, `Ask any man on the block if he needs something done. And eat your tray. It's free and it's terrible.`); }
  };

  const tellAlvarez = function () { return A.snitch.alvarez(); }; // inside, A is her name
  talk.alvarez = async function () {
    const A = 'Officer Alvarez', d = D();
    if (d === 8 && !S.done.job) {
      await say(A, `Reed. Classification cleared you for a work assignment. I've got three openings.`);
      const c = await choose([
        { id: 'library', t: `Library — shelving and the book cart` + (S.bond.nathan >= 5 ? ` (Nathan asked for you)` : ``) },
        { id: 'kitchen', t: `Kitchen — hot, hard, and you eat first` },
        { id: 'laundry', t: `Laundry — quiet money pressing other men's whites` },
      ]);
      S.job = c;
      if (c === 'library') { await say(A, `Cole could use the help. He's turned down four guys. Don't make him regret asking.`); bond('nathan', 6); }
      if (c === 'kitchen') { await say(A, `Three-thirty wake-up. Don't steal the food. Everybody steals the food. Don't get caught stealing the food.`); adj('health', 3); }
      if (c === 'laundry') await say(A, `What you do with an iron on your own time is your business. Until it becomes mine.`);
      await say(A, `And Reed — I treat people the way they treat me. That's the whole arrangement.`);
      adj('trust', 3); complete('job'); return;
    }
    await say(A, [`Keep it moving, Reed.`, `You need something, put in a request slip. That's what they're for.`, `Stay out of the middle and you and I will never have a problem.`][S.day % 3]); if (cur().free) await tellAlvarez();
  };

  talk.briggs = async function () {
    const B = 'Officer Briggs', d = D();
    if (d === 8 && !F().briggsDone) {
      if (!F().briggsAsked) {
        await narr(`Briggs doesn't call you over. He just looks at the spot on the floor in front of his desk until you're standing on it.`);
        await say(B, `Reed. Fifteen years, no flag, no people, clean jacket. You know what that makes you?`);
        await say('Stefan', `No, sir.`);
        await say(B, `Useful. Nobody watches a man like you.`);
        await say(B, `There's a bag in the bottom of the laundry cart. It needs to be in E-4 before chow. You walk it over, and fifty dollars shows up on your books from somebody's aunt.`);
        await narr(`He says it the way a man orders lunch.`);
        F().briggsAsked = true;
      } else await say(B, `Well? Cart's not going to sit there all day.`);
      const c = await choose([
        { id: 'no', t: `"No disrespect, sir. I can't get involved in that."` },
        { id: 'yes', t: `"…Where's the cart?"` },
        { id: 'wait', t: `"Give me a minute to think."`, if: !F().briggsAdvice },
      ]);
      if (c === 'wait') { await say(B, `Think fast.`); caption('Raymond is at the far table. He would know what this is.'); return; }
      if (c === 'no') {
        await say(B, `Huh. A man with principles. We'll see what those are worth on commissary day.`);
        await narr(`He writes something down. It might be nothing. He wants you to wonder.`);
        adj('trust', 6); adj('heat', 3); F().briggsRefused = true;
        caption('You could write this up — there are grievance forms at the desk in your cell.', 7000);
      } else {
        await say(B, `Far wall. Bottom of the cart. Don't make a parade out of it.`);
        const bag = { x: 10.4, y: 0.92, z: -39.75, held: false };
        A.errand(bag, [
          { x: 10.4, z: -38.6, fn: async function () { bag.held = true; await narr(`The bag weighs almost nothing. That's the part that scares you. E-4 is forty feet away.`); } },
          { x: 11.4, z: -21, fn: async function () { bag.held = false; bag.x = 1e4; await narr(`You didn't breathe the whole way. A hand takes it through the bars. Nobody says thank you.`); } },
        ], async function () { cash(50); adj('heat', 20); adj('trust', -6); F().mule = true; F().briggsDone = true; complete('briggs'); });
        return;
      }
      F().briggsDone = true; complete('briggs'); return;
    }
    await say(B, F().mule ? `We're good, Reed. Until we're not.` : `Something you need, inmate?`); if (cur().free) await A.crews.officer(B);
  };

  talk.tiny = async function () {
    const Tn = 'Tiny', d = D();
    if (S.debt > 0 && d !== 14) {
      await say(Tn, `Reed. Dee says you're into the table for ${S.debt}. Today's the day.`);
      const friend = F().nathan === 'love' || F().nathan === 'friend';
      const c = await choose([
        { id: 'pay', t: `Pay him ${S.debt} soups`, if: S.inv.ramen >= S.debt },
        { id: 'later', t: `"I'll have it next store day."` },
        { id: 'favor', t: `"Let me work it off."`, if: !S.favor },
        { id: 'fight', t: `"I'm not paying a rigged table." (fight)` },
      ]);
      if (c === 'pay') { item('ramen', -S.debt); S.debt = 0; await say(Tn, `See? Easy. Table's always open.`); adj('rep', 4); adj('mind', 4); }
      else if (c === 'favor') { const o = S.debt; S.debt = 0; await A.offerFavor(Tn, true, o); }
      else if (c === 'later') {
        if (friend && S.bond.nathan >= 45) {
          await narr(`Before Tiny can answer, a stack of soups lands on the table. Nathan, expression flat as a wall.`);
          await say('Nathan', `He's square. Count it.`);
          await narr(`Later you try to say you'll pay him back. He says that's the difference between him and the table, and changes the subject.`);
          S.debt = 0; bond('nathan', 6); adj('mind', 5);
        } else { S.debt = Math.ceil(S.debt * 1.5); await say(Tn, `Then it's ${S.debt}. Number only goes one direction.`); adj('mind', -6); adj('rep', -4); }
      } else {
        await narr(`He swings first.`);
        const f = await A.fight(A.foe('tiny'), { why: 'debt' });
        if (f === 'win') { S.debt = 0; await narr(`The debt is gone. What replaced it is worse. Dee has friends.`); F().enemy = true; }
        else await say(Tn, `Still ${S.debt}. Now it's ${S.debt} and a sore jaw.`);
      }
      hud(); complete('debt'); return;
    }
    await say(Tn, [`You still here?`, `Dee's table is open if you got soups.`, `I see you, Reed.`][S.day % 3]);
    if (d === 1) return;
    const c2 = await choose([{ id: 'work', t: `"You got any work?" (earn soups)`, if: !S.favor }, { id: 'fight', t: `"You see me? Then see this." (fight)` }].concat(A.ledger.opts('tiny'), [{ id: 'no', t: `Walk on` }]));
    if (await A.ledger.open('tiny', c2)) return;
    if (c2 === 'work') await A.offerFavor(Tn, false);
    if (c2 === 'fight') await spend(async function () { await A.fight(A.foe('tiny')); });
  };

  talk.dee = async function () {
    if (D() === 14) { await say("Lil' Dee", `Not now.`); return; }
    if (D() === 3 && !F().deeMet) {
      F().deeMet = true;
      await say("Lil' Dee", `New fish with a fresh store bag. Sit down, play a hand. Three soups a game. Friendly.`);
      await narr(`You remember what Raymond said about a few packages of ramen.`);
      await A.cardTable("Lil' Dee"); complete('dom'); return;
    }
    await say("Lil' Dee", `You playing or watching?`);
    const c = await choose([{ id: 'cards', t: `Sit down: dominoes, spades, chess or cards` }, { id: 'work', t: `"I'm short. Got any work?"`, if: !S.favor }].concat(A.ledger.opts('dee'), [{ id: 'no', t: `Watching` }]));
    if (await A.ledger.open('dee', c)) return;
    if (c === 'cards') await A.cardTable("Lil' Dee");
    if (c === 'work') await A.offerFavor("Lil' Dee", false);
  };

  // lending and borrowing for men with no other small talk
  async function business(id) {
    const o = A.ledger.opts(id); if (!o.length) return;
    const c = await choose(o.concat([{ id: 'no', t: `Leave it there` }])); await A.ledger.open(id, c);
  }
  talk.cutter = async function () {
    const C = 'Cutter', d = D();
    const offer = async function (final) {
      const c = await choose([
        { id: 'no', t: `"I appreciate it. But I'm doing my own time."` },
        { id: 'think', t: `"Let me think on it."`, if: !final },
        { id: 'join', t: `"I'm in."`, if: !A.crews.member() },
        { id: 'insult', t: `"I don't take orders from a table."` },
      ]);
      if (c === 'no') { await say(C, `Respectful. Alright. We'll see how long alone lasts.`); adj('rep', 6); adj('trust', 3); }
      if (c === 'think') { await say(C, `Think. I'll ask one more time. I never ask three.`); F().cutterPending = true; }
      if (c === 'join') {
        await say(C, `Smart. You eat with us now. And when I ask you something, the answer is yes.`);
        await narr(`Across the yard, Raymond turns and walks the other way.`);
        F().gang = true; F().cutterPending = false; A.crews.state(); A.crews.dress(); adj('rep', 12); adj('heat', 12); adj('trust', -6); bond('raymond', -8);
      }
      if (c === 'insult') { await narr(`Nobody at the table moves. That's the frightening part.`); await say(C, `Okay.`); F().enemy = true; F().cutterPending = false; adj('rep', 4); adj('mind', -4); }
      if (c !== 'think') F().cutterPending = false;
    };
    if (d === 5 && !S.done.cutter) {
      await narr(`He's the biggest man on the yard and the quietest. The men around him stop talking when you get close.`);
      await say(C, `Reed. Fifteen years. No people, no flag.`);
      await say(C, `A man alone in here is a man waiting on an accident. The Row looks after its own. Costs you nothing today.`);
      await narr(`Today. You heard the word.`);
      await offer(false); G.npcs.cutter.known = true; complete('cutter'); return;
    }
    if (d === 30 && F().cutterPending) { await say(C, `You've had your time to think. Last ask.`); await offer(true); complete('cutter30'); return; }
    if (d === 180 && F().gang && !S.done.hold) {
      await say(C, `Need you to hold something in your house tonight. One night. You don't look at it, you don't ask.`);
      const c = await choose([{ id: 'y', t: `Take it.` }, { id: 'n', t: `"I can't. Not that."` }]);
      if (c === 'y') { await narr(`You don't look at it. You don't sleep, either. At 4 AM the shakedown team hits the tier, and somebody knew exactly which mattress.`); adj('heat', 32); adj('mind', -8); }
      else { await say(C, `That wasn't a question.`); await narr(`They explain it to you in the shower, where the cameras don't reach. Three ribs' worth of explanation.`); adj('health', -28); adj('rep', 3); }
      complete('hold'); return;
    }
    await say(C, F().gang ? `Stay close, Reed.` : F().enemy ? `…` : `Reed.`);
    await business('cutter');
  };

  talk.nathan = async function () {
    const N = 'Nathan', d = D(), n = G.npcs.nathan;
    if (d === 1) { await narr(`He doesn't look up from the paperback. Not today.`); return; }
    if (d === 3 && !S.done.library) {
      await narr(`It's the man from the dayroom — the one with the paperback. Up close he's about your age, wire glasses mended with thread, pencil behind one ear.`);
      await say(N, `You're staring at those shelves like the menu's in another language.`);
      await say(N, `Nathan Cole. I run the cart. Eleven years in on a twenty-five, before you work out how to ask.`);
      const c = await choose([
        { id: 'rec', t: `"Stefan. What do you give a man who has all the time in the world?"` },
        { id: 'ask', t: `"What are you in for?"` },
        { id: 'quiet', t: `"Just looking."` },
      ]);
      if (c === 'rec') {
        await narr(`Something in his face changes, like a window going up an inch.`);
        await say(N, `Monte Cristo. Everybody in here has read it. Nobody in here is him. But it's a thousand pages, and for a while you get to be somewhere else.`);
        bond('nathan', 12); adj('mind', 5);
      }
      if (c === 'ask') {
        await say(N, `First rule nobody told you: you don't ask a man that. He tells you or he doesn't.`);
        await say(N, `…You didn't know. Now you do. Here. Take a book before you ask somebody who minds.`);
        bond('nathan', 2); adj('rep', -1);
      }
      if (c === 'quiet') { await say(N, `Look all you want. They're the only thing in this building that's free.`); bond('nathan', 5); }
      if (S.inv.coffee > 0) {
        const k = await choose([{ id: 'y', t: `Offer him a shot of your coffee` }, { id: 'n', t: `Keep it to yourself` }]);
        if (k === 'y') {
          item('coffee', -1);
          await say(N, `Raymond tell you not to give things away?`);
          await say('Stefan', `He told me not to take gifts I can't explain. This one I can explain. You gave me a book.`);
          await narr(`He laughs — a real one, surprised out of him.`);
          bond('nathan', 10);
        }
      }
      await narr(`On the cart there's a sketchpad. A child's face in pencil, copied from a photograph — some other man's daughter. It is very good.`);
      n.known = true; complete('library'); return;
    }
    if (d === 5 && !S.done.nathan5) {
      await say(N, `First time on the yard. Want the geography?`);
      await say(N, `Picnic table on the east side belongs to the Row. You don't sit there, you don't lean there. The court's neutral. Mostly.`);
      await say(N, `Weight pit goes by the clock — every crew has an hour. Unaffiliated is right now. And the bleachers are where you go to be left alone.`);
      await say('Stefan', `Where do you go?`);
      await say(N, `The bleachers.`);
      bond('nathan', 6);
      const c = await choose([{ id: 'y', t: `"Spot me on the pull-up bar?" (uses free time)`, if: S.ap > 0 }, { id: 'n', t: `"Thanks for the map."` }]);
      if (c === 'y') { tick(); await narr(`He counts your reps out loud, lying generously about the last three.`); adj('health', 6); bond('nathan', 6); }
      complete('nathan5'); return;
    }
    if (d === 14 && lock && !F().nathanChoice) {
      F().nathanChoice = true;
      await narr(`Nathan is on the floor by the wall, glasses gone, blood coming through his fingers where he's holding his head. The crowd pours around him like he's furniture.`);
      const c = await choose([{ id: 'help', t: `Get him up. Get him to his cell.` }, { id: 'run', t: `Keep moving. You can't help anybody from the hole.` }]);
      if (c === 'help') {
        await narr(`You get his arm over your shoulder. Somebody's elbow catches your jaw. You find his glasses under a boot and you don't stop until he's behind his own bars.`);
        await say(N, `You shouldn't have — Stefan. Go. GO.`);
        F().savedNathan = true; bond('nathan', 25); adj('health', -6); lock.t -= 9;
        G.moveNpc('nathan', 14.5, -21, -Math.PI / 2, 'floor');
      } else { await narr(`You tell yourself Raymond would say you did the smart thing. You don't look back to check.`); bond('nathan', -14); adj('mind', -6); lock.t -= 2; }
      return;
    }
    if (d === 30 && !S.done.nathan30) {
      await narr(`The sun is going down orange behind the towers. Nathan has his sketchpad closed on his knee.`);
      if (F().savedNathan) await say(N, `I never said thank you. For the lockdown. I've been trying to work out how, and it turns out I draw better than I talk.`);
      else if (F().nathanChoice) await say(N, `I saw you go past, in the lockdown. I'm not angry. I'd have told you to run. I still wanted to say I saw.`);
      else await say(N, `Thirty days. You've stopped flinching at the doors. I noticed.`);
      await narr(`He tears out a page and hands it over. It's you. Not the ID photo — you, the first morning, standing in the library looking lost.`);
      await say(N, `You looked like somebody who still had an outside. I wanted to get it down before this place sanded it off.`);
      const c = await choose([
        { id: 'love', t: `Take his hand. "I don't want to be just another guy on your cart route."`, if: S.bond.nathan >= 35 },
        { id: 'friend', t: `"Nobody's looked at me like a person in a month. You're my brother in here."`, if: S.bond.nathan >= 10 },
        { id: 'thanks', t: `"It's good. Thank you."` },
        { id: 'dist', t: `Hand it back. "I can't afford to get close to anybody."` },
      ]);
      if (c === 'love') {
        await narr(`He looks at your hand on his for a long moment. Then at the tower. Then back.`);
        await say(N, `You know what this is, in here. It's a thing people can use. Against you, against me.`);
        await say('Stefan', `Then we're careful.`);
        await say(N, `Then we're careful.`);
        await narr(`He doesn't kiss you. Not here, not under the tower. He lets his shoulder rest against yours, and neither of you moves until the horn calls count.`);
        F().nathan = 'love'; bond('nathan', 20); adj('mind', 14);
      } else if (c === 'friend') {
        await say(N, `Brother. I haven't had one of those since I was nineteen.`);
        await narr(`He holds out a fist. You knock it. It's the most ordinary thing that's happened to you in a month, and it nearly undoes you.`);
        F().nathan = 'friend'; bond('nathan', 14); adj('mind', 10);
      } else if (c === 'thanks') { await say(N, `Keep it somewhere dry.`); bond('nathan', 4); adj('mind', 4); }
      else { await say(N, `…Sure. That's what everybody says in the first year.`); await narr(`He puts the drawing back in the pad very carefully, like it might break.`); F().nathan = 'none'; bond('nathan', -15); adj('mind', -5); }
      complete('nathan30'); return;
    }
    if (d === 180 && !F().dukeDone && !F().nathanDuke) {
      F().nathanDuke = true;
      await say(N, `Duke. Of course. He sold that same door to a kid named Alvarado two summers back.`);
      await say(N, `Alvarado's in administrative segregation until 2040. Duke got a single cell and extra phone time the same week. You do the math.`);
      if (F().nathan === 'love') await say(N, `Stefan. I just found you. Don't let a man like that take you somewhere I can't follow.`);
      F().dukeWarned = true; F().alvarado = true; complete('advice'); return;
    }
    if (d === 365 && !S.done.nathan365) {
      if (F().nathan === 'love') {
        await say(N, `One year. I made you something.`);
        await narr(`It's the yard at dusk, from the bleachers. Two figures, small, shoulders touching. No faces. Nobody could prove a thing.`);
        await say(N, `Next year I'll draw it again and see what changed.`);
        adj('mind', 10);
      } else if (F().nathan === 'friend') {
        await say(N, `A year. You owe the library fourteen overdue books, brother. I've been covering for you.`);
        await narr(`He's grinning. You realize you are too.`); adj('mind', 7);
      } else { await say(N, `One year, Reed. Cart's still open. It was always open.`); adj('mind', 2); }
      complete('nathan365'); return;
    }
    // generic hangout
    const love = F().nathan === 'love';
    await say(N, love ? `There you are.` : `Reed. Returning or borrowing?`);
    const c = await choose([
      { id: 'sit', t: `Sit with him a while (uses free time)`, if: S.ap > 0 },
      { id: 'coffee', t: `Share a shot of coffee (uses free time)`, if: S.ap > 0 && S.inv.coffee > 0 },
      { id: 'cards', t: `Play cards, no pressure (uses free time)`, if: S.ap > 0 },
    ].concat(A.ledger.opts('nathan'), [{ id: 'bye', t: `"Just saying hello."` }]));
    if (await A.ledger.open('nathan', c)) return;
    if (c === 'sit') { tick(); await narr(love ? `He reads to you under his breath, a chapter at a time, and for an hour the walls are just walls.` : `He sketches; you read. Nobody needs anything from anybody. It's the quietest hour of your week.`); bond('nathan', 5); A.bump('nate'); A.gain('nate', 'mind', 6); }
    if (c === 'coffee') { tick(); item('coffee', -1); await narr(`Two plastic cups, hot water from the tap. He tells you about the town he grew up in. You tell him about your sister.`); bond('nathan', 8); A.bump('nate'); A.gain('nate', 'mind', 7); }
    if (c === 'cards') { await A.cardTable(N, { friendly: true, cap: 5 }); S.bond.nathan = Math.min(100, S.bond.nathan + 3); }
    if (c === 'bye') await say(N, `Hello back.`);
  };

  talk.duke = async function () {
    const K = 'Duke';
    if (F().dukeDone) { await say(K, `Offer's closed, Reed.`); return; }
    if (!F().dukeMet) {
      F().dukeMet = true; G.npcs.duke.known = true;
      await narr(`He's all teeth and patience, and he talks without moving his lips much.`);
      await say(K, `Reed. Fifteen years. First-timer. I've been watching how you carry it. You carry it like a man who hasn't accepted it.`);
      await say(K, `I know people. I know this system. I can get you out.`);
    } else await say(K, `You come back to talk sense?`);
    for (;;) {
      const c = await choose([
        { id: 'walk', t: `"Not interested." Walk away.` },
        { id: 'listen', t: `"I'm listening."`, if: !F().dukePitch },
        { id: 'call', t: `"Same door you sold Alvarado?"`, if: !!F().alvarado },
        { id: 'pay', t: `Pay $40 to "hold your place"`, if: !!F().dukePitch && S.money >= 40 },
        { id: 'in', t: `"I'm in. Whatever it takes."`, if: !!F().dukePitch },
        { id: 'later', t: `"I need to talk to somebody first."`, if: !F().dukeWarned },
      ]);
      if (c === 'later') { await say(K, `Talk to whoever. Door doesn't stay open.`); return; }
      if (c === 'listen') {
        F().dukePitch = true;
        await say(K, `A door that's supposed to be locked and isn't. A truck that comes on a schedule. A man on the outside who owes me. That's all you need to know until you're committed.`);
        await narr(`It sounds like every movie you ever saw. That should be the warning. Instead it sounds like air.`);
        continue;
      }
      if (c === 'walk') { await say(K, `Then do your fifteen, youngster. Every day of it.`); adj('trust', 5); adj('mind', -3); break; }
      if (c === 'call') { await narr(`For half a second the teeth go away.`); await say(K, `…Who you been talking to?`); await narr(`He's gone before you can answer. By chow, the whole yard knows the new man saw through Duke.`); adj('rep', 8); adj('trust', 4); adj('mind', 4); break; }
      if (c === 'pay') { await narr(`The money leaves your books in four small transfers to four names you don't know. Duke stops being able to find you after that.`); cash(-40); adj('rep', -5); adj('mind', -6); F().scammed = true; break; }
      if (c === 'in') {
        await narr(`Raymond's voice is in your head. Some people are trying to get you killed.`);
        const k = await choose([{ id: 'y', t: `Go through with it.` }, { id: 'n', t: `Back out while you can.` }]);
        if (k === 'n') { await say(K, `Scared money.`); adj('mind', -2); break; }
        F().dukeDone = true; closeDialog(); await ending('dream'); return;
      }
    }
    F().dukeDone = true; complete('duke');
  };

  talk.clerk = async function () {
    const d = D();
    if (!isStoreDay(d)) { await say('Ms. Okafor', `Window's closed. Store day is Friday.`); return; }
    await say('Ms. Okafor', `ID. …Reed, 784219. You have ${G.usd(S.money)} on your books.`);
    if (A.store.ordered()) { await say('Ms. Okafor', `You already shopped today. One order a week. Next.`); return; }
    closeDialog();
    const any = await A.store.open();
    if (any) { await say('Ms. Okafor', `Next.`); complete('store'); }
    else if (d === 3) await say('Ms. Okafor', `Nothing? Line's behind you, Reed.`);
  };
  const soldier = function (id) {
    return async function () {
      A.ledger.meet(id); G.npcs[id].known = true; await narr(`He looks through you until you leave.`);
      if (D() < 5) return;
      const c = await choose([{ id: 'n', t: `Leave` }].concat(A.ledger.opts(id), [{ id: 'y', t: `Don't leave (fight)` }]));
      if (await A.ledger.open(id, c)) return;
      if (c === 'y') await spend(async function () { await A.fight(A.foe(id)); F().enemy = true; });
    };
  };
  talk.rowA = soldier('rowA'); talk.rowB = soldier('rowB');
  talk.dom2 = async function () { await say('Old Man Suggs', `Forty-one years. Never once seen a man win at this table and keep it.`);
    const c = await choose([{ id: 'cards', t: `Sit in for a hand` }].concat(A.ledger.opts('dom2'), [{ id: 'no', t: `Leave him to his count` }]));
    if (c === 'cards') await A.cardTable('Old Man Suggs'); else await A.ledger.open('dom2', c);
  };
  talk.f1 = talk.f2 = async function () { await narr(`He has nothing to say to you.`); };

  // ---------------------------------------------------------- interactables
  const NPC_LABEL = { clerk: null };
  const things = [];
  function buildThings() {
    things.push({ pos: function () { return A.favorPos() || { x: 1e4, z: 1e4 }; }, r: 2.3, label: function () { return lock ? null : A.favorLabel(); }, act: function () { return A.favorAct(); } });
    Object.keys(G.npcs).forEach(function (id) {
      if (id === 'clerk') return;
      const n = G.npcs[id];
      things.push({
        pos: function () { return n; }, r: 2.3,
        label: function () {
          if (!n.g.visible) return null;
          if (lock) return id === 'nathan' && !F().nathanChoice ? 'Help Nathan' : null;
          if (id === 'dee') return 'Dominoes, spades and cards with ' + n.name;
          return 'Talk to ' + (n.known ? n.name : 'the ' + (id === 'alvarez' || id === 'briggs' ? 'officer' : 'man'));
        },
        act: async function () { face(n); await talk[id](); if (n.known) A.ledger.meet(id); },
      });
    });
    const fixed = function (x, z, r, label, act) { things.push({ pos: function () { return { x: x, z: z }; }, r: r, label: label, act: act }); };
    Object.keys(A.jobs.SITES).forEach(function (k) {
      const q = A.jobs.SITES[k]; fixed(q[0], q[1], 2.0, function () { return lock ? null : A.jobs.label(k); }, function () { return A.jobs.open(k); });
    });
    fixed(38, -4.6, 2.0, function () { return lock ? null : 'Commissary window'; }, talk.clerk);
    const at = function (k, r, label, act) { things.push({ pos: function () { return A.custody.home()[k]; }, r: r, label: label, act: act }); };
    at('bunk', 1.7, function () { return lock ? null : allDone() ? 'Lie down — end the day' : 'Your bunk'; }, bunk);
    at('desk', 1.3, function () { return lock ? null : 'Desk and lock box'; }, desk);
    [[7.1, -13.4], [-30.9, -13.4], [43, -16.5]].forEach(function (q) { fixed(q[0], q[1], 1.7, function () { return lock ? null : 'Use the phone ($3)'; }, async function () {
      if (S.money < 3) { await narr(`Calls cost money. You don't have it.`); return; }
      await spend(async function () {
        S.money -= 3; F().family = (F().family || 0) + 1;
        await narr(`Your sister picks up on the second ring. A recording tells her where the call is from before you can. She accepts the charges anyway.`);
        await narr(`You talk about nothing. Her dog. The weather. It's the best fifteen minutes of the week.`);
        A.bump('phone'); A.gain('phone', 'mind', 9);
      });
    }); });
    A.custody.build(things, fixed); A.crews.build(things);
    const open = function (label) { return function () { return lock ? null : label; }; };
    fixed(-19, 21.4, 2.2, open('Lift weights'), A.weights);
    fixed(-20, 9, 1.8, open('Pull-ups'), A.pullups);
    fixed(-4, -5, 1.9, open('Run laps'), A.laps);
    fixed(16.5, 19, 2.0, open('Shoot hoops'), A.hoops);
    at('floor', 1.0, open('Work out on the floor'), A.floor);
    fixed(0, -40, 2.0, open('Watch television'), A.tv);
    fixed(44.5, 0, 2.3, function () { return lock || S.done.ate ? null : 'Get a tray'; }, A.eat);
    G.walkers.forEach(function (w) {
      things.push({ pos: function () { return w; }, r: w === G.walkers[52] ? 2.4 : 1.7, far: w === G.walkers[52] ? 0.25 : 1.5, label: function () { return lock || !w.g.visible || w.path ? null : 'Talk to ' + w.name + (w.guard ? '' : A.eyes.tag(w.lk)); },
        act: async function () { w.wait = 2; w.tx = w.x; w.tz = w.z; if (!w.still) w.pose = 'stand'; face(w); const fz = w.frozen; w.frozen = true; try { await A.talkWalker(w); } finally { w.frozen = fz; } } });
    });
    fixed(-40, -6.4, 1.9, function () { return lock ? null : 'Read'; }, async function () {
      await spend(async function () { await narr(`You read until the words stop sliding off. For a while you're not anywhere.`); A.bump('read'); A.gain('read', 'mind', 6 + A.store.read()); });
    });
  }
  async function desk() {
    const d = D();
    const c = await choose([
      { id: 'letter', t: `Write a letter home (1 stamp, uses free time)`, if: S.inv.stamps > 0 && S.ap > 0 },
      { id: 'griev', t: `File a grievance about Officer Briggs`, if: !!F().briggsRefused && !F().grievance && d === 8 },
      { id: 'ink', t: 'Get the kit out and take a tattoo customer', if: A.ink.state().kit && S.ap > 0 && !A.custody.locked() },
      { id: 'slip', t: 'Fill out a commissary slip', if: A.store.storeDay() && !A.store.ordered() && !lock && ['G4', 'G5', 'SEG'].indexOf(A.custody.eff()) >= 0 },
      { id: 'games', t: 'Get the board out', if: S.ap > 0 && A.store.has(/^Chess Set|^Domino$/) },
      { id: 'kite', t: 'Write a kite to the lieutenant (snitch)', if: cur().free && !S.done.told },
      { id: 'stash', t: 'Your hiding place' },
      { id: 'locker', t: `Open your lock box` },
      { id: 'no', t: `Leave it.` },
    ]);
    if (c === 'kite') return A.snitch.kite(); if (c === 'slip') return A.store.slip(); if (c === 'games') return A.store.games(); if (c === 'locker') return A.store.locker(); if (c === 'ink') return A.ink.work(); if (c === 'stash') return A.crews.stash();
    if (c === 'letter') { tick(); item('stamps', -1); F().family = (F().family || 0) + 1; await narr(`You write four pages and tear up three. The one you send says: I'm okay. I'm learning. Don't stop writing.`); A.bump('letter'); A.gain('letter', 'mind', A.store.has(/Typewriter/) ? 11 : 7); }
    if (c === 'griev') {
      await narr(`A grievance is a legal document. It's also a piece of paper with your name on it that passes through nine pairs of hands.`);
      const k = await choose([{ id: 'y', t: `Sign it and drop it in the box.` }, { id: 'n', t: `Tear it up.` }]);
      if (k === 'y') { F().grievance = true; adj('trust', 4); adj('mind', 3); await narr(`It's the first thing you've done in here that felt like something a free man would do.`); }
    }
    if (c === 'no' && !(S.inv.stamps > 0)) await narr(`A steel desk bolted to the wall. You'd need stamps to write home.`);
  }
  async function bunk() {
    if (!allDone()) { await narr(`Not yet. There are still things to do before count.`); return; }
    const c = await choose([{ id: 'y', t: S.favor ? `Lie down. (You still owe ${S.favor.who} that favor.)` : S.ap > 2 ? `Lie down. Let the rest of the day go.` : `Lie down. Let the day end.` }, { id: 'n', t: `Not yet.` }]);
    if (c !== 'y') return;
    closeDialog();
    const d = cur();
    await fade(true);
    await A.nightfall();
    if (d.end) await d.end();
    closeDialog();
    if (S.stats.mind <= 0 || S.stats.health <= 0) { await fade(false); return; }
    if (S.stats.heat >= 100) { S.stats.heat = 60; A.custody.toSeg(10); }
    if (S.day >= 365) return ending(A.snitch.state().jacket >= 75 ? 'snitch' : ['G5', 'SEG'].indexOf(A.custody.lv()) >= 0 ? 'adseg' : F().gang ? 'row' : A.crews.member() ? A.crews.member() : S.debt + A.ledger.owedValue() >= 10 ? 'ledger' : 'another');
    S.day++; await startDay(true);
  }

  // --------------------------------------------------------------- lockdown
  let lock = null;
  async function lockdownStart() {
    const R = 'Raymond';
    await say(R, `Feel that? Yard's too quiet on one side and too loud on the other.`);
    await narr(`Over on the court, two men are standing too close. One of them owes. Everybody knows which one.`);
    G.npcs.f1.flail = 1; G.npcs.f2.flail = 1;
    await narr(`A shove. A second shove. Then the whole court folds inward like a fist closing.`);
    G.sfx.clang(); G.alarm = true; G.sfx.siren(true); $('red').classList.add('on');
    await narr(`2:15 PM. The alarm.`);
    await say(R, `Don't look at it. Don't get involved. Get to the house — NOW. Be behind your door when they count.`);
    complete('meet');
    lock = { t: 34 };
    G.setCrowd('lockdown');
    G.npcWalk('raymond', -1, -13.5, 4.2);
    G.moveNpc('nathan', 2.8, -16.5, 0, 'floor');
    G.moveNpc('alvarez', 5, -8, Math.PI, 'stand');
    $('timer').hidden = false;
    caption('LOCKDOWN — get back to your cell (W-3) before the count.', 6000);
    setTimeout(function () { if (lock) caption('Nathan is down just inside the dayroom door, caught in the crush.', 6000); }, 6500);
  }
  async function lockdownEnd(onTime) {
    const l = lock; lock = null; $('timer').hidden = true;
    await run(async function () {
      await fade(true);
      G.alarm = false; G.sfx.siren(false); $('red').classList.remove('on'); G.setCrowd('none');
      const cast = { raymond: [-15.6, -25.4, Math.PI / 2] }; G.placeCast(cast);
      G.teleport(-15.4, -27.4, Math.PI / 2);
      G.sfx.clang();
      await fade(false);
      if (onTime) { await narr(`The door racks shut behind you with two seconds to spare. You have never been so glad to be locked in.`); adj('trust', 3); }
      else { await narr(`The response team finds you out of place in the dayroom. Face down, zip ties, a knee between the shoulder blades. A disciplinary case for being where you weren't supposed to be.`); adj('heat', 14); adj('health', -6); }
      if (!F().nathanChoice && l) { await narr(`You ran right past Nathan on the floor. You only let yourself know that now.`); bond('nathan', -12); adj('mind', -5); F().nathanChoice = true; }
      await say('Raymond', `Stay away from the door. Whatever you hear tonight — you didn't.`);
      await narr(`The unit is locked down. Sack lunches through the slot. No showers, no phones, no yard. Nobody says for how long.`);
      G.cellDoor(true);
      complete('cell');
    });
  }

  function sync() { A.custody.sync(BUNK, CELL); curDef = null; }
  // ------------------------------------------------------------------- days
  const BASE = function (o) {
    const c = {
      clerk: [38, -6.9, 0], dee: [-6.35, -24, Math.PI / 2, 'sit'], dom2: [-3.65, -24, -Math.PI / 2, 'sit'],
      briggs: [-6, -15.6, Math.PI], cutter: [5, -35.35, 0, 'sit'], rowA: [6.35, -34, -Math.PI / 2, 'sit'], rowB: [3.65, -34, Math.PI / 2, 'sit'],
    };
    Object.keys(o).forEach(function (k) { if (o[k]) c[k] = o[k]; else delete c[k]; });
    return c;
  };
  const YARD_ROW = { cutter: [10.9, 4, -Math.PI / 2], rowA: [12.6, 6.3, -Math.PI / 2], rowB: [12.4, 1.7, -Math.PI / 2] };
  const RAY_CELL = [-15.6, -25.4, Math.PI / 2];
  const WEEK = ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
  const weekday = function (n) { return WEEK[(n + 4) % 7]; };
  const isStoreDay = function (n) { return n % 7 === 3; };
  const briggsGone = function () { return !!(F().grievance || F().toldTruth); };
  const JOBS = {
    library: { at: { x: -36.6, z: -2.2 }, text: 'Work a shift on the library cart' },
    kitchen: { at: { x: 46.2, z: -2.6 }, text: 'Work a shift in the kitchen (cook or dishes)' },
    laundry: { at: { x: 66.2, z: -1 }, text: 'Work a shift in the laundry (east end of the main hall)' },
  };
  const pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  const MORNINGS = [
    `Count clears at 5:40. Chow is pancakes that could patch a tire.`,
    `You wake a minute before the lights, the way you do now. Your body has learned the schedule your mind still refuses.`,
    `Somebody down the tier is singing, badly, and nobody tells him to stop.`,
    `Rain on the roof all morning. The whole block smells like wet concrete and bleach.`,
    `The day starts the way they all start: a count, a door, a tray.`,
    `Raymond is already up, doing the slow stretches he does every morning. He says a man's back is the first thing this place takes.`,
    `The television is on before the sun is. Somebody always wants the news; somebody always wants cartoons.`,
    `You dreamed about driving. You lie still for a minute so you don't lose it.`,
    `Shift change. New voices on the radios. You've learned to tell what kind of day it will be from how the keys sound.`,
    `Another morning. You mark it off in your head and try not to look at how many are left.`,
  ];
  const NIGHTS = [
    `Count. Lights dim. Another one down.`,
    `You lie there listening to four hundred men breathe.`,
    `Raymond's reading light clicks off above you. "Night, youngster."`,
    `The door racks shut. It still makes you flinch, a little less each time.`,
    `You go over the day for mistakes, find none worth losing sleep over, and lose sleep anyway.`,
    `Somewhere a radio plays low. For a minute it could be anywhere.`,
  ];
  const EVENTS = [
    { fn: async function () {
      await narr(`There's a honey bun on your bunk. Nobody saw who left it. Nobody ever does.`);
      const c = await choose([{ id: 'a', t: `Leave it on the dayroom table for whoever wants it back.` }, { id: 'b', t: `Eat it. It's a honey bun.` }]);
      if (c === 'a') { await narr(`It's gone in a minute. So is whatever string was tied to it.`); adj('trust', 2); adj('rep', 1); }
      else { await narr(`It's the best thing you've eaten in weeks. Two days later a man you've never met mentions you owe him for it.`); S.debt += 3; adj('mind', 2); hud(); }
    } },
    { if: function () { return A.ledger.canAsk(); }, fn: function () { return A.ledger.ask(); } },
    { fn: async function () { await narr(`Shakedown. Everybody out on the tier in boxers while they toss the cells. Your mattress ends up on the floor with a boot print on it.`); adj('mind', -2); if (S.stats.heat >= 30) { await narr(`They spend a long time in yours.`); adj('heat', 3); } await A.crews.shakedown(); } },
    { fn: async function () {
      if (F().family) { await narr(`Mail call. Your name. Your sister's handwriting, three pages, a photo of the dog.`); adj('mind', 5); }
      else { await narr(`Mail call. You listen for your name all the way to the end of the bag.`); adj('mind', -3); }
    } },
    { fn: async function () {
      await narr(`Two men are squaring up over the television. One of them looks at you. "Tell him. It was on this channel first."`);
      const c = await choose([{ id: 'a', t: `"I wasn't watching." Walk on.` }, { id: 'b', t: `Back him up.` }]);
      if (c === 'a') { await narr(`Not every argument needs you in it.`); adj('trust', 1); }
      else { await narr(`Now it's three men in an argument, and one of them is going to remember which side you picked.`); adj('rep', 2); adj('heat', 3); }
    } },
    { fn: async function () {
      await narr(`A new arrival is standing in the dayroom with his property bag, exactly where you stood.`);
      const c = await choose([{ id: 'a', t: `Tell him which tables to stay away from.` }, { id: 'b', t: `Mind your business.` }]);
      if (c === 'a') { await narr(`You hear Raymond's words come out of your mouth. He listens like you're somebody who knows.`); adj('mind', 3); adj('trust', 2); }
      else await narr(`He'll learn. Everybody does.`);
    } },
    { if: function () { return S.day > 5 && !A.store.has(/Padlock/) && !(A.crews.member() && Math.random() < 0.75); }, fn: async function () {
      await narr(`A man you don't know is sitting on your bunk with your locker open.`);
      const c = await choose([{ id: 'pay', t: `Let him take three soups and leave.`, if: S.inv.ramen >= 3 }, { id: 'talk', t: `"Wrong house. Everybody on this tier just watched you walk in."` }, { id: 'fight', t: `Shut the locker on his hand. (fight)` }]);
      if (c === 'pay') { item('ramen', -3); await narr(`He'll be back. You both know it.`); adj('rep', -4); }
      if (c === 'talk') { if (S.stats.rep + S.skill.str + Math.random() * 40 > 45) { await narr(`He looks past you at the tier. He puts it back.`); adj('rep', 3); } else { await narr(`He laughs, takes a soup, and takes his time.`); item('ramen', -1); adj('rep', -2); } }
      if (c === 'fight') { const w = pick(G.walkers.filter(function (q) { return !q.guard && !q.y && !q.frozen && !A.blood.dead(q.lk) && q.name !== 'Vaughn'; })); await A.fight(A.foeWalker(w)); }
    } },
    { if: function () { return S.skill.str >= 12; }, fn: async function () {
      await narr(`"Twenty push-ups. Loser buys a soup." Three men are already making room on the floor.`);
      const c = await choose([{ id: 'y', t: `Get down and do them.` }, { id: 'n', t: `"Save your soup."` }]);
      if (c === 'y') { if (S.skill.str + Math.random() * 30 > 30) { await narr(`You do twenty-six, to be rude about it.`); item('ramen', 1); adj('rep', 2); } else { await narr(`Seventeen. The floor is cold and full of advice.`); item('ramen', -1); adj('mind', 1); } }
    } },
    { fn: async function () { await narr(`The showers run cold and the ice machine is broken. Nothing personal. Nothing ever is.`); adj('health', -2); } },
    { fn: async function () {
      await narr(`At chow, somebody leans in with a story about a man on E side and why he's really here.`);
      const c = await choose([{ id: 'a', t: `Let it die with you.` }, { id: 'b', t: `Pass it along.` }]);
      if (c === 'a') { adj('trust', 2); }
      else { await narr(`By evening it has your name on it.`); adj('rep', -3); adj('trust', -3); }
    } },
    { if: function () { return S.bond.nathan >= 20 && F().nathan !== 'none'; }, fn: async function () { await narr(`Nathan has set a book aside for you with a slip of paper in it: "p. 212. Tell me I'm wrong."`); adj('mind', 3); S.bond.nathan = Math.min(100, S.bond.nathan + 2); } },
    { if: function () { return S.bond.raymond >= 8; }, fn: async function () { await narr(`Raymond makes two cups of coffee and hands you one without a word. From Raymond, that's a speech.`); adj('mind', 2); S.bond.raymond += 1; } },
    { fn: async function () {
      await say('Officer Alvarez', `Reed. Wall. Random pat search.`);
      const c = await choose([{ id: 'a', t: `Hands on the wall. Say nothing.` }, { id: 'b', t: `"Third time this week."` }]);
      if (c === 'a') { await say('Officer Alvarez', `Clear. Go on.`); adj('trust', 1); }
      else { await say('Officer Alvarez', `Then you know how it goes.`); adj('heat', 4); }
    } },
    { fn: async function () {
      await narr(`Somebody is sitting in the seat you've eaten in for weeks. He watches you notice.`);
      const c = await choose([{ id: 'a', t: `Sit somewhere else. It's a seat.` }, { id: 'b', t: `"You're in my spot."` }]);
      if (c === 'a') { await narr(`It is only a seat. You tell yourself that through the whole meal.`); adj('rep', -1); adj('mind', -1); }
      else { await narr(`A long second. Then he picks up his tray. Your hands shake for an hour afterwards.`); adj('rep', 3); adj('mind', -2); }
    } },
    { if: function () { return !!F().gang; }, fn: async function () { await narr(`Cutter has you stand lookout at the end of the tier for twenty minutes. You don't ask what for.`); adj('heat', 3); adj('rep', 1); } },
    { if: function () { return !!F().enemy && !F().gang; }, fn: async function () { await narr(`A shoulder out of nowhere on the stairs. Hard. Nobody saw anything.`); adj('health', -4); } },
  ];
  let moved = null; // what classification had to say this morning
  function freeDay(n) {
    const yardDay = n % 2 === 0;
    return {
      n: n, free: true, title: weekday(n).toUpperCase(), time: '06:00 AM', sky: 'dawn', crowd: 'normal', ap: 6,
      spawn: [-15.3, -27.3, Math.PI / 2],
      cast: function () {
        return BASE(Object.assign({
          raymond: n % 3 === 0 ? RAY_CELL : n % 3 === 1 ? [-7, 5.6, Math.PI * 0.75] : [-6.35, -34, Math.PI / 2, 'sit'],
          nathan: n % 4 === 0 ? [23.4, 6, -Math.PI / 2] : n % 4 === 2 ? [3.65, -24, Math.PI / 2, 'sit'] : [-35.6, -3.9, Math.PI / 2],
          tiny: [8, -19, 0], alvarez: yardDay ? [24, -6, -Math.PI / 2] : [-3.4, -9, 0],
          briggs: briggsGone() ? null : [-6, -15.6, Math.PI],
        }, yardDay ? YARD_ROW : {}));
      },
      obj: A.custody.obj(n, [
        { id: 'shift', text: S.job ? JOBS[S.job].text : '', at: S.job ? JOBS[S.job].at : null, if: function () { return !!S.job; } },
        { id: 'ate', text: 'Eat — get a tray at the chow hall', at: { x: 44.5, z: 0 }, opt: true },
        { id: 'debt', text: 'Tiny is collecting for the domino table', at: 'tiny', if: function () { return isStoreDay(n) && (S.debt > 0 || !!S.done.debt); } },
        { id: 'store', text: 'Store day — the commissary window is open', at: { x: 38, z: -4.6 }, opt: true, if: function () { return isStoreDay(n); } },
      ]),
      start: async function () {
        if (moved) { const m = moved; moved = null; await narr(m); if (HOUSE()) return; }
        if (await A.custody.start()) return; if (!HOUSE()) { await narr(`The dorm wakes up all at once: eighty men, eight sinks, one television. Nobody racks a door on you. You keep noticing that.`); return; }
        if (n === 23) await narr(`Lockdown lifts. The doors rack open all at once, and four hundred men walk out blinking like they've been underground.`);
        else if (n === 2) await narr(`Your first full day. Nobody tells you where to stand. You learn by watching where nobody else does.`);
        else await narr(MORNINGS[n % MORNINGS.length]);
        if (n % 30 === 0 && F().family) { cash(40); await narr(`Your sister put forty dollars on your books. "Still here. Keep writing."`); }
        if (isStoreDay(n)) caption('Friday. Store day — the commissary window is open in the chow hall.', 6000);
        if (n > 2 && Math.random() < 0.5) { const ev = pick(EVENTS.filter(function (e) { return !e.if || e.if(); })); await ev.fn(); }
      },
      end: async function () { await narr(HOUSE() ? NIGHTS[n % NIGHTS.length] : NIGHTS[[0, 1, 4, 5][n % 4]]); A.night(); },
    };
  }
  const LOCK_LINES = [
    `Lockdown, day two. Breakfast is a paper sack through the slot: two boiled eggs and a slice of bread.`,
    `Lockdown, day three. Somebody on the upper tier has been kicking his door since before dawn.`,
    `Lockdown, day four. Showers, finally — five minutes, in cuffs, one cell at a time.`,
    `Lockdown, day five. You know every crack in the ceiling. You've named some of them.`,
    `Lockdown, day six. The investigators walk the tier with clipboards and don't look at anyone.`,
    `Lockdown, day seven. Raymond teaches you to play chess on a board drawn on a bedsheet.`,
    `Lockdown, day eight. Rumor says tomorrow. Rumor said that yesterday.`,
    `Lockdown, day nine. Six feet from another man, twenty-four hours a day. You've stopped noticing when either of you speaks.`,
  ];
  function lockDay(n) {
    return {
      n: n, lockdown: true, title: 'LOCKDOWN', time: weekday(n) + ' · day ' + (n - 13) + ' locked in', sky: 'overcast', crowd: 'none', ap: 3,
      spawn: [-15.3, -27.3, Math.PI / 2],
      cast: function () { return { raymond: RAY_CELL }; },
      obj: [{ id: 'pass', text: 'Get through the day', at: CELL }],
      start: async function () {
        await narr(LOCK_LINES[n - 15]);
        const c = await choose([
          { id: 'ex', t: `Burpees and push-ups until the floor is wet.` },
          { id: 'read', t: `Read everything in the cell. Then read it again.` },
          { id: 'talk', t: `Talk with Raymond.` },
        ]);
        if (c === 'ex') { await narr(`Raymond counts for you from the top bunk without looking up from his book.`); adj('health', 3); }
        if (c === 'read') {
          if (n === 17 && F().savedNathan) { await narr(`A book slides under the door off the officer's cart, with a pencil note inside: "Glasses survived. So did I. — N."`); bond('nathan', 6); adj('mind', 4); }
          else { await narr(`Two westerns and the inmate handbook. You could recite the grievance procedure in your sleep.`); adj('mind', 2); }
        }
        if (c === 'talk') {
          if (!F().rayStory) { F().rayStory = true; await say('Raymond', `I had a daughter who was six when I came in. She's twenty-five. She writes every month. I do this year the same way I did the first: until the next letter.`); bond('raymond', 12); adj('mind', 3); }
          else { await say('Raymond', pick([`Lockdown's just prison with the lid on. You already know how to do this.`, `Sleep when you can. Move when you can't. Don't count the days out loud.`, `Tell me about a meal. Best one you ever had. Go slow.`])); S.bond.raymond += 2; adj('mind', 1); }
        }
        complete('pass');
      },
      end: async function () { await narr(n === 22 ? `Word comes down the tier, cell to cell: normal operations in the morning.` : `The slot bangs shut on the dinner sack. That's the day.`); adj('mind', -1); },
    };
  }
  const CHAPTERS = [
    {
      n: 1, title: 'INTAKE DAY', time: '06:42 AM · Harlan Creek Unit, Texas', sky: 'dawn', crowd: 'normal', ap: 4,
      spawn: [0, -14.6, Math.PI],
      cast: function () { return BASE({ alvarez: [1.3, -15.6, 0], raymond: RAY_CELL, nathan: [3.65, -24, Math.PI / 2, 'sit'], tiny: [-9.5, -20, Math.PI / 2] }); },
      obj: [{ id: 'cell', text: 'Find your cell — west side, W-3', at: CELL }, { id: 'raymond', text: 'Meet your cellmate', at: 'raymond' }],
      start: async function () {
        const A = 'Officer Alvarez';
        G.npcs.alvarez.known = true;
        await narr(`The first thing that hits you is the smell. Industrial cleaner, sweat, old concrete, and something you can't name. Then the noise — forty men, one television, somebody shouting down the tier.`);
        await say(A, `Fifteen years?`);
        await narr(`You nod.`);
        await say(A, `First time?`);
        await say('Stefan', `Yes.`);
        await say(A, `Then you better start paying attention. Whatever you were outside these walls doesn't matter anymore. Nobody here cares what you drove, what you made, or who you knew.`);
        await say(A, `Your new home is right here. West side, cell three, bottom bunk. Your cellmate is Carter — nineteen years down. Listen to him more than you talk.`);
        caption(G.isTouch ? 'Drag the left side to walk, the right side to look. Tap the prompt to interact.' : 'WASD to walk · drag the mouse to look · Shift to run · E to interact', 9000);
      },
      end: async function () {
        await narr(`The lights never go out. They only dim. Somewhere down the tier a man is crying and trying not to be heard.`);
        await narr(`You lie on a mattress two inches thick and count the bars. There are fourteen. There will always be fourteen.`);
        adj('mind', -5);
      },
    },
    {
      n: 3, title: 'COMMISSARY', time: 'Friday, 09:10 AM', sky: 'day', crowd: 'normal', ap: 4,
      spawn: [-15.3, -27.3, Math.PI / 2],
      cast: function () { return BASE({ raymond: RAY_CELL, nathan: [-35.6, -3.9, Math.PI / 2], tiny: [6, -5, 0], alvarez: [-3.2, -9.4, 0] }); },
      obj: [
        { id: 'store', text: 'Buy supplies at the commissary window (chow hall, off the main hallway)', at: { x: 38, z: -4.6 } },
        { id: 'library', text: 'Find something to read in the library (off the main hallway)', at: 'nathan' },
        { id: 'dom', text: "Lil' Dee is waving you over to the domino table", at: 'dee', opt: true },
      ],
      start: async function () {
        cash(75);
        await say('Raymond', `Friday. Store day. Your people put seventy-five on your books, and that has to last you.`);
        await say('Raymond', `Soap first. Then food. Soups are money in here — don't flash them, and don't lend them. That's how a lot of stupid problems start. Somebody thinks somebody owes somebody.`);
      },
      end: async function () { await narr(`Your first store bag sits in your locker like a small, sad fortune.`); },
    },
    {
      n: 5, title: 'THE YARD', time: 'Sunday, 01:30 PM', sky: 'day', crowd: 'normal', ap: 4,
      spawn: [-15.3, -27.3, Math.PI / 2],
      cast: function () { return BASE(Object.assign({ raymond: [-7, 5.6, Math.PI * 0.75], nathan: [-20, 11.4, 0], tiny: [1.8, -4.6, Math.PI], alvarez: [24, -6, -Math.PI / 2] }, YARD_ROW)); },
      obj: [
        { id: 'yard', text: 'Step out onto the yard', at: { x: 0, z: -5 } },
        { id: 'cutter', text: 'Cutter wants a word — east picnic table', at: 'cutter' },
        { id: 'nathan5', text: 'Nathan is over by the pull-up bars', at: 'nathan', opt: true },
      ],
      start: async function () {
        if (!S.inv.soap) { await narr(`Raymond left a bar of his own soap on your bunk. No note. Message received.`); adj('rep', -4); item('soap', 1); }
        await narr(`First rec call for new arrivals. Out there, people don't just stand wherever they want. You are about to find out where you stand.`);
      },
      end: async function () { await narr(`You fall asleep going over every face on the yard, like studying for a test nobody will tell you the date of.`); },
    },
    {
      n: 8, title: 'THE OFFICER', time: 'Wednesday, 10:45 AM', sky: 'overcast', crowd: 'normal', ap: 4,
      spawn: [-11, -27, Math.PI / 2],
      cast: function () { return BASE({ raymond: [-6.35, -34, Math.PI / 2, 'sit'], nathan: [-35.6, -3.9, Math.PI / 2], tiny: [8, -19, 0], alvarez: [3, -5, 0] }); },
      obj: [
        { id: 'briggs', text: 'Officer Briggs is waiting at his desk', at: 'briggs' },
        { id: 'job', text: 'See Officer Alvarez on the yard about a work assignment', at: 'alvarez' },
      ],
      start: async function () {
        G.npcs.briggs.known = true;
        await narr(`You're on your way to the showers when a voice drops across the dayroom like a hand on your shoulder.`);
        await say('Officer Briggs', `Reed. Step over here a minute.`);
      },
      end: async function () { await narr(F().mule ? `Fifty dollars. You check the number on the kiosk three times. It doesn't feel like money. It feels like a hook.` : `You said no to a man with keys. You lie awake working out what that costs.`); },
    },
    {
      n: 14, title: 'LOCKDOWN', time: 'Tuesday, 02:05 PM', sky: 'hot', crowd: 'normal', ap: 3,
      spawn: [-17, 17, Math.PI / 2],
      cast: function () {
        return BASE(Object.assign({ raymond: [-7, 5.6, Math.PI * 0.75], nathan: [3, -5, Math.PI], tiny: [10, 15, 0], alvarez: [22, -4, -Math.PI / 2], briggs: [-24, 26, 0.6],
          f1: [13, 18.5, Math.PI / 2], f2: [14.1, 18.5, -Math.PI / 2] }, YARD_ROW));
      },
      obj: [
        { id: 'meet', text: 'Raymond is nodding you over — west picnic table', at: 'raymond' },
        { id: 'cell', text: 'LOCKDOWN — get to your cell (W-3)', at: CELL, if: function () { return !!S.done.meet; } },
      ],
      start: async function () {
        await narr(`Two weeks in. You've learned the schedule: chow, count, rec, count, chow, count. Today the air on the yard feels wrong, and you don't know enough yet to know why.`);
      },
      end: async function () { await narr(`The first night of lockdown. The whole block is awake and nobody makes a sound.`); },
    },
    {
      n: 30, title: 'REPUTATION', time: 'Thursday, 06:50 PM', sky: 'dusk', crowd: 'normal', ap: 4,
      spawn: [-15.3, -27.3, Math.PI / 2],
      cast: function () {
        return BASE({ raymond: RAY_CELL, nathan: [23.4, 6, -Math.PI / 2], tiny: [0, -20, Math.PI], alvarez: [-3.2, -9.4, 0], briggs: F().grievance || F().toldTruth ? null : [-6, -15.6, Math.PI] });
      },
      obj: [
        { id: 'rep', text: 'Ask Raymond what the building thinks of you', at: 'raymond' },
        { id: 'nathan30', text: 'Nathan is waiting by the bleachers', at: 'nathan' },
        { id: 'debt', text: 'Tiny is collecting for the domino table', at: 'tiny', if: function () { return S.debt > 0 || S.done.debt; } },
        { id: 'cutter30', text: 'Give Cutter your answer', at: 'cutter', if: function () { return F().cutterPending || S.done.cutter30; } },
      ],
      start: async function () {
        if (F().family) { cash(40); await narr(`Your sister put forty dollars on your books, with a message: "Still here. Keep writing."`); }
        if (F().mule) {
          await narr(`They hit the tier at 5 AM. Somebody in E-4 got caught and started talking. Officer Alvarez stands in your doorway while two others take your mattress apart.`);
          await say('Officer Alvarez', `Somebody walked a package across my dayroom three weeks ago, Reed. Camera says it was you. I want to hear who handed it to you.`);
          const c = await choose([{ id: 't', t: `Tell her the truth about Briggs.` }, { id: 's', t: `"I don't know anything about that."` }]);
          if (c === 't') { await narr(`Briggs is walked off the unit before lunch. By dinner, everybody knows who talked. Doing the right thing and doing the safe thing were never the same thing in here.`); adj('heat', -8); adj('trust', 8); adj('rep', -12); F().toldTruth = true; G.npcs.briggs.g.visible = false; }
          else { await say('Officer Alvarez', `Then it's all yours.`); await narr(`A major case. Commissary restriction, and your name on a list in the captain's office.`); adj('heat', 25); cash(-Math.min(S.money, 30)); }
        }
        if (F().grievance) { await narr(`Briggs is gone from A-Block. Reassigned, they say. Nobody says why. Somebody knows why.`); adj('trust', 5); adj('rep', -3); }
        await narr(`Thirty days. The men on the tier have stopped calling you "new guy." You haven't decided if that's better.`);
      },
      end: async function () { await narr(`One month down. You do the arithmetic on the rest and then make yourself stop.`); },
    },
    {
      n: 180, title: 'THE DREAM SELLER', time: 'Six months in · 03:20 PM', sky: 'hot', crowd: 'normal', ap: 4,
      spawn: [-2, -6, 0],
      cast: function () {
        const nat = F().nathan === 'none' ? [-35.6, -3.9, Math.PI / 2] : [23.4, 6, -Math.PI / 2];
        return BASE(Object.assign({ raymond: [-7, 5.6, Math.PI * 0.75], nathan: nat, duke: [-3, 14, Math.PI], tiny: [12, 20, 0], alvarez: [24, -6, -Math.PI / 2],
          briggs: F().grievance || F().toldTruth ? null : [-6, -15.6, Math.PI] }, YARD_ROW));
      },
      obj: [
        { id: 'duke', text: 'A man called Duke has been asking for you — middle of the yard', at: 'duke' },
        { id: 'advice', text: 'Ask Raymond or Nathan about Duke first', at: 'raymond', opt: true },
        { id: 'hold', text: 'Cutter has a job for you', at: 'cutter', if: function () { return !!F().gang; } },
      ],
      start: async function () {
        await narr(`Six months. Summer in Texas, no air conditioning; the cell holds a hundred and four degrees at midnight. You have stopped counting days and started counting store days.`);
        let m = -8;
        if (F().family) m += 5; if (F().nathan === 'love') m += 8; if (F().nathan === 'friend') m += 6; if (S.bond.raymond >= 15) m += 3;
        if (m < 0) { await narr(m <= -9 ? `Some mornings you can't remember your sister's voice. You are disappearing a little at a time, and nobody is there to notice.` : `It wears on you. But there are people who would notice if you stopped showing up, and that turns out to be most of what holds a man together.`); adj('mind', m); }
        else { await narr(`It should have hollowed you out by now. It hasn't. You know exactly who to thank for that.`); adj('mind', 3); }
        if (F().family) cash(40);
        if (F().enemy && !F().gang) { await narr(`The Row hasn't forgotten. In June somebody caught you alone on the stairs. You still can't lift your left arm all the way.`); adj('health', -14); }
      },
      end: async function () { await narr(`That night you look at the door for a long time. It's just a door. It was always just a door.`); },
    },
    {
      n: 365, title: 'THE FIRST YEAR', time: 'One year in · 07:40 PM', sky: 'evening', crowd: 'few', ap: 4,
      spawn: [-11, -27, Math.PI / 2],
      cast: function () {
        return BASE({ raymond: [-6.35, -34, Math.PI / 2, 'sit'], nathan: [3.65, -24, Math.PI / 2, 'sit'], tiny: [8, -19, 0], alvarez: [1.3, -15.6, Math.PI], briggs: null });
      },
      obj: [
        { id: 'ray365', text: 'Sit down with Raymond', at: 'raymond' },
        { id: 'nathan365', text: 'Nathan is at his table with the paperback', at: 'nathan', opt: true },
      ],
      start: async function () {
        await narr(`One year. You know when meals are served, when count clears, when the phones open. You've learned to hear trouble before it reaches your door.`);
        await narr(`You walked in here not knowing which table to sit at. Tonight you cross the dayroom without thinking about it.`);
      },
    },
  ];

  const CH = {}; CHAPTERS.forEach(function (c) { CH[c.n] = c; });
  let curDef = null;
  function cur() { if (!curDef || curDef.n !== S.day) curDef = CH[S.day] || (S.day > 14 && S.day < 23 ? lockDay(S.day) : freeDay(S.day)); return curDef; }

  async function startDay(fromSleep, resume) {
    curDef = null; const old = !S.cust; A.custody.data(); if (!resume) { S.done = {}; moved = A.custody.morning(); curDef = null; }
    const d = cur();
    busy = true; G.locked = true;
    if (!fromSleep) await fade(true);
    if (!resume) { S.done = {}; S.ap = d.ap; S.mid = false; }
    lock = null; $('timer').hidden = true;
    G.alarm = false; G.sfx.siren(false); $('red').classList.remove('on');
    G.setSky(d.sky); daylight(); waypoint = null; A.mission = null; G.props.errand = null; G.props.mopDone();
    sync(); G.cellDoor(!!d.lockdown || (d.n === 14 && !!S.done.cell));
    if (d.n === 14 && S.done.cell) { G.setCrowd('none'); G.placeCast({ raymond: RAY_CELL }); }
    else { G.setCrowd(d.crowd); G.placeCast(d.cast()); }
    ['raymond', 'nathan', 'alvarez', 'briggs', 'cutter', 'duke'].forEach(function (k) {
      if ((k === 'raymond' && S.day > 1) || (k === 'nathan' && S.day > 3) || (k === 'alvarez') || (k === 'briggs' && S.day > 8) || (k === 'cutter' && S.day > 5) || (k === 'duke' && S.day > 180)) G.npcs[k].known = true;
    });
    G.npcs.dee.known = G.npcs.dom2.known = G.npcs.tiny.known = S.day > 3;
    A.ledger.dayCast();
    const sp = A.custody.spawn(d); if (resume && S.pos && !old) G.teleport(S.pos[0], S.pos[1], S.pos[2], null, S.pos[3]); else G.teleport(sp[0], sp[1], sp[2]);
    if (!resume) save(); hud(); $('objlist').innerHTML = ''; G.setMarker(null);
    $('hud').hidden = false;
    await card('DAY ' + d.n, d.title + '  ·  ' + d.time, d.free || d.lockdown ? 1500 : 2800);
    G.sfx.clang();
    await fade(false);
    busy = false;
    if (resume) { objectives(); G.locked = false; toast('Save loaded', 'good'); return; }
    await run(async function () { if (moved && !d.free) { const m = moved; moved = null; await narr(m); } await d.start(); if (!endingShown && (!d.free || HOUSE())) await A.ledger.morning(); if (!endingShown && d.free) { if (await A.blood.morning()) return; if (S.stats.health > 0) await A.store.inspect(); if (S.stats.health > 0) await A.crews.morning(); if (S.stats.health > 0) await A.snitch.morning(); if (S.stats.health > 0) await A.prey.morning(); if (S.stats.health > 0) await A.tier.morning(); await A.heart.morning(); if (S.stats.health > 0) await A.eyes.morning(); if (S.stats.health > 0) await A.trade.morning(); } objectives(); });
    if (endingShown) return;
    S.mid = true; save();
  }

  // ---------------------------------------------------------------- endings
  let endingShown = false;
  const ENDINGS = {
    dream: ['THE DREAM SELLER', [
      `The door was unlocked, exactly as Duke promised. That was the last true thing he told you.`,
      `There was no truck. There was a response team, already waiting, and a captain holding a report that had been written before you ever left your cell. Duke got a single cell and extra phone time. You got an attempted-escape charge stacked on top of fifteen years.`,
      `Administrative segregation is a room the size of a parking space, twenty-three hours a day. Through the slot, weeks later, a book arrives off the library cart. There's no note in it. You understand that the note is the book.`,
      `The man who offered you freedom was more dangerous than the sentence.`]],
    adseg: ['ADMINISTRATIVE SEGREGATION', [
      `There's a number, somewhere in a captain's office, that tracks how much trouble a man is. Yours finally got high enough.`,
      `They reclassify you on a Tuesday. No hearing you'd recognize as one. A single cell, a steel door, a slot. Twenty-three hours a day, and the twenty-fourth in a cage with a pull-up bar and a square of sky.`,
      `You still have the years they gave you. Now you will serve them alone.`]],
    infirmary: ['THE INFIRMARY', [
      `The body keeps its own disciplinary record, and yours ran out of room.`,
      `You wake up under a light that never turns off, cuffed by one ankle to a hospital bed, and a nurse who has seen too many of you tells you how close it was.`,
      `They transfer you to the medical unit two hundred miles away. Whatever you had started to build at Harlan Creek — a name, a routine, a person who would notice you were gone — stays behind.`]],
    walls: ['THE WALLS WIN', [
      `Nobody did this to you. That's the cruelty of it. It was the count, and the lights, and the door, and the count again.`,
      `One morning you don't get up for chow. Then another. Raymond talks to the officers; the officers call psych; psych moves you to an observation cell with a paper gown and a camera.`,
      `Prison took your freedom the day you walked in. It took the rest so slowly you never felt it go.`]],
    row: ['PROPERTY OF THE ROW', [
      `You made it through the first year. Nobody touches you now. Nobody talks to you much, either — not the way they used to.`,
      `You eat at Cutter's table. You hold what you're told to hold and stand where you're told to stand. You have protection, and you have learned exactly what it costs: every yes you'll ever have, paid in advance.`,
      `Raymond still nods to you across the dayroom. He doesn't push the stool out with his foot anymore.`,
      `You are safe. You are not yours.`]],
    cuervos: ['A BIRD ON THE WIRE', [
      `One year, and nothing gets inside the fence that you haven't touched, counted or heard about. There's a strip of green cloth on your wrist.`,
      `You are useful, which in here is close to being safe. You know what happens to a bird when it stops being useful, because you've delivered the message yourself.`,
      `At night you listen for the door. You used to listen for it because you were afraid of who was coming in. Now you listen because you know.`]],
    deacons: ['THE LONG TABLE', [
      `One year. Dinner is at five, and there's a place at the table that everybody knows is yours.`,
      `Nobody at it sells anything, and nobody at it owes. Some of them pray. You still aren't sure that you do. You bow your head anyway, because the quiet is worth something.`,
      `You found the only crew in the building that was more afraid of what it could become than of anyone else. It isn't freedom. On good nights, it's close enough to rest.`]],
    bayou: ['LAST MAN LAUGHING', [
      `One year. You have eleven stitches, four good stories and a chair at every dice game on the unit.`,
      `The Boys are loud, and they love you, and any one of them would sell you for a carton on a bad day. You'd probably do the same. That's the joke, and everybody gets it.`,
      `You laugh all the time now. It's the only thing in here that sounds the same as it did outside.`]],
    capital: ['DEATH ROW', [
      `They move you to the Polunsky Unit in a white van with no windows. Your new cell is six feet by ten, with a door that has never once been left open.`,
      `There's a date. It moves twice, and then it stops moving. Your sister comes. Neither of you can find anything to say, so you talk about her dog.`,
      `You came in with fifteen years and thought you knew the most they could take. On the last night, somebody asks if you have a statement. You think of a name, and you say it out loud, so that it's said by you at least once.`]],
    snitch: ['PROTECTIVE CUSTODY', [
      `They move you before breakfast, under a different number, to a unit where nobody knows your face. It takes nine days for somebody to know it.`,
      `You helped them. There are men doing extra years because of what you said, and some of them earned it. The lieutenant signs a card at Christmas. It has the wrong first name in it.`,
      `You eat alone, and you shower alone. In here a man's word is the only thing nobody can take from him. You sold yours a piece at a time, and every price seemed fair.`]],
    ledger: ['THE LEDGER', [
      `You made it through the first year, and you owe for every day of it.`,
      `The number never went down. It doesn't work like that. Your store bag goes straight from the window to the table; your sister's money has other men's names on it before it lands.`,
      `Raymond was right. A man who owes isn't a man in here. He's an account.`]],
  };
  async function ending(kind) {
    endingShown = true; busy = true; G.locked = true; closeDialog(); lock = null;
    G.sfx.siren(false); G.alarm = false; $('red').classList.remove('on'); $('timer').hidden = true;
    await fade(true);
    let title, paras;
    if (kind === 'another') {
      title = 'ANOTHER DAY'; paras = [];
      paras.push(`One year. You avoided the gangs, the debts and the worst of the trouble. You are not the toughest man in the building. You never needed to be.`);
      if (F().nathan === 'love') paras.push(`Nathan saves you the seat on the bleachers with the best view of the sky. Nobody says what the two of you are. Nobody needs to. On the worst nights you think about a shoulder against yours, and the night passes.`);
      else if (F().nathan === 'friend') paras.push(`Nathan keeps a stack of books behind the library desk with your name on it. You have a brother in here — a thing you didn't have on the outside, and found in the last place on earth you'd have looked.`);
      else paras.push(`You kept everyone at arm's length, and it worked. Nobody can use what you never gave them. Some nights the quiet in your own head is the loudest thing on the tier.`);
      if (S.bond.raymond >= 18) paras.push(`Raymond says you're the first cellmate in nineteen years he hasn't asked to have moved. From Raymond, that is practically a wedding toast.`);
      if (S.word >= 80) paras.push(`Men lend to you without counting it twice. In a place where everything is taken, your word is a thing you made.`);
      if (F().family) paras.push(`Your sister still writes. You still write back. A piece of you lives in an envelope, travelling.`);
      if (A.prey.epitaph()) paras.push(A.prey.epitaph());
      if (A.snitch.epitaph()) paras.push(A.snitch.epitaph());
      if (A.blood.epitaph()) paras.push(A.blood.epitaph());
      if (S.job === 'library') paras.push(`You push the book cart on Tuesdays and Thursdays. Men who would never speak to you on the yard ask, quietly, if you've got anything good.`);
      paras.push(S.life || S.murders ? `That evening you look at the cell door. You came in with fifteen years, and you turned them into all of them. Whoever you are now, he's the one who has to live here.` : `That evening you look at the cell door, and for the first time you understand. One year down, ${S.extra ? 14 + S.extra : 'fourteen'} to go. There's a man who walks out at the end of it, and you get to decide who he is.`);
    } else { title = ENDINGS[kind][0]; paras = ENDINGS[kind][1]; }
    $('end-title').textContent = title;
    $('end-body').innerHTML = ''; paras.forEach(function (p) { const e = document.createElement('p'); e.textContent = me(p); $('end-body').appendChild(e); });
    const st = S.stats;
    $('end-stats').textContent = 'Day ' + cur().n + '  ·  Health ' + st.health + '  ·  Mind ' + st.mind + '  ·  Reputation ' + st.rep + '  ·  Trust ' + st.trust + '  ·  Heat ' + st.heat;
    $('hud').hidden = true; $('prompt').hidden = true; G.setMarker(null);
    clearSave(); $('end').hidden = false;
  }

  // -------------------------------------------------------- per-frame logic
  let nearest = null;
  const dayTriggers = {
    1: [
      { once: 'c1', test: function (p) { return Math.hypot(p.x - 4, p.z + 24) < 4; }, fn: function () { caption('A man sits alone with a paperback, turning pages like nothing in here can reach him.'); } },
      { once: 'c2', test: function (p) { return Math.hypot(p.x - 5, p.z + 33) < 5.5; }, fn: function () { caption("A table of men who don't look up — and everyone else walking a wide circle around them."); } },
      { once: 'c3', test: function (p) { return Math.hypot(p.x + 9.5, p.z + 20) < 4; }, fn: function () { caption("A younger inmate tracks you all the way across the dayroom. He doesn't blink."); } },
      { once: 'cell', test: function (p) { return p.x < -13.3 && Math.abs(p.z + 27) < 2.8; }, fn: function () { complete('cell'); } },
    ],
    5: [{
      once: 'yard', test: function (p) { return p.z > -6.4 && Math.abs(p.x) < 6 && p.z < 2; }, fn: function () {
        run(async function () {
          const t = G.npcs.tiny; face(t);
          await narr(`Sun, dust, forty men in white. Before your eyes adjust, the kid from the dayroom is in front of you.`);
          await say('Tiny', `You rolling with anybody?`);
          const c = await choose([
            { id: 'solo', t: `"I'm solo. Just doing my time."` },
            { id: 'what', t: `"What do you mean?"` },
            { id: 'who', t: `"Who's asking?"` },
          ]);
          if (c === 'solo') { await say('Tiny', `Solo. Okay. For now.`); adj('rep', 5); }
          if (c === 'what') {
            if (S.bond.raymond >= 6) { await say('Raymond', `He's new. Leave him alone.`); await narr(`Raymond doesn't raise his voice. Tiny finds somewhere else to be.`); await say('Raymond', `He's asking who you belong to. The answer is nobody. Say it like you mean it next time.`); adj('rep', -1); }
            else { await say('Tiny', `Oh, you're fresh fresh.`); await narr(`He laughs and walks off to tell somebody. You've been filed under a word, and you don't know which.`); adj('rep', -5); F().mark = true; }
          }
          if (c === 'who') { await say('Tiny', `Somebody you'll see again.`); adj('rep', 3); adj('heat', 2); F().mark = true; }
          complete('yard');
        });
      },
    }],
  };
  G.updates.push(function (dt) {
    if (!S || endingShown) return;
    const p = G.player;
    // marker arrow
    const m = G.marker, ar = $('arrow');
    if (m && !busy) {
      const dx = m.x - p.x, dz = m.z - p.z, dist = Math.hypot(dx, dz), y = G.cam.yaw;
      const fwd = dx * -Math.sin(y) + dz * -Math.cos(y), right = dx * Math.cos(y) + dz * -Math.sin(y);
      ar.hidden = dist < 3; const rt_ = 'rotate(' + Math.atan2(right, fwd).toFixed(2) + 'rad)'; if (rt_ !== lastTurn) $('arrow-i').style.transform = lastTurn = rt_; const dt_ = Math.round(dist) + ' m'; if ($('arrow-d').textContent !== dt_) $('arrow-d').textContent = dt_;
    } else ar.hidden = true;
    if (busy) return;
    // lockdown
    if (lock) {
      lock.t -= dt; $('timer').textContent = 'COUNT IN ' + Math.max(0, Math.ceil(lock.t)) + 's';
      if (p.x < -13.3 && Math.abs(p.z + 27) < 2.8) return void lockdownEnd(true);
      if (lock.t <= 0) return void lockdownEnd(false);
      if ((F().enemy || F().mark) && !lock.blocked && p.z < -13.2 && p.z > -19 && Math.abs(p.x) < 6) {
        lock.blocked = true;
        G.moveNpc('rowA', p.x - 1.4, p.z - 1.2, 0, 'stand');
        run(async function () {
          face(G.npcs.rowA);
          await narr(`A Row soldier steps out of the crowd and into your path. In the noise, nobody would ever know who started it.`);
          const c = await choose([{ id: 'a', t: `Shoulder through him and keep running.` }, { id: 'b', t: `Hands up, go around, lose the seconds.` }, { id: 'c', t: `Hit him first.` }]);
          if (c === 'a') { await narr(`It's like hitting a door. But doors open.`); adj('health', -10); adj('rep', 3); lock.t -= 3; }
          if (c === 'b') { await narr(`He lets you pass, smiling. You'll be thinking about that smile for a week.`); adj('rep', -3); lock.t -= 7; }
          if (c === 'c') { await narr(`You've never hit a man in the face before. It hurts your hand more than you expected. A camera in the corner sees all of it.`); adj('health', -6); adj('heat', 14); adj('rep', 7); lock.t -= 4; }
        });
        return;
      }
    }
    if (A.crews.step(dt)) { $('prompt').hidden = true; nearest = null; return; } if (busy) return;
    if (A.tier.step(dt) || A.eyes.step(dt)) { $('prompt').hidden = true; nearest = null; return; } if (busy) return;
    if (A.custody.step(dt)) { $('prompt').hidden = true; nearest = null; return; } if (busy) return;
    if (A.tickMission(dt)) { $('prompt').hidden = true; nearest = null; return; }
    if (waypoint && Math.abs((waypoint.y || 0) - p.y) < 1.5 && Math.hypot(waypoint.x - p.x, waypoint.z - p.z) < 2) { waypoint = null; objectives(); }
    // triggers
    const tr = dayTriggers[D()];
    if (tr) for (let i = 0; i < tr.length; i++) { const t = tr[i]; if (!S.done['t_' + t.once] && t.test(p)) { S.done['t_' + t.once] = true; t.fn(); if (busy) return; } }
    // nearest interactable
    let best = null, bd = 1e9, bl = null;
    for (let i = 0; i < things.length; i++) {
      const t = things[i], q = t.pos(); if (Math.abs((q.y || 0) - p.y) > 1.5) continue; const d0 = Math.hypot(q.x - p.x, q.z - p.z);
      const d = m && Math.abs(q.x - m.x) + Math.abs(q.z - m.z) < 0.2 ? d0 * 0.4 : d0 * (t.far || 1); // prefer the current objective
      if (d0 < t.r && d < bd) { const l = t.label(); if (l) { best = t; bd = d; bl = l; } }
    }
    nearest = best;
    const pr = $('prompt');
    if (best) { if (pr.hidden) pr.hidden = false; if ($('prompt-t').textContent !== bl) $('prompt-t').textContent = bl; } else if (!pr.hidden) pr.hidden = true;
  });
  function interact() { if (busy || !nearest) return; const t = nearest; nearest = null; run(t.act); }
  $('prompt').addEventListener('click', interact);
  function plan() { if (busy || lock || A.mission || $('hud').hidden) return; run(async function () { const w = await A.planner(); if (w) waypoint = w; }); }
  $('todo').addEventListener('click', plan);
  function people() { if (busy || lock || A.mission || $('hud').hidden) return; run(function () { return A.ledger.show(); }); }
  $('people').addEventListener('click', people);
  function crews() { if (busy || lock || A.mission || $('hud').hidden) return; run(function () { return A.crews.show(); }); }
  $('crews').addEventListener('click', crews);

  G.onKey = function (e) {
    if (e.repeat) return;
    if (e.code === 'KeyM') return void $('mute').click();
    if (proseSkip && (e.code === 'Space' || e.code === 'Enter')) return void proseSkip();
    if (!$('dialog').hidden) {
      if (choiceBtns.length) { const n = parseInt(e.key, 10); if (n >= 1 && n <= choiceBtns.length) choiceBtns[n - 1].click(); }
      else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') advance();
      return;
    }
    if (e.code === 'KeyE' || e.code === 'Enter') interact();
    if (e.code === 'KeyT') plan();
    if (e.code === 'KeyP') people();
    if (e.code === 'KeyC') crews();
  };
  let muted = false;
  $('mute').addEventListener('click', function () { muted = !muted; G.setMuted(muted); $('mute').textContent = muted ? 'Sound off' : 'Sound on'; });

  // ------------------------------------------------------------------ title
  async function remake() { const m = await G.creator(S.me, { go: 'Save', back: 'Cancel' }); if (m) { S.me = m; toast('Saved', 'good'); } G.setLook(S.me.look); $('hud').hidden = false; hud(); }
  async function begin(saved) {
    G.audioInit(); let who = null;
    if (!saved) { $('title').hidden = true; $('end').hidden = true; who = await G.creator(null); if (!who) { $('title').hidden = false; G.setLook(null); return; } }
    $('title').hidden = true; $('end').hidden = true; endingShown = false;
    S = saved || newState(); G.S = S;
    if (!S.skill) S.skill = { str: 5, wind: 5 }; if (who) S.me = who; if (!S.me) S.me = JSON.parse(JSON.stringify(G.DEFAULT_ME)); G.setLook(S.me.look); A.ink.wear(); A.crews.dress(); A.store.sync(); curDef = null;
    if (!saved) {
      await fade(true);
      await prose([
        `The shackles are the first thing you notice. Not the handcuffs. Not the guards. Not the concrete walls. The sound — chains dragging across the floor.`,
        `You spent eleven months fighting the case. This morning a judge sentenced you to fifteen years in prison.`,
        `Your name is Stefan Reed. You are thirty-two years old. You have never been inside a prison before.`,
        `The gate opens. Then it closes.`,
      ]);
      G.sfx.clang();
      await startDay(true);
    } else { if (!S.me.first || S.me.first === 'Stefan' && S.me.last === 'Reed') { const m = await G.creator(Object.assign({}, S.me, { first: '', last: '' }), { go: 'Save my name', must: true }); S.me = m; G.setLook(m.look); } await startDay(false, !!saved.mid); }
  }
  const hard = function () { $('hard').textContent = 'Sexual storylines (never shown): ' + (G.hardOn() ? 'On' : 'Off'); }; hard(); $('hard').addEventListener('click', function () { G.setHard(!G.hardOn()); hard(); });
  $('new').addEventListener('click', function () { begin(null); });
  $('cont').addEventListener('click', function () { begin(loadSave()); });
  $('again').addEventListener('click', function () { $('fade').classList.remove('on'); begin(null); });

  if (G.isTouch) document.documentElement.classList.add('touch');
  $('save').addEventListener('click', function () {
    if (busy || lock || A.mission) return toast("Can't save in the middle of this", 'bad');
    toast(save() ? 'Game saved — use Continue on the title screen' : 'This browser is blocking saves', save() ? 'good' : 'bad');
  });
  // cheats: money, skipping days, and a job for anyone who skipped the day they are handed out
  $('cheats').addEventListener('click', async function () {
    if ($('hud').hidden) return;
    if (busy || lock || A.mission) return toast('Finish what you are doing first', 'bad');
    let day = 0;
    await run(function () {
      return new Promise(function (done) {
        const body = $('g-body'), box = $('g-btns'), close = function () { G.gameKey = null; $('game').hidden = true; done(); };
        const add = function (text, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.textContent = text; b.onclick = function () { G.sfx.blip(); fn(); }; box.appendChild(b); };
        const draw_ = function () { $('game').hidden = false; G.gameKey = function (e) { if (e.code === 'Escape') close(); return true; }; draw(); };
        const draw = function () {
          $('game').className = 'slip'; $('g-title').textContent = 'CHEATS'; body.textContent = box.textContent = '';
          const p = document.createElement('p'); p.className = 'g-line'; p.textContent = 'Day ' + S.day + ' · ' + G.usd(S.money) + '. Skipped days don\'t happen, and skipping saves over your game.'; body.appendChild(p);
          add('Add $100', function () { cash(100); draw(); }); add('Add $1,000', function () { cash(1000); draw(); });
          add('Custody: ' + A.custody.name() + ' (tap to change)', function () { const o = ['G1', 'G2', 'G3', 'G4', 'G5', 'SEG'], c = A.custody.data(); c.lv = o[(o.indexOf(c.lv) + 1) % 6]; c.next = null; c.since = S.day; c.until = S.day + 10; day = -1; draw(); }); [['Relationships: trust and romance', 'people'], ['How everyone sees you', 'image']].forEach(function (q) { add(q[0], function () { G.gameKey = null; A.cheats[q[1]]().then(draw_); }); }); add('Change how you look', function () { G.gameKey = null; $('game').hidden = true; remake().then(function () { $('game').hidden = false; draw(); }); });
          if (S.day > 8 && !S.job) [['kitchen', 'kitchen'], ['laundry', 'laundry'], ['library', 'library']].forEach(function (j) { add('Give me the ' + j[1] + ' job', function () { S.job = j[0]; toast('You work in the ' + j[1] + ' now', 'good'); draw(); }); });
          if (S.day < 365) add('Skip to day ' + (S.day + 1), function () { day = S.day + 1; close(); });
          const form = document.createElement('form'), lab = document.createElement('label'), inp = document.createElement('input'), go = document.createElement('button');
          form.className = 'goday'; lab.textContent = 'Go to day'; inp.type = 'number'; inp.min = 1; inp.max = 365; inp.required = true; inp.placeholder = '1–365'; go.className = 'btn'; go.textContent = 'Go'; lab.appendChild(inp); form.append(lab, go);
          form.onsubmit = function (e) { e.preventDefault(); const n = Math.round(Number(inp.value)); if (n >= 1 && n <= 365) { day = n; close(); } }; box.appendChild(form);
          add('Close', close);
        };
        G.gameKey = function (e) { if (e.code === 'Escape') close(); return true; };
        $('game').hidden = false; draw();
      });
    });
    if (day && !endingShown) { if (day > 0) S.day = day; await startDay(false); }
  });
  window.addEventListener('pagehide', function () { if (!busy) save(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && !busy) save(); });
  G.boot();
  A = G.Activities({ S: function () { return S; }, say: say, narr: narr, choose: choose, closeDialog: closeDialog, adj: adj, item: item, cash: cash, toast: toast, hud: hud, spend: spend, run: run,
    pick: pick, objectives: objectives, caption: caption, sleep: sleep, cur: cur, me: me, fade: fade, light: daylight, sync: sync, lock: function () { return !!lock; }, goTo: function (q) { waypoint = q; objectives(); }, waypoint: function () { return waypoint; }, remake: remake, ending: ending });
  buildThings();
  S = newState(); G.S = S;
  (function () { const sv = loadSave(); $('cont').hidden = !sv; if (sv) $('cont').textContent = 'Continue · Day ' + sv.day; })();
  // test hooks
  G.debug = { state: function () { return S; }, goto: function (i) { S.day = i; return startDay(false); }, advance: advance, busy: function () { return busy; }, ending: ending, run: run, A: A };
})();

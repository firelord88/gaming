/* LIFE SENTENCE — custody levels. What you do decides how much of the prison you get to see.
   G1 dorm · G2/G3 A-Block · G4 B-Block, fields till noon, doors roll on the hour · G5 and seg, in the cell all day. */
(function () {
  'use strict';
  const G = window.G, $ = function (id) { return document.getElementById(id); }, rnd = function (a, b) { return a + Math.random() * (b - a); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const ORDER = ['G1', 'G2', 'G3', 'G4', 'G5', 'SEG'], NAME = { G1: 'G1 · Dorm', G2: 'G2 · A-Block', G3: 'G3 · A-Block', G4: 'G4 · B-Block', G5: 'G5 · B-Block', SEG: 'Ad seg' };
  const cellAt = function (ox) { return { house: ox ? 'bb' : 'blk', key: [ox ? 'B' : 'A', 2], bunk: { x: ox - 16.3, z: -28.6 }, cell: { x: ox - 15.2, z: -27 }, desk: { x: ox - 16.9, z: -26.1 }, floor: { x: ox - 14, z: -28.9 }, door: { x: ox - 13.7, z: -26.6 }, spawn: [ox - 15.3, -27.3, Math.PI / 2], box: [ox - 18, ox - 13.2, -30, -24] }; };
  const HOME = {
    A: cellAt(0), B: cellAt(-38),
    D: { house: 'dorm', bunk: { x: 28.1, z: -26.3 }, cell: { x: 28.4, z: -26.3 }, desk: { x: 28.5, z: -28.2 }, floor: { x: 29.6, z: -24.4 }, door: { x: 32, z: -13.4 }, spawn: [28.6, -26, Math.PI / 2], box: [26, 31, -29, -23.5] },
    S: { house: 'seg', key: ['S', 3], bunk: { x: 47.6, z: -29 }, cell: { x: 49.4, z: -28 }, desk: { x: 48.7, z: -26.7 }, floor: { x: 49.9, z: -29.1 }, door: { x: 50.9, z: -27.9 }, spawn: [49.6, -28, Math.PI / 2], box: [46, 51.4, -30, -26] },
  };
  const PLACES = [['yard', 'Rec yard', ['out']], ['chow', 'Chow hall and commissary', ['chow']], ['lib', 'Library and chapel', ['lib']], ['work', 'Work assignment', ['chow', 'lau', 'lib', 'bb', 'blk']], ['inf', 'Infirmary or visitation', ['inf']], ['lau', 'Barber and shops', ['lau']], ['blk', 'A-Block dayroom', ['blk']]];
  const ROOMNAME = { bb: 'B-Block', seg: 'Seg', dorm: 'The dorm' };

  G.Custody = function (x, A) {
    const S = x.S, C = {}, p = G.player, adj = x.adj, narr = x.narr, say = x.say, choose = x.choose;
    const cust = C.data = function () { const s = S(); if (!s.cust) s.cust = { lv: 'G3', since: s.day, cases: [], until: 0, next: null, ssi: [] }; return s.cust; };
    C.lv = function () { return cust().lv; }; C.name = function () { return NAME[cust().lv]; };
    // story days happen on A-Block whatever your level is
    C.eff = function () { const d = x.cur(); return d.free ? cust().lv : 'G3'; };
    C.home = function (lv) { const l = lv || C.eff(); return l === 'G1' ? HOME.D : l === 'SEG' ? HOME.S : l === 'G4' || l === 'G5' ? HOME.B : HOME.A; };
    C.locked = function () { const l = C.eff(); return l === 'G5' || l === 'SEG'; };
    // can you walk there at your level?
    C.can = function (q) { const l = C.eff(); if (l === 'G5' || l === 'SEG') return false; const r = G.roomAt(q.x, q.z); return l === 'G4' ? r === 'bb' : r !== 'bb' && r !== 'seg'; };
    const inBox = function (b) { return p.y < 1 && p.x > b[0] && p.x < b[1] && p.z > b[2] && p.z < b[3]; };
    C.inCell = function () { return inBox(C.home().box); };
    let count = null, roll = null, tipT = 0, seen = null, hid = 0, out = null;
    const tip = function (t) { if (tipT > 0) return; tipT = 4; x.caption(t, 3500); };
    const cop = function (post) { return G.walkers.find(function (w) { return w.post === post; }); };

    // ----------------------------------------------------------- cases
    // sev 1 minor, 2 major, 3 straight to seg
    C.case = function (what, sev) {
      const c = cust(), d = S().day; c.cases.push({ d: d, t: what, s: sev }); if (c.cases.length > 30) c.cases.shift(); c.since = d; x.toast('Case: ' + what, 'bad'); adj('heat', sev === 1 ? 5 : sev === 2 ? 10 : 15);
      const sum = c.cases.reduce(function (a, k) { return a + (!k.used && d - k.d < 30 ? k.s : 0); }, 0);
      if (sev >= 3) return C.toSeg(10);
      if (sum >= 4) { c.cases.forEach(function (k) { k.used = 1; }); const i = ORDER.indexOf(c.lv); if (c.lv === 'SEG') c.until += 4; else if (i >= 4) C.toSeg(8); else c.next = ORDER[Math.max(3, i + 1)]; }
    };
    C.toSeg = function (days) { const c = cust(); if (c.lv === 'SEG') { c.until = Math.max(c.until + 2, S().day + days); return; } c.segDays = c.next === 'SEG' ? Math.max(c.segDays || 0, days) : days; c.next = 'SEG'; };
    // heat at 100 no longer ends the story: it moves you to seg. Returns true if you move this minute.
    C.overheat = async function () {
      if (S().stats.heat < 100) return false; S().stats.heat = 60; C.toSeg(10); const c = cust();
      await narr(`There's a number in the captain's office that tracks how much trouble a man is. Yours finally got high enough.`);
      if (!x.cur().free || c.lv === 'SEG') return false; c.lv = 'SEG'; c.next = null; c.until = S().day + (c.segDays || 10); c.since = S().day;
      await narr(`Cuffs, shackles, a slow walk down the main hall with everybody facing the wall. A steel door, a slot, a slab. Administrative segregation.`);
      C.enter(true); return true;
    };
    // taken straight to seg from wherever you are
    C.seize = async function () { const c = cust(); if (!x.cur().free || c.lv === 'SEG') return; c.lv = 'SEG'; c.next = null; c.until = S().day + (c.segDays || 10); c.since = S().day; await x.fade(true); C.enter(true); await x.fade(false); };
    // each morning: moves up or down
    C.morning = function () {
      const c = cust(), d = S().day, clean = d - c.since; let msg = null; count = roll = null; S().done.out = null;
      if (!x.cur().free) { if (ORDER.indexOf(c.lv) > 2) msg = `They walk you over to A-Block in cuffs this morning. "One day," the sergeant says. "Then you go right back."`; return msg; }
      const go = function (l, m) { c.lv = l; c.since = d; c.next = null; msg = m; };
      if (c.next === 'SEG') { go('SEG', `Two officers at the door before breakfast. "Roll it up." Shackles, the long hallway, a steel door with a slot in it. Ad seg: twenty-three hours a day.`); c.until = d + (c.segDays || 10); }
      else if (c.next) go(c.next, c.next === 'G4' ? `Classification pulled your card. You're G4 now: B-Block, the hoe squad every morning, and a door that opens when they say so.` : `Classification again. G5. You eat, sleep and wash in one cell, and the dayroom is something you hear.`);
      else if (c.lv === 'SEG' && d >= c.until) go('G5', `The slot opens and it isn't food. "Pack it up. You're going back to B-Block." G5, but there are voices there.`);
      else if (c.lv === 'G5' && clean >= 8) go('G4', `Eight clean days. Classification bumps you to G4. Fields in the morning, dayroom after one.`);
      else if (c.lv === 'G4' && clean >= 8 && !(S().blood && S().blood.flag)) go('G3', `Your name is on the move sheet: G3, back to A-Block. Raymond kept your bunk. He won't say how.`);
      else if (c.lv === 'G3' && clean >= 12) go('G2', `Twelve days without a case. Your card says G2 now. Nothing changes today. It's the direction that matters.`);
      else if (c.lv === 'G2' && clean >= 20 && S().stats.trust >= 35 && (!A.crews.member() || A.crews.member() === 'deacons')) go('G1', `"Reed, get your property." G1. The dorm: eighty men, no bars, and a dayroom you can walk into whenever you like. Sign out before you go anywhere.`);
      const due = c.ssi.filter(function (q) { return q.d <= d; }); c.ssi = c.ssi.filter(function (q) { return q.d > d; }); due.forEach(function (q) { x.item('ramen', q.n); x.toast('Junebug brought back ' + q.n + ' soups', 'good'); });
      return msg;
    };
    // doors and positions for today
    C.sync = function (B, L) { const h = C.home(); B.x = h.bunk.x; B.z = h.bunk.z; L.x = h.cell.x; L.z = h.cell.z; G.setDoor('B', null, false, true); G.setDoor('S', null, false, true); roll = C.eff() === 'G4' && S().ap <= 3 ? { t: 12, open: false } : null; if (C.eff() === 'G4' && S().ap > 3) G.setSky('day'); hosts(); };
    C.spawn = function (d) { return C.eff() === 'G4' && S().ap > 3 && !S().done.fields ? [0, 34, 0] : d.free ? C.home().spawn : d.spawn; };
    C.enter = function (tele) { x.sync(); const h = C.home().spawn; if (tele) G.teleport(h[0], h[1], h[2]); x.objectives(); };
    function hosts() { // two men on B-Block stay in their cells when you are G4
      const on = C.eff() === 'G4'; [[15, -53.6, -39.4], [16, -22.4, -33.2]].forEach(function (q) { const w = G.walkers[q[0]]; w.frozen = on; if (on) { w.x = q[1]; w.z = q[2]; w.rot = q[1] < -38 ? Math.PI / 2 : -Math.PI / 2; } });
    }

    // ------------------------------------------------------- objectives
    C.obj = function (n, base) {
      const l = cust().lv;
      if (l === 'G4') return [{ id: 'fields', text: 'Hoe squad: work your row until noon', at: { x: 0, z: 37 } }, { id: 'ate', text: 'Eat: the tray cart is in the B-Block dayroom', at: { x: -33, z: -17 }, opt: true }];
      if (l === 'G5' || l === 'SEG') return [{ id: 'door', text: 'In the cell all day. Go to the door to eat, talk, fish a line or act up', at: C.home(l).door, opt: true }];
      return base;
    };
    C.start = async function () { // the first scene of a B-Block or seg day; true if it replaces the usual one
      const l = C.eff(); if (A.store.storeDay() && (l === 'G4' || C.locked())) x.caption('Store day. Fill out a commissary slip at the desk in your cell.', 6500);
      if (l === 'G4') {
        if (S().done.fields) return true;
        await narr(x.pick([`Six in the morning. Forty men in a line two by two, and a boss on a horse with a shotgun across his lap.`, `The trailer stops at the edge of the rows. "Catch your row. Head it and hold it." The sun isn't even up yet.`, `Hoes come off the rack one at a time, counted out loud. They count them again when you give them back.`]));
        const c = await choose([{ id: 'y', t: 'Turn out and take a hoe' }, { id: 'n', t: 'Refuse to work (a case)' }]);
        if (c === 'n') { await narr(`"Refusing to turn out. Write him." You ride back to the block alone.`); S().ap = 3; x.light(); S().done.fields = true; C.case('Refused to work', 2); C.enter(true); }
        else x.caption('Walk to your row and start swinging.', 5000); return true;
      }
      if (l === 'G5' || l === 'SEG') { await narr(x.pick([`The lights come up at three-thirty. Nothing else does.`, `Somebody down the run has been singing the same verse since midnight.`, `Boots, keys, a slot dropping. Boots, keys, a slot dropping. You can count the cells by ear.`, `You wake up and you're still here. That's the whole report.`])); if (l === 'SEG') x.toast('Seg: ' + Math.max(1, cust().until - S().day) + ' days left if you stay out of trouble'); return true; }
      return false;
    };
    C.hoe = async function () {
      if (!S().flags.hoe) { // the first morning, somebody shows you
        S().flags.hoe = true; if (await choose([{ id: 'l', t: 'Let the man on the next row show you first' }, { id: 'g', t: 'Start swinging' }]) === 'l') {
          await say('Bishop', `Watch the line, not the weeds. The mark goes back and forth. You swing when it's in the yellow, and only then. Everybody together.`); const k = await A.meter({ title: 'PRACTICE SWING', tip: 'Press Swing while the white mark is in the yellow.', label: 'Swing', tries: 4, zone: 0.34, speed: 1.9, good: 'That\'s it.', bad: 'Too soon or too late. Wait for the yellow.' });
          await say('Bishop', k >= 3 ? `You'll do. Twelve swings, and it gets faster. Nine good ones and nobody says a word to you.` : `It'll come. Twelve swings, and it gets faster. Get at least five or the whole squad waits on you.`);
        }
      }
      const h = await A.meter({ title: 'YOUR ROW', tip: 'Swing with the line. Press in the yellow.', label: 'Swing', tries: 12, zone: 0.25, speed: 2.7, good: 'Clean chop.', bad: 'The boss saw that.' });
      const s = S(); s.done.fields = true; s.ap = 3; x.light(); A.skill('str', 1.2 * h / 12); A.skill('wind', 1.2 * h / 12); adj('health', Math.min(0, (h >= 8 ? -1 : -3) + A.store.field()));
      await narr(h >= 9 ? `You keep up with the lead row. Somebody hands you the water first.` : h >= 5 ? `By eleven your hands have opened up. You finish.` : `You fall behind the line, and the whole squad waits on you in the sun. They'll remember.`); if (h >= 9) adj('rep', 2); if (h < 5) { adj('rep', -2); adj('heat', 3); }
      await A.crews.field(); await narr(`Noon. Strip, search, count, and back to B-Block. Your door won't open again until they roll it.`); C.enter(true); x.objectives();
    };

    // ------------------------------------------------- counts and gates
    C.onTick = function () { const s = S(); if (!x.cur().free || C.locked()) return; if (C.eff() === 'G4') { return; } if (s.ap === 3 || s.ap === 1) count = { t: 45, said: false }; };
    C.signOut = async function (way) {
      let k = null; const lv = C.eff(), list = PLACES.filter(function (q) { return q[0] !== 'blk' || lv === 'G1'; });
      if (way) { const r = G.roomAt(way.x, way.z), h = list.find(function (q) { return q[0] !== 'work' && q[2].indexOf(r) >= 0; }); if (h) k = h[0]; }
      if (!k) { await say(lv === 'G1' ? 'Officer Dunn' : 'Officer Hale', `Where to, Reed?`); k = await choose(list.map(function (q) { return { id: q[0], t: q[1] }; }).concat([{ id: 'no', t: 'Walk past without signing out' }])); }
      S().done.out = k; if (k !== 'no') x.toast('Signed out: ' + PLACES.find(function (q) { return q[0] === k; })[1]); else { x.toast('Not signed out. Be back before count.', 'bad'); }
    };
    const placed = function (r) { const q = PLACES.find(function (z) { return z[0] === S().done.out; }); return !!q && q[2].indexOf(r) >= 0; };
    async function countClear(ok, r) {
      count = null; $('timer').hidden = true;
      if (ok === 'cell') { if (C.home().key) { G.setDoor('A', null, false); G.sfx.clang(); setTimeout(function () { if (x.cur().free) { G.setDoor('A', null, true); } }, 5000); } x.caption('Count clears. The doors roll back open.', 4000); }
      else if (ok === 'out') x.caption('An officer finds your name on the sheet. "' + S().me.last + '. Right where you said." Count clears.', 4500);
      else await x.run(async function () { await narr(`They're one man short, and the whole unit stands still until they find you. "${'Reed'}. Not in your cell, and not on anybody's sheet."`); C.case('Out of place at count', 1); const h = C.home().spawn; G.teleport(h[0], h[1], h[2]); });
      x.objectives();
    }

    // ------------------------------------------------------- every frame
    // Returns true while it is holding the player in place.
    C.step = function (dt) {
      const s = S(); if (!s || !x.cur().free) return false; tipT -= dt; hid -= dt; const lv = C.eff(), r = G.roomAt(p.x, p.z), h = C.home();
      // where you may not go
      if (lv === 'G4') {
        if (!s.done.fields) { if (p.z < 31) { p.z = 31; tip('"Where you headed, Reed? Your row is that way."'); } }
        else if (r === 'hall' || r === 'out') { p.z = Math.min(p.z, -13.2); if (Math.abs(p.x + 38) > 17) { p.x = -38; } tip('"G4 stays on the block." The officer doesn\'t look up.'); }
      } else if (!C.locked()) {
        const ban = lv === 'G1' ? ['bb', 'seg'] : ['bb', 'seg', 'dorm'], near = r === 'hall' && p.z < -11.6 ? p.x > -40.2 && p.x < -35.8 ? 'bb' : p.x > 52.4 && p.x < 55.6 ? 'seg' : p.x > 29.7 && p.x < 34.3 ? 'dorm' : null : null, b = ban.indexOf(r) >= 0 ? r : ban.indexOf(near) >= 0 ? near : null;
        if (b) { p.z = -11.4; tip(ROOMNAME[b] + ' is closed to your custody level.'); }
        if (r === h.house) { if (s.done.out) s.done.out = null; } else if (!s.done.out && r === 'hall' && out === h.house) { out = r; x.run(function () { return C.signOut(x.waypoint()); }); return true; }
      }
      out = r;
      // count time
      if (count && !A.mission) {
        const cell = C.inCell(), ok = cell ? 'cell' : placed(r) ? 'out' : null;
        if (ok) { countClear(ok, r); return false; }
        if (!count.said) { count.said = true; x.caption('COUNT TIME. Get to your ' + (lv === 'G1' ? 'bunk' : 'cell') + ', or be where you signed out to.', 6000); G.sfx.clang(); G.setMarker(h.cell); }
        count.t -= dt; const t = $('timer'); t.hidden = false; t.className = ''; t.textContent = 'COUNT ' + Math.max(0, Math.ceil(count.t)) + 's'; if (count.t <= 0) { countClear(null, r); return true; }
      }
      if (lv === 'G4' && s.done.fields) doors(dt, r); else if (!count && !$('timer').hidden) $('timer').hidden = true;
      return false;
    };
    // G4 doors: everybody's door rolls open for a moment, about once an hour
    function where() { if (C.inCell()) return 'own'; if (p.y > 1) return 'day'; for (let i = 0; i < 10; i++) { const w = i < 5, z = -42 + 6 * (i % 5); if (p.z > z && p.z < z + 6 && (w ? p.x < -51.2 : p.x > -24.8)) return i; } return 'day'; }
    function doors(dt, r) {
      if (!roll) roll = { t: 12, open: false }; const at = where(), t = $('timer'); roll.t -= dt;
      if (S().ap <= 0) { if (!roll.open) { roll.open = true; G.setDoor('B', null, true); } t.hidden = false; t.className = 'calm'; t.textContent = 'LIGHTS OUT: BACK TO YOUR CELL'; return; }
      if (roll.t <= 0) { roll.open = !roll.open; roll.t = roll.open ? 13 : 32; G.setDoor('B', null, roll.open); G.sfx.clang(); seen = null; if (roll.open) x.caption('"In and out! In and out!" The doors roll.', 3500); else if (typeof at === 'number') x.caption('The door shuts behind you. You are in another man\'s cell until the next roll. Watch for the officer.', 5500); }
      t.hidden = false; t.className = 'calm'; t.textContent = roll.open ? 'DOORS OPEN ' + Math.ceil(roll.t) + 's' : 'DOORS ROLL IN ' + Math.ceil(roll.t) + 's';
      if (typeof at === 'number' && !roll.open && seen !== 'done') {
        const g = cop('B-Block floor'), d = g.on === false ? 99 : Math.hypot(g.x - p.x, g.z - p.z);
        if (d < 9 && !seen) { seen = 'near'; x.caption('Keys. Boots. The officer is coming down the run.', 3000); }
        if (d < 4.6) { if (hid > 0) { seen = 'done'; x.toast('The officer walked right past', 'good'); adj('rep', 1); } else { seen = 'done'; x.run(async function () { await say(g.name, `Reed. That's not your house.`); await narr(`${g.fem ? 'She' : 'He'} writes it standing up, on the door frame, without hurrying.`); C.case('In another man\'s cell', 1); C.enter(true); }); } }
      }
    }

    // ------------------------------------------------------- at the door
    const foes = function () { return [cop('B-Block floor'), cop('Main hallway'), cop('Yard fence'), cop('Seg')]; };
    async function extraction(why) {
      await narr(why); await say('Sergeant Mackey', `Reed. Last chance. Back up to the door and cuff up.`);
      const c = await choose([{ id: 'no', t: 'Wrap a towel round your fist and wait (fight the team)' }, { id: 'ok', t: 'Turn around and put your hands through the slot' }]);
      if (c === 'ok') { await narr(`The cuffs go on. Your mattress goes out. You sleep on the slab tonight.`); adj('health', -2); adj('mind', -3); C.case('Disobeyed an order', 2); return; }
      await narr(`Five men in helmets and pads, stacked up outside the door. The sergeant counts down with his fingers. The door rolls.`);
      let down = 0, hp = 1; const team = foes(); for (let i = 0; i < 3; i++) { const r = await A.fight({ c: team[i], name: i ? 'Next man in' : 'First man in', hp: 88 + i * 14, pow: 12 + i * 2, spd: 1.02, aggr: 0.75, guard: 0.32, dodge: 0, combo: 0.35, pref: 1.25, like: [2, 2, 2, 2], tip: i ? 'Another one steps over him.' : 'Pads and a helmet. Go to the body.' }, { team: true, start: hp }); hp = A.lastHp; if (r !== 'win') break; down++; }
      await narr(down >= 3 ? `Three of them went down before the other two got you. They'll be telling that one in the break room for years, and leaving out how it felt.` : down ? `You put ${down === 1 ? 'one' : 'two'} of them on the floor. Then there were knees on your back and a voice saying "stop resisting" long after you had.` : `It lasts nine seconds. They've done this before.`);
      adj('health', -6 - (3 - down) * 3); adj('rep', 3 + down * 4); C.case('Assault on staff', 3); cust().cases[cust().cases.length - 1].down = down;
    }
    async function fish() {
      const c = await choose([{ id: 'coffee', t: 'Trade 8 soups for a coffee', if: S().inv.ramen >= 8 }, { id: 'stamps', t: 'Trade 4 soups for stamps', if: S().inv.ramen >= 4 }, { id: 'relay', t: 'Pass a package between two other cells (earn 2 soups)' }, { id: 'no', t: 'Leave the line rolled up' }]); if (c === 'no') return;
      await x.spend(async function () {
        const r = await cast(); if (r === 'hit') { if (c === 'relay') { x.item('ramen', 2); x.toast('+2 soups', 'good'); } else { x.item('ramen', c === 'coffee' ? -8 : -4); x.item(c, 1); x.toast('+1 ' + (c === 'coffee' ? 'coffee' : 'stamps'), 'good'); } await narr(`The line goes tight. Somebody on the other end tugs twice, which means thank you.`); adj('rep', 1); adj('mind', 2); }
        else if (r === 'lost') { await narr(`A boot comes down on the string. The officer winds it around his hand, slowly, while you watch.`); if (c !== 'relay') x.item('ramen', -2); C.case('Fishing line', 1); } else await narr(`You reel it back in empty. There's always tonight. There is nothing but tonight.`);
      });
    }
    // throw a weighted line down the run and under another door
    function cast() {
      x.closeDialog(); return new Promise(function (done) {
        const box = $('g-body'), W = 560, H = 260; $('game').hidden = false; $('game').className = 'work fish'; $('g-title').textContent = 'FISHING'; box.textContent = $('g-btns').textContent = '';
        const note = document.createElement('p'); note.className = 'j-note'; note.setAttribute('aria-live', 'polite'); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'tub'; const c = cv.getContext('2d'), b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; box.append(note, cv, b);
        const cells = 6, you = 1, want = x.pick([3, 4, 5]), side = Math.random() < 0.5 ? 0 : 1, X = function (i) { return 48 + i * 93; }; let st = 'aim', ph = 0, ang = 0, pow = 0, t = 0, tries = 3, clock = 50, line = null, ox = -120, od = 1, ow = rnd(2, 5);
        const start = [X(you), H - 34], goal = [X(want), side ? H - 34 : 34], say1 = function (s, k) { note.textContent = s; note.className = 'j-note ' + (k || ''); };
        const label = function () { b.textContent = st === 'aim' ? 'Set the angle' : st === 'pow' ? 'Throw' : st === 'out' ? 'Reel it in' : '…'; b.disabled = st === 'fly'; };
        const G0 = C.fishing = { want: want, side: side, get st() { return st; }, goal: goal, start: start, officer: function () { return ox; }, press: press, A: function () { return ang; }, P: function () { return pow; } };
        function end(r) { G.updates.splice(G.updates.indexOf(tick), 1); $('game').hidden = true; G.gameKey = null; C.fishing = null; done(r); }
        function press() {
          if (st === 'aim') { st = 'pow'; ph = 0; say1('Now how hard'); } else if (st === 'pow') { st = 'fly'; t = 0; const d = 60 + pow * 430, e = [start[0] + Math.cos(ang) * d, start[1] - Math.sin(ang) * d]; if (e[1] < 30) { const k = (start[1] - 30) / (start[1] - e[1]); e[0] = start[0] + (e[0] - start[0]) * k; e[1] = 30; } line = e; G.sfx.step(); }
          else if (st === 'out') { const near = Math.hypot(line[0] - goal[0], line[1] - goal[1]) < 30; if (near) { G.sfx.good(); return end('hit'); } line = null; st = 'aim'; ph = 0; if (--tries <= 0) return end('miss'); say1('Short. ' + tries + (tries === 1 ? ' throw' : ' throws') + ' left', 'bad'); } label();
        }
        b.onpointerdown = function (e) { if (e.preventDefault) e.preventDefault(); press(); }; b.onclick = function (e) { if (e.detail === 0) press(); }; G.gameKey = function (e) { if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); press(); } return true; };
        const tick = function (dt0) {
          const dt = dt0 * (G.fast ? 6 : 1); clock -= dt; ph += dt; ow -= dt; if (ow <= 0) { ox += od * dt * 95; if (ox > W + 60 || ox < -60) { od = -od; ow = rnd(3, 7); ox = clamp(ox, -58, W + 58); } }
          if (st === 'aim') { const f = 0.5 - 0.5 * Math.cos(ph * 1.7), hi = side ? 0.5 : 1.35; ang = 0.02 + f * hi; } if (st === 'pow') pow = 0.5 - 0.5 * Math.cos(ph * 2.1);
          if (st === 'fly') { t += dt * 2.4; if (t >= 1) { st = 'out'; const ok = Math.hypot(line[0] - goal[0], line[1] - goal[1]) < 30; say1(ok ? 'He has it. Reel it in!' : 'Not even close to his door. Reel it in.', ok ? 'good' : 'bad'); label(); } }
          const on = ow <= 0 && ox > 0 && ox < W; if ((st === 'out' || st === 'fly') && line && on) { const a = Math.min(start[0], line[0]), z = Math.max(start[0], line[0]); if (ox > a - 6 && ox < z + 6) return end('lost'); }
          c.fillStyle = '#6f7579'; c.fillRect(0, 0, W, H); c.fillStyle = '#5b6165'; for (let i = 0; i < 8; i++) c.fillRect(0, 34 + i * 27, W, 1); [[0, 24], [H - 24, 24]].forEach(function (q) { c.fillStyle = '#c9c5b8'; c.fillRect(0, q[0], W, q[1]); });
          for (let r = 0; r < 2; r++) for (let i = 0; i < cells; i++) { const y = r ? H - 24 : 0, me = r && i === you, g1 = i === want && r === (side ? 1 : 0); c.fillStyle = me ? '#f2c14e' : g1 ? '#8fb98a' : '#39515c'; c.fillRect(X(i) - 26, y, 52, 24); c.fillStyle = '#101316'; c.fillRect(X(i) - 26, r ? H - 26 : 22, 52, 4); c.fillStyle = me || g1 ? '#17150d' : '#d8d4c8'; c.font = '700 13px "Barlow Condensed",Arial'; c.textAlign = 'center'; c.fillText(me ? 'YOU' : g1 ? 'HIM' : '', X(i), y + 16); }
          if (on || ow < 1.4) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(ox, H / 2 + 6, 26, 15, 0, 0, 7); c.fill(); c.fillStyle = '#23282e'; c.beginPath(); c.ellipse(ox, H / 2, 19, 25, 0, 0, 7); c.fill(); c.fillStyle = '#14181b'; c.beginPath(); c.arc(ox + od * 3, H / 2, 11, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,190,.18)'; c.beginPath(); c.moveTo(ox, H / 2); c.lineTo(ox + od * 120, H / 2 - 46); c.lineTo(ox + od * 120, H / 2 + 46); c.fill(); }
          if (st === 'aim' || st === 'pow') { c.strokeStyle = '#f2c14e'; c.lineWidth = 3; c.setLineDash([7, 6]); const d = st === 'aim' ? 110 : 60 + pow * 430; c.beginPath(); c.moveTo(start[0], start[1]); c.lineTo(start[0] + Math.cos(ang) * d, start[1] - Math.sin(ang) * d); c.stroke(); c.setLineDash([]); }
          if (line) { const k = st === 'fly' ? t : 1, lx = start[0] + (line[0] - start[0]) * k, ly = start[1] + (line[1] - start[1]) * k; c.strokeStyle = '#f4f1e6'; c.lineWidth = 2; c.beginPath(); c.moveTo(start[0], start[1]); c.lineTo(lx, ly); c.stroke(); c.fillStyle = '#e9e2cf'; c.fillRect(lx - 7, ly - 5, 14, 10); }
          if (clock <= 0) end('miss');
        };
        say1('Wait for the officer to pass, then set your angle'); label(); G.updates.push(tick);
      });
    }
    async function ssi() {
      const who = 'Junebug', c = await (async function () { await say(who, x.pick([`Mop, bucket, eyes on the floor. What you need, Reed? Make it quick.`, `They're patting me down going out today. I'm just telling you.`])); return choose([{ id: 'sell', t: 'Send 5 soups to A-Block. He sells them, you get 9 tomorrow', if: S().inv.ramen >= 5 }, { id: 'tuna', t: 'Pay $5 for two tuna off A-Block', if: S().money >= 5 }, { id: 'word', t: 'Send word to a friend (mind)' }, { id: 'no', t: `"Nothing. Be safe."` }]); })(); if (c === 'no') return;
      await x.spend(async function () {
        if (c === 'word') { await narr(`By evening there's an answer, folded to the size of a stamp: "Still got your seat."`); adj('mind', 5); return; }
        if (c === 'sell') x.item('ramen', -5); else x.cash(-5); const risk = 0.2 + (S().stats.heat > 50 ? 0.12 : 0);
        if (Math.random() < risk) { await narr(`They stop Junebug at the gate and turn his bucket over. You hear it hit the floor from here.`); if (Math.random() < 0.45) { await narr(`He's twenty-two. He says your name before they finish asking.`); C.case('Trafficking through an SSI', 2); } else { await narr(`He says he found it. He'll want something for that.`); S().debt += 3; x.hud(); } return; }
        if (c === 'sell') { cust().ssi.push({ d: S().day + 1, n: 9 }); await narr(`He wrings the mop, and the soups are gone. You never saw where.`); } else { x.item('tuna', 2); await narr(`On his way back past your door the mop bumps the slot, and something slides in.`); }
      });
    }
    C.doorMenu = async function () {
      const seg = C.eff() === 'SEG', s = S();
      const c = await choose([
        { id: 'tray', t: 'Take your tray through the slot', if: !s.done.ate }, { id: 'fish', t: 'Fish a line down the run', if: s.ap > 0 }, { id: 'ssi', t: 'Call the SSI over (the porter who mops the run)', if: s.ap > 0 && !s.done.ssi }, { id: 'talk', t: 'Talk through the vent', if: s.ap > 0 },
        { id: 'fall', t: 'Get somebody to take the blame for you', if: A.blood.fallable() && !s.done.fall }, { id: 'kite', t: 'Slip a note to the lieutenant with your tray (snitch)', if: !s.done.told }, { id: 'cage', t: 'Go out to the rec cage (one hour)', if: seg && s.ap > 0 && !s.done.cage }, { id: 'cup', t: 'Throw a cup of filth on the next officer (a serious case)', if: s.ap > 0 }, { id: 'buck', t: 'Cover the window and refuse to cuff up (makes them suit up)', if: s.ap > 0 }, { id: 'no', t: 'Step back from the door' }]);
      if (c === 'fall') { s.done.fall = true; return A.blood.fallMenu(); } if (c === 'kite') return A.snitch.kite(); if (c === 'tray') return A.eat(); if (c === 'fish') return fish(); if (c === 'ssi') { s.done.ssi = true; return ssi(); }
      if (c === 'talk') return x.spend(async function () { A.bump('vent'); await narr(x.pick([`The man next door plays chess by voice. He's been winning since 2009, he says. You lose in eleven moves.`, `"What'd you eat today?" "Same as you." "Yeah, but tell me about it." So you do.`, `He reads you a letter from his mother through the vent. You've never seen his face.`])); A.gain('vent', 'mind', 4); });
      if (c === 'cage') { s.done.cage = true; return x.spend(async function () { await narr(`Cuffs, shackles, a chain-link box the size of a parking space, and a square of real sky. You walk it end to end four hundred times.`); adj('health', 3); adj('mind', 5); }); }
      if (c === 'cup') return x.spend(async function () {
        await narr(`You've had the cup ready since last night. Keys, boots, a flashlight on the wall. Your arm goes through the slot before you decide anything.`);
        if (Math.random() < 0.7) { await narr(`It hits him in the chest and the neck. For one second the entire run is silent. Then it's the loudest place on earth.`); adj('rep', 6); adj('trust', -8); } else { await narr(`He sees the arm and steps wide. Most of it ends up on your own door.`); adj('rep', -2); }
        await extraction(`"Suit up." You hear it from the far end of the run. Then the boots, a lot of them, in step.`);
      });
      if (c === 'buck') return x.spend(function () { return extraction(`You wet a towel and hang it over the window. The first officer knocks. The second one doesn't.`); });
    };

    // -------------------------------------------- the SSI porter's own job
    C.porter = async function () {
      const c = await choose([{ id: 'y', t: 'Clock in: mop B-Block ($4 to $9)' }, { id: 'n', t: 'Not today' }]); if (c !== 'y') return;
      await x.spend(async function () {
        const p0 = [p.x, p.z, p.rot]; await say('Officer Vance', `Arms out. Shoes off. You get searched going in and you get searched coming out.`); await x.fade(true); G.teleport(-38, -29, Math.PI); await x.fade(false);
        const h = await A.meter({ title: 'MOP THE RUN', tip: 'Long even strokes. Press in the yellow.', label: 'Mop', tries: 7, zone: 0.27, speed: 2.6, good: 'Clean.', bad: 'Missed a spot.' }), pay = 4 + Math.round(5 * h / 7); let bag = false;
        await narr(`A hand comes through the bars of W-4, holding something folded small. "Take that off the block for me. Five soups. Don't look at it."`);
        const k = await choose([{ id: 'n', t: 'Keep mopping' }, { id: 'y', t: 'Take it out in the mop head (5 soups, if they don\'t find it)' }]);
        if (k === 'y') { bag = true; const q = await A.meter({ title: 'THE SEARCH', tip: 'Keep your face still. Press in the yellow.', label: 'Breathe', tries: 3, zone: 0.2, speed: 3.3, good: 'She moves on.', bad: 'She looks at you a second too long.' }); if (q >= 2) { x.item('ramen', 5); await narr(`She runs her hands down your sides and never touches the mop. Five soups by supper.`); adj('rep', 2); } else { await narr(`"Wring that out for me." She watches you do it.`); await x.fade(true); G.teleport(p0[0], p0[1], p0[2]); await x.fade(false); S().done.shift = true; C.case('Moving contraband', 2); return; } } else { await say('W-4', `Scared money.`); adj('trust', 1); }
        await x.fade(true); G.teleport(p0[0], p0[1], p0[2]); await x.fade(false); S().done.shift = true; x.cash(pay); if (!bag) await say('Officer Vance', `Clean. Go on.`); x.objectives();
      });
    };

    // --------------------------------------------- places around the unit
    C.build = function (things, fixed, open) {
      const at = function (k, r, label, act) { things.push({ pos: function () { return C.home()[k]; }, r: r, label: label, act: act }); }, L = function (t, f) { return function () { return x.lock() || (f && !f()) ? null : t; }; };
      C.at = at;
      things.push({ pos: function () { return C.home().door; }, r: 1.5, label: L('Go to the cell door', C.locked), act: C.doorMenu });
      fixed(0, 37, 3.5, L('Work your row', function () { return C.eff() === 'G4' && !S().done.fields; }), C.hoe);
      things.push({ pos: function () { return { x: p.x, z: p.z }; }, r: 1, far: 0.01, label: function () { if (x.lock() || C.eff() !== 'G4' || !roll || roll.open || typeof where() !== 'number') return null; const g = cop('B-Block floor'); return hid <= 0 && Math.hypot(g.x - p.x, g.z - p.z) < 11 ? 'Get down behind the bunk' : null; }, act: async function () { hid = 7; x.caption('You flatten yourself between the bunk and the wall and stop breathing.', 3500); } });
      const g4 = function () { return C.eff() === 'G4'; };
      fixed(-33, -17, 2, L('Get a tray', function () { return g4() && !S().done.ate; }), A.eat); fixed(-38, -40, 2, L('Watch television', g4), A.tv); fixed(-43, -22.5, 1.5, L('Sit down at Bishop\'s table', g4), function () { return A.cardTable('Bishop'); });
      fixed(21.4, -15.4, 1.7, L('Watch television', function () { return C.eff() === 'G1'; }), A.tv); fixed(24, -13.9, 1.3, L('Sit down at Marcus\'s table', function () { return C.eff() === 'G1'; }), function () { return A.cardTable('Marcus'); });
      fixed(-38, -11, 2.2, function () { return x.lock() || !A.jobs.can() || C.eff() === 'G4' ? null : 'Work a shift: SSI porter on B-Block'; }, C.porter);
      const shower = function () { return x.lock() || S().done.shower ? null : 'Take a shower'; }, wash = async function () { S().done.shower = true; await narr(x.pick([`Lukewarm, brown for the first ten seconds, then just water. Four minutes. You use all of them.`, `Shower shoes, back to the wall, eyes on your own business.`])); adj('health', A.store.has(/Shower Shoes/) ? 3 : 1); adj('trust', 1); };
      [-9.18, -7.73, -6.28].forEach(function (a) { fixed(a, -41, 0.9, shower, wash); fixed(a - 38, -41, 0.9, shower, wash); });
      fixed(-61, 0.2, 1.6, L('Talk to the counselor', function () { return A.prey.canTalk(); }), function () { return A.prey.counsel(); });
      fixed(-53.9, 0.6, 1.8, L('See the nurse', function () { return !S().done.nurse; }), function () { return x.spend(async function () { S().done.nurse = true; await say('Nurse Ibarra', S().stats.health < 50 ? `Sit down before you fall down. Who did this? Never mind. Nobody ever knows.` : `Aspirin and water. That's the whole pharmacy.`); adj('health', S().stats.health < 50 ? 14 : 5); }); });
      fixed(-59, 6.7, 2.2, function () { const w = (S().day + 4) % 7; return x.lock() || S().done.visit || (w !== 1 && w !== 2) || !S().flags.family ? null : 'Sit down for your visit'; }, function () { return x.spend(async function () { S().done.visit = true; await narr(`Your sister is on the other side of the glass, holding the phone before you've sat down. She puts her hand flat on the window. You put yours on the other side.`); await narr(`An hour is nothing. You remember all of it.`); adj('mind', 14); S().flags.family++; }); });
      fixed(52, 8, 1.8, L('Sit in the barber\'s chair'), async function () { const c = await choose([{ id: 'cut', t: 'Haircut and a shave (2 soups)', if: S().inv.ramen >= 2 && !S().done.cut }, { id: 'look', t: 'Change how you look' }, { id: 'no', t: 'Just looking' }]); if (c === 'cut') { S().done.cut = true; x.item('ramen', -2); await narr(`Scissors on a chain, and a man who has cut hair here for sixteen years and never once asked what anybody did.`); adj('trust', 2); adj('mind', 2); } if (c === 'look') { x.closeDialog(); await x.remake(); } });
    };
    // which entries of "Things to do" you can actually reach
    C.plan = function (list) {
      const l = C.eff(), h = C.home(), own = [['Desk and lock box', h.desk.x, h.desk.z], ['Work out on the floor', h.floor.x, h.floor.z], ['Your bunk', h.bunk.x, h.bunk.z]];
      if (l === 'G4') return S().done.fields ? [['Eat a tray', -33, -17, !S().done.ate], ['Bishop\'s table: dominoes, spades, chess, cards', -43, -22.5], ['Watch television', -38, -40], ['Call home ($3)', -30.9, -13.4], ['Shower', -45.73, -41], ['Slip into Lefty\'s cell for a tattoo (when the doors roll)', -53.6, -39], ['Slip into Rook\'s cell for chess (when the doors roll)', -22.4, -33]].concat(own) : [['Work your row', 0, 37]];
      if (C.locked()) return [['The cell door: eat, talk, fish, act up', h.door.x, h.door.z]].concat(own);
      const more = [['Marcus\'s table: dominoes, spades, chess, cards', 24, -13.9, l === 'G1'], ['Take a shower', -7.73, -41, l !== 'G1' && !S().done.shower], ['See the nurse', -53.9, 0.6, !S().done.nurse], ['Talk to the counselor', -61, 0.2, A.prey.canTalk()], ['Visit with your sister', -59, 6.7, !S().done.visit && [1, 2].indexOf((S().day + 4) % 7) >= 0 && !!S().flags.family], ['Barber', 52, 8], ['Upstairs: dominoes with Slim and Deuce (E-22)', 13.9, -33.9, l !== 'G1', 3.45], ['Upstairs: a hot plate from Gus (W-33)', -15.4, -26.6, l !== 'G1', 6.65], ['Upstairs: Mateo draws portraits (E-33)', 15.6, -26.6, l !== 'G1', 6.65], ['Work: SSI porter on B-Block (pays cash)', -38, -11, A.jobs.can()]];
      return A.crews.places().concat(list).filter(function (q) { return q[0] !== 'Your bunk' && q[0] !== 'Desk and lock box'; }).concat(more, own);
    };
    C.debug = { count: function () { return count; }, setCount: function (t) { count = { t: t, said: false }; }, roll: function () { return roll; }, where: where };
    return C;
  };
})();

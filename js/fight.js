/* LIFE SENTENCE — fights. Two men inside a circle of inmates, camera locked over Stefan's shoulder.
   It ends when somebody is out cold or when the officers break it up. There is no backing out. */
(function () {
  'use strict';
  const G = window.G, $ = function (id) { return document.getElementById(id); };
  const rnd = function (a, b) { return a + Math.random() * (b - a); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  // reach (m), damage, stamina, wind-up and recovery (s), how much of it gets through a block; left = lead hand
  const MOVE = {
    jab: { reach: 1.47, dmg: 5, st: 7, wind: 0.07, rec: 0.2, thru: 0.1, left: 1, tell: 0.36 },
    cross: { reach: 1.51, dmg: 10, st: 14, wind: 0.15, rec: 0.32, thru: 0.18, left: 0, tell: 0.5 },
    hook: { reach: 1.25, dmg: 15, st: 21, wind: 0.24, rec: 0.44, thru: 0.4, left: 1, tell: 0.62 },
    body: { reach: 1.23, dmg: 8, st: 15, wind: 0.19, rec: 0.36, thru: 0.55, left: 0, tell: 0.54, drain: 20 },
  };
  // pow: 10 = Stefan's own damage. guard/dodge: chance to answer a punch. like: how often he throws each one.
  const STYLE = {
    tiny: { hp: 96, pow: 11, spd: 1.08, aggr: 0.85, guard: 0.1, dodge: 0.04, combo: 0.4, pref: 1.22, like: [1, 2, 4, 1], tip: 'He swings wild. Make him miss, then make him pay.' },
    cutter: { hp: 165, pow: 20, spd: 0.84, aggr: 0.62, guard: 0.38, dodge: 0, combo: 0.15, pref: 1.27, like: [1, 3, 3, 1], tip: 'Slow and heavy. Do not stand in front of him.' },
    rowA: { hp: 132, pow: 15, spd: 1.04, aggr: 0.65, guard: 0.32, dodge: 0.1, combo: 0.35, pref: 1.32, like: [3, 3, 2, 2], tip: 'He has done this before. Watch the body shots.' },
    rowB: { hp: 124, pow: 14, spd: 1.1, aggr: 0.7, guard: 0.25, dodge: 0.12, combo: 0.45, pref: 1.29, like: [4, 3, 1, 2], tip: 'He throws in bunches. Block, then answer.' },
    duke: { hp: 82, pow: 9.5, spd: 1.3, aggr: 0.5, guard: 0.15, dodge: 0.34, combo: 0.2, pref: 1.77, like: [5, 2, 1, 1], tip: 'Quick, and always backing up. Pin him on the circle.' },
    dee: { hp: 96, pow: 11.5, spd: 1.15, aggr: 0.5, guard: 0.45, dodge: 0.12, combo: 0.25, pref: 1.37, like: [3, 2, 2, 1], tip: 'He waits for your mistake. Go to the body.' },
  };
  const PLAIN = { hp: 96, pow: 11.5, spd: 1.02, aggr: 0.62, guard: 0.22, dodge: 0.08, combo: 0.25, pref: 1.32, like: [3, 2, 1, 1], tip: 'Hands up. Watch his shoulders.' };
  MOVE.stick = { reach: 1.3, dmg: 46, st: 22, wind: 0.26, rec: 0.7, thru: 0.45, left: 0, tell: 0.6 }; // the shank
  const RING = 3.02, NAMES = ['jab', 'cross', 'hook', 'body'];

  // ---------------------------------------------------------------- noise
  let ac = null, bus = null, crowd = null;
  const quiet = function () { return $('mute').textContent === 'Sound off' || G.fast; };
  function sound() {
    if (ac) return ac; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try { ac = new C(); bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination); } catch (e) { ac = null; } return ac;
  }
  function crowdOn() {
    if (quiet() || !sound()) return; if (ac.resume) ac.resume().catch(function () { /* stays silent */ });
    const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { q = q * 0.96 + (Math.random() * 2 - 1) * 0.3; d[i] = q; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.8; f2.type = 'peaking'; f2.frequency.value = 900; f2.gain.value = 9; g.gain.value = 0.2;
    s.connect(f); f.connect(f2); f2.connect(g); g.connect(bus); s.start(); crowd = { s: s, g: g, f: f };
  }
  function crowdOff() { if (crowd) { try { crowd.s.stop(); } catch (e) { /* stopped */ } crowd = null; } }
  function whistle() {
    if (quiet() || !sound()) return; const t = ac.currentTime;
    [0, 0.45].forEach(function (o) { const a = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); a.frequency.value = 2700; l.frequency.value = 34; lg.gain.value = 190; l.connect(lg); lg.connect(a.frequency); g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(0.16, t + o + 0.03); g.gain.linearRampToValueAtTime(0, t + o + 0.36); a.connect(g); g.connect(bus); a.start(t + o); l.start(t + o); a.stop(t + o + 0.4); l.stop(t + o + 0.4); });
  }

  G.Fight = function (x, A, skill) {
    const S = x.S, adj = x.adj, narr = x.narr;
    A.foe = function (id) { return Object.assign({ c: G.npcs[id], name: G.npcs[id].name, id: id }, PLAIN, STYLE[id]); };
    A.foeWalker = function (c) {
      const k = c.tough, v = Math.floor(k * 97) % 3, o = Object.assign({ c: c, name: c.name }, PLAIN, { hp: 78 + k * 44, pow: 9 + k * 6, spd: 0.92 + (1 - k) * 0.2, aggr: 0.45 + k * 0.3 });
      return Object.assign(o, [{}, { like: [1, 2, 3, 1], guard: 0.12, tip: 'All shoulders. He wants one big one.' }, { dodge: 0.2, pref: 1.57, like: [4, 2, 1, 2], tip: 'He likes to keep you at the end of his arm.' }][v]);
    };
    const SPOT = { blk: [0, -29], bb: [-38, -29], dorm: [32, -15.6], seg: [52.3, -15.2], lib: [-37.2, 1.6], chow: [38, -1.2], inf: [-59, -3.4], lau: [56, 3.4], hall: [0, -29], out: [0, 10] };
    function arena() { const p = G.player, r = G.roomAt(p.x, p.z); return r === 'out' && p.z > 31 ? [0, 33.6] : SPOT[r]; }

    // helmet and visor for the extraction team
    function riot(c, on) {
      if (!c.bones) return; if (on && !c.helmet) { const T = window.THREE, j = c.d.j[4], g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0x14181b, roughness: 0.35 }), v = new T.MeshStandardMaterial({ color: 0x9fb6c0, transparent: true, opacity: 0.35, roughness: 0.05 }); const w = (c.d.top[0] - c.d.bot[0]) / 2 + 0.035, cy = (c.d.top[1] + c.d.eye[1]) / 2, cz = (c.d.top[2] + c.d.bot[2]) / 2 - 0.005;
        const h = new T.Mesh(new T.SphereGeometry(1, 28, 16, 0, 6.3, 0, 1.75), m); h.scale.set(w, 0.155, (c.d.top[2] - c.d.bot[2]) / 2 + 0.03); h.position.set(-j[0], cy - j[1] + 0.02, cz - j[2]); const f = new T.Mesh(new T.CylinderGeometry(w * 0.98, w * 0.9, 0.17, 24, 1, true, -1.15, 2.3), v); f.position.set(-j[0], c.d.eye[1] - 0.03 - j[1], cz - j[2] + 0.02); g.add(h, f); c.bones[4].add(g); c.helmet = g; }
      if (c.helmet) c.helmet.visible = on;
    }

    // everyone close enough makes the circle
    function gather(foe, ar, team, R) {
      const men = team ? G.walkers.filter(function (w) { return w.guard && w !== foe; }).slice(0, 6) : G.walkers.filter(function (w) { return !w.guard && w !== foe && !w.frozen; }).concat(['f1', 'f2', 'dom2', 'dee', 'duke', 'tiny'].map(function (k) { return G.npcs[k]; }).filter(function (n) { return n !== foe && n.g.visible; })).sort(function (a, b) { return Math.hypot(a.x - ar[0], a.z - ar[1]) - Math.hypot(b.x - ar[0], b.z - ar[1]); }).slice(0, 15);
      return men.map(function (c, i) {
        const o = { c: c, x: c.x, z: c.z, rot: c.rot, pose: c.pose, vis: c.g.visible, frozen: c.frozen, walkTo: c.walkTo, y: c.y, on: c.on }, a = i / men.length * Math.PI * 2 + rnd(-0.05, 0.05), r = R + rnd(0, 0.22); c.y = 0; if (c.on != null) c.on = true; if (team) riot(c, true);
        c.walkTo = null; c.frozen = true; c.pose = 'stand'; c.g.visible = true; c.x = o.rx = ar[0] + Math.sin(a) * r; c.z = o.rz = ar[1] + Math.cos(a) * r; c.rot = Math.atan2(ar[0] - c.x, ar[1] - c.z); c.crowd = rnd(0.3, 1); return o;
      });
    }
    const scatter = function (ring) { ring.forEach(function (o) { const c = o.c; c.crowd = c.shove = 0; c.flail = 0; c.x = o.x; c.z = o.z; c.rot = o.rot; c.pose = o.pose; c.g.visible = o.vis; c.frozen = o.frozen; c.walkTo = o.walkTo; c.y = o.y; if (o.on != null) c.on = o.on; riot(c, false); if ('tx' in c) { c.tx = c.x; c.tz = c.z; c.wait = rnd(0, 2); } }); };

    // Resolves 'win', 'lose' or 'broken'.
    A.fight = async function (o, opt) {
      opt = opt || {}; x.closeDialog(); $('game').hidden = $('prompt').hidden = true; G.gameKey = null;
      const p = G.player, c = o.c, ar = arena(), sk = S().skill, cam = G.cam, keepDist = cam.dist, fade = $('fade');
      const back = { px: p.x, pz: p.z, py: p.y, x: c.x, z: c.z, rot: c.rot, pose: c.pose, vis: c.g.visible, frozen: c.frozen, y: c.y, on: c.on }, team = !!opt.team, INNER = team ? 1.45 : 2.2; c.y = 0; if (c.on != null) c.on = true; if (team) riot(c, true);
      fade.classList.add('on'); await x.sleep(520);
      const ring = gather(c, ar, team, team ? 2.3 : RING), cops = (team ? [] : G.walkers.filter(function (w) { return w.guard && w !== c; }).slice(0, 2)).map(function (w) { return { c: w, x: w.x, z: w.z, rot: w.rot, vis: w.g.visible, frozen: w.frozen }; });
      cops.forEach(function (g) { g.c.frozen = true; g.c.g.visible = false; });
      p.y = 0; c.walkTo = null; c.frozen = true; c.pose = p.c.pose = 'stand'; c.g.visible = true;
      const a0 = rnd(0, 6.28); p.x = ar[0] - Math.sin(a0) * 1.1; p.z = ar[1] - Math.cos(a0) * 1.1; c.x = ar[0] + Math.sin(a0) * 1.1; c.z = ar[1] + Math.cos(a0) * 1.1; p.rot = a0; c.rot = a0 + Math.PI;
      const pf = function () { return { p: 0, w: 0, h: 0, d: 0, b: 0, s: 0, side: 0, mv: 'jab', fw: 0, lt: 0, tired: 0 }; }, mf = p.c.fight = pf(), hf = c.fight = pf();
      const maxMe = 45 + S().stats.health * 0.55 + sk.str * 0.4;
      const me = { a: p, f: mf, hp: maxMe * (opt.start || 1), max: maxMe, stam: 100, st: 'idle', t: 0, mv: null, kx: 0, kz: 0, inv: 0, cd: 0, pow: 10 * (1 + sk.str / 130), spd: 1 };
      const him = { a: c, f: hf, hp: o.hp, max: o.hp, stam: 100, st: 'idle', t: 0, mv: null, kx: 0, kz: 0, inv: 0, cd: 0, pow: o.pow, spd: o.spd, think: 1.5, side: 1, sideT: 1, blockT: 0, wise: 0, answer: false };
      let clock = team ? 999 : rnd(46, 66), warned = false, over = null, blocking = false, blockAt = -9, time = 0, ready = 1.5, stop = 0, shake = 0, taken = 0, camA = a0, said = 0, dodgeCd = 0, queued = null, stuck = false; const blade = A.blood.armed() && !opt.crewIn; $('f-shank').hidden = !blade;
      const held = {}, stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, canvas = $('scene');
      const msg = function (s, cls) { const m = $('f-msg'); m.textContent = s; m.className = cls || ''; said = time; };
      $('f-name').textContent = o.name; $('f-you').textContent = S().me.last; $('f-clock').textContent = ''; $('f-top').classList.remove('hot'); msg(team ? 'The door rolls.' : 'The circle closes.');
      const show = function () { [['f-me', me], ['f-him', him]].forEach(function (q) { $(q[0]).style.width = clamp(q[1].hp / q[1].max * 100, 0, 100) + '%'; $(q[0] + '-n').textContent = Math.max(0, Math.ceil(q[1].hp)); }); $('f-stam').style.width = me.stam + '%'; $('f-hstam').style.width = him.stam + '%'; };
      show(); $('fightui').hidden = false;

      const dist = function () { return Math.hypot(c.x - p.x, c.z - p.z); }, toward = function (u, v) { const dx = v.a.x - u.a.x, dz = v.a.z - u.a.z, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d]; };
      function start(u, name) { const m = MOVE[name]; u.st = 'wind'; u.mv = name; u.f.mv = name === 'stick' ? 'body' : name; u.f.side = m.left; u.t = u.wind = u === me ? m.wind : m.tell / u.spd * rnd(0.9, 1.15); u.stam = Math.max(0, u.stam - m.st * (u === me ? 1 : 0.85)); }
      const punch = function (name) {
        if (over || ready > 0) return; const m = MOVE[name];
        if (me.st !== 'idle' || blocking) { if (!blocking && me.st === 'rec' && me.t < 0.16) queued = name; return; }
        if (me.stam < m.st) { msg('You are gassed. Breathe.', 'bad'); return; }
        start(me, name); if (name === 'stick') { stuck = true; msg('The shank is out.', 'warn'); }
        him.wise = Math.min(3, him.wise + 1); // throw nothing but punches and he starts reading them
        if (him.st === 'idle') { const gd = o.guard + 0.17 * Math.max(0, him.wise - 1), r = Math.random() * (him.stam < 25 ? 1.6 : 1); if (r < gd) { him.blockT = rnd(0.3, 0.55); him.answer = Math.random() < 0.65; } else if (r < gd + o.dodge && him.stam > 15) { him.st = 'dodge'; him.t = 0.34; him.inv = 0.3; him.stam -= 10; him.dir = Math.random() < 0.5 ? 1 : -1; } }
      };
      const dodge = function () { if (over || ready > 0 || dodgeCd > 0 || me.st === 'rec' || me.stam < 10) return; me.st = 'dodge'; me.t = 0.36; me.inv = 0.32; me.stam -= 12; dodgeCd = 0.62; const s = axis()[0]; me.dir = Math.abs(s) > 0.25 ? Math.sign(s) : axis()[1] < -0.3 ? 0 : Math.random() < 0.5 ? 1 : -1; };
      const guard = function (on) { if (on && !blocking) blockAt = time; blocking = on; };
      const axis = function () { let ax = stick.x, ay = -stick.y; if (held.KeyD || held.ArrowRight) ax += 1; if (held.KeyA || held.ArrowLeft) ax -= 1; if (held.KeyW || held.ArrowUp) ay += 1; if (held.KeyS || held.ArrowDown) ay -= 1; const m = Math.hypot(ax, ay); return m > 1 ? [ax / m, ay / m] : [ax, ay]; };

      // a punch arrives
      function land(u, v) {
        const m = MOVE[u.mv], d = dist(), foe = v === him;
        u.st = 'rec'; u.t = m.rec / u.spd * (u === him ? 1.25 : 1); u.f.p = 1; u.f.w = 0;
        if (d > m.reach + 0.06) { u.t += 0.12; if (foe) msg('Out of range'); else if (time - said > 0.8) msg('He misses', 'good'); return; }
        if (v.inv > 0) { u.t += 0.38; u.open = 1; if (foe) msg('He slips it'); else msg('Slipped it. Hit him!', 'good'); return; }
        const fresh = 0.5 + 0.5 * u.stam / 100, counter = v.st === 'rec' || v.st === 'wind' || v.open; let dmg = m.dmg * u.pow / 10 * fresh * rnd(0.88, 1.12);
        const guarding = foe ? him.blockT > 0 && him.st === 'idle' : blocking && me.st === 'idle' && me.stam > 4;
        if (guarding) {
          dmg *= m.thru; v.stam = Math.max(0, v.stam - m.dmg * 0.9 - (m.drain || 0) * 0.5); G.sfx.hit(false); v.f.h = 0.3;
          if (!foe && time - blockAt < 0.26) { u.t += 0.5; u.open = 1; msg('Perfect block. Now!', 'good'); stop = 0.05; } else msg(foe ? (u.mv === 'body' ? 'Under his elbows' : 'He covers up') : 'Blocked', foe ? '' : 'good');
        } else {
          if (counter) dmg *= v.open ? 1.6 : 1.25; if (m.drain) v.stam = Math.max(0, v.stam - m.drain); v.f.h = 1; const heavy = m.dmg * u.pow / 10 > 8.5; G.sfx.hit(heavy); stop = heavy ? 0.075 : 0.04; shake = Math.max(shake, (foe ? 0.035 : 0.075) * (heavy ? 1.6 : 1));
          const t = toward(u, v), k = heavy ? 1.7 : 0.8; v.kx += t[0] * k; v.kz += t[1] * k; if (heavy && v.st === 'wind' && (u.mv === 'hook' || !foe && u.mv === 'cross')) { v.st = 'rec'; v.t = 0.32; v.f.w = 0; }
          if (foe) msg(counter ? pick(['Caught him coming in', 'Clean counter']) : pick(['Clean', 'That landed', 'He felt that']), 'good'); else { msg(pick(['He caught you', 'That one hurt', 'Hands up!']), 'bad'); taken += dmg; $('f-hurt').classList.remove('on'); void $('f-hurt').offsetWidth; $('f-hurt').classList.add('on'); }
          ring.forEach(function (q) { if (Math.random() < 0.5) q.c.crowd = 1.6; }); if (crowd) crowd.g.gain.setTargetAtTime(heavy ? 0.62 : 0.4, ac.currentTime, 0.04);
        }
        v.hp -= dmg;
      }
      function bounds(u) { // pushed back in by whoever he backed into
        const dx = u.a.x - ar[0], dz = u.a.z - ar[1], r = Math.hypot(dx, dz); if (r <= INNER) return;
        u.a.x = ar[0] + dx / r * INNER; u.a.z = ar[1] + dz / r * INNER; if (u.shoved > 0) return;
        u.kx = -dx / r * 3.4; u.kz = -dz / r * 3.4; u.shoved = 0.8; u.stam = Math.max(0, u.stam - 5); G.sfx.step(); if (u.st === 'wind') { u.st = 'rec'; u.t = 0.25; u.f.w = 0; }
        let best = null, bd = 9; ring.forEach(function (q) { const e = Math.hypot(q.c.x - u.a.x, q.c.z - u.a.z); if (e < bd) { bd = e; best = q; } }); if (best) best.c.shove = 1;
        msg(u === me ? 'They shove you back in' : 'They shove him back at you', u === me ? 'bad' : 'good');
      }
      function step(dt) {
        time += dt;
        if (ready > 0) { ready -= dt; if (ready <= 0) msg(o.tip); } else clock -= dt;
        const t = toward(me, him), d = dist(), ax = axis(); dodgeCd -= dt;
        // Stefan
        let sp = me.st === 'wind' || me.st === 'rec' ? 0.7 : blocking ? 1.1 : 2.05; sp *= 0.7 + 0.3 * me.stam / 100; if (ready > 0) sp = 0;
        const fwd = ax[1] * sp * (ax[1] < 0 ? 0.85 : 1), lat = ax[0] * sp; // right-hand side of the way he faces is (-t.z, t.x)
        let mx = t[0] * fwd - t[1] * lat, mz = t[1] * fwd + t[0] * lat;
        if (me.st === 'dodge') { const q = 2.6 * (me.t / 0.36); if (me.dir) { mx = -t[1] * me.dir * q; mz = t[0] * me.dir * q; } else { mx = -t[0] * q; mz = -t[1] * q; } }
        if (me.st === 'wind' && d > MOVE[me.mv].reach - 0.05 && d < MOVE[me.mv].reach + 0.5) { mx += t[0] * 2.6; mz += t[1] * 2.6; }
        p.x += (mx + me.kx) * dt; p.z += (mz + me.kz) * dt; mf.fw = fwd; mf.lt = lat;
        // the other man
        let hx = 0, hz = 0, hv = 0, hl = 0; him.sideT -= dt; if (him.sideT <= 0) { him.sideT = rnd(0.7, 2); him.side = pick([-1, 1, 1, 0]); }
        if (ready <= 0) {
          if (him.st === 'idle') {
            const tired = him.stam < 24, pref = tired ? 2.1 : o.pref; hv = clamp((d - pref) * 3, -1, 1) * 1.35 * o.spd; hl = him.side * 0.55 * o.spd; if (him.blockT > 0) { hv *= 0.4; hl *= 0.4; }
            him.think -= dt;
            if (him.think <= 0 && him.blockT <= 0) {
              if (d < 1.9 && !tired && Math.random() < o.aggr) { let q = Math.random() * o.like.reduce(function (s, v) { return s + v; }, 0), i = 0; while (i < 3 && (q -= o.like[i]) > 0) i++; start(him, NAMES[i]); msg({ jab: 'Jab!', cross: 'Straight right!', hook: 'Hook!', body: 'Going low!' }[NAMES[i]], 'warn'); }
              else { him.think = rnd(0.15, 0.5) / o.spd; if (Math.random() < o.guard * 0.5) him.blockT = rnd(0.3, 0.8); }
            }
          } else if (him.st === 'wind') { const r = MOVE[him.mv].reach - 0.12; hv = d > r ? 1.75 * o.spd : 0; } else if (him.st === 'dodge') { hv = him.dir ? -0.6 : -1.8; hl = him.dir * 1.9; }
          hx = -t[0] * hv + t[1] * hl; hz = -t[1] * hv - t[0] * hl;
        }
        him.wise = Math.max(0, him.wise - dt * 1.1); him.blockT -= dt; if (him.answer && him.blockT <= 0) { him.answer = false; if (him.st === 'idle' && him.stam > 18 && d < 1.75 && ready <= 0) { start(him, pick(['cross', 'hook', 'body'])); him.t *= 0.8; him.wind = him.t; msg('He answers!', 'warn'); } }
        c.x += (hx + him.kx) * dt; c.z += (hz + him.kz) * dt; hf.fw = hv; hf.lt = hl;
        // both
        [me, him].forEach(function (u) {
          const k = Math.exp(-dt * 6); u.kx *= k; u.kz *= k; u.inv -= dt; u.shoved = (u.shoved || 0) - dt; const f = u.f, on = u === me ? blocking && u.st === 'idle' : u.blockT > 0 && u.st === 'idle';
          u.stam = clamp(u.stam + dt * (on ? 5 : u.st === 'idle' ? (u === me ? 15 + sk.wind * 0.12 : 14) : 4), 0, 100);
          f.b += ((on ? 1 : 0) - f.b) * Math.min(1, dt * 14); f.p = Math.max(0, f.p - dt * 4.2); f.h = Math.max(0, f.h - dt * 3.6); f.tired = 1 - u.stam / 100; const sl = u.st === 'dodge' ? (u.dir || 0) * Math.sin(Math.PI * clamp(u.t / 0.36, 0, 1)) : 0; f.s += (sl - f.s) * Math.min(1, dt * 20);
          if (u.st !== 'idle') { u.t -= dt; if (u.st === 'wind') { f.w = 1 - Math.max(0, u.t) / u.wind; if (u.t <= 0) land(u, u === me ? him : me); } else if (u.t <= 0) { u.st = 'idle'; u.open = 0; if (u === him) { him.think = him.stam > 30 && Math.random() < o.combo ? 0.05 : rnd(0.35, 0.95) * (1.45 - o.aggr) / o.spd; } else if (queued) { const q = queued; queued = null; punch(q); } } }
        });
        const e = dist(); if (e < 0.94) { const q = (0.94 - e) / 2, n = toward(me, him); p.x -= n[0] * q; p.z -= n[1] * q; c.x += n[0] * q; c.z += n[1] * q; }
        bounds(me); bounds(him); const n = toward(me, him); p.rot = Math.atan2(n[0], n[1]); c.rot = p.rot + Math.PI;
        // officers
        if (!warned && clock < 9) { warned = true; whistle(); msg('WHISTLE! Guards are coming.', 'warn'); $('f-top').classList.add('hot'); cops.forEach(function (g, i) { const a = p.rot + (i ? 2.2 : -2.2); g.c.g.visible = true; g.c.x = ar[0] + Math.sin(a) * 7.5; g.c.z = ar[1] + Math.cos(a) * 7.5; g.a = a; }); }
        if (warned) { $('f-clock').textContent = 'GUARDS ' + Math.max(0, Math.ceil(clock)); cops.forEach(function (g) { const r = clamp(0.9 + clock * 0.75, 0.9, 7.5); g.c.x = ar[0] + Math.sin(g.a) * r; g.c.z = ar[1] + Math.cos(g.a) * r; g.c.rot = g.a + Math.PI; }); ring.forEach(function (q) { let s = 0; cops.forEach(function (g) { const e2 = Math.hypot(g.c.x - q.rx, g.c.z - q.rz); if (e2 < 1.3) s = 1; }); q.c.x += (q.rx + (s ? (q.rz - ar[1]) * 0.3 : 0) - q.c.x) * Math.min(1, dt * 6); q.c.z += (q.rz - (s ? (q.rx - ar[0]) * 0.3 : 0) - q.c.z) * Math.min(1, dt * 6); }); }
        if (!over) { if (him.hp <= 0) over = 'win'; else if (me.hp <= 0) over = 'lose'; else if (clock <= 0) over = 'broken'; }
      }
      // the camera sits behind his right shoulder and never leaves
      const V = window.THREE.Vector3, eye = new V(), at = new V(); let down = 0;
      function view(dt) {
        let da = Math.atan2(Math.sin(p.rot - camA), Math.cos(p.rot - camA)); camA += da * Math.min(1, dt * 7);
        const s = Math.sin(camA), k = Math.cos(camA), por = G.portrait, b = por ? 2.7 : 2.1, r = por ? 0.95 : 1.25; shake = Math.max(0, shake - dt * 0.32); const j = function () { return (Math.random() - 0.5) * shake * 2; };
        eye.set(p.x - s * b - k * r + j(), (por ? 2.3 : 2.1) - down * 0.35 + j(), p.z - k * b + s * r + j()); at.set(p.x + s * 1.2 - k * r * 0.12, (por ? 1.02 : 1.2) - down * 0.35, p.z + k * 1.2 + s * r * 0.12); G.camera.position.copy(eye); G.camera.lookAt(at); G.camera.updateMatrixWorld(); cam.yaw = camA + Math.PI;
        if (team) { const q = G.ROOMS[G.roomAt(ar[0], ar[1])]; eye.x = clamp(eye.x, q[0] + 0.7, (ar[0] > 50 ? 56.8 : q[1] - 0.7)); eye.z = clamp(eye.z, ar[0] > 50 ? -17.6 : q[2] + 0.7, q[3] - 0.9); G.camera.position.copy(eye); G.camera.lookAt(at); G.camera.updateMatrixWorld(); }
        const ex = p.x - eye.x, ez = p.z - eye.z, l2 = ex * ex + ez * ez, gone = function (m) { const q = clamp(((m.x - eye.x) * ex + (m.z - eye.z) * ez) / l2, -0.6, 1); return Math.hypot(m.x - eye.x - ex * q, m.z - eye.z - ez * q) < 0.72; };
        ring.forEach(function (q) { const m = q.c; m.g.visible = !gone(m); if (m.tag) m.tag.visible = false; m.crowd = team ? 0 : Math.max(0.35, m.crowd - dt * 0.7); m.shove = Math.max(0, (m.shove || 0) - dt * 2.2); });
        if (warned) cops.forEach(function (g) { g.c.g.visible = !gone(g.c); if (g.c.tag) g.c.tag.visible = false; }); if (c.tag) c.tag.visible = false; p.c.g.visible = true;
        if (bus) bus.gain.value = quiet() ? 0 : 0.5; if (crowd) crowd.g.gain.setTargetAtTime(0.2, ac.currentTime, 0.9);
      }
      // controls
      const wire = function (id, on, off) { const b = $(id); b.onpointerdown = function (e) { if (e.preventDefault) e.preventDefault(); b.classList.add('down'); on(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = function () { b.classList.remove('down'); if (off) off(); }; b.onclick = function (e) { if (e.detail === 0) { on(); if (off) setTimeout(off, 500); } }; };
      const g1 = function () { guard(true); }, g0 = function () { guard(false); };
      NAMES.forEach(function (n) { wire('f-' + n, function () { punch(n); }); }); wire('f-shank', function () { if (blade) punch('stick'); }); wire('f-block', g1, g0); wire('f-dodge', dodge);
      const KEY = { KeyJ: 'jab', Digit1: 'jab', KeyK: 'cross', Digit2: 'cross', KeyU: 'hook', Digit3: 'hook', KeyI: 'body', Digit4: 'body' };
      G.gameKey = function (e) { held[e.code] = true; if (KEY[e.code]) punch(KEY[e.code]); if (e.code === 'KeyO' && blade) punch('stick'); if (e.code === 'KeyL' || e.code === 'Digit5') guard(true); if (e.code === 'Space' || e.code === 'Digit6') { e.preventDefault(); dodge(); } return true; };
      G.gameKeyUp = function (e) { held[e.code] = false; if (e.code === 'KeyL' || e.code === 'Digit5') guard(false); };
      const clear = function () { for (const k in held) held[k] = false; stick.id = null; stick.x = stick.y = 0; guard(false); };
      const sd = function (e) { if (e.pointerType !== 'touch' || stick.id !== null || e.clientX > window.innerWidth * 0.45) return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; };
      const sm = function (e) { if (e.pointerId !== stick.id) return; stick.x = clamp((e.clientX - stick.ox) / 50, -1, 1); stick.y = clamp((e.clientY - stick.oy) / 50, -1, 1); }, su = function (e) { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } };
      canvas.addEventListener('pointerdown', sd); canvas.addEventListener('pointermove', sm); canvas.addEventListener('pointerup', su); canvas.addEventListener('pointercancel', su); window.addEventListener('blur', clear);
      A.bout = { me: me, him: him, ring: ring, center: ar, dist: dist, held: held, punch: punch, dodge: dodge, guard: guard, inner: INNER, end: function (s) { clock = s; }, time: function () { return time; }, warned: function () { return warned; } };

      if (!team) crowdOn(); fade.classList.remove('on');
      const res = await new Promise(function (done) {
        const tick = function (dt0) {
          let dt = dt0 * (G.fast ? 6 : 1); if (stop > 0 && !G.fast) { stop -= dt0; dt *= 0.12; }
          for (let left = dt; left > 1e-5 && !over; left -= 0.02) step(Math.min(0.02, left));
          view(dt0); show();
          if (over) { G.updates.splice(G.updates.indexOf(tick), 1); done(over); }
        };
        G.updates.push(tick);
      });
      G.gameKey = G.gameKeyUp = null; clear(); $('fightui').hidden = true;
      canvas.removeEventListener('pointerdown', sd); canvas.removeEventListener('pointermove', sm); canvas.removeEventListener('pointerup', su); canvas.removeEventListener('pointercancel', su); window.removeEventListener('blur', clear);
      mf.w = mf.b = hf.w = hf.b = mf.fw = hf.fw = mf.lt = hf.lt = 0; if (res === 'win') hf.d = 1; if (res === 'lose') mf.d = 1; if (res === 'broken') whistle();
      const after = function (dt) { down = Math.min(1, down + dt * 1.6) * (res === 'lose' ? 1 : 0); [mf, hf].forEach(function (f) { f.p = Math.max(0, f.p - dt * 4); f.h = Math.max(0, f.h - dt * 3); }); view(dt); }; G.updates.push(after);
      await x.sleep(1500);
      const hurt = Math.round(clamp(taken / maxMe, 0, 1) * 12), fl = S().flags; fl.fights = fl.fights || { w: 0, l: 0 }; A.lastHp = clamp(me.hp / maxMe, 0, 1);
      if (team) { if (res === 'win') adj('health', -Math.max(1, hurt)); }
      else if (res === 'win') { fl.fights.w++; await narr(pick([`He goes down and stays there. Out cold. The circle comes apart in every direction, fast.`, `It's over before your hands start hurting. Then they start hurting.`, `He's breathing. He's just not here. Nobody cheers. They were never there, and neither were you.`])); if (hurt) adj('health', -hurt); adj('rep', 6); adj('heat', 5); skill('str', 0.5); }
      if (res === 'lose' && !team) { fl.fights.l++; await narr(pick([`The floor comes up. Somebody says your name, then somebody says "leave him."`, `You taste metal. By the time you can see straight, the circle is gone.`])); adj('health', -Math.max(8, hurt)); adj('rep', opt.why === 'table' ? 1 : -2); adj('heat', 4); }
      if (res === 'broken') { await narr(`"ON THE GROUND!" Boots, a radio, a knee in your back. The officers came through the circle before either of you finished it. That's a disciplinary case for both of you.`); if (hurt) adj('health', -hurt); adj('heat', 11); adj('rep', 2); if (S().stats.heat > 40) x.cash(-Math.min(S().money, 10)); if (x.cur().free) A.custody.case('Fighting', 1); }
      S().done.fought = true; if (!team) { A.ledger.onFight(c); A.crews.onFight(c, opt); A.tier.onFight(c, res); A.eyes.onFight(c, res); }
      if (stuck) await A.blood.fight(c, res === 'win');
      x.closeDialog(); fade.classList.add('on'); await x.sleep(420);
      G.updates.splice(G.updates.indexOf(after), 1); crowdOff(); A.bout = null; p.c.fight = c.fight = null; cam.dist = keepDist; cam.pitch = 0.2;
      c.x = back.x; c.z = back.z; c.rot = back.rot; c.pose = back.pose; c.g.visible = back.vis; c.y = back.y; if (back.on != null) c.on = back.on; riot(c, false); c.frozen = back.frozen; if ('tx' in c) { c.tx = c.x; c.tz = c.z; c.wait = 2; } scatter(ring); cops.forEach(function (g) { g.c.x = g.x; g.c.z = g.z; g.c.rot = g.rot; g.c.g.visible = g.vis; g.c.frozen = g.frozen; });
      p.x = back.px; p.z = back.pz; p.y = back.py; p.rot = Math.atan2(c.x - p.x, c.z - p.z); cam.yaw = p.rot + Math.PI; fade.classList.remove('on');
      return res;
    };
  };
})();

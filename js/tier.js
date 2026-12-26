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
    T.opts = function (k) { return DO[k] && x.cur().free ? [{ id: 'T_do', t: DO[k][0] }] : []; }; T.act = function (k) { return DO[k][1](); };
    return T;
  };
})();

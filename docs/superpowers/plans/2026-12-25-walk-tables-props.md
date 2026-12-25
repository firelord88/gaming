# Walking, tables, shops and quest props: implementation plan

**Goal:** natural walking, game-like card and shop screens, and quest items you can see and carry.
**Spec:** `docs/superpowers/specs/2026-12-25-walk-tables-props-design.md`
**Architecture:** legs are solved from planned foot paths (two-bone IK) in `js/people.js`; `js/art.js` draws icons, cards and tiles; `js/props.js` derives every prop from the save state, so nothing extra has to be saved.

## Global constraints
No build step, works from `file://`, desktop and phone, both looks, `engine-classic.js` untouched, old saves load, reduced motion respected, rules/prices/odds unchanged.

## Review focus
- Save and reload while carrying the sack: it is still in his arms.
- Day ends with the favor undone: nothing left in his hands.
- Fight, workout or seat while carrying: the item is hidden, then returns.
- A favor saved by the older version (no new fields) still shows its props.
- Cannot afford an item, or empty locker: clear message, never a negative balance.

## Tasks
- [x] 1. **Walking** (`js/people.js`, `js/engine.js`): foot-path IK, gait per man, limp, lean, eased speed, `c.step` counter drives the step sound. Test: stance-foot slip under 0.25 m/s average at 1.4, 3.1 and 5.6 m/s; one step sound per contact.
- [x] 2. **Art** (`js/art.js`): `G.Art.icon(k)`, `card(c, hidden)`, `tile(opts)`, `pile(items)`.
- [x] 3. **Tables and shops** (`js/activities.js`, `js/main.js`, `js/ledger.js`, `index.html`): felt table, bet tiles, commissary, trading. Test: play all three games, buy to the limit, trade both ways.
- [x] 4. **Props** (`js/props.js`, favors, Briggs' errand): sack, spills, mop, note, laundry bag. Test: each favor end to end plus the review-focus cases, both looks.
- [x] 5. Full regression, README, commit, push, update the live game.

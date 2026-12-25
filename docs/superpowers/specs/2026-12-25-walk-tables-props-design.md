# Walking, card/shop screens and quest props

**Why:** the game should feel like being there, not reading menus. Approved by the owner on 2026-12-25.

**Goals**
- Walking (new look): gradual starts/stops, lean into turns, planted feet, footsteps on foot contact, a walk per man, a limp for Stefan when badly hurt.
- Cards: a felt table, opponent across from you, large cards that deal and flip, pot as a pile of soups, clear win/lose moment.
- Commissary and trading: picture tiles, running total, what you own, clear warning when short.
- Quest props: bread sack on the chow hall floor, carried in both arms (no running), then on Dee's table for the rest of the day; spills that shrink as you mop, a mop, the note in hand, the laundry bag.

**Non-goals:** rules, prices, odds and saves do not change. `js/engine-classic.js` keeps its walk.

**Constraints:** no build step, works from `file://`, phone and desktop, both looks, old saves load, respects reduced motion.

**Approaches**
1. *Extend the existing animator and screens in code* (chosen): small, fits these bodies, works offline.
2. Ready-made animation clips: heavier download and needs retargeting.
3. Play cards in the 3D scene: striking, but hard to read on a phone.

**Builder's calls:** props live in a new `js/props.js` that attaches to either engine; the walk change is in `js/people.js` and the movement part of `js/engine.js`.

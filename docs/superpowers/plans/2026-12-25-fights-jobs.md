# Fights and jobs: implementation plan

**Spec:** `docs/superpowers/specs/2026-12-25-fights-jobs-design.md`
**Architecture:** `js/fight.js` exposes `G.Fight(x, A)` which defines `A.foe`, `A.foeWalker`, `A.fight` (returns `win`, `lose` or `broken`; never `quit`). `js/jobs.js` exposes `G.Jobs(x, A)` with `open(id)`, `can(id)`, `label(id)`, `SITES`. Career state is `S.work = { cook:{n,lv}, dish:{}, laundry:{}, library:{} }`, created on first use.

## Review focus
- Fight started in a corner or on a stairway: everyone still fits, nobody ends inside a wall afterwards.
- Alt-tab, lost pointer or released stick mid-block: block and movement do not stick.
- Low health start: still a fair number of hits, never negative health.
- Shift abandoned by reload: day and pay are consistent.
- Old saves with `S.job` set and no `S.work`.

## Tasks
- [x] 1. Fight: module, circle, camera, controls, opponents, poses. Test: every opponent, both endings, bounds, both looks.
- [x] 2. Jobs: shifts, pay, raises. Test: perfect, careless and idle play for each job; pay within range.
- [x] 3. Phone and desktop screenshots, full regression, README, push, update the live game.

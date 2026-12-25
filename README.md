# Life Sentence

A full-3D, third-person prison survival story that runs in the browser.

You are **Stefan Reed**, 32, a first-time prisoner serving life without parole at the
fictional Harlan Creek Unit in Texas. Walk the cellblock, the yard, the chow hall /
commissary and the library; talk to people; make choices. Your decisions move five
stats (Health, Mind, Reputation, Trust, Heat) and decide which of seven endings you get.

- **Raymond** — your cellmate, nineteen years down, teaches the rules people actually live by.
- **Nathan** — the quiet man who runs the library cart. Depending on how you treat him he
  becomes your best friend, your love interest, or nobody.
- Every day from Day 1 to Day 365 is played, one sleep at a time. Story chapters land on
  their own days: Intake (1), Commissary (3), The Yard (5), The Officer (8), Lockdown (14,
  followed by eight days locked in your cell), Reputation (30), The Dream Seller (180),
  The First Year (365).
- Ordinary days have six blocks of time, and the light moves from dawn to evening as you use them.
  **Things to do** (or T) lists what is open and points the arrow at it.

### Every day

- **Cards** — twenty-one, five-card draw and high card, betting soups, coffee, tuna, soap or stamps.
  With an empty locker you can bet a favor, your fists, or credit instead.
- **Fights** — the camera locks behind Stefan and a circle of inmates closes around both men. Circle, block, dodge
  and throw jabs, crosses, hooks and body shots. It ends when someone's HP hits 0 or the guards break it up.
- **Jobs** — from Day 8, one shift a day for cash: cook, dishes, laundry or the library cart. $3 to $12 by how well you
  do, with raises for good work and $2 extra for the job on your card. A shift that goes badly wrong pays $1.
- **Favors** — mop, carry, pass a note, or keep watch, for soups or to clear a debt.
- **Training** — weights, pull-ups, floor work and timed laps raise Strength and Wind, which make
  you hit harder, last longer and run faster.
- **Lending and borrowing** — soups, cash, soap and mail supplies, with anyone who will deal. Lend 5 soups
  and get 7 back at the standard rate, or go even, or two for one. No loan is ever certain: men pay late, pay
  half, get robbed, go to the hole or forget your name, and officers sometimes see the hand-off. Ask, lean,
  wait, settle, forgive or fight to collect. When you borrow, your own word is on the line.
- **People** — everyone has a name and lasting stats. *Trust* is how far he trusts you, *Reliability* is how
  often he pays (hidden until you ask around or deal with him), *Temper* is how fast he swings.
  **People and debts** (or P) lists them all, with what is owed each way.
- **Errands you can see** — pick up the bread sack in the chow hall, carry it in both arms (no running) and it
  stays on Dee's table for the day. Mop spills until they shrink away, hold the folded note, walk the laundry bag.
- **Cheats** — the Cheats button under the day panel adds money, skips days and hands out a job.
- **Also** — free throws, trading with anyone on the block or yard, meals, television, reading,
  phone calls, letters, your locker, and time with Nathan or Raymond.
- Lockdown days keep you in the cell with floor work, cards with Raymond, and your desk.

## Play

Open `index.html` in a browser (no build step, no server needed), or serve the folder:

    python3 -m http.server 8000

| | Keyboard / mouse | Touch |
|---|---|---|
| Walk | WASD or ↑↓ | drag the left side |
| Look | drag the mouse, or ← → | drag the right side |
| Run | Shift | push the stick all the way |
| Interact | E | tap the yellow prompt |
| Choose | number keys or click | tap |
| Things to do | T | tap the yellow button |
| People and debts | P | tap the button |
| Fight | WASD circle, J jab, K cross, U hook, I body, hold L to block, Space dodge | left side to move, tap the buttons |
| Kitchen | 1–4 pick a station, A/D heat, S stir or flip, Z/X/C season, E take off, Space next step | tap |

## Graphics: New and Classic

The title screen has a **Graphics** button that switches between two looks. The page reloads
and the same saves work in both.

- **New** (default) — anatomical, skinned characters with their own faces and builds, animated in
  code; textured, normal-mapped surfaces; real-sky lighting, shadows and props. About 14 MB to load.
  Resolution and shadow detail step down by themselves on slow devices.
- **Classic** — the original low-poly version, kept unchanged in `js/engine-classic.js`. It is also
  used automatically if the new graphics cannot start. The whole game as it was before the overhaul
  is commit `9211194`.

`?gfx=classic` or `?gfx=new` on the address forces one for that visit.

Progress autosaves after every conversation (localStorage); there is also a Save button.

## Layout

- `index.html` — page, HUD and styles
- `js/engine.js` — new look: renderer, world, lighting, controls, camera, audio
- `js/people.js` — new look: character loading and animation
- `js/engine-classic.js` — original look, same interface as `engine.js`
- `assets/` — packed characters, textures, skies and props for the new look
- `tools/` — the scripts that build `assets/` from the source data
- `js/fight.js` — fights: circle, camera, opponents
- `js/jobs.js` — prison jobs, pay and raises
- `js/activities.js` — cards, workouts, favors, trading
- `js/art.js` — item pictures, playing cards, shop tiles, portraits
- `js/props.js` — things carried or left lying around on errands
- `js/ledger.js` — everyone's names and stats, lending, borrowing, collecting
- `js/main.js` — game state, UI, and the story script
- `vendor/three.min.js` — three.js r160 (MIT)

## Credits

- Bodies, faces, clothes, hair and skin: built from [MakeHuman](http://www.makehumancommunity.org/) data (CC0)
- Surface textures, skies and props: [Poly Haven](https://polyhaven.com/) (CC0)
- [three.js](https://threejs.org/) r160 (MIT)

A work of fiction for adults. It depicts prison violence, coercion and corruption as
story events and deliberately contains no real-world instructions for weapons,
smuggling or escape.

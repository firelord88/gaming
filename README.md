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
- **Fights** — jab, heavy and block against a stamina bar, until someone drops or officers arrive.
- **Favors** — mop, carry, pass a note, or keep watch, for soups or to clear a debt.
- **Training** — weights, pull-ups, floor work and timed laps raise Strength and Wind, which make
  you hit harder, last longer and run faster.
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
| Fight | J jab, K heavy, hold L to block | tap the buttons |

Progress autosaves after every conversation (localStorage); there is also a Save button.

## Layout

- `index.html` — page, HUD and styles
- `js/engine.js` — renderer, world geometry, characters, controls, camera, audio
- `js/activities.js` — cards, fights, workouts, favors, trading
- `js/main.js` — game state, UI, and the story script
- `vendor/three.min.js` — three.js r160 (MIT)

A work of fiction for adults. It depicts prison violence, coercion and corruption as
story events and deliberately contains no real-world instructions for weapons,
smuggling or escape.

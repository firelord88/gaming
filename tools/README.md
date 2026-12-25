# Asset build scripts

Not needed to play. Run from this folder, with `numpy`, `pillow` and the npm package `meshoptimizer`.

1. `fetch.py` downloads the CC0 Poly Haven textures, skies and props to `source/polyhaven/`.
2. `props.mjs` simplifies the props into `props.json`; `world.py` packs them into `../assets/world.js`.
3. `people.py` builds the cast described in `cast.py` into `../assets/people.js` and `people-tex.js`.
   It reads MakeHuman data (CC0) as packaged in the npm package `ara3d-data` (`assets/` folder); point `MH_ASSETS` at it.

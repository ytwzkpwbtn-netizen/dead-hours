# Dead Hours: dev notes

A mobile-first remake in the spirit of the Flash game *The Last Stand 2*. Original code, art, names and town names only:
nothing is copied. Single-file HTML5 canvas PWA, landscape only. **Completely separate from Nightfall** (own repo, save key
`deadhours_v2`, service-worker cache `deadhours-vN`). Do not share code or assets between the two.

## Design (researched from the original, adapted)
- A 30-day journey across 5 towns (start, 3 choices of 2 routes, final city). Reaching the final city triggers a last stand at
  the docks; surviving that night wins. Running out of days, or the barricade falling at any point, ends the run (permadeath).
- Each town has a generated aerial street map (`townmap.js`: main street, cross streets, winding lanes, sometimes a creek; Harbor
  City sits on the waterfront). Buildings sit on lots facing their road, shops prefer the main street. Tap buildings to tick them,
  then Search runs them in order and shows grouped results. Buildings each with a fixed search time (2-6h). You have 12 hours a day. Buildings can only be
  searched once. Loot is pre-rolled when the town is generated: supplies (days of travel), weapons, survivors, traps.
  Weapon tiers scale with the town (tier 1 revolver/chainsaw up to tier 5 AK/minigun/RPG). Symbols hint at contents ($ supplies, gun
  weapons/traps, gas station traps). Per-town guarantees keep every town leavable.
- Travel costs days AND the same number of supplies. Each hop offers two routes (quiet and long vs crowded and short).
- Repair is done in 1 hour blocks (+7 +3 per survivor). Barricade HP persists between nights and is capped per town.
- Prepare screen: assign weapons (you: 2 slots, each survivor: 1), then lay traps on the road (bear trap, land mine, gas cylinder
  that detonates when shot). Unused traps stay on the road; triggered ones are consumed.
- Night: a high 3/4 view into the building the crew is holed up in (one interior style per town: house, chapel, supermarket,
  mill, records office, garage, police station, ferry terminal). The floor fills the screen; the dead enter from the dark left
  and cross the room to a diagonal barricade of furniture that recedes toward the vanishing point. You are stationary behind the barricade. Touch and hold to aim and fire. Automatic weapons keep
  firing while held; semi-auto, pump, bolt and break-action weapons need a tap per shot. Headshots do x2.2 (armored zombies take
  little body damage). Ammo is unlimited, only magazines and reload times matter. Companions each use one weapon and fire slowly.
  Zombies: normal, runner, dog, fat, armored; some carry sledges or machetes and can kill companions over the barricade.

## Layout
`src/js/*.js` are concatenated by `src/build.py` in order: core, data, art, ui, scene, townmap, day, night, main (into `src/game.js`, generated and
git-ignored, and `index.html`). Logical canvas is 400 high by 640 to 900 wide, letterboxed. `window.__dh` is the test hook.

## Workflow
1. Edit `src/js/*.js`.  2. `python3 src/build.py`.  3. `node src/tests/sim.js 12 0.4` (bot plays whole runs; args: runs, skill 0..1;
   prints wins and where it lost).  4. `python3 src/tests/shot.py` (needs playwright + google-chrome) then look at `shots/`.
5. Bump VERSION in core.js, commit, push. Only headless testing has been done; never claim phone testing.

## Balance status
Bot (peeks only at building types, retargets ~2.5/s, taps ~3.7/s) at skill 0.4 wins about 2 in 3 and usually finishes around day
18. Real players are slower, so the 30 day clock matters more for them. Needs human playtesting. Knobs: wave size formula in
`startNight` (night.js), loot probabilities in `BT` (data.js), crew fire rate (night.js, `rate*.32`).

## Art direction (do not drift back to cartoon)
Grounded and low-saturation. No ink outlines: form comes from shading (limbs are two-tone cylinders, torsos get a lit side toward the
lamp). Realistic proportions (~7.5 heads tall), two-bone IK for knees and elbows. Interiors are drawn once to offscreen canvases
(`scene.js`): background, a decal copy that corpses, blood and casings are stamped onto, and a half-res lighting layer (lamp by the
crew, moonlight through boarded windows, dark entrance on the left). Film grain on top. Render resolution is capped at 2x for speed.
Geometry lives in data.js (`FT`, `VPY`, `LANE_T/B`, `SY(y)` scale by depth, `bxAt(y)` barricade line).

## UI direction (rustic, do not drift back to clean/rounded)
Everything looks scavenged. Buttons are objects, never boxes: primary actions are red-painted arrow signposts (`btn` with `line:C.amber`),
ordinary ones are saw-cut planks with a snapped corner, small ones are shipping tags on twine (`kind:'tag'`), weapon pickers are
scrap-metal offcuts (`kind:'metal'`), trap choices are crate fronts (`kind:'crate'`). Each sits at a slight random angle.
Daylight shows as 'hours free X/12' (unallocated hours), not tallies.
HUD panels are scrap-metal plates (`plate()`), pop-ups are taped paper notes (`modalCard()` turns on PAPER mode, which re-inks light
text colours dark), the town map is a stained, folded paper map with masking-tape labels and red-marker ticks, daylight is chalk tally
marks, headings are distressed stencil (`TS()` caches each string with speckle wear). No rounded rectangles: `rr()` is a plain rect.
Fonts are embedded as base64 by build.py from `src/fonts/`: Black Ops One (stencil, OFL), Special Elite (typewriter, Apache 2.0),
Permanent Marker (marker, Apache 2.0). Licences sit beside the font files. Surfaces are cached (`surface()`), and static screens are only
redrawn when their state signature changes (`staticSig()` in main.js).

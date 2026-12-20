# Dead Hours: dev notes

A mobile-first remake in the spirit of the Flash game *The Last Stand 2*. Original code, art, names and town names only:
nothing is copied. Single-file HTML5 canvas PWA, landscape only. **Completely separate from Nightfall** (own repo, save key
`deadhours_v2`, service-worker cache `deadhours-vN`). Do not share code or assets between the two.

## Design (v0.7)
- A 30-day run across a generated county map (`makeWorld` in data.js): six columns of towns from Hollowbrook to Harbor City. Every
  town has 1-2 roads in and 1-2 out (tested over 500 worlds). Roads take 1-4 days; each day on the road costs one food per person.
  Harbor City's night is the last stand; surviving it wins. Arriving after day 30, starving (3 hungry days) or a fallen barricade loses.
- Three resources: FOOD (everyone eats 1 a day at dawn; if short, survivors leave; if you go hungry your hours halve), MATERIALS
  (1 per hour of repair, 6 HP each), AMMO (one shared pool; pistol, chainsaw and bow never need it; auto weapons cost 0.34 a shot,
  crew pay half). Out of ammo, the player falls back to the pistol sidearm and crew switch to pistols.
- Day: 6 hours plus 3 per survivor. Tick buildings on the town map and set repair hours with the bottle-cap steppers; nothing happens
  until Go to next night, which runs the plan, shows the end-of-day report, then goes to prep. A Travel arrow appears on the map only
  when the group can afford a road; it opens the county map.
- New shelters start half boarded up (45-70%), so every town begins with repair work.
- Survivors roll 1-2 perks (PERKS in data.js): carpenter, scavenger, forager, tireless, light eater, marksman, quick hands, thrifty,
  tough, trapper. Tap a survivor's card in the armory to read them.
- Prep: the armory is a pegboard shadow board; drag weapons onto survivor cards (you have two slots), tap a weapon to unassign or to
  hand it to the first free slot. The LAY TRAPS arrow slides across to the shelter itself, where traps are dragged from crates onto
  the floor and tapped to pick up. Night difficulty comes from the town's depth on the map (`diff`), plus 2 zombies per extra night.

## World and town kinds (v0.8)
Towns are `village`, `rural`, `town` or `city` (KINDS in data.js) and escalate with depth: start village, then mostly villages and rural
towns, then towns, a town before the port city. Each kind has several street layouts (`roadsFor` in townmap.js: 3 village, 3 rural,
3 town, 2 city) chosen per node at world generation. Villages and rural towns have crop fields and farmhouses; building counts and
pools differ per kind (`POOLS`, `KINDS.base`). The county map has 2-4 towns per column with spread-out positions.

## Layout
`src/js/*.js` are concatenated by `src/build.py` in order: core, data, art, ui, scene, townmap, world, day, prep, night, main (into `src/game.js`, generated and
git-ignored, and `index.html`). Logical canvas is 400 high by 640 to 900 wide, letterboxed. `window.__dh` is the test hook.

## Workflow
1. Edit `src/js/*.js`.  2. `python3 src/build.py`.  3. `node src/tests/sim.js 12 0.4` (bot plays whole runs; args: runs, skill 0..1;
   prints wins and where it lost).  4. `python3 src/tests/shot.py` (needs playwright + google-chrome) then look at `shots/`.
5. Bump VERSION in core.js, commit, push. Only headless testing has been done; never claim phone testing.

## Balance status (v0.7, bot with need-based planning and head-aim)
`node src/tests/sim.js 100 <skill>`: skill 0.3 wins about 50%, 0.5 about 67%, 0.7 about 75%. Groups that reach Harbor City win the
last stand 78-87% of the time. Ammo runs short at some point in about 45% of runs; food stays tight early (lowest about 6) and ends
around 45; materials end around 25. Most losses are at the fifth stop and the final night. The bot never peeks at hidden loot.
Knobs: loot tables `BT` (data.js), `diffOf` per map column (makeWorld), `NIGHT_K` and the final x1.2 (night.js), `AMMO_AUTO` and
`CREW_AMMO` (night.js), `BASE_HOURS`, `CREW_HOURS`, `REPAIR_HP` (data.js). Logic checks: see the test list in tests (world shape,
hours, eating, desertion, starvation, deadline, travel, armory drag/tap, trap drag, save phase).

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


## Roguelike layer (v0.9)
New modules: `extra.js` (data tables: ROADS, TAGS, CLASSES, RELICS, PARTS, ROUNDS, RECIPES, FORTS, KITS, AFFIX), `events.js` (EV table, event queue, boon offers, `pumpEvents`), `bench.js` (workbench + fortify sheet). Build order: `...world, extra, events, bench, day, prep, night, main`.
- **Roads/tags/fog:** `decorateWorld` gives each edge a type (days adjusted, washed-out roads need `clear` materials or +1 day) and each town 0-2 tags, danger 1-3, one Butcher lair (layer 2), one Choir lair (layer 3), Harbormaster at the port. Tags visible `sight()` steps ahead (1, +1 Bloodhound, +1 Scout).
- **Events:** `G.evq` queued on travel/dawn; `pumpEvents()` shows one modal at a time (boon, level-up, event, arrival). Options carry `safe`, `dis()` (disabled reason), `o` (odds text; shown with Gambler's coin).
- **Survivors:** classes with passives and an auto-firing ability (needs Steady morale), tap the portrait to time it. Wounds (first hit), death (second). XP per night; level 2 at 3, level 3 at 6 (choice of two upgrades).
- **Weapons:** 19 new ids in WEAPONS (`res` = non-ammo resource, `rc` cost, `burn`, `flame`, `flare`, `sil`, `hsm`). `wInst(id)` merges attachments/prefix; `wearGun` handles condition and jams; `roundFor`/`payRound` handle special rounds. Melee: `melee:true,inf:true` (no ammo).
- **Night:** `N.boss`/`bossLogic`, elite affixes in `applyAffix`, fires, turret, fence, wire, second line, Rosary, tower.
- **Tests:** `tests/logic.js` (90 checks), `tests/nights.js` (isolated boss nights), `tests/sim.js` (full runs; `lossnights` arg lists lost nights). Save key `deadhours_v6`.
- **Balance (bot, 40 runs):** ~48% at skill .5, ~35% at .7 (bot aims poorly with new weapons, so .7 is under-reported); final-night wins ~68%.


## v0.9.1 changes
- Class abilities are fully automatic (no tap, no HUD buttons). They need Steady morale and fire when `AUTO_WHEN[cls]` holds for 2.5 s.
- Sentry turret, generator and electric fence removed. Floodlight is a plain battery-lamp upgrade. Only the prefab barricade kit remains.
- Relics are now gear (ids unchanged, names grounded: goggles, binoculars, toolbox, kevlar vests...). No curses; none make nights bigger.
- Weapon condition falls slowly (auto .02/shot, semi .14, melee .2) and only costs up to 15% damage. No jams, no breaking. Gun cleaning kit halves wear.
- 24 new events (41 total). Road, town-arrival (`queueTownEvent`) and dawn pools; seen events are weighted down (`G.evSeen`). `revealAhead()` backs the map and gossip events.
- Roads capped at 4 days; the first road out of the start town can never be a back road or washed-out.
- Start food 10, ammo 80. Bot (60 runs): 53% at skill .5, 60% at .7.


## v0.9.2 changes
- **Page lock:** `template.html` pins html/body/canvas (`position:fixed`), blocks touchstart/move/end, gesture*, dblclick, wheel, contextmenu (non-passive) and resets scroll. Audio is unlocked on `touchend` before the default is cancelled.
- **Night pacing:** 16% of a night (3-9 zombies) starts already in the room; the rest are scheduled from 0.5 s; zombies on early nights (diff < 2) walk up to 30% faster. First contact is about 8 s on night one (`tests/pacing.js`).
- **Revolver** damage 62 -> 42.
- **Maps:** `glyphs.js` holds drawn symbols (skulls, tag badges, road glyphs) and `placeRect` (least-overlap label placement with clamping). County map: tokens show a road symbol plus days, tags are badges, danger is skulls (a guess until scouted), card rows are Road / Food needed / Danger / What is there / Loot, and a Key button explains every symbol. Town map: building labels use `placeRect`. `tests/labels.js` and `tests/townlabels.js` count overlaps across hundreds of generated maps (about 0 in 400 and 1 in 300).
- **Day panel:** food shows days left, group shows how many are hurt, barricade shows Solid/Damaged/Failing, plan text and HP numbers removed.
- Balance retuned after the pacing change: NIGHT_K [17,10.3,1.85], final night x1.02, Juggernaut 950 HP. Bot (80 runs): 52% at skill .5, 61% at .7.

## Sound (v0.9.3)
Audio is fully synthesised in `js/audio.js` (replaces the old square/saw beeps). Chain: voices -> `out` -> soft tanh saturation -> compressor -> speakers, with a dark generated room reverb on a send.
- `SND[name](A,t,v)` schedules a sound's layers on any context, so `tests/sound.py` can render every sound offline in Chrome and print peak, tail length, spectrum and an A-weighted "bright" share (`python3 src/tests/sound.py [preview.wav]` also writes a listening preview).
- Gunshots are layered: a highpassed crack, a bandpassed supersonic snap, a lowpassed body, a pitch-dropping thump and a reverb tail. Weapons choose a sound with `snd:'...'` in `WEAPONS` (pistol, revolver, smg, shotgun, rifle, amr, bow, flare, nail, launch, throw, melee, saw, flame); suppressed guns play `supp`. `SND_LVL` sets per-weapon loudness.
- Impacts (`hit`, `head`, `kill`, `bar`, `splinter`) are low sine thumps plus filtered noise; the dead use filtered sawtooth formants (`groan`) and a distorted sweep (`scream`).
- Night ambience (`ambStart`/`ambStop`): brown-noise rumble plus slow wind under the fight; stopped by `setState` when leaving the night.
- `audioInit` now also resumes a suspended context (iOS), and the context is suspended while the page is hidden.
- Worst-case firefight (automatic fire, crew, hits, two explosions) peaks at 0.85 with no clipping.

## Refinement pass (v0.9.4)
- **Day screen:** the town map now spans the full width between a slim top board (day, menu, town name, noise and morale, travel, hours) and a bottom board (food, materials, ammo, group, barricade, repair, go). No side panel. `TOPH=40`, `BOTH=56`, `MH=252`; map scale is about 1.2 (buildings about 20% bigger). Gear chips sit on the map's top-left corner, which the generator keeps clear (`GZ` in `genTownMap`). Old saved maps regenerate when `t.map.mh` differs from `MH`.
- **County map:** full-width map with a slim header. The permanent card is gone: tapping a town opens a compact trip card placed by `placeRank` where it hides the least (never the current town, chosen town, chosen road or Harbor City). Tap the card to move it to the next-best spot, tap the map to close it. The Key button still explains every symbol.
- **Shared placement:** `placeRank`/`placeRect` in `glyphs.js`. Tests: `tests/labels.js` (county labels), `tests/townlabels.js` (building labels), `tests/cardplace.js` (what the card covers), `tests/layout.py` (no overlapping or off-screen buttons at 7 phone sizes), `tests/pacing.js`.
- Polish: help screen rewritten in two columns to match the current game; armory round chip no longer overlaps weapon names; night HUD weapon names fit; gear popup no longer overlaps its Close button; better contrast on tag-button subtitles; `STD`/round chip handling; `VERSION` 0.9.4.

## Tuning pass (v0.9.5)
- **Body shots** do 62% damage (`BODY_MUL`); headshots unchanged. Fire, explosions and traps are unaffected. No HEADSHOT text.
- **Companions** hit for 72% (Marksman 108%) and fire about 12% slower. `tests/crewalone.js`: one or two companions now lose every early night if the player doesn't shoot (before: one companion won night 1 nine times in ten).
- **Nights:** arrive in packs of 1-4 plus one surge at 55-68% of the night, with no warning text or groans. First-town nights are up to 55% bigger, tapering to normal by the second town (diff 1). Runners, dogs and crawlers phase in smoothly instead of all appearing at diff 1. `NIGHT_K=[17,8.2,1.5]`, final night x0.84, Juggernaut 800 HP.
- **Hidden numbers:** the night banner no longer says how many are coming; the HUD counts KILLS instead of the dead remaining.
- **Grips:** foregrip steadies full-auto (spread x0.7 auto, x0.92 otherwise); folding stock spread x0.8. Neither touches reload.
- **Condition:** damage penalty in steps, 0% at 60+, 5% at 30-59, 10% at 10-29, 15% below 10, shown as red "-X% DMG" under the bar. Button is "Repair" and only shows when the gun is worn; the "worn guns still work" line is gone.
- **Readability:** text has a floor of 10px (stencil 11px) on the 400px-tall canvas (`MIN_T`, `MIN_TS` in ui.js); dim greys on dark boards are brighter.
- Bot (60 runs): 45% at skill .5, 42% at .7.

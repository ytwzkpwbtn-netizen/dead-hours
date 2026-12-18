# Dead Hours: dev notes

Mobile-first zombie survival, a modern remake in the spirit of the Flash game *The Last Stand 2* (original art, names and
code only; nothing copied). Single-file HTML5 canvas PWA. **Completely separate from Nightfall**: own repo, own save key
(`deadhours_v1`), own service-worker cache (`deadhours-vN`). Do not share code or assets between the two.

## Design
- 10 days, then rescue. Not endless. Day 10's night is the finale (x1.15 horde); surviving it shows the win screen.
- DAY: 12 hours (06:00-18:00). Each search = 1 hour at one of 8 locations (risk vs loot, stock depletes, +14%/day regrowth).
  Ambushes cost ammo and HP. Fortify (wood, 1h), Rest (1h), medkits by tapping a survivor, weapon loadout (2 slots).
- NIGHT: player is stationary behind the barricade. Touch and hold to aim + fire, SWAP between the 2 weapons, RELOAD,
  hold FIX to spend wood on repairs. Allies hold fixed posts and fire pistols when zombies reach the barricade.
- Dawn: everyone eats 1 food (hungry = -30 HP), barricade fully repaired, next day.

## Workflow
1. Edit `src/game.js`.  2. `python3 src/build.py` (inlines into `index.html`, bumps `sw.js` cache from VERSION).
3. `node src/tests/sim.js 30 bot 14` (balance bot, prints days reached; `errs 0` required).
   `node src/tests/final.js` (is night 10 winnable with good/ok/poor kit; good should mostly win).
4. `python3 src/tests/shot.py 390 844` then look at `shots/` (needs playwright + google-chrome).
5. Bump VERSION, commit, push. Only headless testing has been done; never claim phone testing.

## Art status
All art is currently placeholder vector shapes drawn in code. Target is the original's cartoony-but-realistic look, which
needs real sprites (see ROADMAP). Debug hook: `window.__dh`.

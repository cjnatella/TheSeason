# The Season

A home-screen web app that runs a fitness and health programme as a football career. You manage a real club, starting in League Two. Each season is 38 matches (about 12 weeks); every gym day is a matchday, and the result comes from everything logged that day: the session, protein and food, steps or a walk, sleep, checking in, and the training days since the last match. Every Sunday the board meets to review the week, book next week's matchdays and give a confidence rating.

- `index.html`: markup and styles.
- `js/clubs.js`: the 92 Premier League and Football League clubs for 2026/27, with colours for the shield badges.
- `js/engine.js`: the game engine (pure functions, testable in node): fixture lists shaped by periodisation, match scoring, simulated results, tables, promotion and relegation, board confidence, and the training programme for each season focus.
- `js/core.js`: state, sync with the sheet, and the bridge from daily logs to match performances.
- `js/views.js`, `js/flows.js`, `js/main.js`: screens, step-by-step flows (onboarding, team talk, food, final whistle, board meeting, pre-season) and events.
- `js/extras.js`: calories, the lifting guide, cup ties, press conferences, rival, play-offs, measurements, calendar sync, the boardroom and medical room.
- `js/scene.js` and `vendor/`: the 3D club ground (three.js, MIT licence) and the cinematic sequences: contract signing, walk-out, the match and full time, the boardroom and promotion.
- `sw.js`, `manifest.webmanifest`, icons and `fonts/`: what lets it install to the home screen and open offline.
- `apps-script/Code.gs`: the script that lives in the sheet. Version 2 adds the game save (Club tab) and readable Results, Boardroom and League Table tabs. The token here is a placeholder; the real one is only in the deployed script and on the phone.

The club, seasons and board minutes are saved on the phone and backed up to the sheet's Club tab, so a new phone restores them on first sync.

## Workouts

Every exercise in Workouts A and B sits in a slot (squat, chest press, row and so on) with four to six alternatives across machines, cables, free weights and bodyweight, in `js/exercises.js`. In the team talk, "Kit free" picks the best option for a full gym, dumbbells only or no kit; Swap changes one exercise for today, and "Make it my usual" keeps it. Tapping an exercise opens the gym coach (`js/coach.js`): a footballer in your club's kit demonstrates it in the training-ground gym, with set-up, steps, form cues and mistakes to avoid. The Club tab has the full exercise library.

### Training focus

The focus sets the programme, the calorie target and how matches are scored. It is chosen at pre-season and can be changed part-way through a season from Club, Change focus; it applies to sessions and matches not yet played. "Chest, arms and legs" (`physique`) gives direct chest, biceps and triceps work on both days with squats and leg press kept in, and a small calorie deficit (about 10% below maintenance). On a Standard day the first four exercises are kept, so chest and arms come early in the order.

## The canteen

Tapping a recipe opens its card: portions, time, cost per portion, protein and calories, the ingredients for the whole batch and a step-by-step method (`js/recipes.js`, built from the sheet's Canteen tab). "Add food" for a meal only lists foods that suit it, with "Show all foods" and search covering everything. Your own foods and recipes (Add your own, or "Save to my foods" in quick add and Open Food Facts) are kept in the game save, so they sync to the sheet's Club tab, survive a restart of the career, and appear in the food search and the canteen's recipe book.

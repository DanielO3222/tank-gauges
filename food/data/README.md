# Fuel data — where it lives (since fd-v1.5)

**Everything personal is in the PRIVATE repo `DanielO3222/fuel-data`** (box clone: `/workspace/fuel-data`).
This public `food/data/log.json` is only an empty stub (`"moved": true`); don't write to it.

Private repo layout:
- `days/<YYYY-MM-DD>.json` — written by the app automatically (debounced, on every change) when Daniel's
  phone has a Sync key: `{schema, app, version, date, updatedAt, notes, manual:{weight,bmi,bodyFat,muscle,steps,
  activeCal,exerciseMin,distanceMi,standHrs}, heightIn, submittedAt, submittedVia, photos:[{id,takenAt,path}]}`.
  `manual` values are what Daniel typed (null = empty).
- `photos/<YYYY-MM-DD>/<photoId>.jpg` — written by the app (~1024 px JPEG). Deleted photos are removed.
- `log.json` — written by Pulse with `pulse_update.py` (schema below). The app reads it with the Sync key.

Pulse tools (stdlib):
```bash
python3 /workspace/tank-gauges/app/food/tools/fuel_day.py            # git pull + show today: notes, numbers, photo paths, review state
python3 /workspace/tank-gauges/app/food/tools/fuel_day.py 2026-11-14 # a given day
python3 /workspace/tank-gauges/app/food/tools/fuel_day.py --recent 7 # recent days with app data
python3 /workspace/tank-gauges/app/food/tools/pulse_update.py --date 2026-11-14 --json day.json   # write review -> private log.json, commit, push
```

# log.json schema (private repo) — Pulse's numbers for the Fuel app

Pulse (the health bot) writes this file; the app fetches it from the private repo with the Sync key (GitHub API, no-store)
on open, when it comes back to the foreground, every 2 min, and on Settings → Refresh. Photos, notes and
Daniel's manual entries stay on his phone (IndexedDB); they are **not** in this file.

Merge rule in the app: for weight / bmi / bodyFat / muscle / steps / activeCal / exerciseMin / distanceMi /
standHrs, what Daniel typed on the phone
wins; Pulse's value fills in when his field is empty. Calories and macros come only from this file.

## Schema (v1)
```json
{
 "schema": 1,
 "updated": "2026-11-14T19:40:00-07:00",
 "start": {"date": "2026-11-10", "lb": 231.4},
 "goal": {"lb": 165},
 "weights": [{"date": "2026-11-10", "lb": 231.4}, {"date": "2026-11-14", "lb": 229.8}],
 "days": {
  "2026-11-14": {
   "status": "reviewed",
   "entries": [
    {"photoId": "2026-11-14-121503-ab12", "food": "Chicken burrito bowl", "calories": 720,
     "protein": 48, "fat": 24, "carbs": 78, "note": "ate half the rice"},
    {"food": "2 dinner rolls", "calories": 240, "protein": 7, "fat": 4, "carbs": 44}
   ],
   "totals": {"calories": 960, "protein": 55, "fat": 28, "carbs": 122},
   "steps": 8535, "activeCal": 679, "exerciseMin": 18, "distanceMi": 3.39, "standHrs": 15,
   "weight": 229.8, "bmi": 33.1, "bodyFat": 31.2, "muscle": 33.5,
   "pulseNote": "Protein is low today; aim for a shake tonight.",
   "reviewedAt": "2026-11-14T19:40:00-07:00"
  }
 }
}
```
- Dates are `YYYY-MM-DD` in America/Denver.
- `status`: `reviewed` (green badge), `needs-info` (red "Pulse has a question"), `in-review` / `submitted`
  (amber "Submitted"). No status + nothing sent from the phone = "Not sent".
- `entries[].photoId` matches the photo `id` in the Submit payload (also the `.jpg` file name that
  `tools/save_submission.py` writes). The app shows that entry under that photo. Entries without a
  `photoId` (or with an unknown one) are listed as "Other items".
- `totals` is optional; the app sums `entries` when it's missing. `pulse_update.py` fills it in.
- Optional daily nutrient fields (for the top nutrient strip): `fiber` (g, target 30g), `addedSugar` (g, <36g), `satFat` (g, <22g), and `sodium` (mg, <2300mg). Pass on individual `entries[]` (auto-summed into `totals`), in `totals`, at day level, or via `pulse_update.py --set fiber=28 addedSugar=14 satFat=16 sodium=1850`.
- All metric fields are optional; use `null` or leave them out when unknown.
- Activity fields come from his Apple Fitness **Summary** screenshot: Move ring cal → `activeCal`,
  Exercise ring min → `exerciseMin`, Stand ring hrs → `standHrs`, Steps → `steps`, Step Distance mi → `distanceMi`.
  The dashboard's slim Activity strip shows 7-day averages (tap: 30-day), averaging only days that have a value.
- `weights[]` feeds the weight trend chart (along with any `days[].weight` and phone entries).

## Tools (stdlib Python)
```bash
# 0) Usually not needed any more: photos/notes are already in /workspace/fuel-data after fuel_day.py pulls.
# 1) Save a Submit payload (webhook body / Shortcut post) so the photos can be viewed:
python3 /workspace/tank-gauges/app/food/tools/save_submission.py payload.json      # or: ... - < payload.json
#    -> /workspace/food-tracker/submissions/<date>/<photoId>.jpg + submission.json

# 2) Write the reviewed day and push it live:
python3 /workspace/tank-gauges/app/food/tools/pulse_update.py --date 2026-11-14 --json day.json
python3 /workspace/tank-gauges/app/food/tools/pulse_update.py --date 2026-11-14 --set steps=8535 activeCal=679 exerciseMin=18 distanceMi=3.39 standHrs=15
python3 /workspace/tank-gauges/app/food/tools/pulse_update.py --date 2026-11-14 --set weight=229.8 bodyFat=31.2
python3 /workspace/tank-gauges/app/food/tools/pulse_update.py --date 2026-11-14 --status needs-info --note "Milk or water in the shake?"
python3 /workspace/tank-gauges/app/food/tools/pulse_update.py --show 2026-11-14
```
`pulse_update.py` pulls /workspace/fuel-data, edits log.json, commits only that file, and pushes to `main`
(the app picks it up on its next refresh). `--no-push` / `--no-git` for dry runs.

## Submit payload (phone → Pulse's routine webhook)
```json
{"app":"food-tracker","version":"fd-v1.1","date":"2026-11-14","tz":"America/Denver",
 "sentAt":"2026-11-14T19:02:11-07:00","notes":"ate half the rice, 2 rolls",
 "manual":{"weight":229.8,"bmi":null,"bodyFat":31.2,"muscle":33.5,"steps":8535,"activeCal":679,
           "exerciseMin":18,"distanceMi":3.39,"standHrs":15},
 "heightIn":70,
 "photos":[{"id":"2026-11-14-121503-ab12","takenAt":"2026-11-14T12:15:03-07:00","mime":"image/jpeg","base64":"/9j/..."}]}
```
Photos are ~640 px JPEGs; the app shrinks them further if the day would exceed ~1.3 MB of base64.

## fd-v2.0: two racers, typed meals, Pulse consent

- **Profiles.** Each phone locks to one profile on first run (Dan's existing iPhone auto-locks to his profile (internal id `odisus`);
  his data, keys and database are unchanged). Unlock only via Settings › Profile › Unlock (two confirms).
  - Dan (id `odisus`) → private log `DanielO3222/fuel-data` (as before; Pulse sees everything). The UI always says Dan, never Odisus.
  - Eduardo → private log `DanielO3222/fuel-eduardo`. Pulse may read it **only** when
    `fuel-eduardo/pulse-consent.json` has `"allowed": true` (Settings toggle "Let Pulse see my full log", default off).
    `fuel_day.py --profile eduardo` and `pulse_update.py --profile eduardo` refuse otherwise.
- **Race.** Private repo `DanielO3222/fuel-race`: `race/config.json` (start date, heights, race start/goal, colors,
  optional `avatarUrl` pointing at `race/avatars/dan.png` / `eduardo.png`), `race/odisus.json`, `race/eduardo.json`.
  Each phone writes only its own file, with allow-listed fields: `schema, racer, name, start, goal, goalUsed, avg7,
  avgDays, asOf, stale, pct, lost, toGo, avatar, updatedAt, version`. Never food, photos, calories or notes.
  Lane % = (start − 7-day avg) / (start − goal) × 100, clamped 0–100; goal never below BMI 18.5.
- **Typed meals.** `days/<date>.json` gains `"meals": [{"id","at","text"}]`. Review one with an entry that carries
  `"mealId": "<id>"` (instead of `photoId`), e.g.
  `pulse_update.py --date D --add-entry '{"mealId":"m…","food":"Burrito bowl","calories":720,"protein":48,"fat":24,"carbs":78}'`.

## fd-v2.2: Sleep & Heart (Dan only)

Pulse writes these into **`log.json` → `days/<YYYY-MM-DD>`** (top level of the day, same place as `steps`), with
`pulse_update.py --set key=value`. **Sleep is stored on the day it ended** (last night = today's date).
The app never writes them: the phone's `days/<date>.json` upload only contains the phone's own manual fields, so a phone
save can't clear Pulse's sleep/heart values. The app reads, in order: phone manual (none today), `days/<date>` top level
in `log.json`, then a nested `manual` block if one exists there.

| key | unit |
|---|---|
| sleepMin, deepMin, remMin, coreMin, awakeMin | minutes |
| sleepStart, sleepEnd | ISO time strings (e.g. 2026-12-08T22:41:00-07:00) |
| spo2Avg, spo2Min | percent (blood oxygen avg / low) |
| restingHr, walkingHr | bpm |
| hrv | ms (SDNN) |
| respRate | breaths/min |
| breathingDist | per hour (optional; shown only if present) |

```bash
python3 tools/pulse_update.py --date 2026-12-09 --set sleepMin=432 deepMin=68 remMin=102 coreMin=240 awakeMin=22 sleepStart=2026-12-08T22:41:00-07:00 sleepEnd=2026-12-09T06:15:00-07:00 spo2Avg=96 spo2Min=91 restingHr=58 hrv=44 respRate=14.6
```

## fd-v2.3: Apnea risk (screening) — Dan only

Top-level keys in `log.json` → `days/<date>` (Pulse writes them with `pulse_update.py --set`):

| key | value |
|---|---|
| stopBang | integer 0–8 (STOP-BANG score) |
| stopBangRisk | `low`, `intermediate` or `high` |
| stopBangDate | ISO date, e.g. 2026-12-09 |

The tile uses the most recent day (on or before the selected day) that has `stopBang`. Breathing disturbances 7-day
average/mini trend use `breathingDist`; "N of last 7 nights with O₂ low < 90%" counts days with `spo2Min` < 90.

```bash
python3 tools/pulse_update.py --date 2026-12-09 --set stopBang=3 stopBangRisk=high stopBangDate=2026-12-09
```

App-computed (no new keys), fd-v2.3:
- Published odds from `stopBang` (Chung 2012 BJA Table 4), score → any OSA / moderate-severe:
  0–2 → 46/18%, 3 → 72/36%, 4 → 73/42%, 5 → 77/50%, 6 → 79/57%, 7–8 → 86/60%.
- Watch trend arrow: last 7 nights vs fixed baseline week Dec 3–9, 2026 on breathingDist avg, nights with spo2Min < 90,
  awakeMin avg (lower is better). Green ↓ if ≥2 of 3 improved, red ↑ if ≥2 of 3 worse, gray → otherwise (windows overlap
  or fewer than 2 metrics comparable).

#!/usr/bin/env python3
"""Pulse: see what Daniel logged in the Fuel app (synced to the private repo DanielO3222/fuel-data).

  python3 fuel_day.py                 # pull, then show today (America/Denver)
  python3 fuel_day.py 2026-11-14      # one day: notes, manual numbers, photo file paths, Pulse's current review
  python3 fuel_day.py --recent 7      # list the last 7 days that have app data, with photo counts and review status
  python3 fuel_day.py --json DATE     # raw day JSON (app side) + Pulse's log entry
Photos are local files after the pull: /workspace/fuel-data/photos/<date>/<photoId>.jpg (open with the file reader).
Env FUEL_DATA_DIR overrides the clone path. Standard library only.
  python3 fuel_day.py --profile eduardo [DATE|--recent N]   # Eduardo's log (DanielO3222/fuel-eduardo, /workspace/fuel-eduardo):
                                                            # refuses unless his pulse-consent.json says allowed=true
Typed meals (fd-v2.0) are listed with their id; review them with pulse_update.py entries that carry "mealId".
"""
import json, os, subprocess, sys, datetime
PROFILE = "odisus"
if "--profile" in sys.argv:
    i = sys.argv.index("--profile"); PROFILE = sys.argv[i + 1]; del sys.argv[i:i + 2]
D = os.environ.get("FUEL_EDUARDO_DIR", "/workspace/fuel-eduardo") if PROFILE == "eduardo" else os.environ.get("FUEL_DATA_DIR", "/workspace/fuel-data")
GH = "https://github.com/DanielO3222/" + ("fuel-eduardo" if PROFILE == "eduardo" else "fuel-data") + ".git"

def today():
    os.environ.setdefault("TZ", "America/Denver")
    try:
        import time; time.tzset()
    except Exception: pass
    return datetime.date.today().isoformat()

def pull():
    if not os.path.isdir(os.path.join(D, ".git")):
        r = subprocess.run(["git", "clone", "-q", GH, D], capture_output=True, text=True)
    else:
        r = subprocess.run(["git", "-C", D, "pull", "-q", "--rebase", "--autostash"], capture_output=True, text=True)
    if r.returncode: print("warning: git pull failed:", r.stderr.strip()[-300:], file=sys.stderr)

def load(p, default=None):
    try:
        with open(p, encoding="utf-8") as f: return json.load(f)
    except (OSError, ValueError): return default

def show(date, raw=False):
    day = load(os.path.join(D, "days", date + ".json"))
    log = load(os.path.join(D, "log.json"), {}) or {}
    rev = (log.get("days") or {}).get(date)
    if raw: print(json.dumps({"app": day, "pulse": rev}, indent=1)); return
    if not day: print(f"{date}: nothing synced from the app yet."); 
    else:
        print(f"{date}  (app updated {day.get('updatedAt')}, version {day.get('version')})")
        print("Notes:", day.get("notes") or "—")
        man = {k: v for k, v in (day.get("manual") or {}).items() if v is not None}
        print("Manual:", json.dumps(man) if man else "—")
        for p in day.get("photos") or []:
            fp = os.path.join(D, p["path"]); print(f"  photo {p['id']}  taken {p.get('takenAt')}  {fp}{'' if os.path.exists(fp) else '  (not synced yet)'}")
        for m in day.get("meals") or []: print(f"  typed meal {m['id']}  at {m.get('at')}: {m.get('text')}")
        if day.get("submittedAt"): print("Daniel pinged/sent:", day["submittedAt"], "via", day.get("submittedVia"))
    if rev:
        print(f"Pulse review: status={rev.get('status')} totals={rev.get('totals')} entries={len(rev.get('entries') or [])}")
        done = {e.get('photoId') for e in rev.get('entries') or []} | {e.get('mealId') for e in rev.get('entries') or []}
        todo = [p['id'] for p in (day or {}).get('photos') or [] if p['id'] not in done]
        if todo: print("Photos without a Pulse entry yet:", ", ".join(todo))
        mtodo = [m['id'] for m in (day or {}).get('meals') or [] if m['id'] not in done]
        if mtodo: print("Typed meals without a Pulse entry yet (use mealId):", ", ".join(mtodo))
    elif day: print("Pulse review: none yet")

def recent(n):
    log = (load(os.path.join(D, "log.json"), {}) or {}).get("days") or {}
    days = sorted([f[:-5] for f in os.listdir(os.path.join(D, "days")) if f.endswith(".json")], reverse=True)[:n]
    for d in days:
        day = load(os.path.join(D, "days", d + ".json"), {}) or {}
        print(f"{d}  photos={len(day.get('photos') or [])}  meals={len(day.get('meals') or [])}  notes={'yes' if day.get('notes') else 'no'}  updated={day.get('updatedAt')}  pulse={(log.get(d) or {}).get('status', '—')}")

if __name__ == "__main__":
    a = sys.argv[1:]; pull()
    if PROFILE == "eduardo":
        c = load(os.path.join(D, "pulse-consent.json"), {}) or {}
        if c.get("allowed") is not True: sys.exit("Eduardo has not allowed Pulse to see his log (pulse-consent.json allowed != true). Race progress only: DanielO3222/fuel-race race/eduardo.json")
    if a[:1] == ["--recent"]: recent(int(a[1]) if len(a) > 1 else 7)
    elif a[:1] == ["--json"]: show(a[1] if len(a) > 1 else today(), raw=True)
    else: show(a[0] if a else today())

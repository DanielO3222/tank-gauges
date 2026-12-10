#!/usr/bin/env python3
"""Pulse -> Fuel app: write a day's reviewed numbers into log.json in the private repo
(/workspace/fuel-data, DanielO3222/fuel-data), then commit + push. The app reads it with Daniel's Sync key.

Examples (run from anywhere):
  # whole day from a JSON file or inline JSON (keys as in food/data/README.md)
  python3 pulse_update.py --date 2026-11-14 --json day.json
  python3 pulse_update.py --date 2026-11-14 --json '{"entries":[{"photoId":"2026-11-14-121503-ab12","food":"Chicken burrito bowl","calories":720,"protein":48,"fat":24,"carbs":78}],"pulseNote":"Solid protein."}'
  # add one entry (keeps existing ones), set metrics, ask a question
  python3 pulse_update.py --date 2026-11-14 --add-entry '{"food":"2 dinner rolls","calories":240,"protein":7,"fat":4,"carbs":44}'
  python3 pulse_update.py --date 2026-11-14 --set steps=8421 activeCal=512 weight=229.8 bodyFat=31.2 muscle=33.5 bmi=33.1
  # Sleep & heart (fd-v2.2; minutes, %, bpm, ms, breaths/min). Stored on the day the sleep ended.
  python3 pulse_update.py --date 2026-12-09 --set sleepMin=432 deepMin=68 remMin=102 coreMin=240 awakeMin=22 sleepStart=2026-12-08T22:41:00-07:00 sleepEnd=2026-12-09T06:15:00-07:00 spo2Avg=96 spo2Min=91 restingHr=58 hrv=44 respRate=14.6
  # Apple Fitness Summary screenshot: Move cal -> activeCal, Exercise min, Stand hrs, Steps, Step Distance mi
  python3 pulse_update.py --date 2026-11-14 --set activeCal=679 exerciseMin=18 standHrs=15 steps=8535 distanceMi=3.39
  python3 pulse_update.py --date 2026-11-14 --status needs-info --note "Was the shake made with milk or water?"
  python3 pulse_update.py --weight 2026-11-15 229.6        # weigh-in only
  python3 pulse_update.py --show 2026-11-14                # print a day, no changes
  python3 pulse_update.py --clear-day 2026-11-14           # remove Pulse's data for a day
Flags: --no-push (write + commit only), --no-git (write file only), --status reviewed|in-review|needs-info|submitted.
Totals are recomputed from entries unless you pass "totals" yourself. Writing entries/totals sets status "reviewed"
unless --status is given. Standard library only.
"""
import argparse, json, os, subprocess, sys, time

# Since fd-v1.5 Pulse's data lives in the PRIVATE repo DanielO3222/fuel-data, cloned at /workspace/fuel-data.
# Override with --log PATH or env FUEL_LOG (the repo is the git checkout that contains that file).
# fd-v2.0: --profile eduardo writes Eduardo's private repo (/workspace/fuel-eduardo) ONLY if his consent flag is on.
PROFILE = sys.argv[sys.argv.index("--profile") + 1] if "--profile" in sys.argv else "odisus"
DATA_DIR = (os.environ.get("FUEL_EDUARDO_DIR", "/workspace/fuel-eduardo") if PROFILE == "eduardo" else os.environ.get("FUEL_DATA_DIR", "/workspace/fuel-data"))
LOG = (os.environ.get("FUEL_LOG") if PROFILE != "eduardo" else None) or os.path.join(DATA_DIR, "log.json")
if "--log" in sys.argv: LOG = sys.argv[sys.argv.index("--log") + 1]
LOG = os.path.abspath(LOG)
REPO = subprocess.run(["git", "-C", os.path.dirname(LOG), "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip() or os.path.dirname(LOG)
REL = os.path.relpath(LOG, REPO)
NUM = ["weight", "bmi", "bodyFat", "muscle", "steps", "activeCal", "exerciseMin", "distanceMi", "standHrs"]
# fd-v2.2 sleep & heart (Dan). Sleep is stored on the day it ended.
SLEEP = ["sleepMin", "deepMin", "remMin", "coreMin", "awakeMin", "spo2Avg", "spo2Min", "restingHr", "hrv", "respRate", "walkingHr", "breathingDist"]
TIMES = ["sleepStart", "sleepEnd"]   # ISO strings
APNEA_NUM = ["stopBang"]                          # fd-v2.3: STOP-BANG score 0-8
APNEA_STR = ["stopBangRisk", "stopBangDate"]      # low|intermediate|high, ISO date
MICROS = ("fiber", "addedSugar", "satFat", "sodium")

def git(*a, check=True):
    # push auth comes from the box's git config (gh auth git-credential for github.com)
    cmd = ["git", "-C", REPO, "-c", "user.name=DanielO3222", "-c", "user.email=odisus@mail.grokbot.com", *a]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if check and r.returncode: sys.exit(f"git {a[0]} failed: {r.stderr.strip()[-400:]}")
    return r

def now(): return time.strftime("%Y-%m-%dT%H:%M:%S") + (lambda z: z[:3] + ":" + z[3:])(time.strftime("%z"))
def load():
    with open(LOG, encoding="utf-8") as f: d = json.load(f)
    d.setdefault("days", {}); d.setdefault("weights", []); return d
def save(d):
    d["updated"] = now()
    with open(LOG, "w", encoding="utf-8") as f: json.dump(d, f, indent=1, ensure_ascii=False); f.write("\n")
def num(v):
    v = float(v); return int(v) if v.is_integer() else round(v, 2)
def totals(es):
    t = {k: 0 for k in ("calories", "protein", "fat", "carbs")}
    ms = {}
    for e in es:
        for k in t:
            try: t[k] += float(e.get(k) or 0)
            except (TypeError, ValueError): pass
        for k in MICROS:
            if e.get(k) is not None and e.get(k) != "":
                try: ms[k] = ms.get(k, 0) + float(e[k])
                except (TypeError, ValueError): pass
    out = {k: num(v) for k, v in t.items()}
    for k, v in ms.items(): out[k] = num(v)
    return out
def set_weight(d, date, lb):
    d["weights"] = [w for w in d["weights"] if w.get("date") != date] + [{"date": date, "lb": num(lb)}]
    d["weights"].sort(key=lambda w: w["date"])
def parse_json(s):
    return json.load(open(s, encoding="utf-8")) if os.path.exists(s) else json.loads(s)

def consent_ok():
    try:
        with open(os.path.join(REPO, "pulse-consent.json"), encoding="utf-8") as f: return json.load(f).get("allowed") is True
    except (OSError, ValueError): return False

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--date"); ap.add_argument("--json"); ap.add_argument("--add-entry", action="append", default=[])
    ap.add_argument("--set", nargs="+", default=[]); ap.add_argument("--note"); ap.add_argument("--status")
    ap.add_argument("--weight", nargs=2, metavar=("DATE", "LB")); ap.add_argument("--show"); ap.add_argument("--clear-day")
    ap.add_argument("--no-push", action="store_true"); ap.add_argument("--no-git", action="store_true")
    ap.add_argument("-m", "--message"); ap.add_argument("--log", help="log.json path (default /workspace/fuel-data/log.json)")
    ap.add_argument("--profile", choices=["odisus", "eduardo"], default="odisus", help="eduardo = DanielO3222/fuel-eduardo, needs his consent flag")
    a = ap.parse_args()
    if a.show:
        if PROFILE == "eduardo" and not consent_ok(): sys.exit("Eduardo has not allowed Pulse to see his log.")
        d = load(); print(json.dumps(d["days"].get(a.show, {}), indent=1)); return 0
    if not a.no_git: git("pull", "--rebase", "--autostash", "-q", check=False)
    if PROFILE == "eduardo" and not consent_ok(): sys.exit("Eduardo has not allowed Pulse to see his log (pulse-consent.json allowed != true). Race progress only.")
    d = load(); date = a.date or (a.weight[0] if a.weight else None) or a.clear_day
    if not date: ap.error("need --date (or --weight / --clear-day)")
    if a.clear_day:
        d["days"].pop(date, None); d["weights"] = [w for w in d["weights"] if w.get("date") != date or w.get("date") == d.get("start", {}).get("date")]
        msg = a.message or f"Fuel: clear {date}"
    else:
        day = d["days"].setdefault(date, {}); touched_food = False
        if a.json:
            j = parse_json(a.json)
            for k, v in j.items(): day[k] = v
            touched_food = "entries" in j or "totals" in j
            if "entries" in j and "totals" not in j: day.pop("totals", None)
        for e in a.add_entry:
            day.setdefault("entries", []).append(parse_json(e)); touched_food = True; day.pop("totals", None)
        for kv in a.set:
            k, _, v = kv.partition("=")
            if k in NUM or k in SLEEP:
                day[k] = None if v == "" else num(v)
            elif k in TIMES or k in APNEA_STR:
                if k == "stopBangRisk" and v and v.lower() not in ("low", "intermediate", "high"):
                    sys.exit("--set stopBangRisk: use low, intermediate or high")
                day[k] = None if v == "" else (v.lower() if k == "stopBangRisk" else v)
            elif k in APNEA_NUM:
                if v == "": day[k] = None
                else:
                    n = num(v)
                    if not (0 <= n <= 8): sys.exit("--set stopBang: must be 0-8")
                    day[k] = n
            elif k in MICROS:
                day.setdefault("totals", {})[k] = None if v == "" else num(v)
                if day["totals"][k] is None: day["totals"].pop(k, None)
            else:
                sys.exit(f"--set: unknown field {k} (use {', '.join(NUM + SLEEP + TIMES + APNEA_NUM + APNEA_STR + list(MICROS))})")
        if a.note is not None: day["pulseNote"] = a.note
        if a.weight: day["weight"] = num(a.weight[1])
        if day.get("entries") and not day.get("totals"): day["totals"] = totals(day["entries"])
        elif day.get("entries") and isinstance(day.get("totals"), dict):
            # If --set set micro totals before/after entries, ensure core macro totals exist too
            if not any(k in day["totals"] for k in ("calories", "protein", "fat", "carbs")):
                day["totals"] = {**totals(day["entries"]), **day["totals"]}
        if a.status: day["status"] = a.status
        elif touched_food: day["status"] = "reviewed"
        if day.get("status") == "reviewed": day["reviewedAt"] = now()
        if isinstance(day.get("weight"), (int, float)): set_weight(d, date, day["weight"])
        msg = a.message or f"Fuel: Pulse update {date}"
    save(d)
    print(json.dumps(d["days"].get(date, {}), indent=1))
    if a.no_git: return 0
    git("add", REL)
    r = git("commit", "-q", "-m", msg, "--", REL, check=False)
    if r.returncode and "nothing to commit" in (r.stdout + r.stderr): print("No change to commit."); return 0
    if r.returncode: sys.exit("commit failed: " + r.stderr.strip()[-300:])
    if a.no_push: print("Committed (not pushed)."); return 0
    if git("push", "-q", "origin", "HEAD:main", check=False).returncode:
        git("pull", "--rebase", "--autostash", "-q"); git("push", "-q", "origin", "HEAD:main")
    print("Pushed to " + REPO + ". The app shows it on its next refresh (open, foreground, every 2 min, or Settings > Refresh).")
    return 0

if __name__ == "__main__":
    sys.exit(main())

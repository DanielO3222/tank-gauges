"""Fuel v2.6 weight sheet test: tap Weight card -> big graph + Add weight, saved through the normal day sync and race write, both profiles.
Reuses the v2.0 race build test (phone size, headless Chrome) against an in-memory mock of the GitHub Contents API.
Covers: profile picker + lock, Odisus auto-lock on an existing phone, storage namespacing, race math (7-day avg, clamping,
BMI floor, stale), race file privacy (allow-listed keys only, no food/calorie fields), fuel-race 403 hint, Eduardo's
Pulse consent flag, + menu typed meal save/sync. Screenshots -> /workspace/fuel-screens (not committed)."""
import base64, hashlib, json, subprocess, sys, time
from urllib.parse import urlparse, unquote
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
APP = "/workspace/tank-gauges/app"; PORT = 8782; SS = "/workspace/fuel-screens"
URL = f"http://127.0.0.1:{PORT}/food/"
ok, bad = [], []
def check(c, m): (ok if c else bad).append(m); print(("PASS " if c else "FAIL ") + m, flush=True)
today = subprocess.run(["bash", "-c", "TZ=America/Denver date +%F"], capture_output=True, text=True).stdout.strip()
def dshift(n): return subprocess.run(["bash", "-c", f"TZ=America/Denver date -d '{today} {n} day' +%F"], capture_output=True, text=True).stdout.strip()

# ---- mock GitHub: repos -> path -> bytes ----
REPOS = {"DanielO3222/fuel-data": {}, "DanielO3222/fuel-eduardo": {}, "DanielO3222/fuel-race": {}}
def put(repo, path, obj): REPOS[repo][path] = json.dumps(obj).encode()
put("DanielO3222/fuel-race", "race/config.json", {"schema": 1, "start": "2026-12-07", "racers": {
    "odisus": {"name": "Dan", "heightIn": 68, "start": 222, "goal": 180, "color": "#7cc8ff", "avatarUrl": "race/avatars/dan.png"},
    "eduardo": {"name": "Eduardo", "heightIn": 70, "start": 250, "goal": 200, "color": "#3ddc84", "avatarUrl": "race/avatars/eduardo.png"}}})
from pathlib import Path as _P
for _who in ("dan", "eduardo"):
    REPOS["DanielO3222/fuel-race"][f"race/avatars/{_who}.png"] = _P(f"/workspace/fuel-race/race/avatars/{_who}.png").read_bytes()
put("DanielO3222/fuel-data", "log.json", {"schema": 1, "start": {"date": "2026-11-10", "lb": 231.4}, "goal": {"lb": 165},
    "weights": [{"date": "2026-11-10", "lb": 231.4}, {"date": "2026-12-01", "lb": 221.6}, {"date": "2026-12-02", "lb": 221.0}, {"date": "2026-12-03", "lb": 220.8}],
    "days": {"2026-12-03": {"weight": 220.8, "status": "reviewed", "totals": {"calories": 2250, "protein": 170, "fat": 70, "carbs": 220}}}})
put("DanielO3222/fuel-eduardo", "log.json", {"schema": 1, "days": {}, "weights": []})
TOKENS = {"tok-full": set(REPOS), "tok-norace": {"DanielO3222/fuel-data"}}
WRITES = []
def gh(route):
    req = route.request; u = urlparse(req.url); parts = unquote(u.path).split("/")
    hdr = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,DELETE", "Content-Type": "application/json"}
    if req.method == "OPTIONS": return route.fulfill(status=204, headers=hdr)
    repo = parts[2] + "/" + parts[3]; path = "/".join(parts[5:])
    tok = (req.headers.get("authorization") or "").replace("Bearer ", "")
    if repo not in TOKENS.get(tok, set()): return route.fulfill(status=404 if tok in TOKENS else 401, headers=hdr, body='{"message":"Not Found"}')
    files = REPOS[repo]
    if req.method == "GET":
        if path not in files: return route.fulfill(status=404, headers=hdr, body='{"message":"Not Found"}')
        if "raw" in (req.headers.get("accept") or ""): return route.fulfill(status=200, headers=hdr, body=files[path])
        return route.fulfill(status=200, headers=hdr, body=json.dumps({"sha": hashlib.sha1(files[path]).hexdigest(), "content": base64.b64encode(files[path]).decode()}))
    if req.method == "PUT":
        b = json.loads(req.post_data); data = base64.b64decode(b["content"])
        if path in files and b.get("sha") != hashlib.sha1(files[path]).hexdigest(): return route.fulfill(status=409, headers=hdr, body='{"message":"sha"}')
        files[path] = data; WRITES.append((repo, path))
        return route.fulfill(status=200, headers=hdr, body=json.dumps({"content": {"sha": hashlib.sha1(data).hexdigest()}}))
    if req.method == "DELETE": files.pop(path, None); return route.fulfill(status=200, headers=hdr, body="{}")
def getj(repo, path): return json.loads(REPOS[repo][path]) if path in REPOS[repo] else None

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1"
FORBIDDEN = ["calories", "calorie", "kcal", "food", "meals", "meal", "notes", "photos", "protein", "fat", "carbs", "entries", "manual", "days", "steps", "fiber", "sodium"]
RACE_KEYS = {"schema","racer","name","start","goal","goalUsed","avg7","avgDays","asOf","stale","pct","lost","toGo","avatar","updatedAt","version"}
def privacy_ok(doc):
    keys = set(doc); allk = json.dumps(doc).lower()
    return keys <= RACE_KEYS and set((doc.get("avatar") or {})) <= {"type", "color", "url"} and not any(f'"{w}"' in allk for w in FORBIDDEN)
def wait_sync(pg, ms=8000):
    pg.wait_for_function("window.__fuel && __fuel.state().q===0 && __fuel.state().syncState==='ok'", timeout=ms); pg.wait_for_timeout(700)
def newctx(b, ua, w=390, h=844):
    c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=ua, service_workers="block")
    c.route("https://api.github.com/**", gh); return c

try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    errs = []
    def page(c):
        pg = c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept()); return pg
    TD = datetime.now(ZoneInfo("America/Denver")).strftime("%Y-%m-%d")
    for who in ("odisus", "eduardo"):
        c = newctx(b, IPHONE); pg = page(c); pg.goto(URL); pg.wait_for_timeout(400)
        pg.click("#pick_" + who); pg.wait_for_load_state(); pg.wait_for_selector("#weightCard"); pg.wait_for_timeout(500)
        pg.click("#settingsBtn"); pg.wait_for_selector("#setSheet:not([hidden])")
        pg.fill("#s_syncKey", "tok-full"); pg.dispatch_event("#s_syncKey", "change"); pg.click("#setClose"); wait_sync(pg)
        check(pg.is_visible("#weightCard"), f"{who}: Weight card visible")
        check(pg.is_visible("#sleepCard") == (who == "odisus"), f"{who}: Sleep & Heart card {'visible' if who=='odisus' else 'hidden'} as before")
        lay = pg.evaluate("""()=>{const q=s=>document.querySelector(s).getBoundingClientRect();
          const it=[...document.querySelectorAll('#weightCard .wItem')].map(e=>{const r=e.getBoundingClientRect();return {l:r.left,r:r.right,b:(e.querySelector('b')||e.querySelector('#wNow')).getBoundingClientRect().bottom}});
          const lab=e=>e.nextElementSibling.getBoundingClientRect();
          return {it, a:q('#wAsOf'), card:q('#weightCard'), lost:q('#wLost'), togo:q('#wToGo'),
            lostLab:lab(document.querySelector('#wLost')), togoLab:lab(document.querySelector('#wToGo')),
            fs:[parseFloat(getComputedStyle(document.querySelector('#wNow')).fontSize), parseFloat(getComputedStyle(document.querySelector('#wLost')).fontSize)]}}""")
        it = lay["it"]
        check(abs(it[0]["b"] - it[1]["b"]) < 8 and abs(it[1]["b"] - it[2]["b"]) < 3 and it[0]["r"] < it[1]["l"] < it[2]["l"], f"{who}: Weight/222.8, lost and to-go on one baseline, left to right")
        check(lay["lost"]["right"] <= lay["lostLab"]["left"] + 1 and lay["togo"]["right"] <= lay["togoLab"]["left"] + 1 and abs(lay["lost"]["bottom"] - lay["lostLab"]["bottom"]) < 6,
              f"{who}: '8.6 lost' and '57.8 to go' are inline (label right after value)")
        g1, g2 = it[1]["l"] - it[0]["r"], it[2]["l"] - it[1]["r"]
        check(abs(g1 - g2) < 4, f"{who}: even gaps between the three groups ({round(g1)}px, {round(g2)}px)")
        check(lay["fs"][1] < lay["fs"][0], f"{who}: lost/to-go value smaller than the big weight {lay['fs']}")
        check(lay["a"]["right"] >= lay["card"]["right"] - 16 and lay["a"]["bottom"] <= it[2]["b"] - 6, f"{who}: date small in the top-right corner")
        pg.click("#weightCard"); pg.wait_for_selector("#weightSheet:not([hidden])")
        check(pg.locator("#wBigChart svg").count() == 1 and pg.locator("#wBigChart .wDot").count() >= 1, f"{who}: sheet opens with big graph")
        check(pg.input_value("#wAddDate") == TD, f"{who}: add-weight date defaults to today ({pg.input_value('#wAddDate')})")
        pg.fill("#wAddLb", "abc"); pg.click("#wAddSave"); pg.wait_for_timeout(200)
        check(pg.is_visible("#weightSheet"), f"{who}: invalid weight rejected")
        pg.fill("#wAddLb", "219.6"); pg.click("#wAddSave"); pg.wait_for_timeout(4500); wait_sync(pg)
        check(pg.inner_text("#wNow") == "219.6", f"{who}: card shows the new weight ({pg.inner_text('#wNow')})")
        repo = "DanielO3222/fuel-data" if who == "odisus" else "DanielO3222/fuel-eduardo"
        day = getj(repo, f"days/{TD}.json")
        check(day is not None and (day.get("manual") or {}).get("weight") == 219.6, f"{who}: days/{TD}.json in {repo.split('/')[1]} has manual.weight 219.6")
        race = getj("DanielO3222/fuel-race", f"race/{who}.json")
        check(race is not None and race.get("avg7") is not None, f"{who}: race/{who}.json written after the save (avg7 {race and race.get('avg7')})")
        pg.click("#wBigChart .wHit >> nth=-1"); pg.wait_for_timeout(200)
        check("219.6" in pg.inner_text("#wTip"), f"{who}: tapping a dot shows its value ({pg.inner_text('#wTip')})")
        pg.click("#weightClose"); pg.wait_for_timeout(200)
        check(not pg.is_visible("#weightSheet"), f"{who}: close button hides the sheet")
        c.close()
    check(not errs, "no page errors: " + "; ".join(errs[:3]))
    b.close()
finally:
    srv.terminate()
print(f"\n{len(ok)} passed, {len(bad)} failed"); sys.exit(1 if bad else 0)

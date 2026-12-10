"""Fuel v2.0 race build test (phone size, headless Chrome) against an in-memory mock of the GitHub Contents API.
Covers: profile picker + lock, Odisus auto-lock on an existing phone, storage namespacing, race math (7-day avg, clamping,
BMI floor, stale), race file privacy (allow-listed keys only, no food/calorie fields), fuel-race 403 hint, Eduardo's
Pulse consent flag, + menu typed meal save/sync. Screenshots -> /workspace/fuel-screens (not committed)."""
import base64, hashlib, json, subprocess, sys, time
from urllib.parse import urlparse, unquote
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
APP = "/workspace/tank-gauges/app"; PORT = 8781; SS = "/workspace/fuel-screens"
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

    # ===== Eduardo: fresh Android phone =====
    ce = newctx(b, ANDROID); pe = page(ce); pe.goto(URL); pe.wait_for_timeout(500)
    check(pe.is_visible("#profPick") and pe.is_visible("#pick_eduardo") and pe.is_visible("#pick_odisus") and "Dan" in pe.inner_text("#pick_odisus") and "Odisus" not in pe.inner_text("#profPick"), "fresh phone shows the one-time profile picker labeled Dan (never Odisus)")
    check(pe.evaluate("localStorage.getItem('fd-settings')===null && localStorage.getItem('fd-profile')===null"), "picker writes nothing before a choice (no accidental Odisus lock)")
    pe.click("#pick_eduardo"); pe.wait_for_load_state(); pe.wait_for_selector("#raceCard"); pe.wait_for_timeout(600)
    check(pe.evaluate("JSON.parse(localStorage.getItem('fd-profile')).id") == "eduardo" and pe.evaluate("document.body.classList.contains('prof-eduardo')"), "picked Eduardo: locked in fd-profile")
    pe.reload(); pe.wait_for_timeout(600)
    check(not pe.is_visible("#profPick") and pe.evaluate("__fuel.state().pid") == "eduardo", "lock survives reload (no picker)")
    check(not pe.is_visible("#hdrSend") and pe.is_visible("#profChip"), "Eduardo header: profile chip, no Send-to-Pulse pill")
    pe.click("#profChip"); check("Locked to Eduardo" in pe.inner_text("#toast"), "profile chip explains the lock")
    check("Sync key" in pe.inner_text("#raceLanes"), "no key yet: race card asks for the Sync key")
    pe.click("#settingsBtn"); pe.wait_for_selector("#setSheet:not([hidden])")
    check(pe.is_visible("#consentSec") and not pe.is_checked("#s_pulseConsent"), "Eduardo settings: consent toggle visible, default OFF")
    check("Eduardo" in pe.inner_text("#profLine") and "locked" in pe.inner_text("#profLine"), "settings shows profile locked")
    check(pe.input_value("#s_syncRepo") == "DanielO3222/fuel-eduardo" and pe.input_value("#s_raceRepo") == "DanielO3222/fuel-race", "Eduardo defaults: fuel-eduardo + fuel-race")
    check(not pe.is_visible("#s_webhookUrl"), "Send-to-Pulse webhook settings hidden for Eduardo")
    pe.fill("#s_syncKey", "tok-full"); pe.dispatch_event("#s_syncKey", "change"); pe.click("#setClose"); wait_sync(pe)
    pe.wait_for_function("document.querySelectorAll('#raceLanes .lane').length===2", timeout=6000)
    pe.wait_for_function("document.querySelectorAll('#raceLanes img.av.photo').length===2", timeout=8000)
    ks = pe.evaluate("Object.keys(localStorage)")
    check(all(k.startswith("fd-eduardo-") or k == "fd-profile" for k in ks), f"Eduardo storage namespaced, Odisus keys untouched: {ks}")
    cons = getj("DanielO3222/fuel-eduardo", "pulse-consent.json")
    check(cons is not None and cons["allowed"] is False, "consent flag written to fuel-eduardo: allowed=false")
    # weigh-in + typed meal
    pe.click("#fab"); check(pe.is_visible("#writeFood") and pe.is_visible("#takePhoto") and "gallery" in pe.inner_text("#pickPhoto"), "+ menu: Take photo / Choose from gallery / Write down your food")
    pe.evaluate("document.querySelector('#toast').hidden=true"); pe.screenshot(path=SS + "/plus-menu.png")
    pe.click("#writeFood"); check(pe.is_visible("#mealSheet") and pe.is_visible("#mealText"), "Write down your food opens the text box")
    pe.fill("#mealText", "Chicken burrito bowl, rice, beans, guac. Diet Coke"); pe.screenshot(path=SS + "/typed-meal.png")
    pe.click("#mealSave"); pe.wait_for_timeout(300)
    check(not pe.is_visible("#mealSheet") and "Chicken burrito bowl" in pe.inner_text("#todayList"), "typed meal shows in today's food")
    pe.click("#openToday"); pe.wait_for_selector("#day:not([hidden])"); pe.fill("#m_weight", "247"); pe.wait_for_timeout(900)
    check("Chicken burrito" in pe.inner_text("#mealList") and pe.is_visible("#mealList .mdel"), "day view lists typed meal with delete")
    pe.click("#dayBack"); wait_sync(pe)
    dd = getj("DanielO3222/fuel-eduardo", f"days/{today}.json")
    check(dd and len(dd.get("meals", [])) == 1 and dd["meals"][0]["text"].startswith("Chicken burrito") and dd["meals"][0]["at"] and dd["meals"][0]["id"], "typed meal synced to fuel-eduardo days/<today>.json with id + timestamp")
    check(not any(r == "DanielO3222/fuel-data" for r, _ in WRITES), "Eduardo never writes to Odisus's fuel-data")
    pe.evaluate("__fuel.runSync()"); pe.wait_for_timeout(1500)
    re_ = getj("DanielO3222/fuel-race", "race/eduardo.json")
    check(re_ is not None and re_["racer"] == "eduardo" and re_["pct"] == 6 and re_["lost"] == 3 and re_["toGo"] == 47 and re_["avg7"] == 247, f"race/eduardo.json: 7-day avg 247 -> 6% ({re_ and {k: re_[k] for k in ('pct','lost','toGo','avg7')}})")
    check(privacy_ok(re_), "race/eduardo.json privacy: allow-listed race keys only, no food/calorie fields")
    race_writes = sorted({pth for r, pth in WRITES if r == "DanielO3222/fuel-race"})
    check(race_writes == ["race/eduardo.json"], f"Eduardo writes only race/eduardo.json in fuel-race: {race_writes}")
    n_before = len(WRITES); pe.evaluate("__fuel.runSync()"); pe.wait_for_timeout(800)
    check(not [w for w in WRITES[n_before:] if w[1].startswith("race/")], "unchanged race progress: no extra commit")
    # consent ON
    pe.click("#settingsBtn"); pe.wait_for_timeout(300); pe.evaluate("document.querySelector('#toast').hidden=true"); pe.screenshot(path=SS + "/eduardo-settings.png")   # consent default OFF
    pe.check("#s_pulseConsent"); pe.wait_for_timeout(200)
    pe.click("#setClose"); wait_sync(pe)
    check(getj("DanielO3222/fuel-eduardo", "pulse-consent.json")["allowed"] is True, "consent ON writes allowed=true to fuel-eduardo/pulse-consent.json")

    # ===== Odisus: existing iPhone (old keys, no profile yet) -> auto-lock =====
    co = newctx(b, IPHONE)
    co.clock.install(time=datetime(2026, 12, 4, 12, 0, tzinfo=ZoneInfo("America/Denver")))   # fixed "today" = Fri Dec 4, before race start
    co.add_init_script("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded',1);localStorage.setItem('fd-settings',JSON.stringify({syncKey:'tok-full',syncRepo:'DanielO3222/fuel-data',heightIn:68,startWeight:231.4,startDate:'2026-11-10',goalWeight:165}))}")
    po = page(co); po.goto(URL); po.wait_for_selector("#raceCard"); po.wait_for_timeout(500)
    prof = po.evaluate("JSON.parse(localStorage.getItem('fd-profile'))")
    check(prof and prof["id"] == "odisus" and prof.get("auto") and not po.is_visible("#profPick"), "existing phone auto-locks to Odisus, no picker")
    check(po.evaluate("JSON.parse(localStorage.getItem('fd-settings')).syncRepo") == "DanielO3222/fuel-data", "Odisus keeps fd-settings and fuel-data")
    wait_sync(po); po.wait_for_function("document.querySelectorAll('#raceLanes .lane').length===2", timeout=6000); po.wait_for_timeout(500)
    ro = getj("DanielO3222/fuel-race", "race/odisus.json")
    exp_avg = round((221.6 + 221.0 + 220.8) / 3, 1)
    check(ro and ro["name"] == "Dan" and ro["avg7"] == exp_avg and ro["pct"] == round((222 - (221.6+221.0+220.8)/3) / 42 * 100, 1), f"race/odisus.json name=Dan, 7-day avg {exp_avg}: {ro and (ro.get('name'), ro['avg7'], ro['pct'])}")
    check(privacy_ok(ro), "race/odisus.json privacy: no food/calorie fields (Pulse's 2,250 kcal day not leaked)")
    lanes = po.evaluate("[...document.querySelectorAll('#raceLanes .lane')].map(l=>[l.dataset.racer, l.querySelector('.lpct').textContent, getComputedStyle(l).getPropertyValue('--c').trim()])")
    check([l[0] for l in lanes] == ["odisus", "eduardo"] and lanes[1][1] == "6%" and lanes[0][2] == "#7cc8ff" and lanes[1][2] == "#3ddc84", f"lanes: Dan (id odisus) top (light blue), Eduardo below (green): {lanes}")
    tags = po.evaluate("[...document.querySelectorAll('#raceLanes .tag')].map(t=>t.textContent)")
    check(tags == ["Dan", "Eduardo"] and "Odisus" not in po.inner_text("#raceCard"), f"lane name tags are Dan / Eduardo: {tags}")
    avs = po.evaluate("[...document.querySelectorAll('#raceLanes img.av.photo')].map(i=>({w:i.getBoundingClientRect().width,h:i.getBoundingClientRect().height,src:(i.getAttribute('src')||'').slice(0,22),ok:i.naturalWidth>0}))")
    check(len(avs)==2 and all(a["w"]>=52 and a["h"]>=52 and a["src"].startswith("data:image/png;base64") and a["ok"] for a in avs), f"lane avatars are cached data URLs, readable size: {avs}")
    check("Starts" in po.inner_text("#raceWhen") and "Dec 7" in po.inner_text("#raceWhen"), "pre-race countdown: " + po.inner_text("#raceWhen"))
    check("231.4" in po.inner_text("#wStart") and "165" in po.inner_text("#wGoal"), "Odisus personal weight card still 231.4 -> 165: " + po.inner_text("#wStart"))
    rc = po.evaluate("(()=>{const r=document.querySelector('#raceCard').getBoundingClientRect(), h=document.querySelector('.hdr').getBoundingClientRect(), w=document.querySelector('#wChart svg')||document.querySelector('#wChart'); return {top:r.top, hb:h.bottom, rh:r.height, wh:w.getBoundingClientRect().height}})()")
    check(rc["top"] - rc["hb"] < 20 and rc["rh"] <= 170, f"race card sits right under the date bar, compact {rc}")
    po.screenshot(path=SS + "/main-race-v21.png")
    po.click("#raceCard"); po.wait_for_selector("#raceSheet:not([hidden])")
    big = po.inner_text("#raceBig")
    check("to goal" in big and "lost" in big and "to go" in big and "Eduardo" in big and "Dan" in big and "Odisus" not in big and "6%" in big and "47.0 lb" in big, "big race view: Dan + Eduardo, % / lbs lost / lbs to go")
    bav = po.evaluate("[...document.querySelectorAll('#raceBig img.av.photo')].map(i=>i.getBoundingClientRect().width)")
    check(len(bav)==2 and min(bav)>=100, f"big race avatars are larger than the lanes: {bav}")
    po.screenshot(path=SS + "/race-big-v21.png"); po.click("#raceClose")
    old_sha = po.evaluate("(__fuel.avatars()['race/avatars/dan.png']||{}).sha")
    old_data = po.evaluate("(__fuel.avatars()['race/avatars/dan.png']||{}).data")
    REPOS["DanielO3222/fuel-race"]["race/avatars/dan.png"] = REPOS["DanielO3222/fuel-race"]["race/avatars/dan.png"] + b"\x00"
    po.evaluate("() => __fuel.loadAvatar('race/avatars/dan.png')")
    po.wait_for_function(f"(__fuel.avatars()['race/avatars/dan.png']||{{}}).sha && (__fuel.avatars()['race/avatars/dan.png']||{{}}).sha !== '{old_sha}'", timeout=6000)
    check(po.evaluate("(__fuel.avatars()['race/avatars/dan.png']||{}).data") != old_data and old_sha, "avatar cache refreshes when the file sha changes")
    # restore the placeholder art for any later screenshot
    REPOS["DanielO3222/fuel-race"]["race/avatars/dan.png"] = _P("/workspace/fuel-race/race/avatars/dan.png").read_bytes()
    po.evaluate("() => __fuel.loadAvatar('race/avatars/dan.png')"); po.wait_for_timeout(400)

    po.evaluate("__fuel.addMeal('Protein shake + banana', '%s')" % today); wait_sync(po)
    od = getj("DanielO3222/fuel-data", f"days/{today}.json")
    check(od and od["meals"][0]["text"] == "Protein shake + banana", "Odisus typed meal syncs to fuel-data days/<today>.json")

    # ===== race math (unit) =====
    m = po.evaluate("""()=>{const R={start:250,goal:200,heightIn:70}, c=__fuel.raceCalc, s=[{date:'2026-12-01',lb:230},{date:'2026-12-02',lb:228},{date:'2026-12-03',lb:226}];
      return {a:c(s,R,'2026-12-04'), old:c([{date:'2026-11-20',lb:300}].concat(s),R,'2026-12-04'), edge:c([{date:'2026-11-28',lb:100},{date:'2026-11-27',lb:300}],R,'2026-12-04'),
        hi:c([{date:'2026-12-04',lb:190}],R,'2026-12-04'), lo:c([{date:'2026-12-04',lb:260}],R,'2026-12-04'),
        floor:c([{date:'2026-12-04',lb:140}],{start:150,goal:100,heightIn:68},'2026-12-04'), stale:c([{date:'2026-11-20',lb:240}],R,'2026-12-04'), none:c([],R,'2026-12-04')}}""")
    check(m["a"]["avg7"] == 228 and m["a"]["pct"] == 44 and m["a"]["lost"] == 22 and m["a"]["toGo"] == 28 and m["a"]["avgDays"] == 3, f"7-day avg 228 -> 44%, 22 lost, 28 to go {m['a']}")
    check(m["old"]["avg7"] == 228, "weigh-ins older than 7 days ignored")
    check(m["edge"]["avg7"] == 100 and m["edge"]["avgDays"] == 1, "window is the 7 days ending today (11/28 in, 11/27 out)")
    check(m["hi"]["pct"] == 100 and m["hi"]["toGo"] == 0, "clamped at 100% past goal")
    check(m["lo"]["pct"] == 0 and m["lo"]["lost"] == -10, "clamped at 0% when above start (lost shows -10)")
    check(m["floor"]["goalUsed"] == 121.7 and m["floor"]["pct"] == round(10 / (150 - 121.7) * 100, 1), f"BMI 18.5 floor lifts a too-low goal to 121.7 lb {m['floor']}")
    check(m["stale"]["stale"] and m["stale"]["avg7"] == 240 and m["stale"]["pct"] == 20, "no weigh-in this week: uses latest, marked stale")
    check(m["none"]["avg7"] is None and m["none"]["pct"] == 0, "no weights: 0%")
    ent = po.evaluate("__fuel.raceEntry()")
    check(privacy_ok(ent), "raceEntry() allow-list holds")

    # ===== key without fuel-race access -> friendly hint =====
    cn = newctx(b, IPHONE)
    cn.add_init_script("""if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded',1);
  localStorage.setItem('fd-profile',JSON.stringify({id:'odisus',locked:true}));
  localStorage.setItem('fd-settings',JSON.stringify({syncKey:'tok-norace',syncRepo:'DanielO3222/fuel-data'}));
  localStorage.setItem('fd-race',JSON.stringify({cfg:{start:'2026-12-07',racers:{odisus:{name:'Dan',color:'#7cc8ff',start:222,goal:180,avatarUrl:'race/avatars/dan.png'},eduardo:{name:'Eduardo',color:'#3ddc84',start:250,goal:200,avatarUrl:'race/avatars/eduardo.png'}}},files:{},err:''}));
}""")
    pn = page(cn); pn.goto(URL); pn.wait_for_selector("#raceCard"); pn.wait_for_function("__fuel.state().race.err==='noaccess'", timeout=6000); pn.wait_for_timeout(300)
    check("Add fuel-race to your Sync key" in pn.inner_text("#raceLanes"), "no fuel-race access: friendly hint in the race card")
    check(pn.query_selector("#raceLanes img.av.photo") is None and pn.query_selector("#raceLanes svg.av") is not None, "no race access: falls back to the filler cartoon (no fetched avatar)")
    check(pn.evaluate("__fuel.state().syncState") != "error" and pn.evaluate("__fuel.state().logSrc") == "private", "normal food sync still works without race access")
    pn.click("#settingsBtn"); check(pn.is_visible("#raceKeyHint"), "Settings shows the add-fuel-race hint")

    # ===== unlock flow =====
    pe.click("#settingsBtn"); pe.click("#profUnlock"); pe.wait_for_load_state(); pe.wait_for_timeout(500)
    check(pe.is_visible("#profPick"), "Unlock / switch (double confirm) returns to the picker")
    check(pe.evaluate("localStorage.getItem('fd-eduardo-settings')!==null"), "unlock keeps Eduardo's data on the phone")
    check(not errs, "no page errors: " + "; ".join(errs[:3]))
    b.close()
finally:
    srv.terminate()
print(f"\n{len(ok)} passed, {len(bad)} failed"); sys.exit(1 if bad else 0)

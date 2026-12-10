"""Fuel fd-v2.2 Sleep & Heart test (390x844, local fixture log; never touches the real fuel-data).
Checks: Dan sees the row with sample data, missing values show —, breathing dist. only if present, tap opens 7-day trend,
merge prefers phone manual but falls back to Pulse, Eduardo's UI has no row. Screenshots -> /workspace/fuel-screens/*-v22? no: sleep-row.png / sleep-trend.png."""
import json, subprocess, sys, time
from playwright.sync_api import sync_playwright
APP = "/workspace/tank-gauges/app"; PORT = 8796; SS = "/workspace/fuel-screens"
ok, bad = [], []
def check(c, m): (ok if c else bad).append(m); print(("PASS " if c else "FAIL ") + m, flush=True)
today = subprocess.run(["bash", "-c", "TZ=America/Denver date +%F"], capture_output=True, text=True).stdout.strip()
def dshift(n): return subprocess.run(["bash", "-c", f"TZ=America/Denver date -d '{today} {n} day' +%F"], capture_output=True, text=True).stdout.strip()
log = {"schema": 1, "start": {"date": "2026-11-10", "lb": 231.4}, "goal": {"lb": 165}, "weights": [{"date": "2026-12-03", "lb": 222.8}], "days": {}}
for i, (sl, dp, rm, co, aw, o2, lo, hr, hv, rr) in enumerate([(401,55,88,240,18,96,92,60,38,15.1),(455,72,110,255,18,97,93,58,45,14.7),(388,48,80,236,24,95,90,62,33,15.6),(430,64,96,250,20,96,91,59,41,14.9),(470,80,118,252,20,97,94,57,48,14.4),(412,58,90,244,20,96,92,60,40,15.0)]):
    log["days"][dshift(i - 6)] = dict(sleepMin=sl, deepMin=dp, remMin=rm, coreMin=co, awakeMin=aw, spo2Avg=o2, spo2Min=lo, restingHr=hr, hrv=hv, respRate=rr, status="reviewed")
log["days"][today] = dict(sleepMin=432, deepMin=68, remMin=102, coreMin=240, awakeMin=22, sleepStart=dshift(-1)+"T22:41:00-07:00", sleepEnd=today+"T06:15:00-07:00",
    spo2Avg=96, spo2Min=91, restingHr=58, hrv=44, respRate=14.6, status="reviewed", totals={"calories": 2565, "protein": 131, "fat": 147, "carbs": 178})
body = json.dumps(log)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = f"http://127.0.0.1:{PORT}/food/"
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def ctx_for(pid):
        c = b.new_context(viewport={"width":390,"height":844}, device_scale_factor=3, is_mobile=True, has_touch=True, service_workers="block")
        c.add_init_script(f"if(!localStorage.getItem('fd-profile'))localStorage.setItem('fd-profile',JSON.stringify({{id:'{pid}',locked:true}}))")
        c.route("**/food/data/log.json*", lambda r: r.fulfill(status=200, content_type="application/json", body=body))
        return c
    c = ctx_for("odisus"); pg = c.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_selector("#sleepCard"); pg.wait_for_timeout(900)
    txt = pg.inner_text("#sleepCard")
    check(pg.is_visible("#sleepCard"), "Dan: Sleep & Heart row visible")
    check("7h 12m" in txt and "1h08m" in txt and "1h42m" in txt and "4h00m" in txt and "22m" in txt, "sleep total + deep/REM/core/awake shown")
    check("10:41pm" in txt and "6:15am" in txt, "sleep start–end times shown")
    check("96%" in txt and "58" in txt and "44" in txt and "14.6" in txt, "blood O2 avg/low, resting HR, HRV, resp rate shown")
    one = pg.evaluate("(()=>{const r=[...document.querySelectorAll('#sleepCard .slGrid .sCell')].map(c=>Math.round(c.getBoundingClientRect().top));return Math.max(...r)-Math.min(...r)})()")
    check(len(pg.query_selector_all("#sleepCard .slGrid .sCell")) == 7 and one < 4, f"v2.6: vitals grid is 7 stats on one row (Apnea chance removed), top spread {one}px")
    pos = pg.evaluate("""()=>{const g=s=>{const r=document.querySelector(s).getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height)}};
      const f=document.querySelector('#fab').getBoundingClientRect(); return {cal:g('#calCard'),w:g('#weightCard'),s:g('#sleepCard'),fabTop:Math.round(f.top)}}""")
    check(pos["s"]["t"] >= pos["w"]["b"] - 1, f"sleep row is under the weight card {pos}")
    check(pos["s"]["b"] <= 844, f"sleep row bottom within 844px screen: {pos['s']}")
    pg.screenshot(path=SS + "/sleep-row-test.png")
    # merge: Pulse value used; phone manual wins if set
    m = pg.evaluate(f"""()=>{{const a=merged('{today}').m; return [a.sleepMin,a.hrv]}}""")
    check(m == [432, 44], f"merged reads Pulse sleep values {m}")
    m2 = pg.evaluate(f"""()=>{{const d=phoneDay('{today}'); d.manual=Object.assign({{}},d.manual,{{hrv:50}}); const a=merged('{today}').m; const r=[a.hrv,a.sleepMin]; delete d.manual.hrv; return r}}""")
    check(m2 == [50, 432], f"phone manual wins over Pulse, others kept {m2}")
    dd = pg.evaluate(f"JSON.stringify(dayDoc('{today}'))")
    check("sleepMin" not in dd and "hrv" not in dd, "phone day upload (days/<date>.json) does not carry sleep keys, so can't wipe Pulse's")
    pg.click("#sleepCard"); pg.wait_for_selector("#sleepSheet:not([hidden])"); pg.wait_for_timeout(300)
    tr = pg.text_content("#sleepTrend")
    stg = pg.evaluate("""()=>{const e=[...document.querySelectorAll('#sleepCard .stages .stg')];const c=document.querySelector('#sleepCard').getBoundingClientRect();
      return {n:e.length, tops:e.map(x=>Math.round(x.getBoundingClientRect().top)), dots:e.map(x=>getComputedStyle(x.querySelector('i')).backgroundColor), right:Math.round(e[e.length-1].getBoundingClientRect().right), cardRight:Math.round(c.right)}}""")
    check(stg["n"] == 4 and max(stg["tops"]) - min(stg["tops"]) < 2, f"v2.6.1: all 4 stage legend items on one line {stg['tops']}")
    check(stg["right"] <= stg["cardRight"] - 4, f"v2.6.1: legend fits inside the card (ends {stg['right']}, card edge {stg['cardRight']})")
    check(len(set(stg["dots"])) == 4, f"v2.6.1: 4 colored dots kept {stg['dots']}")
    check("Sleep · stages" in tr and "Blood O" in tr and "Resting HR" in tr and "HRV" in tr and "Resp rate" in tr, "tap opens 7-day trend with sleep stages + heart metrics")
    check("Breathing disturbances" in tr and "Walking" not in tr, "trend always shows breathing disturbances (v2.3); walking HR hidden when absent")
    pg.screenshot(path=SS + "/sleep-trend-test.png")
    pg.click("#sleepClose")
    # missing value -> em dash
    pg.evaluate(f"()=>{{delete LOG.days['{today}'].hrv; renderSleep()}}")
    hrv = pg.evaluate("[...document.querySelectorAll('#sleepCard .sCell')].find(c=>c.querySelector('.k').textContent==='HRV').querySelector('.v').textContent")
    check(hrv == "—", f"missing HRV shows —: {hrv}")
    # no data at all -> quiet empty state
    pg.evaluate("""()=>{Object.values(LOG.days).forEach(d=>{['sleepMin','deepMin','remMin','coreMin','awakeMin','sleepStart','sleepEnd','spo2Avg','spo2Min','restingHr','hrv','respRate'].forEach(k=>delete d[k])}); renderSleep()}""")
    check("No sleep or heart data yet" in pg.inner_text("#sleepCard"), "no data at all: quiet empty state")
    check(not errs, "no page errors: " + "; ".join(errs[:2]))
    c.close()
    c2 = ctx_for("eduardo"); pe = c2.new_page(); pe.goto(URL); pe.wait_for_selector("#sleepCard", state="attached"); pe.wait_for_timeout(800)
    check(not pe.is_visible("#sleepCard"), "Eduardo: Sleep & Heart row hidden")
    pe.evaluate("openSleep()"); check(not pe.is_visible("#sleepSheet"), "Eduardo: trend can't open")
    b.close()
finally:
    srv.terminate()
print(f"\n{len(ok)} passed, {len(bad)} failed"); sys.exit(1 if bad else 0)

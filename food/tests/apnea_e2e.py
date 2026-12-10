"""Fuel fd-v2.3 Apnea risk tile test (390x844). Uses a LOCAL COPY of Dan's log (/tmp/ap/log.json) — never writes the real fuel-data."""
import json, subprocess, sys, time
from playwright.sync_api import sync_playwright
APP = "/workspace/tank-gauges/app"; PORT = 8797
ok, bad = [], []
def check(c, m): (ok if c else bad).append(m); print(("PASS " if c else "FAIL ") + m, flush=True)
log = json.load(open("/tmp/ap/log.json"))
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = f"http://127.0.0.1:{PORT}/food/"
def run(b, pid, data):
    c = b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers="block")
    c.add_init_script(f"if(!localStorage.getItem('fd-profile'))localStorage.setItem('fd-profile',JSON.stringify({{id:'{pid}',locked:true}}))")
    body = json.dumps(data)
    c.route("**/food/data/log.json*", lambda r: r.fulfill(status=200, content_type="application/json", body=body))
    pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_selector("#sleepCard", state="attached"); pg.wait_for_timeout(800)
    return c, pg, errs
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    c, pg, errs = run(b, "odisus", log)
    check(pg.is_visible("#apneaTile"), "Dan: apnea tile visible")
    t = pg.text_content("#apneaTile")
    check("3/8" in t and "high" in t, "STOP-BANG 3/8 high")
    check("~72%" in t and "chance of some sleep apnea" in t and "36% moderate–severe" in t, "Chung odds ~72% / 36% moderate-severe")
    check("Chung 2012, older surgical patients" in t and "Screening, not a diagnosis" in t and "Ask about a sleep study" in t, "footnote text")
    check("Breathing dist. 7d" in t and pg.query_selector("#apneaTile .miniSpark") is not None, "breathing dist. 7-day avg + mini trend")
    o2 = pg.evaluate("[...document.querySelectorAll('#apneaTile .apCell')].map(c=>c.textContent.replace(/\\s+/g,' ').trim())")
    check(any("4/7 nights" in x for x in o2), f"O2 low <90%: 4 of last 7 nights {o2}")
    w = pg.evaluate("(()=>{const e=document.querySelector('#watchTrend');return [e.textContent.replace(/\\s+/g,' ').trim(), getComputedStyle(e).color, e.querySelector('b').textContent]})()")
    check("Watch trend vs Dec 3–9 baseline" in w[0] and "doesn't change the %" in w[0] and w[2] == "→", f"watch trend gray arrow when last 7 = baseline: {w}")
    check(not pg.query_selector("#calCard .badge") and pg.query_selector("#hdrSend") is not None, "Reviewed pill removed from Calories card; header Send button stays")
    # lookup table
    odds = pg.evaluate("[0,1,2,3,4,5,6,7,8].map(s=>__fuel.stopBangOdds(s))")
    exp = [[46,18],[46,18],[46,18],[72,36],[73,42],[77,50],[79,57],[86,60],[86,60]]
    check(odds == exp, f"Chung 2012 lookup {odds}")
    check(pg.evaluate("__fuel.stopBangOdds(null)") is None and pg.evaluate("__fuel.stopBangOdds(9)") is None, "lookup: missing/out of range -> null")
    # arrow logic with synthetic data
    res = pg.evaluate("""()=>{
      const mk=(d,bd,o2,aw)=>{LOG.days[d]=Object.assign({},LOG.days[d],{breathingDist:bd,spo2Min:o2,awakeMin:aw})};
      const out={};
      // window Dec 10-16 all better than baseline on all 3
      for(let i=10;i<=16;i++) mk('2026-12-'+i, 15, 95, 3);
      out.better=__fuel.watchTrend('2026-12-16').dir;
      // all worse
      for(let i=10;i<=16;i++) mk('2026-12-'+i, 40, 85, 90);
      out.worse=__fuel.watchTrend('2026-12-16').dir;
      // 1 better (bd), 2 worse
      for(let i=10;i<=16;i++) mk('2026-12-'+i, 15, 85, 90);
      out.oneBetter=__fuel.watchTrend('2026-12-16').dir;
      // overlap: window ending Dec 12 overlaps baseline
      out.overlap=__fuel.watchTrend('2026-12-12');
      out.today=__fuel.watchTrend('2026-12-09').dir;
      // not enough data: wipe Dec 17-23 except one metric
      for(let i=17;i<=23;i++){const d='2026-12-'+i; LOG.days[d]={breathingDist:10};}
      out.sparse=__fuel.watchTrend('2026-12-23');
      return out;}""")
    check(res["better"] == "better", f"arrow green when 3 of 3 improved: {res['better']}")
    check(res["worse"] == "worse", f"arrow red when 3 of 3 worse: {res['worse']}")
    check(res["oneBetter"] == "worse", f"arrow red when 2 of 3 worse: {res['oneBetter']}")
    check(res["overlap"]["dir"] == "flat" and res["overlap"]["overlap"] and res["today"] == "flat", "gray when windows overlap (incl. today)")
    check(res["sparse"]["dir"] == "flat" and res["sparse"]["compared"] < 2, f"gray when fewer than 2 metrics comparable: {res['sparse']['compared']}")
    # trend sheet always has breathing disturbances
    pg.evaluate("document.querySelector('#sleepCard').click()"); pg.wait_for_timeout(300)
    check("Breathing disturbances" in pg.text_content("#sleepTrend"), "7-day trend sheet includes breathing disturbances")
    check(not errs, "no page errors: " + "; ".join(errs[:2]))
    c.close()
    # no stopBang -> dashes
    l2 = json.loads(json.dumps(log))
    for d in l2["days"].values():
        for k in ("stopBang","stopBangRisk","stopBangDate"): d.pop(k, None)
    c2, p2, e2 = run(b, "odisus", l2)
    t2 = p2.text_content("#apneaTile")
    check("—/8" not in t2 and t2.count("—") >= 2, "no STOP-BANG: score and % show —")
    c2.close()
    c3, p3, e3 = run(b, "eduardo", log)
    check(not p3.is_visible("#apneaTile"), "Eduardo: apnea tile hidden")
    c3.close(); b.close()
finally:
    srv.terminate()
print(f"\n{len(ok)} passed, {len(bad)} failed"); sys.exit(1 if bad else 0)

"""Tummy Notes tn-v1.1 headless check at iPhone size (390x844).
Loads, the + opens the file input, a test image saves and shows the confirmation,
Send to my Grok Bot calls a stubbed share() with one image File, the fallback
path shows the save hint, the week view renders, no console errors.
Screenshots -> /workspace/tummy-notes/screenshots."""
import os, sys, time, subprocess
from playwright.sync_api import sync_playwright

APP = "/workspace/tank-gauges/app"
OUT = "/workspace/tummy-notes"
SS = OUT + "/screenshots"
os.makedirs(SS, exist_ok=True)
PORT = 8785
ok, bad = [], []
def check(c, m):
    (ok if c else bad).append(m)
    print(("PASS " if c else "FAIL ") + m, flush=True)

srv = subprocess.Popen(
    [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
    cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = f"http://127.0.0.1:{PORT}/tummy/"
PHOTO = OUT + "/test-page.jpg"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = b.new_context(
            viewport={"width": 390, "height": 844}, device_scale_factor=3,
            is_mobile=True, has_touch=True,
            accept_downloads=True,
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1")
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append("console: " + m.text))
        pg.goto(URL)
        pg.wait_for_selector("#snapBtn")
        pg.wait_for_timeout(400)
        check(pg.is_visible("#snapBtn"), "big snap button visible")
        check("Snap today's page" in pg.inner_text("#snapBtn"), "snap label")
        check(pg.get_attribute("#camIn", "capture") == "environment" and pg.get_attribute("#camIn", "accept") == "image/*",
              "camera input accept=image/* capture=environment")
        check(pg.is_visible("#reminder") and "Don't forget today's page" in pg.inner_text("#reminder"), "reminder banner")
        sizes = pg.evaluate("""() => {
          const t = document.querySelector('#tabToday').getBoundingClientRect();
          const w = document.querySelector('#tabWeek').getBoundingClientRect();
          const s = document.querySelector('#snapBtn').getBoundingClientRect();
          const b = parseFloat(getComputedStyle(document.body).fontSize);
          return {tabH: t.height, weekH: w.height, snapH: s.height, snapW: s.width, font: b};
        }""")
        check(sizes["tabH"] >= 60 and sizes["weekH"] >= 60 and sizes["snapH"] >= 60,
              f"tap targets >= 60px: {sizes}")
        check(sizes["font"] >= 18, f"base font >= 18px: {sizes['font']}")
        pg.screenshot(path=SS + "/today-before.png", full_page=False)
        with pg.expect_file_chooser() as fc:
            pg.click("#snapBtn")
        fc.value.set_files(PHOTO)
        pg.wait_for_function("document.querySelector('#saved') && !document.querySelector('#saved').hidden")
        pg.wait_for_timeout(500)
        text = pg.inner_text("#saved")
        check("Got it!" in text and "Today's page is saved" in text,
              "confirmation after snap: " + text.replace("\n", " | "))
        check(pg.is_hidden("#reminder") and pg.is_hidden("#snapBtn"), "reminder and big + hide after snap")
        check(pg.locator("#thumbs img").count() >= 1, "thumbnail shown")
        check(pg.is_visible("#addAnother") and "Add another page" in pg.inner_text("#addAnother"),
              "Add another page shown")

        # Send to my Grok Bot — stub Web Share, then click
        pg.wait_for_function("!document.querySelector('#sendBtn').disabled")
        check(pg.is_visible("#sendBtn") and "Send to my Grok Bot" in pg.inner_text("#sendBtn"),
              "Send to my Grok Bot button visible")
        sendH = pg.evaluate("() => document.querySelector('#sendBtn').getBoundingClientRect().height")
        check(sendH >= 60, f"send button tap target >= 60px: {sendH}")
        pg.screenshot(path=SS + "/share-button.png", full_page=False)
        pg.evaluate("""() => {
          window.__shareCalls = [];
          navigator.canShare = (data) => !!(data && data.files && data.files.length);
          navigator.share = (data) => {
            const f = data && data.files && data.files[0];
            window.__shareCalls.push({
              title: data && data.title,
              text: data && data.text,
              fileCount: data && data.files ? data.files.length : 0,
              fileName: f && f.name,
              fileType: f && f.type,
              isFile: !!(f && f instanceof File),
              size: f && f.size
            });
            return Promise.resolve();
          };
        }""")
        pg.click("#sendBtn")
        pg.wait_for_function("window.__shareCalls && window.__shareCalls.length > 0")
        calls = pg.evaluate("() => window.__shareCalls")
        c0 = calls[0] if calls else {}
        check(len(calls) == 1 and c0.get("fileCount") == 1 and c0.get("isFile") and (c0.get("fileType") or "").startswith("image/"),
              f"share() called with one image File: {c0}")
        check(c0.get("title") == "Today's page" and "Tummy Notes page for" in (c0.get("text") or "") and (c0.get("size") or 0) > 0,
              f"share title/text/size: {c0}")
        check(pg.is_hidden("#shareHint"), "successful share does not show the fallback hint")

        # Fallback path: file sharing not supported
        pg.evaluate("""() => {
          navigator.canShare = () => false;
        }""")
        # iOS UA opens the image in a new tab; allow that popup
        popup = None
        try:
            with pg.expect_popup(timeout=2000) as pop:
                pg.click("#sendBtn")
            popup = pop.value
        except Exception:
            pg.click("#sendBtn")
        pg.wait_for_function("document.querySelector('#shareHint') && !document.querySelector('#shareHint').hidden")
        check(pg.is_visible("#shareHint") and "Saved! Now open Grok Bot and tap + to add this photo." in pg.inner_text("#shareHint"),
              "fallback hint shown")
        if popup:
            popup.close()

        pg.screenshot(path=SS + "/today-after.png", full_page=False)
        pg.click("#tabWeek")
        pg.wait_for_selector("#weekDots .dot")
        pg.wait_for_timeout(250)
        check("example data" in pg.inner_text("#stomachCard").lower(), "example data label")
        check("5 of 7" in pg.inner_text("#goodDays"), "good stomach days 5 of 7")
        check(pg.locator("#weekDots .dot").count() == 7, "7 day dots")
        check(pg.inner_text("#pagesSaved").strip() == "1",
              "pages saved this week is real: " + pg.inner_text("#pagesSaved").strip())
        pg.screenshot(path=SS + "/my-week.png", full_page=False)

        # Returning to Today (already-snapped state) still shows Send
        pg.click("#tabToday")
        pg.wait_for_timeout(200)
        check(pg.is_visible("#sendBtn") and "Send to my Grok Bot" in pg.inner_text("#sendBtn")
              and "Today's page" in pg.inner_text("#savedTitle"),
              "Send button still on Today after leaving and coming back")

        check(not errs, "no console errors: " + " | ".join(errs))
        b.close()
finally:
    srv.kill()

print(f"{len(ok)} passed, {len(bad)} failed")
sys.exit(1 if bad else 0)

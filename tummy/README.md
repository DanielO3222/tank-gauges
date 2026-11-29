# Tummy Notes (tn-v1.1)

Live: https://danielo3222.github.io/tank-gauges/tummy/ — a simple home-screen web app (Add to Home Screen) for snapping a photo of a handwritten notebook page.

No login, no menus, no build step. Photos stay on the phone (IndexedDB `tummy-db`). Service worker version lives in `sw.js` and `app.js` (`tn-v1.x`); bump both on every update.

After a snap (and anytime today's page is already saved), **Send to my Grok Bot** opens the share sheet so the photo can be sent to the Grok Bot app. If the phone can't share files, the photo is saved or opened and a short hint explains the next step.

The My week “good stomach days” card is placeholder data, labeled Example data on screen. The “pages saved this week” count is real.

`tests/e2e.py` — headless 390×844 check. Screenshots go to `/workspace/tummy-notes/screenshots` (not committed).

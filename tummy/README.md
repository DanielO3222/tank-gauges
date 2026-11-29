# Tummy Notes (v1)

Live: https://danielo3222.github.io/tank-gauges/tummy/ — a simple home-screen web app (Add to Home Screen) for snapping a photo of a handwritten notebook page.

No login, no menus, no build step. Photos stay on the phone (IndexedDB `tummy-db`). Service worker version lives in `sw.js` and `app.js` (`tn-v1.x`); bump both on every update.

The My week “good stomach days” card is placeholder data, labeled Example data on screen. The “pages saved this week” count is real.

v2 (not built): sync photos to a private repo Pulse can read — see the TODO in `app.js`.

`tests/e2e.py` — headless 390×844 check. Screenshots go to `/workspace/tummy-notes/screenshots` (not committed).

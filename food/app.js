/* Fuel — food & weight tracker. Photos/notes/manual entries live on the phone (IndexedDB + localStorage).
   Pulse (health bot) reviews submitted days and writes its numbers to data/log.json, which this app merges in. */
"use strict";
const APP_VERSION = "fd-v2.6.2";
const TZ = "America/Denver";
const $ = s => document.querySelector(s);
/* ---------- profiles (v2.0): each phone locks to one racer ---------- */
const PROFILES = {
  odisus:  {name:"Dan",     color:"#7cc8ff", repo:"DanielO3222/fuel-data",    device:"iPhone"},
  eduardo: {name:"Eduardo", color:"#3ddc84", repo:"DanielO3222/fuel-eduardo", device:"Android"} };
const RACE_ORDER = ["odisus", "eduardo"], RACE_REPO = "DanielO3222/fuel-race", RACE_START = "2026-12-07";
const K_PROF = "fd-profile";
let PROF = loadJSON(K_PROF);
// This phone already had Fuel data before profiles existed: it is Odisus's iPhone. Lock it to him, data untouched.
if (!(PROF && PROFILES[PROF.id]) && ["fd-settings","fd-log","fd-syncq"].some(k => localStorage.getItem(k) !== null)){
  PROF = {id:"odisus", locked:true, at:new Date().toISOString(), auto:true}; localStorage.setItem(K_PROF, JSON.stringify(PROF)); }
if (PROF && !PROFILES[PROF.id]) PROF = null;
const PID = PROF ? PROF.id : null, ME = PID ? PROFILES[PID] : null;
const NS = PID === "eduardo" ? "fd-eduardo-" : "fd-";            // Odisus keeps the original keys and database
const DB_NAME = PID === "eduardo" ? "fuel-db-eduardo" : "fuel-db";
const K_SET = NS + "settings", K_LOG = NS + "log";
const DEF = { webhookUrl:"", senderKey:"", authHeader:"Authorization", authScheme:"Bearer ", sendMode:"share", shortcutName:"Send to Pulse",
  heightIn:null, startWeight:null, startDate:null, goalWeight:null, syncKey:"", syncRepo:ME ? ME.repo : "DanielO3222/fuel-data", raceRepo:RACE_REPO, pulseConsent:false,
  cal:[2200,2400], protein:[160,180], fat:[65,80], carbs:[200,260],
  fiber:30, addedSugar:36, satFat:22, sodium:2300 };
let S = Object.assign({}, DEF, loadJSON(K_SET) || {});
if (S.sendMode === "direct" && !S.webhookUrl) S.sendMode = "share";   // v1.0 default -> v1.1 default
const K_ACT = NS + "act-range";
// start/goal: Settings value if typed, else what Pulse keeps in log.json (keeps personal numbers out of the public code)
// last fallback: this racer's race numbers from the private race config (Eduardo's phone starts with an empty log)
const myRacer = () => (PID && RACECFG && RACECFG.racers && RACECFG.racers[PID]) || null;
const startW = () => isNum(S.startWeight) ? +S.startWeight : (LOG.start && isNum(LOG.start.lb) ? +LOG.start.lb : (myRacer() && isNum(myRacer().start) ? +myRacer().start : null));
const startD = () => S.startDate || (LOG.start && LOG.start.date) || (myRacer() ? (RACECFG.start || RACE_START) : null);
const goalW = () => isNum(S.goalWeight) ? +S.goalWeight : (LOG.goal && isNum(LOG.goal.lb) ? +LOG.goal.lb : (myRacer() && isNum(myRacer().goal) ? +myRacer().goal : null));
const heightIn = () => isNum(S.heightIn) && S.heightIn > 0 ? +S.heightIn : (myRacer() && isNum(myRacer().heightIn) ? +myRacer().heightIn : null);
const K_RACE = NS + "race";
let RACE = Object.assign({cfg:null, files:{}, at:null, err:"", sig:""}, loadJSON(K_RACE) || {}), RACECFG = RACE.cfg;
const K_AV = NS + "avatars";
let AVATARS = loadJSON(K_AV) || {};   // path -> {data, sha, at}  data is a data: URL; refresh when sha changes
const racerName = id => (RACECFG && RACECFG.racers && RACECFG.racers[id] && RACECFG.racers[id].name) || (PROFILES[id] && PROFILES[id].name) || id;
let LOG = (loadJSON(K_LOG) || {}).log || { days:{}, weights:[] }, logAt = (loadJSON(K_LOG) || {}).at || null, online = null;
let DAYS = {}, PHOTOS = [];           // phone data: DAYS[date] = {date, notes, manual:{}, submittedAt, submittedVia, submittedIds}
let curDay = null;                     // date open in day view
const urlCache = new Map();

function loadJSON(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
function saveSettings(){ localStorage.setItem(K_SET, JSON.stringify(S)); }
const isNum = v => v !== null && v !== undefined && v !== "" && isFinite(+v);
const fmt = (n, d=0) => isNum(n) ? (+n).toLocaleString("en-US", {maximumFractionDigits:d, minimumFractionDigits:d}) : "—";
function esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

/* ---------- dates (America/Denver) ---------- */
let selDay = null;   // dashboard's selected day; null = follow today (rolls over at midnight)
function sel(){ const t = today(); return selDay && selDay < t ? selDay : t; }
const shortD = d => fmtD(d, {weekday:"short"}) + " " + (+d.slice(5,7)) + "/" + (+d.slice(8));
function today(){ return new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()); }
function addDays(d, n){ const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0,10); }
function dObj(d){ return new Date(d + "T12:00:00Z"); }
const fmtD = (d, o) => dObj(d).toLocaleDateString("en-US", Object.assign({timeZone:"UTC"}, o));
function nowLocalISO(){ // ISO with Denver offset
  const d = new Date(), p = Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:TZ,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",timeZoneName:"longOffset"}).formatToParts(d).map(x=>[x.type,x.value]));
  const off = (p.timeZoneName||"GMT-07:00").replace("GMT","") || "+00:00";
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${off}`;
}
function timeOf(iso){ try{ return new Date(iso).toLocaleTimeString("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}); }catch(e){ return ""; } }

/* ---------- IndexedDB ---------- */
let dbp = null;
function idb(){ return dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open(DB_NAME, 1);
  r.onupgradeneeded = () => { const db = r.result;
    const p = db.createObjectStore("photos", {keyPath:"id"}); p.createIndex("date", "date");
    db.createObjectStore("days", {keyPath:"date"}); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
})); }
async function tx(store, mode, fn){ const db = await idb(); return new Promise((res, rej) => {
  const t = db.transaction(store, mode), s = t.objectStore(store); const out = fn(s);
  t.oncomplete = () => res(out && "result" in out ? out.result : out); t.onerror = () => rej(t.error); }); }
const idbAll = store => tx(store, "readonly", s => s.getAll());
const idbPut = (store, v) => tx(store, "readwrite", s => s.put(v));
const idbDel = (store, k) => tx(store, "readwrite", s => s.delete(k));
const idbGet = (store, k) => tx(store, "readonly", s => s.get(k));

async function loadPhone(){
  const days = await idbAll("days"); DAYS = {}; days.forEach(d => DAYS[d.date] = d);
  const ph = await idbAll("photos"); PHOTOS = ph.map(p => ({id:p.id, date:p.date, takenAt:p.takenAt}));
  PHOTOS.sort((a,b) => (a.takenAt||"").localeCompare(b.takenAt||""));
}
function phoneDay(date){ return DAYS[date] || (DAYS[date] = {date, notes:"", manual:{}}); }
async function savePhoneDay(date){ const p = phoneDay(date); p.updatedAt = nowLocalISO(); await idbPut("days", p); syncQ({t:"day", date}); }
const photosOn = date => PHOTOS.filter(p => p.date === date);
async function photoURL(id, which="small"){
  const key = id + ":" + which; if (urlCache.has(key)) return urlCache.get(key);
  const p = await idbGet("photos", id); if (!p) return "";
  const u = URL.createObjectURL(p[which] || p.full); urlCache.set(key, u); return u;
}

/* ---------- image processing ---------- */
function loadImg(file){ return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => rej(new Error("Could not read that image")); im.src = u; }); }
function toJpeg(src, maxEdge, q){ const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
  const k = Math.min(1, maxEdge / Math.max(w, h)), c = document.createElement("canvas");
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b => res(b), "image/jpeg", q)); }
async function addFiles(files, date){
  let n = 0;
  for (const f of files){
    try{
      const im = await loadImg(f);
      const full = await toJpeg(im, 1024, 0.82), small = await toJpeg(im, 640, 0.72);
      const takenAt = nowLocalISO();
      const id = date + "-" + takenAt.slice(11,19).replace(/:/g,"") + "-" + Math.random().toString(36).slice(2,6);
      await idbPut("photos", {id, date, takenAt, full, small});
      PHOTOS.push({id, date, takenAt}); n++; syncQ({t:"photo", id, date}); syncQ({t:"day", date});
    }catch(e){ toast(e.message || "Couldn't add that photo"); }
  }
  if (n){ toast(n === 1 ? "Photo saved to " + dayLabel(date) : n + " photos saved to " + dayLabel(date)); render(); }
}
function dayLabel(d){ return d === today() ? "today" : fmtD(d, {weekday:"short", month:"short", day:"numeric"}); }

/* ---------- merge phone + Pulse ---------- */
const FIELDS = ["weight","bmi","bodyFat","muscle","steps","activeCal","exerciseMin","distanceMi","standHrs"];
const MICROS = ["fiber","addedSugar","satFat","sodium"];
// v2.2: sleep is stored on the day it ended ("last night" = today's date)
const SLEEP_NUM = ["sleepMin","deepMin","remMin","coreMin","awakeMin","spo2Avg","spo2Min","restingHr","hrv","respRate","walkingHr","breathingDist","stopBang"];
const SLEEP_STR = ["sleepStart","sleepEnd","stopBangRisk","stopBangDate"];
function sumEntries(es){ const t = {calories:0, protein:0, fat:0, carbs:0}; let any = false;
  (es||[]).forEach(e => {
    ["calories","protein","fat","carbs"].forEach(k => { if (isNum(e[k])){ t[k] += +e[k]; any = true; } });
    MICROS.forEach(k => { if (isNum(e[k])){ t[k] = (t[k] || 0) + +e[k]; any = true; } });
  });
  return any ? t : null; }
function calcBMI(lb){ const h = heightIn(); return (isNum(lb) && h) ? 703 * lb / (h * h) : null; }
function mealEntries(x, id){ return x.entries.filter(e => e.mealId === id || e.photoId === id); }
function merged(date){
  const p = DAYS[date] || {}, man = p.manual || {}, L = (LOG.days || {})[date] || {};
  const m = {}, src = {};
  FIELDS.forEach(f => { if (isNum(man[f])){ m[f] = +man[f]; src[f] = "you"; } else if (isNum(L[f])){ m[f] = +L[f]; src[f] = "pulse"; } else m[f] = null; });
  if (!isNum(m.bmi) && isNum(m.weight)){ const b = calcBMI(m.weight); if (b){ m.bmi = b; src.bmi = "auto"; } }
  const entries = L.entries || [];
  const summed = sumEntries(entries);
  const baseTot = L.totals && Object.values(L.totals).some(isNum) ? Object.assign({}, L.totals) : (summed ? Object.assign({}, summed) : null);
  let totals = baseTot;
  MICROS.forEach(k => {
    const v = (L.totals && isNum(L.totals[k])) ? +L.totals[k] : isNum(L[k]) ? +L[k] : (summed && isNum(summed[k]) ? +summed[k] : null);
    if (v !== null){ totals = totals || {}; totals[k] = v; }
  });
  const photos = photosOn(date);
  let status = "none";
  if (L.status === "reviewed") status = "reviewed";
  else if (L.status === "needs-info" || L.status === "question") status = "question";
  else if (p.submittedAt || L.status === "submitted" || L.status === "in-review") status = "submitted";
  const meals = (p.meals || []).slice().sort((a, b) => (a.at || "").localeCompare(b.at || ""));
  const newSince = p.submittedIds ? photos.concat(meals).filter(x => !p.submittedIds.includes(x.id)).length : 0;
  // v2.2 sleep & heart (Pulse writes them into log.json days; phone manual wins if ever set). Read-only in the app, so
  // the phone's day upload (days/<date>.json) never carries or clears them.
  SLEEP_NUM.concat(SLEEP_STR).forEach(f => { let v = man[f], src2 = "you";
    if (v === undefined || v === null || v === ""){ v = L[f]; src2 = "pulse"; }
    if (v === undefined || v === null || v === ""){ v = (L.manual || {})[f]; }
    if (SLEEP_STR.includes(f)){ if (typeof v === "string" && v.trim()){ m[f] = v.trim(); src[f] = src2; } else m[f] = null; }
    else if (isNum(v)){ m[f] = +v; src[f] = src2; } else m[f] = null; });
  return {date, m, src, entries, totals, photos, meals, notes:p.notes || "", status, newSince, pulseNote:L.pulseNote || "", L, p};
}
const STATUS_TXT = {none:"Not sent", submitted:"Submitted", reviewed:"Reviewed", question:"Pulse has a question"};
function weightSeries(withStart = true){
  const w = {}; if (withStart && isNum(startW()) && startD()) w[startD()] = startW();
  (LOG.weights || []).forEach(x => { if (isNum(x.lb)) w[x.date] = +x.lb; });
  Object.entries(LOG.days || {}).forEach(([d, x]) => { if (isNum(x.weight)) w[d] = +x.weight; });
  Object.values(DAYS).forEach(x => { if (x.manual && isNum(x.manual.weight)) w[x.date] = +x.manual.weight; });
  return Object.entries(w).sort((a,b) => a[0].localeCompare(b[0])).map(([date, lb]) => ({date, lb}));
}
function latest(field){
  const ds = new Set([...Object.keys(DAYS), ...Object.keys(LOG.days || {})]);
  const s = sel();
  for (const d of [...ds].filter(d => d <= s).sort().reverse()){ const x = merged(d); if (isNum(x.m[field])) return {v:x.m[field], date:d, src:x.src[field]}; }
  return null;
}

/* ---------- drawing ---------- */
function ring(val, max, color, size, stroke, inner){
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = isNum(val) && max > 0 ? Math.min(1, val / max) : 0;
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" height="100%"><g transform="rotate(-90 ${size/2} ${size/2})">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-opacity=".24" stroke-width="${stroke}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}" ${f ? "" : 'stroke-opacity="0"'}/></g>${inner || ""}</svg>`;
}
function rangeTxt(a){ return a[0] === a[1] ? fmt(a[0]) : fmt(a[0]) + "–" + fmt(a[1]); }


const MICRO_SPEC = [
  ["fiber",      "Fiber",   "g",  "min", "#34d399"],
  ["addedSugar", "Sugar",   "g",  "max", "#c084fc"],
  ["satFat",     "Sat fat", "g",  "max", "#fb923c"],
  ["sodium",     "Sodium",  "mg", "max", "#38bdf8"]
];
function microPillsHTML(T){
  return MICRO_SPEC.map(([k, lbl, unit, mode, col]) => {
    const v = T && isNum(T[k]) ? +T[k] : null, tg = +S[k];
    const pct = v === null || !tg ? 0 : Math.min(100, (v / tg) * 100);
    let cls = "";
    if (v !== null && tg){
      if (mode === "min"){ if (v >= tg) cls = " ok"; }
      else { if (v > tg) cls = " over"; else if (v >= tg * 0.85) cls = " warn"; }
    }
    const vTxt = v === null ? "—" : (unit === "mg" ? fmt(Math.round(v)) : fmt(Math.round(v)) + unit);
    const tTxt = mode === "min" ? `/${tg}${unit}` : `<${unit === "mg" ? (tg >= 1000 ? (tg/1000).toFixed(1).replace(/\.0$/,"") + "k" : tg) : tg + unit}`;
    return `<div class="mPill${cls}" style="--mc:${col}"><div class="mh"><span class="ml">${lbl}</span><span class="mdot"></span></div><div class="mv">${vTxt}<small>${tTxt}</small></div><div class="mtrack"><i style="width:${pct.toFixed(1)}%"></i></div></div>`;
  }).join("");
}
function renderMicros(){
  const x = merged(sel());
  $("#microGrid").innerHTML = microPillsHTML(x.totals);
}

function renderHero(){
  const sd = sel(); $("#calLbl").textContent = sd === today() ? "Calories today" : "Calories · " + shortD(sd);
  const x = merged(sd), kc = x.totals && isNum(x.totals.calories) ? +x.totals.calories : null;
  $("#calEaten").textContent = kc === null ? "—" : fmt(kc);
  if (kc === null) $("#calLeft").textContent = "Target " + rangeTxt(S.cal) + (x.photos.length ? " · waiting for Pulse" : "");
  else if (kc > S.cal[1]) $("#calLeft").textContent = fmt(kc - S.cal[1]) + " over · target " + rangeTxt(S.cal);
  else $("#calLeft").textContent = (kc >= S.cal[0] ? "In range · " : fmt(S.cal[0]-kc) + "–" + fmt(S.cal[1]-kc) + " left · ") + "target " + rangeTxt(S.cal);
  const pct = kc === null ? "" : Math.round(kc / S.cal[1] * 100) + "%";
  $("#calRing").innerHTML = ring(kc, S.cal[1], kc !== null && kc > S.cal[1] ? "var(--bad)" : "var(--cal)", 132, 13,
    `<text x="66" y="64" text-anchor="middle" class="ringTxt" font-size="26">${kc === null ? "🍽" : pct}</text>
     <text x="66" y="88" text-anchor="middle" fill="#8a8a8e" font-size="15">${kc === null ? "no data" : "of " + fmt(S.cal[1])}</text>`);
  const M = [["Protein","protein","var(--pro)"],["Fat","fat","var(--fat)"],["Carbs","carbs","var(--carb)"]];
  $("#macros").innerHTML = M.map(([lbl, k, col]) => {
    const v = x.totals && isNum(x.totals[k]) ? +x.totals[k] : null, tg = S[k];
    return `<div class="macro" data-open-today><div class="label">${lbl}</div><div class="ringWrap">${ring(v, tg[1], col, 74, 8,
      `<text x="37" y="44" text-anchor="middle" fill="#8a8a8e" font-size="18">${v === null ? "" : Math.round(v / tg[1] * 100) + "%"}</text>`)}</div>
      <div class="v">${v === null ? "—" : Math.round(v) + "g"}</div><div class="t">of ${rangeTxt(tg)}g</div></div>`;
  }).join("");
}

function renderWeight(){
  const sd = sel(), ws = weightSeries().filter(w => w.date <= sd), cur = ws.length ? ws[ws.length-1] : null, start = startW(), goal = goalW();
  $("#wNow").textContent = cur ? fmt(cur.lb, 1) : "—";
  $("#wAsOf").textContent = cur ? (cur.date === today() ? "today" : cur.date === sd ? shortD(sd) : fmtD(cur.date, {month:"short", day:"numeric"})) : "";
  const lost = cur ? start - cur.lb : 0, togo = cur ? cur.lb - goal : start - goal;
  $("#wLost").textContent = cur ? (lost >= 0 ? "" : "+") + fmt(Math.abs(lost), 1) : "—";
  $("#wToGo").textContent = fmt(Math.max(0, togo), 1);
  const pct = Math.max(0, Math.min(1, lost / (start - goal)));
  $("#wProg").style.width = (pct * 100).toFixed(1) + "%";
  $("#wPct").textContent = Math.round(pct * 100) + "% there";
  $("#wStart").textContent = "Start " + fmt(start, 1) + (startD() ? " · " + fmtD(startD(), {month:"short", day:"numeric"}) : "");
  $("#wGoal").textContent = "Goal " + fmt(goal, 0);
  // chart: scale weight dots + smoothed trend (EMA), last 60 days (v2.6: taller, x labels in their own strip)
  const pts = ws.filter(x => x.date >= addDays(sd, -60));
  $("#wChart").innerHTML = pts.length ? weightChartSVG(pts, sd, {W:340, H:58, P:{l:30, r:8, t:5, b:15}, fs:10}) : "";
}
/* shared weight chart (card sparkline + big sheet) */
function weightChartSVG(pts, sd, o){
  const {W, H, P} = o, fs = o.fs || 10, big = !!o.big;
  const d0 = dObj(pts[0].date).getTime(), d1 = Math.max(dObj(sd).getTime(), d0 + 864e5);
  let lo = Math.min(...pts.map(p => p.lb)), hi = Math.max(...pts.map(p => p.lb));
  if (hi - lo < 6){ const m = (hi + lo) / 2; lo = m - 3; hi = m + 3; } lo = Math.floor(lo - 1); hi = Math.ceil(hi + 1);
  const X = d => P.l + (dObj(d).getTime() - d0) / (d1 - d0) * (W - P.l - P.r), Y = v => P.t + (hi - v) / (hi - lo) * (H - P.t - P.b);
  let ema = null; const tr = pts.map(p => (ema = ema === null ? p.lb : ema + 0.25 * (p.lb - ema), [X(p.date), Y(ema)]));
  const ticks = big ? [hi, hi - (hi-lo)/3, hi - 2*(hi-lo)/3, lo] : [hi, (hi+lo)/2, lo];
  const grid = ticks.map(v => `<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2c2c2e"/><text x="${P.l-6}" y="${Y(v)+fs*0.35}" text-anchor="end" fill="#8a8a8e" font-size="${fs}">${Math.round(v)}</text>`).join("");
  const line = tr.length > 1 ? `<polyline points="${tr.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="var(--wt)" stroke-width="${big ? 3 : 2.5}" stroke-linejoin="round" stroke-linecap="round"/>` : "";
  const dots = pts.map((p, i) => `<circle class="wDot" data-i="${i}" cx="${X(p.date).toFixed(1)}" cy="${Y(p.lb).toFixed(1)}" r="${big ? 4.5 : 3.5}" fill="#000" stroke="#d9a6ff" stroke-width="1.6"/>`
    + (big ? `<circle class="wHit" data-i="${i}" cx="${X(p.date).toFixed(1)}" cy="${Y(p.lb).toFixed(1)}" r="14" fill="transparent"/>` : "")).join("");
  // x labels live below the plot (plot ends at H - P.b), so they never collide with the lowest y label
  const yb = H - 3;
  let ax = `<line x1="${P.l}" x2="${W-P.r}" y1="${H-P.b+2}" y2="${H-P.b+2}" stroke="#2c2c2e"/>`;
  if (big){
    const n = 4;
    for (let k = 0; k <= n; k++){ const t = d0 + (d1 - d0) * k / n, d = new Date(t).toISOString().slice(0,10);
      ax += `<text x="${(P.l + (W-P.l-P.r) * k / n).toFixed(1)}" y="${yb}" text-anchor="${k === 0 ? "start" : k === n ? "end" : "middle"}" fill="#8a8a8e" font-size="${fs}">${fmtD(d,{month:"short",day:"numeric"})}</text>`; }
  } else ax += `<text x="${P.l}" y="${yb}" fill="#8a8a8e" font-size="${fs}">${fmtD(pts[0].date,{month:"short",day:"numeric"})}</text><text x="${W-P.r}" y="${yb}" text-anchor="end" fill="#8a8a8e" font-size="${fs}">${sd === today() ? "Today" : shortD(sd)}</text>`;
  const hint = pts.length < 2 ? `<text x="${(W+P.l)/2}" y="${(H-P.b)/2}" text-anchor="middle" fill="#8a8a8e" font-size="11">Log weigh-ins to see your trend</text>` : "";
  return `<svg viewBox="0 0 ${W} ${H}">${grid}${line}${dots}${ax}${hint}</svg>`;
}
/* v2.6 weight sheet: big graph of all weigh-ins + add weight */
let wSheetPts = [];
function openWeightSheet(){
  const sd = sel(), ws = weightSeries().filter(w => w.date <= sd), cur = ws.length ? ws[ws.length-1] : null, start = startW(), goal = goalW();
  wSheetPts = ws;
  $("#wBigChart").innerHTML = ws.length ? weightChartSVG(ws, sd, {W:340, H:210, P:{l:32, r:10, t:10, b:22}, fs:11, big:true}) : `<div class="muted sm">No weigh-ins yet.</div>`;
  const lost = cur && isNum(start) ? start - cur.lb : null;
  $("#wSheetStats").textContent = cur ? `${fmt(cur.lb,1)} lb · ${lost === null ? "" : (lost >= 0 ? fmt(lost,1) + " lost" : fmt(-lost,1) + " gained") + " · "}${isNum(goal) ? fmt(Math.max(0, cur.lb - goal),1) + " to go · " : ""}${ws.length} weigh-in${ws.length === 1 ? "" : "s"}` : "";
  $("#wTip").textContent = "Tap a dot to see its date and weight.";
  $("#wAddLb").value = ""; $("#wAddDate").value = today(); $("#wAddDate").max = today();
  $("#weightSheet").hidden = false;
}
$("#weightCard").onclick = openWeightSheet;
$("#weightClose").onclick = () => $("#weightSheet").hidden = true;
$("#weightSheet").onclick = e => { if (e.target.id === "weightSheet") $("#weightSheet").hidden = true; };
$("#wBigChart").addEventListener("click", e => {
  const c = e.target.closest("[data-i]"); if (!c) return;
  const p = wSheetPts[+c.dataset.i]; if (!p) return;
  $("#wTip").innerHTML = `<b>${fmtD(p.date,{weekday:"short", month:"short", day:"numeric", year:"numeric"})}</b> · ${fmt(p.lb, 1)} lb`;
  $("#wBigChart").querySelectorAll(".wDot").forEach(d => d.classList.toggle("on", d.dataset.i === c.dataset.i));
});
$("#wAddSave").onclick = async () => {
  const v = $("#wAddLb").value.trim().replace(/,/g, "."), d = $("#wAddDate").value || today();
  if (!isNum(v) || +v < 50 || +v > 800){ toast("Enter a weight in lb"); return; }
  if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > today()){ toast("Pick today or an earlier date"); return; }
  await flushEdits();
  const p = phoneDay(d); p.manual = p.manual || {}; p.manual.weight = Math.round(+v * 10) / 10;
  await savePhoneDay(d);          // same path as the day-view Weight field: IndexedDB + days/<date>.json sync; race updates after sync
  render(); if (curDay) fillDayInputs();
  openWeightSheet();
  toast("Weight saved for " + dayLabel(d) + (syncOn() ? " · syncing" : ""));
};
function renderStats(){
  const asOf = l => l ? (l.date === today() ? "today" : l.date === sel() ? shortD(l.date) : fmtD(l.date, {month:"short", day:"numeric"})) + (l.src === "auto" ? " · from height" : "") : "enter in day view";
  const b = latest("bmi"); $("#bmi").textContent = b ? fmt(b.v, 1) : "—"; $("#bmiSub").textContent = b ? asOf(b) : (heightIn() ? "log a weight" : "add height in Settings");
  const f = latest("bodyFat"); $("#bf").textContent = f ? fmt(f.v, 1) + "%" : "—"; $("#bfSub").textContent = asOf(f);
  const m = latest("muscle"); $("#mu").textContent = m ? fmt(m.v, 1) + "%" : "—"; $("#muSub").textContent = asOf(m);
}
/* slim activity strip: 7-day average by default, tap for 30-day; averages only over days that have a value */
const ACT = [["steps","Steps","steps",0,""],["activeCal","Move","move",0,"cal"],["exerciseMin","Exercise","ex",0,"min"],["distanceMi","Distance","dist",2,"mi"]];
function actAvg(field, n){ let s = 0, k = 0; const t = sel();
  for (let i = 0; i < n; i++){ const v = merged(addDays(t, -i)).m[field]; if (isNum(v)){ s += +v; k++; } }
  return {avg: k ? s / k : null, n: k}; }
function renderActivity(){
  const n = localStorage.getItem(K_ACT) === "30" ? 30 : 7, td = merged(sel()).m;
  let days = 0; const t = sel();
  for (let i = 0; i < n; i++){ const m = merged(addDays(t, -i)).m; if (["steps","activeCal","exerciseMin","distanceMi","standHrs"].some(f => isNum(m[f]))) days++; }
  $("#actLbl").textContent = "Activity · " + (n === 30 ? "30-day avg" : "7-day avg");
  const st = actAvg("standHrs", n);
  $("#actN").textContent = (sel() === today() ? "" : "to " + sel().slice(5).replace(/^0/, "").replace("-0", "/").replace("-", "/") + " · ") + (days ? days + (days === 1 ? " day" : " days") : "no data yet") + (st.avg !== null ? " · stand " + fmt(st.avg, 0) + "h" : "");
  $("#seg7").className = n === 7 ? "on" : ""; $("#seg30").className = n === 30 ? "on" : "";
  $("#actRow").innerHTML = ACT.map(([f, lbl, cls, dp, unit]) => { const a = actAvg(f, n);
    const tv = isNum(td[f]) ? fmt(td[f], dp) : "—";
    return `<div class="aCell ${cls}"><div class="v">${a.avg === null ? "—" : fmt(a.avg, dp)}${unit && a.avg !== null ? `<small>${unit}</small>` : ""}</div><div class="k">${lbl}</div><div class="td">${sel() === today() ? "today" : shortD(sel())} ${tv}</div></div>`; }).join("");
}
$("#actStrip").addEventListener("click", () => { localStorage.setItem(K_ACT, localStorage.getItem(K_ACT) === "30" ? "7" : "30"); renderActivity(); });

async function foodRows(x, includePhotos = true){
  const byPhoto = {}; x.entries.forEach(e => { if (e.photoId) (byPhoto[e.photoId] = byPhoto[e.photoId] || []).push(e); });
  const rows = [];
  if (includePhotos) for (const p of x.photos){
    const es = byPhoto[p.id] || [], u = await photoURL(p.id);
    const name = es.length ? es.map(e => esc(e.food)).join(", ") : '<span class="muted">Waiting for Pulse</span>';
    const kc = es.length ? es.reduce((s, e) => s + (+e.calories || 0), 0) : null;
    const mac = es.length ? `P ${fmt(es.reduce((s,e)=>s+(+e.protein||0),0))} · F ${fmt(es.reduce((s,e)=>s+(+e.fat||0),0))} · C ${fmt(es.reduce((s,e)=>s+(+e.carbs||0),0))}` : timeOf(p.takenAt);
    rows.push(`<div class="food"><img src="${u}" alt=""><div><div class="fn">${name}</div><div class="fm">${mac}</div></div><div class="kc">${kc === null ? "" : fmt(kc)}</div></div>`);
  }
  for (const ml of x.meals){ const es = mealEntries(x, ml.id);
    const kc = es.length ? es.reduce((s, e) => s + (+e.calories || 0), 0) : null;
    const sub = es.length ? esc(es.map(e => e.food).join(", ")) + ` · P ${fmt(es.reduce((s,e)=>s+(+e.protein||0),0))}` : timeOf(ml.at) + ' · <span class="muted">Waiting for Pulse</span>';
    rows.push(`<div class="food meal"><div class="ph">✍️</div><div><div class="fn">${esc(ml.text)}</div><div class="fm">${sub}</div></div><div class="kc">${kc === null ? "" : fmt(kc)}</div></div>`);
  }
  const ids = new Set(x.photos.map(p => p.id).concat(x.meals.map(m => m.id)));
  x.entries.filter(e => !(e.photoId && ids.has(e.photoId)) && !(e.mealId && ids.has(e.mealId))).forEach(e => {
    rows.push(`<div class="food"><div class="ph">🍽️</div><div><div class="fn">${esc(e.food || "Food")}</div><div class="fm">P ${fmt(e.protein)} · F ${fmt(e.fat)} · C ${fmt(e.carbs)}${e.note ? " · " + esc(e.note) : ""}</div></div><div class="kc">${fmt(e.calories)}</div></div>`);
  });
  return rows;
}
async function renderToday(){
  const sd = sel(), x = merged(sd), rows = await foodRows(x, true);
  $("#foodLbl").textContent = sd === today() ? "Today's food" : "Food · " + shortD(sd);
  $("#todayList").innerHTML = rows.length ? rows.join("") : `<div class="empty">No food ${sd === today() ? "yet today" : "logged " + shortD(sd)}. Tap <b>+</b> to add a photo or write it down.</div>`;
}

let prepT = null;
function render(){
  const sd = sel(), isT = sd === today();
  $("#hdrDate").textContent = shortD(sd); $("#hdrDate").classList.toggle("past", !isT);
  $("#hdrDate").setAttribute("aria-label", isT ? "Showing today" : "Showing " + fmtD(sd, {weekday:"long", month:"long", day:"numeric"}) + ". Tap to jump to today");
  $("#hdrNext").disabled = isT;
  renderRace(); renderMicros(); renderHero(); renderActivity(); renderWeight(); renderSleep(); renderStats(); renderToday(); renderHdrSend();
  clearTimeout(prepT); prepT = setTimeout(() => prepShare(sel()), 150);   // share sheet needs files ready at tap time
  paintSync();
  if (curDay) renderDay();
}

/* ---------- day view ---------- */
function openDay(date){ curDay = date; $("#day").hidden = false; $("#day").scrollTop = 0; fillDayInputs(); renderDay(); prepShare(date); }
function closeDay(){ if (curDay) selDay = curDay >= today() ? null : curDay; curDay = null; $("#day").hidden = true; render(); }
function fillDayInputs(){
  const p = phoneDay(curDay), x = merged(curDay);
  $("#notes").value = p.notes || ""; $("#noteSaved").textContent = "";
  FIELDS.forEach(f => { const el = $("#m_" + f); el.value = isNum(p.manual[f]) ? p.manual[f] : "";
    el.placeholder = x.src[f] === "pulse" ? "Pulse: " + x.m[f] : (f === "bmi" && x.src.bmi === "auto" ? "auto " + fmt(x.m.bmi, 1) : ""); });
  $("#bmiHint").textContent = heightIn() ? "auto" : "";
}
async function renderDay(){
  const d = curDay, x = merged(d), t = today();
  $("#dayName").textContent = d === t ? "Today" : d === addDays(t, -1) ? "Yesterday" : fmtD(d, {weekday:"long"});
  $("#dayDate").textContent = fmtD(d, {weekday:"short", month:"short", day:"numeric", year:"numeric"});
  $("#dayNext").disabled = d >= t; $("#dayNext").style.opacity = d >= t ? .3 : 1;
  const b = $("#dayBadge"); b.className = "badge " + x.status; b.textContent = STATUS_TXT[x.status];
  const T = x.totals, kc = T && isNum(T.calories) ? +T.calories : null;
  const bar = (lbl, k, col) => { const v = T && isNum(T[k]) ? +T[k] : null, tg = S[k];
    return `<div class="mbar"><span>${lbl}</span><span class="tr"><i style="width:${v === null ? 0 : Math.min(100, v/tg[1]*100)}%;background:${col}"></i></span><span class="vv">${v === null ? "—" : Math.round(v)} / ${rangeTxt(tg)}g</span></div>`; };
  const hasMicro = T && MICROS.some(k => isNum(T[k]));
  $("#dayTotals").innerHTML = `<div class="totRow"><div><div class="label">Calories</div><div class="bignum">${kc === null ? "—" : fmt(kc)}<small> / ${rangeTxt(S.cal)}</small></div></div></div>
    <div class="mbars">${bar("Protein","protein","var(--pro)")}${bar("Fat","fat","var(--fat)")}${bar("Carbs","carbs","var(--carb)")}</div>`
    + (hasMicro ? `<div class="dayMicros">${microPillsHTML(T)}</div>` : "");
  const pn = $("#pulseNote"); pn.hidden = !x.pulseNote; pn.innerHTML = x.pulseNote ? "<b>Pulse:</b> " + esc(x.pulseNote) : "";
  const byPhoto = {}; x.entries.forEach(e => { if (e.photoId) (byPhoto[e.photoId] = byPhoto[e.photoId] || []).push(e); });
  const cards = [];
  for (const p of x.photos){
    const es = byPhoto[p.id] || [], u = await photoURL(p.id);
    const info = es.length ? es.map(e => `<div class="fn">${esc(e.food)}</div><div class="fm">${fmt(e.calories)} kcal · P ${fmt(e.protein)} · F ${fmt(e.fat)} · C ${fmt(e.carbs)}${e.note ? "<br>" + esc(e.note) : ""}</div>`).join("")
      : `<div class="fm">${x.status === "none" ? "Not sent yet" : "Waiting for Pulse"}</div>`;
    cards.push(`<div class="pcard"><img src="${u}" alt="" data-view="${p.id}"><span class="tm">${timeOf(p.takenAt)}</span><button class="del" data-del="${p.id}" aria-label="Delete photo">✕</button><div class="pi">${info}</div></div>`);
  }
  if (curDay !== d) return;
  $("#photoGrid").innerHTML = cards.length ? cards.join("") : (x.meals.length ? "" : '<div class="empty" style="grid-column:1/-1">Nothing logged for this day yet.</div>');
  $("#mealList").innerHTML = x.meals.map(ml => { const es = mealEntries(x, ml.id);
    const info = es.length ? es.map(e => `${esc(e.food)} · ${fmt(e.calories)} kcal · P ${fmt(e.protein)}`).join("<br>") : (x.status === "none" ? "Not sent yet" : "Waiting for Pulse");
    return `<div class="food meal"><div class="ph">✍️</div><div><div class="fn">${esc(ml.text)}</div><div class="fm">${timeOf(ml.at)} · ${info}</div></div><button class="mdel" data-delmeal="${esc(ml.id)}" aria-label="Delete typed meal">✕</button></div>`; }).join("");
  const ids = new Set(x.photos.map(p => p.id).concat(x.meals.map(m => m.id)));
  const extra = x.entries.filter(e => !(e.photoId && ids.has(e.photoId)) && !(e.mealId && ids.has(e.mealId)));
  $("#otherEntries").innerHTML = extra.length ? '<div class="label">Other items</div>' + extra.map(e => `<div class="food"><div class="ph">🍽️</div><div><div class="fn">${esc(e.food || "Food")}</div><div class="fm">P ${fmt(e.protein)} · F ${fmt(e.fat)} · C ${fmt(e.carbs)}${e.note ? " · " + esc(e.note) : ""}</div></div><div class="kc">${fmt(e.calories)}</div></div>`).join("") : "";
  const p = DAYS[d] || {};
  const verb = syncOn() ? "Ping Pulse" : "Send to Pulse";
  $("#submitBtn").textContent = p.submittedAt ? (x.newSince ? `${verb} again (${x.newSince} new)` : `${verb} again`) : verb;
  const mode = sendMode();
  $("#sendHow").textContent = mode === "shortcut" ? `Runs your “${S.shortcutName || "Send to Pulse"}” Shortcut, which posts the day to Pulse.`
    : mode === "direct" ? "Posts the day to Pulse's webhook." : syncOn() ? "Already synced to your private repo. This just tells Pulse to review now: pick Pulse's chat in the share sheet." : "Opens the share sheet. Pick Pulse's chat to send the photos and notes.";
  $("#shareBtn").hidden = mode === "share";
  $("#sendStatus").textContent = p.submittedAt ? `Sent ${new Date(p.submittedAt).toLocaleString("en-US",{timeZone:TZ,month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})} via ${({direct:"webhook ✓",shortcut:"Shortcut",share:"share sheet"})[p.submittedVia] || p.submittedVia}` : "";
}

let noteT = null, manT = null;
let lastEditDay = null;
async function flushEdits(){ if (!lastEditDay || (!noteT && !manT)) return; clearTimeout(noteT); clearTimeout(manT); noteT = manT = null; await savePhoneDay(lastEditDay); }
$("#notes").addEventListener("input", () => { const d = curDay; lastEditDay = d; phoneDay(d).notes = $("#notes").value; clearTimeout(noteT);
  $("#noteSaved").textContent = "…"; noteT = setTimeout(async () => { noteT = null; await savePhoneDay(d); $("#noteSaved").textContent = "Saved"; prepShare(d); }, 400); });
FIELDS.forEach(f => $("#m_" + f).addEventListener("input", e => { const d = curDay; lastEditDay = d; const v = e.target.value.trim().replace(/,/g, "");
  const man = phoneDay(d).manual; if (v === "" ) delete man[f]; else if (isNum(v)) man[f] = +v; else return;
  clearTimeout(manT); $("#manSaved").textContent = "…";
  manT = setTimeout(async () => { manT = null; await savePhoneDay(d); $("#manSaved").textContent = "Saved"; renderDay(); prepShare(d); if (f === "weight") fillBMIPlaceholder(); }, 400); }));
function fillBMIPlaceholder(){ const x = merged(curDay); const el = $("#m_bmi"); if (!el.value) el.placeholder = x.src.bmi === "auto" ? "auto " + fmt(x.m.bmi, 1) : (x.src.bmi === "pulse" ? "Pulse: " + x.m.bmi : ""); }
$("#dayBack").onclick = closeDay;
$("#dayPrev").onclick = () => openDay(addDays(curDay, -1));
$("#dayNext").onclick = () => { if (curDay < today()) openDay(addDays(curDay, 1)); };
$("#dayAdd").onclick = () => openAdd();
$("#photoGrid").addEventListener("click", async e => {
  const del = e.target.closest("[data-del]"), v = e.target.closest("[data-view]");
  const dm = e.target.closest("[data-delmeal]");
  if (dm){ if (!confirm("Delete this typed meal?")) return; const pd = phoneDay(curDay); pd.meals = (pd.meals || []).filter(m => m.id !== dm.dataset.delmeal); await savePhoneDay(curDay); render(); return; }
  if (del){ if (!confirm("Delete this photo?")) return; await idbDel("photos", del.dataset.del); PHOTOS = PHOTOS.filter(p => p.id !== del.dataset.del); syncQ({t:"delphoto", id:del.dataset.del, date:curDay}); syncQ({t:"day", date:curDay}); renderDay(); prepShare(curDay); return; }
  if (v){ $("#viewImg").src = await photoURL(v.dataset.view, "full"); $("#viewer").hidden = false; }
});
$("#viewClose").onclick = () => $("#viewer").hidden = true; $("#viewer").onclick = e => { if (e.target.id === "viewer") $("#viewer").hidden = true; };

/* ---------- add photo ---------- */
function openAdd(){ const d = curDay || sel(); $("#addTitle").textContent = "Add to " + dayLabel(d); $("#addSheet").hidden = false; }
$("#fab").onclick = openAdd;
$("#addCancel").onclick = () => $("#addSheet").hidden = true;
$("#addSheet").onclick = e => { if (e.target.id === "addSheet") $("#addSheet").hidden = true; };
$("#takePhoto").onclick = () => { $("#addSheet").hidden = true; $("#camIn").click(); };
$("#pickPhoto").onclick = () => { $("#addSheet").hidden = true; $("#libIn").click(); };
/* typed meals (v2.0): saved on the day like photos, synced in days/<date>.json, queued for Pulse review */
let mealDay = null;
$("#writeFood").onclick = () => { mealDay = curDay || sel(); $("#addSheet").hidden = true;
  $("#mealTitle").textContent = "Write down your food · " + dayLabel(mealDay); $("#mealText").value = ""; $("#mealSheet").hidden = false; setTimeout(() => $("#mealText").focus(), 50); };
$("#mealCancel").onclick = () => $("#mealSheet").hidden = true;
$("#mealSheet").onclick = e => { if (e.target.id === "mealSheet") $("#mealSheet").hidden = true; };
async function addMeal(text, date){
  text = String(text || "").trim(); if (!text) return null;
  const p = phoneDay(date), now = new Date();
  const ml = {id:"m" + now.getTime().toString(36) + Math.random().toString(36).slice(2, 6), at:nowLocalISO(), text:text.slice(0, 2000)};
  p.meals = (p.meals || []).concat(ml); await savePhoneDay(date); render(); if (curDay) prepShare(curDay); return ml;
}
$("#mealSave").onclick = async () => { const t = $("#mealText").value; if (!t.trim()){ toast("Type what you ate first"); return; }
  await addMeal(t, mealDay || sel()); $("#mealSheet").hidden = true; toast("Saved to " + dayLabel(mealDay || sel()) + (syncOn() ? " · syncing" : "")); };
["#camIn", "#libIn"].forEach(s => $(s).addEventListener("change", async e => { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) await addFiles(fs, curDay || sel()); if (curDay) prepShare(curDay); }));

/* ---------- submit to Pulse ---------- */
function b64(blob){ return new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.readAsDataURL(blob); }); }
async function buildPayload(date){
  const x = merged(date), p = phoneDay(date), photos = [];
  let edge = 640, q = 0.72;
  for (let pass = 0; pass < 3; pass++){
    photos.length = 0; let size = 0;
    for (const ph of x.photos){
      const rec = await idbGet("photos", ph.id); if (!rec) continue;
      let blob = rec.small;
      if (pass > 0 || !blob){ const im = await createImageBitmap(rec.full); blob = await toJpeg(im, edge, q); }
      const data = await b64(blob); size += data.length;
      photos.push({id:ph.id, takenAt:ph.takenAt, mime:"image/jpeg", base64:data});
    }
    if (size < 1.3e6) break; edge = pass ? 420 : 512; q = pass ? 0.55 : 0.62;   // shrink until under ~1.3 MB
  }
  const manual = {}; FIELDS.forEach(f => manual[f] = isNum(p.manual[f]) ? +p.manual[f] : null);
  return {app:"food-tracker", version:APP_VERSION, date, tz:TZ, sentAt:nowLocalISO(), notes:p.notes || "", manual,
    heightIn: heightIn(), meals:(p.meals || []).map(m => ({id:m.id, at:m.at, text:m.text})), photos};
}
async function markSent(date, via, ids){ const p = phoneDay(date); ids = (ids || []).concat((p.meals || []).map(m => m.id)); p.submittedAt = new Date().toISOString(); p.submittedVia = via; p.submittedIds = ids; await savePhoneDay(date); render(); }
let sending = false;
function sendMode(){ return S.sendMode === "shortcut" ? "shortcut" : (S.sendMode === "direct" && S.webhookUrl && S.senderKey) ? "direct" : "share"; }
let failDay = null;
function dayHasContent(d){ const p = DAYS[d] || {}; return photosOn(d).length > 0 || (p.meals || []).length > 0 || !!(p.notes || "").trim() || FIELDS.some(f => p.manual && isNum(p.manual[f])); }
// One send path for both the header pill (today) and the day view button. Must be called straight from the tap.
function sendDay(d, btn){
  if (sending) return; failDay = d;
  if (!dayHasContent(d)){ toast("Nothing to send yet. Add a photo, a note or your numbers first."); return; }
  if (S.sendMode === "shortcut") return viaShortcut(d);
  if (S.sendMode === "direct" && S.webhookUrl && S.senderKey) return viaWebhook(d, btn);
  return shareDay(d);                                   // default: iOS share sheet
}
$("#submitBtn").onclick = () => sendDay(curDay, $("#submitBtn"));
$("#hdrSend").onclick = () => sendDay(sel(), $("#hdrSend"));
function setSel(d){ selDay = d >= today() ? null : d; render(); }
$("#hdrPrev").onclick = () => setSel(addDays(sel(), -1));
$("#hdrNext").onclick = () => { if (sel() < today()) setSel(addDays(sel(), 1)); };
$("#hdrDate").onclick = () => { if (sel() !== today()){ setSel(today()); toast("Back to today"); } };
function renderHdrSend(){
  const t = sel(), x = merged(t), p = DAYS[t] || {}, b = $("#hdrSend"), st = $("#hdrSendSt");
  let s, cls;
  if (x.status === "reviewed" && !x.newSince){ s = "Reviewed ✓"; cls = "done"; }
  else if (x.status === "question"){ s = "Pulse asked"; cls = "ask"; }
  else if (p.submittedAt && x.newSince){ s = x.newSince + " new since send"; cls = ""; }
  else if (p.submittedAt){ s = "Sent " + new Date(p.submittedAt).toLocaleTimeString("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}); cls = "done"; }
  else { s = dayHasContent(t) ? "Not sent" : "Nothing yet"; cls = ""; }
  st.textContent = s; b.className = "sendPill " + cls; b.querySelector("b").textContent = syncOn() ? "Ping Pulse" : "Send to Pulse";
  b.setAttribute("aria-label", "Send " + (t === today() ? "today" : shortD(t)) + " to Pulse. " + s);
}
async function viaWebhook(d, btn){
  if (!S.webhookUrl || !S.senderKey){ toast("Paste Pulse's webhook URL and sender key in Settings first"); openSettings(); return; }
  sending = true; btn = btn || $("#submitBtn"); const old = btn.innerHTML; btn.disabled = true; if (btn.id === "submitBtn") btn.textContent = "Sending…";
  try{
    const pl = await buildPayload(d), body = JSON.stringify(pl);
    const h = {"Content-Type":"application/json"}; h[S.authHeader || "Authorization"] = (S.authScheme || "") + S.senderKey;
    let r;
    try{ r = await fetch(S.webhookUrl, {method:"POST", headers:h, body}); }
    catch(e){ // network down or browser blocked it (CORS)
      $("#failMsg").textContent = navigator.onLine === false ? "You're offline. Try again with signal, or share the day instead."
        : "The browser blocked the direct send (the webhook server doesn't allow web pages to call it, CORS). Nothing was sent. Share the day into Pulse's chat, or use the iOS Shortcut.";
      $("#failSheet").hidden = false; return; }
    if (r.ok){ await markSent(d, "direct", pl.photos.map(p => p.id)); toast("Sent to Pulse ✓"); }
    else { let m = ""; try{ m = (await r.json()).message || ""; }catch(e){}
      $("#failMsg").textContent = `Pulse's webhook answered ${r.status}${m ? " (" + m + ")" : ""}. ` + (r.status === 401 || r.status === 403 ? "Check the sender key in Settings." : r.status === 413 ? "Too much data; try fewer photos." : "Check the URL in Settings, or that Pulse's routine isn't paused.");
      $("#failSheet").hidden = false; }
  } finally { sending = false; btn.disabled = false; if (btn.id !== "submitBtn") btn.innerHTML = old; render(); }
}
function viaShortcut(d){
  const name = S.shortcutName || "Send to Pulse";
  const pr = buildPayload(d);
  const go = async () => { const pl = await pr; await markSent(d, "shortcut", pl.photos.map(p => p.id));
    location.href = "shortcuts://run-shortcut?name=" + encodeURIComponent(name); };
  try{
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write){ // must start inside the tap (iOS)
      navigator.clipboard.write([new ClipboardItem({"text/plain": pr.then(pl => new Blob([JSON.stringify(pl)], {type:"text/plain"}))})])
        .then(go, e => toast("Couldn't copy the day: " + e.message));
    } else pr.then(pl => navigator.clipboard.writeText(JSON.stringify(pl))).then(go, e => toast("Couldn't copy the day: " + e.message));
  }catch(e){ toast("Couldn't copy the day: " + e.message); }
}

/* ---------- share sheet fallback ---------- */
const shareCache = {};
async function shareParts(d){
  const x = merged(d), p = phoneDay(d), files = [];
  if (syncOn()) return {files, title:"Fuel " + d, text:`Fuel: please review ${fmtD(d,{weekday:"short",month:"short",day:"numeric"})} (${d}). Everything is synced to ${S.syncRepo}: ${x.photos.length} photo${x.photos.length === 1 ? "" : "s"}${x.meals.length ? ", " + x.meals.length + " typed meal" + (x.meals.length === 1 ? "" : "s") : ""}${p.notes ? ", notes" : ""}.`};
  for (const ph of x.photos){ const rec = await idbGet("photos", ph.id); if (rec) files.push(new File([rec.small || rec.full], ph.id + ".jpg", {type:"image/jpeg"})); }
  const man = FIELDS.filter(f => isNum(p.manual[f])).map(f => ({weight:"Weight lb",bmi:"BMI",bodyFat:"Body fat %",muscle:"Muscle %",steps:"Steps",activeCal:"Move cal",exerciseMin:"Exercise min",distanceMi:"Distance mi",standHrs:"Stand hrs"})[f] + ": " + p.manual[f]);
  const text = `Food log for ${fmtD(d,{weekday:"short",month:"short",day:"numeric",year:"numeric"})} (${d}), ${files.length} photo${files.length === 1 ? "" : "s"}.\n` +
    (p.notes ? "Notes: " + p.notes + "\n" : "") + (x.meals.length ? "Typed meals:\n" + x.meals.map(m => "- " + timeOf(m.at) + ": " + m.text).join("\n") + "\n" : "") + (man.length ? man.join(" · ") + "\n" : "") + (files.length ? "Photo ids: " + x.photos.map(x => x.id).join(", ") : "");
  return {files, text, title:"Food log " + d};
}
async function prepShare(d){ try{ shareCache[d] = await shareParts(d); }catch(e){} }
async function shareDay(d){
  $("#failSheet").hidden = true;
  let parts = shareCache[d]; if (!parts) parts = await shareParts(d);
  if (!navigator.share){ try{ await navigator.clipboard.writeText(parts.text); toast("Sharing isn't available here; day summary copied"); }catch(e){ toast("Sharing isn't available in this browser"); } return; }
  const data = {title:parts.title, text:parts.text};
  if (parts.files.length && navigator.canShare && navigator.canShare({files:parts.files})) data.files = parts.files;
  try{ await navigator.share(data); await markSent(d, "share", phoneDay(d) && photosOn(d).map(p => p.id)); toast("Shared. If you picked Pulse's chat, hit send there."); }
  catch(e){ if (e.name === "NotAllowedError") toast("Tap Share again"); else if (e.name !== "AbortError") toast("Share failed: " + e.message); }
}
$("#shareBtn").onclick = () => shareDay(curDay);
$("#failShare").onclick = () => shareDay(failDay || curDay || sel());
$("#failShortcut").onclick = () => { $("#failSheet").hidden = true; viaShortcut(failDay || curDay || sel()); };
$("#failClose").onclick = () => $("#failSheet").hidden = true;

/* ---------- two-way sync with the PRIVATE repo (GitHub Contents API) ----------
   Phone (IndexedDB) stays the source of truth. Each change queues an op; the queue is pushed (debounced) to
   <repo>/days/<date>.json and <repo>/photos/<date>/<id>.jpg. Pulse writes <repo>/log.json; we read it back. */
const K_Q = NS + "syncq", K_SHA = NS + "sha";
let SQ = loadJSON(K_Q) || [], SHA = loadJSON(K_SHA) || {}, syncState = "off", syncMsg = "", syncAt = null, syncBusy = false, syncT = null, retryT = null, logSrc = null;
const syncOn = () => !!(S.syncKey && S.syncRepo);
const repoOf = r => String(r || "").trim().replace(/^https:\/\/github\.com\//, "").replace(/\/$/, "");
const ghURL = (p, repo) => "https://api.github.com/repos/" + repoOf(repo || S.syncRepo) + "/contents/" + p;
const ghH = (extra) => Object.assign({"Authorization":"Bearer " + S.syncKey.trim(), "X-GitHub-Api-Version":"2022-11-28", "Accept":"application/vnd.github+json"}, extra || {});
function saveQ(){ localStorage.setItem(K_Q, JSON.stringify(SQ)); localStorage.setItem(K_SHA, JSON.stringify(SHA)); }
function syncQ(op){
  const k = op.t + ":" + (op.id || op.date);
  if (op.t === "photo") SQ = SQ.filter(o => !(o.t === "delphoto" && o.id === op.id));
  if (op.t === "delphoto") SQ = SQ.filter(o => !(o.t === "photo" && o.id === op.id));
  if (!SQ.some(o => o.t + ":" + (o.id || o.date) === k)) SQ.push(op);
  saveQ(); if (syncOn()){ syncState = syncState === "error" ? "error" : "pending"; paintSync(); clearTimeout(syncT); syncT = setTimeout(runSync, 1500); }
}
function syncAll(){ Object.keys(DAYS).forEach(d => syncQ({t:"day", date:d})); PHOTOS.forEach(p => syncQ({t:"photo", id:p.id, date:p.date})); }
const strB64 = s => b64(new Blob([s], {type:"text/plain"}));
async function ghSha(path, repo){ const r = await fetch(ghURL(path, repo) + "?t=" + Date.now(), {headers:ghH(), cache:"no-store"}); if (r.status === 404) return null; if (!r.ok) throw httpErr(r); return (await r.json()).sha; }
function httpErr(r){ const e = new Error("HTTP " + r.status); e.status = r.status; return e; }
async function ghPut(path, b64data, msg, once, repo){
  const body = {message:msg, content:b64data}; if (SHA[path]) body.sha = SHA[path];
  const r = await fetch(ghURL(path, repo), {method:"PUT", headers:ghH({"Content-Type":"application/json"}), body:JSON.stringify(body)});
  if (r.ok){ SHA[path] = (await r.json()).content.sha; return; }
  if ((r.status === 409 || r.status === 422) && !once){ SHA[path] = await ghSha(path, repo); if (!SHA[path]) delete SHA[path]; return ghPut(path, b64data, msg, true, repo); }
  throw httpErr(r);
}
async function ghDel(path, msg){
  const sha = SHA[path] || await ghSha(path); if (!sha) return;
  const r = await fetch(ghURL(path), {method:"DELETE", headers:ghH({"Content-Type":"application/json"}), body:JSON.stringify({message:msg, sha})});
  if (!r.ok && r.status !== 404 && r.status !== 422) throw httpErr(r); delete SHA[path];
}
function dayDoc(date){
  const p = DAYS[date] || {}, man = {}; FIELDS.forEach(f => man[f] = isNum((p.manual || {})[f]) ? +p.manual[f] : null);
  return {schema:1, app:"fuel", version:APP_VERSION, date, updatedAt:p.updatedAt || nowLocalISO(), notes:p.notes || "", manual:man,
    heightIn: heightIn(), submittedAt:p.submittedAt || null, submittedVia:p.submittedVia || null,
    photos: photosOn(date).map(x => ({id:x.id, takenAt:x.takenAt, path:"photos/" + date + "/" + x.id + ".jpg"})),
    meals: (p.meals || []).map(m => ({id:m.id, at:m.at, text:m.text}))};
}
async function runSync(){
  if (!syncOn() || syncBusy) return; if (!SQ.length){ syncState = "ok"; paintSync(); raceWrite(); return; }
  if (navigator.onLine === false){ syncState = "offline"; paintSync(); return; }
  syncBusy = true; syncState = "syncing"; paintSync(); clearTimeout(retryT);
  try{
    while (SQ.length){
      const op = SQ[0];
      if (op.t === "day") await ghPut("days/" + op.date + ".json", await strB64(JSON.stringify(dayDoc(op.date), null, 1)), "Fuel app: day " + op.date);
      else if (op.t === "photo"){ const rec = await idbGet("photos", op.id);
        if (rec) await ghPut("photos/" + op.date + "/" + op.id + ".jpg", await b64(rec.full || rec.small), "Fuel app: photo " + op.id); }
      else if (op.t === "consent"){ if (PID === "eduardo") await ghPut("pulse-consent.json", await strB64(JSON.stringify(consentDoc(), null, 1)), "Fuel app: Pulse consent " + (S.pulseConsent ? "ON" : "OFF")); }
      else if (op.t === "delphoto") await ghDel("photos/" + op.date + "/" + op.id + ".jpg", "Fuel app: delete photo " + op.id);
      SQ.shift(); saveQ();
    }
    syncState = "ok"; syncAt = Date.now(); syncMsg = "";
  }catch(e){
    if (e.status === 401 || e.status === 403){ syncState = "error"; syncMsg = "Sync key rejected (check it in Settings)"; }
    else if (e.status === 404){ syncState = "error"; syncMsg = "Repo not found or key can't see it"; }
    else { syncState = "offline"; syncMsg = ""; retryT = setTimeout(runSync, 60000); }
  } finally { syncBusy = false; saveQ(); paintSync(); }
  if (SQ.length && syncState === "ok") runSync();
  else if (syncState === "ok") raceWrite();
}
const consentDoc = () => ({allowed: !!S.pulseConsent, updatedAt: nowLocalISO(), by:"Eduardo (Fuel app setting)", app:APP_VERSION});
function syncAllOps(){ syncAll(); if (PID === "eduardo") syncQ({t:"consent", date:"flag"}); }
function syncText(){
  if (!syncOn()) return "Sync off · add a Sync key in Settings";
  if (syncState === "syncing") return "Syncing… (" + SQ.length + ")";
  if (syncState === "offline") return "Offline · " + SQ.length + " waiting, will retry";
  if (syncState === "error") return syncMsg || "Sync error";
  if (SQ.length) return SQ.length + " waiting to sync";
  return "Synced" + (syncAt ? " " + new Date(syncAt).toLocaleTimeString("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}) : "");
}
function paintSync(){
  const d = $("#syncDot"); if (!d) return;
  const sb = $("#syncBtn"); if (sb && !syncNowBusy) sb.classList.toggle("err", syncOn() && syncState === "error");
  const st = !syncOn() ? (online === true ? "ok" : online === false ? "off" : "") : syncState === "ok" && !SQ.length ? "ok" : syncState === "error" ? "err" : syncState === "syncing" || syncState === "pending" ? "busy" : "off";
  d.className = "syncdot " + st;
  $("#foot").textContent = APP_VERSION + " · " + syncText() + (logAt ? " · Pulse data " + new Date(logAt).toLocaleTimeString("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}) + (logSrc === "private" ? " (private)" : "") : "");
  const ss = $("#syncStatus"); if (ss) ss.textContent = syncText();
}

/* ---------- Pulse data: private repo log.json (with Sync key), else public stub/cache ---------- */
async function refresh(){
  let got = null, keepCache = false;
  if (syncOn()){
    try{ const r = await fetch(ghURL("log.json") + "?t=" + Date.now(), {headers:ghH({"Accept":"application/vnd.github.raw+json"}), cache:"no-store"});
      if (r.ok){ got = await r.json(); logSrc = "private"; }
      else if (r.status === 401 || r.status === 403 || r.status === 404){ syncState = "error"; syncMsg = r.status === 404 ? "Repo not found or key can't see it" : "Sync key rejected (check it in Settings)"; }
    }catch(e){}
  }
  if (!got){
    try{ const r = await fetch("data/log.json?t=" + Date.now(), {cache:"no-store"});
      if (r.ok){ const pub = await r.json(); if (!pub.moved || !(loadJSON(K_LOG) || {}).log) { got = pub; logSrc = "public"; } else keepCache = true; }
    }catch(e){}
  }
  if (got){ LOG = got; LOG.days = LOG.days || {}; logAt = Date.now(); online = true; localStorage.setItem(K_LOG, JSON.stringify({log:LOG, at:logAt})); }
  else online = keepCache ? true : false;
  await raceRefresh();
  render(); if (curDay) fillDayInputsKeepFocus();
  if (syncOn()) runSync();
  return got ? logSrc : keepCache ? "cache" : null;
}

/* ---------- Sync now: header ↻ button and pull-to-refresh ---------- */
let syncNowBusy = false;
async function syncNow(){
  if (syncNowBusy) return; syncNowBusy = true;
  const btn = $("#syncBtn"); btn.classList.remove("done", "err"); btn.classList.add("spin");
  const before = JSON.parse(JSON.stringify(LOG.days || {}));
  try{
    await flushEdits();
    if (syncOn() && SQ.length){ clearTimeout(syncT); await runSync(); }
    for (let i = 0; syncBusy && i < 120; i++) await new Promise(r => setTimeout(r, 250));   // let an in-flight push finish
    const src = await refresh();
    if (syncOn() && SQ.length && !syncBusy) await runSync();
    btn.classList.remove("spin");
    if (syncOn() && syncState === "error"){ btn.classList.add("err"); toast(syncMsg || "Sync error"); return; }
    if (!src){ btn.classList.add("err"); toast("Offline · showing saved data" + (SQ.length ? `, ${SQ.length} waiting` : "")); setTimeout(() => btn.classList.remove("err"), 2500); return; }
    const after = LOG.days || {}, changed = Object.keys(after).filter(d => JSON.stringify(after[d]) !== JSON.stringify(before[d])).sort();
    const md = d => (+d.slice(5,7)) + "/" + (+d.slice(8));
    let msg;
    if (changed.length){ const d = changed[changed.length - 1], rev = (after[d] || {}).status === "reviewed";
      msg = "Updated · " + (rev ? "Pulse reviewed " : "Pulse data for ") + md(d) + (changed.length > 1 ? ` (+${changed.length - 1} more)` : ""); }
    else msg = "Up to date";
    if (!syncOn()) msg += src === "cache" ? " · saved copy (add Sync key for Pulse's latest)" : "";
    else if (SQ.length) msg += ` · ${SQ.length} still waiting to upload`;
    btn.classList.add("done"); toast(msg); setTimeout(() => btn.classList.remove("done"), 1600);
  } finally { btn.classList.remove("spin"); syncNowBusy = false; paintSync(); }
}
$("#syncBtn").onclick = syncNow;
function pullToRefresh(el, scrollTop){
  const ptr = $("#ptr"); let y0 = null, dy = 0;
  el.addEventListener("touchstart", e => { if (syncNowBusy || scrollTop() > 0 || e.touches.length !== 1 || !$("#setSheet").hidden || !$("#addSheet").hidden) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, {passive:true});
  el.addEventListener("touchmove", e => { if (y0 === null) return; dy = e.touches[0].clientY - y0;
    if (dy <= 0 || scrollTop() > 0){ ptr.style.opacity = 0; ptr.style.transform = "translateY(-60px)"; return; }
    const k = Math.min(1, dy / 80); ptr.style.opacity = k; ptr.style.transform = `translateY(${Math.min(70, dy * 0.6) - 10}px) rotate(${dy * 3}deg)`; }, {passive:true});
  el.addEventListener("touchend", async () => { if (y0 === null) return; const go = dy > 80; y0 = null;
    if (!go){ ptr.style.opacity = 0; ptr.style.transform = "translateY(-60px)"; return; }
    ptr.classList.add("go"); ptr.style.transform = "translateY(40px)"; ptr.style.opacity = 1;
    await syncNow(); ptr.classList.remove("go"); ptr.style.opacity = 0; ptr.style.transform = "translateY(-60px)"; }, {passive:true});
}
pullToRefresh($("#dash"), () => window.scrollY || document.documentElement.scrollTop);
pullToRefresh($("#day"), () => $("#day").scrollTop);
function fillDayInputsKeepFocus(){ const a = document.activeElement; if (a && (a.id === "notes" || (a.id || "").startsWith("m_"))) return; fillDayInputs(); }

/* ---------- settings ---------- */
const SF = ["webhookUrl","senderKey","authHeader","authScheme","sendMode","shortcutName","startWeight","startDate","goalWeight","syncKey","syncRepo","raceRepo"];
function openSettings(){
  SF.forEach(k => $("#s_" + k).value = S[k] ?? "");
  $("#s_heightFt").value = isNum(S.heightIn) ? Math.floor(S.heightIn / 12) : ""; $("#s_heightIn").value = isNum(S.heightIn) ? +(S.heightIn % 12).toFixed(1) : "";
  ["cal","protein","fat","carbs"].forEach(k => { $("#s_" + k + "0").value = S[k][0]; $("#s_" + k + "1").value = S[k][1]; });
  $("#s_pulseConsent").checked = !!S.pulseConsent; paintProfileSettings();
  $("#setVer").textContent = "Fuel · " + APP_VERSION + " · " + (ME ? ME.name : "no profile"); setStatus(); $("#setSheet").hidden = false;
}
function setStatus(){ $("#setStatus").textContent = (online ? "Pulse data synced " : online === false ? "Offline · Pulse data from " : "Pulse data ") + (logAt ? new Date(logAt).toLocaleString("en-US",{timeZone:TZ,month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "not loaded yet"); }
function readSettings(){
  SF.forEach(k => { let v = $("#s_" + k).value.trim(); if (["startWeight","goalWeight"].includes(k)) v = isNum(v) ? +v : DEF[k]; if (k === "authHeader" && !v) v = "Authorization"; if (k === "authScheme") v = v ? v + " " : ""; S[k] = v; });
  const ft = $("#s_heightFt").value.trim(), inch = $("#s_heightIn").value.trim();
  S.heightIn = (isNum(ft) || isNum(inch)) ? (+ft || 0) * 12 + (+inch || 0) : null; if (S.heightIn === 0) S.heightIn = null;
  ["cal","protein","fat","carbs"].forEach(k => { const a = $("#s_" + k + "0").value, b = $("#s_" + k + "1").value;
    if (isNum(a) && isNum(b)) S[k] = [Math.min(+a, +b), Math.max(+a, +b)]; });
  if (!S.raceRepo) S.raceRepo = RACE_REPO;
  const consent = $("#s_pulseConsent").checked; if (PID === "eduardo" && consent !== !!S.pulseConsent){ S.pulseConsent = consent; syncQ({t:"consent", date:"flag"});
    toast(consent ? "Pulse can now see your full log" : "Pulse sees only your race progress"); }
  const wasOn = readSettings.lastOn; saveSettings(); render(); readSettings.lastOn = syncOn();
  if (syncOn() && !wasOn){ syncState = "pending"; syncAllOps(); refresh(); }   // key just added: backfill everything
}
$("#setSheet").addEventListener("change", readSettings);
$("#setSheet").addEventListener("input", e => { if (["s_senderKey","s_webhookUrl"].includes(e.target.id)) readSettings(); });
$("#showSync").onclick = e => { e.preventDefault(); const k = $("#s_syncKey"); k.type = k.type === "password" ? "text" : "password"; $("#showSync").textContent = k.type === "password" ? "Show" : "Hide"; };
$("#syncNow").onclick = e => { e.preventDefault(); readSettings(); if (!syncOn()){ toast("Paste the Sync key first"); return; } syncAllOps(); refresh(); toast("Syncing everything…"); };
$("#showKey").onclick = e => { e.preventDefault(); const k = $("#s_senderKey"); k.type = k.type === "password" ? "text" : "password"; $("#showKey").textContent = k.type === "password" ? "Show" : "Hide"; };
$("#settingsBtn").onclick = openSettings;
$("#setClose").onclick = () => { readSettings(); $("#setSheet").hidden = true; };
let swReg = null;
$("#setRefresh").onclick = async () => { const b = $("#setRefresh"); b.disabled = true; b.textContent = "Refreshing…";
  try{ if (swReg) await swReg.update(); }catch(e){}
  await refresh(); setStatus(); b.disabled = false; b.textContent = "Refresh"; toast(online ? "Up to date" : "Offline — showing saved data"); };

/* ---------- race (v2.0) ----------
   Lane = percent of own goal lost (race start -> goal), from a 7-day average weight, clamped 0-100.
   Goal is floored at BMI 18.5. Each phone writes only race/<id>.json to the race repo; never food or calories. */
const RACE_KEYS = ["schema","racer","name","start","goal","goalUsed","avg7","avgDays","asOf","stale","pct","lost","toGo","avatar","updatedAt","version"];
const r1 = v => Math.round(v * 10) / 10;
function raceCalc(series, r, asOf){
  const floor = isNum(r.heightIn) && r.heightIn > 0 ? 18.5 * r.heightIn * r.heightIn / 703 : 0;
  const goalUsed = r1(Math.max(+r.goal, floor)), start = +r.start, from = addDays(asOf, -6);
  const win = series.filter(w => w.date >= from && w.date <= asOf && isNum(w.lb));
  let avg = null, stale = false;
  if (win.length) avg = win.reduce((s, w) => s + +w.lb, 0) / win.length;
  else { const prev = series.filter(w => w.date <= asOf && isNum(w.lb)); if (prev.length){ avg = +prev[prev.length - 1].lb; stale = true; } }
  const span = start - goalUsed;
  if (avg === null) return {start, goal:+r.goal, goalUsed, avg7:null, avgDays:0, stale:true, pct:0, lost:0, toGo:r1(Math.max(0, span))};
  const pct = span > 0 ? Math.max(0, Math.min(100, (start - avg) / span * 100)) : 0;
  return {start, goal:+r.goal, goalUsed, avg7:r1(avg), avgDays:win.length, stale, pct:r1(pct), lost:r1(start - avg), toGo:r1(Math.max(0, avg - goalUsed))};
}
// My weigh-ins only (no personal-start placeholder), for the race
function myWeighIns(){ return weightSeries(false); }
function raceEntry(){
  const r = myRacer(); if (!r) return null;
  const c = raceCalc(myWeighIns(), r, today());
  const e = {schema:1, racer:PID, name:racerName(PID), start:c.start, goal:c.goal, goalUsed:c.goalUsed, avg7:c.avg7, avgDays:c.avgDays, asOf:today(), stale:c.stale,
    pct:c.pct, lost:c.lost, toGo:c.toGo, avatar:{type:r.avatarUrl ? "png" : "svg", color:r.color || ME.color, url:r.avatarUrl || null}, updatedAt:nowLocalISO(), version:APP_VERSION};
  Object.keys(e).forEach(k => { if (!RACE_KEYS.includes(k)) delete e[k]; });   // privacy allow-list: race fields only
  return e;
}
const raceGet = async p => { const r = await fetch(ghURL(p, S.raceRepo || RACE_REPO) + "?t=" + Date.now(), {headers:ghH({"Accept":"application/vnd.github.raw+json"}), cache:"no-store"});
  if (r.ok) return r.json(); throw httpErr(r); };
async function raceRefresh(){
  if (!PID) return;
  if (!syncOn()){ RACE.err = "nokey"; return; }
  try{
    const cfg = await raceGet("race/config.json"); RACE.cfg = RACECFG = cfg; RACE.err = "";
    for (const id of Object.keys(cfg.racers || {})){
      try{ RACE.files[id] = await raceGet("race/" + id + ".json"); }catch(e){ if (e.status !== 404) throw e; }
    }
    RACE.at = Date.now();
    await loadAvatars();
  }catch(e){ RACE.err = (e.status === 401 || e.status === 403 || e.status === 404) ? "noaccess" : "offline"; }
  localStorage.setItem(K_RACE, JSON.stringify(RACE));
}
let raceBusy = false;
async function raceWrite(){
  if (raceBusy || !syncOn() || !PID || !RACECFG || RACE.err === "noaccess") return;
  const e = raceEntry(); if (!e) return;
  const sig = JSON.stringify(Object.assign({}, e, {updatedAt:0, version:0}));
  const path = "race/" + PID + ".json";
  if (sig === RACE.sig && RACE.files[PID]) return;   // unchanged: no commit
  raceBusy = true;
  try{
    await ghPut(path, await strB64(JSON.stringify(e, null, 1)), "Fuel app: race progress " + PID, false, S.raceRepo || RACE_REPO);
    RACE.sig = sig; RACE.files[PID] = e; localStorage.setItem(K_RACE, JSON.stringify(RACE)); saveQ();
  }catch(err){ if (err.status === 401 || err.status === 403 || err.status === 404){ RACE.err = "noaccess"; localStorage.setItem(K_RACE, JSON.stringify(RACE)); renderRace(); } }
  finally{ raceBusy = false; }
}
function racerData(id){
  const r = RACECFG && RACECFG.racers && RACECFG.racers[id]; if (!r) return null;
  if (id === PID){ const e = raceEntry(); return Object.assign({}, e, {updatedAt:(RACE.files[id] || {}).updatedAt || e.updatedAt, local:true}); }
  const f = RACE.files[id];
  return f ? f : {racer:id, name:r.name, start:r.start, goal:r.goal, pct:0, lost:0, avg7:null, toGo:null, missing:true};
}
/* Racer art lives in the private race repo (avatarUrl is a repo path like race/avatars/dan.png).
   Fetch with the Sync key, cache as a data URL, refresh when the Contents API sha changes.
   Fall back to the filler cartoon when there is no key, no access, or the file isn't cached yet. */
function avatarPath(id){
  const r = RACECFG && RACECFG.racers && RACECFG.racers[id];
  const u = (r && r.avatarUrl) || ((RACE.files[id] || {}).avatar || {}).url;
  if (!u || typeof u !== "string") return null;
  const p = u.replace(/^\//, "").split("?")[0];
  if (!p || p.includes("..") || /[:\\]/.test(p) || /^https?$/i.test(p.split("/")[0])) return null;
  return p;
}
async function loadAvatar(path){
  if (!path || !syncOn()) return (AVATARS[path] && AVATARS[path].data) || null;
  try{
    const r = await fetch(ghURL(path, S.raceRepo || RACE_REPO) + "?t=" + Date.now(), {headers:ghH(), cache:"no-store"});
    if (!r.ok) throw httpErr(r);
    const j = await r.json();
    const sha = j.sha, b64 = String(j.content || "").replace(/\s/g, "");
    if (AVATARS[path] && AVATARS[path].sha === sha && AVATARS[path].data) return AVATARS[path].data;
    if (!b64) return (AVATARS[path] && AVATARS[path].data) || null;
    const mime = /\.jpe?g$/i.test(path) ? "image/jpeg" : "image/png";
    AVATARS[path] = {data:"data:" + mime + ";base64," + b64, sha, at:Date.now()};
    localStorage.setItem(K_AV, JSON.stringify(AVATARS));
    return AVATARS[path].data;
  }catch(e){ return (AVATARS[path] && AVATARS[path].data) || null; }
}
async function loadAvatars(){
  const ids = Object.keys((RACECFG && RACECFG.racers) || {});
  await Promise.all(ids.map(id => { const p = avatarPath(id); return p ? loadAvatar(p) : null; }));
  paintAvatars();
}
function paintAvatars(){
  if (ME && $("#profChip")) $("#profChip").innerHTML = avatarHTML(PID, 32);
  if ($("#setSheet") && !$("#setSheet").hidden) paintProfileSettings();
  renderRace();
  if ($("#raceSheet") && !$("#raceSheet").hidden) openRace();
}
function avatarHTML(id, size){
  const r = (RACECFG && RACECFG.racers && RACECFG.racers[id]) || {}, P = PROFILES[id] || {}, col = r.color || P.color || "#999";
  const path = avatarPath(id), cached = path && AVATARS[path] && AVATARS[path].data;
  const name = racerName(id);
  if (cached) return `<img class="av photo" src="${cached}" alt="${esc(name)}" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`;
  const hair = id === "eduardo" ? `<path d="M7.5 15.5C7 7 13 3.5 20 3.5S33 7 32.5 15.5c-2-4-6-5.5-12.5-5.5S9.5 11.5 7.5 15.5z" fill="#3a2a1c"/>`
    : `<path d="M7 15C7 7.5 13 3 20 3s13 4.5 13 12c-3-3.5-7-4.5-13-4.5S10 11.5 7 15z" fill="#2b2b2b"/>`;
  return `<svg class="av" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">
    <ellipse cx="20" cy="38" rx="10" ry="2" fill="#000" opacity=".45"/>
    <path d="M11 39c0-6 4-9.5 9-9.5s9 3.5 9 9.5z" fill="${col}"/>
    <circle cx="20" cy="16" r="13" fill="#f1c7a1"/>${hair}
    <path d="M6.5 16.5c0-1 .6-2 1.6-2" stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="6" y="11.5" width="28" height="4" rx="2" fill="${col}"/>
    <circle cx="15" cy="18.5" r="2" fill="#111"/><circle cx="25" cy="18.5" r="2" fill="#111"/>
    <circle cx="15.6" cy="17.9" r=".6" fill="#fff"/><circle cx="25.6" cy="17.9" r=".6" fill="#fff"/>
    <path d="M14.5 23q5.5 4.5 11 0" stroke="#111" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>`;
}
function raceStatus(){
  const st = (RACECFG && RACECFG.start) || RACE_START, t = today();
  const days = Math.round((dObj(st) - dObj(t)) / 864e5);
  if (days > 0) return {pre:true, txt:`Starts ${fmtD(st,{weekday:"short",month:"short",day:"numeric"})} · ${days === 1 ? "tomorrow" : "in " + days + " days"}`};
  return {pre:false, txt: days === 0 ? "Race day 1 · go!" : "Day " + (1 - days)};
}
const raceHint = () => !syncOn() ? "Add your Sync key in Settings to join the race"
  : RACE.err === "noaccess" ? "Add fuel-race to your Sync key to see the race (Settings › Race)" : RACE.err === "offline" && !RACECFG ? "Offline · race loads when you're back online" : "Loading race…";
function renderRace(){
  const card = $("#raceCard"); if (!card || !PID) return;
  const rs = raceStatus();
  $("#raceWhen").textContent = rs.txt; card.classList.toggle("pre", rs.pre);
  if (!RACECFG){ $("#raceLanes").innerHTML = `<div class="raceHint">${esc(raceHint())}</div>`; return; }
  const ids = RACE_ORDER.filter(id => RACECFG.racers && RACECFG.racers[id]).concat(Object.keys(RACECFG.racers || {}).filter(id => !RACE_ORDER.includes(id)));
  $("#raceLanes").innerHTML = ids.map(id => { const d = racerData(id), r = RACECFG.racers[id], col = r.color || (PROFILES[id] || {}).color;
    const pct = d && isNum(d.pct) ? Math.max(0, Math.min(100, +d.pct)) : 0;
    return `<div class="lane${id === PID ? " me" : ""}${pct >= 70 ? " far" : ""}" style="--c:${esc(col)};--p:${pct / 100}" data-racer="${esc(id)}">
      <div class="track"><i class="fill"></i><span class="tag">${esc(racerName(id))}</span><span class="racer">${avatarHTML(id, 56)}</span><span class="flag">🏁</span></div>
      <b class="lpct">${d && !d.missing ? Math.round(pct) + "%" : "—"}</b></div>`; }).join("")
    + (RACE.err === "noaccess" ? `<div class="raceHint sm">${esc(raceHint())}</div>` : "");
}
function openRace(){
  const rs = raceStatus(); $("#raceBigWhen").textContent = rs.txt + (rs.pre ? " · warm-up numbers" : "");
  if (!RACECFG){ $("#raceBig").innerHTML = `<div class="raceHint">${esc(raceHint())}</div>`; $("#raceSheet").hidden = false; return; }
  const ids = RACE_ORDER.filter(id => RACECFG.racers && RACECFG.racers[id]);
  const upd = d => d.updatedAt ? new Date(d.updatedAt).toLocaleString("en-US",{timeZone:TZ,month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) + " MT" : "—";
  $("#raceBig").innerHTML = ids.map(id => { const d = racerData(id) || {}, r = RACECFG.racers[id], col = r.color || PROFILES[id].color, miss = d.missing;
    const lost = isNum(d.lost) ? (+d.lost >= 0 ? fmt(d.lost, 1) + " lb" : "+" + fmt(-d.lost, 1) + " lb up") : "—";
    return `<div class="rbRow" style="--c:${esc(col)};--p:${(isNum(d.pct) ? d.pct : 0) / 100}">
      <div class="rbHead">${avatarHTML(id, 112)}<div><div class="rbName">${esc(racerName(id))}${id === PID ? ' <span class="muted xs">you</span>' : ""}</div>
        <div class="muted xs">${fmt(r.start)} → ${fmt(d.goalUsed || r.goal)} lb${d.goalUsed && d.goalUsed > r.goal ? " (BMI floor)" : ""}</div></div>
        <div class="rbPct">${miss ? "—" : Math.round(+d.pct || 0) + "%"}<small>to goal</small></div></div>
      <div class="rbBar"><i></i></div>
      <div class="rbStats"><div><b>${miss ? "—" : lost}</b><span>lost</span></div><div><b>${miss || !isNum(d.toGo) ? "—" : fmt(d.toGo, 1) + " lb"}</b><span>to go</span></div>
        <div><b>${isNum(d.avg7) ? fmt(d.avg7, 1) : "—"}</b><span>7-day avg${isNum(d.avgDays) && d.avgDays ? " (" + d.avgDays + ")" : ""}</span></div></div>
      <div class="muted xs">${miss ? "No update yet" : (d.stale ? "No weigh-in this week · " : "") + "Updated " + upd(d)}</div></div>`; }).join("")
    + `<div class="muted xs rbRules">Lane = % of your own goal lost, from your 7-day average weight. Food and calories are never shared.</div>`;
  $("#raceSheet").hidden = false;
}
$("#raceCard").onclick = openRace;
$("#raceClose").onclick = () => $("#raceSheet").hidden = true;
$("#raceSheet").onclick = e => { if (e.target.id === "raceSheet") $("#raceSheet").hidden = true; };

/* ---------- profile picker + lock ---------- */
function showPicker(){
  $("#pickBtns").innerHTML = RACE_ORDER.map(id => `<button class="pickBtn" data-pick="${id}" id="pick_${id}" style="--c:${PROFILES[id].color}">${avatarHTML(id, 80)}<span><b>${esc(racerName(id))}</b><small>${PROFILES[id].device}</small></span></button>`).join("");
  $("#profPick").hidden = false;
}
$("#pickBtns").addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (!b) return; const id = b.dataset.pick;
  if (!confirm(`Set up this phone for ${PROFILES[id].name}? It stays locked to ${PROFILES[id].name} until you unlock it in Settings.`)) return;
  localStorage.setItem(K_PROF, JSON.stringify({id, locked:true, at:new Date().toISOString()})); location.reload(); });
function paintProfileSettings(){
  $("#profLine").innerHTML = ME ? `${avatarHTML(PID, 40)}<span><b>${esc(racerName(PID))}</b> · locked to this phone</span>` : "No profile";
  $("#consentSec").hidden = PID !== "eduardo";
  const h = $("#raceKeyHint"); h.hidden = RACE.err !== "noaccess";
}
$("#profUnlock").onclick = e => { e.preventDefault();
  if (!confirm("Unlock this phone's profile? You'll pick Dan or Eduardo again. Each profile's data stays saved on this phone.")) return;
  if (!confirm("Are you sure? Only do this if this phone belongs to someone else.")) return;
  localStorage.removeItem(K_PROF); location.reload(); };
$("#profChip").onclick = () => toast(ME ? `Locked to ${ME.name} on this phone · change in Settings` : "Pick a profile");
if (ME) $("#profChip").innerHTML = avatarHTML(PID, 32);


/* ---------- v2.2 Sleep & Heart (Dan only) ---------- */
const sleepDan = () => PID === "odisus";
const hm = v => { if (!isNum(v)) return "—"; const t = Math.round(+v), h = Math.floor(t / 60), mm = t % 60; return h ? `${h}h${String(mm).padStart(2,"0")}m` : `${mm}m`; };   // v2.6.1: "2h23m" (no space) so the 4-stage legend fits one line
const hmSp = v => hm(v).replace(/^(\d+h)(\d\dm)$/, "$1 $2");
const numU = (v, d, u) => isNum(v) ? fmt(v, d) + (u ? `<small>${u}</small>` : "") : "—";
function clockOf(iso){ const t = new Date(iso); return isNaN(t) ? "" : t.toLocaleTimeString("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}).replace(" ", "").toLowerCase(); }
const hasSleep = m => SLEEP_NUM.concat(SLEEP_STR).some(f => m[f] !== null && m[f] !== undefined);
let apneaOpen = false;   // v2.4: inline expand of the apnea details
function renderSleep(){
  const card = $("#sleepCard"); if (!card) return;
  card.hidden = !sleepDan(); if (!sleepDan()) return;
  const sd = sel(), m = merged(sd).m, any = hasSleep(m);
  $("#sleepWhen").textContent = (sd === today() ? "last night" : "night to " + shortD(sd));
  if (!any){ $("#sleepBody").innerHTML = `<div class="slEmpty muted xs">No sleep or heart data yet</div>`; return; }
  const span = m.sleepStart && m.sleepEnd && clockOf(m.sleepStart) ? `${clockOf(m.sleepStart)}–${clockOf(m.sleepEnd)}` : "";
  const stage = (k, lbl, cls) => `<span class="stg ${cls}"><i></i>${lbl} <b>${hm(m[k])}</b></span>`;
  const cell = (lbl, val, sub, cls, extra, unit) => `<div class="sCell ${cls || ""}"><div class="k">${lbl}${extra || ""}</div><div class="v">${val}${unit ? `<small>${unit}</small>` : ""}</div>${sub ? `<div class="td">${sub}</div>` : ""}</div>`;
  const a = apneaStats(sd);   // v2.6: Apnea chance cell removed from the card; apnea calc kept for the detail/trend code
  $("#sleepBody").innerHTML = `<div class="slTop">
      <div class="slMain"><div class="v">${hmSp(m.sleepMin)}</div><div class="k">Sleep${span ? " · " + span : ""}</div></div>
      <div class="stages">${stage("deepMin","Deep","deep")}${stage("remMin","REM","rem")}${stage("coreMin","Core","core")}${stage("awakeMin","Awake","awake")}</div></div>
    <div class="slGrid slGrid7">   <!-- v2.6: one row of 7, Apnea chance cell dropped -->
      ${cell("O₂", numU(m.spo2Avg, 0, "%"), "", "o2")}
      ${cell("RHR", numU(m.restingHr, 0, ""), "", "hr")}
      ${cell("HRV", numU(m.hrv, 0, ""), "", "hrv")}
      ${cell("Resp", numU(m.respRate, 1, ""), "", "rr")}
      ${cell("Walk HR", numU(m.walkingHr, 0, ""), "", "whr")}
      ${cell("Breath", numU(a.bdAvg, 1, ""), "7d avg", "bd")}
      ${cell("O₂&lt;90", a.o2Low === null ? "—" : String(a.o2Low), "/7 nts", "o2l")}
    </div>`;   // v2.6: apnea detail no longer rendered on the card (Apnea chance cell + its info button removed); apneaDetailHTML kept
}
function apneaDetailHTML(sd){
  const sb = latestStopBang(sd), a = apneaStats(sd), odds = sb ? stopBangOdds(sb.score) : null, wt = watchTrend(sd), ts = TREND_STYLE[wt.dir];
  return `<div class="apDetail" id="apneaDetail"${apneaOpen ? "" : " hidden"}>
      <div class="apDRow"><span>${odds ? `<b>${odds[1]}%</b> moderate–severe` : "— moderate–severe"}</span><span class="apSpark">${miniTrend(a.bd, "#ff9f0a")}</span></div>
      <div class="apDRow watch" style="--w:${ts.col}"><span><b>${ts.arrow}</b> Watch trend vs Dec 3–9 baseline (doesn't change the %)</span></div>
      <div class="apNote">Based on checklist score (Chung 2012, older surgical patients). Screening, not a diagnosis. Ask about a sleep study.</div></div>`;
}
/* v2.3 Apnea risk (screening) — Dan only. STOP-BANG = most recent day (<= selected) with a stopBang value. */
const RISK_COL = {low:"#34c759", intermediate:"#ffd60a", high:"#ff453a"};
function latestStopBang(sd){
  const ds = new Set([...Object.keys(LOG.days || {}), ...Object.keys(DAYS)]);
  const hit = [...ds].filter(d => d <= sd && isNum(merged(d).m.stopBang)).sort();
  if (!hit.length) return null;
  const d = hit[hit.length - 1], m = merged(d).m;
  let risk = typeof m.stopBangRisk === "string" ? m.stopBangRisk.toLowerCase() : null;
  if (!["low","intermediate","high"].includes(risk)) risk = null;   // never guess: Pulse sets the label
  return {date: m.stopBangDate && /^\d{4}-\d\d-\d\d/.test(m.stopBangDate) ? m.stopBangDate.slice(0,10) : d, score: Math.round(+m.stopBang), risk};
}
function miniTrend(vals, col){
  const W = 60, H = 22, n = vals.length, nums = vals.filter(isNum).map(Number);
  if (nums.length < 2) return "";
  let lo = Math.min(...nums), hi = Math.max(...nums); if (hi - lo < 1e-9){ lo -= 1; hi += 1; }
  const X = i => 2 + i * (W - 4) / (n - 1), Y = v => 3 + (hi - v) / (hi - lo) * (H - 6);
  let pts = []; const segs = [];
  vals.forEach((v, i) => { if (isNum(v)) pts.push(`${X(i).toFixed(1)},${Y(+v).toFixed(1)}`); else if (pts.length){ segs.push(pts); pts = []; } });
  if (pts.length) segs.push(pts);
  const last = vals.map((v, i) => isNum(v) ? i : -1).filter(i => i >= 0).pop();
  return `<svg class="miniSpark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">` + segs.map(sg => sg.length > 1 ? `<polyline points="${sg.join(" ")}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : "").join("")
    + `<circle cx="${X(last).toFixed(1)}" cy="${Y(+vals[last]).toFixed(1)}" r="2.5" fill="${col}"/></svg>`;
}
function apneaStats(sd){
  const days = Array.from({length:7}, (_, i) => addDays(sd, i - 6)), ms = days.map(d => merged(d).m);
  const bd = ms.map(m => m.breathingDist), bdN = bd.filter(isNum);
  const o2 = ms.map(m => m.spo2Min), o2N = o2.filter(isNum);
  return {bd, bdAvg: bdN.length ? bdN.reduce((a, b) => a + +b, 0) / bdN.length : null,
    o2Low: o2N.length ? o2N.filter(v => +v < 90).length : null, o2N: o2N.length};
}
/* Chung 2012 BJA Table 4: STOP-BANG score -> [any OSA %, moderate-severe %] */
const CHUNG = {0:[46,18], 1:[46,18], 2:[46,18], 3:[72,36], 4:[73,42], 5:[77,50], 6:[79,57], 7:[86,60], 8:[86,60]};
const stopBangOdds = score => isNum(score) && CHUNG[Math.round(+score)] ? CHUNG[Math.round(+score)].slice() : null;
/* Watch trend: last 7 nights (ending selected day) vs fixed baseline week Dec 3-9, 2026. Lower is better for all three. */
const BASE_START = "2026-12-03", BASE_END = "2026-12-09";
function windowStats(days){
  const ms = days.map(d => merged(d).m), mean = arr => { const v = arr.filter(isNum).map(Number); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const o2 = ms.map(m => m.spo2Min).filter(isNum);
  return {bd: mean(ms.map(m => m.breathingDist)), o2Low: o2.length ? o2.filter(v => +v < 90).length : null, awake: mean(ms.map(m => m.awakeMin)),
    bdVals: ms.map(m => m.breathingDist)};
}
function watchTrend(sd){
  const last = Array.from({length:7}, (_, i) => addDays(sd, i - 6));
  const base = Array.from({length:7}, (_, i) => addDays(BASE_START, i));
  const overlap = last[0] <= BASE_END && base[0] <= last[6];
  const L = windowStats(last), B = windowStats(base);
  let improved = 0, worse = 0, compared = 0; const detail = {};
  [["bd","breathingDist"],["o2Low","O2 low nights"],["awake","awake"]].forEach(([k]) => {
    if (L[k] === null || B[k] === null){ detail[k] = "na"; return; }
    compared++;
    if (L[k] < B[k] - 1e-9){ improved++; detail[k] = "better"; } else if (L[k] > B[k] + 1e-9){ worse++; detail[k] = "worse"; } else detail[k] = "same";
  });
  let dir = "flat";
  if (!overlap && compared >= 2){ if (improved >= 2) dir = "better"; else if (worse >= 2) dir = "worse"; }
  return {dir, overlap, compared, improved, worse, detail, last:L, base:B};
}
const TREND_STYLE = {better:{arrow:"↓", col:"#34c759", word:"improving"}, worse:{arrow:"↑", col:"#ff453a", word:"worsening"}, flat:{arrow:"→", col:"#8a8a8e", word:"no clear change"}};
function stageSummary(sd){
  const m = merged(sd).m;
  const st = [["deepMin","Deep"],["remMin","REM"],["coreMin","Core"],["awakeMin","Awake"]];
  if (!st.some(([k]) => isNum(m[k]))) return "";
  return "Stages: " + st.map(([k, l]) => `<span class="stgOne">${l} <b>${hmSp(m[k]).replace(" ", "&nbsp;")}</b></span>`).join(" · ");
}
function sparkSVG(vals, col, labels, fmtV){
  const W = 340, H = 64, P = {l:4, r:4, t:16, b:14}, n = vals.length, bw = (W - P.l - P.r) / n;
  const nums = vals.filter(isNum).map(Number);
  if (!nums.length) return `<div class="muted xs trNone">No data in these 7 days</div>`;
  let lo = Math.min(...nums), hi = Math.max(...nums); if (hi - lo < 1e-9){ lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.15; lo -= pad; hi += pad;
  const Y = v => P.t + (hi - v) / (hi - lo) * (H - P.t - P.b);
  return `<svg viewBox="0 0 ${W} ${H}" class="spark" role="img">` + vals.map((v, i) => {
    const x = P.l + i * bw, cx = x + bw / 2;
    const bar = isNum(v) ? `<rect x="${(x + bw*0.22).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${(bw*0.56).toFixed(1)}" height="${Math.max(1, H - P.b - Y(v)).toFixed(1)}" rx="3" fill="${col}" opacity="${i === n-1 ? 1 : .72}"/>
      <text x="${cx.toFixed(1)}" y="${(Y(v) - 4).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">${fmtV(+v)}</text>` : "";
    return bar + `<text x="${cx.toFixed(1)}" y="${H - 3}" text-anchor="middle" fill="#8a8a8e" font-size="9">${labels[i]}</text>`; }).join("") + `</svg>`;
}
function openSleep(){
  if (!sleepDan()) return;
  const end = sel(), days = Array.from({length:7}, (_, i) => addDays(end, i - 6));
  const ms = days.map(d => merged(d).m);
  const labels = days.map(d => fmtD(d, {weekday:"narrow"}));
  $("#sleepTrendWhen").textContent = fmtD(days[0], {month:"short", day:"numeric"}) + " – " + (end === today() ? "today" : fmtD(end, {month:"short", day:"numeric"}));
  // stacked sleep stages
  const W = 340, H = 96, P = {l:4, r:4, t:16, b:14}, n = 7, bw = (W - P.l - P.r) / n;
  const tot = ms.map(m => ["deepMin","remMin","coreMin","awakeMin"].reduce((s, k) => s + (isNum(m[k]) ? +m[k] : 0), 0) || (isNum(m.sleepMin) ? +m.sleepMin + (isNum(m.awakeMin) ? +m.awakeMin : 0) : 0));
  const mx = Math.max(...tot, 60);
  const ST = [["deepMin","#5e5ce6"],["remMin","#64d2ff"],["coreMin","#0a84ff"],["awakeMin","#ff9f0a"]];
  const stacked = tot.some(t => t > 0) ? `<svg viewBox="0 0 ${W} ${H}" class="spark">` + ms.map((m, i) => {
    const x = P.l + i * bw + bw * 0.22, w = bw * 0.56; let y = H - P.b; let out = "";
    const hasStages = ["deepMin","remMin","coreMin"].some(k => isNum(m[k]));
    const parts = hasStages ? ST : [["sleepMin","#0a84ff"]];
    parts.forEach(([k, c]) => { if (!isNum(m[k]) || +m[k] <= 0) return; const h = +m[k] / mx * (H - P.t - P.b); y -= h;
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}" opacity="${i === n-1 ? 1 : .78}"/>`; });
    const lbl = isNum(m.sleepMin) ? hm(m.sleepMin).replace(" ", "") : "";
    return out + (lbl ? `<text x="${(x + w/2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">${lbl}</text>` : "")
      + `<text x="${(x + w/2).toFixed(1)}" y="${H - 3}" text-anchor="middle" fill="#8a8a8e" font-size="9">${labels[i]}</text>`; }).join("") + `</svg>`
    : `<div class="muted xs trNone">No data in these 7 days</div>`;
  const avg = k => { const v = ms.filter(m => isNum(m[k])).map(m => +m[k]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const row = (title, body, a, cls) => `<div class="trBlock ${cls || ""}"><div class="actHead"><span class="label">${title}</span><span class="muted xs">${a}</span></div>${body}</div>`;
  const aSleep = avg("sleepMin");
  const blocks = [row("Sleep · stages", stacked + `<div class="legend"><span class="stg deep"><i></i>Deep</span><span class="stg rem"><i></i>REM</span><span class="stg core"><i></i>Core</span><span class="stg awake"><i></i>Awake</span></div>` + (stageSummary(end) ? `<div class="trStages muted xs">${stageSummary(end)}</div>` : ""), aSleep === null ? "" : "avg " + hm(aSleep))];
  const M = [
    ["Blood O₂ avg", "spo2Avg", "#30d5c8", v => Math.round(v) + "%", 0, "%"],
    ["Blood O₂ low", "spo2Min", "#1f8f86", v => Math.round(v) + "%", 0, "%"],
    ["Resting HR", "restingHr", "#ff375f", v => String(Math.round(v)), 0, "bpm"],
    ["HRV", "hrv", "#bf5af2", v => String(Math.round(v)), 0, "ms"],
    ["Resp rate", "respRate", "#ffd60a", v => v.toFixed(1), 1, "/min"],
    ["Walking HR", "walkingHr", "#ff6482", v => String(Math.round(v)), 0, "bpm"],
    ["Breathing disturbances", "breathingDist", "#ff9f0a", v => v.toFixed(1), 1, "/hr"]];
  M.forEach(([title, k, col, fv, dp, u]) => {
    if (k === "walkingHr" && !ms.some(m => isNum(m[k]))) return;   // optional: only if present (breathing dist. always shown, v2.3)
    const a = avg(k);
    blocks.push(row(title, sparkSVG(ms.map(m => m[k]), col, labels, fv), a === null ? "" : "avg " + fmt(a, dp) + (u ? " " + u : "")));
  });
  $("#sleepTrend").innerHTML = blocks.join("");
  $("#sleepSheet").hidden = false;
}
$("#sleepCard").onclick = e => {
  if (e.target.closest("#apneaInfo")){   // v2.4: expand/collapse apnea details inline
    apneaOpen = !apneaOpen; const d = $("#apneaDetail"), t = $("#apneaInfo");
    if (d) d.hidden = !apneaOpen; if (t) t.setAttribute("aria-expanded", String(apneaOpen)); return; }
  openSleep(); };
$("#sleepClose").onclick = () => $("#sleepSheet").hidden = true;
$("#sleepSheet").onclick = e => { if (e.target.id === "sleepSheet") $("#sleepSheet").hidden = true; };

/* ---------- misc ---------- */
let toastT = null;
function toast(m){ const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }
document.addEventListener("click", e => {
  if (e.target.closest("[data-open-today]") || e.target.closest("#openToday") || e.target.closest("#calCard") || e.target.closest("#todayList")) openDay(sel());
});

(async function init(){
  if (!PID){ showPicker(); return; }   // first run on this phone: pick who it belongs to
  document.body.classList.add("prof-" + PID);
  try{ await loadPhone(); }catch(e){ toast("Storage unavailable: " + e.message); }
  // v1.5 migration: start/goal used to be built in; keep the numbers he already had on this phone
  if (!isNum(S.startWeight) && LOG.start && isNum(LOG.start.lb)){ S.startWeight = LOG.start.lb; S.startDate = LOG.start.date; }
  if (!isNum(S.goalWeight) && LOG.goal && isNum(LOG.goal.lb)) S.goalWeight = LOG.goal.lb;
  saveSettings(); readSettings.lastOn = syncOn(); if (syncOn() && SQ.length) syncState = "pending";
  window.__fuel = {dayDoc, days:() => DAYS, stopBangOdds, watchTrend, renderSleep, openSleep, syncAll, runSync, raceCalc, raceEntry, addMeal, loadAvatar, avatarPath, avatars:() => AVATARS, state:() => ({syncState, q:SQ.length, logSrc, msg:syncMsg, race:RACE, pid:PID})};   // for tests
  render(); refresh();
  try{ if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}
  if ("serviceWorker" in navigator){
    navigator.serviceWorker.register("sw.js").then(r => swReg = r).catch(() => {});
    let hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadCtl && !reloaded){ reloaded = true; location.reload(); } });
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
  window.addEventListener("online", () => refresh());
  window.addEventListener("offline", () => { if (syncOn()){ syncState = "offline"; paintSync(); } });
  setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 120000);
})();

/* Tummy Notes tn-v1.0 — snap a photo of today's handwritten notebook page.
   Photos stay on this phone (IndexedDB). */
"use strict";
const APP_VERSION = "tn-v1.0";
const TZ = "America/Denver";
const $ = s => document.querySelector(s);

/* TODO(v2): sync saved pages to a private GitHub repo Pulse can read,
   same pattern as Fuel (tank-gauges/food):
     photos/<YYYY-MM-DD>/<id>.jpg
     days/<YYYY-MM-DD>.json   — page ids + timestamps
     log.json                 — Pulse writes stomach-day scores
   A fine-grained token would live only in this phone's localStorage
   (never in the public repo or in a chat). Do not build the sync in v1. */
function syncToPulse(){ /* v2 */ }

function today(){
  return new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
}
function addDays(d, n){
  const t = new Date(d + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0,10);
}
function dObj(d){ return new Date(d + "T12:00:00Z"); }
const fmtD = (d, o) => dObj(d).toLocaleDateString("en-US", Object.assign({timeZone:"UTC"}, o));
function nowLocalISO(){
  const d = new Date(), p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US",{timeZone:TZ,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",
      hour:"2-digit",minute:"2-digit",second:"2-digit",timeZoneName:"longOffset"})
      .formatToParts(d).map(x => [x.type, x.value]));
  const off = (p.timeZoneName || "GMT-07:00").replace("GMT","") || "+00:00";
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${off}`;
}
function weekStart(d){ return addDays(d, -dObj(d).getUTCDay()); }

let PHOTOS = [];
let justSaved = false;
let tab = "today";
const urlCache = new Map();

/* ---------- IndexedDB ---------- */
let dbp = null;
function idb(){ return dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open("tummy-db", 1);
  r.onupgradeneeded = () => {
    const p = r.result.createObjectStore("photos", {keyPath:"id"});
    p.createIndex("date", "date");
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
})); }
async function tx(store, mode, fn){
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode), s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => res(out && "result" in out ? out.result : out);
    t.onerror = () => rej(t.error);
  });
}
const idbAll = store => tx(store, "readonly", s => s.getAll());
const idbPut = (store, v) => tx(store, "readwrite", s => s.put(v));
const idbGet = (store, k) => tx(store, "readonly", s => s.get(k));

async function loadPhone(){
  const ph = await idbAll("photos");
  PHOTOS = ph.map(p => ({id:p.id, date:p.date, takenAt:p.takenAt}));
  PHOTOS.sort((a,b) => (a.takenAt || "").localeCompare(b.takenAt || ""));
}
const photosOn = date => PHOTOS.filter(p => p.date === date);
async function photoURL(id, which="thumb"){
  const key = id + ":" + which;
  if (urlCache.has(key)) return urlCache.get(key);
  const p = await idbGet("photos", id);
  if (!p) return "";
  const u = URL.createObjectURL(p[which] || p.full);
  urlCache.set(key, u);
  return u;
}

/* ---------- image processing (1600px JPEG so handwriting stays readable) ---------- */
function loadImg(file){ return new Promise((res, rej) => {
  const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  im.onerror = () => rej(new Error("Could not read that picture"));
  im.src = u;
}); }
function toJpeg(src, maxEdge, q){
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
  const k = Math.min(1, maxEdge / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(src, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b => res(b), "image/jpeg", q));
}
async function addFiles(files, date){
  let n = 0;
  for (const f of files){
    try{
      const im = await loadImg(f);
      const full = await toJpeg(im, 1600, 0.88), thumb = await toJpeg(im, 720, 0.8);
      const takenAt = nowLocalISO();
      const id = date + "-" + takenAt.slice(11,19).replace(/:/g,"") + "-" + Math.random().toString(36).slice(2,6);
      await idbPut("photos", {id, date, takenAt, full, thumb});
      PHOTOS.push({id, date, takenAt});
      n++;
    }catch(e){ console.warn(e); }
  }
  return n;
}

/* Sunday–Saturday sample used only on the My week card. 5 good, 2 sore.
   Clearly labeled "Example data" on screen. Real stomach scores come in v2. */
const EXAMPLE = ["good","good","sore","good","good","sore","good"];

function renderHeader(){
  const d = today();
  if (tab === "today"){
    $("#subDate").textContent = "Today · " + fmtD(d, {weekday:"long", month:"short", day:"numeric"});
  } else {
    const s = weekStart(d), e = addDays(s, 6);
    $("#subDate").textContent = fmtD(s, {month:"short", day:"numeric"}) + " – " + fmtD(e, {month:"short", day:"numeric"});
  }
}

function setTab(name){
  tab = name;
  $("#tabToday").classList.toggle("on", name === "today");
  $("#tabWeek").classList.toggle("on", name === "week");
  $("#tabToday").setAttribute("aria-selected", name === "today" ? "true" : "false");
  $("#tabWeek").setAttribute("aria-selected", name === "week" ? "true" : "false");
  $("#viewToday").hidden = name !== "today";
  $("#viewWeek").hidden = name !== "week";
  renderHeader();
  if (name === "week") renderWeek();
}

function renderToday(){
  renderHeader();
  const d = today();
  const list = photosOn(d);
  const has = list.length > 0;
  $("#reminder").hidden = has;
  $("#snapBtn").hidden = has;
  $("#saved").hidden = !has;
  if (!has) return;
  if (justSaved){
    $("#savedTitle").textContent = "Got it!";
    $("#savedMsg").textContent = "Today's page is saved 🌼";
    $("#saved").classList.add("cheer");
  } else {
    $("#savedTitle").textContent = "Today's page ✓";
    $("#savedMsg").textContent = list.length === 1 ? "Saved on this phone." : list.length + " pages saved today.";
    $("#saved").classList.remove("cheer");
  }
  renderThumbs(list);
}

async function renderThumbs(list){
  const box = $("#thumbs");
  box.innerHTML = "";
  for (const p of list){
    const url = await photoURL(p.id, "thumb");
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Today's notebook page";
    box.appendChild(img);
  }
}

function renderWeek(){
  renderHeader();
  const days = [];
  const start = weekStart(today());
  for (let i = 0; i < 7; i++) days.push(addDays(start, i));
  const names = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const td = today();
  $("#weekDots").innerHTML = days.map((d, i) => {
    const kind = EXAMPLE[i];
    const face = kind === "good" ? "😊" : "😐";
    const label = kind === "good" ? "Good" : "Sore";
    const isToday = d === td ? " today" : "";
    return `<div class="dot ${kind}${isToday}" role="listitem" aria-label="${names[i]} ${label}">
      <span class="face">${face}</span>
      <span class="dow">${names[i]}</span>
    </div>`;
  }).join("");
  $("#goodDays").textContent = "5 of 7";
  const n = PHOTOS.filter(p => days.includes(p.date)).length;
  $("#pagesSaved").textContent = String(n);
  $("#pagesHint").textContent = n === 0
    ? "Photos of your notebook, saved on this phone."
    : (n === 1 ? "1 page saved on this phone." : n + " pages saved on this phone.");
}

function openCamera(){ $("#camIn").click(); }

async function onFiles(files){
  if (!files || !files.length) return;
  const n = await addFiles(files, today());
  $("#camIn").value = "";
  if (n){
    justSaved = true;
    setTab("today");
    renderToday();
  }
}

function boot(){
  $("#tabToday").addEventListener("click", () => setTab("today"));
  $("#tabWeek").addEventListener("click", () => { justSaved = false; setTab("week"); });
  $("#snapBtn").addEventListener("click", openCamera);
  $("#addAnother").addEventListener("click", openCamera);
  $("#camIn").addEventListener("change", ev => onFiles(ev.target.files));
  if ("serviceWorker" in navigator){
    navigator.serviceWorker.register("sw.js").catch(() => {});
    let hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadCtl && !reloaded){ reloaded = true; location.reload(); }
    });
  }
  loadPhone().then(() => {
    if (tab === "today") renderToday(); else renderWeek();
  }).catch(() => renderToday());
}
boot();

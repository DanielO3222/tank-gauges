/* Where You Come From — family tree PWA. Plain JS, no libraries. */
(() => {
  const F = window.FAMILY;
  const P = F.people;
  const NS = "http://www.w3.org/2000/svg";
  const APP_VERSION = "ft-v1.9";
  const FONT = `Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif`;
  const FONT_SIZE = 16;
  const COUPLE_GAP = 44;
  const UNIT_GAP = 80;
  const MIN_GAP = 48;
  const SIDE_GAP = 280;
  const PAD = 140;
  const GLOW = 4;
  const MAX_TEXT = 168;

  let LAYOUT = {};
  let METRICS = {};
  let TREE_BOX = { x: 0, y: 0, w: 1, h: 1 };

  const COUPLES = [
    ["daniel", "anna"],
    ["leonard", "dorothys"],
    ["oscar", "edna"],
    ["magnus", "maria"],
    ["ola", "hanna"],
    ["bengt", "britta"],
    ["oliver", "pearl"],
    ["gordon", "amy"],
    ["orbra", "dorothy"],
    ["williamy", "inez"],
    ["wmsledford", "sarahboyd"],
    ["fletcher", "lilian"],
    ["carl", "edith"],
    ["jamesy", "bethena"],
    ["samuel", "martha"]
  ];

  /* child -> parents that should draw a stem (dashed if parentsUnconfirmed) */
  const STEMS = [
    { child: "daniel", parents: ["dennis", "dianna"], dashed: false, noBar: true },
    { child: "dennis", parents: ["leonard", "dorothys"], dashed: false },
    { child: "dorothys", parents: ["oliver", "pearl"], dashed: false },
    { child: "oscar", parents: ["magnus", "maria"], dashed: false },
    { child: "magnus", parents: ["ola", "hanna"], dashed: true },
    { child: "maria", parents: ["bengt", "britta"], dashed: true },
    { child: "leonard", parents: ["oscar", "edna"], dashed: false },
    { child: "dean", parents: ["oscar", "edna"], dashed: false },
    { child: "albert", parents: ["oscar", "edna"], dashed: false },
    { child: "ruth", parents: ["oscar", "edna"], dashed: false },
    { child: "charlotte", parents: ["oscar", "edna"], dashed: false },
    { child: "bud", parents: ["oscar", "edna"], dashed: false },
    { child: "dianna", parents: ["gordon", "amy"], dashed: false },
    { child: "gordon", parents: ["orbra", "dorothy"], dashed: false },
    { child: "amy", parents: ["williamy", "inez"], dashed: false },
    { child: "orbra", parents: ["wmsledford", "sarahboyd"], dashed: true },
    { child: "dorothy", parents: ["fletcher", "lilian"], dashed: false },
    { child: "inez", parents: ["carl", "edith"], dashed: false },
    { child: "wmsledford", parents: ["jamesy", "bethena"], dashed: true },
    { child: "jamesy", parents: ["samuel", "martha"], dashed: true },
    { child: "samuel", parents: ["earlier"], dashed: true }
  ];

  const CLOSER = ["daniel", "anna", "dennis", "dianna"];
  const app = document.getElementById("app");

  let mode = "tree"; /* tree | list */
  let view = { type: "home" }; /* home | person | story | search */
  let cam = { tx: 0, ty: 0, s: 1 };
  let treeBuilt = false;
  let world, svgEl;
  let searchQ = "";

  function $(id) { return document.getElementById(id); }

  function initials(name) {
    if (!name || name === "Name not yet known") return "?";
    return name.replace(/[()]/g, " ").split(/\s+/).filter(w => w && !/^(of|the|and)$/i.test(w))
      .map(w => w[0]).join("").slice(0, 2).toUpperCase();
  }

  const _mctx = document.createElement("canvas").getContext("2d");
  function textWidth(s, weight) {
    _mctx.font = `${weight || 700} ${FONT_SIZE}px ${FONT}`;
    return _mctx.measureText(s).width;
  }
  function wrapLine(s, weight, maxW) {
    if (textWidth(s, weight) <= maxW) return [s];
    const words = s.split(/\s+/);
    const lines = [];
    let cur = "";
    words.forEach(w => {
      const trial = cur ? cur + " " + w : w;
      if (cur && textWidth(trial, weight) > maxW) { lines.push(cur); cur = w; }
      else cur = trial;
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [s];
  }
  function computeLines(p) {
    const parts = [];
    let rest = p.name;
    const re = /^(.*?)\s*(\([^)]+\))\s*$/;
    while (rest) {
      const m = rest.match(re);
      if (!m) { parts.unshift(rest); break; }
      parts.unshift(m[2]);
      rest = m[1];
    }
    if (!p.living && p.maidenNote) {
      const note = p.maidenNote.replace(/^Maiden name /i, "");
      const blob = parts.join(" ").toLowerCase();
      if (note && !blob.includes(note.toLowerCase()) && !blob.includes("maiden")) parts.push(note);
    }
    if (p.confirmed && !parts.join(" ").toLowerCase().includes("confirmed")) parts.push("Confirmed");
    else if (p.likely && !parts.join(" ").toLowerCase().includes("likely")) parts.push("Likely");
    if (p.possible && !p.likely && !p.confirmed && !parts.join(" ").toLowerCase().includes("possible")) parts.push("Possible");
    const out = [];
    parts.forEach((part, i) => {
      wrapLine(part, i === 0 ? 700 : 600, MAX_TEXT).forEach(ln => out.push(ln));
    });
    return out.slice(0, 4);
  }
  function nameLines(p) {
    return (METRICS[p.id] && METRICS[p.id].lines) || computeLines(p);
  }
  function measureAll() {
    METRICS = {};
    Object.values(P).forEach(p => {
      const lines = computeLines(p);
      const tw = Math.max(...lines.map((ln, i) => textWidth(ln, i === 0 ? 700 : 600)));
      const w = Math.ceil(Math.max(168, tw + 40));
      const h = Math.ceil(50 + lines.length * 18 + 14);
      METRICS[p.id] = { w, h, lines };
    });
  }
  function placePerson(id, cx, cy) {
    const m = METRICS[id];
    LAYOUT[id] = { x: cx, y: cy, w: m.w, h: m.h };
  }
  function coupleSpan(a, b) { return METRICS[a].w + COUPLE_GAP + METRICS[b].w; }
  function placeCouple(a, b, midX, cy, gap) {
    gap = gap == null ? COUPLE_GAP : gap;
    const span = METRICS[a].w + gap + METRICS[b].w;
    const left = midX - span / 2;
    placePerson(a, left + METRICS[a].w / 2, cy);
    placePerson(b, left + METRICS[a].w + gap + METRICS[b].w / 2, cy);
    return { left, right: left + span, mid: midX };
  }
  function boxOf(id) {
    const L = LAYOUT[id];
    return { id, x: L.x - L.w / 2 - GLOW, y: L.y - L.h / 2 - GLOW, w: L.w + 2 * GLOW, h: L.h + 2 * GLOW };
  }
  function resolveOverlaps() {
    const ids = Object.keys(LAYOUT);
    let moved = true, guard = 0;
    while (moved && guard++ < 100) {
      moved = false;
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const A = boxOf(ids[i]), B = boxOf(ids[j]);
          const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);
          const oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
          if (ox > -MIN_GAP && oy > -MIN_GAP) {
            const need = MIN_GAP - Math.min(0, Math.min(ox, oy) < 0 ? Math.min(ox, oy) : 0);
            /* If they actually collide or sit closer than MIN_GAP in both axes, push the right-hand plaque. */
            const shift = ox + MIN_GAP;
            if (shift > 0.5 && oy > -MIN_GAP) {
              const rightId = (A.x + A.w / 2) <= (B.x + B.w / 2) ? ids[j] : ids[i];
              LAYOUT[rightId].x += shift;
              moved = true;
            }
          }
        }
      }
    }
  }
  function buildLayout() {
    measureAll();
    LAYOUT = {};
    const maxH = Math.max(...Object.values(METRICS).map(m => m.h));
    const ROW = maxH + 110;
    let y = PAD + maxH / 2;
    const yEarlier = y; y += ROW;
    const ySam = y; y += ROW;
    const yJames = y; y += ROW;
    const y2g = y; y += ROW;
    const yGreat = y; y += ROW;
    const yGrand = y; y += ROW + 50;
    const yPar = y + 70;
    const yDan = yPar + ROW;

    /* Olson side first so the maternal tree can keep a clear gap. */
    const OLSON_IDS = ["ola", "hanna", "bengt", "britta", "magnus", "maria", "oscar", "edna", "oliver", "pearl", "leonard", "dorothys", "dean", "albert", "ruth", "charlotte", "bud"];
    const olsonW = coupleSpan("leonard", "dorothys");
    const olsonLeft = PAD;
    placeCouple("leonard", "dorothys", olsonLeft + olsonW / 2, yGrand);
    placeCouple("oscar", "edna", LAYOUT.leonard.x, yGreat);
    placeCouple("magnus", "maria", LAYOUT.oscar.x, y2g);
    placeCouple("ola", "hanna", LAYOUT.magnus.x, yJames);
    placeCouple("bengt", "britta", LAYOUT.maria.x, yJames);
    {
      const oR = boxOf("hanna").x + boxOf("hanna").w;
      const sL = boxOf("bengt").x;
      if (sL - oR < MIN_GAP) {
        const push = MIN_GAP - (sL - oR);
        LAYOUT.bengt.x += push;
        LAYOUT.britta.x += push;
      }
    }
    placeCouple("oliver", "pearl", LAYOUT.dorothys.x, yGreat);
    /* Keep Oscar/Edna and Oliver/Pearl from overlapping on the great-grandparent row. */
    {
      const oR = boxOf("edna").x + boxOf("edna").w;
      const sL = boxOf("oliver").x;
      if (sL - oR < MIN_GAP) {
        const push = MIN_GAP - (sL - oR);
        LAYOUT.oliver.x += push;
        LAYOUT.pearl.x += push;
      }
    }
    /* Compact sibling group to the left of Oscar and Leonard, two columns. */
    {
      const SIBS = ["dean", "albert", "ruth", "charlotte", "bud"];
      const sibGap = 16;
      const cols = 2;
      const spineL = Math.min(...["oscar", "edna", "leonard"].map(id => LAYOUT[id].x - LAYOUT[id].w / 2));
      let rightX = spineL - MIN_GAP;
      let row = 0;
      for (let i = 0; i < SIBS.length; i += cols) {
        const rowIds = SIBS.slice(i, i + cols);
        const rowH = Math.max(...rowIds.map(id => METRICS[id].h));
        const cy = yGreat + row * (rowH + sibGap);
        let r = rightX;
        for (let k = rowIds.length - 1; k >= 0; k--) {
          const id = rowIds[k];
          placePerson(id, r - METRICS[id].w / 2, cy);
          r -= METRICS[id].w + sibGap;
        }
        row++;
      }
    }
    const olsonR0 = Math.max(...OLSON_IDS.map(id => boxOf(id).x + boxOf(id).w));
    const maternalLeft = olsonR0 + SIDE_GAP;

    /* Maternal great-grandparents, left to right: Orbra+Dorothy, Merrill, William+Inez */
    const odW = coupleSpan("orbra", "dorothy");
    const wiW = coupleSpan("williamy", "inez");
    const merW = METRICS.merrill.w;
    const greatW = odW + UNIT_GAP + merW + UNIT_GAP + wiW;
    const greatLeft = maternalLeft;
    placeCouple("orbra", "dorothy", greatLeft + odW / 2, yGreat);
    placePerson("merrill", greatLeft + odW + UNIT_GAP + merW / 2, yGreat);
    placeCouple("williamy", "inez", greatLeft + odW + UNIT_GAP + merW + UNIT_GAP + wiW / 2, yGreat);

    /* 2nd greats sit above their children, then get pushed apart if needed */
    placeCouple("wmsledford", "sarahboyd", LAYOUT.orbra.x, y2g);
    placeCouple("fletcher", "lilian", LAYOUT.dorothy.x, y2g);
    placeCouple("carl", "edith", LAYOUT.inez.x, y2g);

    /* Earlier Ledfords above William S. / Sarah */
    const ledMid = (LAYOUT.wmsledford.x + LAYOUT.sarahboyd.x) / 2;
    placeCouple("jamesy", "bethena", ledMid, yJames);
    placeCouple("samuel", "martha", ledMid, ySam);
    placePerson("earlier", ledMid, yEarlier);

    /* Maternal grandparents centered under their two parent couples */
    const matMid = ( (LAYOUT.orbra.x + LAYOUT.dorothy.x) / 2 + (LAYOUT.williamy.x + LAYOUT.inez.x) / 2 ) / 2;
    placeCouple("gordon", "amy", matMid, yGrand);

    /* Trunk: Daniel and his parents, close together, under the corridor between the two sides */
    const olsonRight = LAYOUT.dorothys.x + LAYOUT.dorothys.w / 2;
    const matLeft = LAYOUT.gordon.x - LAYOUT.gordon.w / 2;
    const trunkMid = (olsonRight + matLeft) / 2;
    placeCouple("dennis", "dianna", trunkMid, yPar, 24);
    placeCouple("daniel", "anna", trunkMid, yDan, 24);

    resolveOverlaps();

    /* If overlap-resolution nudged anyone, keep the Olson side left of a clear gap. */
    const olsonIds = OLSON_IDS;
    const matIds = Object.keys(LAYOUT).filter(id => !olsonIds.includes(id) && !["daniel", "anna", "dennis", "dianna"].includes(id));
    const olsonR = Math.max(...olsonIds.map(id => boxOf(id).x + boxOf(id).w));
    const matL = Math.min(...matIds.map(id => boxOf(id).x));
    if (matL - olsonR < SIDE_GAP) {
      const push = SIDE_GAP - (matL - olsonR);
      matIds.forEach(id => { LAYOUT[id].x += push; });
    }

    /* Bounds from plaques, plus room below the trunk for roots. */
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    Object.keys(LAYOUT).forEach(id => {
      const b = boxOf(id);
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    });
    maxY += 160; /* roots */
    minX -= PAD; minY -= PAD; maxX += PAD; maxY += PAD;
    TREE_BOX = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  function searchHay(p) {
    return [p.name, p.short, p.role, p.maidenNote, ...(p.aliases || [])].filter(Boolean).join(" ").toLowerCase();
  }

  /* ---------- routing ---------- */
  function parseHash() {
    const h = (location.hash || "").replace(/^#\/?/, "");
    if (h.startsWith("person/")) return { type: "person", id: h.slice(7) };
    if (h.startsWith("story/")) return { type: "story", id: h.slice(6) };
    if (h.startsWith("search")) return { type: "search", q: decodeURIComponent((h.split("?")[1] || "").replace(/^q=/, "")) };
    if (h === "list" || h.startsWith("list/") || h.startsWith("gen/")) return { type: "home", mode: "list", gen: h.split("/")[1] };
    return { type: "home", mode: "tree" };
  }
  function go(hash) { location.hash = hash; }
  function goPerson(id) { go("#person/" + id); }
  function goHome() { go(mode === "list" ? "#list" : "#tree"); }

  /* ---------- chrome ---------- */
  function shell() {
    const back = view.type !== "home";
    app.innerHTML = `
      <header class="hdr">
        <button class="navbtn" id="backBtn" ${back ? "" : "disabled"} aria-label="Back">Back</button>
        <h1>Where You Come From</h1>
        <button class="iconbtn" id="refreshBtn" aria-label="Refresh the app">
          <svg viewBox="0 0 24 24" width="20" height="20"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <button class="iconbtn" id="homeBtn" aria-label="Home">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 11.5L12 4l8 7.5V20h-5.5v-5.5h-5V20H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
        </button>
      </header>
      ${view.type === "home" ? `
        <div class="hdr" style="border:0;padding:8px 10px 0;gap:8px">
          <div class="toggle" role="tablist" aria-label="View">
            <button id="tabTree" class="${mode === "tree" ? "on" : ""}" aria-pressed="${mode === "tree"}">Tree</button>
            <button id="tabList" class="${mode === "list" ? "on" : ""}" aria-pressed="${mode === "list"}">List</button>
          </div>
          <div class="searchBox" style="flex:1;margin:0">
            <input id="q" type="search" placeholder="Search names" value="${esc(searchQ)}" aria-label="Search names">
          </div>
        </div>` : ""}
      <div class="stage ${mode === "tree" && view.type === "home" ? "tree" : ""}" id="stage"></div>
    `;
    $("backBtn").onclick = () => history.length > 1 ? history.back() : goHome();
    $("refreshBtn").onclick = () => refreshApp();
    $("homeBtn").onclick = () => { mode = "tree"; go("#tree"); };
    if ($("tabTree")) {
      $("tabTree").onclick = () => { mode = "tree"; go("#tree"); };
      $("tabList").onclick = () => { mode = "list"; go("#list"); };
      $("q").addEventListener("input", ev => {
        searchQ = ev.target.value;
        if (searchQ.trim()) renderSearchLive();
        else { view = { type: "home" }; fillHome(); }
      });
      $("q").addEventListener("keydown", ev => {
        if (ev.key === "Enter" && searchQ.trim()) go("#search?q=" + encodeURIComponent(searchQ.trim()));
      });
    }
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ---------- list ---------- */
  function personRow(id) {
    const p = P[id]; if (!p) return "";
    const media = (!p.living && p.photo)
      ? `<img class="thumb" src="${p.photo}" alt="">`
      : `<span class="ph" aria-hidden="true">${esc(initials(p.name))}</span>`;
    const badge = p.possible || p.unconfirmed ? `<span class="badge">${p.possible ? "Possible" : "Unconfirmed"}</span>` : "";
    const note = p.living ? "Living. Named only." : (p.maidenNote || p.role || "");
    return `<button class="row" data-open="${id}">${media}<span class="who">${esc(p.name)}<small>${esc(note)}</small>${badge}</span></button>`;
  }

  function fillList() {
    const stage = $("stage");
    stage.classList.remove("tree");
    stage.innerHTML = `<div class="list" id="listView">
      <p class="lead">Daniel Paul Olson, with the family he comes from. Living relatives are named only.</p>
      <section class="sec" id="sec-stories">
        <h2>Stories</h2>
        ${F.stories.map(s => `<button class="storyRow" data-story="${s.id}"><span class="who">${esc(s.title)}</span></button>`).join("")}
      </section>
      ${F.gens.map(g => `<section class="sec" id="sec-${g.id}">
        <h2>${esc(g.title)}</h2>
        ${g.note ? `<p class="note">${esc(g.note)}</p>` : ""}
        ${g.ids.map(personRow).join("")}
      </section>`).join("")}
      <section class="sec">
        <h2>Also in the stories</h2>
        ${personRow("merrill")}
      </section>
      <p class="foot">Living relatives appear by name only. Photos, dates, stories and obituaries are for relatives who have passed. Research compiled 29 November 2026 from public records and family memory. On iPhone: Share → Add to Home Screen. On Android: Chrome menu → Add to Home screen.<br>App version <span id="appVer">${APP_VERSION}</span></p>
    </div>`;
    stage.querySelectorAll("[data-open]").forEach(b => b.onclick = () => goPerson(b.dataset.open));
    stage.querySelectorAll("[data-story]").forEach(b => b.onclick = () => go("#story/" + b.dataset.story));
  }

  /* ---------- person / story cards ---------- */
  function chips(label, ids, unconfirmed) {
    if (!ids || !ids.length) return "";
    const bits = ids.map(id => {
      const p = P[id]; if (!p) return "";
      return `<button class="chip" data-open="${id}">${esc(p.name)}</button>`;
    }).join("");
    if (!bits) return "";
    return `<div class="clbl">${esc(label)}${unconfirmed ? " · unconfirmed" : ""}</div><div class="chips">${bits}</div>`;
  }

  function fillPerson(id) {
    const p = P[id];
    const stage = $("stage");
    stage.classList.remove("tree");
    if (!p) { stage.innerHTML = `<div class="panel"><p class="empty">No one by that name is on this tree.</p></div>`; return; }
    if (p.living) {
      stage.innerHTML = `<div class="panel" id="personCard" data-id="${id}">
        <div class="ph" style="width:72px;height:72px;margin:20px auto;font-size:24px">${esc(initials(p.name))}</div>
        <h2 class="pname">${esc(p.name)}</h2>
        <p class="prole">${esc(p.role || "")}</p>
        ${p.maidenNote ? `<p class="pplace">${esc(p.maidenNote)}</p>` : ""}
        <p class="livingNote">Living. Named only.</p>
        ${chips("Parents", p.parents)}
        ${chips("Spouse", p.spouse)}
        ${chips("Children", p.children)}
      </div>`;
    } else {
      const photo = p.photo ? `<div class="frame"><img src="${p.photo}" alt="${esc(p.photoAlt || p.name)}"><span class="filigreeB"></span><span class="filigreeBR"></span></div>
        ${p.photoCredit ? `<p class="credit">${esc(p.photoCredit)}</p>` : ""}` : "";
      const extra = p.extraPhoto ? `<div class="frame" style="max-width:100%"><img src="${p.extraPhoto}" alt="${esc(p.extraPhotoAlt || "")}"><span class="filigreeB"></span><span class="filigreeBR"></span></div>` : "";
      const badge = p.confirmed ? `<p class="pplace"><span class="badge">Confirmed</span></p>` : p.likely ? `<p class="pplace"><span class="badge">Likely</span></p>` : (p.possible || p.unconfirmed) ? `<p class="pplace"><span class="badge">${p.possible ? "Possible" : "Unconfirmed"}</span></p>` : "";
      const obit = p.obituary ? `<a class="obit" href="${esc(p.obituary.href)}" target="_blank" rel="noopener">${esc(p.obituary.label || "Obituary")}</a>` : "";
      const grave = (!p.obituary && p.grave) ? `<a class="obit" href="${esc(p.grave.href)}" target="_blank" rel="noopener">${esc(p.grave.label || "Find a Grave")}</a>` : "";
      const service = p.service ? `<p class="service"><span class="svcstar" aria-hidden="true">★</span> ${esc(p.service)}</p>` : "";
      const src = (p.sources && p.sources.length) ? `<div class="clbl">Sources</div><div class="src">${p.sources.map(s => `<a href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join("")}</div>` : "";
      stage.innerHTML = `<div class="panel" id="personCard" data-id="${id}">
        ${photo}
        <h2 class="pname">${esc(p.name)}</h2>
        ${badge}
        ${p.maidenNote ? `<p class="pplace">${esc(p.maidenNote)}</p>` : ""}
        ${p.years ? `<p class="pyears">${esc(p.years)}</p>` : ""}
        ${p.yearsNote ? `<p class="credit" style="max-width:none">${esc(p.yearsNote)}</p>` : ""}
        ${p.place ? `<p class="pplace">${esc(p.place)}</p>` : ""}
        ${service}
        <p class="prole">${esc(p.role || "")}</p>
        ${p.story ? `<div class="story">${esc(p.story)}</div>` : ""}
        ${p.origin ? `<p class="origin">${esc(p.origin)}</p>` : ""}
        ${obit}
        ${grave}
        ${chips("Parents", p.parents, p.parentsUnconfirmed)}
        ${chips("Spouse", p.spouse)}
        ${chips("Children", p.children)}
        ${extra}
        ${p.extraPhoto && p.photoCredit ? "" : ""}
        ${src}
      </div>`;
    }
    stage.querySelectorAll("[data-open]").forEach(b => b.onclick = () => goPerson(b.dataset.open));
  }

  function fillStory(id) {
    const s = F.stories.find(x => x.id === id);
    const stage = $("stage");
    stage.classList.remove("tree");
    if (!s) { stage.innerHTML = `<div class="panel"><p class="empty">Story not found.</p></div>`; return; }
    const photo = s.photo ? `<div class="frame" style="max-width:100%"><img src="${s.photo}" alt="${esc(s.photoAlt || "")}"><span class="filigreeB"></span><span class="filigreeBR"></span></div>` : "";
    const src = (s.sources && s.sources.length) ? `<div class="clbl">Sources</div><div class="src">${s.sources.map(x => `<a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.label)}</a>`).join("")}</div>` : "";
    stage.innerHTML = `<div class="panel" id="storyCard" data-id="${id}">
      <h2 class="pname" style="font-size:22px">${esc(s.title)}</h2>
      ${photo}
      <div class="story">${esc(s.body)}</div>
      ${chips("People in this story", s.people)}
      ${src}
    </div>`;
    stage.querySelectorAll("[data-open]").forEach(b => b.onclick = () => goPerson(b.dataset.open));
  }

  function renderSearchLive() {
    const q = searchQ.trim().toLowerCase();
    const hits = Object.values(P).filter(p => searchHay(p).includes(q));
    const stage = $("stage");
    stage.classList.remove("tree");
    stage.innerHTML = `<div class="results" id="searchResults">${
      hits.length ? hits.map(p => personRow(p.id)).join("") : `<p class="empty">No names match “${esc(searchQ)}.”</p>`
    }</div>`;
    stage.querySelectorAll("[data-open]").forEach(b => b.onclick = () => goPerson(b.dataset.open));
  }

  /* ---------- SVG helpers ---------- */
  function se(name, attrs, ...kids) {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null) continue;
      if (k === "textContent") e.textContent = v;
      else e.setAttribute(k, String(v));
    }
    for (const c of kids) if (c) e.appendChild(c);
    return e;
  }

  function plaqueBox(id) {
    const L = LAYOUT[id];
    return { x: L.x - L.w / 2, y: L.y - L.h / 2, w: L.w, h: L.h, cx: L.x, cy: L.y };
  }

  let treeWorldEl = null, stageEl = null, camRaf = 0, inertiaRaf = 0;
  let vel = { x: 0, y: 0 }, gesturing = false;

  function stageSize() {
    return { w: stageEl.clientWidth, h: stageEl.clientHeight };
  }
  function zoomRange() {
    const { w, h } = stageSize();
    const fit = Math.min(w / TREE_BOX.w, h / TREE_BOX.h);
    return { min: fit * 0.9, max: 3.2, fit };
  }
  function applyCam() {
    if (!treeWorldEl) return;
    if (camRaf) return;
    camRaf = requestAnimationFrame(() => {
      camRaf = 0;
      treeWorldEl.style.transform = `translate3d(${cam.tx}px, ${cam.ty}px, 0) scale(${cam.s})`;
    });
  }
  function applyCamNow() {
    if (camRaf) { cancelAnimationFrame(camRaf); camRaf = 0; }
    if (treeWorldEl) treeWorldEl.style.transform = `translate3d(${cam.tx}px, ${cam.ty}px, 0) scale(${cam.s})`;
  }
  function setMoving(on) {
    gesturing = on;
    if (stageEl) stageEl.classList.toggle("moving", on);
  }
  function stopInertia() {
    if (inertiaRaf) { cancelAnimationFrame(inertiaRaf); inertiaRaf = 0; }
    vel.x = vel.y = 0;
  }
  function screenToWorld(sx, sy) {
    return { x: TREE_BOX.x + (sx - cam.tx) / cam.s, y: TREE_BOX.y + (sy - cam.ty) / cam.s };
  }
  function clampCam() {
    const { min, max } = zoomRange();
    cam.s = Math.max(min, Math.min(max, cam.s));
    const { w, h } = stageSize();
    const sl = TREE_BOX.x - cam.tx / cam.s;
    const st = TREE_BOX.y - cam.ty / cam.s;
    const visW = w / cam.s, visH = h / cam.s;
    const marginX = Math.min(TREE_BOX.w, visW) * 0.2;
    const marginY = Math.min(TREE_BOX.h, visH) * 0.2;
    let nl = sl, nt = st;
    const maxL = TREE_BOX.x + TREE_BOX.w - marginX;
    const minL = TREE_BOX.x + marginX - visW;
    const maxT = TREE_BOX.y + TREE_BOX.h - marginY;
    const minT = TREE_BOX.y + marginY - visH;
    if (nl > maxL) nl = maxL;
    if (nl < minL) nl = minL;
    if (nt > maxT) nt = maxT;
    if (nt < minT) nt = minT;
    cam.tx = (TREE_BOX.x - nl) * cam.s;
    cam.ty = (TREE_BOX.y - nt) * cam.s;
  }
  function cameraOnBox(minX, minY, maxX, maxY, pad) {
    const x = minX - pad, y = minY - pad, bw = maxX - minX + pad * 2, bh = maxY - minY + pad * 2;
    const { w, h } = stageSize();
    cam.s = Math.min(w / bw, h / bh);
    cam.tx = (w - cam.s * bw) / 2 - cam.s * (x - TREE_BOX.x);
    cam.ty = (h - cam.s * bh) / 2 - cam.s * (y - TREE_BOX.y);
    applyCamNow();
  }
  function fitFull() {
    stopInertia();
    setMoving(false);
    cameraOnBox(TREE_BOX.x, TREE_BOX.y, TREE_BOX.x + TREE_BOX.w, TREE_BOX.y + TREE_BOX.h, 0);
  }
  function fitCloser() {
    stopInertia();
    setMoving(false);
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    CLOSER.forEach(id => {
      const b = plaqueBox(id);
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    });
    cameraOnBox(minX, minY, maxX, maxY, 6);
  }

  /* ---------- tree art ---------- */
  function buildDefs() {
    const defs = se("defs");
    defs.innerHTML = `
      <linearGradient id="goldV" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f8e7a0"/><stop offset=".45" stop-color="#d4af37"/><stop offset="1" stop-color="#7a5a16"/>
      </linearGradient>
      <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#8a6d1f"/><stop offset=".5" stop-color="#f1e0a0"/><stop offset="1" stop-color="#8a6d1f"/>
      </linearGradient>
      <radialGradient id="leafG" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#f3e2a0"/><stop offset="1" stop-color="#7c6a22"/>
      </radialGradient>
      <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3.5" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.2"/>
      </filter>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="n"/>
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="table" tableValues="0 0 .07"/></feComponentTransfer>
      </filter>
    `;
    return defs;
  }

  function leaf(x, y, a, s) {
    const g = se("g", { transform: `translate(${x} ${y}) rotate(${a}) scale(${s || 1})`, fill: "url(#leafG)", opacity: "0.92" });
    g.appendChild(se("path", { d: "M0 0 C7 -4 14 -2 18 8 C10 8 4 8 0 0 Z" }));
    g.appendChild(se("path", { d: "M0 0 C-7 -4 -14 -2 -18 8 C-10 8 -4 8 0 0 Z", opacity: ".85" }));
    return g;
  }

  function cluster(x, y, n, r) {
    const g = se("g");
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * 360 + (i * 17) % 40;
      const rad = r * (0.3 + ((i * 13) % 10) / 16);
      const lx = x + Math.cos(ang * Math.PI / 180) * rad;
      const ly = y + Math.sin(ang * Math.PI / 180) * rad * 0.7;
      g.appendChild(leaf(lx, ly, ang - 90, 0.7 + (i % 3) * 0.15));
    }
    return g;
  }

  function drawArt(root) {
    const art = se("g", { id: "art", "pointer-events": "none" });
    const midX = (a, b) => (LAYOUT[a].x + LAYOUT[b].x) / 2;
    const cx = midX("daniel", "anna");
    const cyDan = LAYOUT.daniel.y;
    const hDan = LAYOUT.daniel.h;
    const base = cyDan + hDan / 2 + 24;
    const rootY = base + 90;
    /* roots */
    art.appendChild(se("path", {
      d: `M${cx} ${rootY - 20} C${cx - 60} ${rootY + 5} ${cx - 140} ${rootY + 30} ${cx - 220} ${rootY + 48} C${cx - 140} ${rootY + 38} ${cx - 50} ${rootY + 30} ${cx} ${rootY + 20} C${cx + 50} ${rootY + 30} ${cx + 140} ${rootY + 38} ${cx + 220} ${rootY + 48} C${cx + 140} ${rootY + 30} ${cx + 60} ${rootY + 5} ${cx} ${rootY - 20} Z`,
      fill: "#3a2e10", opacity: ".55"
    }));
    art.appendChild(se("path", {
      d: `M${cx} ${base} C${cx - 10} ${base + 30} ${cx - 20} ${base + 60} ${cx} ${rootY} C${cx + 20} ${base + 60} ${cx + 10} ${base + 30} ${cx} ${base} M${cx} ${rootY - 10} C${cx - 60} ${rootY + 15} ${cx - 140} ${rootY + 45} ${cx - 270} ${rootY + 75} M${cx} ${rootY - 10} C${cx + 60} ${rootY + 15} ${cx + 140} ${rootY + 45} ${cx + 270} ${rootY + 75}`,
      fill: "none", stroke: "url(#goldV)", "stroke-width": "8", "stroke-linecap": "round", opacity: ".85"
    }));
    /* trunk through Daniel toward the parents */
    const parX = midX("dennis", "dianna");
    const parY = LAYOUT.dennis.y + LAYOUT.dennis.h / 2;
    const splitY = (parY + (cyDan - hDan / 2)) / 2;
    art.appendChild(se("path", {
      d: `M${cx - 16} ${base} C${cx - 20} ${cyDan} ${cx - 8} ${splitY} ${cx - 4} ${parY + 10} C${cx} ${parY + 20} ${cx} ${parY + 20} ${cx + 4} ${parY + 10} C${cx + 8} ${splitY} ${cx + 20} ${cyDan} ${cx + 16} ${base} Z`,
      fill: "url(#goldV)", filter: "url(#glow)", class: "fx", opacity: ".95"
    }));
    /* main limbs toward the two family regions */
    const olson = { x: midX("leonard", "dorothys"), y: LAYOUT.leonard.y + LAYOUT.leonard.h / 2 };
    const smith = { x: midX("oliver", "pearl"), y: LAYOUT.oliver.y + LAYOUT.oliver.h / 2 };
    const oe = { x: midX("oscar", "edna"), y: LAYOUT.oscar.y + LAYOUT.oscar.h / 2 };
    const mm = { x: midX("magnus", "maria"), y: LAYOUT.magnus.y + LAYOUT.magnus.h / 2 };
    const oh = { x: midX("ola", "hanna"), y: LAYOUT.ola.y + LAYOUT.ola.h / 2 };
    const bb = { x: midX("bengt", "britta"), y: LAYOUT.bengt.y + LAYOUT.bengt.h / 2 };
    const mat = { x: midX("gordon", "amy"), y: LAYOUT.gordon.y + LAYOUT.gordon.h / 2 };
    const od = { x: midX("orbra", "dorothy"), y: LAYOUT.orbra.y + LAYOUT.orbra.h / 2 };
    const wi = { x: midX("williamy", "inez"), y: LAYOUT.williamy.y + LAYOUT.williamy.h / 2 };
    const fl = { x: midX("fletcher", "lilian"), y: LAYOUT.fletcher.y + LAYOUT.fletcher.h / 2 };
    const ws = { x: midX("wmsledford", "sarahboyd"), y: LAYOUT.wmsledford.y + LAYOUT.wmsledford.h / 2 };
    const ce = { x: midX("carl", "edith"), y: LAYOUT.carl.y + LAYOUT.carl.h / 2 };
    const jb = { x: midX("jamesy", "bethena"), y: LAYOUT.jamesy.y + LAYOUT.jamesy.h / 2 };
    const sm = { x: midX("samuel", "martha"), y: LAYOUT.samuel.y + LAYOUT.samuel.h / 2 };
    const early = { x: LAYOUT.earlier.x, y: LAYOUT.earlier.y + LAYOUT.earlier.h / 2 };
    const limbs = [
      [`M${cx} ${parY} C${cx} ${parY - 20} ${LAYOUT.dennis.x} ${parY - 20} ${LAYOUT.dennis.x} ${LAYOUT.dennis.y + LAYOUT.dennis.h / 2}`, 7],
      [`M${cx} ${parY} C${cx} ${parY - 20} ${LAYOUT.dianna.x} ${parY - 20} ${LAYOUT.dianna.x} ${LAYOUT.dianna.y + LAYOUT.dianna.h / 2}`, 7],
      [`M${LAYOUT.dennis.x} ${LAYOUT.dennis.y - LAYOUT.dennis.h / 2} C${LAYOUT.dennis.x} ${(LAYOUT.dennis.y + olson.y) / 2} ${olson.x} ${(LAYOUT.dennis.y + olson.y) / 2} ${olson.x} ${olson.y}`, 6],
      [`M${LAYOUT.dorothys.x} ${LAYOUT.dorothys.y - LAYOUT.dorothys.h / 2} C${LAYOUT.dorothys.x} ${(LAYOUT.dorothys.y + smith.y) / 2} ${smith.x} ${(LAYOUT.dorothys.y + smith.y) / 2} ${smith.x} ${smith.y}`, 5],
      [`M${LAYOUT.leonard.x} ${LAYOUT.leonard.y - LAYOUT.leonard.h / 2} C${LAYOUT.leonard.x} ${(LAYOUT.leonard.y + oe.y) / 2} ${oe.x} ${(LAYOUT.leonard.y + oe.y) / 2} ${oe.x} ${oe.y}`, 5],
      [`M${LAYOUT.oscar.x} ${LAYOUT.oscar.y - LAYOUT.oscar.h / 2} C${LAYOUT.oscar.x} ${(LAYOUT.oscar.y + mm.y) / 2} ${mm.x} ${(LAYOUT.oscar.y + mm.y) / 2} ${mm.x} ${mm.y}`, 4],
      [`M${LAYOUT.magnus.x} ${LAYOUT.magnus.y - LAYOUT.magnus.h / 2} C${LAYOUT.magnus.x} ${(LAYOUT.magnus.y + oh.y) / 2} ${oh.x} ${(LAYOUT.magnus.y + oh.y) / 2} ${oh.x} ${oh.y}`, 3.5],
      [`M${LAYOUT.maria.x} ${LAYOUT.maria.y - LAYOUT.maria.h / 2} C${LAYOUT.maria.x} ${(LAYOUT.maria.y + bb.y) / 2} ${bb.x} ${(LAYOUT.maria.y + bb.y) / 2} ${bb.x} ${bb.y}`, 3.5],
      [`M${LAYOUT.dianna.x} ${LAYOUT.dianna.y - LAYOUT.dianna.h / 2} C${LAYOUT.dianna.x} ${(LAYOUT.dianna.y + mat.y) / 2} ${mat.x} ${(LAYOUT.dianna.y + mat.y) / 2} ${mat.x} ${mat.y}`, 6],
      [`M${mat.x} ${mat.y - 20} C${mat.x} ${(mat.y + od.y) / 2} ${od.x} ${(mat.y + od.y) / 2} ${od.x} ${od.y}`, 5],
      [`M${mat.x} ${mat.y - 20} C${mat.x} ${(mat.y + wi.y) / 2} ${wi.x} ${(mat.y + wi.y) / 2} ${wi.x} ${wi.y}`, 5],
      [`M${od.x} ${od.y - 20} C${od.x} ${(od.y + fl.y) / 2} ${fl.x} ${(od.y + fl.y) / 2} ${fl.x} ${fl.y}`, 4],
      [`M${od.x} ${od.y - 20} C${od.x} ${(od.y + ws.y) / 2} ${ws.x} ${(od.y + ws.y) / 2} ${ws.x} ${ws.y}`, 4],
      [`M${wi.x} ${wi.y - 20} C${wi.x} ${(wi.y + ce.y) / 2} ${ce.x} ${(wi.y + ce.y) / 2} ${ce.x} ${ce.y}`, 4],
      [`M${ws.x} ${ws.y - 20} C${ws.x} ${(ws.y + jb.y) / 2} ${jb.x} ${(ws.y + jb.y) / 2} ${jb.x} ${jb.y}`, 3.5],
      [`M${jb.x} ${jb.y - 20} C${jb.x} ${(jb.y + sm.y) / 2} ${sm.x} ${(jb.y + sm.y) / 2} ${sm.x} ${sm.y}`, 3.5],
      [`M${sm.x} ${sm.y - 20} C${sm.x} ${(sm.y + early.y) / 2} ${early.x} ${(sm.y + early.y) / 2} ${early.x} ${early.y}`, 3]
    ];
    limbs.forEach(([d, w]) => {
      art.appendChild(se("path", { d, fill: "none", stroke: "url(#goldV)", "stroke-width": String(w), "stroke-linecap": "round", opacity: ".8" }));
    });
    const leafPts = Object.keys(LAYOUT).map(id => [LAYOUT[id].x, LAYOUT[id].y - LAYOUT[id].h / 2 - 28]);
    leafPts.forEach(([x, y], i) => art.appendChild(cluster(x, y, 6 + (i % 4), 26 + (i % 3) * 5)));
    root.appendChild(art);
  }

  function drawConnectors(root) {
    const g = se("g", { id: "connectors", fill: "none", "stroke-linecap": "round" });
    /* couple bars */
    COUPLES.forEach(([a, b]) => {
      const A = plaqueBox(a), B = plaqueBox(b);
      const y = A.cy;
      const x1 = Math.min(A.x + A.w, B.x) ;
      const x2 = Math.max(A.x, B.x + B.w);
      /* bar between inner edges */
      const left = A.cx < B.cx ? A.x + A.w + 2 : B.x + B.w + 2;
      const right = A.cx < B.cx ? B.x - 2 : A.x - 2;
      const dashed = (P[a].possible || P[b].possible) ? "6 5" : null;
      g.appendChild(se("path", {
        d: `M${left} ${y} L${right} ${y}`,
        stroke: "url(#goldH)", "stroke-width": "2.4",
        "stroke-dasharray": dashed, opacity: ".9"
      }));
    });
    STEMS.forEach(st => {
      const c = plaqueBox(st.child);
      const parents = st.parents.map(plaqueBox);
      const midX = parents.reduce((s, b) => s + b.cx, 0) / parents.length;
      const py = Math.max(...parents.map(b => b.y + b.h));
      const cy = c.y;
      const dashed = st.dashed ? "7 6" : null;
      if (parents.length === 1) {
        g.appendChild(se("path", {
          d: `M${c.cx} ${cy} C${c.cx} ${(cy + py) / 2} ${parents[0].cx} ${(cy + py) / 2} ${parents[0].cx} ${py}`,
          stroke: "#d4af37", "stroke-width": "2.2", "stroke-dasharray": dashed, opacity: ".85"
        }));
      } else if (st.noBar) {
        parents.forEach(pr => {
          g.appendChild(se("path", {
            d: `M${c.cx} ${cy} C${c.cx} ${cy - 30} ${pr.cx} ${py + 30} ${pr.cx} ${py}`,
            stroke: "#d4af37", "stroke-width": "2.2", opacity: ".85"
          }));
        });
      } else {
        const jy = (cy + py) / 2;
        g.appendChild(se("path", {
          d: `M${c.cx} ${cy} L${c.cx} ${jy} H${midX} V${py}`,
          stroke: "#d4af37", "stroke-width": "2.2", "stroke-dasharray": dashed, opacity: ".85"
        }));
      }
    });
    /* unsettled link from Merrill to Dorothy */
    const M = plaqueBox("merrill"), D = plaqueBox("dorothy");
    const mLeft = M.cx > D.cx;
    const x1 = mLeft ? M.x : M.x + M.w;
    const x2 = mLeft ? D.x + D.w : D.x;
    g.appendChild(se("path", {
      d: `M${x1} ${M.cy} C${x1 + (x2-x1)/3} ${M.cy} ${x1 + 2*(x2-x1)/3} ${D.cy} ${x2} ${D.cy}`,
      stroke: "#8a6d1f", "stroke-width": "1.8", "stroke-dasharray": "3 6", opacity: ".8"
    }));
    root.appendChild(g);
  }

  function filigree(x, y, rot) {
    return se("path", {
      d: `M${x} ${y} c0 -6 0 -10 8 -12 M${x} ${y} c6 0 10 0 12 -8`,
      fill: "none", stroke: "#f3e2a0", "stroke-width": "1.2", opacity: ".75",
      transform: rot ? `rotate(${rot} ${x} ${y})` : null
    });
  }

  function drawPlaques(root) {
    const g = se("g", { id: "plaques" });
    Object.keys(LAYOUT).forEach(id => {
      const p = P[id]; if (!p) return;
      const b = plaqueBox(id);
      const dashed = p.possible || p.unconfirmed || p.likely || p.offTree;
      const grp = se("g", {
        class: "plaque",
        id: "pl-" + id,
        "data-id": id,
        transform: `translate(${b.x} ${b.y})`,
        role: "button",
        tabindex: "0",
        "aria-label": p.name
      });
      grp.appendChild(se("rect", {
        x: -4, y: -4, width: b.w + 8, height: b.h + 8, rx: 10,
        fill: "#d4af37", opacity: ".18", filter: "url(#glow)", class: "fx"
      }));
      grp.appendChild(se("rect", {
        x: 0, y: 0, width: b.w, height: b.h, rx: 8,
        fill: "#14110c", stroke: "#d4af37", "stroke-width": "2",
        "stroke-dasharray": dashed ? "5 4" : null
      }));
      grp.appendChild(se("rect", {
        x: 4, y: 4, width: b.w - 8, height: b.h - 8, rx: 5,
        fill: "none", stroke: "#f3e2a0", "stroke-width": "0.8", opacity: ".7"
      }));
      /* corner filigree */
      grp.appendChild(filigree(10, 10, 0));
      grp.appendChild(filigree(b.w - 10, 10, 90));
      grp.appendChild(filigree(10, b.h - 10, -90));
      grp.appendChild(filigree(b.w - 10, b.h - 10, 180));

      const lines = nameLines(p);
      const hasPic = !p.living && p.photo;
      const medY = 22;
      if (hasPic) {
        const clipId = "c-" + id;
        const defs = se("defs", {},
          se("clipPath", { id: clipId }, se("circle", { cx: b.w / 2, cy: medY, r: 16 }))
        );
        grp.appendChild(defs);
        grp.appendChild(se("circle", { cx: b.w / 2, cy: medY, r: 17.5, fill: "none", stroke: "#d4af37", "stroke-width": "1.6" }));
        grp.appendChild(se("image", {
          href: p.photo, x: b.w / 2 - 16, y: medY - 16, width: 32, height: 32,
          preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${clipId})`
        }));
      } else {
        grp.appendChild(se("circle", { cx: b.w / 2, cy: medY, r: 15, fill: "#1c1810", stroke: "#d4af37", "stroke-width": "1.4" }));
        grp.appendChild(se("text", {
          x: b.w / 2, y: medY + 5, "text-anchor": "middle",
          fill: "#f3e2a0", "font-family": `Palatino, "Palatino Linotype", Georgia, serif`,
          "font-size": "12", "font-weight": "700", textContent: initials(p.name)
        }));
      }
      const startY = hasPic || true ? 48 : 44;
      const lh = 16.5;
      const total = lines.length * lh;
      let y0 = startY + 6;
      /* If only 1–2 lines, center in remaining space a bit. */
      lines.forEach((ln, i) => {
        grp.appendChild(se("text", {
          x: b.w / 2, y: y0 + i * lh,
          "text-anchor": "middle",
          fill: "#f3e2a0",
          "font-family": `Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif`,
          "font-size": "16",
          "font-weight": i === 0 ? "700" : "600",
          textContent: ln
        }));
      });
      grp.addEventListener("click", ev => { ev.stopPropagation(); if (!dragged()) goPerson(id); });
      grp.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); goPerson(id); } });
      g.appendChild(grp);
    });
    root.appendChild(g);
  }

  /* ---------- pan / zoom (CSS transform, rAF, no SVG layout during a gesture) ---------- */
  const pointers = new Map();
  let moved = 0, startCam = null, startMid = null, startDist = null;
  let lastPan = null, lastPanT = 0;

  function dragged() { return moved > 8; }

  function pt(e) {
    const r = stageEl.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function midDist() {
    const arr = [...pointers.values()];
    if (arr.length < 2) return null;
    const a = arr[0], b = arr[1];
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  function zoomAt(sx, sy, factor) {
    const wpt = screenToWorld(sx, sy);
    const { min, max } = zoomRange();
    const ns = Math.max(min, Math.min(max, cam.s * factor));
    cam.s = ns;
    cam.tx = sx - ns * (wpt.x - TREE_BOX.x);
    cam.ty = sy - ns * (wpt.y - TREE_BOX.y);
    clampCam();
    applyCam();
  }
  function coast(now) {
    inertiaRaf = 0;
    const dt = Math.min(32, now - lastPanT);
    lastPanT = now;
    cam.tx += vel.x * dt;
    cam.ty += vel.y * dt;
    const friction = Math.pow(0.92, dt / 16);
    vel.x *= friction;
    vel.y *= friction;
    clampCam();
    applyCam();
    if (Math.hypot(vel.x, vel.y) > 0.02) {
      inertiaRaf = requestAnimationFrame(coast);
    } else {
      setMoving(false);
    }
  }

  function bindZoom() {
    stageEl.addEventListener("pointerdown", e => {
      if (e.button && e.button !== 0) return;
      if (e.target.closest && e.target.closest(".treeTools")) return;
      stopInertia();
      stageEl.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, pt(e));
      moved = 0;
      startCam = { ...cam };
      lastPan = pt(e);
      lastPanT = performance.now();
      vel.x = vel.y = 0;
      const md = midDist();
      if (md) { startMid = md.mid; startDist = md.dist; setMoving(true); }
      else { startMid = pt(e); startDist = null; }
    });
    stageEl.addEventListener("pointermove", e => {
      if (!pointers.has(e.pointerId)) return;
      const p = pt(e);
      const prev = pointers.get(e.pointerId);
      moved += Math.hypot(p.x - prev.x, p.y - prev.y);
      pointers.set(e.pointerId, p);
      if (moved > 8 && !gesturing) setMoving(true);
      if (pointers.size === 2) {
        const md = midDist();
        if (!md) return;
        if (!startDist) { startDist = md.dist; startMid = md.mid; startCam = { ...cam }; return; }
        const { min, max } = zoomRange();
        const ns = Math.max(min, Math.min(max, startCam.s * (md.dist / startDist)));
        const wpt = {
          x: TREE_BOX.x + (startMid.x - startCam.tx) / startCam.s,
          y: TREE_BOX.y + (startMid.y - startCam.ty) / startCam.s
        };
        cam.s = ns;
        cam.tx = md.mid.x - ns * (wpt.x - TREE_BOX.x);
        cam.ty = md.mid.y - ns * (wpt.y - TREE_BOX.y);
        clampCam();
        applyCam();
      } else if (pointers.size === 1 && startMid) {
        const q = pt(e);
        const now = performance.now();
        cam.tx = startCam.tx + (q.x - startMid.x);
        cam.ty = startCam.ty + (q.y - startMid.y);
        const dt = now - lastPanT;
        if (dt > 0 && lastPan) {
          vel.x = (q.x - lastPan.x) / dt;
          vel.y = (q.y - lastPan.y) / dt;
        }
        lastPan = q;
        lastPanT = now;
        applyCam();
      }
    });
    const up = e => {
      pointers.delete(e.pointerId);
      if (pointers.size === 1) {
        const remaining = [...pointers.values()][0];
        startCam = { ...cam };
        startMid = remaining;
        startDist = null;
        lastPan = remaining;
        lastPanT = performance.now();
        vel.x = vel.y = 0;
        return;
      }
      startDist = null;
      if (pointers.size === 0) {
        if (moved > 8 && Math.hypot(vel.x, vel.y) > 0.15) {
          lastPanT = performance.now();
          inertiaRaf = requestAnimationFrame(coast);
        } else {
          setMoving(false);
        }
      }
    };
    stageEl.addEventListener("pointerup", up);
    stageEl.addEventListener("pointercancel", up);
    stageEl.addEventListener("wheel", e => {
      e.preventDefault();
      stopInertia();
      const p = pt(e);
      zoomAt(p.x, p.y, e.deltaY > 0 ? 0.92 : 1.08);
    }, { passive: false });
  }

  function fillTree() {
    const stage = $("stage");
    stage.classList.add("tree");
    stage.innerHTML = `
      <div id="treeWorld"></div>
      <div class="treeTools">
        <button type="button" id="fitCloser" aria-label="Zoom to Daniel and his parents">Closer</button>
        <button type="button" id="fitFull" aria-label="Fit the whole tree">Fit</button>
      </div>
      <p class="hint">Drag to move, pinch to zoom. Tap Fit to see everyone.</p>
    `;
    buildLayout();
    stageEl = stage;
    treeWorldEl = $("treeWorld");
    svgEl = se("svg", {
      id: "treeSvg",
      xmlns: NS,
      viewBox: `${TREE_BOX.x} ${TREE_BOX.y} ${TREE_BOX.w} ${TREE_BOX.h}`,
      width: String(TREE_BOX.w),
      height: String(TREE_BOX.h),
      "aria-label": "Family tree"
    });
    treeWorldEl.appendChild(svgEl);
    svgEl.appendChild(buildDefs());
    world = se("g", { id: "world" });
    svgEl.appendChild(world);
    drawArt(world);
    drawConnectors(world);
    drawPlaques(world);
    treeBuilt = true;
    bindZoom();
    $("fitCloser").onclick = ev => { ev.preventDefault(); ev.stopPropagation(); fitCloser(); };
    $("fitFull").onclick = ev => { ev.preventDefault(); ev.stopPropagation(); fitFull(); };
    requestAnimationFrame(() => fitCloser());
  }

  function fillHome() {
    if (mode === "list") fillList();
    else fillTree();
  }

  /* ---------- top-level render ---------- */
  function render() {
    const r = parseHash();
    if (r.mode) mode = r.mode;
    if (r.type === "search") { view = r; searchQ = r.q || searchQ; }
    else { view = r; if (r.type === "home") searchQ = ""; }
    shell();
    if (view.type === "person") fillPerson(view.id);
    else if (view.type === "story") fillStory(view.id);
    else if (view.type === "search") { searchQ = view.q || searchQ; if ($("q")) $("q").value = searchQ; renderSearchLive(); }
    else fillHome();
  }

  window.addEventListener("hashchange", render);

  let swReg = null, toastT = null;
  function toast(m) {
    let el = document.getElementById("ftToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "ftToast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = m;
    el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.hidden = true; }, 2600);
  }
  async function refreshApp() {
    const btn = $("refreshBtn");
    if (btn) btn.classList.add("spin");
    sessionStorage.setItem("ft-refresh", APP_VERSION);
    try { if (swReg) await swReg.update(); } catch (e) {}
    try {
      if (window.caches) {
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k.startsWith("ft-")).map(k => caches.delete(k)));
      }
    } catch (e) {}
    location.reload();
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", {updateViaCache: "none"}).then(r => {
      swReg = r;
      r.update().catch(() => {});
    }).catch(() => {});
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && swReg) swReg.update().catch(() => {});
    });
    let hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadCtl && !reloaded) {
        reloaded = true;
        if (!sessionStorage.getItem("ft-refresh")) sessionStorage.setItem("ft-refresh", "old");
        location.reload();
      }
    });
  }

  render();
  const from = sessionStorage.getItem("ft-refresh");
  if (from) {
    sessionStorage.removeItem("ft-refresh");
    toast(from === APP_VERSION ? "Up to date" : ("Updated to " + APP_VERSION));
  }
})();

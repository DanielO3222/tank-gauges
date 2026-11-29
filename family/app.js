/* Where You Come From — family tree PWA. Plain JS, no libraries. */
(() => {
  const F = window.FAMILY;
  const P = F.people;
  const NS = "http://www.w3.org/2000/svg";
  const PW = 176, PH = 102, GAP = 14;

  const LAYOUT = {
    earlier:     { x: 470,  y: 70,  w: 280 },
    samuel:      { x: 379,  y: 200 },
    martha:      { x: 561,  y: 200 },
    jamesy:      { x: 379,  y: 330 },
    bethena:     { x: 561,  y: 330 },
    wmsledford:  { x: 379,  y: 460 },
    sarahboyd:   { x: 561,  y: 460 },
    fletcher:    { x: 809,  y: 460 },
    lilian:      { x: 991,  y: 460 },
    carl:        { x: 1249, y: 460 },
    edith:       { x: 1431, y: 460 },
    orbra:       { x: 609,  y: 600 },
    dorothy:     { x: 791,  y: 600 },
    williamy:    { x: 1109, y: 600 },
    inez:        { x: 1291, y: 600 },
    leonard:     { x: 359,  y: 760 },
    pgmother:    { x: 541,  y: 760 },
    gordon:      { x: 859,  y: 760 },
    amy:         { x: 1041, y: 760 },
    dennis:      { x: 609,  y: 1120 },
    dianna:      { x: 791,  y: 1120 },
    daniel:      { x: 609,  y: 1260 },
    anna:        { x: 791,  y: 1260 },
    merrill:     { x: 250,  y: 600 }
  };

  const COUPLES = [
    ["daniel", "anna"],
    ["leonard", "pgmother"],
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
    { child: "dennis", parents: ["leonard", "pgmother"], dashed: false },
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
  let cam = { x: 0, y: 0, s: 1 };
  let treeBuilt = false;
  let world, svgEl;
  let searchQ = "";

  function $(id) { return document.getElementById(id); }

  function initials(name) {
    if (!name || name === "Name not yet known") return "?";
    return name.replace(/[()]/g, " ").split(/\s+/).filter(w => w && !/^(of|the|and)$/i.test(w))
      .map(w => w[0]).join("").slice(0, 2).toUpperCase();
  }

  function nameLines(p) {
    const m = p.name.match(/^(.*?)\s*(\([^)]+\))\s*$/);
    const lines = m ? [m[1], m[2]] : [p.name];
    if (!p.living && !m && p.maidenNote) {
      lines.push(p.maidenNote.replace(/^Maiden name /i, ""));
    }
    const out = [];
    for (const line of lines) {
      if (line.length <= 19) out.push(line);
      else {
        const sp = line.lastIndexOf(" ", 19);
        if (sp > 6) { out.push(line.slice(0, sp)); out.push(line.slice(sp + 1)); }
        else out.push(line);
      }
    }
    return out.slice(0, 3);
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
      <p class="foot">Living relatives appear by name only. Photos, dates, stories and obituaries are for relatives who have passed. Research compiled 29 November 2026 from public records and family memory. On iPhone: Share → Add to Home Screen. On Android: Chrome menu → Add to Home screen.</p>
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
      const badge = (p.possible || p.unconfirmed) ? `<p class="pplace"><span class="badge">${p.possible ? "Possible / unconfirmed" : "Unconfirmed"}</span></p>` : "";
      const obit = p.obituary ? `<a class="obit" href="${esc(p.obituary.href)}" target="_blank" rel="noopener">Obituary</a>` : "";
      const src = (p.sources && p.sources.length) ? `<div class="clbl">Sources</div><div class="src">${p.sources.map(s => `<a href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join("")}</div>` : "";
      stage.innerHTML = `<div class="panel" id="personCard" data-id="${id}">
        ${photo}
        <h2 class="pname">${esc(p.name)}</h2>
        ${badge}
        ${p.maidenNote ? `<p class="pplace">${esc(p.maidenNote)}</p>` : ""}
        ${p.years ? `<p class="pyears">${esc(p.years)}</p>` : ""}
        ${p.yearsNote ? `<p class="credit" style="max-width:none">${esc(p.yearsNote)}</p>` : ""}
        ${p.place ? `<p class="pplace">${esc(p.place)}</p>` : ""}
        <p class="prole">${esc(p.role || "")}</p>
        ${p.story ? `<div class="story">${esc(p.story)}</div>` : ""}
        ${p.origin ? `<p class="origin">${esc(p.origin)}</p>` : ""}
        ${obit}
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
    const L = LAYOUT[id], p = P[id];
    const w = (L && L.w) || PW;
    return { x: L.x - w / 2, y: L.y - PH / 2, w, h: PH, cx: L.x, cy: L.y, p };
  }

  function applyCam() {
    if (!world) return;
    world.setAttribute("transform", `translate(${cam.x} ${cam.y}) scale(${cam.s})`);
  }

  function fitIds(ids, pad) {
    pad = pad == null ? 28 : pad;
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    ids.forEach(id => {
      const b = plaqueBox(id);
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    });
    const vw = svgEl.clientWidth, vh = svgEl.clientHeight;
    const bw = maxX - minX + pad * 2, bh = maxY - minY + pad * 2;
    let s = Math.min(vw / bw, vh / bh);
    /* Keep default/closer text at least 15px (plaques are drawn at 16px). */
    if (ids === CLOSER || ids.every(id => CLOSER.includes(id))) s = Math.max(s, 15 / 16);
    s = Math.max(0.18, Math.min(2.6, s));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    cam.s = s;
    cam.x = vw / 2 - s * cx;
    cam.y = vh / 2 - s * cy;
    /* Prefer a little extra room below the trunk on closer fit. */
    if (ids === CLOSER) cam.y -= 12;
    applyCam();
  }

  function fitCloser() { fitIds(CLOSER, 36); }
  function fitFull() { fitIds(Object.keys(LAYOUT), 80); }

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
    /* ground / roots */
    art.appendChild(se("path", {
      d: "M700 1420 C640 1445 560 1470 480 1488 C560 1478 650 1470 700 1460 C750 1470 840 1478 920 1488 C840 1470 760 1445 700 1420 Z",
      fill: "#3a2e10", opacity: ".55"
    }));
    art.appendChild(se("path", {
      d: "M700 1328 C690 1360 680 1390 700 1428 C720 1390 710 1360 700 1328 Z M700 1410 C640 1435 560 1465 430 1495 M700 1410 C760 1435 840 1465 970 1495 M700 1404 C600 1420 520 1430 400 1438 M700 1404 C800 1420 880 1430 1000 1438",
      fill: "none", stroke: "url(#goldV)", "stroke-width": "8", "stroke-linecap": "round", opacity: ".85"
    }));
    /* trunk — rises through Daniel toward the parents, then a long rise to the branches */
    art.appendChild(se("path", {
      d: "M674 1338 C668 1260 678 1180 696 1140 C700 1180 708 1260 726 1338 C718 1360 682 1360 674 1338 Z",
      fill: "url(#goldV)", filter: "url(#glow)", opacity: ".95"
    }));
    art.appendChild(se("path", {
      d: "M698 1140 C698 1040 698 940 698 820",
      fill: "none", stroke: "url(#goldV)", "stroke-width": "10", "stroke-linecap": "round", opacity: ".88"
    }));
    /* main limbs toward grandparents and then outward */
    const limbs = [
      "M698 1140 C640 1130 609 1130 609 1070",
      "M698 1140 C760 1130 791 1130 791 1070",
      "M698 820 C560 800 450 790 450 708",
      "M698 820 C840 800 950 790 950 708",
      "M950 708 C860 680 790 650 700 548",
      "M950 708 C1100 680 1200 650 1200 548",
      "M700 548 C620 520 520 490 470 408",
      "M700 548 C780 520 860 490 900 408",
      "M1200 548 C1280 520 1340 500 1340 408",
      "M470 408 C470 360 470 300 470 148",
      "M470 148 C470 110 470 90 470 70"
    ];
    limbs.forEach((d, i) => {
      art.appendChild(se("path", {
        d, fill: "none", stroke: "url(#goldV)",
        "stroke-width": String(Math.max(3.5, 9 - i * 0.6)),
        "stroke-linecap": "round", opacity: ".8"
      }));
    });
    /* leaf clusters along the upper crown */
    [[470, 90], [400, 180], [540, 180], [379, 300], [561, 300],
     [379, 430], [561, 430], [809, 430], [991, 430], [1249, 430], [1431, 430],
     [300, 560], [609, 560], [791, 560], [1109, 560], [1291, 560], [200, 700],
     [359, 700], [541, 700], [859, 700], [1041, 700], [1180, 640],
     [250, 520], [700, 200], [900, 240], [1300, 380], [1500, 500],
     [640, 980], [760, 980], [700, 900], [620, 1050], [780, 1050],
     [359, 720], [541, 720], [859, 720], [1041, 720]
    ].forEach(([x, y], i) => art.appendChild(cluster(x, y, 7 + (i % 4), 28 + (i % 3) * 6)));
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
    g.appendChild(se("path", {
      d: `M${M.x + M.w} ${M.cy} C${M.x + M.w + 40} ${M.cy} ${D.x - 40} ${D.cy} ${D.x} ${D.cy}`,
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
      const dashed = p.possible || p.unconfirmed || p.offTree;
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
        fill: "#d4af37", opacity: ".18", filter: "url(#glow)"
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

  /* ---------- pan / zoom ---------- */
  const pointers = new Map();
  let moved = 0, startCam = null, startMid = null, startDist = null;

  function dragged() { return moved > 8; }

  function pt(e) {
    const r = svgEl.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function midDist() {
    const arr = [...pointers.values()];
    if (arr.length < 2) return null;
    const a = arr[0], b = arr[1];
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  function zoomAt(sx, sy, newS) {
    newS = Math.max(0.18, Math.min(2.6, newS));
    const wx = (sx - cam.x) / cam.s, wy = (sy - cam.y) / cam.s;
    cam.s = newS;
    cam.x = sx - newS * wx;
    cam.y = sy - newS * wy;
    applyCam();
  }

  function bindZoom() {
    svgEl.addEventListener("pointerdown", e => {
      if (e.button && e.button !== 0) return;
      svgEl.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, pt(e));
      moved = 0;
      startCam = { ...cam };
      const md = midDist();
      if (md) { startMid = md.mid; startDist = md.dist; }
      else { startMid = pt(e); startDist = null; }
    });
    svgEl.addEventListener("pointermove", e => {
      if (!pointers.has(e.pointerId)) return;
      const p = pt(e);
      const prev = pointers.get(e.pointerId);
      moved += Math.hypot(p.x - prev.x, p.y - prev.y);
      pointers.set(e.pointerId, p);
      if (pointers.size === 2 && startDist) {
        const md = midDist();
        if (!md) return;
        const ns = startCam.s * (md.dist / startDist);
        zoomAt(md.mid.x, md.mid.y, ns);
        /* also pan mid */
        cam.x += md.mid.x - startMid.x;
        cam.y += md.mid.y - startMid.y;
        startMid = md.mid;
        applyCam();
      } else if (pointers.size === 1) {
        const q = pt(e);
        cam.x = startCam.x + (q.x - startMid.x);
        cam.y = startCam.y + (q.y - startMid.y);
        applyCam();
      }
    });
    const up = e => { pointers.delete(e.pointerId); startDist = null; };
    svgEl.addEventListener("pointerup", up);
    svgEl.addEventListener("pointercancel", up);
    svgEl.addEventListener("wheel", e => {
      e.preventDefault();
      const p = pt(e);
      const factor = e.deltaY > 0 ? 0.92 : 1.08;
      zoomAt(p.x, p.y, cam.s * factor);
    }, { passive: false });
  }

  function fillTree() {
    const stage = $("stage");
    stage.classList.add("tree");
    stage.innerHTML = `
      <svg id="treeSvg" xmlns="${NS}" aria-label="Family tree"></svg>
      <div class="treeTools">
        <button type="button" id="fitCloser" aria-label="Fit closer generations">Fit</button>
        <button type="button" id="fitFull" aria-label="Show full tree">Full</button>
      </div>
      <p class="hint">Pinch or drag to climb the tree. Daniel is at the trunk.</p>
    `;
    svgEl = $("treeSvg");
    svgEl.appendChild(buildDefs());
    world = se("g", { id: "world" });
    svgEl.appendChild(world);
    drawArt(world);
    drawConnectors(world);
    drawPlaques(world);
    treeBuilt = true;
    bindZoom();
    $("fitCloser").onclick = ev => { ev.stopPropagation(); fitCloser(); };
    $("fitFull").onclick = ev => { ev.stopPropagation(); fitFull(); };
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

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
    let hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadCtl && !reloaded) { reloaded = true; location.reload(); }
    });
  }

  render();
})();

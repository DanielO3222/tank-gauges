/* Where You Come From — family tree PWA. Plain JS, no libraries. */
(() => {
  const F = window.FAMILY;
  const P = F.people;
  const NS = "http://www.w3.org/2000/svg";
  const APP_VERSION = "ft-v2.7";
  const DAD_LINE = "#2d8ec0";
  const BOX_W = 180;
  const BOX_H = 102;
  const VGAP = 58;
  const HGAP = 24;
  const SIDE_GAP = 80;
  const PAD = 48;
  const LEGEND_H = 64;

  let LAYOUT = {};
  let PH = [];
  let UNK = [];
  let TREE_BOX = { x: 0, y: 0, w: 1, h: 1 };
  const DAD = new Set();
  const MOM = new Set();
  const ANNA = new Set();

  const app = document.getElementById("app");
  let mode = "tree";
  let view = { type: "home" };
  let cam = { tx: 0, ty: 0, s: 1 };
  let searchQ = "";
  let zoomBound = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function initials(name) {
    if (!name || name === "Name not yet known") return "?";
    return name.replace(/[()]/g, " ").split(/\s+/).filter(w => w && !/^(of|the|and)$/i.test(w))
      .map(w => w[0]).join("").slice(0, 2).toUpperCase();
  }

  function parentsOf(id) {
    const p = P[id];
    return (p && p.parents) ? p.parents.filter(x => P[x]) : [];
  }
  function allAncestors(id, out) {
    out = out || [];
    parentsOf(id).forEach(pid => {
      if (!out.includes(pid)) { out.push(pid); allAncestors(pid, out); }
    });
    return out;
  }
  function ancestorDepth(id) {
    const pars = parentsOf(id);
    if (!pars.length) return 0;
    return 1 + Math.max(...pars.map(ancestorDepth));
  }
  function collectSide(id, set) {
    set.add(id);
    parentsOf(id).forEach(pid => collectSide(pid, set));
  }

  function boxH(p) {
    let h = BOX_H;
    if (p && p.name && p.name.length > 22) h += 16;
    if (p && p.name && p.name.length > 34) h += 16;
    return h;
  }
  function boxWH(p, g) {
    const compact = g >= 4;
    const w = compact ? 148 : BOX_W;
    let h = compact ? 90 : BOX_H;
    const name = (p && p.name) || "";
    const cpl = compact ? 16 : 20;
    const lines = Math.max(1, Math.ceil(name.length / cpl));
    if (lines > 2) h += (lines - 2) * (compact ? 14 : 16);
    if (!compact) h = Math.max(h, boxH(p));
    /* Reserve a top strip so the flag chip sits above the name, never over it. */
    if (birthplaceOf(p)) h += compact ? 32 : 24;
    return { w, h, compact };
  }

  function subtreeWidth(id) {
    const pars = parentsOf(id);
    if (!pars.length) return BOX_W;
    if (pars.length === 1) return Math.max(BOX_W, subtreeWidth(pars[0]));
    return Math.max(BOX_W, subtreeWidth(pars[0]) + HGAP + subtreeWidth(pars[1]));
  }

  function colorOf(id) {
    if (id === "daniel") return "center";
    if (id === "anna" || ANNA.has(id)) return "anna";
    if (DAD.has(id)) return "dad";
    if (MOM.has(id)) return "mom";
    return "dad";
  }
  function badgeOf(p) {
    if (!p) return null;
    if (p.familyReported) return { cls: "reported", label: "Family-reported (from Daniel)" };
    if (p.living) return null;
    if (p.confirmed) return { cls: "ok", label: "Confirmed" };
    if (p.likely) return { cls: "likely", label: "Likely" };
    if (p.possible || p.unconfirmed) return { cls: "maybe", label: p.possible ? "Possible" : "Unconfirmed" };
    if (/likely/i.test(p.years || "")) return { cls: "likely", label: "Likely dates" };
    return null;
  }
  function shortDates(p) {
    if (!p || p.living || !p.years) return "";
    return p.years
      .replace(/\s*\(compiled tree, not confirmed\)/gi, "")
      .replace(/\blikely\b/gi, "")
      .replace(/January/g, "Jan").replace(/February/g, "Feb").replace(/March/g, "Mar")
      .replace(/April/g, "Apr").replace(/June/g, "Jun").replace(/July/g, "Jul")
      .replace(/August/g, "Aug").replace(/September/g, "Sep").replace(/October/g, "Oct")
      .replace(/November/g, "Nov").replace(/December/g, "Dec")
      .replace(/\s+/g, " ").replace(/\s–\s/g, " – ").trim();
  }

  /* Birthplace: only from an explicit born-phrase already in the data. Never guess. */
  function birthplaceOf(p) {
    if (!p || p.living || !p.place) return null;
    const raw = String(p.place).trim();
    if (!raw) return null;
    const m = raw.match(/Born (on [^;]+)/i) || raw.match(/Born in ([^;]+)/i) ||
              raw.match(/^Born ([^;]+)/i) || raw.match(/;\s*born in ([^;]+)/i);
    if (!m) return null;
    let text = m[1].trim();
    text = text.replace(/\s*,?\s*(buried|died|lived|later|blacksmith)\b.*$/i, "")
               .replace(/\s*\(obituary\)\s*/ig, " ")
               .replace(/[.;,\s]+$/, "").replace(/\s+/g, " ").trim();
    if (!text) return null;
    const blob = (m[0] + " " + text);
    if (/unconfirmed|not confirmed|\bpossible\b/i.test(blob)) return null;
    let flag = "", country = "";
    if (/\bSweden\b|Halland|Skåne|Skane|Kvibille|Grimeton/i.test(text) || /\bSweden\b/i.test(raw)) {
      flag = "🇸🇪"; country = "Sweden";
    } else if (/\bNebraska\b|\bColorado\b|\bKansas\b|\bMinnesota\b|\bOregon\b|\bMissouri\b|\bIowa\b|\bOhio\b|\bUnited States\b|\bUSA\b|\bU\.S\.A\.?\b/i.test(text)) {
      flag = "🇺🇸"; country = "United States";
    }
    if (!flag) return null;
    return { text, flag, country, label: (flag + " " + text).trim() };
  }

  function sexOf(p) {
    const role = p.role || "";
    if (/\b(sister|mother|grandmother|wife|daughter)\b/i.test(role)) return "F";
    if (/\b(brother|father|grandfather|husband|son)\b/i.test(role)) return "M";
    return "";
  }
  function sibsOf(id) {
    const p = P[id];
    const brothers = [], sisters = [];
    if (!p || !p.parents || !p.parents.length) return { brothers, sisters };
    const key = p.parents.slice().sort().join("|");
    Object.values(P).forEach(o => {
      if (o.id === id || !o.parents || !o.parents.length) return;
      if (o.parents.slice().sort().join("|") !== key) return;
      if (sexOf(o) === "F") sisters.push(o);
      else brothers.push(o);
    });
    return { brothers, sisters };
  }

  function buildLayout() {
    LAYOUT = {};
    PH = [];
    UNK = [];
    DAD.clear();
    MOM.clear();
    ANNA.clear();
    collectSide("dennis", DAD);
    collectSide("dianna", MOM);
    collectSide("restituto", ANNA);
    collectSide("cristina", ANNA);
    ANNA.add("anna");

    const ROW = BOX_H + 20 + VGAP;
    const GAP = HGAP;
    let maxG = 0;
    (function walk(id, g) {
      maxG = Math.max(maxG, g);
      parentsOf(id).forEach(pid => walk(pid, g + 1));
    })("daniel", 0);

    /* Compact Reingold–Tilford tidy layout. Each subtree is only as wide as
       its real people plus any single placeholder, with a consistent gap.
       Every couple is centered over the child (equal left/right offsets).
       If one of Daniel's sides is wider, he stays centered between Dennis
       and Dianna and that side extends — the narrow side is not padded. */
    const yOf = g => PAD + 20 + (maxG - g) * ROW;
    const phW = BOX_W, phH = 86;
    const unkW = 88, unkH = 36;

    function tidy(node) {
      node.leftC = [-node.w / 2];
      node.rightC = [node.w / 2];
      node.relX = 0;
      if (!node.kids.length) return;
      node.kids.forEach(tidy);
      if (node.kids.length === 1) {
        node.kids[0].relX = 0;
        const k = node.kids[0];
        for (let d = 0; d < k.leftC.length; d++) {
          node.leftC[d + 1] = k.leftC[d];
          node.rightC[d + 1] = k.rightC[d];
        }
        return;
      }
      const L = node.kids[0], R = node.kids[1];
      let need = 0;
      const n = Math.min(L.rightC.length, R.leftC.length);
      for (let d = 0; d < n; d++) need = Math.max(need, L.rightC[d] - R.leftC[d] + GAP);
      const offset = need / 2;
      L.relX = -offset;
      R.relX = offset;
      const maxLen = Math.max(L.leftC.length, R.leftC.length);
      for (let d = 0; d < maxLen; d++) {
        let l = Infinity, r = -Infinity;
        if (d < L.leftC.length) {
          l = Math.min(l, L.relX + L.leftC[d]);
          r = Math.max(r, L.relX + L.rightC[d]);
        }
        if (d < R.leftC.length) {
          l = Math.min(l, R.relX + R.leftC[d]);
          r = Math.max(r, R.relX + R.rightC[d]);
        }
        node.leftC[d + 1] = l;
        node.rightC[d + 1] = r;
      }
    }
    function personNode(id, g) {
      const p = P[id];
      const sz = boxWH(p, g);
      const node = { id, kind: "person", g, w: sz.w, h: sz.h, compact: sz.compact, kids: [] };
      const pars = parentsOf(id);
      if (pars.length === 2) {
        node.kids = [personNode(pars[0], g + 1), personNode(pars[1], g + 1)];
      } else if (pars.length === 1) {
        node.kids = [personNode(pars[0], g + 1), unkNode("unk-" + id + "-m", id, g + 1)];
      }
      return node;
    }
    function unkNode(id, childId, g) {
      return { id, kind: "unk", childId, label: "unknown", g, w: unkW, h: unkH, compact: false, kids: [] };
    }
    function phNode(id, label, g) {
      return { id, kind: "ph", label, g, w: phW, h: phH, compact: false, kids: [] };
    }
    function annaBranch(id, d) {
      const p = P[id];
      const sz = boxWH(p, d >= 3 ? 4 : 0);
      const node = { id, kind: "person", g: -1 - d, w: sz.w, h: sz.h, compact: sz.compact, kids: [] };
      if (id === "anna") {
        node.kids = [annaBranch("restituto", 1), annaBranch("cristina", 1)];
      } else if (id === "restituto") {
        node.kids = [
          phNode("ph-anna-dad-f", "Anna's dad's father", -3),
          phNode("ph-anna-dad-m", "Anna's dad's mother", -3)
        ];
      } else if (id === "cristina") {
        node.kids = [annaBranch("jesus", 2), annaBranch("lydia", 2)];
      } else if (id === "jesus") {
        node.kids = [
          annaBranch("francisco", 3),
          unkNode("unk-jesus-mother", "jesus", -4)
        ];
      } else if (id === "lydia") {
        node.kids = [annaBranch("quirico", 3), annaBranch("paula", 3)];
      }
      return node;
    }
    function commit(node, cx, yFor) {
      const y = yFor(node) + (BOX_H + 16 - node.h);
      const box = { id: node.id, x: cx - node.w / 2, y, w: node.w, h: node.h, cx, cy: y + node.h / 2, g: node.g, compact: !!node.compact };
      if (node.kind === "person") LAYOUT[node.id] = box;
      else if (node.kind === "ph") PH.push(Object.assign({ label: node.label }, box));
      else UNK.push(Object.assign({ childId: node.childId, label: node.label || "unknown" }, box));
      node.kids.forEach(k => commit(k, cx + k.relX, yFor));
    }

    const up = personNode("daniel", 0);
    tidy(up);
    const annaY = yOf(0) + ROW;
    const down = annaBranch("anna", 0);
    tidy(down);
    commit(up, 0, n => yOf(n.g));
    commit(down, 0, n => annaY + (-1 - n.g) * ROW);

    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;

    function acc(b) {
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y - 32);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    }
    Object.values(LAYOUT).forEach(acc);
    PH.forEach(acc);
    UNK.forEach(acc);
    minX -= PAD; minY -= PAD; maxX += PAD; maxY += PAD + 24;
    const shiftX = -minX, shiftY = -minY;
    Object.values(LAYOUT).forEach(b => { b.x += shiftX; b.y += shiftY; b.cx += shiftX; b.cy += shiftY; });
    PH.forEach(b => { b.x += shiftX; b.y += shiftY; b.cx += shiftX; b.cy += shiftY; });
    UNK.forEach(b => { b.x += shiftX; b.y += shiftY; b.cx += shiftX; b.cy += shiftY; });
    TREE_BOX = { x: 0, y: 0, w: maxX - minX, h: maxY - minY, unit: GAP, maxG, danCx: shiftX };
  }

  function sideColor(id) {
    if (DAD.has(id)) return DAD_LINE;
    if (MOM.has(id)) return "#12924F";
    return DAD_LINE;
  }
  function elbowPath(x1, y1, x2, y2) {
    const mid = (y1 + y2) / 2;
    return `M${x1} ${y1} V${mid} H${x2} V${y2}`;
  }
  function connectChild(childId, color, dashed) {
    const c = LAYOUT[childId];
    const pars = parentsOf(childId);
    if (!c || (!pars.length && !UNK.some(u => u.childId === childId))) return "";
    const pboxes = pars.map(id => LAYOUT[id]).filter(Boolean)
      .concat(UNK.filter(u => u.childId === childId));
    if (!pboxes.length) return "";
    const childTop = c.y;
    const parentBot = Math.max(...pboxes.map(b => b.y + b.h));
    const yBar = parentBot + (childTop - parentBot) * 0.45;
    const dash = dashed ? ` stroke-dasharray="6 5"` : "";
    let d = "";
    if (pboxes.length === 1) {
      d += `<path d="${elbowPath(pboxes[0].cx, pboxes[0].y + pboxes[0].h, c.cx, childTop)}" stroke="${color}" stroke-width="2.4"${dash}/>`;
    } else {
      pboxes.forEach(b => {
        d += `<path d="M${b.cx} ${b.y + b.h} V${yBar}" stroke="${color}" stroke-width="2.4"${dash}/>`;
      });
      const xs = pboxes.map(b => b.cx);
      d += `<path d="M${Math.min(...xs)} ${yBar} H${Math.max(...xs)}" stroke="${color}" stroke-width="2.4"${dash}/>`;
      d += `<path d="M${c.cx} ${yBar} V${childTop}" stroke="${color}" stroke-width="2.4"${dash}/>`;
    }
    return d;
  }

  function drawConnectors() {
    let svg = "";
    Object.keys(LAYOUT).forEach(id => {
      if (id === "daniel" || id === "anna") return;
      const p = P[id];
      const dashed = !!(p && p.parentsUnconfirmed) || !!(p && (p.possible && !p.confirmed));
      /* A confirmed child of possible parents: dash only if parentsUnconfirmed.
         Magnus's parents: Ola confirmed, Hanna possible — solid blue for Ola's generation? Use dashed if any parent is possible and not confirmed... Magnus himself is confirmed; the links to ola (confirmed) can be solid, to hanna (possible) dashed? Keep it simple: dashed when the PARENT is possible. */
    });
    /* Draw from each child to its parents. */
    const seen = new Set();
    Object.keys(LAYOUT).forEach(id => {
      parentsOf(id).forEach(pid => {
        const key = id + ":" + pid;
        if (seen.has(key)) return;
        seen.add(key);
      });
    });
    Object.keys(LAYOUT).forEach(id => {
      if (!parentsOf(id).length) return;
      if (id === "daniel" || id === "anna" || ANNA.has(id)) return;
      const pars = parentsOf(id);
      /* Use the child's side color; dash if all listed parents are possible, or parentsUnconfirmed. */
      const p = P[id];
      const dashed = !!(p && p.parentsUnconfirmed) || pars.every(pid => P[pid] && P[pid].possible && !P[pid].confirmed);
      svg += connectChild(id, sideColor(id), dashed);
    });
    /* Daniel: blue from Dennis, green from Dianna. */
    const dan = LAYOUT.daniel, den = LAYOUT.dennis, dia = LAYOUT.dianna;
    if (dan && den && dia) {
      const yBar = Math.max(den.y + den.h, dia.y + dia.h) + (dan.y - Math.max(den.y + den.h, dia.y + dia.h)) * 0.45;
      svg += `<path d="M${den.cx} ${den.y + den.h} V${yBar}" stroke="${DAD_LINE}" stroke-width="2.6"/>`;
      svg += `<path d="M${dia.cx} ${dia.y + dia.h} V${yBar}" stroke="#12924F" stroke-width="2.6"/>`;
      svg += `<path d="M${den.cx} ${yBar} H${dan.cx}" stroke="${DAD_LINE}" stroke-width="2.6"/>`;
      svg += `<path d="M${dia.cx} ${yBar} H${dan.cx}" stroke="#12924F" stroke-width="2.6"/>`;
      svg += `<path d="M${dan.cx} ${yBar} V${dan.y}" stroke="#C58A0C" stroke-width="2.6"/>`;
    }
    /* Daniel to Anna (married), then Anna's family downward. */
    const anna = LAYOUT.anna;
    if (dan && anna) {
      const yM = dan.y + dan.h + 18;
      svg += `<path d="M${dan.cx} ${dan.y + dan.h} V${yM} H${anna.cx} V${anna.y}" stroke="#E11D70" stroke-width="2.4"/>`;
    }
    function boxBy(id) {
      return LAYOUT[id] || PH.find(x => x.id === id) || UNK.find(x => x.id === id);
    }
    function downConnect(childId, parentIds, dashed) {
      const c = boxBy(childId);
      const pboxes = parentIds.map(boxBy).filter(Boolean);
      if (!c || pboxes.length < 1) return "";
      const dash = dashed ? ` stroke-dasharray="6 5"` : "";
      const color = "#7F43D0";
      const childBot = c.y + c.h;
      const parentTop = Math.min(...pboxes.map(b => b.y));
      const yBar = childBot + (parentTop - childBot) * 0.45;
      let d = `<path d="M${c.cx} ${childBot} V${yBar}" stroke="${color}" stroke-width="2.2"${dash}/>`;
      if (pboxes.length === 1) {
        d += `<path d="M${c.cx} ${yBar} H${pboxes[0].cx} V${pboxes[0].y}" stroke="${color}" stroke-width="2.2"${dash}/>`;
      } else {
        const xs = pboxes.map(b => b.cx);
        d += `<path d="M${Math.min(...xs)} ${yBar} H${Math.max(...xs)}" stroke="${color}" stroke-width="2.2"${dash}/>`;
        pboxes.forEach(b => {
          d += `<path d="M${b.cx} ${yBar} V${b.y}" stroke="${color}" stroke-width="2.2"${dash}/>`;
        });
      }
      return d;
    }
    svg += downConnect("anna", ["restituto", "cristina"], false);
    svg += downConnect("restituto", ["ph-anna-dad-f", "ph-anna-dad-m"], true);
    svg += downConnect("cristina", ["jesus", "lydia"], false);
    svg += downConnect("jesus", ["francisco", "unk-jesus-mother"], false);
    svg += downConnect("lydia", ["quirico", "paula"], false);
    return svg;
  }

  function hideFlagTip() {
    const tip = $("flagTip");
    if (tip) tip.remove();
  }
  function showFlagTip(btn, country) {
    hideFlagTip();
    const tip = document.createElement("div");
    tip.id = "flagTip";
    tip.className = "flag-pop";
    tip.textContent = country;
    document.body.appendChild(tip);
    const r = btn.getBoundingClientRect();
    tip.style.left = Math.max(8, r.left) + "px";
    tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + "px";
  }

  function boxHTML(b) {
    const p = P[b.id];
    const col = colorOf(b.id);
    const badge = badgeOf(p);
    const bp = birthplaceOf(p);
    const depth = ancestorDepth(b.id);
    const more = depth > 0
      ? `<button type="button" class="morepill" data-more="${esc(b.id)}" aria-label="Show ${depth} older generation${depth > 1 ? "s" : ""}">▲ ${depth} more</button>`
      : "";
    const flag = bp
      ? `<button type="button" class="flag" data-country="${esc(bp.country)}" aria-label="${esc(bp.country)}">${bp.flag}</button>`
      : "";
    const bdg = badge ? `<span class="badge">${esc(badge.label)}</span>` : "";
    const ring = badge ? badge.cls : "";
    const dt = shortDates(p);
    return `<div class="box ${col} ${ring}${b.compact ? " compact" : ""}${bp ? " has-flag" : ""}" id="pl-${b.id}" data-id="${b.id}" data-depth="${b.g}" data-slot="${b.slot}" role="button" tabindex="0" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px">
      ${more}${flag}
      <div class="nm">${esc(p.name)}</div>
      ${dt ? `<div class="dt">${esc(dt)}</div>` : ""}
      ${bdg}
    </div>`;
  }

  function fillTree() {
    const stage = $("stage");
    stage.classList.add("tree");
    buildLayout();
    const lines = drawConnectors();
    const boxes = Object.values(LAYOUT).map(boxHTML).join("");
    const ph = PH.map(b => `<div class="phbox" id="${b.id}" data-depth="${b.g}" data-slot="${b.slot}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"><div class="nm">${esc(b.label)}</div></div>`).join("");
    const unk = UNK.map(b => `<div class="unkbox" id="${b.id}" data-depth="${b.g}" data-slot="${b.slot}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"><div class="nm">unknown</div></div>`).join("");
    const wedY = (LAYOUT.daniel.y + LAYOUT.daniel.h + LAYOUT.anna.y) / 2 - 10;
    const wed = `<div class="wed" style="left:${LAYOUT.daniel.cx}px;top:${wedY}px;transform:translate(-50%,-50%)">♥ married</div>`;
    stage.innerHTML = `
      <div id="treeWorld" data-dancx="${TREE_BOX.danCx}" data-unit="${TREE_BOX.unit}" data-maxg="${TREE_BOX.maxG}" style="width:${TREE_BOX.w}px;height:${TREE_BOX.h}px">
        <svg id="treeSvg" xmlns="${NS}" width="${TREE_BOX.w}" height="${TREE_BOX.h}" viewBox="0 0 ${TREE_BOX.w} ${TREE_BOX.h}" aria-label="Family tree">${lines}</svg>
        ${boxes}${ph}${unk}${wed}
      </div>
      <div class="legend" id="legend">
        <span><i class="ok"></i>Confirmed</span>
        <span><i class="lk"></i>Likely dates</span>
        <span><i class="ps"></i>Possible</span>
        <span>▲ more = older generations, tap to go there</span>
      </div>`;
    stageEl = stage;
    treeWorldEl = $("treeWorld");
    zoomBound = false;
    bindZoom();
    stage.querySelectorAll(".box").forEach(el => {
      el.addEventListener("keydown", ev => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); goPerson(el.dataset.id); }
      });
    });
    stage.querySelectorAll(".flag").forEach(btn => {
      btn.addEventListener("click", ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (dragged()) return;
        if (performance.now() - lastTapAt < 400) return;
        lastTapAt = performance.now();
        showFlagTip(btn, btn.dataset.country);
      });
    });
    stage.querySelectorAll(".morepill").forEach(btn => {
      btn.addEventListener("click", ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (dragged()) return;
        if (performance.now() - lastTapAt < 400) return;
        lastTapAt = performance.now();
        const id = btn.dataset.more;
        zoomToIds([id, ...allAncestors(id)], 36);
      });
    });
    requestAnimationFrame(() => fitFull());
  }

  /* ---------- pan / zoom (CSS transform, rAF, inertia) ---------- */
  let treeWorldEl = null, stageEl = null, camRaf = 0, inertiaRaf = 0;
  let vel = { x: 0, y: 0 }, gesturing = false;
  const pointers = new Map();
  let moved = 0, startCam = null, startMid = null, startDist = null;
  let lastPan = null, lastPanT = 0, tapStart = null;
  let lastTapAt = 0, ignoreScrimUntil = 0;
  const TAP_MOVE = 8, TAP_DEBOUNCE = 280, SCRIM_GRACE = 300;
  function dragged() { return moved > TAP_MOVE; }
  function rememberTap() {
    lastTapAt = performance.now();
    ignoreScrimUntil = lastTapAt + SCRIM_GRACE;
  }
  function rectContains(el, cx, cy, slop) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const s = slop == null ? 0.5 : slop;
    return cx >= r.left - s && cx <= r.right + s && cy >= r.top - s && cy <= r.bottom + s;
  }
  function flagAt(cx, cy) {
    const flags = document.querySelectorAll("#treeWorld .box .flag");
    for (const f of flags) if (rectContains(f, cx, cy, 0.5)) return f;
    return null;
  }
  function morepillAt(cx, cy) {
    if (!treeWorldEl || !treeWorldEl.classList.contains("zoomed")) return null;
    const pills = document.querySelectorAll("#treeWorld .morepill");
    for (const p of pills) if (rectContains(p, cx, cy, 0.5)) return p;
    return null;
  }
  function handleStageTap(start, ev) {
    if (performance.now() - lastTapAt < TAP_DEBOUNCE) return;
    const cx = start && start.clientX, cy = start && start.clientY;
    if (cx == null || cy == null) return;
    const flag = flagAt(cx, cy);
    if (flag) {
      rememberTap();
      if (ev && ev.preventDefault) ev.preventDefault();
      showFlagTip(flag, flag.dataset.country);
      return;
    }
    const pill = morepillAt(cx, cy);
    if (pill && pill.dataset.more) {
      rememberTap();
      if (ev && ev.preventDefault) ev.preventDefault();
      zoomToIds([pill.dataset.more, ...allAncestors(pill.dataset.more)], 36);
      return;
    }
    const hit = document.elementFromPoint(cx, cy);
    const box = (hit && hit.closest && hit.closest(".box")) ||
                (start.target && start.target.closest && start.target.closest(".box"));
    if (box && box.dataset.id) {
      rememberTap();
      if (ev && ev.preventDefault) ev.preventDefault();
      goPerson(box.dataset.id);
    }
  }
  function stageSize() {
    return { w: stageEl.clientWidth, h: Math.max(1, stageEl.clientHeight - LEGEND_H) };
  }
  function zoomRange() {
    const { w, h } = stageSize();
    const fit = Math.min(w / TREE_BOX.w, h / TREE_BOX.h);
    return { min: fit * 0.9, max: 3.4, fit };
  }
  function pillZoomed() {
    if (treeWorldEl) treeWorldEl.classList.toggle("zoomed", cam.s >= 0.35);
  }
  function applyCam() {
    if (!treeWorldEl) return;
    if (camRaf) return;
    camRaf = requestAnimationFrame(() => {
      camRaf = 0;
      treeWorldEl.style.transform = `translate3d(${cam.tx}px, ${cam.ty}px, 0) scale(${cam.s})`;
      pillZoomed();
    });
  }
  function applyCamNow() {
    if (camRaf) { cancelAnimationFrame(camRaf); camRaf = 0; }
    if (treeWorldEl) {
      treeWorldEl.style.transform = `translate3d(${cam.tx}px, ${cam.ty}px, 0) scale(${cam.s})`;
      pillZoomed();
    }
  }
  function setMoving(on) {
    gesturing = on;
    if (treeWorldEl) treeWorldEl.classList.toggle("moving", on);
    if (stageEl) stageEl.classList.toggle("moving", on);
    if (on) hideFlagTip();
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
    clampCam();
    applyCamNow();
  }
  function fitFull() {
    stopInertia();
    setMoving(false);
    cameraOnBox(TREE_BOX.x, TREE_BOX.y, TREE_BOX.x + TREE_BOX.w, TREE_BOX.y + TREE_BOX.h, 0);
  }
  function zoomToIds(ids, pad) {
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    ids.forEach(id => {
      const b = LAYOUT[id];
      if (!b) return;
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    });
    if (minX === 1e9) return;
    stopInertia();
    setMoving(false);
    cameraOnBox(minX, minY, maxX, maxY, pad == null ? 40 : pad);
  }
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
    if (Math.hypot(vel.x, vel.y) > 0.02) inertiaRaf = requestAnimationFrame(coast);
    else setMoving(false);
  }
  function bindZoom() {
    if (zoomBound || !stageEl) return;
    zoomBound = true;
    stageEl.addEventListener("pointerdown", e => {
      if (e.button && e.button !== 0) return;
      if (e.target.closest && e.target.closest(".legend")) return;
      hideFlagTip();
      stopInertia();
      stageEl.setPointerCapture(e.pointerId);
      const p = pt(e);
      pointers.set(e.pointerId, p);
      if (pointers.size === 1) {
        moved = 0;
        tapStart = { x: p.x, y: p.y, clientX: e.clientX, clientY: e.clientY, target: e.target };
        startCam = { ...cam };
        lastPan = p;
        lastPanT = performance.now();
        vel.x = vel.y = 0;
        startMid = p;
        startDist = null;
      } else {
        tapStart = null;
        moved = TAP_MOVE + 1;
        const md = midDist();
        if (md) { startMid = md.mid; startDist = md.dist; startCam = { ...cam }; setMoving(true); }
      }
    });
    stageEl.addEventListener("pointermove", e => {
      if (!pointers.has(e.pointerId)) return;
      const p = pt(e);
      pointers.set(e.pointerId, p);
      if (pointers.size === 2) {
        tapStart = null;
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
        return;
      }
      if (pointers.size === 1 && startMid && startCam) {
        if (tapStart) moved = Math.hypot(p.x - tapStart.x, p.y - tapStart.y);
        if (moved <= TAP_MOVE) return;
        if (!gesturing) setMoving(true);
        const now = performance.now();
        cam.tx = startCam.tx + (p.x - startMid.x);
        cam.ty = startCam.ty + (p.y - startMid.y);
        const dt = now - lastPanT;
        if (dt > 0 && lastPan) {
          vel.x = (p.x - lastPan.x) / dt;
          vel.y = (p.y - lastPan.y) / dt;
        }
        lastPan = p;
        lastPanT = now;
        applyCam();
      }
    });
    const up = e => {
      pointers.delete(e.pointerId);
      const cancelled = e.type === "pointercancel";
      if (pointers.size === 1) {
        const remaining = [...pointers.values()][0];
        startCam = { ...cam };
        startMid = remaining;
        startDist = null;
        lastPan = remaining;
        lastPanT = performance.now();
        vel.x = vel.y = 0;
        tapStart = null;
        moved = TAP_MOVE + 1;
        return;
      }
      startDist = null;
      if (pointers.size === 0) {
        const start = tapStart;
        tapStart = null;
        if (!cancelled && moved > TAP_MOVE && Math.hypot(vel.x, vel.y) > 0.15) {
          lastPanT = performance.now();
          inertiaRaf = requestAnimationFrame(coast);
        } else {
          setMoving(false);
          if (!cancelled && moved <= TAP_MOVE && start) handleStageTap(start, e);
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

  function searchHay(p) {
    return [p.name, p.short, p.role, p.maidenNote, ...(p.aliases || [])].filter(Boolean).join(" ").toLowerCase();
  }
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

  function shell() {
    const back = view.type !== "home";
    const treeMode = mode === "tree" && (view.type === "home" || view.type === "person");
    app.innerHTML = `
      <header class="hdr">
        <h1>Where You Come From</h1>
        <button class="iconbtn" id="refreshBtn" aria-label="Refresh the app">
          <svg viewBox="0 0 24 24" width="20" height="20"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <button class="iconbtn" id="homeBtn" aria-label="Home">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 11.5L12 4l8 7.5V20h-5.5v-5.5h-5V20H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
        </button>
      </header>
      ${treeMode ? `<div class="toolbar">
        <button type="button" class="sidebtn dad" id="sideDad">◀ DAD'S SIDE</button>
        <button type="button" class="sidebtn mom" id="sideMom">MOM'S SIDE ▶</button>
      </div>` : ""}
      <div class="subbar">
        ${back ? `<button class="navbtn" id="backBtn" aria-label="Back" style="min-height:40px">Back</button>` : ""}
        <div class="toggle" role="tablist" aria-label="View">
          <button id="tabTree" class="${mode === "tree" ? "on" : ""}" aria-pressed="${mode === "tree"}">Tree</button>
          <button id="tabList" class="${mode === "list" ? "on" : ""}" aria-pressed="${mode === "list"}">List</button>
        </div>
        <div class="searchBox">
          <input id="q" type="search" placeholder="Search" value="${esc(searchQ)}" aria-label="Search names">
        </div>
        ${treeMode ? `<button type="button" class="fitbtn" id="fitFull" aria-label="Fit the whole tree">Fit</button>` : ""}
      </div>
      <div class="stage ${treeMode && view.type !== "story" ? "tree" : ""}" id="stage"></div>
    `;
    if ($("backBtn")) $("backBtn").onclick = () => {
      if (document.body.classList.contains("panel-open")) { closePanel(); return; }
      history.length > 1 ? history.back() : goHome();
    };
    $("refreshBtn").onclick = () => refreshApp();
    $("homeBtn").onclick = () => { mode = "tree"; hidePanel(); go("#tree"); };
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
    if ($("fitFull")) $("fitFull").onclick = ev => { ev.preventDefault(); ev.stopPropagation(); fitFull(); };
    if ($("sideDad")) $("sideDad").onclick = ev => { ev.preventDefault(); ev.stopPropagation(); zoomToIds([...DAD], 36); };
    if ($("sideMom")) $("sideMom").onclick = ev => { ev.preventDefault(); ev.stopPropagation(); zoomToIds([...MOM], 36); };
  }

  function personRow(id) {
    const p = P[id]; if (!p) return "";
    const media = (!p.living && p.photo)
      ? `<img class="thumb" src="${p.photo}" alt="">`
      : `<span class="ph" aria-hidden="true">${esc(initials(p.name))}</span>`;
    const badge = badgeOf(p);
    const badgeHtml = badge ? `<span class="badge">${esc(badge.label)}</span>` : "";
    const note = p.living ? "Living. Named only." : (p.maidenNote || p.role || "");
    return `<button class="row" data-open="${id}">${media}<span class="who">${esc(p.name)}<small>${esc(note)}</small>${badgeHtml}</span></button>`;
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
      <p class="foot">Living relatives appear by name only. Photos, dates, stories and obituaries are for relatives who have passed. Research compiled from public records and family memory. On iPhone: Share → Add to Home Screen. On Android: Chrome menu → Add to Home screen.<br>App version <span id="appVer">${APP_VERSION}</span></p>
    </div>`;
    stage.querySelectorAll("[data-open]").forEach(b => b.onclick = () => goPerson(b.dataset.open));
    stage.querySelectorAll("[data-story]").forEach(b => b.onclick = () => go("#story/" + b.dataset.story));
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

  function familyStoryBlock(p) {
    const fam = p.familyStories || [];
    if (!fam.length) return "";
    return `<div class="clbl" id="pFamilyStories">Family stories</div>` +
      fam.map(s => `<div class="story">${s.title ? `<p><b>${esc(s.title)}</b></p>` : ""}${esc(s.body)}</div>`).join("");
  }
    function chips(label, ids, unconfirmed) {
    if (!ids || !ids.length) return "";
    const bits = ids.map(id => {
      const p = P[id]; if (!p) return "";
      return `<button class="chip" data-open="${id}"><b>${esc(p.name)}</b></button>`;
    }).join("");
    if (!bits) return "";
    return `<div class="clbl">${esc(label)}${unconfirmed ? " · unconfirmed" : ""}</div><div class="chips">${bits}</div>`;
  }
  function sibBlock(title, idAttr, people) {
    if (!people.length) return "";
    const rows = people.map(o => {
      const dates = (!o.living && o.years) ? shortDates(o) : "";
      return `<button class="sib" data-open="${o.id}"><span><b>${esc(o.name)}</b>${dates ? `<br><small>${esc(dates)}</small>` : ""}</span></button>`;
    }).join("");
    return `<details class="acc" id="${idAttr}">
      <summary>${esc(title)} <span class="count">${people.length}</span></summary>
      ${rows}
    </details>`;
  }

  function ensurePanel() {
    if (!$("scrim")) {
      const scrim = document.createElement("div");
      scrim.id = "scrim";
      document.body.appendChild(scrim);
      const maybeCloseScrim = ev => {
        if (ev) { ev.stopPropagation(); }
        if (performance.now() < ignoreScrimUntil) {
          if (ev && ev.preventDefault) ev.preventDefault();
          return;
        }
        closePanel();
      };
      scrim.addEventListener("click", maybeCloseScrim);
      scrim.addEventListener("pointerup", ev => {
        if (performance.now() < ignoreScrimUntil) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      });
    }
    if (!$("panel")) {
      const panel = document.createElement("div");
      panel.id = "panel";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "Person");
      document.body.appendChild(panel);
    }
  }
  function hidePanel() {
    document.body.classList.remove("panel-open");
    const panel = $("panel");
    if (panel) panel.innerHTML = "";
  }
  function closePanel() {
    hidePanel();
    if ((location.hash || "").indexOf("#person/") === 0) goHome();
  }

  function openPanel(id) {
    ensurePanel();
    const p = P[id];
    const panel = $("panel");
    if (!p) {
      panel.innerHTML = `<div class="grab"></div><div class="pbody"><p class="empty">No one by that name is on this tree.</p></div>`;
      document.body.classList.add("panel-open");
      return;
    }
    const col = colorOf(id);
    const badge = badgeOf(p);
    const bp = birthplaceOf(p);
    const { brothers, sisters } = sibsOf(id);
    const reported = p.familyReported ? `<p class="credit" id="familyReported">Family-reported (from Daniel)</p>` : "";
    const birth = p.living ? "" : (p.birthplaceLabel
      ? `<p class="pbirth" id="pBirth">Birthplace: ${esc(p.birthplaceLabel)}</p>`
      : (bp ? `<p class="pbirth" id="pBirth">${esc(bp.flag)} ${esc(bp.text)}</p>` : ""));
    const notes = (!p.living && p.notes) ? `<p class="notes">${esc(p.notes)}</p>` : "";
    let body;
    if (p.living) {
      body = `
        ${p.maidenNote ? `<p>${esc(p.maidenNote)}</p>` : ""}
        ${reported}
        <p class="livingNote">Living. Named only.</p>
        ${sibBlock("Brothers", "brothers", brothers)}
        ${sibBlock("Sisters", "sisters", sisters)}
        ${chips("Parents", p.parents)}
        ${chips("Spouse", p.spouse)}
        ${chips("Children", p.children)}`;
    } else {
      const photo = p.photo ? `<img class="portrait" src="${p.photo}" alt="${esc(p.photoAlt || p.name)}">
        ${p.photoCredit ? `<p class="credit">${esc(p.photoCredit)}</p>` : ""}` : "";
      const extra = p.extraPhoto ? `<img class="portrait" src="${p.extraPhoto}" alt="${esc(p.extraPhotoAlt || "")}">` : "";
      const obit = p.obituary ? `<p class="obit"><a class="obit" href="${esc(p.obituary.href)}" target="_blank" rel="noopener">${esc(p.obituary.label || "Obituary")}</a></p>` : "";
      const grave = (!p.obituary && p.grave) ? `<p class="grave"><a class="obit" href="${esc(p.grave.href)}" target="_blank" rel="noopener">${esc(p.grave.label || "Find a Grave")}</a></p>` : "";
      const service = p.service ? `<p class="service"><span class="svcstar" aria-hidden="true">★</span> ${esc(p.service)}</p>` : "";
      const src = (p.sources && p.sources.length) ? `<div class="clbl">Sources</div><ul class="src">${p.sources.map(s => `<li><a href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("")}</ul>` : "";
      body = `
        ${photo}
        ${reported}
        ${notes}
        ${p.yearsNote ? `<p class="credit">${esc(p.yearsNote)}</p>` : ""}
        ${p.place ? `<p>${esc(p.place)}</p>` : ""}
        ${service}
        ${p.story ? `<div class="clbl" id="pStory">Story</div><div class="story">${esc(p.story)}</div>` : ""}
        ${familyStoryBlock(p)}
        ${p.origin ? `<p class="origin">${esc(p.origin)}</p>` : ""}
        ${obit}${grave}
        ${sibBlock("Brothers", "brothers", brothers)}
        ${sibBlock("Sisters", "sisters", sisters)}
        ${chips("Parents", p.parents, p.parentsUnconfirmed)}
        ${chips("Spouse", p.spouse)}
        ${chips("Children", p.children)}
        ${extra}
        ${src}`;
    }
    const badgeHtml = badge ? `<span class="badge">${esc(badge.label)}</span>` : "";
    panel.innerHTML = `
      <div id="personCard" data-id="${id}">
        <div class="grab"></div>
        <div class="phead ${col}">
          <button type="button" class="x" id="panelClose" aria-label="Close">×</button>
          <p class="prole">${esc(p.role || "")}</p>
          <h2>${esc(p.name)}</h2>
          ${p.living ? "" : (p.years ? `<p class="pdates">${esc(p.years)} ${badgeHtml}</p>` : (badgeHtml ? `<p class="pdates">${badgeHtml}</p>` : ""))}
          ${p.maidenNote && !p.living ? `<p class="pdates">${esc(p.maidenNote)}</p>` : ""}
          ${birth}
        </div>
        <div class="pbody">${body}</div>
      </div>`;
    $("panelClose").onclick = () => closePanel();
    panel.querySelectorAll("[data-open]").forEach(b => b.onclick = () => goPerson(b.dataset.open));
    document.body.classList.add("panel-open");
    panel.scrollTop = 0;
    const bodyEl = panel.querySelector(".pbody");
    if (bodyEl) bodyEl.scrollTop = 0;
  }

  function fillStory(id) {
    const s = F.stories.find(x => x.id === id);
    const stage = $("stage");
    stage.classList.remove("tree");
    hidePanel();
    if (!s) { stage.innerHTML = `<div class="storyCard"><p class="empty">Story not found.</p></div>`; return; }
    const photo = s.photo ? `<img class="portrait" src="${s.photo}" alt="${esc(s.photoAlt || "")}">` : "";
    const src = (s.sources && s.sources.length) ? `<div class="clbl">Sources</div><ul class="src">${s.sources.map(x => `<li><a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.label)}</a></li>`).join("")}</ul>` : "";
    stage.innerHTML = `<div class="storyCard" id="storyCard" data-id="${id}">
      <h2 class="pname">${esc(s.title)}</h2>
      ${photo}
      <div class="story">${esc(s.body)}</div>
      ${chips("People in this story", s.people)}
      ${src}
    </div>`;
    stage.querySelectorAll("[data-open]").forEach(b => b.onclick = () => goPerson(b.dataset.open));
  }

  function fillHome() {
    if (mode === "list") fillList();
    else fillTree();
  }

  function render() {
    const r = parseHash();
    if (r.mode) mode = r.mode;
    if (r.type === "search") { view = r; searchQ = r.q || searchQ; }
    else { view = r; if (r.type === "home") searchQ = ""; }

    if (r.type === "person") {
      const keep = $("stage");
      if (!keep) { view = { type: "home" }; shell(); fillHome(); view = r; }
      else if (mode === "tree" && !$("treeWorld")) { shell(); fillTree(); }
      else if (mode === "list" && !$("listView") && !$("treeWorld")) { shell(); fillList(); }
      openPanel(r.id);
      return;
    }

    if ($("treeWorld") && r.type === "home" && mode === "tree" && document.body.classList.contains("panel-open")) {
      hidePanel();
      view = r;
      return;
    }

    hidePanel();
    shell();
    if (view.type === "story") fillStory(view.id);
    else if (view.type === "search") { if ($("q")) $("q").value = searchQ; renderSearchLive(); }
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
    el.classList.add("show");
    el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.classList.remove("show"); el.hidden = true; }, 2600);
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
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => {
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

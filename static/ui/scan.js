/* Scan screen: upload with progress, live analysis over SSE, a saved result opens from scan#<result id>,
   zoom and pan, the image tools, the ruler, and the marks the operator puts on the image.
   The scan takes the whole screen but a thin bar on top, the panel on the right folds (button, "]") and so does
   the navigation ("[", shell.js); the finding crops are in the finding cards; the image tools work on the scan's
   own grey levels:
     - a 16-bit scan comes with view16.bin: brightness, contrast and the readout use its 65,536 levels; an 8-bit
       scan uses the 256 levels of view.jpg (the badge in the Levels box says which);
     - Levels (B): brightness and contrast as a window of grey levels, with the histogram; Auto (A): the window of
       what is on screen (1-99 % of its levels); Invert (I); Sharpen (S, unsharp mask); Reset (R);
     - the readout under the scan: position and grey level under the pointer, the length of the ruler.
   Modes of the pointer (toolbar, keys): Select (V) moves and selects, Ruler (L) measures between two points (in mm
   when the service knows the pixel size, health.scale; else in pixels), Mark (M) drags a box around an area the
   analysis missed, Note (N) pins a text on the image. Marks and notes, the verdicts and the decision are kept by
   review.js, loaded after this script (window.ScanPage.review below).
   Kit components; overlay colours come from the theme tokens and follow the theme switch; shortcuts are ignored
   while a form field has the focus; every URL is relative to the page.
   A scan from the scanner software starts with a "source" event (scan ID, TIFF name, time received, manifest);
   the screen shows them in the "From the scanner" card. While the screen is shown it asks for the queue of scans
   from the scanner every 3 s (GET api/queue): a scan whose analysis starts opens here by itself when the
   screen is free (no scan open, or the open one has its decision; nobody uploading, measuring or writing). Else it
   waits: a toast offers it, the decision bar names it ("From the scanner"), and it opens by itself as soon as
   the operator decides on the open scan. A scan that still waits for the operator's decision is never replaced.
   No container found (12.14): the panel offers "Select a region…" (the operator clicks two corners on the scan, the
   box following the pointer between the clicks, or drags a box; then
   "Analyse this region") and "Analyse the whole frame"; either analyses the scan's own picture again in its own
   result (POST api/results/<id>/analyse): the scan keeps its ID, 16-bit view, scanner data, notes and marks, and
   waits for one decision. If that analysis fails, the scan stays as it was. The region is drawn as "Region selected
   by the operator". "Analyse the whole frame if no container is found" and the container threshold are settings of
   the service (Options, "For every scan"): a supervisor changes them, they apply to the scanner's scans too.
   Events of an analysis shown here: source, image, stage, container, progress (done, total), cargo, merged,
   done, error. A script loaded after this one can add to the screen through window.ScanPage (see X and REV below);
   the screen starts when every script of the page has run. Needs shell.js (window.Ui). */
(function () {
"use strict";
const $ = s => document.querySelector(s);
const esc = Ui.esc, TYPE = Ui.TYPE;
const rel = u => String(u || "").replace(/^\/+/, "");      // the server sends /results/...; pages use relative URLs
const img = $("#scan"), ov = $("#ov");
const EMPTY_HTML = $("#empty").innerHTML;
const S = {seq: 0, rid: null, file: "", events: [], container: null, contScore: null, best: null, thr: null,
  findings: [], result: null, cargo: null, risk: null, running: false, done: 0, total: 0, urls: null, seconds: null,
  stage: "", es: null, instant: false, sel: null, hover: null, img: false, noContainer: null, error: null, errorTitle: "", again: false, loadError: "",
  missing: false, size: null, input: null,
  pending: false, view: null, av: null, cw: 0, ch: 0, dpr: 1, animSeq: 0, up: null, source: null,
  rawUrl: null, base: null, proc: null, gray: null, hist: null, mode: "pan", ruler: null, draft: null, scale: null,
  opRegion: null, pick: null, busyAgain: false, againRun: null};
const MIN_REGION = 120;   // px each way, as the service checks
const EVENTS = ["source", "image", "stage", "container", "progress", "cargo", "merged", "done", "error"];   // SSE names

// ---------- what a script loaded after this one adds (ScanPage.add); by default nothing ----------
const X = {
  reset() {},                 // a scan is opened or started: forget what was kept for the previous one
  event(ev) {},               // an event of the analysis, after this script has handled it
  result(j) {},               // result.json has been read
  draw(c, lw) {},             // on the canvas: above the container outline, under the findings; lw = one screen pixel
  frame() {},                 // a redraw asked for by an event is done
  caption() { return ""; },   // text at the end of the line next to the scan name
  cargo() { return ""; },     // HTML under the fields of the Cargo card
  render() {},                // the panel has been rendered
  form(fd, extra) {}          // the upload form, before it is sent
};
// ---------- the review (review.js, ScanPage.review): verdicts, marks, notes, decision ----------
const REV = {
  reset() {},                         // a scan is opened or started
  ready() {},                         // the analysis is finished and result.json is read: S.result, S.rid
  verdict(id) { return null; },       // "threat" | "false_alarm" | null: how a finding box is drawn
  draw(c, lw) {},                     // the marks and notes, above the findings
  card(f) { return ""; },             // HTML at the end of a finding card: verdict buttons, who, note
  cards(el) {},                       // the finding cards are in the page: el = #findings
  place(kind, geom, text) {},         // the operator made a mark ("threat", {box}) or a note ("note", {point})
  hit(p) { return null; },            // a mark or note under the point (image pixels): its id
  pick(id) {},                        // the operator clicked a mark or a note on the image
  key(e) { return false; },           // a key the screen does not use; true = handled
  rendered() {},                      // the panel has been rendered
  waiting() {},                       // the scans that wait may have changed: the queue, or the list named in the panel
  done() { return true; },            // the open scan needs nothing more from the operator: decided, or nothing to decide
  decided() { return false; }         // the open scan has its decision
};

// ---------- colours of the theme (kit tokens); read again when the theme changes ----------
let C = {};
function readColors() {
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  C = {red: v("--he-color-state-red"), amber: v("--he-color-state-amber"), blue: v("--he-color-state-blue"),
       green: v("--he-color-state-green"), gray: v("--he-color-state-gray"), accent: v("--he-color-accent"),
       bg: v("--he-color-bg"), white: v("--he-color-on-state"), text: v("--he-color-text"), muted: v("--he-color-text-muted"),
       surface: v("--he-color-surface"), border: v("--he-color-border")};
}
function sevColor(s) { return s === "high" || s === "critical" ? C.red : s === "low" ? C.blue : C.amber; }
function alpha(hex, a) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex || "");
  return m ? "rgba(" + parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16) + "," + a + ")" : hex;
}
readColors();

// ---------- state ----------
function resetState(file, rid) {
  if (S.es) { S.es.close(); S.es = null; }
  Object.assign(S, {seq: S.seq + 1, rid: rid || null, file: file || "", events: [], container: null, contScore: null,
    best: null, thr: null, findings: [], result: null, cargo: null, risk: null, running: true, done: 0, total: 0,
    urls: null, seconds: null, stage: "", sel: null, hover: null, img: false, noContainer: null, error: null, errorTitle: "", again: false, loadError: "",
    missing: false, size: null, input: null,
    up: null, source: null, rawUrl: null, base: null, proc: null, gray: null, hist: null, ruler: null, draft: null,
    opRegion: null, pick: null, busyAgain: false, againRun: null});
  if (S.mode === "region") setMode("pan");
  Object.assign(L, {lo: 0, hi: 255, max: 255, invert: false, sharp: 0});   // every scan opens with its plain grey levels
  X.reset(); REV.reset(); closeMarkPop();
  img.removeAttribute("src"); ov.hidden = true; $("#zoombar").hidden = true; $("#layers").hidden = true; $("#readout").hidden = true;
  S.view = null; S.av = null;
  $("#empty").hidden = false; $("#empty").textContent = "Loading…";
  levelsUI(); render();
}

function handle(ev) {
  S.events.push(ev);
  switch (ev.type) {
    case "source": S.source = ev; break;
    case "image": S.size = ev.size; S.input = ev.input; S.rawUrl = ev.raw_url || null; loadImage(ev.url); break;
    case "stage": S.stage = ev.text; break;
    case "container": S.container = ev.det ? ev.box : null; S.opRegion = ev.operator ? ev.box : null;
      S.contScore = ev.det ? ev.det.score : null; S.best = ev.best_score ?? null; S.thr = ev.threshold ?? null; break;
    case "progress": S.done = ev.done; S.total = ev.total; break;
    case "cargo": S.cargo = ev.cargo || {}; break;
    case "merged": S.findings = (ev.findings || []).slice(); S.risk = ev.overall_risk; break;
    case "done": S.running = false; S.risk = ev.risk; S.urls = ev.urls; S.seconds = ev.seconds; S.stage = "";
      if (ev.risk === "no_container") S.noContainer = ev.summary;
      fetchResult(); break;
    case "error": S.running = false; S.error = ev.message; S.again = !!ev.again; S.risk = "error"; S.stage = "";
      if (!S.events.some(x => x.type === "image")) $("#empty").textContent = "No picture for this scan.";
      if (S.againRun && S.againRun === S.rid) {   // the analysis of the region or frame failed: the scan is as it was
        const rid = S.rid; S.againRun = null;
        Ui.toast("The scan was not analysed: " + ev.message + " It is shown as it was; try again.", "error");
        setTimeout(() => { if (S.rid === rid) openResult(rid); }, 0);
      }
      break;
  }
  X.event(ev);
  if (!S.instant) schedule();
}

function schedule() {
  if (S.pending) return;
  S.pending = true;
  requestAnimationFrame(() => { S.pending = false; render(); draw(); X.frame(); });
}

// The result file of a finished analysis; the review needs it. A read that fails is tried once more, then the
// panel says so (S.loadError, with "Try again"): without the result the scan cannot be reviewed.
async function fetchResult(again) {
  const seq = S.seq, u = S.urls && S.urls["result.json"];
  if (!u) return;
  let j = null;
  try { const r = await fetch(rel(u), {cache: "no-cache"}); if (r.ok) j = await r.json(); } catch (e) { j = null; }
  if (seq !== S.seq) return;
  if (!j) {
    if (!again) { setTimeout(() => { if (seq === S.seq) fetchResult(true); }, 1500); return; }
    S.loadError = "The result of this scan could not be read, so it cannot be reviewed yet."; render();
    return;
  }
  S.result = j;
  if (Array.isArray(j.findings) && j.findings.length) S.findings = j.findings.slice();
  if (j.overview && j.overview.cargo && Object.keys(j.overview.cargo).length) S.cargo = j.overview.cargo;
  X.result(j);
  render(); draw();
  REV.ready();
}

// ---------- the scan's grey levels: 16-bit (view16.bin) or 8-bit (view.jpg) ----------
function loadImage(url) {
  const seq = S.seq;
  img.onload = () => {
    if (seq !== S.seq) return;
    S.img = true; ov.hidden = false; $("#empty").hidden = true; $("#zoombar").hidden = false; $("#layers").hidden = false;
    layout();
    if (!S.base) base8();
    if (S.rawUrl) loadRaw(S.rawUrl, seq);
    process(); render(); draw(); zoomUI();
  };
  img.onerror = () => { if (seq === S.seq && !S.img) $("#empty").textContent = "The picture of this scan could not be loaded."; };
  img.src = rel(url);
}
function base8() {   // the 256 levels of view.jpg (grey JPEG: one channel is enough)
  const w = img.naturalWidth, h = img.naturalHeight;
  try {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const c = cv.getContext("2d", {willReadFrequently: true}); c.drawImage(img, 0, 0);
    const a = c.getImageData(0, 0, w, h).data, data = new Uint8Array(w * h);
    for (let i = 0, j = 0; j < data.length; i += 4, j++) data[j] = a[i];
    setBase({w, h, data, max: 255, bits: 8});
  } catch (e) { S.base = null; }   // a picture the page may not read: it is shown as it is, without the tools
}
async function loadRaw(url, seq) {   // gzip(b"HE16", w, h, row differences as uint16 LE)
  try {
    const r = await fetch(rel(url)); if (!r.ok || seq !== S.seq) return;
    let buf = await r.arrayBuffer(); const head = new Uint8Array(buf, 0, 2);
    if (head[0] === 0x1f && head[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    if (seq !== S.seq) return;
    const dv = new DataView(buf);
    if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== "HE16") return;
    const w = dv.getUint32(4, true), h = dv.getUint32(8, true);
    if (w !== img.naturalWidth || h !== img.naturalHeight || buf.byteLength < 12 + 2 * w * h) return;
    const d = new Uint16Array(buf.slice(12, 12 + 2 * w * h));   // little-endian on every machine this runs on
    for (let y = 0; y < h; y++) { let acc = 0; const o = y * w; for (let x = 0; x < w; x++) { acc = (acc + d[o + x]) & 0xffff; d[o + x] = acc; } }
    const keep = S.base && S.base.bits === 8 ? {lo: L.lo / 255, hi: L.hi / 255} : null;
    setBase({w, h, data: d, max: 65535, bits: 16});
    if (keep && !levelsDefault8(keep)) { L.lo = keep.lo * 65535; L.hi = keep.hi * 65535; }   // a change made before it arrived stays
    process(); buildCrops(); draw(); levelsUI(); renderMeta();
  } catch (e) { /* no DecompressionStream or a damaged file: the 8-bit levels stay */ }
}
function levelsDefault8(k) { return k.lo === 0 && k.hi === 1; }
function setBase(b) {
  S.base = b; S.gray = null;
  const bins = 128, hist = new Uint32Array(bins), k = bins / (b.max + 1), d = b.data, step = d.length > 4e6 ? 3 : 1;
  for (let i = 0; i < d.length; i += step) hist[(d[i] * k) | 0]++;
  S.hist = hist;
  if (L.max !== b.max) { L.lo = 0; L.hi = b.max; L.max = b.max; }
}

// ---------- the tools: window of grey levels, invert, sharpen ----------
const L = {lo: 0, hi: 255, max: 255, invert: false, sharp: 0, sharpLast: 50};
function isPlain() { return S.base && S.base.bits === 8 && L.lo === 0 && L.hi === 255 && !L.invert && !L.sharp; }
let procQueued = false;
function requestProcess() {
  if (procQueued) return; procQueued = true;
  requestAnimationFrame(() => { procQueued = false; process(); buildCrops(); draw(); levelsUI(); });
}
function process() {
  const B = S.base;
  if (!B || isPlain()) { S.proc = null; return; }
  const {w, h, data, max} = B, n = w * h, lut = new Uint8Array(max + 1), span = Math.max(1e-6, L.hi - L.lo);
  for (let v = 0; v <= max; v++) { let t = (v - L.lo) / span; t = t < 0 ? 0 : t > 1 ? 1 : t; const g = Math.round(t * 255); lut[v] = L.invert ? 255 - g : g; }
  let g = S.gray && S.gray.length === n ? S.gray : (S.gray = new Uint8ClampedArray(n));
  for (let i = 0; i < n; i++) g[i] = lut[data[i]];
  if (L.sharp > 0) g = sharpen(g, w, h, L.sharp / 100 * 2);
  const cv = S.proc && S.proc.width === w && S.proc.height === h ? S.proc : document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d"), id = c.createImageData(w, h), u = new Uint32Array(id.data.buffer);
  for (let i = 0; i < n; i++) { const v = g[i]; u[i] = 0xff000000 | (v << 16) | (v << 8) | v; }
  c.putImageData(id, 0, 0); S.proc = cv;
}
function sharpen(g, w, h, amount) {   // unsharp mask, 3×3 box blur
  const out = new Uint8ClampedArray(g.length);
  for (let y = 0; y < h; y++) {
    const o = y * w, up = y > 0 ? o - w : o, dn = y < h - 1 ? o + w : o;
    for (let x = 0; x < w; x++) {
      const l = x > 0 ? x - 1 : x, r = x < w - 1 ? x + 1 : x;
      const blur = (g[up + l] + g[up + x] + g[up + r] + g[o + l] + g[o + x] + g[o + r] + g[dn + l] + g[dn + x] + g[dn + r]) / 9;
      out[o + x] = g[o + x] + amount * (g[o + x] - blur);
    }
  }
  return out;
}
function source() { return S.proc || img; }   // what is drawn: the processed levels or view.jpg as it is
// brightness −100…100 and contrast 0…100 <-> the window [lo, hi] of grey levels
function fromSliders(b, k) { const max = L.max, w = max * Math.pow(2, -k / 12.5), c = max * (0.5 - b / 200); L.lo = c - w / 2; L.hi = c + w / 2; }
function toSliders() {
  const max = L.max, w = Math.max(1e-6, L.hi - L.lo), c = (L.lo + L.hi) / 2;
  return {b: Math.round(Math.min(100, Math.max(-100, (0.5 - c / max) * 200))), k: Math.round(Math.min(100, Math.max(0, -12.5 * Math.log2(w / max))))};
}
function autoLevels() {   // 1 % and 99 % of the grey levels of what is on screen
  const B = S.base; if (!B) return;
  const v = curView(), x0 = Math.max(0, Math.floor(v.x)), y0 = Math.max(0, Math.floor(v.y));
  const x1 = Math.min(B.w, Math.ceil(v.x + v.w)), y1 = Math.min(B.h, Math.ceil(v.y + v.h));
  if (x1 - x0 < 2 || y1 - y0 < 2) return;
  const bins = 4096, hist = new Uint32Array(bins), k = bins / (B.max + 1), step = Math.max(1, Math.floor(Math.sqrt((x1 - x0) * (y1 - y0) / 1e6)));
  let n = 0;
  for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) { hist[(B.data[y * B.w + x] * k) | 0]++; n++; }
  let acc = 0, lo = 0, hi = bins - 1;
  for (let q = 0; q < bins; q++) { acc += hist[q]; if (acc >= 0.01 * n) { lo = q; break; } }
  acc = 0; for (let q = bins - 1; q >= 0; q--) { acc += hist[q]; if (acc >= 0.01 * n) { hi = q; break; } }
  L.lo = lo / k; L.hi = Math.max(L.lo + 1 / k, (hi + 1) / k);
  requestProcess();
}
function resetLevels() { L.lo = 0; L.hi = L.max; L.invert = false; L.sharp = 0; requestProcess(); }
function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
function levelsUI() {
  const has = !!S.base, s = toSliders();
  $("#lv_src").textContent = !has ? "no image" : S.base.bits === 16 ? "16-bit · 65,536 levels" : "8-bit · 256 levels";
  $("#lv_bright").value = s.b; $("#lv_bright_v").textContent = s.b;
  $("#lv_contrast").value = s.k; $("#lv_contrast_v").textContent = s.k;
  $("#lv_sharp").value = L.sharp; $("#lv_sharp_v").textContent = L.sharp;
  $("#lv_invert").checked = L.invert;
  $("#lv_win").textContent = has ? "Shown: levels " + fmt(Math.max(0, L.lo)) + " – " + fmt(Math.min(L.max, L.hi)) + " of 0 – " + fmt(L.max) : "";
  ["tb_levels", "tb_auto", "tb_invert", "tb_sharp", "tb_reset", "lv_auto", "lv_reset"].forEach(id => { $("#" + id).disabled = !has; });
  $("#tb_invert").classList.toggle("is-on", L.invert); $("#tb_invert").setAttribute("aria-pressed", String(L.invert));
  $("#tb_sharp").classList.toggle("is-on", L.sharp > 0); $("#tb_sharp").setAttribute("aria-pressed", String(L.sharp > 0));
  $("#tb_levels").classList.toggle("is-on", !$("#levels").hidden);
  $("#tb_reset").classList.toggle("ui-tool--dirty", has && (L.lo !== 0 || L.hi !== L.max || L.invert || L.sharp > 0));
  drawHist();
}
function drawHist() {
  const cv = $("#lv_hist"); if ($("#levels").hidden) return;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 300, H = cv.clientHeight || 64;
  cv.width = W * dpr; cv.height = H * dpr;
  const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  if (!S.hist) return;
  const hist = S.hist, n = hist.length, top = Math.log1p(Math.max(...hist));
  const x = v => v / L.max * W, a = Math.max(0, x(L.lo)), b = Math.min(W, x(L.hi));
  c.fillStyle = alpha(C.accent, 0.16); c.fillRect(a, 0, Math.max(1, b - a), H);
  c.fillStyle = C.muted;
  for (let i = 0; i < n; i++) { const hh = Math.log1p(hist[i]) / top * (H - 4); c.fillRect(i * W / n, H - hh, Math.max(1, W / n - 0.5), hh); }
  c.strokeStyle = C.accent; c.lineWidth = 1.5;
  [a, b].forEach(v => { c.beginPath(); c.moveTo(v, 0); c.lineTo(v, H); c.stroke(); });
}

// ---------- overlay ----------
function layout() {
  const w = $("#wrap"), dpr = window.devicePixelRatio || 1;
  S.cw = w.clientWidth; S.ch = w.clientHeight; S.dpr = dpr;
  ov.width = Math.max(1, Math.round(S.cw * dpr)); ov.height = Math.max(1, Math.round(S.ch * dpr));
  if (S.img && S.view) S.view = clampV(S.view);
}
function box(c, b) { c.beginPath(); c.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }
function tag(c, b, text, col, lw, darkText) {
  c.font = "600 " + (12 * lw) + "px " + getComputedStyle(document.body).fontFamily;
  const w = c.measureText(text).width + 8 * lw, h = 17 * lw;
  let y = b[1] - h - 2 * lw; if (y < curView().y) y = b[3] + 2 * lw;
  c.fillStyle = col; c.fillRect(b[0], y, w, h);
  c.fillStyle = darkText ? "#000" : C.white; c.fillText(text, b[0] + 4 * lw, y + 12.5 * lw);
}
function findingTag(f) { return "#" + f.id + " " + (TYPE[f.type] || f.category || "") + " " + Math.round((f.confidence || 0) * 100) + "%"; }
function draw() {
  if (S.instant || !S.img || !S.cw || !S.ch) return;
  const c = ov.getContext("2d"), dpr = S.dpr || 1;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = C.bg; c.fillRect(0, 0, ov.width, ov.height);
  const v = curView(), s = S.cw / v.w, k = s * dpr;
  c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k);
  const lw = 1 / s; c.imageSmoothingEnabled = s < 2; c.imageSmoothingQuality = "high";
  c.drawImage(source(), 0, 0);
  if ($("#t_cont").checked && S.container) {
    c.strokeStyle = C.blue; c.lineWidth = 1.5 * lw; c.setLineDash([8 * lw, 6 * lw]); box(c, S.container); c.stroke(); c.setLineDash([]);
  }
  if ($("#t_cont").checked && S.opRegion) {
    c.strokeStyle = C.accent; c.lineWidth = 2 * lw; c.setLineDash([10 * lw, 6 * lw]); box(c, S.opRegion); c.stroke(); c.setLineDash([]);
    tag(c, S.opRegion, "Region selected by the operator", C.accent, lw);
  }
  X.draw(c, lw);
  if ($("#t_boxes").checked) S.findings.forEach(f => {
    const b = f.bbox_full, sel = S.sel === f.id, hov = !sel && S.hover === f.id, vd = REV.verdict(f.id);
    const col = vd === "false_alarm" ? C.gray : vd === "threat" ? C.red : sevColor(f.severity);
    if (sel || hov) { c.strokeStyle = C.white; c.lineWidth = (sel ? 6 : 4.5) * lw; box(c, b); c.stroke(); }
    c.strokeStyle = col; c.lineWidth = (vd === "threat" ? 3.5 : sel || hov ? 3.5 : vd === "false_alarm" ? 1.5 : 2.5) * lw;
    if (vd === "false_alarm") c.setLineDash([6 * lw, 5 * lw]);
    box(c, b); c.stroke(); c.setLineDash([]);
    const text = vd === "threat" ? "#" + f.id + " Threat" : vd === "false_alarm" ? "#" + f.id + " False alarm" : findingTag(f);
    tag(c, b, text, sel ? C.white : col, lw, sel || (!vd && (f.severity === "medium" || f.severity === "low")));
  });
  if ($("#t_marks").checked) REV.draw(c, lw);
  drawRuler(c, lw);
  drawDraft(c, lw);
  drawPick(c, lw);
}

// ---------- view: the whole scan or a zoomed window, in image pixels ----------
let DRAG = null;
function nat() { return {nw: img.naturalWidth || 1, nh: img.naturalHeight || 1}; }
function fullView() {
  const {nw, nh} = nat(), a = S.cw / Math.max(1, S.ch);
  let w = nw * 1.02, h = nh * 1.02; if (w / h > a) h = w / a; else w = h * a;
  return {x: (nw - w) / 2, y: (nh - h) / 2, w, h};
}
function fitAspect(v) {
  const a = S.cw / Math.max(1, S.ch), cx = v.x + v.w / 2, cy = v.y + v.h / 2;
  let w = v.w, h = v.h; if (w / h > a) h = w / a; else w = h * a;
  return {x: cx - w / 2, y: cy - h / 2, w, h};
}
function clampV(v) {
  if (!v) return null;
  const {nw, nh} = nat(), f = fullView(); v = fitAspect(v);
  if (v.w >= f.w * 0.98) return null;
  const x = v.w < nw ? Math.min(Math.max(v.x, 0), nw - v.w) : (nw - v.w) / 2, y = v.h < nh ? Math.min(Math.max(v.y, 0), nh - v.h) : (nh - v.h) / 2;
  return {x, y, w: v.w, h: v.h};
}
function curView() { return S.av || S.view || fullView(); }
function setView(v) { S.av = null; S.animSeq++; S.view = v; draw(); zoomUI(); }
function animateTo(v) {
  const from = curView(), to = v || fullView(), t0 = performance.now(), dur = 260, seq = S.seq, my = ++S.animSeq;
  const step = () => {
    if (seq !== S.seq || my !== S.animSeq) return;
    const u = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - u, 3);
    S.av = {x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e};
    if (u < 1) { draw(); requestAnimationFrame(step); } else { S.av = null; S.view = v; draw(); zoomUI(); }
  };
  requestAnimationFrame(step);
}
function zoomBox(b, factor) {
  const side = Math.max(180, (factor || 3) * Math.max(b[2] - b[0], b[3] - b[1]));
  animateTo(clampV({x: (b[0] + b[2]) / 2 - side / 2, y: (b[1] + b[3]) / 2 - side / 2, w: side, h: side}));
}
function zoomFinding(id) { const f = S.findings.find(x => x.id === id); if (f && S.img) zoomBox(f.bbox_full); }
function zoomAt(px, py, k, anim) {
  if (!S.img) return;
  const v = curView(), w = Math.max(40, v.w / k), h = w * v.h / v.w;
  const nv = clampV({x: px - (px - v.x) * w / v.w, y: py - (py - v.y) * h / v.h, w, h});
  anim ? animateTo(nv) : setView(nv);
}
function zoomCenter(k) { const v = curView(); zoomAt(v.x + v.w / 2, v.y + v.h / 2, k, true); }
function stepFinding(d) {
  const ids = S.findings.map(f => f.id); if (!ids.length) return;
  let i = ids.indexOf(S.sel); i = i < 0 ? (d > 0 ? 0 : ids.length - 1) : (i + d + ids.length) % ids.length;
  select(ids[i], true, true);
}
function toImg(ox, oy) { const v = curView(), s = S.cw / v.w; return {x: v.x + ox / s, y: v.y + oy / s}; }
function hitFinding(p) {
  if (!$("#t_boxes").checked) return null;
  const v = curView(), tol = 6 * v.w / S.cw;
  for (const f of S.findings) { const b = f.bbox_full; if (p.x >= b[0] - tol && p.x <= b[2] + tol && p.y >= b[1] - tol && p.y <= b[3] + tol) return f.id; }
  return null;
}
function zoomUI() {
  if (!S.img) return;
  const f = fullView(), v = curView(), n = S.findings.length, i = S.findings.findIndex(x => x.id === S.sel);
  $("#z_full").disabled = !S.view; $("#z_lvl").textContent = "×" + (f.w / v.w).toFixed(f.w / v.w < 10 ? 1 : 0);
  $("#z_prev").hidden = $("#z_next").hidden = $("#z_which").hidden = !n;
  $("#z_which").textContent = n ? ((i < 0 ? "–" : "#" + S.findings[i].id) + " / " + n) : "";
  ov.classList.toggle("zoomed", !!S.view);
}
// the crop of each finding card, from what is drawn (so it follows the tools)
function buildCrops() {
  if (!S.img) return;
  const nw = img.naturalWidth, nh = img.naturalHeight, dpr = window.devicePixelRatio || 1, src = source();
  document.querySelectorAll("#findings canvas.ui-find__crop").forEach(cv => {
    const f = S.findings.find(x => x.id === +cv.dataset.id); if (!f) return;
    const cs = cv.clientWidth || 84, b = f.bbox_full, bw = b[2] - b[0], bh = b[3] - b[1];
    const side = Math.min(Math.max(200, 2.2 * Math.max(bw, bh)), nw, nh), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const x = Math.min(Math.max(0, cx - side / 2), nw - side), y = Math.min(Math.max(0, cy - side / 2), nh - side);
    cv.width = cs * dpr; cv.height = cs * dpr;
    const c = cv.getContext("2d"); c.imageSmoothingQuality = "high";
    c.drawImage(src, x, y, side, side, 0, 0, cv.width, cv.height);
    const vd = REV.verdict(f.id), k = cv.width / side;
    c.strokeStyle = vd === "false_alarm" ? C.gray : vd === "threat" ? C.red : sevColor(f.severity); c.lineWidth = 2 * dpr;
    if (vd === "false_alarm") c.setLineDash([4 * dpr, 3 * dpr]);
    c.strokeRect((b[0] - x) * k, (b[1] - y) * k, bw * k, bh * k);
  });
}
function select(id, scroll, zoom) {
  S.sel = id; if (zoom) zoomFinding(id); draw(); zoomUI();
  document.querySelectorAll("#findings .ui-find").forEach(e => e.classList.toggle("is-selected", +e.dataset.id === id));
  if (scroll) {
    const e = document.querySelector('#findings .ui-find[data-id="' + id + '"]'); if (e) e.scrollIntoView({block: "nearest", behavior: "smooth"});
  }
}

// ---------- the pointer: Select, Ruler, Mark, Note ----------
const MODES = {pan: "Select", ruler: "Ruler", mark: "Mark", note: "Note", region: "Region"};   // region: no tool button
function setMode(m) {
  if (!MODES[m]) return;
  if (m !== "region" && S.pick) { S.pick = null; render(); }     // another tool ends the selection of a region
  S.mode = m; closeMarkPop();
  document.querySelectorAll(".ui-tool[data-mode]").forEach(b => { const on = b.dataset.mode === m; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
  ov.dataset.mode = m;
  if (m !== "ruler" && S.ruler && S.ruler.live) S.ruler = null;
  draw();
}
function rulerText(r) {
  const dx = r.b.x - r.a.x, dy = r.b.y - r.a.y, px = Math.hypot(dx, dy), sc = S.scale;
  if (!sc) return {main: fmt(px) + " px", note: "no scale set"};
  const mm = Math.hypot(dx * sc.x, dy * sc.y);
  return {main: mm >= 1000 ? (mm / 1000).toFixed(2) + " m" : mm >= 100 ? (mm / 10).toFixed(1) + " cm" : mm.toFixed(0) + " mm", note: fmt(px) + " px"};
}
function drawRuler(c, lw) {
  const r = S.ruler; if (!r) return;
  const ang = Math.atan2(r.b.y - r.a.y, r.b.x - r.a.x), nx = -Math.sin(ang) * 7 * lw, ny = Math.cos(ang) * 7 * lw;
  c.lineCap = "round";
  [[C.bg, 5], [C.amber, 2]].forEach(([col, w]) => {
    c.strokeStyle = col; c.lineWidth = w * lw; c.beginPath();
    c.moveTo(r.a.x, r.a.y); c.lineTo(r.b.x, r.b.y);
    c.moveTo(r.a.x - nx, r.a.y - ny); c.lineTo(r.a.x + nx, r.a.y + ny);
    c.moveTo(r.b.x - nx, r.b.y - ny); c.lineTo(r.b.x + nx, r.b.y + ny); c.stroke();
  });
  const t = rulerText(r), mx = (r.a.x + r.b.x) / 2, my = (r.a.y + r.b.y) / 2;
  c.font = "600 " + (13 * lw) + "px " + getComputedStyle(document.body).fontFamily;
  const label = t.main + (t.note ? "  ·  " + t.note : ""), w = c.measureText(label).width + 12 * lw, h = 20 * lw;
  c.fillStyle = alpha(C.surface, 0.92); c.fillRect(mx - w / 2, my - h - 10 * lw, w, h);
  c.strokeStyle = C.amber; c.lineWidth = 1 * lw; c.strokeRect(mx - w / 2, my - h - 10 * lw, w, h);
  c.fillStyle = C.text; c.fillText(label, mx - w / 2 + 6 * lw, my - 10 * lw - 5.5 * lw);
  c.lineCap = "butt";
}
function drawDraft(c, lw) {
  const d = S.draft; if (!d) return;
  c.strokeStyle = C.accent; c.fillStyle = alpha(C.accent, 0.12); c.lineWidth = 2 * lw; c.setLineDash([7 * lw, 5 * lw]);
  if (d.box) { box(c, d.box); c.fill(); c.stroke(); }
  if (d.point) { c.beginPath(); c.arc(d.point[0], d.point[1], 9 * lw, 0, Math.PI * 2); c.fill(); c.stroke(); }
  c.setLineDash([]);
}
// the region the operator is selecting in a scan without a container: what lies outside it is dimmed
function drawPick(c, lw) {
  const b = S.pick && S.pick.box; if (!b) return;
  const {nw, nh} = nat(), ok = b[2] - b[0] >= MIN_REGION && b[3] - b[1] >= MIN_REGION;
  c.fillStyle = "rgba(0, 0, 0, 0.45)"; c.beginPath(); c.rect(0, 0, nw, nh); c.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.fill("evenodd");
  c.strokeStyle = ok ? C.accent : C.amber; c.lineWidth = 2 * lw; c.setLineDash([8 * lw, 5 * lw]); box(c, b); c.stroke(); c.setLineDash([]);
  tag(c, b, Math.round(b[2] - b[0]) + " × " + Math.round(b[3] - b[1]) + " px" + (ok ? "" : " · too small"), ok ? C.accent : C.amber, lw, !ok);
}
const pickOk = b => !!b && b[2] - b[0] >= MIN_REGION && b[3] - b[1] >= MIN_REGION;
function pickNote() {   // the size line and the button of the panel, without building the panel again
  const t = $("#picksize"), g = $("#pickgo"); if (!t || !S.pick) return;
  const b = S.pick.box, w = b ? Math.round(b[2] - b[0]) : 0, h = b ? Math.round(b[3] - b[1]) : 0;
  t.textContent = S.pick.anchor ? "First corner set: click the second corner (Esc removes it)."
    : !b ? "No region yet."
    : "Region " + w + " × " + h + " px" + (pickOk(b) ? ". Click or drag again to change it." : ": too small, at least " + MIN_REGION + " px each way.");
  if (g) g.disabled = !!S.pick.anchor || !pickOk(b) || S.busyAgain;
}
function startPick() {
  if (!S.img || !S.noContainer || S.running || S.busyAgain) return;
  S.pick = {box: null, anchor: null}; setMode("region"); render(); draw();
}
function cancelPick() { if (!S.pick) return; S.pick = null; setMode("pan"); render(); draw(); }
// two clicks: the first sets a corner (anchor), the box then follows the pointer, the second click fixes it
const spanBox = (a, p) => [Math.min(a.x, p.x), Math.min(a.y, p.y), Math.max(a.x, p.x), Math.max(a.y, p.y)];
function pickClick(p) {
  if (!S.pick) return;
  if (S.pick.anchor) { S.pick.box = spanBox(S.pick.anchor, p).map(v => Math.round(v)); S.pick.anchor = null; }
  else { S.pick.anchor = p; S.pick.box = null; }
  draw(); pickNote();
}
function readout(e) {
  if (!S.img) return;
  const p = toImg(e.offsetX, e.offsetY), B = S.base, x = Math.floor(p.x), y = Math.floor(p.y), inside = B && x >= 0 && y >= 0 && x < B.w && y < B.h;
  $("#ro_pos").textContent = inside ? "x " + x + "  y " + y : "";
  $("#ro_val").textContent = inside ? "level " + fmt(B.data[y * B.w + x]) + (B.bits === 16 ? " / 65,535" : " / 255") : "";
  rulerReadout();
  $("#readout").hidden = false;
}
function rulerReadout() { const t = S.ruler ? rulerText(S.ruler) : null; $("#ro_ruler").textContent = t ? "ruler " + t.main + (S.scale ? "" : " (no scale set)") : ""; }
// the box of a new mark or the place of a new note waits here for its text
let POP = null;
function openMarkPop(kind, geom) {
  POP = {kind, geom}; S.draft = geom; draw();
  const pop = $("#markpop"), v = curView(), s = S.cw / v.w;
  const ax = geom.box ? geom.box[2] : geom.point[0], ay = geom.box ? geom.box[1] : geom.point[1];
  pop.hidden = false;
  const left = Math.min(Math.max(8, (ax - v.x) * s + 12), S.cw - pop.offsetWidth - 8), top = Math.min(Math.max(8, (ay - v.y) * s), S.ch - pop.offsetHeight - 8);
  pop.style.left = left + "px"; pop.style.top = top + "px";
  $("#mp_title").textContent = kind === "note" ? "Note on the image" : "Area the analysis missed";
  $("#mp_text").placeholder = kind === "note" ? "What is here" : "What is here (optional)";
  $("#mp_text").required = kind === "note"; $("#mp_text").value = "";
  $("#mp_text").focus();
}
function closeMarkPop() { POP = null; S.draft = null; const p = $("#markpop"); if (p) p.hidden = true; }
$("#markpop").addEventListener("submit", e => {
  e.preventDefault(); if (!POP) return;
  const text = $("#mp_text").value.trim(); if (POP.kind === "note" && !text) { $("#mp_text").focus(); return; }
  const {kind, geom} = POP; closeMarkPop(); draw();
  REV.place(kind === "note" ? "note" : "threat", geom, text);
});
$("#mp_cancel").onclick = () => { closeMarkPop(); draw(); };
function clampPt(p) { const {nw, nh} = nat(); return {x: Math.min(Math.max(p.x, 0), nw), y: Math.min(Math.max(p.y, 0), nh)}; }

ov.addEventListener("pointerdown", e => {
  if (!S.img || e.button !== 0) return;
  if (POP) { closeMarkPop(); draw(); }
  ov.setPointerCapture(e.pointerId);
  const p = clampPt(toImg(e.offsetX, e.offsetY));
  DRAG = {x: e.offsetX, y: e.offsetY, moved: false, v: curView(), p0: p, mode: S.mode};
  if (S.mode === "ruler") { S.ruler = {a: p, b: p, live: true}; draw(); }
});
ov.addEventListener("pointermove", e => {
  readout(e);
  if (DRAG) {
    const dx = e.offsetX - DRAG.x, dy = e.offsetY - DRAG.y;
    if (!DRAG.moved && Math.hypot(dx, dy) > 4) { DRAG.moved = true; ov.classList.add("drag"); }
    if (!DRAG.moved) return;
    const p = clampPt(toImg(e.offsetX, e.offsetY));
    if (DRAG.mode === "ruler") { S.ruler.b = p; draw(); rulerReadout(); }
    else if (DRAG.mode === "mark") { S.draft = {box: [Math.min(DRAG.p0.x, p.x), Math.min(DRAG.p0.y, p.y), Math.max(DRAG.p0.x, p.x), Math.max(DRAG.p0.y, p.y)]}; draw(); }
    else if (DRAG.mode === "region" && S.pick) { S.pick.box = spanBox(S.pick.anchor || DRAG.p0, p); draw(); pickNote(); }
    else if (DRAG.mode === "pan" && S.view) { const s = S.cw / DRAG.v.w; S.animSeq++; S.av = null; S.view = clampV({x: DRAG.v.x - dx / s, y: DRAG.v.y - dy / s, w: DRAG.v.w, h: DRAG.v.h}) || S.view; draw(); }
    return;
  }
  if (S.mode === "pan") { const p = toImg(e.offsetX, e.offsetY); ov.classList.toggle("onbox", !!(S.img && (hitFinding(p) != null || REV.hit(p)))); }
  if (S.mode === "region" && S.pick && S.pick.anchor) { S.pick.box = spanBox(S.pick.anchor, clampPt(toImg(e.offsetX, e.offsetY))); draw(); pickNote(); }
});
ov.addEventListener("pointerleave", () => { $("#ro_pos").textContent = ""; $("#ro_val").textContent = ""; });
ov.addEventListener("pointerup", e => {
  if (!DRAG) return;
  const d = DRAG, moved = d.moved; DRAG = null; ov.classList.remove("drag");
  const p = clampPt(toImg(e.offsetX, e.offsetY));
  if (d.mode === "ruler") { if (!moved) S.ruler = null; else S.ruler.live = false; draw(); rulerReadout(); return; }
  if (d.mode === "mark") {
    const b = S.draft && S.draft.box;
    if (moved && b && (b[2] - b[0]) * S.cw / curView().w > 8 && (b[3] - b[1]) * S.cw / curView().w > 8) openMarkPop("threat", {box: b.map(v => Math.round(v))});
    else { S.draft = null; draw(); }
    return;
  }
  if (d.mode === "note") { if (!moved) openMarkPop("note", {point: [Math.round(p.x), Math.round(p.y)]}); return; }
  if (d.mode === "region") {   // a drag gives the box at once; a click is a corner of the two-click box
    if (!moved || (S.pick && S.pick.anchor)) { pickClick(p); return; }   // with a corner set, the press ends the box
    if (S.pick && S.pick.box) S.pick.box = S.pick.box.map(v => Math.round(v));
    draw(); pickNote(); return;
  }
  if (moved) { draw(); return; }
  const id = hitFinding(p), mk = id == null ? REV.hit(p) : null;
  if (id != null) select(id, true, true); else if (mk) REV.pick(mk); else if (!S.view) zoomAt(p.x, p.y, 2.5, true);
});
ov.addEventListener("pointercancel", () => { DRAG = null; ov.classList.remove("drag"); });
ov.addEventListener("dblclick", e => { if (S.mode !== "pan") return; const p = toImg(e.offsetX, e.offsetY); if (S.view && hitFinding(p) == null) zoomAt(p.x, p.y, 2, true); });
ov.addEventListener("wheel", e => { if (!S.img) return; e.preventDefault(); const p = toImg(e.offsetX, e.offsetY); zoomAt(p.x, p.y, e.deltaY < 0 ? 1.2 : 1 / 1.2, false); }, {passive: false});

// ---------- panel ----------
function summaryText() {
  const n = S.findings.length;
  if (S.up) return "uploading";
  if (S.running) return S.total ? Math.round(100 * S.done / S.total) + "%" : "starting…";
  if (S.risk === "no_container") return "not analysed" + (S.seconds != null ? " · " + S.seconds + " s" : "");
  if (S.risk && S.risk !== "error") return (n ? n + " finding" + (n > 1 ? "s" : "") : "no findings") + (S.seconds != null ? " · " + S.seconds + " s" : "");
  return "";
}
function renderHero() {
  let cls, icon, label, value;
  if (!S.file) { cls = "he-hero--idle"; icon = "fa-image"; label = "Result"; value = "No scan open"; }
  else if (S.running) { cls = "ui-hero--busy"; icon = S.up ? "fa-upload" : "fa-spinner fa-pulse"; label = "Status"; value = S.up ? "Uploading…" : "Analysing…"; }
  else if (S.risk === "error" && S.again) { cls = "he-hero--idle"; icon = "fa-hourglass-half"; label = "Status"; value = "Interrupted"; }   // analysed again by itself
  else { const r = Ui.result(S.risk); cls = r.hero; icon = r.icon; label = r.label; value = r.text; }
  $("#hero").className = "he-hero he-hero--compact " + cls;
  $("#heroicon").className = "fas " + icon;
  $("#herolabel").textContent = label;
  $("#herovalue").textContent = value;
  const chip = $("#herochip"), vs = S.file ? summaryText() : "";
  chip.textContent = vs; chip.hidden = !vs;
}
// the "From the scanner" card: scan ID, image, time received, manifest (text shown as is, other files by name)
function kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : n >= 1024 ? Math.round(n / 1024) + " KB" : n + " B"; }
function localTime(iso) {   // the receiver keeps UTC; shown in the browser's time, as on the Scans screen
  const d = iso ? new Date(iso) : null, p = n => String(n).padStart(2, "0");
  return d && !isNaN(d) ? d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " +
    p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) : "";
}
function renderSource() {
  const s = S.source;
  $("#msec").hidden = !s;
  if (!s) { $("#pkg").innerHTML = ""; $("#manifests").innerHTML = ""; return; }
  const man = s.manifest || [];
  const rows = [["Scan ID", s.scan_id], ["Image", s.image_name], ["Received", localTime(s.received_at)],
    ["Manifest", man.length ? man.length + " file" + (man.length > 1 ? "s" : "") : "none"]].filter(([, v]) => v);
  $("#pkg").innerHTML = rows.map(([k, v]) => "<div><b>" + k + "</b><span>" + esc(v) + "</span></div>").join("");
  $("#manifests").innerHTML = man.map((m, i) => {
    const head = '<span class="ui-mname">' + esc(m.name) + '</span><span class="he-muted">' + kb(m.size) + "</span>";
    const caret = '<i class="fas fa-chevron-right ui-caret"></i>';
    if (m.text == null) return '<div class="ui-manifest ui-manifest--file">' + head + '<span class="he-muted">not text: kept with the package</span></div>';
    return '<details class="ui-manifest"' + (man.length === 1 && i === 0 ? " open" : "") + "><summary>" + caret + head + "</summary>" +
      '<pre class="ui-mtext">' + esc(m.text) + "</pre>" + (m.truncated ? '<p class="he-muted">Only the beginning is shown.</p>' : "") + "</details>";
  }).join("");
}
function findingCard(f) {
  const ty = TYPE[f.type] || (f.category ? f.category[0].toUpperCase() + f.category.slice(1).replace(/_/g, " ") : "Finding");
  const cat = f.category && f.category.toLowerCase() !== ty.toLowerCase() ? f.category.replace(/_/g, " ") : "";
  const lb = f.label && f.label.toLowerCase() !== String(f.type || "").toLowerCase() ? '<div class="ui-find__label">“' + esc(f.label) + "”</div>" : "";
  const vd = REV.verdict(f.id);
  return '<div class="ui-find ' + Ui.sevLevel(f.severity) + (vd ? " ui-find--" + vd : "") + '" data-id="' + f.id + '">' +
    '<canvas class="ui-find__crop" data-id="' + f.id + '"></canvas>' +
    '<div class="ui-find__body"><div class="ui-find__head"><span class="ui-find__num">#' + f.id + '</span><span class="ui-find__type">' + esc(ty) + "</span>" +
    (cat ? '<span class="he-muted">' + esc(cat) + "</span>" : "") + '<span class="ui-find__pct">' + Math.round((f.confidence || 0) * 100) + "%</span></div>" + lb +
    (f.what ? '<div class="ui-find__what">' + esc(f.what) + "</div>" : "") + (f.why ? '<div class="ui-find__what ui-why">' + esc(f.why) + "</div>" : "") +
    REV.card(f) + "</div></div>";
}
function renderMeta() {   // the line under the name: also after the 16-bit pixels arrive
  $("#vname").textContent = S.file || "No scan open"; $("#vname").title = S.file || "";
  const vm = [];
  if (S.source) vm.push("from the scanner");
  if (S.size) vm.push(S.size[0] + "×" + S.size[1] + " px");
  if (S.base) vm.push(S.base.bits + "-bit");
  if (S.contScore != null) vm.push("container " + Math.round(S.contScore * 100) + "%");
  else if (S.opRegion) vm.push("region selected by the operator");
  else if (!S.running && S.risk && S.risk !== "error" && S.events.some(e => e.type === "container")) vm.push("no container");
  const more = X.caption(); if (more) vm.push(more);
  $("#vmeta").textContent = vm.join(" · ");
}
function render() {
  renderMeta();
  renderHero();
  $("#prog").hidden = !S.running;
  $("#pbar").style.width = (S.up ? (S.up.total ? 100 * S.up.loaded / S.up.total : 0) : (S.total ? 100 * S.done / S.total : 0)) + "%";
  $("#stagetext").textContent = S.running ? (S.stage || "") : "";
  let note = "";
  if (S.noContainer && S.pick) {
    note = '<section class="he-card ui-note ui-note--pick"><h2 class="he-section-title">Select the region to analyse</h2>' +
      "<p>Click two corners of the region on the scan, or drag a box around the cargo to check. Only this region is analysed.</p>" +
      '<p class="he-muted" id="picksize"></p><div class="ui-note__btns">' +
      '<button class="he-btn he-btn--accent" id="pickgo" type="button" disabled><i class="fas fa-play he-btn__icon"></i>Analyse this region</button>' +
      '<button class="he-btn" id="pickcancel" type="button">Cancel</button></div></section>';
  } else if (S.noContainer) {
    const again = S.urls && S.urls["full.png"] && !REV.decided(), off = S.busyAgain ? " disabled" : "";   // a decided scan is not analysed again
    note = '<section class="he-card ui-note"><h2 class="he-section-title">No container found</h2><p>The scan was not analysed.' +
      (again ? " Select the region to analyse, or analyse the whole frame." : "") + "</p>" +
      (S.best != null ? '<p class="he-muted">Best container score ' + S.best.toFixed(2) + ", threshold " + (typeof S.thr === "number" ? S.thr.toFixed(2) : esc(S.thr)) + ".</p>" : "") +
      (again ? '<div class="ui-note__btns"><button class="he-btn he-btn--accent" id="pickstart" type="button"' + (S.img ? off : " disabled") + '><i class="fas fa-vector-square he-btn__icon"></i>Select a region…</button>' +
        '<button class="he-btn" id="anyway" type="button"' + off + '><i class="fas fa-expand he-btn__icon"></i>Analyse the whole frame</button></div>' : "") + "</section>";
  } else if (S.error) {
    note = '<section class="he-card ui-note"><h2 class="he-section-title' + (S.again ? "" : " he-text-warn") + '">' + esc(S.errorTitle || (S.again ? "Analysis interrupted" : "Analysis failed")) + '</h2><p class="he-muted">' + esc(S.error) + "</p></section>";
  } else if (S.loadError) {
    note = '<section class="he-card ui-note"><h2 class="he-section-title he-text-warn">Not loaded</h2><p class="he-muted">' + esc(S.loadError) + "</p>" +
      (S.rid ? '<button class="he-btn" id="loadagain" type="button"><i class="fas fa-redo he-btn__icon"></i>Try again</button>' : "") + "</section>";
  } else if (S.missing) {
    note = '<section class="he-card ui-note"><p>There is no record of this analysis to show here.</p>' +
      (S.urls && S.urls["report.png"] ? '<p><a href="' + esc(rel(S.urls["report.png"])) + '" target="_blank" rel="noopener">Open the report image</a></p>' : "") + "</section>";
  }
  $("#note").innerHTML = note;
  // the report of a finished analysis: the reviewed scan on one page to print (report.html)
  const rep = !S.running && !S.missing && S.rid && S.result, rl = $("#reportlink");
  rl.hidden = !rep; if (rep) rl.href = "report#" + encodeURIComponent(S.rid);
  const an = $("#anyway"); if (an) an.onclick = analyseAnyway;
  const ps = $("#pickstart"); if (ps) ps.onclick = startPick;
  const pg = $("#pickgo"); if (pg) pg.onclick = analyseRegion;
  const pc = $("#pickcancel"); if (pc) pc.onclick = cancelPick;
  pickNote();
  const la = $("#loadagain"); if (la) la.onclick = () => { if (S.rid) openResult(S.rid); };
  const n = S.findings.length, finished = !S.running && S.risk && S.risk !== "error" && S.risk !== "no_container" && !S.missing;
  $("#fsec").hidden = !(n || finished);
  $("#fcount").textContent = n ? n + " found" : "";
  // The list is built again only when its content has changed: a redraw for another reason (the image, the health
  // answer, a new scan in the queue) must not take a card from under a click or drop a note that is being typed.
  const fl = $("#findings"), fhtml = n ? S.findings.map(findingCard).join("") : (finished ? '<div class="he-text-ok ui-clear">No threats found.</div>' : "");
  if (fl._html !== fhtml && HELD) LATE = true;          // a mouse button is down on a card: build after its click
  else if (fl._html !== fhtml) {
    const typed = keepNotes(fl);
    fl.innerHTML = fhtml; fl._html = fhtml; S.hover = null;
    fl.querySelectorAll(".ui-find").forEach(e => {
      const id = +e.dataset.id;
      // the mouse over a card shows its box on the scan; the selection (and the keys T, X) change only by a click
      e.onmouseenter = () => { S.hover = id; draw(); };
      e.onmouseleave = () => { if (S.hover === id) { S.hover = null; draw(); } };
      e.onclick = ev => { if (!ev.target.closest("button, textarea, input, a")) select(id, true, true); };
    });
    REV.cards(fl);
    typed();
  }
  fl.querySelectorAll(".ui-find").forEach(e => e.classList.toggle("is-selected", +e.dataset.id === S.sel));
  buildCrops();
  const cg = S.cargo || {};
  const rows = [["Goods", "goods"], ["Packing", "packing"], ["Arrangement", "arrangement"], ["Fill", "fill"]].filter(([, k]) => cg[k] != null && cg[k] !== "");
  const under = X.cargo();
  // S.cargo is null until the description has arrived; an empty one means the cargo could not be described
  const describing = S.running && S.img && S.risk !== "no_container" && S.cargo == null, undescribed = !rows.length && (finished || (S.running && S.cargo != null));
  $("#csec").hidden = !(rows.length || under || describing || undescribed);
  $("#cargo").innerHTML = rows.length || under
    ? rows.map(([t, k]) => "<div><b>" + t + "</b><span>" + esc(cg[k]) + "</span></div>").join("") + under
    : describing ? '<p class="he-muted">Describing the cargo…</p>'
    : undescribed ? '<p class="he-muted">No description of the cargo for this scan.</p>' : "";
  renderSource();
  X.render();
  paintPending();
  REV.rendered();
  zoomUI();
}
/* The finding cards are built again when their content changes (a verdict, a note). Two things must survive that:
   a click that is under way (a card replaced between the press and the release of the mouse button gets no click),
   so a rebuild asked for while a button is down on the list waits for its release; and a note that is being
   typed in a card, with its cursor. */
let HELD = false, LATE = false;
document.addEventListener("pointerdown", e => { HELD = !!(e.target && e.target.closest && e.target.closest("#findings")); }, true);
function released() { if (!HELD) return; HELD = false; if (LATE) { LATE = false; setTimeout(render, 0); } }
document.addEventListener("pointerup", released, true);
document.addEventListener("pointercancel", released, true);
function keepNotes(fl) {
  const open = [];
  fl.querySelectorAll(".ui-find").forEach(c => {
    const box = c.querySelector(".ui-find__note"), ta = box && box.querySelector("textarea");
    if (!ta || box.hidden) return;
    open.push({id: c.dataset.id, text: ta.value, focus: document.activeElement === ta, a: ta.selectionStart, b: ta.selectionEnd});
  });
  return () => open.forEach(o => {
    const c = fl.querySelector('.ui-find[data-id="' + o.id + '"]'), box = c && c.querySelector(".ui-find__note"), ta = box && box.querySelector("textarea");
    if (!ta || ta.disabled) return;
    box.hidden = false; ta.value = o.text;
    if (o.focus) { ta.focus(); try { ta.setSelectionRange(o.a, o.b); } catch (e) { /* not a text field */ } }
  });
}

// ---------- open, run ----------
function show(events, file, rid) {
  resetState(file, rid); S.instant = true;
  try { events.forEach(handle); } finally { S.instant = false; }
  render(); draw();
}
let OPEN = 0;
/* A scan that is being analysed is among the runs (api/jobs) and has no saved result yet; a saved scan has its
   meta.json and, after a while, is no longer among the runs. Each is looked for where it is expected first - among
   the runs for a scan the queue shows as being analysed, among the saved results for any other - and in the other
   place only when the first had nothing. The usual opening of a scan then leaves no failed request in the
   browser's log. */
async function openResult(rid) {
  const my = ++OPEN, q = encodeURIComponent(rid);
  let file = rid, meta = null, down = false;      // down: no answer, or one that does not say "there is no such scan"
  let asked = false;
  const running = async () => {   // true: nothing more to do here (the analysis is followed from now, or another scan was opened)
    asked = true;
    try {
      const j = await fetch("api/jobs/" + q);
      if (my !== OPEN) return true;
      if (j.ok) { const st = await j.json(); if (st.file) file = st.file; if (!st.done) { resetState(file, rid); follow(rid); return true; } }
    } catch (e) { /* the job registry only has recent scans */ }
    return my !== OPEN;
  };
  const saved = async () => {     // true: another scan was opened meanwhile
    try {
      const m = await fetch("results/" + q + "/meta.json", {cache: "no-cache"});
      if (m.ok) { meta = await m.json(); file = meta.file || rid; } else if (m.status !== 404) down = true;
    } catch (e) { down = true; }
    return my !== OPEN;
  };
  if (FEED.live.has(rid)) { if (await running() || await saved()) return; }
  else if (await saved() || (!meta && await running())) return;
  // asked of the service each time ("no-cache"): an analysis of a region rewrites them in the same result (FIXLIST 9)
  const record = async () => { try { return await fetch("results/" + q + "/events.json", {cache: "no-cache"}); } catch (e) { return null; } };
  let r = await record();
  if (my !== OPEN) return;
  if (r && r.status === 404 && meta && !asked) {   // saved this very moment: the events are written last, the run still has them
    if (await running()) return;
    r = await record();
    if (my !== OPEN) return;
  }
  if (r && r.ok) {
    let events = null;
    try { events = await r.json(); } catch (e) { down = true; }
    if (my !== OPEN) return;
    if (events) { show(events, file, rid); return; }
  } else if (!r || r.status !== 404) down = true;
  resetState(file, rid); S.running = false;
  if (down) {   // the scan may well be there: it stays in the address, and the panel offers to try again
    S.loadError = "This scan could not be opened: the service did not answer."; $("#empty").textContent = "Not loaded.";
  } else if (meta) { S.risk = meta.risk || null; S.urls = meta.urls || null; S.missing = true; $("#empty").textContent = "No picture recorded for this scan."; }
  else {
    S.file = ""; S.rid = null; $("#empty").innerHTML = EMPTY_HTML; history.replaceState(null, "", location.pathname + location.search);
    // a run that was being followed here and is gone: the service was restarted during it
    Ui.toast(LOST.rid !== rid ? "Scan " + rid + " was not found"
      : "The analysis of this scan was interrupted. " + (LOST.scanner ? "It is analysed again by itself." : "Upload the scan again."), "warning");
  }
  render();
}
/* The live events of a running analysis. A connection that drops is opened again by the browser. One that the
   service refuses (it was restarted and no longer knows this run, or the login has ended) stays closed: the scan
   is then read again from the start, a few times, and if that does not help the panel says so. */
const LOST = {rid: null, n: 0, scanner: false};
function follow(rid) {
  if (S.es) S.es.close();
  const es = new EventSource("api/jobs/" + encodeURIComponent(rid) + "/events"); S.es = es; const seq = S.seq;
  EVENTS.forEach(t => es.addEventListener(t, e => { if (seq === S.seq) { LOST.n = 0; handle(JSON.parse(e.data)); } }));
  es.addEventListener("end", () => { es.close(); if (S.es === es) S.es = null; });
  es.onerror = () => {
    if (seq !== S.seq) { es.close(); return; }
    if (!S.running) { es.close(); if (S.es === es) S.es = null; return; }
    if (es.readyState !== EventSource.CLOSED) return;             // the browser is connecting again
    if (S.es === es) S.es = null;
    if (LOST.rid !== rid) { LOST.rid = rid; LOST.n = 0; }
    LOST.scanner = !!S.source;
    if (LOST.n++ < 5) { setTimeout(() => { if (seq === S.seq) openResult(rid); }, 1500); return; }
    S.running = false; S.stage = ""; S.loadError = "The connection to this analysis was lost."; render();
  };
}

// ---------- a scan from the scanner software opens here as its analysis starts (GET api/queue) ----------
/* Asked every 3 s while the page is shown; a hidden page asks again when it is shown, and a 404 (the service takes
   no scans from the scanner) ends it. A queue item "processing" with a result id that this page has not seen yet is
   a scan whose analysis has started: on a free screen it opens (scan#<result id>, as from the Scans screen). Else it
   waits (FEED.pending): a toast offers it, the decision bar names it (#d_then, a button that opens it), and it opens
   by itself once the operator decides on the open scan (review.js calls scannerNext). At the first answer only an
   empty screen takes a scan that is already being analysed; over a scan the operator opened it waits, without a
   toast. A waiting scan leaves the list when it is opened, or when its analysis fails. */
const FEED = {on: true, seen: null, pending: [], timer: null, asking: false, key: "", live: new Set()};   // live: result ids being analysed now
const dropToast = p => { if (p.toast && p.toast.parentNode) p.toast.parentNode.removeChild(p.toast); p.toast = null; };
const openScan = rid => {   // the toast that offered this scan goes with it
  FEED.pending.forEach(p => { if (p.rid === rid) dropToast(p); });
  location.hash = "#" + encodeURIComponent(rid);
};
function hashId() { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; } }   // a damaged address names no scan
function screenFree() {
  if (S.up || S.running || POP || DRAG || S.pick || S.busyAgain) return false;   // uploading, analysing, a mark or note being written, a drag, a region being selected
  const a = document.activeElement;                               // a text being typed (a checkbox or a slider is not)
  if (a && a.matches && a.matches("textarea, [contenteditable], input[type=text], input[type=search], input:not([type])")) return false;
  const h = hashId();
  if (h && h !== S.rid) return false;                             // another scan is being opened
  if (S.loadError) return false;                                  // the open scan could not be read: it may still need its decision
  if (S.urls && S.urls["result.json"] && !S.result && !S.missing) return false;   // its result is still being read
  return !S.file || REV.done();                                   // no scan open, or the open one needs nothing more
}
function feed(items) {
  const first = !FEED.seen, seen = FEED.seen || new Set(), before = FEED.key;
  FEED.live = new Set(items.filter(x => x.status === "processing" && x.result_id).map(x => x.result_id));
  const inQueue = new Map(items.filter(x => x.result_id).map(x => [x.result_id, x]));
  const byScan = new Map(items.map(x => [x.scan_id, x]));
  let opened = false;
  items.filter(x => x.status === "processing" && x.result_id && !seen.has(x.result_id)).forEach(x => {
    seen.add(x.result_id);
    if (x.result_id === S.rid) return;
    const p = {rid: x.result_id, sid: x.scan_id || null, name: x.scan_id || x.image_name || x.result_id};
    if (!opened && screenFree() && (!first || (!S.file && !location.hash.slice(1)))) {
      opened = true; openScan(p.rid); Ui.toast("New scan from the scanner: " + p.name, "info");
      return;
    }
    FEED.pending.push(p);
    if (!first) p.toast = Ui.toast("New scan from the scanner: " + p.name + " (analysing)", "info", {label: "Open", run: () => openScan(p.rid), ms: 8000});
  });
  // A waiting scan leaves the list when it is opened, when its analysis failed, and when the queue shows the same
  // scan ID under another run (the analysis was started again after a restart: the first run has no result).
  FEED.pending = FEED.pending.filter(p => {
    const now = p.sid ? byScan.get(p.sid) : null;
    const keep = p.rid !== S.rid && (inQueue.get(p.rid) || {}).status !== "failed" && !(now && now.result_id !== p.rid);
    if (!keep) dropToast(p);
    return keep;
  });
  FEED.pending.forEach(p => { p.live = (inQueue.get(p.rid) || {}).status === "processing"; });   // else: its result is there
  FEED.seen = new Set([...seen].filter(id => inQueue.has(id)));   // forget the scans that have left the queue
  FEED.key = items.map(x => x.scan_id + ":" + x.status + ":" + (x.result_id || "")).join("|");
  paintPending();
  if (FEED.key !== before) REV.waiting();   // a scan was analysed or failed: the count of scans waiting for a decision
}
// The oldest waiting scan is named on a button that opens it: in the decision bar, and in the "Waiting for a
// decision" card of the panel, which shows when the open scan has no decision bar (review.js).
function paintPending() {
  const list = FEED.pending.filter(p => p.rid !== S.rid), p = list[0];
  ["#d_then", "#wait_then"].forEach(sel => {
    const b = $(sel); if (!b) return;
    b.hidden = !p;
    if (!p) return;
    const html = '<i class="fas ' + (p.live ? "fa-circle-notch fa-spin" : "fa-inbox") + ' he-btn__icon"></i><span>From the scanner: ' +
      esc(p.name) + (list.length > 1 ? " · +" + (list.length - 1) : "") + "</span>";   // the spinner says it is being analysed
    if (b._html !== html) { b.innerHTML = html; b._html = html; }
    b.title = p.name + (p.live ? ": being analysed. " : ": analysed. ") + (REV.done() ? "" : "Opens by itself when you decide on this scan. ") +
      "Click to open it now";
  });
}
const openPending = () => { const p = FEED.pending.find(x => x.rid !== S.rid); if (p) openScan(p.rid); };
$("#d_then").onclick = openPending;
if ($("#wait_then")) $("#wait_then").onclick = openPending;
// after the decision on the open scan (review.js): the oldest waiting scan opens; false when none opens
function scannerNext() {
  const p = FEED.pending.find(x => x.rid !== S.rid);
  if (!p || !screenFree()) return false;
  openScan(p.rid); Ui.toast("Next scan from the scanner: " + p.name, "info");
  return true;
}
async function pollFeed() {
  clearTimeout(FEED.timer); FEED.timer = null;
  if (!FEED.on || FEED.asking || document.visibilityState !== "visible") return;
  FEED.asking = true;
  try {
    const r = await fetch("api/queue", {cache: "no-store"});
    if (r.status === 404) FEED.on = false;
    else if (r.ok) feed((await r.json()).items || []);
  } catch (e) { /* the service may be restarting: ask again later */ }
  FEED.asking = false;
  if (FEED.on) FEED.timer = setTimeout(pollFeed, 3000);
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pollFeed(); });
/* "Analyse the whole frame if no container is found" and the container threshold are settings of the service
   (12.14): one value for the scans from the scanner and from this screen, kept by the service, so a reload shows what
   is in force. Options show them as the service has them (health: scan_defaults, asked again every few seconds); a
   supervisor changes them there (PUT api/settings, answered with the values now in force), an operator sees them.
   The ruler takes the pixel size from the same health answer (scale). */
let maxUploadMb = 0;
/* saving: the settings being saved now. Only that field waits for its answer: a click on the other one right after
   typing a threshold (the field saves when it is left) is not lost. savedAt: a health answer asked
   before a save may come back after it; it is not shown over the value just saved. */
const SET = {me: undefined, seen: false, saving: new Set(), savedAt: 0, now: null};
const SET_FIELD = {analyse_without_container: "#o_nocont", container_threshold: "#o_cthr"};
fetch("api/me", {cache: "no-store"}).then(r => r.ok ? r.json() : null).then(j => { SET.me = j; settingsUI(); })
  .catch(() => { SET.me = null; settingsUI(); });
const maySet = () => !SET.me || !SET.me.login || SET.me.role === "supervisor";
function settingsUI() {
  const known = SET.me !== undefined, may = maySet(), on = SET.seen && known && may;
  for (const [key, sel] of Object.entries(SET_FIELD)) $(sel).disabled = !on || SET.saving.has(key);
  $("#o_who").textContent = (known && !may ? "Set by a supervisor. " : "") + "From the scanner and from this screen. Kept by the service.";
}
function showSettings(d) {
  if (!d) return;
  SET.now = {no_container_analyse: d.no_container_analyse, container_threshold: d.container_threshold};
  if (typeof d.no_container_analyse === "boolean" && !SET.saving.has("analyse_without_container")) $("#o_nocont").checked = d.no_container_analyse;
  const t = $("#o_cthr");
  if (typeof d.container_threshold === "number" && document.activeElement !== t && !SET.saving.has("container_threshold"))
    t.value = d.container_threshold.toFixed(2);
  SET.seen = true; settingsUI();
}
async function saveSetting(key, value, said) {
  SET.saving.add(key); settingsUI();
  try {
    const r = await fetch("api/settings", {method: "PUT", headers: {"Content-Type": "application/json"}, body: JSON.stringify({[key]: value})});
    if (r.status === 401) { Ui.toLogin(); return; }
    let j = {}; try { j = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) throw new Error(j.detail || r.statusText || ("HTTP " + r.status));
    SET.saving.delete(key); SET.savedAt = Date.now(); showSettings(j); Ui.toast(said(j), "success");
  } catch (e) {
    SET.saving.delete(key); showSettings(SET.now); Ui.toast("The setting was not changed: " + e.message, "error");
  } finally { SET.saving.delete(key); settingsUI(); }
}
$("#o_nocont").onchange = () => saveSetting("analyse_without_container", $("#o_nocont").checked, j => j.no_container_analyse
  ? "From the next scan on, a scan without a container is analysed whole"
  : "From the next scan on, a scan without a container waits for the operator to select the region");
$("#o_cthr").onchange = () => {
  const t = $("#o_cthr"), v = Math.round(parseFloat(t.value) * 100) / 100;
  if (!(v >= +t.min && v <= +t.max)) { Ui.toast("The container threshold is a number from " + t.min + " to " + t.max, "error"); t.blur(); showSettings(SET.now); return; }
  if (SET.now && SET.now.container_threshold === v) { t.value = v.toFixed(2); return; }
  saveSetting("container_threshold", v, j => "Container threshold " + j.container_threshold.toFixed(2) + ", from the next scan on");
};
// Enter takes the typed threshold, as leaving the field does (the field saves on "change")
$("#o_cthr").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } };
window.addEventListener("ui-health", e => {
  const h = e.detail || {}, d = h.scan_defaults;
  if (d && Date.now() - SET.savedAt > 3000) showSettings(d);
  if (d && d.max_upload_mb > 0) maxUploadMb = d.max_upload_mb;
  const sc = h.scale && h.scale.x > 0 && h.scale.y > 0 ? {x: +h.scale.x, y: +h.scale.y} : null;
  if (JSON.stringify(sc) !== JSON.stringify(S.scale)) { S.scale = sc; draw(); rulerReadout(); }
});
async function submit(file, extra) {
  if (!file) return;
  const fd = new FormData(); fd.append("file", file);
  fd.set("segment", $("#o_segment").checked);
  // not sent: the service decides by its setting at the time of the scan (Options, "For every scan")
  if (extra && extra.no_container_analyse != null) fd.set("no_container_analyse", extra.no_container_analyse);
  X.form(fd, extra);
  // the open scan still needs its decision: it is not lost (Scans, Review next), and the operator is told so once
  const undecided = S.file && !S.running && !S.up && !REV.done() ? S.file : null;
  resetState(file.name, null); const seq = S.seq;
  if (undecided) Ui.toast(undecided + " has no decision yet: it waits in Scans (Review next)", "info");
  // the address no longer names the scan that was open: a reload must not bring it back as if nothing was sent,
  // and the screen must count as free again if this upload fails
  history.replaceState(null, "", location.pathname + location.search);
  const fail = text => { S.up = null; S.running = false; S.error = text; S.errorTitle = "Upload failed"; S.risk = "error"; $("#empty").textContent = "No picture for this scan."; render(); };
  if (maxUploadMb && file.size > maxUploadMb * 1048576) { fail("The file is larger than " + maxUploadMb + " MB (" + mb(file.size) + " MB). It was not sent."); return; }
  if (!file.size) { fail("The file is empty. It was not sent."); return; }
  S.up = {loaded: 0, total: file.size, t0: performance.now()}; S.stage = uploadText(); render();
  try {
    const j = await postJob(fd, (loaded, total) => { if (seq !== S.seq) return; S.up.loaded = loaded; S.up.total = total || S.up.total; S.stage = uploadText(); schedule(); });
    if (seq !== S.seq) return;
    S.up = null; S.stage = "Upload complete, starting the analysis…";
    S.rid = j.id; history.replaceState(null, "", "#" + j.id); follow(j.id); render();
  } catch (e) {
    if (seq !== S.seq) return;
    fail(e.message);
  }
}
// XMLHttpRequest instead of fetch: only it reports how much of the file has been sent. A new upload cancels one that
// is still being sent: the screen has moved on to the new file, and the old one must not become an analysis nobody sees
let XHR = null;
function postJob(fd, onProgress) {
  if (XHR) XHR.abort();
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest(); XHR = x; x.open("POST", "api/jobs");
    x.onloadend = () => { if (XHR === x) XHR = null; };
    x.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded, e.total); };
    x.onload = () => {
      let j = {}; try { j = JSON.parse(x.responseText || "{}"); } catch (e) { /* not JSON */ }
      if (x.status === 401) Ui.toLogin();     // the login has ended
      if (x.status >= 200 && x.status < 300) resolve(j); else reject(new Error(j.detail || x.statusText || ("HTTP " + x.status)));
    };
    x.onerror = () => reject(new Error("the upload failed (network error)"));
    x.onabort = () => reject(new Error("the upload was cancelled"));
    x.send(fd);
  });
}
function mb(n) { return (n / 1048576).toFixed(n < 10485760 ? 1 : 0); }
function uploadText() {
  const u = S.up; if (!u) return "";
  const pct = u.total ? Math.floor(100 * u.loaded / u.total) : 0, dt = (performance.now() - u.t0) / 1000;
  let t = "Uploading the scan… " + pct + "% · " + mb(u.loaded) + " / " + mb(u.total) + " MB";
  if (dt > 1 && u.loaded > 0) t += " · " + (u.loaded / 1048576 / dt).toFixed(1) + " MB/s";
  if (u.total && u.loaded >= u.total) t = "Upload complete, waiting for the server…";
  return t;
}
// A scan without a container analysed again in its own result, on its own picture: the whole frame, or the region the
// operator selected. The screen stays on the same scan and follows its analysis; no second scan is made.
async function analyseAgain(extra) {
  if (!S.rid || !S.noContainer || S.busyAgain) return;
  S.busyAgain = true; render();            // one click, one analysis
  const seq = S.seq, rid = S.rid, file = S.file, fd = new FormData();
  if (extra && extra.region) fd.set("region", extra.region.join(","));
  let j = {}, status = 0;
  try {
    const r = await fetch("api/results/" + encodeURIComponent(rid) + "/analyse", {method: "POST", body: fd});
    status = r.status;
    try { j = await r.json(); } catch (e) { /* not JSON */ }
  } catch (e) { j = {detail: "the service did not answer."}; }
  if (seq !== S.seq) return;               // another scan was opened meanwhile
  if (status === 401) { Ui.toLogin(); return; }
  if (status < 200 || status >= 300) {
    S.busyAgain = false; render();
    Ui.toast("The scan was not analysed: " + (j.detail || ("HTTP " + status)), "error"); return;
  }
  resetState(file, rid); S.againRun = rid; follow(rid); render();
}
function analyseAnyway() { analyseAgain({}); }
function analyseRegion() {
  const b = S.pick && S.pick.box; if (!pickOk(b)) return;
  analyseAgain({region: b.map(v => Math.round(v))});
}

// ---------- panels, options, file input, keys, drag and drop ----------
function setPanel(folded) {
  document.documentElement.classList.toggle("ui-panel-folded", folded);
  $("#panelbtn").setAttribute("aria-expanded", String(!folded));
  $("#panelbtn").title = (folded ? "Show" : "Fold") + " the panel ( ] )";
  try { localStorage.setItem("ui-panel", folded ? "folded" : "open"); } catch (e) { /* private window */ }
}
$("#panelbtn").onclick = () => setPanel(!document.documentElement.classList.contains("ui-panel-folded"));
setPanel(document.documentElement.classList.contains("ui-panel-folded"));
function toggleLevels(force) {
  const p = $("#levels"), open = force != null ? force : p.hidden;
  p.hidden = !open; $("#tb_levels").setAttribute("aria-expanded", String(open)); levelsUI();
}
window.addEventListener("he-themechange", () => { readColors(); buildCrops(); draw(); drawHist(); });
$("#pick").onclick = () => $("#file").click();
$("#file").onchange = () => { const f = $("#file").files[0]; $("#file").value = ""; if (f) submit(f); };
function closeOptions() { $("#optpop").hidden = true; $("#optbtn").setAttribute("aria-expanded", "false"); }
$("#optbtn").onclick = e => { e.stopPropagation(); const p = $("#optpop"); p.hidden = !p.hidden; $("#optbtn").setAttribute("aria-expanded", String(!p.hidden)); };
document.addEventListener("click", e => {
  if (!e.target.closest(".ui-opts")) closeOptions();
  if (!e.target.closest("#levels, #tb_levels")) { if (!$("#levels").hidden) toggleLevels(false); }
});
document.querySelectorAll(".ui-tool[data-mode]").forEach(b => { b.onclick = () => setMode(b.dataset.mode); });
$("#tb_levels").onclick = () => toggleLevels();
$("#tb_auto").onclick = $("#lv_auto").onclick = autoLevels;
$("#tb_invert").onclick = () => { L.invert = !L.invert; requestProcess(); };
$("#lv_invert").onchange = () => { L.invert = $("#lv_invert").checked; requestProcess(); };
$("#tb_sharp").onclick = () => { if (L.sharp) { L.sharpLast = L.sharp; L.sharp = 0; } else L.sharp = L.sharpLast || 50; requestProcess(); };
$("#tb_reset").onclick = $("#lv_reset").onclick = resetLevels;
["lv_bright", "lv_contrast"].forEach(id => { $("#" + id).oninput = () => { fromSliders(+$("#lv_bright").value, +$("#lv_contrast").value); requestProcess(); }; });
$("#lv_sharp").oninput = () => { L.sharp = +$("#lv_sharp").value; if (L.sharp) L.sharpLast = L.sharp; requestProcess(); };
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeOptions();
    if (POP) { closeMarkPop(); draw(); return; }
    if (S.pick && S.pick.anchor) { S.pick.anchor = null; S.pick.box = null; draw(); pickNote(); return; }
    if (S.pick) { cancelPick(); return; }
    if (!$("#levels").hidden) { toggleLevels(false); return; }
    if (S.ruler) { S.ruler = null; draw(); rulerReadout(); return; }
    if (S.mode !== "pan") { setMode("pan"); return; }
    if (S.view && !document.fullscreenElement) animateTo(null);
    return;
  }
  if (Ui.typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = Ui.keyName(e), slider = e.target && e.target.matches && e.target.matches("input[type=range]");
  if (k === "]") { if (!e.repeat) setPanel(!document.documentElement.classList.contains("ui-panel-folded")); return; }
  if (!S.img) return;
  if (k === "ArrowRight" || k === "ArrowLeft") { if (slider) return; stepFinding(k === "ArrowRight" ? 1 : -1); e.preventDefault(); }
  else if (k === "+" || k === "=") zoomCenter(1.6);
  else if (k === "-" || k === "_") zoomCenter(1 / 1.6);
  else if (e.repeat) return;      // a key held down repeats only the steps above: a switch would flicker, a verdict would run on
  else if (k === "0") animateTo(null);
  else if (k === "f") toggleFs();
  else if (k === "v") setMode("pan");
  else if (k === "l") setMode("ruler");
  else if (k === "m") setMode("mark");
  else if (k === "n") setMode("note");
  else if (k === "b") toggleLevels();
  else if (k === "a") autoLevels();
  else if (k === "i") { L.invert = !L.invert; requestProcess(); }
  else if (k === "s") $("#tb_sharp").click();
  else if (k === "r") resetLevels();
  else if (REV.key(e)) e.preventDefault();
});
["t_boxes", "t_cont", "t_marks"].forEach(id => { $("#" + id).onchange = draw; });
$("#z_full").onclick = () => animateTo(null); $("#z_in").onclick = () => zoomCenter(1.6); $("#z_out").onclick = () => zoomCenter(1 / 1.6);
$("#z_prev").onclick = () => stepFinding(-1); $("#z_next").onclick = () => stepFinding(1);
function toggleFs() { const v = $("#viewer"); if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen(); }
$("#z_fs").onclick = toggleFs;
let dragN = 0;
const dragsFile = e => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");   // not a text dragged inside the page
window.addEventListener("dragenter", e => { if (!dragsFile(e)) return; e.preventDefault(); dragN++; document.body.classList.add("ui-dragging"); });
window.addEventListener("dragover", e => { if (dragsFile(e)) e.preventDefault(); });
window.addEventListener("dragleave", e => { if (!dragsFile(e)) return; dragN = Math.max(0, dragN - 1); if (!dragN) document.body.classList.remove("ui-dragging"); });
window.addEventListener("drop", e => {
  if (!dragsFile(e)) return;
  e.preventDefault(); dragN = 0; document.body.classList.remove("ui-dragging");
  const f = e.dataTransfer.files[0]; if (f) submit(f);
});
if (window.ResizeObserver) new ResizeObserver(() => { layout(); draw(); }).observe($("#wrap"));
else window.addEventListener("resize", () => { layout(); draw(); });
function fromHash() { const h = hashId(); if (h && h !== S.rid) openResult(h); }
window.addEventListener("hashchange", fromHash);
window.ScanPage = {S, EVENTS, $, rel, box, tag, alpha, colors: () => C, resetState, handle, render, draw, buildCrops,
  select, zoomBox, zoomOut: () => animateTo(null), curView, scannerNext, pending: () => FEED.pending.find(x => x.rid !== S.rid) || null,
  add: x => Object.assign(X, x), review: x => Object.assign(REV, x)};
// the queue is asked first: a scan named in the address that is being analysed opens its live run at once, without
// looking for a saved result first (a reload during an analysis). A scan the first answer opened by itself is not
// opened twice.
Ui.ready(() => { S.running = false; levelsUI(); render(); const h = location.hash; pollFeed().finally(() => { if (location.hash === h) fromHash(); }); });
})();

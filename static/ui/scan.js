/* Scan screen: upload with progress, live analysis over SSE, a saved result opens from scan#<result id>,
   zoom and pan, the image tools, the ruler and its scale, the annotations the operator draws on the image.
   The scan fills the screen between the top bar and the bottom bar. The rails at its sides open two drawers over
   the image: the recent scans on the left (Q, scanlist.js) and the panel on the right ("]": Findings, Cargo,
   Notes, Details); Focus ("\") folds both. Overlays (the last button of the right rail) switch the findings, the
   annotations and the container outline on or off and make them fainter; while H is held they are all hidden.
   The image tools work on the scan's own grey levels:
     - a 16-bit scan comes with view16.bin: brightness, contrast, equalize, density and the readout use its 65,536
       levels; an 8-bit scan uses the 256 levels of view.jpg (the Levels box says which);
     - Brightness and Contrast (bottom bar) set a window of grey levels; Levels (B) shows the histogram, the sharpen
       amount and Auto (A: the window of what is on screen, 1-99 % of its levels);
     - Invert (I); Equalize (E: contrast limited adaptive histogram equalization over blocks of about 256 px, so
       very dark and very bright areas show their detail at the same time); Sharpen (S, unsharp mask); Colour map
       (C: dense dark blue, then blue, green, yellow, empty white); Density (D: amber where the level is under 3 % of
       the scale, where the X-ray could hardly pass through); Compare (K: a line to drag, the scan as scanned on its
       left, with the tools on its right); Reset (R);
     - Loupe (G): a magnifier that follows the mouse; the mouse wheel and a double click zoom; Fit (0).
   Modes of the pointer: Select (V) moves and selects (a finding clicked on the image opens its card on the right),
   Measure (L) between two points, Annotate (M) draws a box for a comment. Measure shows metres once the scan has a
   scale: a supervisor sets it with the button next to the line (Set scale: the size of the container, or the length
   of the line), or the service knows its pixel size (health.scale); else it shows pixels. The verdicts, the
   annotations, the notes, the decision and the scale of the scan are kept by review.js, loaded after this script
   (window.ScanPage.review below).
   Colours of the overlays come from the theme tokens and follow the theme; shortcuts are ignored while a form field
   has the focus; every URL is relative to the page.
   A scan from the scanner software starts with a "source" event (scan ID, TIFF name, time received, manifest); the
   bottom bar shows its scan number and time, Details shows the rest. While the screen is shown it asks for the queue
   of scans from the scanner every 3 s (GET api/queue): a scan whose analysis starts opens here by itself when the
   screen is free (no scan open, or the open one has its decision; nobody uploading, measuring or writing). Else it
   waits: a toast offers it, the top bar names it ("From the scanner"), and it opens by itself as soon as the
   operator decides on the open scan. A scan that still waits for the operator's decision is never replaced.
   No container found: the image offers "Select a region…" (the operator clicks two corners on the scan, the box
   following the pointer between the clicks, or drags a box; then "Analyse this region") and "Analyse the whole
   frame"; either analyses the scan's own picture again in its own result (POST api/results/<id>/analyse): the scan
   keeps its ID, 16-bit view, scanner data, notes and annotations, and waits for one decision. If that analysis
   fails, the scan stays as it was. The region is drawn as "Region selected by the operator". "Analyse the whole
   frame if no container is found" and the container threshold are settings of the service (Options, "For every
   scan"): a supervisor changes them, they apply to the scanner's scans too.
   Events of an analysis shown here: source, image, stage, container, progress (done, total), cargo, merged,
   done, error. A script loaded after this one can add to the screen through window.ScanPage (see X and REV below);
   the screen starts when every script of the page has run. Needs shell.js (window.Ui). */
(function () {
"use strict";
const $ = s => document.querySelector(s);
const esc = Ui.esc, TYPE = Ui.TYPE, root = document.documentElement;
const rel = u => String(u || "").replace(/^\/+/, "");      // the server sends /results/...; pages use relative URLs
const img = $("#scan"), ov = $("#ov");
const EMPTY_HTML = $("#empty").innerHTML;
const S = {seq: 0, rid: null, file: "", events: [], container: null, contScore: null, best: null, thr: null,
  findings: [], result: null, cargo: null, risk: null, running: false, done: 0, total: 0, urls: null, seconds: null,
  stage: "", es: null, instant: false, sel: null, hover: null, img: false, noContainer: null, error: null, errorTitle: "", again: false, loadError: "",
  missing: false, size: null, input: null, created: null,
  pending: false, view: null, av: null, cw: 0, ch: 0, dpr: 1, animSeq: 0, up: null, source: null,
  rawUrl: null, base: null, proc: null, gray: null, hist: null, eqData: null, mode: "pan", ruler: null, rulerBox: null, draft: null,
  scale: null, scanScale: null, opRegion: null, pick: null, busyAgain: false, againRun: null,
  loupe: false, ptr: null, cmp: false, cmpX: 0.5, hideAll: false, ovAlpha: 1, scaleOpen: false};
const MIN_REGION = 120;   // px each way, as the service checks it
const EVENTS = ["source", "image", "stage", "container", "progress", "cargo", "merged", "done", "error"];   // SSE names

// ---------- what a script loaded after this one adds (ScanPage.add); by default nothing ----------
const X = {
  reset() {},                 // a scan is opened or started: forget what was kept for the previous one
  event(ev) {},               // an event of the analysis, after this script has handled it
  result(j) {},               // result.json has been read
  draw(c, lw) {},             // on the canvas: above the container outline, under the findings; lw = one screen pixel
  frame() {},                 // a redraw asked for by an event is done
  caption() { return ""; },   // a line for Details
  cargo() { return ""; },     // HTML under the fields of Cargo
  render() {},                // the panel has been rendered
  form(fd, extra) {}          // the upload form, before it is sent
};
// ---------- the review (review.js, ScanPage.review): verdicts, annotations, notes, decision, scale ----------
const REV = {
  reset() {},                         // a scan is opened or started
  ready() {},                         // the analysis is finished and result.json is read: S.result, S.rid
  verdict(id) { return null; },       // "threat" | "false_alarm" | null: how a finding box is drawn
  note(id) { return ""; },            // the note on a finding, drawn under its box
  draw(c, lw) {},                     // the annotations, above the findings
  card(f) { return ""; },             // HTML at the end of a finding card: verdict buttons, who, note
  cards(el) {},                       // the finding cards are in the page: el = #findings
  place(kind, geom, text) {},         // the operator drew an annotation ("annotation", {box})
  cannotAnnotate() { return ""; },    // why the open scan cannot be annotated now ("" = it can)
  hit(p) { return null; },            // an annotation under the point (image pixels): its id
  pick(id) {},                        // the operator clicked an annotation on the image
  key(e) { return false; },           // a key the screen does not use; true = handled
  rendered() {},                      // the panel has been rendered
  waiting() {},                       // the scans that wait may have changed
  done() { return true; },            // the open scan needs nothing more from the operator: decided, or nothing to decide
  decided() { return false; },        // the open scan has its decision
  asking() { return false; },         // Clear, Suspect or Reopen is being confirmed (its dialog is open)
  canScale() { return false; },       // the scale of this scan can be kept (its review is read)
  setScale(value) { return Promise.resolve(null); }   // keep the scale of this scan; the review, or null
};

// ---------- colours of the theme (kit tokens); read again when the theme changes ----------
let C = {};
function readColors() {
  const cs = getComputedStyle(root), v = n => cs.getPropertyValue(n).trim();
  // white: the highlight of what is selected, in both themes; on: the words on a coloured label (dark on the bright
  // colours of the dark theme, white on the deep ones of the light theme); finding: what the analysis found at a high
  // risk, so red stays for a threat the operator confirmed
  C = {red: v("--he-color-state-red"), amber: v("--he-color-state-amber"), blue: v("--he-color-state-blue"),
       green: v("--he-color-state-green"), gray: v("--he-color-state-gray"), accent: v("--he-color-accent"),
       bg: v("--he-color-bg"), white: "#FFFFFF", on: v("--he-color-on-state"), text: v("--he-color-text"), muted: v("--he-color-text-muted"),
       surface: v("--he-color-surface"), border: v("--he-color-border"), finding: v("--ui-color-finding") || v("--he-color-state-amber")};
}
function sevColor(s) { return s === "high" || s === "critical" ? C.finding : s === "low" ? C.blue : C.amber; }
function rgbOf(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex || "");
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
}
function alpha(hex, a) { const c = rgbOf(hex); return c ? "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")" : hex; }
readColors();

// ---------- state ----------
function resetState(file, rid) {
  if (S.es) { S.es.close(); S.es = null; }
  Object.assign(S, {seq: S.seq + 1, rid: rid || null, file: file || "", events: [], container: null, contScore: null,
    best: null, thr: null, findings: [], result: null, cargo: null, risk: null, running: true, done: 0, total: 0,
    urls: null, seconds: null, stage: "", sel: null, hover: null, img: false, noContainer: null, error: null, errorTitle: "", again: false, loadError: "",
    missing: false, size: null, input: null, created: null,
    up: null, source: null, rawUrl: null, base: null, proc: null, gray: null, hist: null, eqData: null, ruler: null, rulerBox: null, draft: null,
    scanScale: null, opRegion: null, pick: null, busyAgain: false, againRun: null, cmp: false});
  if (S.mode === "region") setMode("pan");
  Object.assign(L, {lo: 0, hi: 255, max: 255, invert: false, sharp: 0, eq: false, cmap: false, density: false});   // every scan opens as scanned
  X.reset(); REV.reset(); closeMarkPop(); closeScalePop();
  img.removeAttribute("src"); ov.hidden = true; $("#zbadge").hidden = true; $("#readout").hidden = true;
  S.view = null; S.av = null;
  $("#emptybox").hidden = false; $("#empty").textContent = "Loading…";
  levelsUI(); render(); announce("ui-scan-open");
}
// the list of recent scans (scanlist.js) follows: which scan is open, and that the list may have changed
function announce(name) { window.dispatchEvent(new Event(name)); }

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
      if (!S.instant) announce("ui-scans-changed");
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
// screen says so (S.loadError, with "Try again"): without the result the scan cannot be reviewed.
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
  if (j.created) S.created = j.created;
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
    S.img = true; ov.hidden = false; $("#emptybox").hidden = true; $("#zbadge").hidden = false;
    layout();
    if (!S.base) base8();
    if (S.rawUrl) loadRaw(S.rawUrl, seq);
    process(); render(); draw(); zoomUI(); levelsUI();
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
  S.base = b; S.gray = null; S.eqData = null;
  const bins = 128, hist = new Uint32Array(bins), k = bins / (b.max + 1), d = b.data, step = d.length > 4e6 ? 3 : 1;
  for (let i = 0; i < d.length; i += step) hist[(d[i] * k) | 0]++;
  S.hist = hist;
  if (L.max !== b.max) { L.lo = 0; L.hi = b.max; L.max = b.max; }
}

// ---------- the image tools ----------
const L = {lo: 0, hi: 255, max: 255, invert: false, sharp: 0, sharpLast: 50, eq: false, cmap: false, density: false};
const DENSITY = 0.03;     // of the scale of grey levels: at or below it the X-ray could hardly pass through
const levelsMoved = () => L.lo !== 0 || L.hi !== L.max;
function toolsOn() { return levelsMoved() || L.invert || L.sharp > 0 || L.eq || L.cmap || L.density; }
function isPlain() { return S.base && S.base.bits === 8 && !toolsOn(); }
let procQueued = false;
function requestProcess() {
  levelsUI();      // the buttons answer at once (Compare opens as soon as a tool is on); the image follows next frame
  if (procQueued) return; procQueued = true;
  requestAnimationFrame(() => { procQueued = false; process(); buildCrops(); draw(); levelsUI(); });
}
function process() {
  const B = S.base;
  if (!B || isPlain()) { S.proc = null; return; }
  const {w, h, max} = B, n = w * h, raw = B.data, data = L.eq ? equalized(B) : raw;
  const lut = new Uint8Array(max + 1), span = Math.max(1e-6, L.hi - L.lo);
  for (let v = 0; v <= max; v++) { let t = (v - L.lo) / span; t = t < 0 ? 0 : t > 1 ? 1 : t; const g = Math.round(t * 255); lut[v] = L.invert ? 255 - g : g; }
  let g = S.gray && S.gray.length === n ? S.gray : (S.gray = new Uint8ClampedArray(n));
  for (let i = 0; i < n; i++) g[i] = lut[data[i]];
  if (L.sharp > 0) g = sharpen(g, w, h, L.sharp / 100 * 2);
  const pal = L.cmap ? colourMap() : grey(), dense = L.density ? amberOver(pal) : null, limit = Math.floor(DENSITY * max);
  const cv = S.proc && S.proc.width === w && S.proc.height === h ? S.proc : document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d"), id = c.createImageData(w, h), u = new Uint32Array(id.data.buffer);
  if (dense) for (let i = 0; i < n; i++) u[i] = (raw[i] <= limit ? dense : pal)[g[i]];
  else for (let i = 0; i < n; i++) u[i] = pal[g[i]];
  c.putImageData(id, 0, 0); S.proc = cv;
}
const px32 = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;   // one pixel of ImageData as Uint32 (little-endian)
let GREY = null, CMAP = null;
function grey() {
  if (!GREY) { GREY = new Uint32Array(256); for (let v = 0; v < 256; v++) GREY[v] = px32(v, v, v); }
  return GREY;
}
// Colour map: from the densest (dark) to empty space (bright)
const CMAP_STOPS = [[0, [11, 18, 74]], [0.16, [24, 56, 160]], [0.34, [30, 120, 190]], [0.5, [34, 160, 140]],
                    [0.66, [124, 196, 80]], [0.8, [232, 216, 96]], [0.92, [250, 242, 206]], [1, [255, 255, 255]]];
function colourMap() {
  if (CMAP) return CMAP;
  CMAP = new Uint32Array(256);
  for (let v = 0; v < 256; v++) {
    const t = v / 255; let i = 1; while (i < CMAP_STOPS.length - 1 && CMAP_STOPS[i][0] < t) i++;
    const [t0, a] = CMAP_STOPS[i - 1], [t1, b] = CMAP_STOPS[i], f = (t - t0) / Math.max(1e-6, t1 - t0);
    CMAP[v] = px32(...[0, 1, 2].map(k => Math.round(a[k] + (b[k] - a[k]) * f)));
  }
  return CMAP;
}
function amberOver(pal) {   // the palette with the amber of the theme laid over it
  const am = rgbOf(C.amber) || [240, 169, 57], out = new Uint32Array(256), k = 0.62;
  for (let v = 0; v < 256; v++) {
    const p = pal[v], r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255;
    out[v] = px32(Math.round(r + (am[0] - r) * k), Math.round(g + (am[1] - g) * k), Math.round(b + (am[2] - b) * k));
  }
  return out;
}
/* Equalize: contrast limited adaptive histogram equalization. The scan is cut into blocks of about 256 px; each block
   gets a mapping of its grey levels (its histogram clipped at CLIP times the mean, the excess spread over every level,
   then summed), and every pixel takes the mapping of the four nearest block centres, weighted by its distance to
   them. The result keeps the scale of the scan (0…65,535 or 0…255), so Brightness and Contrast still apply to it.
   Worked out once per scan. */
const CLIP = 3;
function equalized(B) {
  if (S.eqData && S.eqData.base === B) return S.eqData.data;
  const {w, h, data, max} = B, bins = max > 255 ? 1024 : 256, shift = max > 255 ? 6 : 0;
  const nx = Math.max(1, Math.round(w / 256)), ny = Math.max(1, Math.round(h / 256)), bw = w / nx, bh = h / ny;
  const maps = new Float32Array(nx * ny * bins), hist = new Float64Array(bins);
  for (let by = 0; by < ny; by++) for (let bx = 0; bx < nx; bx++) {
    hist.fill(0);
    const x0 = Math.round(bx * bw), x1 = Math.round((bx + 1) * bw), y0 = Math.round(by * bh), y1 = Math.round((by + 1) * bh);
    for (let y = y0; y < y1; y++) { const o = y * w; for (let x = x0; x < x1; x++) hist[data[o + x] >> shift]++; }
    const count = Math.max(1, (x1 - x0) * (y1 - y0)), limit = Math.max(1, CLIP * count / bins);
    let excess = 0;
    for (let i = 0; i < bins; i++) if (hist[i] > limit) { excess += hist[i] - limit; hist[i] = limit; }
    const add = excess / bins, m = (by * nx + bx) * bins;
    let acc = 0;
    for (let i = 0; i < bins; i++) { acc += hist[i] + add; maps[m + i] = Math.min(max, acc / count * max); }
  }
  const cell = (pos, size, n) => {   // the two block centres around a position and the weight of the second
    let f = (pos + 0.5) / size - 0.5, a = Math.floor(f), t = f - a;
    if (a < 0) { a = 0; t = 0; } else if (a >= n - 1) { a = n - 1; t = 0; }
    return [a, Math.min(a + 1, n - 1), t];
  };
  const xa = new Int32Array(w), xb = new Int32Array(w), xt = new Float32Array(w);
  for (let x = 0; x < w; x++) { const [a, b, t] = cell(x, bw, nx); xa[x] = a * bins; xb[x] = b * bins; xt[x] = t; }
  const out = max > 255 ? new Uint16Array(w * h) : new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const [ya, yb, ty] = cell(y, bh, ny), ra = ya * nx * bins, rb = yb * nx * bins, o = y * w;
    for (let x = 0; x < w; x++) {
      const v = data[o + x] >> shift, t = xt[x];
      const top = maps[ra + xa[x] + v] * (1 - t) + maps[ra + xb[x] + v] * t;
      const bot = maps[rb + xa[x] + v] * (1 - t) + maps[rb + xb[x] + v] * t;
      out[o + x] = top + (bot - top) * ty;
    }
  }
  S.eqData = {base: B, data: out};
  return out;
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
function source() { return S.proc || img; }   // what is drawn: the scan with the tools, or view.jpg as it is
// brightness −100…100 and contrast 0…100 <-> the window [lo, hi] of grey levels
function fromSliders(b, k) { const max = L.max, w = max * Math.pow(2, -k / 12.5), c = max * (0.5 - b / 200); L.lo = c - w / 2; L.hi = c + w / 2; }
function toSliders() {
  const max = L.max, w = Math.max(1e-6, L.hi - L.lo), c = (L.lo + L.hi) / 2;
  return {b: Math.round(Math.min(100, Math.max(-100, (0.5 - c / max) * 200))), k: Math.round(Math.min(100, Math.max(0, -12.5 * Math.log2(w / max))))};
}
function autoLevels() {   // 1 % and 99 % of the grey levels of what is on screen
  const B = S.base; if (!B) return;
  const v = curView(), ins = insets(), px = v.w / Math.max(1, S.cw);    // what is on screen: the part the drawers leave free
  const x0 = Math.max(0, Math.floor(v.x + ins.l * px)), y0 = Math.max(0, Math.floor(v.y));
  const x1 = Math.min(B.w, Math.ceil(v.x + v.w - ins.r * px)), y1 = Math.min(B.h, Math.ceil(v.y + v.h));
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
function resetLevels() {
  Object.assign(L, {lo: 0, hi: L.max, invert: false, sharp: 0, eq: false, cmap: false, density: false}); S.cmp = false;
  requestProcess();
}
function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
function modeText() {
  const on = [[L.cmap, "Colour map"], [L.eq, "Equalized"], [L.invert, "Inverted"], [L.density, "Density"], [L.sharp > 0, "Sharpened"],
    [levelsMoved(), "Levels"]].filter(x => x[0]).map(x => x[1]);
  return on.length ? on.join(" · ") : "As scanned";
}
function levelsUI() {
  const has = !!S.base, s = toSliders();
  $("#lv_src").textContent = !has ? "no image" : S.base.bits === 16 ? "16-bit · 65,536 levels" : "8-bit · 256 levels";
  $("#lv_bright").value = s.b; $("#lv_bright_v").textContent = s.b;
  $("#lv_contrast").value = s.k; $("#lv_contrast_v").textContent = s.k;
  $("#lv_sharp").value = L.sharp; $("#lv_sharp_v").textContent = L.sharp;
  $("#lv_invert").checked = L.invert;
  $("#lv_win").textContent = has ? "Shown: levels " + fmt(Math.max(0, L.lo)) + " – " + fmt(Math.min(L.max, L.hi)) + " of 0 – " + fmt(L.max) : "";
  ["tb_levels", "tb_invert", "tb_equalize", "tb_sharp", "tb_cmap", "tb_density", "tb_reset", "lv_auto", "lv_reset", "lv_bright", "lv_contrast", "lv_sharp"]
    .forEach(id => { $("#" + id).disabled = !has; });
  const press = (id, v) => { const b = $("#" + id); b.classList.toggle("is-on", v); b.setAttribute("aria-pressed", String(v)); };
  press("tb_invert", L.invert); press("tb_sharp", L.sharp > 0); press("tb_equalize", L.eq); press("tb_cmap", L.cmap); press("tb_density", L.density);
  if (S.cmp && !toolsOn()) S.cmp = false;
  $("#tb_compare").disabled = !has || !toolsOn(); press("tb_compare", S.cmp);
  $("#tb_levels").classList.toggle("is-on", !$("#levels").hidden);
  $("#tb_reset").classList.toggle("ui-tool--dirty", has && toolsOn());
  $("#z_mode").textContent = modeText();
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
// a label above a box (below it when there is no room); returns where it was drawn
function tag(c, b, text, col, lw, darkText) {
  c.font = "600 " + (12 * lw) + "px " + getComputedStyle(document.body).fontFamily;
  const w = c.measureText(text).width + 8 * lw, h = 17 * lw;
  let y = b[1] - h - 2 * lw; if (y < curView().y) y = b[3] + 2 * lw;
  c.fillStyle = col; c.fillRect(b[0], y, w, h);
  c.fillStyle = darkText ? "#000" : C.on; c.fillText(text, b[0] + 4 * lw, y + 12.5 * lw);
  return y;
}
// the note of a finding, under its box (below its label when the label is there): one line cut to the width of the
// box; open (the selected finding or the one under the pointer) the whole note, up to 8 lines, drawn over the rest
function noteTag(c, b, text, lw, open, below) {
  const t = String(text).replace(/\s+/g, " ").trim(), v = curView(), pad = 28 * lw, lh = 16 * lw;
  c.font = "500 " + (12 * lw) + "px " + getComputedStyle(document.body).fontFamily;
  const room = open ? Math.min(300 * lw, v.w - pad - 16 * lw) : b[2] - b[0] + 2 * lw - pad;
  const lines = open ? wrapText(c, t, room, 8) : room >= 40 * lw ? [fitText(c, t, room, false)] : [];
  const tw = lines.reduce((m, ln) => Math.max(m, c.measureText(ln).width), 0);
  const w = lines.length ? tw + pad : 25 * lw, h = Math.max(1, lines.length) * lh + 5 * lw;
  let x = b[0] - lw, y = b[3] + (below ? 21 : 3) * lw;
  if (y + h > v.y + v.h) {
    if (open) y = Math.max(v.y, b[1] - h - 21 * lw); else { x = b[2] + 4 * lw; y = b[1]; }
  }
  if (x + w > v.x + v.w) x = Math.max(v.x, v.x + v.w - w);
  c.fillStyle = alpha(C.surface, open ? 0.97 : 0.92); c.fillRect(x, y, w, h);
  c.strokeStyle = C.accent; c.lineWidth = (open ? 1.5 : 1) * lw; c.strokeRect(x, y, w, h);
  const ix = x + 7 * lw, iy = y + 5.5 * lw;     // a speech bubble: a note
  c.fillStyle = C.accent; c.beginPath();
  c.moveTo(ix, iy); c.lineTo(ix + 11 * lw, iy); c.lineTo(ix + 11 * lw, iy + 7 * lw); c.lineTo(ix + 4 * lw, iy + 7 * lw);
  c.lineTo(ix, iy + 10.5 * lw); c.closePath(); c.fill();
  c.fillStyle = C.text; lines.forEach((ln, i) => c.fillText(ln, x + 23 * lw, y + 14.5 * lw + i * lh));
}
function fitText(c, s, maxW, more) {
  if (!more && c.measureText(s).width <= maxW) return s;
  let t = s; while (t.length > 1 && c.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t.trimEnd() + "…";
}
function wrapText(c, text, maxW, maxLines) {
  const lines = []; let cur = "";
  text.split(" ").forEach(w => {
    const t = cur ? cur + " " + w : w;
    if (!cur || c.measureText(t).width <= maxW) cur = t; else { lines.push(cur); cur = w; }
  });
  if (cur) lines.push(cur);
  const more = lines.length > maxLines; if (more) lines.length = maxLines;
  return lines.map((ln, i) => fitText(c, ln, maxW, more && i === lines.length - 1));
}
function clip(t, n) { t = String(t || "").replace(/\s+/g, " "); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
function findingTag(f) { return "#" + f.id + " · " + (TYPE[f.type] || f.category || "") + " " + Math.round((f.confidence || 0) * 100) + "%"; }
let drawQueued = false;
function drawSoon() { if (drawQueued) return; drawQueued = true; requestAnimationFrame(() => { drawQueued = false; draw(); }); }
function draw() {
  if (S.instant || !S.img || !S.cw || !S.ch) return;
  const c = ov.getContext("2d"), dpr = S.dpr || 1;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = C.bg; c.fillRect(0, 0, ov.width, ov.height);
  const v = curView(), s = S.cw / v.w, k = s * dpr;
  c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k);
  const lw = 1 / s; c.imageSmoothingEnabled = s < 2; c.imageSmoothingQuality = "high";
  const split = S.cmp && S.proc;
  if (split) {   // Compare: the scan as scanned, and right of the line the scan with the tools
    c.drawImage(img, 0, 0);
    const sx = v.x + S.cmpX * v.w;
    c.save(); c.beginPath(); c.rect(sx, v.y - 1, v.x + v.w - sx + 1, v.h + 2); c.clip(); c.drawImage(S.proc, 0, 0); c.restore();
  } else c.drawImage(source(), 0, 0);
  const show = !S.hideAll;
  c.globalAlpha = S.ovAlpha;
  if ((show && $("#t_cont").checked || S.scaleOpen) && S.container) {
    c.strokeStyle = S.scaleOpen ? C.accent : C.blue; c.lineWidth = (S.scaleOpen ? 3 : 1.5) * lw;
    c.setLineDash([8 * lw, 6 * lw]); box(c, S.container); c.stroke(); c.setLineDash([]);
  }
  if (show && $("#t_cont").checked && S.opRegion) {
    c.strokeStyle = C.accent; c.lineWidth = 2 * lw; c.setLineDash([10 * lw, 6 * lw]); box(c, S.opRegion); c.stroke(); c.setLineDash([]);
    tag(c, S.opRegion, "Region selected by the operator", C.accent, lw);
  }
  if (show) X.draw(c, lw);
  // The selected finding and the one under the pointer are drawn last, over the others, and only they carry the full
  // label: the others their number, so the labels of findings close together do not cover each other.
  const onTop = f => (S.sel === f.id ? 2 : S.hover === f.id ? 1 : 0), below = {};
  if (show && $("#t_boxes").checked) S.findings.slice().sort((a, b) => onTop(a) - onTop(b)).forEach(f => {
    const b = f.bbox_full, sel = S.sel === f.id, hov = !sel && S.hover === f.id, vd = REV.verdict(f.id);
    const col = vd === "false_alarm" ? C.gray : vd === "threat" ? C.red : sevColor(f.severity);
    if (sel) { c.fillStyle = alpha(col, 0.18); box(c, b); c.fill(); }
    if (sel || hov) { c.strokeStyle = C.white; c.lineWidth = (sel ? 6 : 4.5) * lw; box(c, b); c.stroke(); }
    c.strokeStyle = col; c.lineWidth = (vd === "threat" ? 3.5 : sel || hov ? 3.5 : vd === "false_alarm" ? 1.5 : 2.5) * lw;
    if (vd === "false_alarm") c.setLineDash([6 * lw, 5 * lw]);
    box(c, b); c.stroke(); c.setLineDash([]);
    const text = !(sel || hov) ? "#" + f.id : vd === "threat" ? "#" + f.id + " · Threat"
      : vd === "false_alarm" ? "#" + f.id + " · False alarm" : findingTag(f);
    below[f.id] = tag(c, b, text, sel ? C.white : col, lw, sel) > b[3];
  });
  // the notes of the findings: one line each, then the annotations, then the whole note of the selected one on top
  const notes = open => { if (show && $("#t_boxes").checked) S.findings.forEach(f => {
    const t = REV.note(f.id); if (t && open === onTop(f) > 0) noteTag(c, f.bbox_full, t, lw, open, below[f.id]);
  }); };
  notes(false);
  if (show && $("#t_marks").checked) REV.draw(c, lw);
  notes(true);
  c.globalAlpha = 1;
  drawRuler(c, lw);
  drawDraft(c, lw);
  drawPick(c, lw);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);             // screen pixels from here
  if (split) drawSplit(c);
  if (S.loupe && S.ptr) drawLoupe(c, v, s);
  placeOnImage(v, s);
}
function drawSplit(c) {
  const x = Math.round(S.cmpX * S.cw) + 0.5, y = S.ch / 2;
  c.strokeStyle = C.accent; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, S.ch); c.stroke();
  c.fillStyle = C.surface; c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = C.text; c.font = "700 13px " + getComputedStyle(document.body).fontFamily; c.textAlign = "center";
  c.fillText("‹ ›", x, y + 4.5); c.textAlign = "left";
}
function drawLoupe(c, v, s) {   // a circle that shows three times closer what is under the pointer
  const p = S.ptr, r = 95, z = 3, dpr = S.dpr || 1, ix = v.x + p.x / s, iy = v.y + p.y / s, k = s * z;
  const src = S.cmp && S.proc && p.x < S.cmpX * S.cw ? img : source();
  c.save();
  c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = C.bg; c.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
  c.setTransform(k * dpr, 0, 0, k * dpr, (p.x - ix * k) * dpr, (p.y - iy * k) * dpr);
  c.imageSmoothingEnabled = k < 2; c.drawImage(src, 0, 0);
  c.restore();
  c.strokeStyle = C.accent; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = alpha(C.accent, 0.7); c.lineWidth = 1; c.beginPath();
  c.moveTo(p.x - 8, p.y); c.lineTo(p.x + 8, p.y); c.moveTo(p.x, p.y - 8); c.lineTo(p.x, p.y + 8); c.stroke();
}
// what follows the view on the image: the labels of Compare, the button of the ruler, the scale bar
function placeOnImage(v, s) {
  const lab = $("#cmp_labels"), on = S.cmp && !!S.proc;
  lab.hidden = !on; if (on) lab.style.left = (S.cmpX * S.cw) + "px";
  const rb = $("#rulerbtn"), r = S.ruler, show = !!(r && !r.live && S.rulerBox && maySet());
  rb.hidden = !show;
  if (show) {
    rb.textContent = scaleNow() ? "Change scale" : "Set scale";
    const bx = S.rulerBox;
    rb.style.left = Math.min(S.cw - 110, bx.x + bx.w + 6) + "px"; rb.style.top = Math.max(4, bx.y - 4) + "px";
  }
  scaleBar(s);
}
// the scale of the scan in millimetres per pixel: the one set on this scan, else the pixel size of the service
function scaleNow() {
  return S.scanScale ? {x: S.scanScale.x * 1000, y: S.scanScale.y * 1000, own: true} : S.scale;
}
function fmtLen(mm) { return mm >= 1000 ? (mm / 1000).toFixed(2) + " m" : mm >= 100 ? (mm / 10).toFixed(1) + " cm" : mm.toFixed(0) + " mm"; }
function scaleBar(s) {
  const sc = scaleNow(), bar = $("#scalebar");
  bar.hidden = !sc || !S.img;
  if (bar.hidden) return;
  const perPx = sc.x / s, want = 110 * perPx, p = Math.pow(10, Math.floor(Math.log10(want)));
  const nice = [1, 2, 5].map(m => m * p).filter(m => m <= want).pop() || p;
  $("#sb_line").style.width = Math.round(nice / perPx) + "px";
  $("#sb_text").textContent = nice >= 1000 ? nice / 1000 + " m" : nice >= 10 ? nice / 10 + " cm" : nice + " mm";
}

// ---------- view: the whole scan or a zoomed window, in image pixels ----------
let DRAG = null;
function nat() { return {nw: img.naturalWidth || 1, nh: img.naturalHeight || 1}; }
// the whole scan, fitted into the part of the image area the drawers leave free and centred there
function fullView() {
  const {nw, nh} = nat(), ins = insets(), fw = Math.max(120, S.cw - ins.l - ins.r), H = Math.max(1, S.ch);
  const s = Math.min(fw / (nw * 1.02), H / (nh * 1.02)), w = Math.max(1, S.cw) / s, h = H / s;
  return {x: nw / 2 - (ins.l + fw / 2) / s, y: (nh - h) / 2, w, h};
}
function fitAspect(v) {
  const a = S.cw / Math.max(1, S.ch), cx = v.x + v.w / 2, cy = v.y + v.h / 2;
  let w = v.w, h = v.h; if (w / h > a) h = w / a; else w = h * a;
  return {x: cx - w / 2, y: cy - h / 2, w, h};
}
// a zoomed view stays on the scan: what the drawers leave free (l … r of it, in image pixels) does not pan off the scan
function clampV(v) {
  if (!v) return null;
  const {nw, nh} = nat(), f = fullView(); v = fitAspect(v);
  if (v.w >= f.w * 0.98) return null;
  const ins = insets(), k = v.w / Math.max(1, S.cw), l = ins.l * k, r = ins.r * k;
  const x = v.w - l - r < nw ? Math.min(Math.max(v.x, -l), nw - v.w + r) : (nw - v.w - l + r) / 2;
  const y = v.h < nh ? Math.min(Math.max(v.y, 0), nh - v.h) : (nh - v.h) / 2;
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
// the drawers that are open cover the image at its sides (screen pixels)
function insets() {
  return {l: root.classList.contains("ui-scans-open") ? $("#scansdrawer").offsetWidth : 0,
          r: root.classList.contains("ui-panel-folded") ? 0 : $("#panel").offsetWidth};
}
// zoom to a box, and put it in the middle of what the drawers leave free
function zoomBox(b, factor) {
  const side = Math.max(180, (factor || 3) * Math.max(b[2] - b[0], b[3] - b[1]));
  const v = fitAspect({x: 0, y: 0, w: side, h: side}), ins = insets(), shift = (ins.l - ins.r) / 2 * v.w / Math.max(1, S.cw);
  animateTo(clampV({x: (b[0] + b[2]) / 2 - shift - v.w / 2, y: (b[1] + b[3]) / 2 - v.h / 2, w: v.w, h: v.h}));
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
  select(ids[i], true, true, true);
}
function toImg(ox, oy) { const v = curView(), s = S.cw / v.w; return {x: v.x + ox / s, y: v.y + oy / s}; }
function hitFinding(p) {
  if (!$("#t_boxes").checked || S.hideAll) return null;
  const v = curView(), tol = 6 * v.w / S.cw;
  for (const f of S.findings) { const b = f.bbox_full; if (p.x >= b[0] - tol && p.x <= b[2] + tol && p.y >= b[1] - tol && p.y <= b[3] + tol) return f.id; }
  return null;
}
function zoomUI() {
  const n = S.findings.length, i = S.findings.findIndex(x => x.id === S.sel);
  $("#z_which_label").textContent = i < 0 ? "Findings" : "Finding";
  $("#z_which").textContent = !n ? (S.result ? "0" : "") : i < 0 ? String(n) : (i + 1) + " of " + n;
  $("#z_prev").disabled = $("#z_next").disabled = !n;
  if (!S.img) { $("#z_full").disabled = true; return; }
  const f = fullView(), v = curView();
  $("#z_full").disabled = !S.view; $("#z_lvl").textContent = "×" + (f.w / v.w).toFixed(f.w / v.w < 10 ? 1 : 0);
  ov.classList.toggle("zoomed", !!S.view);
}
// the crop of each finding card, from what is drawn (so it follows the tools)
function buildCrops() {
  if (!S.img) return;
  const nw = img.naturalWidth, nh = img.naturalHeight, dpr = window.devicePixelRatio || 1, src = source();
  document.querySelectorAll("#findings canvas.ui-find__crop").forEach(cv => {
    const f = S.findings.find(x => x.id === +cv.dataset.id); if (!f) return;
    const cs = cv.clientWidth || 46, b = f.bbox_full, bw = b[2] - b[0], bh = b[3] - b[1];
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
// a finding becomes the selected one; open: its card opens in the panel
function select(id, scroll, zoom, open) {
  S.sel = id; if (zoom) zoomFinding(id);
  if (open && id != null) openPanel("findings");
  draw(); zoomUI();
  document.querySelectorAll("#findings .ui-find").forEach(e => e.classList.toggle("is-selected", +e.dataset.id === id));
  if (scroll) {
    const e = document.querySelector('#findings .ui-find[data-id="' + id + '"]'); if (e) e.scrollIntoView({block: "nearest", behavior: "smooth"});
  }
}

// ---------- the pointer: Select, Measure, Annotate ----------
const MODES = {pan: "Select", ruler: "Measure", mark: "Annotate", region: "Region"};   // region: no tool button
function setMode(m) {
  if (!MODES[m]) return;
  if (m !== "region" && S.pick) { S.pick = null; render(); }     // another tool ends the selection of a region
  S.mode = m; closeMarkPop();
  document.querySelectorAll(".ui-tool[data-mode]").forEach(b => { const on = b.dataset.mode === m; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
  ov.dataset.mode = m;
  if (m !== "ruler" && S.ruler && S.ruler.live) S.ruler = null;
  draw();
}
function setLoupe(on) {
  S.loupe = on; ov.classList.toggle("loupe", on);
  $("#tb_loupe").classList.toggle("is-on", on); $("#tb_loupe").setAttribute("aria-pressed", String(on));
  draw();
}
function rulerText(r, scale) {         // scale: millimetres per pixel to read it with, else the scale now
  const dx = r.b.x - r.a.x, dy = r.b.y - r.a.y, px = Math.hypot(dx, dy), sc = scale || scaleNow();
  if (!sc) return {main: fmt(px) + " px", note: ""};
  return {main: fmtLen(Math.hypot(dx * sc.x, dy * sc.y)), note: fmt(px) + " px"};
}
function drawRuler(c, lw) {
  const r = S.ruler; S.rulerBox = null; if (!r) return;
  const ang = Math.atan2(r.b.y - r.a.y, r.b.x - r.a.x), nx = -Math.sin(ang) * 7 * lw, ny = Math.cos(ang) * 7 * lw;
  c.lineCap = "round";
  [[C.bg, 5], [C.accent, 2.5]].forEach(([col, w]) => {
    c.strokeStyle = col; c.lineWidth = w * lw; c.beginPath();
    c.moveTo(r.a.x, r.a.y); c.lineTo(r.b.x, r.b.y);
    c.moveTo(r.a.x - nx, r.a.y - ny); c.lineTo(r.a.x + nx, r.a.y + ny);
    c.moveTo(r.b.x - nx, r.b.y - ny); c.lineTo(r.b.x + nx, r.b.y + ny); c.stroke();
  });
  const t = rulerText(r), mx = (r.a.x + r.b.x) / 2, my = (r.a.y + r.b.y) / 2;
  c.font = "600 " + (13 * lw) + "px " + getComputedStyle(document.body).fontFamily;
  const label = t.main + (t.note ? "  ·  " + t.note : ""), w = c.measureText(label).width + 12 * lw, h = 20 * lw;
  c.fillStyle = alpha(C.surface, 0.94); c.fillRect(mx - w / 2, my - h - 10 * lw, w, h);
  c.strokeStyle = C.accent; c.lineWidth = 1 * lw; c.strokeRect(mx - w / 2, my - h - 10 * lw, w, h);
  c.fillStyle = C.text; c.fillText(label, mx - w / 2 + 6 * lw, my - 10 * lw - 5.5 * lw);
  c.lineCap = "butt";
  const v = curView(), s = S.cw / v.w;    // where the label is on the screen, for the button next to it
  S.rulerBox = {x: (mx - w / 2 - v.x) * s, y: (my - h - 10 * lw - v.y) * s, w: w * s, h: h * s};
}
function drawDraft(c, lw) {
  const d = S.draft; if (!d) return;
  c.strokeStyle = C.accent; c.fillStyle = alpha(C.accent, 0.14); c.lineWidth = 2 * lw; c.setLineDash([7 * lw, 5 * lw]);
  if (d.box) { box(c, d.box); c.fill(); c.stroke(); }
  c.setLineDash([]);
}
// the region the operator is selecting in a scan without a container: what lies outside it is dimmed
function drawPick(c, lw) {
  const b = S.pick && S.pick.box; if (!b) return;
  const {nw, nh} = nat(), ok = b[2] - b[0] >= MIN_REGION && b[3] - b[1] >= MIN_REGION;
  c.fillStyle = "rgba(0, 0, 0, 0.45)"; c.beginPath(); c.rect(0, 0, nw, nh); c.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.fill("evenodd");
  c.strokeStyle = ok ? C.accent : C.amber; c.lineWidth = 2 * lw; c.setLineDash([8 * lw, 5 * lw]); box(c, b); c.stroke(); c.setLineDash([]);
  tag(c, b, Math.round(b[2] - b[0]) + " × " + Math.round(b[3] - b[1]) + " px" + (ok ? "" : " · too small"), ok ? C.accent : C.amber, lw);
}
const pickOk = b => !!b && b[2] - b[0] >= MIN_REGION && b[3] - b[1] >= MIN_REGION;
function pickNote() {   // the size line and the button of the card, without building the card again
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
function rulerReadout() { const t = S.ruler ? rulerText(S.ruler) : null; $("#ro_ruler").textContent = t ? "line " + t.main + (scaleNow() ? "" : " (no scale set)") : ""; }
// the box of a new annotation waits here for its comment
let POP = null;
function openMarkPop(kind, geom) {
  POP = {kind, geom}; S.draft = geom; draw();
  const pop = $("#markpop"), v = curView(), s = S.cw / v.w;
  pop.hidden = false;
  const left = Math.min(Math.max(8, (geom.box[2] - v.x) * s + 12), S.cw - pop.offsetWidth - 8), top = Math.min(Math.max(8, (geom.box[1] - v.y) * s), S.ch - pop.offsetHeight - 8);
  pop.style.left = left + "px"; pop.style.top = top + "px";
  $("#mp_text").value = ""; $("#mp_text").focus();
}
function closeMarkPop() { POP = null; S.draft = null; const p = $("#markpop"); if (p) p.hidden = true; }
$("#markpop").addEventListener("submit", e => {
  e.preventDefault(); if (!POP) return;
  const text = $("#mp_text").value.trim(), {geom} = POP;
  closeMarkPop(); draw();
  REV.place("annotation", geom, text);
});
$("#mp_cancel").onclick = () => { closeMarkPop(); draw(); };
function clampPt(p) { const {nw, nh} = nat(); return {x: Math.min(Math.max(p.x, 0), nw), y: Math.min(Math.max(p.y, 0), nh)}; }

// ---------- Set scale: from the size of the container or the length of the line; for every scan or this one ----------
// The pixel size of the scanner (Every scan) is a setting of the service: PUT api/settings pixel_size, millimetres per
// pixel, given back by the health answer as scale. A scan may have its own (Only this scan: kept with its review, in
// metres per pixel), which then wins. A typed line length sets the axis the line mostly runs along and keeps the other
// one from the container size picked or the scale now; with no scale at all a pixel is taken as square.
const SC = {len: null, hgt: null, scope: "all", v: null, saving: false};
const PX_RANGE = [0.05, 50];          // millimetres per pixel, each way: what the service takes for pixel_size
const across = r => Math.abs(r.b.x - r.a.x) >= Math.abs(r.b.y - r.a.y);   // the line runs mostly along the length
const typedM = () => { const t = $("#sc_line").value.trim().replace(",", ".").replace(/\s*m$/i, ""); return t === "" ? 0 : Number(t); };
function scaleFor(r, m) {             // millimetres per pixel {x, y} from the sizes picked and the length typed; 0: not known
  const dx = Math.abs(r.b.x - r.a.x), dy = Math.abs(r.b.y - r.a.y), c = S.container, now = scaleNow() || {x: 0, y: 0};
  const r4 = v => Math.round(v * 1e4) / 1e4;
  let x = c && SC.len ? r4(SC.len * 1000 / (c[2] - c[0])) : now.x, y = c && SC.hgt ? r4(SC.hgt * 1000 / (c[3] - c[1])) : now.y;
  if (!(m > 0)) return {x, y};
  if (!(x > 0) && !(y > 0)) { x = y = r4(m * 1000 / Math.hypot(dx, dy)); return {x, y}; }
  const a = across(r), rest = (m * 1000) ** 2 - (a ? dy * y : dx * x) ** 2, v = rest > 0 ? r4(Math.sqrt(rest) / (a ? dx : dy)) : 0;
  return a ? {x: v, y} : {x, y: v};
}
function openScalePop() {
  if (!maySet() || !S.ruler || S.ruler.live) return;
  closeMarkPop();
  const cont = !!S.container, mine = REV.canScale();
  SC.len = SC.hgt = null; SC.scope = mine && S.scanScale ? "scan" : "all"; $("#sc_line").value = "";
  document.querySelectorAll("#sc_len button, #sc_hgt button").forEach(b => { b.classList.remove("is-on"); b.setAttribute("aria-pressed", "false"); });
  $("#sc_cont").hidden = !cont;
  $("#sc_linelab").textContent = cont ? "Or type it: your line is" : "Your line is";
  $("#sc_title").textContent = scaleNow() ? "Change scale" : "Set scale";
  $('#sc_scope [data-scope="scan"]').disabled = !mine;    // no review kept for this scan: the scale can only be the scanner's
  $("#scalepop").hidden = false; S.scaleOpen = true; scaleNote(); draw();
  (cont ? $("#sc_len button") : $("#sc_line")).focus();
}
function closeScalePop() { const p = $("#scalepop"); if (p) p.hidden = true; SC.v = null; if (S.scaleOpen) { S.scaleOpen = false; draw(); } }
function scaleNote() {
  const r = S.ruler; if (!r || !S.scaleOpen) return;
  const m = typedM(), bad = $("#sc_line").value.trim() !== "" && !(m > 0), v = scaleFor(r, m), given = !!(SC.len || SC.hgt || m > 0);
  const fits = n => n >= PX_RANGE[0] && n <= PX_RANGE[1], ok = given && !bad && fits(v.x) && fits(v.y), all = SC.scope === "all";
  SC.v = ok ? v : null;
  document.querySelectorAll("#sc_scope [data-scope]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.scope === SC.scope)));
  $("#sc_hint").textContent = ok ? "Your line will read " + rulerText(r, v).main + ". " + (!all ? "Only this scan uses it."
      : S.scanScale && REV.canScale() ? "The scale of this scan is removed, so it uses this one too." : "Every scan without a scale of its own uses it.")
    : bad ? "Type a number of metres, for example 2.5."
    : !given ? (!S.container ? "No container outline in this scan: type how long your line really is."
      : scaleNow() ? "Pick the length, the height or both, or type how long your line is." : "Pick the length and the height, or type how long your line is.")
    : !(v.x > 0) ? "Now pick the length." : !(v.y > 0) ? "Now pick the height."
    : "That cannot be right for this line: check the length.";
  $("#sc_save").disabled = !ok || SC.saving;
}
function pickSize(group, key) {       // a size clicked again is taken back; it replaces a typed length on the same axis
  $(group).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    const m = +b.dataset[key === "len" ? "len" : "hgt"];
    SC[key] = SC[key] === m ? null : m;
    if (SC[key] && S.ruler && across(S.ruler) === (key === "len")) $("#sc_line").value = "";
    $(group).querySelectorAll("button").forEach(x => { const on = SC[key] != null && x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
    scaleNote();
  });
}
pickSize("#sc_len", "len"); pickSize("#sc_hgt", "hgt");
$("#sc_line").addEventListener("input", () => {
  if ($("#sc_line").value.trim() && S.ruler) {     // the length typed replaces the size picked on the axis of the line
    const key = across(S.ruler) ? "len" : "hgt"; SC[key] = null;
    document.querySelectorAll("#sc_" + key + " button").forEach(x => { x.classList.remove("is-on"); x.setAttribute("aria-pressed", "false"); });
  }
  scaleNote();
});
$("#sc_scope").addEventListener("click", e => {
  const b = e.target.closest("[data-scope]"); if (!b || b.disabled) return;
  SC.scope = b.dataset.scope; scaleNote();
});
$("#sc_cancel").onclick = closeScalePop;
$("#rulerbtn").onclick = openScalePop;
$("#scalepop").addEventListener("submit", async e => {
  e.preventDefault();
  const v = SC.v, r = S.ruler, m = typedM(); if (!v || !r || SC.saving) return;
  const said = "Scale set " + (SC.scope === "all" ? "for every scan" : "for this scan") + ": your line is " + rulerText(r, v).main;
  SC.saving = true; scaleNote();
  let ok = false;
  try {
    if (SC.scope === "scan") {
      const value = {x: v.x / 1000, y: v.y / 1000, source: m > 0 ? "line" : "container"};
      if (SC.len) value.length_m = SC.len;
      if (SC.hgt) value.height_m = SC.hgt;
      if (m > 0) value.line_m = m;
      ok = !!(await REV.setScale(value));      // not kept: review.js said why
      if (ok) Ui.toast(said, "success");
    } else {
      const j = await saveSetting("pixel_size", {x: v.x, y: v.y}, () => said);
      ok = !!j;
      if (ok) {
        setServiceScale(j.pixel_size);
        if (S.scanScale && REV.canScale()) await REV.setScale(null);   // this scan follows the scanner's from now on
      }
    }
  } finally { SC.saving = false; }
  if (ok) closeScalePop(); else scaleNote();
});
// review.js gives the scale kept for this scan (or null)
function setScanScale(sc) {
  const v = sc && sc.x > 0 && sc.y > 0 ? sc : null;
  if (JSON.stringify(v) === JSON.stringify(S.scanScale)) return;
  S.scanScale = v; draw(); rulerReadout(); renderMeta(); scaleNote();
}
// the pixel size of the scanner, from the health answer or from the answer to Set scale for every scan
function setServiceScale(v) {
  const sc = v && v.x > 0 && v.y > 0 ? {x: +v.x, y: +v.y} : null;
  if (JSON.stringify(sc) !== JSON.stringify(S.scale)) { S.scale = sc; draw(); rulerReadout(); renderMeta(); }
}

ov.addEventListener("pointerdown", e => {
  if (!S.img || e.button !== 0) return;
  if (POP) { closeMarkPop(); draw(); }
  const p = clampPt(toImg(e.offsetX, e.offsetY)), onSplit = S.cmp && S.proc && Math.abs(e.offsetX - S.cmpX * S.cw) <= 12;
  const mode = onSplit ? "split" : S.mode, why = mode === "mark" ? REV.cannotAnnotate() : "";
  if (why) { Ui.toast(why, "warning"); return; }     // said before the box is drawn, not after its comment is typed
  ov.setPointerCapture(e.pointerId);
  DRAG = {x: e.offsetX, y: e.offsetY, moved: false, v: curView(), p0: p, mode};
  if (DRAG.mode === "ruler") { S.ruler = {a: p, b: p, live: true}; draw(); }
});
ov.addEventListener("pointermove", e => {
  S.ptr = {x: e.offsetX, y: e.offsetY};
  readout(e);
  if (DRAG) {
    const dx = e.offsetX - DRAG.x, dy = e.offsetY - DRAG.y;
    if (!DRAG.moved && Math.hypot(dx, dy) > 4) { DRAG.moved = true; ov.classList.add("drag"); }
    if (!DRAG.moved) { if (S.loupe) drawSoon(); return; }
    const p = clampPt(toImg(e.offsetX, e.offsetY));
    if (DRAG.mode === "split") { S.cmpX = Math.min(0.98, Math.max(0.02, e.offsetX / Math.max(1, S.cw))); drawSoon(); }
    else if (DRAG.mode === "ruler") { S.ruler.b = p; drawSoon(); rulerReadout(); }
    else if (DRAG.mode === "mark") { S.draft = {box: [Math.min(DRAG.p0.x, p.x), Math.min(DRAG.p0.y, p.y), Math.max(DRAG.p0.x, p.x), Math.max(DRAG.p0.y, p.y)]}; drawSoon(); }
    else if (DRAG.mode === "region" && S.pick) { S.pick.box = spanBox(S.pick.anchor || DRAG.p0, p); drawSoon(); pickNote(); }
    else if (DRAG.mode === "pan" && S.view) { const s = S.cw / DRAG.v.w; S.animSeq++; S.av = null; S.view = clampV({x: DRAG.v.x - dx / s, y: DRAG.v.y - dy / s, w: DRAG.v.w, h: DRAG.v.h}) || S.view; drawSoon(); }
    else if (S.loupe) drawSoon();
    return;
  }
  const near = S.cmp && S.proc && Math.abs(e.offsetX - S.cmpX * S.cw) <= 12;
  ov.classList.toggle("onsplit", !!near);
  if (S.mode === "pan") { const p = toImg(e.offsetX, e.offsetY); ov.classList.toggle("onbox", !near && !!(S.img && (hitFinding(p) != null || REV.hit(p)))); }
  if (S.mode === "region" && S.pick && S.pick.anchor) { S.pick.box = spanBox(S.pick.anchor, clampPt(toImg(e.offsetX, e.offsetY))); drawSoon(); pickNote(); }
  else if (S.loupe) drawSoon();
});
ov.addEventListener("pointerleave", () => { $("#ro_pos").textContent = ""; $("#ro_val").textContent = ""; S.ptr = null; if (S.loupe) draw(); });
ov.addEventListener("pointerup", e => {
  if (!DRAG) return;
  const d = DRAG, moved = d.moved; DRAG = null; ov.classList.remove("drag");
  const p = clampPt(toImg(e.offsetX, e.offsetY));
  if (d.mode === "split") { draw(); return; }
  if (d.mode === "ruler") { if (!moved) S.ruler = null; else S.ruler.live = false; draw(); rulerReadout(); return; }
  if (d.mode === "mark") {
    const b = S.draft && S.draft.box;
    if (moved && b && (b[2] - b[0]) * S.cw / curView().w > 8 && (b[3] - b[1]) * S.cw / curView().w > 8) openMarkPop("annotation", {box: b.map(v => Math.round(v))});
    else { S.draft = null; draw(); }
    return;
  }
  if (d.mode === "region") {   // a drag gives the box at once; a click is a corner of the two-click box
    if (!moved || (S.pick && S.pick.anchor)) { pickClick(p); return; }   // with a corner set, the press ends the box
    if (S.pick && S.pick.box) S.pick.box = S.pick.box.map(v => Math.round(v));
    draw(); pickNote(); return;
  }
  if (moved) { draw(); return; }
  const id = hitFinding(p), mk = id == null ? REV.hit(p) : null;
  if (id != null) select(id, true, false, true);
  else if (mk) { openPanel("notes"); REV.pick(mk); }
});
ov.addEventListener("pointercancel", () => { DRAG = null; ov.classList.remove("drag"); });
ov.addEventListener("dblclick", e => { if (S.mode !== "pan" || !S.img) return; const p = toImg(e.offsetX, e.offsetY); zoomAt(p.x, p.y, 2, true); });
ov.addEventListener("wheel", e => { if (!S.img) return; e.preventDefault(); const p = toImg(e.offsetX, e.offsetY); zoomAt(p.x, p.y, e.deltaY < 0 ? 1.2 : 1 / 1.2, false); }, {passive: false});

// ---------- the panel, the bottom bar, what is shown on the image ----------
function summaryText() {
  const n = S.findings.length;
  if (S.up) return "uploading";
  if (S.running) return S.total ? Math.round(100 * S.done / S.total) + "%" : "starting…";
  if (S.risk === "no_container") return "not analysed" + (S.seconds != null ? " · " + S.seconds + " s" : "");
  if (S.risk && S.risk !== "error") return (n ? n + " finding" + (n > 1 ? "s" : "") : "no findings") + (S.seconds != null ? " · " + S.seconds + " s" : "");
  return "";
}
function renderHero() {
  let level, icon, label, value;
  if (!S.file) { level = "is-idle"; icon = "fa-image"; label = "Result"; value = "No scan open"; }
  else if (S.running) { level = "is-info"; icon = S.up ? "fa-upload" : "fa-spinner fa-pulse"; label = "Status"; value = S.up ? "Uploading…" : "Analysing…"; }
  else if (S.risk === "error" && S.again) { level = "is-idle"; icon = "fa-hourglass-half"; label = "Status"; value = "Interrupted"; }   // analysed again by itself
  else { const r = Ui.result(S.risk); level = r.level; icon = r.icon; label = r.label; value = r.text; }
  $("#hero").className = "ui-riskchip " + level;
  $("#heroicon").className = "fas " + icon;
  $("#herolabel").textContent = label;
  $("#herovalue").textContent = value;
  const chip = $("#herochip"), vs = S.file ? summaryText() : "";
  chip.textContent = vs; chip.hidden = !vs;
}
function kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : n >= 1024 ? Math.round(n / 1024) + " KB" : n + " B"; }
function localTime(iso) {   // the receiver keeps UTC; shown in the browser's time, as on the Scans screen
  const d = iso ? new Date(iso) : null, p = n => String(n).padStart(2, "0");
  return d && !isNaN(d) ? d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " +
    p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) : "";
}
function longTime(iso) {    // "Sun 13 Dec 2026 12:38:10"
  const d = iso ? new Date(iso) : null, p = n => String(n).padStart(2, "0");
  if (!d || isNaN(d)) return "";
  return d.toLocaleDateString("en-GB", {weekday: "short", day: "numeric", month: "short", year: "numeric"}).replace(/,/g, "") +
    " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
}
// Details: the package from the scanner (scan ID, image, time received, manifest: text shown as is, other files by name)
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
  const cat = f.category && f.category.toLowerCase() !== ty.toLowerCase() ? (Ui.CATEGORY[f.category] || f.category.replace(/_/g, " ")) : "";
  const lb = f.label && f.label.toLowerCase() !== String(f.type || "").toLowerCase() ? '<div class="ui-find__label">“' + esc(f.label) + "”</div>" : "";
  const vd = REV.verdict(f.id), pct = Math.round((f.confidence || 0) * 100);
  return '<div class="ui-find ' + Ui.sevLevel(f.severity) + (vd ? " ui-find--" + vd : "") + '" data-id="' + f.id + '">' +
    '<div class="ui-find__top"><canvas class="ui-find__crop" data-id="' + f.id + '"></canvas>' +
    '<div class="ui-find__body"><div class="ui-find__head"><span class="ui-find__num">#' + f.id + '</span><span class="ui-find__type">' + esc(ty) + "</span>" +
    (cat ? '<span class="he-muted ui-find__cat">' + esc(cat) + "</span>" : "") + "</div>" +
    '<div class="ui-find__conf"><span class="ui-find__bar"><i style="width:' + pct + '%"></i></span><span class="ui-find__pct">' + pct + "%</span></div></div></div>" +
    '<div class="ui-find__more">' + lb + (f.what ? '<div class="ui-find__what">' + esc(f.what) + "</div>" : "") +
    (f.why ? '<div class="ui-find__what ui-why">' + esc(f.why) + "</div>" : "") + "</div>" +
    REV.card(f) + "</div>";
}
// the bottom bar (scan number and time) and the facts of Details
function renderMeta() {
  const s = S.source, sid = s && s.scan_id;
  $("#vlabel").textContent = sid ? "Scan number" : S.file ? "File" : "Scan";
  $("#vname").textContent = sid || S.file || "—"; $("#vname").title = S.file || "";
  const t = longTime(s && s.received_at ? s.received_at : S.created);
  $("#vtime").textContent = t; $("#vmeta").hidden = !t;
  const rows = [];
  if (S.file) rows.push(["File", S.file]);
  if (S.size) rows.push(["Image", S.size[0] + " × " + S.size[1] + " px" + (S.base ? ", " + S.base.bits + "-bit" : "")]);
  if (S.contScore != null) rows.push(["Container", "found, score " + Math.round(S.contScore * 100) + "%"]);
  else if (S.opRegion) rows.push(["Container", "region selected by the operator"]);
  else if (!S.running && S.risk && S.risk !== "error" && S.events.some(e => e.type === "container")) rows.push(["Container", "not found"]);
  if (S.created) rows.push(["Analysed", localTime(S.created)]);
  if (S.seconds != null) rows.push(["Time", S.seconds + " s"]);
  const sc = scaleNow();
  if (sc) rows.push(["Scale", sc.x.toFixed(2) + " × " + sc.y.toFixed(2) + " mm per pixel" +
    (sc.own ? (S.scanScale.source === "line" ? ", this scan only, from a line" : ", this scan only, from the container") : ", every scan")]);
  const more = X.caption(); if (more) rows.push(["Run", more]);
  $("#scanfacts").innerHTML = rows.length ? rows.map(([k, v]) => "<div><b>" + k + "</b><span>" + esc(v) + "</span></div>").join("") : '<p class="he-muted">No scan open.</p>';
}
function noteHtml() {
  if (S.noContainer && S.pick) {
    return '<section class="he-card ui-onimg__card ui-onimg__card--pick"><h2 class="he-section-title">Select the region to analyse</h2>' +
      "<p>Click two corners of the region on the scan, or drag a box around the cargo to check. Only this region is analysed.</p>" +
      '<p class="he-muted" id="picksize"></p><div class="ui-note__btns">' +
      '<button class="he-btn he-btn--accent ui-btn-sm" id="pickgo" type="button" disabled><i class="fas fa-play he-btn__icon"></i>Analyse this region</button>' +
      '<button class="he-btn ui-btn-sm" id="pickcancel" type="button">Cancel</button></div></section>';
  }
  if (S.noContainer) {
    const again = S.urls && S.urls["full.png"] && !REV.decided(), off = S.busyAgain ? " disabled" : "";   // a decided scan is not analysed again
    return '<section class="he-card ui-onimg__card"><h2 class="he-section-title">No container found</h2><p>The scan was not analysed.' +
      (again ? " Select the region to analyse, or analyse the whole frame." : "") + "</p>" +
      (S.best != null ? '<p class="he-muted">Best container score ' + S.best.toFixed(2) + ", threshold " + (typeof S.thr === "number" ? S.thr.toFixed(2) : esc(S.thr)) + ".</p>" : "") +
      (again ? '<div class="ui-note__btns"><button class="he-btn he-btn--accent ui-btn-sm" id="pickstart" type="button"' + (S.img ? off : " disabled") + '><i class="fas fa-vector-square he-btn__icon"></i>Select a region…</button>' +
        '<button class="he-btn ui-btn-sm" id="anyway" type="button"' + off + '><i class="fas fa-expand he-btn__icon"></i>Analyse the whole frame</button></div>' : "") + "</section>";
  }
  if (S.error) {
    return '<section class="he-card ui-onimg__card"><h2 class="he-section-title' + (S.again ? "" : " he-text-warn") + '">' + esc(S.errorTitle || (S.again ? "Analysis interrupted" : "Analysis failed")) + '</h2><p class="he-muted">' + esc(S.error) + "</p></section>";
  }
  if (S.loadError) {
    return '<section class="he-card ui-onimg__card"><h2 class="he-section-title he-text-warn">Not loaded</h2><p class="he-muted">' + esc(S.loadError) + "</p>" +
      (S.rid ? '<button class="he-btn ui-btn-sm" id="loadagain" type="button"><i class="fas fa-redo he-btn__icon"></i>Try again</button>' : "") + "</section>";
  }
  if (S.missing) {
    return '<section class="he-card ui-onimg__card"><p>There is no record of this analysis to show here.</p>' +
      (S.urls && S.urls["report.png"] ? '<p><a href="' + esc(rel(S.urls["report.png"])) + '" target="_blank" rel="noopener">Open the report image</a></p>' : "") + "</section>";
  }
  return "";
}
function render() {
  renderMeta();
  renderHero();
  // the progress of the analysis, on the image
  const prog = $("#prog");
  prog.hidden = !S.running;
  if (S.running) {
    const pct = S.up ? (S.up.total ? 100 * S.up.loaded / S.up.total : 0) : (S.total ? 100 * S.done / S.total : 0);
    $("#ptitle").textContent = S.up ? "Uploading…" : "Analysing…";
    $("#ppct").textContent = S.up || S.total ? Math.floor(pct) + "%" : "";
    $("#pbar").style.width = pct + "%";
    $("#stagetext").textContent = S.stage || "";
  }
  prog.classList.toggle("ui-progcard--alone", !S.img);
  $("#emptybox").hidden = S.img || S.running;
  const note = noteHtml(), nb = $("#note");
  if (nb._html !== note) { nb.innerHTML = note; nb._html = note; }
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
  $("#fcount").textContent = n ? String(n) : "";
  $("#ov_nf").textContent = n ? String(n) : "";
  const rb = $("#rr_count"); rb.hidden = !n; rb.textContent = String(n);
  // The list is built again only when its content has changed: a redraw for another reason (the image, the health
  // answer, a new scan in the queue) must not take a card from under a click or drop a note that is being typed.
  const fl = $("#findings"), fhtml = n ? S.findings.map(findingCard).join("") : findingsEmpty(finished);
  if (fl._html !== fhtml && HELD) LATE = true;          // a mouse button is down on a card: build after its click
  else if (fl._html !== fhtml) {
    const typed = keepNotes(fl);
    fl.innerHTML = fhtml; fl._html = fhtml; S.hover = null;
    fl.querySelectorAll(".ui-find").forEach(e => {
      const id = +e.dataset.id;
      // the mouse over a card shows its box on the scan; the selection (and the keys T, X) change only by a click
      e.onmouseenter = () => { S.hover = id; draw(); };
      e.onmouseleave = () => { if (S.hover === id) { S.hover = null; draw(); } };
      e.onclick = ev => { if (!ev.target.closest("button, textarea, input, a")) select(id, false, false); };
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
  $("#cargo").innerHTML = rows.length || under
    ? rows.map(([t, k]) => "<div><b>" + t + "</b><span>" + esc(cg[k]) + "</span></div>").join("") + under
    : '<p class="he-muted">' + (describing ? "Describing the cargo…" : undescribed ? "No description of the cargo for this scan."
      : !S.file ? "No scan open." : S.risk === "no_container" ? "Not analysed: no container was found." : "") + "</p>";
  renderSource();
  X.render();
  paintPending();
  REV.rendered();
  zoomUI();
}
function findingsEmpty(finished) {
  if (finished) return '<div class="he-text-ok ui-clear"><i class="fas fa-check"></i>No threats found.</div>';
  if (!S.file) return '<p class="he-muted ui-hint">No scan open.</p>';
  if (S.running) return '<p class="he-muted ui-hint">The findings appear here as the analysis finds them.</p>';
  if (S.risk === "no_container") return '<p class="he-muted ui-hint">The scan was not analysed: no container was found.</p>';
  return "";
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
  // asked of the service each time ("no-cache"): an analysis of a region rewrites them in the same result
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
    if (events) { show(events, file, rid); if (meta && meta.created && !S.created) { S.created = meta.created; renderMeta(); } return; }
  } else if (!r || r.status !== 404) down = true;
  resetState(file, rid); S.running = false;
  if (down) {   // the scan may well be there: it stays in the address, and the screen offers to try again
    S.loadError = "This scan could not be opened: the service did not answer."; $("#empty").textContent = "Not loaded.";
  } else if (meta) { S.risk = meta.risk || null; S.urls = meta.urls || null; S.missing = true; S.created = meta.created || null; $("#empty").textContent = "No picture recorded for this scan."; }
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
   is then read again from the start, a few times, and if that does not help the screen says so. */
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
   waits (FEED.pending): a toast offers it, the top bar names it (#d_then, a button that opens it), and it opens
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
  if (S.up || S.running || POP || DRAG || S.pick || S.busyAgain || S.scaleOpen) return false;   // uploading, analysing, an annotation being written, a drag, a region being selected, the scale being set
  if (REV.asking()) return false;                                 // Clear, Suspect or Reopen being confirmed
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
  if (FEED.key !== before) { REV.waiting(); announce("ui-scans-changed"); }   // a scan was analysed or failed: the count of scans waiting for a decision
}
// The oldest waiting scan is named on a button that opens it: in the top bar, and in the "Waiting for a decision"
// card shown on an empty screen (review.js).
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
/* "Analyse the whole frame if no container is found" and the container threshold are settings of the service: one
   value for the scans from the scanner and from this screen, kept by the service, so a reload shows what is in force.
   Options show them as the service has them (health: scan_defaults, asked again every few seconds); a supervisor
   changes them there (PUT api/settings, answered with the values now in force), an operator sees them.
   The ruler takes the pixel size of the service from the same health answer (scale). */
let maxUploadMb = 0;
/* saving: the settings being saved now. Only that field waits for its answer: a click on the other one right after
   typing a threshold (the field saves when it is left) is not lost. savedAt: a health answer asked
   before a save may come back after it; it is not shown over the value just saved. */
const SET = {me: undefined, seen: false, saving: new Set(), savedAt: 0, now: null};
const SET_FIELD = {analyse_without_container: "#o_nocont", container_threshold: "#o_cthr"};
fetch("api/me", {cache: "no-store"}).then(r => r.ok ? r.json() : null).then(j => { SET.me = j; settingsUI(); draw(); })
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
    return j;
  } catch (e) {
    SET.saving.delete(key); showSettings(SET.now); Ui.toast("The setting was not changed: " + e.message, "error");
    return null;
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
  if (Date.now() - SET.savedAt > 3000) setServiceScale(h.scale);   // not an answer sent before a change just saved
});
async function submit(file, extra) {
  if (!file) return;
  const fd = new FormData(); fd.append("file", file);
  fd.set("segment", $("#o_segment").checked);
  // not sent: the service decides by its setting at the time of the scan (Options, "For every scan")
  if (extra && extra.no_container_analyse != null) fd.set("no_container_analyse", extra.no_container_analyse);
  X.form(fd, extra);
  // the open scan still needs its decision: it is not lost (Scans, Next scan), and the operator is told so once
  const undecided = S.file && !S.running && !S.up && !REV.done() ? S.file : null;
  resetState(file.name, null); S.created = new Date().toISOString(); const seq = S.seq;
  if (undecided) Ui.toast(undecided + " has no decision yet: it waits in Scans (Next scan)", "info");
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
    S.rid = j.id; history.replaceState(null, "", "#" + j.id); follow(j.id); render(); announce("ui-scan-open");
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

// ---------- the side bars, popovers, file input, keys, drag and drop ----------
let TAB = "findings";
function layoutUI() {   // Review | Focus and the buttons of the rails follow the drawers
  const right = !root.classList.contains("ui-panel-folded"), left = root.classList.contains("ui-scans-open");
  $("#m_review").setAttribute("aria-pressed", String(right)); $("#m_focus").setAttribute("aria-pressed", String(!right && !left));
  $("#m_review").classList.toggle("is-on", right); $("#m_focus").classList.toggle("is-on", !right && !left);
  $("#panelbtn").setAttribute("aria-expanded", String(right)); $("#panelbtn").title = (right ? "Fold" : "Show") + " the panel ( ] )";
  $("#sl_toggle").setAttribute("aria-expanded", String(left)); $("#sl_toggle").classList.toggle("is-on", left);
  document.querySelectorAll(".ui-rail--right [data-tab]").forEach(b => b.classList.toggle("is-on", right && b.dataset.tab === TAB));
}
// a drawer opens or folds: the whole scan moves to the middle of what is left free (a zoomed view stays where it is)
function drawers(change) {
  const from = S.img && !S.view ? curView() : null;
  change();
  if (from) { S.av = from; animateTo(null); } else draw();
}
function setPanel(open) {   // the right drawer
  if (open === !root.classList.contains("ui-panel-folded")) return layoutUI();
  drawers(() => root.classList.toggle("ui-panel-folded", !open));
  try { localStorage.setItem("ui-panel", open ? "open" : "folded"); } catch (e) { /* private window */ }
  layoutUI(); if (open && TAB === "findings") buildCrops();
}
function setScans(open) {   // the left drawer
  if (open === root.classList.contains("ui-scans-open")) return layoutUI();
  drawers(() => root.classList.toggle("ui-scans-open", open));
  try { localStorage.setItem("ui-scans", open ? "open" : "folded"); } catch (e) { /* private window */ }
  layoutUI();
}
function setTab(t) {
  if (!document.querySelector('.ui-pane[data-pane="' + t + '"]')) return;
  TAB = t;
  document.querySelectorAll(".ui-pane").forEach(p => { p.hidden = p.dataset.pane !== t; });
  document.querySelectorAll('.ui-tabs [role="tab"]').forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
  try { localStorage.setItem("ui-tab", t); } catch (e) { /* private window */ }
  layoutUI(); if (t === "findings") buildCrops();
}
function openPanel(t) { if (t) setTab(t); setPanel(true); }
function focusToggle() {
  const right = !root.classList.contains("ui-panel-folded"), left = root.classList.contains("ui-scans-open");
  if (right || left) { setPanel(false); setScans(false); } else setPanel(true);
}
$("#panelbtn").onclick = () => setPanel(root.classList.contains("ui-panel-folded"));
$("#panelclose").onclick = () => setPanel(false);
document.querySelectorAll(".ui-tabs [data-tab]").forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
document.querySelectorAll(".ui-rail--right [data-tab]").forEach(b => {
  b.onclick = () => { if (!root.classList.contains("ui-panel-folded") && TAB === b.dataset.tab) setPanel(false); else openPanel(b.dataset.tab); };
});
$("#sl_toggle").onclick = () => setScans(!root.classList.contains("ui-scans-open"));
$("#sl_close").onclick = () => setScans(false);
$("#m_review").onclick = () => setPanel(true);
$("#m_focus").onclick = () => { setPanel(false); setScans(false); };
try { const t = localStorage.getItem("ui-tab"); if (t) TAB = t; } catch (e) { /* private window */ }
setTab(TAB);
// a popover of the image area next to the button that opened it: above a button of the bottom bar, or left of a
// button of the right rail (positions inside .ui-stagebox)
function placeBeside(pop, btn, where) {
  const box = $(".ui-stagebox").getBoundingClientRect(), r = btn.getBoundingClientRect();
  if (where === "above") {
    const w = pop.offsetWidth, left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2 - box.left), box.width - w - 8);
    Object.assign(pop.style, {left: left + "px", right: "auto", top: "auto", bottom: "10px"});
  } else {
    const h = pop.offsetHeight, top = Math.min(Math.max(8, r.top - box.top - 6), box.height - h - 8);
    Object.assign(pop.style, {top: top + "px", bottom: "auto", left: "auto", right: "8px"});
  }
}
function toggleLevels(force) {
  const p = $("#levels"), open = force != null ? force : p.hidden;
  p.hidden = !open; $("#tb_levels").setAttribute("aria-expanded", String(open));
  if (open) placeBeside(p, $("#tb_levels"), "above");
  levelsUI();
}
function toggleLayers(force) {
  const p = $("#layers"), open = force != null ? force : p.hidden;
  p.hidden = !open; $("#ovbtn").setAttribute("aria-expanded", String(open)); $("#ovbtn").classList.toggle("is-on", open);
  if (open) placeBeside(p, $("#ovbtn"), "left");
}
// what Overlays shows (each switch, by its id, and the opacity) is kept for the next scans and the next visits
const switches = () => Array.from(document.querySelectorAll("#layers input[type=checkbox]"));
function saveOverlays() {
  const o = {alpha: Math.round(S.ovAlpha * 100)}; switches().forEach(b => { o[b.id] = b.checked; });
  try { localStorage.setItem("ui-overlays", JSON.stringify(o)); } catch (e) { /* private window */ }
}
try {
  const o = JSON.parse(localStorage.getItem("ui-overlays") || "null");
  if (o) {
    switches().forEach(b => { if (typeof o[b.id] === "boolean") b.checked = o[b.id]; });
    if (o.alpha >= 10 && o.alpha <= 100) { S.ovAlpha = o.alpha / 100; $("#ov_alpha").value = o.alpha; $("#ov_alpha_v").textContent = o.alpha + "%"; }
  }
} catch (e) { /* private window or a damaged value */ }
$("#ovbtn").onclick = e => { e.stopPropagation(); toggleLayers(); };
$("#ov_alpha").oninput = () => { S.ovAlpha = +$("#ov_alpha").value / 100; $("#ov_alpha_v").textContent = $("#ov_alpha").value + "%"; saveOverlays(); draw(); };
switches().forEach(b => b.addEventListener("change", () => { saveOverlays(); draw(); }));
window.addEventListener("he-themechange", () => { readColors(); if (S.proc && L.density) process(); buildCrops(); draw(); drawHist(); });
$("#pick").onclick = () => $("#file").click();
$("#file").onchange = () => { const f = $("#file").files[0]; $("#file").value = ""; if (f) submit(f); };
function closeTopPops() { ["optpop", "keyspop"].forEach(id => { $("#" + id).hidden = true; }); $("#optbtn").setAttribute("aria-expanded", "false"); $("#keysbtn").setAttribute("aria-expanded", "false"); }
function topPop(btn, pop) {
  btn.onclick = e => { e.stopPropagation(); const open = pop.hidden; closeTopPops(); pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
}
topPop($("#optbtn"), $("#optpop")); topPop($("#keysbtn"), $("#keyspop"));
document.addEventListener("click", e => {
  if (!e.target.closest(".ui-opts")) closeTopPops();
  if (!e.target.closest("#levels, #tb_levels") && !$("#levels").hidden) toggleLevels(false);
  if (!e.target.closest("#layers, #ovbtn") && !$("#layers").hidden) toggleLayers(false);
});
document.querySelectorAll(".ui-tool[data-mode]").forEach(b => { b.onclick = () => setMode(b.dataset.mode); });
$("#tb_levels").onclick = () => toggleLevels();
$("#lv_auto").onclick = autoLevels;
$("#tb_invert").onclick = () => { L.invert = !L.invert; requestProcess(); };
$("#lv_invert").onchange = () => { L.invert = $("#lv_invert").checked; requestProcess(); };
$("#tb_equalize").onclick = () => { L.eq = !L.eq; requestProcess(); };
$("#tb_sharp").onclick = () => { if (L.sharp) { L.sharpLast = L.sharp; L.sharp = 0; } else L.sharp = L.sharpLast || 50; requestProcess(); };
$("#tb_cmap").onclick = () => { L.cmap = !L.cmap; requestProcess(); };
$("#tb_density").onclick = () => { L.density = !L.density; requestProcess(); };
// the line starts in the middle of what the drawers leave free
$("#tb_compare").onclick = () => {
  if (!toolsOn()) return;
  S.cmp = !S.cmp;
  if (S.cmp) { const ins = insets(), cw = Math.max(1, S.cw); S.cmpX = Math.min(0.95, Math.max(0.05, (ins.l + (cw - ins.l - ins.r) / 2) / cw)); }
  levelsUI(); draw();
};
$("#tb_loupe").onclick = () => setLoupe(!S.loupe);
$("#tb_reset").onclick = $("#lv_reset").onclick = resetLevels;
["lv_bright", "lv_contrast"].forEach(id => { $("#" + id).oninput = () => { fromSliders(+$("#lv_bright").value, +$("#lv_contrast").value); requestProcess(); }; });
$("#lv_sharp").oninput = () => { L.sharp = +$("#lv_sharp").value; if (L.sharp) L.sharpLast = L.sharp; requestProcess(); };
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeTopPops();
    if (S.scaleOpen) { closeScalePop(); return; }
    if (POP) { closeMarkPop(); draw(); return; }
    if (S.pick && S.pick.anchor) { S.pick.anchor = null; S.pick.box = null; draw(); pickNote(); return; }
    if (S.pick) { cancelPick(); return; }
    if (!$("#levels").hidden) { toggleLevels(false); return; }
    if (!$("#layers").hidden) { toggleLayers(false); return; }
    if (S.ruler) { S.ruler = null; draw(); rulerReadout(); return; }
    if (S.mode !== "pan") { setMode("pan"); return; }
    if (S.view && !document.fullscreenElement) animateTo(null);
    return;
  }
  if (Ui.typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = Ui.keyName(e), slider = e.target && e.target.matches && e.target.matches("input[type=range]");
  if (k === "]") { if (!e.repeat) setPanel(root.classList.contains("ui-panel-folded")); return; }
  if (k === "q") { if (!e.repeat) setScans(!root.classList.contains("ui-scans-open")); return; }
  if (k === "\\") { if (!e.repeat) focusToggle(); return; }
  if (e.key === "?" || (e.code === "Slash" && e.shiftKey)) { if (!e.repeat) $("#keysbtn").click(); return; }
  if (!S.img) return;
  if (k === "ArrowRight" || k === "ArrowLeft") { if (slider) return; stepFinding(k === "ArrowRight" ? 1 : -1); e.preventDefault(); }
  else if (k === "+" || k === "=") zoomCenter(1.6);
  else if (k === "-" || k === "_") zoomCenter(1 / 1.6);
  else if (e.repeat) return;      // a key held down repeats only the steps above: a switch would flicker, a verdict would run on
  else if (k === "h") { if (!S.hideAll) { S.hideAll = true; draw(); } }
  else if (k === "0") animateTo(null);
  else if (k === "f") toggleFs();
  else if (k === "v") setMode("pan");
  else if (k === "l") setMode("ruler");
  else if (k === "m") setMode("mark");
  else if (k === "g") setLoupe(!S.loupe);
  else if (k === "b") toggleLevels();
  else if (k === "a") autoLevels();
  else if (k === "i") $("#tb_invert").click();
  else if (k === "e") $("#tb_equalize").click();
  else if (k === "s") $("#tb_sharp").click();
  else if (k === "c") $("#tb_cmap").click();
  else if (k === "d") $("#tb_density").click();
  else if (k === "o") $("#tb_compare").click();
  else if (k === "r") resetLevels();
  else if (REV.key(e)) e.preventDefault();
});
// H shows the overlays again when it is let go, or when the window loses the keyboard
document.addEventListener("keyup", e => { if (S.hideAll && Ui.keyName(e) === "h") { S.hideAll = false; draw(); } });
window.addEventListener("blur", () => { if (S.hideAll) { S.hideAll = false; draw(); } });
$("#z_full").onclick = () => animateTo(null);
$("#z_prev").onclick = () => stepFinding(-1); $("#z_next").onclick = () => stepFinding(1);
function toggleFs() { if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen(); }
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
window.ScanPage = {S, EVENTS, $, rel, box, tag, clip, alpha, colors: () => C, resetState, handle, render, draw, buildCrops,
  select, zoomBox, zoomFinding, zoomOut: () => animateTo(null), curView, scannerNext, pending: () => FEED.pending.find(x => x.rid !== S.rid) || null,
  openScan, openPanel, setTab, setPanel, setScans, placeBeside, setScanScale, maySet, toggleLevels, toggleLayers, setMode, setLoupe, autoLevels,
  add: x => Object.assign(X, x), review: x => Object.assign(REV, x)};
// the queue is asked first: a scan named in the address that is being analysed opens its live run at once, without
// looking for a saved result first (a reload during an analysis). A scan the first answer opened by itself is not
// opened twice.
Ui.ready(() => { S.running = false; levelsUI(); layoutUI(); render(); const h = location.hash; pollFeed().finally(() => { if (location.hash === h) fromHash(); }); });
})();

/* Report of one scan (report#<result id>): result.json, the review (api/results/<id>/review) and view.jpg on one page
   to print. Needs shell.js (window.Ui). */
(function () {
"use strict";
const $ = s => document.querySelector(s), esc = Ui.esc;
let rid = "";
try { rid = decodeURIComponent(location.hash.slice(1)); } catch (e) { rid = ""; }   // a damaged address names no scan
const VERDICT = {threat: "Threat", false_alarm: "False alarm"};
const DECISION = {clear: {text: "Cleared", cls: "is-ok", icon: "fa-check"}, inspect: {text: "Suspect", cls: "is-alarm", icon: "fa-flag"}};
let C = {};
function colors() {
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  C = {red: v("--he-color-state-red"), amber: v("--he-color-state-amber"), blue: v("--he-color-state-blue"), gray: v("--he-color-state-gray"),
       accent: v("--he-color-accent"), white: v("--he-color-on-state"), surface: v("--he-color-surface"), text: v("--he-color-text")};
}
function when(iso) {
  const d = iso ? new Date(iso) : null, p = n => String(n).padStart(2, "0");
  return d && !isNaN(d) ? d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) : "";
}
const by = (who, at) => [who, when(at)].filter(Boolean).join(" · ");
// the same as HTML, with the date kept on one line
const byHtml = (who, at) => [who ? esc(who) : "", at ? '<span class="he-nowrap">' + esc(when(at)) + "</span>" : ""].filter(Boolean).join(" · ");
function sevColor(s) { return s === "high" || s === "critical" ? C.red : s === "low" ? C.blue : C.amber; }
function kv(k, v) { return v ? '<div class="he-kv"><span class="he-kv__key">' + k + '</span><span class="he-kv__value">' + esc(v) + "</span></div>" : ""; }
// A1, A2 … the annotations (boxes; "threat" is the name earlier versions gave them), N1 … the notes pinned on the image
function tagOf(list, m) { const note = m.kind === "note"; return (note ? "N" : "A") + (list.filter(x => (x.kind === "note") === note).indexOf(m) + 1); }

function draw(res, rev, im) {
  const cv = $("#rp_canvas"), W = cv.parentNode.clientWidth || 1000, dpr = Math.max(2, window.devicePixelRatio || 1);
  const s = W / im.naturalWidth, H = Math.round(im.naturalHeight * s);
  // drawn for the width on screen; the page scales it (on paper too) and the height follows the picture's shape
  cv.style.width = "100%"; cv.style.height = "auto"; cv.width = W * dpr; cv.height = H * dpr;
  const c = cv.getContext("2d"); c.setTransform(dpr * s, 0, 0, dpr * s, 0, 0); c.drawImage(im, 0, 0);
  const lw = 1 / s, font = getComputedStyle(document.body).fontFamily;
  const label = (b, text, col) => {
    c.font = "600 " + 12 * lw + "px " + font; const w = c.measureText(text).width + 8 * lw, h = 17 * lw;
    let y = b[1] - h - 2 * lw; if (y < 0) y = b[3] + 2 * lw;
    c.fillStyle = col; c.fillRect(b[0], y, w, h); c.fillStyle = C.white; c.fillText(text, b[0] + 4 * lw, y + 12.5 * lw);
  };
  (res.findings || []).forEach(f => {
    const v = ((rev.findings || {})[String(f.id)] || {}).verdict, b = f.bbox_full;
    const col = v === "threat" ? C.red : v === "false_alarm" ? C.gray : sevColor(f.severity);
    c.strokeStyle = col; c.lineWidth = (v === "threat" ? 3.5 : 2.5) * lw; if (v === "false_alarm") c.setLineDash([6 * lw, 5 * lw]);
    c.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.setLineDash([]);
    label(b, "#" + f.id + (v ? " " + VERDICT[v] : ""), col);
  });
  const marks = rev.marks || [];
  marks.forEach(m => {
    if (m.box) { const b = m.box; c.strokeStyle = C.accent; c.lineWidth = 3 * lw; c.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); label(b, tagOf(marks, m), C.accent); }
    else if (m.point) {
      const [x, y] = m.point; c.fillStyle = C.accent; c.beginPath(); c.arc(x, y, 11 * lw, 0, Math.PI * 2); c.fill();
      c.fillStyle = C.white; c.font = "700 " + 11 * lw + "px " + font; c.textAlign = "center"; c.fillText(tagOf(marks, m), x, y + 4 * lw); c.textAlign = "left";
    }
  });
}
function crop(im, f) {
  const b = f.bbox_full, side = Math.min(Math.max(200, 2.2 * Math.max(b[2] - b[0], b[3] - b[1])), im.naturalWidth, im.naturalHeight);
  const x = Math.min(Math.max(0, (b[0] + b[2]) / 2 - side / 2), im.naturalWidth - side), y = Math.min(Math.max(0, (b[1] + b[3]) / 2 - side / 2), im.naturalHeight - side);
  const cv = document.createElement("canvas"); cv.width = cv.height = 160; cv.className = "ui-report__crop";
  const c = cv.getContext("2d"); c.drawImage(im, x, y, side, side, 0, 0, 160, 160);
  const k = 160 / side; c.strokeStyle = sevColor(f.severity); c.lineWidth = 2; c.strokeRect((b[0] - x) * k, (b[1] - y) * k, (b[2] - b[0]) * k, (b[3] - b[1]) * k);
  return cv;
}
async function load() {
  colors();
  if (!rid) { $("#rp_status").textContent = "No scan given."; return; }
  $("#rp_back").href = "scan#" + encodeURIComponent(rid);
  let res, rev;
  try {
    const [a, b] = await Promise.all([fetch("results/" + encodeURIComponent(rid) + "/result.json", {cache: "no-cache"}), fetch("api/results/" + encodeURIComponent(rid) + "/review", {cache: "no-store"})]);
    if (!a.ok) throw new Error(a.status === 404 ? "the scan was not found" : "the service did not answer");
    // no review is kept for a result (404): a report without one. Any other failure must not print a reviewed
    // scan as "No decision yet"
    if (!b.ok && b.status !== 404) throw new Error("the review of the scan could not be read");
    res = await a.json(); rev = b.ok ? await b.json() : {findings: {}, marks: [], note: null, decision: null};
  } catch (e) { $("#rp_status").textContent = "The report cannot be made: " + (e instanceof TypeError ? "the service did not answer" : e.message) + "."; return; }
  document.title = "Report · " + (res.file || rid);
  $("#rp_status").hidden = true;
  $("#rp_made").textContent = "Made " + when(new Date().toISOString());
  const d = rev.decision, D = d && DECISION[d.value];
  $("#rp_decision").className = "ui-report__decision " + (D ? D.cls : "is-warn");
  $("#rp_decision").innerHTML = D ? '<i class="fas ' + D.icon + '"></i><div><b>' + D.text + "</b><span>" + esc(by(d.by, d.at)) + "</span></div>"
    : '<i class="fas fa-hourglass-half"></i><div><b>No decision yet</b><span>the review is not finished</span></div>';
  const r = Ui.result(res.risk), size = res.full_size || (res.input || {}).size;
  $("#rp_facts").innerHTML = '<div class="ui-report__col">' + kv("Scan", res.file) + kv("Scan ID", res.scan_id) + kv("Image", res.image_name) +
    kv("Received", when(res.received_at)) + kv("Size", size ? size[0] + " × " + size[1] + " px" : "") + "</div>" +
    '<div class="ui-report__col">' + kv("Analysed", when(res.created)) + kv("Analysis time", res.timings && res.timings.total_ms != null ? (res.timings.total_ms / 1000).toFixed(1) + " s" : "") +
    kv("Result of the analysis", r.text) + kv("Findings", String((res.findings || []).length)) +
    kv("Reviewed", (rev.summary ? rev.summary.reviewed + " of " + rev.summary.total : "")) + "</div>";
  const pic = res.urls && res.urls["report.png"];
  if (pic) { $("#rp_picture").href = String(pic).replace(/^\/+/, ""); $("#rp_picture").hidden = false; }
  const view = res.urls && res.urls["view.jpg"];
  const im = new Image();
  im.onload = () => {
    $("#rp_image_sec").hidden = false; draw(res, rev, im);
    document.querySelectorAll("[data-crop]").forEach(td => { const f = res.findings.find(x => String(x.id) === td.dataset.crop); if (f) td.appendChild(crop(im, f)); });
  };
  if (view) im.src = String(view).replace(/^\/+/, "");
  const fs = res.findings || [];
  $("#rp_find_sec").hidden = !fs.length;
  $("#rp_find").innerHTML = fs.map(f => {
    const rec = (rev.findings || {})[String(f.id)] || {}, v = rec.verdict;
    const ty = Ui.TYPE[f.type] || (f.category || "Finding").replace(/_/g, " ");
    return "<tr><td><b>#" + f.id + '</b></td><td data-crop="' + f.id + '"></td>' +
      "<td><b>" + esc(ty) + '</b> <span class="he-muted">' + Math.round((f.confidence || 0) * 100) + "%</span>" + (f.what ? '<div class="ui-report__small">' + esc(f.what) + "</div>" : "") + "</td>" +
      "<td>" + (v ? '<span class="ui-vtag ui-vtag--' + v + '">' + VERDICT[v] + '</span><div class="ui-report__small">' + byHtml(rec.by, rec.at) + "</div>" : '<span class="he-muted">none</span>') + "</td>" +
      "<td>" + (rec.note ? esc(rec.note) : '<span class="he-muted">—</span>') + "</td></tr>";
  }).join("");
  const marks = rev.marks || [];
  $("#rp_marks_sec").hidden = !marks.length;
  $("#rp_marks").innerHTML = marks.map(m => "<tr><td><b>" + tagOf(marks, m) + "</b> " + (m.kind === "note" ? "Note" : "Annotation") + "</td>" +
    "<td>" + (m.text ? esc(m.text) : '<span class="he-muted">—</span>') + '</td><td class="he-nowrap">' + esc(by(m.by, m.at)) + "</td></tr>").join("");
  $("#rp_note_sec").hidden = !rev.note;
  if (rev.note) $("#rp_note").innerHTML = esc(rev.note.text) + '<span class="ui-report__small">' + byHtml(rev.note.by, rev.note.at) + "</span>";
  const cg = (res.overview || {}).cargo || {}, rows = [["Goods", "goods"], ["Packing", "packing"], ["Arrangement", "arrangement"], ["Fill", "fill"]].filter(([, k]) => cg[k]);
  $("#rp_cargo_sec").hidden = !rows.length;
  $("#rp_cargo").innerHTML = rows.map(([t, k]) => "<div><b>" + t + "</b><span>" + esc(cg[k]) + "</span></div>").join("");
  const sw = res.software || {};
  $("#rp_foot").textContent = [sw.product, sw.version ? "version " + sw.version : "", "result " + rid].filter(Boolean).join(" · ");
}
$("#rp_print").onclick = () => window.print();
Ui.ready(load);
})();

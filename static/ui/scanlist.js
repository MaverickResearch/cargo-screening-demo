/* Scan screen, the recent scans at its left side:
   - a rail with one mark per scan, newest first: its risk (H, M, L, C, – no container, ! failed), bright while it
     waits for a decision and dim once decided; the open scan is outlined;
   - the Scans drawer over the image (button or "["): All, To review, High risk; each row has the thumbnail, the scan
     number (or the file), the time, the risk, the findings and the review;
   - "‹ 2 / 10 ›" in the top bar steps through the same list: newer, older.
   A click opens the scan (scan#<result id>). The list (GET api/results, the newest 60) is read when the screen opens,
   every 15 s while it is shown, when a scan is opened or finished, when the queue of the scanner changes and after
   every change of a review (the events ui-scan-open and ui-scans-changed, sent by scan.js and review.js).
   Needs scan.js (window.ScanPage) and shell.js (window.Ui). */
(function () {
"use strict";
const P = window.ScanPage, S = P.S, $ = P.$, esc = Ui.esc;
const LIMIT = 60, EVERY = 15000;
const L = {items: [], loaded: false, filter: "all", timer: null, soon: null, asking: false, again: false};
try { const f = localStorage.getItem("ui-scans-filter"); if (["all", "review", "high"].includes(f)) L.filter = f; } catch (e) { /* private window */ }

const riskKey = m => { const r = String(m.risk || "error").toLowerCase(); return r === "critical" ? "high" : r; };
const LETTER = {high: "H", medium: "M", low: "L", clear: "C", no_container: "–", error: "!"};
const label = m => m.scan_id || m.file || m.id;
const waits = m => !!m.review && m.review.state !== "decided" && riskKey(m) !== "error";   // waits for a decision
function time(m) {   // results keep the local time of the service
  const d = m.created ? new Date(m.created) : null, p = n => String(n).padStart(2, "0");
  if (!d || isNaN(d)) return "";
  const t = p(d.getHours()) + ":" + p(d.getMinutes());
  return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString("en-GB", {day: "numeric", month: "short"}) + " " + t;
}
function reviewText(m) {
  const r = m.review, k = riskKey(m);
  if (k === "error") return "failed";
  if (!r) return "";
  if (r.state === "decided") return r.decision === "clear" ? "cleared" : r.decision === "inspect" ? "suspect" : String(r.decision || "");
  if (r.state === "in_review") return "in review" + (r.total ? " " + r.reviewed + "/" + r.total : "");
  return "to review";
}
function subText(m) {
  const n = (m.findings || []).length, k = riskKey(m);
  const f = k === "no_container" ? "not analysed" : k === "error" ? "" : n ? n + " finding" + (n > 1 ? "s" : "") : "no findings";
  return [f, reviewText(m)].filter(Boolean).join(" · ");
}
const shown = () => L.items.filter(m => L.filter === "review" ? waits(m) : L.filter === "high" ? riskKey(m) === "high" : true);
const href = m => "#" + encodeURIComponent(m.id);

function paint() {
  const cur = S.rid, list = shown(), all = L.items, nWait = all.filter(waits).length;
  $("#sl_total").textContent = L.loaded ? String(all.length) : "";
  const cnt = $("#sl_count");
  cnt.textContent = nWait ? String(nWait) : "";
  cnt.title = nWait ? nWait + " of the recent scans wait" + (nWait > 1 ? "" : "s") + " for a decision" : "";
  document.querySelectorAll("#sl_filter [data-filter]").forEach(b => {
    const on = b.dataset.filter === L.filter; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on));
  });
  // the rail: one mark per scan
  const minis = all.map(m => {
    const r = Ui.result(m.risk || "error"), k = riskKey(m);
    return '<a class="ui-mini ' + r.level + (waits(m) ? "" : " is-decided") + (m.id === cur ? " is-current" : "") + '" href="' + esc(href(m)) +
      '" data-id="' + esc(m.id) + '" title="' + esc(label(m) + " · " + r.text + (subText(m) ? " · " + subText(m) : "")) + '">' + (LETTER[k] || "?") + "</a>";
  }).join("");
  const mi = $("#sl_minis");
  if (mi._html !== minis) { mi.innerHTML = minis; mi._html = minis; }
  // the drawer
  const rows = !L.loaded ? '<p class="he-muted ui-hint">Loading…</p>'
    : list.length ? list.map(m => {
      const r = Ui.result(m.risk || "error");
      return '<a class="ui-srow' + (m.id === cur ? " is-current" : "") + (waits(m) ? "" : " is-decided") + '" href="' + esc(href(m)) + '" data-id="' + esc(m.id) + '">' +
        '<img class="ui-srow__thumb" src="results/' + encodeURIComponent(m.id) + '/scan_thumb.jpg" loading="lazy" alt="">' +
        '<span class="ui-srow__body"><b class="ui-srow__name" title="' + esc(label(m)) + '">' + esc(label(m)) + "</b>" +
        '<span class="ui-srow__top"><span class="ui-chip ' + r.level + '">' + esc(r.text) + '</span><span class="he-muted">' + esc(time(m)) + "</span></span>" +
        '<span class="he-muted ui-srow__sub">' + esc(subText(m)) + "</span></span></a>";
    }).join("")
    : '<p class="he-muted ui-hint">' + (L.filter === "review" ? "No scan waits for a decision." : L.filter === "high" ? "No high-risk scans." : "No scans yet.") + "</p>";
  const sl = $("#sl_list");
  if (sl._html !== rows) {
    sl.innerHTML = rows; sl._html = rows;
    sl.querySelectorAll("img").forEach(i => { i.onerror = () => i.classList.add("is-missing"); });
  }
  // the place of the open scan in the list, in the top bar
  const i = all.findIndex(m => m.id === cur);
  $("#pager").hidden = i < 0;
  if (i >= 0) {
    $("#pg_pos").textContent = (i + 1) + " / " + all.length;
    $("#pg_prev").disabled = i === 0; $("#pg_next").disabled = i === all.length - 1;
  }
}
function step(d) {
  const i = L.items.findIndex(m => m.id === S.rid), m = i >= 0 ? L.items[i + d] : null;
  if (m) location.hash = href(m);
}
$("#pg_prev").onclick = () => step(-1);
$("#pg_next").onclick = () => step(1);
document.querySelectorAll("#sl_filter [data-filter]").forEach(b => {
  b.onclick = () => {
    L.filter = b.dataset.filter;
    try { localStorage.setItem("ui-scans-filter", L.filter); } catch (e) { /* private window */ }
    paint();
  };
});

async function refresh() {
  clearTimeout(L.timer); L.timer = null;
  if (L.asking) { L.again = true; return; }
  if (document.visibilityState !== "visible") return;
  L.asking = true;
  try {
    const r = await fetch("api/results?limit=" + LIMIT, {cache: "no-store"});
    if (r.status === 401) { Ui.toLogin(); return; }
    if (r.ok) { const j = await r.json(); if (Array.isArray(j)) { L.items = j; L.loaded = true; } }
  } catch (e) { /* the service may be restarting: asked again later */ }
  finally {
    L.asking = false;
    paint();
    if (L.again) { L.again = false; soon(); } else L.timer = setTimeout(refresh, EVERY);
  }
}
function soon() { clearTimeout(L.soon); L.soon = setTimeout(refresh, 400); }
window.addEventListener("ui-scans-changed", soon);
window.addEventListener("ui-scan-open", paint);
window.addEventListener("hashchange", paint);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
refresh();
})();

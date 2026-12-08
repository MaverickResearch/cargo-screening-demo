/* Scans screen. One table, newest first:
   - scans from the scanner software that have no result yet (GET api/queue): waiting, being analysed, or failed;
   - every saved result (GET api/results); a result of a scan from the scanner carries a "Scanner" mark.
   Filters by result, finding, review, source and name work in the page (on the newest 500 results: the count
   says so when there are more). The Review column shows the operator's review of each result (new, in review
   k / n, cleared or sent to inspection, by whom); "Review next" opens the oldest result without a decision (GET
   api/review/next). A result row opens it on the Scan screen (scan#<id>); a scan being analysed opens its live
   analysis. The bin takes a result out of the list and Undo brings it back: where operators log in, only a
   supervisor has it (GET api/me), and the Log keeps a "Bring back" for it. The queue is asked every 3 s while
   scans wait or run, else every 15 s; when it changes, the results are read again (a finished scan has become a
   result).
   A script loaded after this one can add a column between Findings and Analysis (window.ScansPage.add; see X);
   the screen starts when every script of the page has run. Needs shell.js (window.Ui). */
(function () {
"use strict";
const $ = s => document.querySelector(s), esc = Ui.esc;
const LIMIT = 500, FAST = 3000, SLOW = 15000;
let ALL = [], QUEUE = [], qVersion = null, queueOn = true, loaded = false, failed = "", timer = null, ME = null;
// who may take a scan out of the list: everyone where nobody logs in, else a supervisor (the service checks it too)
const mayRemove = () => !ME || !ME.login || ME.role === "supervisor";
// the added column: one <td> for a result row and one for a row of the queue; by default there is none
const X = {resultCell(m) { return ""; }, queueCell(x) { return ""; }};

// a package of the scanner without a result yet
const QSTATE = {
  queued:     {level: "is-info", icon: "fa-inbox", text: "Waiting"},
  processing: {level: "is-info", icon: "fa-spinner fa-pulse", text: "Analysing"},
  failed:     {level: "is-warn", icon: "fa-times", text: "Failed"}
};
const pending = x => x.status === "queued" || x.status === "processing";

function key(m) { const r = String(m.risk || "error").toLowerCase(); return r === "critical" ? "high" : r; }
function categories(m) { return (m.findings || []).map(f => f.grade || f.category || "foreign_object"); }
function findingsText(m) {
  // "Rifle, Ammunition ×2": types when the result has them, categories otherwise
  const count = new Map();
  (m.findings || []).forEach(f => {
    const name = Ui.TYPE[f.type] || Ui.CATEGORY[f.grade || f.category] || "Finding";
    count.set(name, (count.get(name) || 0) + 1);
  });
  return [...count].map(([name, n]) => n > 1 ? name + " ×" + n : name).join(", ");
}
function when(m) { return (m.created || "").replace("T", " ").slice(0, 16); }
function local(iso) {   // the receiver keeps UTC times; results keep the local time of the server, shown as is
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d)) return "";
  const p = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
const DECIDED = {clear: {text: "Cleared", level: "is-ok"}, inspect: {text: "Sent to inspection", level: "is-alarm"}};
function reviewCell(m) {
  const r = m.review, k = key(m);
  if (!r || k === "error") return '<td class="he-muted">—</td>';
  if (r.state === "decided") {
    const d = DECIDED[r.decision] || {text: r.decision, level: "is-idle"};
    return '<td><span class="he-sev"><span class="he-dot he-dot--table ' + d.level + '"></span>' + esc(d.text) + "</span>" +
      (r.by ? '<span class="ui-sub ui-sub--plain">' + esc(r.by) + "</span>" : "") + "</td>";
  }
  const doing = r.state === "in_review";
  return '<td><span class="he-sev"><span class="he-dot he-dot--table ' + (doing ? "is-info" : "is-warn") + '"></span>' +
    (doing ? "In review" : "To review") + (r.total ? '<span class="he-muted">· ' + r.reviewed + " / " + r.total + "</span>" : "") + "</span></td>";
}
function reviewOpen(m) { return m.review && m.review.state !== "decided" && key(m) !== "error"; }
function seconds(m) { const t = m.timings && m.timings.total_ms; return t != null ? (t / 1000).toFixed(1) + " s" : "—"; }
const fromScanner = m => m.source === "scanner";
const SCANNER_MARK = '<span class="he-badge he-badge--muted ui-src">Scanner</span>';

function resultRow(m) {
  const r = Ui.result(m.risk || "error"), n = (m.findings || []).length, k = key(m);
  const find = k === "no_container" || k === "error" ? "—"
    : n ? n + ' <span class="ui-find-types">· ' + esc(findingsText(m)) + "</span>" : "0";
  const sub = fromScanner(m) && m.image_name ? m.image_name : m.id;   // a scanner result's id is time + scan ID
  return '<tr tabindex="0" data-id="' + esc(m.id) + '" data-file="' + esc(m.file) + '">' +
    '<td><img class="ui-thumb" src="results/' + encodeURIComponent(m.id) + '/scan_thumb.jpg" loading="lazy" alt=""></td>' +
    '<td><span class="ui-file">' + esc(m.file) + "</span>" + (fromScanner(m) ? SCANNER_MARK : "") +
    '<span class="ui-sub">' + esc(sub) + "</span></td>" +
    '<td class="he-nowrap">' + esc(when(m)) + "</td>" +
    '<td class="he-nowrap"><span class="he-sev"><span class="he-dot he-dot--table ' + r.level + '"></span>' + esc(r.text) + "</span></td>" +
    "<td>" + find + "</td>" + reviewCell(m) + X.resultCell(m) +
    '<td class="he-table__num">' + seconds(m) + "</td>" +
    "<td>" + (mayRemove() ? '<button class="ui-iconbtn" type="button" data-del title="Remove from the list" aria-label="Remove ' + esc(m.file) + ' from the list">' +
    '<i class="fas fa-trash-alt"></i></button>' : "") + "</td></tr>";
}

function queueRow(x) {
  const st = QSTATE[x.status] || {level: "is-idle", icon: "fa-question", text: x.status};
  const note = x.status === "queued" ? (x.packages_ahead ? x.packages_ahead + " ahead" : "next")
    : x.status === "processing" ? "live" : "not analysed";
  return '<tr tabindex="0" class="ui-qrow" data-q="' + esc(x.scan_id) + '" data-id="' + esc(x.result_id || "") + '">' +
    '<td><span class="ui-thumb ui-thumb--icon ' + st.level + '"><i class="fas ' + st.icon + '"></i></span></td>' +
    '<td><span class="ui-file">' + esc(x.scan_id) + "</span>" + SCANNER_MARK +
    '<span class="ui-sub">' + esc(x.image_name || "") + "</span></td>" +
    '<td class="he-nowrap" title="Received">' + esc(local(x.received_at)) + "</td>" +
    '<td class="he-nowrap"><span class="he-sev"><span class="he-dot he-dot--table ' + st.level + '"></span>' + esc(st.text) +
    '<span class="he-muted">· ' + esc(note) + "</span></span></td>" +
    "<td>—</td><td>—</td>" + X.queueCell(x) + '<td class="he-table__num">—</td><td></td></tr>';
}

function textHit(text, ...fields) { return !text || fields.some(f => String(f || "").toLowerCase().includes(text)); }
function visible() {
  const res = $("#f_result").value, cat = $("#f_find").value, src = $("#f_source").value, text = $("#f_text").value.trim().toLowerCase();
  const rv = $("#f_review").value;
  const queue = QUEUE.filter(x => (!res || (res === "pending" ? pending(x) : res === "failed" && x.status === "failed")) &&
    !cat && !rv && src !== "upload" && textHit(text, x.scan_id, x.image_name));
  const results = res === "pending" || res === "failed" ? [] : ALL.filter(m => (!res || key(m) === res) &&
    (!cat || categories(m).includes(cat)) && (!src || (src === "scanner") === fromScanner(m)) &&
    (!rv || (rv === "open" ? reviewOpen(m) : m.review && m.review.decision === rv)) &&
    textHit(text, m.file, m.id, m.image_name));
  return {queue, results};
}

function countText(shown) {
  const total = ALL.length + QUEUE.length, n = shown.queue.length + shown.results.length;
  const a = QUEUE.filter(x => x.status === "processing").length, w = QUEUE.filter(x => x.status === "queued").length;
  const base = n === total ? total + " scan" + (total === 1 ? "" : "s") : n + " of " + total + " scans";
  return base + (a ? " · " + a + " analysing" : "") + (w ? " · " + w + " waiting" : "") +
    (ALL.length >= LIMIT ? " · the newest " + LIMIT + " results are listed" : "");
}

function render() {
  const shown = visible(), n = shown.queue.length + shown.results.length;
  $("#rows").innerHTML = shown.queue.map(queueRow).join("") + shown.results.map(resultRow).join("");
  $("#count").textContent = loaded ? countText(shown) : "";
  const none = $("#none");
  none.hidden = !!n || !loaded && !failed;
  none.textContent = failed ? "Could not load the list: " + failed
    : ALL.length + QUEUE.length ? "No scan matches the filters." : "No scans yet. Analyse one on the Scan screen.";
  document.querySelectorAll("#rows tr").forEach(tr => {
    const open = tr.dataset.q != null ? () => openQueued(tr.dataset.q) : () => { location.href = "scan#" + encodeURIComponent(tr.dataset.id); };
    tr.addEventListener("click", e => { if (!e.target.closest("[data-del]")) open(); });
    tr.addEventListener("keydown", e => { if (e.key === "Enter" && e.target === tr) open(); });
    const del = tr.querySelector("[data-del]");
    if (del) del.addEventListener("click", e => { e.stopPropagation(); remove(tr.dataset.id, tr.dataset.file); });
  });
}

function openQueued(scanId) {
  const x = QUEUE.find(i => i.scan_id === scanId);
  if (!x) return;
  if (x.result_id) { location.href = "scan#" + encodeURIComponent(x.result_id); return; }
  Ui.toast(x.status === "queued" ? scanId + " is waiting" + (x.packages_ahead ? ": " + x.packages_ahead + " ahead of it" : ", next in line")
    : scanId + ": the analysis did not complete", "info");
}

// ---------- reading the lists ----------
async function fetchResults() {
  const r = await fetch("api/results?limit=" + LIMIT, {cache: "no-store"});
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}
async function fetchQueue() {   // null when the service takes no scans from the scanner
  if (!queueOn) return null;
  const r = await fetch("api/queue", {cache: "no-store"});
  if (r.status === 404) { queueOn = false; return null; }
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}
async function load() {
  if (!ME) { try { const r = await fetch("api/me", {cache: "no-store"}); ME = r.ok ? await r.json() : null; } catch (e) { ME = null; } }
  const [res, q] = await Promise.allSettled([fetchResults(), fetchQueue()]);
  if (res.status === "fulfilled") { ALL = res.value; failed = ""; } else failed = res.reason.message;
  if (q.status === "fulfilled" && q.value) { QUEUE = q.value.items || []; qVersion = q.value.version; }
  loaded = true; render(); later(); nextScan();
}
// "Review next": the oldest result without a decision
let NEXT = null;
async function nextScan() {
  try { const r = await fetch("api/review/next", {cache: "no-store"}); NEXT = r.ok ? await r.json() : null; } catch (e) { NEXT = null; }
  const b = $("#review_next"), n = $("#review_left");
  b.disabled = !(NEXT && NEXT.id);
  n.hidden = !(NEXT && NEXT.left); n.textContent = NEXT ? NEXT.left : "";
  b.title = NEXT && NEXT.left ? NEXT.left + " scan" + (NEXT.left > 1 ? "s wait" : " waits") + " for a decision; the oldest opens" : "No scan waits for a decision";
}
$("#review_next").addEventListener("click", () => { if (NEXT && NEXT.id) location.href = "scan#" + encodeURIComponent(NEXT.id); });
async function poll() {
  timer = null;
  if (document.visibilityState !== "visible") return;   // load() runs again when the page is shown
  let q = null;
  try { q = await fetchQueue(); } catch (e) { /* the service may be restarting: ask again later */ }
  if (q && q.version !== qVersion) {
    qVersion = q.version; QUEUE = q.items || [];
    try { ALL = await fetchResults(); failed = ""; } catch (e) { /* keep the list shown */ }
    render();
  }
  later();
}
function later() {
  clearTimeout(timer); timer = null;
  if (queueOn) timer = setTimeout(poll, QUEUE.some(pending) ? FAST : SLOW);
}

async function remove(rid, file) {
  const name = file || rid;
  let r;
  try { r = await fetch("api/results/" + encodeURIComponent(rid), {method: "DELETE"}); }
  catch (e) { Ui.toast("Could not remove " + name + ": " + e.message, "error"); return; }
  if (!r.ok) {
    let m = r.statusText; try { m = (await r.json()).detail || m; } catch (e) { /* not JSON */ }
    Ui.toast("Could not remove " + name + ": " + m, "error"); return;
  }
  ALL = ALL.filter(m => m.id !== rid); render();
  Ui.toast("Removed " + name, "info", {label: "Undo", run: async () => {
    const u = await fetch("api/results/" + encodeURIComponent(rid) + "/restore", {method: "POST"}).catch(() => null);
    if (!u || !u.ok) { Ui.toast("Could not restore " + name, "error"); return; }
    await load();
  }});
}

["f_result", "f_find", "f_review", "f_source"].forEach(id => $("#" + id).addEventListener("change", render));
$("#f_text").addEventListener("input", render);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(); });
window.ScansPage = {add: x => Object.assign(X, x)};
Ui.ready(load);
})();

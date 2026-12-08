/* Scan screen, the operator's review. Loaded after scan.js, added through window.ScanPage.review. The service keeps
   the review: GET / POST api/results/<id>/review.
   - Every finding card gets Threat / False alarm (keys T and X on the selected finding) and a note. After a verdict
     the next finding without one is selected and zoomed to; after the last one the whole scan is shown again.
   - Mark (M) and Note (N) on the image become "Marked by the operator": areas the analysis missed and notes, drawn on
     the scan, listed in the panel, removable while the scan is open for review.
   - Note for this scan: saved as it is typed (after a pause).
   - The decision bar: how far the review is; Clear and Send to inspection open when every finding has a verdict;
     a decided scan is locked (a supervisor may reopen it); Next scan opens the oldest scan without a decision
     (GET api/review/next) and is open once this scan is decided. A new scan from the scanner opens by itself only
     over a scan that is decided (done, used by scan.js); one that arrived during the review opens right after the
     decision (ScanPage.scannerNext), and the bar names it meanwhile ("From the scanner", painted by scan.js).
   Who did what comes from the login (GET api/me); on the bench, which has no login, nobody is named. */
(function () {
"use strict";
const P = window.ScanPage, S = P.S, $ = P.$, esc = Ui.esc;
const R = {rid: null, data: null, failed: false, me: null, next: null, sel: null, deciding: false, noteTimer: null, seq: 0,
  bareSeq: -1, chain: Promise.resolve()};
const VERDICT = {threat: "Threat", false_alarm: "False alarm"};
const DECISION = {clear: {text: "Cleared", icon: "fa-check", level: "is-ok"}, inspect: {text: "Sent to inspection", icon: "fa-search", level: "is-alarm"}};

function me() {
  fetch("api/me", {cache: "no-store"}).then(r => r.ok ? r.json() : null).then(j => { R.me = j; paint(); }).catch(() => {});
}
const locked = () => !!(R.data && R.data.decision);
const supervisor = () => !R.me || !R.me.login || R.me.role === "supervisor";
function when(iso) {
  const d = iso ? new Date(iso) : null; if (!d || isNaN(d)) return "";
  const p = n => String(n).padStart(2, "0"), t = p(d.getHours()) + ":" + p(d.getMinutes()), today = new Date();
  return d.toDateString() === today.toDateString() ? t : d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + t;
}
const byline = (by, at) => [by, when(at)].filter(Boolean).join(" · ");
function marks(kind) { return ((R.data && R.data.marks) || []).filter(m => !kind || m.kind === kind); }
function markName(m) { const list = marks(m.kind); return (m.kind === "note" ? "Note " : "Area ") + (list.indexOf(m) + 1); }
function markTag(m) { const list = marks(m.kind); return (m.kind === "note" ? "N" : "A") + (list.indexOf(m) + 1); }

// ---------- reading and saving ----------
// 404: no review is kept for this result, there is nothing to decide. Any other failure is tried once more and then
// said in the panel (S.loadError): the scan may still need its decision, so it does not count as done.
async function load(rid, again) {
  const my = ++R.seq;
  let data = null, failed = false;
  try {
    const r = await fetch("api/results/" + encodeURIComponent(rid) + "/review", {cache: "no-store"});
    if (r.ok) data = await r.json(); else failed = r.status !== 404;
  } catch (e) { failed = true; }
  if (my !== R.seq || rid !== S.rid) return;
  if (failed && !again) { setTimeout(() => { if (my === R.seq && rid === S.rid) load(rid, true); }, 1500); return; }
  R.data = data; R.failed = failed; R.rid = rid;
  if (failed) S.loadError = "The review of this scan could not be loaded.";
  paint(); if (!R.data) P.render(); P.draw(); P.buildCrops(); nextCount();
}
/* One change at a time, in the order the operator made them: each answer is the whole review, so two requests in
   flight could come back in the other order and leave the older state on the screen (a note typed, then a verdict or
   the decision clicked at once). A change made for a scan that is no longer open is still sent, for that scan. */
function change(body, okText) {
  const rid = R.rid;
  if (!rid) return Promise.resolve(null);
  const run = async () => {
    try {
      const r = await fetch("api/results/" + encodeURIComponent(rid) + "/review", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
      let j = {}; try { j = await r.json(); } catch (e) { /* not JSON */ }
      if (!r.ok) {
        Ui.toast("Not saved: " + (j.detail || r.statusText), "error");
        // refused because the review is no longer what this screen shows (decided on another screen, or the scan
        // was removed from the list): read it again
        if ((r.status === 409 || r.status === 404) && rid === R.rid) load(rid);
        return null;
      }
      if (rid === R.rid) R.data = j;
      if (okText) Ui.toast(okText, "success");
      return j;
    } catch (e) { Ui.toast("Not saved: the service did not answer", "error"); return null; }
    finally { if (rid === R.rid) { paint(); P.draw(); P.buildCrops(); } }
  };
  const done = R.chain.then(run, run);
  R.chain = done.catch(() => null);
  return done;
}
async function nextCount() {
  try {
    const r = await fetch("api/review/next?current=" + encodeURIComponent(R.rid || ""), {cache: "no-store"});
    R.next = r.ok ? await r.json() : null;
  } catch (e) { R.next = null; }
  paintBar(); paintWaiting();
}

// ---------- verdicts ----------
function verdict(id) { const f = R.data && R.data.findings[String(id)]; return f ? f.verdict || null : null; }
async function setVerdict(id, value) {
  if (!R.data || locked()) return;
  const v = verdict(id) === value ? null : value;   // the same button again takes the verdict back
  const rid = R.rid, j = await change({op: "verdict", finding: id, value: v});
  if (!j || !v || rid !== R.rid) return;            // another scan was opened meanwhile: nothing to select here
  const left = S.findings.filter(f => !verdict(f.id));
  if (left.length) {   // on to the next finding without a verdict: after this one, else from the top
    const ids = S.findings.map(f => f.id), i = ids.indexOf(id);
    const nxt = left.find(f => ids.indexOf(f.id) > i) || left[0];
    P.select(nxt.id, true, true);
  } else {
    S.sel = null; P.select(null, false, false); P.zoomOut();
    const bar = $("#decide"); bar.classList.remove("ui-decide--ready"); void bar.offsetWidth; bar.classList.add("ui-decide--ready");
  }
}
function card(f) {
  if (!R.data) return "";
  const rec = R.data.findings[String(f.id)] || {}, v = rec.verdict || null, lock = locked() ? " disabled" : "";
  const note = rec.note || "";
  return '<div class="ui-verdict">' +
    '<button class="ui-vbtn ui-vbtn--threat' + (v === "threat" ? " is-on" : "") + '" type="button" data-v="threat" aria-pressed="' + (v === "threat") + '" title="Threat (T)"' + lock + '><i class="fas fa-check"></i>Threat</button>' +
    '<button class="ui-vbtn ui-vbtn--false' + (v === "false_alarm" ? " is-on" : "") + '" type="button" data-v="false_alarm" aria-pressed="' + (v === "false_alarm") + '" title="False alarm (X)"' + lock + '><i class="fas fa-times"></i>False alarm</button>' +
    '<button class="ui-vbtn ui-vbtn--note' + (note ? " is-on" : "") + '" type="button" data-note title="Note on this finding"' + (locked() && !note ? " disabled" : "") + '><i class="fas fa-comment-alt"></i><span class="he-visually-hidden">Note</span></button>' +
    "</div>" +
    (v ? '<div class="ui-find__by"><span class="ui-vtag ui-vtag--' + v + '">' + VERDICT[v] + "</span>" + esc(byline(rec.by, rec.at)) + "</div>" : "") +
    '<div class="ui-find__note"' + (note ? "" : " hidden") + '><textarea class="he-input" rows="2" maxlength="2000" placeholder="Note on this finding"' + (locked() ? " disabled" : "") + ">" + esc(note) + "</textarea></div>";
}
function cards(el) {
  el.querySelectorAll(".ui-find").forEach(c => {
    const id = +c.dataset.id;
    // the second click of a double click is not a second answer: it would take the verdict back
    c.querySelectorAll("[data-v]").forEach(b => { b.onclick = e => { e.stopPropagation(); if (e.detail > 1) return; P.select(id, false, false); setVerdict(id, b.dataset.v); }; });
    const nb = c.querySelector("[data-note]"), box = c.querySelector(".ui-find__note"), ta = box && box.querySelector("textarea");
    if (nb) nb.onclick = e => { e.stopPropagation(); box.hidden = !box.hidden; if (!box.hidden && ta) ta.focus(); };
    if (ta) ta.onchange = () => change({op: "finding_note", finding: id, text: ta.value});
  });
}

// ---------- marks and notes on the image ----------
function draw(c, lw) {
  if (!R.data) return;
  const col = P.colors(), font = getComputedStyle(document.body).fontFamily;
  marks().forEach(m => {
    const sel = R.sel === m.id;
    if (m.box) {
      const b = m.box;
      if (sel) { c.strokeStyle = col.white; c.lineWidth = 6 * lw; P.box(c, b); c.stroke(); }
      c.strokeStyle = col.accent; c.lineWidth = 3 * lw; P.box(c, b); c.stroke();
      P.tag(c, b, markTag(m) + " Operator" + (m.text ? ": " + clip(m.text, 32) : ""), sel ? col.white : col.accent, lw, sel);
    } else if (m.point) {
      const [x, y] = m.point, r = 11 * lw;
      c.fillStyle = sel ? col.white : col.accent; c.strokeStyle = col.bg; c.lineWidth = 2 * lw;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = sel ? col.accent : col.white; c.font = "700 " + (11 * lw) + "px " + font; c.textAlign = "center";
      c.fillText(markTag(m), x, y + 4 * lw); c.textAlign = "left";
      if (m.text) {
        c.font = "600 " + (12 * lw) + "px " + font;
        const t = clip(m.text, 48), w = c.measureText(t).width + 12 * lw, h = 20 * lw, bx = x + r + 5 * lw, by = y - h / 2;
        c.fillStyle = P.alpha(col.surface, 0.94); c.fillRect(bx, by, w, h);
        c.strokeStyle = col.accent; c.lineWidth = 1 * lw; c.strokeRect(bx, by, w, h);
        c.fillStyle = col.text; c.fillText(t, bx + 6 * lw, by + 14 * lw);
      }
    }
  });
}
function clip(t, n) { t = String(t || "").replace(/\s+/g, " "); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
function hit(p) {
  if (!R.data || !$("#t_marks").checked) return null;
  const v = P.curView(), tol = 12 * v.w / S.cw;
  for (const m of marks().slice().reverse()) {
    if (m.point && Math.hypot(p.x - m.point[0], p.y - m.point[1]) <= tol) return m.id;
    if (m.box && p.x >= m.box[0] - tol / 2 && p.x <= m.box[2] + tol / 2 && p.y >= m.box[1] - tol / 2 && p.y <= m.box[3] + tol / 2) return m.id;
  }
  return null;
}
function pick(id) {
  R.sel = id; P.draw(); paintMarks();
  const row = document.querySelector('#marks [data-mark="' + id + '"]'); if (row) row.scrollIntoView({block: "nearest", behavior: "smooth"});
}
async function place(kind, geom, text) {
  if (!R.data) { Ui.toast("Marks can be added once the analysis is finished", "warning"); return; }
  if (locked()) { Ui.toast("This scan has a decision: reopen it to add marks", "warning"); return; }
  const rid = R.rid, j = await change({op: "mark_add", kind, text, ...geom}, kind === "note" ? "Note pinned" : "Area marked");
  if (j && rid === R.rid) { const m = j.marks[j.marks.length - 1]; R.sel = m && m.id; P.draw(); paintMarks(); }
}
function paintMarks() {
  const sec = $("#mksec"), list = marks();
  sec.hidden = !R.data;
  if (!R.data) return;
  const a = marks("threat").length, n = marks("note").length;
  $("#mkcount").textContent = [a ? a + " area" + (a > 1 ? "s" : "") : "", n ? n + " note" + (n > 1 ? "s" : "") : ""].filter(Boolean).join(" · ");
  $("#marks").innerHTML = list.map(m =>
    '<div class="ui-mark ui-mark--' + m.kind + (R.sel === m.id ? " is-selected" : "") + '" data-mark="' + esc(m.id) + '">' +
    '<span class="ui-mark__icon"><i class="fas ' + (m.kind === "note" ? "fa-comment-alt" : "fa-vector-square") + '"></i></span>' +
    '<div class="ui-mark__body"><div class="ui-mark__title"><b>' + markName(m) + "</b>" + (m.kind === "threat" ? '<span class="he-muted"> · missed by the analysis</span>' : "") + "</div>" +
    (m.text ? '<div class="ui-mark__text">' + esc(m.text) + "</div>" : "") +
    '<div class="he-muted ui-mark__by">' + esc(byline(m.by, m.at)) + "</div></div>" +
    '<button class="ui-iconbtn" type="button" data-show title="Show on the scan" aria-label="Show ' + markName(m) + '"><i class="fas fa-search-plus"></i></button>' +
    (locked() ? "" : '<button class="ui-iconbtn" type="button" data-del title="Remove" aria-label="Remove ' + markName(m) + '"><i class="fas fa-trash-alt"></i></button>') +
    "</div>").join("");
  $("#marks").querySelectorAll(".ui-mark").forEach(row => {
    const m = marks().find(x => x.id === row.dataset.mark); if (!m) return;
    row.onclick = e => { if (!e.target.closest("[data-del]")) { R.sel = m.id; P.zoomBox(m.box || [m.point[0] - 60, m.point[1] - 60, m.point[0] + 60, m.point[1] + 60], m.box ? 3 : 2); paintMarks(); } };
    const del = row.querySelector("[data-del]");
    if (del) del.onclick = e => { e.stopPropagation(); change({op: "mark_remove", mark: m.id}, markName(m) + " removed"); };
  });
}

// ---------- note for the scan ----------
function paintNote() {
  const sec = $("#snsec"), ta = $("#scannote");
  sec.hidden = !R.data;
  if (!R.data) return;
  const n = R.data.note;
  if (document.activeElement !== ta) ta.value = n ? n.text : "";
  ta.disabled = locked();
  $("#sn_by").textContent = n ? byline(n.by, n.at) : "";
}
$("#scannote").addEventListener("input", () => {
  clearTimeout(R.noteTimer);
  R.noteTimer = setTimeout(saveNote, 900);
});
$("#scannote").addEventListener("blur", saveNote);
// saves the note if it differs from what the service has; also called before a decision, so no save can follow it
function saveNote() {
  clearTimeout(R.noteTimer); R.noteTimer = null;
  if (!R.data || locked()) return;
  const now = $("#scannote").value.trim(), was = R.data.note ? R.data.note.text : "";
  if (now !== was) change({op: "scan_note", text: now});
}

// ---------- the decision bar ----------
// its height, for the toasts that stand above it (ui.css, .ui-has-decide .he-toasts)
if (window.ResizeObserver) new ResizeObserver(() => {
  const bar = $("#decide"); if (!bar.hidden && bar.offsetHeight) document.body.style.setProperty("--ui-decide-h", bar.offsetHeight + "px");
}).observe($("#decide"));
function paintBar() {
  const bar = $("#decide"), d = R.data;
  bar.hidden = !d;
  document.body.classList.toggle("ui-has-decide", !!d);
  if (!d) return;
  const s = d.summary || {}, n = s.total || 0, k = s.reviewed || 0, dec = d.decision;
  const raw = S.risk === "no_container";      // nothing was looked for: the bar must not read as "nothing found"
  $("#d_count").textContent = raw ? "Not analysed" : n ? "Findings reviewed: " + k + " of " + n : "No findings to review";
  $("#d_bar").style.width = (raw ? 0 : n ? 100 * k / n : 100) + "%";
  $("#d_bar").parentNode.classList.toggle("is-done", !raw && (!n || k === n));
  const parts = [];
  if (s.threats) parts.push(s.threats + " threat" + (s.threats > 1 ? "s" : ""));
  if (s.false_alarms) parts.push(s.false_alarms + " false alarm" + (s.false_alarms > 1 ? "s" : ""));
  if (s.marks) parts.push(s.marks + " area" + (s.marks > 1 ? "s" : "") + " marked");
  if (s.notes) parts.push(s.notes + " note" + (s.notes > 1 ? "s" : ""));
  // once the scan is decided the line no longer asks for a decision
  $("#d_sub").textContent = parts.join(" · ") || (dec ? "Decided without marks or notes" : raw ? "Look over the scan yourself, then decide"
    : n ? "Mark each finding as Threat or False alarm" : "Look over the scan, then decide");
  // A save in flight does not close the buttons: leaving a note field saves it at the press of the mouse, and a
  // button that closed at that moment would swallow the click. The changes go out in order, so the decision follows.
  const ready = !dec && k === n && !R.deciding;
  ["d_clear", "d_inspect"].forEach(id => { const b = $("#" + id); b.hidden = !!dec; b.disabled = !ready; b.title = k < n ? "Give every finding a verdict first: " + (n - k) + " left" : ""; });
  $("#d_inspect").classList.toggle("ui-primary", ready && (s.threats > 0 || s.marks > 0));
  $("#d_clear").classList.toggle("ui-primary", ready && !raw && !s.threats && !s.marks);
  const st = $("#d_state");
  st.hidden = !dec;
  if (dec) {
    const D = DECISION[dec.value] || {text: dec.value, icon: "fa-flag", level: "is-idle"};
    st.className = "ui-decide__state " + D.level;
    st.innerHTML = '<i class="fas ' + D.icon + '"></i><span><b>' + D.text + "</b>" + (byline(dec.by, dec.at) ? '<span class="he-muted"> · ' + esc(byline(dec.by, dec.at)) + "</span>" : "") + "</span>";
  }
  $("#d_reopen").hidden = !dec || !supervisor();
  const left = R.next ? R.next.left : null, nb = $("#d_next");
  nb.disabled = !dec || !R.next || !R.next.id;
  nb.innerHTML = "Next scan" + (left ? '<span class="ui-count-badge">' + left + "</span>" : "") + '<i class="fas fa-arrow-right ui-btn__after"></i>';
  nb.title = !dec ? "Decide on this scan first" : left ? left + " scan" + (left > 1 ? "s wait" : " waits") + " for a decision" : "No other scan waits for a decision";
}
async function decide(value) {
  if (R.deciding) return;   // a second click while the first decision is on its way
  R.deciding = true;
  saveNote();               // a note still being typed goes first (the changes are sent in order)
  const rid = R.rid;
  let j = null;
  try { j = await change({op: "decide", value}, value === "clear" ? "Scan cleared" : "Scan sent to inspection"); }
  finally { R.deciding = false; paintBar(); }
  if (j && rid === R.rid && !P.scannerNext()) nextCount();   // a scan from the scanner that waited for this decision opens (scan.js)
}
$("#d_clear").onclick = () => decide("clear");
$("#d_inspect").onclick = () => decide("inspect");
$("#d_reopen").onclick = async () => { const rid = R.rid; if (await change({op: "reopen"}, "Scan reopened") && rid === R.rid) nextCount(); };
$("#d_next").onclick = async () => {
  await nextCount();
  if (R.next && R.next.id) location.hash = "#" + encodeURIComponent(R.next.id);
  else Ui.toast("No other scan waits for a decision", "info");
};

/* The scans that wait for a decision are counted on the Next scan button of the decision bar. A screen without that
   bar (no scan open, or the open one failed or could not be read) says it in the panel instead: how many analysed
   scans wait, with a button that opens the oldest, and the scan from the scanner that waits to be opened (the
   button is painted by scan.js). The count is asked for when such a screen appears, when the queue of the scanner
   changes, with every health answer (30 s) and when the page is shown again. */
const bare = () => !R.data && !S.running && !S.up && (!S.file || !!S.error || S.missing || !!S.loadError);
function paintWaiting() {
  const sec = $("#waitsec"); if (!sec) return;
  const on = bare(), n = on && R.next && R.next.id ? R.next.left : 0, p = on ? P.pending() : null;
  sec.hidden = !(n || p);
  $("#wait_text").hidden = !n; $("#wait_open").hidden = !n;
  if (n) $("#wait_text").textContent = n + " analysed scan" + (n > 1 ? "s wait" : " waits") + " for a decision.";
}
$("#wait_open").onclick = async () => {
  await nextCount();
  if (R.next && R.next.id) location.hash = "#" + encodeURIComponent(R.next.id);
};
const recount = () => { if (document.visibilityState === "visible") nextCount(); };
window.addEventListener("ui-health", recount);
document.addEventListener("visibilitychange", recount);

function paint() { paintMarks(); paintNote(); paintBar(); if (R.data) P.render(); }
function rendered() {
  if (bare() && R.bareSeq !== S.seq) { R.bareSeq = S.seq; nextCount(); }
  paintWaiting();
  if (R.data) { paintMarks(); paintNote(); paintBar(); }
}

// ---------- keys: T and X give the selected finding (or the first without a verdict) its verdict ----------
function key(e) {
  const k = Ui.keyName(e);
  if (e.repeat || (k !== "t" && k !== "x") || !R.data || locked() || !S.findings.length) return false;
  const f = S.findings.find(x => x.id === S.sel) || S.findings.find(x => !verdict(x.id));
  if (!f) return false;
  if (S.sel !== f.id) P.select(f.id, true, false);
  setVerdict(f.id, k === "t" ? "threat" : "false_alarm");
  return true;
}

P.review({
  reset() {
    const ta = $("#scannote");   // a note typed a moment ago is saved for the scan it was typed on, and does not follow to the next
    if (document.activeElement === ta) ta.blur(); else saveNote();
    ta.value = "";
    R.seq++; R.rid = null; R.data = null; R.failed = false; R.sel = null; R.next = null; paintMarks(); paintNote(); paintBar(); paintWaiting();
  },
  ready() { if (S.rid && S.result && !S.missing) load(S.rid); },
  // the open scan needs nothing more from the operator (a new scan from the scanner may then replace it): it has its
  // decision, or it has nothing to decide (no result, or no review kept for it); false while its review is read
  done() { return !S.result || S.missing || (R.rid === S.rid && !R.failed && (!R.data || locked())); },
  decided() { return R.rid === S.rid && locked(); },   // the open scan has its decision (false while its review is read)
  waiting() { paintWaiting(); recount(); },
  verdict, draw, card, cards, place, hit, pick, key, rendered
});
me();
})();

/* Scan screen, the operator's review. Loaded after scan.js, added through window.ScanPage.review. The service keeps
   the review: GET / POST api/results/<id>/review.
   - Every finding card has Threat, False alarm, Note and Zoom (keys T and X on the selected finding). After a verdict
     the next finding without one is selected (and zoomed to when the view is zoomed in); after the last one the whole
     scan is shown again. The note on a finding is saved with Save note (Ctrl+Enter) or when the box is left, and is
     drawn on the scan under its box.
   - Annotate (M) draws a box with a comment: A1, A2 … on the scan and in Notes. An annotation is a reason for
     Suspect. Reviews kept by earlier versions may have notes pinned to a point (N1 …): shown, and removable.
   - Note for this scan (Notes): saved as it is typed (after a pause).
   - The decision: Clear and Suspect in the middle of the bottom bar; each asks once more in a dialog over the screen
     (what the scan holds; a warning when an annotated scan is cleared). Every finding needs its verdict first; Clear
     is closed while a finding is a threat; Suspect needs a threat or an annotation (blockedWhy): a closed button looks
     closed and a click on it says why. A decided scan is locked: its button shows a lock and tells what was decided
     and by whom; a click on it lets a supervisor reopen the scan (asked in the same dialog).
   - Next scan (top bar) opens the oldest scan without a decision (GET api/review/next). Over a scan that still needs
     its decision it asks first: Stay, or Leave for later (the scan then comes after the others, for this browser
     tab). A new scan from the scanner opens by itself only over a scan that needs nothing more (done, used by
     scan.js); one that arrived during the review opens right after the decision (ScanPage.scannerNext), and the top
     bar names it meanwhile ("From the scanner", painted by scan.js).
   - The scale of the scan (Measure, Set scale) is kept with the review; only a supervisor sets it.
   Who did what comes from the login (GET api/me); on the bench, which has no login, nobody is named. */
(function () {
"use strict";
const P = window.ScanPage, S = P.S, $ = P.$, esc = Ui.esc;
const R = {rid: null, data: null, failed: false, me: null, next: null, sel: null, deciding: false, noteTimer: null, seq: 0,
  bareSeq: -1, chain: Promise.resolve()};
const VERDICT = {threat: "Threat", false_alarm: "False alarm"};
const DECISION = {clear: {text: "Cleared", icon: "fa-check", level: "is-ok"}, inspect: {text: "Suspect", icon: "fa-flag", level: "is-alarm"}};
const BOXES = ["annotation", "threat"];      // boxes drawn by the operator ("threat": the name earlier versions used)
const svg = d => '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + "</svg>";
const IC = {check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), flag: svg('<path d="M6 21V4h11l-2 4 2 4H6"/>'),   // as in _icons.html
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), note: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
  loupe: svg('<circle cx="10" cy="10" r="6"/><circle cx="10" cy="10" r="2"/><path d="M14.5 14.5L21 21"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  unlock: svg('<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>')};

function me() {
  fetch("api/me", {cache: "no-store"}).then(r => r.ok ? r.json() : null).then(j => { R.me = j; P.render(); }).catch(() => {});
}
const locked = () => !!(R.data && R.data.decision);
const supervisor = () => !R.me || !R.me.login || R.me.role === "supervisor";
const mine = () => !!R.data && R.rid === S.rid;            // the review shown is the one of the open scan
const plural = (n, one) => n + " " + one + (n === 1 ? "" : "s");
function when(iso) {
  const d = iso ? new Date(iso) : null; if (!d || isNaN(d)) return "";
  const p = n => String(n).padStart(2, "0"), t = p(d.getHours()) + ":" + p(d.getMinutes()), today = new Date();
  return d.toDateString() === today.toDateString() ? t : d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + t;
}
const byline = (by, at) => [by, when(at)].filter(Boolean).join(" · ");
const marks = () => (R.data && R.data.marks) || [];
const boxes = () => marks().filter(m => BOXES.includes(m.kind) && m.box);
const points = () => marks().filter(m => m.kind === "note" && m.point);
const markTag = m => m.box ? "A" + (boxes().indexOf(m) + 1) : "N" + (points().indexOf(m) + 1);
const markName = m => (m.box ? "Annotation " : "Note ") + markTag(m);
function counts() {
  const s = (R.data && R.data.summary) || {};
  return {n: s.total || 0, k: s.reviewed || 0, threats: s.threats || 0, falses: s.false_alarms || 0,
          ann: s.annotations != null ? s.annotations : s.marks || 0, notes: s.notes || 0};
}

// ---------- reading and saving ----------
// 404: no review is kept for this result, there is nothing to decide. Any other failure is tried once more and then
// said on the image (S.loadError): the scan may still need its decision, so it does not count as done.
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
  paint(); nextCount();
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
      if (r.status === 401) { Ui.toLogin(); return null; }
      if (!r.ok) {
        Ui.toast("Not saved: " + (j.detail || r.statusText), "error");
        // refused because the review is no longer what this screen shows (decided on another screen, or the scan
        // was removed from the list): read it again
        if ((r.status === 409 || r.status === 404) && rid === R.rid) load(rid);
        return null;
      }
      if (rid === R.rid) R.data = j;
      window.dispatchEvent(new Event("ui-scans-changed"));   // the list of recent scans shows the review
      if (okText) Ui.toast(typeof okText === "function" ? okText(j) : okText, "success");
      return j;
    } catch (e) { Ui.toast("Not saved: the service did not answer", "error"); return null; }
    finally { if (rid === R.rid) paint(); }
  };
  const done = R.chain.then(run, run);
  R.chain = done.catch(() => null);
  return done;
}

// ---------- the scans that wait for a decision; Next scan, Leave for later ----------
// The scans left for later are kept for this browser tab; the service puts them after the others.
function later() {
  try { const l = JSON.parse(sessionStorage.getItem("ui-later") || "[]"); return Array.isArray(l) ? l.filter(x => typeof x === "string") : []; }
  catch (e) { return []; }
}
function setLater(list) { try { sessionStorage.setItem("ui-later", JSON.stringify(list.slice(-200))); } catch (e) { /* private window */ } }
async function nextCount() {
  const q = "current=" + encodeURIComponent(R.rid || S.rid || "") + "&later=" + encodeURIComponent(later().join(","));
  try {
    const r = await fetch("api/review/next?" + q, {cache: "no-store"});
    R.next = r.ok ? await r.json() : null;
  } catch (e) { R.next = null; }
  paintNext(); paintWaiting();
}
const needsDecision = () => mine() && !locked() && !R.failed;
function paintNext() {
  const left = R.next ? R.next.left || 0 : 0, nb = $("#d_next"), badge = $("#d_left");
  badge.hidden = !left; badge.textContent = left ? String(left) : "";
  nb.classList.toggle("is-ready", mine() && locked() && left > 0);
  nb.title = (left ? plural(left, "scan") + (left > 1 ? " wait" : " waits") + " for a decision" : "No other scan waits for a decision") +
    (left && needsDecision() ? ". This scan has no decision yet" : "");
}
function go(id) { location.hash = "#" + encodeURIComponent(id); }
async function nextScan() {
  closeLater();
  await nextCount();
  if (!R.next || !R.next.id) { Ui.toast("No other scan waits for a decision", "info"); return; }
  if (needsDecision()) { openLater(); return; }
  go(R.next.id);
}
function openLater() {
  const pop = $("#laterpop"), bar = document.querySelector(".ui-top").getBoundingClientRect(), r = $("#d_next").getBoundingClientRect();
  pop.hidden = false;
  pop.style.left = Math.max(8, Math.min(r.left - bar.left, bar.width - pop.offsetWidth - 8)) + "px";
  $("#lp_later").focus();
}
function closeLater() { $("#laterpop").hidden = true; }
$("#d_next").onclick = e => { e.stopPropagation(); if (!$("#laterpop").hidden) closeLater(); else nextScan(); };
$("#lp_stay").onclick = closeLater;
$("#lp_later").onclick = async () => {
  const rid = R.rid, name = $("#vname").textContent;
  closeLater();
  if (rid) setLater(later().filter(x => x !== rid).concat(rid));
  await nextCount();
  if (R.next && R.next.id && R.next.id !== rid) { go(R.next.id); Ui.toast(name + " is left for later: it waits in Scans, To review", "info"); }
  else Ui.toast("No other scan waits for a decision", "info");
};

// ---------- verdicts ----------
function verdict(id) { const f = R.data && R.data.findings[String(id)]; return f ? f.verdict || null : null; }
function note(id) { const f = R.data && R.data.findings[String(id)]; return f && f.note ? f.note : ""; }
async function setVerdict(id, value) {
  if (!R.data || locked()) return;
  const v = verdict(id) === value ? null : value;   // the same button again takes the verdict back
  const rid = R.rid, j = await change({op: "verdict", finding: id, value: v});
  if (!j || !v || rid !== R.rid) return;            // another scan was opened meanwhile: nothing to select here
  const left = S.findings.filter(f => !verdict(f.id));
  if (left.length) {   // on to the next finding without a verdict: after this one, else from the top
    const ids = S.findings.map(f => f.id), i = ids.indexOf(id);
    const nxt = left.find(f => ids.indexOf(f.id) > i) || left[0];
    P.select(nxt.id, true, !!S.view);              // the view moves only when it is zoomed in: else it stays still
  } else {             // every finding has its verdict: the whole scan, and the decision buttons say they are open
    P.select(null, false, false); P.zoomOut();
    const g = document.querySelector(".ui-decide"); g.classList.remove("is-pulse"); void g.offsetWidth; g.classList.add("is-pulse");
  }
}
const noteChanged = (id, text) => String(text).trim() !== note(id).trim();
function saveFindingNote(id, text, said) {
  if (!R.data || locked() || !noteChanged(id, text)) return;
  change({op: "finding_note", finding: id, text}, said ? (String(text).trim() ? "Note saved" : "Note removed") : "");
}
function card(f) {
  const zoom = '<button class="ui-vbtn ui-vbtn--zoom" type="button" data-zoom title="Zoom to this finding">' + IC.loupe + "Zoom</button>";
  if (!R.data) return '<div class="ui-verdict ui-verdict--only">' + zoom + "</div>";
  const rec = R.data.findings[String(f.id)] || {}, v = rec.verdict || null, lock = locked() ? " disabled" : "", text = rec.note || "";
  const vb = (key, cls, icon, label, k) => '<button class="ui-vbtn ui-vbtn--' + cls + (v === key ? " is-on" : "") + '" type="button" data-v="' + key +
    '" aria-pressed="' + (v === key) + '" title="' + label + " (" + k + ')"' + lock + ">" + icon + label + "</button>";
  return '<div class="ui-verdict">' + vb("threat", "threat", IC.check, "Threat", "T") + vb("false_alarm", "false", IC.x, "False alarm", "X") +
    '<button class="ui-vbtn ui-vbtn--note' + (text ? " is-on" : "") + '" type="button" data-note title="A note on this finding, shown on the scan under its box"' +
    (locked() && !text ? " disabled" : "") + ">" + IC.note + "Note</button>" + zoom + "</div>" +
    (v ? '<div class="ui-find__by"><span class="ui-vtag ui-vtag--' + v + '">' + VERDICT[v] + "</span>" + esc(byline(rec.by, rec.at)) + "</div>" : "") +
    '<div class="ui-find__note"' + (text ? "" : " hidden") + '><textarea class="he-input" rows="2" maxlength="2000" placeholder="Note on this finding"' + lock + ">" + esc(text) + "</textarea>" +
    (locked() ? "" : '<div class="ui-find__notebtns"><span class="he-muted" data-note-state></span>' +
      '<button class="he-btn he-btn--accent ui-btn-sm" type="button" data-note-save disabled title="Save the note (Ctrl+Enter)">Save note</button></div>') + "</div>";
}
function cards(el) {
  el.querySelectorAll(".ui-find").forEach(c => {
    const id = +c.dataset.id;
    // the second click of a double click is not a second answer: it would take the verdict back
    c.querySelectorAll("[data-v]").forEach(b => { b.onclick = e => { e.stopPropagation(); if (e.detail > 1) return; P.select(id, false, false); setVerdict(id, b.dataset.v); }; });
    const zb = c.querySelector("[data-zoom]"); if (zb) zb.onclick = e => { e.stopPropagation(); P.select(id, false, true); };
    const nb = c.querySelector("[data-note]"), box = c.querySelector(".ui-find__note"), ta = box && box.querySelector("textarea");
    if (nb) nb.onclick = e => {     // on another finding's card it first selects that finding, with its note open
      e.stopPropagation();
      const was = c.classList.contains("is-selected");
      if (!was) P.select(id, false, false);
      box.hidden = was ? !box.hidden : false;
      if (!box.hidden && ta && !ta.disabled) ta.focus();
    };
    if (ta) {
      const sv = c.querySelector("[data-note-save]"), state = c.querySelector("[data-note-state]");
      let byButton = false;          // the button is being pressed: the box loses the focus first, and its change waits
      const sync = () => {
        const dirty = noteChanged(id, ta.value);
        if (sv) sv.disabled = !dirty;
        if (state) state.textContent = dirty ? "Not saved yet" : note(id) ? "Saved · shown on the scan" : "";
      };
      ta.oninput = sync;
      ta.onchange = () => { if (byButton) { byButton = false; return; } saveFindingNote(id, ta.value); };
      ta.onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && sv && !sv.disabled) { e.preventDefault(); saveFindingNote(id, ta.value, true); } };
      if (sv) {
        sv.onpointerdown = () => { byButton = true; };
        sv.onclick = e => { e.stopPropagation(); byButton = false; saveFindingNote(id, ta.value, true); };
      }
      sync();
    }
  });
}

// ---------- annotations and notes on the image ----------
function draw(c, lw) {
  if (!R.data) return;
  const col = P.colors(), font = getComputedStyle(document.body).fontFamily;
  boxes().forEach(m => {
    const sel = R.sel === m.id, b = m.box;
    c.fillStyle = P.alpha(col.accent, sel ? 0.24 : 0.13); P.box(c, b); c.fill();
    if (sel) { c.strokeStyle = col.white; c.lineWidth = 6 * lw; P.box(c, b); c.stroke(); }
    c.strokeStyle = col.accent; c.lineWidth = 2.5 * lw; P.box(c, b); c.stroke();
    P.tag(c, b, markTag(m) + (m.text ? " · " + P.clip(m.text, 40) : ""), sel ? col.white : col.accent, lw, sel);
  });
  points().forEach(m => {
    const sel = R.sel === m.id, [x, y] = m.point, r = 11 * lw;
    c.fillStyle = sel ? col.white : col.accent; c.strokeStyle = col.bg; c.lineWidth = 2 * lw;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = sel ? col.accent : col.on; c.font = "700 " + (11 * lw) + "px " + font; c.textAlign = "center";
    c.fillText(markTag(m), x, y + 4 * lw); c.textAlign = "left";
    if (m.text) {
      c.font = "600 " + (12 * lw) + "px " + font;
      const t = P.clip(m.text, 48), w = c.measureText(t).width + 12 * lw, h = 20 * lw, bx = x + r + 5 * lw, by = y - h / 2;
      c.fillStyle = P.alpha(col.surface, 0.94); c.fillRect(bx, by, w, h);
      c.strokeStyle = col.accent; c.lineWidth = 1 * lw; c.strokeRect(bx, by, w, h);
      c.fillStyle = col.text; c.fillText(t, bx + 6 * lw, by + 14 * lw);
    }
  });
}
function hit(p) {
  if (!R.data || S.hideAll || !$("#t_marks").checked) return null;
  const v = P.curView(), tol = 12 * v.w / S.cw;
  for (const m of marks().slice().reverse()) {
    if (m.point && Math.hypot(p.x - m.point[0], p.y - m.point[1]) <= tol) return m.id;
    if (m.box && p.x >= m.box[0] - tol / 2 && p.x <= m.box[2] + tol / 2 && p.y >= m.box[1] - tol / 2 && p.y <= m.box[3] + tol / 2) return m.id;
  }
  return null;
}
function pick(id) {
  R.sel = id; P.draw(); paintMarks();
  const row = document.querySelector('#marks [data-mark="' + CSS.escape(id) + '"]'); if (row) row.scrollIntoView({block: "nearest", behavior: "smooth"});
}
// why the operator cannot annotate the open scan now ("" = can)
function cannotAnnotate() {
  if (!S.result || S.running) return "Annotations can be added once the analysis is finished";
  if (!mine()) return R.failed ? "The review of this scan could not be loaded" : "There is nothing to review in this scan";
  if (locked()) return "This scan has a decision: " + (supervisor() ? "reopen it to annotate it" : "only a supervisor can reopen it");
  return "";
}
async function place(kind, geom, text) {
  const why = cannotAnnotate(); if (why) { Ui.toast(why, "warning"); return; }
  const rid = R.rid, j = await change({op: "mark_add", kind, text, ...geom});
  if (!j || rid !== R.rid) return;
  const m = j.marks[j.marks.length - 1];
  R.sel = m && m.id; P.draw(); paintMarks();
  Ui.toast((m ? markName(m) : "Annotation") + " added", "success");
}
function paintMarks() {
  const sec = $("#mksec"), list = boxes().concat(points()), a = boxes().length, n = points().length;
  sec.hidden = !R.data;
  $("#ov_na").textContent = a ? String(a) : "";
  if (!R.data) return;
  $("#mkcount").textContent = [a ? plural(a, "annotation") : "", n ? plural(n, "note") : ""].filter(Boolean).join(" · ");
  const html = list.map(m =>
    '<div class="ui-mark' + (m.box ? "" : " ui-mark--note") + (R.sel === m.id ? " is-selected" : "") + '" data-mark="' + esc(m.id) + '">' +
    '<span class="ui-mark__tag">' + markTag(m) + "</span>" +
    '<div class="ui-mark__body">' + (m.text ? '<div class="ui-mark__text">' + esc(m.text) + "</div>" : '<div class="ui-mark__text he-muted">No comment</div>') +
    '<div class="he-muted ui-mark__by">' + esc(byline(m.by, m.at)) + "</div></div>" +
    '<button class="ui-iconbtn" type="button" data-show title="Show on the scan" aria-label="Show ' + markName(m) + '">' + IC.loupe + "</button>" +
    (locked() ? "" : '<button class="ui-iconbtn" type="button" data-del title="Remove" aria-label="Remove ' + markName(m) + '">' + IC.trash + "</button>") +
    "</div>").join("") || '<p class="he-muted ui-hint">No annotations yet.</p>';
  const el = $("#marks");
  if (el._html === html) return;     // built again only when it changed: a click on a row must not lose its row
  el.innerHTML = html; el._html = html;
  el.querySelectorAll(".ui-mark").forEach(row => {
    const m = marks().find(x => x.id === row.dataset.mark); if (!m) return;
    row.onclick = e => {
      if (e.target.closest("[data-del]")) return;
      R.sel = m.id; P.zoomBox(m.box || [m.point[0] - 60, m.point[1] - 60, m.point[0] + 60, m.point[1] + 60], m.box ? 3 : 2); paintMarks(); P.draw();
    };
    const del = row.querySelector("[data-del]");
    if (del) del.onclick = e => { e.stopPropagation(); change({op: "mark_remove", mark: m.id}, markName(m) + " removed"); };
  });
}

// ---------- note for the scan ----------
function paintNote() {
  const sec = $("#snsec"), ta = $("#scannote"), none = $("#notes_none");
  sec.hidden = !R.data;
  none.hidden = !!R.data;
  if (!R.data) {
    none.textContent = !S.file ? "No scan open." : R.failed ? "The review of this scan could not be loaded."
      : S.running || !S.result ? "Notes and annotations can be added once the analysis is finished." : "There is nothing to review in this scan.";
    $("#ncount").textContent = "";
    return;
  }
  const n = R.data.note;
  if (document.activeElement !== ta) ta.value = n ? n.text : "";
  ta.disabled = locked();
  $("#sn_by").textContent = n ? byline(n.by, n.at) : "";
  const k = boxes().length + points().length + (n && n.text ? 1 : 0);
  $("#ncount").textContent = k ? String(k) : "";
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

// ---------- how far the review is (Findings) ----------
function paintSummary() {
  const box = $("#decide"), d = R.data;
  box.hidden = !d;
  if (!d) return;
  const c = counts(), dec = d.decision, raw = S.risk === "no_container";   // nothing was looked for: not "nothing found"
  $("#d_count").textContent = raw ? "Not analysed" : c.n ? c.k + " of " + c.n + " reviewed" : "No findings to review";
  $("#d_bar").style.width = (raw ? 0 : c.n ? 100 * c.k / c.n : 100) + "%";
  $("#d_bar").parentNode.classList.toggle("is-done", !raw && (!c.n || c.k === c.n));
  const parts = [c.threats ? plural(c.threats, "threat") : "", c.falses ? plural(c.falses, "false alarm") : "",
    c.ann ? plural(c.ann, "annotation") : "", c.notes ? plural(c.notes, "note") : ""].filter(Boolean);
  // once the scan is decided the line no longer asks for anything
  $("#d_sub").textContent = parts.join(" · ") || (dec ? "Decided without verdicts or annotations" : raw ? "Look over the scan yourself, then decide"
    : c.n ? "Mark each finding as Threat or False alarm" : "Look over the scan, then decide");
  const st = $("#d_state");
  st.hidden = !dec;
  if (dec) {
    const D = DECISION[dec.value] || {text: dec.value, icon: "fa-flag", level: "is-idle"}, who = byline(dec.by, dec.at);
    st.className = "ui-review__state " + D.level;
    st.innerHTML = IC.lock + "<span>Decision: <b>" + esc(D.text) + "</b>" + (who ? " · " + esc(who) : "") + "</span>";
  }
}

// ---------- the decision: Clear and Suspect in the bottom bar ----------
// why Clear or Suspect cannot be taken now, "" when it can: the button then looks closed and a click on it says why
function blockedWhy(value) {
  const d = mine() ? R.data : null, c = counts();
  if (!d) return S.running ? "The analysis is not finished yet" : !S.file ? "No scan open"
    : R.failed ? "The review of this scan could not be loaded" : "Nothing to decide on this scan";
  if (R.deciding) return "The decision is on its way";
  if (c.k < c.n) return "Give every finding a verdict first: " + c.k + " of " + c.n + " reviewed";
  if (value === "clear" && c.threats) return "Clear is not possible: " + (c.threats > 1 ? c.threats + " findings are" : "a finding is") +
    " marked as a threat. Mark the scan as Suspect, or change the verdict";
  if (value === "inspect" && !c.threats && !c.ann) return "Suspect needs a finding marked as a threat or an annotation: " +
    "mark a finding as Threat, or annotate an area of the scan (M)";
  return "";
}
function paintDecide() {
  const d = mine() ? R.data : null, dec = d && d.decision;
  const D = dec ? DECISION[dec.value] || {text: dec.value} : null, who = dec ? byline(dec.by, dec.at) : "";
  [[$("#d_clear"), "clear", "Clear: nothing in this scan needs inspection"],
   [$("#d_inspect"), "inspect", "Suspect: the scan goes to inspection"]].forEach(([b, v, what]) => {
    const chosen = !!dec && dec.value === v, why = dec ? "" : blockedWhy(v);
    b.disabled = !!dec && !chosen;                  // the other answer of a decided scan
    b.classList.toggle("is-decided", chosen);
    b.classList.toggle("is-blocked", !!why);        // looks closed; a click says why (askDecision)
    if (why) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
    b.classList.toggle("is-suggested", !dec && !why);
    b.title = chosen ? D.text + (who ? " · " + who : "") + ". Locked" + (supervisor() ? ": click to reopen" : ": only a supervisor can reopen it")
      : dec ? "Decided: " + D.text : why ? what.split(":")[0] + ". " + why : what;
    b.setAttribute("aria-label", b.title);
  });
}
function summaryText() {
  const c = counts(), parts = [];
  if (S.risk === "no_container") parts.push("The scan was not analysed: no container was found.");
  else if (!c.n) parts.push("No findings.");
  else parts.push(plural(c.n, "finding") + ": " + [c.threats ? plural(c.threats, "threat") : "", c.falses ? plural(c.falses, "false alarm") : ""].filter(Boolean).join(", ") + ".");
  parts.push(c.ann ? plural(c.ann, "annotation") + "." : "No annotations.");
  return parts.join(" ");
}
function scanName() {
  const n = ($("#vname").textContent || "").trim();
  return n && n !== "—" ? "scan " + n : "this scan";
}

// ---------- the dialog of Clear, Suspect and Reopen: answers true (the button of the action) or false ----------
const CF = {open: false, done: null, back: null};
function confirmBox(o) {
  $("#confirm").className = "ui-confirm ui-confirm--" + o.kind;
  $("#cf_icon").innerHTML = o.icon;
  $("#cf_title").textContent = o.title; $("#cf_text").textContent = o.text;
  $("#cf_facts").hidden = !o.facts; $("#cf_facts").textContent = o.facts || "";
  $("#cf_warn").hidden = !o.warn; $("#cf_warn").textContent = o.warn || "";
  $("#cf_note").textContent = o.note || "";
  $("#cf_ok").innerHTML = o.icon + "<span>" + esc(o.ok) + "</span>";
  CF.back = document.activeElement; CF.open = true; $("#confirm").hidden = false; $("#cf_ok").focus();
  return new Promise(res => {
    CF.done = yes => {
      CF.open = false; CF.done = null; $("#confirm").hidden = true;
      if (CF.back && CF.back.focus) CF.back.focus();
      res(yes);
    };
  });
}
$("#cf_ok").onclick = () => { if (CF.done) CF.done(true); };
$("#cf_cancel").onclick = () => { if (CF.done) CF.done(false); };
$("#confirm").addEventListener("pointerdown", e => { if (e.target === e.currentTarget && CF.done) CF.done(false); });
// while the dialog is open the keys are its own: Esc cancels, Enter takes the focused button, Tab goes to the other one
window.addEventListener("keydown", e => {
  if (!CF.open) return;
  e.stopPropagation();
  if (e.key === "Escape") { e.preventDefault(); CF.done(false); }
  else if (e.key === "Enter") { e.preventDefault(); if (!e.repeat) CF.done(document.activeElement !== $("#cf_cancel")); }
  else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === $("#cf_ok") ? $("#cf_cancel") : $("#cf_ok")).focus(); }
}, true);
function confirmDecision(value) {
  const c = counts(), clear = value === "clear", name = scanName();
  return confirmBox({kind: value, icon: clear ? IC.check : IC.flag,
    title: clear ? "Clear " + name + "?" : "Mark " + name + " as Suspect?",
    text: clear ? "Nothing in this scan needs inspection." : "The scan goes to inspection.",
    facts: summaryText(),
    warn: clear && c.ann ? "You annotated " + plural(c.ann, "area") + " of this scan. Clear means the scan is not inspected." : "",
    note: "The review is locked after this." + (supervisor() ? " You can reopen the scan to change it." : " Only a supervisor can reopen the scan."),
    ok: clear ? "Clear" : "Suspect"});
}
async function askDecision(value) {
  const d = mine() ? R.data : null;
  if (CF.open) return;
  if (d && d.decision) { if (d.decision.value === value) askReopen(); return; }
  const why = blockedWhy(value);
  if (why) { Ui.toast(why, "warning"); return; }
  const rid = R.rid;
  if (!(await confirmDecision(value)) || rid !== R.rid || !mine() || locked()) return;
  decide(value);
}
async function askReopen() {
  const dec = R.data && R.data.decision;
  if (!dec || CF.open) return;
  if (!supervisor()) { Ui.toast("This scan is locked by its decision: only a supervisor can reopen it", "warning"); return; }
  const rid = R.rid, D = DECISION[dec.value] || {text: dec.value}, who = byline(dec.by, dec.at);
  const yes = await confirmBox({kind: "reopen", icon: IC.unlock, title: "Reopen " + scanName() + "?",
    text: "The decision is taken back, so the review can be changed.",
    facts: "Decision now: " + D.text + (who ? " · " + who : ""),
    note: "The scan then waits for a decision again.", ok: "Reopen"});
  if (!yes || rid !== R.rid || !locked()) return;
  if (await change({op: "reopen"}, "Scan reopened") && rid === R.rid) nextCount();
}
async function decide(value) {
  if (R.deciding || !value) return;   // a second click while the first decision is on its way
  R.deciding = true;
  saveNote();                         // a note still being typed goes first (the changes are sent in order)
  const rid = R.rid;
  let j = null;
  try { j = await change({op: "decide", value}, value === "clear" ? "Scan cleared" : "Scan marked as suspect"); }
  finally { R.deciding = false; paintDecide(); }
  if (!j) return;
  setLater(later().filter(x => x !== rid));
  if (rid === R.rid && !P.scannerNext()) nextCount();   // a scan from the scanner that waited for this decision opens (scan.js)
}
[["#d_clear", "clear"], ["#d_inspect", "inspect"]].forEach(([sel, v]) => {
  $(sel).onclick = e => { e.stopPropagation(); askDecision(v); };
});
document.addEventListener("click", e => {
  if (!$("#laterpop").hidden && !e.target.closest("#laterpop, #d_next")) closeLater();
});
// Esc closes the popover of Next scan before the screen does anything else with it
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("#laterpop").hidden) { closeLater(); e.stopPropagation(); }
}, true);

/* The scans that wait for a decision are counted on Next scan in the top bar. An empty screen (no scan open, or the
   open one failed or could not be read) says it on the image as well: how many analysed scans wait, with a button
   that opens the oldest, and the scan from the scanner that waits to be opened (the button is painted by scan.js).
   The count is asked for when a scan opens and when its review is read, when the queue of the scanner changes,
   with every health answer (30 s) and when the page is shown again. */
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
  if (R.next && R.next.id) go(R.next.id);
};
const recount = () => { if (document.visibilityState === "visible") nextCount(); };
window.addEventListener("ui-health", recount);
document.addEventListener("visibilitychange", recount);

// the panel, and the image: the verdicts colour the boxes, the annotations and notes are drawn on it
function paint() { P.setScanScale(mine() ? R.data.scale : null); P.render(); P.draw(); }
function rendered() {
  if (bare() && R.bareSeq !== S.seq) { R.bareSeq = S.seq; nextCount(); }
  paintWaiting(); paintMarks(); paintNote(); paintSummary(); paintDecide(); paintNext();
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
    if (CF.done) CF.done(false); closeLater();
    R.seq++; R.rid = null; R.data = null; R.failed = false; R.sel = null;
    paintMarks(); paintNote(); paintSummary(); paintDecide(); paintWaiting();
    nextCount();                 // the count on Next scan leaves out the scan now open
  },
  ready() { if (S.rid && S.result && !S.missing) load(S.rid); },
  // the open scan needs nothing more from the operator (a new scan from the scanner may then replace it): it has its
  // decision, or it has nothing to decide (no result, or no review kept for it); false while its review is read
  done() { return !S.result || S.missing || (R.rid === S.rid && !R.failed && (!R.data || locked())); },
  decided() { return R.rid === S.rid && locked(); },   // the open scan has its decision (false while its review is read)
  waiting() { paintWaiting(); recount(); },
  asking() { return CF.open; },        // the dialog of a decision or a reopen is open: the screen is not free
  canScale() { return mine(); },
  setScale(value) { return change({op: "scale", value}); },
  verdict, note, draw, card, cards, place, hit, pick, key, rendered, cannotAnnotate
});
me();
})();

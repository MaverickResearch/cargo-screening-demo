/* Review log: GET api/review/log, newest first (the newest 2000 entries: the count says so when there are more);
   filters work in the page; a row of a scan opens it. A supervisor has "Bring back" on the entry of a scan that
   was removed from the list. Needs shell.js (window.Ui). */
(function () {
"use strict";
const $ = s => document.querySelector(s), esc = Ui.esc;
const LIMIT = 2000;
let ALL = [], FAILED = "", ME = null;
const supervisor = () => !ME || !ME.login || ME.role === "supervisor";
const VERDICT = {threat: "Threat", false_alarm: "False alarm"};
const DECISION = {clear: "Cleared", inspect: "Suspect"};
const SETTING = {analyse_without_container: "analyse the whole frame if no container is found", container_threshold: "container threshold",
  pixel_size: "scanner pixel size"};
function settingValue(e) {
  const v = e.value;
  if (e.key === "analyse_without_container") return v ? "on" : "off";
  if (e.key === "pixel_size") return v ? v.x + (v.x === v.y ? "" : " × " + v.y) + " mm per pixel" : "removed: the ruler measures in pixels";
  return v == null ? "the value of the release" : Number(v).toFixed(2);
}
// op -> [kind of action for the filter, icon, level, words]
function what(e) {
  const fnum = e.finding != null ? "finding #" + e.finding : "";
  switch (e.op) {
    case "verdict": return ["verdict", "fa-check-double", e.value === "threat" ? "is-alarm" : "is-idle",
      e.value ? "Verdict on " + fnum + ": " + VERDICT[e.value] : "Verdict on " + fnum + " taken back"];
    case "finding_note": return ["mark", "fa-comment-alt", "is-info", "Note on " + fnum, e.text];
    case "mark_add": return ["mark", e.kind === "note" ? "fa-comment-alt" : "fa-vector-square", "is-info",
      e.kind === "note" ? "Pinned a note on the image" : "Added an annotation", e.text];
    case "mark_edit": return ["mark", "fa-pen", "is-info", "Changed an annotation", e.text];
    case "mark_remove": return ["mark", "fa-eraser", "is-idle", "Removed an annotation", e.text];
    case "scan_note": return ["mark", "fa-sticky-note", "is-info", e.text ? "Note for the scan" : "Note for the scan removed", e.text];
    case "decide": return ["decision", e.value === "clear" ? "fa-check" : "fa-flag", e.value === "clear" ? "is-ok" : "is-alarm",
      "Decision: " + (DECISION[e.value] || e.value), e.with_scan ? "given on the later analysis of this scan (the whole frame or the region the operator selected)" : ""];
    case "reopen": return ["decision", "fa-lock-open", "is-warn", "Reopened the scan",
      "was " + (DECISION[e.was] || e.was || "") + (e.decided_by ? ", decided by " + e.decided_by : "")];
    case "login": return ["session", "fa-sign-in-alt", "is-idle", "Logged in"];
    case "logout": return ["session", "fa-sign-out-alt", "is-idle", "Logged out"];
    case "operator_add": return ["admin", "fa-user-plus", "is-info", "Added operator " + e.operator, e.account_role ? "role: " + e.account_role : ""];
    case "operator_change": return ["admin", "fa-user-cog", "is-info", "Changed operator " + e.operator,
      [e.pin ? "new PIN" : "", e.account_role ? "role: " + e.account_role : "", e.disabled === true ? "switched off" : e.disabled === false ? "switched on" : ""].filter(Boolean).join(", ")];
    case "analyse": return ["mark", e.region ? "fa-vector-square" : "fa-expand", "is-info",
      e.region ? "Analysed the region selected by the operator" : "Analysed the whole frame",
      e.region ? (e.region[2] - e.region[0]) + " × " + (e.region[3] - e.region[1]) + " px at x " + e.region[0] + ", y " + e.region[1] : "no container was found"];
    case "scale": return ["mark", "fa-ruler-horizontal", "is-info", e.removed ? "Removed the scale of the scan" : "Set the scale of the scan", scaleText(e)];
    case "remove": return ["admin", "fa-trash-alt", "is-idle", "Removed the scan from the list"];
    case "restore": return ["admin", "fa-undo", "is-idle", "Brought the scan back to the list"];
    case "setting": return ["admin", "fa-cog", "is-info", "Changed a setting: " + (SETTING[e.key] || e.key), settingValue(e)];
    default: return ["admin", "fa-circle", "is-idle", e.op];
  }
}
// what a scale was set from: the container size the supervisor chose, or a line of a known length
function scaleText(e) {
  if (e.removed) return "";
  const m = v => (+v).toFixed(v < 10 ? 3 : 2).replace(/\.?0+$/, "") + " m", mm = v => (v * 1000).toFixed(1) + " mm";
  const from = e.source === "container" ? "container " + (e.length_m ? m(e.length_m) : "") + (e.height_m ? " × " + m(e.height_m) : "")
    : e.source === "line" ? "a line of " + (e.line_m ? m(e.line_m) : "a known length") : "";
  return (from ? "from " + from.trim() + "; " : "") + "one pixel = " + mm(e.x) + (Math.abs(e.x - e.y) > 1e-9 ? " across, " + mm(e.y) + " down" : "");
}
function when(iso) {
  const d = iso ? new Date(iso) : null, p = n => String(n).padStart(2, "0");
  return d && !isNaN(d) ? d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) : "";
}
function render() {
  const by = $("#lg_by").value, kind = $("#lg_kind").value, text = $("#lg_text").value.trim().toLowerCase();
  const rows = ALL.filter(e => (!by || (e.by || "") === by) && (!kind || what(e)[0] === kind) &&
    (!text || [e.file, e.scan].some(v => String(v || "").toLowerCase().includes(text))));
  // a scan that was removed and not brought back since: the newest of its remove / restore entries is a remove
  const gone = new Set(), seen = new Set();
  ALL.forEach(e => { if ((e.op === "remove" || e.op === "restore") && e.scan && !seen.has(e.scan)) { seen.add(e.scan); if (e.op === "remove") gone.add(e); } });
  $("#lg_rows").innerHTML = rows.map(e => {
    const [, icon, level, words, more] = what(e);
    const back = gone.has(e) && supervisor() ? ' <button class="he-btn ui-log-back" type="button" data-back="' + esc(e.scan) + '"><i class="fas fa-undo he-btn__icon"></i>Bring back</button>' : "";
    return "<tr" + (e.scan && e.op !== "remove" ? ' tabindex="0" data-scan="' + esc(e.scan) + '"' : "") + ">" +
      '<td class="he-nowrap he-mono">' + esc(when(e.at)) + "</td>" +
      "<td>" + esc(e.by || "—") + (e.role === "supervisor" ? ' <span class="he-badge he-badge--muted">Supervisor</span>' : "") + "</td>" +
      '<td><span class="ui-log-op ' + level + '"><i class="fas ' + icon + '"></i></span><span class="ui-log-what">' + esc(words) + "</span>" + back +
      (more ? '<span class="ui-log-text">' + esc(more) + "</span>" : "") + "</td>" +
      "<td>" + (e.file || e.scan ? '<span class="ui-file">' + esc(e.file || e.scan) + "</span>" + (e.file && e.scan ? '<span class="ui-sub">' + esc(e.scan) + "</span>" : "") : '<span class="he-muted">—</span>') + "</td></tr>";
  }).join("");
  $("#lg_count").textContent = ALL.length ? (rows.length === ALL.length ? ALL.length + " entries" : rows.length + " of " + ALL.length + " entries") +
    (ALL.length >= LIMIT ? " · the newest " + LIMIT + " are listed" : "") : "";
  const none = $("#lg_none"); none.hidden = rows.length > 0;
  none.textContent = FAILED ? "Could not load the log: " + FAILED : ALL.length ? "No entry matches the filters." : "Nothing has been reviewed yet.";
  document.querySelectorAll("#lg_rows tr[data-scan]").forEach(tr => {
    const open = () => { location.href = "scan#" + encodeURIComponent(tr.dataset.scan); };
    tr.addEventListener("click", open);
    tr.addEventListener("keydown", e => { if (e.key === "Enter") open(); });
  });
  document.querySelectorAll("#lg_rows [data-back]").forEach(b => { b.onclick = () => bringBack(b, b.dataset.back); });
}
async function bringBack(button, rid) {
  button.disabled = true;
  let r = null, why = "the service did not answer";
  try { r = await fetch("api/results/" + encodeURIComponent(rid) + "/restore", {method: "POST"}); } catch (e) { r = null; }
  if (r && !r.ok) { why = r.status === 404 ? "it is no longer among the removed scans" : r.statusText; try { why = (await r.json()).detail || why; } catch (e) { /* not JSON */ } }
  if (r && r.ok) Ui.toast("The scan is back in the list", "success"); else Ui.toast("Could not bring the scan back: " + why, "error");
  load();
}
async function load() {
  if (!ME) { try { const r = await fetch("api/me", {cache: "no-store"}); ME = r.ok ? await r.json() : null; } catch (e) { ME = null; } }
  try {
    const r = await fetch("api/review/log?limit=" + LIMIT, {cache: "no-store"});
    if (!r.ok) throw new Error("HTTP " + r.status);
    ALL = (await r.json()).items || []; FAILED = "";
  } catch (e) { ALL = []; FAILED = e.message; }
  const names = [...new Set(ALL.map(e => e.by).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const sel = $("#lg_by"), keep = sel.value;
  sel.innerHTML = '<option value="">All</option>' + names.map(n => '<option value="' + esc(n) + '">' + esc(n) + "</option>").join("");
  sel.value = names.includes(keep) ? keep : "";
  render();
}
["lg_by", "lg_kind"].forEach(id => $("#" + id).addEventListener("change", render));
$("#lg_text").addEventListener("input", render);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(); });
Ui.ready(load);
})();

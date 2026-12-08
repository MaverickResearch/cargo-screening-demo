/* License screen (customer profile): the HWID of this computer, the license of this installation and the software
   version ("release"), from GET api/license, and a field that installs a license file (POST api/license, the file
   as the request body). Read at the start and again whenever the page is shown. The block on top is the notice:
   green while valid, amber when 7 days or less are left or while the service mode runs (the software works for a
   few days after its first start without a license), red when the license is expired, not valid or missing.
   The same script runs on the page the service shows while it has no valid license ("mode": "license_only"):
   after a license is installed there, it waits for the service to start and then opens the Scan screen. */
(function () {
"use strict";
const $ = s => document.querySelector(s);
const WARN_DAYS = 7;
const STATE = {
  valid:   {text: "Valid", cls: "he-text-ok"},
  expired: {text: "Expired", cls: "he-text-alarm"},
  invalid: {text: "Not valid", cls: "he-text-alarm"},
  missing: {text: "No license", cls: "he-text-alarm"},
  service: {text: "Service mode (no license)", cls: "he-text-warn"}
};
let hwid = "", licenseOnly = false;

function localTime(seconds) {   // the service gives unix seconds; shown in the browser's time
  const d = typeof seconds === "number" && seconds > 0 ? new Date(seconds * 1000) : null, p = n => String(n).padStart(2, "0");
  return d && !isNaN(d) ? d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) : "";
}
function set(id, text) { $("#" + id).textContent = text == null || text === "" ? "—" : text; }
function timeLeft(lic) {   // the service mode: minutes in its last hour, hours on its last two days
  const m = lic.minutes_left, h = lic.hours_left, d = lic.days_left;
  if (typeof m === "number" && m < 60) return m + " minute" + (m === 1 ? "" : "s");
  if (typeof h === "number" && h <= 48) return h + " hour" + (h === 1 ? "" : "s");
  return typeof d === "number" ? d + " day" + (d === 1 ? "" : "s") : "—";
}

function show(lic) {   // lic: the answer of api/license, or null when it could not be read
  lic = lic || {};
  licenseOnly = lic.mode === "license_only";
  const st = STATE[lic.state], days = typeof lic.days_left === "number" ? lic.days_left : null;
  const endless = lic.state === "valid" && lic.expires_at === 0, until = endless ? "No end date" : localTime(lic.expires_at);
  const soon = lic.state === "valid" && days != null && days <= WARN_DAYS, service = lic.state === "service";
  const ended = lic.state === "missing" && localTime(lic.service_until);
  let hero = "he-hero--idle", value = "Unknown", chip = "the license could not be read";
  if (soon) { hero = "he-hero--warn"; value = days > 0 ? "Expires in " + days + " day" + (days === 1 ? "" : "s") : "Expires today"; }
  else if (lic.state === "valid") { hero = "he-hero--ok"; value = st.text; }
  else if (service) { hero = "he-hero--warn"; value = "Service mode"; }
  else if (st) { hero = "he-hero--danger"; value = st.text; }
  if (st) chip = lic.state === "valid" ? (endless ? "no end date" : until ? "valid until " + until : "")
    : service ? "no license yet · works until " + until
    : lic.state === "expired" && until ? "expired on " + until
    : ended ? "the service mode ended on " + ended
    : lic.state === "missing" ? "send the HWID below to your supplier" : "";
  $("#lic_hero").className = "he-hero he-hero--compact " + hero;
  $("#lic_value").textContent = value;
  $("#lic_chip").textContent = chip; $("#lic_chip").hidden = !chip;
  set("lic_state", st && st.text);
  $("#lic_state").className = "he-kv__value" + (st ? " " + (soon ? "he-text-warn" : st.cls) : "");
  const reason = lic.state && lic.state !== "valid" && lic.state !== "missing" ? lic.reason : "";
  set("lic_reason", reason); $("#lic_reason_row").hidden = !reason;
  set("lic_customer", service ? null : lic.customer); set("lic_until", until);
  set("lic_days", endless ? "—" : service ? timeLeft(lic) : days == null ? null : String(Math.max(0, days)));
  set("lic_id", lic.license_id); set("lic_version", lic.release);
  hwid = typeof lic.hwid === "string" ? lic.hwid : "";
  set("lic_hwid", hwid); $("#lic_copy").disabled = !hwid;
}

async function load() {
  try {
    const r = await fetch("api/license", {cache: "no-store"});
    if (!r.ok) throw new Error("HTTP " + r.status);
    show(await r.json());
  } catch (e) { show(null); }
}

function result(text, ok) {
  const el = $("#lic_result");
  el.textContent = text; el.hidden = !text;
  el.className = "ui-lic-result " + (ok ? "he-text-ok" : "he-text-alarm");
}

// Copy the HWID: the clipboard where the browser allows it (it needs https or this computer itself), otherwise
// the text is selected so that Ctrl+C copies it.
$("#lic_copy").addEventListener("click", async () => {
  if (!hwid) return;
  try { await navigator.clipboard.writeText(hwid); result("HWID copied.", true); return; } catch (e) { /* not allowed here */ }
  const range = document.createRange(); range.selectNodeContents($("#lic_hwid"));
  const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
  result("The HWID is selected: press Ctrl+C to copy it.", true);
});

$("#lic_file").addEventListener("change", () => { $("#lic_install").disabled = !$("#lic_file").files.length; result("", true); });

async function waitForService() {   // the service starts after a license is installed on the license-only page
  result("License installed. The service is starting…", true);
  for (let i = 0; i < 120; i++) {
    await new Promise(r => setTimeout(r, 2000));
    try {
      const r = await fetch("api/v1/health", {cache: "no-store"});
      if (r.ok) { location.href = "scan"; return; }
    } catch (e) { /* restarting */ }
  }
  result("License installed. The service has not answered yet: reload this page in a minute.", true);
}

$("#lic_form").addEventListener("submit", async ev => {
  ev.preventDefault();
  const file = $("#lic_file").files[0];
  if (!file) return;
  $("#lic_install").disabled = true;
  result("Checking the license file…", true);
  try {
    const r = await fetch("api/license", {method: "POST", body: file, headers: {"Content-Type": "application/octet-stream"}});
    let answer = {};
    try { answer = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) { result("Not installed: " + (answer.detail || "HTTP " + r.status) + ".", false); return; }
    show(answer);
    $("#lic_form").reset();
    if (licenseOnly) { waitForService(); return; }
    result("License installed.", true);
  } catch (e) {
    result("Not installed: the service did not answer.", false);
  } finally {
    $("#lic_install").disabled = !$("#lic_file").files.length;
  }
});

document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(); });
load();
})();

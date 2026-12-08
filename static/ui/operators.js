/* Operators: the accounts, added and changed by a supervisor (api/operators). The first row is the installation PIN
   ("Supervisor"), which is set with the installer, not here. Needs shell.js (window.Ui). */
(function () {
"use strict";
const $ = s => document.querySelector(s), esc = Ui.esc;
const ROLE = {operator: "Operator", supervisor: "Supervisor"};
let ALL = [], SUP = "Supervisor", PIN_FOR = null;
function when(iso) {
  const d = iso ? new Date(iso) : null, p = n => String(n).padStart(2, "0");
  return d && !isNaN(d) ? d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) : "—";
}
async function call(url, body) {
  const r = await fetch(url, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
  let j = {}; try { j = await r.json(); } catch (e) { /* not JSON */ }
  if (!r.ok) throw new Error(j.detail || r.statusText);
  return j;
}
function render() {
  const first = '<tr><td><span class="ui-file">' + esc(SUP) + '</span><span class="ui-sub ui-sub--plain">the installation PIN</span></td>' +
    '<td><span class="ui-role"><i class="fas fa-user-shield"></i>Supervisor</span></td><td>at the installation</td><td>—</td>' +
    '<td><span class="he-sev"><span class="he-dot he-dot--table is-ok"></span>Active</span></td><td class="he-muted">changed with the installer</td></tr>';
  $("#op_rows").innerHTML = first + ALL.map(o => {
    const on = !o.disabled, pinRow = PIN_FOR === o.name;
    return '<tr data-name="' + esc(o.name) + '"><td><span class="ui-file">' + esc(o.name) + "</span></td>" +
      '<td><span class="ui-role"><i class="fas ' + (o.role === "supervisor" ? "fa-user-shield" : "fa-user") + '"></i>' + ROLE[o.role] + "</span></td>" +
      '<td class="he-nowrap">' + esc(when(o.created)) + '</td><td class="he-nowrap">' + esc(when(o.last_login)) + "</td>" +
      '<td><span class="he-sev"><span class="he-dot he-dot--table ' + (on ? "is-ok" : "is-idle") + '"></span>' + (on ? "Active" : "Switched off") + "</span></td>" +
      '<td><div class="ui-ops-actions">' + (pinRow
        ? '<form class="ui-ops-pin" data-pinform><input class="he-input" type="password" minlength="4" maxlength="64" placeholder="New PIN" required autocomplete="new-password"><button class="he-btn he-btn--accent" type="submit">Save</button><button class="he-btn" type="button" data-cancel>Cancel</button></form>'
        : '<button class="he-btn" type="button" data-pin><i class="fas fa-key he-btn__icon"></i>New PIN</button>' +
          '<button class="he-btn" type="button" data-role>' + (o.role === "supervisor" ? "Make operator" : "Make supervisor") + "</button>" +
          '<button class="he-btn" type="button" data-off>' + (on ? "Switch off" : "Switch on") + "</button>") + "</div></td></tr>";
  }).join("");
  $("#op_count").textContent = ALL.length + 1 + " account" + (ALL.length ? "s" : "");
  document.querySelectorAll("#op_rows tr[data-name]").forEach(tr => {
    const o = ALL.find(x => x.name === tr.dataset.name); if (!o) return;
    // one change at a time for a row: its buttons close until the answer is there, so the second click of a double
    // click cannot undo the first (the row comes back with the opposite button in the same place)
    const act = async (body, text) => {
      if (tr.dataset.busy) return;
      tr.dataset.busy = "1"; tr.querySelectorAll("button").forEach(b => { b.disabled = true; });
      try { await call("api/operators/" + encodeURIComponent(o.name), body); Ui.toast(text, "success"); PIN_FOR = null; }
      catch (e) { Ui.toast(e.message, "error"); }
      await load();
    };
    const q = s => tr.querySelector(s);
    if (q("[data-pin]")) q("[data-pin]").onclick = () => { PIN_FOR = o.name; render(); const i = document.querySelector("[data-pinform] input"); if (i) i.focus(); };
    if (q("[data-role]")) q("[data-role]").onclick = () => act({role: o.role === "supervisor" ? "operator" : "supervisor"}, o.name + ": role changed");
    if (q("[data-off]")) q("[data-off]").onclick = () => act({disabled: !o.disabled}, o.name + (o.disabled ? " switched on" : " switched off"));
    if (q("[data-cancel]")) q("[data-cancel]").onclick = () => { PIN_FOR = null; render(); };
    const f = q("[data-pinform]");
    if (f) f.onsubmit = e => { e.preventDefault(); act({pin: f.querySelector("input").value}, o.name + ": new PIN saved"); };
  });
}
async function load() {
  try {
    const r = await fetch("api/operators", {cache: "no-store"});
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json(); ALL = j.items || []; SUP = j.supervisor || SUP;
  } catch (e) { Ui.toast("Could not load the operators: " + e.message, "error"); }
  render();
}
$("#op_form").addEventListener("submit", async e => {
  e.preventDefault();
  const name = $("#op_name").value.trim(), pin = $("#op_pin").value;
  if (pin !== $("#op_pin2").value) { Ui.toast("The two PINs differ", "warning"); $("#op_pin2").focus(); return; }
  try {
    await call("api/operators", {name, pin, role: $("#op_role").value});
    Ui.toast(name + " added", "success"); $("#op_form").reset(); await load();
  } catch (err) { Ui.toast(err.message, "error"); }
});
Ui.ready(load);
})();

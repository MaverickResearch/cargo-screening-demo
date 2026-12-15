/* Shared behaviour of the operator pages, on top of the kit's he-ui.js:
   - the profile menu at the right of the top bar (the avatar): the screens, the theme (Dark | Light; he-ui.js keeps
     the choice in localStorage), Log out; it closes on Escape and on a click elsewhere;
   - "AI engine" state at the left of the top bar: GET health every 30 s: the state of the analysis (Ready,
     Loading…, Restarting…, Self-check failed, Not ready: ENGINE_STATES), the scans running, the scans from the
     scanner waiting and, when
     the answer has a license that needs attention, a hint about it; every answer is also sent as the window
     event "ui-health";
   - the login has ended (any answer 401 of the service): the login page opens at once, and after the login the
     page the operator was on opens again, with its scan;
   - toast with an action button (Undo), in the kit's toast markup;
   - the words and kit colour levels for results and findings, used by both screens;
   - Ui.keyName(e) and Ui.typing(e) for the shortcuts: they work with any keyboard layout and wait while a text
     is being typed;
   - Ui.ready(fn).
   Every URL is relative to the page (pages live at the top level of the service). */
(function () {
  "use strict";
  var root = document.documentElement;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- the login has ended ---------- */
  // A login lasts 12 hours and ends with a restart of the service. Every request of every page goes through here:
  // an answer 401 opens the login page, and the page to come back to (with its scan) is kept for this tab.
  var leaving = false;
  function page() { return location.pathname.split("/").pop(); }
  function toLogin() {
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem("ui-return", page() + location.hash); } catch (e) { /* private window */ }
    location.assign("login");
  }
  if (window.fetch) {
    var plainFetch = window.fetch.bind(window);
    window.fetch = function () {
      return plainFetch.apply(null, arguments).then(function (r) {
        if (r.status === 401) toLogin();
        return r;
      });
    };
  }
  // after the login the service opens the Scan screen: go on to where the login was asked for
  try {
    var back = sessionStorage.getItem("ui-return");
    if (back) {
      sessionStorage.removeItem("ui-return");
      if (/^[a-z]+(#[A-Za-z0-9_.%-]*)?$/.test(back) && !location.hash && back !== page()) location.replace(back);
    }
  } catch (e) { /* private window */ }

  /* ---------- keys ---------- */
  // The name of a shortcut key whatever the keyboard layout: the character itself when it is one the shortcuts use
  // (a Latin letter, a digit, + - = _ [ ] \\), else the letter printed on that key of a US keyboard, so T, X, M ... also
  // work while a Russian, Arabic or Hindi layout is switched on.
  function keyName(e) {
    var k = e.key || "";
    if (k.length !== 1) return k;
    var c = k.toLowerCase();
    if (/^[a-z0-9+\-=_\[\]\\]$/.test(c)) return c;
    var m = /^Key([A-Z])$/.exec(e.code || "");
    if (m) return m[1].toLowerCase();
    if (e.code === "BracketLeft") return "[";
    if (e.code === "BracketRight") return "]";
    if (e.code === "Backslash") return "\\";
    return c;
  }
  // true while the focus is where typing writes a text: the shortcuts wait. A checkbox, a slider or a button that
  // was clicked keeps the focus too, and does not stop them.
  function typing(e) {
    var t = e.target;
    if (!t || !t.closest || !t.matches) return false;
    if (t.closest("textarea, select, [contenteditable]")) return true;
    return t.matches("input") && ["checkbox", "radio", "range", "button", "file"].indexOf(t.type) < 0;
  }

  /* ---------- results and findings ---------- */
  // result value -> kit level (dots, stripes), hero modifier, icon and words
  var RESULT = {
    high:         { level: "is-finding", hero: "he-hero--danger", icon: "fa-exclamation-triangle", label: "Risk", text: "High" },
    critical:     { level: "is-finding", hero: "he-hero--danger", icon: "fa-exclamation-triangle", label: "Risk", text: "Critical" },
    medium:       { level: "is-warn", hero: "he-hero--warn", icon: "fa-exclamation-circle", label: "Risk", text: "Medium" },
    low:          { level: "is-warn", hero: "he-hero--warn", icon: "fa-exclamation-circle", label: "Risk", text: "Low" },
    clear:        { level: "is-ok", hero: "he-hero--ok", icon: "fa-check", label: "Risk", text: "Clear" },
    no_container: { level: "is-idle", hero: "he-hero--idle", icon: "fa-box-open", label: "Result", text: "No container" },
    error:        { level: "is-warn", hero: "he-hero--warn", icon: "fa-times", label: "Status", text: "Failed" }
  };
  function result(r) {
    r = String(r || "").toLowerCase();
    return RESULT[r] || { level: "is-idle", hero: "he-hero--idle", icon: "fa-question", label: "Result", text: r || "—" };
  }
  // is-finding: what the analysis found at a high risk (theme.css), so red (is-alarm) stays for a confirmed threat and faults
  function sevLevel(s) { return s === "high" || s === "critical" ? "is-finding" : s === "low" ? "is-info" : "is-warn"; }
  var TYPE = { rifle: "Rifle", handgun: "Handgun", ammunition: "Ammunition", grenade: "Grenade" };
  var CATEGORY = { weapon: "Weapon", ammunition: "Ammunition", explosive: "Explosive", foreign_object: "Other object" };

  /* ---------- toast with an action ---------- */
  // Without an action this is the kit's toast (5 s). With one: the same markup plus a button, 8 s. The same words
  // shown again replace the toast that has them (a closed button clicked twice says it once), here and in the kit's.
  function sameToastOut(message) {
    var host = document.querySelector(".he-toasts");
    if (host) [].slice.call(host.children).forEach(function (t) { if (t.getAttribute("data-ui-msg") === String(message)) host.removeChild(t); });
  }
  if (window.HeUi && !window.HeUi.uiOnce) {
    var kitToast = window.HeUi.toast;
    window.HeUi.toast = function (message, kind) {
      sameToastOut(message);
      var el = kitToast(message, kind);
      if (el) el.setAttribute("data-ui-msg", String(message));
      return el;
    };
    window.HeUi.uiOnce = true;
  }
  function toast(message, kind, action) {
    if (!action) return window.HeUi ? window.HeUi.toast(message, kind) : null;
    var host = document.querySelector(".he-toasts");
    if (!host) return null;
    sameToastOut(message);
    var k = ["success", "warning", "error", "info"].indexOf(kind) >= 0 ? kind : "info";
    var el = document.createElement("div");
    el.className = "he-toast he-toast--" + k;
    el.setAttribute("role", "status");
    el.setAttribute("data-ui-msg", String(message));
    var stripe = document.createElement("div");
    stripe.className = "he-toast__stripe";
    var body = document.createElement("div");
    body.className = "he-toast__text ui-toast-row";
    var text = document.createElement("span");
    text.textContent = message;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "he-btn";
    btn.textContent = action.label;
    body.appendChild(text);
    body.appendChild(btn);
    el.appendChild(stripe);
    el.appendChild(body);
    host.appendChild(el);
    while (host.children.length > 4) host.removeChild(host.firstElementChild);   // as in the kit: at most 4
    var timer = setTimeout(remove, action.ms || 8000);
    function remove() { clearTimeout(timer); if (el.parentNode) el.parentNode.removeChild(el); }
    btn.addEventListener("click", function () { remove(); action.run(); });
    return el;
  }

  /* ---------- engine pill ---------- */
  var last = null;
  // [dot level, words, hint] for analysis.state of the health answer. An answer without a state (the bench profile)
  // says only Ready or Not ready.
  var ENGINE_STATES = {
    ready: ["is-ok", "Ready", ""],
    loading: ["is-warn", "Loading…", "The analysis is starting and checks itself on a reference scan; scans wait in the queue until it is ready"],
    restarting: ["is-warn", "Restarting…", "The analysis stopped and is starting again; scans wait in the queue"],
    check_failed: ["is-alarm", "Self-check failed", "The analysis did not pass its check on the reference scan after the start, so results may be wrong: restart the service, and contact support if it fails again"],
    not_ready: ["is-alarm", "Not ready", ""]
  };
  function setPill(level, text, title) {
    var pill = document.getElementById("ui-engine");
    if (!pill) return;
    pill.querySelector(".he-dot").className = "he-dot " + level;
    pill.querySelector(".he-pill__value").textContent = text;
    pill.title = "AI engine" + (title ? ". " + title : "");
  }
  var DISK_WARN_GB = 10;   // below this the pill says how much disk is left; the receiver refuses scans near 2 GB
  function receiverText(rc) {
    if (!rc || !rc.on) return "Scans from the scanner: not taken by this service";
    if (rc.disk_full) return "Scans from the scanner: NOT accepted, the disk of this PC is almost full (" + rc.disk_free_gb +
      " GB left). Free some space: the scanner sends its scans again by itself";
    // the reason is a text; a product build sends only a flag (true), so there is nothing to show for it
    if (!rc.accepting) return "Scans from the scanner: NOT accepted" + (rc.error === true ? "" : " (" + (rc.error || "receiver error") + ")");
    return "Scans from the scanner: accepted" + (rc.waiting ? ", " + rc.waiting + " waiting" : "") +
      (diskLow(rc) ? ". Disk: " + rc.disk_free_gb + " GB left; below 2 GB new scans are refused" : "");
  }
  function diskLow(rc) { return typeof rc.disk_free_gb === "number" && rc.disk_free_gb < DISK_WARN_GB; }
  // what the pill itself must say about the scanner's scans, not only its hint: [dot level, words] or null
  function receiverAlert(rc) {
    if (!rc || !rc.on) return null;
    if (rc.disk_full) return ["is-alarm", "disk full: scanner scans not accepted"];
    if (!rc.accepting) return ["is-alarm", "scanner scans not accepted"];
    return diskLow(rc) ? ["is-warn", "disk: " + rc.disk_free_gb + " GB left"] : null;
  }
  function licenseText(lic) {   // only when the license needs attention: not valid, service mode, or 7 days or less left
    if (!lic) return "";
    if (lic.state === "service") {
      var h = lic.hours_left, m = lic.minutes_left;
      return "service mode: " + (typeof m === "number" && m < 60 ? m + " min" : typeof h === "number" && h <= 48 ? h + " h"
        : lic.days_left + " days") + " left";
    }
    if (lic.state && lic.state !== "valid") return lic.state === "expired" ? "license expired" : "no valid license";
    var d = lic.days_left;
    return typeof d === "number" && d <= 7 ? "license: " + d + " day" + (d === 1 ? "" : "s") + " left" : "";
  }
  function fire(h) {
    try { window.dispatchEvent(new CustomEvent("ui-health", { detail: h })); } catch (e) { /* old browser */ }
  }
  function health() {
    return fetch("health", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);   // 401: the login has ended, the login page opens (above)
        return r.json();
      })
      .then(function (h) {
        var engine = h.analysis;   // the state of the analysis
        var ok = !!(engine && engine.ok), rc = h.receiver || {}, lic = licenseText(h.license);
        var st = ENGINE_STATES[engine && engine.state] || ENGINE_STATES[ok ? "ready" : "not_ready"];
        var ra = receiverAlert(rc);
        // the dot shows the worst of the two: the engine's state or the scanner's scans being refused
        var level = ra && (st[0] === "is-ok" || ra[0] === "is-alarm") ? ra[0] : st[0];
        setPill(level, st[1] + (h.jobs_running ? " · " + h.jobs_running + " running" : "") +
          (rc.waiting ? " · " + rc.waiting + " waiting" : "") + (ra ? " · " + ra[1] : "") + (lic ? " · " + lic : ""),
          [st[2], receiverText(rc)].filter(Boolean).join(". "));
        last = h;
        fire(h);
        return h;
      })
      .catch(function () {
        setPill("is-alarm", "Service unreachable");
        last = null;
        fire(null);
        return null;
      });
  }

  /* ---------- the theme: Dark | Light in the profile menu ---------- */
  function initTheme() {
    var buttons = document.querySelectorAll("[data-ui-theme]");
    if (!buttons.length) return;
    function update() {
      var now = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      for (var i = 0; i < buttons.length; i++) {
        var on = buttons[i].getAttribute("data-ui-theme") === now;
        buttons[i].classList.toggle("is-on", on);
        buttons[i].setAttribute("aria-pressed", String(on));
      }
    }
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function (e) { window.HeUi.applyTheme(e.currentTarget.getAttribute("data-ui-theme")); });
    }
    window.addEventListener("he-themechange", update);
    update();
  }

  /* ---------- the profile menu (the avatar at the right of the top bar) ---------- */
  function initMenu() {
    var b = document.getElementById("ui-avatar"), pop = document.getElementById("ui-menu");
    if (!b || !pop) return;
    function set(open) { pop.hidden = !open; b.setAttribute("aria-expanded", String(open)); b.classList.toggle("is-on", open); }
    b.addEventListener("click", function (e) { e.stopPropagation(); set(pop.hidden); });
    document.addEventListener("click", function (e) { if (!pop.hidden && !e.target.closest(".ui-menu")) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { set(false); b.focus(); } });
  }

  // A screen starts with this, so a script loaded after the screen's own can add to it first.
  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  window.Ui = {
    esc: esc, result: result, sevLevel: sevLevel, TYPE: TYPE, CATEGORY: CATEGORY,
    toast: toast, lastHealth: function () { return last; }, ready: ready,
    keyName: keyName, typing: typing, toLogin: toLogin
  };
  initTheme();
  initMenu();
  health();
  setInterval(health, 30000);
})();

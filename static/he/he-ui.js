/* HE UI kit he_ui_kit_20261204, design/he-ui.js; comments removed */
(function () {
  "use strict";

  var THEME_KEY = "he-theme";
  var root = document.documentElement;
  var params = new URLSearchParams(window.location.search);

  function applyTheme(theme) {
    var t = theme === "light" ? "light" : "dark";
    root.setAttribute("data-theme", t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {  }
    var selects = document.querySelectorAll("[data-he-theme-select]");
    for (var i = 0; i < selects.length; i++) selects[i].value = t;

    try { window.dispatchEvent(new CustomEvent("he-themechange", { detail: { theme: t } })); } catch (e) {  }
    return t;
  }

  function initialTheme() {
    if (params.get("theme")) return params.get("theme");
    try { return localStorage.getItem(THEME_KEY) || root.getAttribute("data-theme") || "dark"; }
    catch (e) { return root.getAttribute("data-theme") || "dark"; }
  }

  if (params.get("brand")) root.setAttribute("data-brand", params.get("brand"));

  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function formatClock(d) {

    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()) +
      "   " + DAYS[d.getDay()] + " " + pad(d.getDate()) + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function tickClocks() {
    var els = document.querySelectorAll("[data-he-clock]");
    var text = formatClock(new Date());
    for (var i = 0; i < els.length; i++) els[i].textContent = text;
  }

  var TOAST_MAX = 4;
  var TOAST_LIFETIME = 5000;
  function toast(message, kind) {
    var host = document.querySelector(".he-toasts");
    if (!host) return null;
    var k = ["success", "warning", "error", "info"].indexOf(kind) >= 0 ? kind : "info";
    var el = document.createElement("div");
    el.className = "he-toast he-toast--" + k;
    el.setAttribute("role", k === "error" ? "alert" : "status");
    var stripe = document.createElement("div");
    stripe.className = "he-toast__stripe";
    var text = document.createElement("div");
    text.className = "he-toast__text";
    text.textContent = message;
    el.appendChild(stripe);
    el.appendChild(text);
    host.appendChild(el);
    while (host.children.length > TOAST_MAX) host.removeChild(host.firstElementChild);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, TOAST_LIFETIME);
    return el;
  }

  function banner(text) {
    var el = document.querySelector(".he-banner");
    if (!el) return;
    var span = el.querySelector(".he-banner__text");
    if (text) {
      if (span) span.textContent = text;
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }

  function confirmDialog(opts) {
    var overlay = document.querySelector("[data-he-dialog]");
    if (!overlay) return Promise.resolve(window.confirm(opts.text || opts.title || "Confirm?"));
    overlay.querySelector("[data-he-dialog-title]").textContent = opts.title || "Confirm";
    overlay.querySelector("[data-he-dialog-text]").textContent = opts.text || "";
    var note = overlay.querySelector("[data-he-dialog-note]");
    if (note) note.textContent = opts.note || "";
    var ok = overlay.querySelector("[data-he-dialog-ok]");
    var cancel = overlay.querySelector("[data-he-dialog-cancel]");
    if (opts.okText) ok.textContent = opts.okText;
    overlay.hidden = false;
    return new Promise(function (resolve) {
      function done(v) {
        overlay.hidden = true;
        ok.removeEventListener("click", onOk);
        cancel.removeEventListener("click", onCancel);
        resolve(v);
      }
      function onOk() { done(true); }
      function onCancel() { done(false); }
      ok.addEventListener("click", onOk);
      cancel.addEventListener("click", onCancel);
    });
  }

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form || !form.hasAttribute || !form.hasAttribute("data-he-confirm") || form.__heConfirmed) return;
    e.preventDefault();
    confirmDialog({
      title: form.getAttribute("data-he-confirm-title") || "Confirm",
      text: form.getAttribute("data-he-confirm"),
      note: form.getAttribute("data-he-confirm-note") || "",
      okText: form.getAttribute("data-he-confirm-ok") || "Confirm"
    }).then(function (yes) {
      if (yes) { form.__heConfirmed = true; form.submit(); }
    });
  }, true);

  function init() {
    applyTheme(initialTheme());
    var selects = document.querySelectorAll("[data-he-theme-select]");
    for (var i = 0; i < selects.length; i++) {
      selects[i].addEventListener("change", function (ev) { applyTheme(ev.target.value); });
    }
    if (document.querySelector("[data-he-clock]")) { tickClocks(); setInterval(tickClocks, 1000); }

    var queued = document.querySelectorAll("[data-he-toast]");
    for (var j = 0; j < queued.length; j++) {
      toast(queued[j].textContent.trim(), queued[j].getAttribute("data-he-toast"));
      queued[j].parentNode.removeChild(queued[j]);
    }
  }

  window.HeUi = { applyTheme: applyTheme, toast: toast, banner: banner, confirm: confirmDialog, formatClock: formatClock };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

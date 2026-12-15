/* The demo's additions to the Scan screen (loaded before scan.js):
   - "Send scan": the scanner sends the next sample scan now; it opens here and its analysis goes on live.
   - The live events of an analysis (api/jobs/<id>/events) are read with fetch: the demo server is a service worker,
     and not every browser hands an EventSource request to one. Same events, same order, same reconnecting. */
(function () {
  "use strict";

  // ---------- the event stream of an analysis ----------
  var Native = window.EventSource;
  function Stream(url) {
    var target = document.createDocumentFragment();     // an EventTarget every browser has
    var self = this, closed = false, ctl = null, timer = null;
    this.url = new URL(url, location.href).href;
    this.withCredentials = false;
    this.readyState = 0;
    this.onopen = this.onmessage = this.onerror = null;
    this.addEventListener = target.addEventListener.bind(target);
    this.removeEventListener = target.removeEventListener.bind(target);
    this.dispatchEvent = target.dispatchEvent.bind(target);
    function fire(type, data) {
      var ev = data === undefined ? new Event(type) : new MessageEvent(type, {data: data, origin: location.origin});
      target.dispatchEvent(ev);
      var h = self["on" + type];
      if ((type === "open" || type === "message" || type === "error") && typeof h === "function") h.call(self, ev);
    }
    function lost() {      // the connection dropped: the browser would connect again in a few seconds
      if (closed) return;
      self.readyState = 0;
      fire("error");
      if (!closed) timer = setTimeout(connect, 3000);
    }
    this.close = function () {
      closed = true; self.readyState = 2; clearTimeout(timer);
      if (ctl) try { ctl.abort(); } catch (e) { /* done already */ }
    };
    function connect() {
      if (closed) return;
      self.readyState = 0;
      ctl = window.AbortController ? new AbortController() : null;
      fetch(self.url, {headers: {Accept: "text/event-stream"}, cache: "no-store", signal: ctl ? ctl.signal : undefined})
        .then(function (r) {
          if (closed) return;
          if (!r.ok || !/^text\/event-stream/.test(r.headers.get("Content-Type") || "") || !r.body) {
            closed = true; self.readyState = 2; fire("error");     // refused: the connection is not tried again
            return;
          }
          self.readyState = 1; fire("open");
          var reader = r.body.getReader(), dec = new TextDecoder(), buf = "", type = "", data = [];
          function line(text) {
            if (text === "") {
              if (data.length) fire(type || "message", data.join("\n"));
              type = ""; data = [];
              return;
            }
            if (text.charAt(0) === ":") return;
            var c = text.indexOf(":"), field = c < 0 ? text : text.slice(0, c), value = c < 0 ? "" : text.slice(c + 1);
            if (value.charAt(0) === " ") value = value.slice(1);
            if (field === "event") type = value; else if (field === "data") data.push(value);
          }
          function pump() {
            return reader.read().then(function (part) {
              if (closed) return;
              if (part.done) { lost(); return; }
              buf += dec.decode(part.value, {stream: true});
              var i;
              while ((i = buf.indexOf("\n")) >= 0 && !closed) {
                line(buf.slice(0, i).replace(/\r$/, ""));
                buf = buf.slice(i + 1);
              }
              if (!closed) return pump();
            });
          }
          return pump();
        })
        .catch(function () { lost(); });
    }
    setTimeout(connect, 0);
  }
  function Source(url, init) {
    return /(^|\/)api\/jobs\/[^/]+\/events$/.test(String(url).split("?")[0]) ? new Stream(url) : new Native(url, init);
  }
  Source.CONNECTING = 0; Source.OPEN = 1; Source.CLOSED = 2;
  Stream.prototype.CONNECTING = 0; Stream.prototype.OPEN = 1; Stream.prototype.CLOSED = 2;
  if (Native) window.EventSource = Source;

  // ---------- Send scan ----------
  var pick = document.getElementById("pick");
  if (!pick || document.getElementById("demo_send")) return;
  var b = document.createElement("button");
  b.className = pick.classList.contains("ui-topbtn") ? "ui-topbtn" : "he-btn ui-btn-sm";   // the top bar of the Scan screen
  b.id = "demo_send";
  b.type = "button";
  b.title = "Demo: the scanner sends the next sample scan now. It opens here and you watch its analysis as it goes.";
  b.innerHTML = '<i class="fas fa-satellite-dish he-btn__icon" aria-hidden="true"></i>Send scan';
  pick.parentNode.insertBefore(b, pick);
  var sending = false;
  function scannerBusy() {      // a scan from the scanner is being analysed (the Scan screen's own view of the queue)
    try { return FEED.live.size > 0; } catch (e) { return false; }   // eslint-disable-line no-undef
  }
  setInterval(function () { b.disabled = sending || scannerBusy(); }, 1000);
  b.addEventListener("click", function () {
    if (sending) return;
    sending = true; b.disabled = true;
    var status = 0;
    fetch("api/demo/send", {method: "POST"})
      .then(function (r) { status = r.status; return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        if (status === 401) return;           // the login has ended: the login page opens (shell.js)
        if (status < 200 || status >= 300 || !j.result_id) { Ui.toast(j.detail || "The scan was not sent.", "warning"); return; }
        /* global S, REV, FEED */
        try {   // the open scan still needs its decision: it waits in Scans, as when a scan is chosen on this screen
          if (S.file && !S.running && !S.up && !REV.done()) Ui.toast(S.file + " has no decision yet: it waits in Scans, To review", "info");
        } catch (e) { /* the screen is not ready */ }
        try { FEED.live.add(j.result_id); if (FEED.seen) FEED.seen.add(j.result_id); } catch (e) { /* the same */ }
        location.hash = "#" + encodeURIComponent(j.result_id);
        Ui.toast("Scan " + j.scan_id + " sent by the scanner: its analysis follows here", "info");
      })
      .catch(function () { Ui.toast("The scan was not sent: the demo did not answer.", "error"); })
      .then(function () { sending = false; b.disabled = scannerBusy(); });
  });
})();

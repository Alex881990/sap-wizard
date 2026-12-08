// ============================================================
// SAP Wizard – sap-wizard-recorder.js (v2.0)
// Touch-Point Recorder MIT MULTI-TAB-SUPPORT.
// Recording-State lebt im background.js Service-Worker.
// Dieses Content-Script:
//   - Liest State vom Background
//   - Sendet Events an Background (gepuffert)
//   - Reagiert auf State-Changes (Start/Stop von anderem Tab)
// ============================================================

(function () {
  if (window.__sapRecorderLoaded) return;
  window.__sapRecorderLoaded = true;

  var STORAGE_KEY     = "sapRecordings";
  var SHOT_COOLDOWN   = 300;
  var MAX_SCREENSHOTS = 80;
  var FLUSH_INTERVAL  = 400;
  var STATE_POLL_FALLBACK = 5000;

  var _active = false;
  var _startTs = 0;
  var _eventBuffer = [];
  var _lastShotTs = 0;
  var _screenshotCount = 0;
  var _indicator = null;
  var _flushTimer = null;
  var _listeners = [];

  function _warn(where, msg) {
    if (window.SAPErrors) window.SAPErrors.warn("recorder." + where, msg);
  }
  function _err(where, e) {
    if (window.SAPErrors) window.SAPErrors.capture("recorder." + where, e);
    else console.error("[Recorder]", where, e);
  }

  function _t() { return Date.now() - _startTs; }

  function _buildAnchors(el) {
    if (!el || !el.tagName) return null;
    var a = {};
    if (el.id) a.id = el.id;
    try {
      var dh = el.getAttribute("data-hint");
      if (dh) {
        var parsed = JSON.parse(dh);
        if (parsed && parsed.WebAssistant && parsed.WebAssistant.id) a.hintId = parsed.WebAssistant.id.id;
      }
    } catch (e) {}
    try {
      var ld = el.getAttribute("lsdata");
      if (ld && ld.length < 300) a.lsdata = ld;
    } catch (e) {}
    a.text = (el.title || el.placeholder || "").trim() || null;
    a.ariaLabel = (el.getAttribute && (el.getAttribute("aria-label") || "").trim()) || null;
    a.placeholder = (el.placeholder || "").trim() || null;

    // Natives <label for=...> via HTMLInputElement.labels
    if (!a.label && el.labels && el.labels.length > 0) {
      var natLbl = (el.labels[0].innerText || "").trim();
      if (natLbl && natLbl.length < 80) a.label = natLbl;
    }

    // aria-labelledby → referenziertes Element suchen
    if (!a.label) {
      try {
        var lbyId = el.getAttribute && el.getAttribute("aria-labelledby");
        if (lbyId) {
          var lbyEl = (el.ownerDocument || document).getElementById(lbyId.split(/\s+/)[0]);
          if (lbyEl) {
            var lbyTxt = (lbyEl.innerText || "").trim();
            if (lbyTxt && lbyTxt.length < 80) a.label = lbyTxt;
          }
        }
      } catch (e) {}
    }

    // SAP-GUI Tabellen-Layout: Label in Nachbar-TD suchen (links/oben)
    if (!a.label && el.closest) {
      try {
        var cell = el.closest("td");
        if (cell) {
          // Geschwister-TDs in derselben Zeile durchsuchen
          var row = cell.parentElement;
          if (row && row.children) {
            for (var ci = 0; ci < row.children.length; ci++) {
              var sib = row.children[ci];
              if (sib === cell) break; // nur TDs VOR dem Feld
              var sibTxt = (sib.innerText || "").trim().split("\n")[0];
              // Label-typisch: endet oft mit ":" oder ist kurzer Fachbegriff
              if (sibTxt && sibTxt.length > 1 && sibTxt.length < 60 && !/^\s*$/.test(sibTxt)) {
                a.label = sibTxt.replace(/[:*]\s*$/, "").trim();
              }
            }
          }
        }
      } catch (e) {}
    }

    // Fallback: nächstgelegener Text-Container
    if (!a.label && !a.text) {
      var parent = el.closest ? el.closest("td, div, label") : null;
      if (parent) {
        var lblTxt = (parent.innerText || "").trim().split("\n")[0];
        if (lblTxt && lblTxt.length < 80) a.label = lblTxt;
      }
    }

    // Wert aus Input-Feld als zusätzliche Info (hilft bei Click auf befülltes Feld)
    if ((el.tagName === "INPUT" || el.tagName === "TEXTAREA") && el.value) {
      var v = String(el.value).trim();
      if (v && v.length < 80) a.value = v;
    }
    a.tag = el.tagName;
    a.role = el.getAttribute("role") || null;
    a.type = el.type || null;
    try {
      var path = [];
      var node = el;
      while (node && node.nodeType === 1 && path.length < 5) {
        var sel = node.tagName.toLowerCase();
        if (node.id) { sel += "#" + node.id; path.unshift(sel); break; }
        if (node.className && typeof node.className === "string") {
          var cls = node.className.trim().split(/\s+/).slice(0, 2).join(".");
          if (cls) sel += "." + cls;
        }
        path.unshift(sel);
        node = node.parentElement;
      }
      a.path = path.join(" > ");
    } catch (e) {}
    return a;
  }

  function _resolveAnchor(anchor) {
    if (!anchor) return null;
    var iframes = Array.from(document.querySelectorAll("iframe"));
    var docs = [document].concat(iframes.map(function (f) {
      try { return f.contentDocument; } catch (e) { return null; }
    })).filter(Boolean);

    if (anchor.id) {
      for (var i = 0; i < docs.length; i++) {
        try { var el = docs[i].getElementById(anchor.id); if (el) return el; } catch (e) {}
      }
    }
    if (anchor.hintId) {
      for (var i2 = 0; i2 < docs.length; i2++) {
        try {
          var hs = docs[i2].querySelectorAll("[data-hint]");
          for (var j = 0; j < hs.length; j++) {
            try {
              var p = JSON.parse(hs[j].getAttribute("data-hint"));
              if (p && p.WebAssistant && p.WebAssistant.id && p.WebAssistant.id.id === anchor.hintId) return hs[j];
            } catch (e) {}
          }
        } catch (e) {}
      }
    }
    if (anchor.label) {
      for (var i3 = 0; i3 < docs.length; i3++) {
        try {
          var all = docs[i3].querySelectorAll("td, label, div");
          for (var k = 0; k < all.length; k++) {
            var t = (all[k].innerText || "").trim().split("\n")[0];
            if (t === anchor.label) {
              var inner = all[k].querySelector("input, button, span[role]");
              return inner || all[k];
            }
          }
        } catch (e) {}
      }
    }
    if (anchor.path) {
      for (var i4 = 0; i4 < docs.length; i4++) {
        try { var el2 = docs[i4].querySelector(anchor.path); if (el2) return el2; } catch (e) {}
      }
    }
    return null;
  }

  function _enqueue(ev) {
    if (!_active) return;
    ev.t = _t();
    _eventBuffer.push(ev);
  }

  function _flushBuffer() {
    if (_eventBuffer.length === 0) return;
    var batch = _eventBuffer;
    _eventBuffer = [];
    try {
      chrome.runtime.sendMessage({ type: "recorderPush", events: batch }, function() {
        void chrome.runtime.lastError;
      });
    } catch (e) {
      _eventBuffer = batch.concat(_eventBuffer);
    }
  }

  function _startFlushTimer() {
    if (_flushTimer) return;
    _flushTimer = setInterval(_flushBuffer, FLUSH_INTERVAL);
  }
  function _stopFlushTimer() {
    if (_flushTimer) { clearInterval(_flushTimer); _flushTimer = null; }
    _flushBuffer();
  }

  function _captureScreenshot(cb) {
    if (_screenshotCount >= MAX_SCREENSHOTS) { cb(null); return; }
    var now = Date.now();
    if (now - _lastShotTs < SHOT_COOLDOWN) { cb(null); return; }
    _lastShotTs = now;
    try {
      chrome.runtime.sendMessage({ type: "recorderCapture" }, function (resp) {
        if (chrome.runtime.lastError) { cb(null); return; }
        if (resp && resp.ok && resp.dataUrl) { _screenshotCount++; cb(resp.dataUrl); }
        else cb(null);
      });
    } catch (e) { cb(null); }
  }

  function _onClick(e) {
    var el = e.target;
    if (!el) return;
    if (el.closest && el.closest("[data-recorder-ui]")) return;
    // Pending Input-Debouncer flushen damit der Feld-Wert vor dem Click steht
    _flushAllPendingInputs();
    var anchor = _buildAnchors(el);
    var baseEvent = {
      type: "click", anchor: anchor, url: location.href,
      text: (el.innerText || el.value || "").slice(0, 60)
    };
    _captureScreenshot(function (dataUrl) {
      if (dataUrl) baseEvent.screenshot = dataUrl;
      _enqueue(baseEvent);
    });
  }

  function _onKeydown(e) {
    if (e.key === "Escape" && e.ctrlKey) { _requestStop(); return; }
    var el = e.target;
    if (!el || (el.closest && el.closest("[data-recorder-ui]"))) return;
    var meaningful = ["Enter","Tab","Escape"].indexOf(e.key) !== -1 || /^F\d+$/.test(e.key) || e.ctrlKey || e.altKey;
    if (!meaningful) return;

    // Enter/Tab: vorher alle pending Input-Debouncer flushen
    // damit der finale Feld-Wert VOR der Taste in der Timeline steht
    if (e.key === "Enter" || e.key === "Tab") {
      _flushAllPendingInputs();
    }

    _enqueue({
      type: "key", key: e.key,
      ctrl: !!e.ctrlKey, alt: !!e.altKey, shift: !!e.shiftKey,
      anchor: _buildAnchors(el), url: location.href
    });
  }

  // Input-Tracking: während du tippst merken wir uns nur WELCHES Feld aktiv
  // ist und den aktuellen Wert. Gepuffert wird erst bei natürlichen Abschluss-
  // Events: blur (Feld verlassen), Enter, Tab, Klick woanders, Stop.
  // Vorteil gegenüber Zeit-Debounce: funktioniert egal wie schnell/langsam
  // getippt wird, auch bei Denk-Pausen.
  var _activeInputs = {}; // anchorKey -> { el, anchor, lastValue }

  function _onInput(e) {
    var el = e.target;
    if (!el || (el.closest && el.closest("[data-recorder-ui]"))) return;
    if (el.tagName !== "INPUT" && el.tagName !== "SELECT" && el.tagName !== "TEXTAREA") return;
    var anchor = _buildAnchors(el);
    var anchorKey = (anchor && (anchor.id || anchor.hintId || anchor.label)) || "_";

    // SELECT-Dropdowns: 1 change = 1 Auswahl, sofort enqueuen
    if (el.tagName === "SELECT") {
      _flushInput(anchorKey, anchor, String(el.value || "").slice(0, 200));
      return;
    }

    // Change-Event (kommt bei blur für text inputs): sofort flushen
    if (e.type === "change") {
      _flushInput(anchorKey, anchor, String(el.value || "").slice(0, 200));
      return;
    }

    // Input-Event: nur Tracking-State updaten, noch NICHT enqueuen
    _activeInputs[anchorKey] = {
      el: el,
      anchor: anchor,
      lastValue: String(el.value || "").slice(0, 200)
    };
  }

  function _onBlur(e) {
    var el = e.target;
    if (!el || !el.tagName) return;
    if (el.tagName !== "INPUT" && el.tagName !== "SELECT" && el.tagName !== "TEXTAREA") return;
    var anchor = _buildAnchors(el);
    var anchorKey = (anchor && (anchor.id || anchor.hintId || anchor.label)) || "_";
    if (!_activeInputs[anchorKey]) return;
    _flushInput(anchorKey, anchor, String(el.value || "").slice(0, 200));
  }

  function _flushInput(anchorKey, anchor, value) {
    delete _activeInputs[anchorKey];
    // Falls derselbe Feld-Wert schon zuletzt im Buffer landete (z.B. durch
    // blur + change parallel), nicht doppelt enqueuen
    for (var i = _eventBuffer.length - 1; i >= Math.max(0, _eventBuffer.length - 5); i--) {
      var e0 = _eventBuffer[i];
      if (e0 && e0.type === "input" && e0._ak === anchorKey) {
        if (e0.value === value) return; // identisch, überspringen
        _eventBuffer.splice(i, 1);
        break;
      }
    }
    _enqueue({
      type: "input", anchor: anchor, _ak: anchorKey,
      value: value, url: location.href
    });
  }

  // Beim Stop / vor Enter / Tab / Klick: alle aktiven Inputs flushen
  function _flushAllPendingInputs() {
    Object.keys(_activeInputs).forEach(function(key) {
      var d = _activeInputs[key];
      if (d && d.el) {
        try {
          var val = String(d.el.value || "").slice(0, 200);
          _flushInput(key, d.anchor, val);
        } catch (e) {}
      }
    });
    _activeInputs = {};
  }

  function _onVisibilityChange() {
    if (document.visibilityState === "hidden") {
      // Tab verlassen — pending Inputs sichern
      _flushAllPendingInputs();
    }
    _enqueue({ type: "visibility", state: document.visibilityState, url: location.href });
  }

  function _onHashChange() {
    _enqueue({ type: "nav", url: location.href });
  }

  function _onFocus() {
    _flushAllPendingInputs();
    _enqueue({ type: "tab-focus", url: location.href, title: document.title });
    _captureScreenshot(function (dataUrl) {
      if (dataUrl) _enqueue({ type: "tab-snapshot", url: location.href, screenshot: dataUrl });
    });
  }

  function _attachListeners() {
    if (_listeners.length > 0) return;
    var handlers = [
      ["click",            _onClick,            true],
      ["keydown",          _onKeydown,          true],
      ["input",            _onInput,            true],
      ["change",           _onInput,            true],
      ["blur",             _onBlur,             true],
      ["visibilitychange", _onVisibilityChange, false],
      ["hashchange",       _onHashChange,       false]
    ];
    handlers.forEach(function (h) {
      document.addEventListener(h[0], h[1], h[2]);
      _listeners.push(h);
    });
    window.addEventListener("focus", _onFocus);
    _listeners.push(["__focus"]);
  }

  function _detachListeners() {
    // Laufende Input-Debouncer zuerst flushen damit finale Werte nicht verloren gehen
    _flushAllPendingInputs();
    _listeners.forEach(function (h) {
      if (h[0] === "__focus") {
        try { window.removeEventListener("focus", _onFocus); } catch (e) {}
      } else {
        try { document.removeEventListener(h[0], h[1], h[2]); } catch (e) {}
      }
    });
    _listeners = [];
  }

  function _applyState(state) {
    if (!state) return;
    if (state.active) {
      if (!_active) {
        _active = true;
        _startTs = state.startTs;
        _screenshotCount = 0;
        _attachListeners();
        _startFlushTimer();
        _showIndicator(state.name);
        _enqueue({ type: "tab-focus", url: location.href, title: document.title });
      }
    } else {
      if (_active) {
        _active = false;
        _detachListeners();
        _stopFlushTimer();
        _hideIndicator();
        var p = document.getElementById("sapRecorderPanel");
        if (p) { p.remove(); openPanel(); }
      }
    }
  }

  function _fetchInitialState() {
    try {
      chrome.runtime.sendMessage({ type: "recorderState" }, function(state) {
        if (chrome.runtime.lastError) return;
        _applyState(state);
      });
    } catch (e) {}
  }

  setInterval(_fetchInitialState, STATE_POLL_FALLBACK);
  setInterval(_fetchPlaybackState, STATE_POLL_FALLBACK);

  chrome.runtime.onMessage.addListener(function(msg, sender, sendResponse) {
    if (msg && msg.type === "recorderStateChange") {
      _applyState(msg.state);
    } else if (msg && msg.type === "playbackStateChange") {
      _applyPlaybackState(msg.state);
    }
  });

  function start(name) {
    try {
      chrome.runtime.sendMessage({ type: "recorderStart", name: name }, function(resp) {
        if (chrome.runtime.lastError || !resp || !resp.ok) {
          _warn("start", "Konnte Aufnahme nicht starten");
        }
      });
    } catch (e) { _err("start", e); }
  }

  function _requestStop() {
    try {
      chrome.runtime.sendMessage({ type: "recorderStop" }, function(resp) {
        void chrome.runtime.lastError;
      });
    } catch (e) { _err("stop", e); }
  }

  function stop() { _requestStop(); }
  function isRecording() { return _active; }

  function _load(cb) {
    chrome.storage.local.get(STORAGE_KEY, function (res) {
      cb((res && res[STORAGE_KEY]) || []);
    });
  }

  function _delete(id, cb) {
    _load(function (list) {
      var filtered = list.filter(function (r) { return r.id !== id; });
      var o = {}; o[STORAGE_KEY] = filtered;
      chrome.storage.local.set(o, cb || function () {});
    });
  }

  function _rename(id, newName, cb) {
    _load(function (list) {
      var r = list.find(function (x) { return x.id === id; });
      if (r) r.name = newName;
      var o = {}; o[STORAGE_KEY] = list;
      chrome.storage.local.set(o, cb || function () {});
    });
  }

  // ── HTML-Export (Single-File, Base64-Bilder eingebettet) ─────
  function _esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function _toHtml(recording) {
    var events = recording.events || [];
    var totalSteps = 0;
    var tabSet = {};
    events.forEach(function(e) {
      if (e.type !== "mouse" && e.type !== "visibility" && e.type !== "tab-snapshot" && e.type !== "tab-focus") totalSteps++;
      if (e.tabId != null) tabSet[e.tabId] = true;
    });

    var css =
      "body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;background:#f7f9fc;color:#1a202c;margin:0;padding:24px;line-height:1.6}" +
      ".container{max-width:960px;margin:0 auto}" +
      "h1{font-size:28px;margin:0 0 8px;color:#1a365d}" +
      ".meta{color:#64748b;font-size:13px;display:flex;gap:20px;flex-wrap:wrap;margin-bottom:28px;padding-bottom:16px;border-bottom:1px solid #e2e8f0}" +
      ".meta b{color:#334155}" +
      ".tab-break{margin:32px 0 20px;padding:16px 20px;background:linear-gradient(135deg,#dbeafe,#eff6ff);border-left:4px solid #3b82f6;border-radius:6px}" +
      ".tab-break h2{font-size:16px;margin:0 0 6px;color:#1e40af}" +
      ".tab-break .url{font-size:12px;color:#64748b;font-family:monospace;word-break:break-all}" +
      ".step{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:18px 22px;margin-bottom:14px;box-shadow:0 1px 3px rgba(0,0,0,0.04)}" +
      ".step-num{display:inline-block;background:#1a365d;color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:10px;margin-right:10px;letter-spacing:0.05em}" +
      ".step-title{font-size:15px;font-weight:600;color:#1a202c;margin:0 0 6px;display:flex;align-items:center}" +
      ".step-label{color:#1e40af;font-weight:700}" +
      ".step-value{background:#f0f9ff;color:#0369a1;font-family:monospace;font-size:13px;padding:2px 8px;border-radius:4px;border:1px solid #bae6fd}" +
      ".step-text{color:#64748b;font-size:12px;margin-top:4px;font-style:italic}" +
      ".step-url{color:#64748b;font-family:monospace;font-size:11px;word-break:break-all;margin-top:4px}" +
      ".step img{max-width:100%;border-radius:4px;margin-top:12px;border:1px solid #e2e8f0;box-shadow:0 2px 6px rgba(0,0,0,0.08);cursor:zoom-in;transition:all 0.2s}" +
      ".step img:hover{box-shadow:0 4px 16px rgba(0,0,0,0.15)}" +
      ".zoomed{position:fixed;inset:0;background:rgba(0,0,0,0.9);z-index:9999;display:flex;align-items:center;justify-content:center;cursor:zoom-out}" +
      ".zoomed img{max-width:95vw;max-height:95vh;border:none;box-shadow:0 12px 48px rgba(0,0,0,0.8)}" +
      ".toc{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:16px 22px;margin-bottom:24px}" +
      ".toc h3{font-size:13px;margin:0 0 8px;color:#64748b;text-transform:uppercase;letter-spacing:0.06em}" +
      ".toc ol{margin:0;padding-left:20px;font-size:13px;color:#475569}" +
      ".toc a{color:#1e40af;text-decoration:none}" +
      ".toc a:hover{text-decoration:underline}" +
      ".footer{margin-top:40px;padding-top:16px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:11px;text-align:center}" +
      ".kbd{display:inline-block;background:#f1f5f9;border:1px solid #cbd5e1;border-bottom-width:2px;border-radius:4px;padding:1px 6px;font-family:monospace;font-size:12px;color:#334155}" +
      // Edit-Modus Toolbar + Controls
      ".edit-toolbar{position:fixed;top:16px;right:16px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px;display:flex;gap:6px;box-shadow:0 4px 12px rgba(0,0,0,0.1);z-index:100}" +
      ".edit-toolbar button{background:#1a365d;color:#fff;border:none;border-radius:6px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}" +
      ".edit-toolbar button:hover{background:#2a4a7d}" +
      ".edit-toolbar button.secondary{background:#e2e8f0;color:#334155}" +
      ".edit-toolbar button.secondary:hover{background:#cbd5e1}" +
      ".edit-toolbar button.danger{background:#dc2626}" +
      ".edit-toolbar button.danger:hover{background:#b91c1c}" +
      "body.editing .container{outline:2px dashed #3b82f6;outline-offset:8px;border-radius:4px}" +
      "body.editing .container:focus{outline-color:#2563eb;outline-style:solid}" +
      "body.editing .step{border:1px dashed #93c5fd;position:relative}" +
      ".step-controls{position:absolute;top:8px;right:8px;display:none;gap:4px}" +
      "body.editing .step-controls{display:flex}" +
      ".step-controls button{background:#fff;border:1px solid #cbd5e1;border-radius:4px;padding:3px 8px;font-size:11px;cursor:pointer;color:#475569}" +
      ".step-controls button:hover{background:#f1f5f9;color:#dc2626;border-color:#dc2626}" +
      ".user-note{background:#fefce8;border-left:3px solid #eab308;padding:8px 12px;margin-top:10px;font-size:13px;color:#713f12;border-radius:0 4px 4px 0}" +
      ".user-note-label{font-size:10px;font-weight:700;color:#a16207;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px}" +
      "body.editing .add-note-btn{display:inline-block;margin-top:8px;background:transparent;border:1px dashed #cbd5e1;color:#64748b;padding:4px 10px;border-radius:4px;font-size:11px;cursor:pointer;font-family:inherit}" +
      "body.editing .add-note-btn:hover{border-color:#eab308;color:#a16207;background:#fefce8}" +
      ".add-note-btn{display:none}" +
      ".edit-hint{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#1a365d;color:#fff;padding:8px 16px;border-radius:20px;font-size:12px;box-shadow:0 4px 12px rgba(0,0,0,0.2);z-index:100;display:none}" +
      "body.editing .edit-hint{display:block}" +
      "@media print{.edit-toolbar,.step-controls,.add-note-btn,.edit-hint{display:none !important}.step,.toc,.tab-break{box-shadow:none;page-break-inside:avoid}}" +
      "@media not print{}";

    // TOC vorbereiten
    var toc = [];
    var stepNum = 0;
    var lastUrlForToc = null;
    events.forEach(function(e, idx) {
      if (e.type === "mouse" || e.type === "visibility" || e.type === "tab-snapshot") return;
      if (e.type === "tab-focus") {
        if (lastUrlForToc !== e.url) {
          toc.push({ isTab: true, title: e.title || e.url, anchor: "tab-" + idx });
          lastUrlForToc = e.url;
        }
        return;
      }
      stepNum++;
      var a = e.anchor || {};
      var rawLabel = a.label || a.ariaLabel || a.placeholder || a.text || a.hintId || a.id || a.tag;
      var label = _cleanLabel(rawLabel);
      var desc = "";
      if (e.type === "start") desc = "Ausgangslage";
      else if (e.type === "click") desc = "Klick: " + label;
      else if (e.type === "input") desc = "Eingabe: " + label;
      else if (e.type === "key") {
        var m = [];
        if (e.ctrl) m.push("Ctrl"); if (e.alt) m.push("Alt"); if (e.shift) m.push("Shift");
        m.push(e.key);
        desc = "Taste: " + m.join("+");
      }
      else if (e.type === "nav") desc = "Navigation";
      toc.push({ isTab: false, num: stepNum, desc: desc, anchor: "step-" + idx });
    });

    // Body rendern
    var bodyHtml = "";
    stepNum = 0;
    var lastUrl = null;
    events.forEach(function(e, idx) {
      if (e.type === "mouse" || e.type === "visibility") return;

      if (e.type === "tab-focus") {
        if (lastUrl !== e.url) {
          bodyHtml += "<div class='tab-break' id='tab-" + idx + "'>" +
            "<h2>🗗 Tab: " + _esc(e.title || e.url) + "</h2>" +
            "<div class='url'>" + _esc(e.url) + "</div>" +
            "</div>";
          lastUrl = e.url;
        }
        return;
      }
      if (e.type === "tab-snapshot") {
        if (e.screenshot) {
          bodyHtml += "<div class='step'><img src='" + e.screenshot + "' alt='Tab-Ansicht'></div>";
        }
        return;
      }

      stepNum++;
      var a = e.anchor || {};
      var rawLabel = a.label || a.ariaLabel || a.placeholder || a.text || a.hintId || a.id || a.tag;
      var label = _cleanLabel(rawLabel);

      bodyHtml += "<div class='step' id='step-" + idx + "'>";
      bodyHtml += "<div class='step-title'><span class='step-num'>#" + stepNum + "</span>";

      if (e.type === "start") {
        bodyHtml += "Ausgangslage</div>";
        if (e.url) bodyHtml += "<div class='step-url'>" + _esc(e.url) + "</div>";
        lastUrl = e.url;
      } else if (e.type === "click") {
        bodyHtml += "Klick auf <span class='step-label'>" + _esc(label) + "</span>";
        // Wenn auf ein Input-Feld mit Wert geklickt wurde: Wert anzeigen
        if (a.value && (a.tag === "INPUT" || a.tag === "TEXTAREA")) {
          bodyHtml += " <span class='step-value'>" + _esc(a.value) + "</span>";
        }
        bodyHtml += "</div>";
        // Kontext-Text nur anzeigen, wenn er sich vom Label unterscheidet und nicht der Wizard-Header ist
        if (e.text) {
          var ctx = e.text.replace(/\s+/g, " ").trim();
          if (/SAP\s*WIZARD/i.test(ctx)) ctx = "";
          if (ctx && ctx.toLowerCase() !== label.toLowerCase() && ctx.length < 120) {
            bodyHtml += "<div class='step-text'>" + _esc(ctx) + "</div>";
          }
        }
      } else if (e.type === "input") {
        bodyHtml += "Eingabe in <span class='step-label'>" + _esc(label) + "</span>: <span class='step-value'>" + _esc(e.value) + "</span></div>";
      } else if (e.type === "key") {
        var mods = [];
        if (e.ctrl) mods.push("Ctrl"); if (e.alt) mods.push("Alt"); if (e.shift) mods.push("Shift");
        mods.push(e.key);
        var kbdHtml = mods.map(function(m) { return "<span class='kbd'>" + _esc(m) + "</span>"; }).join(" + ");
        bodyHtml += "Tastenkombination " + kbdHtml + "</div>";
      } else if (e.type === "nav") {
        bodyHtml += "Navigation</div><div class='step-url'>" + _esc(e.url) + "</div>";
      } else {
        bodyHtml += _esc(e.type) + "</div>";
      }

      if (e.screenshot) {
        bodyHtml += "<img src='" + e.screenshot + "' alt='Screenshot Schritt " + stepNum + "' onclick='zoomImg(this)'>";
      }
      // Edit-Controls (nur im Edit-Modus sichtbar)
      bodyHtml += "<div class='step-controls'><button type='button' onclick='deleteStep(this)' title='Schritt löschen'>🗑️ Löschen</button></div>";
      bodyHtml += "<button type='button' class='add-note-btn' onclick='addNote(this)'>✎ Notiz hinzufügen</button>";
      bodyHtml += "</div>";
    });

    // TOC rendern
    var tocHtml = "<div class='toc'><h3>Übersicht</h3><ol>";
    toc.forEach(function(item) {
      if (item.isTab) {
        tocHtml += "<li style='list-style:none;margin-left:-18px;margin-top:8px;font-weight:600;color:#1e40af'>🗗 <a href='#" + item.anchor + "'>" + _esc(item.title) + "</a></li>";
      } else {
        tocHtml += "<li><a href='#" + item.anchor + "'>" + _esc(item.desc) + "</a></li>";
      }
    });
    tocHtml += "</ol></div>";

    var meta =
      "<div class='meta'>" +
        "<span><b>Aufgenommen:</b> " + _esc(new Date(recording.createdAt).toLocaleString("de-CH")) + "</span>" +
        "<span><b>Dauer:</b> " + Math.round(recording.duration / 1000) + "s</span>" +
        "<span><b>Schritte:</b> " + totalSteps + "</span>" +
        (Object.keys(tabSet).length > 1 ? "<span><b>Tabs:</b> " + Object.keys(tabSet).length + "</span>" : "") +
        "<span><b>Start-URL:</b> <code style='font-size:11px'>" + _esc(recording.url || "") + "</code></span>" +
      "</div>";

    var script =
      "function zoomImg(el){" +
        "if(document.body.classList.contains('editing'))return;" +
        "var z=document.createElement('div');z.className='zoomed';" +
        "var i=document.createElement('img');i.src=el.src;z.appendChild(i);" +
        "z.onclick=function(){z.remove();};" +
        "document.body.appendChild(z);" +
      "}\n" +
      "var __origHtml=null;\n" +
      "function enterEdit(){" +
        "__origHtml=document.documentElement.outerHTML;" +
        "document.body.classList.add('editing');" +
        // Ganzen Container editierbar machen = alles innerhalb frei bearbeitbar
        "var c=document.querySelector('.container');" +
        "if(c)c.setAttribute('contenteditable','true');" +
        "document.getElementById('btn-edit').style.display='none';" +
        "document.getElementById('btn-save').style.display='inline-block';" +
        "document.getElementById('btn-cancel').style.display='inline-block';" +
      "}\n" +
      "function cancelEdit(){" +
        "if(!confirm('Änderungen verwerfen?'))return;" +
        "if(__origHtml){document.open();document.write(__origHtml);document.close();}" +
      "}\n" +
      "function deleteStep(btn){" +
        "var step=btn.closest('.step');" +
        "if(!step)return;" +
        "if(!confirm('Diesen Schritt wirklich löschen?'))return;" +
        "step.remove();" +
      "}\n" +
      "function addNote(btn){" +
        "var step=btn.closest('.step');" +
        "if(!step)return;" +
        "var note=document.createElement('div');" +
        "note.className='user-note';" +
        "note.innerHTML='<div class=\\'user-note-label\\'>📝 Notiz</div><div class=\\'user-note-text\\' contenteditable=\\'true\\'>Notiz hier eingeben…</div>';" +
        "step.insertBefore(note,btn);" +
        "var txt=note.querySelector('.user-note-text');" +
        "txt.focus();" +
        "var range=document.createRange();range.selectNodeContents(txt);" +
        "var sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);" +
      "}\n" +
      "function saveEdit(){" +
        // DOM-Kopie für Export: editierbare Attribute + UI-Elemente entfernen
        "var clone=document.documentElement.cloneNode(true);" +
        "clone.querySelectorAll('[contenteditable]').forEach(function(el){el.removeAttribute('contenteditable');});" +
        "var tb=clone.querySelector('.edit-toolbar');if(tb)tb.remove();" +
        "var eh=clone.querySelector('.edit-hint');if(eh)eh.remove();" +
        "clone.querySelectorAll('.step-controls').forEach(function(el){el.remove();});" +
        "clone.querySelectorAll('.add-note-btn').forEach(function(el){el.remove();});" +
        // body-Klasse 'editing' entfernen (wird im Clone nicht persistiert, aber sicher ist sicher)
        "var b=clone.querySelector('body');if(b)b.classList.remove('editing');" +
        "var html='<!DOCTYPE html>\\n'+clone.outerHTML;" +
        "var blob=new Blob([html],{type:'text/html;charset=utf-8'});" +
        "var url=URL.createObjectURL(blob);" +
        "var a=document.createElement('a');" +
        "a.href=url;" +
        "var title=(document.querySelector('h1')||{}).innerText||'aufnahme';" +
        "a.download=title.replace(/[^\\w\\-]+/g,'_')+'_edited.html';" +
        "document.body.appendChild(a);a.click();" +
        "setTimeout(function(){a.remove();URL.revokeObjectURL(url);},500);" +
        // Nach dem Speichern zurück in Read-Only-Modus
        "document.body.classList.remove('editing');" +
        "var c2=document.querySelector('.container');" +
        "if(c2)c2.removeAttribute('contenteditable');" +
        "document.getElementById('btn-edit').style.display='inline-block';" +
        "document.getElementById('btn-save').style.display='none';" +
        "document.getElementById('btn-cancel').style.display='none';" +
        "__origHtml=null;" +
      "}";

    var toolbar =
      "<div class='edit-toolbar'>" +
        "<button type='button' id='btn-edit' onclick='enterEdit()'>✎ Bearbeiten</button>" +
        "<button type='button' id='btn-save' onclick='saveEdit()' style='display:none'>💾 Speichern</button>" +
        "<button type='button' id='btn-cancel' class='secondary' onclick='cancelEdit()' style='display:none'>↩︎ Verwerfen</button>" +
      "</div>" +
      "<div class='edit-hint'>Klick auf Text zum Bearbeiten · 🗑️ zum Löschen · ✎ für Notiz · 💾 lädt die bearbeitete Datei herunter</div>";

    return "<!DOCTYPE html>\n" +
      "<html lang='de'><head><meta charset='UTF-8'>" +
      "<title>" + _esc(recording.name) + "</title>" +
      "<style>" + css + "</style>" +
      "</head><body>" +
      toolbar +
      "<div class='container'>" +
      "<h1>" + _esc(recording.name) + "</h1>" +
      meta +
      tocHtml +
      bodyHtml +
      "<div class='footer'>Erzeugt vom SAP Wizard Touch-Point Recorder · " +
      _esc(new Date().toLocaleString("de-CH")) + "</div>" +
      "</div><script>" + script + "</script></body></html>";
  }

  function exportHtml(id) {
    _load(function (list) {
      var r = list.find(function (x) { return x.id === id; });
      if (!r) return;
      var html = _toHtml(r);
      var blob = new Blob([html], { type: "text/html;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = (r.name || "aufnahme").replace(/[^\w\-]+/g, "_") + ".html";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 500);
    });
  }

  // Markdown-Export (kompakt, Tabellen-Format für Teams-Chat / Wiki)
  function _cleanLabel(raw) {
    if (!raw) return "(unbekannt)";
    var s = String(raw).trim();
    if (!s) return "(unbekannt)";

    // Tag-Namen-Fallback (wenn nur das Tag als Label übrig blieb) → lesbar machen
    var tagMap = { "INPUT": "Eingabefeld", "TEXTAREA": "Textbereich", "BUTTON": "Schaltfläche",
                   "SELECT": "Auswahlfeld", "A": "Link", "TD": "Tabellenzelle", "DIV": "Bereich",
                   "SPAN": "Element", "LABEL": "Beschriftung" };
    if (tagMap[s.toUpperCase()]) return tagMap[s.toUpperCase()];

    // Wizard-Header-Text abkürzen (z.B. "✶ SAP WIZARD MDM Automation · v4.2 ⊟ 4h 47m bis 17:00 ◑ AKTI")
    if (/SAP\s*WIZARD/i.test(s)) return "SAP Wizard";
    if (s === "✶") return "SAP Wizard";

    // UI5-IDs wie "application-PricesInSales-manage-component---worklist--smartFilterBar-filterItemControlA_-Material-inner"
    // → sprechenden Teil extrahieren. Heuristik: letztes Segment vor "-inner" oder letztes CamelCase-Wort.
    if (/^[a-zA-Z]+-[a-zA-Z0-9_-]{15,}$/.test(s) && s.indexOf(" ") === -1) {
      // Segmente zerlegen an "-", "--", "---"
      var segs = s.split(/-+/).filter(Boolean);
      // "inner" / "input" / "bdi" am Ende wegwerfen
      while (segs.length > 1 && /^(inner|input|bdi|content|text|label|btn|button)$/i.test(segs[segs.length - 1])) {
        segs.pop();
      }
      // Letztes sinnvolles Segment nehmen
      var last = segs[segs.length - 1] || s;
      // CamelCase trennen: "smartFilterBar" → "Smart Filter Bar"
      var pretty = last.replace(/([a-z])([A-Z])/g, "$1 $2");
      // Erstes Zeichen gross
      pretty = pretty.charAt(0).toUpperCase() + pretty.slice(1);
      return pretty;
    }

    // Mehrzeilig → erste Zeile
    s = s.replace(/\s+/g, " ").trim();
    // Sehr lange Labels kürzen
    if (s.length > 60) s = s.substring(0, 57) + "…";
    return s;
  }

  function _escapeCell(s) {
    return String(s || "").replace(/\|/g, "\\|").replace(/\n/g, " ").trim();
  }

  function _toMarkdownSlim(recording) {
    var md = "# " + recording.name + "\n\n";
    md += "*Aufgenommen: " + new Date(recording.createdAt).toLocaleString("de-CH") + " · ";
    md += "Dauer: " + Math.round(recording.duration / 1000) + "s*  \n";
    md += "*Start: `" + recording.url + "`*\n\n";

    md += "| # | Aktion | Ziel | Wert |\n";
    md += "|---|--------|------|------|\n";

    var step = 0;
    var lastUrl = recording.url || null;
    var tabNote = "";

    recording.events.forEach(function (e) {
      if (e.type === "mouse" || e.type === "visibility" || e.type === "tab-snapshot" || e.type === "start") return;

      if (e.type === "tab-focus") {
        if (lastUrl !== e.url) {
          tabNote = " _(Tab: " + _escapeCell(e.title || e.url) + ")_";
          lastUrl = e.url;
        }
        return;
      }

      step++;
      var a = e.anchor || {};
      var rawLabel = a.label || a.text || a.hintId || a.id || a.tag;
      var label = _cleanLabel(rawLabel);
      var action = "";
      var target = label;
      var value = "";

      if (e.type === "click") {
        action = "Klick";
        // Kontext-Text nur wenn er sich vom Label unterscheidet und kurz ist
        if (e.text) {
          var ctx = e.text.replace(/\s+/g, " ").trim();
          // Wizard-Header rausfiltern (auch wenn Label schon "SAP Wizard" ist)
          if (/SAP\s*WIZARD/i.test(ctx)) ctx = "";
          if (ctx && ctx !== label && ctx.length < 80 && ctx.toLowerCase() !== label.toLowerCase()) {
            value = "_Ctx: " + _escapeCell(ctx) + "_";
          }
        }
      } else if (e.type === "input") {
        action = "Eingabe";
        value = "`" + _escapeCell(e.value) + "`";
      } else if (e.type === "key") {
        action = "Tastatur";
        var mods = [];
        if (e.ctrl) mods.push("Ctrl"); if (e.alt) mods.push("Alt"); if (e.shift) mods.push("Shift");
        mods.push(e.key);
        target = "`" + mods.join("+") + "`";
      } else if (e.type === "nav") {
        action = "Navigation";
        target = "`" + _escapeCell(e.url) + "`";
      } else {
        action = e.type;
      }

      if (tabNote) { target += tabNote; tabNote = ""; }

      md += "| " + step + " | " + action + " | " + _escapeCell(target) + " | " + _escapeCell(value) + " |\n";
    });

    return md;
  }

  function exportMarkdown(id) {
    _load(function (list) {
      var r = list.find(function (x) { return x.id === id; });
      if (!r) return;
      var md = _toMarkdownSlim(r);
      var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = (r.name || "aufnahme").replace(/[^\w\-]+/g, "_") + ".md";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 500);
    });
  }

  // ── Playback (Multi-Tab via Background) ─────────────────────

  function _clearPlaybackUI() {
    document.querySelectorAll("[data-recorder-ui='play']").forEach(function (n) { n.remove(); });
  }

  function _showPlaybackStep(step, stepIdx, total, recordingName) {
    _clearPlaybackUI();

    // "Fertig"-Zustand wenn idx >= total
    if (stepIdx >= total) {
      _showPlaybackDone(recordingName);
      return;
    }

    var overlay = document.createElement("div");
    overlay.setAttribute("data-recorder-ui", "play");
    overlay.style.cssText = [
      "position:fixed", "bottom:20px", "left:50%", "transform:translateX(-50%)",
      "z-index:2147483647", "background:linear-gradient(135deg,#0a1628,#0b1e38)",
      "border:1.5px solid #4fc3f7", "border-radius:10px", "padding:12px 16px",
      "box-shadow:0 8px 32px rgba(0,0,0,0.6)", "font-family:system-ui,sans-serif",
      "color:#e5e7eb", "min-width:380px", "max-width:600px"
    ].join(";");

    var a = step.anchor || {};
    var label = a.label || a.text || a.hintId || a.id || a.tag || "Element";
    var instr = "";
    if (step.type === "click")   instr = "Klick auf <strong>" + label + "</strong>";
    else if (step.type === "input") instr = "In <strong>" + label + "</strong> eingeben: <code style='background:rgba(79,195,247,0.15);padding:2px 6px;border-radius:3px;color:#4fc3f7'>" + step.value + "</code>";
    else if (step.type === "key") {
      var mods = [];
      if (step.ctrl) mods.push("Ctrl"); if (step.alt) mods.push("Alt"); if (step.shift) mods.push("Shift");
      mods.push(step.key);
      instr = "Drücke <strong>" + mods.join("+") + "</strong>";
    }
    else if (step.type === "nav") instr = "Navigation zu <code>" + step.url + "</code>";
    else if (step.type === "start") instr = "Ausgangslage prüfen";
    else if (step.type === "tab-focus") instr = "Wechsel zu Tab: <strong>" + (step.title || step.url) + "</strong>";
    else instr = step.type;

    var nameLine = recordingName ? "<div style='font-size:10px;color:#64748b;margin-bottom:4px'>" + recordingName + "</div>" : "";

    overlay.innerHTML =
      nameLine +
      "<div style='display:flex;align-items:center;gap:10px;margin-bottom:8px'>" +
        "<span style='font-size:11px;color:#4fc3f7;font-weight:700'>Schritt " + (stepIdx + 1) + " / " + total + "</span>" +
        "<div style='flex:1;height:4px;background:#1a2535;border-radius:2px;overflow:hidden'>" +
          "<div style='width:" + Math.round(((stepIdx + 1) / total) * 100) + "%;height:100%;background:#4fc3f7'></div>" +
        "</div>" +
      "</div>" +
      "<div style='font-size:13px;line-height:1.5;margin-bottom:10px'>" + instr + "</div>" +
      "<div style='display:flex;gap:6px'>" +
        "<button data-rec-prev style='padding:6px 12px;background:#1e3a5f;border:none;border-radius:5px;color:#e5e7eb;cursor:pointer;font-size:11px'>◀ Zurück</button>" +
        "<button data-rec-next style='flex:1;padding:6px 12px;background:#0f3460;border:1px solid #4fc3f7;border-radius:5px;color:#4fc3f7;cursor:pointer;font-size:11px;font-weight:700'>Weiter ▶</button>" +
        "<button data-rec-stop style='padding:6px 12px;background:#3a1a1a;border:none;border-radius:5px;color:#ef4444;cursor:pointer;font-size:11px'>✕ Stop</button>" +
      "</div>";

    document.body.appendChild(overlay);

    overlay.querySelector("[data-rec-next]").onclick = function () { _requestPlaybackAdvance(1); };
    overlay.querySelector("[data-rec-prev]").onclick = function () { _requestPlaybackAdvance(-1); };
    overlay.querySelector("[data-rec-stop]").onclick = function () { _requestPlaybackStop(); };

    if (step.anchor && (step.type === "click" || step.type === "input")) {
      var el = _resolveAnchor(step.anchor);
      if (el) _highlightElement(el);
      else {
        var hint = document.createElement("div");
        hint.setAttribute("data-recorder-ui", "play");
        hint.style.cssText = "position:fixed;top:14px;right:14px;background:#d97706;color:#fff;padding:8px 12px;border-radius:6px;font-size:11px;font-family:system-ui;z-index:2147483647;box-shadow:0 4px 16px rgba(0,0,0,0.4)";
        hint.textContent = "⚠ Element hier nicht sichtbar – evtl. anderer Tab?";
        document.body.appendChild(hint);
      }
    }
  }

  function _highlightElement(el) {
    try {
      var rect = el.getBoundingClientRect();
      var iframeOffset = { top: 0, left: 0 };
      var doc = el.ownerDocument;
      if (doc !== document) {
        var iframes = document.querySelectorAll("iframe");
        for (var i = 0; i < iframes.length; i++) {
          try {
            if (iframes[i].contentDocument === doc) {
              var ir = iframes[i].getBoundingClientRect();
              iframeOffset.top = ir.top; iframeOffset.left = ir.left;
              break;
            }
          } catch (e) {}
        }
      }
      var hl = document.createElement("div");
      hl.setAttribute("data-recorder-ui", "play");
      hl.style.cssText = [
        "position:fixed",
        "top:" + (rect.top + iframeOffset.top - 4) + "px",
        "left:" + (rect.left + iframeOffset.left - 4) + "px",
        "width:" + (rect.width + 8) + "px",
        "height:" + (rect.height + 8) + "px",
        "border:3px solid #4fc3f7",
        "border-radius:6px",
        "pointer-events:none",
        "z-index:2147483646",
        "box-shadow:0 0 0 9999px rgba(0,0,0,0.15),0 0 20px rgba(79,195,247,0.6)",
        "animation:sapRecPulse 1.5s ease-in-out infinite"
      ].join(";");
      document.body.appendChild(hl);

      if (!document.getElementById("sapRecStyles")) {
        var st = document.createElement("style");
        st.id = "sapRecStyles";
        st.textContent = "@keyframes sapRecPulse { 0%,100%{box-shadow:0 0 0 9999px rgba(0,0,0,0.15),0 0 20px rgba(79,195,247,0.6)} 50%{box-shadow:0 0 0 9999px rgba(0,0,0,0.15),0 0 40px rgba(79,195,247,0.9)} }";
        document.head.appendChild(st);
      }
    } catch (e) {}
  }

  function _requestPlaybackAdvance(delta) {
    try {
      chrome.runtime.sendMessage({ type: "playbackAdvance", delta: delta }, function() {
        void chrome.runtime.lastError;
      });
    } catch (e) {}
  }

  function _requestPlaybackStop() {
    try {
      chrome.runtime.sendMessage({ type: "playbackStop" }, function() {
        void chrome.runtime.lastError;
      });
    } catch (e) {}
  }

  function _showPlaybackDone(recordingName) {
    var done = document.createElement("div");
    done.setAttribute("data-recorder-ui", "play");
    done.style.cssText = "position:fixed;bottom:30px;left:50%;transform:translateX(-50%);background:#0a1e10;border:1.5px solid #4ade80;border-radius:10px;padding:16px 24px;color:#4ade80;font-family:system-ui;font-size:13px;font-weight:700;z-index:2147483647;box-shadow:0 8px 32px rgba(0,0,0,0.6)";
    done.innerHTML = "✓ Wiedergabe abgeschlossen" + (recordingName ? ": " + recordingName : "") +
      " <button data-rec-close style='margin-left:12px;background:none;border:1px solid #4ade80;color:#4ade80;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:11px'>OK</button>";
    document.body.appendChild(done);
    done.querySelector("[data-rec-close]").onclick = function () { _requestPlaybackStop(); };
  }

  // Playback-State applizieren (kommt vom Background)
  var _lastPlaybackIdx = -999;
  var _lastPlaybackActive = false;
  function _applyPlaybackState(state) {
    if (!state || !state.active) {
      if (_lastPlaybackActive) {
        _clearPlaybackUI();
        _lastPlaybackActive = false;
        _lastPlaybackIdx = -999;
      }
      return;
    }
    // Nur neu rendern wenn sich wirklich was geändert hat
    if (_lastPlaybackActive && _lastPlaybackIdx === state.idx) return;
    _lastPlaybackActive = true;
    _lastPlaybackIdx = state.idx;
    _showPlaybackStep(state.currentStep, state.idx, state.total, state.recordingName);
  }

  // Initial-State abfragen beim Load
  function _fetchPlaybackState() {
    try {
      chrome.runtime.sendMessage({ type: "playbackState" }, function(state) {
        if (chrome.runtime.lastError) return;
        _applyPlaybackState(state);
      });
    } catch (e) {}
  }

  // Start-Funktion: ruft Background auf
  function play(id) {
    try {
      chrome.runtime.sendMessage({ type: "playbackStart", recordingId: id }, function(resp) {
        if (chrome.runtime.lastError || !resp || !resp.ok) {
          _warn("play", (resp && resp.error) || "Playback konnte nicht starten");
        }
      });
    } catch (e) { _err("play", e); }
  }

  function _showIndicator(recordingName) {
    _hideIndicator();
    _indicator = document.createElement("div");
    _indicator.setAttribute("data-recorder-ui", "ind");
    _indicator.style.cssText = [
      "position:fixed", "top:12px", "right:12px", "z-index:2147483647",
      "background:#dc2626", "color:#fff", "padding:6px 12px",
      "border-radius:16px", "font-family:system-ui,sans-serif", "font-size:11px",
      "font-weight:700", "box-shadow:0 4px 16px rgba(220,38,38,0.5)",
      "display:flex", "align-items:center", "gap:8px", "cursor:pointer",
      "animation:sapRecBlink 1s ease-in-out infinite"
    ].join(";");
    _indicator.innerHTML = "<span>● REC</span><span data-rec-timer style='font-family:monospace;font-size:10px;opacity:0.8'>00:00</span><span style='background:rgba(0,0,0,0.3);padding:2px 6px;border-radius:8px;font-size:9px'>Stop</span>";
    _indicator.title = "Aufnahme läuft" + (recordingName ? ": " + recordingName : "") + " – klicken zum Stoppen (oder Ctrl+Esc)";
    _indicator.onclick = function () { _requestStop(); };
    document.body.appendChild(_indicator);

    if (!document.getElementById("sapRecBlinkStyle")) {
      var st = document.createElement("style");
      st.id = "sapRecBlinkStyle";
      st.textContent = "@keyframes sapRecBlink { 0%,100%{opacity:1} 50%{opacity:0.65} }";
      document.head.appendChild(st);
    }

    var timerEl = _indicator.querySelector("[data-rec-timer]");
    var iv = setInterval(function () {
      if (!_active || !timerEl) { clearInterval(iv); return; }
      var s = Math.floor((Date.now() - _startTs) / 1000);
      var mm = Math.floor(s / 60), ss = s % 60;
      timerEl.textContent = (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
    }, 500);
  }

  function _hideIndicator() {
    if (_indicator) { _indicator.remove(); _indicator = null; }
    document.querySelectorAll("[data-recorder-ui='ind']").forEach(function (n) { n.remove(); });
  }

  function openPanel() {
    var existing = document.getElementById("sapRecorderPanel");
    if (existing) { existing.remove(); return; }

    _load(function (list) {
      var panel = document.createElement("div");
      panel.id = "sapRecorderPanel";
      panel.setAttribute("data-recorder-ui", "mgmt");
      panel.style.cssText = [
        "position:fixed", "top:60px", "right:30px", "width:540px", "max-height:80vh",
        "background:linear-gradient(160deg,#0a1628 0%,#0b1e38 60%,#070f1e 100%)",
        "border:1.5px solid rgba(79,195,247,0.4)", "border-radius:12px",
        "box-shadow:0 0 0 1px rgba(79,195,247,0.08),0 0 20px rgba(79,195,247,0.15),0 8px 40px rgba(0,0,0,0.75)",
        "z-index:2147483646", "display:flex", "flex-direction:column",
        "font-family:system-ui,sans-serif", "color:#e5e7eb"
      ].join(";");

      var hdr = document.createElement("div");
      hdr.style.cssText = "padding:12px 16px;border-bottom:1px solid rgba(79,195,247,0.2);display:flex;align-items:center;gap:10px;background:rgba(79,195,247,0.06);cursor:grab;user-select:none";
      hdr.innerHTML =
        "<strong style='font-size:14px;color:#4fc3f7;pointer-events:none'>● Touch-Point Recorder</strong>" +
        "<span style='flex:1;pointer-events:none'></span>";

      var startBtn = document.createElement("button");
      startBtn.textContent = _active ? "⏹ Stop" : "● Aufnahme";
      startBtn.style.cssText = "padding:6px 12px;background:" + (_active ? "#3a1a1a" : "#0a1e10") + ";border:1px solid " + (_active ? "#ef4444" : "#4ade80") + ";border-radius:6px;color:" + (_active ? "#ef4444" : "#4ade80") + ";cursor:pointer;font-size:11px;font-weight:700";
      startBtn.onclick = function () {
        if (_active) {
          _requestStop();
          panel.remove();
        } else {
          var name = prompt("Name der Aufnahme (leer für automatisch):", "");
          if (name === null) return;
          start(name);
          panel.remove();
        }
      };
      hdr.appendChild(startBtn);

      var closeBtn = document.createElement("button");
      closeBtn.textContent = "✕";
      closeBtn.style.cssText = "background:none;border:none;color:#9ca3af;cursor:pointer;font-size:16px;padding:2px 8px";
      closeBtn.onclick = function () { panel.remove(); };
      hdr.appendChild(closeBtn);
      panel.appendChild(hdr);

      (function () {
        var sx, sy, sl, st, dragging = false;
        hdr.addEventListener("mousedown", function (e) {
          if (e.target.tagName === "BUTTON") return;
          dragging = true;
          var r = panel.getBoundingClientRect();
          sx = e.clientX; sy = e.clientY; sl = r.left; st = r.top;
          panel.style.left = sl + "px"; panel.style.top = st + "px"; panel.style.right = "auto";
          hdr.style.cursor = "grabbing";
          e.preventDefault();
        });
        document.addEventListener("mousemove", function (e) {
          if (!dragging) return;
          panel.style.left = (sl + e.clientX - sx) + "px";
          panel.style.top  = (st + e.clientY - sy) + "px";
        });
        document.addEventListener("mouseup", function () { dragging = false; hdr.style.cursor = "grab"; });
      })();

      var body = document.createElement("div");
      body.style.cssText = "flex:1;overflow-y:auto;padding:12px 16px";

      if (_active) {
        var liveBanner = document.createElement("div");
        liveBanner.style.cssText = "background:rgba(220,38,38,0.1);border:1px solid rgba(220,38,38,0.3);border-radius:6px;padding:10px 12px;margin-bottom:12px;font-size:12px;color:#fca5a5";
        liveBanner.innerHTML = "● <strong>Aufnahme läuft</strong> – alle Tabs werden aufgezeichnet. Ctrl+Esc oder Stop-Badge zum Beenden.";
        body.appendChild(liveBanner);
      }

      if (list.length === 0) {
        var empty = document.createElement("div");
        empty.style.cssText = "color:#6b7280;text-align:center;padding:32px 16px;font-size:12px";
        empty.innerHTML = "Noch keine Aufnahmen.<br><span style='font-size:11px'>Klick oben auf <strong>● Aufnahme</strong> um zu starten.</span>";
        body.appendChild(empty);
      } else {
        list.forEach(function (r) {
          var row = document.createElement("div");
          row.style.cssText = "background:rgba(255,255,255,0.03);border:1px solid rgba(79,195,247,0.15);border-radius:8px;padding:10px 12px;margin-bottom:8px";

          var title = document.createElement("div");
          title.style.cssText = "display:flex;align-items:center;gap:8px;margin-bottom:6px";
          title.innerHTML =
            "<strong style='font-size:12px;color:#e5e7eb;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' title='" + (r.name || "") + "'>" + (r.name || "–") + "</strong>" +
            "<span style='font-size:10px;color:#6b7280'>" + new Date(r.createdAt).toLocaleDateString("de-CH") + " " + new Date(r.createdAt).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" }) + "</span>";
          row.appendChild(title);

          var meta = document.createElement("div");
          meta.style.cssText = "font-size:10px;color:#9ca3af;margin-bottom:8px;display:flex;gap:12px";
          var tabSet = {};
          (r.events || []).forEach(function(ev) { if (ev.tabId != null) tabSet[ev.tabId] = true; });
          var tabCount = Object.keys(tabSet).length;
          meta.innerHTML =
            "<span>📊 " + (r.eventCount || r.events.length) + " Events</span>" +
            "<span>⏱ " + Math.round(r.duration / 1000) + "s</span>" +
            (tabCount > 1 ? "<span>🗗 " + tabCount + " Tabs</span>" : "");
          row.appendChild(meta);

          var actions = document.createElement("div");
          actions.style.cssText = "display:flex;gap:6px;flex-wrap:wrap";

          function mkBtn(label, bg, color, onclick) {
            var b = document.createElement("button");
            b.textContent = label;
            b.style.cssText = "padding:5px 10px;background:" + bg + ";border:1px solid " + color + ";border-radius:5px;color:" + color + ";cursor:pointer;font-size:11px;font-weight:600";
            b.onclick = onclick;
            return b;
          }

          actions.appendChild(mkBtn("▶ Abspielen", "#0a1e2a", "#4fc3f7", function () { panel.remove(); play(r.id); }));
          actions.appendChild(mkBtn("📥 Export HTML", "#0a1e10", "#4ade80", function () { exportHtml(r.id); }));
          actions.appendChild(mkBtn("📝 MD", "#0a1e10", "#4ade80", function () { exportMarkdown(r.id); }));
          actions.appendChild(mkBtn("✏ Umbenennen", "#1e3a5f", "#a78bfa", function () {
            var nn = prompt("Neuer Name:", r.name);
            if (nn && nn.trim()) _rename(r.id, nn.trim(), function () { panel.remove(); openPanel(); });
          }));
          actions.appendChild(mkBtn("🗑 Löschen", "#3a1a1a", "#ef4444", function () {
            if (confirm("Aufnahme '" + r.name + "' löschen?")) {
              _delete(r.id, function () { panel.remove(); openPanel(); });
            }
          }));
          row.appendChild(actions);
          body.appendChild(row);
        });
      }

      panel.appendChild(body);
      document.body.appendChild(panel);
    });
  }

  function _tryInjectButton() {
    if (document.getElementById("sapRecorderBtn")) return;
    var anchor = document.getElementById("sapBatchScanBtn") ||
                 document.getElementById("wizardCtrlBtn") ||
                 document.getElementById("sapCompareBtn");
    if (!anchor || !anchor.parentNode) return;

    var btn = document.createElement("button");
    btn.id = "sapRecorderBtn";
    btn.className = anchor.className;
    btn.title = "Prozesse aufnehmen und als Anleitung speichern (tab-übergreifend)";
    btn.innerHTML =
      '<span class="sw-item-icon">\u25cf</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Recorder</span>' +
        '<span class="sw-item-sub">Aufnehmen &amp; Abspielen</span>' +
      '</span>';
    btn.addEventListener("click", function () { openPanel(); });
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  }

  var _injectObserver = new MutationObserver(function () { _tryInjectButton(); });
  if (document.body) _injectObserver.observe(document.body, { childList: true, subtree: true });
  else document.addEventListener("DOMContentLoaded", function () {
    _injectObserver.observe(document.body, { childList: true, subtree: true });
  });
  setInterval(_tryInjectButton, 2000);

  _fetchInitialState();
  _fetchPlaybackState();

  window.SAPRecorder = {
    start: start,
    stop: stop,
    isRecording: isRecording,
    openPanel: openPanel,
    play: play,
    exportMarkdown: exportMarkdown,
    exportHtml: exportHtml,
    getAll: function (cb) { _load(cb); }
  };
})();
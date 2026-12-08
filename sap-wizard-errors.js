// ============================================================
// SAP Wizard – sap-wizard-errors.js (v1.0)
// Zentrales Error-Sammelbecken.
// - Fängt uncaught Errors und unhandled Promise rejections
// - Stellt SAPErrors.capture() / SAPErrors.warn() für try/catch bereit
// - Speichert die letzten 50 Einträge in localStorage
// - Rendert ein Fehler-Panel + Badge auf dem Wizard-Button
// ============================================================

(function () {
  if (window.__sapErrorsLoaded) return;
  window.__sapErrorsLoaded = true;

  var KEY = "sapErrorLog";
  var MAX = 50;

  // ── Storage ──────────────────────────────────────────────────
  function _load() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
    catch (e) { return []; }
  }
  function _save(log) {
    try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) {}
  }

  // ── Kontext-Sammler – läuft bei jedem Eintrag ────────────────
  function _gatherContext() {
    var ctx = { url: (location && location.href) || "", ts: Date.now(), iso: new Date().toISOString() };
    try { ctx.matnr = localStorage.getItem("sapBatchCurrentMatnr") || window._sapCurrentAutoScanMatnr || null; } catch (e) {}
    try { ctx.werk  = localStorage.getItem("sapCurrentScanWerk") || null; } catch (e) {}
    try { ctx.userAgent = navigator.userAgent; } catch (e) {}
    return ctx;
  }

  // ── Kern: push ───────────────────────────────────────────────
  function _push(entry) {
    try {
      var log = _load();
      var full = Object.assign({}, _gatherContext(), entry);
      log.unshift(full);
      if (log.length > MAX) log = log.slice(0, MAX);
      _save(log);
      _updateBadge();
    } catch (e) { /* Error-Collector selbst darf nicht crashen */ }
  }

  // ── Public API ───────────────────────────────────────────────
  function capture(where, err, context) {
    _push({
      type: "error",
      where: where || "unknown",
      message: (err && err.message) || String(err || "Unbekannter Fehler"),
      stack: (err && err.stack) ? String(err.stack).slice(0, 2000) : null,
      extra: context || null
    });
    try { console.error("[SAPWizard]", where, err, context || ""); } catch (e) {}
  }

  function warn(where, message, context) {
    _push({
      type: "warn",
      where: where || "unknown",
      message: String(message || ""),
      extra: context || null
    });
    try { console.warn("[SAPWizard]", where, message, context || ""); } catch (e) {}
  }

  function info(where, message, context) {
    _push({
      type: "info",
      where: where || "unknown",
      message: String(message || ""),
      extra: context || null
    });
  }

  function getAll() { return _load(); }

  function clear() {
    _save([]);
    _updateBadge();
    var panel = document.getElementById("sapErrorPanel");
    if (panel) _renderPanel(panel);
  }

  function count() {
    var log = _load();
    return {
      total: log.length,
      error: log.filter(function (e) { return e.type === "error"; }).length,
      warn:  log.filter(function (e) { return e.type === "warn"; }).length
    };
  }

  // ── Globale Listener: uncaught Errors + unhandled rejections ─
  window.addEventListener("error", function (e) {
    // Nur Errors aus unserer Extension sammeln, nicht von SAP selbst
    var src = (e && e.filename) || "";
    if (src.indexOf("chrome-extension://") === -1) return;
    capture("window.error", e.error || new Error(e.message || "unknown"), {
      file: e.filename || null,
      line: e.lineno || null,
      col:  e.colno  || null
    });
  }, true);

  window.addEventListener("unhandledrejection", function (e) {
    var reason = e && e.reason;
    capture("unhandledRejection", reason instanceof Error ? reason : new Error(String(reason)), null);
  });

  // ── Badge auf dem Wizard-Button ──────────────────────────────
  function _updateBadge() {
    var btn = document.getElementById("sapErrorBadge");
    if (!btn) return;
    var c = count();
    if (c.total === 0) { btn.style.display = "none"; return; }
    btn.style.display = "inline-flex";
    btn.textContent = "⚠ " + c.total;
    btn.style.background = c.error > 0 ? "#dc2626" : "#d97706";
    btn.title = c.error + " Fehler / " + c.warn + " Warnungen";
  }

  // ── Panel: Fehlerliste + Export ──────────────────────────────
  function _fmtTime(ts) {
    var d = new Date(ts);
    return d.toLocaleString("de-CH", { dateStyle: "short", timeStyle: "medium" });
  }

  function _typeColor(t) {
    return t === "error" ? "#dc2626" : t === "warn" ? "#d97706" : "#6b7280";
  }
  function _typeIcon(t) { return t === "error" ? "✖" : t === "warn" ? "⚠" : "ⓘ"; }

  function _renderPanel(panel) {
    var log = _load();
    var body = panel.querySelector("[data-error-body]");
    var hdrCount = panel.querySelector("[data-error-count]");
    if (!body || !hdrCount) return;

    var c = count();
    hdrCount.textContent = c.total + " Eintrag" + (c.total !== 1 ? "e" : "") +
      (c.error > 0 ? " · " + c.error + " Fehler" : "") +
      (c.warn  > 0 ? " · " + c.warn  + " Warnungen" : "");

    if (log.length === 0) {
      body.innerHTML = "<div style='color:#6b7280;text-align:center;padding:24px;font-size:12px'>Keine Fehler protokolliert ✓</div>";
      return;
    }

    body.innerHTML = "";
    log.forEach(function (e) {
      var row = document.createElement("div");
      row.style.cssText = "border-left:3px solid " + _typeColor(e.type) +
        ";background:rgba(255,255,255,0.03);padding:8px 10px;margin-bottom:6px;border-radius:4px;font-size:11px";

      var head = document.createElement("div");
      head.style.cssText = "display:flex;gap:8px;align-items:center;margin-bottom:4px";
      head.innerHTML =
        "<span style='color:" + _typeColor(e.type) + ";font-weight:700'>" + _typeIcon(e.type) + " " + (e.where || "?") + "</span>" +
        "<span style='color:#6b7280;margin-left:auto;font-size:10px'>" + _fmtTime(e.ts) + "</span>";
      row.appendChild(head);

      var meta = [];
      if (e.matnr) meta.push("<span style='color:#9ca3af'>MatNr:</span> <strong>" + e.matnr + "</strong>");
      if (e.werk)  meta.push("<span style='color:#9ca3af'>Werk:</span> <strong>" + e.werk + "</strong>");
      if (meta.length > 0) {
        var metaDiv = document.createElement("div");
        metaDiv.style.cssText = "color:#d1d5db;font-size:10px;margin-bottom:4px;display:flex;gap:12px";
        metaDiv.innerHTML = meta.join("");
        row.appendChild(metaDiv);
      }

      var msg = document.createElement("div");
      msg.style.cssText = "color:#e5e7eb;white-space:pre-wrap;word-break:break-word";
      msg.textContent = e.message || "(keine Meldung)";
      row.appendChild(msg);

      if (e.stack) {
        var det = document.createElement("details");
        det.style.cssText = "margin-top:4px";
        var sum = document.createElement("summary");
        sum.style.cssText = "color:#6b7280;font-size:10px;cursor:pointer;user-select:none";
        sum.textContent = "Stack-Trace";
        det.appendChild(sum);
        var pre = document.createElement("pre");
        pre.style.cssText = "color:#9ca3af;font-size:10px;white-space:pre-wrap;word-break:break-all;margin:4px 0 0;padding:6px;background:rgba(0,0,0,0.3);border-radius:4px;max-height:200px;overflow:auto";
        pre.textContent = e.stack;
        det.appendChild(pre);
        row.appendChild(det);
      }

      body.appendChild(row);
    });
  }

  function openPanel() {
    var existing = document.getElementById("sapErrorPanel");
    if (existing) { existing.remove(); return; }

    var panel = document.createElement("div");
    panel.id = "sapErrorPanel";
    panel.style.cssText = [
      "position:fixed", "top:60px", "right:30px", "width:520px", "max-height:80vh",
      "background:linear-gradient(160deg,#0a1628 0%,#0b1e38 60%,#070f1e 100%)",
      "border:1.5px solid rgba(220,38,38,0.4)", "border-radius:12px",
      "box-shadow:0 0 0 1px rgba(220,38,38,0.08),0 0 20px rgba(220,38,38,0.15),0 8px 40px rgba(0,0,0,0.75)",
      "z-index:2147483647", "display:flex", "flex-direction:column",
      "font-family:system-ui,sans-serif", "color:#e5e7eb"
    ].join(";");

    // Header
    var hdr = document.createElement("div");
    hdr.style.cssText = "padding:10px 14px;border-bottom:1px solid rgba(220,38,38,0.2);display:flex;align-items:center;gap:10px;background:rgba(220,38,38,0.06);cursor:grab;user-select:none";
    hdr.innerHTML =
      "<strong style='font-size:13px;color:#fca5a5;pointer-events:none'>⚠ Fehler-Protokoll</strong>" +
      "<span data-error-count style='font-size:11px;color:#9ca3af;pointer-events:none'></span>" +
      "<span style='flex:1;pointer-events:none'></span>";

    // ── Drag-Logik: Header greifbar, Buttons klickbar ──────────
    (function() {
      var startX, startY, startLeft, startTop, dragging = false;
      hdr.addEventListener("mousedown", function(e) {
        // Nicht draggen wenn auf einen Button geklickt wurde
        if (e.target.tagName === "BUTTON") return;
        dragging = true;
        var r = panel.getBoundingClientRect();
        startX = e.clientX; startY = e.clientY;
        startLeft = r.left; startTop = r.top;
        panel.style.left = startLeft + "px";
        panel.style.top = startTop + "px";
        panel.style.right = "auto";
        hdr.style.cursor = "grabbing";
        e.preventDefault();
      });
      document.addEventListener("mousemove", function(e) {
        if (!dragging) return;
        var nx = startLeft + (e.clientX - startX);
        var ny = startTop  + (e.clientY - startY);
        // Am Viewport-Rand clampen damit Panel nicht verschwindet
        var maxX = window.innerWidth  - 80;
        var maxY = window.innerHeight - 40;
        if (nx < -440) nx = -440;           // mindestens 80px Panel sichtbar (520 - 440)
        if (nx > maxX) nx = maxX;
        if (ny < 0)    ny = 0;
        if (ny > maxY) ny = maxY;
        panel.style.left = nx + "px";
        panel.style.top  = ny + "px";
      });
      document.addEventListener("mouseup", function() {
        if (!dragging) return;
        dragging = false;
        hdr.style.cursor = "grab";
      });
    })();

    // Export-Button
    var exportBtn = document.createElement("button");
    exportBtn.textContent = "📋 Kopieren";
    exportBtn.title = "Alle Einträge als JSON in die Zwischenablage";
    exportBtn.style.cssText = "padding:5px 10px;background:#0f3460;border:1px solid #4fc3f7;border-radius:5px;color:#4fc3f7;cursor:pointer;font-size:11px;font-weight:600";
    exportBtn.onclick = function () {
      var json = JSON.stringify(_load(), null, 2);
      try {
        navigator.clipboard.writeText(json).then(function () {
          exportBtn.textContent = "✓ Kopiert";
          setTimeout(function () { exportBtn.textContent = "📋 Kopieren"; }, 1500);
        });
      } catch (e) {
        // Fallback: textarea
        var ta = document.createElement("textarea");
        ta.value = json; document.body.appendChild(ta);
        ta.select(); try { document.execCommand("copy"); } catch (e2) {}
        ta.remove();
        exportBtn.textContent = "✓ Kopiert";
        setTimeout(function () { exportBtn.textContent = "📋 Kopieren"; }, 1500);
      }
    };
    hdr.appendChild(exportBtn);

    // Clear-Button
    var clearBtn = document.createElement("button");
    clearBtn.textContent = "🗑 Leeren";
    clearBtn.style.cssText = "padding:5px 10px;background:#3a1a1a;border:1px solid #ef4444;border-radius:5px;color:#ef4444;cursor:pointer;font-size:11px;font-weight:600";
    clearBtn.onclick = function () {
      if (confirm("Alle Fehler-Einträge löschen?")) clear();
    };
    hdr.appendChild(clearBtn);

    // Close-Button
    var closeBtn = document.createElement("button");
    closeBtn.textContent = "✕";
    closeBtn.style.cssText = "background:none;border:none;color:#9ca3af;cursor:pointer;font-size:16px;padding:2px 6px";
    closeBtn.onclick = function () { panel.remove(); };
    hdr.appendChild(closeBtn);

    panel.appendChild(hdr);

    // Body (scrollbar)
    var body = document.createElement("div");
    body.setAttribute("data-error-body", "1");
    body.style.cssText = "flex:1;overflow-y:auto;padding:10px 12px;scrollbar-width:thin;scrollbar-color:#1e3a5f transparent";
    panel.appendChild(body);

    document.body.appendChild(panel);
    _renderPanel(panel);
  }

  // ── Badge-Element auf Demand erzeugen (sobald Wizard-Bar da ist) ──
  function _ensureBadge() {
    if (document.getElementById("sapErrorBadge")) { _updateBadge(); return; }
    // Wir hängen das Badge an den Body – kein Zugriff auf Wizard-DOM nötig.
    // Falls du es in die Wizard-Bar integrieren willst, holt content.js es per
    // getElementById("sapErrorBadge") ab und bewegt es dorthin.
    var badge = document.createElement("button");
    badge.id = "sapErrorBadge";
    badge.style.cssText = [
      "position:fixed", "bottom:14px", "right:14px", "z-index:2147483646",
      "padding:6px 11px", "border:none", "border-radius:14px",
      "background:#dc2626", "color:#fff", "font-size:11px", "font-weight:700",
      "cursor:pointer", "box-shadow:0 4px 12px rgba(0,0,0,0.4)",
      "font-family:system-ui,sans-serif", "display:none",
      "align-items:center", "gap:4px"
    ].join(";");
    badge.onclick = openPanel;
    document.body.appendChild(badge);
    _updateBadge();
  }

  // DOM könnte noch nicht bereit sein – dann warten
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _ensureBadge);
  } else {
    _ensureBadge();
  }

  // ── Public API exportieren ───────────────────────────────────
  window.SAPErrors = {
    capture: capture,
    warn:    warn,
    info:    info,
    getAll:  getAll,
    clear:   clear,
    count:   count,
    openPanel: openPanel
  };
})();
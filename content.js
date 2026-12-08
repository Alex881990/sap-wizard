// ============================================================
// SAP Wizard – content.js (v5.0)
// ============================================================

// ── INJECTION GUARD ──────────────────────────────────────────

// findRobust global verfügbar machen (auch für validation.js)
// Läuft IMMER – nicht im injection guard
(function() {
  function _getIframes() {
    return Array.from(document.querySelectorAll("iframe"));
  }
  function _forEachDoc(cb) {
    var iframes = _getIframes();
    for (var i = 0; i < iframes.length; i++) {
      try {
        var r = cb(iframes[i].contentDocument, iframes[i].getBoundingClientRect());
        if (r) return r;
      } catch(e) {}
    }
    return cb(document, {top:0,left:0});
  }
  function _findById(id) {
    return _forEachDoc(function(doc, rect) {
      var el = doc.getElementById(id);
      if (!el) {
        try { el = doc.querySelector("#" + id.replace(/([[\]#.():,])/g, "\$1")); } catch(e) {}
      }
      if (el) return { element: el, iframeOffset: rect };
      return null;
    });
  }
  function _findBySapPath(sapPath) {
    return _forEachDoc(function(doc, rect) {
      var els = doc.querySelectorAll("[data-hint]");
      for (var i = 0; i < els.length; i++) {
        try {
          var hint = JSON.parse(els[i].getAttribute("data-hint"));
          if (hint && hint.WebAssistant && hint.WebAssistant.id &&
              hint.WebAssistant.id.id === sapPath) {
            return { element: els[i], iframeOffset: rect };
          }
        } catch(e) {}
      }
      return null;
    });
  }
  window.findRobust = function(config) {
    if (config.sapPath) {
      var r = _findBySapPath(config.sapPath);
      if (r) return r;
    }
    if (config.id) {
      var r = _findById(config.id);
      if (r) return r;
    }
    return null;
  };
  window.forEachDoc = _forEachDoc;
})();

if (typeof window.__sapWizardLoaded === "undefined") {
  window.__sapWizardLoaded = true;
  
  
  // ── DEBUG FLAG (Punkt 20) ──────────────────────────────────
  const SAP_WIZARD_DEBUG = false;
  function _log()  { if (SAP_WIZARD_DEBUG) console.log.apply(console, arguments); }
  function _warn() { if (SAP_WIZARD_DEBUG) console.warn.apply(console, arguments); }
  function _debug(){ if (SAP_WIZARD_DEBUG) console.debug.apply(console, arguments); }
  
  // ============================================================
  // STEP-KONFIGURATION
  // ============================================================
  const TOTAL_STEPS = STEPS.length; // Punkt 1: automatisch berechnet
  
  // Steps kommen aus steps.js (via manifest.json vor content.js geladen)
  
  // ============================================================
  // STEP-INDEX für schnellen Zugriff (statt .find() pro Aufruf)
  // ============================================================
  const STEP_MAP = new Map();
  const STEP_INDEX_MAP = new Map(); // stepNumber → index in STEPS array (für updateProgress)
  STEPS.forEach(function (s, idx) {
    STEP_MAP.set(s.step, s);
    STEP_INDEX_MAP.set(s.step, idx);
  });
  
  // ============================================================
  // KONSTANTEN
  // ============================================================
  const RETRY_MAX   = 40;
  const RETRY_MS    = 500;
  const STORAGE_KEY = "sapWizardState";
  
  // ============================================================
  // CSS INJECTION (Moderne Animationen + Tooltip-Styles)
  // ============================================================
  (function injectStyles() {
    if (document.getElementById("sapWizardStyles")) return;
    // Fix: Google Fonts remote-Load entfernt – SAP-Umgebungen blockieren oft externe URLs per CSP.
    // Stattdessen: System-Font-Stack mit Inter als Wunsch-Font (falls lokal vorhanden) und
    // soliden Fallbacks. Wer Inter benötigt, kann die Font-Datei in die Extension bundlen
    // (fonts/Inter.woff2) und hier per @font-face einbinden.
  
    const style = document.createElement("style");
    style.id = "sapWizardStyles";
    style.textContent = `
  
      @keyframes sapWizardPulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.6; }
      }
      @keyframes sapWizardFadeIn {
        from { opacity: 0; transform: translateY(-8px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes sapWizardSlideIn {
        from { opacity: 0; transform: translateX(20px); }
        to   { opacity: 1; transform: translateX(0); }
      }
      @keyframes sapWizardFrameIn {
        from { opacity: 0; transform: scale(0.92); }
        to   { opacity: 1; transform: scale(1); }
      }
      @keyframes sapWizardGlow {
        0%, 100% { box-shadow: 0 0 0 0 rgba(100, 200, 255, 0.4); }
        50% { box-shadow: 0 0 0 8px rgba(100, 200, 255, 0); }
      }
      @keyframes sapScanSuccess {
        0%   { box-shadow: 0 0 0 1px rgba(0,255,200,0.12), 0 0 20px rgba(0,255,200,0.25), 0 0 60px rgba(0,255,200,0.12), 0 30px 80px rgba(0,0,0,0.7); }
        25%  { box-shadow: 0 0 30px 8px rgba(0,255,120,0.5), 0 0 80px 20px rgba(0,255,120,0.2), 0 30px 80px rgba(0,0,0,0.7); }
        55%  { box-shadow: 0 0 50px 12px rgba(0,255,120,0.35), 0 0 120px 30px rgba(0,255,120,0.12), 0 30px 80px rgba(0,0,0,0.7); }
        100% { box-shadow: 0 0 0 1px rgba(0,255,200,0.12), 0 0 20px rgba(0,255,200,0.25), 0 0 60px rgba(0,255,200,0.12), 0 30px 80px rgba(0,0,0,0.7); }
      }
      @keyframes sapScanSuccessBorder {
        0%   { border-color: rgba(0,255,200,0.45); }
        25%  { border-color: rgba(0,255,120,0.95); }
        65%  { border-color: rgba(0,255,160,0.6); }
        100% { border-color: rgba(0,255,200,0.45); }
      }
      .sapScanSuccessFlash {
        animation: sapScanSuccess 1.4s ease-out forwards, sapScanSuccessBorder 1.4s ease-out forwards !important;
      }
      @keyframes shimmer {
        0% { left: -100%; }
        100% { left: 100%; }
      }
      @keyframes stepPulse {
        0% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.08); opacity: 0.8; }
        100% { transform: scale(1); opacity: 1; }
      }
      .sapWizardFrame {
        animation: sapWizardFrameIn 0.25s ease-out;
      }
      .sapWizardTooltip {
        position: absolute;
        bottom: calc(100% + 8px);
        left: 50%;
        transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.95);
        color: #fff;
        font-size: 12px;
        font-family: 'Inter', sans-serif;
        padding: 6px 12px;
        border-radius: 6px;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s ease;
        z-index: 2147483647;
        backdrop-filter: blur(8px);
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      .sapWizardFrame:hover .sapWizardTooltip {
        opacity: 1;
      }
      .sapWizardInstrCollapsed .sapWizardInstrBody {
        max-height: 80px;
        overflow: hidden;
        position: relative;
      }
      .sapWizardInstrCollapsed .sapWizardInstrBody::after {
        content: '';
        position: absolute;
        bottom: 0; left: 0; right: 0;
        height: 40px;
        background: linear-gradient(transparent, #cadae7);
        pointer-events: none;
      }
      .sapWizardToggleBtn {
        background: none;
        border: none;
        color: #0854a0;
        cursor: pointer;
        font-size: 12px;
        padding: 4px 0;
        text-decoration: none;
        font-family: '72', '72 Full', '72 Mono', 'Helvetica Neue', Arial, sans-serif;
        font-weight: 500;
        transition: color 0.2s ease;
      }
      .sapWizardToggleBtn:hover {
        color: #0a4ba8;
        text-decoration: underline;
      }
      .sapWizardDragHandle {
        cursor: grab;
        user-select: none;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3px;
        padding: 7px 12px;
        background: rgba(0,255,200,0.03);
        border-bottom: 1px solid rgba(0,255,200,0.08);
        border-radius: 12px 12px 0 0;
        transition: background 0.2s;
      }
      .sapWizardDragHandle:hover { background: rgba(0,255,200,0.07); }
      .sapWizardDragHandle:active { cursor: grabbing; }
      .sapWizardGripLine {
        width: 3px;
        height: 12px;
        border-radius: 2px;
        background: rgba(0,255,200,0.25);
        box-shadow: 0 0 4px rgba(0,255,200,0.3);
        transition: background 0.2s, box-shadow 0.2s;
      }
      .sapWizardDragHandle:hover .sapWizardGripLine {
        background: rgba(0,255,200,0.5);
        box-shadow: 0 0 8px rgba(0,255,200,0.5);
      }
    `;
    document.head.appendChild(style);
  })();
  
  // ============================================================
  // GLOBALER STATE
  // ============================================================
  let overlayEnabled     = false;
  let overlay            = null;
  let instructionBox     = null;
  let currentStep        = 1;
  let stepHistory        = [];
  let activeFrames       = [];
  let activeIntervals    = new Set();
  let registeredListeners = {};
  let scrollListenersBound = false;
  let iframeObserver     = null;
  let clickedFields      = {}; // Tracker für geklickte Felder im aktuellen Step
  let jumpEnabled        = false; // Punkt 2: nur EINE globale Variable
  
  // ============================================================
  // PERSISTENZ: State in chrome.storage speichern/laden
  // ============================================================
  
  function saveState() {
    try {
      chrome.storage.local.set({
        [STORAGE_KEY]: {
          currentStep: currentStep,
          stepHistory: stepHistory,
          overlayEnabled: overlayEnabled
        }
      });
    } catch (e) { /* storage not available */ }
  }
  
  function loadState(callback) {
    try {
      chrome.storage.local.get(STORAGE_KEY, function (result) {
        const state = result[STORAGE_KEY];
        if (state) {
          callback(state);
        } else {
          callback(null);
        }
      });
    } catch (e) {
      callback(null);
    }
  }
  
  function clearSavedState() {
    try {
      chrome.storage.local.remove(STORAGE_KEY);
    } catch (e) { /* ignore */ }
  }
  
  // ============================================================
  // OVERLAY ERSTELLEN
  // ============================================================
  // ============================================================
  // OVERLAY ERSTELLEN – neues Design
  // ============================================================
  function createOverlay() {
    if (overlay) return;

    if (!document.getElementById("sapWizardNewStyles")) {
      var ns = document.createElement("style");
      ns.id = "sapWizardNewStyles";
      ns.textContent = [
        ".sw-body{padding:10px 9px;display:flex;flex-direction:column;gap:1px;}",
        ".sw-section{font-family:'JetBrains Mono',monospace;font-size:9px;letter-spacing:0.18em;color:#7ec8ff;text-transform:uppercase;opacity:0.85;padding:12px 7px 3px;margin-top:4px;border-top:1px solid rgba(59,139,245,0.25);}",
        ".sw-item{display:flex;align-items:center;gap:10px;padding:8px 9px;border-radius:8px;border:1px solid transparent;border-left:2px solid transparent;cursor:pointer;transition:all 0.15s ease;width:100%;background:none;font-family:'Inter',sans-serif;text-align:left;box-sizing:border-box;}",
        ".sw-item-icon{width:26px;height:26px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;font-family:'JetBrains Mono',monospace;}",
        ".sw-item-text{flex:1;display:flex;flex-direction:column;gap:1px;}",
        ".sw-item-title{font-size:12px;font-weight:600;color:#ddeeff;line-height:1.2;}",
        ".sw-item-sub{font-size:10px;color:#6a98bc;line-height:1.2;}",
        ".sw-a .sw-item-icon{background:rgba(59,139,245,0.18);color:#5aaeff;}",
        ".sw-a:hover{background:rgba(59,139,245,0.08);border-color:rgba(59,139,245,0.35);border-left-color:#3B8BF5;}",
        ".sw-a.sw-active{background:linear-gradient(135deg,rgba(26,58,106,0.85),rgba(42,92,192,0.6));border-color:rgba(59,139,245,0.7);border-left:3px solid #3B8BF5;}",
        ".sw-a.sw-active .sw-item-title{color:#b8dfff;}",
        ".sw-a.sw-active .sw-item-sub{color:rgba(184,223,255,0.55);}",
        ".sw-s .sw-item-icon{background:rgba(59,139,245,0.15);color:#5aaeff;}",
        ".sw-s:hover{background:rgba(59,139,245,0.08);border-color:rgba(59,139,245,0.35);border-left-color:#3B8BF5;}",
        ".sw-s.sw-active{background:linear-gradient(135deg,rgba(26,58,106,0.85),rgba(42,92,192,0.6));border-color:rgba(59,139,245,0.7);border-left:3px solid #3B8BF5;}",
        ".sw-s.sw-active .sw-item-title{color:#b8dfff;}",
        ".sw-s.sw-active .sw-item-sub{color:rgba(184,223,255,0.55);}",
        ".sw-t .sw-item-icon{background:rgba(59,139,245,0.1);color:#3B8BF5;}",
        ".sw-t:hover{background:rgba(59,139,245,0.08);border-color:rgba(59,139,245,0.35);border-left-color:#3B8BF5;}",
        ".sw-t.sw-active{background:linear-gradient(135deg,rgba(26,58,106,0.7),rgba(42,92,192,0.45));border-color:rgba(59,139,245,0.5);border-left:3px solid #3B8BF5;}",
        ".sw-t.sw-active .sw-item-title{color:#b8dfff;}",
        ".sw-t.sw-active .sw-item-sub{color:rgba(184,223,255,0.55);}",
        ".sw-footer{padding:7px 14px;background:#0e2040;border-top:1px solid rgba(59,139,245,0.25);display:flex;justify-content:space-between;align-items:center;}",
        ".sw-footer-dot{width:5px;height:5px;background:#3B8BF5;border-radius:50%;box-shadow:0 0 5px #3B8BF5;display:inline-block;margin-right:6px;}",
        ".sw-footer-text{font-family:'JetBrains Mono',monospace;font-size:9px;color:#5a8fd4;letter-spacing:0.04em;}"
      ].join("\n");
      document.head.appendChild(ns);
    }

    var _activeItem = null;
    function _setActive(el) {
      if (_activeItem) _activeItem.classList.remove("sw-active");
      _activeItem = el;
      if (el) el.classList.add("sw-active");
    }

    // ── Haupt-Overlay ─────────────────────────────────────────
    overlay = document.createElement("div");
    Object.assign(overlay.style, {
      position: "fixed", top: "20px", right: "20px",
      zIndex: "2147483647", display: "flex", flexDirection: "column",
      width: "340px", background: "#0d1b2a", borderRadius: "14px",
      border: "1px solid rgba(59,139,245,0.35)", overflow: "hidden",
      boxShadow: "0 0 0 1px rgba(59,139,245,0.2),0 8px 32px rgba(0,0,0,0.65),0 0 60px rgba(10,40,120,0.6)",
      animation: "sapWizardSlideIn 0.4s ease-out", fontFamily: "'Inter',sans-serif",
      transition: "box-shadow 0.2s"
    });
    overlay.id = "guideOverlay";

    // ── Statischer Header (Wandalf + App-Name) ────────────────
    var staticHeader = document.createElement("div");
    staticHeader.className = "sapWizardStaticHeader";
    Object.assign(staticHeader.style, {
      padding: "10px 15px 10px", background: "#0e2040",
      borderBottom: "1px solid rgba(100,160,255,0.12)",
      display: "flex", justifyContent: "space-between", alignItems: "center",
      flexShrink: "0"
    });

    var headerLeft = document.createElement("div");
    headerLeft.style.cssText = "display:flex;align-items:center;gap:9px;";

    var wandalfSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wandalfSvg.setAttribute("width", "34");
    wandalfSvg.setAttribute("height", "40");
    wandalfSvg.setAttribute("viewBox", "9 0 40 50");
    wandalfSvg.style.cssText = "overflow:visible;flex-shrink:0;filter:drop-shadow(0 0 10px rgba(126,200,255,1));";
    wandalfSvg.innerHTML = [
      '<ellipse cx="28" cy="23" rx="19" ry="5.5" fill="#0d1f3c" stroke="#7ec8ff" stroke-width="1.2"/>',
      '<polygon points="28,2 13,23 43,23" fill="#0d1f3c" stroke="#7ec8ff" stroke-width="1"/>',
      '<ellipse cx="28" cy="23" rx="19" ry="5.5" fill="#0d1f3c" stroke="#7ec8ff" stroke-width="1.2"/>',
      '<rect x="13" y="21" width="30" height="3" rx="1.5" fill="#0a2a50" opacity="0.9"/>',
      '<text x="22" y="20" font-size="6" fill="#7ec8ff">\u2736</text>',
      '<ellipse cx="28" cy="35" rx="11" ry="12" fill="#0f2440" stroke="#7ec8ff" stroke-width="1"/>',
      '<line x1="21" y1="28" x2="27" y2="30" stroke="#9dd4f5" stroke-width="1.5" stroke-linecap="round"/>',
      '<line x1="29" y1="30" x2="35" y2="28" stroke="#9dd4f5" stroke-width="1.5" stroke-linecap="round"/>',
      '<ellipse cx="24" cy="33" rx="3" ry="3" fill="#7ec8ff"/>',
      '<ellipse cx="32" cy="33" rx="3" ry="3" fill="#7ec8ff"/>',
      '<ellipse cx="24" cy="33" rx="1.5" ry="1.5" fill="#020e1f"/>',
      '<ellipse cx="32" cy="33" rx="1.5" ry="1.5" fill="#020e1f"/>',
      '<ellipse cx="24" cy="33" rx="3" ry="0" fill="#0f2440"><animate attributeName="ry" values="0;3;0" dur="5s" begin="3s" repeatCount="indefinite"/></ellipse>',
      '<ellipse cx="32" cy="33" rx="3" ry="0" fill="#0f2440"><animate attributeName="ry" values="0;3;0" dur="5s" begin="3s" repeatCount="indefinite"/></ellipse>',
      '<path d="M23,42 Q28,40 33,42" stroke="#7ec8ff" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
      '<path d="M21,44 Q28,50 35,44" stroke="#b0d8f8" stroke-width="1.5" fill="none" opacity="0.7"/>'
    ].join("");

    var appTitle = document.createElement("div");
    var appName = document.createElement("div");
    appName.style.cssText = "font-family:'JetBrains Mono',monospace;font-size:18px;font-weight:700;letter-spacing:0.12em;color:#7ec8ff;text-transform:uppercase;line-height:1.1;";
    appName.textContent = "SAP Wizard";
    var appSub = document.createElement("div");
    appSub.style.cssText = "font-size:10px;color:#5a7a98;font-family:'JetBrains Mono',monospace;letter-spacing:0.04em;margin-top:2px;";
    appSub.textContent = "MDM Automation \u00b7 v4.2";
    appTitle.appendChild(appName);
    appTitle.appendChild(appSub);
    headerLeft.appendChild(wandalfSvg);
    headerLeft.appendChild(appTitle);
    staticHeader.appendChild(headerLeft);

    // ── Collapse-Toggle ───────────────────────────────────────
    var _collapsed = false;

    var collapseBtn = document.createElement("button");
    collapseBtn.id = "sapWizardCollapseBtn";
    collapseBtn.title = "Minimieren / Maximieren (Ctrl+Shift+M)";
    collapseBtn.style.cssText = [
      "background:none", "border:none", "cursor:pointer",
      "padding:4px 7px", "border-radius:6px", "line-height:1",
      "color:rgba(126,200,255,0.45)", "font-size:15px",
      "transition:color 0.15s,background 0.15s",
      "flex-shrink:0", "margin-left:auto"
    ].join(";");
    collapseBtn.textContent = "\u229f"; // ⊟
    collapseBtn.addEventListener("mouseenter", function() {
      collapseBtn.style.color = "rgba(126,200,255,1)";
      collapseBtn.style.background = "rgba(126,200,255,0.08)";
    });
    collapseBtn.addEventListener("mouseleave", function() {
      collapseBtn.style.color = _collapsed ? "rgba(126,200,255,0.85)" : "rgba(126,200,255,0.45)";
      collapseBtn.style.background = "none";
    });

    function _toggleCollapse(forceState) {
      _collapsed = (forceState !== undefined) ? forceState : !_collapsed;

      // jumpRow beim Aufklappen immer versteckt zurücksetzen
      if (!_collapsed) {
        jumpEnabled = false;
        jumpRow.style.display = "none";
      }

      var targets = [progressBar, body, footer, jumpRow];
      targets.forEach(function(el) {
        if (!el) return;
        if (_collapsed) {
          el.style.transition = "opacity 0.18s";
          el.style.opacity = "0";
          setTimeout(function() {
            el.style.display = "none";
            el.style.transition = "";
          }, 180);
        } else {
          // jumpRow bleibt display:none – wird nur via Ctrl+Shift+P geöffnet
          if (el === jumpRow) return;
          el.style.display = "";
          el.style.opacity = "0";
          el.style.transition = "opacity 0.18s";
          setTimeout(function() { el.style.opacity = "1"; }, 10);
        }
      });

      staticHeader.style.transition = "border-radius 0.2s";
      staticHeader.style.borderRadius = _collapsed ? "13px" : "13px 13px 0 0";
      staticHeader.style.borderBottom = _collapsed
        ? "none"
        : "1px solid rgba(100,160,255,0.12)";

      collapseBtn.textContent = _collapsed ? "\u229e" : "\u229f"; // ⊞ / ⊟
      collapseBtn.style.color = _collapsed ? "rgba(126,200,255,0.85)" : "rgba(126,200,255,0.45)";

      try { chrome.storage.local.set({ sapWizardCollapsed: _collapsed }); } catch(e) {}
    }

    collapseBtn.addEventListener("click", function(e) {
      e.stopPropagation();
      _toggleCollapse();
    });

    staticHeader.appendChild(collapseBtn);

    // Gespeicherten Zustand laden
    try {
      chrome.storage.local.get("sapWizardCollapsed", function(r) {
        if (r && r.sapWizardCollapsed === true) {
          setTimeout(function() { _toggleCollapse(true); }, 80);
        }
      });
    } catch(e) {}

    // dragHandle = staticHeader (Timer baut sich dort rein via sapWizardStaticHeader)
    var dragHandle = staticHeader;
    makeDraggable(overlay, dragHandle);

    // ── Progress Bar ──────────────────────────────────────────
    var progressBar = document.createElement("div");
    progressBar.style.cssText = "height:3px;background:rgba(59,139,245,0.2);position:relative;flex-shrink:0;";
    var progressFill = document.createElement("div");
    progressFill.id = "wizardProgressBar";
    progressFill.style.cssText = "height:100%;width:0%;background:linear-gradient(90deg,#5aaeff,#3B8BF5);border-radius:0 2px 2px 0;transition:width 0.6s cubic-bezier(0.25,0.46,0.45,0.94);position:absolute;top:0;left:0;";
    progressBar.appendChild(progressFill);

    // ── Body ──────────────────────────────────────────────────
    var body = document.createElement("div");
    body.className = "sw-body";

    // Hidden step label (still used by updateProgress for text)
    var stepLabelEl = document.createElement("div");
    stepLabelEl.id = "wizardStepLabel";
    stepLabelEl.style.cssText = "display:none;";

    // Back Button
    var backBtn = document.createElement("button");
    backBtn.id = "wizardBackBtn";
    backBtn.className = "sw-item sw-a";
    backBtn.innerHTML = '<span class="sw-item-icon">\u2190</span><span class="sw-item-text"><span class="sw-item-title">Zur\u00fcck</span><span class="sw-item-sub">Vorheriger Schritt</span></span>';
    backBtn.style.display = "none";
    backBtn.addEventListener("click", function() {
      _setActive(backBtn);
      goBack();
    });

    // SEKTION AKTIONEN
    var secAktionen = document.createElement("div");
    secAktionen.className = "sw-section";
    secAktionen.style.borderTop = "none";
    secAktionen.style.marginTop = "0";
    secAktionen.textContent = "Aktionen";

    var startBtn = document.createElement("button");
    startBtn.id = "wizardStartBtn";
    startBtn.className = "sw-item sw-a";
    startBtn.title = "Shortcut: Leertaste";
    startBtn.innerHTML =
      '<span class="sw-item-icon">\u25ba</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title" id="wizardStepLabelInline">Start</span>' +
        '<span class="sw-item-sub">Workflow ausf\u00fchren</span>' +
      '</span>';
    startBtn.addEventListener("click", function() {
      window._sapWizardStartTs = Date.now(); // Analytics: Startzeit merken
      _setActive(startBtn);
      if (activeFrames.length === 0 && activeIntervals.size === 0) {
        runStep(currentStep);
      } else {
        stopWizard();
      }
    });

    var deptBtn = document.createElement("button");
    deptBtn.id = "wizardDeptBtn";
    deptBtn.className = "sw-item sw-a";
    deptBtn.title = "Feldverantwortung";
    deptBtn.innerHTML =
      '<span class="sw-item-icon">\u25c8</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Verantwortlichkeiten</span>' +
        '<span class="sw-item-sub">Felder &amp; Abteilungen</span>' +
      '</span>';
    deptBtn.addEventListener("click", function() {
      _setActive(deptBtn);
      var fn = (window.SAPWizard && window.SAPWizard.toggleDeptView) || window.toggleDeptView;
      if (typeof fn === "function") fn();
      else console.error("SAP Wizard: dept-view.js nicht geladen");
    });

    var gpCoreBtn = document.createElement("button");
    gpCoreBtn.id = "sapGPCorBtn";
    gpCoreBtn.className = "sw-item sw-a";
    gpCoreBtn.title = "Gesch\u00e4ftspartner anlegen \u2013 Ctrl+Shift+G";
    gpCoreBtn.innerHTML =
      '<span class="sw-item-icon">+</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">GP anlegen</span>' +
        '<span class="sw-item-sub">Gesch\u00e4ftspartner erstellen</span>' +
      '</span>';
    gpCoreBtn.addEventListener("click", function() {
      _setActive(gpCoreBtn);
      if (window.SAPGPWizard) window.SAPGPWizard.openPanel();
      else alert("GP-Wizard nicht geladen.");
    });

    // SEKTION SCAN
    var secScan = document.createElement("div");
    secScan.className = "sw-section";
    secScan.textContent = "Scan";

    var ctrlBtn = document.createElement("button");
    ctrlBtn.id = "wizardCtrlBtn";
    ctrlBtn.className = "sw-item sw-s";
    ctrlBtn.title = "Stammdaten-Regeln pr\u00fcfen (Ctrl+Shift+V)";
    ctrlBtn.innerHTML =
      '<span class="sw-item-icon">\u229f</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Stammdaten pr\u00fcfen</span>' +
        '<span class="sw-item-sub">Felder validieren</span>' +
      '</span>';
    ctrlBtn.addEventListener("click", function() {
      _setActive(ctrlBtn);
      runValidation();
    });

    var vollBtn = document.createElement("button");
    vollBtn.id = "sapVollstaendigkeitBtn";
    vollBtn.className = "sw-item sw-s";
    vollBtn.title = "St\u00fcckliste, Arbeitsplan und Packvorschrift pr\u00fcfen";
    vollBtn.innerHTML =
      '<span class="sw-item-icon">\u2713</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Vollst\u00e4ndigkeits-Check</span>' +
        '<span class="sw-item-sub">Pflichtfelder &amp; Regeln</span>' +
      '</span>';
    vollBtn.addEventListener("click", function() {
      _setActive(vollBtn);
      if (window.SAPVollstaendigkeit) window.SAPVollstaendigkeit.openPanel();
      else alert("Vollst\u00e4ndigkeits-Check nicht geladen.");
    });

    var batchBtn = document.createElement("button");
    batchBtn.id = "sapBatchScanBtn";
    batchBtn.className = "sw-item sw-s";
    batchBtn.title = "Mehrere Materialien nacheinander scannen";
    batchBtn.innerHTML =
      '<span class="sw-item-icon">\u22d9</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Mehrfach-Scan</span>' +
        '<span class="sw-item-sub">Mehrere Materialien</span>' +
      '</span>';
    batchBtn.addEventListener("click", function() {
      _setActive(batchBtn);
      openBatchScanPanel();
    });

    var compareBtn = document.createElement("button");
    compareBtn.id = "sapCompareBtn";
    compareBtn.className = "sw-item sw-s";
    compareBtn.title = "Zwei Materialien vergleichen (Ctrl+Shift+C)";
    compareBtn.innerHTML =
      '<span class="sw-item-icon">\u21c4</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Vergleichen</span>' +
        '<span class="sw-item-sub">Differenzansicht</span>' +
      '</span>';
    compareBtn.addEventListener("click", function() {
      _setActive(compareBtn);
      if (window.SAPCompare) window.SAPCompare.openPanel();
    });

    var repeatBtn = document.createElement("button");
    repeatBtn.id = "sapRepeatScanBtn";
    repeatBtn.className = "sw-item sw-s";
    repeatBtn.title = "Zuletzt gescanntes Material erneut pr\u00fcfen";
    repeatBtn.innerHTML =
      '<span class="sw-item-icon">\u21ba</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Letzten Scan wiederholen</span>' +
        '<span class="sw-item-sub">Cache wiederverwenden</span>' +
      '</span>';
    repeatBtn.addEventListener("click", function() {
      _setActive(repeatBtn);
      if (window.SAPCompare) window.SAPCompare.repeatLast();
    });

    // SEKTION TOOLS
    var secTools = document.createElement("div");
    secTools.className = "sw-section";
    secTools.textContent = "Tools";

    var ruleBtn = document.createElement("button");
    ruleBtn.id = "wizardRuleBtn";
    ruleBtn.className = "sw-item sw-t";
    ruleBtn.title = "Validierungsregeln bearbeiten";
    ruleBtn.innerHTML =
      '<span class="sw-item-icon">\u2699</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Regeln bearbeiten</span>' +
        '<span class="sw-item-sub">Validierungsregeln</span>' +
      '</span>';
    ruleBtn.addEventListener("click", function() {
      _setActive(ruleBtn);
      if (window.SAPRuleBuilder) window.SAPRuleBuilder.open();
      else alert("Rule Builder nicht geladen.");
    });

    var excelCheckBtn = document.createElement("button");
    excelCheckBtn.id = "sapExcelCheckBtn";
    excelCheckBtn.className = "sw-item sw-t";
    excelCheckBtn.title = "Wiederbeschaffungszeit aus Excel mit SAP vergleichen (Ctrl+Shift+E)";
    excelCheckBtn.innerHTML =
      '<span class="sw-item-icon">\u229e</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Excel-Abgleich WBZ</span>' +
        '<span class="sw-item-sub">Datei importieren</span>' +
      '</span>';
    excelCheckBtn.addEventListener("click", function() {
      _setActive(excelCheckBtn);
      if (window.SAPExcelCheck) window.SAPExcelCheck.openPanel();
      else alert("Excel-Check nicht geladen.");
    });

    var werkErwBtn = document.createElement("button");
    werkErwBtn.id = "sapWerkErwBtn";
    werkErwBtn.className = "sw-item sw-t";
    werkErwBtn.title = "Werk 2000 automatisch anlegen";
    werkErwBtn.innerHTML =
      '<span class="sw-item-icon">⊕</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Werkserweiterung</span>' +
        '<span class="sw-item-sub">Werk 2000 anlegen</span>' +
      '</span>';
    werkErwBtn.onclick = function() {
      _setActive(werkErwBtn);
      if (window.SAPWerkErweiterung) window.SAPWerkErweiterung.openPanel();
      else alert("Werkserweiterung nicht geladen.");
    };

    var werkValBtn = document.createElement("button");
    werkValBtn.id = "sapWerkValBtn";
    werkValBtn.className = "sw-item sw-t";
    werkValBtn.title = "2000-Felder gegen Regelset prüfen";
    werkValBtn.innerHTML =
      '<span class="sw-item-icon">⌕</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Werkval. prüfen</span>' +
        '<span class="sw-item-sub">2000 validieren</span>' +
      '</span>';
    werkValBtn.onclick = function() {
      _setActive(werkValBtn);
      if (window.SAPWerkValidierung) window.SAPWerkValidierung.openPanel();
      else alert("SAPWerkValidierung nicht geladen.");
    };

    // Scan-Geschwindigkeit
    var speedBlock = document.createElement("div");
    speedBlock.style.cssText = "margin:4px 9px 6px;";
    var speedLabelRow = document.createElement("div");
    speedLabelRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;";
    var speedTitle = document.createElement("span");
    speedTitle.style.cssText = "font-size:10px;color:#3a5a78;font-family:'Inter',sans-serif;";
    speedTitle.textContent = "\u26a1 Scan-Geschwindigkeit";
    var speedVal = document.createElement("span");
    speedVal.id = "sapSpeedVal";
    speedVal.style.cssText = "font-size:10px;font-weight:700;color:#3B8BF5;font-family:'Inter',sans-serif;";
    speedVal.textContent = "Normal";
    speedLabelRow.appendChild(speedTitle);
    speedLabelRow.appendChild(speedVal);
    var speedSlider = document.createElement("input");
    speedSlider.id = "sapSpeedSlider";
    speedSlider.type = "range";
    speedSlider.min = "1"; speedSlider.max = "3"; speedSlider.step = "1"; speedSlider.value = "2";
    speedSlider.style.cssText = "width:100%;height:4px;cursor:pointer;outline:none;border-radius:2px;appearance:none;-webkit-appearance:none;background:linear-gradient(90deg,#3B8BF5,#5aaeff);border:none;";
    var _speedNames  = { "1":"Schnell","2":"Normal","3":"Sicher" };
    var _speedMults  = { "1":0.5,"2":1.0,"3":2.0 };
    var _speedColors = { "1":"#f59e0b","2":"#3B8BF5","3":"#69f0ae" };
    window.SAP_SCAN_SPEED = 1.0;
    speedSlider.addEventListener("input", function() {
      var v = speedSlider.value;
      speedVal.textContent = _speedNames[v];
      speedVal.style.color = _speedColors[v];
      window.SAP_SCAN_SPEED = _speedMults[v];
      try { chrome.storage.local.set({ sapScanSpeed: v }); } catch(e) {}
    });
    try {
      chrome.storage.local.get("sapScanSpeed", function(r) {
        if (r && r.sapScanSpeed) {
          var sv = r.sapScanSpeed;
          speedSlider.value = sv;
          speedVal.textContent = _speedNames[sv] || "Normal";
          speedVal.style.color = _speedColors[sv] || "#3B8BF5";
          window.SAP_SCAN_SPEED = _speedMults[sv] || 1.0;
        }
      });
    } catch(e) {}
    speedBlock.appendChild(speedLabelRow);
    speedBlock.appendChild(speedSlider);

    // Footer + History
    var footer = document.createElement("div");
    footer.className = "sw-footer";
    var footerLeft = document.createElement("span");
    footerLeft.className = "sw-footer-text";
    var footerDot = document.createElement("span");
    footerDot.className = "sw-footer-dot";
    var footerTxt = document.createElement("span");
    footerTxt.textContent = "Scan-Historie";
    footerLeft.appendChild(footerDot);
    footerLeft.appendChild(footerTxt);
    var histBtn = document.createElement("button");
    histBtn.id = "sapHistoryBtn";
    histBtn.style.cssText = "font-family:'JetBrains Mono',monospace;font-size:10px;color:#5aaeff;background:#1a2d50;border:1px solid rgba(59,139,245,0.35);border-radius:4px;padding:3px 9px;cursor:pointer;transition:color 0.15s;font-weight:500;";
    histBtn.textContent = "0 Eintr\u00e4ge";
    histBtn.title = "Letzte Validierungsergebnisse \u00b7 Ctrl+Shift+H";
    histBtn.addEventListener("mouseenter", function(){ this.style.color="#ddeeff"; });
    histBtn.addEventListener("mouseleave", function(){ this.style.color="#6a98bc"; });
    histBtn.addEventListener("click", function() { openHistoryPanel(); });
    footer.appendChild(footerLeft);
    footer.appendChild(histBtn);
    setTimeout(function(){ 
      histBtn.style.setProperty("color","#ffffff","important");
      histBtn.style.setProperty("background","#1e3a6a","important");
    }, 100);

    // Jump Row (Keyboard Ctrl+Shift+P)
    var jumpRow = document.createElement("div");
    jumpRow.setAttribute("data-jump-row", "true");
    Object.assign(jumpRow.style, {
      display: "none", flex: "1", gap: "4px",
      margin: "0 9px 6px", alignItems: "center"
    });
    var jumpInput = document.createElement("input");
    Object.assign(jumpInput.style, {
      flex: "1", padding: "5px 6px", fontSize: "10px",
      border: "1px solid rgba(74,158,221,0.3)", borderRadius: "5px",
      background: "rgba(74,158,221,0.1)", color: "#e0f2fe",
      fontFamily: "'Inter',sans-serif", outline: "none", boxSizing: "border-box"
    });
    jumpInput.type = "number"; jumpInput.min = "1"; jumpInput.max = TOTAL_STEPS;
    jumpInput.placeholder = "Step";
    jumpInput.title = "Gib die Schrittnummer ein (Ctrl+Shift+P zum deaktivieren)";
    var jumpBtn = document.createElement("button");
    jumpBtn.textContent = "\u21b3";
    jumpBtn.title = "Zu Schritt springen";
    Object.assign(jumpBtn.style, {
      padding: "5px 8px", fontSize: "12px", fontWeight: "bold",
      background: "#0f766e", color: "#fff", border: "none",
      borderRadius: "6px", cursor: "pointer"
    });
    jumpBtn.addEventListener("click", function() {
      var stepNum = parseInt(jumpInput.value, 10);
      if (stepNum >= 1 && stepNum <= TOTAL_STEPS) {
        currentStep = stepNum;
        updateProgress(stepNum);
        saveState();
        clearAllFrames();
        instructionBox.style.display = "none";
        clickedFields = {};
        runStep(stepNum);
        jumpInput.value = "";
      } else {
        jumpInput.style.borderColor = "rgba(239,68,68,0.6)";
        setTimeout(function() { jumpInput.style.borderColor = "rgba(74,158,221,0.3)"; }, 1500);
      }
    });
    jumpInput.addEventListener("keypress", function(e) { if (e.key === "Enter") jumpBtn.click(); });
    jumpRow.appendChild(jumpInput);
    jumpRow.appendChild(jumpBtn);

    // DOM zusammenbauen
    body.appendChild(stepLabelEl);
    body.appendChild(backBtn);
    body.appendChild(secAktionen);
    body.appendChild(startBtn);
    body.appendChild(deptBtn);
    body.appendChild(gpCoreBtn);
    body.appendChild(secScan);
    body.appendChild(ctrlBtn);
    body.appendChild(vollBtn);
    body.appendChild(batchBtn);
    body.appendChild(compareBtn);
    body.appendChild(repeatBtn);
    var analyticsBtn = document.createElement("button");
    analyticsBtn.id = "sapAnalyticsBtn";
    analyticsBtn.className = "sw-item sw-t";
    analyticsBtn.title = "Gescannte Materialien & Statistiken";
    analyticsBtn.innerHTML =
      '<span class="sw-item-icon">◎</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Analytics</span>' +
        '<span class="sw-item-sub">Daten & Export</span>' +
      '</span>';
    analyticsBtn.addEventListener("click", function() {
      _setActive(analyticsBtn);
      if (window.SAPAnalytics) window.SAPAnalytics.openPanel();
      else alert("Analytics nicht geladen.");
    });

    var paletteBtn = document.createElement("button");
    paletteBtn.className = "sw-item sw-t";
    paletteBtn.title = "Command Palette öffnen (Ctrl+K)";
    paletteBtn.innerHTML =
      '<span class="sw-item-icon">\u2318</span>' +
      '<span class="sw-item-text">' +
        '<span class="sw-item-title">Command Palette</span>' +
        '<span class="sw-item-sub">Schnellsuche \u00b7 Ctrl+K</span>' +
      '</span>';
    paletteBtn.addEventListener("click", function() {
      _setActive(paletteBtn);
      if (window.SAPPalette) window.SAPPalette.open();
      else alert("Palette nicht geladen.");
    });

    body.appendChild(secTools);
    body.appendChild(ruleBtn);
    body.appendChild(excelCheckBtn);
    body.appendChild(werkErwBtn);
    body.appendChild(werkValBtn);
    body.appendChild(analyticsBtn);
    body.appendChild(paletteBtn);
    overlay.appendChild(staticHeader);
    overlay.appendChild(progressBar);
    overlay.appendChild(body);
    overlay.appendChild(footer);
    overlay.appendChild(jumpRow);

    document.body.appendChild(overlay);

    // ── Anweisungsbox (oben links, draggable, collapsible) ────
    instructionBox = document.createElement("div");
    instructionBox.id = "sapWizardInstrBox";
    Object.assign(instructionBox.style, {
      position: "fixed",
      top: "20px",
      left: "20px",
      background: "#cadae7",
      border: "1px solid #a8bccf",
      padding: "0",
      borderRadius: "4px",
      zIndex: "2147483646",
      maxWidth: "420px",
      fontFamily: "'72', '72 Full', '72 Mono', 'Helvetica Neue', Arial, sans-serif",
      fontSize: "13px",
      lineHeight: "1.5",
      display: "none",
      boxShadow: "0 2px 4px rgba(0, 0, 0, 0.12), 0 4px 8px rgba(0, 0, 0, 0.08)",
      animation: "sapWizardFadeIn 0.3s ease-out",
      color: "#2c3e50"
    });

    // Drag handle
    var instrDragHandle = document.createElement("div");
    instrDragHandle.className = "sapWizardDragHandle";
    instrDragHandle.title = "Ziehen zum Verschieben";
    for (var _ig = 0; _ig < 6; _ig++) {
      var iGrip = document.createElement("div");
      iGrip.className = "sapWizardGripLine";
      if (_ig === 2 || _ig === 3) iGrip.style.height = "16px";
      iGrip.style.background = "rgba(0,0,0,0.15)";
      iGrip.style.boxShadow  = "none";
      instrDragHandle.appendChild(iGrip);
    }
    Object.assign(instrDragHandle.style, {
      height: "5px",
      background: "rgba(0,0,0,0.04)",
      borderBottom: "1px solid rgba(0,0,0,0.06)",
      cursor: "grab",
      userSelect: "none",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: "4px 4px 0 0",
      flexShrink: "0"
    });
    var instrDragDots = document.createElement("div");
    Object.assign(instrDragDots.style, {
      width: "18px",
      height: "3px",
      borderRadius: "2px",
      background: "rgba(0,0,0,0.18)"
    });
    instrDragHandle.appendChild(instrDragDots);
    makeDraggable(instructionBox, instrDragHandle);
    instructionBox.appendChild(instrDragHandle);

    // X-Button
    var instrCloseBtn = document.createElement("button");
    instrCloseBtn.textContent = "✕";
    instrCloseBtn.title = "Schliessen";
    instrCloseBtn.style.cssText = [
      "position:absolute", "top:4px", "right:6px",
      "background:none", "border:none", "color:#999",
      "cursor:pointer", "font-size:13px", "line-height:1",
      "padding:2px 4px", "border-radius:3px", "z-index:1"
    ].join(";");
    instrCloseBtn.addEventListener("mouseenter", function() { instrCloseBtn.style.color = "#333"; });
    instrCloseBtn.addEventListener("mouseleave", function() { instrCloseBtn.style.color = "#999"; });
    instrCloseBtn.addEventListener("click", function() { instructionBox.style.display = "none"; });
    instructionBox.style.position = "fixed";
    instructionBox.appendChild(instrCloseBtn);

    // Content wrapper
    var instrContent = document.createElement("div");
    instrContent.id = "wizardInstrContent";
    Object.assign(instrContent.style, {
      padding: "14px 14px 14px 14px",
      color: "#32363a",
      lineHeight: "1.5"
    });
    instructionBox.appendChild(instrContent);

    document.body.appendChild(instructionBox);

    // History Badge
    try {
      chrome.storage.local.get("sapWizardValidationHistory", function(res) {
        var hist = (res && res.sapWizardValidationHistory) ? res.sapWizardValidationHistory : [];
        histBtn.textContent = hist.length + " Eintr\u00e4ge";
        if (hist.length > 0) _updateHistoryBadge(hist);
      });
    } catch(e) {}

    // ── Keyboard Shortcuts ────────────────────────────────────
    document.addEventListener("keydown", handleKeyboard, true);

    // ── Scroll & Resize Listener ──────────────────────────────
    bindScrollListeners();
    window.addEventListener("resize", repositionAllFrames);

    // ── MutationObserver für neue iframes ─────────────────────
    setupIframeObserver();
  } // end createOverlay

  // ============================================================
  // KEYBOARD SHORTCUTS
  // ============================================================
  function handleKeyboard(e) {
    if (!overlayEnabled || !overlay) return;
    
    // Ctrl+Shift+P = Jump Mode aktivieren/deaktivieren (überall erreichbar)
    if (e.ctrlKey && e.shiftKey && e.key === "P") {
      e.preventDefault();
      jumpEnabled = !jumpEnabled;
      const jumpRow = overlay.querySelector("[data-jump-row]");
      if (jumpRow) {
        jumpRow.style.display = jumpEnabled ? "flex" : "none";
      }
      return;
    }

    // Ctrl+Shift+M = Overlay minimieren/maximieren
    if (e.ctrlKey && e.shiftKey && e.key === "M") {
      e.preventDefault();
      if (window._sapToggleCollapse) window._sapToggleCollapse();
      return;
    }

    // Ctrl+Shift+V = Stammdaten-Validierung
    if (e.ctrlKey && e.shiftKey && e.key === "V") {
      e.preventDefault();
      runValidation();
      return;
    }
    // Ctrl+Shift+H = Scan-Historie
    if (e.ctrlKey && e.shiftKey && e.key === "H") {
      e.preventDefault();
      openHistoryPanel();
      return;
    }
    
    // Nicht abfangen wenn Nutzer in einem Input-Feld tippt
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
  
    switch (e.key) {
      case " ":  // Space = Start/Stop
        e.preventDefault();
        if (activeFrames.length === 0 && activeIntervals.size === 0) {
          runStep(currentStep);
        } else {
          stopWizard();
        }
        break;
      case "Backspace":  // Zurück
        e.preventDefault();
        goBack();
        break;
      case "Escape":  // Ausblenden
        e.preventDefault();
        overlayEnabled = false;
        if (overlay) overlay.style.display = "none";
        if (instructionBox) instructionBox.style.display = "none";
        clearAllFrames();
        saveState();
        break;
    }
  }
  
  // ============================================================
  // NAVIGATION HELPERS
  // ============================================================
  function goBack() {
    clearAllFrames();
    if (instructionBox) instructionBox.style.display = "none";
    let prevStep;
    if (stepHistory.length > 0) {
      prevStep = stepHistory.pop();
    } else {
      // Kein History vorhanden (z.B. nach Resume) – einfach einen Schritt zurück
      const idx = STEP_INDEX_MAP.has(currentStep) ? STEP_INDEX_MAP.get(currentStep) : -1;
      if (idx <= 0) {
        // Auf Schritt 1 oder Start – zurück zu Start
        currentStep = 1;
        stepHistory = [];
        updateProgress(0); // 0 = kein Step aktiv = "► Start"
        saveState();
        return;
      }
      prevStep = STEPS[idx - 1].step;
    }
    currentStep = prevStep;
    updateProgress(prevStep);
    saveState();
    runStep(prevStep);
  }
  
  function stopWizard() {
    clearAllFrames();
    if (instructionBox) instructionBox.style.display = "none";
  }
  
  // ============================================================
  // DRAGGABLE HELPER
  // ============================================================
  function makeDraggable(element, handle) {
    handle.style.cursor = "grab";
    handle.style.userSelect = "none";

    handle.addEventListener("mousedown", function(e) {
      if (e.button !== 0) return;
      e.preventDefault();

      // Beim ersten Drag: CSS-Zentrierung (left:50% + transform) neutralisieren
      if (!element.dataset.dragReady) {
        var r = element.getBoundingClientRect();
        element.style.transform = "none";
        element.style.right  = "auto";
        element.style.bottom = "auto";
        element.style.left   = r.left + "px";
        element.style.top    = r.top  + "px";
        element.dataset.dragReady = "1";
      }

      var prevX = e.clientX;
      var prevY = e.clientY;

      // Listener auf ALLEN Fenstern registrieren (Haupt + jedes SAP-iframe).
      // Schnelle Mausbewegungen die in ein iframe gehen würden Events verlieren –
      // durch Registrierung in jedem iframe-window wird das verhindert.
      function allWins() {
        var wins = [window];
        try {
          document.querySelectorAll("iframe").forEach(function(f) {
            try { if (f.contentWindow) wins.push(f.contentWindow); } catch(ex) {}
          });
        } catch(ex) {}
        return wins;
      }

      function onMove(e2) {
        // iframe-relative Koordinaten ins Hauptfenster umrechnen
        var cx = e2.clientX, cy = e2.clientY;
        if (e2.view && e2.view !== window) {
          try {
            document.querySelectorAll("iframe").forEach(function(f) {
              try {
                if (f.contentWindow === e2.view) {
                  var ir = f.getBoundingClientRect();
                  cx += ir.left; cy += ir.top;
                }
              } catch(ex) {}
            });
          } catch(ex) {}
        }
        var dx = cx - prevX;
        var dy = cy - prevY;
        prevX = cx; prevY = cy;

        var newLeft = element.offsetLeft + dx;
        var newTop  = element.offsetTop  + dy;
        newLeft = Math.max(0, Math.min(newLeft, window.innerWidth  - element.offsetWidth));
        newTop  = Math.max(0, Math.min(newTop,  window.innerHeight - element.offsetHeight));
        element.style.left = newLeft + "px";
        element.style.top  = newTop  + "px";
      }

      function onUp() {
        allWins().forEach(function(w) {
          try {
            w.removeEventListener("mousemove", onMove, true);
            w.removeEventListener("mouseup",   onUp,   true);
            w.removeEventListener("pointerup", onUp,   true);
          } catch(ex) {}
        });
      }

      allWins().forEach(function(w) {
        try {
          w.addEventListener("mousemove", onMove, true);
          w.addEventListener("mouseup",   onUp,   true);
          w.addEventListener("pointerup", onUp,   true);
        } catch(ex) {}
      });
    });
  }
  
  // ============================================================
  // BUTTON-STYLING HELPER
  // ============================================================
  function styleButton(btn, bg) {
    Object.assign(btn.style, {
      padding: "10px 18px",
      background: bg || "#3b82f6",
      color: "#fff",
      border: "1px solid rgba(255, 255, 255, 0.2)",
      cursor: "pointer",
      fontSize: "13px",
      borderRadius: "8px",
      fontFamily: "'Inter', sans-serif",
      fontWeight: "600",
      letterSpacing: "0.3px",
      transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
      boxShadow: "0 4px 15px rgba(0, 0, 0, 0.2), inset 0 1px 2px rgba(255, 255, 255, 0.2)",
      outline: "none",
      position: "relative",
      overflow: "hidden"
    });
    
    btn.addEventListener("mouseenter", function () {
      this.style.transform = "translateY(-3px) scale(1.02)";
      this.style.boxShadow = "0 8px 25px rgba(0, 0, 0, 0.25), inset 0 1px 2px rgba(255, 255, 255, 0.3)";
      this.style.background = lightenColor(bg, 12);
    });
    
    btn.addEventListener("mouseleave", function () {
      this.style.transform = "translateY(0) scale(1)";
      this.style.boxShadow = "0 4px 15px rgba(0, 0, 0, 0.2), inset 0 1px 2px rgba(255, 255, 255, 0.2)";
      this.style.background = bg;
    });
    
    btn.addEventListener("mousedown", function () {
      this.style.transform = "translateY(1px) scale(0.98)";
    });
  }
  
  function lightenColor(hex, percent) {
    const num = parseInt(hex.replace("#", ""), 16);
    const r = Math.min(255, (num >> 16) + percent);
    const g = Math.min(255, ((num >> 8) & 0xff) + percent);
    const b = Math.min(255, (num & 0xff) + percent);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  
  // ============================================================
  // FORTSCHRITT AKTUALISIEREN
  // ============================================================
  function updateProgress(stepNumber) {
    const bar   = document.getElementById("wizardProgressBar");
    const label = document.getElementById("wizardStepLabel");
    const back  = document.getElementById("wizardBackBtn");
    if (!bar) return;
    // O(1) Index-Lookup statt linearem findIndex
    const idx = STEP_INDEX_MAP.has(stepNumber) ? STEP_INDEX_MAP.get(stepNumber) : -1;
    const pct = idx >= 0 ? Math.round(((idx + 1) / TOTAL_STEPS) * 100) : 0;
    bar.style.width = pct + "%";
    if (label) label.textContent = idx >= 0 ? "Schritt " + (idx + 1) + " / " + TOTAL_STEPS : "► Start";
    var inlineLabel = document.getElementById("wizardStepLabelInline");
    if (inlineLabel) inlineLabel.textContent = idx >= 0 ? "Schritt " + (idx + 1) + " / " + TOTAL_STEPS : "Start";
    if (back) back.style.display = (stepHistory.length > 0 || stepNumber >= 1) ? "flex" : "none";
  }
  
  // ============================================================
  // DOM-HELPER: Suche in iframes + Hauptdokument
  // ============================================================
  
  // Cache iframe-Referenzen, invalidiert via MutationObserver
  let iframeCache = null;
  let iframeCacheTime = 0;
  const IFRAME_CACHE_TTL = 2000;
  
  function getIframes() {
    const now = Date.now();
    if (iframeCache && (now - iframeCacheTime) < IFRAME_CACHE_TTL) return iframeCache;
    iframeCache = Array.from(document.querySelectorAll("iframe"));
    iframeCacheTime = now;
    return iframeCache;
  }
  
  function invalidateIframeCache() {
    iframeCache = null;
    iframeCacheTime = 0;
  }
  
  function forEachDoc(callback) {
    const iframes = getIframes();
    for (let iframe of iframes) {
      try {
        const result = callback(iframe.contentDocument, iframe.getBoundingClientRect());
        if (result) return result;
      } catch (e) { /* cross-origin */ }
    }
    return callback(document, { top: 0, left: 0 });
  }
  
  function findById(elementId) {
    return forEachDoc(function (doc, iframeRect) {
      let el = doc.getElementById(elementId);
      if (!el) {
        // Fallback für IDs mit Sonderzeichen wie [, ], #
        try {
          const escaped = elementId.replace(/([[\]#.():,])/g, "\$1");
          el = doc.querySelector("#" + escaped);
        } catch (e) {}
      }
      if (!el) return null;
      return { element: el, iframeOffset: iframeRect };
    });
  }
  
  // sapPath-Cache pro Document — wird per MutationObserver invalidiert (nicht zeitbasiert)
  const sapPathCacheMap = new WeakMap();   // doc → Map<sapPath, element>

  // Wird NUR beim Laden neuer iframes aufgerufen (nicht bei allgemeinen DOM-Mutations)
  function invalidateSapPathCache() {
    _sapPathCacheVersion++;
  }
  let _sapPathCacheVersion = 0;

  function getSapPathMap(doc) {
    const cached = sapPathCacheMap.get(doc);
    if (cached && cached.version === _sapPathCacheVersion) return cached.map;

    const map = new Map();
    const els = doc.querySelectorAll("[data-hint]");
    for (let el of els) {
      try {
        const hint = JSON.parse(el.getAttribute("data-hint"));
        if (hint && hint.WebAssistant && hint.WebAssistant.id && hint.WebAssistant.id.id) {
          map.set(hint.WebAssistant.id.id, el);
        }
      } catch (e) {}
    }
    sapPathCacheMap.set(doc, { version: _sapPathCacheVersion, map: map });
    return map;
  }
  
  function findBySapPath(sapPath) {
    return forEachDoc(function (doc, iframeRect) {
      const map = getSapPathMap(doc);
      const el = map.get(sapPath);
      if (el) return { element: el, iframeOffset: iframeRect };
      return null;
    });
  }
  
  // Robuste Suche: sapPath → lsdata → domId (Fallback-Kette)
  function findRobust(config) {
    if (config.sapPath) {
      const r = findBySapPath(config.sapPath);
      if (r) {
        _debug("✓ sapPath hit:", config.sapPath);
        return r;
      }
      _warn("✗ sapPath miss:", config.sapPath, "→ trying fallbacks");
    }
    if (config.lsdataKey) {
      const r = findByLsdata(config.lsdataKey);
      if (r) {
        _debug("✓ lsdata fallback hit:", config.lsdataKey);
        return r;
      }
    }
    if (config.id) {
      const r = findById(config.id);
      if (r) {
        _warn("✗ sapPath+lsdata miss, fallback id:", config.id);
        return r;
      }
    }
    return null;
  }
  
  // Wrapper: positioniert Frame robust (sapPath → lsdata → id)
  function positionFrameRobust(config, frame, offsetTop, offsetLeft) {
    const r = findRobust(config);
    if (!r) return false;
    return positionFrame(frame, r.element, r.iframeOffset, offsetTop, offsetLeft);
  }
  
  function findByLsdata(lsdataKey) {
    return forEachDoc(function (doc, iframeRect) {
      const candidates = doc.querySelectorAll("input[ct='CBS'], span[ct='CBS']");
      for (let el of candidates) {
        if ((el.getAttribute("lsdata") || "").indexOf(lsdataKey) !== -1) {
          return { element: el.closest("td") || el, iframeOffset: iframeRect };
        }
      }
      return null;
    });
  }
  
  function findByPattern(cssSelector, pattern) {
    const regex = new RegExp(pattern);
    return forEachDoc(function (doc, iframeRect) {
      const candidates = doc.querySelectorAll(cssSelector);
      for (let el of candidates) {
        if (el.id && regex.test(el.id)) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            return { element: el, iframeOffset: iframeRect };
          }
        }
      }
      return null;
    });
  }
  
  // ============================================================
  // FRAME ERSTELLEN & POSITIONIEREN (dedupliziert)
  // ============================================================
  
  function createFrame(color, tooltipText) {
    color = color || "#00ffff";
    const frame = document.createElement("div");
    frame.className = "sapWizardFrame";
    Object.assign(frame.style, {
      position: "fixed",
      display: "none",
      zIndex: "2147483647",
      pointerEvents: "none"
    });
  
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.style.pointerEvents = "none";
    // Leichterer Glow: nur 2 Schatten statt 3
    svg.style.filter = "drop-shadow(0 0 6px " + color + ") drop-shadow(0 0 18px " + color + ")";
    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("fill", "none");
    rect.setAttribute("stroke", color);
    rect.setAttribute("stroke-width", "3");
    rect.setAttribute("rx", "3");
    rect.setAttribute("ry", "3");
    svg.appendChild(rect);
    frame.appendChild(svg);
  
    // Tooltip
    if (tooltipText) {
      const tooltip = document.createElement("div");
      tooltip.className = "sapWizardTooltip";
      tooltip.textContent = tooltipText;
      frame.appendChild(tooltip);
    }
  
    return frame;
  }
  
  function positionFrame(frame, element, iframeOffset, offsetTop, offsetLeft) {
    iframeOffset = iframeOffset || { top: 0, left: 0 };
    offsetTop    = offsetTop    || 0;
    offsetLeft   = offsetLeft   || 0;
    const r = element.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    const top  = r.top  + (iframeOffset.top  || 0) + offsetTop;
    const left = r.left + (iframeOffset.left || 0) + offsetLeft;
    Object.assign(frame.style, {
      left:   left + "px",
      top:    top  + "px",
      width:  r.width  + "px",
      height: r.height + "px"
    });
    const svg     = frame.querySelector("svg");
    const svgRect = svg.querySelector("rect");
    svg.setAttribute("width",   r.width);
    svg.setAttribute("height",  r.height);
    svg.setAttribute("viewBox", "0 0 " + r.width + " " + r.height);
    svgRect.setAttribute("x",      "1.5");
    svgRect.setAttribute("y",      "1.5");
    svgRect.setAttribute("width",  Math.max(0, r.width  - 3));
    svgRect.setAttribute("height", Math.max(0, r.height - 3));
    return true;
  }
  
  function positionFrameById(elementId, frame, offsetTop, offsetLeft) {
    const r = findById(elementId);
    if (!r) return false;
    return positionFrame(frame, r.element, r.iframeOffset, offsetTop, offsetLeft);
  }
  
  function positionFrameByLsdata(lsdataKey, frame) {
    const r = findByLsdata(lsdataKey);
    if (!r) return false;
    return positionFrame(frame, r.element, r.iframeOffset);
  }
  
  function positionFrameByPattern(cssSelector, pattern, frame) {
    const r = findByPattern(cssSelector, pattern);
    if (!r) return false;
    return positionFrame(frame, r.element, r.iframeOffset);
  }
  
  function positionFrameOnTable(inputId, frame, offsetTop) {
    let el = null;
    let iframeOffset = { top: 0, left: 0 };
    const iframes = getIframes();
    for (let f of iframes) {
      try {
        const found = f.contentDocument.getElementById(inputId);
        if (found) { el = found; iframeOffset = f.getBoundingClientRect(); break; }
      } catch (e) { /* cross-origin */ }
    }
    if (!el) el = document.getElementById(inputId);
    if (!el) return false;
  
    // Bewährte Methode: 4 Ebenen hoch = div.lsRLItemCnt mit korrekter SAP-Position
    let target = el;
    for (let i = 0; i < 4; i++) {
      if (target.parentElement) target = target.parentElement;
    }
  
    return positionFrame(frame, target, iframeOffset, offsetTop, 0);
  }
  
  // ============================================================
  // FRAME-VERWALTUNG & SCROLL (ohne Memory-Leak)
  // ============================================================
  
  function clearAllFrames() {
    activeFrames.forEach(function (item) {
      if (item.frame._clickHandler) {
        item.frame.removeEventListener("click", item.frame._clickHandler);
      }
      item.frame.remove();
    });
    activeFrames = [];
    activeIntervals.forEach(clearInterval);
    activeIntervals = new Set();
  }
  
  let _rafPending = false;
  function repositionAllFrames() {
    if (_rafPending) return;
    _rafPending = true;
    requestAnimationFrame(function () {
      _rafPending = false;
      activeFrames.forEach(function (item) {
        if (item.frame.style.display === "none") return;
        switch (item.posType) {
          case "id":      positionFrameById(item.posId, item.frame, item.offsetTop, item.offsetLeft); break;
          case "lsdata":  positionFrameByLsdata(item.lsdataKey, item.frame); break;
          case "pattern": positionFrameByPattern(item.selector, item.pattern, item.frame); break;
          case "input":   positionFrameOnTable(item.posId, item.frame, item.offsetTop); break;
          case "robust":  positionFrameRobust(item.fieldConfig, item.frame, item.offsetTop, item.offsetLeft); break;
        }
      });
    });
  }
  
  // Scroll-Listener nur einmal binden, MutationObserver für neue iframes
  function bindScrollListeners() {
    if (scrollListenersBound) return;
    scrollListenersBound = true;
    document.addEventListener("scroll", repositionAllFrames, true);
    // Bestehende iframes
    getIframes().forEach(function (iframe) {
      try { iframe.contentDocument.addEventListener("scroll", repositionAllFrames, true); } catch (e) {}
    });
  }
  
  function bindIframeScrollListener(iframe) {
    try {
      iframe.contentDocument.addEventListener("scroll", repositionAllFrames, true);
    } catch (e) { /* cross-origin */ }
  }
  
  function setupIframeObserver() {
    if (iframeObserver) return;
    iframeObserver = new MutationObserver(function (mutations) {
      let hasNewIframes = false;
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.tagName === "IFRAME") {
            hasNewIframes = true;
            node.addEventListener("load", function () {
              bindIframeScrollListener(node);
              invalidateIframeCache();
              invalidateSapPathCache();
            });
          }
          // Auch verschachtelte iframes
          if (node.querySelectorAll) {
            node.querySelectorAll("iframe").forEach(function (iframe) {
              hasNewIframes = true;
              iframe.addEventListener("load", function () {
                bindIframeScrollListener(iframe);
                invalidateIframeCache();
                invalidateSapPathCache();
              });
            });
          }
        });
      });
      if (hasNewIframes) invalidateIframeCache();
    });
    iframeObserver.observe(document.body, { childList: true, subtree: true });
  }
  
  // ============================================================
  // ANWEISUNGSBOX (mit Collapse-Funktion und Legende)
  // ============================================================
  
  function showInstruction(html, colors, note) {
    const content = document.getElementById("wizardInstrContent");
    if (!content) return;
    instructionBox.style.display = "block";
    instructionBox.style.background = "#cadae7";
    instructionBox.style.border = "1px solid #a8bccf";
    instructionBox.classList.remove("sapWizardInstrCollapsed");
  
    let legendHtml = "";
    if (colors && colors.length > 0) {
      legendHtml = "<div style='margin-top:8px;padding-top:6px;border-top:1px solid #a8bccf;font-size:11px;color:#2c3e50;'>" +
        "<strong>Legende:</strong> " +
        colors.map(function (c) {
          return "<span style='display:inline-block;width:10px;height:10px;background:" + c.color + ";border-radius:2px;vertical-align:middle;margin:0 3px;box-shadow:0 0 4px " + c.color + ";'></span>" + c.label;
        }).join(" &nbsp;") +
        "</div>";
    }
  
    const noteHtml = note
      ? "<div style='margin-top:6px;color:#1a3a4a;font-size:13px;font-weight:normal;line-height:1.5;background:rgba(255,255,255,0.4);padding:8px;border-radius:3px;border-left:3px solid #1a3a4a;'>ℹ️ " + note + "</div>"
      : "";
  
    const isLong = html.length > 200;
    content.innerHTML =
      (isLong ? "<button class='sapWizardToggleBtn' id='instrToggle'>▼ Einklappen</button>" : "") +
      "<div class='sapWizardInstrBody'>" + html + "</div>" +
      legendHtml +
      noteHtml;
  
    if (isLong) {
      const toggleBtn = document.getElementById("instrToggle");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", function () {
          const isCollapsed = instructionBox.classList.toggle("sapWizardInstrCollapsed");
          toggleBtn.textContent = isCollapsed ? "▶ Aufklappen" : "▼ Einklappen";
        });
      }
    }
  }
  
  function updateRemainingList(prefix, note) {
    const remaining = activeFrames.map(function (item) { return item.name; });
    if (remaining.length === 0) return;
    const content = document.getElementById("wizardInstrContent");
    if (!content) return;
    const noteHtml = note
      ? "<div style='margin-top:6px;color:#1a3a4a;font-size:13px;font-weight:normal;line-height:1.5;background:rgba(255,255,255,0.4);padding:8px;border-radius:3px;border-left:3px solid #1a3a4a;'>ℹ️ " + note + "</div>"
      : "";
    content.innerHTML =

      "<div class='sapWizardInstrBody'>" + prefix +
      "<br>• " + remaining.join("<br>• ") +
      "</div>" +
      "<div style='margin-top:4px;font-size:11px;color:#666;'><em>" + remaining.length + " übrig</em></div>" +
      noteHtml;
  }
  
  function showFieldList(instruction, fields, note) {
    // Farblegende ermitteln
    const colorMap = {};
    fields.forEach(function (f) {
      const c = f.color || "#00ffff";
      if (!colorMap[c]) colorMap[c] = c;
    });
    const hasMultipleColors = Object.keys(colorMap).length > 1;
    const legendColors = hasMultipleColors
      ? Object.keys(colorMap).map(function (c) {
          return { color: c, label: c === "#ff0000" ? "Entfernen" : c === "#00ff00" ? "Setzen" : "Feld" };
        })
      : null;
  
    showInstruction(
      instruction +
      "<br>• " + fields.map(function (f) { return f.name; }).join("<br>• ") +
      "<br><br><em>(" + fields.length + " Felder)</em>",
      legendColors,
      note
    );
  }
  
  // ============================================================
  // FEHLER ANZEIGEN
  // ============================================================
  
  function showError(stepNumber) {
    clearAllFrames();
    instructionBox.style.display = "block";
    instructionBox.style.background = "#f8d7da";
    instructionBox.style.border = "2px solid #f5c6cb";
    const content = document.getElementById("wizardInstrContent");
    if (!content) return;
    content.innerHTML =
      "<strong>⚠ Element nicht gefunden</strong><br>" +
      "Bitte prüfe ob du auf der richtigen Seite bist.<br><br>" +
      "<button id='retryBtn' style='padding:8px 16px;background:#dc3545;color:white;border:none;cursor:pointer;border-radius:4px;font-size:13px;margin-right:8px;transition:background 0.15s;'>Nochmal versuchen</button>" +
      "<button id='skipBtn' style='padding:8px 16px;background:#6c757d;color:white;border:none;cursor:pointer;border-radius:4px;font-size:13px;transition:background 0.15s;'>Überspringen</button>";
  
    document.getElementById("retryBtn").addEventListener("click", function () {
      runStep(stepNumber);
    });
    document.getElementById("skipBtn").addEventListener("click", function () {
      const config = STEP_MAP.get(stepNumber);
      if (config && config.nextStep) {
        goToNextStep(config.nextStep);
      } else {
        showCompletion();
      }
    });
  }
  
  function showCompletion() {
    const content = document.getElementById("wizardInstrContent");
    if (content) content.innerHTML = "<strong>✓ Alle Felder erledigt! Material angelegt.</strong>";
    instructionBox.style.display = "block";
    instructionBox.style.background = "#d4edda";
    instructionBox.style.border = "2px solid #28a745";
    const bar = document.getElementById("wizardProgressBar");
    if (bar) bar.style.width = "100%";
    const label = document.getElementById("wizardStepLabel");
    if (label) label.textContent = "Fertig ✓";
    var inlineLabelF = document.getElementById("wizardStepLabelInline");
    if (inlineLabelF) inlineLabelF.textContent = "Fertig ✓";
    clearSavedState();
  }
  
  // ============================================================
  // NAVIGATION
  // ============================================================
  
  function goToNextStep(nextStep, delay) {
    delay = delay || 500;
    if (nextStep) {
      const content = document.getElementById("wizardInstrContent");
      if (content) content.innerHTML = "<strong>Laden…</strong>";
      currentStep = nextStep;
      saveState();
      setTimeout(function () { runStep(nextStep); }, delay);
    } else {
      showCompletion();
    }
  }
  
  function clickElementById(elementId) {
    const r = findById(elementId);
    if (r) r.element.click();
  }
  
  function passClickThrough(e) {
    let target = document.elementFromPoint(e.clientX, e.clientY);
    if (target && target.tagName === "IFRAME") {
      try {
        const iRect = target.getBoundingClientRect();
        target = target.contentDocument.elementFromPoint(e.clientX - iRect.left, e.clientY - iRect.top);
      } catch (ex) { /* cross-origin */ }
    }
    if (target) { target.click(); target.focus(); }
  }
  
  // ============================================================
  // UNIVERSELLER RETRY-WRAPPER (mit sofortigem Erstversuch)
  // ============================================================
  
  function withRetry(fn, onFail, retryMs) {
    retryMs = retryMs || RETRY_MS;
    // Sofortiger erster Versuch
    if (fn()) return;
    let attempts = 1;
    const interval = setInterval(function () {
      attempts++;
      if (fn()) {
        clearInterval(interval);
        activeIntervals.delete(interval);
      } else if (attempts >= RETRY_MAX) {
        clearInterval(interval);
        activeIntervals.delete(interval);
        if (onFail) onFail();
      }
    }, retryMs);
    activeIntervals.add(interval);
  }
  
  // ============================================================
  // GENERISCHER FRAME-HELPER (deduplizierte Click-Logik)
  // ============================================================
  
  /**
   * Erstellt einen klickbaren Frame, positioniert ihn, registriert
   * den Click-Handler und fügt ihn zu activeFrames hinzu.
   * Gibt true zurück bei Erfolg, false bei Nicht-Gefunden.
   */
  function attachClickableFrame(opts) {
    // opts: { findFn, color, name, role, posInfo, onClick, tooltipText }
    
    // Check if this field was already clicked in this step
    const fieldKey = opts.name || opts.posInfo?.posId || opts.posInfo?.lsdataKey;
    if (fieldKey && clickedFields[fieldKey]) {
      return false; // Skip already clicked fields
    }
    
    const frame = createFrame(opts.color, opts.tooltipText);
    document.body.appendChild(frame);
  
    if (!opts.findFn(frame)) {
      frame.remove();
      return false;
    }
  
    frame.style.display = "block";
    frame.style.pointerEvents = "auto";
    frame.style.cursor = "pointer";
  
    const frameInfo = Object.assign({ frame: frame, name: opts.name }, opts.posInfo || {});
    if (opts.role) frameInfo.role = opts.role;
    activeFrames.push(frameInfo);
  
    frame._clickHandler = function (e) {
      if (opts.onClick) opts.onClick(e, frame, frameInfo);
    };
    frame.addEventListener("click", frame._clickHandler);
    return true;
  }
  
  /**
   * Standard-onClick für einzelne Buttons/Tabs:
   * Frame entfernen, Click durchreichen, zum nächsten Step.
   */
  function makeSimpleClickHandler(config, doPassClick) {
    return function (e, frame) {
      clearAllFrames();
      if (doPassClick) {
        passClickThrough(e);
      } else {
        clickElementById(config.elementId);
      }
      stepHistory.push(config.step);
      goToNextStep(config.nextStep, config.nextStepDelay || (config.type === "button" ? 500 : 1000));
    };
  }
  
  /**
   * Standard-onClick für Felder in einer Liste:
   * Einzelnes Feld entfernen, prüfen ob alle fertig.
   */
  function makeFieldClickHandler(config, doPassClick) {
    return function (e, frame, frameInfo) {
      // Mark field as clicked so it won't reappear
      const fieldKey = frameInfo.name || frameInfo.posId || frameInfo.lsdataKey;
      clickedFields[fieldKey] = true;
      
      frame.style.pointerEvents = "none";
      frame.removeEventListener("click", frame._clickHandler);
      activeFrames = activeFrames.filter(function (i) { return i.frame !== frame; });
      frame.remove();
      if (doPassClick) passClickThrough(e);
      if (activeFrames.length === 0) {
        stepHistory.push(config.step);
        goToNextStep(config.nextStep);
      } else {
        if (config.hideFieldList) {
          showInstruction(config.instruction, null, config.note);
      } else {
          updateRemainingList(config.instruction, config.note);
      }
      }
    };
  }
  
  // ============================================================
  // STEP ENGINE
  // ============================================================
  
  function runStep(stepNumber) {
    currentStep = stepNumber;
    updateProgress(stepNumber);
    saveState();
    
    // Reset clicked fields für neuen Schritt
    clickedFields = {};
  
    const config = STEP_MAP.get(stepNumber);
    if (!config) { _warn("⚠ Step " + stepNumber + " nicht gefunden"); return; }
  
    clearAllFrames();
    
    // Add pulse animation to step label
    const stepLabel = document.getElementById("wizardStepLabel");
    if (stepLabel) {
      stepLabel.style.animation = "none";
      setTimeout(function() {
        stepLabel.style.animation = "stepPulse 0.6s ease-out";
      }, 10);
    }
  
    switch (config.type) {
      case "tile":                 handleTile(config);              break;
      case "input-pair":           handleInputPair(config);         break;
      case "button":               handleButton(config);            break;
      case "button-dynamic":       handleButton(config);            break;  // Zusammengeführt!
      case "tab":                  handleTab(config);               break;
      case "fields":               handleFields(config);            break;
      case "fields-dynamic":       handleFieldsDynamic(config);     break;
      case "fields-retry":         handleFieldsDynamic(config);     break;
      case "select-and-confirm":   handleSelectAndConfirm(config);  break;
      case "mixed-fields":         handleMixedFields(config);       break;
      case "kontrolle-und-weiter": handleKontrolleUndWeiter(config); break;
      case "tab-with-arrow":       handleTabWithArrow(config);       break;
      default: _warn("Unbekannter Typ: " + config.type);
    }
  }
  
  // ============================================================
  // HANDLERS (dedupliziert)
  // ============================================================
  
  // ── Tile ────────────────────────────────────────────────────
  function handleTile(config) {
    function tryFindTile() {
      const tiles = document.querySelectorAll("[id$='-title-inner']");
      for (let el of tiles) {
        if (el.textContent.trim() === config.tileText) {
          const tileEl = el.closest(".sapMGT");
          if (!tileEl) return false;
          // Frame nur zur Markierung — kein eigener Click-Handler
          attachClickableFrame({
            findFn: function (frame) { return positionFrame(frame, tileEl, { top: 0, left: 0 }); },
            name: config.tileText,
            tooltipText: config.tileText,
            posInfo: { posType: "custom" },
            onClick: function (e, frame) {
              frame.style.pointerEvents = "none";
              stepHistory.push(config.step);
              currentStep = config.nextStep;
              saveState();
              passClickThrough(e);
              clearAllFrames();
              goToNextStep(config.nextStep);
            }
          });
          return true;
        }
      }
      return false;
    }
    withRetry(tryFindTile, function () { showError(config.step); });
  }
  
  // ── Input-Pair ───────────────────────────────────────────────
  function handleInputPair(config) {
    showInstruction(config.instruction);
  
    function tryFindFields() {
      let found = 0;
  
      if (!activeFrames.some(function (i) { return i.posId === config.field1.id; })) {
        const ok = attachClickableFrame({
          findFn: function (frame) { return positionFrameById(config.field1.id, frame); },
          name: "Feld 1",
          tooltipText: "Materialart",
          posInfo: { posType: "id", posId: config.field1.id },
          onClick: function (e, frame) {
            frame.style.pointerEvents = "none";
            passClickThrough(e);
          }
        });
        if (ok) found++;
      } else { found++; }
  
      if (!activeFrames.some(function (i) { return i.posId === config.field2.id; })) {
        const ok = attachClickableFrame({
          findFn: function (frame) { return positionFrameById(config.field2.id, frame); },
          name: "Feld 2",
          tooltipText: "Kopieren aus: Material",
          posInfo: { posType: "id", posId: config.field2.id },
          onClick: function (e, frame) {
            frame.style.pointerEvents = "none";
            passClickThrough(e);
          }
        });
        if (ok) found++;
      } else { found++; }
  
      // Trigger-Listener für Weiter
      const triggerResult = findById(config.triggerFieldId);
      if (triggerResult && !registeredListeners[config.triggerFieldId]) {
        const handler = function () {
          clearAllFrames();
          stepHistory.push(config.step);
          goToNextStep(config.nextStep);
        };
        triggerResult.element.addEventListener("click", handler, true);
        registeredListeners[config.triggerFieldId] = handler;
      }
  
      return found >= 2;
    }
    withRetry(tryFindFields, function () { showError(config.step); });
  }
  
  // ── Button (vereint button + button-dynamic) ─────────────────
  function handleButton(config) {
    showInstruction(config.instruction);
    function tryFindButton() {
      if (activeFrames.length > 0) return true;
      return attachClickableFrame({
        findFn: function (frame) {
          if (config.sapPath) {
            const r = findBySapPath(config.sapPath);
            if (r) return positionFrame(frame, r.element, r.iframeOffset, config.offsetTop, config.offsetLeft);
          }
          return positionFrameById(config.elementId, frame, config.offsetTop, config.offsetLeft);
        },
        name: config.instruction,
        tooltipText: config.instruction.replace(/<[^>]*>/g, ""),
        posInfo: config.sapPath
          ? { posType: "robust", posId: config.elementId, fieldConfig: config, offsetTop: config.offsetTop, offsetLeft: config.offsetLeft }
          : { posType: "id", posId: config.elementId, offsetTop: config.offsetTop, offsetLeft: config.offsetLeft },
        onClick: makeSimpleClickHandler(config, false)
      });
    }
    withRetry(tryFindButton, function () { showError(config.step); });
  }
  
  // ── Tab ─────────────────────────────────────────────────────
  function handleTab(config) {
    showInstruction(config.instruction);
    function tryFindTab() {
      if (activeFrames.length > 0) return true;
      return attachClickableFrame({
        findFn: function (frame) { return positionFrameById(config.elementId, frame); },
        name: config.instruction,
        tooltipText: config.instruction.replace(/<[^>]*>/g, ""),
        posInfo: { posType: "id", posId: config.elementId },
        onClick: function () {
          clearAllFrames();
          clickElementById(config.elementId);
          if (config.doubleClick) {
            setTimeout(function () { clickElementById(config.elementId); }, 300);
          }
          stepHistory.push(config.step);
          goToNextStep(config.nextStep, 1000);
        }
      });
    }
    withRetry(tryFindTab, function () { showError(config.step); });
  }
  
  // ── Tab-with-Arrow ───────────────────────────────────────────
  function handleTabWithArrow(config) {
    showInstruction(config.instruction);
    let attempts = 0;
    let arrowClicked = false;
  
    function tryFindTab() {
      if (activeFrames.some(function (i) { return i.role === "tab"; })) return true;
  
      // arrowFirst: Tab-Suche überspringen bis Pfeil geklickt wurde
      const skipTabSearch = config.arrowFirst && !arrowClicked;
      const tabResult = skipTabSearch ? null : findById(config.elementId);
  
      if (tabResult) {
        activeFrames.filter(function (i) { return i.role === "arrow"; }).forEach(function (i) { i.frame.remove(); });
        activeFrames = activeFrames.filter(function (i) { return i.role !== "arrow"; });
  
        return attachClickableFrame({
          findFn: function (frame) { return positionFrameById(config.elementId, frame); },
          name: config.instruction,
          role: "tab",
          tooltipText: config.instruction.replace(/<[^>]*>/g, ""),
          posInfo: { posType: "id", posId: config.elementId },
          onClick: function () {
            clearAllFrames();
            clickElementById(config.elementId);
            stepHistory.push(config.step);
            goToNextStep(config.nextStep, 1000);
          }
        });
      }
  
      attempts++;
  
      // Nach 2 Versuchen (oder sofort bei arrowFirst) → Pfeil anzeigen
      if ((attempts >= 2 || config.arrowFirst) && !arrowClicked) {
        if (!activeFrames.some(function (i) { return i.role === "arrow"; })) {
          attachClickableFrame({
            findFn: function (frame) { return positionFrameById(config.arrowId, frame); },
            name: "Pfeil",
            role: "arrow",
            tooltipText: "Pfeil klicken um weitere Reiter zu sehen",
            posInfo: { posType: "id", posId: config.arrowId },
            onClick: function (e, frame) {
              frame.style.pointerEvents = "none";
              frame.removeEventListener("click", frame._clickHandler);
              activeFrames = activeFrames.filter(function (i) { return i.role !== "arrow"; });
              frame.remove();
              const r = findById(config.arrowId);
              if (r) { r.element.click(); r.element.focus(); }
              arrowClicked = true;
              attempts = 0;
          }
          });
        }
      }
      return false;
    }
  
    withRetry(tryFindTab, function () { showError(config.step); });
  }
  
  // ── Fields (statische IDs + sapPath robust) ────────────────
  function handleFields(config) {
    if (config.hideFieldList) {
      showInstruction(config.instruction, null, config.note);
    } else {
      showFieldList(config.instruction, config.fields, config.note);
    }
  
    function tryFindFields() {
      let found = 0;
      config.fields.forEach(function (feld) {
        const fieldKey = feld.sapPath || feld.id;
        if (activeFrames.some(function (i) { return i.posId === fieldKey; })) { found++; return; }
        const hasSapPath = !!(feld.sapPath || feld.lsdataKey);
        const ok = attachClickableFrame({
          findFn: function (frame) {
            if (hasSapPath) {
              return positionFrameRobust(feld, frame);
            }
            return positionFrameById(feld.id, frame);
          },
          color: feld.color,
          name: feld.name,
          tooltipText: feld.name,
          posInfo: hasSapPath
            ? { posType: "robust", posId: fieldKey, fieldConfig: feld }
            : { posType: "id", posId: fieldKey },
          onClick: makeFieldClickHandler(config, config.passClick)
        });
        if (ok) found++;
      });
      return found >= config.fields.length;
    }
  
    withRetry(tryFindFields, function () {
      if (activeFrames.length === 0) showError(config.step);
    });
  }
  
  // ── Fields-Dynamic (lsdata-Suche, mit sapPath-Support) ──────
  function handleFieldsDynamic(config) {
    showFieldList(config.instruction, config.fields, config.note);
  
    function tryFindFields() {
      let found = 0;
      config.fields.forEach(function (feld) {
        const trackKey = feld.sapPath || feld.lsdataKey;
        if (activeFrames.some(function (i) { return (i.lsdataKey === trackKey) || (i.posId === trackKey); })) { found++; return; }
  
        const hasSapPath = !!feld.sapPath;
        const ok = attachClickableFrame({
          findFn: function (frame) {
            if (hasSapPath) return positionFrameRobust(feld, frame);
            return positionFrameByLsdata(feld.lsdataKey, frame);
          },
          color: feld.color,
          name: feld.name,
          tooltipText: feld.name,
          posInfo: hasSapPath
            ? { posType: "robust", posId: trackKey, fieldConfig: feld }
            : { posType: "lsdata", lsdataKey: feld.lsdataKey },
          onClick: makeFieldClickHandler(config, config.passClick)
        });
        if (ok) found++;
      });
      return found >= config.fields.length;
    }
  
    withRetry(tryFindFields, function () {
      if (activeFrames.length === 0) showError(config.step);
    });
  }
  
  // ── Select-and-Confirm ───────────────────────────────────────
  function handleSelectAndConfirm(config) {
    showInstruction(config.instruction);
  
    function tryFindBoth() {
      let found = 0;
  
      // Select-Feld
      if (!activeFrames.some(function (i) { return i.role === "select"; })) {
        const ok = attachClickableFrame({
          findFn: function (frame) { return positionFrameById(config.selectField.id, frame); },
          name: config.selectField.name,
          role: "select",
          tooltipText: config.selectField.name,
          posInfo: { posType: "id", posId: config.selectField.id },
          onClick: function (e, frame) {
            frame.style.pointerEvents = "none";
            frame.removeEventListener("click", frame._clickHandler);
            activeFrames = activeFrames.filter(function (i) { return i.role !== "select"; });
            frame.remove();
            const r = findById(config.selectField.id);
            if (r) { r.element.click(); r.element.focus(); }
          }
        });
        if (ok) found++;
      } else { found++; }
  
      // Confirm-Feld
      if (!activeFrames.some(function (i) { return i.role === "confirm"; })) {
        const ok = attachClickableFrame({
          findFn: function (frame) { return positionFrameById(config.confirmField.id, frame); },
          name: config.confirmField.name,
          role: "confirm",
          tooltipText: config.confirmField.name,
          posInfo: { posType: "id", posId: config.confirmField.id },
          onClick: function (e) {
            clearAllFrames();
            const r = findById(config.confirmField.id);
            if (r) { r.element.click(); r.element.focus(); }
            stepHistory.push(config.step);
            goToNextStep(config.nextStep, 1000);
          }
        });
        if (ok) found++;
      } else { found++; }
  
      return found >= 2;
    }
  
    withRetry(tryFindBoth, function () {
      if (activeFrames.length === 0) showError(config.step);
    }, config.retryMs || RETRY_MS);
  }
  
  // ── Mixed-Fields (Primary-Pattern + dynamische lsdata) ──────
  function handleMixedFields(config) {
    showInstruction(config.instruction, null, config.note);
    const totalExpected = 1 + config.dynamicFields.length;
  
    function tryFindAll() {
      let found = 0;
  
      // Primary
      if (!activeFrames.some(function (i) { return i.role === "primary"; })) {
        const pf = config.primaryField;
        const ok = attachClickableFrame({
          findFn: function (frame) {
            if (pf.search === "pattern") return positionFrameByPattern(pf.selector, pf.pattern, frame);
            if (pf.search === "lsdata")  return positionFrameByLsdata(pf.lsdataKey, frame);
            return false;
          },
          color: pf.color,
          name: pf.name,
          role: "primary",
          tooltipText: pf.name,
          posInfo: pf.search === "lsdata"
            ? { posType: "lsdata", lsdataKey: pf.lsdataKey }
            : { posType: "pattern", selector: pf.selector, pattern: pf.pattern },
          onClick: function (e, frame) {
            frame.style.pointerEvents = "none";
            frame.removeEventListener("click", frame._clickHandler);
            activeFrames = activeFrames.filter(function (i) { return i.frame !== frame; });
            frame.remove();
            passClickThrough(e);
            if (activeFrames.length === 0) { stepHistory.push(config.step); goToNextStep(config.nextStep); }
          }
        });
        if (ok) found++;
      } else { found++; }
  
      // Dynamic fields
      config.dynamicFields.forEach(function (feld) {
        if (activeFrames.some(function (i) { return i.lsdataKey === feld.lsdataKey; })) { found++; return; }
        const ok = attachClickableFrame({
          findFn: function (frame) { return positionFrameByLsdata(feld.lsdataKey, frame); },
          color: feld.color,
          name: feld.name,
          tooltipText: feld.name,
          posInfo: { posType: "lsdata", lsdataKey: feld.lsdataKey },
          onClick: function (e, frame) {
            frame.style.pointerEvents = "none";
            frame.removeEventListener("click", frame._clickHandler);
            activeFrames = activeFrames.filter(function (i) { return i.frame !== frame; });
            frame.remove();
            passClickThrough(e);
            if (activeFrames.length === 0) { stepHistory.push(config.step); goToNextStep(config.nextStep); }
          }
        });
        if (ok) found++;
      });
  
      return found >= totalExpected;
    }
  
    withRetry(tryFindAll, function () {
      if (activeFrames.length === 0) showError(config.step);
    });
  }
  
  // ── Kontrolle-und-Weiter ─────────────────────────────────────
  function handleKontrolleUndWeiter(config) {
    showInstruction(config.instruction);
    let weiterShown = false;
  
    function tryFindKontrolle() {
      if (activeFrames.some(function (i) { return i.role === "kontrolle"; })) return true;
  
      const kf = config.kontrolleField;
      const ok = attachClickableFrame({
        findFn: function (frame) {
          if (kf.search === "pattern") return positionFrameByPattern(kf.selector, kf.pattern, frame);
          return false;
        },
        color: kf.color,
        name: kf.name,
        role: "kontrolle",
        tooltipText: kf.name,
        posInfo: { posType: "pattern", selector: kf.selector, pattern: kf.pattern },
        onClick: function (e, frame) {
          frame.style.pointerEvents = "none";
          frame.removeEventListener("click", frame._clickHandler);
          activeFrames = activeFrames.filter(function (i) { return i.frame !== frame; });
          frame.remove();
          passClickThrough(e);
          if (activeFrames.length === 0) { stepHistory.push(config.step); goToNextStep(config.nextStep, 1000); }
        }
      });
  
      if (!ok) return false;
  
      // Weiter-Button nach delay einblenden
      if (!weiterShown) {
        weiterShown = true;
        setTimeout(function () {
          attachClickableFrame({
            findFn: function (frame) { return positionFrameById(config.weiterButton.elementId, frame); },
            name: config.weiterButton.name,
            role: "weiter",
            tooltipText: config.weiterButton.name,
            posInfo: { posType: "id", posId: config.weiterButton.elementId },
            onClick: function () {
              clearAllFrames();
              clickElementById(config.weiterButton.elementId);
              stepHistory.push(config.step);
              goToNextStep(config.nextStep, 1000);
            }
          });
        }, config.weiterButton.delay);
      }
      return true;
    }
  
    withRetry(tryFindKontrolle, function () {
      if (activeFrames.length === 0) showError(config.step);
    }, 200);
  }
  
  function fullReset() {
    clearAllFrames();
    clearScanFrames();
    if (instructionBox) instructionBox.style.display = "none";
    // Registered listeners bereinigen
    Object.keys(registeredListeners).forEach(function (key) {
      const r = findById(key);
      if (r && registeredListeners[key]) {
        r.element.removeEventListener("click", registeredListeners[key], true);
      }
    });
    registeredListeners = {};
    stepHistory = [];
    currentStep = 1;
    clearSavedState();
  }
  
  // ============================================================
  // MESSAGE LISTENER (Toggle via Extension-Icon)
  // ============================================================
  // Nur im Top-Frame ausführen (verhindert Duplikate in SAP iframes)
  if (window.self !== window.top) {
    _log("SAP Wizard: iframe erkannt – Script wird nicht initialisiert.");
  } else {

  // ── GP-Wizard Auto-Trigger (Top-Frame) ───────────────────
  (function() {
    try {
      if (localStorage.getItem("sapGPWizardActive") !== "1") return;
      if (!window.location.href.includes("BusinessPartner-maintain")) return;
    } catch(e) { return; }
    setTimeout(function() {
      if (window.SAPGPWizard && typeof window.SAPGPWizard.runFill === "function") {
        window.SAPGPWizard.runFill();
      }
    }, 2500);
  })();
  
  chrome.runtime.onMessage.addListener(function (msg) {
    if (!msg || !msg.toggle) return;
  
    if (!overlay) {
      createOverlay();
      overlayEnabled = true;
      currentStep = 1;
      stepHistory = [];
      updateProgress(null);
      if (typeof window.__sapFunInit === "function") window.__sapFunInit(makeDraggable);
      return;
    }
  
    overlayEnabled = !overlayEnabled;
    overlay.style.display = overlayEnabled ? "flex" : "none";
    if (!overlayEnabled) {
      if (instructionBox) instructionBox.style.display = "none";
      clearAllFrames();
      clearScanFrames();
    } else {
      // Overlay wieder einblenden: Fortschritt aktualisieren
      updateProgress(currentStep);
    }
    saveState();
  });
  
  // AUTO-RESUME: Nach Seitennavigation (z.B. nach Kachel-Klick) State wiederherstellen
  loadState(function (state) {
    if (state && state.overlayEnabled && state.currentStep && state.currentStep > 1) {
      if (!overlay) createOverlay();
      overlayEnabled = true;
      overlay.style.display = "flex";
      currentStep = state.currentStep;
      stepHistory = state.stepHistory || [];
      updateProgress(currentStep);
      setTimeout(function () { runStep(currentStep); }, 1500);
    }
  });

  // AUTO-RESTORE Mehrfach-Scan Panel: Falls Scan lief und Seite neu geladen wurde
  (function() {
    try {
      var ps = localStorage.getItem("sapBatchPanelState");
      var isRunning = localStorage.getItem("sapBatchQueue") !== null ||
                      localStorage.getItem("sapBatchCurrentMatnr") !== null;
      var isDone    = localStorage.getItem("sapBatchDone") !== null;
      var isAborted = localStorage.getItem("sapBatchAborted") === "1";
      if (ps && isRunning && !isDone && !isAborted) {
        // Overlay sicherstellen
        if (!overlay) { createOverlay(); overlayEnabled = true; }
        // Panel mit leichter Verzögerung öffnen (DOM muss bereit sein)
        setTimeout(function() {
          if (!document.getElementById("sapBatchPanel")) {
            openBatchScanPanel();
          }
        }, 600);
      }
    } catch(e) {}
  })();

  // ============================================================
  // SCAN ENGINE (from sap-wizard-scan.js)
  // ============================================================
  let scanFrames = [];

  function clearScanFrames() {
    scanFrames.forEach(function (f) { f.remove(); });
    scanFrames = [];
  }

  // ============================================================
  // MM03 SCHNELLSCAN – Material öffnen und automatisch prüfen
  // ============================================================

  // ============================================================
  // MM03 SCHNELLSCAN – Material öffnen und automatisch prüfen
  // ============================================================

  const SAP_BASE_URL = "https://sap.example.com";
  const MM03_PATH    = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#Material-display?sap-ui-tech-hint=GUI";

  // ── ScanLog Popup ────────────────────────────────────────────
  var scanLogPopup   = null;
  var scanLogList    = null;
  var scanLogMaterial = "";

  var SCANLOG_CSS = `
    @keyframes sapSlideIn {
      from { opacity:0; transform: translateY(-12px) scale(0.97); }
      to   { opacity:1; transform: translateY(0)     scale(1);    }
    }
    @keyframes sapPulse {
      0%,100% { opacity:1; }
      50%      { opacity:0.35; }
    }
    @keyframes sapCheckPop {
      0%   { transform: scale(0.4); opacity:0; }
      70%  { transform: scale(1.3); opacity:1; }
      100% { transform: scale(1);   opacity:1; }
    }
    #sapScanLogPopup {
      position: fixed;
      top: 28px;
      left: 50%;
      transform: translateX(-50%);
      width: 380px;
      background: linear-gradient(160deg,#0a1628 0%,#0b1e38 55%,#070f1e 100%);
      border: 1.5px solid rgba(0,255,200,0.35);
      border-radius: 12px;
      box-shadow: 0 0 0 1px rgba(0,255,200,0.08),
                  0 0 20px rgba(0,255,200,0.18),
                  0 0 60px rgba(0,255,200,0.08),
                  0 8px 40px rgba(0,0,0,0.75);
      z-index: 2147483647;
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 13px;
      color: #e0e0e0;
      animation: sapSlideIn 0.3s cubic-bezier(.21,1.02,.73,1) forwards;
      overflow: visible;
    }
    #sapScanLogBody {
      padding: 12px 16px 14px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      max-height: 320px;
      overflow-y: auto;
      border-radius: 0 0 12px 12px;
    }
    #sapScanLogHeader {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 16px 10px;
      background: linear-gradient(135deg, #0a1628 0%, #0b1e38 100%);
      border-bottom: 1px solid rgba(0,255,200,0.12);
    }
    #sapScanLogTitle {
      flex: 1;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #4fc3f7;
    }
    #sapScanLogMatnr {
      font-size: 11px;
      color: #888;
      font-family: monospace;
      background: #1a1a2e;
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid #2a2a4a;
    }
    #sapScanLogBody {
      padding: 12px 16px 14px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .sapScanLogRow {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      opacity: 0.3;
      transition: opacity 0.3s;
    }
    .sapScanLogRow.active  { opacity: 1; }
    .sapScanLogRow.done    { opacity: 1; }
    .sapScanLogRow.error   { opacity: 1; }
    .sapScanLogIcon {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
    }
    .sapScanLogIcon.pending { color: #444; font-size: 10px; }
    .sapScanLogIcon.active  {
      color: #4fc3f7;
      animation: sapPulse 1s ease-in-out infinite;
    }
    .sapScanLogIcon.done  {
      color: #69f0ae;
      animation: sapCheckPop 0.35s cubic-bezier(.21,1.02,.73,1) forwards;
    }
    .sapScanLogIcon.error { color: #ef4444; }
    .sapScanLogText { flex: 1; color: #ccc; }
    .sapScanLogText.active { color: #e0e0e0; font-weight: 600; }
    .sapScanLogText.done   { color: #888; }
    .sapScanLogText.error  { color: #ef4444; }
    #sapScanLogBar {
      height: 2px;
      background: #1a1a2e;
      position: relative;
      overflow: hidden;
    }
    #sapScanLogBarFill {
      height: 100%;
      background: linear-gradient(90deg, #1e3a5f, #4fc3f7, #1e3a5f);
      background-size: 200% 100%;
      width: 0%;
      transition: width 0.5s ease;
      animation: sapBarShimmer 1.5s linear infinite;
    }
    @keyframes sapBarShimmer {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `;

  function ensureScanLogStyles() {
    if (document.getElementById("sapScanLogStyles")) return;
    var s = document.createElement("style");
    s.id = "sapScanLogStyles";
    s.textContent = SCANLOG_CSS;
    document.head.appendChild(s);
  }

  var SCAN_STEPS_AUTO = [
    { id: "entry",      label: "Einstiegsseite erkannt"    },
    { id: "matnr",      label: "Materialnummer eingetragen" },
    { id: "sichten",    label: "Sichtenauswahl geöffnet"    },
    { id: "alle",       label: "Alle Sichten markiert"      },
    { id: "grunddaten", label: "Grunddaten 1 geladen"       }
  ];
  var SCAN_STEPS_MANUAL = [
    { id: "grunddaten", label: "Navigiere zu Grunddaten 1"  }
  ];
  var SCAN_STEPS = SCAN_STEPS_AUTO; // default

  function createScanLogPopup(matnr, steps) {
    ensureScanLogStyles();
    if (scanLogPopup) scanLogPopup.remove();
    SCAN_STEPS = steps || SCAN_STEPS_AUTO;
    scanLogMaterial = matnr || "";
    scanLogPopup = document.createElement("div");
    scanLogPopup.id = "sapScanLogPopup";

    // Header
    var hdr = document.createElement("div");
    hdr.id = "sapScanLogHeader";
    var title = document.createElement("div");
    title.id = "sapScanLogTitle";
    title.innerHTML = "⚡ SAP AutoScan";
    var matnrBadge = document.createElement("div");
    matnrBadge.id = "sapScanLogMatnr";
    matnrBadge.textContent = matnr;
    hdr.appendChild(title);
    hdr.appendChild(matnrBadge);

    // Progress bar
    var bar = document.createElement("div");
    bar.id = "sapScanLogBar";
    var barFill = document.createElement("div");
    barFill.id = "sapScanLogBarFill";
    bar.appendChild(barFill);

    // Steps
    var body = document.createElement("div");
    body.id = "sapScanLogBody";
    scanLogList = {};
    window._sapLogLabels = {}; // Label-Dedup zurücksetzen
    SCAN_STEPS.forEach(function(step) {
      var row = document.createElement("div");
      row.className = "sapScanLogRow";
      row.id = "sapScanRow_" + step.id;
      var icon = document.createElement("div");
      icon.className = "sapScanLogIcon pending";
      icon.textContent = "○";
      var text = document.createElement("div");
      text.className = "sapScanLogText";
      text.textContent = step.label;
      row.appendChild(icon); row.appendChild(text);
      body.appendChild(row);
      scanLogList[step.id] = { row: row, icon: icon, text: text };
    });

    scanLogPopup.appendChild(hdr);
    scanLogPopup.appendChild(bar);
    scanLogPopup.appendChild(body);
    document.body.appendChild(scanLogPopup);

    // ── Draggable per Header ──────────────────────────────────
    makeDraggable(scanLogPopup, hdr);
    hdr.style.cursor = "grab";

    // ── Resize-Handle (unten rechts) ──────────────────────────
    var resizeHandle = document.createElement("div");
    resizeHandle.style.cssText = [
      "position:absolute", "bottom:0", "right:0",
      "width:18px", "height:18px", "cursor:se-resize",
      "display:flex", "align-items:flex-end", "justify-content:flex-end",
      "padding:3px", "opacity:0.4", "z-index:10"
    ].join(";");
    resizeHandle.innerHTML = "<svg width='10' height='10' viewBox='0 0 10 10' fill='none'>" +
      "<path d='M9 1L1 9M9 5L5 9M9 9L9 9' stroke='#4fc3f7' stroke-width='1.5' stroke-linecap='round'/>" +
      "</svg>";
    resizeHandle.addEventListener("mouseenter", function() { resizeHandle.style.opacity = "1"; });
    resizeHandle.addEventListener("mouseleave", function() { resizeHandle.style.opacity = "0.4"; });
    resizeHandle.addEventListener("mousedown", function(e) {
      e.preventDefault();
      e.stopPropagation();
      var startX = e.clientX, startY = e.clientY;
      var rect = scanLogPopup.getBoundingClientRect();
      var startW = rect.width, startH = rect.height;
      function onMove(e2) {
        var newW = Math.max(280, startW + e2.clientX - startX);
        var newH = Math.max(150, startH + e2.clientY - startY);
        scanLogPopup.style.width   = newW + "px";
        scanLogPopup.style.maxHeight = newH + "px";
        body.style.maxHeight = (newH - 80) + "px";
      }
      function onUp() {
        window.removeEventListener("mousemove", onMove, true);
        window.removeEventListener("mouseup",   onUp,   true);
        window.removeEventListener("pointerup", onUp,   true);
      }
      window.addEventListener("mousemove", onMove, true);
      window.addEventListener("mouseup",   onUp,   true);
      window.addEventListener("pointerup", onUp,   true);
    });
    scanLogPopup.style.position = "fixed";
    scanLogPopup.style.overflow = "visible";
    scanLogPopup.appendChild(resizeHandle);
  }

  function scanLogStep(stepId, state) {
    if (!scanLogList || !scanLogList[stepId]) return;
    var el = scanLogList[stepId];
    el.row.className  = "sapScanLogRow " + state;
    el.icon.className = "sapScanLogIcon " + state;
    if (el.text) el.text.className = "sapScanLogText " + state;
    if (state === "active") { el.icon.textContent = "◈"; el.icon.style.color = "#4fc3f7"; }
    if (state === "done")   { el.icon.textContent = "✓"; el.icon.style.color = "#69f0ae"; }
    if (state === "error")  { el.icon.textContent = "✗"; el.icon.style.color = "#ef4444"; }
    _updateProgressBar();
  }

  function _updateProgressBar() {
    if (!scanLogList) return;
    var entries = Object.values(scanLogList);
    var doneCount = entries.filter(function(e) { return e.row.classList.contains("done"); }).length;
    var total = entries.length;
    var fill = document.getElementById("sapScanLogBarFill");
    if (fill && total > 0) fill.style.width = Math.round((doneCount / total) * 100) + "%";
  }

  // Wenn alle Felder eines Tabs done sind → Tab selbst auf done setzen
  function _autoCompleteTabStep(changedStepId) {
    if (!changedStepId.startsWith("field_")) return;
    var keys = Object.keys(scanLogList);
    var lastTabId = null;
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].startsWith("tab_")) lastTabId = keys[i];
      if (keys[i] === changedStepId) break;
    }
    if (!lastTabId) return;
    var inTab = false, allDone = true, hasFields = false;
    for (var j = 0; j < keys.length; j++) {
      if (keys[j] === lastTabId) { inTab = true; continue; }
      if (inTab) {
        if (keys[j].startsWith("tab_")) break;
        if (keys[j].startsWith("field_")) {
          hasFields = true;
          if (!scanLogList[keys[j]].row.classList.contains("done")) { allDone = false; break; }
        }
      }
    }
    if (hasFields && allDone && scanLogList[lastTabId]) {
      var tel = scanLogList[lastTabId];
      tel.row.className = "sapScanLogRow done";
      tel.icon.className = "sapScanLogIcon done";
      tel.icon.textContent = "✓"; tel.icon.style.color = "#69f0ae";
      if (tel.text) tel.text.style.color = "#4a7a5a";
      _updateProgressBar();
    }
  }

  function addScanLogStep(stepId, label, state, value, isEmpty) {
    if (!scanLogList) return;
    if (stepId.startsWith("field_") && value !== undefined) {
      if (!window._sapFieldNames) window._sapFieldNames = {};
      window._sapFieldNames[stepId.replace("field_", "")] = label;
    }

    // ── Bereits bekannter Step: nur State + Wert updaten ─────
    if (scanLogList[stepId]) {
      var el = scanLogList[stepId];
      var s = state || "active";
      el.row.className  = "sapScanLogRow " + s;
      el.icon.className = "sapScanLogIcon " + s;
      if (s === "pending") { el.icon.textContent = "○"; el.icon.style.color = "#444"; }
      else if (s === "active") { el.icon.textContent = "◈"; el.icon.style.color = "#4fc3f7"; }
      else if (s === "done")   { el.icon.textContent = "✓"; el.icon.style.color = "#69f0ae"; }
      else if (s === "error")  { el.icon.textContent = "✗"; el.icon.style.color = "#ef4444"; }
      if (s === "done" && value !== undefined && el.valSpan) {
        el.valSpan.textContent = value;
        el.valSpan.style.color = isEmpty ? "#ef5350" : "#69f0ae";
        el.valSpan.style.opacity = isEmpty ? "0.8" : "1";
      }
      if (el.text) {
        el.text.style.color     = s === "pending" ? "#444" : s === "active" ? "#e0e0e0"
          : s === "done" ? "#888" : "#ef4444";
        el.text.style.fontWeight = s === "active" ? "600" : "";
      }
      _updateProgressBar();
      _autoCompleteTabStep(stepId);
      var sb = document.getElementById("sapScanLogBody");
      if (sb) sb.scrollTop = sb.scrollHeight;
      return;
    }

    // ── Neuer Step: DOM-Zeile anlegen ────────────────────────
    var body = document.getElementById("sapScanLogBody");
    if (!body) return;
    var s = state || "active";
    var isTab = label.startsWith("📂");

    // Felder mit identischem Namen nur 1x anzeigen (verschiedene SAP-IDs, gleicher Feldname)
    if (!isTab && stepId.startsWith("field_")) {
      if (!window._sapLogLabels) window._sapLogLabels = {};
      if (window._sapLogLabels[label]) {
        // Label bereits vorhanden – Step registrieren damit Updates funktionieren,
        // aber keine neue Zeile anlegen
        scanLogList[stepId] = scanLogList[window._sapLogLabels[label]];
        return;
      }
      window._sapLogLabels[label] = stepId;
    }

    var row = document.createElement("div");
    row.className = "sapScanLogRow " + s;
    row.id = "sapScanRow_" + stepId;
    row.style.cssText = "display:flex;align-items:baseline;gap:8px;font-size:12px;padding:1px 0";

    var icon = document.createElement("div");
    icon.className = "sapScanLogIcon " + s;
    icon.style.cssText = "width:14px;flex-shrink:0;font-size:11px;text-align:center";
    if (s === "pending") { icon.textContent = "○"; icon.style.color = "#444"; }
    else if (s === "active") { icon.textContent = "◈"; icon.style.color = "#4fc3f7"; }
    else if (s === "done")   { icon.textContent = "✓"; icon.style.color = "#69f0ae"; }
    else if (s === "error")  { icon.textContent = "✗"; icon.style.color = "#ef4444"; }

    var textEl = null, valSpanEl = null;

    if (isTab) {
      var tabText = document.createElement("div");
      tabText.style.cssText = "font-weight:600;font-size:11px;letter-spacing:0.03em;" + (
        s === "pending" ? "color:#444" : s === "done" ? "color:#4a7a5a" : "color:#7cb9d8");
      tabText.textContent = label;
      row.appendChild(icon); row.appendChild(tabText);
      textEl = tabText;
    } else {
      // Feld-Zeile: eingerückt unter Tab
      row.style.paddingLeft = "20px";
      var nameSpan = document.createElement("span");
      nameSpan.style.cssText = "font-size:11px;flex-shrink:0;min-width:130px;" +
        (s === "pending" ? "color:#444" : "color:#666");
      nameSpan.textContent = label;
      var valSpan = document.createElement("span");
      valSpan.style.cssText = "font-size:11px;font-weight:700;font-family:monospace;" + (
        s === "pending" ? "color:#333" :
        s === "done" ? (isEmpty ? "color:#ef5350;opacity:0.8" : "color:#69f0ae") : "color:#555");
      valSpan.textContent = s === "pending" ? "…" : (value !== undefined ? value : "");
      row.appendChild(icon); row.appendChild(nameSpan); row.appendChild(valSpan);
      valSpanEl = valSpan;
    }

    body.appendChild(row);
    scanLogList[stepId] = { row: row, icon: icon, text: textEl, valSpan: valSpanEl };
    _updateProgressBar();
    var popup = document.getElementById("sapScanLogPopup");
    if (popup) { popup.style.maxHeight = "80vh"; body.scrollTop = body.scrollHeight; }
  }

  // Von validation.js aufrufbar machen
  window.addScanLogStep = addScanLogStep;
  window.scanLogStep    = scanLogStep;

  function closeScanLogPopup(delay) {
    setTimeout(function() {
      if (scanLogPopup) {
        scanLogPopup.style.transition = "opacity 0.5s, transform 0.5s";
        scanLogPopup.style.opacity    = "0";
        scanLogPopup.style.transform  = "translateX(-50%) translateY(-10px)";
        setTimeout(function() {
          if (scanLogPopup) { scanLogPopup.remove(); scanLogPopup = null; }
        }, 500);
      }
    }, delay || 0);
  }

  // Gibt gespeicherte Logs für den "Logs"-Button zurück
  var _lastScanLogs = [];
  function recordScanLog(msg) {
    _lastScanLogs.push({ time: new Date().toLocaleTimeString(), msg: msg });
  }
  function getLastScanLogs() { return _lastScanLogs; }

  function openAndScanMaterial(matnr) {

    try {
      localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: matnr, ts: Date.now() }));
    } catch(e) {}

    chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM03_PATH });

    setTimeout(function() {
      if (btn) { btn.textContent = "🔍 Scan"; btn.disabled = false; }
      var ov = document.getElementById("guideOverlay");
      if (ov) {
        ov.classList.add("sapScanSuccessFlash");
        setTimeout(function() { ov.classList.remove("sapScanSuccessFlash"); }, 1500);
      }
      if (btn) {
        btn.textContent = "✓ Geöffnet";
        btn.style.color = "#00ff88";
        btn.style.borderColor = "rgba(0,255,120,0.6)";
        btn.style.boxShadow = "0 0 16px rgba(0,255,120,0.4)";
        setTimeout(function() {
          btn.textContent = "🔍 Scan";
          btn.style.color = "#00ffc8";
          btn.style.borderColor = "rgba(0,255,200,0.35)";
          btn.style.boxShadow = "0 0 12px rgba(0,255,200,0.2)";
        }, 1500);
      }
    }, 3000);
  }

  // ── Auto-Scan: Wird auf dem neuen MM03-Tab ausgeführt ────────
  (function initAutoScan() {
    if (!window.location.href.includes("example.com")) return;

    var autoScanData = null;
    try {
      var raw = localStorage.getItem("sapAutoScan");
      if (raw) {
        autoScanData = JSON.parse(raw);
        if (!autoScanData || (Date.now() - autoScanData.ts) > 600000) autoScanData = null;
      }
    } catch(e) {}

    if (!autoScanData) return;

    // Nur starten wenn wir auf der MM03 Einstiegsseite sind, nicht auf Shell-Home
    if (!window.location.href.includes("Material-display")) return;

    try { localStorage.removeItem("sapAutoScan"); } catch(e) {}

    _lastScanLogs = [];
    window._sapCurrentAutoScanMatnr = autoScanData.matnr;
    // Queue bleibt in localStorage - wird von finishWithValidation direkt gelesen
    var queueCheck = null;
    try { queueCheck = JSON.parse(localStorage.getItem("sapBatchQueue") || "null"); } catch(e) {}
    recordScanLog("AutoScan gestartet für: " + autoScanData.matnr);
    var _isExcelOnly = localStorage.getItem("sapExcelOnlyMode") === "1";
    if (!_isExcelOnly) createScanLogPopup(autoScanData.matnr);

    // ── Watchdog: falls der Scan nach 45s nicht abgeschlossen wird (z.B. SAP hängt),
    // nächstes Material starten oder Batch als fehlgeschlagen markieren ──────────────
    var _watchdogMatnr = autoScanData.matnr;
    var _watchdog = setTimeout(function() {
      // Nur wenn wir noch beim gleichen Material sind (kein erfolgreicher Abschluss)
      if (window._sapCurrentAutoScanMatnr !== _watchdogMatnr) return;
      console.warn("SAP Batch Watchdog: Material", _watchdogMatnr, "nach 45s nicht abgeschlossen – weiter");
      try {
        // Ergebnis als Fehler speichern
        var batchRaw = localStorage.getItem("sapBatchResults");
        var batchResults = batchRaw ? JSON.parse(batchRaw) : [];
        batchResults.push({ matnr: _watchdogMatnr, errors: 1, warnings: 0, ok: false,
          violations: ["Timeout – Scan nicht abgeschlossen"], fields: {}, stats: null });
        localStorage.setItem("sapBatchResults", JSON.stringify(batchResults));
        // Nächstes Material: Queue NICHT shiften – initAutoScan liest queue[0] direkt.
        // Das verhindert das doppelte Überspringen (Bug: letztes Material fehlt).
        var queueRaw = localStorage.getItem("sapBatchQueue");
        var queue = queueRaw ? JSON.parse(queueRaw) : [];
        if (queue.length > 0) {
          // Peek (nicht shift) – nächstes Material aus Queue lesen ohne es zu entfernen.
          // initAutoScan → waitForEntryPageAndFill → finishWithValidation macht den shift.
          var _nextItem0 = _parseQueueItem(queue[0]);
          localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: _nextItem0.matnr, werk: _nextItem0.werk, ts: Date.now() }));
          if (_nextItem0.werk && _nextItem0.werk !== "1000") localStorage.setItem("sapCompareWerk", _nextItem0.werk);
          else localStorage.removeItem("sapCompareWerk");
          window.location.replace(SAP_BASE_URL + MM03_PATH);
        } else {
          localStorage.removeItem("sapBatchQueue");
          localStorage.setItem("sapBatchDone", String(Date.now()));
        }
      } catch(e) { console.error("Watchdog error:", e); }
    }, 45000); // watchdog 45s

    // Watchdog cancellen wenn Scan normal abgeschlossen wird
    var _origBatchOnDone = window._sapBatchOnDone;
    window._sapWatchdogCancel = function() { clearTimeout(_watchdog); };

    // Werk-Wechsel: nur bei 2000 UND wenn wir bereits auf dem Material-Screen sind.
    // Beim ersten Tab-Open (initAutoScan) immer normal durch waitForEntryPageAndFill,
    // der Werk-Wechsel wird danach von pressF3AndFillNextMaterial übernommen.
    // Ausnahme: wenn sapCompareWerk gesetzt ist und wir bereits auf Material-Screen sind.
    // sapCompareWerk explizit setzen damit waitForEntryPageAndFill es sicher liest
    var _targetWerk = autoScanData.werk || null;
    if (_targetWerk && _targetWerk !== "1000") {
      localStorage.setItem("sapCompareWerk", _targetWerk);
      window._sapCurrentScanWerk = _targetWerk;
      localStorage.setItem("sapCurrentScanWerk", _targetWerk);
    } else {
      localStorage.removeItem("sapCompareWerk");
      window._sapCurrentScanWerk = "1000";
      localStorage.setItem("sapCurrentScanWerk", "1000");
    }
    waitForEntryPageAndFill(autoScanData.matnr);
  })();

  // Hilfsfunktion: Queue-Item kann String oder {matnr, werk} sein
  function _parseQueueItem(item) {
    if (typeof item === "string") return { matnr: item, werk: null };
    return { matnr: item.matnr, werk: item.werk || null };
  }

  // pressF3AndFillNextMaterial – canonical version (with watchdog + matScreen detection)
  function pressF3AndFillNextMaterial(matnr, werk) {
    window._sapCurrentAutoScanMatnr = matnr;
    try { localStorage.setItem("sapBatchCurrentMatnr", matnr); } catch(e) {}

    // sapCompareWerk setzen – wird von waitForEntryPageAndFill gelesen
    if (werk && werk !== "1000") {
      try { localStorage.setItem("sapCompareWerk", werk); } catch(e) {}
      window._sapCurrentScanWerk = werk;
      try { localStorage.setItem("sapCurrentScanWerk", werk); } catch(e) {}
    } else {
      try { localStorage.removeItem("sapCompareWerk"); } catch(e) {}
      window._sapCurrentScanWerk = "1000";
      try { localStorage.setItem("sapCurrentScanWerk", "1000"); } catch(e) {}
    }
    try { localStorage.setItem("sapBatchCurrentMatnr", matnr); } catch(e) {}

    // Watchdog neu starten für dieses Material
    if (typeof window._sapWatchdogCancel === "function") window._sapWatchdogCancel();
    var _wd = setTimeout(function() {
      console.warn("SAP Batch Watchdog (F3-Flow):", matnr, "Timeout – weiter");
      try { localStorage.setItem("sapBatchWatchdog", matnr); } catch(e2) {}
      try {
        var batchRaw = localStorage.getItem("sapBatchResults");
        var batchResults = batchRaw ? JSON.parse(batchRaw) : [];
        batchResults.push({ matnr: matnr, errors: 1, warnings: 0, ok: false,
          violations: ["⚠ Watchdog: Timeout – F3-Flow nicht abgeschlossen"], fields: {}, stats: null });
        localStorage.setItem("sapBatchResults", JSON.stringify(batchResults));
        if (localStorage.getItem("sapBatchAborted") === "1") return;
        var queueRaw = localStorage.getItem("sapBatchQueue");
        var queue = queueRaw ? JSON.parse(queueRaw) : [];
        if (queue.length > 0) {
          var _nextItemF3 = _parseQueueItem(queue.shift());
          localStorage.setItem("sapBatchQueue", JSON.stringify(queue));
          localStorage.setItem("sapBatchCurrentMatnr", _nextItemF3.matnr);
          pressF3AndFillNextMaterial(_nextItemF3.matnr, _nextItemF3.werk);
        } else {
          localStorage.removeItem("sapBatchQueue");
          localStorage.setItem("sapBatchDone", String(Date.now()));
        }
      } catch(e) {}
    }, 45000); // watchdog 45s
    window._sapWatchdogCancel = function() { clearTimeout(_wd); };

    // Neues Scan-Log-Popup (nicht im Excel-Only Modus)
    _lastScanLogs = [];
    if (localStorage.getItem("sapExcelOnlyMode") !== "1") createScanLogPopup(matnr);
    scanLogStep("entry", "active");

    // Strategie 1: F3-Taste (SAP Back) im iframe senden
    function sendF3() {
      var iframes = document.querySelectorAll("iframe");
      var sent = false;
      for (var i = 0; i < iframes.length; i++) {
        try {
          var doc = iframes[i].contentDocument;
          var target = doc.activeElement || doc.body;
          ["keydown", "keyup"].forEach(function(type) {
            target.dispatchEvent(new KeyboardEvent(type, {
              key: "F3", code: "F3", keyCode: 114, which: 114,
              bubbles: true, cancelable: true
            }));
          });
          sent = true;
        } catch(e) {}
      }
      return sent;
    }

    // Strategie 2: SAP Zurück-Button klicken
    function clickBackBtn() {
      // SAP Fiori Zurück-Button (Shell-Navigations-Pfeil)
      var backSelectors = [
        "[id*='backBtn']", "[id*='navBtn']",
        "button[title*='ück']", "button[title*='Back']",
        ".sapMBtn[title*='ück']"
      ];
      for (var s = 0; s < backSelectors.length; s++) {
        var el = document.querySelector(backSelectors[s]);
        if (el) { el.click(); return true; }
        var iframes = document.querySelectorAll("iframe");
        for (var i = 0; i < iframes.length; i++) {
          try {
            var found = iframes[i].contentDocument.querySelector(backSelectors[s]);
            if (found) { found.click(); return true; }
          } catch(e) {}
        }
      }
      return false;
    }

    // F3 senden, dann auf Einstiegsseite warten
    sendF3();
    if (!clickBackBtn()) sendF3(); // doppelt falls kein Button

    var elapsed = 0;
    function waitForEntry() {
      var entryField = findById("M0:46:::1:17");
      if (entryField && entryField.element) {
        // Einstiegsseite da – Materialnummer einfüllen
        scanLogStep("entry", "done");
        recordScanLog("Einstiegsseite nach F3 erkannt");
        scanLogStep("matnr", "active");
        entryField.element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        entryField.element.dispatchEvent(new MouseEvent("mouseup",   { bubbles: true }));
        entryField.element.click();
        entryField.element.focus();
        var nativeSetterEntry = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
        if (nativeSetterEntry && nativeSetterEntry.set) nativeSetterEntry.set.call(entryField.element, matnr);
        entryField.element.dispatchEvent(new Event("input",  { bubbles: true }));
        entryField.element.dispatchEvent(new Event("change", { bubbles: true }));
        scanLogStep("matnr", "done");
        recordScanLog("Materialnummer eingetragen: " + matnr);
        scanLogStep("sichten", "active");

        var _cwF3 = localStorage.getItem("sapCompareWerk") || null;
        if (matnr.substring(0, 2) === "15") {
          // 15xxx: blur → OrgEbenen (kein Enter)
          entryField.element.blur();
          localStorage.removeItem("sapCompareWerk");
          localStorage.setItem("sapCurrentScanWerk", _cwF3 || "1000");
          window._sapCurrentScanWerk = _cwF3 || "1000";
          recordScanLog("15xxx: blur → OrgEbenen (kein Enter)");
          setTimeout(function() { _setWerkAndScan(_cwF3 || "1000", matnr); }, 600);
        } else if (_cwF3 && _cwF3 !== "1000") {
          // 2000: blur → warten → OrgEbenen (kein Enter)
          entryField.element.blur();
          localStorage.removeItem("sapCompareWerk");
          window._sapCurrentScanWerk = _cwF3;
          localStorage.setItem("sapCurrentScanWerk", _cwF3);
          recordScanLog("Werk " + _cwF3 + " – OrgEbenen (kein Enter)");
          setTimeout(function() { _setWerkAndScan(_cwF3, matnr); }, 600);
        } else {
          // 1000: Enter → Sichtenauswahl
          localStorage.removeItem("sapCompareWerk");
          localStorage.setItem("sapCurrentScanWerk", "1000");
          window._sapCurrentScanWerk = "1000";
          setTimeout(function() {
            ["keydown","keypress","keyup"].forEach(function(type) {
              entryField.element.dispatchEvent(new KeyboardEvent(type, {
                key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
              }));
            });
            recordScanLog("Enter → Sichtenauswahl");
            setTimeout(function() { waitForSichtenauswahl(); }, 800);
          }, 400);
        }
        return;
      }

      // Bereits auf Material-Screen (SAP hat direkt geladen)?
      var matScreen = findById("M0:46:1:2B256:1::1:11") || findById("M0:46:1:2B256:2::5:22");
      if (matScreen && matScreen.element) {
        scanLogStep("entry", "done");
        scanLogStep("matnr", "done");
        recordScanLog("Material-Screen nach F3 – starte Sichtenauswahl");
        scanLogStep("sichten", "active");
        setTimeout(function() {
          if (werk && werk !== "1000") { _setWerkAndScan(werk, matnr); }
          else { waitForSichtenauswahl(); }
        }, 400);
        return;
      }

      elapsed += 300;
      if (elapsed === 3000) {
        // Nach 3s nochmal F3 versuchen
        sendF3();
        clickBackBtn();
      }
      if (elapsed > 12000) {
        // Fallback: location.replace als letzter Ausweg
        recordScanLog("F3-Fallback: location.replace für " + matnr);
        localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: matnr, ts: Date.now() }));
        window.location.replace(SAP_BASE_URL + MM03_PATH);
        return;
      }
      setTimeout(waitForEntry, 300);
    }
    setTimeout(waitForEntry, 600);
  }

    function runValidation() {
    _lastScanLogs = [];
    createScanLogPopup("aktuelles Material", SCAN_STEPS_MANUAL);
    scanLogStep("grunddaten", "active");
    recordScanLog("Starte manuellen Scan");

    // Grunddaten 1 Tab anklicken falls nicht aktiv
    var sp01Clicked = false;
    try {
      var iframes = document.querySelectorAll("iframe");
      for (var _vi = 0; _vi < iframes.length; _vi++) {
        var _vdoc = iframes[_vi].contentDocument;
        if (!_vdoc) continue;
        var _vtabs = _vdoc.querySelectorAll("[id*='-title']");
        for (var _vj = 0; _vj < _vtabs.length; _vj++) {
          if ((_vtabs[_vj].textContent || "").trim() === "Grunddaten 1") {
            _vtabs[_vj].click();
            sp01Clicked = true;
            break;
          }
        }
        if (sp01Clicked) break;
      }
    } catch(e) {}

    setTimeout(function() {
      scanLogStep("grunddaten", "done");
      recordScanLog("Grunddaten 1 wird angesteuert");
      finishWithValidation();
    }, sp01Clicked ? 800 : 200);
  }


  // ============================================================
  // ── Werk setzen via OrgEbenen-Dialog (für Compare-Mode) ─────
  // Sequenz: OrgEbenen-Button → Werk-Feld füllen → Lagerort leeren → Weiter → scannen
  function _setWerkAndScan(werk, matnr) {
    recordScanLog("Werk-Wechsel zu " + werk + " für " + matnr);
    var elapsed = 0;

    // Warte bis OrgEbenen-Button sichtbar ist (Material-Screen), dann klicken
    function _waitAndClickOrgEbenen() {
      var btn = findById("M0:48::btn[6]");
      if (btn && btn.element) {
        btn.element.click();
        recordScanLog("OrgEbenen geklickt – warte auf Popup");
        // Tab kurz aktivieren damit SAP Popup mit echtem Fokus rendert und
        // Werk-Feld korrekt validiert – funktioniert auch wenn Nutzer woanders ist
        chrome.runtime.sendMessage({ type: "getActiveTabId" }, function(resp) {
          var _retTab = resp && resp.tabId ? resp.tabId : null;
          chrome.runtime.sendMessage({ type: "activateCompareTab", returnTabId: _retTab, activeDuration: 1500 }, function() {
            setTimeout(_fillWerkPopup, 400);
          });
        });
        return;
      }
      elapsed += 300;
      if (elapsed > 15000) {
        recordScanLog("FEHLER: OrgEbenen nicht gefunden nach 15s – Fallback");
        waitForSichtenauswahl();
        return;
      }
      setTimeout(_waitAndClickOrgEbenen, 300);
    }

    function _fillWerkPopup() {
      var werkField = findById("M1:46:::1:22");
      if (!werkField || !werkField.element) {
        setTimeout(_fillWerkPopup, 400);
        return;
      }
      var nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      if ((matnr || "").substring(0, 2) === "15") {
        // 15xxx: Werk nicht anfassen – nur VkOrg+Vtweg click→leeren→Enter
        recordScanLog("15xxx: VkOrg+Vtweg leeren");
        var vkF15 = findById("M1:46:::4:22");
        var vtF15 = findById("M1:46:::5:22");
        if (vkF15 && vkF15.element) {
          vkF15.element.click();
          if (nativeSetter && nativeSetter.set) nativeSetter.set.call(vkF15.element, "");
        }
        if (vtF15 && vtF15.element) {
          vtF15.element.click();
          if (nativeSetter && nativeSetter.set) nativeSetter.set.call(vtF15.element, "");
        }
      } else {
        if (nativeSetter && nativeSetter.set) nativeSetter.set.call(werkField.element, werk);
        werkField.element.dispatchEvent(new Event("input",  { bubbles: true }));
        werkField.element.dispatchEvent(new Event("change", { bubbles: true }));
        werkField.element.blur();
        recordScanLog("Werk " + werk + " eingetragen");
        // Lagerort leeren – SAP-Voreinstellung (z.B. 2211) würde sonst Fehler "Eintrag 2000 2211 nicht vorhanden in T001L" auslösen
        var lgortField = findById("M1:46:::2:22");
        if (lgortField && lgortField.element) {
          var _lel = lgortField.element;
          _lel.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
          _lel.dispatchEvent(new MouseEvent("mouseup",   { bubbles: true }));
          _lel.click(); _lel.focus();
          if (nativeSetter && nativeSetter.set) nativeSetter.set.call(_lel, "");
          _lel.dispatchEvent(new Event("input",  { bubbles: true }));
          _lel.dispatchEvent(new Event("change", { bubbles: true }));
          _lel.blur();
          // Enter senden damit SAP den leeren Wert akzeptiert
          ["keydown","keypress","keyup"].forEach(function(type) {
            _lel.dispatchEvent(new KeyboardEvent(type, { key:"Enter", code:"Enter", keyCode:13, which:13, bubbles:true, cancelable:true }));
          });
          recordScanLog("Lagerort geleert");
        }
      }

      setTimeout(function() {
        // Enter im Popup bestätigt direkt
        setTimeout(function() {
          var weiterBtn = findById("M1:50::btn[0]");
          if (weiterBtn && weiterBtn.element) {
            weiterBtn.element.click();
          } else {
            var doc = document;
            document.querySelectorAll("iframe").forEach(function(f) {
              try { if (f.contentDocument.getElementById("M1:46:::1:22")) doc = f.contentDocument; } catch(e) {}
            });
            var target = doc.activeElement || doc.body;
            ["keydown","keypress","keyup"].forEach(function(type) {
              target.dispatchEvent(new KeyboardEvent(type, {
                key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
              }));
            });
          }
          recordScanLog("Enter/Weiter – Werk " + werk + " bestätigt – warte auf Grunddaten 1");
          setTimeout(function() {
            // Fehler-Dialog prüfen (z.B. "Eintrag 2000 2211 nicht vorhanden")
            function _closeErrorAndSkip() {
              // Bestätigen-Button im Fehler-Dialog suchen
              var bestaetigen = null;
              document.querySelectorAll("a, button, td").forEach(function(el) {
                if (!bestaetigen && (el.textContent || "").trim() === "Bestätigen") bestaetigen = el;
              });
              forEachDoc(function(doc) {
                if (bestaetigen) return;
                doc.querySelectorAll("a, button, td").forEach(function(el) {
                  if (!bestaetigen && (el.textContent || "").trim() === "Bestätigen") bestaetigen = el;
                });
              });
              if (bestaetigen) {
                bestaetigen.click();
                recordScanLog("Fehler-Dialog bestätigt");
                // OrgEbenen-Dialog schliessen (X-Button)
                setTimeout(function() {
                  var closeBtn = null;
                  forEachDoc(function(doc) {
                    if (closeBtn) return;
                    doc.querySelectorAll("button, a, span").forEach(function(el) {
                      if (!closeBtn && (el.title === "Schließen" || el.title === "Close" || el.title === "Abbrechen")) closeBtn = el;
                    });
                  });
                  if (closeBtn) closeBtn.click();
                  setTimeout(function() {
                    skipMaterial(matnr, "Werk " + werk + ": nicht vorhanden");
                  }, 400);
                }, 400);
                return;
              }
              // Kein Fehler-Dialog – normal weiter
              var err = checkSAPError();
              if (err) {
                recordScanLog("SAP Fehler nach Werk-Wechsel: " + err);
                skipMaterial(matnr, "Werk " + werk + ": " + err);
                return;
              }
              waitForGrunddatenAndScan();
            }
            _closeErrorAndSkip();
          }, 600);
        }, 400);
      }, 600);
    }

    _waitAndClickOrgEbenen();
  }

  // SCAN CORE FUNCTIONS (waitForEntryPageAndFill, checkSAPError,
  // skipMaterial, waitForSichtenauswahl, waitForGrunddatenAndScan,
  // finishWithValidation)
  // ============================================================
  function waitForEntryPageAndFill(matnr) {
    scanLogStep("entry", "active");
    var elapsed = 0;

    function check() {
      // Bij elke check opnieuw lezen – zodat sapCompareWerk ook na een navigatie beschikbaar is
      var _compareWerk = localStorage.getItem("sapCompareWerk") || null;
      // Fall 1: Einstiegsseite mit Materialnummer-Eingabefeld
      var field = findById("M0:46:::1:17");
      if (field && field.element) {
        scanLogStep("entry", "done");
        recordScanLog("Einstiegsseite erkannt");
        scanLogStep("matnr", "active");
        field.element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        field.element.dispatchEvent(new MouseEvent("mouseup",   { bubbles: true }));
        field.element.click();
        field.element.focus();
        field.element.select();
        // Erst leeren mit Ctrl+A + Delete damit SAP den alten Wert vergisst
        field.element.dispatchEvent(new KeyboardEvent("keydown", { key: "a", ctrlKey: true, bubbles: true }));
        field.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", keyCode: 46, bubbles: true }));
        var nativeSetterField = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
        if (nativeSetterField && nativeSetterField.set) nativeSetterField.set.call(field.element, "");
        field.element.dispatchEvent(new Event("input",  { bubbles: true }));
        if (nativeSetterField && nativeSetterField.set) nativeSetterField.set.call(field.element, matnr);
        field.element.dispatchEvent(new Event("input",  { bubbles: true }));
        field.element.dispatchEvent(new Event("change", { bubbles: true }));
        scanLogStep("matnr", "done");
        recordScanLog("Materialnummer eingetragen: " + matnr);

        if (matnr.substring(0, 2) === "15") {
          // 15xxx: blur (kein Enter) → OrgEbenen klicken
          field.element.blur();
          localStorage.removeItem("sapCompareWerk");
          localStorage.setItem("sapCurrentScanWerk", _compareWerk || "1000");
          recordScanLog("15xxx: blur → OrgEbenen klicken (kein Enter)");
          setTimeout(function() { _setWerkAndScan(_compareWerk || "1000", matnr); }, 600);
        } else if (_compareWerk && _compareWerk !== "1000") {
          // 2000: blur → warten → OrgEbenen (kein Enter)
          field.element.blur();
          localStorage.removeItem("sapCompareWerk");
          localStorage.setItem("sapCurrentScanWerk", _compareWerk);
          recordScanLog("Werk " + _compareWerk + " – OrgEbenen klicken");
          setTimeout(function() { _setWerkAndScan(_compareWerk, matnr); }, 600);
        } else {
          // 1000 oder kein Compare-Mode: Enter → Default-Werk → Sichtenauswahl
          localStorage.removeItem("sapCompareWerk");
          localStorage.setItem("sapCurrentScanWerk", "1000");
          scanLogStep("sichten", "active");
          setTimeout(function() {
            ["keydown","keypress","keyup"].forEach(function(type) {
              field.element.dispatchEvent(new KeyboardEvent(type, {
                key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
              }));
            });
            recordScanLog("Enter gesendet → Sichtenauswahl");
            setTimeout(function() { waitForSichtenauswahl(); }, 1000);
          }, 800);
        }
        return;
      }

      // Fall 2: SAP zeigt bereits ein Material (Session-Cache)
      var matnrDisplay = findById("M0:46:1:2B256:1::1:11") || findById("M0:46:1:2B256:2::5:22");
      if (matnrDisplay && matnrDisplay.element) {
        var titleField = findById("M0:46:::1:17");
        var currentMatnr = titleField ? (titleField.element.value || "").trim() : "";
        if (!currentMatnr) {
          var matField = findById("M0:46:1:2B256:1::1:11");
          if (matField && matField.element) currentMatnr = (matField.element.value || matField.element.textContent || "").trim();
        }
        recordScanLog("SAP zeigt Material: [" + currentMatnr + "] erwartet: [" + matnr + "]");
        if (currentMatnr && currentMatnr !== matnr) {
          recordScanLog("Falsches Material – navigiere neu fuer: " + matnr);
          try { localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: matnr, ts: Date.now() })); } catch(e) {}
          window.location.replace(SAP_BASE_URL + MM03_PATH);
          return;
        }
        scanLogStep("entry", "done");
        scanLogStep("matnr", "done");
        scanLogStep("sichten", "active");
        // SAP hat Session-Cache – prüfen ob Werk-Wechsel nötig
        if (_compareWerk && _compareWerk !== "1000") {
          localStorage.removeItem("sapCompareWerk");
          localStorage.setItem("sapCurrentScanWerk", _compareWerk);
          recordScanLog("Material-Screen erkannt – Werk " + _compareWerk + " setzen via OrgEbenen");
          setTimeout(function() { _setWerkAndScan(_compareWerk, matnr); }, 400);
        } else {
          localStorage.removeItem("sapCompareWerk");
          localStorage.setItem("sapCurrentScanWerk", "1000");
          recordScanLog("Material-Screen erkannt – starte Sichtenauswahl");
          setTimeout(function() { waitForSichtenauswahl(); }, 400);
        }
        return;
      }

      // Fall 3: Sichtenauswahl-Popup bereits direkt sichtbar
      var sichtenBtn = findById("M0:48::btn[5]");
      if (sichtenBtn && sichtenBtn.element) {
        scanLogStep("entry", "done");
        scanLogStep("matnr", "done");
        recordScanLog("Sichtenauswahl direkt sichtbar");
        scanLogStep("sichten", "active");
        setTimeout(function() { waitForSichtenauswahl(); }, 300);
        return;
      }

      elapsed += 300;
      if (elapsed > 15000) {
        scanLogStep("entry", "error");
        recordScanLog("FEHLER: Einstiegsseite nicht gefunden nach 15s – navigiere neu");
        try {
          localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: matnr, ts: Date.now() }));
        } catch(e) {}
        window.location.replace(SAP_BASE_URL + MM03_PATH);
        return;
      }
      setTimeout(check, 300);
    }
    setTimeout(check, 800);
  }

  // ── SAP-Fehlermeldung in Statuszeile erkennen ────────────────
  function checkSAPError() {
    var found = null;
    forEachDoc(function(doc) {
      if (found) return;
      var candidates = Array.from(doc.querySelectorAll(
        "[class*='lsStat'] span, [id*='sbar'] span, [class*='statusBar'] span, " +
        "[class*='StatusBar'] span, .lsStatusBarItem, .sapMMessageStripText"
      ));
      for (var i = 0; i < candidates.length; i++) {
        var txt = (candidates[i].textContent || "").trim();
        if (txt.length < 5) continue;
        if (txt.includes("nicht vorhanden") || txt.includes("nicht aktiviert") ||
            txt.includes("does not exist")  || txt.includes("not exist") ||
            txt.includes("Kein Berechtigungsnachweis") || txt.includes("nicht berechtigt") ||
            txt.includes("ungültig") || txt.includes("invalid")) {
          found = txt; break;
        }
      }
    });
    return found;
  }

  // ── Aktuelles Material überspringen, nächstes starten ────────
  function skipMaterial(matnr, reason) {
    recordScanLog("⚠ SKIP: " + matnr + " – " + reason);
    closeScanLogPopup(800);
    try {
      var batchRaw = localStorage.getItem("sapBatchResults");
      var batchResults = batchRaw ? JSON.parse(batchRaw) : [];
      if (!batchResults.some(function(r) { return r.matnr === matnr; })) {
        batchResults.push({ matnr: matnr, skipped: true, ok: false,
          errors: 0, warnings: 0, skipReason: reason,
          violations: [], fields: {}, stats: null });
        localStorage.setItem("sapBatchResults", JSON.stringify(batchResults));
      }
    } catch(e) {}
    try {
      if (localStorage.getItem("sapBatchAborted") === "1") return;
      var queueRaw = localStorage.getItem("sapBatchQueue");
      var queue = queueRaw ? JSON.parse(queueRaw) : [];
      if (queue.length === 0) {
        localStorage.removeItem("sapBatchQueue");
        localStorage.setItem("sapBatchDone", String(Date.now()));
        return;
      }
      var _nextSkip = _parseQueueItem(queue.shift());
      var next = _nextSkip.matnr;
      localStorage.setItem("sapBatchQueue", JSON.stringify(queue));
      localStorage.setItem("sapBatchCurrentMatnr", next);
      if (_nextSkip.werk && _nextSkip.werk !== "1000") localStorage.setItem("sapCompareWerk", _nextSkip.werk);
      else localStorage.removeItem("sapCompareWerk");
      window._sapCurrentAutoScanMatnr = next; // fix: sofort setzen damit folgende skipMaterial-Calls das richtige Material loggen

      // Prüfen ob SAP die Fehlermeldung direkt auf der Einstiegsseite zeigt.
      // SAP blendet das Eingabefeld kurz aus wenn Fehlermeldung erscheint – daher
      // mehrfach prüfen (bis 3s) bevor wir F3 senden. Sonst würde F3 auf der
      // Einstiegsseite das nächste Material destabilisieren (Bug: erstes gültiges
      // Material nach einem Skip wird selbst übersprungen).
      var _skipRetryElapsed = 0;
      function _waitForEntryOnSkip() {
        var entryField = findById("M0:46:::1:17");
        if (entryField && entryField.element) {
          // Wir sind schon auf der Einstiegsseite → kein F3 nötig
          recordScanLog("Noch auf Einstiegsseite – direkt weiter zu: " + next);
          createScanLogPopup(next);
          scanLogStep("entry", "done");
          scanLogStep("matnr", "active");
          var f = entryField.element;
          f.focus();
          f.value = "";
          f.dispatchEvent(new Event("change", { bubbles: true }));
          setTimeout(function() {
            f.value = next;
            f.dispatchEvent(new Event("change", { bubbles: true }));
            setTimeout(function() {
              ["keydown","keypress","keyup"].forEach(function(type) {
                f.dispatchEvent(new KeyboardEvent(type, {
                  key: "Enter", code: "Enter", keyCode: 13, which: 13,
                  bubbles: true, cancelable: true
                }));
              });
              scanLogStep("matnr", "done");
              recordScanLog("Materialnummer eingetragen: " + next);
              scanLogStep("sichten", "active");
              setTimeout(function() { waitForSichtenauswahl(); }, 800);
            }, 300);
          }, 200);
          return;
        }
        _skipRetryElapsed += 300;
        if (_skipRetryElapsed < 3000) {
          // Noch warten – SAP rendert die Fehlermeldung, Feld kurz weg
          setTimeout(_waitForEntryOnSkip, 300);
        } else {
          // Nach 3s: wirklich tiefer (z.B. Sichtenauswahl offen) → F3
          recordScanLog("Skip: Einstiegsseite nicht erkannt nach 3s – F3 für: " + next);
          pressF3AndFillNextMaterial(next);
        }
      }
      setTimeout(_waitForEntryOnSkip, 300);
    } catch(e) { console.error("skipMaterial error:", e); }
  }

  function waitForSichtenauswahl() {
    var elapsed = 0;
    function check() {
      // Zuerst prüfen ob wir bereits auf Grunddaten 1 sind (Sichtenauswahl schon offen)
      var grunddatenField = findById("M0:46:1:2B256:1::1:11") || findById("M0:46:1:2B256:2::5:22");
      if (grunddatenField && grunddatenField.element && grunddatenField.element.offsetParent !== null) {
        scanLogStep("sichten", "done");
        scanLogStep("alle", "done");
        recordScanLog("Bereits auf Grunddaten 1 – Sichtenauswahl übersprungen");
        setTimeout(function() { waitForGrunddatenAndScan(); }, 300);
        return;
      }
      var btn = findById("M0:48::btn[5]");
      if (btn && btn.element) {
        btn.element.click();
        scanLogStep("sichten", "done");
        recordScanLog("Sichtenauswahl geöffnet");
        scanLogStep("alle", "active");
        setTimeout(function() { waitForAlleMarkieren(); }, 600);
        return;
      }
      // Früherkennung SAP-Fehler
      var errMsg = checkSAPError();
      if (errMsg) {
        scanLogStep("sichten", "error");
        skipMaterial(window._sapCurrentAutoScanMatnr || "?", errMsg);
        return;
      }
      elapsed += 300;
      if (elapsed > 8000) {
        var fallback = findById("M0:46:1:2B256:1::1:11") || findById("M0:46:1:2B256:2::5:22");
        if (fallback && fallback.element) {
          scanLogStep("sichten", "done"); scanLogStep("alle", "done");
          recordScanLog("Grunddaten 1 direkt erkannt");
          waitForGrunddatenAndScan(); return;
        }
        scanLogStep("sichten", "error");
        skipMaterial(window._sapCurrentAutoScanMatnr || "?",
          checkSAPError() || "Sichtenauswahl Timeout (8s)");
        return;
      }
      setTimeout(check, 300);
    }
    check();
  }

  function waitForAlleMarkieren() {
    var elapsed = 0;
    function check() {
      var btn = findById("M1:48::btn[20]");
      if (btn && btn.element) {
        btn.element.click();
        scanLogStep("alle", "done");
        recordScanLog("Alle Sichten markiert");
        scanLogStep("grunddaten", "active");
        // Warte bis Popup wirklich reagiert hat, dann Enter ans Popup-Fenster senden
        setTimeout(function() {
          // Enter direkt am Button-Element im richtigen Dokument
          var doc = btn.element.ownerDocument;
          var target = doc.activeElement || doc.body;
          ["keydown","keypress","keyup"].forEach(function(type) {
            target.dispatchEvent(new KeyboardEvent(type, {
              key: "Enter", code: "Enter", keyCode: 13, which: 13,
              bubbles: true, cancelable: true
            }));
          });
          recordScanLog("Enter gesendet → warte auf Grunddaten 1");
          // Länger warten bis Popup geschlossen und Grunddaten 1 wirklich geladen
          setTimeout(function() { waitForGrunddatenAndScan(); }, 2500);
        }, 800);
        return;
      }
      elapsed += 200;
      if (elapsed > 5000) {
        scanLogStep("alle", "error");
        skipMaterial(window._sapCurrentAutoScanMatnr || "?",
          checkSAPError() || "Alle-markieren Timeout (5s)");
        return;
      }
      setTimeout(check, 200);
    }
    check();
  }

  function waitForGrunddatenAndScan() {
    var elapsed3 = 0;
    function check() {
      // Sicherstellen dass das Sichtenauswahl-Popup weg ist
      var popup = findById("M1:48::btn[20]");
      if (popup && popup.element) {
        // Popup noch offen – weiter warten
        elapsed3 += 300;
        if (elapsed3 > 20000) {
          scanLogStep("grunddaten", "error");
          skipMaterial(window._sapCurrentAutoScanMatnr || "?",
            "Sichtenauswahl-Popup schließt nicht (20s)");
          return;
        }
        setTimeout(check, 300);
        return;
      }
      var testField = findById("M0:46:1:2B256:2::5:22");
      if (!testField) testField = findById("M0:46:1:2B256:1::1:11");
      if (testField && testField.element && testField.element.offsetParent !== null) {
        if (localStorage.getItem("sapExcelOnlyMode") !== "1") {
          if (!overlay) createOverlay();
          overlayEnabled = true;
          if (overlay) overlay.style.display = "flex";
          if (instructionBox) instructionBox.style.display = "block";
        }
        scanLogStep("grunddaten", "done");
        recordScanLog("Grunddaten 1 erkannt");
        // SP01 aktiv setzen damit buildCache SP01-Felder lesen kann
        // (SAP merkt sich den letzten Tab, kann nach Artikelwechsel auf SP15 sein)
        var sp01Clicked = false;
        try {
          var iframes = document.querySelectorAll("iframe");
          for (var _i = 0; _i < iframes.length; _i++) {
            var _doc = iframes[_i].contentDocument;
            if (!_doc) continue;
            var _tabs = _doc.querySelectorAll("[id*='-title']");
            for (var _j = 0; _j < _tabs.length; _j++) {
              if ((_tabs[_j].textContent || "").trim() === "Grunddaten 1") {
                _tabs[_j].click();
                sp01Clicked = true;
                break;
              }
            }
            if (sp01Clicked) break;
          }
        } catch(e) {}
        setTimeout(function() { finishWithValidation(); }, sp01Clicked ? 800 : 500);
        return;
      }
      elapsed3 += 300;
      if (elapsed3 > 20000) {
        scanLogStep("grunddaten", "error");
        skipMaterial(window._sapCurrentAutoScanMatnr || "?",
          "Grunddaten 1 Timeout (20s)");
        return;
      }
      setTimeout(check, 300);
    }
    check();
  }

  // Globale Exposition für validation.js (Logs-Button)
  window.getLastScanLogs = getLastScanLogs;
  window.sapShowMissingTabsWarning = function(missingTabs) {
    var content = document.getElementById("wizardInstrContent");
    if (!content) return;
    if (instructionBox) {
      instructionBox.style.display = "block";
      instructionBox.style.background = "#fff8e1";
      instructionBox.style.border = "2px solid #f59e0b";
    }
    var warn = document.createElement("div");
    warn.style.cssText = [
      "background:rgba(245,158,11,0.12)",
      "border-left:3px solid #f59e0b",
      "border-radius:4px",
      "padding:8px 10px",
      "margin-bottom:10px",
      "font-size:12px"
    ].join(";");
    warn.innerHTML =
      "<div style='color:#b45309;font-weight:700;margin-bottom:4px'>⚠ Nicht alle Sichten geladen!</div>" +
      "<div style='color:#78350f'>Folgende Tabs fehlen – Felder dieser Sichten konnten nicht geprüft werden:</div>" +
      "<div style='margin-top:5px;display:flex;flex-wrap:wrap;gap:4px'>" +
      missingTabs.map(function(t) {
        return "<span style='background:#f59e0b;color:#000;padding:2px 7px;border-radius:3px;font-size:11px;font-weight:600'>" + t + "</span>";
      }).join("") +
      "</div>" +
      "<div style='color:#92400e;margin-top:5px;font-size:11px'>→ Bitte Materialnummer erneut über \"🔍 Scan\" eingeben – dann werden alle Sichten automatisch geladen.</div>";
    // Vor bestehendem Inhalt einfügen
    content.insertBefore(warn, content.firstChild);
  };
  // ── Feldnamen-Lookup: _sapFieldNames → DEPT_FIELDS → SAP-ID ──
  // Dieselbe Logik wie in sap-wizard-compare.js (_getFieldName),
  // jetzt zentral verfügbar für SAPScanLog, showCompact, History.
  function _resolveFieldName(sapId) {
    // 1. Aus laufendem Scan-Log (aktuellste Quelle)
    if (window._sapFieldNames && window._sapFieldNames[sapId]) {
      return window._sapFieldNames[sapId];
    }
    // 2. Aus DEPT_FIELDS (dept-data.js) – vollständige Feldliste
    if (typeof DEPT_FIELDS !== "undefined") {
      var tabs = Object.keys(DEPT_FIELDS);
      for (var t = 0; t < tabs.length; t++) {
        var fields = DEPT_FIELDS[tabs[t]].fields || [];
        for (var f = 0; f < fields.length; f++) {
          if (fields[f].id === sapId) return fields[f].name;
        }
      }
    }
    // 3. SAP-ID als Fallback
    return sapId;
  }

  window.SAPScanLog = {
    showCompact: function() {
      // Kompakte Ansicht: nur gelesene Feldwerte
      ensureScanLogStyles();
      var existing = document.getElementById("sapScanLogCompact");
      if (existing) { existing.remove(); return; }

      // Position: direkt unterhalb der Ergebnisbox (instructionBox)
      var instrBox = document.getElementById("sapWizardInstrBox") || document.querySelector("[id*='wizardInstr']");
      var topPos = 200, leftPos = 20;
      if (instrBox) {
        var r = instrBox.getBoundingClientRect();
        topPos = Math.round(r.bottom + 6);
        leftPos = Math.round(r.left);
      }

      var popup = document.createElement("div");
      popup.id = "sapScanLogCompact";
      popup.style.cssText = [
        "position:fixed","top:" + topPos + "px","left:" + leftPos + "px","width:360px",
        "background:linear-gradient(160deg,#0a1628,#0b1e38)","border:1.5px solid rgba(0,255,200,0.3)","border-radius:10px",
        "box-shadow:0 0 18px rgba(0,255,200,0.15),0 4px 20px rgba(0,0,0,0.6)","z-index:2147483646",
        "font-family:system-ui,sans-serif","overflow:hidden"
      ].join(";");

      var hdr = document.createElement("div");
      hdr.style.cssText = "padding:8px 12px;background:linear-gradient(135deg,#0a1628,#0b1e38);border-bottom:1px solid rgba(0,255,200,0.1);display:flex;justify-content:space-between;align-items:center;cursor:grab";
      var title = document.createElement("span");
      title.style.cssText = "font-size:12px;font-weight:700;color:#4fc3f7";
      // Cache: In-Memory bevorzugen, sonst letzten gespeicherten Cache laden (Scan lief in anderem Tab)
      var _memCache = (window.SAPValidation && window.SAPValidation.cache) || {};
      var _resolvedCache = (Object.keys(_memCache).filter(function(k){ return k !== "__scanStats"; }).length > 0)
        ? _memCache
        : (function() { try { return JSON.parse(localStorage.getItem("sapLastScanCache") || "{}"); } catch(e) { return {}; } })();

      // Feldwerte aus cache holen — nur Regelfelder
      var cache = _resolvedCache;
      var checkedFieldIds = {};
      var violatedFields = {};
      var lastResults = (window.SAPValidation && window.SAPValidation.lastResults) || [];
      // Fallback: Scan lief in anderem Tab → aus localStorage laden
      if (!lastResults.length) {
        try { lastResults = JSON.parse(localStorage.getItem("sapLastScanResults") || "[]"); } catch(e) {}
      }
      lastResults.forEach(function(r) {
        if (r.checkedIds) r.checkedIds.forEach(function(id) {
          if (id) checkedFieldIds[id] = true;
        });
        var fid = r.fieldId || (r.checkField && r.checkField.id);
        if (fid) checkedFieldIds[fid] = true;
        if (r.extraViolations) r.extraViolations.forEach(function(v) {
          var vid = v.fieldId || (v.checkField && v.checkField.id);
          if (vid) checkedFieldIds[vid] = true;
        });
        if (r.severity === "error" || r.severity === "warning") {
          var fid2 = r.fieldId || (r.checkField && r.checkField.id);
          if (fid2) violatedFields[fid2] = r.severity;
        }
      });
      // Immer alle Cache-Felder zeigen (Regelfelder werden farblich hervorgehoben)
      var showAllFields = true;

      // Gefilterte Felder aufbauen (für korrekten Titelzähler)
      var fieldEntries = [];
      var seenNames = {};
      Object.keys(cache).forEach(function(k) {
        if (k === "__scanStats") return;
        if (!showAllFields && !checkedFieldIds[k]) return;
        var name = _resolveFieldName(k);
        if (seenNames[name]) return;
        seenNames[name] = true;
        fieldEntries.push({ id: k, val: cache[k] });
      });

      var title = document.createElement("span");
      title.style.cssText = "font-size:12px;font-weight:700;color:#4fc3f7";
      title.textContent = "📊 Gelesene Felder · " + fieldEntries.length;
      var closeBtn = document.createElement("button");
      closeBtn.textContent = "✕";
      closeBtn.style.cssText = "background:none;border:none;color:#666;cursor:pointer;font-size:14px;line-height:1;padding:0";
      closeBtn.onclick = function() { popup.remove(); };
      hdr.appendChild(title); hdr.appendChild(closeBtn);

      var body = document.createElement("div");
      body.style.cssText = "padding:8px 12px;max-height:360px;overflow-y:auto";

      if (fieldEntries.length === 0) {
        var empty = document.createElement("div");
        empty.style.cssText = "font-size:11px;color:#555;padding:8px 0";
        empty.textContent = "Keine Felder gelesen.";
        body.appendChild(empty);
      } else {
        fieldEntries.forEach(function(f) {
          var row = document.createElement("div");
          row.style.cssText = "display:flex;justify-content:space-between;align-items:baseline;padding:3px 0;border-bottom:1px solid #0a0f1a;gap:8px";
          var nameEl = document.createElement("span");
          nameEl.style.cssText = "font-size:11px;color:#94a3b8;flex-shrink:0;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
          nameEl.title = f.id;
          var friendlyName = _resolveFieldName(f.id);
          nameEl.textContent = friendlyName;
          var valEl = document.createElement("span");
          var isEmpty = (f.val === null || f.val === "" || f.val === undefined);
          var isViolated = !!violatedFields[f.id];
          var color = isEmpty ? "#ef5350" : (isViolated ? "#ffb74d" : "#69f0ae");
          valEl.style.cssText = "font-size:11px;font-weight:700;font-family:monospace;color:" + color;
          valEl.textContent = isEmpty ? "(leer)" : f.val;
          if (isViolated) nameEl.style.color = "#ffb74d";
          row.appendChild(nameEl); row.appendChild(valEl);
          body.appendChild(row);
        });
      }

      popup.appendChild(hdr);
      popup.appendChild(body);
      document.body.appendChild(popup);
      makeDraggable(popup, hdr);
    },
    show: function() {
      var logs = getLastScanLogs();
      if (!logs.length) return;
      // Popup neu aufbauen (read-only Ansicht)
      ensureScanLogStyles();
      if (scanLogPopup) scanLogPopup.remove();
      scanLogPopup = document.createElement("div");
      scanLogPopup.id = "sapScanLogPopup";
      var hdr = document.createElement("div");
      hdr.id = "sapScanLogHeader";
      var title = document.createElement("div");
      title.id = "sapScanLogTitle";
      title.textContent = "📋 Scan-Protokoll";
      var closeBtn = document.createElement("button");
      closeBtn.textContent = "✕";
      closeBtn.style.cssText = "background:none;border:none;color:#666;cursor:pointer;font-size:16px;line-height:1;padding:0";
      closeBtn.onclick = function() { if (scanLogPopup) { scanLogPopup.remove(); scanLogPopup = null; } };
      hdr.appendChild(title); hdr.appendChild(closeBtn);
      var body = document.createElement("div");
      body.id = "sapScanLogBody";
      body.style.maxHeight = "300px";
      body.style.overflowY = "auto";
    logs.forEach(function(entry) {
        var row = document.createElement("div");
        row.style.cssText = "display:flex;gap:8px;font-size:11px;padding:4px 0;border-bottom:1px solid #0d1117;align-items:baseline";
        var t = document.createElement("span");
        t.style.cssText = "color:#444;flex-shrink:0;font-family:monospace;font-size:10px;padding-top:1px";
        t.textContent = entry.time;
        var m = document.createElement("span");
        m.style.fontFamily = "monospace";
        var txt = entry.msg;
        if (txt.startsWith("⚠") || txt.startsWith("FEHLER")) {
          m.style.color = "#ef4444";
        } else if (txt.includes(" = ") && !txt.includes("→") && !txt.includes("geklickt") && !txt.includes("klicke")) {
          // Feldwert-Zeile
          m.style.color = "#69f0ae";
          var parts = txt.split(" = ");
          m.innerHTML = "<span style='color:#888'>" + parts[0] + "</span> = <span style='color:#69f0ae;font-weight:bold'>" + parts.slice(1).join(" = ") + "</span>";
          row.appendChild(t); row.appendChild(m);
          body.appendChild(row);
          return;
        } else if (txt.includes("klicke") || txt.includes("geklickt") || txt.includes("Enter")) {
          m.style.color = "#4fc3f7";
        } else if (txt.includes("geladen") || txt.includes("erkannt") || txt.includes("abgeschlossen")) {
          m.style.color = "#a5d6a7";
        } else {
          m.style.color = "#aaa";
        }
        m.textContent = txt;
        row.appendChild(t); row.appendChild(m);
        body.appendChild(row);
      });
      scanLogPopup.appendChild(hdr);
      scanLogPopup.appendChild(body);
      document.body.appendChild(scanLogPopup);
      makeDraggable(scanLogPopup, hdr);
      hdr.style.cursor = "grab";
      // Resize handle
      var rh = document.createElement("div");
      rh.style.cssText = "position:absolute;bottom:0;right:0;width:18px;height:18px;cursor:se-resize;display:flex;align-items:flex-end;justify-content:flex-end;padding:3px;opacity:0.35;z-index:10";
      rh.innerHTML = "<svg width='10' height='10' viewBox='0 0 10 10' fill='none'><path d='M9 1L1 9M9 5L5 9' stroke='#4fc3f7' stroke-width='1.5' stroke-linecap='round'/></svg>";
      rh.addEventListener("mousedown", function(e) {
        e.preventDefault(); e.stopPropagation();
        var sx=e.clientX, sy=e.clientY, rect=scanLogPopup.getBoundingClientRect(), sw=rect.width, sh=rect.height;
        function mv(e2){ scanLogPopup.style.width=Math.max(280,sw+e2.clientX-sx)+"px"; body.style.maxHeight=Math.max(100,sh+e2.clientY-sy-60)+"px"; }
        function up(){ window.removeEventListener("mousemove",mv,true); window.removeEventListener("mouseup",up,true); window.removeEventListener("pointerup",up,true); }
        window.addEventListener("mousemove",mv,true); window.addEventListener("mouseup",up,true); window.addEventListener("pointerup",up,true);
      });
      scanLogPopup.appendChild(rh);
    }
  };

  // ── Gemeinsamer Abschluss: Validierung starten + Logs ────────
  function finishWithValidation() {
    // ── Excel-Only Modus: Overlay unterdrücken, normaler Scan-Flow ─
    var isExcelOnly = localStorage.getItem("sapExcelOnlyMode") === "1";
    if (!isExcelOnly) {
      if (!overlay) createOverlay();
      overlayEnabled = true;
      if (overlay) overlay.style.display = "flex";
    }

    clearScanFrames();
    const ctrlBtn = document.getElementById("wizardCtrlBtn");
    // ctrlBtn bleibt unverändert beim Scan

    if (typeof SAPValidation === "undefined" || typeof SAPValidation.run !== "function") {
      addScanLogStep("scan_error", "✗ validation.js nicht geladen", "error");
      closeScanLogPopup(3000);
      if (instructionBox) {
        instructionBox.style.display = "block";
        instructionBox.style.background = "#fff5f5";
        instructionBox.style.border = "2px solid #ef4444";
        const content = document.getElementById("wizardInstrContent");
        if (content) content.innerHTML = "<strong>⚠ validation.js nicht geladen</strong><br>Bitte manifest.json prüfen.";
      }
      // ctrlBtn Reset – kein textContent override
      return;
    }

    recordScanLog("Validierung gestartet");
    // instructionBox wird von showResults in validation.js angezeigt, NICHT hier
    // Fallback: wenn kein instructionBox, dummy erstellen damit showResults nicht abbricht
    var _instrBox = instructionBox;
    if (!_instrBox) {
      _instrBox = document.createElement("div");
      _instrBox.id = "wizardInstrContent_dummy";
      var _dummyContent = document.createElement("div");
      _dummyContent.id = "wizardInstrContent";
      _instrBox.appendChild(_dummyContent);
      document.body.appendChild(_instrBox);
    }
    // Callback wenn Validierung fertig ist.
    window._sapBatchOnDone = function(results) {
      // Watchdog cancellen – normaler Abschluss
      if (typeof window._sapWatchdogCancel === "function") { window._sapWatchdogCancel(); window._sapWatchdogCancel = null; }
      addScanLogStep("scan_done", "✓ Validierung abgeschlossen", "done");
      recordScanLog("Validierung abgeschlossen");
      // ctrlBtn Reset – kein textContent override
      closeScanLogPopup(1800);

      // ── Validierungshistorie speichern ──────────────────────
      _saveValidationHistory(results);
      // ── OData Mini-Dashboard aktualisieren nach Scan ───
      setTimeout(function() {
        var matnr = window._sapCurrentAutoScanMatnr;
        if (matnr && matnr !== "–" && window.SAPVollstaendigkeit && window.SAPVollstaendigkeit.runMiniDashboard) {
          window.SAPVollstaendigkeit.runMiniDashboard(matnr);
        }
      }, 500);
      // ── Scan-Log Echtzeit-Farb-Coding ──────────────────────
      _applyScanLogColors(results);
      // ── Excel-Abgleich & Compare-Mode: alle Felder in History speichern ──
      if (localStorage.getItem("sapExcelOnlyMode") === "1" || localStorage.getItem("sapCompareMode") === "1") {
        try {
          var _ecCache = (window.SAPValidation && window.SAPValidation.cache) || {};
          var _ecFields = {};
          Object.keys(_ecCache).forEach(function(k) {
            if (k === "__scanStats") return;
            _ecFields[k] = { name: _resolveFieldName(k), val: _ecCache[k] };
          });
          // Checkbox-Felder: aria-checked auslesen (nicht im Cache)
          var _checkboxIds = [
            { id: "M0:46:1:2B272:2::1:2", name: "Erw. Planung aktiv" },
            { id: "M0:46:1:2B284:2::4:1", name: "Herkunft Material"  }
          ];
          _checkboxIds.forEach(function(cb) {
            var el = document.getElementById(cb.id);
            if (!el) {
              document.querySelectorAll("iframe").forEach(function(f) {
                try { if (!el) el = f.contentDocument.getElementById(cb.id); } catch(e) {}
              });
            }
            if (el) {
              _ecFields[cb.id] = { name: cb.name, val: el.getAttribute("aria-checked") === "true" ? "X" : "" };
            }
          });
          // Werk aus window-Variable lesen, Fallback auf localStorage (überlebt Page-Reload)
          var _ecWerk = window._sapCurrentScanWerk
                     || localStorage.getItem("sapCurrentScanWerk")
                     || null;
          var _ecEntry = {
            matnr: window._sapCurrentAutoScanMatnr || "?",
            werk: _ecWerk,
            errors: 0, warnings: 0, ok: true,
            violations: [], fields: _ecFields,
            stats: _ecCache.__scanStats || null, ts: Date.now()
          };
          chrome.storage.local.get("sapWizardValidationHistory", function(res) {
            var hist = (res && res.sapWizardValidationHistory) ? res.sapWizardValidationHistory : [];
            hist.unshift(_ecEntry);
            if (hist.length > 200) hist = hist.slice(0, 200);
            var obj = {}; obj.sapWizardValidationHistory = hist;
            chrome.storage.local.set(obj);
          });
        } catch(e) {}
      }

      // Batch-Queue: Ergebnis speichern
      try {
        var batchRaw = localStorage.getItem("sapBatchResults");
        var batchResults = batchRaw ? JSON.parse(batchRaw) : [];
        var curMatnr = (window._sapCurrentAutoScanMatnr || "?");
        var errors = results.filter(function(r){ return r.severity === "error"; }).length;
        var warnings = results.filter(function(r){ return r.severity === "warning"; }).length;
        // Feldwerte aus Cache für Detailansicht
        var cache = (window.SAPValidation && window.SAPValidation.cache) || {};
        var fieldValues = {};
        Object.keys(cache).forEach(function(k) {
          if (k === "__scanStats") return;
          var name = _resolveFieldName(k);
          fieldValues[k] = { name: name, val: cache[k] };
        });
        var stats = cache.__scanStats || null;
        batchResults.push({
          matnr: curMatnr,
          errors: errors, warnings: warnings,
          ok: errors === 0 && warnings === 0,
          violations: results.filter(function(r){ return r.severity !== "ok" && r.severity !== "skipped"; })
            .map(function(r){ return (r.ruleName || r.ruleId) + ": " + (r.actualValue || "(leer)"); }),
          fields: fieldValues,
          stats: stats
        });
        localStorage.setItem("sapBatchResults", JSON.stringify(batchResults));
      } catch(e) {}

      // Nächstes Material starten
      setTimeout(function() {
        try {
          var queueRaw = localStorage.getItem("sapBatchQueue");
          var queue = queueRaw ? JSON.parse(queueRaw) : [];
          if (queue.length > 0) {
            var nextItem = _parseQueueItem(queue.shift());
            localStorage.setItem("sapBatchQueue", JSON.stringify(queue));
            localStorage.setItem("sapBatchCurrentMatnr", nextItem.matnr);
            if (nextItem.werk) localStorage.setItem("sapCompareWerk", nextItem.werk);
                if (localStorage.getItem("sapBatchAborted") === "1") return;
            pressF3AndFillNextMaterial(nextItem.matnr, nextItem.werk);
          } else {
            localStorage.removeItem("sapBatchQueue");
            localStorage.setItem("sapBatchDone", String(Date.now()));
              }
        } catch(e) { console.error("SAP Batch error:", e); }
      }, 800);
    };

    SAPValidation.run(_instrBox);
  }


  // ── F3 drücken → zurück zur Einstiegsseite → nächstes Material füllen ────────────
  // Statt location.replace (kompletter Seitenneulad mit Race-Conditions) nutzen wir
  // den SAP-internen F3/Zurück-Button um im selben Tab/Window zu bleiben.

  // ============================================================
  // MEHRFACH-SCAN PANEL
  // ============================================================


  // ============================================================
  // BATCH SCAN PANEL (from sap-wizard-batch.js)
  // ============================================================
  function openBatchScanPanel() {
    var existing = document.getElementById("sapBatchPanel");
    if (existing) { existing.remove(); return; }

    var panel = document.createElement("div");
    panel.id = "sapBatchPanel";
    panel.style.cssText = [
      "position:fixed", "top:60px", "left:50%", "transform:translateX(-50%)",
      "width:420px", "max-height:80vh", "overflow-y:auto",
      "background:linear-gradient(160deg,#0a1628 0%,#0b1e38 55%,#070f1e 100%)", "border:1.5px solid rgba(0,255,200,0.35)", "border-radius:12px",
      "box-shadow:0 0 0 1px rgba(0,255,200,0.08),0 0 20px rgba(0,255,200,0.18),0 0 60px rgba(0,255,200,0.08),0 8px 40px rgba(0,0,0,0.75)", "z-index:2147483647",
      "font-family:system-ui,sans-serif", "font-size:13px", "color:#c8f5ed"
    ].join(";");

    // Header
    var hdr = document.createElement("div");
hdr.style.cssText = "padding:10px 16px;border-bottom:1px solid rgba(0,255,200,0.12);display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#0a1628,#0b1e38);border-radius:12px 12px 0 0;cursor:grab";
    var title = document.createElement("strong");
    title.textContent = "📋 Mehrfach-Scan";
    title.style.fontSize = "14px";
    var closeBtn = document.createElement("button");
    closeBtn.textContent = "✕";
    closeBtn.style.cssText = "background:none;border:none;color:#aaa;cursor:pointer;font-size:18px;line-height:1";
    closeBtn.onclick = function() { panel.remove(); };
    var batchGrip = document.createElement("div");
    batchGrip.style.cssText = "display:flex;gap:3px;align-items:center;margin-right:8px;cursor:grab";
    for (var _bg=0; _bg<6; _bg++) {
      var bgl = document.createElement("div");
      bgl.style.cssText = "width:3px;height:" + (_bg===2||_bg===3?"16":"12") + "px;border-radius:2px;background:rgba(0,255,200,0.25);box-shadow:0 0 4px rgba(0,255,200,0.3)";
      batchGrip.appendChild(bgl);
    }
    hdr.appendChild(batchGrip);
    hdr.appendChild(title); hdr.appendChild(closeBtn);

    // Body
    var body = document.createElement("div");
    body.style.padding = "14px 16px";

    var lbl = document.createElement("div");
    lbl.style.cssText = "font-size:11px;color:#aaa;margin-bottom:6px";
    lbl.innerHTML = "Materialnummern (eine pro Zeile oder Bereich mit <code style='color:#4fc3f7'>-</code>):";

    var textarea = document.createElement("textarea");
    textarea.id = "sapBatchTextarea";
    textarea.placeholder = "10001039\n10001040\n65001180\n10001440 - 10001450";
    textarea.style.cssText = [
      "width:100%", "height:120px", "padding:8px", "font-size:12px",
      "background:#0d1b2a", "border:1px solid #444", "border-radius:6px",
      "color:#e0e0e0", "resize:vertical", "box-sizing:border-box",
      "font-family:monospace"
    ].join(";");

    var startBtn = document.createElement("button");
    startBtn.textContent = "🚀 Scan starten";
    startBtn.style.cssText = [
      "width:100%", "margin-top:10px", "padding:8px", "font-size:13px",
      "font-weight:600", "background:#0f3460", "border:1px solid #4fc3f7",
      "border-radius:6px", "color:#4fc3f7", "cursor:pointer"
    ].join(";");

    var resultsDiv = document.createElement("div");
    resultsDiv.id = "sapBatchResultsDiv";
    resultsDiv.style.marginTop = "12px";

    // Bereichs-Parser: "10001440 - 10001450" → ["10001440","10001441",...,"10001450"]
    function parseBatchInput(raw) {
      var result = [];
      var lines = raw.split(/\n/).map(function(l){ return l.trim(); }).filter(Boolean);
      lines.forEach(function(line) {
        var rangeMatch = line.match(/^(\d+)\s*-\s*(\d+)$/);
        if (rangeMatch) {
          var from = parseInt(rangeMatch[1], 10);
          var to   = parseInt(rangeMatch[2], 10);
          if (from > to) { var tmp = from; from = to; to = tmp; } // swap falls verkehrt herum
          var len = Math.max(rangeMatch[1].length, rangeMatch[2].length); // führende Nullen beibehalten
          for (var n = from; n <= to; n++) {
            result.push(String(n).padStart ? String(n).padStart(len, "0") : String(n));
          }
        } else {
          result.push(line);
        }
      });
      return result;
    }

    // Abbrechen-Button (initial versteckt)
    var abortBtn = document.createElement("button");
    abortBtn.textContent = "⛔ Abbrechen";
    abortBtn.style.cssText = [
      "width:100%", "margin-top:6px", "padding:7px", "font-size:12px",
      "font-weight:600", "background:#3a0a0a", "border:1px solid #ef4444",
      "border-radius:6px", "color:#ef4444", "cursor:pointer", "display:none"
    ].join(";");
    body.appendChild(abortBtn);

    // Fortschritts-Box (initial versteckt)
    var progressBox = document.createElement("div");
    progressBox.id = "sapBatchProgressBox";
    progressBox.style.cssText = [
      "display:none", "margin-top:10px", "padding:10px 12px",
      "background:#0d1b2a", "border:1px solid #1e3a5f", "border-radius:8px"
    ].join(";");
    body.appendChild(progressBox);

    var _pollInterval = null;

    function stopBatch(reason) {
      if (_pollInterval) { clearInterval(_pollInterval); _pollInterval = null; }
      if (typeof window._sapWatchdogCancel === "function") window._sapWatchdogCancel();
      // PackSpec-Queue im background.js abbrechen
      chrome.runtime.sendMessage({ type: "cancelPackSpecQueue" });
      try {
        localStorage.removeItem("sapBatchQueue");
        localStorage.removeItem("sapBatchPanelState");
        localStorage.setItem("sapBatchAborted", "1");
      } catch(e) {}
      startBtn.disabled = false;
      startBtn.textContent = "🚀 Scan starten";
      textarea.readOnly = false;
      textarea.style.opacity = "1";
      abortBtn.style.display = "none";
      progressBox.style.display = "none";
      if (reason) {
        var msg = document.createElement("div");
        msg.style.cssText = "color:#ef4444;font-size:12px;margin-top:8px;padding:6px 8px;background:rgba(239,68,68,0.1);border-radius:5px;border-left:3px solid #ef4444";
        msg.textContent = reason;
        resultsDiv.insertBefore(msg, resultsDiv.firstChild);
      }
    }

    abortBtn.onclick = function() {
      stopBatch("⛔ Scan abgebrochen.");
      // Zeige bisherige Ergebnisse
      var raw = localStorage.getItem("sapBatchResults");
      if (raw && JSON.parse(raw).length > 0) renderBatchResults(resultsDiv, null);
    };

    function renderProgressBox(done, total, currentMatnr, watchdogMatnr) {
      var pct = total > 0 ? Math.round((done / total) * 100) : 0;
      var results = [];
      try { results = JSON.parse(localStorage.getItem("sapBatchResults") || "[]"); } catch(e) {}
      var okCount  = results.filter(function(r){ return r.ok; }).length;
      var errCount = results.filter(function(r){ return !r.ok; }).length;
      var wdNote   = watchdogMatnr
        ? "<div style='margin-top:6px;padding:4px 8px;background:rgba(245,158,11,0.12);border-left:2px solid #f59e0b;border-radius:3px;font-size:10px;color:#f59e0b'>⚠ Watchdog: <strong>" + watchdogMatnr + "</strong> hat Timeout – übersprungen</div>"
        : "";
      progressBox.innerHTML =
        // Fortschrittsbalken
        "<div style='display:flex;align-items:center;gap:8px;margin-bottom:8px'>" +
          "<div style='flex:1;background:#0a0f1a;border-radius:4px;height:8px;overflow:hidden;border:1px solid #1e3a5f'>" +
            "<div style='height:100%;width:" + pct + "%;background:linear-gradient(90deg,#3b82f6,#06b6d4);border-radius:4px;transition:width 0.4s'></div>" +
          "</div>" +
          "<span style='font-size:11px;color:#4fc3f7;font-weight:700;flex-shrink:0'>" + pct + "%</span>" +
        "</div>" +
        // Zähler-Zeile
        "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px'>" +
          "<span style='font-size:11px;color:#888'>" + done + " / " + total + " gescannt</span>" +
          "<span style='font-size:11px'>" +
            "<span style='color:#69f0ae;font-weight:700'>✓ " + okCount + "</span>" +
            " &nbsp;<span style='color:#ef4444;font-weight:700'>✗ " + errCount + "</span>" +
          "</span>" +
        "</div>" +
        // Aktuelles Material
        (currentMatnr
          ? "<div style='display:flex;align-items:center;gap:6px;font-size:11px;color:#aaa'>" +
              "<span style='animation:sapWizardPulse 1s infinite;color:#4fc3f7'>◈</span>" +
              "<span>Scanne: <strong style='color:#e0e0e0;font-family:monospace'>" + currentMatnr + "</strong></span>" +
            "</div>"
          : "") +
        wdNote;
    }

    startBtn.onclick = function() {
      var lines = parseBatchInput(textarea.value);
      if (lines.length === 0) { textarea.focus(); return; }

      // Reset
      try {
        localStorage.removeItem("sapBatchResults");
        localStorage.removeItem("sapBatchDone");
        localStorage.removeItem("sapBatchAborted");
        localStorage.removeItem("sapBatchCurrentMatnr");
        localStorage.removeItem("sapBatchWatchdog");
      } catch(e) {}

      resultsDiv.innerHTML = "";
      startBtn.disabled = true;
      startBtn.textContent = "⏳ Läuft…";
      abortBtn.style.display = "block";
      progressBox.style.display = "block";
      textarea.readOnly = true;
      textarea.style.opacity = "0.5";
      renderProgressBox(0, lines.length, lines[0], null);

      var first = lines[0];
      var queue = lines.slice(1);
      var totalCount = lines.length;
      try {
        localStorage.setItem("sapBatchQueue", JSON.stringify(queue));
        localStorage.setItem("sapBatchTotal", String(totalCount));
        localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: first, ts: Date.now() }));
        localStorage.setItem("sapBatchCurrentMatnr", first);
        // ── Save panel state for restore after navigation ──────
        localStorage.setItem("sapBatchPanelState", JSON.stringify({
          input: textarea.value,
          total: totalCount,
          panelLeft: panel.style.left || "",
          panelTop:  panel.style.top  || ""
        }));
      } catch(e) {}

      chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM03_PATH });

      _startPollInterval(totalCount);
    };

    // Zentraler Abschluss-Handler (von Polling UND storage-Event genutzt)
    var _batchDoneHandled = false;
    function _handleBatchDone(totalCount) {
      if (_batchDoneHandled) return;
      _batchDoneHandled = true;
      if (_pollInterval) { clearInterval(_pollInterval); _pollInterval = null; }
      window.removeEventListener("storage", _storageHandler);
      startBtn.disabled = false;
      startBtn.textContent = "🚀 Scan starten";
      textarea.readOnly = false;
      textarea.style.opacity = "1";
      abortBtn.style.display = "none";
      progressBox.style.display = "none";
      renderBatchResults(resultsDiv, totalCount);
      setTimeout(function() {
        localStorage.removeItem("sapBatchDone");
        localStorage.removeItem("sapBatchTotal");
        localStorage.removeItem("sapBatchCurrentMatnr");
        localStorage.removeItem("sapBatchWatchdog");
        localStorage.removeItem("sapBatchPanelState");
      }, 1500);
    }

    // storage-Event: feuert sofort im Panel-Tab wenn Scan-Tab sapBatchDone setzt
    // (native Cross-Tab-Kommunikation – kein Polling-Delay)
    var _storageHandler = null;

    function _startPollInterval(totalCount) {
      _batchDoneHandled = false;
      if (_pollInterval) { clearInterval(_pollInterval); _pollInterval = null; }
      if (_storageHandler) { window.removeEventListener("storage", _storageHandler); }

      // Sofort prüfen – falls sapBatchDone bereits gesetzt (z.B. Scan war sehr schnell)
      if (localStorage.getItem("sapBatchDone")) {
        _handleBatchDone(totalCount);
        return;
      }

      // Native storage-Event: Panel-Tab erfährt sofort von Änderungen im Scan-Tab
      _storageHandler = function(e) {
        if (e.key === "sapBatchDone" && e.newValue) {
          _handleBatchDone(totalCount);
        }
        if (e.key === "sapBatchAborted" && e.newValue === "1") {
          stopBatch(null);
          localStorage.removeItem("sapBatchPanelState");
          window.removeEventListener("storage", _storageHandler);
        }
        // Fortschritt live updaten wenn neues Ergebnis reinkommt
        if (e.key === "sapBatchResults" && e.newValue) {
          try {
            var done = JSON.parse(e.newValue).length;
            var total2 = parseInt(localStorage.getItem("sapBatchTotal") || totalCount);
            var currentMatnr = localStorage.getItem("sapBatchCurrentMatnr") || "";
            renderProgressBox(done, total2, currentMatnr, null);
          } catch(ex) {}
        }
        if (e.key === "sapBatchCurrentMatnr" && e.newValue) {
          try {
            var raw = localStorage.getItem("sapBatchResults");
            var done2 = raw ? JSON.parse(raw).length : 0;
            var total3 = parseInt(localStorage.getItem("sapBatchTotal") || totalCount);
            renderProgressBox(done2, total3, e.newValue, null);
          } catch(ex) {}
        }
      };
      window.addEventListener("storage", _storageHandler);

      // Fallback-Polling (800ms) für den Fall dass storage-Event nicht feuert
      // (z.B. wenn Panel-Tab und Scan-Tab derselbe Tab sind)
      _pollInterval = setInterval(function() {
        try {
          if (localStorage.getItem("sapBatchAborted") === "1") {
            stopBatch(null);
            localStorage.removeItem("sapBatchPanelState");
            window.removeEventListener("storage", _storageHandler);
            clearInterval(_pollInterval); _pollInterval = null;
            return;
          }
          var doneTs = localStorage.getItem("sapBatchDone");
          if (doneTs) {
            _handleBatchDone(totalCount);
          } else {
            var raw = localStorage.getItem("sapBatchResults");
            var done = raw ? JSON.parse(raw).length : 0;
            var total2 = parseInt(localStorage.getItem("sapBatchTotal") || totalCount);
            var currentMatnr = localStorage.getItem("sapBatchCurrentMatnr") || "";
            var watchdogMatnr = localStorage.getItem("sapBatchWatchdog") || null;
            renderProgressBox(done, total2, currentMatnr, watchdogMatnr);
            if (watchdogMatnr) setTimeout(function(){ localStorage.removeItem("sapBatchWatchdog"); }, 4000);
          }
        } catch(e) {}
      }, 800);
    }

    // MDM Workflow Import
    var workflowBtn = document.createElement("button");
    workflowBtn.id = "sapWorkflowImportBtn";
    workflowBtn.style.cssText = [
      "width:100%", "margin-bottom:8px", "padding:6px", "font-size:11px",
      "font-weight:600", "background:#0a2a1a", "border:1px solid rgba(0,255,200,0.4)",
      "border-radius:6px", "color:#00ffc8", "cursor:pointer"
    ].join(";");

    function _refreshWorkflowBtn() {
      chrome.storage.local.get("mdmCollectedMatnrs", function(d) {
        var nums = d.mdmCollectedMatnrs;
        if (nums && nums.length > 0) {
          workflowBtn.textContent = "\uD83D\uDCE5 " + nums.length + " Nummern aus MDM-Workflow laden";
          workflowBtn.style.color = "#00ffc8";
          workflowBtn.style.opacity = "1";
          workflowBtn.disabled = false;
        } else {
          workflowBtn.textContent = "\uD83D\uDCE5 Kein MDM-Workflow Import verfuegbar";
          workflowBtn.style.color = "#4a5568";
          workflowBtn.style.opacity = "0.5";
          workflowBtn.disabled = true;
        }
      });
    }
    _refreshWorkflowBtn();

    workflowBtn.addEventListener("click", function() {
      chrome.storage.local.get("mdmCollectedMatnrs", function(d) {
        var nums = d.mdmCollectedMatnrs;
        if (!nums || nums.length === 0) return;
        var existing = textarea.value.trim();
        var joined = nums.join("\n");
        textarea.value = existing ? existing + "\n" + joined : joined;
        chrome.storage.local.remove("mdmCollectedMatnrs");
        workflowBtn.textContent = "\u2713 " + nums.length + " Nummern geladen";
        workflowBtn.style.color = "#4ade80";
        setTimeout(function() { _refreshWorkflowBtn(); }, 2000);
        textarea.focus();
      });
    });

    body.appendChild(lbl);
    body.appendChild(workflowBtn);
    body.appendChild(textarea);
    body.appendChild(startBtn);
    body.appendChild(resultsDiv);
    panel.appendChild(hdr);
    panel.appendChild(body);
    document.body.appendChild(panel);

    // Draggable
    makeDraggable(panel, hdr);

    // ── Auto-Restore: Scan läuft noch (nach Navigation) ──────
    try {
      var panelStateRaw = localStorage.getItem("sapBatchPanelState");
      var isRunning = localStorage.getItem("sapBatchQueue") !== null ||
                      localStorage.getItem("sapBatchCurrentMatnr") !== null;
      var isDone    = localStorage.getItem("sapBatchDone") !== null;
      var isAborted = localStorage.getItem("sapBatchAborted") === "1";

      if (panelStateRaw && isRunning && !isDone && !isAborted) {
        var ps = JSON.parse(panelStateRaw);
        // Input wiederherstellen
        if (ps.input) { textarea.value = ps.input; textarea.readOnly = true; textarea.style.opacity = "0.5"; }
        // Panel-Position wiederherstellen
        if (ps.panelLeft) { panel.style.left = ps.panelLeft; panel.dataset.dragReady = "1"; }
        if (ps.panelTop)  { panel.style.top  = ps.panelTop; }
        if (ps.panelLeft || ps.panelTop) { panel.style.transform = "none"; }
        // UI in Scan-Modus versetzen
        startBtn.disabled = true;
        startBtn.textContent = "⏳ Läuft…";
        abortBtn.style.display = "block";
        progressBox.style.display = "block";
        var restoredTotal = ps.total || parseInt(localStorage.getItem("sapBatchTotal") || "0");
        var restoredDone  = 0;
        try { restoredDone = JSON.parse(localStorage.getItem("sapBatchResults") || "[]").length; } catch(e2) {}
        var restoredCurrent = localStorage.getItem("sapBatchCurrentMatnr") || "";
        renderProgressBox(restoredDone, restoredTotal, restoredCurrent, null);
        // Poll-Interval neu starten
        _startPollInterval(restoredTotal);
      } else if (isDone) {
        // Scan ist fertig aber Panel wurde neu geöffnet – Ergebnisse direkt zeigen
        renderBatchResults(resultsDiv, null);
        setTimeout(function() {
          localStorage.removeItem("sapBatchDone");
          localStorage.removeItem("sapBatchTotal");
          localStorage.removeItem("sapBatchCurrentMatnr");
          localStorage.removeItem("sapBatchWatchdog");
          localStorage.removeItem("sapBatchPanelState");
        }, 1500);
      } else if (!isRunning) {
        // Kein aktiver Scan – bisherige Ergebnisse anzeigen falls vorhanden
        var raw = localStorage.getItem("sapBatchResults");
        if (raw) renderBatchResults(resultsDiv, null);
      }
    } catch(e) {}
  }

  function renderBatchResults(container, expectedCount) {
    try {
      var raw = localStorage.getItem("sapBatchResults");
      if (!raw) { container.innerHTML = "<div style='color:#666;font-size:12px'>Keine Ergebnisse.</div>"; return; }
      var results = JSON.parse(raw);
      var okList      = results.filter(function(r){ return !r.skipped && r.ok; });
      var errList     = results.filter(function(r){ return !r.skipped && !r.ok; });
      var skippedList = results.filter(function(r){ return r.skipped; });

      container.innerHTML = "";

      // Zusammenfassung
      var summary = document.createElement("div");
      summary.style.cssText = "margin-bottom:8px;font-size:12px;color:#aaa;display:flex;gap:12px;align-items:center;flex-wrap:wrap";
      summary.innerHTML = "✅ <strong style='color:#69f0ae'>" + okList.length + " OK</strong>"
        + " &nbsp;❌ <strong style='color:#ef4444'>" + errList.length + " Fehler</strong>"
        + (skippedList.length ? " &nbsp;⚠️ <strong style='color:#f59e0b'>" + skippedList.length + " Übersprungen</strong>" : "")
        + (expectedCount && results.length < expectedCount
          ? " &nbsp;<span style='color:#888'>(noch " + (expectedCount - results.length) + " ausstehend)</span>" : "");
      container.appendChild(summary);

      // Hilfsfunktion: Material-Zeile bauen
      function makeRow(r) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "border:1px solid #1a1a3e;border-radius:5px;margin-bottom:5px;overflow:hidden";

        var hdr = document.createElement("div");
        hdr.style.cssText = "display:flex;align-items:center;gap:8px;padding:5px 8px;cursor:pointer;background:#0d1117;user-select:none";

        var statusIcon = r.skipped ? "⚠️" : (r.ok ? "✅" : "❌");
        var matnrEl = document.createElement("span");
        matnrEl.style.cssText = "font-family:monospace;font-size:12px;color:#4fc3f7;font-weight:700;flex:1";
        matnrEl.textContent = r.matnr;
        var statusEl = document.createElement("span");
        statusEl.textContent = statusIcon;
        var violEl = document.createElement("span");
        violEl.style.cssText = "font-size:10px;flex:2;color:" + (r.skipped ? "#f59e0b" : r.ok ? "#69f0ae" : "#ef4444");
        violEl.textContent = r.skipped
          ? ("Übersprungen: " + (r.skipReason || "unbekannt"))
          : (r.ok ? "Alle Regeln erfüllt" : (r.violations || []).join(" · "));
        var statsEl = document.createElement("span");
        statsEl.style.cssText = "font-size:10px;color:#444";
        if (r.stats) statsEl.textContent = r.stats.fields + " Felder · " + (r.stats.ms/1000).toFixed(1) + "s";
        var arrow = document.createElement("span");
        arrow.style.cssText = "color:#444;font-size:10px;flex-shrink:0";
        arrow.textContent = "▶";
        hdr.appendChild(statusEl); hdr.appendChild(matnrEl); hdr.appendChild(violEl);
        hdr.appendChild(statsEl); hdr.appendChild(arrow);

        var detail = document.createElement("div");
        detail.style.cssText = "display:none;padding:6px 8px;background:#0a0f1a;border-top:1px solid #1a1a3e";

        if (r.skipped) {
          var skipMsg = document.createElement("div");
          skipMsg.style.cssText = "font-size:11px;color:#f59e0b;padding:4px 0";
          skipMsg.textContent = "SAP-Meldung: " + (r.skipReason || "–");
          detail.appendChild(skipMsg);
        } else if (r.fields) {
          var table = document.createElement("table");
          table.style.cssText = "width:100%;border-collapse:collapse;font-size:11px";
          Object.keys(r.fields).forEach(function(k) {
            var f = r.fields[k];
            var isEmpty = (f.val === null || f.val === "" || f.val === undefined);
            var tr = document.createElement("tr");
            tr.style.cssText = "border-bottom:1px solid #0d1117";
            var td1 = document.createElement("td");
            td1.style.cssText = "padding:2px 6px;color:#555;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
            td1.title = k; td1.textContent = f.name || k;
            var td2 = document.createElement("td");
            td2.style.cssText = "padding:2px 6px;font-family:monospace;font-weight:700;text-align:right;" +
              (isEmpty ? "color:#ef5350" : "color:#69f0ae");
            td2.textContent = isEmpty ? "(leer)" : f.val;
            tr.appendChild(td1); tr.appendChild(td2);
            table.appendChild(tr);
          });
          detail.appendChild(table);
        }

        var open = false;
        hdr.addEventListener("click", function() {
          open = !open;
          detail.style.display = open ? "block" : "none";
          arrow.textContent = open ? "▼" : "▶";
        });
        wrap.appendChild(hdr); wrap.appendChild(detail);
        return wrap;
      }

      // Fehler-Sektion
      if (errList.length > 0) {
        var errHdr = document.createElement("div");
        errHdr.style.cssText = "font-size:10px;color:#ef4444;font-weight:700;letter-spacing:0.05em;margin:6px 0 3px";
        errHdr.textContent = "❌ FEHLER";
        container.appendChild(errHdr);
        errList.forEach(function(r) { container.appendChild(makeRow(r)); });
      }

      // Übersprungen-Sektion
      if (skippedList.length > 0) {
        var skipHdr = document.createElement("div");
        skipHdr.style.cssText = "font-size:10px;color:#f59e0b;font-weight:700;letter-spacing:0.05em;margin:6px 0 3px";
        skipHdr.textContent = "⚠️ ÜBERSPRUNGEN";
        container.appendChild(skipHdr);
        skippedList.forEach(function(r) { container.appendChild(makeRow(r)); });
      }

      // OK-Sektion
      if (okList.length > 0) {
        var okHdr = document.createElement("div");
        okHdr.style.cssText = "font-size:10px;color:#69f0ae;font-weight:700;letter-spacing:0.05em;margin:6px 0 3px";
        okHdr.textContent = "✅ OK";
        container.appendChild(okHdr);
        okList.forEach(function(r) { container.appendChild(makeRow(r)); });
      }

    } catch(e) {
      container.innerHTML = "<div style='color:#ef4444;font-size:12px'>Fehler: " + e.message + "</div>";
    }
  }

  // ============================================================
  // VALIDIERUNGSHISTORIE


  // ============================================================
  // VALIDIERUNGSHISTORIE
  // ============================================================
  const _HIST_KEY = "sapWizardValidationHistory";
  const _HIST_MAX = 20;


  // ============================================================
  // VALIDIERUNGSHISTORIE (from sap-wizard-history.js)
  // ============================================================
  function _saveValidationHistory(results) {
    try {
      var cache    = (window.SAPValidation && window.SAPValidation.cache) || {};
      var stats    = cache.__scanStats || null;
      var errors   = results.filter(function(r){ return r.severity === "error"; }).length;
      var warnings = results.filter(function(r){ return r.severity === "warning"; }).length;
      var fieldValues = {};
      Object.keys(cache).forEach(function(k) {
        if (k === "__scanStats") return;
        var name = _resolveFieldName(k);
        fieldValues[k] = { name: name, val: cache[k] };
      });
      var entry = {
        ts:       Date.now(),
        matnr:    window._sapCurrentAutoScanMatnr || "–",
        errors:   errors, warnings: warnings,
        ok:       errors === 0 && warnings === 0,
        violations: results
          .filter(function(r){ return r.severity !== "ok" && r.severity !== "skipped"; })
          .map(function(r){ return (r.ruleName || r.ruleId) + ": " + (r.actualValue || "(leer)"); }),
        fields: fieldValues, stats: stats
      };
      chrome.storage.local.get(_HIST_KEY, function(res) {
        var hist = (res && res[_HIST_KEY]) ? res[_HIST_KEY] : [];
        hist.unshift(entry);
        if (hist.length > _HIST_MAX) hist = hist.slice(0, _HIST_MAX);
        var obj = {}; obj[_HIST_KEY] = hist;
        chrome.storage.local.set(obj);
        _updateHistoryBadge(hist);
      });
    } catch(e) {}
  }

  function _updateHistoryBadge(hist) {
    var btn = document.getElementById("sapHistoryBtn");
    if (!btn || !hist || hist.length === 0) return;
    var last = hist[0];
    var n = (last.errors || 0) + (last.warnings || 0);
    var label = last.ok ? (hist.length + " Einträge ✓") : (hist.length + " Einträge (" + n + "⚠)");
    btn.textContent = label;
    // Farbe bleibt immer im blauen Design
    btn.style.borderColor = "";
    btn.style.color = "";
  }

  function openHistoryPanel() {
    var existing = document.getElementById("sapHistoryPanel");
    if (existing) { existing.remove(); return; }
    var panel = document.createElement("div");
    panel.id = "sapHistoryPanel";
    panel.style.cssText = [
      "position:fixed","top:60px","left:50%","transform:translateX(-50%)",
      "width:460px","max-height:82vh","overflow:hidden",
      "background:linear-gradient(160deg,#0a1628 0%,#0b1e38 55%,#070f1e 100%)","border:1.5px solid rgba(0,255,200,0.35)","border-radius:12px",
      "box-shadow:0 0 0 1px rgba(0,255,200,0.08),0 0 20px rgba(0,255,200,0.18),0 0 60px rgba(0,255,200,0.08),0 8px 40px rgba(0,0,0,0.75)",
      "z-index:2147483647","font-family:system-ui,sans-serif",
      "font-size:13px","color:#c8f5ed","display:flex","flex-direction:column"
    ].join(";");
    var hdr = document.createElement("div");
    hdr.style.cssText = "padding:10px 16px;border-bottom:1px solid rgba(0,255,200,0.12);display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#0a1628,#0b1e38);border-radius:12px 12px 0 0;flex-shrink:0;cursor:grab";
    var titleEl = document.createElement("div");
    titleEl.style.cssText = "font-size:13px;font-weight:700;color:#4fc3f7";
    titleEl.textContent = "🕘 Validierungshistorie";
    var hdrRight = document.createElement("div");
    hdrRight.style.cssText = "display:flex;gap:8px;align-items:center";
    var clearBtn2 = document.createElement("button");
    clearBtn2.textContent = "🗑 Leeren";
    clearBtn2.style.cssText = "background:none;border:1px solid #ef444440;border-radius:5px;color:#ef4444;cursor:pointer;font-size:11px;padding:3px 8px;opacity:0.7";
    clearBtn2.onmouseenter = function(){ clearBtn2.style.opacity="1"; };
    clearBtn2.onmouseleave = function(){ clearBtn2.style.opacity="0.7"; };
    clearBtn2.onclick = function() {
      chrome.storage.local.remove(_HIST_KEY); panel.remove();
      var hb = document.getElementById("sapHistoryBtn");
      if (hb) { hb.textContent = "🕘 Scan-Historie"; hb.style.borderColor = "rgba(100,116,139,0.4)"; hb.style.color = "#94a3b8"; }
    };
    var closeBtn2 = document.createElement("button");
    closeBtn2.textContent = "✕";
    closeBtn2.style.cssText = "background:none;border:none;color:#555;cursor:pointer;font-size:16px;line-height:1;padding:0";
    closeBtn2.onclick = function() { panel.remove(); };
    hdrRight.appendChild(clearBtn2); hdrRight.appendChild(closeBtn2);
    hdr.appendChild(titleEl); hdr.appendChild(hdrRight);
    var body = document.createElement("div");
    body.style.cssText = "overflow-y:auto;flex:1;padding:10px 12px 14px";
    panel.appendChild(hdr); panel.appendChild(body);
    document.body.appendChild(panel);
    makeDraggable(panel, hdr);

    chrome.storage.local.get(_HIST_KEY, function(res) {
      var hist = (res && res[_HIST_KEY]) ? res[_HIST_KEY] : [];
      if (hist.length === 0) {
        body.innerHTML = "<div style='color:#555;font-size:12px;text-align:center;padding:28px'>Noch keine Scans gespeichert.</div>";
        return;
      }
      hist.forEach(function(entry) {
        var wrap = document.createElement("div");
        var bc = entry.ok ? "#1a3a1a" : "#3a1a1a";
        wrap.style.cssText = "border:1px solid " + bc + ";border-radius:8px;margin-bottom:7px;overflow:hidden";
        var rowHdr = document.createElement("div");
        rowHdr.style.cssText = "display:flex;align-items:center;gap:8px;padding:7px 10px;cursor:pointer;background:" + (entry.ok ? "#0a1a0a" : "#160808") + ";user-select:none";
        var dot = document.createElement("span");
        dot.style.cssText = "width:8px;height:8px;border-radius:50%;flex-shrink:0;background:" + (entry.ok ? "#4ade80" : (entry.errors===0 ? "#fbbf24" : "#f87171"));
        var d = new Date(entry.ts);
        var timeEl = document.createElement("span");
        timeEl.style.cssText = "font-size:10px;color:#555;font-family:monospace;flex-shrink:0";
        timeEl.textContent = d.toLocaleDateString("de-CH") + " " + d.toLocaleTimeString("de-CH",{hour:"2-digit",minute:"2-digit"});
        var matnrEl = document.createElement("span");
        matnrEl.style.cssText = "font-family:monospace;font-size:12px;color:#4fc3f7;font-weight:700;flex:1";
        matnrEl.textContent = entry.matnr;
        var sumEl = document.createElement("span");
        sumEl.style.cssText = "font-size:10px;flex-shrink:0";
        if (entry.ok) { sumEl.innerHTML = "<span style='color:#4ade80'>✓ OK</span>"; }
        else {
          var pts = [];
          if (entry.errors>0)   pts.push("<span style='color:#f87171'>✖ " + entry.errors + "</span>");
          if (entry.warnings>0) pts.push("<span style='color:#fbbf24'>⚠ " + entry.warnings + "</span>");
          sumEl.innerHTML = pts.join(" ");
        }
        var arrow = document.createElement("span");
        arrow.style.cssText = "color:#444;font-size:10px;flex-shrink:0;margin-left:2px";
        arrow.textContent = "▶";
        rowHdr.appendChild(dot); rowHdr.appendChild(timeEl);
        rowHdr.appendChild(matnrEl); rowHdr.appendChild(sumEl); rowHdr.appendChild(arrow);
        var detail = document.createElement("div");
        detail.style.cssText = "display:none;padding:8px 10px;background:#050b12;border-top:1px solid " + bc;
        if (entry.violations && entry.violations.length > 0) {
          var vt = document.createElement("div");
          vt.style.cssText = "font-size:10px;color:#666;margin-bottom:4px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em";
          vt.textContent = "Abweichungen"; detail.appendChild(vt);
          entry.violations.forEach(function(v) {
            var vr = document.createElement("div");
            vr.style.cssText = "font-size:11px;color:#f87171;padding:2px 0 2px 8px;border-left:2px solid #7f1d1d;margin-bottom:3px";
            vr.textContent = v; detail.appendChild(vr);
          });
        }
        if (entry.fields && Object.keys(entry.fields).length > 0) {
          var ft = document.createElement("div");
          ft.style.cssText = "font-size:10px;color:#666;margin:7px 0 4px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em";
          ft.textContent = "Feldwerte"; detail.appendChild(ft);
          var tbl = document.createElement("table");
          tbl.style.cssText = "width:100%;border-collapse:collapse;font-size:11px";
          var _seenHistNames = {};
          Object.keys(entry.fields).forEach(function(k) {
            var f = entry.fields[k];
            var displayName = f.name || k;
            if (_seenHistNames[displayName]) return; // Duplikat überspringen
            _seenHistNames[displayName] = true;
            var isEmpty = (f.val === null || f.val === "" || f.val === undefined);
            var tr = document.createElement("tr");
            tr.style.cssText = "border-bottom:1px solid #0d1117";
            var td1 = document.createElement("td");
            td1.style.cssText = "padding:2px 6px 2px 0;color:#555;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
            td1.title = k; td1.textContent = displayName;
            var td2 = document.createElement("td");
            td2.style.cssText = "padding:2px 0 2px 4px;font-family:monospace;font-weight:700;text-align:right;" + (isEmpty ? "color:#ef5350" : "color:#69f0ae");
            td2.textContent = isEmpty ? "(leer)" : f.val;
            tr.appendChild(td1); tr.appendChild(td2); tbl.appendChild(tr);
          });
          detail.appendChild(tbl);
        }
        if (entry.stats) {
          var stEl = document.createElement("div");
          stEl.style.cssText = "margin-top:6px;font-size:10px;color:#333";
          stEl.textContent = entry.stats.fields + " Felder · " + (entry.stats.ms/1000).toFixed(1) + "s";
          detail.appendChild(stEl);
        }
        var open = false;
        rowHdr.addEventListener("click", function() {
          open = !open; detail.style.display = open ? "block" : "none";
          arrow.textContent = open ? "▼" : "▶";
        });
        wrap.appendChild(rowHdr); wrap.appendChild(detail); body.appendChild(wrap);
      });
    });
  }

  // ============================================================
  // SCAN-LOG ECHTZEIT-FARB-CODING
  // ============================================================
  function _applyScanLogColors(results) {
    var violated = {};
    results.forEach(function(r) {
      if (r.severity !== "error" && r.severity !== "warning") return;
      [r].concat(r.extraViolations || []).forEach(function(v) {
        var fid = v.fieldId || (v.checkField && v.checkField.id);
        if (fid) violated[fid] = r.severity;
      });
    });
    var logBody = document.getElementById("sapScanLogBody");
    if (!logBody) return;
    logBody.querySelectorAll(".sapScanLogRow").forEach(function(row) {
      var rid = (row.id || "").replace("sapScanRow_field_", "");
      var sev = violated[rid];
      if (!sev) return;
      var valSpan = row.querySelector("span:last-child");
      if (valSpan) {
        valSpan.style.color = sev === "error" ? "#f87171" : "#fbbf24";
        row.style.borderLeft = "2px solid " + (sev === "error" ? "#f87171" : "#fbbf24");
        row.style.paddingLeft = "4px";
      }
    });
  }
// EOF

  // ============================================================
  // SCAN-DIFF PANEL
  // ============================================================
  var _scanDiffSnapshot = null; // { matnr, ts, cache }

  function openScanDiffPanel() {
    var existing = document.getElementById("sapScanDiffPanel");
    if (existing) { existing.remove(); return; }

    var panel = document.createElement("div");
    panel.id = "sapScanDiffPanel";
    panel.style.cssText = [
      "position:fixed","top:60px","left:50%","transform:translateX(-50%)",
      "width:480px","max-height:82vh","overflow:hidden",
      "background:linear-gradient(160deg,#0a1628 0%,#0b1e38 55%,#070f1e 100%)",
      "border:1.5px solid rgba(240,171,252,0.35)","border-radius:12px",
      "box-shadow:0 0 0 1px rgba(240,171,252,0.08),0 0 20px rgba(240,171,252,0.15),0 8px 40px rgba(0,0,0,0.75)",
      "z-index:2147483647","font-family:system-ui,sans-serif",
      "font-size:13px","color:#e0d0f0","display:flex","flex-direction:column"
    ].join(";");

    // ── Header ───────────────────────────────────────────────
    var hdr = document.createElement("div");
    hdr.style.cssText = "padding:10px 16px;border-bottom:1px solid rgba(240,171,252,0.12);display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#0a1628,#0b1e38);border-radius:12px 12px 0 0;flex-shrink:0;cursor:grab";
    var titleEl = document.createElement("div");
    titleEl.style.cssText = "font-size:13px;font-weight:700;color:#f0abfc";
    titleEl.textContent = "🔀 Scan-Diff";
    var closeBtn = document.createElement("button");
    closeBtn.textContent = "✕";
    closeBtn.style.cssText = "background:none;border:none;color:#555;cursor:pointer;font-size:16px;line-height:1;padding:0";
    closeBtn.onclick = function() { panel.remove(); };
    hdr.appendChild(titleEl); hdr.appendChild(closeBtn);

    // ── Body ─────────────────────────────────────────────────
    var body = document.createElement("div");
    body.id = "sapScanDiffBody";
    body.style.cssText = "overflow-y:auto;flex:1;padding:12px 14px 14px";

    // ── Snapshot-Bereich ─────────────────────────────────────
    var snapArea = document.createElement("div");
    snapArea.style.cssText = "margin-bottom:12px;padding:10px 12px;background:rgba(240,171,252,0.05);border:1px solid rgba(240,171,252,0.15);border-radius:8px";

    var snapStatus = document.createElement("div");
    snapStatus.id = "sapDiffSnapStatus";
    snapStatus.style.cssText = "font-size:11px;color:#888;margin-bottom:8px";

    var btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:8px";

    var snapBtn = document.createElement("button");
    snapBtn.textContent = "📸 Snapshot setzen";
    snapBtn.title = "Aktuellen Scan-Cache als Vergleichsbasis speichern";
    snapBtn.style.cssText = "flex:1;padding:7px 0;font-size:11px;font-weight:600;border-radius:6px;cursor:pointer;border:1px solid rgba(240,171,252,0.35);background:rgba(240,171,252,0.08);color:#f0abfc;transition:background 0.15s";
    snapBtn.onmouseenter = function(){ this.style.background="rgba(240,171,252,0.18)"; };
    snapBtn.onmouseleave = function(){ this.style.background="rgba(240,171,252,0.08)"; };

    var clearSnapBtn = document.createElement("button");
    clearSnapBtn.textContent = "🗑";
    clearSnapBtn.title = "Snapshot löschen";
    clearSnapBtn.style.cssText = "padding:7px 10px;font-size:11px;border-radius:6px;cursor:pointer;border:1px solid rgba(100,116,139,0.3);background:none;color:#555;transition:color 0.15s";
    clearSnapBtn.onmouseenter = function(){ this.style.color="#ef4444"; };
    clearSnapBtn.onmouseleave = function(){ this.style.color="#555"; };

    btnRow.appendChild(snapBtn); btnRow.appendChild(clearSnapBtn);
    snapArea.appendChild(snapStatus); snapArea.appendChild(btnRow);

    // ── Diff-Ergebnis ─────────────────────────────────────────
    var diffResult = document.createElement("div");
    diffResult.id = "sapScanDiffResult";

    body.appendChild(snapArea); body.appendChild(diffResult);
    panel.appendChild(hdr); panel.appendChild(body);
    document.body.appendChild(panel);
    makeDraggable(panel, hdr);

    // ── Hilfsfunktionen ───────────────────────────────────────
    function _getCurrentCache() {
      var mem = (window.SAPValidation && window.SAPValidation.cache) || {};
      if (Object.keys(mem).filter(function(k){ return k !== "__scanStats"; }).length > 0) return mem;
      try { return JSON.parse(localStorage.getItem("sapLastScanCache") || "{}"); } catch(e) { return {}; }
    }

    function _getCurrentMatnr() {
      return window._sapCurrentAutoScanMatnr || "–";
    }

    function _updateSnapStatus() {
      if (_scanDiffSnapshot) {
        var d = new Date(_scanDiffSnapshot.ts);
        var timeStr = d.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        snapStatus.innerHTML =
          "<span style='color:#f0abfc;font-weight:600'>Snapshot:</span> " +
          "<span style='font-family:monospace;color:#c084fc'>" + _scanDiffSnapshot.matnr + "</span>" +
          " <span style='color:#555'>· " + timeStr + " · " +
          Object.keys(_scanDiffSnapshot.cache).filter(function(k){ return k !== "__scanStats"; }).length +
          " Felder</span>";
      } else {
        snapStatus.innerHTML = "<span style='color:#555'>Kein Snapshot gesetzt. Mach zuerst einen Scan, dann Snapshot setzen.</span>";
      }
    }

    function _renderDiff() {
      diffResult.innerHTML = "";

      var curCache = _getCurrentCache();
      var curKeys = Object.keys(curCache).filter(function(k){ return k !== "__scanStats"; });

      if (!_scanDiffSnapshot) {
        diffResult.innerHTML = "<div style='color:#555;font-size:12px;text-align:center;padding:20px'>Snapshot setzen → Scan durchführen → Diff erscheint hier.</div>";
        return;
      }

      var snapCache = _scanDiffSnapshot.cache;
      if (curKeys.length === 0) {
        diffResult.innerHTML = "<div style='color:#555;font-size:12px;text-align:center;padding:20px'>Noch kein aktueller Scan vorhanden. Bitte zuerst einen Scan starten.</div>";
        return;
      }

      // Alle Keys aus beiden Caches sammeln
      var allKeys = {};
      Object.keys(snapCache).forEach(function(k){ if (k !== "__scanStats") allKeys[k] = true; });
      curKeys.forEach(function(k){ allKeys[k] = true; });

      var changed = [], added = [], removed = [], same = [];

      Object.keys(allKeys).forEach(function(k) {
        var snapVal = snapCache[k];
        var curVal  = curCache[k];
        var snapStr = (snapVal === null || snapVal === undefined) ? "" : String(snapVal);
        var curStr  = (curVal  === null || curVal  === undefined) ? "" : String(curVal);
        var name    = _resolveFieldName(k);

        if (!(k in snapCache)) {
          added.push({ name: name, id: k, cur: curStr });
        } else if (!(k in curCache)) {
          removed.push({ name: name, id: k, snap: snapStr });
        } else if (snapStr !== curStr) {
          changed.push({ name: name, id: k, snap: snapStr, cur: curStr });
        } else {
          same.push({ name: name, id: k, val: curStr });
        }
      });

      // ── Zusammenfassung ──────────────────────────────────────
      var curMatnr = _getCurrentMatnr();
      var summary = document.createElement("div");
      summary.style.cssText = "margin-bottom:10px;padding:8px 10px;background:#0a0f1a;border-radius:7px;font-size:11px;display:flex;flex-wrap:wrap;gap:10px;align-items:center";
      summary.innerHTML =
        "<span style='color:#888'>" + _scanDiffSnapshot.matnr + " → " + curMatnr + "</span>" +
        (changed.length  ? "<span style='color:#fbbf24;font-weight:700'>≠ " + changed.length  + " geändert</span>"    : "") +
        (added.length    ? "<span style='color:#4fc3f7;font-weight:700'>+ " + added.length    + " neu</span>"          : "") +
        (removed.length  ? "<span style='color:#ef4444;font-weight:700'>− " + removed.length  + " weggefallen</span>"  : "") +
        "<span style='color:#3a3a3a'>= " + same.length + " gleich</span>";
      diffResult.appendChild(summary);

      if (changed.length === 0 && added.length === 0 && removed.length === 0) {
        var noChange = document.createElement("div");
        noChange.style.cssText = "text-align:center;padding:16px;color:#4ade80;font-size:13px;font-weight:600";
        noChange.textContent = "✓ Keine Änderungen – alle Felder identisch.";
        diffResult.appendChild(noChange);
        // Trotzdem unveränderte Felder anzeigen
      }

      function _makeSection(label, color, rows, renderFn) {
        if (!rows.length) return;
        var sec = document.createElement("div");
        sec.style.cssText = "margin-bottom:8px";
        var secHdr = document.createElement("div");
        secHdr.style.cssText = "font-size:10px;font-weight:700;color:" + color + ";letter-spacing:0.06em;text-transform:uppercase;margin-bottom:4px";
        secHdr.textContent = label;
        sec.appendChild(secHdr);
        var tbl = document.createElement("table");
        tbl.style.cssText = "width:100%;border-collapse:collapse;font-size:11px";
        rows.forEach(function(r) { tbl.appendChild(renderFn(r)); });
        sec.appendChild(tbl);
        diffResult.appendChild(sec);
      }

      function _tr(nameStr, leftHtml, rightHtml, bgColor) {
        var tr = document.createElement("tr");
        tr.style.cssText = "border-bottom:1px solid #0a0f1a" + (bgColor ? ";background:" + bgColor : "");
        var tdName = document.createElement("td");
        tdName.style.cssText = "padding:3px 6px;color:#555;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px";
        tdName.title = nameStr; tdName.textContent = nameStr;
        var tdLeft = document.createElement("td");
        tdLeft.style.cssText = "padding:3px 6px;font-family:monospace;font-size:11px;text-align:right;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
        tdLeft.innerHTML = leftHtml;
        var tdArrow = document.createElement("td");
        tdArrow.style.cssText = "padding:3px 4px;color:#444;font-size:11px;text-align:center;width:16px";
        tdArrow.textContent = "→";
        var tdRight = document.createElement("td");
        tdRight.style.cssText = "padding:3px 6px;font-family:monospace;font-size:11px;font-weight:700;text-align:left;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
        tdRight.innerHTML = rightHtml;
        tr.appendChild(tdName); tr.appendChild(tdLeft); tr.appendChild(tdArrow); tr.appendChild(tdRight);
        return tr;
      }

      // Geändert
      _makeSection("≠ Geändert", "#fbbf24", changed, function(r) {
        var snapColor = r.snap === "" ? "#ef5350" : "#888";
        var curColor  = r.cur  === "" ? "#ef5350" : "#69f0ae";
        return _tr(
          r.name,
          "<span style='color:" + snapColor + "'>" + (r.snap || "(leer)") + "</span>",
          "<span style='color:" + curColor  + "'>" + (r.cur  || "(leer)") + "</span>",
          "rgba(251,191,36,0.04)"
        );
      });

      // Neu (im aktuellen Scan, nicht im Snapshot)
      _makeSection("+ Neu im Scan", "#4fc3f7", added, function(r) {
        return _tr(r.name,
          "<span style='color:#333'>–</span>",
          "<span style='color:#4fc3f7'>" + (r.cur || "(leer)") + "</span>",
          "rgba(79,195,247,0.04)"
        );
      });

      // Weggefallen
      _makeSection("− Weggefallen", "#ef4444", removed, function(r) {
        return _tr(r.name,
          "<span style='color:#ef4444'>" + (r.snap || "(leer)") + "</span>",
          "<span style='color:#333'>–</span>",
          "rgba(239,68,68,0.04)"
        );
      });

      // Gleich (aufklappbar)
      if (same.length > 0) {
        var sameWrap = document.createElement("div");
        var sameHdr = document.createElement("div");
        sameHdr.style.cssText = "font-size:10px;color:#333;cursor:pointer;display:flex;align-items:center;gap:4px;margin-top:4px;user-select:none";
        sameHdr.innerHTML = "<span id='sapDiffSameArrow'>▶</span> <span style='text-transform:uppercase;letter-spacing:0.06em;font-weight:700'>" + same.length + " unverändert</span>";
        var sameTbl = document.createElement("table");
        sameTbl.style.cssText = "width:100%;border-collapse:collapse;font-size:11px;display:none";
        same.forEach(function(r) {
          var tr = document.createElement("tr");
          tr.style.cssText = "border-bottom:1px solid #070c12";
          var td1 = document.createElement("td");
          td1.style.cssText = "padding:2px 6px;color:#333;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
          td1.title = r.id; td1.textContent = r.name;
          var td2 = document.createElement("td");
          td2.style.cssText = "padding:2px 6px;font-family:monospace;color:" + (r.val === "" ? "#ef5350" : "#2a4a3a") + ";text-align:right";
          td2.textContent = r.val || "(leer)";
          tr.appendChild(td1); tr.appendChild(td2);
          sameTbl.appendChild(tr);
        });
        var sameOpen = false;
        sameHdr.addEventListener("click", function() {
          sameOpen = !sameOpen;
          sameTbl.style.display = sameOpen ? "table" : "none";
          document.getElementById("sapDiffSameArrow").textContent = sameOpen ? "▼" : "▶";
        });
        sameWrap.appendChild(sameHdr); sameWrap.appendChild(sameTbl);
        diffResult.appendChild(sameWrap);
      }
    }

    // ── Event-Handler ─────────────────────────────────────────
    snapBtn.addEventListener("click", function() {
      var cache = _getCurrentCache();
      var keys = Object.keys(cache).filter(function(k){ return k !== "__scanStats"; });
      if (keys.length === 0) {
        snapStatus.innerHTML = "<span style='color:#ef4444'>⚠ Kein Scan vorhanden – zuerst einen Scan starten.</span>";
        return;
      }
      _scanDiffSnapshot = {
        matnr: _getCurrentMatnr(),
        ts:    Date.now(),
        cache: JSON.parse(JSON.stringify(cache)) // deep copy
      };
      _updateSnapStatus();
      diffResult.innerHTML = "<div style='color:#4ade80;font-size:12px;text-align:center;padding:12px'>✓ Snapshot gesetzt. Jetzt Scan durchführen, dann Diff erscheint automatisch.</div>";

      // Snapshot in localStorage persistieren (survives page reload)
      try { localStorage.setItem("sapScanDiffSnapshot", JSON.stringify(_scanDiffSnapshot)); } catch(e) {}
    });

    clearSnapBtn.addEventListener("click", function() {
      _scanDiffSnapshot = null;
      try { localStorage.removeItem("sapScanDiffSnapshot"); } catch(e) {}
      _updateSnapStatus();
      diffResult.innerHTML = "";
    });

    // Snapshot aus localStorage wiederherstellen (z.B. nach Seitennavigation)
    if (!_scanDiffSnapshot) {
      try {
        var saved = JSON.parse(localStorage.getItem("sapScanDiffSnapshot") || "null");
        if (saved && saved.cache && saved.ts) _scanDiffSnapshot = saved;
      } catch(e) {}
    }

    _updateSnapStatus();

    // Wenn Snapshot vorhanden UND aktueller Scan vorhanden → sofort diff rendern
    var curCache = _getCurrentCache();
    var curKeys = Object.keys(curCache).filter(function(k){ return k !== "__scanStats"; });
    if (_scanDiffSnapshot && curKeys.length > 0) {
      _renderDiff();
    } else {
      diffResult.innerHTML = _scanDiffSnapshot
        ? "<div style='color:#555;font-size:12px;text-align:center;padding:20px'>Snapshot vorhanden. Scan starten → Diff erscheint hier.</div>"
        : "<div style='color:#555;font-size:12px;text-align:center;padding:20px'>Snapshot setzen → Scan durchführen → Diff erscheint hier.</div>";
    }

    // ── Auto-Update: polling auf sapLastScanCache ────────────
    // Funktioniert bei JEDEM Scan-Typ (manuell, Batch, Schnellscan)
    // Vergleicht den Cache-Timestamp – wenn neu → Diff neu rendern
    var _lastCacheTs = null;
    var _diffPollInterval = setInterval(function() {
      if (!document.getElementById("sapScanDiffPanel")) {
        clearInterval(_diffPollInterval);
        return;
      }
      if (!_scanDiffSnapshot) return;
      // Prüfen ob ein neuer Scan abgeschlossen wurde
      // SAPValidation.cache.__scanStats.ts ist der zuverlässigste Indikator
      var curCache = _getCurrentCache();
      var stats = curCache.__scanStats;
      var ts = stats ? stats.ts : null;
      // Fallback: Anzahl Felder als Änderungsindikator
      if (!ts) {
        var keys = Object.keys(curCache).filter(function(k){ return k !== "__scanStats"; });
        ts = keys.length > 0 ? keys.join("").length : null;
      }
      if (ts && ts !== _lastCacheTs) {
        _lastCacheTs = ts;
        _renderDiff();
      }
    }, 800);

    // cleanup beim Schliessen
    closeBtn.onclick = function() {
      clearInterval(_diffPollInterval);
      panel.remove();
    };
  }

  // ── Cursor-Watchdog ──────────────────────────────────────────
  // SAP Fiori setzt beim DevTools-Öffnen (Resize-Event) manchmal cursor:wait
  // auf document.body und setzt ihn nicht zurück. Dieser Watchdog korrigiert das.
  (function _initCursorWatchdog() {
    var _cursorResetTimer = null;
    function _checkCursor() {
      var bodyCursor = document.body && document.body.style.cursor;
      if (bodyCursor === "wait" || bodyCursor === "progress") {
        if (!_cursorResetTimer) {
          _cursorResetTimer = setTimeout(function() {
            _cursorResetTimer = null;
            var c = document.body && document.body.style.cursor;
            if (c === "wait" || c === "progress") {
              document.body.style.cursor = "";
            }
          }, 2500);
        }
      } else {
        if (_cursorResetTimer) { clearTimeout(_cursorResetTimer); _cursorResetTimer = null; }
      }
    }
    // Observer auf body.style-Änderungen
    var _cursorObs = new MutationObserver(function(mutations) {
      mutations.forEach(function(m) {
        if (m.type === "attributes" && m.attributeName === "style") _checkCursor();
      });
    });
    if (document.body) {
      _cursorObs.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    }
    // Fallback: auch beim Resize prüfen (DevTools-Öffnen triggert resize)
    window.addEventListener("resize", function() { setTimeout(_checkCursor, 300); }, { passive: true });
  })();

  _log("SAP Wizard content.js v4.0 geladen");

  // Globale Exposition für validation.js + Module
  window.findRobust          = findRobust;
  window.forEachDoc          = forEachDoc;
  window.createFrame         = createFrame;
  window.positionFrameRobust = positionFrameRobust;
  window.scanFrames          = scanFrames;
  // recordScanLog: wird von validation.js via window.recordScanLog aufgerufen
  window.recordScanLog       = recordScanLog;

  // Namespace für Module (sap-wizard-scan.js, sap-wizard-batch.js etc.)
  window.SAPBatch   = window.SAPBatch   || { openPanel: function() { openBatchScanPanel(); } };
  window.SAPHistory = window.SAPHistory || { openPanel: function() { openHistoryPanel(); } };
  window.makeDraggable = makeDraggable;
  window._sapToggleCollapse = function(f) { if (typeof _toggleCollapse === "function") _toggleCollapse(f); };

  } // end top-frame guard
  } // end injection guard
// ============================================================ (v5.0)
// SAP Wizard – sap-wizard-compare.js
// Bis zu 10 Materialien live scannen (alle Felder) und vergleichen
// Werk-Support: 1000 / 2000 Toggle, gleiche MatNr × Werk möglich
// ============================================================

window.SAPCompare = (function () {
  if (window.__sapCompareLoaded) return window.SAPCompare || {};
  window.__sapCompareLoaded = true;

  var HIST_KEY  = "sapWizardValidationHistory";
  var MAX_MAT   = 10;
  var MIN_MAT   = 1;
  var _panel    = null;

  // ── Farben pro Slot ────────────────────────────────────────
  var COLORS = [
    "#4fc3f7", // blau
    "#f59e0b", // gelb
    "#a78bfa", // lila
    "#4ade80", // grün
    "#f87171", // rot
    "#38bdf8", // hellblau
    "#fb923c", // orange
    "#e879f9", // pink
    "#a3e635", // limette
    "#67e8f9"  // cyan
  ];

  // Werk-Konfiguration: Default pro neuer Zeile
  var WERK_DEFAULT = { "1000": true, "2000": false };

  // ── Scan-State ─────────────────────────────────────────────
  var _matnrs     = [];   // Materialnummer-Eingaben (roh)
  var _queue      = [];   // expandierte Queue: [{matnr, werk}]
  var _entries    = [];   // scan-Ergebnisse (parallel zu _queue)
  var _scanTimes  = [];   // Startzeitstempel pro Queue-Item
  var _currentIdx = 0;    // welches Item wird gerade gescannt
  var _scanState  = "idle"; // "idle" | "scanning" | "done"
  var _pollTimer  = null;   // legacy – nicht mehr genutzt
  var _storageListener = null;
  var _scanSessionStart = 0;
  var _scanTabId  = null;   // Tab-ID des SAP-Scan-Tabs (via background)
  var _panelTabId = null;   // Tab-ID dieses Panels (für Rückkehr nach Aktivierung)

  // ── UI-State ────────────────────────────────────────────────
  var _cardWidth    = 300;   // px, per Slider anpassbar
  var _scrollSync   = true;  // Scroll-Synchronisation zwischen Karten
  var _globalFilter = "all"; // "all" | "diff" | "same"
  var _searchTerm   = "";    // Live-Suchfilter über Feldnamen
  var _scrollLock   = false; // Guard gegen Scroll-Feedback-Loop

  // ── CSS ────────────────────────────────────────────────────
  function _ensureStyles() {
    if (document.getElementById("sapCompareStyles")) return;
    var s = document.createElement("style");
    s.id = "sapCompareStyles";
    s.textContent = `
      #sapComparePanel {
        position: fixed; top: 44px; left: 50%;
        transform: translateX(-50%);
        width: min(1400px, 94vw); height: calc(100vh - 56px);
        min-width: 480px; min-height: 300px;
        background: #0a0d14; border: 1px solid #1e2d4a;
        border-radius: 14px; box-shadow: 0 20px 80px rgba(0,0,0,0.85), 0 0 0 1px rgba(167,139,250,0.06);
        z-index: 2147483647; font-family: system-ui, sans-serif;
        font-size: 13px; color: #e0e0e0;
        display: flex; flex-direction: column; overflow: hidden;
        box-sizing: border-box;
      }
      #sapComparePanel .cp-hdr {
        display: flex; align-items: center; gap: 10px; padding: 11px 16px;
        background: linear-gradient(135deg,#0d1628 0%,#0a0d14 100%);
        border-bottom: 1px solid #1e2d4a; flex-shrink: 0;
      }
      #sapComparePanel .cp-title { font-size: 12px; font-weight: 700; color: #a78bfa; flex: 1; letter-spacing: 0.02em; }
      #sapComparePanel .cp-close { background: none; border: none; color: #444; cursor: pointer; font-size: 16px; line-height: 1; padding: 2px 4px; border-radius: 4px; transition: color 0.15s, background 0.15s; }
      #sapComparePanel .cp-close:hover { color: #f87171; background: rgba(248,113,113,0.1); }

      #sapComparePanel .cp-inputs-wrap { padding: 10px 14px 8px; flex-shrink: 0; border-bottom: 1px solid #141c2e; background: #080b12; }
      #sapComparePanel .cp-inp-list { display: flex; flex-wrap: wrap; gap: 6px 12px; }
      #sapComparePanel .cp-inp-row { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 260px; }
      #sapComparePanel .cp-inp-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
      #sapComparePanel .cp-inp {
        flex: 1; padding: 5px 9px; background: #0d1117;
        border: 1px solid #1e2d4a; border-radius: 7px;
        color: #93c5fd; font-size: 12px; font-weight: 700;
        font-family: monospace; outline: none; transition: border-color 0.2s, box-shadow 0.2s;
      }
      #sapComparePanel .cp-inp:focus { border-color: #a78bfa; box-shadow: 0 0 0 2px rgba(167,139,250,0.12); }
      #sapComparePanel .cp-inp:disabled { opacity: 0.45; }
      #sapComparePanel .cp-inp.scanning { border-color: #4fc3f7; animation: cpPulse 1s infinite; }
      #sapComparePanel .cp-inp.done-ok  { border-color: #3fb950; }
      @keyframes cpPulse {
        0%,100% { box-shadow: 0 0 0 0 rgba(79,195,247,0); }
        50%      { box-shadow: 0 0 0 3px rgba(79,195,247,0.2); }
      }
      #sapComparePanel .cp-inp-status { font-size: 10px; color: #4b5563; width: 60px; text-align: right; flex-shrink: 0; }
      #sapComparePanel .cp-inp-rm { background: none; border: none; color: #2d3748; cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px; flex-shrink: 0; transition: color 0.15s; }
      #sapComparePanel .cp-inp-rm:hover { color: #f87171; }
      #sapComparePanel .cp-add-btn { margin-top: 6px; padding: 4px 10px; border-radius: 6px; background: none; border: 1px dashed #1e2d4a; color: #374151; cursor: pointer; font-size: 11px; transition: all 0.15s; }
      #sapComparePanel .cp-add-btn:hover { border-color: #a78bfa; color: #a78bfa; }
      #sapComparePanel .cp-add-btn:disabled { opacity: 0.3; cursor: not-allowed; }

      #sapComparePanel .cp-werk-bar { display: flex; align-items: center; gap: 8px; padding: 6px 14px; border-bottom: 1px solid #141c2e; flex-shrink: 0; background: #080b12; }
      #sapComparePanel .cp-werk-hint { font-size: 10px; color: #374151; margin-left: auto; }
      #sapComparePanel .cp-werk-toggle { display: flex; align-items: center; gap: 4px; padding: 2px 10px; border-radius: 99px; border: 1px solid #1e2d4a; background: none; cursor: pointer; font-size: 10px; font-weight: 600; color: #4b5563; transition: all 0.15s; user-select: none; }
      #sapComparePanel .cp-werk-toggle:disabled { opacity: 0.4; cursor: not-allowed; }
      #sapComparePanel .cp-werk-toggle.on-1000 { background: #071a0e; border-color: #3fb950; color: #3fb950; }
      #sapComparePanel .cp-werk-toggle.on-2000 { background: #071020; border-color: #79c0ff; color: #79c0ff; }
      #sapComparePanel .cp-werk-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex-shrink: 0; }

      #sapComparePanel .cp-actions { display: flex; gap: 8px; padding: 8px 14px; flex-shrink: 0; background: #080b12; border-bottom: 1px solid #141c2e; }
      #sapComparePanel .cp-btn { flex: 1; padding: 8px 0; border-radius: 8px; border: 1px solid transparent; cursor: pointer; font-size: 12px; font-weight: 700; transition: all 0.2s; letter-spacing: 0.02em; }
      #sapComparePanel .cp-btn:disabled { opacity: 0.3; cursor: not-allowed; }
      #sapComparePanel .cp-btn-scan { background: linear-gradient(135deg,#1a0a3d,#240d56); border-color: #a78bfa; color: #c4b5fd; box-shadow: 0 0 20px rgba(167,139,250,0.12); }
      #sapComparePanel .cp-btn-scan:hover:not(:disabled) { background: linear-gradient(135deg,#240d56,#2e1070); box-shadow: 0 0 28px rgba(167,139,250,0.22); }
      #sapComparePanel .cp-btn-stop { background: #1a0606; border-color: #7f1d1d; color: #fca5a5; }
      #sapComparePanel .cp-btn-stop:hover:not(:disabled) { background: #2d0a0a; border-color: #f87171; }

      #sapComparePanel .cp-progress { padding: 0 14px 8px; flex-shrink: 0; display: none; background: #080b12; }
      #sapComparePanel .cp-progress-text { font-size: 10px; color: #4b5563; margin-bottom: 4px; display: flex; justify-content: space-between; }
      #sapComparePanel .cp-bar-wrap { height: 3px; background: #141c2e; border-radius: 2px; overflow: hidden; }
      #sapComparePanel .cp-bar { height: 100%; background: linear-gradient(90deg,#7c3aed,#a78bfa); border-radius: 2px; transition: width 0.4s; width: 0%; }

      /* Body: horizontaler Scroll-Container */
      #sapComparePanel .cp-body {
        flex: 1; min-height: 0;
        display: flex; flex-direction: row; align-items: stretch;
        overflow-x: auto; overflow-y: hidden;
        scrollbar-width: thin; scrollbar-color: #1e2d4a #080b12;
        background: #080b12;
        padding: 10px 12px; gap: 10px; box-sizing: border-box;
      }
      #sapComparePanel .cp-body::-webkit-scrollbar { height: 6px; }
      #sapComparePanel .cp-body::-webkit-scrollbar-track { background: #080b12; }
      #sapComparePanel .cp-body::-webkit-scrollbar-thumb { background: #1e2d4a; border-radius: 3px; }

      /* Leer-State */
      #sapComparePanel .cp-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #374151; font-size: 12px; line-height: 1.8; text-align: center; }
      #sapComparePanel .cp-empty-icon { font-size: 28px; margin-bottom: 8px; opacity: 0.6; }

      /* Section-Card (vertikal, nebeneinander) */
      #sapComparePanel .cp-section {
        flex: 0 0 auto; display: flex; flex-direction: column;
        border: 1px solid #1e2d4a; border-radius: 10px; overflow: hidden;
        background: #0d1117;
        box-shadow: 0 4px 20px rgba(0,0,0,0.4);
        transition: border-color 0.2s;
      }
      #sapComparePanel .cp-section:hover { border-color: #2d3f6a; }

      /* Section-Header */
      #sapComparePanel .cp-sec-hdr {
        display: flex; align-items: center; gap: 7px;
        padding: 9px 12px; flex-shrink: 0;
        border-bottom: 1px solid #141c2e;
        background: #080e1a;
      }
      #sapComparePanel .cp-sec-matnr { font-family: monospace; font-weight: 700; font-size: 13px; }
      #sapComparePanel .cp-sec-werk { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px; letter-spacing: 0.04em; }
      #sapComparePanel .cp-sec-werk-1000 { background: rgba(63,185,80,0.12); color: #3fb950; border: 1px solid rgba(63,185,80,0.25); }
      #sapComparePanel .cp-sec-werk-2000 { background: rgba(121,192,255,0.12); color: #79c0ff; border: 1px solid rgba(121,192,255,0.25); }
      #sapComparePanel .cp-sec-count { font-size: 10px; color: #374151; margin-left: 2px; }
      #sapComparePanel .cp-sec-skip { font-size: 10px; color: #d29922; }

      /* Filter-Chips im Header */
      #sapComparePanel .cp-sec-filters { display: flex; gap: 4px; margin-left: auto; flex-shrink: 0; }
      #sapComparePanel .cp-filter-btn { padding: 2px 8px; border-radius: 99px; font-size: 10px; font-weight: 600; cursor: pointer; border: 1px solid #1e2d4a; background: none; color: #4b5563; transition: all 0.15s; }
      #sapComparePanel .cp-filter-btn.active { background: #1e2d4a; color: #c4b5fd; border-color: #3d4f7a; }
      #sapComparePanel .cp-filter-btn:hover:not(.active) { border-color: #a78bfa; color: #a78bfa; }
      #sapComparePanel .cp-baseline-btn { padding: 1px 7px; border-radius: 4px; font-size: 9px; font-weight: 600; cursor: pointer; border: 1px solid rgba(59,139,245,0.25); background: transparent; color: #4a7a9b; transition: all 0.15s; white-space: nowrap; }
      #sapComparePanel .cp-baseline-btn:hover { background: rgba(59,139,245,0.15); color: #7ec8ff; border-color: rgba(59,139,245,0.5); }

      /* Section-Tabellen-Body (scrollt vertikal) */
      #sapComparePanel .cp-sec-body { flex: 1; overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; scrollbar-color: #1e2d4a transparent; min-height: 0; }
      #sapComparePanel .cp-sec-body::-webkit-scrollbar { width: 4px; }
      #sapComparePanel .cp-sec-body::-webkit-scrollbar-thumb { background: #1e2d4a; border-radius: 2px; }

      #sapComparePanel table.cp-table { border-collapse: collapse; font-size: 11px; width: 100%; }
      #sapComparePanel table.cp-table thead th {
        padding: 6px 10px; text-align: left; background: #090e1a; color: #374151;
        font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;
        border-bottom: 1px solid #141c2e; position: sticky; top: 0; z-index: 1; white-space: nowrap;
      }
      #sapComparePanel table.cp-table thead th.cp-th-field { min-width: 120px; }
      #sapComparePanel table.cp-table tbody tr { border-bottom: 1px solid #0d1117; transition: background 0.1s; }
      #sapComparePanel table.cp-table tbody tr:hover { background: #0d1421; }
      #sapComparePanel table.cp-table tbody tr.cp-diff { background: rgba(248,113,113,0.06); }
      #sapComparePanel table.cp-table tbody tr.cp-diff:hover { background: rgba(248,113,113,0.12); }
      #sapComparePanel table.cp-table td { padding: 5px 10px; vertical-align: middle; }
      #sapComparePanel .cp-field-name { color: #4b5563; font-size: 10px; white-space: normal; min-width: 110px; line-height: 1.4; }
      #sapComparePanel .cp-val { font-family: monospace; font-size: 11px; }
      #sapComparePanel .cp-diff-dot { display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: #f87171; margin-right: 4px; vertical-align: middle; }
      #sapComparePanel .cp-section-empty { text-align: center; padding: 20px 10px; color: #374151; font-size: 10px; }

      /* Summary */
      #sapComparePanel .cp-summary { display: flex; gap: 14px; padding: 7px 14px; background: #060910; border-top: 1px solid #141c2e; font-size: 10px; color: #374151; flex-shrink: 0; flex-wrap: wrap; align-items: center; }
      #sapComparePanel .cp-sum-scans { color: #a78bfa; font-weight: 700; }

      /* Globale Toolbar (nach Scan sichtbar) */
      #sapComparePanel .cp-toolbar { display: none; align-items: center; gap: 10px; padding: 6px 14px; background: #06090f; border-bottom: 1px solid #141c2e; flex-shrink: 0; flex-wrap: wrap; }
      #sapComparePanel .cp-toolbar.visible { display: flex; }

      /* Suchfeld */
      #sapComparePanel .cp-search {
        flex: 1; min-width: 140px; max-width: 260px;
        padding: 4px 10px; background: #0d1117;
        border: 1px solid #1e2d4a; border-radius: 6px;
        color: #93c5fd; font-size: 11px; font-family: monospace;
        outline: none; transition: border-color 0.2s;
      }
      #sapComparePanel .cp-search:focus { border-color: #a78bfa; }
      #sapComparePanel .cp-search::placeholder { color: #2d3748; font-style: italic; }

      /* Globaler Filter-Toggle */
      #sapComparePanel .cp-global-filter { display: flex; gap: 4px; }
      #sapComparePanel .cp-gf-btn { padding: 3px 10px; border-radius: 99px; font-size: 10px; font-weight: 600; cursor: pointer; border: 1px solid #1e2d4a; background: none; color: #4b5563; transition: all 0.15s; }
      #sapComparePanel .cp-gf-btn.active { background: #1e2d4a; color: #c4b5fd; border-color: #3d4f7a; }
      #sapComparePanel .cp-gf-btn:hover:not(.active) { border-color: #a78bfa; color: #a78bfa; }

      /* Kartenbreite Slider */
      #sapComparePanel .cp-width-wrap { display: flex; align-items: center; gap: 6px; margin-left: auto; }
      #sapComparePanel .cp-width-label { font-size: 10px; color: #2d3748; white-space: nowrap; }
      #sapComparePanel .cp-width-slider {
        -webkit-appearance: none; appearance: none;
        width: 80px; height: 3px; border-radius: 2px;
        background: #1e2d4a; outline: none; cursor: pointer;
      }
      #sapComparePanel .cp-width-slider::-webkit-slider-thumb {
        -webkit-appearance: none; width: 12px; height: 12px;
        border-radius: 50%; background: #a78bfa; cursor: pointer;
      }
      #sapComparePanel .cp-width-slider::-moz-range-thumb {
        width: 12px; height: 12px; border-radius: 50%;
        background: #a78bfa; cursor: pointer; border: none;
      }

      /* Bezeichnung unter MatNr im Karten-Header */
      #sapComparePanel .cp-sec-bez { font-size: 9px; color: #374151; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 160px; }
      #sapComparePanel .cp-sec-hdr-left { display: flex; flex-direction: column; gap: 1px; min-width: 0; }

      /* Scroll-Sync aktiv Indikator */
      #sapComparePanel .cp-sync-btn { padding: 3px 8px; border-radius: 99px; font-size: 10px; font-weight: 600; cursor: pointer; border: 1px solid #1e2d4a; background: none; color: #4b5563; transition: all 0.15s; white-space: nowrap; }
      #sapComparePanel .cp-sync-btn.on { background: rgba(167,139,250,0.1); border-color: #a78bfa; color: #a78bfa; }


      /* ── Resize-Handles ── */
      #sapComparePanel .cp-rh {
        position: absolute; z-index: 10;
        background: transparent;
      }
      /* Kanten */
      #sapComparePanel .cp-rh-n  { top: 0;    left: 8px;  right: 8px;  height: 5px; cursor: n-resize; }
      #sapComparePanel .cp-rh-s  { bottom: 0; left: 8px;  right: 8px;  height: 5px; cursor: s-resize; }
      #sapComparePanel .cp-rh-w  { left: 0;   top: 8px;   bottom: 8px; width: 5px;  cursor: w-resize; }
      #sapComparePanel .cp-rh-e  { right: 0;  top: 8px;   bottom: 8px; width: 5px;  cursor: e-resize; }
      /* Ecken */
      #sapComparePanel .cp-rh-nw { top: 0;    left: 0;    width: 12px; height: 12px; cursor: nw-resize; border-radius: 14px 0 0 0; }
      #sapComparePanel .cp-rh-ne { top: 0;    right: 0;   width: 12px; height: 12px; cursor: ne-resize; border-radius: 0 14px 0 0; }
      #sapComparePanel .cp-rh-sw { bottom: 0; left: 0;    width: 12px; height: 12px; cursor: sw-resize; border-radius: 0 0 0 14px; }
      #sapComparePanel .cp-rh-se { bottom: 0; right: 0;   width: 12px; height: 12px; cursor: se-resize; border-radius: 0 0 14px 0; }
      /* Visueller Grip-Indicator Ecke SE */
      #sapComparePanel .cp-rh-se::after {
        content: '';
        position: absolute; bottom: 3px; right: 3px;
        width: 6px; height: 6px;
        border-right: 2px solid #2d3f6a;
        border-bottom: 2px solid #2d3f6a;
        border-radius: 0 0 2px 0;
        pointer-events: none;
      }
    `;
    document.head.appendChild(s);
  }

  // ── Panel öffnen ───────────────────────────────────────────
  function openPanel() {
    _ensureStyles();
    if (_panel) { _panel.remove(); _panel = null; _stopScan(); return; }

    _panel = document.createElement("div");
    _panel.id = "sapComparePanel";

    // Header
    var hdr = document.createElement("div");
    hdr.className = "cp-hdr";
    hdr.innerHTML = "<div class='cp-title'>⚖️ Materialien vergleichen – alle Felder (Live)</div>";
    var closeBtn = document.createElement("button");
    closeBtn.className = "cp-close"; closeBtn.textContent = "✕";
    closeBtn.onclick = function() { _stopScan(); _panel.remove(); _panel = null; };
    hdr.appendChild(closeBtn);

    // Eingabe-Bereich
    var inputsWrap = document.createElement("div");
    inputsWrap.className = "cp-inputs-wrap";
    var inpList = document.createElement("div");
    inpList.className = "cp-inp-list";
    inpList.id = "sapCmpInpList";
    inputsWrap.appendChild(inpList);
    var addBtn = document.createElement("button");
    addBtn.className = "cp-add-btn"; addBtn.id = "sapCmpAddBtn";
    addBtn.textContent = "+ Material hinzufügen";
    addBtn.onclick = function() { _addInputRow(); };
    inputsWrap.appendChild(addBtn);

    // Scan-Hint (Anzahl Scans total)
    var werkBar = document.createElement("div");
    werkBar.className = "cp-werk-bar";
    werkBar.id = "sapCmpWerkBar";
    var werkHint = document.createElement("span");
    werkHint.className = "cp-werk-hint";
    werkHint.id = "sapCmpWerkHint";
    werkBar.appendChild(werkHint);

    // Actions
    var actions = document.createElement("div");
    actions.className = "cp-actions";
    var scanBtn = document.createElement("button");
    scanBtn.className = "cp-btn cp-btn-scan"; scanBtn.id = "sapCmpScanBtn";
    scanBtn.textContent = "⚖️ Scan & Vergleichen";
    scanBtn.onclick = function() { _startScan(); };
    var stopBtn = document.createElement("button");
    stopBtn.className = "cp-btn cp-btn-stop"; stopBtn.id = "sapCmpStopBtn";
    stopBtn.textContent = "⏹ Stopp"; stopBtn.disabled = true;
    stopBtn.onclick = function() { _stopScan(); };
    actions.appendChild(scanBtn);
    actions.appendChild(stopBtn);

    // Progress
    var progress = document.createElement("div");
    progress.className = "cp-progress"; progress.id = "sapCmpProgress";
    progress.innerHTML =
      "<div class='cp-progress-text'><span id='sapCmpProgressText'>Bereit</span><span id='sapCmpProgressStep'></span></div>" +
      "<div class='cp-bar-wrap'><div class='cp-bar' id='sapCmpBar'></div></div>";


    // Globale Toolbar (nach Scan sichtbar: Suche, Filter, Breite, Sync)
    var toolbar = document.createElement("div");
    toolbar.className = "cp-toolbar"; toolbar.id = "sapCmpToolbar";

    // Suchfeld
    var searchInp = document.createElement("input");
    searchInp.className = "cp-search"; searchInp.id = "sapCmpSearch";
    searchInp.placeholder = "Felder suchen…"; searchInp.type = "text";
    searchInp.addEventListener("input", function() {
      _searchTerm = searchInp.value.trim().toLowerCase();
      _reRenderAllSections();
    });
    toolbar.appendChild(searchInp);

    // Globaler Filter (Alle / ≠ / =)
    var gfWrap = document.createElement("div");
    gfWrap.className = "cp-global-filter";
    ["all","diff","same"].forEach(function(f) {
      var b = document.createElement("button");
      b.className = "cp-gf-btn" + (f === "all" ? " active" : "");
      b.textContent = f === "all" ? "Alle" : f === "diff" ? "≠ Unterschiede" : "= Gleiche";
      b.onclick = function() {
        _globalFilter = f;
        gfWrap.querySelectorAll(".cp-gf-btn").forEach(function(x) { x.classList.remove("active"); });
        b.classList.add("active");
        // Alle Karten auf denselben Filter umschalten
        document.querySelectorAll("#sapCmpBody .cp-section").forEach(function(sec) {
          sec.querySelectorAll(".cp-filter-btn").forEach(function(fb) {
            fb.classList.toggle("active", fb.dataset.filter === f);
          });
          _renderSectionTable(sec, sec.dataset.key, f);
        });
      };
      gfWrap.appendChild(b);
    });
    toolbar.appendChild(gfWrap);

    // Scroll-Sync Toggle
    var syncBtn = document.createElement("button");
    syncBtn.className = "cp-sync-btn on"; syncBtn.id = "sapCmpSyncBtn";
    syncBtn.textContent = "⇅ Sync";
    syncBtn.title = "Vertikales Scrollen aller Karten synchronisieren";
    syncBtn.onclick = function() {
      _scrollSync = !_scrollSync;
      syncBtn.classList.toggle("on", _scrollSync);
    };
    toolbar.appendChild(syncBtn);

    // Kartenbreite Slider
    var widthWrap = document.createElement("div");
    widthWrap.className = "cp-width-wrap";
    var widthLabel = document.createElement("span");
    widthLabel.className = "cp-width-label"; widthLabel.id = "sapCmpWidthLabel";
    widthLabel.textContent = "Breite: " + _cardWidth + "px";
    var widthSlider = document.createElement("input");
    widthSlider.type = "range"; widthSlider.className = "cp-width-slider";
    widthSlider.min = "200"; widthSlider.max = "600"; widthSlider.value = String(_cardWidth);
    widthSlider.addEventListener("input", function() {
      _cardWidth = parseInt(widthSlider.value);
      widthLabel.textContent = "Breite: " + _cardWidth + "px";
      document.querySelectorAll("#sapCmpBody .cp-section").forEach(function(sec) {
        sec.style.flexBasis = _cardWidth + "px";
      });
    });
    widthWrap.appendChild(widthLabel);
    widthWrap.appendChild(widthSlider);
    toolbar.appendChild(widthWrap);

    // Body
    var body = document.createElement("div");
    body.className = "cp-body"; body.id = "sapCmpBody";
    body.innerHTML = "<div class='cp-empty'><div class='cp-empty-icon'>⚖️</div>" +
      "<div>Materialnummern eingeben + Werke wählen → Scan starten.<br>" +
      "<span style='color:#374151;font-size:11px'>Gleiche MatNr mit mehreren Werken möglich.</span></div></div>";

    // Summary
    var summary = document.createElement("div");
    summary.className = "cp-summary"; summary.id = "sapCmpSummary";
    summary.style.display = "none";


    _panel.appendChild(hdr);
    _panel.appendChild(inputsWrap);
    _panel.appendChild(werkBar);
    _panel.appendChild(actions);
    _panel.appendChild(progress);
    _panel.appendChild(toolbar);
    _panel.appendChild(body);
    _panel.appendChild(summary);

    document.body.appendChild(_panel);

    // Resize-Handles (alle 8 Richtungen)
    ["n","s","e","w","nw","ne","sw","se"].forEach(function(dir) {
      var rh = document.createElement("div");
      rh.className = "cp-rh cp-rh-" + dir;
      rh.dataset.dir = dir;
      _panel.appendChild(rh);
    });

    if (typeof makeDraggable === "function") makeDraggable(_panel, hdr);
    else if (window.makeDraggable) window.makeDraggable(_panel, hdr);
    hdr.style.cursor = "default";
    _makeResizable(_panel);

    // 2 leere Zeilen anlegen
    _addInputRow();
    _addInputRow();
    _updateWerkHint();

    // Letzte zwei gescannte vorausfüllen
    chrome.storage.local.get(HIST_KEY, function(res) {
      var hist = (res && res[HIST_KEY]) ? res[HIST_KEY] : [];
      var valid = hist.filter(function(h) { return h.matnr && h.matnr !== "–" && !h.skipped; });
      var rows = document.querySelectorAll("#sapCmpInpList .cp-inp");
      if (valid[0] && rows[0] && !rows[0].value) rows[0].value = valid[0].matnr;
      if (valid[1] && rows[1] && !rows[1].value) rows[1].value = valid[1].matnr;
      if (rows[0]) rows[0].focus();
    });
  }

  function _makeResizable(el) {
    el.querySelectorAll(".cp-rh").forEach(function(handle) {
      handle.addEventListener("mousedown", function(e) {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        var dir    = handle.dataset.dir;
        var startX = e.clientX;
        var startY = e.clientY;
        var startW = el.offsetWidth;
        var startH = el.offsetHeight;
        var startL = el.offsetLeft;
        var startT = el.offsetTop;

        // Zentrierung aufheben falls noch aktiv
        if (el.style.transform) {
          var r = el.getBoundingClientRect();
          el.style.transform = "none";
          el.style.left = r.left + "px";
          el.style.top  = r.top  + "px";
          startL = r.left;
          startT = r.top;
        }

        var MIN_W = 400, MIN_H = 260;

        function onMove(e2) {
          var dx = e2.clientX - startX;
          var dy = e2.clientY - startY;
          var newW = startW, newH = startH, newL = startL, newT = startT;

          if (dir.includes("e")) newW = Math.max(MIN_W, startW + dx);
          if (dir.includes("s")) newH = Math.max(MIN_H, startH + dy);
          if (dir.includes("w")) { newW = Math.max(MIN_W, startW - dx); newL = startL + (startW - newW); }
          if (dir.includes("n")) { newH = Math.max(MIN_H, startH - dy); newT = startT + (startH - newH); }

          // Grenzen: nicht über Viewport hinaus
          newL = Math.max(0, Math.min(newL, window.innerWidth  - newW));
          newT = Math.max(0, Math.min(newT, window.innerHeight - newH));

          el.style.width  = newW + "px";
          el.style.height = newH + "px";
          el.style.left   = newL + "px";
          el.style.top    = newT + "px";
        }

        function onUp() {
          window.removeEventListener("mousemove", onMove, true);
          window.removeEventListener("mouseup",   onUp,   true);
        }

        window.addEventListener("mousemove", onMove, true);
        window.addEventListener("mouseup",   onUp,   true);
      });
    });
  }

  function _updateWerkHint() {
    var hint = document.getElementById("sapCmpWerkHint");
    if (!hint) return;
    // Zähle alle aktiven Werk-Buttons über alle Zeilen
    var total = 0;
    document.querySelectorAll("#sapCmpInpList .cp-inp").forEach(function(inp) {
      if (!inp.value.trim()) return;
      var row = inp.closest(".cp-inp-row") || inp.parentNode;
      var aktiv = row ? row.querySelectorAll(".cp-row-werke button[data-active='1']").length : 0;
      total += aktiv;
    });
    hint.textContent = total > 0 ? total + " Scans total" : "⚠ Kein Werk gewählt";
    hint.style.color = total > 0 ? "#484f58" : "#f87171";
  }

  // ── Eingabe-Zeile hinzufügen ───────────────────────────────
  function _addInputRow() {
    var list = document.getElementById("sapCmpInpList");
    var addBtn = document.getElementById("sapCmpAddBtn");
    if (!list) return;
    var idx = list.children.length;
    if (idx >= MAX_MAT) return;
    var color = COLORS[idx] || "#e0e0e0";
    var row = document.createElement("div");
    row.className = "cp-inp-row";
    var dot = document.createElement("div");
    dot.className = "cp-inp-dot";
    dot.style.background = color;
    var inp = document.createElement("input");
    inp.className = "cp-inp";
    inp.placeholder = "Materialnummer " + (idx + 1) + "…";
    inp.spellcheck = false;
    inp.setAttribute("data-idx", idx);
    inp.addEventListener("keydown", function(e) {
      if (e.key === "Enter") {
        var rows = document.querySelectorAll("#sapCmpInpList .cp-inp");
        var next = rows[idx + 1];
        if (next) next.focus(); else _startScan();
      }
    });
    inp.addEventListener("input", _updateWerkHint);
    var status = document.createElement("div");
    status.className = "cp-inp-status";
    status.id = "sapCmpStatus" + idx;
    // Werk-Toggles pro Zeile
    var werkWrap = document.createElement("span");
    werkWrap.style.cssText = "display:flex;gap:3px;flex-shrink:0;";
    werkWrap.className = "cp-row-werke";
    [["1000","#3fb950"],["2000","#79c0ff"]].forEach(function(pair) {
      var w = pair[0], wc = pair[1];
      var wBtn = document.createElement("button");
      wBtn.dataset.werk = w;
      wBtn.dataset.active = WERK_DEFAULT[w] ? "1" : "0";
      wBtn.textContent = w;
      wBtn.style.cssText = "padding:3px 10px;border-radius:99px;border:1px solid " +
        (WERK_DEFAULT[w] ? wc : "#1e3a5f") + ";background:" +
        (WERK_DEFAULT[w] ? "rgba(0,0,0,0.3)" : "none") +
        ";color:" + (WERK_DEFAULT[w] ? wc : "#374151") +
        ";font-size:10px;font-weight:600;cursor:pointer;transition:all 0.15s;";
      wBtn.onclick = function() {
        var isOn = wBtn.dataset.active === "1";
        wBtn.dataset.active = isOn ? "0" : "1";
        wBtn.style.borderColor = !isOn ? wc : "#1e3a5f";
        wBtn.style.color = !isOn ? wc : "#374151";
        wBtn.style.background = !isOn ? "rgba(0,0,0,0.3)" : "none";
        _updateWerkHint();
      };
      werkWrap.appendChild(wBtn);
    });

    var rmBtn = document.createElement("button");
    rmBtn.className = "cp-inp-rm";
    rmBtn.textContent = "×";
    rmBtn.title = "Entfernen";
    rmBtn.onclick = function() { _removeInputRow(row); };
    row.appendChild(dot);
    row.appendChild(inp);
    row.appendChild(werkWrap);
    row.appendChild(status);
    row.appendChild(rmBtn);
    list.appendChild(row);
    _updateRemoveButtons();
    if (addBtn) addBtn.disabled = (list.children.length >= MAX_MAT);
    _updateWerkHint();
  }

  function _removeInputRow(row) {
    var list = document.getElementById("sapCmpInpList");
    if (!list || list.children.length <= MIN_MAT) return;
    list.removeChild(row);
    Array.from(list.children).forEach(function(r, i) {
      var dot = r.querySelector(".cp-inp-dot");
      var inp = r.querySelector(".cp-inp");
      var st  = r.querySelector(".cp-inp-status");
      if (dot) dot.style.background = COLORS[i] || "#e0e0e0";
      if (inp) { inp.placeholder = "Materialnummer " + (i + 1) + "…"; inp.setAttribute("data-idx", i); }
      if (st)  st.id = "sapCmpStatus" + i;
    });
    _updateRemoveButtons();
    var addBtn = document.getElementById("sapCmpAddBtn");
    if (addBtn) addBtn.disabled = (list.children.length >= MAX_MAT);
    _updateWerkHint();
  }

  function _updateRemoveButtons() {
    var list = document.getElementById("sapCmpInpList");
    if (!list) return;
    var rows = list.children;
    Array.from(rows).forEach(function(r) {
      var btn = r.querySelector(".cp-inp-rm");
      if (btn) btn.style.visibility = rows.length <= MIN_MAT ? "hidden" : "visible";
    });
  }

  // ── Scan starten ───────────────────────────────────────────
  function _startScan() {
    var rows = document.querySelectorAll("#sapCmpInpList .cp-inp");
    _matnrs = Array.from(rows).map(function(i) { return i.value.trim(); }).filter(Boolean);

    if (_matnrs.length < 1) {
      _setProgress("⚠️ Mindestens eine Materialnummer eingeben.", 0);
      _showProgress(true); return;
    }
    // Queue aus pro-Zeile Werk-Toggles aufbauen
    _queue = [];
    var inputRows = document.querySelectorAll("#sapCmpInpList .cp-inp-row");
    inputRows.forEach(function(row) {
      var inp = row.querySelector(".cp-inp");
      var matnr = inp ? inp.value.trim() : "";
      if (!matnr) return;
      row.querySelectorAll(".cp-row-werke button[data-active='1']").forEach(function(wBtn) {
        _queue.push({ matnr: matnr, werk: wBtn.dataset.werk });
      });
    });

    if (!_queue.length) {
      _setProgress("⚠️ Mindestens ein Werk pro Artikel aktivieren.", 0);
      _showProgress(true); return;
    }
    // Auf Duplikate auf Queue-Ebene (MatNr+Werk) prüfen – gleiche MatNr mit verschiedenen Werken ist erlaubt
    var queueKeys = _queue.map(function(q) { return q.matnr + "__" + q.werk; });
    var uniqueKeys = queueKeys.filter(function(v, i, a) { return a.indexOf(v) === i; });
    if (uniqueKeys.length !== queueKeys.length) {
      _setProgress("⚠️ Dieselbe Materialnummer+Werk-Kombination doppelt vorhanden.", 0);
      _showProgress(true); return;
    }

    _entries    = new Array(_queue.length).fill(null);
    _scanTimes  = new Array(_queue.length).fill(0);
    _currentIdx = 0;
    _scanSessionStart = Date.now();
    _scanState  = "scanning";

    // UI sperren
    rows.forEach(function(inp) { inp.disabled = true; inp.className = "cp-inp"; });
    document.getElementById("sapCmpAddBtn") && (document.getElementById("sapCmpAddBtn").disabled = true);
    document.querySelectorAll(".cp-inp-rm").forEach(function(b) { b.disabled = true; });
    document.querySelectorAll(".cp-row-werke button").forEach(function(b) { b.disabled = true; });

    _setScanBtn(false); _setStopBtn(true); _showProgress(true);

    _kickoffScan(0);
    _startPoll();

    // Panel-Tab-ID merken für Rückkehr nach Tab-Aktivierung
    try {
      chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
        if (tabs && tabs[0]) _panelTabId = tabs[0].id;
      });
    } catch(e) {}
  }

  // ── Queue-Item i starten ───────────────────────────────────
  function _kickoffScan(i) {
    var item  = _queue[i];
    var matnr = item.matnr;
    var werk  = item.werk;
    _scanTimes[i] = Date.now();

    // Input-Status aktualisieren (nach MatNr-Index) – DOM einmal cachen
    var allInps = Array.from(document.querySelectorAll("#sapCmpInpList .cp-inp"));
    _matnrs.forEach(function(m, j) {
      var inp = allInps[j];
      if (!inp) return;
      var qIdxForM = [];
      _queue.forEach(function(q, qi) { if (q.matnr === m) qIdxForM.push(qi); });
      var allDone   = qIdxForM.every(function(qi) { return qi < i; });
      var anyActive = qIdxForM.some(function(qi) { return qi === i; });
      if (allDone)        { inp.className = "cp-inp done-ok"; _setInpStatus(j, "✓ fertig", "#4ade80"); }
      else if (anyActive) { inp.className = "cp-inp scanning"; _setInpStatus(j, "⏳ " + werk + "…", COLORS[j]); }
      else                { inp.className = "cp-inp"; _setInpStatus(j, "ausstehend", "#374151"); }
    });

    var werkColor = werk === "1000" ? "#3fb950" : "#79c0ff";
    _setProgress(
      "Scanne " + (i + 1) + " / " + _queue.length + ": " + matnr +
      " <span style='color:" + werkColor + "'>[" + werk + "]</span>…",
      Math.round((i / _queue.length) * 100)
    );

    var body = document.getElementById("sapCmpBody");
    if (body) body.innerHTML = "<div class='cp-empty'><div class='cp-empty-icon'>🔍</div>" +
      "<div>Scanne <strong style='color:" + COLORS[i % COLORS.length] + "'>" + _esc(matnr) + "</strong>" +
      " <span style='color:" + werkColor + ";font-size:11px'>[Werk " + _esc(werk) + "]</span>" +
      " (" + (i + 1) + " / " + _queue.length + ")…<br>" +
      "<span style='color:#374151;font-size:11px'>SAP-Tab öffnet sich automatisch</span></div></div>";

    try {
      localStorage.removeItem("sapBatchAborted");
      localStorage.removeItem("sapWerkValMode");
      localStorage.removeItem("sapWerkValFields");
      localStorage.setItem("sapCompareMode",   "1");
      localStorage.setItem("sapExcelOnlyMode", "1");

      // Queue als Objekte speichern {matnr, werk} damit content.js das Werk kennt
      var remaining = _queue.slice(i + 1);
      var queueForStorage = remaining.map(function(q) { return { matnr: q.matnr, werk: q.werk }; });

      localStorage.setItem("sapAutoScan",         JSON.stringify({ matnr: matnr, werk: werk, ts: _scanTimes[i] }));
      localStorage.setItem("sapBatchQueue",        JSON.stringify(queueForStorage));
      localStorage.setItem("sapBatchTotal",        String(_queue.length));
      localStorage.setItem("sapBatchCurrentMatnr", matnr);
      // sapCompareWerk nur für 2000 setzen – bei 1000 ist Default nach F3 korrekt
      if (werk && werk !== "1000") {
        localStorage.setItem("sapCompareWerk", werk);
      } else {
        localStorage.removeItem("sapCompareWerk");
      }
    } catch(e) {}

    // Nur erstes Item öffnet neuen Tab; danach übernimmt der bestehende SAP-Tab
    if (i === 0) {
      var sapBase = window.SAP_BASE_URL || "https://sap.example.com";
      var sapPath = window.MM03_PATH ||
        "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#Material-display?sap-ui-tech-hint=GUI";
      // Tab via background öffnen damit wir die ID haben und ihn aktivieren können
      chrome.runtime.sendMessage(
        { type: "openCompareTab", url: sapBase + sapPath },
        function(resp) {
          if (resp && resp.tabId) _scanTabId = resp.tabId;
        }
      );
    }
  }

  // ── Poll ───────────────────────────────────────────────────
  // Verwendet chrome.storage.onChanged statt setInterval, damit Chrome-Tab-Throttling
  // (Fenster unfokussiert → Timers auf 1 Hz gedrosselt) kein Problem ist.
  function _pollTick(res) {
    if (_scanState !== "scanning") return; // Guard gegen parallel laufende Callbacks
        var hist = (res && res[HIST_KEY]) ? res[HIST_KEY] : [];
        var i    = _currentIdx;
        if (i >= _queue.length) return;

        var item  = _queue[i];
        var entry = _findFreshEntry(hist, item.matnr, item.werk, _scanTimes[i]);

        // Timeout: wenn nach 60s kein Eintrag → überspringen (ungültige MatNr etc.)
        if (!entry) {
          if (_scanTimes[i] && (Date.now() - _scanTimes[i]) > 60000) {
            _entries[i] = null; // kein Ergebnis
            _setInpStatus(_matnrs.indexOf(item.matnr), "⚠ Skip", "#d29922");
            // Restliche Items nutzen _scanSessionStart als Untergrenze damit
            // bereits gescannte History-Einträge noch gefunden werden
            _currentIdx++;
            for (var j = _currentIdx; j < _queue.length; j++) {
              if (!_scanTimes[j]) _scanTimes[j] = _scanSessionStart;
            }
            if (_currentIdx >= _queue.length) {
              _scanState = "done";
              _stopPoll();
              _setScanBtn(true); _setStopBtn(false);
              _renderComparison();
            }
          }
          return;
        }
        _entries[i] = entry;
        // ── Analytics: Compare-Scan loggen (einzige Datenquelle) ─
        try {
          if (window.SAPAnalytics && window.SAPAnalytics.record && entry.fields) {
            var _cDauer = _scanTimes[i] ? Math.round((Date.now() - _scanTimes[i]) / 1000) : null;
            window.SAPAnalytics.record(item.matnr, entry.fields, _cDauer, item.werk || "1000", "COMPARE");
          }
        } catch(e) {}
        _setInpStatus(
          _matnrs.indexOf(item.matnr),
          "✓ " + item.werk,
          "#4ade80"
        );

        _currentIdx++;

        if (_currentIdx < _queue.length) {
          var nextItem = _queue[_currentIdx];
          // Timestamp genau jetzt setzen — _findFreshEntry nimmt ohnehin den neuesten Eintrag,
          // also brauchen wir keinen Puffer zurück. Puffer zurück war der Bug: er liess
          // Einträge vom vorherigen Scan (gleiche MatNr, anderes Werk) als gültig durch.
          _scanTimes[_currentIdx] = Date.now();

          try {
            if (nextItem.werk && nextItem.werk !== "1000") {
              localStorage.setItem("sapCompareWerk", nextItem.werk);
            } else {
              localStorage.removeItem("sapCompareWerk");
            }
            localStorage.setItem("sapAutoScan", JSON.stringify({
              matnr: nextItem.matnr,
              werk:  nextItem.werk,
              ts:    _scanTimes[_currentIdx]
            }));
            // Scan-Tab kurz aktivieren damit Chrome ihn nicht drosselt
            chrome.runtime.sendMessage({
              type: "activateCompareTab",
              returnTabId: _panelTabId,
              activeDuration: 300
            });
          } catch(e) {}

          var werkColor2 = nextItem.werk === "1000" ? "#3fb950" : "#79c0ff";
          _setProgress(
            "Scanne " + (_currentIdx + 1) + " / " + _queue.length + ": " +
            nextItem.matnr + " [" + nextItem.werk + "]…",
            Math.round((_currentIdx / _queue.length) * 100)
          );
          var nextInpIdx = _matnrs.indexOf(nextItem.matnr);
          var nextInp = document.querySelectorAll("#sapCmpInpList .cp-inp")[nextInpIdx];
          if (nextInp) { nextInp.className = "cp-inp scanning"; }
          _setInpStatus(nextInpIdx, "⏳ " + nextItem.werk + "…", COLORS[nextInpIdx]);

          var body = document.getElementById("sapCmpBody");
          if (body) body.innerHTML = "<div class='cp-empty'><div class='cp-empty-icon'>🔍</div>" +
            "<div>Scanne <strong style='color:" + COLORS[nextInpIdx % COLORS.length] + "'>" +
            _esc(nextItem.matnr) + "</strong>" +
            " <span style='color:" + werkColor2 + ";font-size:11px'>[Werk " + _esc(nextItem.werk) + "]</span>" +
            " (" + (_currentIdx + 1) + " / " + _queue.length + ")…<br>" +
            "<span style='color:#374151;font-size:11px'>SAP-Tab wechselt automatisch</span></div></div>";

        } else {
          // Alle fertig
          _scanState = "done";
          _stopPoll();
          try {
            localStorage.removeItem("sapCompareMode");
            localStorage.removeItem("sapExcelOnlyMode");
            localStorage.removeItem("sapBatchQueue");
            localStorage.removeItem("sapBatchTotal");
            localStorage.removeItem("sapBatchCurrentMatnr");
            localStorage.removeItem("sapCompareWerk");
          } catch(e) {}

          _setProgress("Fertig ✓", 100);
          _setScanBtn(true); _setStopBtn(false);

          document.querySelectorAll("#sapCmpInpList .cp-inp").forEach(function(inp) { inp.disabled = false; });
          var addBtn = document.getElementById("sapCmpAddBtn");
          if (addBtn) addBtn.disabled = false;
          document.querySelectorAll(".cp-inp-rm").forEach(function(b) { b.disabled = false; });
          document.querySelectorAll(".cp-row-werke button").forEach(function(b) { b.disabled = false; });

          var doneInps = Array.from(document.querySelectorAll("#sapCmpInpList .cp-inp"));
          _matnrs.forEach(function(m, j) {
            if (doneInps[j]) doneInps[j].className = "cp-inp done-ok";
            _setInpStatus(j, "✓ fertig", "#4ade80");
          });
          _renderComparison();
          // Scan-Tab schliessen + Fokus zurück zum Panel
          chrome.runtime.sendMessage({ type: "closeCompareTab" });
          _scanTabId = null;
          if (_panelTabId) {
            chrome.tabs.update(_panelTabId, { active: true }, function() { void chrome.runtime.lastError; });
          }
        }
  }

  function _startPoll() {
    _stopPoll(); // cleanup falls noch aktiv

    // Sofort einmal prüfen (Scan könnte schon fertig sein)
    chrome.storage.local.get(HIST_KEY, function(res) { _pollTick(res); });

    // Listener statt setInterval – feuert zuverlässig auch wenn Fenster nicht fokussiert
    _storageListener = function(changes, area) {
      if (area !== "local") return;
      if (!changes[HIST_KEY]) return;
      var res = {};
      res[HIST_KEY] = changes[HIST_KEY].newValue;
      _pollTick(res);
    };
    chrome.storage.onChanged.addListener(_storageListener);
  }

  function _stopPoll() {
    if (_storageListener) {
      chrome.storage.onChanged.removeListener(_storageListener);
      _storageListener = null;
    }
    // Legacy-Cleanup falls noch ein Timer aus alter Version läuft
    if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
  }

  // Findet den NEUESTEN History-Eintrag der zu MatNr + Werk + Timestamp passt
  // Strikter Werk-Match: 2000-Scan darf nie einen 1000-Eintrag bekommen und umgekehrt
  function _findFreshEntry(hist, matnr, werk, since) {
    var m = matnr.trim().toLowerCase();
    var best = null;
    for (var i = 0; i < hist.length; i++) {
      var h = hist[i];
      if (!h.ts || h.ts <= since) continue;
      if (!h.matnr || h.matnr.trim().toLowerCase() !== m) continue;
      if (!h.fields || Object.keys(h.fields).length === 0) continue;

      // Strikter Werk-Match:
      // - Eintrag hat kein Werk → nur akzeptieren wenn wir 1000 suchen (historischer Default)
      // - Eintrag hat ein Werk → muss exakt übereinstimmen
      var entryWerk = h.werk || "";
      var wantWerk  = werk   || "";
      var werkMatch = (entryWerk === wantWerk) ||
                      (entryWerk === "" && wantWerk === "1000") ||
                      (entryWerk === "1000" && wantWerk === "");
      if (!werkMatch) continue;

      // Neuesten Eintrag bevorzugen
      if (!best || h.ts > best.ts) best = h;
    }
    return best;
  }

  // ── Stopp ──────────────────────────────────────────────────
  function _stopScan() {
    _scanState = "idle";
    _stopPoll();
    try { chrome.runtime.sendMessage({ type: "closeCompareTab" }); } catch(e) {}
    _scanTabId = null;
    try {
      localStorage.setItem("sapBatchAborted", "1");
      localStorage.removeItem("sapCompareMode");
      localStorage.removeItem("sapExcelOnlyMode");
      localStorage.removeItem("sapBatchQueue");
      localStorage.removeItem("sapBatchTotal");
      localStorage.removeItem("sapBatchCurrentMatnr");
      localStorage.removeItem("sapCompareWerk");
    } catch(e) {}
    _setScanBtn(true); _setStopBtn(false); _showProgress(false);
    var toolbar = document.getElementById("sapCmpToolbar");
    if (toolbar) toolbar.classList.remove("visible");
    if (_panel) {
      var titleEl = _panel.querySelector(".cp-title");
      if (titleEl) titleEl.innerHTML = "⚖️ Materialien vergleichen – alle Felder (Live)";
    }
    document.querySelectorAll("#sapCmpInpList .cp-inp").forEach(function(inp) { inp.disabled = false; inp.className = "cp-inp"; });
    document.querySelectorAll(".cp-row-werke button").forEach(function(b) { b.disabled = false; });
    var addBtn = document.getElementById("sapCmpAddBtn");
    if (addBtn) addBtn.disabled = false;
    _matnrs.forEach(function(m, i) { _setInpStatus(i, "", ""); });
  }

  // ── Vergleich rendern ──────────────────────────────────────
  // _rowsByMatnr: { matnr -> [{name, val2210, val2230, isDiff}] }
  var _rowsByMatnr = {};
  var _baseline    = {};  // key → { ts, rows: [{name,val}] }
  var BASELINE_KEY = "sapCompareBaseline";

  // Baseline beim Init laden — und bei jedem _renderSections neu laden
  // damit Storage-Async-Timing kein Problem ist
  function _loadBaseline(cb) {
    chrome.storage.local.get(BASELINE_KEY, function(res) {
      // Merge Storage-State in Memory-State (nicht ersetzen — Memory hat Priorität)
      if (res && res[BASELINE_KEY]) {
        var stored = res[BASELINE_KEY];
        Object.keys(stored).forEach(function(k) {
          if (!_baseline[k]) _baseline[k] = stored[k];
        });
      }
      if (cb) cb();
    });
  }
  _loadBaseline();


  function _renderComparison() {
    var body    = document.getElementById("sapCmpBody");
    var summary = document.getElementById("sapCmpSummary");
    if (!body) return;

    if (!_entries.some(Boolean)) {
      body.innerHTML = "<div class='cp-empty'><div class='cp-empty-icon'>📭</div><div>Keine Scan-Ergebnisse.</div></div>";
      return;
    }

    // Pro Queue-Item (MatNr+Werk) eine Sektion

    _rowsByMatnr = {};
    var totalFields = 0;

    _queue.forEach(function(item, qi) {
      var werk = item.werk || "1000";
      var key = item.matnr + "__" + werk;
      var entry = _entries[qi];
      if (!entry || !entry.fields) {
        _rowsByMatnr[key] = { matnr: item.matnr, werk: werk, rows: [], skipped: true };
        return;
      }

      var allFields = {};
      Object.keys(entry.fields).forEach(function(id) {
        var f = entry.fields[id];
        allFields[id] = (f && f.name) ? f.name : id;
      });

      var fieldIds = Object.keys(allFields).sort(function(a, b) {
        return allFields[a].localeCompare(allFields[b], "de");
      });

      var rows = [];
      var seenNames = {}; // feldname → index in rows[]
      fieldIds.forEach(function(id) {
        var fieldName = allFields[id];
        var f = entry.fields[id];
        var val = String(f.val !== undefined && f.val !== null ? f.val : "").trim();
        if (val === "") return;
        if (seenNames.hasOwnProperty(fieldName)) {
          // Feld bereits vorhanden: neuen Wert nur übernehmen wenn er "besser" ist
          // (nicht "0" / "0.00" / "0,00" wenn bereits ein echter Wert da ist)
          var existing = rows[seenNames[fieldName]].val;
          var existingIsZero = /^[0,\.]+$/.test(existing);
          var newIsZero = /^[0,\.]+$/.test(val);
          if (existingIsZero && !newIsZero) {
            rows[seenNames[fieldName]].val = val; // besseren Wert einsetzen
          }
          return;
        }
        seenNames[fieldName] = rows.length;
        rows.push({ name: fieldName, val: val });
      });

      _rowsByMatnr[key] = { matnr: item.matnr, werk: werk, rows: rows, skipped: false,
        bez: entry.bez || entry.designation || entry.name || "" };
      totalFields += rows.length;
    });

    // Diff zuerst berechnen (brauchen wir bevor wir leere Diff-Felder ergänzen)
    _buildGlobalDiff();

    // Leere Diff-Felder nachträglich in jede Karte einfügen:
    // Wenn ein Feld bei Karte A einen Wert hat aber bei Karte B fehlt,
    // wird es bei B als leer eingefügt damit beide Karten dasselbe Feld zeigen.
    var activeKeys = Object.keys(_rowsByMatnr).filter(function(k) {
      return !_rowsByMatnr[k].skipped;
    });
    activeKeys.forEach(function(key) {
      var data = _rowsByMatnr[key];
      var presentNames = {};
      data.rows.forEach(function(r) { presentNames[r.name] = true; });
      Object.keys(_globalDiffSet).forEach(function(fieldName) {
        if (!_globalDiffSet[fieldName]) return;    // kein Diff -> nicht einfuegen
        if (presentNames[fieldName]) return;        // schon vorhanden -> skip
        data.rows.push({ name: fieldName, val: "", empty: true });
      });
      // Alphabetisch neu sortieren
      data.rows.sort(function(a, b) { return a.name.localeCompare(b.name, "de"); });
    });

    // Toolbar einblenden + State zurücksetzen
    var toolbar = document.getElementById("sapCmpToolbar");
    if (toolbar) toolbar.classList.add("visible");
    var searchInp = document.getElementById("sapCmpSearch");
    if (searchInp) { searchInp.value = ""; _searchTerm = ""; }

    // diffCount schon vor _renderSections berechnen damit _globalFilter korrekt gesetzt ist
    var diffCount = Object.keys(_globalDiffSet).filter(function(k) { return _globalDiffSet[k]; }).length;

    // Automatisch auf ≠ wechseln wenn Diffs vorhanden – BEVOR _renderSections
    _globalFilter = diffCount > 0 ? "diff" : "all";
    document.querySelectorAll("#sapCmpToolbar .cp-gf-btn").forEach(function(b) {
      var label = b.textContent;
      b.classList.toggle("active",
        (_globalFilter === "all"  && label === "Alle") ||
        (_globalFilter === "diff" && label === "≠ Unterschiede")
      );
    });

    // Sektionen rendern (einmal, mit korrektem _globalFilter)
    _renderSections();

    if (summary) {
      summary.style.display = "flex";
      var sectionCount = Object.keys(_rowsByMatnr).length;
      summary.innerHTML =
        "<span class='cp-sum-scans'>" + sectionCount + " Scan" + (sectionCount !== 1 ? "s" : "") + "</span>" +
        "<span class='cp-sum-fields'>· " + totalFields + " Felder total</span>" +
        (diffCount > 0
          ? " <span style='color:#f87171;font-weight:700'>· " + diffCount + " Unterschied" + (diffCount !== 1 ? "e" : "") + "</span>"
          : " <span style='color:#4ade80;font-weight:700'>· Alle gleich ✓</span>");

      // Panel-Titel aktualisieren
      var titleEl = _panel && _panel.querySelector(".cp-title");
      if (titleEl) {
        titleEl.innerHTML = diffCount > 0
          ? "⚖️ Materialien vergleichen <span style='color:#f87171;font-weight:700;margin-left:6px'>· " + diffCount + " Unterschiede</span>"
          : "⚖️ Materialien vergleichen <span style='color:#4ade80;font-weight:700;margin-left:6px'>· Alle gleich ✓</span>";
      }
    }
  }

  // ── Delta zwischen Baseline-Rows und aktuellen Rows ─────
  // rows = [{name, val}]
  function _computeCompareDelta(baseRows, newRows) {
    var baseMap = {};
    baseRows.forEach(function(r) { baseMap[r.name] = r.val; });
    var newMap = {};
    newRows.filter(function(r) { return !r.empty; }).forEach(function(r) { newMap[r.name] = r.val; });

    var added = {}, changed = {}, removed = {};
    Object.keys(newMap).forEach(function(k) {
      if (!(k in baseMap))             added[k]   = newMap[k];
      else if (baseMap[k] !== newMap[k]) changed[k] = { from: baseMap[k], to: newMap[k] };
    });
    Object.keys(baseMap).forEach(function(k) {
      if (!(k in newMap))              removed[k] = baseMap[k];
    });
    var hasChanges = Object.keys(added).length || Object.keys(changed).length || Object.keys(removed).length;
    return hasChanges ? { added: added, changed: changed, removed: removed } : null;
  }

  function _fmtDate(ts) {
    if (!ts) return "–";
    var d = new Date(ts);
    return d.getDate() + "." + (d.getMonth()+1) + "." + String(d.getFullYear()).slice(2) +
           " " + String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0");
  }

  // Globale Diff-Map: { feldname → Set aller Werte über alle Karten }
  // Ein Feld gilt als "unterschiedlich" sobald es mehr als einen eindeutigen Wert gibt.
  var _globalDiffSet = {};   // feldname → true wenn irgendwo verschieden

  function _buildGlobalDiff() {
    _globalDiffSet = {};
    // Alle bekannten Feldnamen über alle Karten sammeln (nur echte Felder, keine Platzhalter)
    var allFieldNames = {};
    var activeKeys = Object.keys(_rowsByMatnr).filter(function(k) {
      return !_rowsByMatnr[k].skipped && _rowsByMatnr[k].rows;
    });
    activeKeys.forEach(function(key) {
      _rowsByMatnr[key].rows.forEach(function(r) {
        if (!r.empty) allFieldNames[r.name] = true;  // keine Platzhalter mitzählen
      });
    });

    // Für jede Karte: echte Felder eintragen, fehlende als ""
    var fieldVals = {};
    activeKeys.forEach(function(key) {
      var data = _rowsByMatnr[key];
      var presentNames = {};
      // Nur echte Felder als "vorhanden" markieren
      data.rows.forEach(function(r) { if (!r.empty) presentNames[r.name] = true; });
      // Echte Felder eintragen
      data.rows.forEach(function(r) {
        if (r.empty) return;  // Platzhalter überspringen
        if (!fieldVals[r.name]) fieldVals[r.name] = [];
        fieldVals[r.name].push(r.val);
      });
      // Fehlende Felder als "" eintragen
      Object.keys(allFieldNames).forEach(function(name) {
        if (!presentNames[name]) {
          if (!fieldVals[name]) fieldVals[name] = [];
          fieldVals[name].push("");
        }
      });
    });

    // Feld ist "diff" wenn mind. 2 verschiedene Werte existieren (inkl. "")
    Object.keys(fieldVals).forEach(function(name) {
      var vals = fieldVals[name];
      var first = vals[0];
      _globalDiffSet[name] = vals.some(function(v) { return v !== first; });
    });
  }

  function _renderSections() {
    _renderSectionsImpl();
  }

  function _renderSectionsImpl() {
    var body = document.getElementById("sapCmpBody");
    if (!body) return;

    var keys = Object.keys(_rowsByMatnr);
    if (!keys.length) {
      body.innerHTML = "";
      var empty = document.createElement("div");
      empty.className = "cp-empty";
      empty.innerHTML = "<div class='cp-empty-icon'>📭</div><div>Keine Ergebnisse.</div>";
      body.appendChild(empty);
      return;
    }

    body.innerHTML = "";

    keys.forEach(function(key, ki) {
      var data = _rowsByMatnr[key];
      var color = COLORS[ki % COLORS.length];

      var section = document.createElement("div");
      section.className = "cp-section";
      section.dataset.key = key;
      section.style.flexBasis = _cardWidth + "px";

      // ── Header ──
      var hdr = document.createElement("div");
      hdr.className = "cp-sec-hdr";

      // Linke Seite: MatNr + Bezeichnung gestapelt
      var hdrLeft = document.createElement("div");
      hdrLeft.className = "cp-sec-hdr-left";

      var matnrSpan = document.createElement("span");
      matnrSpan.className = "cp-sec-matnr";
      matnrSpan.style.color = color;
      matnrSpan.textContent = data.matnr;
      hdrLeft.appendChild(matnrSpan);

      // Bezeichnung aus History-Eintrag holen
      if (data.bez) {
        var bezSpan = document.createElement("span");
        bezSpan.className = "cp-sec-bez";
        bezSpan.textContent = data.bez;
        bezSpan.title = data.bez;
        hdrLeft.appendChild(bezSpan);
      }

      var werkSpan = document.createElement("span");
      werkSpan.className = "cp-sec-werk cp-sec-werk-" + data.werk;
      werkSpan.textContent = data.werk;

      hdr.appendChild(hdrLeft);
      hdr.appendChild(werkSpan);

      if (data.skipped) {
        var skipSpan = document.createElement("span");
        skipSpan.className = "cp-sec-skip";
        skipSpan.textContent = "⚠ Übersprungen";
        hdr.appendChild(skipSpan);
        section.appendChild(hdr);
        body.appendChild(section);
        return;
      }

      var countSpan = document.createElement("span");
      countSpan.className = "cp-sec-count";
      hdr.appendChild(countSpan);

      // Filter-Chips
      var filters = document.createElement("span");
      filters.className = "cp-sec-filters";
      [["all","Alle"],["diff","≠"],["same","="]].forEach(function(pair) {
        var f = pair[0], label = pair[1];
        var btn = document.createElement("button");
        btn.className = "cp-filter-btn" + (f === _globalFilter ? " active" : "");
        btn.dataset.filter = f;
        btn.textContent = label;
        btn.onclick = (function(filter, sec, k) {
          return function() {
            sec.querySelectorAll(".cp-filter-btn").forEach(function(b) { b.classList.remove("active"); });
            btn.classList.add("active");
            _renderSectionTable(sec, k, filter);
          };
        })(f, section, key);
        filters.appendChild(btn);
      });

      // Baseline-Button in filters einfügen (bleibt im sichtbaren Bereich)
      (function(captureKey, captureData, captureSection) {
        var bl = _baseline[captureKey];

        var blBtn = document.createElement("button");
        blBtn.className = "cp-baseline-btn";
        blBtn.style.cssText = "font-size:9px;padding:1px 7px;border-radius:4px;margin-left:4px;white-space:nowrap";
        blBtn.title = bl
          ? "Baseline löschen (" + _fmtDate(bl.ts) + ")"
          : "Aktuellen Stand als Baseline einfrieren";

        function _refreshBaselineUI() {
          var b2 = _baseline[captureKey];
          if (b2) {
            blBtn.textContent = "⊘ Baseline";
            blBtn.style.color = "#4ade80";
            blBtn.style.borderColor = "rgba(74,222,128,0.4)";
            blBtn.style.background = "rgba(74,222,128,0.08)";
            blBtn.title = "Baseline löschen (" + _fmtDate(b2.ts) + ")";
          } else {
            blBtn.textContent = "⊞ Baseline";
            blBtn.style.color = "#4a7a9b";
            blBtn.style.borderColor = "rgba(59,139,245,0.25)";
            blBtn.style.background = "transparent";
            blBtn.title = "Aktuellen Stand als Baseline einfrieren";
          }
          // Delta-Badge aktualisieren
          var oldBadge = hdr.querySelector(".cp-delta-badge");
          if (oldBadge) oldBadge.remove();
          if (!b2 || !captureData.rows) return;
          var delta = _computeCompareDelta(b2.rows, captureData.rows);
          if (!delta) return;
          var badge = document.createElement("span");
          badge.className = "cp-delta-badge";
          badge.style.cssText = "display:inline-flex;gap:3px;align-items:center;margin-left:4px;cursor:pointer";
          badge.title = "Δ seit Baseline " + _fmtDate(b2.ts) + " — klicken für Details";
          var nAdd = Object.keys(delta.added).length;
          var nChg = Object.keys(delta.changed).length;
          var nRem = Object.keys(delta.removed).length;
          if (nAdd) badge.innerHTML += "<span style='font-size:9px;padding:1px 5px;border-radius:3px;background:rgba(52,211,153,0.15);color:#34d399;border:1px solid rgba(52,211,153,0.3)'>+" + nAdd + "</span>";
          if (nChg) badge.innerHTML += "<span style='font-size:9px;padding:1px 5px;border-radius:3px;background:rgba(251,191,36,0.15);color:#fbbf24;border:1px solid rgba(251,191,36,0.3)'>~" + nChg + "</span>";
          if (nRem) badge.innerHTML += "<span style='font-size:9px;padding:1px 5px;border-radius:3px;background:rgba(248,113,113,0.15);color:#f87171;border:1px solid rgba(248,113,113,0.3)'>-" + nRem + "</span>";
          // Klick → Detail-Panel
          badge.addEventListener("click", function(e) {
            e.stopPropagation();
            var ex = captureSection.querySelector(".cp-delta-detail");
            if (ex) { ex.remove(); return; }
            var detail = document.createElement("div");
            detail.className = "cp-delta-detail";
            detail.style.cssText = "padding:8px 12px;background:rgba(6,9,15,0.95);border-top:1px solid #141c2e;font-size:11px";
            var dtitle = document.createElement("div");
            dtitle.style.cssText = "font-size:9px;color:#3a5a78;font-weight:600;letter-spacing:.05em;margin-bottom:6px";
            dtitle.textContent = "ÄNDERUNGEN seit Baseline (" + _fmtDate(b2.ts) + ")";
            detail.appendChild(dtitle);
            var drows = [];
            Object.keys(delta.added).forEach(function(k)   { drows.push({k:k,type:"add",to:delta.added[k]}); });
            Object.keys(delta.changed).forEach(function(k) { drows.push({k:k,type:"chg",from:delta.changed[k].from,to:delta.changed[k].to}); });
            Object.keys(delta.removed).forEach(function(k) { drows.push({k:k,type:"rem",to:delta.removed[k]}); });
            drows.forEach(function(r) {
              var row = document.createElement("div");
              row.style.cssText = "display:flex;gap:6px;align-items:baseline;padding:2px 0;border-bottom:1px solid #0d1520";
              var col = {add:"#34d399",chg:"#fbbf24",rem:"#f87171"}[r.type];
              var icon = {add:"+",chg:"~",rem:"-"}[r.type];
              row.innerHTML =
                "<span style='font-size:9px;color:" + col + ";width:10px;flex-shrink:0'>" + icon + "</span>" +
                "<span style='color:#3a5a78;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0' title='" + _esc(r.k) + "'>" + _esc(r.k) + "</span>" +
                (r.from ? "<span style='color:#f87171;font-family:monospace;text-decoration:line-through;font-size:10px;flex-shrink:0'>" + _esc(r.from) + "</span><span style='color:#3a5a78;margin:0 3px;flex-shrink:0'>→</span>" : "") +
                "<span style='color:" + col + ";font-family:monospace;font-size:10px;flex-shrink:0'>" + _esc(r.to) + "</span>";
              detail.appendChild(row);
            });
            var secBody = captureSection.querySelector(".cp-sec-body");
            if (secBody) captureSection.insertBefore(detail, secBody);
            else captureSection.appendChild(detail);
          });
          hdr.appendChild(badge);
        }

        blBtn.addEventListener("click", function(e) {
          e.stopPropagation();
          if (_baseline[captureKey]) {
            // Baseline löschen
            delete _baseline[captureKey];
          } else {
            // Baseline setzen: aktuelle rows aus _rowsByMatnr
            if (!captureData.rows) return;
            _baseline[captureKey] = {
              ts:   Date.now(),
              rows: captureData.rows.filter(function(r) { return !r.empty; }).map(function(r) { return {name:r.name, val:r.val}; })
            };
          }
          // In Storage persistieren — erst nach bestätigtem Write refreshen
          var obj = {}; obj[BASELINE_KEY] = _baseline;
          chrome.storage.local.set(obj, function() {
            _refreshBaselineUI();
          });
        });

        _refreshBaselineUI();
        filters.appendChild(blBtn);
      })(key, data, section);

      hdr.appendChild(filters);
      section.appendChild(hdr);

      // ── Tabellen-Body ──
      var secBody = document.createElement("div");
      secBody.className = "cp-sec-body";
      section.appendChild(secBody);

      _renderSectionTable(section, key, _globalFilter);
      body.appendChild(section);
    });

    // Scroll-Sync zwischen allen Karten
    _attachScrollSync();
  }

  // Alle Sektionen neu rendern (z.B. nach Suchbegriff-Änderung)
  function _reRenderAllSections() {
    document.querySelectorAll("#sapCmpBody .cp-section").forEach(function(sec) {
      var key = sec.dataset.key;
      if (!key) return;
      var activeFilter = _globalFilter;
      var activeBtn = sec.querySelector(".cp-filter-btn.active");
      if (activeBtn && activeBtn.dataset.filter) activeFilter = activeBtn.dataset.filter;
      _renderSectionTable(sec, key, activeFilter);
    });
    // Kein _attachScrollSync hier – Listener bleiben von _renderSections erhalten
  }

  // Scroll-Sync: alle cp-sec-body gemeinsam scrollen
  function _attachScrollSync() {
    var bodies = Array.from(document.querySelectorAll("#sapCmpBody .cp-sec-body"));
    bodies.forEach(function(el) {
      // alten Listener entfernen und neu anhängen
      el._cpSyncHandler && el.removeEventListener("scroll", el._cpSyncHandler);
      el._cpSyncHandler = function() {
        if (!_scrollSync || _scrollLock) return;
        _scrollLock = true;
        var top = el.scrollTop;
        bodies.forEach(function(other) {
          if (other !== el) other.scrollTop = top;
        });
        _scrollLock = false;
      };
      el.addEventListener("scroll", el._cpSyncHandler, { passive: true });
    });
  }

  function _renderSectionTable(section, key, filter) {
    var data = _rowsByMatnr[key];
    if (!data) return;
    var secBody = section.querySelector(".cp-sec-body");
    if (!secBody) return;
    secBody.innerHTML = "";

    var rows = data.rows || [];
    if (!rows.length) {
      secBody.innerHTML = "<div class='cp-section-empty'>Keine Felder.</div>";
      return;
    }

    // Filter anwenden: diff/same basiert auf globalem Vergleich über ALLE Karten
    var filtered = rows.filter(function(r) {
      if (filter === "diff") return !!_globalDiffSet[r.name];
      if (filter === "same") return !_globalDiffSet[r.name];
      return true;
    });

    // Suchfilter anwenden
    if (_searchTerm) {
      filtered = filtered.filter(function(r) {
        return r.name.toLowerCase().indexOf(_searchTerm) !== -1 ||
               (!r.empty && r.val.toLowerCase().indexOf(_searchTerm) !== -1);
      });
    }

    // Feldanzahl + Diff-Count im Header (leere Einträge nicht mitzählen)
    var realRows = rows.filter(function(r) { return !r.empty; });
    var diffCount = rows.filter(function(r) { return !!_globalDiffSet[r.name]; }).length;
    var countSpan = section.querySelector(".cp-sec-count");
    if (countSpan) {
      countSpan.innerHTML = realRows.length + " Felder" +
        (diffCount > 0 ? " <span style='color:#f87171;font-weight:700'>· " + diffCount + " ≠</span>" : "");
    }

    if (!filtered.length) {
      secBody.innerHTML = "<div class='cp-section-empty'>Keine Felder für diesen Filter.</div>";
      return;
    }

    var werkColor = data.werk === "1000" ? "#3fb950" : "#79c0ff";
    var html = "<table class='cp-table'><thead><tr>" +
      "<th class='cp-th-field'>Feld</th>" +
      "<th style='color:" + werkColor + "'>" + _esc(data.werk) + "</th>" +
      "</tr></thead><tbody>";

    filtered.forEach(function(r) {
      var isDiff = !!_globalDiffSet[r.name];
      var isEmpty = !!r.empty;
      html += "<tr" + (isDiff ? " class='cp-diff'" : "") + (isEmpty ? " style='opacity:0.55'" : "") + ">";
      html += "<td class='cp-field-name'>" + (isDiff ? "<span class='cp-diff-dot'></span>" : "") + _esc(r.name) + "</td>";
      if (isEmpty) {
        html += "<td><span style='color:#374151;font-style:italic;font-size:11px'>–</span></td>";
      } else {
        html += "<td><span class='cp-val' style='color:" + werkColor + "'>" + _esc(r.val) + "</span></td>";
      }
      html += "</tr>";
    });

    secBody.innerHTML = html + "</tbody></table>";
  }


  // ── Hilfsfunktionen ────────────────────────────────────────
  function _setProgress(text, pct) {
    var t = document.getElementById("sapCmpProgressText");
    var b = document.getElementById("sapCmpBar");
    var s = document.getElementById("sapCmpProgressStep");
    if (t) t.innerHTML = text;
    if (b) b.style.width = pct + "%";
    if (s) s.textContent = pct === 100 ? "✓" : (_currentIdx + 1) + " / " + _queue.length;
  }
  function _showProgress(show) {
    var p = document.getElementById("sapCmpProgress");
    if (p) p.style.display = show ? "block" : "none";
  }
  function _setScanBtn(enabled) {
    var b = document.getElementById("sapCmpScanBtn");
    if (b) { b.disabled = !enabled; b.textContent = enabled ? "⚖️ Scan & Vergleichen" : "⏳ Scannt…"; }
  }
  function _setStopBtn(enabled) {
    var b = document.getElementById("sapCmpStopBtn");
    if (b) b.disabled = !enabled;
  }
  function _setInpStatus(idx, text, color) {
    var el = document.getElementById("sapCmpStatus" + idx);
    if (el) { el.textContent = text; el.style.color = color || "#6b7280"; }
  }
  function _esc(s) {
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  // ── Letzten Scan wiederholen ───────────────────────────────
  function repeatLast() {
    chrome.storage.local.get(HIST_KEY, function(res) {
      try {
        var hist = (res && res[HIST_KEY]) ? res[HIST_KEY] : [];
        if (!hist.length) { alert("Keine vorherigen Scans gefunden."); return; }
        var last = hist.find(function(h) { return h.ok === true && h.matnr && h.matnr !== "–" && !h.skipped; })
                || hist.find(function(h) { return h.matnr && h.matnr !== "–" && !h.skipped; })
                || hist[0];
        var matnr = last && last.matnr;
        if (!matnr || matnr === "–") { alert("Kein gültiger vorheriger Scan gefunden."); return; }
        if (typeof openAndScanMaterial === "function") {
          openAndScanMaterial(matnr);
        } else {
          var inp = document.getElementById("sapMM03Input");
          var btn = document.getElementById("sapMM03ScanBtn");
          if (inp) { inp.value = matnr; inp.dispatchEvent(new Event("input")); }
          if (btn) setTimeout(function() { btn.click(); }, 150);
        }
      } catch(e) { console.error("SAPCompare.repeatLast:", e); }
    });
  }

  // ── Tastenkürzel ───────────────────────────────────────────
  document.addEventListener("keydown", function(e) {
    if (e.ctrlKey && e.shiftKey && e.key === "C") { e.preventDefault(); openPanel(); }
  }, true);

  return { openPanel: openPanel, repeatLast: repeatLast };

})();
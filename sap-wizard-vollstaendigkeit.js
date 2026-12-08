// ============================================================ (v5.0)
// SAP Wizard – sap-wizard-vollstaendigkeit.js
// Vollständigkeits-Check: Stückliste, Arbeitsplan, Fertigungsversion
// ============================================================

(function () {
  if (window.__sapVollstaendigkeitLoaded) return;
  window.__sapVollstaendigkeitLoaded = true;

  var BASE_URL = "https://sap.example.com";

  // Modul-Scope: geteilt zwischen openPanel und runChecks
  var _summaryProgress    = null;
  var _summaryProgressBar = null;

  // Modul-Scope: werden von openPanel und runChecks gemeinsam genutzt
  var _activeWerkFilters = {};
  var _werkMap = {};
  var _dfMap   = {}; // matnr → true wenn Direktfertigung
  var BOM_SERVICE = "/sap/opu/odata/SAP/BILLOFMATERIALV2_SRV/C_BillOfMaterialTP";
  var PRODVER_SERVICE = "/sap/opu/odata/sap/MPE_MANAGE_PRODVER_SRV/C_ProdnVersObjPgTP";
  var WHEREUSED_SERVICE = "/sap/opu/odata/sap/BOMWHEREUSED_SRV/C_BOMwhereUsed";
  var BOM_DOWN_SERVICE = "/sap/opu/odata/SAP/BILLOFMATERIALV2_SRV/C_BillOfMaterialTP";

  // ── Panel öffnen / schliessen ─────────────────────────────
  // ── Panel öffnen / schliessen ─────────────────────────────
  function openPanel(targetMatnr) {
    var existing = document.getElementById("sapVollstaendigkeitPanel");
    if (existing) {
      // Panel schon offen — wenn Matnr angegeben, direkt zur Karte scrollen
      if (targetMatnr) { _scrollToCard(targetMatnr); }
      else { existing.remove(); }
      return;
    }

    var panel = document.createElement("div");
    panel.id = "sapVollstaendigkeitPanel";
    panel.style.cssText = [
      "position:fixed","top:50px","left:50%","transform:translateX(-50%)",
      "width:960px","min-width:680px","max-width:99vw",
      "max-height:88vh","display:flex","flex-direction:column",
      "background:linear-gradient(160deg,#080f1e 0%,#0b1a30 60%,#060d1a 100%)",
      "border:1.5px solid rgba(0,255,200,0.3)","border-radius:14px",
      "box-shadow:0 0 0 1px rgba(0,255,200,0.07),0 0 40px rgba(0,255,200,0.12),0 20px 60px rgba(0,0,0,0.8)",
      "z-index:2147483647","font-family:system-ui,sans-serif","font-size:13px","color:#c8f5ed",
      "overflow:hidden"
    ].join(";");

    // ── Resize handle ────────────────────────────────────────
    var resizeHandle = document.createElement("div");
    resizeHandle.style.cssText = "position:absolute;bottom:0;right:0;width:16px;height:16px;cursor:se-resize;z-index:10";
    resizeHandle.innerHTML = "<svg width='16' height='16' viewBox='0 0 16 16' style='opacity:0.3'><path d='M10 14L14 14L14 10M6 14L14 6' stroke='#64748b' stroke-width='1.5' fill='none'/></svg>";
    panel.appendChild(resizeHandle);
    (function() {
      var resizing = false, startW, startH, startX, startY;
      resizeHandle.addEventListener("mousedown", function(e) {
        resizing = true;
        startW = panel.offsetWidth; startH = panel.offsetHeight;
        startX = e.clientX; startY = e.clientY;
        // transform entfernen damit Position beim Resize stabil bleibt
        var r = panel.getBoundingClientRect();
        panel.style.left = r.left + "px";
        panel.style.top = r.top + "px";
        panel.style.transform = "none";
        e.preventDefault(); e.stopPropagation();
      });
      document.addEventListener("mousemove", function(e) {
        if (!resizing) return;
        var newW = Math.max(520, startW + (e.clientX - startX));
        var newH = Math.max(300, startH + (e.clientY - startY));
        panel.style.width = newW + "px";
        panel.style.height = newH + "px";
        panel.style.maxHeight = "none";
      });
      document.addEventListener("mouseup", function() { resizing = false; });
    })();

    // ── Header ───────────────────────────────────────────────
    var hdr = document.createElement("div");
    hdr.style.cssText = [
      "padding:12px 18px","display:flex","justify-content:space-between","align-items:center",
      "background:linear-gradient(90deg,rgba(0,255,200,0.06) 0%,transparent 100%)",
      "border-bottom:1px solid rgba(0,255,200,0.1)","cursor:grab","flex-shrink:0"
    ].join(";");

    var hdrLeft = document.createElement("div");
    hdrLeft.style.cssText = "display:flex;align-items:center;gap:10px";

    var grip = document.createElement("div");
    grip.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:2px;width:10px;opacity:0.4";
    for (var g = 0; g < 6; g++) {
      var dot = document.createElement("div");
      dot.style.cssText = "width:3px;height:3px;border-radius:50%;background:#00ffc8";
      grip.appendChild(dot);
    }
    var titleEl = document.createElement("div");
    titleEl.style.cssText = "font-size:14px;font-weight:700;letter-spacing:0.5px;color:#e0fff8";
    titleEl.innerHTML = "<span style='color:#00ffc8;margin-right:6px'>⬡</span>Vollständigkeits-Check";
    hdrLeft.appendChild(grip);
    hdrLeft.appendChild(titleEl);

    var closeBtn = document.createElement("button");
    closeBtn.innerHTML = "&#x2715;";
    closeBtn.style.cssText = [
      "background:rgba(255,255,255,0.05)","border:1px solid rgba(255,255,255,0.1)",
      "color:#aaa","cursor:pointer","font-size:14px","line-height:1",
      "width:26px","height:26px","border-radius:6px","display:flex","align-items:center","justify-content:center"
    ].join(";");
    closeBtn.onclick = function() { panel.remove(); };

    hdr.appendChild(hdrLeft);
    hdr.appendChild(closeBtn);

    // ── Input area ────────────────────────────────────────────
    var inputArea = document.createElement("div");
    inputArea.style.cssText = "padding:14px 18px;border-bottom:1px solid rgba(0,255,200,0.08);flex-shrink:0;display:flex;flex-direction:column;gap:10px";

    // ── Zeile 1: Filter ──────────────────────────────────────
    var filterLine = document.createElement("div");
    filterLine.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap";

    var werkLbl = document.createElement("span");
    werkLbl.textContent = "WERK";
    werkLbl.style.cssText = "font-size:9px;letter-spacing:1px;color:rgba(0,255,200,0.5);font-weight:700;flex-shrink:0";

    var werkBtnRow = document.createElement("div");
    werkBtnRow.style.cssText = "display:flex;gap:4px;flex-shrink:0";

    var filterDivider = document.createElement("div");
    filterDivider.style.cssText = "width:1px;height:20px;background:rgba(255,255,255,0.08);flex-shrink:0";

    filterLine.appendChild(werkLbl);
    filterLine.appendChild(werkBtnRow);
    filterLine.appendChild(filterDivider);

    var matWrap = document.createElement("div");
    matWrap.style.cssText = "display:flex;flex-direction:column;gap:4px;flex:1";
    var matLbl = document.createElement("label");
    matLbl.textContent = "MATERIALNUMMERN";
    matLbl.style.cssText = "font-size:9px;letter-spacing:1px;color:rgba(0,255,200,0.5);font-weight:700";
    var textarea = document.createElement("textarea");
    textarea.placeholder = "10001039\n10001040\n10001035";
    textarea.style.cssText = [
      "width:100%","height:72px","padding:7px 10px","font-size:12px","font-family:monospace",
      "background:rgba(0,255,200,0.05)","border:1px solid rgba(0,255,200,0.2)",
      "border-radius:8px","color:#e0e0e0","resize:none","box-sizing:border-box","outline:none"
    ].join(";");
    matWrap.appendChild(matLbl);
    matWrap.appendChild(textarea);

    var startBtn = document.createElement("button");
    startBtn.style.cssText = [
      "align-self:flex-end","padding:7px 20px","font-size:12px","font-weight:700",
      "background:linear-gradient(135deg,rgba(0,255,200,0.15),rgba(0,255,200,0.05))",
      "border:1px solid rgba(0,255,200,0.5)","border-radius:8px","color:#00ffc8",
      "cursor:pointer","white-space:nowrap","letter-spacing:0.5px"
    ].join(";");
    startBtn.textContent = "▶ PRÜFEN";

    // ── Namenskonvention Filter-Definitionen ─────────────────
    // Filter basieren auf Nummernkreisen
    var MDM_FILTERS = [
      { id: "fert",      label: "FERT",           color: "#3b82f6",
        test: function(n) { return /^1000/.test(n); } },
      { id: "halb",      label: "HALB",           color: "#8b5cf6",
        test: function(n) { return /^2000/.test(n); } },
      { id: "betriebsm", label: "Betriebsmittel", color: "#84cc16",
        test: function(n) { return /^1500/.test(n); } },
      { id: "verp",      label: "Verpackung",     color: "#10b981",
        test: function(n) { return /^3500|^5500/.test(n); } },
      { id: "roh",       label: "ROH/Granulat",   color: "#f59e0b",
        test: function(n) { return /^4500/.test(n); } },
      { id: "misch",     label: "Mischmat.",      color: "#a78bfa",
        test: function(n) { return /^M/i.test(n); } },
      { id: "werkzeug",  label: "Werkzeug",       color: "#ef4444",
        test: function(n) { return /^6500/.test(n); } },
      { id: "rohmat",    label: "Rohmaterial",    color: "#f97316",
        test: function(n) { return /^7000/.test(n); } },
      { id: "zukauf",    label: "Zukauf",         color: "#06b6d4",
        test: function(n) { return /^7500|^6000/.test(n); } },
    ];

    // Aktive Filter (leer = alle)
    var _activeFilters = {};
    // _activeWerkFilters und _werkMap sind auf Modulebene definiert

    // Filter-Zeile (wird in filterLine eingefügt)
    var filterRow = document.createElement("div");
    filterRow.style.cssText = "display:flex;flex-wrap:wrap;gap:5px";

    function applyCardFilters() {
      var hasNr   = Object.keys(_activeFilters).length > 0;
      var hasWerk = Object.keys(_activeWerkFilters).length > 0;
      var cards = resultsDiv.querySelectorAll("div[data-matnr]");
      cards.forEach(function(card) {
        if (!hasNr && !hasWerk) { card.style.display = ""; return; }
        var matnr = card.getAttribute("data-matnr") || "";
        var werk  = card.getAttribute("data-werk")  || "";
        var nrOk   = !hasNr   || MDM_FILTERS.some(function(f) { return _activeFilters[f.id] && f.test(matnr); });
        var werkOk = !hasWerk || !!_activeWerkFilters[werk];
        card.style.display = (nrOk && werkOk) ? "" : "none";
      });
    }

    MDM_FILTERS.forEach(function(f) {
      var btn = document.createElement("button");
      btn.dataset.filterId = f.id;
      btn.textContent = f.label;
      btn.style.cssText = [
        "padding:2px 9px","font-size:10px","font-weight:600","border-radius:5px",
        "border:1px solid " + f.color,"color:" + f.color,
        "background:transparent","cursor:pointer","transition:all 0.15s","opacity:0.5"
      ].join(";");
      btn.addEventListener("click", function() {
        if (_activeFilters[f.id]) {
          delete _activeFilters[f.id];
          btn.style.background = "transparent";
          btn.style.opacity = "0.5";
        } else {
          _activeFilters[f.id] = true;
          btn.style.background = f.color + "33";
          btn.style.opacity = "1";
        }
        applyCardFilters();
      });
      filterRow.appendChild(btn);
    });

    // ── Werk-Filter Buttons (1000 / 2000) unter WERK-Input ──
    var WERK_FILTERS = [
      { id: "1000", label: "1000", color: "#38bdf8" },
      { id: "2000", label: "2000", color: "#f97316" }
    ];
    WERK_FILTERS.forEach(function(w) {
      var btn = document.createElement("button");
      btn.textContent = w.label;
      btn.style.cssText = [
        "padding:5px 14px","font-size:12px","font-weight:700","border-radius:7px",
        "border:1px solid " + w.color,"color:" + w.color,
        "background:transparent","cursor:pointer","transition:all 0.15s","opacity:0.5",
        "flex:1"
      ].join(";");
      btn.addEventListener("click", function() {
        if (_activeWerkFilters[w.id]) {
          delete _activeWerkFilters[w.id];
          btn.style.background = "transparent";
          btn.style.opacity = "0.5";
        } else {
          _activeWerkFilters[w.id] = true;
          btn.style.background = w.color + "33";
          btn.style.opacity = "1";
        }
        applyCardFilters();
      });
      werkBtnRow.appendChild(btn);
    });

    // ── Workflow-Laden Button ─────────────────────────────────
    var wfBtn = document.createElement("button");
    wfBtn.style.cssText = [
      "align-self:flex-end","padding:7px 14px","font-size:12px","font-weight:700",
      "background:linear-gradient(135deg,rgba(0,255,200,0.12),rgba(0,255,200,0.05))",
      "border:1px solid rgba(0,255,200,0.4)","border-radius:8px","color:#00ffc8",
      "cursor:pointer","white-space:nowrap","letter-spacing:0.3px"
    ].join(";");
    wfBtn.title = "Materialien aus MDM-Workflows laden";
    wfBtn.textContent = "⟳ Workflows";

    wfBtn.addEventListener("click", function() {
      wfBtn.disabled = true;
      wfBtn.textContent = "⏳ Lädt…";

      function _mergeIntoTextarea(items) {
        // Nummernkreis-Filter
        var hasNr   = Object.keys(_activeFilters).length > 0;
        var hasWerk = Object.keys(_activeWerkFilters).length > 0;
        var filtered = items.filter(function(item) {
          var n = item.matnr || item;
          var w = item.werk || "";
          var nrOk   = !hasNr   || MDM_FILTERS.some(function(f) { return _activeFilters[f.id] && f.test(n); });
          var werkOk = !hasWerk || !!_activeWerkFilters[w];
          return nrOk && werkOk;
        });
        // Werk-Map befüllen für späteren Card-Lookup
        filtered.forEach(function(item) {
          if (item.werk) _werkMap[item.matnr || item] = item.werk;
          if (item.direktfertigung) _dfMap[item.matnr || item] = true;
        });
        var matnrs = filtered.map(function(i){ return i.matnr || i; });
        var existing = textarea.value.trim().split("\n").map(function(l){ return l.trim(); }).filter(Boolean);
        var merged = existing.slice();
        matnrs.forEach(function(m) {
          if (merged.indexOf(m) === -1) merged.push(m);
        });
        textarea.value = merged.join("\n");
        wfBtn.disabled = false;
        var filterInfo = (hasNr || hasWerk) ? " (" + matnrs.length + "/" + items.length + ")" : "";
        wfBtn.textContent = "✓ " + matnrs.length + " geladen" + filterInfo;
        setTimeout(function() { wfBtn.textContent = "⟳ Workflows"; }, 2500);
      }

      chrome.runtime.sendMessage({ type: "loadWorkflowMaterials" }, function(resp) {
        wfBtn.disabled = false;
        if (!resp || !resp.ok || !resp.materials || !resp.materials.length) {
          wfBtn.textContent = "⚠ Keine gefunden";
          setTimeout(function() { wfBtn.textContent = "⟳ Workflows"; }, 2000);
          return;
        }
        _mergeIntoTextarea(resp.materials);
      });
    });

    // Zeile 1 fertigstellen
    filterLine.appendChild(filterRow);
    inputArea.appendChild(filterLine);

    // ── Abbrechen-Button ─────────────────────────────────────
    var cancelBtn = document.createElement("button");
    cancelBtn.style.cssText = [
      "align-self:flex-end","padding:7px 16px","font-size:12px","font-weight:700",
      "background:linear-gradient(135deg,rgba(248,113,113,0.12),rgba(248,113,113,0.05))",
      "border:1px solid rgba(248,113,113,0.4)","border-radius:8px","color:#f87171",
      "cursor:pointer","white-space:nowrap","letter-spacing:0.5px","display:none"
    ].join(";");
    cancelBtn.textContent = "✕ Abbrechen";

    // ── Zeile 2: Textarea + Buttons ─────────────────────────
    var inputLine = document.createElement("div");
    inputLine.style.cssText = "display:flex;gap:10px;align-items:flex-end";
    inputLine.appendChild(matWrap);
    var btnGroup = document.createElement("div");
    btnGroup.style.cssText = "display:flex;gap:6px;align-items:flex-end;flex-shrink:0";
    btnGroup.appendChild(wfBtn);
    btnGroup.appendChild(cancelBtn);
    btnGroup.appendChild(startBtn);
    inputLine.appendChild(btnGroup);
    inputArea.appendChild(inputLine);

    // ── Summary bar ───────────────────────────────────────────
    var summaryBar = document.createElement("div");
    summaryBar.style.cssText = [
      "padding:12px 18px","border-bottom:1px solid rgba(0,255,200,0.12)",
      "font-size:14px","flex-shrink:0","display:none",
      "background:rgba(0,255,200,0.04)",
      "display:flex","flex-direction:column","gap:6px"
    ].join(";");
    // Fortschrittsbalken in Summary
    _summaryProgress = document.createElement("div");
    _summaryProgress.style.cssText = "height:5px;background:rgba(0,255,200,0.1);border-radius:3px;overflow:hidden;display:none";
    _summaryProgressBar = document.createElement("div");
    _summaryProgressBar.style.cssText = "height:100%;width:0%;background:linear-gradient(90deg,#00ffc8,#4fc3f7);border-radius:2px;transition:width 0.3s ease";
    _summaryProgress.appendChild(_summaryProgressBar);

    var summaryBadge = summaryBar;

    // ── Results ───────────────────────────────────────────────
    var resultsDiv = document.createElement("div");
    resultsDiv.id = "sapVollResults";
    resultsDiv.style.cssText = "flex:1;overflow-y:auto";

    startBtn.addEventListener("click", function() {
      var raw = textarea.value.trim();
      if (!raw) return;
      var all = raw.split("\n").map(function(l){return l.trim();}).filter(Boolean);
      if (!all.length) return;
      // Filter anwenden bevor Scan startet
      var hasActive = Object.keys(_activeFilters).length > 0;
      var materials = hasActive ? all.filter(function(n) {
        return MDM_FILTERS.some(function(f) { return _activeFilters[f.id] && f.test(n); });
      }) : all;
      if (!materials.length) {
        summaryBadge.style.display = "block";
        summaryBadge.innerHTML = "<span style='color:#f59e0b'>Keine Materialnummern entsprechen dem aktiven Filter</span>";
        return;
      }
      summaryBar.style.display = "block";
      cancelBtn.style.display = "";
      runChecks(materials, resultsDiv, startBtn, summaryBadge, cancelBtn);
      // Nach Laden zur Zielkarte scrollen falls angegeben
      if (targetMatnr) {
        setTimeout(function() { _scrollToCard(targetMatnr); }, 800);
      }
    });

    panel.appendChild(hdr);
    panel.appendChild(inputArea);
    panel.appendChild(summaryBar);
    panel.appendChild(_summaryProgress);
    panel.appendChild(resultsDiv);
    document.body.appendChild(panel);

    if (window.makeDraggable) window.makeDraggable(panel, hdr);
    else makePanelDraggable(panel, hdr);

    // Wenn Matnr angegeben: direkt eintragen und Check starten
    if (targetMatnr) {
      textarea.value = targetMatnr;
      setTimeout(function() {
        startBtn.click();
        setTimeout(function() { _scrollToCard(targetMatnr); }, 2500);
      }, 200);
    }
  }

  // ── Checks ausführen ─────────────────────────────────────
  function runChecks(materials, resultsDiv, startBtn, summaryBadge, cancelBtn) {
    startBtn.disabled = true;
    startBtn.textContent = "⏳";
    resultsDiv.innerHTML = "";

    var _cancelled = false;
    var done = 0, okCount = 0, failCount = 0;
    var odataDone = 0;    // zählt fertige OData-Batches
    var packSpecDone = 0; // zählt fertige PackSpec-Checks
    // Effektive Prüfliste: bei beiden aktiven Werk-Toggles wird pro Artikel zweimal geprüft
    var _allWerkKeys = Object.keys(_activeWerkFilters);
    var _effectiveWerke = _allWerkKeys.length >= 2 ? _allWerkKeys : null; // null = normaler Modus
    var totalCards = _effectiveWerke ? materials.length * _effectiveWerke.length : materials.length;

    function _finish(aborted) {
      startBtn.disabled = false;
      startBtn.textContent = "▶ PRÜFEN";
      if (cancelBtn) cancelBtn.style.display = "none";
      if (aborted) {
        _summaryProgressBar.style.background = "linear-gradient(90deg,#f87171,#ef4444)";
        setTimeout(function() { _summaryProgress.style.display = "none"; }, 600);
        summaryBadge.innerHTML =
          "<span style='color:#f87171;font-weight:700'>Abgebrochen</span>" +
          "<span style='color:rgba(255,255,255,0.15);margin:0 12px'>|</span>" +
          "<span style='color:#64748b;font-size:13px'>" + done + " / " + materials.length + " geprüft</span>";
      } else {
        _summaryProgressBar.style.background = "linear-gradient(90deg,#00ffc8,#00ff78)";
        _summaryProgressBar.style.width = "100%";
        setTimeout(function() { _summaryProgress.style.display = "none"; }, 600);
        summaryBar.style.boxShadow = "0 0 20px rgba(0,255,200,0.15)";
        summaryBar.style.borderColor = "rgba(0,255,200,0.2)";
        summaryBadge.innerHTML =
          "<span style='color:#00ffc8;font-weight:800;font-size:16px'>✓ " + okCount + " vollständig</span>" +
          "<span style='color:rgba(255,255,255,0.15);margin:0 12px'>|</span>" +
          "<span style='color:#f87171;font-weight:800;font-size:16px'>✗ " + failCount + " fehlend</span>" +
          "<span style='color:rgba(255,255,255,0.15);margin:0 12px'>|</span>" +
          "<span style='color:#64748b;font-size:13px'>" + materials.length + " geprüft</span>";
      }
    }

    if (cancelBtn) {
      cancelBtn.onclick = function() {
        _cancelled = true;
        _finish(true);
      };
    }

    function _checkAllDone() {
      if (_cancelled) return;
      if (odataDone >= totalCards && packSpecDone >= totalCards) {
        _finish(false);
      }
    }

    function _onODataComplete() {
      if (_cancelled) return;
      odataDone++;
      _checkAllDone();
    }

    function _onPackSpecComplete() {
      if (_cancelled) return;
      packSpecDone++;
      _checkAllDone();
    }

    // Alle Artikel gleichzeitig starten (OData parallel)
    materials.forEach(function(mat, idx) {

      // ── Werk(e) pro Artikel bestimmen ────────────────────────
      var _werkKeys = Object.keys(_activeWerkFilters);
      var _werkeForMat = _effectiveWerke
        ? _effectiveWerke
        : [ _werkKeys.length === 1 ? _werkKeys[0] : (_werkMap[mat] || "1000") ];

      // ── PV-Setter sammeln: einmal pro Material aufrufen, alle Werk-Cards updaten ──
      var _pvCardSetters = [];

      _werkeForMat.forEach(function(werk) {  // ← inner loop über Werke

      // ── Card wrapper ─────────────────────────────────────
      var card = document.createElement("div");
      card.setAttribute("data-matnr", mat);
      card.setAttribute("data-werk", _werkMap[mat] || "");
      card.style.cssText = "border-bottom:1px solid rgba(0,255,200,0.08);opacity:0;transform:translateY(6px);transition:opacity 0.2s ease,transform 0.2s ease,background 0.2s ease";
      setTimeout(function(){ card.style.opacity="1"; card.style.transform="translateY(0)"; }, 30);
      card.addEventListener("mouseenter", function(){ if(!card._hasBorder) card.style.background="rgba(0,255,200,0.025)"; });
      card.addEventListener("mouseleave", function(){ if(!card._hasBorder) card.style.background=""; })

      // ── Card header row ───────────────────────────────────
      var cardHdr = document.createElement("div");
      cardHdr.style.cssText = "padding:8px 16px;display:flex;flex-direction:column;gap:4px;cursor:pointer;user-select:none";

      // Zeile 1: arrow + matNum + matName + badges
      var cardHdrTop = document.createElement("div");
      cardHdrTop.style.cssText = "display:flex;align-items:center;gap:10px";

      var arrow = document.createElement("span");
      arrow.style.cssText = "font-size:9px;color:rgba(0,255,200,0.35);transition:transform 0.15s;flex-shrink:0";
      arrow.textContent = "▶";

      var matNum = document.createElement("span");
      matNum.style.cssText = "font-family:monospace;font-size:12px;font-weight:500;color:#4fc3f7;min-width:90px;flex-shrink:0";
      matNum.textContent = mat;

      // Werk-Badge: nur anzeigen wenn beide Werke aktiv
      var werkBadge = document.createElement("span");
      if (_effectiveWerke) {
        var _wColor = werk === "1000" ? "#38bdf8" : "#f97316";
        werkBadge.style.cssText = "font-family:monospace;font-size:10px;font-weight:700;padding:1px 7px;border-radius:4px;border:1px solid " + _wColor + ";color:" + _wColor + ";flex-shrink:0";
        werkBadge.textContent = werk;
      }

      var matName = document.createElement("span");
      matName.style.cssText = "font-size:12px;color:#94a3b8;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:italic";
      matName.textContent = "–";

      // Zeile 2+: Kundenmaterial-Einträge (wird per checkCustomerMaterial befüllt)
      var custRows = document.createElement("div");
      custRows.style.cssText = "display:none;padding-left:22px;display:flex;flex-direction:column;gap:2px";

      var badgesRow = document.createElement("div");
      badgesRow.style.cssText = "display:flex;gap:3px;flex-wrap:nowrap;flex-shrink:0";

      var CHECKS = [
        { key:"bom",      short:"StL" },
        { key:"routing",  short:"AP" },
        { key:"prodver",  short:"FV" },
        { key:"price",    short:"Preis" },
        { key:"pack",     short:"PV" },
        { key:"packspec", short:"PS" }
      ];

      var badges = {};
      CHECKS.forEach(function(c) {
        var b = document.createElement("span");
        b.style.cssText = "font-size:11px;padding:2px 9px;border-radius:5px;background:rgba(255,255,255,0.04);color:#4a5568;border:1px solid rgba(255,255,255,0.06);font-family:monospace;white-space:nowrap"
        b.textContent = "◌ " + c.short;
        badges[c.key] = b;
        badgesRow.appendChild(b);
      });

      cardHdrTop.appendChild(arrow);
      if (_effectiveWerke) cardHdrTop.appendChild(werkBadge);
      cardHdrTop.appendChild(matNum);
      cardHdrTop.appendChild(matName);
      cardHdrTop.appendChild(badgesRow);
      cardHdr.appendChild(cardHdrTop);
      cardHdr.appendChild(custRows);

      // ── Detail panel ──────────────────────────────────────
      var detail = document.createElement("div");
      detail.style.cssText = "display:none;border-top:1px solid rgba(0,255,200,0.08);background:rgba(0,0,0,0.2)";

      // 3-column grid, 2 rows
      var grid = document.createElement("div");
      grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr 1fr";

      var SECTIONS = [
        { key:"bom",      label:"STÜCKLISTE" },
        { key:"routing",  label:"ARBEITSPLAN" },
        { key:"prodver",  label:"FERTIGUNGSVERSION" },
        { key:"price",    label:"PREIS" },
        { key:"pack",     label:"PACKVORSCHRIFT" },
        { key:"packspec", label:"PACKSPEZIFIKATION" }
      ];

      var secBodies = {};
      SECTIONS.forEach(function(s, i) {
        var cell = document.createElement("div");
        var isLastRow = i >= 3;
        var col = i % 3;
        cell.style.cssText = "padding:10px 14px;" +
          (col < 2 ? "border-right:1px solid rgba(0,255,200,0.08);" : "") +
          (isLastRow ? "" : "border-bottom:1px solid rgba(0,255,200,0.08);");

        var lbl = document.createElement("div");
        lbl.style.cssText = "font-size:10px;font-weight:500;color:rgba(0,255,200,0.4);letter-spacing:0.5px;margin-bottom:5px";
        lbl.textContent = s.label;

        var body = document.createElement("div");
        body.style.cssText = "font-size:12px;color:#94a3b8;line-height:1.6";
        body.textContent = "–";

        cell.appendChild(lbl);
        cell.appendChild(body);
        grid.appendChild(cell);
        secBodies[s.key] = body;
      });

      detail.appendChild(grid);

      // Toggle
      var expanded = false;
      cardHdr.addEventListener("click", function() {
        expanded = !expanded;
        detail.style.display = expanded ? "block" : "none";
        arrow.style.transform = expanded ? "rotate(90deg)" : "rotate(0deg)";
        cardHdr.style.background = expanded ? "rgba(0,255,200,0.03)" : "";
      });

      card.appendChild(cardHdr);
      card.appendChild(detail);

      // ── Reminder-Button (wird nach Checks sichtbar wenn Fehler) ──
      var reminderBar = document.createElement("div");
      reminderBar.style.cssText = "display:none;padding:6px 16px 10px 16px;background:rgba(248,113,113,0.04)";

      var reminderBtn = document.createElement("button");
      reminderBtn.textContent = "✉ Reminder senden";
      reminderBtn.style.cssText = [
        "font-size:11px;font-weight:600;padding:4px 12px;border-radius:5px",
        "background:rgba(248,113,113,0.12);color:#f87171",
        "border:1px solid rgba(248,113,113,0.3);cursor:pointer",
        "transition:background 0.15s"
      ].join(";");
      reminderBtn.addEventListener("mouseenter", function() {
        reminderBtn.style.background = "rgba(248,113,113,0.22)";
      });
      reminderBtn.addEventListener("mouseleave", function() {
        reminderBtn.style.background = "rgba(248,113,113,0.12)";
      });
      reminderBtn.addEventListener("click", function(e) {
        e.stopPropagation();
        var matLabel = mat;
        var nameLabel = (matName.textContent && matName.textContent !== "–") ? " (" + matName.textContent + ")" : "";

        // Fehlende Checks mit Label ermitteln
        var REMINDER_LABELS = {
          bom:     "Stückliste (StL)",
          routing: "Arbeitsplan (AP)",
          prodver: "Fertigungsversion (FV)",
          pack:    "Packvorschrift (PV)"
        };
        var isHalb = /^2000/.test(mat);
        var isDirektfertigung = !!_dfMap[mat];
        var missing = [];
        Object.keys(REMINDER_LABELS).forEach(function(k) {
          if (k === "routing" && isHalb && isDirektfertigung) return;
          if (badges[k] && badges[k].textContent.charAt(0) === "✗") {
            missing.push(REMINDER_LABELS[k]);
          }
        });
        if (missing.length === 0) return;

        var subject = encodeURIComponent(
          "Reminder: Fehlende Stammdaten – Artikel " + matLabel
        );
        var body = encodeURIComponent(
          "Guten Tag," +
          "\n\nBei folgendem Artikel fehlen noch Stammdaten-Objekte, die für die Freigabe benötigt werden:\n" +
          "\n  Artikelnummer: " + matLabel + nameLabel +
          "\n\n  Fehlende Objekte:\n" +
          missing.map(function(m) { return "    • *** " + m + " ***"; }).join("\n") +
          "\n\nBitte die entsprechenden Workflow-Aufgaben zeitnah erledigen und den Status zurückmelden." +
          "\n\nFreundliche Grüsse\nMDM-Team Workflows"
        );
        var mailto = "mailto:stammdaten@example.com?subject=" + subject + "&body=" + body;
        window.location.href = mailto;
      });

      reminderBar.appendChild(reminderBtn);
      card.appendChild(reminderBar);
      card._reminderBar = reminderBar;

      resultsDiv.appendChild(card);

      // ── Badge + body helpers ──────────────────────────────
      function setBadge(key, text, state) {
        var b = badges[key];
        var styles = {
          ok:      "background:rgba(0,255,200,0.12);color:#a7f3d0;border:1px solid rgba(0,255,200,0.2)",
          partial: "background:rgba(0,180,80,0.10);color:#6ee7a0;border:1px solid rgba(0,180,80,0.2)",
          fail:    "background:rgba(248,113,113,0.1);color:#f87171;border:1px solid rgba(248,113,113,0.25)",
          warn:    "background:rgba(0,255,200,0.04);color:#64748b;border:1px solid rgba(255,255,255,0.08)"
        };
        b.style.cssText = "font-size:11px;padding:2px 9px;border-radius:5px;font-family:monospace;white-space:nowrap;transition:all 0.15s ease;cursor:default;" + (styles[state] || "background:rgba(255,255,255,0.04);color:#4a5568;border:1px solid rgba(255,255,255,0.06)");
        b.textContent = text;
        // Pulse-Animation beim Wechsel
        b.style.transform = "scale(1.15)";
        setTimeout(function(){ b.style.transform = "scale(1)"; }, 150);
        // ── Analytics: Status auf Card speichern ─────────────
        if (!card._analyticsStatus) card._analyticsStatus = {};
        card._analyticsStatus[key] = state; // "ok" / "fail" / "warn"
      }

      function setBody(key, html) {
        secBodies[key].innerHTML = html;
        // Tooltip auf Badge setzen (plain text)
        if (badges[key]) {
          var tmp = document.createElement("div");
          tmp.innerHTML = html;
          badges[key].title = tmp.textContent.trim();
        }
      }

      // ── Completion tracking ───────────────────────────────
      var statusMap = {};
      CHECKS.forEach(function(c) { statusMap[c.key] = false; });
      var ODATA_CHECKS = ["bom","routing","prodver","price","pack"]; // PackSpec separat

      function tryNext() {
        if (_cancelled) return;
        // OData-Checks fertig (5 von 6 — PackSpec zählt separat)
        var odataReady = ODATA_CHECKS.every(function(k) { return statusMap[k]; });
        if (!odataReady) return;
        if (card._odataDone) return; // bereits gezählt
        card._odataDone = true;
        done++;
        var anyFail = ODATA_CHECKS.some(function(k) {
          return badges[k].textContent.charAt(0) === "✗";
        });
        if (anyFail) {
          card.style.borderLeft = "3px solid rgba(248,113,113,0.6)";
          card.style.background = "rgba(248,113,113,0.04)";
          card._hasBorder = true;
          failCount++;
          // Reminder-Button einblenden
          // HALB + Direktfertigung → Reminder bei StL/FV/PV (AP ausgeschlossen)
          // HALB ohne Direktfertigung → Reminder bei StL/AP/FV/PV
          // Alle anderen → Reminder bei StL/AP/FV/PV
          var isHalb = /^2000/.test(mat);
          var isDirektfertigung = !!_dfMap[mat];
          var REMINDER_KEYS = ["bom","routing","prodver","pack"];
          var hasReminderFail = REMINDER_KEYS.some(function(k) {
            if (k === "routing" && isHalb && isDirektfertigung) return false;
            return badges[k] && badges[k].textContent.charAt(0) === "✗";
          });
          if (hasReminderFail && card._reminderBar) {
            card._reminderBar.style.display = "block";
          }
        } else {
          card.style.borderLeft = "3px solid rgba(0,255,200,0.4)";
          card._hasBorder = true;
          okCount++;
        }
        summaryBadge.innerHTML = "<span style='color:#94a3b8;font-size:13px;font-weight:600'>Geprüft: <span style='color:#e0e0e0'>" + done + "</span> / " + totalCards + "</span>";
        _summaryProgress.style.display = "block";
        _summaryProgressBar.style.width = Math.round((done/totalCards)*100) + "%";
        // Fehler-Cards nach oben sortieren
        if (anyFail && resultsDiv.firstChild && resultsDiv.firstChild !== card) {
          resultsDiv.insertBefore(card, resultsDiv.firstChild);
        }
        _onODataComplete();
      }

      function tryNextPackSpec() {
        if (_cancelled) return;
        // PackSpec fertig → Badge updaten, ggf. borderLeft auf rot wenn PS fehlt
        if (!statusMap["packspec"]) return;
        if (badges["packspec"].textContent.charAt(0) === "✗" && !card._hasBorder) {
          card.style.borderLeft = "3px solid rgba(248,113,113,0.6)";
          card.style.background = "rgba(248,113,113,0.04)";
          card._hasBorder = true;
        }
        _onPackSpecComplete();
      }

      // ── Stückliste ────────────────────────────────────────
      checkBOM(mat, werk, function(result) {
        if (result.error) {
          setBadge("bom", "⚠ StL", "warn");
          setBody("bom", "<span style='color:#f59e0b'>Fehler: " + result.error + "</span>");
        } else if (result.count > 0) {
          setBadge("bom", "✓ StL" + (result.count > 1 ? " ×"+result.count : ""), "ok");
          if (result.name) matName.textContent = result.name;
          var lines = result.items.map(function(it) {
            var parts = [];
            if (it.bomNr)     parts.push("StL-Nr: <span style='font-family:monospace;color:#e0e0e0'>" + it.bomNr + "</span>");
            if (it.aend)      parts.push("Änd: <span style='color:#e0e0e0'>" + it.aend + "</span>");
            if (it.gueltigAb) parts.push("ab " + it.gueltigAb);
            return parts.join(" &nbsp;·&nbsp; ");
          });
          setBody("bom", lines.join("<br>") || "–");
        } else {
          setBadge("bom", "✗ StL", "fail");
          setBody("bom", "<span style='color:#f87171'>Keine Stückliste gefunden</span>");
        }
        statusMap["bom"] = true; tryNext();
      });

      // ── Arbeitsplan ───────────────────────────────────────
      checkRouting(mat, werk, function(result) {
        if (result.error) {
          setBadge("routing", "⚠ AP", "warn");
          setBody("routing", "<span style='color:#f59e0b'>Fehler</span>");
        } else if (result.found) {
          setBadge("routing", "✓ AP" + (result.items.length > 1 ? " ×"+result.items.length : ""), "ok");
          var lines = result.items.map(function(it) {
            var parts = [];
            parts.push("Gruppe: <span style='font-family:monospace;color:#e0e0e0'>" + it.plangruppe + "</span>");
            if (it.pgz)      parts.push("PGZ: " + it.pgz);
            if (it.status)   parts.push("<span style='color:#00ffc8'>" + it.status + "</span>");
            if (it.aend)     parts.push("Änd: " + it.aend);
            if (it.gueltigAb) parts.push("<span style='color:#64748b'>" + it.gueltigAb + " – " + (it.gueltigBis === "9999-12-31" ? "∞" : it.gueltigBis) + "</span>");
            return parts.join(" &nbsp;·&nbsp; ");
          });
          setBody("routing", lines.join("<br>"));
        } else {
          setBadge("routing", "✗ AP", "fail");
          setBody("routing", "<span style='color:#f87171'>Kein Arbeitsplan gefunden</span>");
        }
        statusMap["routing"] = true; tryNext();
      });

      // ── Fertigungsversion ──────────────────────────────────
      checkProdVer(mat, werk, function(result) {
        if (result.error) {
          setBadge("prodver", "⚠ FV", "warn");
          setBody("prodver", "<span style='color:#f59e0b'>Fehler</span>");
        } else if (result.versions && result.versions.length > 0) {
          setBadge("prodver", "✓ FV" + (result.versions.length > 1 ? " ×"+result.versions.length : ""), "ok");
          var lines = result.versions.map(function(v) {
            var dot = v.criticality===3 ? "#22c55e" : v.criticality===2 ? "#f59e0b" : v.criticality===1 ? "#ef4444" : "#94a3b8";
            var parts = [];
            parts.push("<span style='font-family:monospace;font-weight:500;color:#e0e0e0'>" + v.version + "</span> <span style='display:inline-block;width:7px;height:7px;border-radius:50%;background:" + dot + ";vertical-align:middle'></span>");
            if (v.text)       parts.push(v.text);
            if (v.statusText) parts.push("<span style='color:#00ffc8'>" + v.statusText + "</span>");
            if (v.validityStart) parts.push("<span style='color:#64748b'>" + formatDate(v.validityStart) + " – " + (v.validityEnd === "9999-12-31" ? "∞" : formatDate(v.validityEnd||"")) + "</span>");
            return parts.join(" &nbsp;·&nbsp; ");
          });
          setBody("prodver", lines.join("<br>"));
        } else {
          setBadge("prodver", "✗ FV", "fail");
          setBody("prodver", "<span style='color:#f87171'>Keine Fertigungsversion gefunden</span>");
        }
        statusMap["prodver"] = true; tryNext();
      });

      // ── Preis ─────────────────────────────────────────────
      // Retry-Logik: erster Aufruf schlägt manchmal fehl (SAP OData cold start)
      (function _doCheckPrice(attempt) {
        checkPrice(mat, function(result) {
          if (_cancelled) return;
          if (result.error && attempt < 2) {
            // Kurz warten und nochmal versuchen
            setTimeout(function() { _doCheckPrice(attempt + 1); }, 1500);
            return;
          }
          if (result.error) {
            setBadge("price", "⚠ Preis", "warn");
            setBody("price", "<span style='color:#f59e0b'>Fehler</span>");
          } else if (result.records && result.records.length > 0) {
            setBadge("price", "✓ ×" + result.records.length, "ok");
            var lines = result.records.map(function(r) {
              var betrag = parseFloat(r.amount).toLocaleString("de-CH",{minimumFractionDigits:2,maximumFractionDigits:2});
              var parts = [];
              parts.push("<span style='font-weight:500;color:#e0e0e0'>" + betrag + " " + r.currency + "</span> <span style='color:#64748b'>/" + r.quantity + " " + r.quantityUnit + "</span>");
              if (r.validFrom) parts.push("<span style='color:#64748b'>" + r.validFrom + " – " + r.validTo + "</span>");
              if (r.customer)  parts.push(r.customer);
              if (r.status)    parts.push("<span style='color:#00ffc8'>" + r.status + "</span>");
              if (r.conditionRecord) parts.push("<span style='color:#64748b'>Nr: " + r.conditionRecord + "</span>");
              return parts.join(" &nbsp;·&nbsp; ");
            });
            setBody("price", lines.join("<br>"));
          } else {
            setBadge("price", "✗ Preis", "fail");
            setBody("price", "<span style='color:#f87171'>Kein PPR0-Preis gefunden</span>");
          }
          statusMap["price"] = true; tryNext();
        });
      })(0);

      // ── Packvorschrift ─ wird einmal pro Material außerhalb der Werk-Schleife aufgerufen ──
      // Setter dieser Card in _pvCardSetters registrieren
      _pvCardSetters.push({ setBadge: setBadge, setBody: setBody, statusMap: statusMap, tryNext: tryNext, mat: mat });

      // ── Packspezifikation ─────────────────────────────────
      var packSpecTimer = null; // kein Timeout – Queue antwortet immer

      chrome.runtime.sendMessage({ type: "checkPackSpec", material: mat }, function(response) {
        clearTimeout(packSpecTimer);
        if (statusMap["packspec"]) return;
        if (response && response.found) {
          setBadge("packspec", "✓ PS", "ok");
          var psEl = document.createElement("a");
          psEl.href = "#";
          psEl.textContent = "Details öffnen →";
          psEl.style.cssText = "color:#3b82f6;text-decoration:none;font-size:12px";
          psEl.addEventListener("click", function(e) {
            e.preventDefault();
            chrome.runtime.sendMessage({ type: "openPackSpec", material: mat });
          });
          secBodies["packspec"].innerHTML = "";
          secBodies["packspec"].appendChild(psEl);
        } else {
          setBadge("packspec", "✗ PS", "fail");
          setBody("packspec", "<span style='color:#f87171'>Keine Packspezifikation gefunden</span>");
        }
        statusMap["packspec"] = true; tryNextPackSpec();
      });

      // ── Kundenmaterial ────────────────────────────────────
      checkCustomerMaterial(mat, function(result) {
        if (result.error || result.entries.length === 0) return;
        result.entries.forEach(function(e) {
          var row = document.createElement("div");
          row.style.cssText = "display:flex;gap:8px;align-items:baseline;font-size:11px;line-height:1.5";
          row.innerHTML =
            "<span style='font-family:monospace;color:#f59e0b;flex-shrink:0'>" + e.customerMaterial + "</span>" +
            "<span style='color:rgba(255,255,255,0.3);flex-shrink:0'>·</span>" +
            "<span style='font-family:monospace;color:rgba(255,255,255,0.45);flex-shrink:0'>" + e.customer + "</span>" +
            "<span style='color:rgba(255,255,255,0.3);flex-shrink:0'>·</span>" +
            "<span style='color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + e.customerName + "</span>";
          custRows.appendChild(row);
        });
      });

      }); // end _werkeForMat.forEach

      // ── Packvorschrift einmal pro Material aufrufen, Resultat auf alle Werk-Cards anwenden ──
      checkPackVorschrift(mat, function(result) {
        _pvCardSetters.forEach(function(s) {
          if (result.error) {
            s.setBadge("pack", "⚠ PV", "warn");
            s.setBody("pack", "<span style='color:#f59e0b'>Fehler</span>");
          } else {
            var bothOk = result["P"] && result["G"];
            var anyOk  = result["P"] || result["G"];
            s.setBadge("pack", bothOk ? "✓ PV" : anyOk ? "✓ PV" : "✗ PV", bothOk ? "ok" : anyOk ? "partial" : "fail");
            var lines = ["P","G"].map(function(suf) {
              var found = result[suf];
              var url = BASE_URL + "/sap/bc/gui/sap/its/webgui?sap-client=100&sap-language=DE&~transaction=POP2&PIKP-PIID=" + encodeURIComponent(s.mat+suf) + "&~okcode=DISP";
              return (found
                ? "<span style='color:#00ffc8'>✓</span>"
                : "<span style='color:#f87171'>✗</span>") +
                " <a href='" + url + "' target='_blank' style='font-family:monospace;color:#3b82f6;text-decoration:none'>" + s.mat + suf + "</a>";
            });
            s.setBody("pack", lines.join("<br>"));
          }
          s.statusMap["pack"] = true;
          s.tryNext();
        });
      });

    }); // end materials.forEach
  }

  // ── OData-Abfrage Kundenmaterial ─────────────────────────
  function checkCustomerMaterial(material, callback) {
    var url = BASE_URL + "/sap/opu/odata/sap/SD_F2499_CUSTOMER_MATERIAL_SRV/C_CustomerMaterial_F2499"
      + "?$filter=" + encodeURIComponent("Material eq '" + material + "' and IsActiveEntity eq true")
      + "&$select=Customer,CustomerName,MaterialByCustomer"
      + "&$format=json"
      + "&sap-client=100";

    fetch(url, {
      credentials: "include",
      headers: { "Accept": "application/json" }
    })
    .then(function(res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function(data) {
      var results = (data.d && data.d.results) ? data.d.results : [];
      var entries = results.map(function(r) {
        return {
          customer:         r.Customer || "",
          customerName:     r.CustomerName || "",
          customerMaterial: r.MaterialByCustomer || ""
        };
      });
      callback({ entries: entries });
    })
    .catch(function(err) {
      callback({ error: err.message, entries: [] });
    });
  }

  function checkPackSpec(material, callback) {
    var url = BASE_URL + "/sap/bc/gui/sap/its/webgui"
      + "?sap-client=100&sap-language=DE"
      + "&~transaction=/SCWM/PACKSPEC";

    fetch(url, { credentials: "include", headers: { "Accept": "text/html" } })
    .then(function(res) { return res.text(); })
    .then(function(html) {
      var startParamMatch = html.match(/startParam\s*:\s*'([^']+)'/);
      var moinMatch = html.match(/var moin\s*=\s*"([^"]+)"/);
      if (!startParamMatch || !moinMatch) { callback({ found: false }); return; }

      var pathMatch = startParamMatch[1].match(/~path=(.+)/);
      var sessionPath = pathMatch ? pathMatch[1] : startParamMatch[1];
      if (sessionPath.charAt(0) !== "/") sessionPath = "/" + sessionPath;

      var jsonUrl = BASE_URL + sessionPath
        + "?~RG_WEBGUI=X&sap-statistics=true"
        + "&_moin=" + encodeURIComponent(moinMatch[1]);

      // POST zonder velden – werkt zonder XSRF-token
      fetch(jsonUrl, {
        method: "POST",
        credentials: "include",
        headers: { "Accept": "*/*", "Content-Type": "application/x-www-form-urlencoded" },
        body: "~RG_WEBGUI=X&sap-statistics=true"
      })
      .then(function(r) { return r.text(); })
      .then(function(text) {
        // Nu materiaal invullen en zoeken via tweede POST
        var moin2Match = text.match(/moin\s*:\s*['"]([^'"]{5,})['"]/);
        var moin2 = moin2Match ? moin2Match[1] : moinMatch[1];

        var jsonUrl2 = BASE_URL + sessionPath
          + "?~RG_WEBGUI=X&sap-statistics=true"
          + "&_moin=" + encodeURIComponent(moin2);

        fetch(jsonUrl2, {
          method: "POST",
          credentials: "include",
          headers: { "Accept": "*/*", "Content-Type": "application/x-www-form-urlencoded" },
          body: "~RG_WEBGUI=X&sap-statistics=true"
            + "&wnd%5B0%5D%2Fusr%2Fctxt%2FSCWM%2FS_PACKSPEC_SEARCH_VIEW-ARGUMENT=" + encodeURIComponent(material)
        })
        .then(function(r2) {
          if (!r2.ok) {
            callback({ found: true, specs: [], noCheck: true });
            return null;
          }
          return r2.text();
        })
        .then(function(text2) {
          if (!text2) return;
          if (text2.indexOf("Keine Packspezifikationen gefunden") !== -1) {
            callback({ found: false });
          } else {
            callback({ found: true, specs: [] });
          }
        })
        .catch(function() { callback({ found: true, specs: [], noCheck: true }); });
      })
      .catch(function() { callback({ found: false }); });
    })
    .catch(function() { callback({ found: false }); });
  }

  // ── Packvorschrift via iframe + XHR-Intercept ────────────
  function checkPackVorschrift(material, callback) {
    var suffixes = ["P", "G"];
    var results = {};
    var checked = 0;

    suffixes.forEach(function(suffix) {
      checkSinglePackVorschrift(material + suffix, function(found) {
        results[suffix] = found;
        checked++;
        if (checked === suffixes.length) callback(results);
      });
    });
  }

  function checkSinglePackVorschrift(piid, callback) {
    var _done = false;
    function _finish(result) {
      if (_done) return;
      _done = true;
      clearTimeout(_timeoutHandle);
      callback(result);
    }
    var _timeoutHandle = setTimeout(function() { _finish(false); }, 8000);

    var targetUrl = BASE_URL + "/sap/bc/gui/sap/its/webgui?sap-client=100&sap-language=DE"
      + "&~transaction=POP2&PIKP-PIID=" + encodeURIComponent(piid) + "&~okcode=DISP";

    fetch(targetUrl, {
      credentials: "include",
      headers: { "Accept": "text/html" }
    })
    .then(function(res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    })
    .then(function(html) {
      var startParamMatch = html.match(/startParam\s*:\s*'([^']+)'/);
      var moinMatch = html.match(/var moin\s*=\s*"([^"]+)"/);
      if (!startParamMatch || !moinMatch) {
        _finish(false);
        return;
      }
      var startParam = startParamMatch[1];
      var moin = moinMatch[1];

      var pathMatch = startParam.match(/~path=(.+)/);
      var sessionPath = pathMatch ? pathMatch[1] : startParam;
      if (sessionPath.charAt(0) !== "/") sessionPath = "/" + sessionPath;

      var jsonUrl = BASE_URL + sessionPath
        + "?~RG_WEBGUI=X&sap-statistics=true"
        + "&_moin=" + encodeURIComponent(moin);

      return fetch(jsonUrl, {
        method: "POST",
        credentials: "include",
        headers: { "Accept": "*/*", "Content-Type": "application/x-www-form-urlencoded" },
        body: "~RG_WEBGUI=X&sap-statistics=true"
      }).then(function(r) { return r.text(); })
        .then(function(text) {
          var gesperrt = text.indexOf("gesperrt") !== -1 || text.indexOf("Gesperrt") !== -1 || text.indexOf("LOCKED") !== -1;
          var found = !gesperrt && text.indexOf("Komponenten") !== -1;
          // Session sofort beenden um Sperre aufzuheben
          var closeUrl = BASE_URL + sessionPath + "?~RG_WEBGUI=X&sap-statistics=true";
          fetch(closeUrl, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: "~oa=LEAV&~RG_WEBGUI=X"
          }).catch(function() {});
          _finish(found);
        });
    })
    .catch(function() { _finish(false); });
  }

  // ── OData-Abfrage Preis (PPR0) ───────────────────────────
  function checkPrice(material, callback) {
    var PRICE_SERVICE = "/sap/opu/odata/sap/SD_PRICING_CONDITIONRECORD_SRV/C_SlsPricingConditionRecordTP";
    var url = BASE_URL + PRICE_SERVICE
      + "?$filter=" + encodeURIComponent("Material eq '" + material + "' and ConditionType eq 'PPR0' and IsActiveEntity eq true")
      + "&$select=ConditionRecord,ConditionRateAmount,ConditionCurrency,ConditionQuantity,ConditionQuantityUnit,ConditionValidityStartDate,ConditionValidityEndDate,CustomerName,ConditionReleaseStatusText"
      + "&$orderby=ConditionValidityStartDate desc"
      + "&$format=json"
      + "&sap-client=100";

    fetch(url, {
      credentials: "include",
      headers: { "Accept": "application/json" }
    })
    .then(function(res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function(data) {
      var results = (data.d && data.d.results) ? data.d.results : [];
      if (results.length === 0) {
        callback({ records: [] });
        return;
      }
      var records = results.map(function(r) {
        return {
          conditionRecord: r.ConditionRecord || "",
          amount:          r.ConditionRateAmount || "0",
          currency:        r.ConditionCurrency || "",
          quantity:        r.ConditionQuantity || "",
          quantityUnit:    r.ConditionQuantityUnit || "",
          validFrom:       formatDate(r.ConditionValidityStartDate),
          validTo:         formatDate(r.ConditionValidityEndDate),
          customer:        r.CustomerName || "",
          status:          r.ConditionReleaseStatusText || ""
        };
      });
      callback({ records: records });
    })
    .catch(function(err) {
      callback({ error: err.message });
    });
  }

  // ── OData-Abfrage Stückliste ─────────────────────────────
  function checkBOM(material, werk, callback) {
    var url = BASE_URL + BOM_SERVICE
      + "?$filter=" + encodeURIComponent("Material eq '" + material + "' and Plant eq '" + werk + "' and BillOfMaterialCategory eq 'M'")
      + "&$select=Material,MaterialName,BillOfMaterial,EngineeringChangeDocument,HeaderValidityStartDate"
      + "&$inlinecount=allpages"
      + "&$format=json"
      + "&sap-client=100";

    fetch(url, {
      credentials: "include",
      headers: { "Accept": "application/json" }
    })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      var count = parseInt((data.d && data.d.__count) || "0", 10);
      var name = "";
      var items = [];
      if (count > 0 && data.d.results && data.d.results.length > 0) {
        name = data.d.results[0].MaterialName || data.d.results[0].BOMHeaderText || "";
        items = data.d.results.map(function(r) {
          var gueltigAb = "";
          if (r.HeaderValidityStartDate) {
            var ms = parseInt(r.HeaderValidityStartDate.replace(/\/Date\((\d+)\)\//, "$1"), 10);
            if (!isNaN(ms)) {
              var d = new Date(ms);
              gueltigAb = d.toLocaleDateString("de-CH");
            }
          }
          return { bomNr: r.BillOfMaterial || "", aend: r.EngineeringChangeDocument || "", gueltigAb: gueltigAb };
        });
      }
      callback({ count: count, name: name, items: items });
    })
    .catch(function (err) {
      callback({ error: err.message });
    });
  }

  // ── OData-Abfrage Arbeitsplan ────────────────────────────
  function checkRouting(material, werk, callback) {
    var BASE_ROUTING = "/sap/opu/odata4/sap/ui_productionrouting/srvd/sap/ui_productionrouting/0001/";

    var url1 = BASE_URL + BASE_ROUTING + "C_RoutingAssignedMaterials"
      + "?$filter=" + encodeURIComponent("Product eq '" + material + "' and Plant eq '" + werk + "'")
      + "&$select=Product,Plant,ProductionRoutingGroup,ProductionRouting,ValidityStartDate,ValidityEndDate,ProductName"
      + "&$count=true"
      + "&sap-client=100";

    fetch(url1, { credentials: "include", headers: { "Accept": "application/json" } })
    .then(function(res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function(data) {
      var count = data["@odata.count"] || (data.value ? data.value.length : 0);
      if (count === 0 || !data.value || data.value.length === 0) {
        callback({ found: false });
        return;
      }

      var items = data.value;
      var pending = items.length;
      var enriched = items.map(function(it) {
        return {
          plangruppe: it.ProductionRoutingGroup || "",
          pgz: it.ProductionRouting || "",
          gueltigAb: it.ValidityStartDate || "",
          gueltigBis: it.ValidityEndDate || "",
          name: it.ProductName || "",
          status: "",
          aend: ""
        };
      });

      enriched.forEach(function(item, idx) {
        var url2 = BASE_URL + BASE_ROUTING + "C_ProductionRouting"
          + "?$filter=" + encodeURIComponent("ProductionRoutingGroup eq '" + item.plangruppe + "' and ProductionRouting eq '" + item.pgz + "'")
          + "&$select=BillOfOperationsStatusDesc,ChangeNumber"
          + "&$top=1"
          + "&sap-client=100";

        fetch(url2, { credentials: "include", headers: { "Accept": "application/json" } })
        .then(function(res) { return res.json(); })
        .then(function(d) {
          if (d.value && d.value.length > 0) {
            enriched[idx].status = d.value[0].BillOfOperationsStatusDesc || "";
            enriched[idx].aend   = d.value[0].ChangeNumber || "";
          }
        })
        .catch(function() {})
        .finally(function() {
          pending--;
          if (pending === 0) callback({ found: true, items: enriched });
        });
      });
    })
    .catch(function(err) {
      callback({ error: err.message });
    });
  }

  // ── OData-Abfrage Fertigungsversion ──────────────────────
  function checkProdVer(material, werk, callback) {
    var url = BASE_URL + PRODVER_SERVICE
      + "?$filter=" + encodeURIComponent("Material eq '" + material + "' and Plant eq '" + werk + "' and IsActiveEntity eq true")
      + "&$select=ProductionVersion,ProductionVersionText,ValidityStartDate,ValidityEndDate,CheckStatusCriticality,OvrlProdnVersChkSts"
      + "&$orderby=ProductionVersion"
      + "&$format=json"
      + "&sap-client=100";

    fetch(url, { credentials: "include", headers: { "Accept": "application/json" } })
    .then(function(res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function(data) {
      var results = (data.d && data.d.results) ? data.d.results : [];
      if (results.length === 0) {
        callback({ versions: [] });
        return;
      }
      var versions = results.map(function(r) {
        return {
          version:       r.ProductionVersion || "",
          text:          r.ProductionVersionText || "",
          criticality:   parseInt(r.CheckStatusCriticality || "0", 10),
          statusText:    r.OvrlProdnVersChkSts || "",
          validityStart: r.ValidityStartDate || "",
          validityEnd:   r.ValidityEndDate || ""
        };
      });
      callback({ versions: versions });
    })
    .catch(function(err) {
      callback({ error: err.message });
    });
  }

  // ── Datum formatieren (SAP /Date(ms)/ → de-CH) ───────────
  function formatDate(sapDate) {
    if (!sapDate) return "";
    var ms = parseInt((sapDate + "").replace(/\/Date\((\d+)\)\//, "$1"), 10);
    if (isNaN(ms)) return sapDate;
    return new Date(ms).toLocaleDateString("de-CH");
  }

  // ── Hilfsfunktionen ──────────────────────────────────────
  function showStatus(container, msg, color) {
    container.innerHTML = "<div style='padding:10px;color:" + color + ";font-size:12px'>" + msg + "</div>";
  }

  function makePanelDraggable(panel, handle) {
    var dragging = false, ox = 0, oy = 0;
    handle.addEventListener("mousedown", function (e) {
      dragging = true;
      ox = e.clientX - panel.getBoundingClientRect().left;
      oy = e.clientY - panel.getBoundingClientRect().top;
      e.preventDefault();
    });
    document.addEventListener("mousemove", function (e) {
      if (!dragging) return;
      panel.style.left = (e.clientX - ox) + "px";
      panel.style.top = (e.clientY - oy) + "px";
      panel.style.transform = "none";
    });
    document.addEventListener("mouseup", function () { dragging = false; });
  }

  // ── Mini-Dashboard: automatisch bei MM03 ─────────────────

  var _dashMatnr = null;
  var _dashRunning = false;
  var _dashResultsStore = {};
  var _phaseOutActive = false;
  var _phaseOutApplyFn = null; // set when panel is built // { "1000": { bom: "ok", routing: "fail", ... }, ... }

  function _toggleDetailCard(targetWerk) {
    var existing = document.getElementById("sapODataDetailCard");
    // Wenn gleiche Karte schon offen — schliessen
    if (existing && existing.getAttribute("data-werk") === targetWerk) {
      existing.remove(); return;
    }
    if (existing) existing.remove();

    var panel = document.getElementById("sapODataMiniPanel");
    if (!panel) return;

    var detail = document.createElement("div");
    detail.id = "sapODataDetailCard";
    detail.setAttribute("data-werk", targetWerk);
    var pr = panel.getBoundingClientRect();
    detail.style.cssText = [
      "position:fixed",
      "z-index:2147483641",
      "top:" + (pr.bottom + 8) + "px",
      "left:" + pr.left + "px",
      "background:linear-gradient(160deg,#080f1e 0%,#0b1a30 60%,#060d1a 100%)",
      "border:1.5px solid rgba(0,255,200,0.3)",
      "border-radius:12px",
      "font-family:system-ui,sans-serif",
      "font-size:13px",
      "color:#c8f5ed",
      "box-shadow:0 0 0 1px rgba(0,255,200,0.07),0 0 40px rgba(0,255,200,0.12),0 20px 60px rgba(0,0,0,0.8)",
      "min-width:560px",
      "max-width:720px",
      "overflow:hidden"
    ].join(";");

    // Header
    var hdr = document.createElement("div");
    hdr.style.cssText = "padding:10px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(0,255,200,0.08);background:rgba(0,255,200,0.02)";
    var hdrLeft = document.createElement("div");
    hdrLeft.style.cssText = "display:flex;align-items:center;gap:10px";
    var matNum = document.createElement("span");
    matNum.style.cssText = "font-family:monospace;font-size:13px;font-weight:600;color:#4fc3f7";
    matNum.textContent = _dashMatnr;
    var matName = document.createElement("span");
    matName.style.cssText = "font-size:12px;color:#94a3b8;font-style:italic";
    var anyRes = _dashResultsStore["1000"] || _dashResultsStore["2000"] || {};
    matName.textContent = (anyRes._bomData && anyRes._bomData.name) ? anyRes._bomData.name : "\u2013";
    hdrLeft.appendChild(matNum);
    hdrLeft.appendChild(matName);
    var closeBtn = document.createElement("button");
    closeBtn.textContent = "\u2715";
    closeBtn.style.cssText = "background:none;border:none;color:#4a6080;cursor:pointer;font-size:13px;padding:0 4px";
    closeBtn.addEventListener("click", function() { detail.remove(); });
    hdr.appendChild(hdrLeft);
    hdr.appendChild(closeBtn);
    detail.appendChild(hdr);

    var SECTIONS = [
      { key: "bom",     label: "ST\u00dcCKLISTE",         dataKey: "_bomData" },
      { key: "routing", label: "ARBEITSPLAN",        dataKey: "_routingData" },
      { key: "prodver", label: "FERTIGUNGSVERSION",  dataKey: "_prodverData" },
      { key: "price",   label: "PREIS",              dataKey: "_priceData"   },
      { key: "pack",    label: "PACKVORSCHRIFT",      dataKey: "_packData",   fullRow: true }
    ];

    [targetWerk].forEach(function(werk) {
      var res = _dashResultsStore[werk] || {};

      var werkHdr = document.createElement("div");
      werkHdr.style.cssText = "padding:6px 16px;font-size:10px;font-weight:600;color:rgba(0,255,200,0.5);letter-spacing:0.5px;background:rgba(0,0,0,0.2);border-bottom:1px solid rgba(0,255,200,0.06)";
      werkHdr.textContent = "WERK " + werk;
      detail.appendChild(werkHdr);

      var grid = document.createElement("div");
      grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid rgba(0,255,200,0.08)";

      SECTIONS.forEach(function(s, i) {
        var cell = document.createElement("div");
        var isFullRow = s.fullRow;
        cell.style.cssText = "padding:10px 14px;" +
          (isFullRow ? "grid-column:1/-1;border-top:1px solid rgba(0,255,200,0.08);" :
            (i % 2 === 0 ? "border-right:1px solid rgba(0,255,200,0.08);" : "") +
            (i < 2 ? "border-bottom:1px solid rgba(0,255,200,0.08);" : ""));

        var lbl = document.createElement("div");
        lbl.style.cssText = "font-size:10px;font-weight:500;color:rgba(0,255,200,0.4);letter-spacing:0.5px;margin-bottom:5px";
        lbl.textContent = s.label;

        var body = document.createElement("div");
        body.style.cssText = "font-size:12px;color:#94a3b8;line-height:1.6";

        var d = res[s.dataKey];
        var status = res[s.key];

        if (!status) {
          body.textContent = "\u2013";
        } else if (status === "warn" && s.key !== "pack") {
          body.innerHTML = "<span style=\"color:#f59e0b\">\u26a0 Fehler beim Laden</span>";
        } else if (s.key === "bom") {
          if (!d || d.count === 0) {
            body.innerHTML = "<span style=\"color:#f87171\">Keine St\u00fcckliste gefunden</span>";
          } else {
            body.innerHTML = d.items.map(function(it) {
              var parts = [];
              if (it.bomNr) parts.push("StL-Nr: <span style=\"font-family:monospace;color:#e0e0e0\">" + it.bomNr + "</span>");
              if (it.aend) parts.push("\u00c4nd: " + it.aend);
              if (it.gueltigAb) parts.push("ab " + it.gueltigAb);
              return parts.join(" &nbsp;\u00b7&nbsp; ");
            }).join("<br>");
          }
        } else if (s.key === "routing") {
          if (!d || !d.found) {
            body.innerHTML = "<span style=\"color:#f87171\">Kein Arbeitsplan gefunden</span>";
          } else {
            body.innerHTML = d.items.map(function(it) {
              var parts = [];
              parts.push("Gruppe: <span style=\"font-family:monospace;color:#e0e0e0\">" + it.plangruppe + "</span>");
              if (it.pgz) parts.push("PGZ: " + it.pgz);
              if (it.status) parts.push("<span style=\"color:#00ffc8\">" + it.status + "</span>");
              if (it.gueltigAb) parts.push("<span style=\"color:#64748b\">" + it.gueltigAb + " \u2013 " + (it.gueltigBis === "9999-12-31" ? "\u221e" : (it.gueltigBis || "")) + "</span>");
              return parts.join(" &nbsp;\u00b7&nbsp; ");
            }).join("<br>");
          }
        } else if (s.key === "prodver") {
          if (!d || !d.versions || d.versions.length === 0) {
            body.innerHTML = "<span style=\"color:#f87171\">Keine Fertigungsversion gefunden</span>";
          } else {
            body.innerHTML = d.versions.map(function(v) {
              var dot = v.criticality===3 ? "#22c55e" : v.criticality===2 ? "#f59e0b" : "#ef4444";
              var parts = [];
              parts.push("<span style=\"font-family:monospace;font-weight:500;color:#e0e0e0\">" + v.version + "</span> <span style=\"display:inline-block;width:7px;height:7px;border-radius:50%;background:" + dot + ";vertical-align:middle\"></span>");
              if (v.text) parts.push(v.text);
              if (v.statusText) parts.push("<span style=\"color:#00ffc8\">" + v.statusText + "</span>");
              return parts.join(" &nbsp;\u00b7&nbsp; ");
            }).join("<br>");
          }
        } else if (s.key === "price") {
          if (!d || !d.records || d.records.length === 0) {
            body.innerHTML = "<span style=\"color:#f87171\">Kein Preis gefunden</span>";
          } else {
            body.innerHTML = d.records.slice(0, 2).map(function(r) {
              var parts = [];
              if (r.amount) parts.push("<span style=\"color:#e0e0e0\">" + r.amount + " " + (r.currency || "") + "</span>");
              if (r.unit) parts.push("/" + r.unit);
              if (r.validFrom) parts.push(r.validFrom + " \u2013 " + (r.validTo || "\u221e"));
              if (r.nr) parts.push("Nr: " + r.nr);
              return parts.join(" &nbsp;\u00b7&nbsp; ");
            }).join("<br>");
          }
        } else if (s.key === "pack") {
          if (!d) {
            body.innerHTML = "<span style=\"color:#f87171\">Keine Packvorschrift gefunden</span>";
          } else {
            var parts = [];
            ["P", "G"].forEach(function(suffix) {
              var piid = _dashMatnr + suffix;
              var url = BASE_URL + "/sap/bc/gui/sap/its/webgui?sap-client=100&sap-language=DE&~transaction=POP2&PIKP-PIID=" + encodeURIComponent(piid) + "&~okcode=DISP";
              var found = d[suffix];
              var color = found ? "#4ade80" : "#f87171";
              var icon  = found ? "\u2713" : "\u2717";
              if (found) {
                parts.push("<a href=\"" + url + "\" target=\"_blank\" style=\"color:" + color + ";text-decoration:none;border-bottom:1px dashed " + color + ";cursor:pointer\" title=\"POP2 öffnen\">" + icon + " " + piid + "</a>");
              } else {
                parts.push("<span style=\"color:" + color + "\">" + icon + " " + piid + "</span>");
              }
            });
            body.innerHTML = parts.join(" &nbsp;&nbsp; ");
          }
        }

        cell.appendChild(lbl);
        cell.appendChild(body);
        grid.appendChild(cell);
      });

      detail.appendChild(grid);
    });

    setTimeout(function() {
      document.addEventListener("click", function _close(e) {
        if (!detail.contains(e.target) && !panel.contains(e.target)) {
          detail.remove();
          document.removeEventListener("click", _close);
        }
      });
    }, 50);

    document.body.appendChild(detail);
  }

  function _readMatnrFromDOM() {
    // Versuche Matnr aus verschiedenen Quellen zu lesen
    // 1. window._sapCurrentAutoScanMatnr (nach einem Scan gesetzt)
    if (window._sapCurrentAutoScanMatnr && window._sapCurrentAutoScanMatnr !== "–") {
      return window._sapCurrentAutoScanMatnr;
    }
    // 2. Aus dem SAP-Titeltext "Material XXXXXXX ändern/anzeigen"
    var titleEl = document.querySelector(".sapUiUfdShellIco") || document.querySelector("[class*='sapMTitle']");
    if (titleEl) {
      var m = titleEl.textContent.match(/\b(\d{7,8})\b/);
      if (m) return m[1];
    }
    // 3. Aus dem document.title
    var tm = document.title.match(/\b(\d{7,8})\b/);
    if (tm) return tm[1];
    // 4. Aus der sapLastScanCache
    try {
      var cache = JSON.parse(localStorage.getItem("sapLastScanCache") || "{}");
      if (cache.__scanStats && cache.__scanStats.matnr) return cache.__scanStats.matnr;
    } catch(e) {}
    return null;
  }

  function _scrollToCard(matnr) {
    var panel = document.getElementById("sapVollstaendigkeitPanel");
    if (!panel) return;
    var card = panel.querySelector("[data-matnr='" + matnr + "']");
    if (!card) return;
    // Karte aufklappen
    var cardHdr = card.querySelector("[style*='cursor:pointer']");
    if (cardHdr) cardHdr.click();
    // Scrollen
    card.scrollIntoView({ behavior: "smooth", block: "start" });
    // Kurz highlighten
    card.style.background = "rgba(0,255,200,0.06)";
    setTimeout(function() { card.style.background = ""; }, 1500);
  }

  // ── Verwendungsnachweis (↑) ──────────────────────────────
  function _fetchWhereUsed(matnr, callback) {
    // Sammle alle Pfade: jeder Pfad ist eine Liste von Materialien von direkt bis ganz oben
    var allPaths = [];
    var globalVisited = new Set();

    function buildPaths(mat, currentPath, depth) {
      if (depth > 6) return Promise.resolve();
      var url = BASE_URL + WHEREUSED_SERVICE
        + "?$filter=BillOfMaterialComponent eq '" + mat + "'"
        + "&$select=Material,MaterialName,Plant&$format=json&$top=50";
      return fetch(url, { credentials: "include" })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          var items = (d && d.d && d.d.results) ? d.d.results : [];
          if (items.length === 0) {
            // Kein weiterer Parent — Pfad ist vollständig, speichern
            allPaths.push(currentPath.slice());
            return;
          }
          var chain = Promise.resolve();
          items.forEach(function(it) {
            var visitKey = mat + ">" + it.Material;
            if (!globalVisited.has(visitKey)) {
              globalVisited.add(visitKey);
              var newPath = currentPath.concat([{ mat: it.Material, name: it.MaterialName, plant: it.Plant }]);
              chain = chain.then(function() { return buildPaths(it.Material, newPath, depth + 1); });
            }
          });
          return chain;
        })
        .catch(function() { allPaths.push(currentPath.slice()); });
    }

    buildPaths(matnr, [], 1)
      .then(function() { callback({ paths: allPaths, error: false }); })
      .catch(function() { callback({ paths: [], error: true }); });
  }

  // ── Komponenten (↓) — alle Varianten getrennt ──────────
  function _fetchBOMDown(matnr, werk, callback) {
    var visitedAsMaterial = new Set();
    // variantTrees: { variantNr: [ {mat, name, qty, unit, depth, parentIdx} ] }
    var variantTrees = {};
    var variantOrder = [];
    function _getName(mat) {
      return fetch(BASE_URL + "/sap/opu/odata/sap/BILLOFMATERIALV2_SRV/I_MaterialText?$filter=Material eq '" + mat + "' and Language eq 'DE'&$select=Material,MaterialName&$format=json", { credentials: "include" })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          var results = (d && d.d && d.d.results) ? d.d.results : [];
          return results.length > 0 ? results[0].MaterialName : "";
        })
        .catch(function() { return ""; });
    }
    function recurse(mat, depth, parentIdxMap, plantOverride) {
      if (depth > 5 || visitedAsMaterial.has(mat)) return Promise.resolve();
      visitedAsMaterial.add(mat);
      // Erste Ebene ohne Plant-Filter (alle Werke + ECN), Rekursion mit Plant-Filter
      var isRoot = (depth === 1);
      var effectivePlant = plantOverride || werk;
      var url = BASE_URL + BOM_DOWN_SERVICE
        + "?$filter=Material eq '" + mat + "'" + (isRoot ? "" : " and Plant eq '" + effectivePlant + "'")
        + "&$expand=to_BillOfMaterialItem&$select=BillOfMaterialVariant,Plant,EngineeringChangeDocument,HeaderValidityStartDate,to_BillOfMaterialItem&$format=json&$top=20";
      return fetch(url, { credentials: "include" })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          var results = (d && d.d && d.d.results) ? d.d.results : [];
          if (results.length === 0) return;
          var chain = Promise.resolve();
          var variantSeen = {};

          // Für Root-Material: pro Variante+Werk nur die neueste Stückliste (höchste ECN) verwenden
          if (mat === matnr) {
            // Gruppieren nach plant+vNr, neueste ECN pro Gruppe behalten
            var latestPerVariant = {};
            results.forEach(function(v) {
              var plant = v.Plant || werk;
              var vNr = v.BillOfMaterialVariant || "1";
              var ecn = v.EngineeringChangeDocument || "";
              var items = (v.to_BillOfMaterialItem && v.to_BillOfMaterialItem.results) ? v.to_BillOfMaterialItem.results : [];
              if (items.length === 0) return;
              var groupKey = plant + "_" + vNr;
              if (!latestPerVariant[groupKey] || ecn > latestPerVariant[groupKey].ecn) {
                latestPerVariant[groupKey] = { plant: plant, vNr: vNr, ecn: ecn, items: items };
              }
            });
            // Buttons nur für eindeutige Varianten anlegen
            var uniqueVariants = Object.keys(latestPerVariant).length;
            Object.keys(latestPerVariant).forEach(function(groupKey) {
              var v = latestPerVariant[groupKey];
              var vKey = groupKey + (v.ecn ? "_" + v.ecn : "");
              var vLabel = uniqueVariants > 1
                ? (v.plant + " · Alt." + v.vNr + (v.ecn ? " · ECN " + v.ecn.replace(/^0+/, "") : ""))
                : (v.ecn ? "ECN " + v.ecn.replace(/^0+/, "") : "Alt." + v.vNr);
              if (!variantTrees[vKey]) { variantTrees[vKey] = []; variantTrees[vKey]._label = vLabel; variantOrder.push(vKey); }
              if (!variantSeen[vKey]) variantSeen[vKey] = new Set([matnr]);
              var tree = variantTrees[vKey];
              var seen = variantSeen[vKey];
              var parentIdx = -1;
              v.items.forEach(function(it) {
                var comp = it.BillOfMaterialComponent;
                if (!comp || seen.has(comp)) return;
                seen.add(comp);
                var idx = tree.length;
                tree.push({ mat: comp, name: it.BillOfMaterialComponentName || "", qty: it.BillOfMaterialItemQuantity, unit: it.BillOfMaterialItemUnit, depth: 1, parentIdx: -1, _plant: v.plant });
                if (!it.BillOfMaterialComponentName) {
                  (function(i, t) { _getName(comp).then(function(n) { if (t[i]) t[i].name = n; }); })(idx, tree);
                }
                var newParentIdxMap = {};
                newParentIdxMap[vKey] = idx;
                (function(capturedComp, capturedPlant, capturedMap) {
                  chain = chain.then(function() { return recurse(capturedComp, 2, capturedMap, capturedPlant); });
                })(comp, v.plant, newParentIdxMap);
              });
            });
            return chain;
          }

          results.forEach(function(v) {
            var plant = v.Plant || werk;
            var vNr = v.BillOfMaterialVariant || "1";
            var ecn = v.EngineeringChangeDocument || "";
            var vKey = plant + "_" + vNr + (ecn ? "_" + ecn : "");
            var vLabel = plant + " · Alt." + vNr + (ecn ? " · ECN " + ecn.replace(/^0+/, "") : "");
            var items = (v.to_BillOfMaterialItem && v.to_BillOfMaterialItem.results) ? v.to_BillOfMaterialItem.results : [];
            if (items.length === 0) return;
            // Rekursion: nur bestehende Varianten befüllen
            if (!variantTrees[vKey]) return;
            if (!variantSeen[vKey]) variantSeen[vKey] = new Set([matnr]);
            var tree = variantTrees[vKey];
            var seen = variantSeen[vKey];
            var parentIdx = (parentIdxMap && parentIdxMap[vKey] !== undefined) ? parentIdxMap[vKey] : -1;
            items.forEach(function(it) {
              var comp = it.BillOfMaterialComponent;
              if (!comp || seen.has(comp)) return;
              seen.add(comp);
              var idx = tree.length;
              tree.push({ mat: comp, name: it.BillOfMaterialComponentName || "", qty: it.BillOfMaterialItemQuantity, unit: it.BillOfMaterialItemUnit, depth: depth, parentIdx: parentIdx, _plant: plant });
              if (!it.BillOfMaterialComponentName) {
                (function(i, t) { _getName(comp).then(function(n) { if (t[i]) t[i].name = n; }); })(idx, tree);
              }
              var newParentIdxMap = {};
              newParentIdxMap[vKey] = idx;
              // Rekursion mit dem Plant dieser Variante
              (function(capturedComp, capturedPlant, capturedMap) {
                chain = chain.then(function() {
                  return recurse(capturedComp, depth + 1, capturedMap, capturedPlant);
                });
              })(comp, plant, newParentIdxMap);
            });
          });
          return chain;
        })
        .catch(function() {});
    }
    recurse(matnr, 1, null)
      .then(function() {
        setTimeout(function() { callback({ variantTrees: variantTrees, variantOrder: variantOrder, error: false }); }, 1200);
      })
      .catch(function() { callback({ variantTrees: {}, variantOrder: [], error: true }); });
  }

  // ── BOM-Sektionen rendern (↑ und ↓) ─────────────────────
  function _renderBomSections(matnr, werk) {
    var panel = document.getElementById("sapODataMiniPanel");
    if (!panel) return;
    var body = panel.querySelector("[data-dash-body]");
    if (!body) return;

    // Container für BOM-Sektionen (einmalig pro Panel)
    var bomContainer = panel.querySelector("[data-bom-container]");
    if (!bomContainer) {
      bomContainer = document.createElement("div");
      bomContainer.setAttribute("data-bom-container", "1");
      bomContainer.style.cssText = "display:flex;flex-direction:column;gap:6px;padding:0 12px 10px";
      panel.appendChild(bomContainer);
    }

    // Klappsektion bauen
    function _buildBomSection(iconChar, iconColor, title, loadingText, containerId) {
      var existing = document.getElementById(containerId);
      if (existing) existing.remove();

      var section = document.createElement("div");
      section.id = containerId;
      section.style.cssText = "border:1px solid rgba(59,139,245,0.2);border-radius:7px;overflow:hidden";

      var hdr = document.createElement("div");
      hdr.style.cssText = "display:flex;align-items:center;gap:7px;padding:7px 10px;cursor:pointer;background:rgba(26,46,85,0.8);user-select:none";
      hdr.addEventListener("mouseenter", function() { hdr.style.background = "rgba(31,53,96,0.95)"; });
      hdr.addEventListener("mouseleave", function() { hdr.style.background = "rgba(26,46,85,0.8)"; });

      var iconEl = document.createElement("span");
      iconEl.style.cssText = "font-size:12px;color:" + iconColor + ";font-weight:700;width:16px;text-align:center";
      iconEl.textContent = iconChar;

      var titleEl = document.createElement("span");
      titleEl.style.cssText = "font-size:11px;font-weight:600;color:" + iconColor + ";flex:1;font-family:JetBrains Mono,monospace;letter-spacing:0.05em";
      titleEl.textContent = title;

      var countEl = document.createElement("span");
      countEl.style.cssText = "font-size:10px;color:#4a6080;margin-right:4px";
      countEl.textContent = "laden...";

      var chevron = document.createElement("span");
      chevron.style.cssText = "font-size:10px;color:#4a6080;transition:transform 0.2s";
      chevron.textContent = "▸";

      hdr.appendChild(iconEl);
      hdr.appendChild(titleEl);
      hdr.appendChild(countEl);
      hdr.appendChild(chevron);

      var bodyEl = document.createElement("div");
      bodyEl.style.cssText = "display:none;padding:8px 10px;background:rgba(10,22,40,0.6);border-top:1px solid rgba(59,139,245,0.12);overflow:auto;min-height:80px";
      bodyEl.innerHTML = "<span style='color:#4a6080;font-size:11px'>" + loadingText + "</span>";

      hdr.addEventListener("click", function() {
        var open = bodyEl.style.display !== "none";
        bodyEl.style.display = open ? "none" : "block";
        chevron.style.transform = open ? "" : "rotate(90deg)";
        // Panel-Höhe anpassen: beim Aufklappen SVG-Höhe einplanen,
        // beim Zuklappen wieder schrumpfen lassen.
        var svgInside = bodyEl.querySelector("svg");
        var sH = svgInside ? (parseInt(svgInside.getAttribute("height"), 10) || 0) : 0;
        _fitPanelToSvg(open ? 0 : sH);
      });

      section.appendChild(hdr);
      section.appendChild(bodyEl);
      bomContainer.appendChild(section);

      return { countEl: countEl, bodyEl: bodyEl, hdr: hdr, chevron: chevron };
    }

    // ── Materialtyp → Farbe (geteilt von ↑ und ↓) ──────────
    function _bomMatColor(matnr) {
      var s = String(matnr || "").trim();
      if (/^10/.test(s)) return "#3B8BF5";    // FERT
      if (/^20/.test(s)) return "#a78bfa";    // HALB
      if (/^15/.test(s)) return "#f59e0b";    // BM/ROH
      if (/^4[05]/.test(s)) return "#fb923c"; // ROH
      if (/^[35][05]/.test(s)) return "#34d399"; // VERP
      if (/^65/.test(s)) return "#f472b6";    // WKZG
      if (/^70/.test(s)) return "#fb923c";    // ROHM
      if (/^60/.test(s)) return "#e879f9";    // ZUKAUF
      if (/^75/.test(s)) return "#22d3ee";    // ZUKA (Zukaufsteile)
      if (/^69/.test(s)) return "#94a3b8";    // ALLG
      if (/^M/i.test(s)) return "#94a3b8";    // MISCH
      return "#7ec8ff";
    }
    function _bomMatTypLabel(matnr) {
      var s = String(matnr || "").trim();
      if (/^10/.test(s)) return "FERT";
      if (/^20/.test(s)) return "HALB";
      if (/^15/.test(s)) return "BM";
      if (/^4[05]/.test(s)) return "ROH";
      if (/^[35][05]/.test(s)) return "VERP";
      if (/^65/.test(s)) return "WKZG";
      if (/^70/.test(s)) return "ROHM";
      if (/^60/.test(s)) return "ZUKAUF";
      if (/^75/.test(s)) return "ZUKA";
      if (/^69/.test(s)) return "ALLG";
      if (/^M/i.test(s)) return "MISCH";
      return "?";
    }

    // ── SVG-Baum für ↓ Besteht aus ──────────────────────────
    // items = variantTrees[vKey] = [{mat,name,qty,unit,depth,parentIdx}]
    // rootMatnr = das Material dessen StL wir zeigen (für Root-Node oben)
    function _renderSvgTree(items, rootMatnr, rootName, containerEl, externalCollapsed, onCollapsedChange) {
      containerEl.innerHTML = "";
      if (!items || items.length === 0) {
        containerEl.innerHTML = "<span style='color:#4a6080;font-size:11px'>Keine Positionen</span>";
        return;
      }

      // ── Layout-Konstanten ───────────────────────────────
      var NODE_W    = 148;
      var NODE_H    = 42;
      var H_GAP     = 18;   // horizontal zwischen Geschwistern
      var V_GAP     = 36;   // vertikal zwischen Ebenen
      var PAD       = 12;   // Rand

      // ── Baum aufbauen: children-Map ─────────────────────
      // items ist 0-indexed; idx -1 = Root
      var children = { "-1": [] };
      items.forEach(function(it, idx) {
        var p = String(it.parentIdx);
        if (!children[p]) children[p] = [];
        children[p].push(idx);
        children[String(idx)] = children[String(idx)] || [];
      });

      // Collapsed-State: externer State wenn vorhanden, sonst neu initialisieren
      var collapsed;
      if (externalCollapsed) {
        collapsed = externalCollapsed;
      } else {
        collapsed = {};
        items.forEach(function(it, idx) {
          var ch = children[String(idx)] || [];
          if (ch.length > 4) collapsed[idx] = true;
        });
        // Ebene 2+ immer kollabieren
        items.forEach(function(it, idx) {
          if (it.depth >= 2) collapsed[idx] = true;
        });
        // Externen State initialisieren damit er beim naechsten Aufruf verwendet wird
        if (onCollapsedChange) onCollapsedChange(collapsed);
      }

      var rootChildren = children["-1"] || [];

      // Dynamisches Scaling: breiteste sichtbare Ebene bestimmt NODE_W + H_GAP
      var MAX_TREE_W = 820;
      function _calcDynLayout() {
        NODE_W = 148; H_GAP = 18; // Reset
        // Breiteste sichtbare Ebene zaehlen
        var maxVisible = rootChildren.filter(function(c) { return !collapsed[c]; }).length;
        rootChildren.forEach(function(c) {
          if (!collapsed[c]) {
            var grandCh = (children[String(c)] || []).filter(function(g) { return !collapsed[g]; });
            if (grandCh.length > maxVisible) maxVisible = grandCh.length;
          }
        });
        if (maxVisible <= 3) return;
        var estW = maxVisible * (NODE_W + H_GAP);
        if (estW <= MAX_TREE_W) return;
        var scale = MAX_TREE_W / estW;
        NODE_W = Math.max(90,  Math.floor(NODE_W * scale));
        H_GAP  = Math.max(6,   Math.floor(H_GAP  * scale));
      }
      _calcDynLayout();

      // ── Subtree-Breite berechnen (für Positionierung) ───
      function subtreeWidth(idx) {
        var nodeIdx = String(idx);
        // Wenn dieser Node kollabiert ist — nur NODE_W (seine Kinder werden nicht gezeichnet)
        if (collapsed[idx]) return NODE_W;
        var ch = children[nodeIdx] || [];
        if (ch.length === 0) return NODE_W;
        var total = 0;
        ch.forEach(function(c) { total += subtreeWidth(c) + H_GAP; });
        return Math.max(NODE_W, total - H_GAP);
      }

      // Root-Subtree = alle Ebene-1-Nodes
      function rootSubtreeWidth() {
        var ch = (children["-1"] || []);
        if (ch.length === 0) return NODE_W;
        var total = 0;
        ch.forEach(function(c) { total += subtreeWidth(c) + H_GAP; });
        return Math.max(NODE_W, total - H_GAP);
      }

      var treeW = rootSubtreeWidth();
      var svgW  = treeW + PAD * 2;

      // ── Tiefe zählen für SVG-Höhe ───────────────────────
      function maxVisibleDepth(idx, d) {
        var ch = (children[String(idx)] || []).filter(function(c) { return !collapsed[c]; });
        if (ch.length === 0) return d;
        return Math.max.apply(null, ch.map(function(c) { return maxVisibleDepth(c, d + 1); }));
      }
      function totalDepth() {
        var ch = children["-1"] || [];
        if (ch.length === 0) return 1;
        return 1 + Math.max.apply(null, ch.map(function(c) { return maxVisibleDepth(c, 1); }));
      }

      // ── SVG-Element ──────────────────────────────────────
      var svgNS = "http://www.w3.org/2000/svg";

      function _buildSvg() {
        var depth = totalDepth();
        // Extra-Höhe: Expand-Kreis (7px radius) + nächste Kante könnten über svgH hinausgehen
        var svgH  = depth * (NODE_H + V_GAP) + PAD * 2 + NODE_H;
        svgW = rootSubtreeWidth() + PAD * 2;

        var svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("width",  svgW);
        svg.setAttribute("height", svgH);
        svg.style.cssText = "display:block;overflow:visible";

        // ── Tooltip-Element ──────────────────────────────
        var ttEl = document.createElementNS(svgNS, "g");
        ttEl.style.cssText = "pointer-events:none;display:none";
        var ttRect = document.createElementNS(svgNS, "rect");
        ttRect.setAttribute("rx", "5");
        ttRect.setAttribute("fill", "#0d1b2a");
        ttRect.setAttribute("stroke", "rgba(59,139,245,0.4)");
        ttRect.setAttribute("stroke-width", "1");
        var ttText1 = document.createElementNS(svgNS, "text");
        ttText1.setAttribute("fill", "#e0f0ff");
        ttText1.setAttribute("font-size", "11");
        ttText1.setAttribute("font-family", "JetBrains Mono,monospace");
        var ttText2 = document.createElementNS(svgNS, "text");
        ttText2.setAttribute("fill", "#7ec8ff");
        ttText2.setAttribute("font-size", "10");
        ttText2.setAttribute("font-family", "system-ui,sans-serif");
        ttEl.appendChild(ttRect); ttEl.appendChild(ttText1); ttEl.appendChild(ttText2);

        // ── Kanten-Gruppe (unter Nodes) ──────────────────
        var edgeG = document.createElementNS(svgNS, "g");
        edgeG.setAttribute("class", "bom-edges");

        // ── Node-Gruppe ───────────────────────────────────
        var nodeG = document.createElementNS(svgNS, "g");
        nodeG.setAttribute("class", "bom-nodes");

        svg.appendChild(edgeG);
        svg.appendChild(nodeG);
        svg.appendChild(ttEl);

        function showTooltip(x, y, line1, line2) {
          ttText1.textContent = line1;
          ttText2.textContent = line2;
          var w = Math.max(line1.length, line2.length) * 6.5 + 16;
          var h = line2 ? 36 : 22;
          ttRect.setAttribute("width",  w);
          ttRect.setAttribute("height", h);
          ttRect.setAttribute("x", x); ttRect.setAttribute("y", y);
          ttText1.setAttribute("x", x + 8); ttText1.setAttribute("y", y + 14);
          ttText2.setAttribute("x", x + 8); ttText2.setAttribute("y", y + 27);
          ttEl.style.display = "";
        }
        function hideTooltip() { ttEl.style.display = "none"; }

        // ── Node zeichnen ────────────────────────────────
        function drawNode(nodeItems, idx, cx, cy, isRoot) {
          var it = isRoot
            ? { mat: rootMatnr, name: rootName || rootMatnr, qty: "", unit: "", depth: 0 }
            : nodeItems[idx];
          var col  = _bomMatColor(it.mat);
          var typ  = _bomMatTypLabel(it.mat);
          var hasCh = !isRoot && (children[String(idx)] || []).length > 0;
          var isCollapsed = !isRoot && collapsed[idx];
          var hiddenCount = hasCh ? (children[String(idx)] || []).length : 0;

          var g = document.createElementNS(svgNS, "g");
          g.style.cssText = "cursor:" + (hasCh ? "pointer" : "default");

          // Schatten-Rect
          var shadow = document.createElementNS(svgNS, "rect");
          shadow.setAttribute("x",  cx - NODE_W / 2 + 2);
          shadow.setAttribute("y",  cy + 2);
          shadow.setAttribute("width",  NODE_W);
          shadow.setAttribute("height", NODE_H);
          shadow.setAttribute("rx", "7");
          shadow.setAttribute("fill", "rgba(0,0,0,0.4)");
          g.appendChild(shadow);

          // Haupt-Rect
          var rect = document.createElementNS(svgNS, "rect");
          rect.setAttribute("x",  cx - NODE_W / 2);
          rect.setAttribute("y",  cy);
          rect.setAttribute("width",  NODE_W);
          rect.setAttribute("height", NODE_H);
          rect.setAttribute("rx", "7");
          rect.setAttribute("fill",   isRoot ? "rgba(59,139,245,0.18)" : "rgba(13,27,42,0.95)");
          rect.setAttribute("stroke", col);
          rect.setAttribute("stroke-width", isRoot ? "1.5" : "1");
          g.appendChild(rect);

          // Farbstreifen links
          var bar = document.createElementNS(svgNS, "rect");
          bar.setAttribute("x",  cx - NODE_W / 2);
          bar.setAttribute("y",  cy);
          bar.setAttribute("width",  4);
          bar.setAttribute("height", NODE_H);
          bar.setAttribute("rx", "7");
          bar.setAttribute("fill", col);
          g.appendChild(bar);

          // Matnr — volle Breite, kein Badge-Overlap
          var t1 = document.createElementNS(svgNS, "text");
          t1.setAttribute("x", cx - NODE_W / 2 + 10);
          t1.setAttribute("y", cy + 16);
          t1.setAttribute("fill", col);
          t1.setAttribute("font-size", "11");
          t1.setAttribute("font-family", "JetBrains Mono,monospace");
          t1.setAttribute("font-weight", "600");
          // Matnr kürzen falls NODE_W klein skaliert
          var matStr = it.mat;
          var maxMatChars = Math.max(6, Math.floor((NODE_W - 20) / 7));
          if (matStr.length > maxMatChars) matStr = matStr.slice(0, maxMatChars - 1) + "…";
          t1.textContent = matStr;
          g.appendChild(t1);

          // Name (gekürzt) — zweite Zeile
          var nameStr = (it.name && it.name.length > 0) ? it.name : "–";
          var maxNameChars = Math.max(8, Math.floor((NODE_W - 42) / 6));
          if (nameStr.length > maxNameChars) nameStr = nameStr.slice(0, maxNameChars - 1) + "…";
          var t2 = document.createElementNS(svgNS, "text");
          t2.setAttribute("x", cx - NODE_W / 2 + 10);
          t2.setAttribute("y", cy + 31);
          t2.setAttribute("fill", "#64748b");
          t2.setAttribute("font-size", "10");
          t2.setAttribute("font-family", "system-ui,sans-serif");
          t2.textContent = nameStr;
          g.appendChild(t2);

          // Typ-Badge — unten rechts, überlappt nichts
          var badge = document.createElementNS(svgNS, "rect");
          badge.setAttribute("x",  cx + NODE_W / 2 - 34);
          badge.setAttribute("y",  cy + NODE_H - 16);
          badge.setAttribute("width",  30);
          badge.setAttribute("height", 12);
          badge.setAttribute("rx", "3");
          badge.setAttribute("fill", "rgba(13,27,42,0.8)");
          badge.setAttribute("stroke", col);
          badge.setAttribute("stroke-width", "0.5");
          g.appendChild(badge);

          var badgeTxt = document.createElementNS(svgNS, "text");
          badgeTxt.setAttribute("x",  cx + NODE_W / 2 - 19);
          badgeTxt.setAttribute("y",  cy + NODE_H - 7);
          badgeTxt.setAttribute("text-anchor", "middle");
          badgeTxt.setAttribute("fill", col);
          badgeTxt.setAttribute("font-size", "8");
          badgeTxt.setAttribute("font-family", "JetBrains Mono,monospace");
          badgeTxt.setAttribute("font-weight", "700");
          badgeTxt.textContent = typ;
          g.appendChild(badgeTxt);

          // Expand/Collapse-Indikator
          if (hasCh) {
            var expG = document.createElementNS(svgNS, "g");
            var expCirc = document.createElementNS(svgNS, "circle");
            expCirc.setAttribute("cx", cx);
            expCirc.setAttribute("cy", cy + NODE_H);
            expCirc.setAttribute("r",  "7");
            expCirc.setAttribute("fill", "rgba(13,27,42,0.95)");
            expCirc.setAttribute("stroke", col);
            expCirc.setAttribute("stroke-width", "1");
            var expTxt = document.createElementNS(svgNS, "text");
            expTxt.setAttribute("x", cx);
            expTxt.setAttribute("y", cy + NODE_H + 4);
            expTxt.setAttribute("text-anchor", "middle");
            expTxt.setAttribute("fill", col);
            expTxt.setAttribute("font-size", "10");
            expTxt.setAttribute("font-family", "monospace");
            expTxt.setAttribute("font-weight", "700");
            expTxt.textContent = isCollapsed ? "+" + hiddenCount : "−";
            expG.appendChild(expCirc);
            expG.appendChild(expTxt);
            g.appendChild(expG);
          }

          // Hover-Highlight
          g.addEventListener("mouseenter", function() {
            rect.setAttribute("fill", isRoot ? "rgba(59,139,245,0.28)" : "rgba(20,40,70,0.98)");
            rect.setAttribute("stroke-width", "1.5");
            var qtyStr = (it.qty && it.unit) ? it.qty + " " + it.unit : (it.qty || "");
            var ttLine1 = it.mat + (it.name ? "  " + it.name : "");
            var ttLine2 = qtyStr ? "Menge: " + qtyStr : (isRoot ? "Root-Material" : "");
            if (ttLine1.length > 0 || ttLine2.length > 0) {
              var bx = cx - NODE_W / 2;
              var by = cy - (ttLine2 ? 42 : 28);
              showTooltip(bx, by, ttLine1, ttLine2);
            }
          });
          g.addEventListener("mouseleave", function() {
            rect.setAttribute("fill", isRoot ? "rgba(59,139,245,0.18)" : "rgba(13,27,42,0.95)");
            rect.setAttribute("stroke-width", isRoot ? "1.5" : "1");
            hideTooltip();
          });

          // Click: Collapse/Expand
          if (hasCh) {
            g.addEventListener("click", function() {
              collapsed[idx] = !collapsed[idx];
              if (onCollapsedChange) onCollapsedChange(collapsed);
              // Scaling nach Collapse/Expand neu berechnen
              NODE_W = 148; H_GAP = 18; // Reset auf Ausgangswerte
              _calcDynLayout();
              // SVG neu aufbauen
              while (svg.firstChild) svg.removeChild(svg.firstChild);
              svg.appendChild(edgeG);
              svg.appendChild(nodeG);
              svg.appendChild(ttEl);
              edgeG.innerHTML = "";
              nodeG.innerHTML = "";
              var newDepth = totalDepth();
              var newH = newDepth * (NODE_H + V_GAP) + PAD * 2 + NODE_H;
              var newW = rootSubtreeWidth() + PAD * 2;
              svg.setAttribute("height", newH);
              svg.setAttribute("width",  newW);
              // Root zentriert
              drawTree(nodeItems, "-1", newW / 2, PAD, true);
              _fitPanelToSvg(newH);
            });
          }

          nodeG.appendChild(g);
          return g;
        }

        // ── Kante zeichnen (geschwungener Bezier) ────────
        function drawEdge(x1, y1, x2, y2, col) {
          var midY = (y1 + y2) / 2;
          var path = document.createElementNS(svgNS, "path");
          path.setAttribute("d",
            "M " + x1 + " " + y1 +
            " C " + x1 + " " + midY + " " + x2 + " " + midY + " " + x2 + " " + y2
          );
          path.setAttribute("fill", "none");
          path.setAttribute("stroke", col || "rgba(59,139,245,0.3)");
          path.setAttribute("stroke-width", "1.5");
          edgeG.appendChild(path);
        }

        // ── Rekursiver Baum-Layout ────────────────────────
        // parentIdx: "-1" = Root-Ebene, sonst items-Index
        function drawTree(nodeItems, parentIdx, cx, cy, isRootLevel) {
          var ch = (children[parentIdx] || []);
          if (isRootLevel) {
            // Root-Node zeichnen
            drawNode(nodeItems, -1, cx, cy, true);
            // Kinder von Root
            if (ch.length === 0) return;
            var totalW = 0;
            ch.forEach(function(c) { totalW += subtreeWidth(c) + H_GAP; });
            totalW -= H_GAP;
            var startX = cx - totalW / 2;
            var childY  = cy + NODE_H + V_GAP;
            ch.forEach(function(c) {
              var sw = subtreeWidth(c);
              var childCx = startX + sw / 2;
              // Kante: von Mitte-Unten Root zu Mitte-Oben Child
              drawEdge(cx, cy + NODE_H, childCx, childY, _bomMatColor(nodeItems[c].mat));
              drawTree(nodeItems, String(c), childCx, childY, false);
              startX += sw + H_GAP;
            });
          } else {
            var idx = parseInt(parentIdx, 10);
            drawNode(nodeItems, idx, cx, cy, false);
            if (collapsed[idx]) return;
            var visibleCh = ch; // alle Kinder zeichnen — collapsed=true versteckt nur deren Kinder, nicht den Node selbst
            if (visibleCh.length === 0) return;
            var totalW2 = 0;
            visibleCh.forEach(function(c) { totalW2 += subtreeWidth(c) + H_GAP; });
            totalW2 -= H_GAP;
            var startX2 = cx - totalW2 / 2;
            var childY2  = cy + NODE_H + V_GAP;
            visibleCh.forEach(function(c) {
              var sw2 = subtreeWidth(c);
              var childCx2 = startX2 + sw2 / 2;
              drawEdge(cx, cy + NODE_H + 7, childCx2, childY2, _bomMatColor(nodeItems[c].mat));
              drawTree(nodeItems, String(c), childCx2, childY2, false);
              startX2 += sw2 + H_GAP;
            });
          }
        }

        // Initial zeichnen — Root in der Mitte von svgW
        var rootCx = svgW / 2;
        drawTree(items, "-1", rootCx, PAD, true);

        return svg;
      }

      // SVG zentriert im Container — scrollbar wenn breiter als Panel
      containerEl.style.cssText = "display:flex;justify-content:center;min-width:0;overflow-x:auto";
      var scrollWrap = document.createElement("div");
      scrollWrap.style.cssText = "overflow:visible;flex-shrink:0;min-width:min-content";
      var svgEl = _buildSvg();
      scrollWrap.appendChild(svgEl);



      containerEl.appendChild(scrollWrap);

      // Panel-Höhe beim initialen Render anpassen — aber nur wenn
      // der Container tatsächlich sichtbar ist (nicht in zugeklappter Sektion).
      // svgH lebt nur im Scope von _buildSvg – wir lesen die Höhe vom Element.
      var svgH = parseInt(svgEl.getAttribute("height"), 10) || 400;
      // Check ob containerEl sichtbar ist (kein Vorfahre mit display:none)
      var isVisible = containerEl.offsetParent !== null;
      if (isVisible) {
        _fitPanelToSvg(svgH);
      }
    }

    // Panel-Höhe zurücksetzen, damit es natürlich mit dem Inhalt wächst/schrumpft.
    // Das Panel hat max-height:92vh und overflow-y:auto (siehe Panel-Build) —
    // wenn wir keine explizite height setzen, macht der Browser den Rest korrekt.
    function _fitPanelToSvg(svgHeight) {
      var miniPanel = document.getElementById("sapODataMiniPanel");
      if (!miniPanel) return;
      // Jegliche explizite Höhe entfernen, damit Panel sich dem Inhalt anpasst
      miniPanel.style.height = "";
      miniPanel.style.maxHeight = "92vh";
      miniPanel.style.overflowY = "auto";
    }

    // ── SVG-Pfaddiagramm für ↑ Verbaut in ───────────────────
    function _renderSvgWhereUsed(paths, containerEl) {
      containerEl.innerHTML = "";
      if (!paths || paths.length === 0) {
        containerEl.innerHTML = "<span style='color:#4a6080;font-size:11px'>Nicht verbaut</span>";
        return;
      }

      // Alle eindeutigen Nodes sammeln (mat → {name, plant})
      var nodeMap = {};
      paths.forEach(function(path) {
        path.forEach(function(n) {
          if (!nodeMap[n.mat]) nodeMap[n.mat] = { name: n.name, plant: n.plant };
        });
      });

      var NODE_W = 140; var NODE_H = 38; var H_GAP = 16; var V_GAP = 36; var PAD = 10;

      // Ebenen ermitteln: jeder Pfad ist von Komponente→Root (umgekehrt = Root→Komponente)
      // Wir zeigen Pfade einzeln, jeweils von oben nach unten
      var svgNS = "http://www.w3.org/2000/svg";
      var wrapDiv = document.createElement("div");
      wrapDiv.style.cssText = "display:flex;flex-direction:column;gap:6px";

      var MAX_PATHS = 6; // mehr als 6 Pfade würde zu viel Platz brauchen
      var shownPaths = paths.slice(0, MAX_PATHS);

      shownPaths.forEach(function(rawPath, pi) {
        // rawPath: [direkt-Parent, ..., Top-Parent]
        // Darstellung: FERT (Top-Parent) oben → ... → direkt-Parent → matnr unten
        var path = rawPath.slice().reverse().concat([{ mat: matnr, name: "", plant: "" }]);
        var n = path.length;
        var svgW = NODE_W + PAD * 2;
        var svgH = n * (NODE_H + V_GAP) + PAD + NODE_H;

        var svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("width",  svgW);
        svg.setAttribute("height", svgH);
        svg.style.cssText = "display:block;overflow:visible";

        var edgeG = document.createElementNS(svgNS, "g");
        var nodeG = document.createElementNS(svgNS, "g");
        svg.appendChild(edgeG);
        svg.appendChild(nodeG);

        var cx = PAD + NODE_W / 2;

        path.forEach(function(node, ni) {
          var cy = PAD + ni * (NODE_H + V_GAP);
          var col = _bomMatColor(node.mat);
          var typ = _bomMatTypLabel(node.mat);
          var isTarget = (ni === path.length - 1); // gesuchtes Material = letzter Node unten

          var g = document.createElementNS(svgNS, "g");

          var rect = document.createElementNS(svgNS, "rect");
          rect.setAttribute("x", cx - NODE_W / 2);
          rect.setAttribute("y", cy);
          rect.setAttribute("width",  NODE_W);
          rect.setAttribute("height", NODE_H);
          rect.setAttribute("rx", "6");
          rect.setAttribute("fill",   isTarget ? "rgba(59,139,245,0.15)" : "rgba(13,27,42,0.95)");
          rect.setAttribute("stroke", col);
          rect.setAttribute("stroke-width", isTarget ? "1.5" : "1");
          g.appendChild(rect);

          // Farbstreifen links
          var bar = document.createElementNS(svgNS, "rect");
          bar.setAttribute("x",  cx - NODE_W / 2);
          bar.setAttribute("y",  cy);
          bar.setAttribute("width",  4);
          bar.setAttribute("height", NODE_H);
          bar.setAttribute("rx", "6");
          bar.setAttribute("fill", col);
          g.appendChild(bar);

          // Typ-Badge
          var bdg = document.createElementNS(svgNS, "rect");
          bdg.setAttribute("x",  cx + NODE_W / 2 - 32);
          bdg.setAttribute("y",  cy + 4);
          bdg.setAttribute("width",  28);
          bdg.setAttribute("height", 12);
          bdg.setAttribute("rx", "3");
          bdg.setAttribute("fill", "rgba(59,139,245,0.12)");
          g.appendChild(bdg);
          var bdgT = document.createElementNS(svgNS, "text");
          bdgT.setAttribute("x",  cx + NODE_W / 2 - 18);
          bdgT.setAttribute("y",  cy + 13);
          bdgT.setAttribute("text-anchor", "middle");
          bdgT.setAttribute("fill", col);
          bdgT.setAttribute("font-size", "8");
          bdgT.setAttribute("font-family", "JetBrains Mono,monospace");
          bdgT.setAttribute("font-weight", "700");
          bdgT.textContent = typ;
          g.appendChild(bdgT);

          var t1 = document.createElementNS(svgNS, "text");
          t1.setAttribute("x", cx - NODE_W / 2 + 9);
          t1.setAttribute("y", cy + 15);
          t1.setAttribute("fill", col);
          t1.setAttribute("font-size", "11");
          t1.setAttribute("font-family", "JetBrains Mono,monospace");
          t1.setAttribute("font-weight", "600");
          t1.textContent = node.mat;
          g.appendChild(t1);

          var nm = (node.name || nodeMap[node.mat] && nodeMap[node.mat].name || "–");
          if (nm.length > 16) nm = nm.slice(0, 15) + "…";
          var t2 = document.createElementNS(svgNS, "text");
          t2.setAttribute("x", cx - NODE_W / 2 + 9);
          t2.setAttribute("y", cy + 28);
          t2.setAttribute("fill", "#64748b");
          t2.setAttribute("font-size", "10");
          t2.setAttribute("font-family", "system-ui,sans-serif");
          t2.textContent = nm;
          g.appendChild(t2);

          nodeG.appendChild(g);

          // Kante zum nächsten Node
          if (ni < path.length - 1) {
            var nextCol = _bomMatColor(path[ni + 1].mat);
            var edgePath = document.createElementNS(svgNS, "path");
            var y1 = cy + NODE_H;
            var y2 = cy + NODE_H + V_GAP;
            edgePath.setAttribute("d",
              "M " + cx + " " + y1 + " C " + cx + " " + (y1 + V_GAP / 2) + " " + cx + " " + (y2 - V_GAP / 2) + " " + cx + " " + y2
            );
            edgePath.setAttribute("fill",   "none");
            edgePath.setAttribute("stroke", nextCol);
            edgePath.setAttribute("stroke-width", "1.5");
            edgePath.setAttribute("stroke-dasharray", "4,3");
            edgeG.appendChild(edgePath);

            // Pfeilspitze — zeigt nach unten (matnr → Parent)
            var arr = document.createElementNS(svgNS, "polygon");
            arr.setAttribute("points",
              cx + "," + (y2 - 1) + " " + (cx - 4) + "," + (y2 - 7) + " " + (cx + 4) + "," + (y2 - 7)
            );
            arr.setAttribute("fill", nextCol);
            edgeG.appendChild(arr);
          }
        });

        // Trennlinie mit Pfad-Nr wenn mehrere
        if (paths.length > 1) {
          var lbl = document.createElement("div");
          lbl.style.cssText = "font-size:10px;color:#3a5a78;padding:2px 0;font-family:JetBrains Mono,monospace";
          lbl.textContent = "Pfad " + (pi + 1) + " / " + paths.length;
          wrapDiv.appendChild(lbl);
        }
        wrapDiv.appendChild(svg);
        if (pi < shownPaths.length - 1) {
          var sep = document.createElement("div");
          sep.style.cssText = "height:1px;background:rgba(59,139,245,0.12);margin:2px 0";
          wrapDiv.appendChild(sep);
        }
      });

      if (paths.length > MAX_PATHS) {
        var more = document.createElement("div");
        more.style.cssText = "font-size:10px;color:#3a5a78;padding:4px 0";
        more.textContent = "… " + (paths.length - MAX_PATHS) + " weitere Pfade";
        wrapDiv.appendChild(more);
      }

      containerEl.appendChild(wrapDiv);
    }

    // ↑ Verbaut in (rekursiv alle Ebenen)
    var upSection = _buildBomSection("↑", "#5DCAA5", "Verbaut in", "Lade alle Ebenen...", "sapBomWhereUsed_" + werk);
    _fetchWhereUsed(matnr, function(res) {
      if (res.error) {
        upSection.countEl.textContent = "Fehler";
        upSection.bodyEl.innerHTML = "<span style='color:#f87171;font-size:11px'>Fehler beim Laden</span>";
        return;
      }
      var paths = res.paths;
      if (paths.length === 0) {
        upSection.countEl.textContent = "0 Materialien";
        upSection.bodyEl.innerHTML = "<span style='color:#4a6080;font-size:11px'>Nicht verbaut</span>";
        return;
      }
      var allMats = new Set();
      paths.forEach(function(p) { p.forEach(function(n) { allMats.add(n.mat); }); });
      upSection.countEl.textContent = allMats.size + " Material" + (allMats.size !== 1 ? "ien" : "") + ", " + paths.length + " Pfad" + (paths.length !== 1 ? "e" : "");

      var _upViewMode = "tree";

      function _renderUpView() {
        upSection.bodyEl.innerHTML = "";

        // Button-Bar (gleiche Struktur wie bei Besteht aus)
        var upBtnBar = document.createElement("div");
        upBtnBar.style.cssText = "display:flex;align-items:center;gap:4px;padding:4px 0 6px;flex-wrap:wrap";
        var upSpacer = document.createElement("div"); upSpacer.style.cssText = "flex:1";
        upBtnBar.appendChild(upSpacer);
        var upToggleBtn = document.createElement("button");
        upToggleBtn.style.cssText = "font-size:10px;padding:2px 10px;border-radius:4px;border:1px solid rgba(93,202,165,0.3);background:" + (_upViewMode === "tree" ? "rgba(93,202,165,0.08)" : "rgba(0,255,200,0.12)") + ";color:#5DCAA5;cursor:pointer;font-family:JetBrains Mono,monospace;white-space:nowrap";
        upToggleBtn.textContent = _upViewMode === "tree" ? "≡ Liste" : "⊞ Baum";
        upToggleBtn.addEventListener("click", function(e) {
          e.stopPropagation();
          _upViewMode = _upViewMode === "tree" ? "list" : "tree";
          _renderUpView();
        });
        upBtnBar.appendChild(upToggleBtn);
        upSection.bodyEl.appendChild(upBtnBar);

        var contentEl = document.createElement("div");
        upSection.bodyEl.appendChild(contentEl);
        if (_upViewMode === "list") {
          // Reihenfolge: Top-Parent (FERT) → ... → direkt-Parent → gesuchtes Material
          // Ersten Pfad nehmen (repräsentativster), umgekehrt iterieren
          var orderedRows = [];
          var seen = {};
          // Alle Pfade: jeweils von Top nach unten (reversed)
          paths.forEach(function(path) {
            var reversed = path.slice().reverse(); // Top-Parent zuerst
            reversed.forEach(function(node) {
              if (!seen[node.mat]) {
                seen[node.mat] = true;
                orderedRows.push({ mat: node.mat, name: node.name || "", plant: node.plant || "" });
              }
            });
          });
          var table = document.createElement("div");
          table.style.cssText = "display:grid;grid-template-columns:auto auto 1fr auto;gap:0;font-size:11px";
          ["Matnr","Typ","Bezeichnung","Werk"].forEach(function(h) {
            var cell = document.createElement("div");
            cell.style.cssText = "padding:4px 8px;font-size:10px;font-weight:600;color:#3a5a78;font-family:JetBrains Mono,monospace;border-bottom:1px solid rgba(93,202,165,0.15)";
            cell.textContent = h; table.appendChild(cell);
          });

          // Parents: FERT oben → direkt-Parent unten
          orderedRows.forEach(function(r, i) {
            var col = _bomMatColor(r.mat);
            var typ = _bomMatTypLabel(r.mat);
            var bg = i % 2 === 0 ? "rgba(93,202,165,0.03)" : "transparent";
            var bd = "border-bottom:0.5px solid rgba(93,202,165,0.06)";
            var c1 = document.createElement("div");
            c1.style.cssText = "padding:4px 8px;font-family:JetBrains Mono,monospace;color:" + col + ";background:" + bg + ";" + bd;
            c1.textContent = r.mat;
            var c2 = document.createElement("div");
            c2.style.cssText = "padding:4px 8px;background:" + bg + ";" + bd;
            var bdg = document.createElement("span");
            bdg.style.cssText = "font-size:9px;font-family:JetBrains Mono,monospace;font-weight:700;color:" + col + ";background:rgba(93,202,165,0.08);padding:1px 5px;border-radius:3px;border:0.5px solid " + col;
            bdg.textContent = typ; c2.appendChild(bdg);
            var c3 = document.createElement("div");
            c3.style.cssText = "padding:4px 8px;color:#94a3b8;background:" + bg + ";" + bd + ";overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px";
            c3.textContent = r.name || "–";
            var c4 = document.createElement("div");
            c4.style.cssText = "padding:4px 8px;color:#5DCAA5;font-family:JetBrains Mono,monospace;font-size:10px;background:" + bg + ";" + bd;
            c4.textContent = r.plant || "–";
            table.appendChild(c1); table.appendChild(c2); table.appendChild(c3); table.appendChild(c4);
          });

          // Trennlinie vor gesuchtem Material
          var divider = document.createElement("div");
          divider.style.cssText = "grid-column:1/-1;height:1px;background:rgba(93,202,165,0.25);margin:2px 0";
          table.appendChild(divider);

          // Gesuchtes Material ganz unten — hervorgehoben
          var selfCol = _bomMatColor(matnr);
          var selfTyp = _bomMatTypLabel(matnr);
          var selfBg = "rgba(93,202,165,0.10)";
          var selfBd = "border-bottom:1px solid rgba(93,202,165,0.2)";
          [
            { style: "padding:4px 8px;font-family:JetBrains Mono,monospace;font-weight:700;color:" + selfCol + ";background:" + selfBg + ";" + selfBd, content: matnr, isText: true },
            { style: "padding:4px 8px;background:" + selfBg + ";" + selfBd, isBadge: true, col: selfCol, typ: selfTyp },
            { style: "padding:4px 8px;color:#e0f0ff;font-weight:500;background:" + selfBg + ";" + selfBd + ";font-style:italic", content: "← gesuchtes Material", isText: true },
            { style: "padding:4px 8px;color:#5DCAA5;font-family:JetBrains Mono,monospace;font-size:10px;background:" + selfBg + ";" + selfBd, content: "–", isText: true }
          ].forEach(function(def) {
            var cell = document.createElement("div");
            cell.style.cssText = def.style;
            if (def.isBadge) {
              var b = document.createElement("span");
              b.style.cssText = "font-size:9px;font-family:JetBrains Mono,monospace;font-weight:700;color:" + def.col + ";background:rgba(93,202,165,0.12);padding:1px 5px;border-radius:3px;border:0.5px solid " + def.col;
              b.textContent = def.typ; cell.appendChild(b);
            } else { cell.textContent = def.content; }
            table.appendChild(cell);
          });

          contentEl.appendChild(table);
        } else {
          _renderSvgWhereUsed(paths, contentEl);
        }
      }

      _renderUpView();      _renderUpView();
    });

    // ↓ Besteht aus — Varianten als Buttons
    var downSection = _buildBomSection("↓", "#EF9F27", "Besteht aus", "Lade alle Ebenen...", "sapBomDown_" + werk);
    _fetchBOMDown(matnr, werk, function(res) {
      if (res.error) {
        downSection.countEl.textContent = "Fehler";
        downSection.bodyEl.innerHTML = "<span style='color:#f87171;font-size:11px'>Fehler beim Laden</span>";
        return;
      }
      var vOrder = res.variantOrder;
      var vTrees = res.variantTrees;
      if (!vOrder || vOrder.length === 0) {
        downSection.countEl.textContent = "0 Positionen";
        downSection.bodyEl.innerHTML = "<span style='color:#4a6080;font-size:11px'>Keine Stückliste</span>";
        return;
      }
      // Letzte Variante als Standard anzeigen
      // Höchste ECN-Variante als Standard — bei euch gilt immer die neueste Änderung
      var activeVar = vOrder.slice().sort(function(a, b) {
        var ecnA = a.split("_")[2] || "";
        var ecnB = b.split("_")[2] || "";
        return ecnB.localeCompare(ecnA);
      })[0] || vOrder[vOrder.length - 1];
      var totalItems = vTrees[activeVar] ? vTrees[activeVar].length : 0;
      downSection.countEl.textContent = totalItems + " Pos." + (vOrder.length > 1 ? ", " + vOrder.length + " Var." : "");

      // ── View Mode: "tree" oder "list" ──────────────────────
      var _viewMode = "tree";
      var _listCollapsed = null;  // persistent across re-renders
      var _treeCollapsed = null;  // persistent across re-renders

      // Listenansicht renderer
      function _renderListView(items, containerEl) {
        containerEl.innerHTML = "";
        if (!items || items.length === 0) {
          containerEl.innerHTML = "<span style='color:#4a6080;font-size:11px'>Keine Positionen</span>";
          return;
        }

        // children-Map aus parentIdx aufbauen
        var listChildren = { "-1": [] };
        items.forEach(function(it, idx) {
          var p = String(it.parentIdx);
          if (!listChildren[p]) listChildren[p] = [];
          listChildren[p].push(idx);
          listChildren[String(idx)] = listChildren[String(idx)] || [];
        });

        // Collapsed-State nur beim ersten Aufruf initialisieren
        if (!_listCollapsed) {
          _listCollapsed = {};
          items.forEach(function(it, idx) {
            if (it.depth >= 2) _listCollapsed[idx] = true;
          });
        }
        var listCollapsed = _listCollapsed;


        var table = document.createElement("div");
        table.style.cssText = "display:grid;grid-template-columns:auto auto 1fr auto;gap:0;font-size:11px;font-family:system-ui,sans-serif";

        // Header
        ["Matnr", "Typ", "Bezeichnung", "Menge"].forEach(function(h) {
          var cell = document.createElement("div");
          cell.style.cssText = "padding:4px 8px;font-size:10px;font-weight:600;color:#3a5a78;font-family:JetBrains Mono,monospace;letter-spacing:.05em;border-bottom:1px solid rgba(59,139,245,0.15)";
          cell.textContent = h;
          table.appendChild(cell);
        });

        // Root-Zeile (gesuchtes Material)
        var rootCol = _bomMatColor(matnr);
        var rootTyp = _bomMatTypLabel(matnr);
        var rootBg  = "rgba(239,159,39,0.10)";
        var rootBd  = "border-bottom:1px solid rgba(239,159,39,0.25)";
        [
          { style: "padding:4px 8px;font-family:JetBrains Mono,monospace;font-weight:700;color:" + rootCol + ";background:" + rootBg + ";" + rootBd, text: matnr },
          { style: "padding:4px 8px;background:" + rootBg + ";" + rootBd, badge: true, col: rootCol, typ: rootTyp },
          { style: "padding:4px 8px;color:#e0f0ff;font-weight:500;font-style:italic;background:" + rootBg + ";" + rootBd, text: "← gesuchtes Material" },
          { style: "padding:4px 8px;color:#EF9F27;font-family:JetBrains Mono,monospace;background:" + rootBg + ";" + rootBd + ";text-align:right", text: "–" }
        ].forEach(function(def) {
          var cell = document.createElement("div");
          cell.style.cssText = def.style;
          if (def.badge) {
            var b = document.createElement("span");
            b.style.cssText = "font-size:9px;font-family:JetBrains Mono,monospace;font-weight:700;color:" + def.col + ";background:rgba(239,159,39,0.10);padding:1px 5px;border-radius:3px;border:0.5px solid " + def.col;
            b.textContent = def.typ; cell.appendChild(b);
          } else { cell.textContent = def.text; }
          table.appendChild(cell);
        });

        // Trennlinie
        var div0 = document.createElement("div");
        div0.style.cssText = "grid-column:1/-1;height:1px;background:rgba(239,159,39,0.25);margin:2px 0";
        table.appendChild(div0);

        // Zeilen-Map: idx → [c1,c2,c3,c4] DOM-Elemente
        var rowEls = {};

        function _rowBg(idx) {
          return idx % 2 === 0 ? "rgba(59,139,245,0.03)" : "transparent";
        }

        function _addRow(idx) {
          var it = items[idx];
          var indent = (it.depth - 1) * 14;
          var col = _bomMatColor(it.mat);
          var typ = _bomMatTypLabel(it.mat);
          var bg  = _rowBg(idx);
          var bd  = "border-bottom:0.5px solid rgba(59,139,245,0.06)";
          var hasCh = (listChildren[String(idx)] || []).length > 0;
          var isCol = listCollapsed[idx];

          var c1 = document.createElement("div");
          c1.style.cssText = "padding:3px 8px 3px " + (8 + indent) + "px;font-family:JetBrains Mono,monospace;color:" + col + ";background:" + bg + ";white-space:nowrap;" + bd + (hasCh ? ";cursor:pointer" : "");
          if (hasCh) {
            // Subtiler Hinweis: Farbe leicht heller wenn zugeklappt
            c1.title = isCol ? "Aufklappen" : "Zuklappen";
            c1.style.textDecoration = "underline dotted";
            c1.style.textUnderlineOffset = "3px";
          }
          c1.textContent = it.mat;

          var c2 = document.createElement("div");
          c2.style.cssText = "padding:3px 8px;background:" + bg + ";" + bd;
          var badge = document.createElement("span");
          badge.style.cssText = "font-size:9px;font-family:JetBrains Mono,monospace;font-weight:700;color:" + col + ";background:rgba(59,139,245,0.08);padding:1px 5px;border-radius:3px;border:0.5px solid " + col;
          badge.textContent = typ;
          c2.appendChild(badge);

          var c3 = document.createElement("div");
          c3.style.cssText = "padding:3px 8px;color:#94a3b8;background:" + bg + ";" + bd + ";overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px";
          c3.textContent = it.name || "–";
          c3.title = it.name || "";

          var c4 = document.createElement("div");
          c4.style.cssText = "padding:3px 8px;color:#7ec8ff;font-family:JetBrains Mono,monospace;background:" + bg + ";" + bd + ";white-space:nowrap;text-align:right";
          c4.textContent = (it.qty && it.unit) ? it.qty + " " + it.unit : (it.qty || "–");

          // Click auf ganze Zeile (alle 4 Zellen) → toggle
          if (hasCh) {
            [c1, c2, c3, c4].forEach(function(cell) {
              cell.style.cursor = "pointer";
              cell.addEventListener("click", function() {
                listCollapsed[idx] = !listCollapsed[idx];
                // Neu rendern
                _renderListView(items, containerEl);
              });
            });
          }

          table.appendChild(c1); table.appendChild(c2); table.appendChild(c3); table.appendChild(c4);
          rowEls[idx] = [c1, c2, c3, c4];
        }

        // Rekursiv rendern in Tiefenreihenfolge
        function _renderSubtree(parentIdx) {
          var ch = listChildren[String(parentIdx)] || [];
          ch.forEach(function(idx) {
            _addRow(idx);
            // Kinder nur rendern wenn dieser Node nicht kollabiert ist
            if (!listCollapsed[idx]) {
              _renderSubtree(idx);
            }
          });
        }

        _renderSubtree("-1");
        containerEl.appendChild(table);
      }

      // ── Render-Dispatcher ──────────────────────────────────
      function _renderView(items, containerEl) {
        if (_viewMode === "list") {
          _renderListView(items, containerEl);
        } else {
          _renderSvgTree(items, matnr, null, containerEl,
            _treeCollapsed,
            function(state) { _treeCollapsed = state; }
          );
        }
      }

      // ── Varianten-Buttons + SVG-Baum ──────────────────────
      function _showVariant(vNr) {
        activeVar = vNr;
        _listCollapsed = null; // Reset beim Varianten-Wechsel
        _treeCollapsed = null;
        // Buttons updaten
        var btns = downSection.bodyEl.querySelectorAll("[data-vbtn]");
        btns.forEach(function(b) {
          var isActive = b.getAttribute("data-vbtn") === vNr;
          b.style.background = isActive ? "rgba(239,159,39,0.2)" : "rgba(30,50,80,0.6)";
          b.style.color = isActive ? "#EF9F27" : "#4a6080";
          b.style.borderColor = isActive ? "#EF9F27" : "rgba(59,139,245,0.2)";
        });
        var listEl = downSection.bodyEl.querySelector("[data-vlist]");
        if (listEl) _renderView(vTrees[vNr] || [], listEl);
        var cnt = (vTrees[vNr] || []).length;
        downSection.countEl.textContent = cnt + " Pos." + (vOrder.length > 1 ? ", " + vOrder.length + " Var." : "");
      }

      // Buttons bauen (DOM, nicht innerHTML, damit Event-Listener sauber bleiben)
      downSection.bodyEl.innerHTML = "";
      var btnBar = document.createElement("div");
      btnBar.style.cssText = "display:flex;align-items:center;gap:4px;padding:6px 0 4px;flex-wrap:wrap";

      // Varianten-Buttons
      vOrder.forEach(function(vNr) {
        var isActive = vNr === activeVar;
        var cnt = (vTrees[vNr] || []).length;
        var label = (vTrees[vNr] && vTrees[vNr]._label) ? vTrees[vNr]._label : vNr;
        var btn = document.createElement("button");
        btn.setAttribute("data-vbtn", vNr);
        btn.style.cssText = "font-size:10px;font-family:JetBrains Mono,monospace;padding:2px 8px;border-radius:4px;border:1px solid;cursor:pointer;margin-bottom:2px;"
          + (isActive ? "background:rgba(239,159,39,0.2);color:#EF9F27;border-color:#EF9F27" : "background:rgba(30,50,80,0.6);color:#4a6080;border-color:rgba(59,139,245,0.2)");
        btn.textContent = label + " (" + cnt + ")";
        btn.addEventListener("click", function() { _showVariant(vNr); });
        btnBar.appendChild(btn);
      });

      // Spacer
      var spacer = document.createElement("div"); spacer.style.cssText = "flex:1";
      btnBar.appendChild(spacer);

      // Toggle-Button Baum ↔ Liste
      var toggleBtn = document.createElement("button");
      toggleBtn.style.cssText = "font-size:10px;padding:2px 10px;border-radius:4px;border:1px solid rgba(59,139,245,0.3);background:rgba(59,139,245,0.1);color:#7ec8ff;cursor:pointer;font-family:JetBrains Mono,monospace;white-space:nowrap";
      toggleBtn.textContent = "≡ Liste";
      toggleBtn.title = "Zwischen Baum- und Listenansicht wechseln";
      toggleBtn.addEventListener("click", function() {
        _viewMode = _viewMode === "tree" ? "list" : "tree";
        toggleBtn.textContent = _viewMode === "tree" ? "≡ Liste" : "⊞ Baum";
        toggleBtn.style.background = _viewMode === "tree" ? "rgba(59,139,245,0.1)" : "rgba(0,255,200,0.08)";
        toggleBtn.style.borderColor = _viewMode === "tree" ? "rgba(59,139,245,0.3)" : "rgba(0,255,200,0.3)";
        toggleBtn.style.color = _viewMode === "tree" ? "#7ec8ff" : "#00ffc8";
        var listEl = downSection.bodyEl.querySelector("[data-vlist]");
        if (listEl) _renderView(vTrees[activeVar] || [], listEl);
      });
      btnBar.appendChild(toggleBtn);

      var listEl = document.createElement("div");
      listEl.setAttribute("data-vlist", "");
      listEl.style.cssText = "padding-top:4px";
      downSection.bodyEl.appendChild(btnBar);
      downSection.bodyEl.appendChild(listEl);

      // Initiale Anzeige
      _renderView(vTrees[activeVar] || [], listEl);
      // Nach Namen-Load nochmal rendern
      setTimeout(function() {
        var listEl2 = downSection.bodyEl.querySelector("[data-vlist]");
        if (listEl2) _renderView(vTrees[activeVar] || [], listEl2);
      }, 1600);

      // Nach Resize: SVG neu zentrieren (nur im Baum-Modus)
      _onResizeEnd = function() {
        if (_viewMode === "tree") {
          var listElR = downSection.bodyEl.querySelector("[data-vlist]");
          if (listElR) _renderView(vTrees[activeVar] || [], listElR);
        }
      };
    });
  }

  // ── MD04 Lagerbestand lesen (WebGUI-Scraping) ──────────────
  function checkMD04Stock(material, werk, callback) {
    // Bestand via OData MMIM_STOCKINDATERANGE_SRV — kein MD04-Scraping, kein Tab
    var today = new Date();
    var startDate = "datetime'" + new Date(today.getFullYear(), 0, 1).toISOString().slice(0, 10) + "T00:00:00'";
    var endDate   = "datetime'" + today.toISOString().slice(0, 10) + "T00:00:00'";

    var url = BASE_URL + "/sap/opu/odata/sap/MMIM_STOCKINDATERANGE_SRV"
      + "/C_StockOnIntervalBoundaries"
      + "(P_StartDate=" + startDate
      + ",P_EndDate=" + endDate
      + ",P_DisplayCurrency='CHF'"
      + ",P_GroupByField='Material,Plant')"
      + "/Results"
      + "?$format=json"
      + "&$filter=Material eq '" + material + "' and Plant eq '" + werk + "'"
      + "&$select=Material,Plant,MatlWrhsStkQtyOnEndDate,MaterialBaseUnit"
      + "&$top=100";

    fetch(url, { credentials: "include", headers: { "Accept": "application/json" } })
      .then(function(r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function(data) {
        var results = data && data.d && data.d.results;
        if (!results || !results.length) {
          // Kein Eintrag = kein Bestand
          callback({ stock: 0 });
          return;
        }
        // Summe über alle Lagerorte
        var total = 0;
        results.forEach(function(r) {
          total += parseFloat(r.MatlWrhsStkQtyOnEndDate || "0") || 0;
        });
        callback({ stock: total });
      })
      .catch(function(err) {
        callback({ stock: null, error: err.message });
      });
  }
  function _renderDashBar(matnr, werk, results) {
    var panel = document.getElementById("sapODataMiniPanel");
    if (!panel) return;

    // Checks ohne PS
    var checks = [
      { key: "bom",     label: "StL" },
      { key: "routing", label: "AP"  },
      { key: "prodver", label: "FV"  },
      { key: "price",   label: "Preis" },
      { key: "pack",    label: "PV"  }
    ];

    function _chip(key, label) {
      var r = results[key];
      var bg, color, icon;
      if (!r)                { bg = "rgba(30,50,80,0.9)";  color = "#4a6080"; icon = "·"; }
      else if (r==="ok")     { bg = "rgba(16,64,32,0.95)"; color = "#4ade80"; icon = "✓"; }
      else if (r==="partial"){ bg = "rgba(12,48,24,0.95)"; color = "#22863a"; icon = "✓"; }
      else if (r==="fail")   { bg = "rgba(80,16,16,0.95)"; color = "#f87171"; icon = "✗"; }
      else                   { bg = "rgba(80,50,0,0.95)";  color = "#fbbf24"; icon = "⚠"; }
      return "<div style='display:flex;align-items:center;gap:5px;padding:5px 8px;background:" + bg + ";border-radius:5px;flex:1;min-width:52px'>"
        + "<span style='font-size:13px;color:" + color + ";font-weight:700;line-height:1'>" + icon + "</span>"
        + "<span style='font-size:11px;color:" + color + ";font-family:JetBrains Mono,monospace;font-weight:600'>" + label + "</span>"
        + "</div>";
    }

    var werkDiv = panel.querySelector("[data-werk='" + werk + "']");
    if (!werkDiv) {
      werkDiv = document.createElement("div");
      werkDiv.setAttribute("data-werk", werk);
      werkDiv.style.cssText = "display:flex;flex-direction:column;gap:4px;cursor:pointer;border-radius:6px;padding:2px;transition:background 0.15s";
      werkDiv.addEventListener("mouseenter", function() { werkDiv.style.background = "rgba(59,139,245,0.08)"; });
      werkDiv.addEventListener("mouseleave", function() { werkDiv.style.background = ""; });
      werkDiv.addEventListener("click", function(e) {
        e.stopPropagation();
        _toggleDetailCard(werk);
      });

      // Label-Element einmalig erstellen
      var wLabel = document.createElement("div");
      wLabel.setAttribute("data-werk-label", "1");
      wLabel.style.cssText = "font-size:11px;color:#7ec8ff;font-family:JetBrains Mono,monospace;letter-spacing:0.08em;font-weight:600;margin-bottom:3px";
      wLabel.textContent = "WERK " + werk;

      // Chips-Container einmalig erstellen
      var wChips = document.createElement("div");
      wChips.setAttribute("data-werk-chips", "1");
      wChips.style.cssText = "display:flex;gap:4px";

      werkDiv.appendChild(wLabel);
      werkDiv.appendChild(wChips);
      panel.querySelector("[data-dash-body]").appendChild(werkDiv);
    }

    // Nur Chips updaten — Listener auf werkDiv bleiben intakt
    var wChips = werkDiv.querySelector("[data-werk-chips]");
    if (wChips) wChips.innerHTML = checks.map(function(c){ return _chip(c.key, c.label); }).join("");
    // Phase-Out neu anwenden wenn aktiv (Chips wurden neu gerendert)
    if (_phaseOutActive && _phaseOutApplyFn) {
      _phaseOutApplyFn(matnr, werkDiv);
    }
  }

  function _runMiniDashboard(matnr) {
    if (_dashRunning && _dashMatnr === matnr) return;
    _dashMatnr = matnr;
    _dashRunning = true;
    _phaseOutActive = false; // Reset beim Materialwechsel

    // Floating Panel erstellen oder resetten
    var panel = document.getElementById("sapODataMiniPanel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "sapODataMiniPanel";
      panel.style.cssText = [
        "position:fixed",
        "top:20px",
        "right:20px",
        "z-index:2147483640",
        "background:linear-gradient(160deg,#0a1628 0%,#0b1e38 100%)",
        "border:1px solid rgba(59,139,245,0.35)",
        "border-radius:10px",
        "padding:0",
        "font-family:system-ui,sans-serif",
        "box-shadow:0 4px 24px rgba(0,0,0,0.6)",
        "min-width:240px",
        "max-height:92vh",
        "overflow-y:auto",
        "user-select:none"
      ].join(";");

      // ── Header mit Drag + Close ──────────────────────────
      var hdr = document.createElement("div");
      hdr.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:8px 10px 7px;border-bottom:1px solid rgba(59,139,245,0.15);cursor:grab";
      hdr.title = "Ziehen zum Verschieben";

      var hdrLeft = document.createElement("div");
      hdrLeft.style.cssText = "display:flex;flex-direction:column;gap:2px;min-width:0;overflow:hidden";

      var hdrMatnr = document.createElement("span");
      hdrMatnr.id = "sapODataMiniMatnr";
      hdrMatnr.style.cssText = "font-size:13px;font-family:JetBrains Mono,monospace;color:#7ec8ff;letter-spacing:0.04em;font-weight:700;white-space:nowrap";
      hdrMatnr.textContent = "▸ " + matnr;

      var hdrMatname = document.createElement("span");
      hdrMatname.id = "sapODataMiniMatname";
      hdrMatname.style.cssText = "font-size:11px;color:#c8d8e8;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px;display:none";

      var hdrKundennr = document.createElement("span");
      hdrKundennr.id = "sapODataMiniKundennr";
      hdrKundennr.style.cssText = "font-size:10px;color:#4a7090;font-family:JetBrains Mono,monospace;display:none;white-space:nowrap";

      hdrLeft.appendChild(hdrMatnr);
      hdrLeft.appendChild(hdrMatname);
      hdrLeft.appendChild(hdrKundennr);

      // Materialname + Kundenmaterialnummer asynchron laden
      (function(mat) {
        // Materialname
        fetch(BASE_URL + "/sap/opu/odata/sap/BILLOFMATERIALV2_SRV/I_MaterialText?$filter=Material eq '" + mat + "' and Language eq 'DE'&$select=MaterialName&$format=json&$top=1", { credentials: "include" })
          .then(function(r) { return r.json(); })
          .then(function(d) {
            var results = (d && d.d && d.d.results) ? d.d.results : [];
            if (results.length > 0 && results[0].MaterialName) {
              var el = document.getElementById("sapODataMiniMatname");
              if (el) { el.textContent = results[0].MaterialName; el.style.display = "block"; }
            }
          }).catch(function() {});
        // Kundenmaterialnummern (nur Nummern, kein Kundenname)
        fetch(BASE_URL + "/sap/opu/odata/sap/SD_F2499_CUSTOMER_MATERIAL_SRV/C_CustomerMaterial_F2499?$filter=Material eq '" + mat + "' and SalesOrganization eq '1000' and DistributionChannel eq '10'&$select=MaterialByCustomer&$format=json&$top=5", { credentials: "include" })
          .then(function(r) { return r.json(); })
          .then(function(d) {
            var results = (d && d.d && d.d.results) ? d.d.results : [];
            if (results.length > 0) {
              var el = document.getElementById("sapODataMiniKundennr");
              if (el) {
                el.textContent = results.map(function(r) { return r.MaterialByCustomer; }).join(" · ");
                el.style.display = "block";
              }
            }
          }).catch(function() {});
      })(matnr);

      var hdrRight = document.createElement("div");
      hdrRight.style.cssText = "display:flex;align-items:center;gap:8px";

      // Phase-Out Toggle
      var PHASE_OUT_LINKS = {
        bom:     function(m, w) { return BASE_URL + "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#MaterialBOM-maintenance?sap-app-id=pise.mi.plm.bom.mbom.0001"; },
        routing: function(m, w) { return BASE_URL + "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#ProductionRouting-change?sap-ui-tech-hint=GUI"; },
        prodver: function(m, w) { return BASE_URL + "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#ProductionVersion-manage"; },
        price:   function(m, w) { return BASE_URL + "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#PricesInSales-manage"; },
        pack:    function(m, w) { return BASE_URL + "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#PackingInstruction-changeInWebGui?sap-ui-tech-hint=GUI"; },
        findrec: function(m, w) { return BASE_URL + "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#PackingInstDeterminationRecord-changeInWebGui?sap-ui-tech-hint=GUI"; }
      };

      _phaseOutApplyFn = function(matnrVal, werkDiv) {
        // Alle Chip-Divs im werkDiv durchgehen
        var chips = werkDiv.querySelectorAll("[data-werk-chips] > div");
        chips.forEach(function(chip) {
          var icon = chip.querySelector("span:first-child");
          var label = chip.querySelector("span:last-child");
          if (!icon || !label) return;
          var checkKey = null;
          var lbl = label.textContent.trim();
          if (lbl === "StL")   checkKey = "bom";
          if (lbl === "AP")    checkKey = "routing";
          if (lbl === "FV")    checkKey = "prodver";
          if (lbl === "Preis") checkKey = "price";
          if (lbl === "PV")    checkKey = "pack";
          if (lbl === "FS")    checkKey = "findrec";
          if (!checkKey) return;
          var isOk = icon.textContent.trim() === "✓";
          var alwaysLink = (checkKey === "findrec"); // Findungssatz immer verlinken
          if (_phaseOutActive && (isOk || alwaysLink) && PHASE_OUT_LINKS[checkKey]) {
            var w = werkDiv.getAttribute("data-werk") || "1000";
            chip.style.cursor = "pointer";
            chip.style.textDecoration = "underline";
            chip.style.textUnderlineOffset = "3px";
            chip._poHandler = function(e) {
              e.stopPropagation();
              window.open(PHASE_OUT_LINKS[checkKey](matnrVal, w), "_blank");
            };
            chip.addEventListener("click", chip._poHandler);
          } else {
            chip.style.cursor = "";
            chip.style.textDecoration = "";
            if (chip._poHandler) {
              chip.removeEventListener("click", chip._poHandler);
              chip._poHandler = null;
            }
          }
        });
      }

      var phaseOutBtn = document.createElement("button");
      phaseOutBtn.textContent = "Phase Out";
      phaseOutBtn.style.cssText = "font-size:10px;padding:2px 8px;border-radius:4px;border:1px solid rgba(248,113,113,0.35);background:transparent;color:#f87171;cursor:pointer;font-family:JetBrains Mono,monospace;transition:all 0.15s;white-space:nowrap";
      phaseOutBtn.addEventListener("click", function(e) {
        e.stopPropagation();
        _phaseOutActive = !_phaseOutActive;
        phaseOutBtn.style.background  = _phaseOutActive ? "rgba(248,113,113,0.18)" : "transparent";
        phaseOutBtn.style.borderColor = _phaseOutActive ? "rgba(248,113,113,0.7)"  : "rgba(248,113,113,0.35)";
        phaseOutBtn.style.fontWeight  = _phaseOutActive ? "700" : "";
        // Alle werkDivs updaten
        var p = document.getElementById("sapODataMiniPanel");
        if (!p || !_phaseOutApplyFn) return;
        var mn = (document.getElementById("sapODataMiniMatnr") || {}).textContent || "";
        mn = mn.replace("▸ ", "").trim();
        p.querySelectorAll("[data-werk]").forEach(function(wd) {
          var chipsEl = wd.querySelector("[data-werk-chips]");
          if (chipsEl) {
            var fsChip = chipsEl.querySelector("[data-fs-chip]");
            if (_phaseOutActive && !fsChip) {
              // FS-Chip hinzufügen
              var w = wd.getAttribute("data-werk") || "1000";
              var fc = document.createElement("div");
              fc.setAttribute("data-fs-chip", "1");
              fc.style.cssText = "display:flex;align-items:center;gap:5px;padding:5px 8px;background:rgba(30,50,80,0.9);border-radius:5px;flex:1;min-width:52px;cursor:pointer;text-decoration:underline;text-underline-offset:3px";
              fc.innerHTML = "<span style='font-size:13px;color:#7ec8ff;font-weight:700;line-height:1'>→</span><span style='font-size:11px;color:#7ec8ff;font-family:JetBrains Mono,monospace;font-weight:600'>FS</span>";
              fc.title = "Findungssatz öffnen";
              fc.addEventListener("click", function(e) {
                e.stopPropagation();
                window.open(PHASE_OUT_LINKS.findrec(mn, w), "_blank");
              });
              chipsEl.appendChild(fc);

              // Lagerbestand-Chip
              var sc = document.createElement("div");
              sc.setAttribute("data-stock-chip", "1");
              sc.style.cssText = "display:flex;align-items:center;gap:5px;padding:5px 8px;background:rgba(30,50,80,0.9);border-radius:5px;flex:1;min-width:52px";
              sc.innerHTML = "<span style='font-size:11px;color:#4a6080;font-family:JetBrains Mono,monospace;font-weight:600'>· Bestand</span>";
              sc.title = "Lagerbestand wird geladen...";
              chipsEl.appendChild(sc);
              // MD04 asynchron laden
              checkMD04Stock(mn, w, function(res) {
                var stock = res.stock;
                var color = (stock === 0 || stock === null) ? "#4ade80" : "#f87171";
                var icon  = (stock === 0 || stock === null) ? "✓" : "⚠";
                var val   = stock !== null ? stock.toLocaleString("de-CH") : "?";
                sc.innerHTML = "<span style='font-size:13px;color:" + color + ";font-weight:700;line-height:1'>" + icon + "</span>"
                  + "<span style='font-size:11px;color:" + color + ";font-family:JetBrains Mono,monospace;font-weight:600'>Bestand: " + val + "</span>";
                sc.title = stock === 0 ? "Lagerbestand = 0 ✓" : "Lagerbestand = " + val + " — vor Phase-Out bereinigen";
              });
            } else if (!_phaseOutActive && fsChip) {
              fsChip.remove();
              var stockChip = chipsEl.querySelector("[data-stock-chip]");
              if (stockChip) stockChip.remove();
            }
          }
          _phaseOutApplyFn(mn, wd);
        });
      });

      var vollLabel = document.createElement("span");
      vollLabel.style.cssText = "font-size:10px;color:#3a5070;font-family:JetBrains Mono,monospace";
      vollLabel.textContent = "Vollständigkeit";

      var closeBtn = document.createElement("button");
      closeBtn.textContent = "✕";
      closeBtn.style.cssText = "background:none;border:none;color:#4a6080;cursor:pointer;font-size:13px;padding:0 2px;line-height:1";
      closeBtn.addEventListener("mouseenter", function() { closeBtn.style.color = "#f87171"; });
      closeBtn.addEventListener("mouseleave", function() { closeBtn.style.color = "#4a6080"; });
      closeBtn.addEventListener("click", function(e) {
        e.stopPropagation();
        panel.remove();
      });

      hdrRight.appendChild(phaseOutBtn);
      hdrRight.appendChild(vollLabel);
      hdrRight.appendChild(closeBtn);
      hdr.appendChild(hdrLeft);
      hdr.appendChild(hdrRight);

      // ── Dragging ─────────────────────────────────────────
      (function() {
        var dragging = false, startX, startY, origLeft, origTop;
        hdr.addEventListener("mousedown", function(e) {
          if (e.target === closeBtn) return;
          dragging = true;
          var r = panel.getBoundingClientRect();
          // Auf left/top umschalten
          panel.style.right = "auto";
          panel.style.left = r.left + "px";
          panel.style.top  = r.top  + "px";
          startX = e.clientX; startY = e.clientY;
          origLeft = r.left; origTop = r.top;
          hdr.style.cursor = "grabbing";
          e.preventDefault();
        });
        document.addEventListener("mousemove", function(e) {
          if (!dragging) return;
          var newLeft = origLeft + e.clientX - startX;
          var newTop  = origTop  + e.clientY - startY;
          // Panel nie ausserhalb Viewport
          newLeft = Math.max(0, Math.min(newLeft, window.innerWidth  - 60));
          newTop  = Math.max(0, Math.min(newTop,  window.innerHeight - 40));
          panel.style.left = newLeft + "px";
          panel.style.top  = newTop  + "px";
        });
        document.addEventListener("mouseup", function() {
          if (dragging) { dragging = false; hdr.style.cursor = "grab"; }
        });
      })();

      // ── Body ─────────────────────────────────────────────
      var body = document.createElement("div");
      body.setAttribute("data-dash-body", "1");
      body.style.cssText = "display:flex;flex-direction:column;gap:8px;padding:10px 12px";

      panel.appendChild(hdr);
      panel.appendChild(body);

      // Resize — mousemove/mouseup nur waehrend aktivem Resize gebunden.
      // KEINE getBoundingClientRect() im mousemove — alles einmalig beim mousedown lesen.
      panel.style.position = "fixed";
      panel.style.overflowY = "hidden";

      // Resize via Pointer Events — verlustfreies Tracking auch ausserhalb des Elements
      // _onResizeEnd: Callback nach Resize (z.B. SVG neu zentrieren)
      var _onResizeEnd = null;

      function _attachResize(h, dx, dy) {
        var startX, startY, startW, startH, fixedRight;

        function onMove(e) {
          var dX = e.clientX - startX;
          var dY = e.clientY - startY;
          if (dy !== 0) {
            panel.style.maxHeight = "none";
            panel.style.overflowY = "auto";
            panel.style.height = Math.max(120, startH + dY) + "px";
          }
          if (dx === 1) {
            panel.style.width = Math.max(280, startW + dX) + "px";
          } else if (dx === -1) {
            var newW = Math.max(280, startW - dX);
            var newLeft2 = fixedRight - newW;
            // Links-Resize: Panel nie links aus Viewport
            if (newLeft2 < 0) { newW = fixedRight; newLeft2 = 0; }
            panel.style.width = newW + "px";
            panel.style.left  = newLeft2 + "px";
          }
        }

        function onUp() {
          h.releasePointerCapture && h.releasePointerCapture(h._pid);
          h.removeEventListener("pointermove", onMove);
          h.removeEventListener("pointerup",   onUp);
          h.removeEventListener("pointercancel", onUp);
          document.body.style.userSelect = "";
          document.body.style.cursor     = "";
          if (_onResizeEnd) _onResizeEnd();
        }

        h.addEventListener("pointerdown", function(e) {
          var r  = panel.getBoundingClientRect();
          startX = e.clientX;
          startY = e.clientY;
          startW = r.width;
          startH = r.height;
          fixedRight = r.right;
          h._pid = e.pointerId;

          panel.style.right = "auto";
          panel.style.left  = r.left + "px";
          panel.style.top   = r.top  + "px";

          document.body.style.userSelect = "none";
          document.body.style.cursor = (dx !== 0 && dy === 0) ? "ew-resize" : "nwse-resize";

          // Pointer Capture: alle pointermove Events gehen an h,
          // egal wo die Maus ist — kein Verlust ausserhalb des Elements
          h.setPointerCapture(e.pointerId);

          h.addEventListener("pointermove",   onMove);
          h.addEventListener("pointerup",     onUp);
          h.addEventListener("pointercancel", onUp);

          e.preventDefault();
          e.stopPropagation();
        });
      }

      [
        { id:"se", css:"bottom:0;right:0;width:14px;height:14px;cursor:se-resize",  dx:1,  dy:1 },
        { id:"sw", css:"bottom:0;left:0;width:14px;height:14px;cursor:sw-resize",   dx:-1, dy:1 },
        { id:"e",  css:"top:20px;right:0;bottom:14px;width:5px;cursor:e-resize",    dx:1,  dy:0 },
        { id:"w",  css:"top:20px;left:0;bottom:14px;width:5px;cursor:w-resize",     dx:-1, dy:0 }
      ].forEach(function(def) {
        var h = document.createElement("div");
        h.style.cssText = "position:absolute;z-index:12;touch-action:none;" + def.css;
        if (def.id === "se") {
          h.innerHTML = "<svg width='14' height='14' viewBox='0 0 14 14' style='opacity:0.25;display:block'><path d='M8 13L13 13L13 8M4 13L13 4' stroke='#64748b' stroke-width='1.5' fill='none'/></svg>";
        }
        panel.appendChild(h);
        _attachResize(h, def.dx, def.dy);
      });

      document.body.appendChild(panel);

      var hdrMn = document.getElementById("sapODataMiniMatname");
      if (hdrMn) { hdrMn.textContent = ""; hdrMn.style.display = "none"; }
      var hdrKnr = document.getElementById("sapODataMiniKundennr");
      if (hdrKnr) { hdrKnr.textContent = ""; hdrKnr.style.display = "none"; }
      // Materialname + Kundennummer neu laden
      fetch(BASE_URL + "/sap/opu/odata/sap/BILLOFMATERIALV2_SRV/I_MaterialText?$filter=Material eq '" + matnr + "' and Language eq 'DE'&$select=MaterialName&$format=json&$top=1", { credentials: "include" })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          var results = (d && d.d && d.d.results) ? d.d.results : [];
          if (results.length > 0 && results[0].MaterialName && hdrMn) {
            hdrMn.textContent = results[0].MaterialName; hdrMn.style.display = "block";
          }
        }).catch(function() {});
      fetch(BASE_URL + "/sap/opu/odata/sap/SD_F2499_CUSTOMER_MATERIAL_SRV/C_CustomerMaterial_F2499?$filter=Material eq '" + matnr + "' and SalesOrganization eq '1000' and DistributionChannel eq '10'&$select=MaterialByCustomer&$format=json&$top=5", { credentials: "include" })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          var results = (d && d.d && d.d.results) ? d.d.results : [];
          if (results.length > 0 && hdrKnr) {
            hdrKnr.textContent = results.map(function(r) { return r.MaterialByCustomer; }).join(" · ");
            hdrKnr.style.display = "block";
          }
        }).catch(function() {});
      var body = panel.querySelector("[data-dash-body]");
      if (body) body.innerHTML = "";
      var bomContainer = panel.querySelector("[data-bom-container]");
      if (bomContainer) bomContainer.remove();
    }

    // Header immer aktualisieren (neues Panel oder bestehendes)
    var hdrSpan = document.getElementById("sapODataMiniMatnr");
    if (hdrSpan) hdrSpan.textContent = "\u25b8 " + matnr;


    var WERKE = ["1000", "2000"];

    // BOM-Sektionen einmalig rendern (nur für primäres Werk 1000)
    _renderBomSections(matnr, "1000");

    WERKE.forEach(function(werk) {
      var results = {};
      _dashResultsStore[werk] = results;
      _renderDashBar(matnr, werk, results);

      checkBOM(matnr, werk, function(r) {
        results.bom = r.error ? "warn" : r.count > 0 ? "ok" : "fail";
        results._bomData = r;
        _dashResultsStore[werk] = results;
        _renderDashBar(matnr, werk, results);
      });

      checkRouting(matnr, werk, function(r) {
        results.routing = r.error ? "warn" : r.found ? "ok" : "fail";
        results._routingData = r;
        _dashResultsStore[werk] = results;
        _renderDashBar(matnr, werk, results);
      });

      checkProdVer(matnr, werk, function(r) {
        results.prodver = r.error ? "warn" : (r.versions && r.versions.length > 0) ? "ok" : "fail";
        results._prodverData = r;
        _dashResultsStore[werk] = results;
        _renderDashBar(matnr, werk, results);
      });

      checkPrice(matnr, function(r) {
        results.price = r.error ? "warn" : (r.records && r.records.length > 0) ? "ok" : "fail";
        results._priceData = r;
        _dashResultsStore[werk] = results;
        _renderDashBar(matnr, werk, results);
        if (werk === WERKE[WERKE.length - 1]) _dashRunning = false;
      });
    });

    // PV einmal prüfen, Resultat auf alle Werke anwenden
    // Verzögerung: POP2-Sessions kollidieren sonst mit der aktiven MM02-Session
    setTimeout(function() {
      if (_dashLastMatnr !== matnr) return;
      checkPackVorschrift(matnr, function(r) {
        if (_dashLastMatnr !== matnr) return;
        var bothOk = r.P && r.G;
        var anyOk  = r.P || r.G;
        var packStatus = bothOk ? "ok" : anyOk ? "partial" : "fail";
        WERKE.forEach(function(w) {
          var res = _dashResultsStore[w] || {};
          res.pack = packStatus;
          res._packData = r;
          _dashResultsStore[w] = res;
          _renderDashBar(matnr, w, res);
        });
      });
    }, 2000);
  }

  function _closeMiniPanel() {
    var p = document.getElementById("sapODataMiniPanel");
    if (p) p.remove();
    var d = document.getElementById("sapODataDetailCard");
    if (d) d.remove();
  }

  function _isMaterialPage() {
    var h = window.location.href;
    return h.includes("Material-change") || h.includes("Material-display");
  }

  var _dashInterval = null;
  var _dashLastMatnr = null;

  function _startDashPolling() {
    if (_dashInterval) return; // läuft bereits
    _dashLastMatnr = null;
    _dashInterval = setInterval(function() {
      if (!_isMaterialPage()) {
        _closeMiniPanel();
        clearInterval(_dashInterval);
        _dashInterval = null;
        _dashLastMatnr = null;
        return;
      }
      var matnr = _readMatnrFromDOM();
      if (matnr && matnr !== _dashLastMatnr) {
        _dashLastMatnr = matnr;
        setTimeout(function() { _runMiniDashboard(matnr); }, 1500);
      }
    }, 3000);
    // Erster Tick sofort
    var matnr = _readMatnrFromDOM();
    if (matnr) { _dashLastMatnr = matnr; setTimeout(function() { _runMiniDashboard(matnr); }, 1500); }
  }

  function _initMiniDashboard() {
    // hashchange — reagiert auf jede SAP-Navigation
    window.addEventListener("hashchange", function() {
      if (_isMaterialPage()) {
        _startDashPolling();
      } else {
        _closeMiniPanel();
        if (_dashInterval) { clearInterval(_dashInterval); _dashInterval = null; }
      }
    });

    // Initialer Start falls bereits auf Material-Seite
    if (_isMaterialPage()) _startDashPolling();
  }

  // Start
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _initMiniDashboard);
  } else {
    setTimeout(_initMiniDashboard, 500);
  }

  // ── Globale Exposition ───────────────────────────────────
  window.SAPVollstaendigkeit = {
    openPanel: openPanel,
    runMiniDashboard: _runMiniDashboard,
    scrollToCard: _scrollToCard
  };

})();
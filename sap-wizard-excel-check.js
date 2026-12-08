// ============================================================ (v5.0)
// SAP Wizard – sap-wizard-excel-check.js
// Abgleich SAP-Felder vs. Sollwerte
// Eingabe: Direkt im Panel ODER via Excel-Import
// ============================================================

window.SAPExcelCheck = (function () {
  if (window.__sapExcelCheckLoaded) return window.SAPExcelCheck || {};
  window.__sapExcelCheckLoaded = true;

  var HIST_KEY = "sapWizardValidationHistory";

  // ── State ──────────────────────────────────────────────────
  var _panel          = null;
  var _rows           = [];      // { matnr, felder } – aus Direkt-Eingabe oder Excel
  var _results        = [];      // { matnr, felder, ist, match, timedOut }
  var _fieldNames     = [];      // aktive Feldnamen für den laufenden Scan
  var _running        = false;
  var _stopFlag       = false;
  var _currentIdx     = 0;
  var _pollTimer      = null;
  var _activeInputTab = "direct"; // "direct" | "excel"

  // ── CSS ────────────────────────────────────────────────────
  function _ensureStyles() {
    if (document.getElementById("sapExcelCheckStyles")) return;
    var s = document.createElement("style");
    s.id = "sapExcelCheckStyles";
    s.textContent = `
      #sapExcelCheckPanel {
        position: fixed;
        top: 54px; left: 50%;
        transform: translateX(-50%);
        width: 680px; max-width: 96vw;
        max-height: 88vh;
        background: #0d1117;
        border: 1px solid #1e3a5f;
        border-radius: 14px;
        box-shadow: 0 12px 60px rgba(0,0,0,0.75);
        z-index: 2147483647;
        font-family: system-ui, sans-serif;
        font-size: 13px;
        color: #e0e0e0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      #sapExcelCheckPanel .ec-hdr {
        display: flex; align-items: center; gap: 8px;
        padding: 12px 16px;
        background: linear-gradient(135deg,#0f1b2d,#0d1117);
        border-bottom: 1px solid #1e3a5f;
        flex-shrink: 0; cursor: grab;
      }
      #sapExcelCheckPanel .ec-title {
        font-size: 13px; font-weight: 700; color: #4fc3f7; flex: 1;
      }
      #sapExcelCheckPanel .ec-close {
        background: none; border: none; color: #555;
        cursor: pointer; font-size: 18px; line-height: 1; padding: 0;
      }
      #sapExcelCheckPanel .ec-close:hover { color: #e0e0e0; }
      #sapExcelCheckPanel .ec-upload-zone {
        margin: 16px;
        padding: 28px 16px;
        border: 2px dashed #1e3a5f;
        border-radius: 10px;
        text-align: center;
        cursor: pointer;
        transition: border-color 0.2s, background 0.2s;
        flex-shrink: 0;
      }
      #sapExcelCheckPanel .ec-upload-zone:hover,
      #sapExcelCheckPanel .ec-upload-zone.drag-over {
        border-color: #4fc3f7;
        background: rgba(79,195,247,0.04);
      }
      #sapExcelCheckPanel .ec-upload-icon { font-size: 28px; margin-bottom: 8px; }
      #sapExcelCheckPanel .ec-upload-text { font-size: 12px; color: #6b7280; }
      #sapExcelCheckPanel .ec-upload-hint { font-size: 11px; color: #374151; margin-top: 4px; }
      #sapExcelCheckPanel .ec-file-input { display: none; }
      #sapExcelCheckPanel .ec-preview {
        margin: 0 16px 12px 16px;
        padding: 10px 12px;
        background: #050b12;
        border: 1px solid #1e3a5f;
        border-radius: 8px;
        font-size: 12px;
        color: #9ca3af;
        display: none;
        flex-shrink: 0;
      }
      #sapExcelCheckPanel .ec-preview strong { color: #4fc3f7; }
      #sapExcelCheckPanel .ec-actions {
        display: flex; gap: 8px;
        margin: 0 16px 12px 16px;
        flex-shrink: 0;
      }
      #sapExcelCheckPanel .ec-btn {
        flex: 1; padding: 9px 0;
        border-radius: 8px; border: 1px solid #1e3a5f;
        cursor: pointer; font-size: 12px; font-weight: 700;
        transition: all 0.2s;
      }
      #sapExcelCheckPanel .ec-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      #sapExcelCheckPanel .ec-btn-start {
        background: #0f3460; border-color: #4fc3f7; color: #4fc3f7;
      }
      #sapExcelCheckPanel .ec-btn-start:hover:not(:disabled) { background: #1a4a80; }
      #sapExcelCheckPanel .ec-btn-stop {
        background: #3b0a0a; border-color: #f87171; color: #f87171;
      }
      #sapExcelCheckPanel .ec-btn-stop:hover:not(:disabled) { background: #5c1212; }
      #sapExcelCheckPanel .ec-progress {
        margin: 0 16px 10px 16px;
        display: none;
        flex-shrink: 0;
      }
      #sapExcelCheckPanel .ec-progress-text {
        font-size: 11px; color: #6b7280; margin-bottom: 4px;
        display: flex; justify-content: space-between;
      }
      #sapExcelCheckPanel .ec-bar-wrap {
        height: 4px; background: #1e3a5f; border-radius: 2px; overflow: hidden;
      }
      #sapExcelCheckPanel .ec-bar {
        height: 100%; background: #4fc3f7;
        border-radius: 2px; transition: width 0.5s;
        width: 0%;
      }
      #sapExcelCheckPanel .ec-body {
        flex: 1; overflow-y: auto;
        scrollbar-width: thin; scrollbar-color: #1e3a5f transparent;
      }
      #sapExcelCheckPanel .ec-empty {
        text-align: center; padding: 40px 20px;
        color: #4b5563; font-size: 12px; line-height: 1.8;
      }
      #sapExcelCheckPanel .ec-empty-icon { font-size: 32px; margin-bottom: 10px; }
      #sapExcelCheckPanel table.ec-table {
        width: 100%; border-collapse: collapse; font-size: 12px;
      }
      #sapExcelCheckPanel table.ec-table thead th {
        padding: 8px 12px; text-align: left;
        background: #050b12; color: #374151;
        font-size: 10px; font-weight: 700;
        text-transform: uppercase; letter-spacing: 0.06em;
        border-bottom: 1px solid #111827;
        position: sticky; top: 0;
      }
      #sapExcelCheckPanel table.ec-table tbody tr {
        border-bottom: 1px solid #0d1117;
        transition: background 0.15s;
      }
      #sapExcelCheckPanel table.ec-table tbody tr:hover { background: #0a111c; }
      #sapExcelCheckPanel table.ec-table td {
        padding: 7px 12px; vertical-align: middle;
      }
      #sapExcelCheckPanel .ec-matnr {
        font-family: monospace; font-weight: 700; color: #93c5fd;
      }
      #sapExcelCheckPanel .ec-val-ok {
        color: #4ade80; font-weight: 700;
      }
      #sapExcelCheckPanel .ec-val-err {
        color: #f87171; font-weight: 700;
      }
      #sapExcelCheckPanel .ec-val-wait {
        color: #6b7280; font-style: italic;
      }
      #sapExcelCheckPanel .ec-badge {
        display: inline-block; padding: 2px 7px;
        border-radius: 99px; font-size: 10px; font-weight: 700;
      }
      #sapExcelCheckPanel .ec-badge-ok {
        background: rgba(74,222,128,0.12); color: #4ade80;
      }
      #sapExcelCheckPanel .ec-badge-err {
        background: rgba(248,113,113,0.12); color: #f87171;
      }
      #sapExcelCheckPanel .ec-badge-wait {
        background: rgba(107,114,128,0.15); color: #6b7280;
      }
      #sapExcelCheckPanel .ec-badge-timeout {
        background: rgba(251,191,36,0.12); color: #fbbf24;
      }
      #sapExcelCheckPanel .ec-summary {
        display: flex; gap: 16px; padding: 10px 16px;
        background: #050b12; border-top: 1px solid #111827;
        font-size: 11px; color: #6b7280; flex-shrink: 0;
      }
      #sapExcelCheckPanel .ec-sum-ok { color: #4ade80; font-weight: 700; }
      #sapExcelCheckPanel .ec-sum-err { color: #f87171; font-weight: 700; }
      #sapExcelCheckPanel .ec-sum-wait { color: #6b7280; }
      #sapExcelCheckPanel .ec-input-tabs {
        display: flex; gap: 0;
        margin: 0 16px 0 16px;
        border-bottom: 1px solid #1e3a5f;
        flex-shrink: 0;
      }
      #sapExcelCheckPanel .ec-tab {
        padding: 8px 16px; font-size: 12px; font-weight: 600;
        background: none; border: none; cursor: pointer;
        color: #4b5563; border-bottom: 2px solid transparent;
        margin-bottom: -1px; transition: color 0.15s, border-color 0.15s;
      }
      #sapExcelCheckPanel .ec-tab:hover { color: #9ca3af; }
      #sapExcelCheckPanel .ec-tab.active { color: #4fc3f7; border-bottom-color: #4fc3f7; }
      #sapExcelCheckPanel .ec-tab-panel { display: none; flex-shrink: 0; }
      #sapExcelCheckPanel .ec-tab-panel.active { display: block; }
      #sapExcelCheckPanel .ec-direct-wrap {
        padding: 10px 16px 12px 16px;
      }
      #sapExcelCheckPanel .ec-direct-hint {
        font-size: 11px; color: #4b5563; margin-bottom: 8px;
      }
      #sapExcelCheckPanel .ec-direct-grid {
        overflow-x: auto; overflow-y: auto;
        max-height: 180px;
        border: 1px solid #1e3a5f; border-radius: 8px;
        background: #050b12;
        scrollbar-width: thin; scrollbar-color: #1e3a5f transparent;
      }
      #sapExcelCheckPanel table.ec-direct-table {
        border-collapse: collapse; font-size: 12px;
        min-width: 100%;
      }
      #sapExcelCheckPanel table.ec-direct-table th {
        padding: 5px 10px; text-align: left;
        background: #0a111c; color: #374151;
        font-size: 10px; font-weight: 700; text-transform: uppercase;
        letter-spacing: 0.05em; white-space: nowrap;
        position: sticky; top: 0; z-index: 1;
        border-bottom: 1px solid #1e3a5f;
      }
      #sapExcelCheckPanel table.ec-direct-table td {
        border-bottom: 1px solid #0d1117; padding: 2px 4px;
      }
      #sapExcelCheckPanel .ec-direct-input {
        width: 100%; box-sizing: border-box;
        background: transparent; border: none; outline: none;
        color: #e0e0e0; font-size: 12px; padding: 5px 6px;
        font-family: monospace;
      }
      #sapExcelCheckPanel .ec-direct-input:focus {
        background: rgba(79,195,247,0.06);
        border-radius: 4px;
      }
      #sapExcelCheckPanel .ec-direct-input.matnr-inp {
        color: #93c5fd; font-weight: 700;
      }
      #sapExcelCheckPanel .ec-direct-actions {
        display: flex; gap: 6px; margin-top: 8px; align-items: center;
      }
      #sapExcelCheckPanel .ec-direct-add {
        padding: 5px 10px; background: #0a1520;
        border: 1px solid #1e3a5f; border-radius: 6px;
        color: #6b7280; font-size: 11px; cursor: pointer;
      }
      #sapExcelCheckPanel .ec-direct-add:hover { color: #e0e0e0; border-color: #4fc3f7; }
      #sapExcelCheckPanel .ec-direct-clear {
        padding: 5px 10px; background: none;
        border: 1px solid #1e3a5f; border-radius: 6px;
        color: #4b5563; font-size: 11px; cursor: pointer;
      }
      #sapExcelCheckPanel .ec-direct-clear:hover { color: #f87171; border-color: #f87171; }
      #sapExcelCheckPanel .ec-direct-count {
        font-size: 11px; color: #4b5563; margin-left: auto;
      }
    `;
    document.head.appendChild(s);
  }

  // ── Panel öffnen/schließen ─────────────────────────────────

  // ── Gewählte Felder + Direkt-Eingabe-Daten (Modul-Ebene) ──
  var _selectedFields   = ["Ges. Wiederbeschaffungszeit"];
  var _directTableData  = [{ matnr: "" }];
  var _directGrid       = null; // DOM-Referenz, wird in openPanel gesetzt

  function openPanel() {
    _ensureStyles();
    if (_panel) { _panel.remove(); _panel = null; _stopScan(); return; }

    // Direkt-Tabelle zurücksetzen beim frischen Öffnen
    _directTableData = [{ matnr: "" }];

    _panel = document.createElement("div");
    _panel.id = "sapExcelCheckPanel";

    // ── Header ──────────────────────────────────────────────
    var hdr = document.createElement("div");
    hdr.className = "ec-hdr";
    hdr.innerHTML = "<div class='ec-title'>📊 Excel-Abgleich SAP Felder</div>";
    var closeBtn = document.createElement("button");
    closeBtn.className = "ec-close"; closeBtn.textContent = "✕";
    closeBtn.onclick = function() { _panel.remove(); _panel = null; _directGrid = null; _stopScan(); };
    hdr.appendChild(closeBtn);

    // ── Feldsuche & Auswahl ──────────────────────────────────
    var fieldSection = document.createElement("div");
    fieldSection.style.cssText = "padding:10px 16px;border-bottom:1px solid #111827;flex-shrink:0";

    var searchWrap = document.createElement("div");
    searchWrap.style.cssText = "display:flex;gap:6px;align-items:center;margin-bottom:8px";

    var searchInp = document.createElement("input");
    searchInp.type = "text";
    searchInp.placeholder = "🔍 Feld suchen… z.B. Gewicht";
    searchInp.style.cssText = "flex:1;padding:7px 10px;background:#0a0f1a;border:1px solid #1e3a5f;border-radius:7px;color:#e0e0e0;font-size:12px;outline:none";

    var dlBtn = document.createElement("button");
    dlBtn.textContent = "⬇ Vorlage";
    dlBtn.title = "Excel-Vorlage mit gewählten Feldern herunterladen";
    dlBtn.style.cssText = "padding:7px 10px;background:#0a2010;border:1px solid #4ade80;border-radius:7px;color:#4ade80;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap";
    dlBtn.onclick = function() { _downloadTemplate(); };

    searchWrap.appendChild(searchInp);
    searchWrap.appendChild(dlBtn);

    // Suchergebnisse
    var searchResults = document.createElement("div");
    searchResults.style.cssText = "max-height:110px;overflow-y:auto;background:#050b12;border:1px solid #1e3a5f;border-radius:7px;display:none;scrollbar-width:thin;scrollbar-color:#1e3a5f transparent";

    // Gewählte Felder (Tags)
    var tagsWrap = document.createElement("div");
    tagsWrap.id = "sapEcTags";
    tagsWrap.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;min-height:28px;margin-top:4px";

    function renderTags() {
      tagsWrap.innerHTML = "";
      if (!_selectedFields.length) {
        tagsWrap.innerHTML = "<span style='color:#4b5563;font-size:11px;align-self:center'>Noch keine Felder gewählt</span>";
        // Spalten-Update für Direkt-Tabelle (falls schon gerendert)
        if (typeof _renderDirectTable === "function") { _renderDirectTable(); _syncDirectRows(); }
        return;
      }
      _selectedFields.forEach(function(fn) {
        var tag = document.createElement("span");
        tag.style.cssText = "display:inline-flex;align-items:center;gap:4px;padding:3px 8px;background:#0f3460;border:1px solid #4fc3f7;border-radius:99px;font-size:11px;color:#4fc3f7;cursor:default";
        tag.innerHTML = _esc(fn) + "<span style='cursor:pointer;color:#6b7280;font-size:13px;line-height:1' title='Entfernen'>✕</span>";
        tag.querySelector("span").onclick = function() {
          _selectedFields = _selectedFields.filter(function(f) { return f !== fn; });
          renderTags();
          _updateStartBtnState();
        };
        tagsWrap.appendChild(tag);
      });
      // Direkt-Tabelle Spalten aktualisieren (falls schon gerendert)
      if (typeof _renderDirectTable === "function") { _renderDirectTable(); _syncDirectRows(); }
    }

    // Suche live
    var allFieldNames = [];
    if (typeof DEPT_FIELDS !== "undefined") {
      var seen = {};
      Object.keys(DEPT_FIELDS).forEach(function(tab) {
        (DEPT_FIELDS[tab].fields || []).forEach(function(f) {
          if (f.name && !seen[f.name]) { seen[f.name] = true; allFieldNames.push(f.name); }
        });
      });
    }

    searchInp.addEventListener("input", function() {
      var q = searchInp.value.trim().toLowerCase();
      if (!q) { searchResults.style.display = "none"; searchResults.innerHTML = ""; return; }
      var matches = allFieldNames.filter(function(n) { return n.toLowerCase().indexOf(q) !== -1; }).slice(0, 20);
      if (!matches.length) { searchResults.style.display = "none"; return; }
      searchResults.style.display = "block";
      searchResults.innerHTML = "";
      matches.forEach(function(name) {
        var item = document.createElement("div");
        var already = _selectedFields.indexOf(name) !== -1;
        item.style.cssText = "padding:6px 10px;font-size:12px;cursor:" + (already ? "default" : "pointer") + ";color:" + (already ? "#4b5563" : "#e0e0e0") + ";display:flex;justify-content:space-between;align-items:center";
        item.innerHTML = "<span>" + _esc(name) + "</span>" + (already ? "<span style='color:#4b5563;font-size:10px'>bereits gewählt</span>" : "<span style='color:#4fc3f7;font-size:10px'>+ hinzufügen</span>");
        if (!already) {
          item.onmouseenter = function() { item.style.background = "#0a1520"; };
          item.onmouseleave = function() { item.style.background = ""; };
          item.onclick = function() {
            _selectedFields.push(name);
            renderTags();
            _updateStartBtnState();
            searchInp.value = "";
            searchResults.style.display = "none";
            searchResults.innerHTML = "";
          };
        }
        searchResults.appendChild(item);
      });
    });

    searchInp.addEventListener("keydown", function(e) {
      if (e.key === "Escape") { searchResults.style.display = "none"; searchInp.value = ""; }
    });
    document.addEventListener("click", function onDocClick(e) {
      if (!searchResults.contains(e.target) && e.target !== searchInp) {
        searchResults.style.display = "none";
      }
    });

    fieldSection.appendChild(searchWrap);
    fieldSection.appendChild(searchResults);
    fieldSection.appendChild(tagsWrap);
    renderTags();

    // ── Input-Tab-Leiste ─────────────────────────────────────
    var tabBar = document.createElement("div");
    tabBar.className = "ec-input-tabs";

    var tabDirect = document.createElement("button");
    tabDirect.className = "ec-tab" + (_activeInputTab === "direct" ? " active" : "");
    tabDirect.textContent = "✏️ Direkt eingeben";

    var tabExcel = document.createElement("button");
    tabExcel.className = "ec-tab" + (_activeInputTab === "excel" ? " active" : "");
    tabExcel.textContent = "📂 Excel importieren";

    tabBar.appendChild(tabDirect);
    tabBar.appendChild(tabExcel);

    // ── Tab: Direkt eingeben ─────────────────────────────────
    var panelDirect = document.createElement("div");
    panelDirect.className = "ec-tab-panel" + (_activeInputTab === "direct" ? " active" : "");
    panelDirect.id = "sapEcPanelDirect";

    var directWrap = document.createElement("div");
    directWrap.className = "ec-direct-wrap";

    var directHint = document.createElement("div");
    directHint.className = "ec-direct-hint";
    directHint.textContent = "Materialnummern und Sollwerte direkt eingeben. Tab/Enter zum Navigieren.";
    directWrap.appendChild(directHint);

    _directGrid = document.createElement("div");
    _directGrid.className = "ec-direct-grid";
    directWrap.appendChild(_directGrid);

    var directActions = document.createElement("div");
    directActions.className = "ec-direct-actions";

    var addRowBtn = document.createElement("button");
    addRowBtn.className = "ec-direct-add";
    addRowBtn.textContent = "+ Zeile hinzufügen";

    var clearAllBtn = document.createElement("button");
    clearAllBtn.className = "ec-direct-clear";
    clearAllBtn.textContent = "✕ Leeren";

    var directCount = document.createElement("span");
    directCount.className = "ec-direct-count";
    directCount.id = "sapEcDirectCount";

    directActions.appendChild(addRowBtn);
    directActions.appendChild(clearAllBtn);
    directActions.appendChild(directCount);
    directWrap.appendChild(directActions);
    panelDirect.appendChild(directWrap);

    // Direkt-Tabelle aufbauen und pflegen (_directTableData auf Modul-Ebene)

    function _renderDirectTable() {
      if (!_directGrid) return; // Panel noch nicht fertig aufgebaut
      var fields = _selectedFields;
      var html = "<table class='ec-direct-table'><thead><tr><th>Material</th>";
      fields.forEach(function(fn) {
        html += "<th>" + _esc(fn) + "</th>";
      });
      html += "<th></th></tr></thead><tbody>";

      _directTableData.forEach(function(row, ri) {
        html += "<tr data-ri='" + ri + "'>";
        html += "<td><input class='ec-direct-input matnr-inp' data-ri='" + ri + "' data-col='matnr' value='" + _esc(row.matnr || "") + "' placeholder='Materialnr.' spellcheck='false'/></td>";
        fields.forEach(function(fn) {
          var v = row[fn] || "";
          html += "<td><input class='ec-direct-input' data-ri='" + ri + "' data-col='" + _esc(fn) + "' value='" + _esc(v) + "' placeholder='Soll (opt.)' spellcheck='false'/></td>";
        });
        html += "<td><button class='ec-direct-clear' data-del='" + ri + "' style='padding:3px 7px;font-size:10px;border-radius:4px' title='Zeile löschen'>✕</button></td>";
        html += "</tr>";
      });

      html += "</tbody></table>";
      _directGrid.innerHTML = html;

      // Events auf Inputs
      _directGrid.querySelectorAll(".ec-direct-input").forEach(function(inp) {
        inp.addEventListener("input", function() {
          var ri = parseInt(inp.dataset.ri);
          var col = inp.dataset.col;
          _directTableData[ri][col] = inp.value;
          _syncDirectRows();
        });
        inp.addEventListener("paste", function(e) {
          // Spalte aus Excel einfügen: mehrzeiliger Text → auf Zeilen verteilen
          var pasted = (e.clipboardData || window.clipboardData).getData("text");
          if (!pasted) return;
          var lines = pasted.split(/\r?\n/).map(function(l) { return l.trim(); }).filter(function(l) { return l !== ""; });
          if (lines.length <= 1) return; // Einzelwert → normales Einfügen
          e.preventDefault();
          var ri = parseInt(inp.dataset.ri);
          var col = inp.dataset.col;
          // Fehlende Zeilen hinzufügen
          while (_directTableData.length < ri + lines.length) {
            _directTableData.push({ matnr: "" });
          }
          lines.forEach(function(val, i) {
            _directTableData[ri + i][col] = val;
          });
          _renderDirectTable();
          _syncDirectRows();
          // Fokus auf letzte eingefügte Zelle
          setTimeout(function() {
            var lastInp = _directGrid.querySelector("[data-ri='" + (ri + lines.length - 1) + "'][data-col='" + col + "']");
            if (lastInp) lastInp.focus();
          }, 10);
        });
        inp.addEventListener("keydown", function(e) {
          if (e.key === "Enter") {
            e.preventDefault();
            // Wenn letzte Zeile und matnr-Spalte: neue Zeile
            var ri = parseInt(inp.dataset.ri);
            if (inp.dataset.col === "matnr" && ri === _directTableData.length - 1 && inp.value.trim()) {
              _directTableData.push({ matnr: "" });
              _renderDirectTable();
              // Fokus auf neue Zeile
              setTimeout(function() {
                var newInp = _directGrid.querySelector("[data-ri='" + (_directTableData.length - 1) + "'][data-col='matnr']");
                if (newInp) newInp.focus();
              }, 10);
            }
          }
        });
      });

      // Delete-Buttons
      _directGrid.querySelectorAll("[data-del]").forEach(function(btn) {
        btn.addEventListener("click", function(e) {
          e.stopPropagation();
          var ri = parseInt(btn.dataset.del);
          if (_directTableData.length > 1) {
            _directTableData.splice(ri, 1);
          } else {
            _directTableData = [{ matnr: "" }];
          }
          _renderDirectTable();
          _syncDirectRows();
        });
      });
    }

    function _syncDirectRows() {
      // _rows aus Direkt-Tabelle befüllen (nur Zeilen mit Materialnummer)
      if (_activeInputTab !== "direct") return;
      _rows = _directTableData
        .filter(function(r) { return r.matnr && r.matnr.trim(); })
        .map(function(r) {
          var felder = {};
          _selectedFields.forEach(function(fn) {
            if (r[fn] && String(r[fn]).trim()) felder[fn] = String(r[fn]).trim();
          });
          return { matnr: r.matnr.trim(), felder: felder };
        });
      _fieldNames = _selectedFields.slice();
      var cnt = document.getElementById("sapEcDirectCount");
      if (cnt) cnt.textContent = _rows.length ? _rows.length + " Material" + (_rows.length > 1 ? "ien" : "") : "";
      _updateStartBtnState();
    }

    addRowBtn.addEventListener("click", function() {
      _directTableData.push({ matnr: "" });
      _renderDirectTable();
      setTimeout(function() {
        var newInp = _directGrid.querySelector("[data-ri='" + (_directTableData.length - 1) + "'][data-col='matnr']");
        if (newInp) { newInp.focus(); _directGrid.scrollTop = _directGrid.scrollHeight; }
      }, 10);
    });

    clearAllBtn.addEventListener("click", function() {
      _directTableData = [{ matnr: "" }];
      _rows = [];
      _renderDirectTable();
      _syncDirectRows();
    });

    // Initial rendern
    _renderDirectTable();

    // Tabelle neu aufbauen wenn Felder sich ändern (Tag entfernt/hinzugefügt)
    // → wird über renderTags-Hook aufgerufen (siehe unten)

    // ── Tab: Excel importieren ───────────────────────────────
    var panelExcel = document.createElement("div");
    panelExcel.className = "ec-tab-panel" + (_activeInputTab === "excel" ? " active" : "");
    panelExcel.id = "sapEcPanelExcel";

    var uploadZone = document.createElement("div");
    uploadZone.className = "ec-upload-zone";
    uploadZone.id = "sapEcUploadZone";
    uploadZone.innerHTML =
      "<div class='ec-upload-icon'>📂</div>" +
      "<div style='font-size:13px;color:#9ca3af;margin-bottom:4px'>Excel-Datei hochladen</div>" +
      "<div class='ec-upload-hint'>Spalte A = Material (Materialnummer) · Weitere Spalten = SAP-Feldnamen</div>";
    var fileInput = document.createElement("input");
    fileInput.type = "file"; fileInput.className = "ec-file-input"; fileInput.accept = ".xlsx,.xls,.csv";
    uploadZone.appendChild(fileInput);
    uploadZone.addEventListener("click", function() { fileInput.click(); });
    uploadZone.addEventListener("dragover", function(e) { e.preventDefault(); uploadZone.classList.add("drag-over"); });
    uploadZone.addEventListener("dragleave", function() { uploadZone.classList.remove("drag-over"); });
    uploadZone.addEventListener("drop", function(e) {
      e.preventDefault(); uploadZone.classList.remove("drag-over");
      if (e.dataTransfer.files[0]) _loadFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener("change", function() { if (fileInput.files[0]) _loadFile(fileInput.files[0]); });
    panelExcel.appendChild(uploadZone);

    // ── Preview (Excel) ───────────────────────────────────────
    var preview = document.createElement("div");
    preview.className = "ec-preview"; preview.id = "sapEcPreview";
    panelExcel.appendChild(preview);

    // ── Tab-Switching ────────────────────────────────────────
    function _switchTab(to) {
      _activeInputTab = to;
      tabDirect.classList.toggle("active", to === "direct");
      tabExcel.classList.toggle("active",  to === "excel");
      panelDirect.classList.toggle("active", to === "direct");
      panelExcel.classList.toggle("active",  to === "excel");
      // Beim Wechsel zu Direkt: _rows aus Tabelle neu syncen
      if (to === "direct") _syncDirectRows();
      // Beim Wechsel zu Excel: _rows wurden bereits via _onRowsLoaded gesetzt
    }

    tabDirect.addEventListener("click", function() { _switchTab("direct"); });
    tabExcel.addEventListener("click",  function() { _switchTab("excel"); });

    // ── Hook: renderTags ruft nach jedem Tag-Update auch Direkt-Tabelle neu auf ──
    // renderTags ist function-declaration → kann nicht überschrieben werden.
    // Stattdessen: _onFieldsChanged als interne Callback-Funktion.

    // ── Actions ──────────────────────────────────────────────
    var actions = document.createElement("div");
    actions.className = "ec-actions";

    var startBtn = document.createElement("button");
    startBtn.className = "ec-btn ec-btn-start"; startBtn.id = "sapEcStartBtn";
    startBtn.textContent = "▶ Abgleich starten"; startBtn.disabled = true;
    startBtn.onclick = function() { _startScan(); };

    var stopBtn = document.createElement("button");
    stopBtn.className = "ec-btn ec-btn-stop"; stopBtn.id = "sapEcStopBtn";
    stopBtn.textContent = "⏹ Stopp"; stopBtn.disabled = true;
    stopBtn.onclick = function() { _stopScan(); };

    actions.appendChild(startBtn);
    actions.appendChild(stopBtn);

    function _updateStartBtnState() {
      var sb = document.getElementById("sapEcStartBtn");
      if (sb) sb.disabled = !(_rows.length > 0 && _selectedFields.length > 0);
    }

    // ── Progress ─────────────────────────────────────────────
    var progress = document.createElement("div");
    progress.className = "ec-progress"; progress.id = "sapEcProgress";
    progress.innerHTML =
      "<div class='ec-progress-text'><span id='sapEcProgressText'>Bereit</span><span id='sapEcProgressCount'></span></div>" +
      "<div class='ec-bar-wrap'><div class='ec-bar' id='sapEcBar'></div></div>";

    // ── Body ─────────────────────────────────────────────────
    var body = document.createElement("div");
    body.className = "ec-body"; body.id = "sapEcBody";
    body.innerHTML = "<div class='ec-empty'><div class='ec-empty-icon'>📊</div><div>Felder wählen → Materialien eingeben → Abgleich starten.</div></div>";

    // ── Summary ──────────────────────────────────────────────
    var summary = document.createElement("div");
    summary.className = "ec-summary"; summary.id = "sapEcSummary";
    summary.innerHTML = "<span>Noch kein Scan gestartet</span>";

    _panel.appendChild(hdr);
    _panel.appendChild(fieldSection);
    _panel.appendChild(tabBar);
    _panel.appendChild(panelDirect);
    _panel.appendChild(panelExcel);
    _panel.appendChild(actions);
    _panel.appendChild(progress);
    _panel.appendChild(body);
    _panel.appendChild(summary);

    document.body.appendChild(_panel);
    if (typeof makeDraggable === "function") makeDraggable(_panel, hdr);
    else if (window.makeDraggable) window.makeDraggable(_panel, hdr);
  }

  // ── Excel-Vorlage generieren & herunterladen ───────────────
  // Erzeugt eine CSV mit den gewählten Feldern als Header
  // ── Excel-Vorlage generieren & herunterladen ───────────────
  function _downloadTemplate() {
    if (!_selectedFields.length) { alert("Bitte zuerst mindestens ein Feld wählen."); return; }

    // XLSX von Hand bauen (kein SheetJS nötig)
    var cols = ["Material"].concat(_selectedFields);
    var colWidths = [18].concat(_selectedFields.map(function(f) { return Math.max(f.length + 4, 20); }));

    // Shared Strings
    var sharedStrings = [];
    var ssIndex = {};
    function ss(val) {
      var s = String(val);
      if (ssIndex[s] === undefined) { ssIndex[s] = sharedStrings.length; sharedStrings.push(s); }
      return ssIndex[s];
    }

    // Header-Strings registrieren
    cols.forEach(function(c) { ss(c); });
    ss("Beispiel"); ss("Sollwert eintragen");

    // Sheet XML aufbauen
    var colLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    function colLetter(i) { return i < 26 ? colLetters[i] : colLetters[Math.floor(i/26)-1] + colLetters[i%26]; }

    var sheetRows = "";

    // Zeile 1: Hinweis
    sheetRows += '<row r="1" ht="16" customHeight="1">';
    sheetRows += '<c r="A1" t="s" s="3"><v>' + ss("SAP Wizard – Abgleich  |  Spalte A = Materialnummer  |  Weitere Spalten = SAP Sollwerte") + '</v></c>';
    sheetRows += '</row>';

    // Zeile 2: Header
    sheetRows += '<row r="2" ht="28" customHeight="1">';
    cols.forEach(function(col, i) {
      var style = i === 0 ? "4" : i === 1 ? "5" : "6";
      sheetRows += '<c r="' + colLetter(i) + '2" t="s" s="' + style + '"><v>' + ss(col) + '</v></c>';
    });
    sheetRows += '</row>';

    // Zeile 3: leer
    sheetRows += '<row r="3" ht="18" customHeight="1">';
    cols.forEach(function(_, i) {
      sheetRows += '<c r="' + colLetter(i) + '3" s="7"></c>';
    });
    sheetRows += '</row>';

    // Zeilen 4-53: leere Eingabezeilen
    for (var r = 4; r <= 53; r++) {
      sheetRows += '<row r="' + r + '" ht="18" customHeight="1">';
      cols.forEach(function(_, i) {
        sheetRows += '<c r="' + colLetter(i) + r + '" s="7"></c>';
      });
      sheetRows += '</row>';
    }

    // Spaltenbreiten
    var colsXml = '<cols>';
    colWidths.forEach(function(w, i) {
      colsXml += '<col min="' + (i+1) + '" max="' + (i+1) + '" width="' + w + '" customWidth="1"/>';
    });
    colsXml += '</cols>';

    // Merge für Hinweis-Zeile
    var lastCol = colLetter(cols.length - 1);
    var merges = '<mergeCells><mergeCell ref="A1:' + lastCol + '1"/></mergeCells>';

    var sheetXml = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><selection activeCell="A3" sqref="A3"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="18"/>' +
      colsXml +
      '<sheetData>' + sheetRows + '</sheetData>' +
      merges +
      '</worksheet>';

    // Shared Strings XML
    var ssXml = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="' + sharedStrings.length + '" uniqueCount="' + sharedStrings.length + '">' +
      sharedStrings.map(function(s) {
        return '<si><t xml:space="preserve">' + s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;") + '</t></si>';
      }).join("") +
      '</sst>';

    // Styles XML – 9 Styles (0=default,1=hint,2=unused,3=hinweis,4=gray-hdr,5=green-hdr,6=yellow-hdr,7=data,8=matnr)
    var stylesXml = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts>' +
        '<font><sz val="10"/><name val="Arial"/></font>' +                                          // 0 default
        '<font><sz val="9"/><color rgb="FF6B7280"/><name val="Arial"/><i/></font>' +                // 1 hint gray italic
        '<font><sz val="10"/><color rgb="FF4FC3F7"/><b/><name val="Arial"/></font>' +               // 2 blue bold
        '<font><sz val="10"/><color rgb="FF4ADE80"/><b/><name val="Arial"/></font>' +               // 3 green bold
        '<font><sz val="10"/><color rgb="FFFBBF24"/><b/><name val="Arial"/></font>' +               // 4 yellow bold
        '<font><sz val="10"/><color rgb="FFE0E0E0"/><name val="Courier New"/></font>' +             // 5 data mono
        '<font><sz val="10"/><color rgb="FF93C5FD"/><b/><name val="Courier New"/></font>' +         // 6 matnr mono blue
      '</fonts>' +
      '<fills>' +
        '<fill><patternFill patternType="none"/></fill>' +
        '<fill><patternFill patternType="gray125"/></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FF111827"/></patternFill></fill>' +    // 2 dark gray
        '<fill><patternFill patternType="solid"><fgColor rgb="FF0D1117"/></patternFill></fill>' +    // 3 almost black
        '<fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/></patternFill></fill>' +    // 4 dark blue
        '<fill><patternFill patternType="solid"><fgColor rgb="FF0A2010"/></patternFill></fill>' +    // 5 dark green
      '</fills>' +
      '<borders><border><left/><right/><top/><bottom/><diagonal/></border>' +
        '<border><left style="thin"><color rgb="FF1E3A5F"/></left><right style="thin"><color rgb="FF1E3A5F"/></right><top style="thin"><color rgb="FF1E3A5F"/></top><bottom style="thin"><color rgb="FF1E3A5F"/></bottom><diagonal/></border>' +
      '</borders>' +
      '<cellStyleXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +                         // 0 default
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0"><alignment horizontal="left" vertical="center"/></xf>' + // 1 hinweis
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' + // 2 gray hdr
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0"><alignment horizontal="left" vertical="center"/></xf>' + // 3 hint row
        '<xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' + // 4 blue hdr (Kundenmaterial)
        '<xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' + // 5 green hdr (Produkt)
        '<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' + // 6 yellow hdr (Felder)
        '<xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0"><alignment horizontal="center" vertical="center"/></xf>' + // 7 data
        '<xf numFmtId="0" fontId="6" fillId="5" borderId="1" xfId="0"><alignment horizontal="center" vertical="center"/></xf>' + // 8 matnr
      '</cellXfs>' +
      '</styleSheet>';

    // workbook, rels, content types
    var workbookXml = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="SAP Abgleich" sheetId="1" r:id="rId1"/></sheets></workbook>';

    var workbookRels = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>';

    var relsXml = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>';

    var contentTypes = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '</Types>';

    // ZIP zusammenbauen mit JSZip-ähnlicher Mini-Implementierung (stored, kein deflate)
    function strToBytes(str) {
      var bytes = [];
      for (var i = 0; i < str.length; i++) {
        var c = str.charCodeAt(i);
        if (c < 128) { bytes.push(c); }
        else if (c < 2048) { bytes.push(0xC0|(c>>6), 0x80|(c&0x3F)); }
        else { bytes.push(0xE0|(c>>12), 0x80|((c>>6)&0x3F), 0x80|(c&0x3F)); }
      }
      return new Uint8Array(bytes);
    }

    function crc32(buf) {
      var table = [];
      for (var i = 0; i < 256; i++) {
        var c = i;
        for (var j = 0; j < 8; j++) c = (c&1) ? (0xEDB88320^(c>>>1)) : (c>>>1);
        table[i] = c;
      }
      var crc = 0xFFFFFFFF;
      for (var k = 0; k < buf.length; k++) crc = table[(crc^buf[k])&0xFF]^(crc>>>8);
      return (crc^0xFFFFFFFF)>>>0;
    }

    function int32LE(n) { return [n&0xFF,(n>>8)&0xFF,(n>>16)&0xFF,(n>>24)&0xFF]; }
    function int16LE(n) { return [n&0xFF,(n>>8)&0xFF]; }

    function addEntry(name, content) {
      var nameBytes = strToBytes(name);
      var data = strToBytes(content);
      var crc = crc32(data);
      var now = new Date();
      var dosDate = ((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
      var dosTime = (now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
      return { nameBytes:nameBytes, data:data, crc:crc, dosDate:dosDate, dosTime:dosTime };
    }

    var files = [
      addEntry("[Content_Types].xml", contentTypes),
      addEntry("_rels/.rels", relsXml),
      addEntry("xl/workbook.xml", workbookXml),
      addEntry("xl/_rels/workbook.xml.rels", workbookRels),
      addEntry("xl/worksheets/sheet1.xml", sheetXml),
      addEntry("xl/sharedStrings.xml", ssXml),
      addEntry("xl/styles.xml", stylesXml),
    ];

    var localHeaders = [];
    var centralDirs = [];
    var offset = 0;

    files.forEach(function(f) {
      var lh = [0x50,0x4B,0x03,0x04, 0x14,0x00, 0x00,0x00, 0x00,0x00]
        .concat(int16LE(f.dosTime)).concat(int16LE(f.dosDate))
        .concat(int32LE(f.crc))
        .concat(int32LE(f.data.length)).concat(int32LE(f.data.length))
        .concat(int16LE(f.nameBytes.length)).concat([0x00,0x00]);
      var lhArr = new Uint8Array(lh.length + f.nameBytes.length + f.data.length);
      lhArr.set(lh); lhArr.set(f.nameBytes, lh.length); lhArr.set(f.data, lh.length + f.nameBytes.length);
      localHeaders.push(lhArr);

      var cd = [0x50,0x4B,0x01,0x02, 0x14,0x00, 0x14,0x00, 0x00,0x00, 0x00,0x00]
        .concat(int16LE(f.dosTime)).concat(int16LE(f.dosDate))
        .concat(int32LE(f.crc))
        .concat(int32LE(f.data.length)).concat(int32LE(f.data.length))
        .concat(int16LE(f.nameBytes.length)).concat([0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00])
        .concat(int32LE(offset));
      var cdArr = new Uint8Array(cd.length + f.nameBytes.length);
      cdArr.set(cd); cdArr.set(f.nameBytes, cd.length);
      centralDirs.push(cdArr);
      offset += lhArr.length;
    });

    var cdOffset = offset;
    var cdSize = centralDirs.reduce(function(s,c) { return s+c.length; }, 0);
    var eocd = [0x50,0x4B,0x05,0x06,0x00,0x00,0x00,0x00]
      .concat(int16LE(files.length)).concat(int16LE(files.length))
      .concat(int32LE(cdSize)).concat(int32LE(cdOffset))
      .concat([0x00,0x00]);

    var totalSize = offset + cdSize + eocd.length;
    var zipBuf = new Uint8Array(totalSize);
    var pos = 0;
    localHeaders.forEach(function(lh) { zipBuf.set(lh, pos); pos += lh.length; });
    centralDirs.forEach(function(cd) { zipBuf.set(cd, pos); pos += cd.length; });
    zipBuf.set(eocd, pos);

    var blob = new Blob([zipBuf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    var fieldLabel = _selectedFields.slice(0,2).map(function(f){ return f.replace(/[^a-zA-Z0-9]/g,""); }).join("_");
    a.href = url;
    a.download = "SAP_Abgleich_" + fieldLabel + ".xlsx";
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function _loadFile(file) {
    var name = file.name.toLowerCase();

    if (name.endsWith(".csv")) {
      var reader = new FileReader();
      reader.onload = function (e) { _parseCSV(e.target.result, file.name); };
      reader.readAsText(file, "utf-8");
    } else if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
      // XLSX via FileReader als ArrayBuffer, dann manuell parsen
      var reader2 = new FileReader();
      reader2.onload = function (e) { _parseXLSX(e.target.result, file.name); };
      reader2.readAsArrayBuffer(file);
    } else {
      _showUploadError("Nur .xlsx, .xls oder .csv werden unterstützt.");
    }
  }

  // ── CSV Parser ─────────────────────────────────────────────
  function _parseCSV(text, filename) {
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lines.length < 2) { _onRowsLoaded([], filename, []); return; }
    // Header-Zeile finden (Spalte A = "Material")
    var headerIdx = 0;
    for (var h = 0; h < Math.min(lines.length, 5); h++) {
      var firstCol = lines[h].split(/[;\t,]/)[0].trim().replace(/^["']|["']$/g,"").toLowerCase();
      if (firstCol === "material") { headerIdx = h; break; }
    }
    var headers = lines[headerIdx].split(/[;\t,]/).map(function(h) { return h.trim().replace(/^["']|["']$/g, ""); });
    var fieldNames = headers.slice(1); // alles nach Spalte A
    var rows = [];
    for (var i = headerIdx + 1; i < lines.length; i++) {
      var cols = lines[i].split(/[;\t,]/);
      var matnr = (cols[0] || "").trim().replace(/^["']|["']$/g, "");
      if (!matnr) continue;
      var felder = {};
      fieldNames.forEach(function(fn, fi) {
        var v = (cols[fi + 1] || "").trim().replace(/^["']|["']$/g, "");
        if (v !== "") felder[fn] = v;
      });
      rows.push({ matnr: matnr, felder: felder });
    }
    _onRowsLoaded(rows, filename, fieldNames);
  }

  // ── XLSX Parser (minimal, ohne SheetJS) ───────────────────
  // Nutzt den Trick: XLSX ist ein ZIP. Wir extrahieren xl/sharedStrings.xml
  // und xl/worksheets/sheet1.xml per JSZip-ähnlichem Ansatz.
  // Da keine externe Lib verfügbar ist, nutzen wir einen eingebetteten
  // Micro-Unzipper auf Basis von DecompressionStream (Chrome 80+).
  function _parseXLSX(buffer, filename) {
    _unzipEntry(buffer, "xl/worksheets/sheet1.xml", function(sheetXml) {
      _unzipEntry(buffer, "xl/sharedStrings.xml", function(stringsXml) {
        var result = _extractRowsFromXML(sheetXml, stringsXml);
        _onRowsLoaded(result.rows, filename, result.fieldNames);
      });
    });
  }

  // Micro-Unzipper: findet eine Datei im ZIP-Buffer per Local File Header
  function _unzipEntry(buffer, targetPath, callback) {
    var bytes = new Uint8Array(buffer);
    var enc = new TextEncoder();
    var pathBytes = enc.encode(targetPath);

    // Suche Local File Header (PK\x03\x04)
    for (var i = 0; i < bytes.length - 30; i++) {
      if (bytes[i]===0x50 && bytes[i+1]===0x4B && bytes[i+2]===0x03 && bytes[i+3]===0x04) {
        var compression = bytes[i+8] | (bytes[i+9] << 8);
        var compSize    = bytes[i+18] | (bytes[i+19]<<8) | (bytes[i+20]<<16) | (bytes[i+21]<<24);
        var fnLen       = bytes[i+26] | (bytes[i+27] << 8);
        var extraLen    = bytes[i+28] | (bytes[i+29] << 8);
        var fnStart     = i + 30;
        var fnBytes     = bytes.slice(fnStart, fnStart + fnLen);

        // Vergleiche Dateiname
        if (fnBytes.length === pathBytes.length) {
          var match = true;
          for (var j = 0; j < fnBytes.length; j++) {
            if (fnBytes[j] !== pathBytes[j]) { match = false; break; }
          }
          if (match) {
            var dataStart = fnStart + fnLen + extraLen;
            var compData  = bytes.slice(dataStart, dataStart + compSize);

            if (compression === 0) {
              // Stored (no compression)
              callback(new TextDecoder().decode(compData));
            } else if (compression === 8) {
              // Deflate – nutze DecompressionStream
              var ds = new DecompressionStream("deflate-raw");
              var writer = ds.writable.getWriter();
              var reader = ds.readable.getReader();
              var chunks = [];
              writer.write(compData);
              writer.close();
              function readChunk() {
                reader.read().then(function(r) {
                  if (r.done) {
                    var total = 0;
                    chunks.forEach(function(c) { total += c.length; });
                    var out = new Uint8Array(total);
                    var off = 0;
                    chunks.forEach(function(c) { out.set(c, off); off += c.length; });
                    callback(new TextDecoder().decode(out));
                  } else {
                    chunks.push(r.value);
                    readChunk();
                  }
                }).catch(function() { callback(""); });
              }
              readChunk();
            }
            return;
          }
        }
      }
    }
    // Nicht gefunden → leerer String
    callback("");
  }

  // XML-Daten aus sheet1.xml + sharedStrings.xml extrahieren
  function _extractRowsFromXML(sheetXml, stringsXml) {
    var strings = [];
    var siMatches = stringsXml.match(/<si>[\s\S]*?<\/si>/g) || [];
    siMatches.forEach(function(si) {
      var t = (si.match(/<t[^>]*>[\s\S]*?<\/t>/g) || [])
        .map(function(m) { return m.replace(/<[^>]+>/g,""); }).join("");
      strings.push(_decodeXMLEntities(t));
    });

    function cellVal(cellXml) {
      var type = (cellXml.match(/t="([^"]+)"/) || [])[1] || "";
      var vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/);
      var val = vMatch ? _decodeXMLEntities(vMatch[1]) : "";
      if (type === "s") val = strings[parseInt(val)] || val;
      return val.trim();
    }

    var rowMatches = sheetXml.match(/<row[^>]*r="\d+"[^>]*>[\s\S]*?<\/row>/g) || [];
    var fieldNames = [];
    var colMap = {};
    var headerFound = false;
    var rows = [];

    rowMatches.forEach(function(rowXml) {
      var rowNum = parseInt((rowXml.match(/r="(\d+)"/) || [])[1] || "0");
      var cells = {};
      var cellMatches = rowXml.match(/<c [^>]*>[\s\S]*?<\/c>/g) || [];
      cellMatches.forEach(function(cx) {
        var ref = (cx.match(/r="([A-Z]+)\d+"/) || [])[1] || "";
        if (ref) cells[ref] = cellVal(cx);
      });

      if (!headerFound) {
        // Header: Zeile mit Spalte A = "material" (case-insensitive)
        var aVal = (cells["A"] || "").toLowerCase().trim();
        if (aVal === "material") {
          Object.keys(cells).sort().forEach(function(col) {
            if (col !== "A" && cells[col]) {
              colMap[col] = cells[col];
              fieldNames.push(cells[col]);
            }
          });
          if (fieldNames.length > 0) headerFound = true;
        }
        return;
      }

      var matnr = (cells["A"] || "").trim();
      if (!matnr) return;
      var felder = {};
      Object.keys(colMap).forEach(function(col) {
        var v = (cells[col] || "").trim();
        if (v) felder[colMap[col]] = v;
      });
      rows.push({ matnr: matnr, felder: felder });
    });

    return { rows: rows, fieldNames: fieldNames };
  }

  function _decodeXMLEntities(s) {
    return s.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
            .replace(/&quot;/g,'"').replace(/&apos;/g,"'");
  }

  // ── Rows geladen → UI aktualisieren ───────────────────────
  function _onRowsLoaded(rows, filename, fieldNames) {
    _activeInputTab = "excel"; // Excel-Import hat Priorität sobald Datei geladen
    _rows = rows;
    _fieldNames = fieldNames || [];
    // Wenn Excel Feldnamen liefert, diese auch in _selectedFields übernehmen (für Regelgenerierung)
    if (_fieldNames.length) {
      _fieldNames.forEach(function(fn) {
        if (_selectedFields.indexOf(fn) === -1) _selectedFields.push(fn);
      });
    }
    _results = rows.map(function(r) {
      return { matnr: r.matnr, felder: r.felder || {}, ist: {}, match: {}, timedOut: false };
    });

    var preview = document.getElementById("sapEcPreview");
    var startBtn = document.getElementById("sapEcStartBtn");
    var uploadZone = document.getElementById("sapEcUploadZone");

    if (!rows.length) {
      _showUploadError("Keine gültigen Zeilen gefunden. Prüfe Spalte A (Materialnummer).");
      return;
    }

    if (preview) {
      preview.style.display = "block";
      var examples = rows.slice(0, 3).map(function(r) {
        var sollStr = Object.entries ? Object.entries(r.felder).map(function(e) { return e[0] + ": " + e[1]; }).join(", ")
          : Object.keys(r.felder).map(function(k) { return k + ": " + r.felder[k]; }).join(", ");
        return "<code style='color:#4fc3f7'>" + _esc(r.matnr) + "</code> → " + _esc(sollStr || "–");
      }).join(" · ");
      preview.innerHTML =
        "✅ <strong>" + rows.length + " Materialien</strong> aus <em>" + _esc(filename) + "</em> geladen &nbsp;·&nbsp; " +
        "Vorschau: " + examples + (rows.length > 3 ? " …" : "");
    }

    if (uploadZone) {
      uploadZone.innerHTML =
        "<div class='ec-upload-icon'>✅</div>" +
        "<div style='font-size:12px;color:#4ade80'>" + rows.length + " Materialien geladen – " + _esc(filename) + "</div>" +
        "<div class='ec-upload-hint'>Andere Datei hochladen: erneut klicken</div>";
      // Re-attach input
      var fi = document.createElement("input");
      fi.type = "file"; fi.className = "ec-file-input"; fi.accept = ".xlsx,.xls,.csv";
      fi.addEventListener("change", function() { if (fi.files[0]) _loadFile(fi.files[0]); });
      uploadZone.appendChild(fi);
      uploadZone.onclick = function() { fi.click(); };
    }

    if (startBtn) startBtn.disabled = false;

    _renderTable();
    _updateSummary();
  }

  function _showUploadError(msg) {
    var preview = document.getElementById("sapEcPreview");
    if (preview) {
      preview.style.display = "block";
      preview.innerHTML = "⚠️ <span style='color:#f87171'>" + _esc(msg) + "</span>";
    }
  }

  // ── Feldindex aufbauen: Feldname (lowercase) → { id, sapPath, name } ────────
  function _buildFieldIndex() {
    var index = {};
    if (typeof DEPT_FIELDS === "undefined") return index;
    var TAB_PRIORITY = ["tabpSP01","tabpSP02","tabpSP04","tabpSP05","tabpSP06",
      "tabpSP13","tabpSP14","tabpSP15","tabpSP17","tabpSP26","tabpSP27"];
    Object.keys(DEPT_FIELDS).forEach(function(tab) {
      (DEPT_FIELDS[tab].fields || []).forEach(function(f) {
        if (!f.name || !f.id) return;
        var key = f.name.toLowerCase();
        var existing = index[key];
        if (!existing) { index[key] = f; return; }
        var mNew = (f.sapPath || "").match(/tabpSP\d+/);
        var mEx  = (existing.sapPath || "").match(/tabpSP\d+/);
        var pNew = mNew ? TAB_PRIORITY.indexOf(mNew[0]) : 99;
        var pEx  = mEx  ? TAB_PRIORITY.indexOf(mEx[0])  : 99;
        if (pNew === -1) pNew = 99;
        if (pEx  === -1) pEx  = 99;
        if (pNew < pEx) index[key] = f;
      });
    });
    return index;
  }

  // ── Excel-Regeln generieren (type: excel-check) ─────────────────────────────
  // Pro gewähltem Feld wird eine Regel gebaut die den Sollwert aus sapExcelSollMap
  // liest. Die Regeln sind material-unabhängig – der Wert kommt zur Laufzeit.
  function _buildExcelRules() {
    var fieldIndex = _buildFieldIndex();
    var rules = [];
    // Felder nach Tab-Reihenfolge sortieren (SP01 vor SP15 etc.)
    // damit buildCache die Tabs in der richtigen Reihenfolge navigiert
    var TAB_ORDER = ["tabpSP01","tabpSP02","tabpSP04","tabpSP05","tabpSP06",
      "tabpSP13","tabpSP14","tabpSP15","tabpSP17","tabpSP26","tabpSP27","tabpZU01"];
    var fields = (_fieldNames.length ? _fieldNames : _selectedFields).slice().sort(function(a, b) {
      var fa = fieldIndex[a.toLowerCase()];
      var fb = fieldIndex[b.toLowerCase()];
      var ma = fa ? ((fa.sapPath||"").match(/tabp(?:SP|ZU)\d+/) || ["tabpSP99"])[0] : "tabpSP99";
      var mb = fb ? ((fb.sapPath||"").match(/tabp(?:SP|ZU)\d+/) || ["tabpSP99"])[0] : "tabpSP99";
      return TAB_ORDER.indexOf(ma) - TAB_ORDER.indexOf(mb);
    });
    fields.forEach(function(fn, i) {
      var fieldDef = fieldIndex[fn.toLowerCase()];
      if (!fieldDef) {
        // Feld nicht in DEPT_FIELDS – trotzdem Platzhalter-Regel damit Scan es versucht
        sapWarn && sapWarn("SAP Excel-Check: Feld nicht in DEPT_FIELDS:", fn);
        return;
      }
      rules.push({
        id:          "EXCEL_" + String(i + 1).padStart(3, "0"),
        type:        "excel-check",
        fieldName:   fn,
        name:        fn,
        description: "Excel-Abgleich: " + fn,
        severity:    "error",
        active:      true,
        field: {
          id:      fieldDef.id,
          sapPath: fieldDef.sapPath,
          name:    fieldDef.name
        }
      });
    });
    return rules;
  }

  // ── Validierungsregeln für Excel-Scan setzen / wiederherstellen ─────────────
  function _activateExcelRules(cb) {
    var rules = _buildExcelRules();
    if (!rules.length) { cb(); return; }
    // Bestehende Regeln sichern
    chrome.storage.local.get(["sapValidationRules"], function(data) {
      var backup = data.sapValidationRules || null;
      chrome.storage.local.set({
        sapValidationRules:        rules,
        sapValidationRulesBackup:  backup,
        sapExcelModeActive:        true
      }, cb);
    });
  }

  function _restoreRules() {
    try { localStorage.removeItem("sapExcelOnlyMode"); } catch(e) {}
    chrome.storage.local.get(["sapValidationRulesBackup"], function(data) {
      var backup = data.sapValidationRulesBackup;
      var upd = { sapExcelModeActive: false };
      if (backup && backup.length > 0) {
        upd.sapValidationRules = backup;
      } else {
        upd.sapValidationRules = [];
      }
      chrome.storage.local.set(upd);
      chrome.storage.local.remove("sapValidationRulesBackup");
    });
  }

  // ── Scan starten ───────────────────────────────────────────

  function _startScan() {
    if (!_rows.length) return;
    if (_running) return;

    _running    = true;
    _stopFlag   = false;
    _currentIdx = 0;

    _results = _rows.map(function(r) {
      return { matnr: r.matnr, felder: r.felder || {}, ist: {}, match: {}, timedOut: false };
    });

    var startBtn = document.getElementById("sapEcStartBtn");
    var stopBtn  = document.getElementById("sapEcStopBtn");
    var progress = document.getElementById("sapEcProgress");
    if (startBtn) { startBtn.disabled = true; startBtn.textContent = "⏳ Läuft…"; }
    if (stopBtn)  stopBtn.disabled = false;
    if (progress) progress.style.display = "block";

    _renderTable();
    _updateProgress("Starte Scan…", 0, _rows.length);

    // Excel-Regeln aktivieren (normale Regeln werden gesichert)
    _activateExcelRules(function() {

      // Batch-Queue aufbauen
      var matnrs    = _rows.map(function(r) { return r.matnr; });
      var first     = matnrs[0];
      var queue     = matnrs.slice(1);
      var scanStart = Date.now();

      try {
        localStorage.removeItem("sapBatchAborted");
        localStorage.setItem("sapExcelOnlyMode",      "1");
        localStorage.setItem("sapAutoScan",          JSON.stringify({ matnr: first, ts: scanStart }));
        localStorage.setItem("sapBatchQueue",         JSON.stringify(queue));
        localStorage.setItem("sapBatchTotal",         String(matnrs.length));
        localStorage.setItem("sapBatchCurrentMatnr",  first);
        localStorage.setItem("sapExcelSollMap",       JSON.stringify(
          _rows.reduce(function(m, r) { m[r.matnr] = r.felder; return m; }, {})
        ));
      } catch(e) {}

      // Einen einzigen SAP-Tab öffnen
      var sapBase = window.SAP_BASE_URL || location.origin;
      var sapPath = window.MM03_PATH ||
        "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#Material-display?sap-ui-tech-hint=GUI";
      window.open(sapBase + sapPath, "_blank");

      _startPoll(scanStart, matnrs.length);
    });
  }

  function _startPoll(scanStart, total) {
    if (_pollTimer) clearInterval(_pollTimer);
    var seenMatnrs = {};

    _pollTimer = setInterval(function() {
      if (_stopFlag) { clearInterval(_pollTimer); _pollTimer = null; return; }

      chrome.storage.local.get(HIST_KEY, function(res) {
        var hist = (res && res[HIST_KEY]) ? res[HIST_KEY] : [];

        hist.forEach(function(entry) {
          if (!entry.matnr || entry.ts < scanStart) return;
          if (seenMatnrs[entry.matnr]) return;
          var idx = _results.findIndex(function(r) { return r.matnr === entry.matnr; });
          if (idx === -1) return;
          seenMatnrs[entry.matnr] = true;

          var istMap = _extractFieldValues(entry);
          _results[idx].ist      = istMap;
          _results[idx].timedOut = false;
          // match: true nur wenn alle Felder übereinstimmen
          var felder = _results[idx].felder;
          var allMatch = true, anyCompared = false;
          _fieldNames.forEach(function(fn) {
            var hasSoll = felder[fn] !== undefined && String(felder[fn]).trim() !== "";
            var ist = istMap[fn] !== undefined ? String(istMap[fn]).trim() : null;
            if (!hasSoll) {
              _results[idx].match[fn] = "info";
            } else {
              anyCompared = true;
              _results[idx].match[fn] = (ist !== null) ? (ist === String(felder[fn]).trim()) : null;
              if (ist === null || ist !== String(felder[fn]).trim()) allMatch = false;
            }
          });
          _results[idx].matchAll = anyCompared && allMatch;

          var doneCount = Object.keys(seenMatnrs).length;
          _currentIdx = doneCount;
          _updateProgress("Gescannt: " + entry.matnr, doneCount, total);
          _renderTable();
          _updateSummary();

          if (doneCount >= total) {
            clearInterval(_pollTimer);
            _pollTimer = null;
            _running   = false;
            try { localStorage.removeItem("sapBatchQueue"); localStorage.removeItem("sapExcelSollMap"); } catch(e) {}
            _restoreRules(); // Normale Validierungsregeln wiederherstellen
            var sb = document.getElementById("sapEcStartBtn");
            var st = document.getElementById("sapEcStopBtn");
            if (sb) { sb.disabled = false; sb.textContent = "🔄 Erneut scannen"; }
            if (st) st.disabled = true;
            _updateProgress("Fertig ✓", total, total);
          }
        });
      });
    }, 1500);

  }

  function _stopScan() {
    _stopFlag = true;
    _running  = false;
    if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
    // ── Analytics: Excel-Check Ergebnisse loggen ──────────
    try {
      if (window.SAPAnalytics && window.SAPAnalytics.record && _results.length > 0) {
        _results.forEach(function(r) {
          if (!r.matnr) return;
          var fields = {};
          if (r.match) {
            Object.keys(r.match).forEach(function(fn) {
              fields[fn] = { name: fn, val: r.match[fn] };
            });
          }
          window.SAPAnalytics.record(r.matnr, fields, null, "–", "EXCEL");
        });
      }
    } catch(e) {}
    try {
      localStorage.setItem("sapBatchAborted", "1");
      localStorage.removeItem("sapExcelOnlyMode");
      localStorage.removeItem("sapBatchQueue");
      localStorage.removeItem("sapExcelSollMap");
    } catch(e) {}
    _restoreRules(); // Normale Validierungsregeln wiederherstellen
    var startBtn = document.getElementById("sapEcStartBtn");
    var stopBtn  = document.getElementById("sapEcStopBtn");
    if (startBtn) { startBtn.disabled = false; startBtn.textContent = "▶ Abgleich starten"; }
    if (stopBtn)  stopBtn.disabled = true;
    _updateProgress("Gestoppt", _currentIdx, _rows.length);
  }

  // ── Wiederbeschaffungszeit aus History-Eintrag lesen ───────
  // Der History-Eintrag hat ein `fields`-Objekt mit Feld-IDs als Keys.
  // Wir suchen nach bekannten Feld-Namen für Wiederbeschaffungszeit.
  // Gibt { feldname: istWert } für alle gemappten Felder aus einem History-Entry zurück
  function _extractFieldValues(entry) {
    if (!entry || !entry.fields) return {};
    var result = {};
    var fields = entry.fields; // { id: { name, val } }
    _fieldNames.forEach(function(fn) {
      var fnLow = fn.toLowerCase();
      Object.keys(fields).forEach(function(fid) {
        if (result[fn] !== undefined) return;
        var f = fields[fid];
        if (f && (f.name || "").toLowerCase() === fnLow) {
          var v = f.val !== undefined ? f.val : f;
          result[fn] = String(v).trim();
        }
      });
    });
    return result;
  }

  // ── Tabelle rendern ────────────────────────────────────────
  function _renderTable() {
    var body = document.getElementById("sapEcBody");
    if (!body || !_results.length) return;

    var fields = _fieldNames.length ? _fieldNames : Object.keys(_results[0].felder || {});

    // Header: #, Materialnummer, dann pro Feld: Soll / Ist, dann Status
    var infoOnlyFields = {};
    fields.forEach(function(fn) {
      var hasSoll = _results.some(function(r) {
        return r.felder[fn] !== undefined && String(r.felder[fn]).trim() !== "";
      });
      infoOnlyFields[fn] = !hasSoll;
    });
    var html = "<table class='ec-table'><thead><tr><th>#</th><th>Material</th>";
    fields.forEach(function(fn) {
      html += infoOnlyFields[fn]
        ? "<th>" + _esc(fn) + "</th>"
        : "<th colspan='2'>" + _esc(fn) + "</th>";
    });
    html += "<th>Status</th></tr>";
    var hasAnyCompare = fields.some(function(fn) { return !infoOnlyFields[fn]; });
    if (hasAnyCompare) {
      html += "<tr><th></th><th></th>";
      fields.forEach(function(fn) {
        if (infoOnlyFields[fn]) {
          html += "<th style='color:#a855f7;font-weight:400;font-size:10px'>Ist</th>";
        } else {
          html += "<th style='color:#6b7280;font-weight:400;font-size:10px'>Soll</th><th style='color:#6b7280;font-weight:400;font-size:10px'>Ist</th>";
        }
      });
      html += "<th></th></tr>";
    }
    html += "</thead><tbody>";

    _results.forEach(function(r, idx) {
      var isActive  = _running && idx === _currentIdx;
      var isScanned = typeof r.ist === "object" && Object.keys(r.ist).length > 0;
      var isWaiting = !r.timedOut && !isScanned;
      var rowStyle  = isActive ? "background:#0a1520;" : "";

      var badge;
      if (r.timedOut) {
        badge = "<span class='ec-badge ec-badge-timeout'>⏱ Timeout</span>";
      } else if (isActive) {
        badge = "<span class='ec-badge ec-badge-wait'>⏳ läuft</span>";
      } else if (!isScanned && idx < _currentIdx) {
        badge = "<span class='ec-badge ec-badge-timeout'>? unbekannt</span>";
      } else if (!isScanned) {
        badge = "<span class='ec-badge ec-badge-wait'>ausstehend</span>";
      } else if (r.matchAll) {
        badge = "<span class='ec-badge ec-badge-ok'>✓ OK</span>";
      } else {
        badge = "<span class='ec-badge ec-badge-err'>✖ Abweichung</span>";
      }

      html += "<tr style='" + rowStyle + "'>" +
        "<td style='color:#374151'>" + (idx + 1) + "</td>" +
        "<td><span class='ec-matnr'>" + _esc(r.matnr) + "</span></td>";

      fields.forEach(function(fn) {
        var isInfoOnly = infoOnlyFields[fn];
        var ist;
        if (!isScanned && isActive) {
          ist = "<span class='ec-val-wait'>🔍 Scannt…</span>";
        } else if (!isScanned) {
          ist = "<span class='ec-val-wait'>–</span>";
        } else {
          var istRaw = r.ist[fn];
          var istVal = (istRaw === null || istRaw === "null" || istRaw === undefined || String(istRaw).trim() === "")
            ? null : istRaw;
          var m = r.match[fn];
          if (istVal === null) {
            ist = "<span style='color:#6b7280'>(leer)</span>";
          } else if (m === "info") {
            ist = "<span style='color:#a855f7;font-weight:600'>" + _esc(istVal) + "</span>";
          } else if (m === true) {
            ist = "<span class='ec-val-ok'>" + _esc(istVal) + "</span>";
          } else {
            ist = "<span class='ec-val-err'>" + _esc(istVal) + "</span>";
          }
        }
        if (isInfoOnly) {
          html += "<td>" + ist + "</td>";
        } else {
          var hasSoll = r.felder[fn] !== undefined && String(r.felder[fn]).trim() !== "";
          var soll = hasSoll ? _esc(String(r.felder[fn])) : "<span style='color:#4b5563'>–</span>";
          html += "<td style='color:#9ca3af'>" + soll + "</td><td>" + ist + "</td>";
        }
      });

      html += "<td>" + badge + "</td></tr>";
    });

    html += "</tbody></table>";
    body.innerHTML = html;
  }

  // ── Summary Footer aktualisieren ───────────────────────────
  function _updateSummary() {
    var summary = document.getElementById("sapEcSummary");
    if (!summary) return;

    var ok      = _results.filter(function(r) { return r.matchAll === true; }).length;
    var err     = _results.filter(function(r) { return r.matchAll === false; }).length;
    var pending = _results.filter(function(r) { return r.match === null && !r.timedOut; }).length;
    var timeout = _results.filter(function(r) { return r.timedOut; }).length;
    var total   = _results.length;

    summary.innerHTML =
      "<span class='ec-sum-ok'>✓ " + ok + " OK</span>" +
      "<span class='ec-sum-err'>✖ " + err + " Abweichung</span>" +
      (timeout ? "<span style='color:#fbbf24'>⏱ " + timeout + " Timeout</span>" : "") +
      "<span class='ec-sum-wait'>" + pending + " ausstehend</span>" +
      "<span style='color:#374151'>/ " + total + " gesamt</span>";
  }

  // ── Progress Bar ───────────────────────────────────────────
  function _updateProgress(text, done, total) {
    var t = document.getElementById("sapEcProgressText");
    var c = document.getElementById("sapEcProgressCount");
    var b = document.getElementById("sapEcBar");
    if (t) t.textContent = text;
    if (c) c.textContent = done + " / " + total;
    if (b) b.style.width = (total > 0 ? Math.round((done / total) * 100) : 0) + "%";
  }

  function _esc(s) {
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  // Keyboard shortcut Ctrl+Shift+E
  document.addEventListener("keydown", function(e) {
    if (e.ctrlKey && e.shiftKey && e.key === "E") { e.preventDefault(); openPanel(); }
  }, true);

  return { openPanel: openPanel };

})();
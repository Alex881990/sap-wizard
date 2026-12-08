// ============================================================
// SAP Wizard – sap-wizard-palette.js (v1.0)
// Command Palette: Ctrl+K öffnet globale Schnellsuche
// ============================================================

(function () {
  if (window.__sapPaletteLoaded) return;
  window.__sapPaletteLoaded = true;

  // ── Konstanten ──────────────────────────────────────────────
  var ANALYTICS_KEY = "sapAnalyticsStore";
  var MAX_RECENT    = 8;   // max. letzte Materialien aus Analytics
  var ZINDEX        = 2147483647;

  // ── Alle verfügbaren Aktionen ───────────────────────────────
  var ACTIONS = [
    {
      id: "validate",
      icon: "⊟",
      title: "Stammdaten prüfen",
      sub: "Validierung – aktuelles Material",
      shortcut: "Ctrl+Shift+V",
      tags: ["scan", "validierung", "prüfen", "stammdaten", "check"],
      run: function () {
        if (typeof runValidation === "function") runValidation();
        else _dispatch("runValidation");
      }
    },
    {
      id: "vollst",
      icon: "✓",
      title: "Vollständigkeits-Check",
      sub: "StL / AP / FV / Preis / PV prüfen",
      shortcut: "",
      tags: ["vollständigkeit", "stückliste", "arbeitsplan", "preis", "packvorschrift", "odata"],
      run: function (matnr) {
        if (window.SAPVollstaendigkeit) window.SAPVollstaendigkeit.openPanel(matnr || undefined);
        else alert("SAPVollstaendigkeit nicht geladen.");
      }
    },
    {
      id: "batch",
      icon: "⋙",
      title: "Mehrfach-Scan",
      sub: "Mehrere Materialien nacheinander scannen",
      shortcut: "",
      tags: ["batch", "mehrfach", "scan", "mehrere", "queue"],
      run: function () {
        if (typeof openBatchScanPanel === "function") openBatchScanPanel();
        else _dispatch("openBatchScan");
      }
    },
    {
      id: "compare",
      icon: "⇄",
      title: "Vergleichen",
      sub: "Diff zwischen zwei Materialien",
      shortcut: "Ctrl+Shift+C",
      tags: ["vergleich", "compare", "diff", "unterschied"],
      run: function (matnr) {
        if (window.SAPCompare) {
          window.SAPCompare.openPanel();
          // Wenn Matnr bekannt: nach kurzem Delay in erstes Input-Feld schreiben
          if (matnr) {
            setTimeout(function () {
              var inp = document.querySelector(".cp-matnr-input");
              if (inp) { inp.value = matnr; inp.dispatchEvent(new Event("input", { bubbles: true })); }
            }, 300);
          }
        } else alert("SAPCompare nicht geladen.");
      }
    },
    {
      id: "repeat",
      icon: "↺",
      title: "Letzten Scan wiederholen",
      sub: "Cache wiederverwenden",
      shortcut: "",
      tags: ["wiederholen", "repeat", "letzter", "scan", "cache"],
      run: function () {
        if (window.SAPCompare) window.SAPCompare.repeatLast();
        else alert("SAPCompare nicht geladen.");
      }
    },
    {
      id: "excel",
      icon: "⊞",
      title: "Excel-Abgleich WBZ",
      sub: "CSV / XLSX importieren und prüfen",
      shortcut: "Ctrl+Shift+E",
      tags: ["excel", "csv", "xlsx", "wbz", "abgleich", "import", "wiederbeschaffung"],
      run: function () {
        if (window.SAPExcelCheck) window.SAPExcelCheck.openPanel();
        else alert("SAPExcelCheck nicht geladen.");
      }
    },
    {
      id: "analytics",
      icon: "◎",
      title: "Analytics",
      sub: "Scan-Daten & Export",
      shortcut: "",
      tags: ["analytics", "daten", "export", "statistik", "history"],
      run: function () {
        if (window.SAPAnalytics) window.SAPAnalytics.openPanel();
        else alert("SAPAnalytics nicht geladen.");
      }
    },
    {
      id: "rules",
      icon: "⚙",
      title: "Regeln bearbeiten",
      sub: "Validierungsregeln verwalten",
      shortcut: "",
      tags: ["regeln", "rules", "validierung", "builder", "konfiguration"],
      run: function () {
        if (window.SAPRuleBuilder) window.SAPRuleBuilder.openPanel();
        else _dispatch("openRuleBuilder");
      }
    },
    {
      id: "gp",
      icon: "+",
      title: "GP anlegen",
      sub: "Geschäftspartner erstellen",
      shortcut: "Ctrl+Shift+G",
      tags: ["gp", "geschäftspartner", "lieferant", "kunde", "bp", "anlegen"],
      run: function () {
        if (window.SAPGPWizard) window.SAPGPWizard.openPanel();
        else alert("SAPGPWizard nicht geladen.");
      }
    },
    {
      id: "dept",
      icon: "◈",
      title: "Verantwortlichkeiten",
      sub: "Felder & Abteilungen anzeigen",
      shortcut: "",
      tags: ["verantwortlich", "abteilung", "department", "felder", "farbe"],
      run: function () {
        var fn = (window.SAPWizard && window.SAPWizard.toggleDeptView) || window.toggleDeptView;
        if (typeof fn === "function") fn();
        else _dispatch("toggleDeptView");
      }
    },
    {
      id: "history",
      icon: "⧖",
      title: "Scan-Historie",
      sub: "Letzte Validierungsergebnisse",
      shortcut: "Ctrl+Shift+H",
      tags: ["history", "historie", "verlauf", "ergebnisse", "letzte"],
      run: function () {
        if (window.SAPHistory) window.SAPHistory.openPanel();
        else _dispatch("openHistory");
      }
    },
    {
      id: "werkval",
      icon: "🔍",
      title: "Werkserweiterung validieren",
      sub: "2000-Felder gegen Regelset prüfen",
      shortcut: "",
      tags: ["werkserweiterung", "validierung", "2000", "abgleich", "prüfen", "werk", "felder"],
      run: function (matnr) {
        if (window.SAPWerkValidierung) window.SAPWerkValidierung.openPanel(matnr || undefined);
        else alert("SAPWerkValidierung nicht geladen.");
      }
    },
    {
      id: "mm03",
      icon: "→",
      title: "Material öffnen (MM03)",
      sub: "Direkt zu einem Material navigieren",
      shortcut: "",
      tags: ["öffnen", "mm03", "anzeigen", "navigieren", "material"],
      run: function (matnr) {
        if (!matnr) {
          matnr = prompt("Materialnummer:");
          if (!matnr) return;
        }
        var base = "https://sap.example.com";
        var path = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#Material-display?sap-ui-tech-hint=GUI";
        // Matnr als autoScan setzen damit content.js sie direkt eingibt
        try {
          localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: matnr.trim(), ts: Date.now() }));
          localStorage.removeItem("sapBatchQueue");
        } catch(e) {}
        window.open(base + path, "_blank");
      }
    }
  ];

  // ── Hilfsfunktion: Message an content.js dispatchen ────────
  function _dispatch(action) {
    document.dispatchEvent(new CustomEvent("sapWizardPaletteAction", { detail: { action: action } }));
  }

  // ── Fuzzy Score ─────────────────────────────────────────────
  function _score(action, q) {
    var ql = q.toLowerCase().trim();
    if (!ql) return 1; // Alle anzeigen wenn leer
    var tl = action.title.toLowerCase();
    var sl = action.sub.toLowerCase();
    var tags = action.tags || [];
    if (tl.startsWith(ql))          return 100;
    if (tl.includes(ql))            return 85;
    if (tags.some(function(t) { return t.startsWith(ql); })) return 80;
    if (tags.some(function(t) { return t.includes(ql); }))   return 70;
    if (sl.includes(ql))            return 55;
    // Zeichen-Überlappung (Tippfehler-Toleranz)
    var overlap = 0;
    for (var i = 0; i < ql.length; i++) {
      if (tl.includes(ql[i]) || tags.join(" ").includes(ql[i])) overlap++;
    }
    return overlap >= Math.ceil(ql.length * 0.7) ? overlap * 4 : 0;
  }

  function _isMatnr(q) {
    return /^\d{5,8}$/.test(q.trim());
  }

  // ── Aktuelle Matnr von der Seite lesen ──────────────────────
  function _getCurrentMatnr() {
    // 1. Aus laufendem Scan
    if (window._sapCurrentAutoScanMatnr && window._sapCurrentAutoScanMatnr !== "–") {
      return window._sapCurrentAutoScanMatnr;
    }
    // 2. Aus document.title
    var tm = document.title.match(/\b(\d{7,8})\b/);
    if (tm) return tm[1];
    // 3. Aus SAP-Titeltext
    var titleEl = document.querySelector("[class*='sapMTitle']");
    if (titleEl) {
      var m = titleEl.textContent.match(/\b(\d{7,8})\b/);
      if (m) return m[1];
    }
    // 4. Aus localStorage-Cache
    try {
      var cache = JSON.parse(localStorage.getItem("sapLastScanCache") || "{}");
      if (cache.__scanStats && cache.__scanStats.matnr) return cache.__scanStats.matnr;
    } catch(e) {}
    return null;
  }

  // ── Letzte Materialien aus Analytics laden ──────────────────
  function _loadRecentMatnrs(cb) {
    try {
      chrome.storage.local.get(ANALYTICS_KEY, function (res) {
        var entries = (res && res[ANALYTICS_KEY]) ? res[ANALYTICS_KEY] : [];
        // Deduplizieren, neueste zuerst
        var seen = {};
        var recent = [];
        for (var i = 0; i < entries.length && recent.length < MAX_RECENT; i++) {
          var e = entries[i];
          if (e.m && !seen[e.m]) {
            seen[e.m] = true;
            recent.push({ matnr: e.m, label: (e.f && e.f["Materialkurztext"]) || "", type: e.t || "?" });
          }
        }
        cb(recent);
      });
    } catch(err) {
      cb([]);
    }
  }

  // ── Styles ──────────────────────────────────────────────────
  function _ensureStyles() {
    if (document.getElementById("sapPaletteStyles")) return;
    var s = document.createElement("style");
    s.id = "sapPaletteStyles";
    s.textContent = [
      "#sapPaletteBackdrop{position:fixed;inset:0;z-index:" + (ZINDEX - 1) + ";background:rgba(0,0,0,0.45)}",
      "#sapPaletteWrap{position:fixed;top:15vh;left:50%;transform:translateX(-50%);z-index:" + ZINDEX + ";width:580px;max-width:96vw;font-family:system-ui,sans-serif}",
      "#sapPaletteBox{background:#0d1b2a;border:1px solid rgba(59,139,245,0.45);border-radius:12px;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,0.7),0 0 0 1px rgba(59,139,245,0.15)}",
      "#sapPaletteInputRow{display:flex;align-items:center;gap:10px;padding:12px 15px;border-bottom:1px solid rgba(59,139,245,0.15)}",
      "#sapPaletteKbd{font-family:'JetBrains Mono',monospace;font-size:11px;color:#5a8fd4;background:rgba(59,139,245,0.12);border:1px solid rgba(59,139,245,0.25);border-radius:4px;padding:2px 7px;white-space:nowrap;flex-shrink:0}",
      "#sapPaletteInput{flex:1;border:none;outline:none;background:transparent;font-size:14px;color:#ddeeff;font-family:'JetBrains Mono',monospace;caret-color:#3B8BF5}",
      "#sapPaletteInput::placeholder{color:#3a5a78}",
      "#sapPaletteResults{max-height:400px;overflow-y:auto}",
      "#sapPaletteResults::-webkit-scrollbar{width:4px}",
      "#sapPaletteResults::-webkit-scrollbar-track{background:transparent}",
      "#sapPaletteResults::-webkit-scrollbar-thumb{background:rgba(59,139,245,0.3);border-radius:2px}",
      ".sp-section{font-size:10px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#3a5a78;padding:8px 15px 4px}",
      ".sp-item{display:flex;align-items:center;gap:10px;padding:8px 15px;cursor:pointer;border-left:2px solid transparent;transition:background 0.08s}",
      ".sp-item:hover{background:rgba(59,139,245,0.08)}",
      ".sp-item.sp-sel{background:rgba(59,139,245,0.14);border-left-color:#3B8BF5}",
      ".sp-icon{width:30px;height:30px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;background:rgba(59,139,245,0.12);color:#7ec8ff;font-family:monospace}",
      ".sp-icon.sp-icon-mat{font-size:10px;font-weight:700;color:#4ade80;background:rgba(74,222,128,0.1)}",
      ".sp-text{flex:1;min-width:0}",
      ".sp-title{font-size:13px;font-weight:500;color:#ddeeff;line-height:1.25}",
      ".sp-item.sp-sel .sp-title{color:#b8dfff}",
      ".sp-sub{font-size:11px;color:#4a6a8a;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".sp-item.sp-sel .sp-sub{color:#5a8fbf}",
      ".sp-right{flex-shrink:0}",
      ".sp-shortcut{font-family:'JetBrains Mono',monospace;font-size:10px;color:#3a5a78;background:rgba(59,139,245,0.08);border:1px solid rgba(59,139,245,0.2);border-radius:3px;padding:1px 5px}",
      ".sp-tag{font-size:10px;color:#3a5a78;background:rgba(59,139,245,0.08);border:1px solid rgba(59,139,245,0.15);border-radius:3px;padding:1px 6px}",
      ".sp-tag-mat{color:#3a7a5a;background:rgba(74,222,128,0.08);border-color:rgba(74,222,128,0.2)}",
      ".sp-empty{padding:20px 15px;font-size:13px;color:#3a5a78;text-align:center}",
      "#sapPaletteFooter{display:flex;align-items:center;gap:14px;padding:7px 15px;border-top:1px solid rgba(59,139,245,0.1);background:rgba(0,0,0,0.2)}",
      ".sp-hint{display:flex;align-items:center;gap:5px;font-size:11px;color:#3a5a78}",
      ".sp-hint-kbd{font-family:'JetBrains Mono',monospace;font-size:10px;background:rgba(59,139,245,0.1);border:1px solid rgba(59,139,245,0.2);border-radius:3px;padding:1px 5px;color:#5a8fd4}",
      "#sapPaletteContext{font-size:11px;color:#3a5a78;margin-left:auto}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ── Panel-State ─────────────────────────────────────────────
  var _open       = false;
  var _backdrop   = null;
  var _wrap       = null;
  var _input      = null;
  var _results    = null;
  var _selIdx     = 0;
  var _flatItems  = [];   // { el, type, run, label }
  var _recentMatnrs = [];

  // ── Panel öffnen ────────────────────────────────────────────
  function openPalette() {
    if (_open) { closePalette(); return; }
    _open = true;
    _ensureStyles();

    // Backdrop
    _backdrop = document.createElement("div");
    _backdrop.id = "sapPaletteBackdrop";
    _backdrop.addEventListener("click", closePalette);
    document.body.appendChild(_backdrop);

    // Wrapper
    _wrap = document.createElement("div");
    _wrap.id = "sapPaletteWrap";

    var box = document.createElement("div");
    box.id = "sapPaletteBox";

    // Input-Zeile
    var inputRow = document.createElement("div");
    inputRow.id = "sapPaletteInputRow";

    var kbd = document.createElement("span");
    kbd.id = "sapPaletteKbd";
    kbd.textContent = "⌘K";

    _input = document.createElement("input");
    _input.id = "sapPaletteInput";
    _input.setAttribute("placeholder", "Matnr. oder Funktion suchen…");
    _input.setAttribute("autocomplete", "off");
    _input.setAttribute("spellcheck", "false");

    var currentMatnr = _getCurrentMatnr();
    var contextSpan = document.createElement("span");
    contextSpan.id = "sapPaletteContext";
    if (currentMatnr) contextSpan.textContent = "Material: " + currentMatnr;

    inputRow.appendChild(kbd);
    inputRow.appendChild(_input);
    inputRow.appendChild(contextSpan);

    // Ergebnisse
    _results = document.createElement("div");
    _results.id = "sapPaletteResults";

    // Footer
    var footer = document.createElement("div");
    footer.id = "sapPaletteFooter";
    [["↑↓","navigieren"], ["↩","ausführen"], ["Esc","schliessen"]].forEach(function(h) {
      var hint = document.createElement("div");
      hint.className = "sp-hint";
      hint.innerHTML = "<span class='sp-hint-kbd'>" + h[0] + "</span>" + h[1];
      footer.appendChild(hint);
    });

    box.appendChild(inputRow);
    box.appendChild(_results);
    box.appendChild(footer);
    _wrap.appendChild(box);
    document.body.appendChild(_wrap);

    // Events
    _input.addEventListener("input", function() { _render(_input.value); });
    _input.addEventListener("keydown", _onKey);

    // Letzte Materialien laden, dann rendern
    _loadRecentMatnrs(function(recent) {
      _recentMatnrs = recent;
      _render("");
      setTimeout(function() { _input.focus(); }, 50);
    });
  }

  // ── Panel schliessen ────────────────────────────────────────
  function closePalette() {
    if (!_open) return;
    _open = false;
    if (_backdrop) { _backdrop.remove(); _backdrop = null; }
    if (_wrap)     { _wrap.remove();     _wrap     = null; }
    _input = null; _results = null; _flatItems = []; _selIdx = 0;
  }

  // ── Keyboard-Handler ────────────────────────────────────────
  function _onKey(e) {
    if (e.key === "Escape")    { e.preventDefault(); closePalette(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); _moveSel(1);    return; }
    if (e.key === "ArrowUp")   { e.preventDefault(); _moveSel(-1);   return; }
    if (e.key === "Enter")     { e.preventDefault(); _execSel();     return; }
  }

  function _moveSel(dir) {
    _selIdx = Math.max(0, Math.min(_flatItems.length - 1, _selIdx + dir));
    _updateSel();
    // Scroll ins Sichtfeld
    var el = _flatItems[_selIdx] && _flatItems[_selIdx].el;
    if (el) el.scrollIntoView({ block: "nearest" });
  }

  function _updateSel() {
    _flatItems.forEach(function(item, i) {
      item.el.classList.toggle("sp-sel", i === _selIdx);
    });
  }

  function _execSel() {
    var item = _flatItems[_selIdx];
    if (item) { closePalette(); item.run(); }
  }

  // ── Ergebnisse rendern ───────────────────────────────────────
  function _render(q) {
    _results.innerHTML = "";
    _flatItems = [];
    _selIdx = 0;
    var qTrim = q.trim();

    if (_isMatnr(qTrim)) {
      _renderMatnrMode(qTrim);
    } else if (!qTrim) {
      _renderEmpty();
    } else {
      _renderSearch(qTrim);
    }
    _updateSel();
  }

  function _renderEmpty() {
    // Letzte Materialien
    if (_recentMatnrs.length) {
      _addSection("Zuletzt gescannt");
      _recentMatnrs.forEach(function(m) { _addMatnrItem(m, null); });
    }
    // Alle Aktionen
    _addSection("Alle Funktionen");
    ACTIONS.forEach(function(a) { _addActionItem(a, null); });
  }

  function _renderMatnrMode(matnr) {
    // Passende Materialien aus History
    var matches = _recentMatnrs.filter(function(m) { return m.matnr.startsWith(matnr); });
    if (matches.length) {
      _addSection("Materialien");
      matches.forEach(function(m) { _addMatnrItem(m, null); });
    }

    // Aktionen für diese Matnr
    _addSection("Aktionen für " + matnr);
    [
      { id:"open",      icon:"→", title:"In MM03 öffnen",         sub:"Material " + matnr + " anzeigen",          tag:"Navigation" },
      { id:"val-m",     icon:"⊟", title:"Stammdaten prüfen",      sub:"Validierung für " + matnr,                 tag:"Scan" },
      { id:"vollst-m",  icon:"✓", title:"Vollständigkeit prüfen", sub:"StL / AP / FV / Preis für " + matnr,       tag:"Scan" },
      { id:"compare-m", icon:"⇄", title:"Vergleichen",            sub:matnr + " mit anderem Material vergleichen", tag:"Scan" },
    ].forEach(function(a) {
      _addActionItem(a, matnr);
    });
  }

  function _renderSearch(q) {
    var scored = ACTIONS
      .map(function(a) { return { action: a, sc: _score(a, q) }; })
      .filter(function(x) { return x.sc > 0; })
      .sort(function(a, b) { return b.sc - a.sc; });

    if (!scored.length) {
      _results.innerHTML = "<div class='sp-empty'>Keine Ergebnisse für \"" + _esc(q) + "\"</div>";
      return;
    }
    _addSection(scored.length + " Ergebnis" + (scored.length !== 1 ? "se" : ""));
    scored.forEach(function(x) { _addActionItem(x.action, null); });
  }

  // ── Item-Builder ────────────────────────────────────────────
  function _addSection(label) {
    var sec = document.createElement("div");
    sec.className = "sp-section";
    sec.textContent = label;
    _results.appendChild(sec);
  }

  function _addMatnrItem(m, _unused) {
    var el = document.createElement("div");
    el.className = "sp-item";
    el.innerHTML =
      "<div class='sp-icon sp-icon-mat'>" + _esc(m.type) + "</div>" +
      "<div class='sp-text'>" +
        "<div class='sp-title'>" + _esc(m.matnr) + "</div>" +
        "<div class='sp-sub'>" + _esc(m.label || "–") + "</div>" +
      "</div>" +
      "<div class='sp-right'><span class='sp-tag sp-tag-mat'>MM03</span></div>";

    var idx = _flatItems.length;
    var matnr = m.matnr;
    el.addEventListener("mouseenter", function() { _selIdx = idx; _updateSel(); });
    el.addEventListener("click", function() { closePalette(); _openMM03(matnr); });

    _flatItems.push({ el: el, run: function() { _openMM03(matnr); } });
    _results.appendChild(el);
  }

  function _addActionItem(a, matnr) {
    var el = document.createElement("div");
    el.className = "sp-item";
    var rightHtml = a.shortcut
      ? "<span class='sp-shortcut'>" + _esc(a.shortcut) + "</span>"
      : "<span class='sp-tag'>" + _esc(a.tag || "") + "</span>";

    el.innerHTML =
      "<div class='sp-icon'>" + (a.icon || "·") + "</div>" +
      "<div class='sp-text'>" +
        "<div class='sp-title'>" + _esc(a.title) + "</div>" +
        "<div class='sp-sub'>" + _esc(a.sub || "") + "</div>" +
      "</div>" +
      "<div class='sp-right'>" + rightHtml + "</div>";

    var idx = _flatItems.length;
    var runFn = _buildRunFn(a, matnr);
    el.addEventListener("mouseenter", function() { _selIdx = idx; _updateSel(); });
    el.addEventListener("click", function() { closePalette(); runFn(); });

    _flatItems.push({ el: el, run: runFn });
    _results.appendChild(el);
  }

  function _buildRunFn(a, matnr) {
    // Matnr-spezifische Aktionen (id endet auf -m)
    if (a.id === "open")      return function() { _openMM03(matnr); };
    if (a.id === "val-m")     return function() { _openMM03WithScan(matnr); };
    if (a.id === "vollst-m")  return function() { if (window.SAPVollstaendigkeit) window.SAPVollstaendigkeit.openPanel(matnr); };
    if (a.id === "compare-m") return function() { if (window.SAPCompare) { window.SAPCompare.openPanel(); setTimeout(function() { var inp = document.querySelector(".cp-matnr-input"); if (inp) { inp.value = matnr; inp.dispatchEvent(new Event("input",{bubbles:true})); } }, 350); } };
    // Normale Aktion aus ACTIONS-Array
    return function() { a.run(matnr || _getCurrentMatnr()); };
  }

  // ── Navigation Helpers ───────────────────────────────────────
  function _openMM03(matnr) {
    try {
      localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: matnr, ts: Date.now() }));
      localStorage.removeItem("sapBatchQueue");
    } catch(e) {}
    var base = "https://sap.example.com";
    var path = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#Material-display?sap-ui-tech-hint=GUI";
    window.open(base + path, "_blank");
  }

  function _openMM03WithScan(matnr) {
    // Matnr setzen + ExcelOnlyMode=0 damit Scan-Popup erscheint
    try {
      localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: matnr, ts: Date.now() }));
      localStorage.removeItem("sapExcelOnlyMode");
      localStorage.removeItem("sapBatchQueue");
    } catch(e) {}
    var base = "https://sap.example.com";
    var path = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#Material-display?sap-ui-tech-hint=GUI";
    window.open(base + path, "_blank");
  }

  // ── Escape HTML ──────────────────────────────────────────────
  function _esc(s) {
    return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  // ── Globaler Keyboard-Listener: Ctrl+K ───────────────────────
  document.addEventListener("keydown", function(e) {
    // Ctrl+K (Windows/Linux) oder Cmd+K (Mac)
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "k") {
      e.preventDefault();
      e.stopPropagation();
      if (_open) closePalette();
      else openPalette();
    }
    // Esc schliesst auch wenn irgendwo anders fokussiert
    if (e.key === "Escape" && _open) {
      e.preventDefault();
      closePalette();
    }
  }, true);

  // ── Öffentliche API ─────────────────────────────────────────
  window.SAPPalette = {
    open:  openPalette,
    close: closePalette
  };

})();
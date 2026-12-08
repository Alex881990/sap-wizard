// ============================================================
// SAP Wizard - dept-view.js (v5.0)
// Punkt 12: Konsistentes Fiori-Design
// Hilfsfunktionen direkt eingebettet (utils.js entfernt)
// ============================================================
(function () {
  "use strict";
  if (window.__sapDeptViewLoaded) return;
  window.__sapDeptViewLoaded = true;

  // ── Inline-Utilities (ersetzt SAPWizardUtils) ─────────────
  var U = {
    debug: function () {},

    getAllDocs: function () {
      var docs = [document];
      try {
        document.querySelectorAll("iframe").forEach(function (f) {
          try { if (f.contentDocument) docs.push(f.contentDocument); } catch (e) {}
        });
      } catch (e) {}
      return docs;
    },

    createFrame: function (color, tooltipText) {
      color = color || "#00ffff";
      var frame = document.createElement("div");
      frame.className = "sapWizardFrame";
      Object.assign(frame.style, {
        position: "fixed", display: "none",
        zIndex: "2147483647", pointerEvents: "none"
      });
      var svgNS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(svgNS, "svg");
      svg.style.pointerEvents = "none";
      svg.style.filter = "drop-shadow(0 0 6px " + color + ") drop-shadow(0 0 18px " + color + ")";
      var rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("fill", "none");
      rect.setAttribute("stroke", color);
      rect.setAttribute("stroke-width", "3");
      rect.setAttribute("rx", "3");
      rect.setAttribute("ry", "3");
      svg.appendChild(rect);
      frame.appendChild(svg);
      if (tooltipText) {
        var tooltip = document.createElement("div");
        tooltip.className = "sapWizardTooltip";
        tooltip.textContent = tooltipText;
        frame.appendChild(tooltip);
      }
      return frame;
    },

    positionFrame: function (frame, element, iframeOffset) {
      iframeOffset = iframeOffset || { top: 0, left: 0 };
      var r = element.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return false;
      var top  = r.top  + (iframeOffset.top  || 0);
      var left = r.left + (iframeOffset.left || 0);
      Object.assign(frame.style, {
        left: left + "px", top: top + "px",
        width: r.width + "px", height: r.height + "px"
      });
      var svg     = frame.querySelector("svg");
      var svgRect = svg.querySelector("rect");
      svg.setAttribute("width",   r.width);
      svg.setAttribute("height",  r.height);
      svg.setAttribute("viewBox", "0 0 " + r.width + " " + r.height);
      svgRect.setAttribute("x",      "1.5");
      svgRect.setAttribute("y",      "1.5");
      svgRect.setAttribute("width",  Math.max(0, r.width  - 3));
      svgRect.setAttribute("height", Math.max(0, r.height - 3));
      return true;
    },

    findRobust: function (config) {
      // sapPath suche
      if (config.sapPath) {
        var found = null;
        var docs = U.getAllDocs();
        for (var d = 0; d < docs.length; d++) {
          try {
            var els = docs[d].querySelectorAll("[data-hint]");
            var iframeOffset = { top: 0, left: 0 };
            if (d > 0) {
              var iframes = document.querySelectorAll("iframe");
              if (iframes[d - 1]) {
                var ir = iframes[d - 1].getBoundingClientRect();
                iframeOffset = { top: ir.top, left: ir.left };
              }
            }
            for (var i = 0; i < els.length; i++) {
              try {
                var hint = JSON.parse(els[i].getAttribute("data-hint"));
                if (hint && hint.WebAssistant && hint.WebAssistant.id &&
                    hint.WebAssistant.id.id === config.sapPath) {
                  return { element: els[i], iframeOffset: iframeOffset };
                }
              } catch (e) {}
            }
          } catch (e) {}
        }
      }
      // id fallback
      if (config.id) {
        var el = document.getElementById(config.id);
        if (el) return { element: el, iframeOffset: { top: 0, left: 0 } };
      }
      return null;
    }
  };

  var deptViewActive  = false;
  var deptViewFrames  = [];
  var deptLegendBox   = null;
  var deptScrollBound = false;

  function toggleDeptView() {
    if (deptViewActive) { stopDeptView(); } else { startDeptView(); }
  }

  function startDeptView() {
    deptViewActive = true;
    updateDeptButton(true);
    var tabKey  = detectCurrentTab();
    var tabData = (typeof DEPT_FIELDS !== "undefined" && tabKey) ? DEPT_FIELDS[tabKey] : null;
    if (!tabData) {
      showDeptError(
        "Kein Mapping fuer diesen Tab.\n" +
        "Tab erkannt: \"" + (getActiveTabText() || "?") + "\"\n" +
        "Verfuegbar: " + (typeof DEPT_FIELDS !== "undefined" ? Object.keys(DEPT_FIELDS).join(", ") : "-")
      );
      return;
    }
    renderDeptFrames(tabData);
    renderDeptLegend(tabData.tabLabel);
    bindDeptScroll();
  }

  function stopDeptView() {
    deptViewActive = false;
    updateDeptButton(false);
    clearDeptFrames();
    removeDeptLegend();
  }

  // ── Tab-Erkennung ──────────────────────────────────────────
  function detectCurrentTab() {
    if (typeof DEPT_FIELDS === "undefined") return null;
    var keys = Object.keys(DEPT_FIELDS);
    var i, j, f;
    var text = getActiveTabText();
    if (text) {
      for (i = 0; i < keys.length; i++) {
        if (DEPT_FIELDS[keys[i]].tabLabel && text.indexOf(DEPT_FIELDS[keys[i]].tabLabel) !== -1) {
          return keys[i];
        }
      }
    }
    var pageTabp = getTabpFromPage();
    if (pageTabp) {
      for (j = 0; j < keys.length; j++) {
        var fields = DEPT_FIELDS[keys[j]].fields || [];
        for (f = 0; f < fields.length; f++) {
          if (fields[f].sapPath && fields[f].sapPath.indexOf(pageTabp) !== -1) {
            return keys[j];
          }
        }
      }
    }

    var allPaths = getAllUsrPaths();
    if (allPaths.length > 0) {
      for (var k = 0; k < keys.length; k++) {
        var sig = DEPT_FIELDS[keys[k]].tabPathSignature;
        if (!sig) continue;
        for (var p = 0; p < allPaths.length; p++) {
          if (allPaths[p].indexOf(sig) !== -1) return keys[k];
        }
      }
    }

    return null;
  }

  function getActiveTabText() {
    var selectors = [
      "[role='tab'][aria-selected='true']",
      ".lsTab--selected",
      ".lsTabBar .lsTab[tabindex='0']"
    ];
    // Punkt 11: Nutzt U.getAllDocs()
    var docs = U.getAllDocs();
    for (var d = 0; d < docs.length; d++) {
      for (var s = 0; s < selectors.length; s++) {
        try {
          var el = docs[d].querySelector(selectors[s]);
          if (el && el.textContent.trim()) return el.textContent.trim();
        } catch (e) {}
      }
    }
    return null;
  }

  function getAllUsrPaths() {
    var paths = [];
    var docs = U.getAllDocs();
    for (var d = 0; d < docs.length; d++) {
      try {
        var els = docs[d].querySelectorAll("[data-hint]");
        for (var i = 0; i < els.length; i++) {
          try {
            var hint = JSON.parse(els[i].getAttribute("data-hint"));
            var p = hint && hint.WebAssistant && hint.WebAssistant.id && hint.WebAssistant.id.id;
            if (p && p.indexOf("/usr/") !== -1) paths.push(p);
          } catch (e) {}
        }
      } catch (e) {}
    }
    return paths;
  }

  function getTabpFromPage() {
    var docs = U.getAllDocs();
    for (var d = 0; d < docs.length; d++) {
      try {
        var els = docs[d].querySelectorAll("[data-hint]");
        for (var i = 0; i < els.length; i++) {
          try {
            var hint = JSON.parse(els[i].getAttribute("data-hint"));
            var p = hint && hint.WebAssistant && hint.WebAssistant.id && hint.WebAssistant.id.id;
            if (p && p.indexOf("/usr/") !== -1) {
              var m = p.match(/tabpSP[A-Z0-9]+/);
              if (m) return m[0];
            }
          } catch (e) {}
        }
      } catch (e) {}
    }
    return null;
  }

  // ── Frames ─────────────────────────────────────────────────
  function renderDeptFrames(tabData) {
    clearDeptFrames();
    var fields = tabData.fields || [];
    for (var i = 0; i < fields.length; i++) {
      var feld    = fields[i];
      var deptDef = (typeof DEPT_COLORS !== "undefined") ? DEPT_COLORS[feld.dept] : null;
      if (!deptDef) continue;
      // Punkt 11: U.createFrame + U.findRobust + U.positionFrame
      var frame = U.createFrame(deptDef.color, feld.name + " → " + deptDef.label);
      document.body.appendChild(frame);
      var result = U.findRobust(feld);
      if (!result) { frame.remove(); continue; }
      var ok = U.positionFrame(frame, result.element, result.iframeOffset);
      if (!ok) { frame.remove(); continue; }
      frame.style.display       = "block";
      frame.style.pointerEvents = "none";
      deptViewFrames.push({ frame: frame, feld: feld });
    }
    if (tabData.dynamicPattern) {
      renderDynamicFrames(tabData.dynamicPattern);
    }

    U.debug("[DeptView] " + deptViewFrames.length + "/" + fields.length + " Felder markiert");
  }

  function renderDynamicFrames(pattern) {
    var deptDef = (typeof DEPT_COLORS !== "undefined") ? DEPT_COLORS["NA"] : null;
    if (!deptDef) return;
    var docs = U.getAllDocs();
    for (var d = 0; d < docs.length; d++) {
      try {
        var els = docs[d].querySelectorAll("[data-hint]");
        var iframeOffset = { top: 0, left: 0 };
        if (d > 0) {
          var iframes = document.querySelectorAll("iframe");
          if (iframes[d - 1]) {
            var ir = iframes[d - 1].getBoundingClientRect();
            iframeOffset = { top: ir.top, left: ir.left };
          }
        }
        for (var i = 0; i < els.length; i++) {
          try {
            var hint = JSON.parse(els[i].getAttribute("data-hint"));
            var p = hint && hint.WebAssistant && hint.WebAssistant.id && hint.WebAssistant.id.id;
            if (!p || p.indexOf(pattern) === -1) continue;
            var name = "";
            var td = els[i].closest("td");
            if (td && td.previousElementSibling) name = td.previousElementSibling.textContent.trim();
            if (!name) name = els[i].getAttribute("title") || "Merkmal";
            var frame = U.createFrame(deptDef.color, name + " → " + deptDef.label);
            document.body.appendChild(frame);
            var ok = U.positionFrame(frame, els[i], iframeOffset);
            if (!ok) { frame.remove(); continue; }
            frame.style.display       = "block";
            frame.style.pointerEvents = "none";
            deptViewFrames.push({ frame: frame, feld: { sapPath: p, dept: "NA" } });
          } catch (e) {}
        }
      } catch (e) {}
    }
  }

  var _deptRafPending = false;
  function repositionDeptFrames() {
    if (_deptRafPending) return;
    _deptRafPending = true;
    requestAnimationFrame(function () {
      _deptRafPending = false;
      for (var i = 0; i < deptViewFrames.length; i++) {
        var result = U.findRobust(deptViewFrames[i].feld);
        if (!result) continue;
        U.positionFrame(deptViewFrames[i].frame, result.element, result.iframeOffset);
      }
    });
  }

  function bindDeptScroll() {
    if (deptScrollBound) return;
    deptScrollBound = true;
    document.addEventListener("scroll", repositionDeptFrames, true);
    window.addEventListener("resize", repositionDeptFrames);
    var docs = U.getAllDocs();
    for (var d = 1; d < docs.length; d++) {
      try { docs[d].addEventListener("scroll", repositionDeptFrames, true); } catch (e) {}
    }
  }

  function clearDeptFrames() {
    for (var i = 0; i < deptViewFrames.length; i++) { deptViewFrames[i].frame.remove(); }
    deptViewFrames = [];
  }

  // ── Legende mit Filter (Punkt 12: Fiori-Design) ──────────
  var deptFilter = {};

  function renderDeptLegend(tabLabel) {
    removeDeptLegend();
    deptLegendBox = document.createElement("div");
    Object.assign(deptLegendBox.style, {
      position: "fixed", bottom: "20px", right: "20px",
      // Punkt 12: Fiori Shell-ähnlich
      background: "#354a5f", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: "6px", padding: "12px 16px", zIndex: "2147483646",
      fontFamily: "'72', 'Inter', 'Helvetica Neue', Arial, sans-serif",
      fontSize: "12px", color: "#fff",
      boxShadow: "0 4px 16px rgba(0,0,0,0.3)", minWidth: "200px", maxHeight: "80vh",
      overflowY: "auto"
    });

    var title = document.createElement("div");
    Object.assign(title.style, {
      fontWeight: "bold", fontSize: "11px", color: "rgba(255,255,255,0.6)",
      marginBottom: "10px", letterSpacing: "0.5px", textTransform: "uppercase"
    });
    title.textContent = "Feldverantwortung – " + tabLabel;
    deptLegendBox.appendChild(title);

    // Filter-Sektion
    var filterSection = document.createElement("div");
    Object.assign(filterSection.style, {
      borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "8px", marginBottom: "8px"
    });

    if (typeof DEPT_COLORS !== "undefined") {
      var keys = Object.keys(DEPT_COLORS);
      var deptCounts = {};

      for (var i = 0; i < keys.length; i++) { deptCounts[keys[i]] = 0; }
      for (var j = 0; j < deptViewFrames.length; j++) {
        var dept = deptViewFrames[j].feld.dept;
        if (deptCounts[dept] !== undefined) deptCounts[dept]++;
      }

      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        var count = deptCounts[key];
        if (count === 0) continue;

        if (deptFilter[key] === undefined) deptFilter[key] = true;

        var checkboxRow = document.createElement("div");
        Object.assign(checkboxRow.style, {
          display: "flex", alignItems: "center", gap: "8px", marginBottom: "5px", cursor: "pointer"
        });

        var checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = deptFilter[key];
        Object.assign(checkbox.style, {
          width: "14px", height: "14px", cursor: "pointer", accentColor: DEPT_COLORS[key].color
        });
        checkbox.deptKey = key;

        checkbox.addEventListener("change", function () {
          deptFilter[this.deptKey] = this.checked;
          updateDeptFrameVisibility();
        });

        var dot = document.createElement("div");
        Object.assign(dot.style, {
          width: "10px", height: "10px", borderRadius: "2px",
          background: DEPT_COLORS[key].color, boxShadow: "0 0 4px " + DEPT_COLORS[key].color,
          flexShrink: "0"
        });

        var lbl = document.createElement("span");
        Object.assign(lbl.style, {
          color: DEPT_COLORS[key].color, fontWeight: "500", fontSize: "11px", flex: "1"
        });
        lbl.textContent = DEPT_COLORS[key].label + " (" + count + ")";

        checkboxRow.appendChild(checkbox);
        checkboxRow.appendChild(dot);
        checkboxRow.appendChild(lbl);
        filterSection.appendChild(checkboxRow);
      }
    }

    deptLegendBox.appendChild(filterSection);

    // Export Button
    var exportBtn = document.createElement("button");
    Object.assign(exportBtn.style, {
      marginTop: "8px", width: "100%",
      background: "rgba(16, 126, 62, 0.2)",
      border: "1px solid rgba(16, 126, 62, 0.4)", color: "#69f0ae", borderRadius: "4px",
      padding: "6px", cursor: "pointer", fontSize: "11px", fontWeight: "600",
      fontFamily: "inherit"
    });
    exportBtn.textContent = "⬇ Als CSV herunterladen";
    exportBtn.addEventListener("click", function () { exportToCSV(tabLabel); });
    deptLegendBox.appendChild(exportBtn);

    // Schliessen Button
    var closeBtn = document.createElement("button");
    Object.assign(closeBtn.style, {
      marginTop: "4px", width: "100%",
      background: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.6)",
      borderRadius: "4px", padding: "6px", cursor: "pointer", fontSize: "11px",
      fontFamily: "inherit"
    });
    closeBtn.textContent = "✕ Schliessen";
    closeBtn.addEventListener("click", stopDeptView);
    deptLegendBox.appendChild(closeBtn);
    document.body.appendChild(deptLegendBox);
  }

  function updateDeptFrameVisibility() {
    for (var i = 0; i < deptViewFrames.length; i++) {
      var dept = deptViewFrames[i].feld.dept;
      var shouldShow = deptFilter[dept] !== false;
      deptViewFrames[i].frame.style.display = shouldShow ? "block" : "none";
    }
  }

  function removeDeptLegend() {
    if (deptLegendBox) { deptLegendBox.remove(); deptLegendBox = null; }
  }

  // ── CSV Export ─────────────────────────────────────────────
  function exportToCSV(activeTabLabel) {
    if (typeof DEPT_FIELDS === "undefined") return;
    var sep   = ";";
    var lines = [];
    lines.push(["Tab", "Feldname", "Abteilung", "SAP Feldname"].join(sep));

    var tabKeys = Object.keys(DEPT_FIELDS);
    for (var t = 0; t < tabKeys.length; t++) {
      var tabData = DEPT_FIELDS[tabKeys[t]];
      var fields  = tabData.fields || [];
      for (var f = 0; f < fields.length; f++) {
        var feld     = fields[f];
        var deptDef  = (typeof DEPT_COLORS !== "undefined" && feld.dept) ? DEPT_COLORS[feld.dept] : null;
        var deptLabel = deptDef ? deptDef.label : (feld.dept || "");
        var sapField  = "";
        if (feld.sapPath) {
          var parts = feld.sapPath.split("/");
          sapField = parts[parts.length - 1];
        }
        lines.push([
          escCSV(tabData.tabLabel || tabKeys[t]),
          escCSV(feld.name || ""),
          escCSV(deptLabel),
          escCSV(sapField)
        ].join(sep));
      }
    }

    var csv  = "\uFEFF" + lines.join("\r\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url  = URL.createObjectURL(blob);
    var a    = document.createElement("a");
    a.href     = url;
    a.download = "SAP_Feldverantwortung.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function escCSV(val) {
    var s = String(val || "");
    if (s.indexOf(";") !== -1 || s.indexOf('"') !== -1 || s.indexOf("\n") !== -1) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  // ── Button-State (Punkt 12: Fiori-Farben) ─────────────────
  function updateDeptButton(active) {
    var btn = document.getElementById("wizardDeptBtn");
    if (!btn) return;
    // New design: use sw-active class, don't override background/textContent
    var titleEl = btn.querySelector(".sw-item-title");
    if (active) {
      btn.classList.add("sw-active");
      btn.style.background = "";
      btn.style.boxShadow  = "";
      btn.style.outline    = "";
      if (titleEl) titleEl.textContent = "Verantwortlichkeiten ●";
    } else {
      btn.classList.remove("sw-active");
      btn.style.background = "";
      btn.style.boxShadow  = "";
      btn.style.outline    = "";
      if (titleEl) titleEl.textContent = "Verantwortlichkeiten";
    }
  }

  // ── Fehleranzeige ──────────────────────────────────────────
  function showDeptError(msg) {
    removeDeptLegend();
    deptLegendBox = document.createElement("div");
    Object.assign(deptLegendBox.style, {
      position: "fixed", bottom: "20px", right: "20px",
      background: "#354a5f", border: "1px solid #e74c3c",
      borderRadius: "6px", padding: "12px 16px", zIndex: "2147483646",
      fontFamily: "'72', 'Inter', 'Helvetica Neue', Arial, sans-serif",
      fontSize: "12px", color: "#ff8a80", maxWidth: "280px"
    });
    deptLegendBox.innerHTML =
      "<strong>⚠ Feldverantwortung</strong><br><br>" +
      msg.replace(/\n/g, "<br>") +
      "<br><br><button id='deptErrClose' style='background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);" +
      "color:rgba(255,255,255,0.6);border-radius:4px;padding:6px 12px;cursor:pointer;font-size:11px;font-family:inherit;'>" +
      "Schliessen</button>";
    document.body.appendChild(deptLegendBox);
    var btn = document.getElementById("deptErrClose");
    if (btn) btn.addEventListener("click", stopDeptView);
  }

  // ── Export ─────────────────────────────────────────────────
  window.toggleDeptView = toggleDeptView;

}());
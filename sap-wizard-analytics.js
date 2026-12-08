// ============================================================ (v5.1)
// SAP Wizard – sap-wizard-analytics.js
// Datenquelle: ausschliesslich COMPARE-Scan (~200 Felder pro Material)
// Speichert alle befüllten Felder in chrome.storage.local (unlimitedStorage)
// ============================================================

(function () {
  if (window.__sapAnalyticsLoaded) return;
  window.__sapAnalyticsLoaded = true;

  var STORE_KEY   = "sapAnalyticsStore";
  var MAX_ENTRIES = 30000;
  var PAGE_SIZE   = 50;

  // ── Materialart aus Nummernkreis ──────────────────────────
  function _matType(matnr) {
    if (!matnr) return "?";
    var n = String(matnr).trim();
    if (/^10[0-9]{6}$/.test(n))       return "FERT";
    if (/^15[0-9]{6}$/.test(n))       return "BM";
    if (/^20[0-9]{6}$/.test(n))       return "HALB";
    if (/^[35][05][0-9]{6}$/.test(n)) return "VERP";
    if (/^4[05][0-9]{6}$/.test(n))    return "ROH";
    if (/^60[0-9]{6}$/.test(n))       return "ZUKAUF";
    if (/^65[0-9]{6}$/.test(n))       return "WKZG";
    if (/^70[0-9]{6}$/.test(n))       return "ROHM";
    if (/^75[0-9]{6}$/.test(n))       return "ZUKAUF";
    if (/^M/i.test(n))                return "MISCH";
    return "?";
  }

  // ── Storage ───────────────────────────────────────────────
  function _load(cb) {
    chrome.storage.local.get(STORE_KEY, function (res) {
      cb((res && res[STORE_KEY]) ? res[STORE_KEY] : []);
    });
  }
  function _save(entries, cb) {
    var obj = {};
    obj[STORE_KEY] = entries;
    chrome.storage.local.set(obj, cb || function () {});
  }

  // ── record() – serialisierte Queue gegen Race Conditions ──
  // fieldMap: { anyKey: { name: "Feldname", val: "Wert" } }
  // Gleiche Matnr+Werk: Felder werden gemergt
  var _recordBusy = false;
  var _recordQueue = [];

  function _flushQueue() {
    if (_recordBusy || _recordQueue.length === 0) return;
    _recordBusy = true;
    var entry = _recordQueue.shift();
    _load(function (entries) {
      var idx = -1;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].m === entry.m && entries[i].w === entry.w) { idx = i; break; }
      }
      if (idx !== -1) {
        var ex = entries[idx];
        ex.ts = entry.ts;
        if (entry.d) ex.d = entry.d;
        if (!ex.f) ex.f = {};
        Object.keys(entry.f).forEach(function (k) { ex.f[k] = entry.f[k]; });
        // Bereinigung: alle false-Werte aus dem gespeicherten Eintrag entfernen
        Object.keys(ex.f).forEach(function (k) { if (ex.f[k] === "false") delete ex.f[k]; });
        entries[idx] = ex;
      } else {
        // Bereinigung: false-Werte auch bei neuen Einträgen entfernen
        Object.keys(entry.f).forEach(function (k) { if (entry.f[k] === "false") delete entry.f[k]; });
        entries.unshift(entry);
        if (entries.length > MAX_ENTRIES) entries = entries.slice(0, MAX_ENTRIES);
      }
      _save(entries, function () {
        _recordBusy = false;
        _flushQueue();
      });
    });
  }

  function record(matnr, fieldMap, dauer, werk) {
    if (!matnr) return;
    var entry = {
      m:  String(matnr).trim(),
      t:  _matType(matnr),
      w:  werk  || "?",
      ts: Date.now(),
      d:  dauer || null,
      f:  {}
    };

    if (fieldMap) {
      Object.keys(fieldMap).forEach(function (k) {
        var f = fieldMap[k];
        if (!f) return;
        var name = (f.name !== undefined) ? String(f.name).trim() : k;
        var val  = (f.val  !== undefined && f.val !== null) ? String(f.val).trim() : "";
        if (val !== "" && val !== "0" && val !== "0,000" && val !== "0.000" && val !== "false") {
          entry.f[name] = val;
        }
      });
    }

    _recordQueue.push(entry);
    _flushQueue();
  }

  window.SAPAnalytics = window.SAPAnalytics || {};
  window.SAPAnalytics.record = record;

  // ── Panel ─────────────────────────────────────────────────
  var _currentFilter = "Alle";
  var _currentWerk   = "Alle";
  var _currentPage   = 0;
  var _allEntries    = [];

  function openPanel() {
    if (document.getElementById("sapAnalyticsPanel")) {
      document.getElementById("sapAnalyticsPanel").remove();
      return;
    }
    _ensureStyles();
    _load(function (entries) { _buildPanel(entries); });
  }

  function _buildPanel(entries) {
    _allEntries  = entries;
    _currentPage = 0;

    var panel = document.createElement("div");
    panel.id = "sapAnalyticsPanel";
    panel.style.cssText = [
      "position:fixed","top:50px","left:50%","transform:translateX(-50%)",
      "width:900px","min-width:600px","max-width:99vw",
      "max-height:90vh","display:flex","flex-direction:column",
      "background:linear-gradient(160deg,#080f1e 0%,#0b1a30 60%,#060d1a 100%)",
      "border:1.5px solid rgba(59,139,245,0.35)","border-radius:14px",
      "box-shadow:0 0 40px rgba(59,139,245,0.12),0 20px 60px rgba(0,0,0,0.8)",
      "z-index:2147483647","font-family:system-ui,sans-serif","font-size:13px",
      "color:#c8f0ff","overflow:hidden"
    ].join(";");

    // Header
    var hdr = document.createElement("div");
    hdr.style.cssText = "display:flex;align-items:center;gap:10px;padding:12px 16px;background:rgba(59,139,245,0.08);border-bottom:1px solid rgba(59,139,245,0.15);flex-shrink:0";

    var title = document.createElement("span");
    title.style.cssText = "font-size:14px;font-weight:700;color:#7ec8ff;letter-spacing:0.04em;flex:1";
    title.textContent = "\u25ce SAP Analytics";

    var exportBtn = document.createElement("button");
    exportBtn.textContent = "\u2b07 Export .js";
    exportBtn.style.cssText = "font-size:11px;padding:4px 12px;border-radius:6px;border:1px solid rgba(59,139,245,0.4);background:rgba(59,139,245,0.12);color:#7ec8ff;cursor:pointer;font-weight:600";
    exportBtn.onmouseenter = function () { this.style.background = "rgba(59,139,245,0.25)"; };
    exportBtn.onmouseleave = function () { this.style.background = "rgba(59,139,245,0.12)"; };
    exportBtn.onclick = function () { _exportJs(_allEntries); };

    var clearBtn = document.createElement("button");
    clearBtn.textContent = "Leeren";
    clearBtn.style.cssText = "font-size:11px;padding:4px 10px;border-radius:6px;border:1px solid rgba(239,68,68,0.3);background:rgba(239,68,68,0.08);color:#f87171;cursor:pointer";
    clearBtn.onclick = function () {
      if (!confirm("Alle " + _allEntries.length + " Analytics-Eintr\u00e4ge l\u00f6schen?")) return;
      _save([]); _allEntries = []; _refresh(panel);
    };

    var closeBtn = document.createElement("button");
    closeBtn.textContent = "\u2715";
    closeBtn.style.cssText = "font-size:14px;padding:2px 8px;border:none;background:none;color:#556;cursor:pointer";
    closeBtn.onmouseenter = function () { this.style.color = "#aaa"; };
    closeBtn.onmouseleave = function () { this.style.color = "#556"; };
    closeBtn.onclick = function () { panel.remove(); };

    hdr.appendChild(title); hdr.appendChild(exportBtn);
    hdr.appendChild(clearBtn); hdr.appendChild(closeBtn);
    panel.appendChild(hdr);

    // KPI Bar
    var kpiBar = document.createElement("div");
    kpiBar.id = "sapAnalyticsKpi";
    kpiBar.style.cssText = "display:flex;gap:0;border-bottom:1px solid rgba(59,139,245,0.1);flex-shrink:0";
    panel.appendChild(kpiBar);

    // Filter Bar
    var filterBar = document.createElement("div");
    filterBar.style.cssText = "display:flex;align-items:center;gap:6px;padding:8px 14px;border-bottom:1px solid rgba(59,139,245,0.1);flex-wrap:wrap;flex-shrink:0";

    var typeLabel = document.createElement("span");
    typeLabel.style.cssText = "font-size:10px;color:#3a5a78;margin-right:2px";
    typeLabel.textContent = "Typ:";
    filterBar.appendChild(typeLabel);

    ["Alle","FERT","HALB","ROH","ROHM","VERP","WKZG","BM","MISCH","ZUKAUF"].forEach(function (t) {
      var btn = document.createElement("button");
      btn.textContent = t; btn.dataset.type = t;
      btn.style.cssText = _fBtnStyle(t === _currentFilter, false);
      btn.onclick = function () {
        _currentFilter = t; _currentPage = 0;
        filterBar.querySelectorAll("button[data-type]").forEach(function (b) {
          b.style.cssText = _fBtnStyle(b.dataset.type === t, false);
        });
        _refresh(panel);
      };
      filterBar.appendChild(btn);
    });

    var sep = document.createElement("span");
    sep.style.cssText = "color:#1a2d50;margin:0 4px"; sep.textContent = "|";
    filterBar.appendChild(sep);

    var werkLabel = document.createElement("span");
    werkLabel.style.cssText = "font-size:10px;color:#3a5a78;margin-right:2px";
    werkLabel.textContent = "Werk:";
    filterBar.appendChild(werkLabel);

    ["Alle","1000","2000"].forEach(function (w) {
      var btn = document.createElement("button");
      btn.textContent = w; btn.dataset.werk = w;
      btn.style.cssText = _fBtnStyle(w === _currentWerk, true);
      btn.onclick = function () {
        _currentWerk = w; _currentPage = 0;
        filterBar.querySelectorAll("button[data-werk]").forEach(function (b) {
          b.style.cssText = _fBtnStyle(b.dataset.werk === w, true);
        });
        _refresh(panel);
      };
      filterBar.appendChild(btn);
    });

    panel.appendChild(filterBar);

    var body = document.createElement("div");
    body.id = "sapAnalyticsBody";
    body.style.cssText = "flex:1;overflow-y:auto;min-height:0";
    panel.appendChild(body);

    var foot = document.createElement("div");
    foot.id = "sapAnalyticsFooter";
    foot.style.cssText = "display:flex;align-items:center;justify-content:center;gap:10px;padding:8px 14px;border-top:1px solid rgba(59,139,245,0.1);flex-shrink:0";
    panel.appendChild(foot);

    document.body.appendChild(panel);
    if (typeof makeDraggable === "function") makeDraggable(panel, hdr);
    _refresh(panel);
  }

  function _fBtnStyle(active, green) {
    var bg  = green ? "rgba(62,200,150,0.2)"  : "rgba(59,139,245,0.3)";
    var col = green ? "#3ec896"               : "#7ec8ff";
    return "font-size:11px;padding:3px 10px;border-radius:12px;border:1px solid rgba(59,139,245,0.25);background:" +
      (active ? bg : "transparent") + ";color:" + (active ? col : "#4a7a9b") + ";cursor:pointer";
  }

  // ── Refresh ───────────────────────────────────────────────
  function _refresh(panel) {
    var filtered = _allEntries.filter(function (e) {
      return (_currentFilter === "Alle" || e.t === _currentFilter) &&
             (_currentWerk   === "Alle" || e.w === _currentWerk);
    });
    _renderKpis(panel, filtered);
    _renderTable(panel, filtered);
    _renderPagination(panel, filtered);
  }

  // ── KPIs ──────────────────────────────────────────────────
  function _renderKpis(panel, filtered) {
    var bar = panel.querySelector("#sapAnalyticsKpi");
    if (!bar) return;
    bar.innerHTML = "";
    var total    = filtered.length;
    var mitDauer = filtered.filter(function (e) { return e.d; });
    var avgDauer = mitDauer.length
      ? Math.round(mitDauer.reduce(function (s, e) { return s + e.d; }, 0) / mitDauer.length)
      : null;
    var heute = filtered.filter(function (e) {
      var d = new Date(e.ts), n = new Date();
      return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
    }).length;
    var avgFelder = total
      ? Math.round(filtered.reduce(function (s, e) { return s + Object.keys(e.f || {}).length; }, 0) / total)
      : 0;
    [
      { val: total,    lbl: "Materialien gesamt" },
      { val: avgDauer !== null ? _fmtDauer(avgDauer) : "\u2013", lbl: "\u00d8 Scan-Dauer" },
      { val: heute,    lbl: "Heute gescannt" },
      { val: avgFelder + " Felder", lbl: "\u00d8 Felder / Material" }
    ].forEach(function (k) {
      var box = document.createElement("div");
      box.style.cssText = "flex:1;padding:10px 14px;border-right:1px solid rgba(59,139,245,0.08)";
      box.innerHTML =
        "<div style='font-size:18px;font-weight:700;color:#7ec8ff'>" + k.val + "</div>" +
        "<div style='font-size:10px;color:#3a5a78;margin-top:2px'>" + k.lbl + "</div>";
      bar.appendChild(box);
    });
  }

  // ── Tabelle ───────────────────────────────────────────────
  function _renderTable(panel, filtered) {
    var body = panel.querySelector("#sapAnalyticsBody");
    if (!body) return;
    body.innerHTML = "";

    if (filtered.length === 0) {
      body.innerHTML = "<div style='padding:30px;text-align:center;color:#3a5a78;font-size:13px'>Keine Eintr\u00e4ge. Starte einen Compare-Scan um Daten zu sammeln.</div>";
      return;
    }

    var start = _currentPage * PAGE_SIZE;
    var page  = filtered.slice(start, start + PAGE_SIZE);

    var tbl = document.createElement("table");
    tbl.style.cssText = "width:100%;border-collapse:collapse;font-size:12px";

    var thead = document.createElement("thead");
    thead.innerHTML =
      "<tr style='background:rgba(59,139,245,0.08);position:sticky;top:0'>" +
      "<th style='width:16px;padding:7px 6px'></th>" +
      _th("Matnr") + _th("Typ") + _th("Werk") +
      _th("Felder") + _th("Kurztext") + _th("Dauer") + _th("Datum") +
      "</tr>";
    tbl.appendChild(thead);

    var tbody = document.createElement("tbody");
    page.forEach(function (e, i) {
      var fields    = e.f || {};
      var fieldKeys = Object.keys(fields);
      var kurztext  = fields["Materialkurztext"] || fields["Bezeichnung"] || "\u2013";
      var bgBase    = i % 2 === 0 ? "rgba(255,255,255,0.015)" : "";

      var tr = document.createElement("tr");
      tr.style.cssText = "border-bottom:1px solid rgba(59,139,245,0.06);cursor:pointer;" + bgBase;
      tr.onmouseenter = function () { this.style.background = "rgba(59,139,245,0.08)"; };
      tr.onmouseleave = function () { this.style.background = bgBase; };
      // Hauptzeile via DOM (nicht innerHTML) damit Badges korrekt rendern
      function _makeTd(val, color, mono) {
        var td = document.createElement("td");
        td.style.cssText = "padding:6px 10px;white-space:nowrap;" +
          (color ? "color:" + color + ";" : "color:#8ab;") +
          (mono  ? "font-family:monospace;font-weight:700;" : "");
        td.textContent = (val != null) ? String(val) : "\u2013";
        return td;
      }

      var tdArrow = document.createElement("td");
      tdArrow.style.cssText = "padding:6px 6px;color:#3a5a78;font-size:10px;width:16px";
      tdArrow.textContent = "\u25b6";

      var tdMatnr = _makeTd(e.m, "#4fc3f7", true);

      var tdTyp = document.createElement("td");
      tdTyp.style.cssText = "padding:6px 10px;white-space:nowrap";
      var badge = document.createElement("span");
      var colors = { FERT:"#3B8BF5",HALB:"#a78bfa",ROH:"#f59e0b",ROHM:"#fb923c",
        VERP:"#34d399",WKZG:"#f472b6",BM:"#60a5fa",MISCH:"#94a3b8",ZUKAUF:"#e879f9" };
      var bc = colors[e.t] || "#556";
      badge.style.cssText = "font-size:10px;padding:1px 7px;border-radius:8px;" +
        "background:" + bc + "22;color:" + bc + ";border:1px solid " + bc + "55";
      badge.textContent = e.t || "?";
      tdTyp.appendChild(badge);

      var tdWerk  = _makeTd(e.w, "#3ec896");
      var tdFelder = _makeTd(fieldKeys.length + " Felder", "#4a7a9b");

      var tdKurz = document.createElement("td");
      tdKurz.style.cssText = "padding:6px 10px;color:#8ab;font-size:11px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
      tdKurz.textContent = kurztext;
      tdKurz.title = kurztext;

      var tdDauer = _makeTd(e.d != null ? _fmtDauer(e.d) : "\u2013");
      var tdDatum = _makeTd(_fmtDate(e.ts));

      [tdArrow, tdMatnr, tdTyp, tdWerk, tdFelder, tdKurz, tdDauer, tdDatum].forEach(function(td) {
        tr.appendChild(td);
      });

      var trDetail = document.createElement("tr");
      trDetail.style.display = "none";
      var tdDetail = document.createElement("td");
      tdDetail.colSpan = 8;
      tdDetail.style.cssText = "padding:0 10px 10px 28px;background:rgba(0,0,0,0.25)";

      if (fieldKeys.length > 0) {
        var sorted = fieldKeys.slice().sort(function (a, b) { return a.localeCompare(b, "de"); });
        var innerTbl = document.createElement("table");
        innerTbl.style.cssText = "width:100%;border-collapse:collapse;font-size:11px;margin-top:6px";
        var cols = 3;
        for (var r = 0; r < Math.ceil(sorted.length / cols); r++) {
          var row = document.createElement("tr");
          for (var c = 0; c < cols; c++) {
            var fi = r * cols + c;
            var tn = document.createElement("td");
            tn.style.cssText = "padding:2px 6px 2px 0;color:#3a5a78;width:18%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:130px";
            var tv = document.createElement("td");
            tv.style.cssText = "padding:2px 14px 2px 0;color:#9dbdd4;font-family:monospace;width:15%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:120px";
            if (fi < sorted.length) {
              tn.textContent = sorted[fi]; tn.title = sorted[fi];
              tv.textContent = fields[sorted[fi]]; tv.title = fields[sorted[fi]];
            }
            row.appendChild(tn); row.appendChild(tv);
          }
          innerTbl.appendChild(row);
        }
        tdDetail.appendChild(innerTbl);
      }
      trDetail.appendChild(tdDetail);

      var open = false;
      tr.addEventListener("click", function () {
        open = !open;
        trDetail.style.display = open ? "table-row" : "none";
        tr.cells[0].textContent = open ? "\u25bc" : "\u25b6";
      });

      tbody.appendChild(tr); tbody.appendChild(trDetail);
    });
    tbl.appendChild(tbody);
    body.appendChild(tbl);
  }

  // ── Pagination ────────────────────────────────────────────
  function _renderPagination(panel, filtered) {
    var foot = panel.querySelector("#sapAnalyticsFooter");
    if (!foot) return;
    foot.innerHTML = "";
    var totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    if (totalPages <= 1) return;

    var prevBtn = document.createElement("button");
    prevBtn.textContent = "\u2190";
    prevBtn.style.cssText = "font-size:13px;padding:3px 10px;border-radius:6px;border:1px solid rgba(59,139,245,0.25);background:transparent;color:#4a7a9b;cursor:pointer";
    prevBtn.disabled = _currentPage === 0;
    prevBtn.onclick = function () { if (_currentPage > 0) { _currentPage--; _refresh(panel); } };

    var info = document.createElement("span");
    info.style.cssText = "font-size:11px;color:#3a5a78";
    info.textContent = "Seite " + (_currentPage + 1) + " / " + totalPages + "  (" + filtered.length + " Materialien)";

    var nextBtn = document.createElement("button");
    nextBtn.textContent = "\u2192";
    nextBtn.style.cssText = "font-size:13px;padding:3px 10px;border-radius:6px;border:1px solid rgba(59,139,245,0.25);background:transparent;color:#4a7a9b;cursor:pointer";
    nextBtn.disabled = _currentPage >= totalPages - 1;
    nextBtn.onclick = function () { if (_currentPage < totalPages - 1) { _currentPage++; _refresh(panel); } };

    foot.appendChild(prevBtn); foot.appendChild(info); foot.appendChild(nextBtn);
  }

  // ── Export ────────────────────────────────────────────────
  function _exportJs(entries) {
    var ts = new Date().toISOString().slice(0, 10);
    var js = "// SAP Wizard \u2013 Analytics Export\n// Exportiert: " + ts +
      "\n// Eintr\u00e4ge: " + entries.length + "\n\nvar SAP_MATERIAL_DB = " +
      JSON.stringify(entries, null, 2) + ";\n";
    var blob = new Blob([js], { type: "text/javascript" });
    var url  = URL.createObjectURL(blob);
    var a    = document.createElement("a");
    a.href = url; a.download = "sap-analytics-export-" + ts + ".js"; a.click();
    URL.revokeObjectURL(url);
  }

  // ── Styles ────────────────────────────────────────────────
  function _ensureStyles() {
    if (document.getElementById("sapAnalyticsStyles")) return;
    var s = document.createElement("style");
    s.id = "sapAnalyticsStyles";
    s.textContent =
      "#sapAnalyticsPanel button:disabled{opacity:0.3;cursor:default}" +
      "#sapAnalyticsBody::-webkit-scrollbar{width:5px}" +
      "#sapAnalyticsBody::-webkit-scrollbar-track{background:transparent}" +
      "#sapAnalyticsBody::-webkit-scrollbar-thumb{background:rgba(59,139,245,0.3);border-radius:3px}";
    document.head.appendChild(s);
  }

  // ── Helpers ───────────────────────────────────────────────
  function _th(t) {
    return "<th style='padding:7px 10px;text-align:left;font-size:10px;color:#3a5a78;font-weight:600;letter-spacing:0.04em;white-space:nowrap'>" + t + "</th>";
  }
  function _td(val, color, mono) {
    return "<td style='padding:6px 10px;white-space:nowrap;" +
      (color ? "color:" + color + ";" : "color:#8ab;") +
      (mono  ? "font-family:monospace;font-weight:700;" : "") +
      "'>" + (val != null ? _esc(String(val)) : "\u2013") + "</td>";
  }
  function _typeBadge(t) {
    var colors = { FERT:"#3B8BF5",HALB:"#a78bfa",ROH:"#f59e0b",ROHM:"#fb923c",
      VERP:"#34d399",WKZG:"#f472b6",BM:"#60a5fa",MISCH:"#94a3b8",ZUKAUF:"#e879f9" };
    var c = colors[t] || "#556";
    return "<span style='font-size:10px;padding:1px 7px;border-radius:8px;background:" +
      c + "22;color:" + c + ";border:1px solid " + c + "44'>" + (t || "?") + "</span>";
  }
  function _fmtDauer(sec) {
    if (!sec) return "\u2013";
    var m = Math.floor(sec / 60), s = sec % 60;
    return m > 0 ? m + "m " + s + "s" : s + "s";
  }
  function _fmtDate(ts) {
    if (!ts) return "\u2013";
    var d = new Date(ts);
    return d.getDate() + "." + (d.getMonth() + 1) + "." + String(d.getFullYear()).slice(2) +
      " " + String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0");
  }
  function _esc(s) {
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  // ── Public API ────────────────────────────────────────────
  window.SAPAnalytics = { record: record, openPanel: openPanel };

})();
// ============================================================
// SAP Wizard – validation.js (v5.0)
// Liest Felder direkt per getElementById im iframe.
// Klickt automatisch durch die nötigen Tabs.
// ============================================================

(function () {

  // ── Geschwindigkeits-Multiplikator ─────────────────────────
  function _spd(ms) {
    var mult = (typeof window.SAP_SCAN_SPEED === "number") ? window.SAP_SCAN_SPEED : 1.0;
    return Math.round(ms * mult);
  }

  function sapLog() {
    var msg = Array.prototype.slice.call(arguments).join(" ");
    console.log(msg);
    if (typeof window.recordScanLog === "function") window.recordScanLog(msg);
  }
  function sapWarn() {
    var msg = Array.prototype.slice.call(arguments).join(" ");
    console.warn(msg);
    if (typeof window.recordScanLog === "function") window.recordScanLog("⚠ " + msg);
  }

  // ── Tab-Element-ID Mapping ──────────────────────────────────
  var TAB_MAP = {
    "tabpSP01": null,
    "tabpSP02": "M0:46:1::0:1-title",
    "tabpSP03": "M0:46:1::0:2-title",
    "tabpSP04": "M0:46:1::0:3-title",
    "tabpSP05": "M0:46:1::0:4-title",
    "tabpSP06": "M0:46:1::0:5-title",
    "tabpSP07": "M0:46:1::0:6-title",
    "tabpSP08": "M0:46:1::0:7-title",
    "tabpSP09": "M0:46:1::0:8-title",
    "tabpSP13": "M0:46:1::0:12-title",
    "tabpSP14": "M0:46:1::0:13-title",
    "tabpSP15": "M0:46:1::0:14-title",
    "tabpSP16": "M0:46:1::0:15-title",
    "tabpSP17": "M0:46:1::0:16-title",
    "tabpSP18": "M0:46:1::0:17-title",
    "tabpSP20": "M0:46:1::0:19-title",
    "tabpSP21": "M0:46:1::0:20-title",
    "tabpSP22": "M0:46:1::0:21-title",
    "tabpSP26": "M0:46:1::0:25-title",
    "tabpSP27": "M0:46:1::0:26-title",
    "tabpSP28": "M0:46:1::0:27-title",
    "tabpSP29": "M0:46:1::0:28-title",
    "tabpSP30": "M0:46:1::0:29-title",
    "tabpSP33": "M0:46:1::0:32-title",
    "tabpSP34": "M0:46:1::0:33-title"
  };

  // ── Tab-Bezeichnungen für Live-Log ──────────────────────────
  var TAB_LABELS = {
    "tabpSP01": "Grunddaten 1",
    "tabpSP02": "Grunddaten 2",
    "tabpSP03": "Klassifizierung",
    "tabpSP04": "Vertrieb: VerkOrg 1",
    "tabpSP05": "Vertrieb: VerkOrg 2",
    "tabpSP06": "Vertrieb: allg./Werk",
    "tabpSP07": "Erw. SPP: Grunddaten",
    "tabpSP08": "Intl Trade: Export",
    "tabpSP09": "Vertriebstext",
    "tabpSP13": "Disposition 1",
    "tabpSP14": "Disposition 2",
    "tabpSP15": "Disposition 3",
    "tabpSP16": "Disposition 4",
    "tabpSP17": "Erweiterte Planung",
    "tabpSP18": "Erweiterte SPP",
    "tabpSP20": "Arbeitsvorbereitung",
    "tabpSP21": "Werksdaten/Lagerung 1",
    "tabpSP22": "Werksdaten/Lagerung 2",
    "tabpSP26": "Qualitätsmanagement",
    "tabpSP27": "Buchhaltung 1",
    "tabpSP28": "Buchhaltung 2",
    "tabpSP29": "Kalkulation 1",
    "tabpSP30": "Kalkulation 2",
    "tabpSP33": "WM Execution",
    "tabpSP34": "WM Packaging"
  };

  function getSAPiframe() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var doc = iframes[i].contentDocument;
        if (doc && doc.getElementById("M0:46:1:2B256:2::5:22") !== null) return iframes[i];
        if (doc && doc.querySelector("[data-hint]")) return iframes[i];
      } catch(e) {}
    }
    return null;
  }

  function findById(id) {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var el = iframes[i].contentDocument.getElementById(id);
        if (el) return el;
      } catch(e) {}
    }
    return document.getElementById(id);
  }

  function readFieldValue(fieldConfig) {
    if (!fieldConfig || !fieldConfig.id) return null;
    var el = findById(fieldConfig.id);
    if (!el) return null;
    if (el.type === "checkbox") return el.checked ? "true" : "false";
    // SAP-Checkboxen sind <span role="checkbox" aria-checked="true/false">
    if (el.getAttribute("role") === "checkbox") return el.getAttribute("aria-checked") === "true" ? "true" : "false";
    if (el.tagName === "INPUT" || el.tagName === "SELECT") return (el.value || "").trim();
    var inner = el.querySelector("input");
    if (inner) return (inner.value || "").trim();
    return (el.textContent || "").trim();
  }

  function sendEnter() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var doc = iframes[i].contentDocument;
        var target = doc.activeElement || doc.body;
        ["keydown","keypress","keyup"].forEach(function(type) {
          target.dispatchEvent(new KeyboardEvent(type, {
            key:"Enter", keyCode:13, which:13, bubbles:true, cancelable:true
          }));
        });
      } catch(e) {}
    }
  }

  function extractTabSP(sapPath) {
    if (!sapPath) return null;
    var m = sapPath.match(/(tabpSP\d+|tabpZU\d+)/);
    return m ? m[1] : null;
  }

  function evalOperator(op, actual, expected, cache) {
    if (actual === null || actual === undefined) return false;
    if (op === "eqField" || op === "neqField") {
      var otherVal = (cache && cache[expected] !== undefined) ? String(cache[expected] || "").trim() : String(expected || "").trim();
      var a0 = String(actual).trim();
      return op === "eqField" ? a0 === otherVal : a0 !== otherVal;
    }
    var a = String(actual).trim();
    var e = String(expected || "").trim();
    switch (op) {
      case "eq":
      case "istGleich":           return a === e;
      case "neq":
      case "istUngleich":         return a !== e;
      case "empty":
      case "istLeer":             return a === "";
      case "notEmpty":
      case "istNichtLeer":        return a !== "";
      case "gt":
      case "groesserAls":         return parseFloat(a) > parseFloat(e);
      case "gte":
      case "groesserOderGleich":  return parseFloat(a) >= parseFloat(e);
      case "lt":
      case "kleinerAls":          return parseFloat(a) < parseFloat(e);
      case "lte":
      case "kleinerOderGleich":   return parseFloat(a) <= parseFloat(e);
      case "inList":
      case "istEinerVon":         return e.split(",").map(function(x){ return x.trim(); }).indexOf(a) >= 0;
      case "notInList":
      case "istKeinerVon":        return e.split(",").map(function(x){ return x.trim(); }).indexOf(a) < 0;
      case "contains":
      case "enthaelt":            return a.toLowerCase().indexOf(e.toLowerCase()) >= 0;
      case "notContains":
      case "enthaeltNicht":       return a.toLowerCase().indexOf(e.toLowerCase()) < 0;
      case "startsWith":
      case "beginntMit":          return a.toLowerCase().indexOf(e.toLowerCase()) === 0;
      case "regex":
      case "passtAufMuster":      try { return new RegExp(e).test(a); } catch(ex) { return false; }
      case "notRegex":
      case "passtNichtAufMuster": try { return !new RegExp(e).test(a); } catch(ex) { return false; }
      default:                    return false;
    }
  }

  function clickTabAndWait(tabId, tabsp) {
    return new Promise(function(resolve) {
      if (!tabId) { resolve(); return; }
      var el = findById(tabId);
      if (!el) {
        sapWarn("SAP Val: Tab nicht gefunden:", tabId);
        resolve(); return;
      }
      sapLog("SAP Val: klicke", tabsp);
      el.click();
      var elapsed = 0;
      var enterSent = false;
      function check() {
        var iframes = document.querySelectorAll("iframe");
        for (var i = 0; i < iframes.length; i++) {
          try {
            var hints = iframes[i].contentDocument.querySelectorAll("[data-hint]");
            for (var j = 0; j < hints.length; j++) {
              if ((hints[j].getAttribute("data-hint") || "").includes(tabsp)) {
                sapLog("SAP Val:", tabsp, "geladen nach", elapsed, "ms");
                setTimeout(resolve, _spd(100)); return;
              }
            }
          } catch(e) {}
        }
        elapsed += 200;
        if (elapsed >= 4000) { sapWarn("SAP Val: Timeout für", tabsp); resolve(); return; }
        if (!enterSent && elapsed >= 1000) { enterSent = true; sendEnter(); }
        setTimeout(check, _spd(200));
      }
      setTimeout(check, _spd(400));
    });
  }

  function findInIframes(selector) {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var el = iframes[i].contentDocument.querySelector(selector);
        if (el) return el;
      } catch(e) {}
    }
    return document.querySelector(selector);
  }

  function getZusatzdatenBtn() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var el = iframes[i].contentDocument.getElementById("M0:48::btn[30]");
        if (el) return el;
      } catch(e) {}
    }
    return null;
  }

  function getHauptdatenBtn() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var el = iframes[i].contentDocument.getElementById("M0:48::btn[27]");
        if (el) return el;
      } catch(e) {}
    }
    return null;
  }

  function isInZusatzdaten() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var all = iframes[i].contentDocument.querySelectorAll("input, span, td");
        for (var j = 0; j < all.length; j++) {
          if (all[j].id && all[j].id.indexOf("[1,2]_c") !== -1 && all[j].id.indexOf("-r") === -1 && all[j].id.indexOf("-aria") === -1) {
            return true;
          }
        }
      } catch(e) {}
    }
    return false;
  }

  function clickZusatzdatenCell(rowcol, cb) {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var all = iframes[i].contentDocument.querySelectorAll("input, td, span");
        for (var j = 0; j < all.length; j++) {
          var id = all[j].id || "";
          if (id.indexOf(rowcol) !== -1 &&
              id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) {
            all[j].click();
            sapLog("SAP Val: geklickt", id);
            setTimeout(cb, _spd(500));
            return;
          }
        }
      } catch(e) {}
    }
    setTimeout(cb, _spd(200));
  }

  function readSpracheSpalteRaw(row) {
    var suffix = "[" + row + ",1]_c";
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var all = iframes[i].contentDocument.querySelectorAll("span, td, div, input");
        for (var j = 0; j < all.length; j++) {
          var id = all[j].id || "";
          if (id.indexOf(suffix) !== -1 && id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) {
            var val = (all[j].tagName === "INPUT" || all[j].tagName === "SELECT")
              ? all[j].value
              : (all[j].innerText || all[j].textContent || "").trim();
            if (val) {
              sapLog("SAP Val: Sprache Zeile", row, "raw =", val, "(", id, ")");
              return val;
            }
          }
        }
      } catch(e) {}
    }
    return null;
  }

  function enterZusatzdaten() {
    return new Promise(function(resolve) {
      if (isInZusatzdaten()) { sapLog("SAP Val: Zusatzdaten bereits offen"); resolve(); return; }
      var btn = getZusatzdatenBtn();
      if (!btn) { sapWarn("SAP Val: Zusatzdaten-Button nicht gefunden"); resolve(); return; }
      sapLog("SAP Val: klicke Zusatzdaten-Button", btn.id);
      btn.click();
      var elapsed = 0;
      function check() {
        if (isInZusatzdaten()) {
          sapLog("SAP Val: Zusatzdaten geladen nach", elapsed, "ms");
          window._sapZusatzSprache = {};
          var sprache1 = readSpracheSpalteRaw(1);
          var sprache2 = readSpracheSpalteRaw(2);
          if (sprache1) window._sapZusatzSprache["[1,1]_c"] = sprache1;
          if (sprache2) window._sapZusatzSprache["[2,1]_c"] = sprache2;
          sapLog("SAP Val: Sprachen vorgelesen – Z1:", sprache1, "Z2:", sprache2);
          clickZusatzdatenCell("[1,1]_c", function() {
            clickZusatzdatenCell("[2,1]_c", function() {
              resolve();
            });
          });
          return;
        }
        elapsed += 300;
        if (elapsed >= 6000) { sapWarn("SAP Val: Zusatzdaten Timeout"); resolve(); return; }
        setTimeout(check, _spd(300));
      }
      setTimeout(check, _spd(600));
    });
  }

  function leaveZusatzdaten() {
    return new Promise(function(resolve) {
      var btn = getHauptdatenBtn();
      if (btn) { sapLog("SAP Val: verlasse Zusatzdaten"); btn.click(); }
      setTimeout(resolve, _spd(600));
    });
  }

  function findInIframesByIdSuffix(row, col) {
    var suffix = "[" + row + "," + col + "]_c";
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var inputs = iframes[i].contentDocument.querySelectorAll("input, select, textarea");
        for (var j = 0; j < inputs.length; j++) {
          var id = inputs[j].id || "";
          if (id.indexOf(suffix) !== -1 && id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) {
            return inputs[j];
          }
        }
      } catch(e) {}
    }
    for (var i = 0; i < iframes.length; i++) {
      try {
        var all = iframes[i].contentDocument.querySelectorAll("span, td, div");
        for (var j = 0; j < all.length; j++) {
          var id = all[j].id || "";
          if (id.indexOf(suffix) !== -1 && id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) {
            return all[j];
          }
        }
      } catch(e) {}
    }
    return null;
  }

  function readZusatzdatenField(fieldId) {
    var match = fieldId.match(/\[(\d+),(\d+)\]_c$/);
    if (!match) return findById(fieldId);
    if (match[2] === "1" && window._sapZusatzSprache) {
      var suffix = "[" + match[1] + ",1]_c";
      var keys = Object.keys(window._sapZusatzSprache);
      for (var ki = 0; ki < keys.length; ki++) {
        if (keys[ki].indexOf(suffix) !== -1) {
          sapLog("SAP Val: Zusatzdaten Sprache aus Cache:", keys[ki], "=", window._sapZusatzSprache[keys[ki]]);
          return window._sapZusatzSprache[keys[ki]];
        }
      }
    }
    var el = findInIframesByIdSuffix(match[1], match[2]);
    if (!el) { sapWarn("SAP Val: Zusatzdaten Feld nicht gefunden:", fieldId); return null; }
    var val;
    if (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA") {
      val = el.value;
    } else {
      var inner = el.querySelector("input, select");
      if (inner) {
        val = inner.value;
      } else {
        val = (el.innerText || el.textContent || "").trim();
      }
    }
    sapLog("SAP Val: Zusatzdaten Feld gefunden:", el.id, "=", val);
    return val;
  }

  var FIELD_ALIASES = {
    "Basismengeneinheit": ["M0:46:1:2B256:2::1:22", "M0:46:1:2B259:2::1:22", "M0:46:1:2B261:2::1:22", "M0:46:1:2B268:2::1:22", "M0:46:1:2B272:3::1:24", "M0:46:1:2B275:2::1:22", "M0:46:1:2B276:2::1:22", "M0:46:1:2B281:2::1:22", "M0:46:1:2B284:2::1:22"],
    "Warengruppe": ["M0:46:1:2B256:2::1:57", "M0:46:1:2B259:2::7:22"],
    "Sparte": ["M0:46:1:2B256:2::3:22", "M0:46:1:2B259:2::1:66", "M0:46:1:2B282:2:1:1:2B256::2:19"],
    "Produkthierarchie": ["M0:46:1:2B256:2::4:57", "M0:46:1:2B260:2::5:22"],
    "Bruttogewicht": ["M0:46:1:2B256:4::1:22", "M0:46:1:2B261:2::2:22", "M0:46:1:2B277:2::1:22"],
    "Gewichtseinheit": ["M0:46:1:2B256:4::1:61", "M0:46:1:2B261:2::2:40", "M0:46:1:2B277:2::1:62"],
    "Nettogewicht": ["M0:46:1:2B256:4::2:22", "M0:46:1:2B261:2::3:22", "M0:46:1:2B277:2::2:22"],
    "Volumen": ["M0:46:1:2B256:4::3:22", "M0:46:1:2B277:2::3:22"],
    "Volumeneinheit": ["M0:46:1:2B256:4::3:61", "M0:46:1:2B277:2::3:62"],
    "Segmentierungsstrategie": ["M0:46:1:2B257:4::2:27", "M0:46:1:2B276:5::1:23"],
    "Materialnummer": ["M0:46:1:2B259:1::0:11", "M0:46:1:2B260:1::0:11", "M0:46:1:2B261:1::0:11", "M0:46:1:2B262:1::0:11", "M0:46:1:2B263:1::0:11", "M0:46:1:2B268:1::0:11", "M0:46:1:2B269:1::0:11", "M0:46:1:2B270:1::0:11", "M0:46:1:2B271:1::0:11", "M0:46:1:2B272:1::0:11", "M0:46:1:2B273:1::0:11", "M0:46:1:2B275:1::0:11", "M0:46:1:2B276:1::0:11", "M0:46:1:2B277:1::0:11", "M0:46:1:2B281:1::0:11", "M0:46:1:2B282:1::0:11", "M0:46:1:2B283:1::0:11", "M0:46:1:2B284:1::0:11", "M0:46:1:2B285:1::0:11", "M0:46:1:2B288:1::0:11", "M0:46:1:2B289:1::0:11"],
    "Bezeichnung": ["M0:46:1:2B259:1::1:11", "M0:46:1:2B260:1::1:11", "M0:46:1:2B261:1::1:11", "M0:46:1:2B262:1::1:11", "M0:46:1:2B263:1::1:11", "M0:46:1:2B268:1::1:11", "M0:46:1:2B269:1::1:11", "M0:46:1:2B270:1::1:11", "M0:46:1:2B271:1::1:11", "M0:46:1:2B272:1::1:11", "M0:46:1:2B273:1::1:11", "M0:46:1:2B275:1::1:11", "M0:46:1:2B276:1::1:11", "M0:46:1:2B277:1::1:11", "M0:46:1:2B281:1::1:11", "M0:46:1:2B282:1::1:11", "M0:46:1:2B283:1::1:11", "M0:46:1:2B284:1::1:11", "M0:46:1:2B285:1::1:11", "M0:46:1:2B288:1::1:11", "M0:46:1:2B289:1::1:11"],
    "Verkaufsorganisation": ["M0:46:1:2B259:1::2:11", "M0:46:1:2B260:1::2:11"],
    "Vertriebsweg": ["M0:46:1:2B259:1::3:11", "M0:46:1:2B260:1::3:11"],
    "Rundungsprofil": ["M0:46:1:2B259:4::3:17", "M0:46:1:2B268:4::6:22"],
    "Werk": ["M0:46:1:2B261:1::2:11", "M0:46:1:2B263:1::2:11", "M0:46:1:2B268:1::2:11", "M0:46:1:2B269:1::2:11", "M0:46:1:2B270:1::2:11", "M0:46:1:2B271:1::2:11", "M0:46:1:2B272:1::2:11", "M0:46:1:2B273:1::2:11", "M0:46:1:2B275:1::2:11", "M0:46:1:2B276:1::2:11", "M0:46:1:2B277:1::2:11", "M0:46:1:2B281:1::2:11", "M0:46:1:2B282:1::2:11", "M0:46:1:2B283:1::2:11", "M0:46:1:2B284:1::2:11", "M0:46:1:2B285:1::2:11"],
    "Verfügbarkeitsprüfung": ["M0:46:1:2B261:2::4:22", "M0:46:1:2B270:4::1:23"],
    "Chargenklassifizierung": ["M0:46:1:2B261:2::5:1", "M0:46:1:2B275:2::7:41", "M0:46:1:2B276:2::6:41"],
    "Chargenpflicht (Mat.)": ["M0:46:1:2B261:2::6:1", "M0:46:1:2B275:2::6:63", "M0:46:1:2B276:2::7:1"],
    "Chargenpflicht (Werk)": ["M0:46:1:2B261:2::7:1", "M0:46:1:2B275:2::7:63", "M0:46:1:2B276:2::8:1"],
    "Rüstzeit": ["M0:46:1:2B261:4::2:12", "M0:46:1:2B275:4::2:17"],
    "Bearbeitungszeit": ["M0:46:1:2B261:4::2:33", "M0:46:1:2B275:4::3:17"],
    "Basismenge": ["M0:46:1:2B261:4::2:52", "M0:46:1:2B275:4::3:41"],
    "Profit Center": ["M0:46:1:2B261:6::1:29", "M0:46:1:2B277:3::3:22", "M0:46:1:2B284:2::8:62"],
    "Seriennummernprofil": ["M0:46:1:2B261:6::1:61", "M0:46:1:2B275:2::5:22", "M0:46:1:2B277:3::2:22", "M0:46:1:2B288:2::5:27"],
    "Verteilungsprofil": ["M0:46:1:2B261:6::1:77", "M0:46:1:2B277:3::2:62"],
    "Neg. Bestände erlaubt": ["M0:46:1:2B261:6::2:2", "M0:46:1:2B277:3::1:1"],
    "Serialisierungsebene": ["M0:46:1:2B261:6::2:61", "M0:46:1:2B275:2::5:38", "M0:46:1:2B277:3::2:38"],
    "IUID relevant": ["M0:46:1:2B261:6::3:2", "M0:46:1:2B277:3::4:1"],
    "UID IEA": ["M0:46:1:2B261:6::4:2", "M0:46:1:2B277:3::4:41"],
    "IUID-Typ": ["M0:46:1:2B261:6::5:29", "M0:46:1:2B277:3::5:22"],
    "Materialstatus": ["M0:46:1:2B268:2::3:22", "M0:46:1:2B275:2::2:57"],
    "Kuppelprodukt": ["M0:46:1:2B269:2::5:1", "M0:46:1:2B284:3::5:1"],
    "Bestandsfindungsgruppe": ["M0:46:1:2B269:2::5:73", "M0:46:1:2B277:3::3:62"],
    "WE-Bearbeitungszeit": ["M0:46:1:2B269:3::2:23", "M0:46:1:2B272:6::1:24", "M0:46:1:2B273:2:2:3B256::3:22", "M0:46:1:2B281:2::7:22"],
    "Planungskalender": ["M0:46:1:2B269:3::2:73", "M0:46:1:2B272:5::2:24"],
    "Lagerort": ["M0:46:1:2B271:1::3:11", "M0:46:1:2B275:2::3:57", "M0:46:1:2B276:1::3:11", "M0:46:1:2B277:1::3:11"],
    "Fertigungskalender": ["M0:46:1:2B271:2::3:1", "M0:46:1:2B275:2::7:1"],
    "Statusänderung": ["M0:46:1:2B272:2::1:32", "M0:46:1:2B273:2:1::1:32"],
    "Planungsstatus Text": ["M0:46:1:2B272:2::1:37", "M0:46:1:2B273:2:1::1:37"],
    "WUC": ["M0:46:1:2B272:2::1:78", "M0:46:1:2B273:2:1::1:78"],
    "Produkt-Alerts": ["M0:46:1:2B272:4::7:33", "M0:46:1:2B273:2:2:3B256::1:22"],
    "Ausgabemengeneinheit": ["M0:46:1:2B275:2::1:57", "M0:46:1:2B276:2::1:62", "M0:46:1:2B281:2::2:22"],
    "Gültig ab": ["M0:46:1:2B275:2::2:72", "M0:46:1:2B281:2::9:63", "M0:46:1:2B284:2::8:22"],
    "Verbrauchssteuerung": ["M0:46:1:2B275:2::6:1", "M0:46:1:2B284:3::7:1"],
    "QM-Prüfmerkmal": ["M0:46:1:2B275:2::7:22", "M0:46:1:2B281:2::5:22"],
    "Werksspez. Materialstatus": ["M0:46:1:2B281:2::9:22", "M0:46:1:2B284:2::7:22"],
    "Bewertungstyp": ["M0:46:1:2B282:2:1:1:2B256::2:57", "M0:46:1:2B285:4::1:62"],
    "Bewertungsklasse": ["M0:46:1:2B282:2:1:1:2B256::3:19", "M0:46:1:2B285:4::1:22"],
    "Standardpreis": ["M0:46:1:2B282:2:1:1:2B256:1::7:19", "M0:46:1:2B285:2::4:44", "M0:46:1:2B285:4::5:62"],
    "Preiseinheit": ["M0:46:1:2B282:2:1:1:2B256:1::8:19", "M0:46:1:2B283:2::4:61", "M0:46:1:2B285:4::4:22"],
    "Preissteuerung": ["M0:46:1:2B282:2:1:1:2B256:1::9:19", "M0:46:1:2B285:4::3:22"],
    "Standard-HU-Typ": ["M0:46:1:2B288:2::4:27", "M0:46:1:2B289:2::2:22"]
  };

  function _mergeAliasFields(cache) {
    Object.keys(FIELD_ALIASES).forEach(function(name) {
      var ids = FIELD_ALIASES[name];
      var ruleIds = ids.filter(function(id) { return id in cache; });
      if (ruleIds.length === 0) return;
      var winner = null;
      for (var i = 0; i < ruleIds.length; i++) {
        var v = cache[ruleIds[i]];
        if (v !== null && v !== undefined && v !== "") { winner = v; break; }
      }
      if (winner === null) return;
      ruleIds.forEach(function(id) {
        if (cache[id] === null || cache[id] === undefined || cache[id] === "") {
          cache[id] = winner;
        }
      });
    });
  }

  function getActiveRules(cb) {
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get(["sapValidationRules", "sapRuleGroups"], function(data) {
        var stored = data.sapValidationRules || [];
        var groups = data.sapRuleGroups   || [];
        cb(stored, groups);
      });
    } else {
      cb([], []);
    }
  }

  function _isRuleActive(rule, groups) {
    if (rule.active === false) return false;
    if (!rule.groupId) return true;
    var g = (groups || []).find(function(x){ return x.id === rule.groupId; });
    return !g || g.active !== false;
  }

  function buildCache(progressCallback) {
    return new Promise(function(resolve) {
      var cache = {};
      var _scanStart = Date.now();
      var _scanFieldCount = 0;
      var _scanTabCount = 0;
      var tabGroups = {};

      var isCompareMode = false;
      try { isCompareMode = localStorage.getItem("sapCompareMode") === "1"; } catch(e) {}

      // WerkVal-Modus: nur die Felder scannen die in den Regeln stehen
      var isWerkValMode = false;
      try { isWerkValMode = localStorage.getItem("sapWerkValMode") === "1"; } catch(e) {}

      if (isWerkValMode) {
        var _wvFieldsRaw = null;
        try { _wvFieldsRaw = JSON.parse(localStorage.getItem("sapWerkValFields") || "null"); } catch(e) {}
        if (_wvFieldsRaw && _wvFieldsRaw.length > 0 && typeof DEPT_FIELDS !== "undefined") {
          // Alle DEPT_FIELDS-Einträge indexieren für schnellen Lookup
          var _deptIndex = {};
          Object.keys(DEPT_FIELDS).forEach(function(deptKey) {
            (DEPT_FIELDS[deptKey].fields || []).forEach(function(f) {
              if (f.id) _deptIndex[f.id] = f;
            });
          });
          _wvFieldsRaw.forEach(function(fid) {
            var f = _deptIndex[fid];
            if (!f) return;
            var m = (f.sapPath || "").match(/tabp(?:SP|ZU)\d+/);
            var tabsp = m ? m[0] : "tabpSP01";
            if (tabsp.indexOf("tabpZU") === 0) return; // Zusatzdaten immer überspringen
            if (!tabGroups[tabsp]) tabGroups[tabsp] = [];
            if (!tabGroups[tabsp].some(function(x) { return x.id === f.id; })) {
              tabGroups[tabsp].push(f);
            }
          });
        }
        if (Object.keys(tabGroups).length > 0) {
          _runTabIteration(tabGroups, cache, _scanStart, _scanFieldCount, _scanTabCount, resolve);
          return;
        }
        // Fallback: kein WerkVal-Modus wenn keine Felder übergeben
        isWerkValMode = false;
      }

      if (isCompareMode && typeof DEPT_FIELDS !== "undefined") {
        Object.keys(DEPT_FIELDS).forEach(function(deptKey) {
          (DEPT_FIELDS[deptKey].fields || []).forEach(function(f) {
            if (!f.id) return;
            var m = (f.sapPath || "").match(/tabp(?:SP|ZU)\d+/);
            var tabsp = m ? m[0] : "tabpSP01";
            if (!tabGroups[tabsp]) tabGroups[tabsp] = [];
            if (!tabGroups[tabsp].some(function(x) { return x.id === f.id; })) {
              tabGroups[tabsp].push(f);
            }
          });
        });
        if (Object.keys(tabGroups).length === 0) isCompareMode = false;
      }

      if (isCompareMode) {
        _runTabIteration(tabGroups, cache, _scanStart, _scanFieldCount, _scanTabCount, resolve);
        return;
      }

      getActiveRules(function(rules, groups) {
        if (!rules || rules.length === 0) { resolve(cache); return; }

        rules.forEach(function(rule) {
          if (!_isRuleActive(rule, groups)) return;
          var allFields = [];
          if (rule.condition) allFields.push(rule.condition);
          if (rule.conditions) rule.conditions.forEach(function(c){ allFields.push(c); });
          if (rule.check) allFields.push(rule.check);
          if (rule.checks) rule.checks.forEach(function(c){
            allFields.push(c);
            if ((c.operator === "eqField" || c.operator === "neqField") && c.value) {
              var refSapPath = /^zusatz\[/.test(c.value) ? "wnd[0]/usr/tabsTABSPR1/tabpZU01/" : null;
              allFields.push({ id: c.value, sapPath: refSapPath, name: c.valueName || c.value });
            }
          });
          if (rule.field) allFields.push(rule.field);

          allFields.forEach(function(f) {
            if (!f || !f.id) return;
            var tabsp = extractTabSP(f.sapPath) || "tabpSP01";
            if (!tabGroups[tabsp]) tabGroups[tabsp] = [];
            if (!tabGroups[tabsp].some(function(x){ return x.id === f.id; })) {
              tabGroups[tabsp].push(f);
            }
          });
        });

        var tabs = Object.keys(tabGroups).sort(function(a, b) {
          var aFirst = !TAB_MAP[a] ? 0 : 1;
          var bFirst = !TAB_MAP[b] ? 0 : 1;
          return aFirst - bFirst;
        });
        var total = tabs.length;

        if (typeof window.addScanLogStep === "function") {
          tabs.forEach(function(tabsp) {
            var tabLabel = TAB_LABELS[tabsp] || tabsp;
            window.addScanLogStep("tab_" + tabsp, "📂 " + tabLabel, "pending");
            (tabGroups[tabsp] || []).forEach(function(f) {
              window.addScanLogStep("field_" + f.id, f.name || f.id, "pending");
            });
          });
        }
        var originTab = window._sapValOriginTab || null;

        var missingTabs = [];
        tabs.forEach(function(tabsp) {
          if (tabsp.indexOf("tabpZU") === 0) return;
          var tabId = TAB_MAP[tabsp];
          if (!tabId) return;
          var el = findById(tabId);
          if (!el) {
            missingTabs.push(TAB_LABELS[tabsp] || tabsp);
          }
        });
        if (missingTabs.length > 0) {
          sapWarn("SAP Val: Fehlende Sichten:", missingTabs.join(", "));
          if (typeof window.addScanLogStep === "function") {
            window.addScanLogStep("missing_tabs", "⚠ Fehlende Sichten: " + missingTabs.join(", "), "error");
          }
          if (typeof window.sapShowMissingTabsWarning === "function") {
            window.sapShowMissingTabsWarning(missingTabs);
          }
        }

        function readNow(fields, tabsp) {
          fields.forEach(function(f) {
            if (!(f.id in cache)) {
              cache[f.id] = readFieldValue(f);
              _scanFieldCount++;
              sapLog("SAP Val:", f.name || f.id, "=", cache[f.id]);
              if (typeof window.addScanLogStep === "function") {
                var val = cache[f.id];
                var isEmpty = (val === null || val === "" || val === undefined);
                window.addScanLogStep("field_" + f.id, (f.name || f.id), "done", isEmpty ? "(leer)" : val, isEmpty);
              }
            }
          });
        }

        function next(i) {
          if (i >= tabs.length) {
            _mergeAliasFields(cache);
            if (originTab) {
              clickTabAndWait(TAB_MAP[originTab], originTab).then(function() {
                cache.__scanStats = { fields: _scanFieldCount, tabs: _scanTabCount, ms: Date.now() - _scanStart, ts: Date.now() };
                resolve(cache);
              });
            } else {
              cache.__scanStats = { fields: _scanFieldCount, tabs: _scanTabCount, ms: Date.now() - _scanStart, ts: Date.now() };
              resolve(cache);
            }
            return;
          }
          var tabsp = tabs[i];
          var fields = tabGroups[tabsp];
          var tabId = TAB_MAP[tabsp] || null;
          var tabLabel = TAB_LABELS[tabsp] || tabsp;
          if (progressCallback) progressCallback(i+1, total, tabsp);
          if (typeof window.addScanLogStep === "function") {
            window.addScanLogStep("tab_" + tabsp, "📂 " + tabLabel, "active");
          }

          if (tabsp.indexOf("tabpZU") === 0 && localStorage.getItem("sapSkipZusatzdaten") === "1") {
            sapLog("SAP Val: Zusatzdaten übersprungen (sapSkipZusatzdaten=1)");
            next(i + 1);
            return;
          }
          if (tabsp.indexOf("tabpZU") === 0) {
            (function(f) {
              sapLog("SAP Val: tabpZU Felder zu lesen:", f.map(function(x){return x.id;}).join(", "));
              enterZusatzdaten().then(function() {
                function readZusatzFields(fields, done) {
                  fields.forEach(function(field) {
                    var m = field.id.match(/\[(\d+),(\d+)\]_c$/);
                    if (m && m[2] === "1") {
                      cache[field.id] = readZusatzdatenField(field.id);
                      sapLog("SAP Val:", field.name || field.id, "=", cache[field.id]);
                    }
                  });
                  var col2Fields = fields.filter(function(field) {
                    var m = field.id.match(/\[(\d+),(\d+)\]_c$/);
                    return !!(m && m[2] === "2");
                  });
                  sapLog("SAP Val: col2Fields zu lesen:", col2Fields.map(function(f){return f.id;}).join(", "));
                  function readNextCol2(idx) {
                    if (idx >= col2Fields.length) { done(); return; }
                    var field = col2Fields[idx];
                    var m = field.id.match(/\[(\d+),(\d+)\]_c$/);
                    var rowcol = "[" + m[1] + "," + m[2] + "]_c";
                    sapLog("SAP Val: klicke fuer Lesen:", rowcol);
                    clickZusatzdatenCell(rowcol, function() {
                      var waited2 = 0;
                      function waitForThisInput() {
                        var suffix = "[" + m[1] + "," + m[2] + "]_c";
                        var iframes = document.querySelectorAll("iframe");
                        for (var ii = 0; ii < iframes.length; ii++) {
                          try {
                            var inputs = iframes[ii].contentDocument.querySelectorAll("input");
                            for (var jj = 0; jj < inputs.length; jj++) {
                              var id = inputs[jj].id || "";
                              if (id.indexOf(suffix) !== -1 && id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) {
                                cache[field.id] = inputs[jj].value;
                                _scanFieldCount++;
                                sapLog("SAP Val:", field.name || field.id, "=", cache[field.id], "(", id, ")");
                                readNextCol2(idx + 1);
                                return;
                              }
                            }
                          } catch(e) {}
                        }
                        waited2 += 150;
                        if (waited2 >= 2000) {
                          cache[field.id] = readZusatzdatenField(field.id);
                          sapLog("SAP Val (fallback):", field.name || field.id, "=", cache[field.id]);
                          readNextCol2(idx + 1);
                          return;
                        }
                        setTimeout(waitForThisInput, _spd(150));
                      }
                      setTimeout(waitForThisInput, _spd(150));
                    });
                  }
                  readNextCol2(0);
                }
                readZusatzFields(f, function() {
                  leaveZusatzdaten().then(function() {
                    if (typeof window.scanLogStep === "function") window.scanLogStep("tab_" + tabsp, "done");
                    next(i + 1);
                  });
                });
              });
            })(fields);
          } else if (!tabId) {
            readNow(fields, tabsp);
            if (typeof window.scanLogStep === "function") window.scanLogStep("tab_" + tabsp, "done");
            next(i + 1);
          } else {
            _scanTabCount++;
            clickTabAndWait(tabId, tabsp).then(function() {
              readNow(fields, tabsp);
              if (typeof window.scanLogStep === "function") window.scanLogStep("tab_" + tabsp, "done");
              next(i + 1);
            });
          }
        }

        next(0);
      }); // end getActiveRules
    });
  }

  // ── Tab-Iteration für Compare-Mode ──────────────────────────
  function _runTabIteration(tabGroups, cache, _scanStart, _scanFieldCount, _scanTabCount, resolve) {
    var TAB_ORDER = ["tabpSP01","tabpSP02","tabpSP03","tabpSP04","tabpSP05","tabpSP06",
      "tabpSP07","tabpSP08","tabpSP09","tabpSP13","tabpSP14","tabpSP15","tabpSP16",
      "tabpSP17","tabpSP18","tabpSP20","tabpSP21","tabpSP22","tabpSP26","tabpSP27",
      "tabpSP28","tabpSP29","tabpSP30","tabpSP33","tabpSP34","tabpZU01"];
    var tabs = Object.keys(tabGroups).sort(function(a, b) {
      var ai = TAB_ORDER.indexOf(a); var bi = TAB_ORDER.indexOf(b);
      if (ai === -1) ai = 99; if (bi === -1) bi = 99;
      return ai - bi;
    });

    function readNowCompare(fields) {
      fields.forEach(function(f) {
        if (!(f.id in cache)) {
          var v = readFieldValue(f);
          cache[f.id] = (v === null || v === undefined) ? "" : v;
          _scanFieldCount++;
          if (window._sapFieldNames) window._sapFieldNames[f.id] = f.name || f.id;
        }
      });
    }

    function nextTab(i) {
      if (i >= tabs.length) {
        cache.__scanStats = { fields: _scanFieldCount, tabs: _scanTabCount, ms: Date.now() - _scanStart, ts: Date.now() };
        resolve(cache);
        return;
      }
      var tabsp = tabs[i];
      var fields = tabGroups[tabsp] || [];
      var tabId = TAB_MAP[tabsp] || null;

      if (tabsp.indexOf("tabpZU") === 0) {
        enterZusatzdaten().then(function() {
          fields.forEach(function(f) {
            cache[f.id] = readZusatzdatenField(f.id);
            _scanFieldCount++;
            if (window._sapFieldNames) window._sapFieldNames[f.id] = f.name || f.id;
          });
          leaveZusatzdaten().then(function() { nextTab(i + 1); });
        });
        return;
      }

      if (!tabId) {
        readNowCompare(fields);
        nextTab(i + 1);
        return;
      }

      _scanTabCount++;
      clickTabAndWait(tabId, tabsp).then(function() {
        readNowCompare(fields);
        nextTab(i + 1);
      });
    }
    nextTab(0);
  }

  function evaluateRule(rule, cache) {
    function read(f) {
      if (!f) return null;
      return (f.id in cache) ? cache[f.id] : readFieldValue(f);
    }

    switch (rule.type) {
      case "if-then": {
        var conds = rule.conditions || (rule.condition ? [rule.condition] : []);
        for (var i = 0; i < conds.length; i++) {
          var cv = read(conds[i]);
          if (cv === null) {
            sapLog("SAP Val:", rule.id, "- nicht lesbar:", conds[i].name);
            return { ruleId: rule.id, severity: "skipped", message: "Feld nicht lesbar: " + conds[i].name };
          }
          if (!evalOperator(conds[i].operator, cv, conds[i].value, cache)) {
            sapLog("SAP Val:", rule.id, "- Bed. nicht erfüllt:", conds[i].name, "=", cv);
            return { ruleId: rule.id, severity: "skipped",
              message: "Bed. nicht erfüllt: " + (conds[i].name || conds[i].id) + " = " + cv + " (erwartet: " + conds[i].value + ")" };
          }
        }
        var allChecks = rule.checks || (rule.check ? [rule.check] : []);
        var violations = [];
        allChecks.forEach(function(chk) {
          var checkVal = read(chk);
          var ok = checkVal !== null && evalOperator(chk.operator, checkVal, chk.value, cache);
          if (!ok) {
            var isFieldComp = (chk.operator === "eqField" || chk.operator === "neqField");
            var expectedDisplay = isFieldComp
              ? (cache && cache[chk.value] !== undefined ? (cache[chk.value] || "(leer)") : chk.value)
              : (chk.value || "");
            violations.push({
              ruleId: rule.id, severity: rule.severity || "error",
              message: (chk.message || rule.description || "")
                .replace("{actual}", checkVal !== null ? (checkVal || "(leer)") : "(nicht sichtbar)")
                .replace("{expected}", expectedDisplay),
              checkField: chk, actualValue: checkVal, expectedValue: expectedDisplay,
              expectedLabel: isFieldComp ? (chk.valueName || chk.value) : null
            });
          }
        });
        if (violations.length === 0) return { ruleId: rule.id, severity: "ok", message: "OK",
          checkedIds: allChecks.map(function(c){ return c.id; }) };
        var first = Object.assign({}, violations[0]);
        first.ruleName = rule.name || rule.description || rule.id;
        if (violations.length > 1) first.extraViolations = violations.slice(1);
        return first;
      }
      case "condition-only": {
        var conds2 = rule.conditions || (rule.condition ? [rule.condition] : []);
        for (var j = 0; j < conds2.length; j++) {
          var cv2 = read(conds2[j]);
          if (cv2 === null) return { ruleId: rule.id, severity: "skipped", message: "Feld nicht lesbar: " + conds2[j].name };
          if (!evalOperator(conds2[j].operator, cv2, conds2[j].value, cache)) {
            return { ruleId: rule.id, severity: "ok", message: "Bedingung nicht erfüllt" };
          }
        }
        var actualVal = conds2.length > 0 ? (read(conds2[0]) || "(leer)") : "";
        var condMsg = (rule.conditionMessage || rule.description || "Bedingung erfüllt").replace("{actual}", actualVal);
        return { ruleId: rule.id, ruleName: rule.name || rule.description || rule.id,
          severity: rule.severity || "error", message: condMsg, checkField: conds2[0], actualValue: actualVal };
      }
      case "required": {
        var v = read(rule.field);
        if (v === null) return { ruleId: rule.id, severity: "skipped", message: "Feld nicht lesbar" };
        if (v !== "") return { ruleId: rule.id, severity: "ok", message: "OK", checkedIds: [rule.field.id] };
        return { ruleId: rule.id, severity: rule.severity || "error",
          message: rule.field.message || (rule.field.name + " darf nicht leer sein"),
          checkField: rule.field, actualValue: "" };
      }
      case "forbidden": {
        var v2 = read(rule.field);
        if (v2 === null) return { ruleId: rule.id, severity: "skipped", message: "Feld nicht lesbar" };
        if (v2 === "") return { ruleId: rule.id, severity: "ok", message: "OK", checkedIds: [rule.field.id] };
        return { ruleId: rule.id, severity: rule.severity || "error",
          message: rule.field.message || (rule.field.name + " muss leer sein"),
          checkField: rule.field, actualValue: v2 };
      }
      case "excel-check": {
        var ecSollMap = {};
        try { ecSollMap = JSON.parse(localStorage.getItem("sapExcelSollMap") || "{}"); } catch(ecE) {}
        var ecMatnr  = (localStorage.getItem("sapBatchCurrentMatnr") || "").trim();
        var ecFelder = ecSollMap[ecMatnr] || {};
        var ecSoll   = ecFelder[rule.fieldName];
        var ecActual = read(rule.field);
        if (ecSoll === undefined || ecSoll === "") {
          if (ecActual === null) return { ruleId: rule.id, severity: "skipped", message: "Feld nicht lesbar: " + (rule.field.name || rule.fieldName) };
          return { ruleId: rule.id, ruleName: rule.name || rule.fieldName, severity: "info",
            message: (rule.field.name || rule.fieldName) + ": " + ecActual, checkField: rule.field, actualValue: ecActual };
        }
        if (ecActual === null) return { ruleId: rule.id, severity: "skipped", message: "Feld nicht lesbar: " + (rule.field.name || rule.fieldName) };
        function _norm(v) { return String(v).replace(/[\s\u00a0\u200b\ufeff]/g,"").toLowerCase(); }
        if (_norm(ecActual) === _norm(ecSoll)) return { ruleId: rule.id, severity: "ok", message: "OK", checkedIds: [rule.field.id] };
        return { ruleId: rule.id, ruleName: rule.name || rule.fieldName, severity: "error",
          message: (rule.field.name || rule.fieldName) + ": Soll=" + ecSoll + " Ist=" + ecActual,
          checkField: rule.field, actualValue: ecActual, expectedValue: String(ecSoll) };
      }
    }
    return { ruleId: rule.id, severity: "skipped", message: "Unbekannter Regeltyp" };
  }

  function _resolveName(sapId) {
    if (window._sapFieldNames && window._sapFieldNames[sapId]) return window._sapFieldNames[sapId];
    if (typeof DEPT_FIELDS !== "undefined") {
      var tabs = Object.keys(DEPT_FIELDS);
      for (var t = 0; t < tabs.length; t++) {
        var fields = DEPT_FIELDS[tabs[t]].fields || [];
        for (var f = 0; f < fields.length; f++) {
          if (fields[f].id === sapId) return fields[f].name;
        }
      }
    }
    return sapId;
  }

  function buildInlineFieldsPanel(el) {
    var existing = el.querySelector(".sapInlineFields");
    if (existing) { existing.remove(); return; }
    var cache = (window.SAPValidation && window.SAPValidation.cache) || {};
    var lastResults = (window.SAPValidation && window.SAPValidation.lastResults) || [];
    var checkedFieldIds = {};
    var violatedFields = {};
    lastResults.forEach(function(r) {
      if (r.severity !== "skipped") {
        var fid = r.fieldId || (r.checkField && r.checkField.id);
        if (fid) checkedFieldIds[fid] = true;
        if (r.extraViolations) {
          r.extraViolations.forEach(function(v) {
            var vid = v.fieldId || (v.checkField && v.checkField.id);
            if (vid) checkedFieldIds[vid] = true;
          });
        }
      }
      if (r.severity === "error" || r.severity === "warning") {
        var fid2 = r.fieldId || (r.checkField && r.checkField.id);
        if (fid2) violatedFields[fid2] = r.severity;
      }
    });
    var panel = document.createElement("div");
    panel.className = "sapInlineFields";
    panel.style.cssText = "margin-top:8px;border-top:1px solid rgba(0,0,0,0.1);padding-top:6px";
    var hasFields = false;
    var seenNames = {};
    Object.keys(cache).forEach(function(k) {
      if (k === "__scanStats") return;
      if (!checkedFieldIds[k]) return;
      var friendlyName = _resolveName(k);
      if (seenNames[friendlyName]) return;
      seenNames[friendlyName] = true;
      hasFields = true;
      var val = cache[k];
      var isEmpty = (val === null || val === "" || val === undefined);
      var isViolated = !!violatedFields[k];
      var color = isEmpty ? "#dc2626" : (isViolated ? "#d97706" : "#16a34a");
      var row = document.createElement("div");
      row.style.cssText = "display:flex;justify-content:space-between;align-items:baseline;padding:2px 0;gap:8px;font-size:11px";
      var nameEl = document.createElement("span");
      nameEl.style.cssText = "color:" + (isViolated ? "#d97706" : "#555") + ";overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:55%";
      nameEl.title = k; nameEl.textContent = friendlyName;
      var valEl = document.createElement("span");
      valEl.style.cssText = "font-family:monospace;font-weight:700;color:" + color + ";text-align:right;flex-shrink:0";
      valEl.textContent = isEmpty ? "(leer)" : val;
      row.appendChild(nameEl); row.appendChild(valEl);
      panel.appendChild(row);
    });
    if (!hasFields) { panel.textContent = "Keine Felder gelesen."; panel.style.color = "#999"; panel.style.fontSize = "11px"; }
    el.appendChild(panel);
  }

  var _diffSnapshot = null;

  function _getCache() {
    var mem = (window.SAPValidation && window.SAPValidation.cache) || {};
    if (Object.keys(mem).filter(function(k){ return k !== "__scanStats"; }).length > 0) return mem;
    try { return JSON.parse(localStorage.getItem("sapLastScanCache") || "{}"); } catch(e) { return {}; }
  }

  function _resolveFieldNameLocal(sapId) {
    if (window._sapFieldNames && window._sapFieldNames[sapId]) return window._sapFieldNames[sapId];
    if (typeof DEPT_FIELDS !== "undefined") {
      var tabs = Object.keys(DEPT_FIELDS);
      for (var t = 0; t < tabs.length; t++) {
        var fields = DEPT_FIELDS[tabs[t]].fields || [];
        for (var f = 0; f < fields.length; f++) {
          if (fields[f].id === sapId) return fields[f].name;
        }
      }
    }
    return sapId;
  }

  function _buildDiffHtml(snapCache, curCache) {
    var changed = [], added = [], removed = [];
    var allKeys = {};
    Object.keys(snapCache).forEach(function(k){ if (k !== "__scanStats") allKeys[k] = true; });
    Object.keys(curCache).forEach(function(k){ if (k !== "__scanStats") allKeys[k] = true; });
    Object.keys(allKeys).forEach(function(k) {
      var sv = snapCache[k]; var cv = curCache[k];
      var ss = (sv === null || sv === undefined) ? "" : String(sv);
      var cs = (cv === null || cv === undefined) ? "" : String(cv);
      var name = _resolveFieldNameLocal(k);
      if (!(k in snapCache))      added.push({ name: name, cur: cs });
      else if (!(k in curCache))  removed.push({ name: name, snap: ss });
      else if (ss !== cs)         changed.push({ name: name, snap: ss, cur: cs });
    });
    if (changed.length === 0 && added.length === 0 && removed.length === 0) return "";
    var html = "<div style='margin-top:10px;padding:8px 10px;background:rgba(240,171,252,0.06);border:1px solid rgba(240,171,252,0.2);border-radius:6px'>";
    html += "<div style='font-size:10px;font-weight:700;color:#c084fc;letter-spacing:0.05em;margin-bottom:6px;text-transform:uppercase'>🔀 Änderungen seit letztem Scan";
    var parts = [];
    if (changed.length) parts.push("<span style='color:#fbbf24'>≠ " + changed.length + "</span>");
    if (added.length)   parts.push("<span style='color:#4fc3f7'>+ " + added.length + "</span>");
    if (removed.length) parts.push("<span style='color:#ef4444'>− " + removed.length + "</span>");
    html += " &nbsp;" + parts.join(" &nbsp;") + "</div>";
    html += "<table style='width:100%;border-collapse:collapse;font-size:11px'>";
    function row(name, left, right, leftColor, rightColor) {
      return "<tr style='border-bottom:1px solid rgba(255,255,255,0.04)'>"
        + "<td style='padding:2px 6px;color:#555;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + name + "</td>"
        + "<td style='padding:2px 6px;font-family:monospace;color:" + leftColor + ";text-align:right;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + (left || "(leer)") + "</td>"
        + "<td style='padding:2px 4px;color:#444;text-align:center;width:14px'>→</td>"
        + "<td style='padding:2px 6px;font-family:monospace;font-weight:700;color:" + rightColor + ";max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + (right || "(leer)") + "</td>"
        + "</tr>";
    }
    changed.forEach(function(r) { html += row(r.name, r.snap, r.cur, r.snap === "" ? "#ef5350" : "#888", r.cur === "" ? "#ef5350" : "#69f0ae"); });
    added.forEach(function(r)   { html += row(r.name, "–", r.cur, "#333", "#4fc3f7"); });
    removed.forEach(function(r) { html += row(r.name, r.snap, "–", "#ef4444", "#333"); });
    html += "</table></div>";
    return html;
  }

  function showResults(results, instructionBox) {
    if (!instructionBox) return;
    instructionBox.style.display = "block";
    var el = document.getElementById("wizardInstrContent");
    if (!el) return;
    var errors   = results.filter(function(r){ return r.severity === "error"; });
    var warnings = results.filter(function(r){ return r.severity === "warning"; });
    var skipped  = results.filter(function(r){ return r.severity === "skipped"; });
    var total    = results.length;
    var curCache = _getCache();
    var diffHtml = "";
    if (_diffSnapshot && Object.keys(_diffSnapshot.cache).filter(function(k){ return k !== "__scanStats"; }).length > 0) {
      diffHtml = _buildDiffHtml(_diffSnapshot.cache, curCache);
    }
    var curKeys = Object.keys(curCache).filter(function(k){ return k !== "__scanStats"; });
    if (curKeys.length > 0) {
      _diffSnapshot = { cache: JSON.parse(JSON.stringify(curCache)), matnr: window._sapCurrentAutoScanMatnr || "–", ts: Date.now() };
    }
    if (errors.length === 0 && warnings.length === 0) {
      if (window.Wandalf) window.Wandalf.onScanOk();
      instructionBox.style.background = "#f0fdf4";
      instructionBox.style.border = "2px solid #86efac";
      var html = "<strong style='color:#155724'>✓ Alle Regeln erfüllt</strong><br>";
      html += "<span style='font-size:11px;color:#555'>" + total + " Regel(n) geprüft – keine Abweichung.</span>";
      if (window.SAPValidation && window.SAPValidation.cache && window.SAPValidation.cache.__scanStats) {
        var st2 = window.SAPValidation.cache.__scanStats;
        html += "<div style='margin-top:6px;padding:5px 8px;background:rgba(0,0,0,0.04);border-radius:4px;font-size:10px;color:#555;display:flex;gap:12px'>"
          + "<span>📊 " + st2.fields + " Felder gelesen</span><span>⏱ " + (st2.ms/1000).toFixed(1) + "s</span></div>";
      }
      html += diffHtml;
      el.innerHTML = html;
      var btnRowOk = document.createElement("div");
      btnRowOk.style.cssText = "display:flex;gap:6px;margin-top:8px";
      var detailOk = document.createElement("button");
      detailOk.textContent = "🔍 Details";
      detailOk.style.cssText = "padding:4px 10px;font-size:11px;background:#1a1a2e;border:1px solid #555;border-radius:5px;color:#888;cursor:pointer";
      detailOk.onclick = function() { if (window.SAPScanLog && window.SAPScanLog.showCompact) window.SAPScanLog.showCompact(); };
      btnRowOk.appendChild(detailOk);
      el.appendChild(btnRowOk);
      return;
    }
    if (window.Wandalf) window.Wandalf.onScanErrors(errors.length, warnings.length);
    instructionBox.style.background = "#fff5f5";
    instructionBox.style.border = "2px solid #ef4444";
    var html2 = "<strong style='color:#dc2626'>⚠ " + (errors.length + warnings.length) + " Abweichung(en)</strong><br>";
    html2 += "<span style='font-size:11px;color:#555'>" + total + " Regel(n) geprüft";
    if (errors.length)   html2 += " &nbsp;|&nbsp; <span style='color:#dc2626'>" + errors.length + " Fehler</span>";
    if (warnings.length) html2 += " &nbsp;|&nbsp; <span style='color:#d97706'>" + warnings.length + " Warnungen</span>";
    if (skipped.length)  html2 += " &nbsp;|&nbsp; <span style='color:#888'>" + skipped.length + " nicht anwendbar</span>";
    html2 += "</span><hr style='margin:6px 0;border-color:#fca5a5'>";
    errors.concat(warnings).forEach(function(r) {
      var color = r.severity === "error" ? "#dc2626" : "#d97706";
      var bg    = r.severity === "error" ? "rgba(220,38,38,0.07)" : "rgba(217,119,6,0.07)";
      var icon  = r.severity === "error" ? "✖" : "⚠";
      var allViols = [r].concat(r.extraViolations || []);
      html2 += "<div style='margin:4px 0;padding:7px 10px;background:" + bg + ";border-left:3px solid " + color + ";border-radius:4px;font-size:12px'>";
      html2 += "<div style='color:" + color + ";font-weight:bold;margin-bottom:4px'>" + icon + " " + (r.ruleName || r.ruleId) + "</div>";
      allViols.forEach(function(v) {
        var fn  = (v.checkField && v.checkField.name) ? v.checkField.name : (v.checkField ? v.checkField.id : "");
        var isFieldComp = v.checkField && (v.checkField.operator === "eqField" || v.checkField.operator === "neqField");
        var exp = v.expectedValue !== undefined ? v.expectedValue : (v.checkField ? (v.checkField.value || "") : "");
        if (isFieldComp && v.expectedLabel) fn = fn + " ≠ " + (v.checkField.valueName || v.expectedLabel);
        var act = (v.actualValue !== null && v.actualValue !== undefined) ? (v.actualValue || "(leer)") : "(nicht sichtbar)";
        html2 += "<div style='display:flex;gap:12px;flex-wrap:wrap;margin-top:2px;color:#111'>";
        if (fn)  html2 += "<span><span style='color:#555'>Feld:</span> <strong>" + fn + "</strong></span>";
        if (exp) html2 += "<span><span style='color:#555'>Erwartet:</span> <span style='color:#16a34a;font-weight:bold'>" + exp + "</span></span>";
        html2 +=          "<span><span style='color:#555'>Aktuell:</span> <span style='color:" + color + ";font-weight:bold'>" + act + "</span></span>";
        html2 += "</div>";
        if (v.message) html2 += "<div style='color:#999;font-size:11px;margin-top:2px'>" + v.message + "</div>";
      });
      html2 += "</div>";
    });
    if (window.SAPValidation && window.SAPValidation.cache && window.SAPValidation.cache.__scanStats) {
      var st = window.SAPValidation.cache.__scanStats;
      html2 += "<div style='margin-top:8px;padding:5px 8px;background:rgba(255,255,255,0.04);border-radius:4px;font-size:10px;color:#666;display:flex;gap:12px'>"
        + "<span>📊 " + st.fields + " Felder gelesen</span><span>⏱ " + (st.ms/1000).toFixed(1) + "s</span></div>";
    }
    html2 += diffHtml;
    el.innerHTML = html2;
    if (window.getLastScanLogs && window.getLastScanLogs().length > 0) {
      var btnRow2 = document.createElement("div");
      btnRow2.style.cssText = "display:flex;gap:6px;margin-top:8px";
      var detailBtn = document.createElement("button");
      detailBtn.textContent = "🔍 Details";
      detailBtn.style.cssText = "padding:4px 10px;font-size:11px;background:#1a1a2e;border:1px solid #555;border-radius:5px;color:#888;cursor:pointer";
      detailBtn.onclick = function() { if (window.SAPScanLog && window.SAPScanLog.showCompact) window.SAPScanLog.showCompact(); };
      btnRow2.appendChild(detailBtn);
      el.appendChild(btnRow2);
    }
  }

  function runValidation(instructionBox) {
    buildCache(function(done, total, tabsp) {}).then(function(cache) {
      window.SAPValidation.cache = cache;
      try { localStorage.setItem("sapDebugCache", JSON.stringify(Object.keys(cache).map(function(k){ return {id:k, val:cache[k]}; }))); } catch(e) {}
      try { localStorage.setItem("sapLastScanCache", JSON.stringify(cache)); } catch(e) {}
      getActiveRules(function(rules, groups) {
        var results = [];
        rules.forEach(function(rule) {
          if (!_isRuleActive(rule, groups)) return;
          try {
            var r = evaluateRule(rule, cache);
            if (r) results.push(r);
          } catch(e) {
            sapWarn("SAP Val: Fehler in Regel", rule.id, e);
            results.push({ ruleId: rule.id, severity: "skipped", message: "Fehler: " + e.message });
          }
        });
        window.SAPValidation.lastResults = results;
        try { localStorage.setItem("sapLastScanResults", JSON.stringify(results)); } catch(e) {}
        showResults(results, instructionBox);
        if (typeof window._sapBatchOnDone === "function") {
          var _cb = window._sapBatchOnDone;
          window._sapBatchOnDone = null;
          setTimeout(function() { _cb(results); }, 200);
        }
      });
    });
  }

  function runValidationBatch(cb) {
    buildCache(null).then(function(cache) {
      window.SAPValidation.cache = cache;
      try { localStorage.setItem("sapLastScanCache", JSON.stringify(cache)); } catch(e) {}
      getActiveRules(function(rules, groups) {
        var results = [];
        rules.forEach(function(rule) {
          if (!_isRuleActive(rule, groups)) return;
          try {
            var r = evaluateRule(rule, cache);
            if (r) results.push(r);
          } catch(e) {
            results.push({ ruleId: rule.id, severity: "skipped", message: "Fehler: " + e.message });
          }
        });
        window.SAPValidation.lastResults = results;
        try { localStorage.setItem("sapLastScanResults", JSON.stringify(results)); } catch(e) {}
        if (cb) cb(results, cache);
      });
    });
  }

  window.SAPValidation = {
    run:        runValidation,
    runBatch:   runValidationBatch,
    read:       readFieldValue,
    cache:      null,
    lastResults: null
  };

})();
// ============================================================
// SAP Wizard – utils.js
// Pure Logik-Funktionen, extrahiert aus den Extension-Modulen.
// Kein Browser, kein Chrome-API, kein DOM.
// Diese Datei ist der einzige Ort der in Unit Tests importiert wird.
// ============================================================

// ── evalOperator ─────────────────────────────────────────────
// Aus: validation.js
// Wertet einen Vergleichsoperator aus.
// op: Operator-String (z.B. "eq", "istLeer", "groesserAls")
// actual: tatsächlicher Wert aus SAP-Feld
// expected: Erwartungswert aus der Regel
// cache: optionales Objekt mit anderen Feldwerten (für eqField/neqField)
function evalOperator(op, actual, expected, cache) {
  if (actual === null || actual === undefined) return false;
  if (op === "eqField" || op === "neqField") {
    var otherVal = (cache && cache[expected] !== undefined)
      ? String(cache[expected] || "").trim()
      : String(expected || "").trim();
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

// ── matType ───────────────────────────────────────────────────
// Aus: sap-wizard-analytics.js (_matType)
// Gibt den Materialtyp-String zurück basierend auf Nummernkreis.
function matType(matnr) {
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

// ── mdmFilterTest ─────────────────────────────────────────────
// Aus: sap-wizard-vollstaendigkeit.js (MDM_FILTERS)
// Gibt zurück zu welchem MDM-Filter eine Materialnummer gehört.
// Rückgabe: Filter-ID (z.B. "fert") oder null wenn kein Filter passt.
var MDM_FILTERS = [
  { id: "fert",      label: "FERT",           test: function(n) { return /^1000/.test(n); } },
  { id: "halb",      label: "HALB",           test: function(n) { return /^2000/.test(n); } },
  { id: "betriebsm", label: "Betriebsmittel", test: function(n) { return /^1500/.test(n); } },
  { id: "verp",      label: "Verpackung",     test: function(n) { return /^3500|^5500/.test(n); } },
  { id: "roh",       label: "ROH/Granulat",   test: function(n) { return /^4500/.test(n); } },
  { id: "misch",     label: "Mischmat.",      test: function(n) { return /^M/i.test(n); } },
  { id: "werkzeug",  label: "Werkzeug",       test: function(n) { return /^6500/.test(n); } },
  { id: "rohmat",    label: "Rohmaterial",    test: function(n) { return /^7000/.test(n); } },
  { id: "zukauf",    label: "Zukauf",         test: function(n) { return /^7500|^6000/.test(n); } },
];

function mdmFilterId(matnr) {
  var n = String(matnr || "").trim();
  var match = MDM_FILTERS.find(function(f) { return f.test(n); });
  return match ? match.id : null;
}

// ── matnrRange ────────────────────────────────────────────────
// Gibt zurück ob eine Materialnummer im erwarteten Nummernkreis liegt.
// Nützlich für Validierungsregeln die Nummernkreise prüfen.
var MATNR_RANGES = {
  FERT:      /^1000[0-9]{4}$/,
  HALB:      /^2000[0-9]{4}$/,
  BM:        /^1500[0-9]{4}$/,
  VERP:      /^(3500|5500)[0-9]{4}$/,
  ROH:       /^4500[0-9]{4}$/,
  MISCH:     /^M[0-9]{7}$/,
  WERKZEUG:  /^6500[0-9]{4}$/,
  ROHMAT:    /^7000[0-9]{4}$/,
  ZUKAUF:    /^(6000|7500)[0-9]{4}$/,
};

function matnrInRange(matnr, type) {
  var pattern = MATNR_RANGES[type];
  if (!pattern) return false;
  return pattern.test(String(matnr || "").trim());
}

// ── werk ──────────────────────────────────────────────────────
// Bekannte Werke, für Tests nutzbar.
var WERKE = {
  WERK_A: "1000",
  WERK_B:     "2000",
};

function isValidWerk(werk) {
  return Object.values(WERKE).indexOf(String(werk)) >= 0;
}

export {
  evalOperator,
  matType,
  mdmFilterId,
  MDM_FILTERS,
  matnrInRange,
  isValidWerk,
  WERKE,
  MATNR_RANGES,
};

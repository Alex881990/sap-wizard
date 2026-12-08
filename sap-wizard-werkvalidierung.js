// ============================================================ (v5.0)
// sap-wizard-werkvalidierung.js
// Werkserweiterungs-Validierung: prüft ob 2000-Felder korrekt gesetzt
// Vergleicht DOM-Scan-Ergebnisse gegen FELDER-Regelset aus Werkerweiterung
// Standalone – aufrufbar über Command Palette
// ============================================================

window.SAPWerkValidierung = (function () {
  if (window.__sapWerkValidierungLoaded) return window.SAPWerkValidierung || {};
  window.__sapWerkValidierungLoaded = true;

  var HIST_KEY    = "sapWizardValidationHistory";
  var RES_KEY     = "sapWerkValResults";   // eigener Storage für Validierungsergebnisse
  var PANEL_ID    = "sapWerkValPanel";

  var _panel = null;
  var _results = [];
  var _lastScanTs = null;   // Zeitstempel letzter Scan
  var _nurFehler  = false;  // Toggle: nur Fehler anzeigen // [{ matnr, status, checks: [{label, id, soll, ist, ok, skip, tab}] }]

  // ── Regelset aus FELDER (HALB/FERT, Werk 2000) ────────────────────────────
  // Werte die FEST sind (keine dynamischen Platzhalter wie KALK_LOS/DISPO3)
  var REGELN_2230 = (function() {
    var felder = [
      { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", soll: "",            label: "Auslieferungswerk",        dynamic: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", soll: "ZK",         label: "Verfügbarkeitsprüfung"     },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:4::1:52", soll: "Z001",       label: "Ladegruppe"                },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", soll: "PC100",      label: "Profit Center"             },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "WIC",        label: "Einkäufergruppe"           },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", soll: "",            label: "Dispomerkmal",             dynamic: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "ZI1",        label: "Disponent"                 },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", soll: "",            label: "Losgrössenverfahren",      dynamic: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", soll: "E",          label: "Beschaffungsart"           },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:73", soll: "2000",       label: "Produktionslagerort"       },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:23", soll: "1",          label: "Retrograde Entnahme"       },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:23", soll: "1",          label: "Eigenfertigungszeit"       },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", soll: null,         label: "Horizontschlüssel",        dynamic: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:73", soll: "1",          label: "Bedarfsvorlaufzeit"        },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:23", soll: "2",          label: "Bedarfsvorlaufzeit (Kz.)"  },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:23", soll: "2",          label: "WE-Bearbeitungszeit"       },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::2:72", soll: "Y_WK_01",    label: "Umfangsprofil"             },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::1:63", soll: "SAP_PP_002", label: "PPS-Heuristiken"           },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::4:24", soll: "2",          label: "PP-Planungsverfahren"      },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", soll: "ZI1",        label: "Fertigungssteuerer"        },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:57", soll: "2000",       label: "Lagerort (AV)"             },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", soll: "ZIK001",     label: "Fertigungsst. Profil"      },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", soll: null,         label: "Herkunftsgruppe",          dynamic: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", soll: null,         label: "Kalkulationslosgrösse",    dynamic: true },
      { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::4:22", soll: null,         label: "Preiseinheit",             dynamic: true },
    ];
    return felder;
  })();

  // ── Regelset Werk 1000 (MM02-Felder) ────────────────────────────────────────
  var REGELN_2210 = [
    { tab: "Vertrieb: VerkOrg 1",  id: "M0:46:1:2B259:2::6:22", soll: "1000",  label: "Auslieferungswerk"         },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "WIC",   label: "Einkäufergruppe"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", soll: "F",     label: "Beschaffungsart"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:23", soll: "40",    label: "Sonderbeschaffung"         },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:73", soll: "2211",  label: "Lagerort Fremdbeschaffung" },
  ];

  // ── Regelset: laden/speichern/reset ─────────────────────────────────────────
  // Aktive Regelsets (können vom User überschrieben werden)
  var _regeln2230 = null;  // null = noch nicht geladen
  var _regeln2210 = null;

  function _getDefaultRegeln2230() {
    return [
      { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", soll: "",            label: "Auslieferungswerk",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", soll: "ZK",         label: "Verfügbarkeitsprüfung",          dynamic: false, aktiv: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:4::1:52", soll: "Z001",       label: "Ladegruppe",                     dynamic: false, aktiv: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", soll: "PC100",      label: "Profit Center",                  dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "WIC",        label: "Einkäufergruppe",                dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", soll: "",            label: "Dispomerkmal",                   dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "ZI1",        label: "Disponent",                      dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", soll: "",            label: "Losgrössenverfahren",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::2:22", soll: "",            label: "Minimale Losgrösse",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", soll: "E",          label: "Beschaffungsart",                dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:73", soll: "2000",       label: "Produktionslagerort",            dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:23", soll: "1",          label: "Retrograde Entnahme",            dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:23", soll: "1",          label: "Eigenfertigungszeit",            dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", soll: "Z04",        label: "Horizontschlüssel",              dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:73", soll: "1",          label: "Bedarfsvorlaufzeit",             dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:23", soll: "2",          label: "Bedarfsvorlaufzeit (Kz.)",       dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:23", soll: "2",          label: "WE-Bearbeitungszeit",            dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::1:2",  soll: "X",          label: "Erw. Planung aktiv",            dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::2:23", soll: "2 PP/DS eingeschränkt - nur Eigenfertigung", label: "Umfangsbeschränkung (PP/DS eingeschränkt – nur Eigenfertigung)", dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::2:72", soll: "Y_WK_01",    label: "Umfangsprofil",                  dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::1:63", soll: "SAP_PP_002", label: "PPS-Heuristiken",                dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::4:24", soll: "2",          label: "PP-Planungsverfahren",           dynamic: false, aktiv: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", soll: "ZI1",        label: "Fertigungssteuerer",             dynamic: false, aktiv: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:57", soll: "2000",       label: "Lagerort (AV)",                  dynamic: false, aktiv: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", soll: "ZIK001",     label: "Fertigungsst. Profil",           dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", soll: "",           label: "Herkunftsgruppe",                dynamic: true,  aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  soll: "X",          label: "Herkunft Material",              dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", soll: "",           label: "Kalkulationslosgrösse",          dynamic: true,  aktiv: true },
      { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::4:22", soll: "",           label: "Preiseinheit",                   dynamic: true,  aktiv: true },
      // Disposition 3 – aus 1000 übernommen (dynamic) ausser Ges. Wiederbeschaffungszeit (fix 1)
      { tab: "Disposition 3",        id: "M0:46:1:2B270:3::1:23", soll: "",           label: "Strategiegruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 3",        id: "M0:46:1:2B270:3::2:23", soll: "",           label: "Verrechnungsmodus",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 3",        id: "M0:46:1:2B270:3::2:79", soll: "",           label: "Verrechnungsinterv. rückw.",     dynamic: true,  aktiv: true },
      { tab: "Disposition 3",        id: "M0:46:1:2B270:3::3:23", soll: "",           label: "Verrechnungsinterv. vorw.",      dynamic: true,  aktiv: true },
      { tab: "Disposition 3",        id: "M0:46:1:2B270:4::2:23", soll: "1",          label: "Ges. Wiederbeschaffungszeit",    dynamic: false, aktiv: true },
    ];
  }

  function _getDefaultRegeln2210() {
    return [
      { tab: "Vertrieb: VerkOrg 1",  id: "M0:46:1:2B259:2::6:22", soll: "1000",   label: "Auslieferungswerk",          dynamic: false, aktiv: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", soll: "ZK",     label: "Verfügbarkeitsprüfung",      dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "WIC",    label: "Einkäufergruppe",            dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "ZI1",    label: "Disponent",                  dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::2:22", soll: "",       label: "Minimale Losgrösse",         dynamic: false, aktiv: true, nurLesen: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", soll: "F",      label: "Beschaffungsart",            dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:23", soll: "40",     label: "Sonderbeschaffung",          dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:73", soll: "2211",   label: "Lagerort Fremdbeschaffung",  dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", soll: "Z04",    label: "Horizontschlüssel",          dynamic: false, aktiv: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", soll: "ZI1",    label: "Fertigungssteuerer",         dynamic: false, aktiv: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", soll: "ZIK001", label: "Fertigungsst. Profil",       dynamic: false, aktiv: true },
    ];
  }

  function _loadRegeln(cb) {
    _regeln2230 = _getDefaultRegeln2230();
    _regeln2210 = _getDefaultRegeln2210();
    if (cb) cb();
  }

  // ── Materialtyp-Erkennung ─────────────────────────────────────────────────
  function _getMatTyp(matnr) {
    var s = (matnr || "").trim();
    var p2 = s.substring(0, 2);
    var p4 = s.substring(0, 4);
    if (p4 === "1000" || p4 === "2000") return "HALB_FERT";
    if (p2 === "15") return "15";
    if (p2 === "45") return "45";
    if (p2 === "55") return "55";
    if (p2 === "65") return "65";
    if (p2 === "60") return "60";
    return "HALB_FERT"; // Fallback
  }

  // ── Regelsets ROH/WKZ ────────────────────────────────────────────────────

  function _getDefaultRegeln2230_15() {
    return [
      { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", soll: "",        label: "Auslieferungswerk",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", soll: "PC100",  label: "Profit Center",                  dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::1:64", soll: "",        label: "Dispositionsgruppe",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "",        label: "Einkäufergruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", soll: "",        label: "Dispomerkmal",                   dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "",        label: "Disponent",                      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", soll: "",        label: "Losgrössenverfahren",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:73", soll: "2231",    label: "Produktionslagerort",            dynamic: false, aktiv: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", soll: "ZI1",     label: "Fertigungssteuerer",             dynamic: false, aktiv: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", soll: "ZIK001",  label: "Fertigungsst. Profil",           dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", soll: "",        label: "Herkunftsgruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  soll: "X",       label: "Herkunft Material",              dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", soll: "",        label: "Kalkulationslosgrösse",          dynamic: true,  aktiv: true, alwaysShow: true },
    ];
  }

  function _getDefaultRegeln2230_45() {
    return [
      { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", soll: "",        label: "Auslieferungswerk",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", soll: "",        label: "Verfügbarkeitsprüfung",          dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:4::1:52", soll: "Z001",   label: "Ladegruppe",                     dynamic: false, aktiv: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", soll: "PC100",  label: "Profit Center",                  dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::1:64", soll: "",        label: "Dispositionsgruppe",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "WIC",     label: "Einkäufergruppe",                dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", soll: "",        label: "Dispomerkmal",                   dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "",        label: "Disponent",                      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", soll: "",         label: "Losgrössenverfahren",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", soll: "F",       label: "Beschaffungsart",                dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:23", soll: "40",      label: "Sonderbeschaffung",              dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:73", soll: "2000",    label: "Lagerort Fremdbeschaffung",      dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:73", soll: "",        label: "Chargenerfassung",               dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:23", soll: "",        label: "Retrograde Entnahme",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:73", soll: "",        label: "Vorgeschlagener PVB",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:23", soll: "",        label: "Feinabruf",                      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::5:73", soll: "",        label: "Bestandsfindungsgruppe",         dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:23", soll: "",        label: "Eigenfertigung",                 dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:23", soll: "",        label: "WE-Bearbeitungszeit",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:73", soll: "",        label: "Planungskalender",               dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", soll: "",        label: "Horizontschlüssel",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::1:23", soll: "",        label: "Sicherheitsbestand",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::1:73", soll: "",        label: "Lieferbereitschaft",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::2:23", soll: "",        label: "Min. Sicherheitsbestand",        dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::2:73", soll: "",        label: "Reichweitenprofil",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:23", soll: "",        label: "Bedarfsvorlaufzeit (Kz.)",       dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:73", soll: "",        label: "Bedarfsvorlaufzeit (Tage)",      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::4:23", soll: "",        label: "Bedarfsvorlaufprofil",           dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::1:2",  soll: "X",       label: "Erw. Planung aktiv",             dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::2:23", soll: "1 PP/DS - nur Anzeige", label: "Umfangsbeschränkung",       dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::1:63", soll: "SAP_PP_002", label: "PPS-Heuristiken",            dynamic: false, aktiv: true },
      { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::4:24", soll: "2",       label: "PP-Planungsverfahren",           dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", soll: "",        label: "Herkunftsgruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  soll: "X",       label: "Herkunft Material",              dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", soll: "",        label: "Kalkulationslosgrösse",          dynamic: true,  aktiv: true, alwaysShow: true },
    ];
  }

  function _getDefaultRegeln2230_65() {
    return [
      { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", soll: "",        label: "Auslieferungswerk",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", soll: "",        label: "Verfügbarkeitsprüfung",          dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:4::1:52", soll: "Z001",   label: "Ladegruppe",                     dynamic: false, aktiv: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", soll: "PC100",  label: "Profit Center",                  dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::1:64", soll: "",        label: "Dispositionsgruppe",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "",        label: "Einkäufergruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", soll: "",        label: "Dispomerkmal",                   dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "",        label: "Disponent",                      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", soll: "F",       label: "Beschaffungsart",                dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:23", soll: "40",      label: "Sonderbeschaffung",              dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:73", soll: "2000",    label: "Produktionslagerort",            dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:73", soll: "2000",    label: "Lagerort Fremdbeschaffung",      dynamic: false, aktiv: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:73", soll: "",        label: "Chargenerfassung",               dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:23", soll: "",        label: "Retrograde Entnahme",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:73", soll: "",        label: "Vorgeschlagener PVB",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:23", soll: "",        label: "Feinabruf",                      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:2::5:73", soll: "",        label: "Bestandsfindungsgruppe",         dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:23", soll: "",        label: "Eigenfertigung",                 dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:23", soll: "",        label: "WE-Bearbeitungszeit",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:73", soll: "",        label: "Planungskalender",               dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", soll: "",        label: "Horizontschlüssel",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::1:23", soll: "",        label: "Sicherheitsbestand",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::1:73", soll: "",        label: "Lieferbereitschaft",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::2:23", soll: "",        label: "Min. Sicherheitsbestand",        dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::2:73", soll: "",        label: "Reichweitenprofil",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:23", soll: "",        label: "Bedarfsvorlaufzeit (Kz.)",       dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:73", soll: "",        label: "Bedarfsvorlaufzeit (Tage)",      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:4::4:23", soll: "",        label: "Bedarfsvorlaufprofil",           dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", soll: "",        label: "Fertigungssteuerer",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", soll: "",        label: "Fertigungsst. Profil",           dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::5:22", soll: "",        label: "Seriennummernprofil",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", soll: "",        label: "Herkunftsgruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  soll: "X",       label: "Herkunft Material",              dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", soll: "",        label: "Kalkulationslosgrösse",          dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::3:22", soll: "",        label: "Preissteuerung",                 dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::4:22", soll: "",        label: "Preiseinheit",                   dynamic: true,  aktiv: true, alwaysShow: true },
    ];
  }

  function _getDefaultRegeln2230_60() {
    return [
      { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", soll: "",        label: "Auslieferungswerk",              dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", soll: "PC100",  label: "Profit Center",                  dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::1:64", soll: "",        label: "Dispositionsgruppe",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "",        label: "Einkäufergruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", soll: "",        label: "Dispomerkmal",                   dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "",        label: "Disponent",                      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", soll: "",        label: "Losgrössenverfahren",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::2:22", soll: "",        label: "Minimale Losgrösse",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", soll: "",        label: "Herkunftsgruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  soll: "X",       label: "Herkunft Material",              dynamic: false, aktiv: true },
    ];
  }

  function _getDefaultRegeln2230_55() {
    return [
      { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", soll: "",        label: "Auslieferungswerk",              dynamic: true,  aktiv: true, alwaysShow: true },
      // kein VFP, keine Ladegruppe bei 55xxx
      { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", soll: "PC100",  label: "Profit Center",                  dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::1:64", soll: "",        label: "Dispositionsgruppe",             dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", soll: "WIC",     label: "Einkäufergruppe",                dynamic: false, aktiv: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", soll: "",        label: "Dispomerkmal",                   dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", soll: "",        label: "Disponent",                      dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", soll: "",        label: "Losgrössenverfahren",            dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:73", soll: "0",       label: "Gepl. Auslieferungszeit",        dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", soll: "",        label: "Herkunftsgruppe",                dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  soll: "X",       label: "Herkunft Material",              dynamic: false, aktiv: true },
      { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", soll: "",        label: "Kalkulationslosgrösse",          dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::3:22", soll: "",        label: "Preissteuerung",                 dynamic: true,  aktiv: true, alwaysShow: true },
      { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::4:22", soll: "",        label: "Preiseinheit",                   dynamic: true,  aktiv: true, alwaysShow: true },
    ];
  }

  // ── Ergebnis aus History holen ────────────────────────────────────────────
  function _findEntry(hist, matnr, werk, since) {
    since = since || 0;
    for (var i = 0; i < hist.length; i++) {
      var e = hist[i];
      if (e.matnr === matnr && (e.werk || "1000") === werk && e.ts >= since) return e;
    }
    return null;
  }

  // ── Validierung: Felder prüfen ────────────────────────────────────────────
  function _validate(matnr, entry2210, entry2230) {
    var checks = [];

    // Materialtyp erkennen und passendes Regelset wählen
    var _typ = _getMatTyp(matnr);
    var _aktRegeln2230 = _typ === "15" ? _getDefaultRegeln2230_15()
                       : _typ === "45" ? _getDefaultRegeln2230_45()
                       : _typ === "55" ? _getDefaultRegeln2230_55()
                       : _typ === "65" ? _getDefaultRegeln2230_65()
                       : _typ === "60" ? _getDefaultRegeln2230_60()
                       : (_regeln2230 || _getDefaultRegeln2230()); // HALB_FERT

    // 1000 Pflichtfelder prüfen – nur bei HALB/FERT, bei ROH/WKZ alles nurLesen
    var _isRohWkz = (_typ !== "HALB_FERT");
    if (entry2210) {
      (_regeln2210 || REGELN_2210).filter(function(r) { return r.aktiv !== false; }).forEach(function(regel) {
        var istRaw = entry2210 && entry2210.fields && entry2210.fields[regel.id];
        var ist = istRaw ? (istRaw.val || "").trim() : null;
        if (regel.nurLesen || _isRohWkz) return; // ROH/WKZ: kein MM02, keine Prüfzeilen
        if (ist === null) {
          checks.push({ label: regel.label + " [1000]", tab: regel.tab, id: regel.id, soll: regel.soll, ist: "(nicht im Scan)", ok: false, skip: false, noScan: true, werk: "1000" });
        } else {
          checks.push({ label: regel.label + " [1000]", tab: regel.tab, id: regel.id, soll: regel.soll, ist: ist, ok: (ist === regel.soll), skip: false, werk: "1000" });
        }
      });
    }

    // 2000 Pflichtfelder prüfen
    _aktRegeln2230.filter(function(r) { return r.aktiv !== false; }).forEach(function(regel) {
      var istRaw = entry2230 && entry2230.fields && entry2230.fields[regel.id];
      var ist = istRaw ? (istRaw.val || "").trim() : null;

      if (regel.dynamic) {
        // Dynamische Felder: muss gleich sein wie 1000
        var ist2210Raw = entry2210 && entry2210.fields && entry2210.fields[regel.id];
        var ist2210 = ist2210Raw ? (ist2210Raw.val || "").trim() : null;

        if (ist2210 === null) {
          if (regel.alwaysShow) {
            checks.push({ label: regel.label, tab: regel.tab, id: regel.id, soll: "(wie 1000)", ist: ist || "(leer)", ok: null, skip: false, infoOnly: true, dynamic: true, ist2210: null });
          } else {
            checks.push({ label: regel.label, tab: regel.tab, id: regel.id, soll: "(wie 1000)", ist: ist || "(leer)", ok: null, skip: true, dynamic: true, ist2210: null });
          }
        } else if (!ist2210 || ist2210 === "0") {
          if (regel.alwaysShow) {
            checks.push({ label: regel.label, tab: regel.tab, id: regel.id, soll: "(wie 1000)", ist: ist || "(leer)", ok: null, skip: false, infoOnly: true, dynamic: true, ist2210: ist2210 });
          } else {
            checks.push({ label: regel.label, tab: regel.tab, id: regel.id, soll: "(wie 1000)", ist: ist || "(leer)", ok: null, skip: true, dynamic: true, ist2210: ist2210 });
          }
        } else {
          var ok = (ist !== null && ist === ist2210);
          checks.push({ label: regel.label, tab: regel.tab, id: regel.id, soll: ist2210, ist: ist || "(leer)", ok: ok, skip: false, dynamic: true, ist2210: ist2210 });
        }
      } else {
        // Feste Felder: muss exakt dem Soll-Wert entsprechen
        if (ist === null) {
          checks.push({ label: regel.label, tab: regel.tab, id: regel.id, soll: regel.soll, ist: "(nicht im Scan)", ok: false, skip: false, noScan: true });
        } else {
          // Checkbox-Normalisierung: aria-checked liefert "true"/"false" → "X"/""
          var istNorm = (ist === "true") ? "X" : (ist === "false") ? "" : ist;
          var ok = regel.allowedValues
            ? regel.allowedValues.indexOf(istNorm) !== -1
            : (istNorm === regel.soll);
          checks.push({ label: regel.label, tab: regel.tab, id: regel.id, soll: regel.soll, ist: istNorm, ok: ok, skip: false, allowedValues: regel.allowedValues || null });
        }
      }
    });


    var total   = checks.filter(function(c) { return !c.skip && !c.noScan; }).length;
    var ok      = checks.filter(function(c) { return !c.skip && !c.noScan && c.ok === true; }).length;
    var fehler  = checks.filter(function(c) { return !c.skip && !c.noScan && c.ok === false; }).length;
    var skip    = checks.filter(function(c) { return c.skip; }).length;
    var noScan  = checks.filter(function(c) { return c.noScan; }).length;

    return { matnr: matnr, typ: _typ, checks: checks, total: total, ok: ok, fehler: fehler, skip: skip };
  }

  // ── Hauptscan-Orchestrierung ──────────────────────────────────────────────
  var _scanQueue   = [];   // [{matnr, werk}]
  var _scanTimes   = {};   // key: matnr+"__"+werk → ts
  var _scanResults = {};   // key: matnr+"__"+werk → entry
  var _scanIdx     = 0;
  var _scanTabId   = null;
  var _panelTabId  = null;
  var _storageListener = null;
  var _matnrList   = [];
  var _sessionStart = 0;

  // Gibt die benötigten Feld-IDs für einen Scan zurück – nur Felder des passenden Typs
  function _getWerkValFields(matnr) {
    var typ = _getMatTyp(matnr);
    var regeln2230 = typ === "15" ? _getDefaultRegeln2230_15()
                   : typ === "45" ? _getDefaultRegeln2230_45()
                   : typ === "55" ? _getDefaultRegeln2230_55()
                   : typ === "65" ? _getDefaultRegeln2230_65()
                   : typ === "60" ? _getDefaultRegeln2230_60()
                   : (_regeln2230 || _getDefaultRegeln2230());
    var fields = [];
    regeln2230.forEach(function(r) { if (r.id && fields.indexOf(r.id) === -1) fields.push(r.id); });
    (_regeln2210 || _getDefaultRegeln2210()).forEach(function(r) { if (r.id && fields.indexOf(r.id) === -1) fields.push(r.id); });
    return fields;
  }

  function _startValidationScan(matnrs) {
    if (!_regeln2230) { _loadRegeln(function() { _startValidationScan(matnrs); }); return; }
    _matnrList   = matnrs;
    _scanQueue   = [];
    _scanTimes   = {};
    _scanResults = {};
    _scanIdx     = 0;
    _sessionStart = Date.now();

    matnrs.forEach(function(m) {
      _scanQueue.push({ matnr: m, werk: "1000" });
      _scanQueue.push({ matnr: m, werk: "2000" });
    });

    _setStatus("Scanne 1 / " + _scanQueue.length + "…", "#3B8BF5");
    _setProgressBar(0);

    // Panel-Tab-ID via background holen (chrome.tabs nicht in Content Scripts verfügbar)
    chrome.runtime.sendMessage({ type: "getActiveTabId" }, function(resp) {
      if (resp && resp.tabId) _panelTabId = resp.tabId;
    });

    // Erstes Item: neuen Tab öffnen (active:true damit kein Throttling)
    var _item0 = _scanQueue[0];
    var _ts0 = Date.now();
    _scanTimes[_item0.matnr + "__" + _item0.werk] = _ts0;
    try {
      localStorage.removeItem("sapCompareWerk");
      localStorage.setItem("sapCompareMode",     "1");
      localStorage.setItem("sapExcelOnlyMode",   "1");
      localStorage.setItem("sapWerkValMode",     "1");
      localStorage.setItem("sapWerkValFields",   JSON.stringify(_getWerkValFields(_item0.matnr)));
      localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: _item0.matnr, werk: _item0.werk, ts: _ts0 }));
    } catch(e) {}

    var _sapBase = "https://sap.example.com";
    var _sapPath = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#Material-display?sap-ui-tech-hint=GUI";
    function _trySend(attempts) {
      console.log("[WerkVal] sendMessage openCompareTab, attempts left:", attempts);
      chrome.runtime.sendMessage({ type: "openCompareTab", url: _sapBase + _sapPath }, function(resp) {
        if (chrome.runtime.lastError) {
          console.warn("[WerkVal] sendMessage error:", chrome.runtime.lastError.message, "attempts left:", attempts);
          if (attempts > 0) { setTimeout(function() { _trySend(attempts - 1); }, 500); }
          return;
        }
        console.log("[WerkVal] Tab geöffnet, tabId:", resp && resp.tabId);
        if (resp && resp.tabId) _scanTabId = resp.tabId;
      });
    }
    _trySend(3);

    _startPoll();
  }

  function _kickoffNext(openNewTab) {
    if (_scanIdx >= _scanQueue.length) return;
    var item = _scanQueue[_scanIdx];
    var ts   = Date.now();
    _scanTimes[item.matnr + "__" + item.werk] = ts;

    try {
      localStorage.setItem("sapCompareMode",   "1");
      localStorage.setItem("sapExcelOnlyMode", "1");
      localStorage.setItem("sapWerkValMode",   "1");
      localStorage.setItem("sapWerkValFields", JSON.stringify(_getWerkValFields(item.matnr)));
      if (item.werk !== "1000") {
        localStorage.setItem("sapCompareWerk", item.werk);
      } else {
        localStorage.removeItem("sapCompareWerk");
      }
      localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: item.matnr, werk: item.werk, ts: ts }));
    } catch(e) {}
  }

  function _startPoll() {
    if (_storageListener) {
      try { chrome.storage.onChanged.removeListener(_storageListener); } catch(e) {}
    }
    _storageListener = function(changes, area) {
      if (area !== "local") return;
      if (!changes[HIST_KEY]) return;
      var res = {}; res[HIST_KEY] = changes[HIST_KEY].newValue;
      _pollTick(res);
    };
    chrome.storage.onChanged.addListener(_storageListener);
    chrome.storage.local.get(HIST_KEY, function(res) { _pollTick(res); });
  }

  function _pollTick(res) {
    var hist = (res && res[HIST_KEY]) ? res[HIST_KEY] : [];
    if (_scanIdx >= _scanQueue.length) return;

    var item = _scanQueue[_scanIdx];
    var key  = item.matnr + "__" + item.werk;
    var ts   = _scanTimes[key] || _sessionStart;
    var entry = _findEntry(hist, item.matnr, item.werk, ts);

    // Timeout 90s – mit sichtbarem Feedback
    if (!entry) {
      if ((Date.now() - ts) > 90000) {
        _scanResults[key] = null;
        _setStatus("⚠ Timeout: " + item.matnr + " [" + item.werk + "] – übersprungen", "#f0c040");
        _scanIdx++;
        _advanceScan();
      }
      return;
    }

    _scanResults[key] = entry;
    _scanIdx++;
    _advanceScan();
  }

  function _advanceScan() {
    var pct = Math.round((_scanIdx / _scanQueue.length) * 100);
    _setProgressBar(pct);

    if (_scanIdx >= _scanQueue.length) {
      // Fertig
      try {
        localStorage.removeItem("sapCompareMode");
        localStorage.removeItem("sapExcelOnlyMode");
        localStorage.removeItem("sapCompareWerk");
        localStorage.removeItem("sapSkipZusatzdaten");
        localStorage.removeItem("sapWerkValMode");
        localStorage.removeItem("sapWerkValFields");
      } catch(e) {}

      if (_storageListener) {
        try { chrome.storage.onChanged.removeListener(_storageListener); } catch(e) {}
        _storageListener = null;
      }
      chrome.runtime.sendMessage({ type: "closeCompareTab" });
      _scanTabId = null;
      if (_panelTabId) {
        chrome.runtime.sendMessage({ type: "activateTab", tabId: _panelTabId });
      }

      _lastScanTs = Date.now();
      _setStatus("Scan fertig – validiere…", "#00d68f");
      _setProgressBar(100);

      _results = [];
      _matnrList.forEach(function(matnr) {
        var e2210 = _scanResults[matnr + "__2210"] || null;
        var e2230 = _scanResults[matnr + "__2230"] || null;
        var res   = _validate(matnr, e2210, e2230);
        _results.push(res);

        // Analytics: gelesene Ist-Werte aus Werkvalidierungs-Scan erfassen
        if (window.SAPAnalytics) {
          // Werk 2000 – alle nicht-leeren Ist-Werte + Validierungsstatus
          if (e2230 && e2230.fields) {
            var fm2230 = {};
            Object.keys(e2230.fields).forEach(function(fid) {
              var f = e2230.fields[fid];
              if (f && f.name && f.val) fm2230[fid] = { name: f.name, val: f.val };
            });
            fm2230["__wv_status"] = { name: "WV-Status 2000", val: res.fehler === 0 ? "OK" : "FEHLER (" + res.fehler + ")" };
            window.SAPAnalytics.record(matnr, fm2230, null, "2000");
          }
          // Werk 1000 – ebenfalls erfassen wenn vorhanden
          if (e2210 && e2210.fields) {
            var fm2210 = {};
            Object.keys(e2210.fields).forEach(function(fid) {
              var f = e2210.fields[fid];
              if (f && f.name && f.val) fm2210[fid] = { name: f.name, val: f.val };
            });
            window.SAPAnalytics.record(matnr, fm2210, null, "1000");
          }
        }
      });

      try {
        var toSave = {}; toSave[RES_KEY] = _results;
        chrome.storage.local.set(toSave);
      } catch(e) {}

      _renderResults();
      return;
    }

    var next = _scanQueue[_scanIdx];
    var werkColor = next.werk === "1000" ? "#3fb950" : "#79c0ff";
    _setStatus(
      "Scanne " + (_scanIdx + 1) + " / " + _scanQueue.length +
      ": " + next.matnr + " <span style='color:" + werkColor + "'>[" + next.werk + "]</span>",
      "#3B8BF5"
    );

    var nextTs = Date.now();
    _scanTimes[next.matnr + "__" + next.werk] = nextTs;

    try {
      if (next.werk !== "1000") {
        localStorage.setItem("sapCompareWerk", next.werk);
      } else {
        localStorage.removeItem("sapCompareWerk");
      }
      localStorage.setItem("sapWerkValFields", JSON.stringify(_getWerkValFields(next.matnr)));
      localStorage.setItem("sapAutoScan", JSON.stringify({ matnr: next.matnr, werk: next.werk, ts: nextTs }));
      chrome.runtime.sendMessage({ type: "pressF3InTab", tabId: _scanTabId, matnr: next.matnr, werk: next.werk });
    } catch(e) {}
  }


  // ── UI Helpers ────────────────────────────────────────────────────────────
  function _esc(s) {
    return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  function _setStatus(html, color) {
    var el = document.getElementById("wv-status");
    if (el) { el.innerHTML = html; el.style.color = color || "#8a9ab8"; }
  }

  function _setProgressBar(pct) {
    var el = document.getElementById("wv-progress-inner");
    if (el) el.style.width = pct + "%";
    var lbl = document.getElementById("wv-progress-lbl");
    if (lbl) lbl.textContent = pct + "%";
  }

  // ── Ergebnisse rendern ────────────────────────────────────────────────────
  function _renderResults() {
    var body = document.getElementById("wv-body");
    if (!body) return;

    if (!_results || _results.length === 0) {
      body.innerHTML = "<div style='padding:20px;color:#4a5a7a;text-align:center;'>Keine Ergebnisse.</div>";
      return;
    }

    var html = "";

    _results.forEach(function(r, rIdx) {
      var statusColor = r.fehler > 0 ? "#f87171" : "#4ade80";
      var statusIcon  = r.fehler > 0 ? "❌" : "✅";
      var statusText  = r.fehler > 0
        ? r.fehler + " Fehler, " + r.ok + "/" + r.total + " OK"
        : "Alle " + r.ok + "/" + r.total + " Felder korrekt";

      // Gruppierung: erst 1000, dann 2000 – getrennt nach Werk
      function _renderChecks(checks) {
        var tg = {};
        checks.forEach(function(c) { if (!tg[c.tab]) tg[c.tab] = []; tg[c.tab].push(c); });
        var out = "";
        Object.keys(tg).forEach(function(tab) {
          var rows = tg[tab];
          var tabFehler = rows.filter(function(c) { return !c.skip && !c.noScan && c.ok === false; }).length;
          var tabColor  = tabFehler > 0 ? "#f87171" : "#4a5a7a";
          out += "<div style='margin:0 0 6px 0;'>";
          out += "<div style='font-size:10px;font-weight:600;color:" + tabColor + ";text-transform:uppercase;letter-spacing:0.06em;padding:4px 0 2px 4px;border-bottom:1px solid rgba(255,255,255,0.04);margin-bottom:4px;'>" + _esc(tab) + (tabFehler > 0 ? " <span style='color:#f87171;'>(" + tabFehler + "❌)</span>" : "") + "</div>";
          rows.forEach(function(c) {
            var icon;
            if (c.skip)          { icon = "⏭"; }
            else if (c.infoOnly) { icon = "ℹ️"; }
            else if (c.noScan)   { icon = "⚪"; }
            else if (c.ok)       { icon = "✅"; }
            else                 { icon = "❌"; }
            out += "<div style='display:flex;gap:6px;align-items:flex-start;padding:3px 6px;border-radius:4px;background:" + (c.ok === true ? "rgba(74,222,128,0.04)" : c.infoOnly ? "rgba(99,102,241,0.04)" : (c.skip || c.noScan) ? "transparent" : "rgba(248,113,113,0.06)") + ";margin-bottom:2px;'>";
            out += "<span style='flex-shrink:0;font-size:11px;margin-top:1px;'>" + icon + "</span>";
            out += "<div style='flex:1;min-width:0;'>";
            out += "<div style='font-size:11px;color:#c9d3e8;font-weight:500;'>" + _esc(c.label) + "</div>";
            if (c.skip) {
              out += "<div style='font-size:10px;color:#374151;margin-top:1px;'>Übersprungen – dynamisch aus 1000</div>";
            } else if (c.infoOnly) {
              out += "<div style='font-size:10px;color:#6366f1;margin-top:1px;'>";
              out += "<span style='color:#8a9ab8;'>≡ 1000</span> <span style='color:#6366f1;font-family:monospace;font-weight:600;'>" + _esc(c.ist2210 || "(leer)") + "</span>";
              out += " &nbsp;|&nbsp; <span style='color:#8a9ab8;'>Ist:</span> <span style='color:#4a5a7a;font-family:monospace;font-weight:600;'>" + _esc(c.ist || "(leer)") + "</span>";
              out += "</div>";
            } else if (c.noScan) {
              out += "<div style='font-size:10px;color:#374151;margin-top:1px;'>Nicht im Scan erfasst</div>";
            } else {
              var _fmtVal = function(v) { return v === "X" ? "✓ gesetzt" : (v === "" && c.soll === "X") ? "✗ nicht gesetzt" : v; };
              out += "<div style='font-size:10px;color:#4a5a7a;margin-top:1px;'>";
              if (c.dynamic) {
                // Dynamic: ≡ 1000 Zeile + Ist
                out += "<span style='color:#8a9ab8;'>≡ 1000:</span> <span style='color:#a78bfa;font-weight:600;font-family:monospace;'>" + _esc(_fmtVal(c.ist2210 || "")) + "</span>";
                out += " &nbsp;|&nbsp; ";
                out += "<span style='color:#8a9ab8;'>Ist:</span> <span style='color:" + (c.ok ? "#4ade80" : "#f87171") + ";font-weight:600;font-family:monospace;'>" + _esc(_fmtVal(c.ist) || "(leer)") + "</span>";
              } else {
                // Fix: Soll + Ist
                out += "<span style='color:#8a9ab8;'>Soll:</span> <span style='color:#a78bfa;font-weight:600;font-family:monospace;'>" + _esc(c.allowedValues ? c.allowedValues.map(_fmtVal).join(" / ") : _fmtVal(c.soll)) + "</span>";
                out += " &nbsp;|&nbsp; ";
                out += "<span style='color:#8a9ab8;'>Ist:</span> <span style='color:" + (c.ok ? "#4ade80" : "#f87171") + ";font-weight:600;font-family:monospace;'>" + _esc(_fmtVal(c.ist) || "(leer)") + "</span>";
              }
              out += "</div>";
            }
            out += "</div></div>";
          });
          out += "</div>";
        });
        return out;
      }

      var checks2210 = r.checks.filter(function(c) { return c.werk === "1000" && (!_nurFehler || c.ok === false); });
      var checks2230 = r.checks.filter(function(c) { return c.werk !== "1000" && (!_nurFehler || c.ok === false); });
      var tabHtml = "";
      if (checks2210.length > 0) {
        tabHtml += "<div style='font-size:10px;font-weight:700;color:#3fb950;text-transform:uppercase;letter-spacing:0.08em;padding:4px 4px;margin-bottom:4px;border-bottom:1px solid rgba(63,185,80,0.15);'>── Werk 1000</div>";
        tabHtml += _renderChecks(checks2210);
      }
      if (checks2230.length > 0) {
        tabHtml += "<div style='font-size:10px;font-weight:700;color:#79c0ff;text-transform:uppercase;letter-spacing:0.08em;padding:4px 4px;margin-top:6px;margin-bottom:4px;border-bottom:1px solid rgba(121,192,255,0.15);'>── Werk 2000</div>";
        tabHtml += _renderChecks(checks2230);
      }

      html += "<div class='wv-mat-row' style='border:1px solid " + (r.fehler > 0 ? "rgba(248,113,113,0.25)" : "rgba(74,222,128,0.15)") + ";border-radius:10px;margin-bottom:10px;overflow:hidden;'>";

      // Header – klickbar zum Aufklappen
      html += "<div class='wv-mat-hdr' data-idx='" + rIdx + "' style='display:flex;align-items:center;gap:10px;padding:10px 14px;background:" + (r.fehler > 0 ? "rgba(248,113,113,0.07)" : "rgba(74,222,128,0.05)") + ";cursor:pointer;user-select:none;'>";
      html += "<span style='font-size:16px;'>" + statusIcon + "</span>";
      html += "<span style='font-size:13px;font-weight:700;color:#e2eaf8;font-family:monospace;'>" + _esc(r.matnr) + "</span>";
      if (r.typ) {
        var _typColor = r.typ === "HALB_FERT" ? "#a78bfa" : r.typ === "45" ? "#4ade80" : r.typ === "65" ? "#f0c040" : r.typ === "15" ? "#4fc3f7" : r.typ === "55" ? "#f97316" : "#fb923c";
        var _typLabel = r.typ === "HALB_FERT" ? "HALB/FERT" : r.typ === "45" ? "45xxx Zukauf" : r.typ === "65" ? "65xxx Werkzeug" : r.typ === "15" ? "15xxx ROH intern" : r.typ === "55" ? "55xxx" : "60xxx Verpackung";
        html += "<span style='font-size:10px;font-weight:700;color:" + _typColor + ";background:rgba(255,255,255,0.05);border-radius:4px;padding:1px 6px;'>" + _esc(_typLabel) + "</span>";
      }
      html += "<span style='flex:1;font-size:11px;color:" + statusColor + ";'>" + _esc(statusText) + "</span>";
      if (r.skip > 0) {
        html += "<span style='font-size:10px;color:#374151;'>(" + r.skip + " übersprungen)</span>";
      }
      html += "<span class='wv-chevron' style='font-size:12px;color:#4a5a7a;transition:transform 0.2s;'>▼</span>";
      html += "</div>";

      // Detail – immer eingeklappt
      var detailDisplay = "none";
      html += "<div class='wv-mat-detail' data-idx='" + rIdx + "' style='display:" + detailDisplay + ";padding:10px 14px;background:#080e1a;border-top:1px solid rgba(255,255,255,0.05);'>";
      html += tabHtml;
      html += "</div>";

      html += "</div>";
    });

    // Zusammenfassung oben
    var totalFehler = _results.reduce(function(s, r) { return s + r.fehler; }, 0);
    var totalOK     = _results.filter(function(r) { return r.fehler === 0; }).length;
    var _tsStr = "";
    if (_lastScanTs) {
      var _d = new Date(_lastScanTs);
      _tsStr = _d.getHours() + ":" + ("0"+_d.getMinutes()).slice(-2);
    }
    var summaryHtml = "<div style='padding:10px 14px;margin-bottom:8px;background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.15);border-radius:8px;font-size:12px;'>";
    summaryHtml += "<div style='display:flex;align-items:center;gap:8px;flex-wrap:wrap;'>";
    summaryHtml += "<span style='color:#a78bfa;font-weight:700;'>Zusammenfassung</span>";
    if (_tsStr) summaryHtml += "<span style='color:#374151;font-size:10px;'>· gescannt " + _tsStr + "</span>";
    summaryHtml += "<span style='flex:1;'></span>";
    summaryHtml += "<button id='wv-nur-fehler' style='background:" + (_nurFehler ? "#a78bfa" : "#1a1a2a") + ";border:1px solid rgba(167,139,250,0.3);border-radius:6px;padding:3px 10px;color:" + (_nurFehler ? "#0a0d14" : "#a78bfa") + ";font-size:10px;font-weight:700;cursor:pointer;'>Nur Fehler</button>";
    summaryHtml += "</div>";
    summaryHtml += "<div style='margin-top:6px;'>";
    summaryHtml += "<span style='color:#4ade80;'>" + totalOK + " Material(ien) fehlerfrei</span>";
    if (totalFehler > 0) {
      summaryHtml += " &nbsp;·&nbsp; <span style='color:#f87171;'>" + (_results.length - totalOK) + " mit Fehlern (" + totalFehler + " Feldabweichungen)</span>";
    }
    summaryHtml += "</div></div>";

    body.innerHTML = summaryHtml + html;

    // Nur-Fehler Toggle
    var nurFehlerBtn = document.getElementById("wv-nur-fehler");
    if (nurFehlerBtn) {
      nurFehlerBtn.addEventListener("click", function() {
        _nurFehler = !_nurFehler;
        _renderResults();
      });
    }

    // Click-Handler für Aufklappen
    body.querySelectorAll(".wv-mat-hdr").forEach(function(hdr) {
      hdr.addEventListener("click", function() {
        var idx     = hdr.dataset.idx;
        var detail  = body.querySelector(".wv-mat-detail[data-idx='" + idx + "']");
        var chevron = hdr.querySelector(".wv-chevron");
        if (!detail) return;
        var isOpen = detail.style.display !== "none";
        detail.style.display = isOpen ? "none" : "block";
        if (chevron) chevron.style.transform = isOpen ? "" : "rotate(180deg)";
      });
    });

    _setStatus("✓ Validierung abgeschlossen", "#4ade80");
  }

  // ── Panel aufbauen ────────────────────────────────────────────────────────
  function _buildPanel() {
    if (_panel) { _panel.style.display = "flex"; _renderResults(); return; }

    _panel = document.createElement("div");
    _panel.id = PANEL_ID;
    _panel.style.cssText = [
      "position:fixed;top:50px;right:380px;width:520px;max-height:calc(100vh - 70px)",
      "background:#0a0d14;border:1px solid rgba(167,139,250,0.25);border-radius:14px",
      "z-index:2147483645;font-family:'DM Sans',system-ui,sans-serif",
      "box-shadow:0 16px 60px rgba(0,0,0,0.7);display:flex;flex-direction:column;overflow:hidden"
    ].join(";");

    _panel.innerHTML = [
      // Header
      "<div id='wv-hdr' style='padding:12px 16px;background:#0d1628;border-bottom:1px solid rgba(167,139,250,0.12);display:flex;align-items:center;gap:10px;flex-shrink:0;cursor:grab;'>",
        "<span style='font-size:13px;font-weight:700;color:#a78bfa;letter-spacing:0.04em;'>🔍 WERKSERWEITERUNGS-VALIDIERUNG</span>",
        "<div style='flex:1;'></div>",
        "<button id='wv-close' style='background:none;border:none;color:#4a5a7a;cursor:pointer;font-size:16px;padding:0 4px;'>✕</button>",
      "</div>",

      // Input
      "<div style='padding:14px 16px;background:#080b12;border-bottom:1px solid rgba(255,255,255,0.05);flex-shrink:0;'>",
        "<div style='font-size:11px;color:#4a5a7a;text-transform:uppercase;letter-spacing:0.07em;margin-bottom:8px;'>Materialnummern</div>",
        "<textarea id='wv-matnr' placeholder='10000373&#10;10000374&#10;10000375' rows='3' style='width:100%;box-sizing:border-box;background:#060910;border:1px solid rgba(167,139,250,0.2);border-radius:8px;padding:8px 12px;font-size:13px;color:#c9d3e8;outline:none;font-family:monospace;resize:vertical;'></textarea>",
        "<div style='display:flex;align-items:center;gap:8px;margin-top:8px;'>",
          "<button id='wv-start' style='flex:1;background:#a78bfa;border:none;border-radius:8px;padding:9px 14px;color:#0a0d14;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.03em;'>▶ VALIDIEREN</button>",
          "<button id='wv-clear' style='background:#1a1a2a;border:1px solid rgba(255,255,255,0.07);border-radius:8px;padding:9px 12px;color:#4a5a7a;font-size:11px;cursor:pointer;'>Löschen</button>",
        "</div>",
        "<div style='margin-top:10px;'>",
          "<div style='display:flex;justify-content:space-between;margin-bottom:4px;'>",
            "<span id='wv-status' style='font-size:11px;color:#4a5a7a;'>Bereit</span>",
            "<span id='wv-progress-lbl' style='font-size:11px;color:#4a5a7a;'></span>",
          "</div>",
          "<div style='height:3px;background:#1a1a2a;border-radius:2px;overflow:hidden;'>",
            "<div id='wv-progress-inner' style='height:100%;width:0%;background:linear-gradient(90deg,#a78bfa,#4fc3f7);border-radius:2px;transition:width 0.3s;'></div>",
          "</div>",
        "</div>",
      "</div>",

      // Body / Ergebnisse
      "<div id='wv-body' style='flex:1;overflow-y:auto;padding:12px 14px;min-height:80px;'>",
        "<div style='color:#374151;font-size:12px;text-align:center;padding:20px;'>Materialnummern eingeben und Validieren klicken.</div>",
      "</div>",
    ].join("");

    document.body.appendChild(_panel);

    // Draggable
    var hdr = document.getElementById("wv-hdr");
    if (hdr && typeof makeDraggable === "function") makeDraggable(_panel, hdr);

    // Close
    document.getElementById("wv-close").addEventListener("click", function() {
      _panel.style.display = "none";
      try { localStorage.removeItem("sapWerkValMode"); localStorage.removeItem("sapWerkValFields"); } catch(e) {}
    });

    // Clear
    document.getElementById("wv-clear").addEventListener("click", function() {
      _results = [];
      var body = document.getElementById("wv-body");
      if (body) body.innerHTML = "<div style='color:#374151;font-size:12px;text-align:center;padding:20px;'>Materialnummern eingeben und Validieren klicken.</div>";
      _setStatus("Bereit", "#4a5a7a");
      _setProgressBar(0);
      document.getElementById("wv-progress-lbl").textContent = "";
    });

    // Start
    document.getElementById("wv-start").addEventListener("click", function() {
      var raw    = document.getElementById("wv-matnr").value || "";
      var matnrs = raw.split(/[\n\r,;]+/).map(function(s) { return s.trim(); }).filter(Boolean);
      if (matnrs.length === 0) {
        _setStatus("⚠️ Bitte Materialnummer eingeben", "#f87171");
        return;
      }
      var body = document.getElementById("wv-body");
      if (body) body.innerHTML = "<div style='color:#4a5a7a;font-size:12px;text-align:center;padding:20px;'>⏳ Scan läuft… SAP-Tab öffnet sich automatisch.</div>";
      _setProgressBar(0);
      document.getElementById("wv-progress-lbl").textContent = "";
      _startValidationScan(matnrs);
    });

    // Gespeicherte Ergebnisse laden (falls vorhanden)
    chrome.storage.local.get(RES_KEY, function(res) {
      if (res && res[RES_KEY] && res[RES_KEY].length > 0) {
        _results = res[RES_KEY];
        // Materialnummern in Textarea füllen
        var taEl = document.getElementById("wv-matnr");
        if (taEl && !taEl.value) {
          taEl.value = _results.map(function(r) { return r.matnr; }).join("\n");
        }
        _renderResults();
      }
    });
  }

  function openPanel(matnr) {
    _buildPanel();
    if (matnr) {
      var taEl = document.getElementById("wv-matnr");
      if (taEl) taEl.value = matnr;
    }
  }

  return { openPanel: openPanel };
})();
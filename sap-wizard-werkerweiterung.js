// ============================================================ (v5.0)
// sap-wizard-werkerweiterung.js
// Automatische Werkserweiterung: Material auf Werk 2000 anlegen
// Ablauf:
//   1. MM03 Werk 1000 → Kalk.Losgrösse lesen
//   2. MM01 → Matnr + Vorlagematerial + OrgEbenen 2000
//   3. 24+ Felder setzen → auto Ctrl+S
//   4. MM02 Werk 1000 → FELDER_2210 → auto Ctrl+S
// ============================================================

window.SAPWerkErweiterung = (function () {
  if (window.self !== window.top) return {}; // nur Top-Frame
  if (window.__sapWerkErweiterungLoaded) return window.SAPWerkErweiterung || {};
  window.__sapWerkErweiterungLoaded = true;

  var SAP_BASE_URL = "https://sap.example.com";
  var MM03_PATH    = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html?sap-client=100&sap-language=DE#Material-display?sap-ui-tech-hint=GUI";
  var MM01_PATH    = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html?sap-client=100&sap-language=DE#Material-create?sap-ui-tech-hint=GUI";
  var MM02_PATH    = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html?sap-client=100&sap-language=DE#Material-change?sap-ui-tech-hint=GUI";

  var STORAGE_KEY      = "sapWerkErweiterungJob";
  var STORAGE_KEY_MM02 = "sapWerkErweiterungMM02Job";
  var BATCH_KEY        = "sapWerkErweiterungBatch";

  // ── Feldkonfiguration ─────────────────────────────────────
  var FELDER = [
    // Vertrieb: VerkOrg 1
    { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", val: "AUSLIEF_HAF", label: "Auslieferungswerk",          type: "text"           },
    // Vertrieb: allg./Werk
    { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", val: "ZK",         label: "Verfügbarkeitsprüfung",      type: "text"           },
    { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:4::1:52", val: "Z001",       label: "Ladegruppe",                 type: "text"           },
    { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", val: "PC100",      label: "Profit Center",              type: "text"           },
    // Disposition 1
    { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", val: "WIC",        label: "Einkäufergruppe",            type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", val: "DISPO_MRK_HAF", label: "Dispomerkmal",               type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", val: "ZI1",        label: "Disponent",                  type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", val: "LGR_VF_HAF",  label: "Losgrössenverfahren",        type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:4::2:22", val: "KALK_LOS",   label: "Minimale Losgrösse",         type: "text"           },
    // Disposition 2
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", val: "E",          label: "Beschaffungsart",            type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:73", val: "2000",       label: "Produktionslagerort",        type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:23", val: "1",          label: "Retrograde Entnahme",        type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:23", val: "1",          label: "Eigenfertigungszeit",        type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", val: "HORI_HAF",   label: "Horizontschlüssel",          type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:73", val: "1",          label: "Bedarfsvorlaufzeit",         type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:23", val: "2",          label: "Bedarfsvorlaufzeit (Kz.)",   type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:23", val: "2",          label: "WE-Bearbeitungszeit",        type: "text"           },
    // Disposition 3
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::1:23", val: "DISPO3",     label: "Strategiegruppe",            type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::2:23", val: "DISPO3",     label: "Verrechnungsmodus",          type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::2:79", val: "DISPO3",     label: "Verrechnungsinterv. rückw.", type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::3:23", val: "DISPO3",     label: "Verrechnungsinterv. vorw.",  type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:4::2:23", val: "1",          label: "Ges. Wiederbeschaffungszeit",type: "text"           },
    // Erweiterte Planung – Checkbox, dann 2x Enter, dann Felder
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::1:2",  val: "",           label: "Erw. Planung aktiv",         type: "checkbox-enter2"},
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::2:23", val: "2",          label: "Umfangsbeschränkung",        type: "sap-combobox"   },
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::2:72", val: "Y_WK_01",    label: "Umfangsprofil",              type: "text"           },
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::1:63", val: "SAP_PP_002", label: "PPS-Heuristiken",            type: "text"           },
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::4:24", val: "2",          label: "PP-Planungsverfahren",       type: "text"           },
    // Arbeitsvorbereitung
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", val: "ZI1",        label: "Fertigungssteuerer",         type: "text"           },
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:57", val: "2000",       label: "Lagerort",                   type: "text"           },
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", val: "ZIK001",     label: "Fertigungsst. Profil",       type: "text"           },
    // Kalkulation 1
    { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", val: "HRKFT_HAF",  label: "Herkunftsgruppe",            type: "text"           },
    { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  val: "",           label: "Herkunft Material",          type: "checkbox"       },
    { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", val: "KALK_LOS",   label: "Kalkulationslosgrösse",      type: "text"           },
    // Kalkulation 2
    { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::4:22", val: "PEINH_HAF",  label: "Preiseinheit",               type: "text"           },
  ];

  var KALK_LOS_ID  = "M0:46:1:2B284:3::4:62";
  var KALK_LOS_TAB = "Kalkulation 1";

  // Disposition 3 Felder – Werte werden aus MM03 1000 gelesen
  var DISPO3_READ = [
    { id: "M0:46:1:2B270:3::1:23", label: "Strategiegruppe"            },
    { id: "M0:46:1:2B270:3::2:23", label: "Verrechnungsmodus"          },
    { id: "M0:46:1:2B270:3::2:79", label: "Verrechnungsinterv. rückw." },
    { id: "M0:46:1:2B270:3::3:23", label: "Verrechnungsinterv. vorw."  },
    { id: "M0:46:1:2B270:4::2:23", label: "Ges. Wiederbeschaffungszeit"},
  ];

  // ── Felder für MM02 Werk 1000 (Phase 8) ──────────────────
  var FELDER_2210 = [
    { tab: "Vertrieb: VerkOrg 1",  id: "M0:46:1:2B259:2::6:22", val: "1000",   label: "Auslieferungswerk",          type: "text" },
    { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", val: "ZK",     label: "Verfügbarkeitsprüfung",      type: "text" },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", val: "WIC",    label: "Einkäufergruppe",            type: "text" },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", val: "ZI1",    label: "Disponent",                  type: "text" },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", val: "F",      label: "Beschaffungsart",            type: "text" },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:23", val: "40",     label: "Sonderbeschaffung",          type: "text" },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:73", val: "2211",   label: "Lagerort Fremdbeschaffung",  type: "text" },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", val: "Z04",    label: "Horizontschlüssel",          type: "text" },
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", val: "ZI1",    label: "Fertigungssteuerer",         type: "text" },
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", val: "ZIK001", label: "Fertigungsst. Profil",       type: "text" },
  ];

  // ── Felder für ROH/Zukauf (45xxx/65xxx) MM01 Werk 2000 ───
  var FELDER_ROH = [
    // Vertrieb: VerkOrg – Auslieferungswerk aus 1000
    { tab: "Vertrieb: VerkOrg",    id: "M0:46:1:2B259:2::6:22", val: "AUSLIEF_ROH", label: "Auslieferungswerk",          type: "text"           },
    // Vertrieb: allg./Werk – dynamisch je nach Matnr-Prefix
    { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:2::4:22", val: "VFP_ROH",    label: "Verfügbarkeitsprüfung",      type: "text"           },
    { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:4::1:52", val: "LGR_ROH",    label: "Ladegruppe",                 type: "text"           },
    { tab: "Vertrieb: allg./Werk", id: "M0:46:1:2B261:6::1:29", val: "PC_ROH",     label: "Profit Center",              type: "text"           },
    // Disposition 1
    { tab: "Disposition 1",        id: "M0:46:1:2B268:2::1:64", val: "DISGR_ROH",  label: "Dispositionsgruppe",         type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:2::2:22", val: "EKG_ROH",    label: "Einkäufergruppe",            type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:3::1:22", val: "DISPO_MRK",  label: "Dispomerkmal",               type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:3::3:64", val: "DISPO_ZNT",  label: "Disponent",                  type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:4::1:22", val: "LGR_VF",     label: "Losgrössenverfahren",        type: "text"           },
    { tab: "Disposition 1",        id: "M0:46:1:2B268:4::2:22", val: "BSTMI_ROH",  label: "Minimale Losgrösse",         type: "text"           },
    // Disposition 2
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:23", val: "BSART_ROH",  label: "Beschaffungsart",            type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:23", val: "SOBSL_ROH",  label: "Sonderbeschaffung",          type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::1:73", val: "D2_ROH",     label: "Chargenerfassung",           type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:23", val: "D2_ROH",     label: "Retrograde Entnahme",        type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::3:73", val: "D2_ROH",     label: "Vorgeschlagener PVB",        type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:23", val: "D2_ROH",     label: "Feinabruf",                  type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::5:73", val: "D2_ROH",     label: "Bestandsfindungsgruppe",     type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:23", val: "D2_ROH",     label: "Eigenfertigung",             type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::1:73", val: "PLIFZ_ROH",  label: "Gepl. Auslieferungszeit",    type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:23", val: "D2_ROH",     label: "WE-Bearbeitungszeit",        type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::2:73", val: "D2_ROH",     label: "Planungskalender",           type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:3::3:23", val: "D2_ROH",     label: "Horizontschlüssel",          type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::1:23", val: "D2_ROH",     label: "Sicherheitsbestand",         type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::1:73", val: "D2_ROH",     label: "Lieferbereitschaft",         type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::2:23", val: "D2_ROH",     label: "Min. Sicherheitsbestand",    type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::2:73", val: "D2_ROH",     label: "Reichweitenprofil",          type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:23", val: "SHFLG_ROH",  label: "Bedarfsvorlaufzeit (Kz.)",   type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::3:73", val: "SHZET_ROH",  label: "Bedarfsvorlaufzeit (Tage)",  type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:4::4:23", val: "D2_ROH",     label: "Bedarfsvorlaufprofil",       type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::2:73", val: "PROD_LGORT", label: "Produktionslagerort",        type: "text"           },
    { tab: "Disposition 2",        id: "M0:46:1:2B269:2::4:73", val: "LGORT_FB",   label: "Lagerort Fremdbeschaffung",  type: "text"           },
    // Disposition 3 – aus 1000 gelesen
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::1:23", val: "DISPO3",     label: "Strategiegruppe",            type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::2:23", val: "DISPO3",     label: "Verrechnungsmodus",          type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::2:79", val: "DISPO3",     label: "Verrechnungsinterv. rückw.", type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:3::3:23", val: "DISPO3",     label: "Verrechnungsinterv. vorw.",  type: "text"           },
    { tab: "Disposition 3",        id: "M0:46:1:2B270:4::2:23", val: "1",          label: "Ges. Wiederbeschaffungszeit",type: "text"           },
    // Erweiterte Planung – nur 45xxx
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::1:2",  val: "EWP_ROH",    label: "Erw. Planung aktiv",         type: "checkbox-enter2"},
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:2::2:23", val: "UBS_ROH",    label: "Umfangsbeschränkung",        type: "sap-combobox-noenter" },
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::1:63", val: "SAP_PP_002", label: "PPS-Heuristiken",            type: "text"           },
    { tab: "Erweiterte Planung",   id: "M0:46:1:2B272:3::4:24", val: "2",          label: "PP-Planungsverfahren",       type: "text"           },
    // Arbeitsvorbereitung
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::3:22", val: "FERTS_ROH",  label: "Fertigungssteuerer",         type: "text"           },
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::4:22", val: "FERTP_ROH",  label: "Fertigungsst. Profil",       type: "text"           },
    { tab: "Arbeitsvorbereitung",  id: "M0:46:1:2B275:2::5:22", val: "SERNP_ROH",  label: "Seriennummernprofil",        type: "text"           },
    // Werksdaten/Lagerung 1 – nur 55xxx
    { tab: "Werksdaten/Lagerung1", id: "M0:46:1:2B276:2::5:27", val: "CCFIX_ROH",  label: "CC-Kennz. fixiert",          type: "checkbox"       },
    // Kalkulation 1
    { tab: "Buchhaltung 2",        id: "M0:46:1:2B283:2::4:22", val: "ABWKZ_ROH",  label: "Abwertungskennziffer",       type: "text"           },
    { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::5:22", val: "HRKFT_ROH",  label: "Herkunftsgruppe",            type: "text"           },
    { tab: "Kalkulation 1",        id: "M0:46:1:2B284:2::4:1",  val: "",           label: "Herkunft Material",          type: "checkbox"       },
    { tab: "Kalkulation 1",        id: "M0:46:1:2B284:3::4:62", val: "KALLOS_ROH", label: "Kalkulationslosgrösse",      type: "text"           },
    // Kalkulation 2
    { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::3:22", val: "VPRSV_ROH",  label: "Preissteuerung",             type: "text"           },
    { tab: "Kalkulation 2",        id: "M0:46:1:2B285:4::4:22", val: "PEINH_ROH",  label: "Preiseinheit",               type: "text"           },
  ];

  var STORAGE_KEY_ROH = "sapWerkErweiterungRohJob";

  // Zusätzliche Felder die ROH aus MM03 1000 liest
  var ROH_READ = [
    { id: "M0:46:1:2B259:2::6:22", label: "Auslieferungswerk",     tab: "Vertrieb: VerkOrg 1",  key: "auslief" },
    { id: "M0:46:1:2B283:2::4:22", label: "Abwertungskennziffer",  tab: "Buchhaltung 2",        key: "abwkz"  },
    { id: "M0:46:1:2B284:2::5:22", label: "Herkunftsgruppe",       tab: "Kalkulation 1",        key: "hrkft"  },
    { id: "M0:46:1:2B275:2::3:22", label: "Fertigungssteuerer",    tab: "Arbeitsvorbereitung",  key: "ferts",  skip15: true, skip45: true, skip55: true, skip60: true },
    { id: "M0:46:1:2B275:2::4:22", label: "Fertigungsst. Profil",  tab: "Arbeitsvorbereitung", key: "fertp",  skip15: true, skip45: true, skip55: true, skip60: true },
    { id: "M0:46:1:2B275:2::5:22", label: "Seriennummernprofil",   tab: "Arbeitsvorbereitung", key: "sernp",  skip15: true, skip45: true, skip55: true, skip60: true },
    { id: "M0:46:1:2B285:4::3:22", label: "Preissteuerung",        tab: "Kalkulation 2",       key: "vprsv",  skip60: true },
    { id: "M0:46:1:2B285:4::4:22", label: "Preiseinheit",          tab: "Kalkulation 2",       key: "peinh",  skip60: true },
    { id: "M0:46:1:2B268:4::2:22", label: "Minimale Losgrösse",    tab: "Disposition 1",       key: "bstmi"  },
    { id: "M0:46:1:2B261:2::4:22", label: "Verfügbarkeitsprüfung", tab: "Vertrieb: allg./Werk", key: "vfp" },
    { id: "M0:46:1:2B261:4::1:52", label: "Ladegruppe",            tab: "Vertrieb: allg./Werk", key: "lgr",  skip15: true, skip45: true, skip65: true },
    { id: "M0:46:1:2B268:2::1:64", label: "Dispositionsgruppe",    tab: "Disposition 1",       key: "disgr"      },
    { id: "M0:46:1:2B268:2::2:22", label: "Einkäufergruppe",       tab: "Disposition 1",       key: "ekgrp"      },
    { id: "M0:46:1:2B268:3::1:22", label: "Dispomerkmal",          tab: "Disposition 1",       key: "dispo_mrk"  },
    { id: "M0:46:1:2B268:3::3:64", label: "Disponent",             tab: "Disposition 1",       key: "dispo_znt"  },
    { id: "M0:46:1:2B268:4::1:22", label: "Losgrössenverfahren",   tab: "Disposition 1",       key: "mabvv"  },
    { id: "M0:46:1:2B269:2::1:73", label: "Chargenerfassung",         tab: "Disposition 2", key: "kzech"  },
    { id: "M0:46:1:2B269:2::3:23", label: "Retrograde Entnahme",       tab: "Disposition 2", key: "rgekz"  },
    { id: "M0:46:1:2B269:2::3:73", label: "Vorgeschlagener PVB",       tab: "Disposition 2", key: "vspvb"  },
    { id: "M0:46:1:2B269:2::4:23", label: "Feinabruf",                 tab: "Disposition 2", key: "fabkz"  },
    { id: "M0:46:1:2B269:2::5:73", label: "Bestandsfindungsgruppe",    tab: "Disposition 2", key: "eprio"  },
    { id: "M0:46:1:2B269:3::1:23", label: "Eigenfertigung",            tab: "Disposition 2", key: "dzeit"  },
    { id: "M0:46:1:2B269:3::2:23", label: "WE-Bearbeitungszeit",       tab: "Disposition 2", key: "webaz"  },
    { id: "M0:46:1:2B269:3::2:73", label: "Planungskalender",          tab: "Disposition 2", key: "mrppp"  },
    { id: "M0:46:1:2B269:3::3:23", label: "Horizontschlüssel",         tab: "Disposition 2", key: "fhori"  },
    { id: "M0:46:1:2B269:4::1:23", label: "Sicherheitsbestand",        tab: "Disposition 2", key: "eisbe"  },
    { id: "M0:46:1:2B269:4::1:73", label: "Lieferbereitschaft",        tab: "Disposition 2", key: "lgrad"  },
    { id: "M0:46:1:2B269:4::2:23", label: "Min. Sicherheitsbestand",   tab: "Disposition 2", key: "eislo"  },
    { id: "M0:46:1:2B269:4::2:73", label: "Reichweitenprofil",         tab: "Disposition 2", key: "rwpro"  },
    { id: "M0:46:1:2B269:4::3:23", label: "Bedarfsvorlaufzeit (Kz.)",  tab: "Disposition 2", key: "shflg"  },
    { id: "M0:46:1:2B269:4::3:73", label: "Bedarfsvorlaufzeit (Tage)", tab: "Disposition 2", key: "shzet"  },
    { id: "M0:46:1:2B269:4::4:23", label: "Bedarfsvorlaufprofil",      tab: "Disposition 2", key: "shpro"  },
    { id: "M0:46:1:2B284:3::4:62", label: "Kalkulationslosgrösse",    tab: "Kalkulation 1",       key: "kallos", skip60: true },
  ];
  var STORAGE_KEY_QS  = "sapWerkErweiterungQSJob";


  // ── State ─────────────────────────────────────────────────
  var _panel   = null;
  var _matnr   = "";
  var _kalkLos    = null;
  var _dispo3Vals = {};
  var _lastTab    = null;

  // ── Logging ───────────────────────────────────────────────
  function _log(msg, color) {
    color = color || "#8a9ab8";
    console.log("[WerkErw]", msg);
    var logEl = document.getElementById("we-log");
    if (!logEl) return;
    var line = document.createElement("div");
    line.style.cssText = "font-size:11px;color:" + color + ";padding:2px 0;border-bottom:1px solid rgba(255,255,255,0.04);";
    line.textContent = "▸ " + msg;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function _status(msg, color) {
    color = color || "#8a9ab8";
    console.log("[WerkErw][STATUS]", msg);
    var el = document.getElementById("we-status");
    if (el) { el.textContent = msg; el.style.color = color; }
    _log(msg, color);
  }

  // ── Feld per Element-ID finden (alle iframes) ─────────────
  function _findById(id) {
    var found = null;
    function _s(doc) {
      if (found) return;
      var el = doc.getElementById(id);
      if (el) found = el;
    }
    _s(document);
    document.querySelectorAll("iframe").forEach(function(f) {
      try { _s(f.contentDocument || f.contentWindow.document); } catch(e) {}
    });
    return found;
  }

  // ── Feld per SID finden ───────────────────────────────────
  function _findBySID(sid) {
    var found = null;
    function _s(doc) {
      if (found) return;
      doc.querySelectorAll("input, select").forEach(function(el) {
        if (found) return;
        try { if ((el.getAttribute("lsdata") || "").indexOf(sid) !== -1) found = el; } catch(e) {}
      });
    }
    _s(document);
    document.querySelectorAll("iframe").forEach(function(f) {
      try { _s(f.contentDocument || f.contentWindow.document); } catch(e) {}
    });
    return found;
  }

  // ── Text-Feld setzen ──────────────────────────────────────
  function _setField(el, val) {
    if (!el) return false;
    if (el.hasAttribute("readonly")) el.removeAttribute("readonly");
    var ns = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    el.dispatchEvent(new MouseEvent("mouseup",   { bubbles: true }));
    el.click(); el.focus();
    if (ns && ns.set) ns.set.call(el, val);
    el.dispatchEvent(new Event("input",  { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.blur();
    return true;
  }

  // ── Checkbox klicken (SAP span[role=checkbox]) ────────────
  function _setCheckbox(el) {
    if (!el) return false;
    if (el.getAttribute("aria-checked") === "true") { console.log("[WerkErw] Checkbox bereits aktiv"); return true; }
    el.click();
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  // ── Dropdown setzen (ct="CB") ──────────────────────────────
  function _setDropdown(el, val) {
    if (!el) return false;
    if (el.hasAttribute("readonly")) el.removeAttribute("readonly");
    var ns = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    el.click(); el.focus();
    if (ns && ns.set) ns.set.call(el, val);
    el.dispatchEvent(new Event("input",  { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("select", { bubbles: true }));
    var doc = el.ownerDocument;
    var target = doc.activeElement || el;
    ["keydown","keypress","keyup"].forEach(function(type) {
      target.dispatchEvent(new KeyboardEvent(type, {
        key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
      }));
    });
    el.blur();
    return true;
  }

  // ── SAP GuiComboBox: Dropdown öffnen + Option anklicken ────
  function _setSapComboBox(el, val, cb, noEnter) {
    if (!el) { cb && cb(); return; }
    var doc = el.ownerDocument;

    el.click(); el.focus();
    ["keydown","keyup"].forEach(function(type) {
      el.dispatchEvent(new KeyboardEvent(type, {
        key: "ArrowDown", code: "ArrowDown", keyCode: 40, which: 40,
        bubbles: true, cancelable: true
      }));
    });

    var elapsed = 0;
    function _findAndClick() {
      var found = null;
      function _search(d) {
        if (found) return;
        d.querySelectorAll("[role='option'], .lsComboBoxItem, .lsCBItem, li[id*='opt']").forEach(function(item) {
          if (found) return;
          var txt = (item.textContent || "").trim();
          if (txt === val || txt.indexOf(val + " ") === 0 || txt.indexOf(val + "\n") === 0) {
            found = item;
          }
        });
      }
      _search(doc);
      doc.querySelectorAll("iframe").forEach(function(f) { try { _search(f.contentDocument); } catch(e) {} });
      _search(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _search(f.contentDocument); } catch(e) {} });

      if (found) {
        found.click();
        console.log("[WerkErw] ComboBox Option geklickt:", found.textContent.trim().substring(0, 40));
        if (noEnter) {
          setTimeout(function() { cb && cb(); }, 400);
          return;
        }
        setTimeout(function() {
          _sendEnterIframe0();
          var warnElapsed = 0;
          function _waitForWarning() {
            var hasWarning = false;
            document.querySelectorAll("iframe").forEach(function(f) {
              if (hasWarning) return;
              try {
                var txt = f.contentDocument.body.innerHTML || "";
                if (txt.indexOf("Umfangsprofil") !== -1 && txt.indexOf("nicht vorgeschlagen") !== -1) hasWarning = true;
              } catch(e) {}
            });
            if (hasWarning) {
              console.log("[WerkErw] Warnung erkannt – sende nochmal Enter");
              _sendEnterIframe0();
              setTimeout(function() { cb && cb(); }, 800);
              return;
            }
            warnElapsed += 300;
            if (warnElapsed > 3000) { cb && cb(); return; }
            setTimeout(_waitForWarning, 300);
          }
          _waitForWarning();
        }, 400);
        return;
      }
      elapsed += 200;
      if (elapsed > 5000) {
        console.warn("[WerkErw] ComboBox Option nicht gefunden für Wert:", val, "– überspringe");
        el.dispatchEvent(new KeyboardEvent("keydown", { key:"Escape", keyCode:27, bubbles:true }));
        setTimeout(function() { cb && cb(); }, 300);
        return;
      }
      setTimeout(_findAndClick, 200);
    }
    setTimeout(_findAndClick, 400);
  }

  function _sendEnterIframe0() {
    var iframe0 = document.querySelectorAll("iframe")[0];
    if (iframe0) {
      try {
        var ae = iframe0.contentDocument.activeElement || iframe0.contentDocument.body;
        ["keydown","keypress","keyup"].forEach(function(tp) {
          ae.dispatchEvent(new KeyboardEvent(tp, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
        });
      } catch(e) {}
    }
  }

  // ── SAP-Statusmeldung wegklicken ─────────────────────────
  var _GREEN_MESSAGES = ["Keine lagerortspezifischen", "erfolgreich", "wurde gesichert", "angelegt"];

  function _dismissMessages() {
    function _sendEnterAll() {
      document.querySelectorAll("iframe").forEach(function(f) {
        try {
          var t = f.contentDocument.activeElement || f.contentDocument.body;
          ["keydown","keypress","keyup"].forEach(function(type) {
            t.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
          });
        } catch(e) {}
      });
      var t = document.activeElement || document.body;
      ["keydown","keypress","keyup"].forEach(function(type) {
        t.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
      });
    }
    function _tryDismiss(doc) {
      var bar = doc.querySelector(".lsMessageBar,.sapMMessageStrip,.lsMsgBar");
      if (bar && bar.offsetParent !== null) {
        var txt = (bar.textContent || "").trim();
        if (!txt) return false;
        for (var i = 0; i < _GREEN_MESSAGES.length; i++) {
          if (txt.indexOf(_GREEN_MESSAGES[i]) !== -1) return false;
        }
        _sendEnterAll();
        setTimeout(_sendEnterAll, 1200);
        return true;
      }
      return false;
    }
    if (_tryDismiss(document)) return;
    document.querySelectorAll("iframe").forEach(function(f) {
      try { _tryDismiss(f.contentDocument); } catch(e) {}
    });
  }

  // ── Tab klicken ───────────────────────────────────────────
  function _clickTab(tabLabel, cb) {
    var found = null;
    var elapsed = 0;
    function _try() {
      function _s(doc) {
        if (found) return;
        doc.querySelectorAll("div[role='tab'],td[role='tab'],span.lsTbsv5-ItemTitle,div.lsTbsv5-ItemTitle").forEach(function(el) {
          if (found) return;
          if ((el.textContent || "").trim().indexOf(tabLabel) !== -1) found = el;
        });
      }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) {
        try { _s(f.contentDocument || f.contentWindow.document); } catch(e) {}
      });
      if (found) {
        found.click();
        console.log("[WerkErw] Tab:", tabLabel);
        setTimeout(cb, 800);
        return;
      }
      elapsed += 300;
      if (elapsed > 8000) {
        console.warn("[WerkErw] Tab nicht gefunden:", tabLabel, "– überspringe");
        cb();
        return;
      }
      setTimeout(_try, 300);
    }
    _try();
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 1: MM03 öffnen → Kalk.Losgrösse lesen
  // ══════════════════════════════════════════════════════════
  function _startReadKalkLos(matnr) {
    _matnr = matnr.trim();
    _status("Schritt 1/7: MM03 öffnen → Kalk.Losgrösse lesen…", "#3B8BF5");
    console.log("[WerkErw] Start – Matnr:", _matnr);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({
      phase: "read_kalk_los", matnr: _matnr, kalkLos: null, ts: Date.now()
    })); } catch(e) {}
    _log("Job gespeichert – öffne MM03 in neuem Tab", "#3B8BF5");
    chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM03_PATH });
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 2: MM03 Eingangsmaske
  // ══════════════════════════════════════════════════════════
  function _onMM03EntryPage() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch(e) {}
    if (!job || job.phase !== "read_kalk_los") return;
    if (Date.now() - job.ts > 300000) { localStorage.removeItem(STORAGE_KEY); return; }
    _matnr = job.matnr;
    _log("MM03 Eingangsmaske – Matnr: " + _matnr, "#3B8BF5");
    var elapsed = 0;
    function _waitInput() {
      var f = _findBySID("wnd[0]/usr/ctxtRMMG1-MATNR") || document.querySelector("input[title='Materialnummer']");
      if (f) {
        _setField(f, _matnr);
        console.log("[WerkErw] Matnr gesetzt:", _matnr);
        setTimeout(function() {
          var target = f.ownerDocument.activeElement || f;
          ["keydown","keypress","keyup"].forEach(function(type) {
            target.dispatchEvent(new KeyboardEvent(type, {
              key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
            }));
          });
          console.log("[WerkErw] Enter gesendet → Sichtenauswahl");
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(
            Object.assign({}, job, { phase: "mm03_sichten", ts: Date.now() })
          )); } catch(e) {}
          setTimeout(_waitMM03Sichten, 1200);
        }, 600);
        return;
      }
      elapsed += 300;
      if (elapsed > 10000) { _log("FEHLER: MM03 Matnr-Feld nicht gefunden", "#ef4444"); return; }
      setTimeout(_waitInput, 300);
    }
    _waitInput();
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 3: MM03 Sichtenauswahl
  // ══════════════════════════════════════════════════════════
  function _waitMM03Sichten() {
    _log("Warte auf Sichtenauswahl-Button (M0:48::btn[5])…", "#3B8BF5");
    var elapsed = 0;

    function _trySichtenBtn() {
      var grunddaten = _findById("M0:46:1:2B256:1::1:11") || _findById("M0:46:1:2B256:2::5:22");
      if (grunddaten) {
        _log("Bereits auf Grunddaten 1 – Sichtenauswahl übersprungen", "#69f0ae");
        setTimeout(_waitKalkTab, 300);
        return;
      }
      var sichtenBtn = _findById("M0:48::btn[5]");
      if (sichtenBtn) {
        sichtenBtn.click();
        _log("Sichtenauswahl geöffnet → warte auf Alle-markieren", "#3B8BF5");
        setTimeout(_tryAlleMarkieren, 600);
        return;
      }
      elapsed += 300;
      _log("Sichtenauswahl-Button " + elapsed + "ms – fehlt noch", "#8a9ab8");
      if (elapsed > 8000) {
        _log("TIMEOUT Sichtenauswahl – direkt Kalk-Tab", "#ef4444");
        _waitKalkTab();
        return;
      }
      setTimeout(_trySichtenBtn, 300);
    }

    function _tryAlleMarkieren() {
      var alleBtn = _findById("M1:48::btn[20]");
      if (alleBtn) {
        alleBtn.click();
        _log("Alle Sichten markiert → Enter", "#3B8BF5");
        setTimeout(function() {
          var doc2 = alleBtn.ownerDocument;
          var t = doc2.activeElement || doc2.body;
          ["keydown","keypress","keyup"].forEach(function(type) {
            t.dispatchEvent(new KeyboardEvent(type, {
              key: "Enter", code: "Enter", keyCode: 13, which: 13,
              bubbles: true, cancelable: true
            }));
          });
          _log("Enter gesendet → warte auf Kalk-Tab (2500ms)", "#3B8BF5");
          setTimeout(_waitKalkTab, 2500);
        }, 800);
        return;
      }
      elapsed += 200;
      if (elapsed > 8000) {
        _log("TIMEOUT Alle-markieren – direkt Kalk-Tab", "#ef4444");
        _waitKalkTab();
        return;
      }
      setTimeout(_tryAlleMarkieren, 200);
    }

    _trySichtenBtn();
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 4: Kalk.Losgrösse lesen
  // ══════════════════════════════════════════════════════════
  function _waitKalkTab() {
    console.log("[WerkErw] Navigiere zu Disposition 3 → Werte lesen…");
    _clickTab("Disposition 3", function() {
      setTimeout(function() {
        _dispo3Vals = {};
        DISPO3_READ.forEach(function(f) {
          var el = _findById(f.id);
          _dispo3Vals[f.id] = el ? (el.value || "").trim() : "";
          console.log("[WerkErw] Dispo3", f.label, "=", _dispo3Vals[f.id] || "(leer)");
        });
        // Kalkulation 1: Losgrösse + Herkunftsgruppe lesen
        _clickTab(KALK_LOS_TAB, function() {
          setTimeout(function() {
            var el = _findById(KALK_LOS_ID);
            if (el) {
              _kalkLos = (el.value || "").trim();
              console.log("[WerkErw] Kalk.Losgrösse gelesen:", _kalkLos || "(leer)");
            } else {
              console.warn("[WerkErw] Kalk.Losgrösse Feld nicht gefunden");
              _kalkLos = "";
            }
            var hrkftEl = _findById("M0:46:1:2B284:2::5:22");
            var _hrkft = hrkftEl ? (hrkftEl.value || "").trim() : "";
            console.log("[WerkErw] Herkunftsgruppe gelesen:", _hrkft || "(leer)");
            // Disposition 1: Dispomerkmal + Losgrössenverfahren lesen
            _clickTab("Disposition 1", function() {
              setTimeout(function() {
                var dispoMrkEl = _findById("M0:46:1:2B268:3::1:22");
                var _dispoMrk = dispoMrkEl ? (dispoMrkEl.value || "").trim() : "";
                console.log("[WerkErw] Dispomerkmal gelesen:", _dispoMrk || "(leer)");
                var lgrVfEl = _findById("M0:46:1:2B268:4::1:22");
                var _lgrVf = lgrVfEl ? (lgrVfEl.value || "").trim() : "";
                console.log("[WerkErw] Losgrössenverfahren gelesen:", _lgrVf || "(leer)");
                // Disposition 2: Horizontschlüssel lesen
                _clickTab("Disposition 2", function() {
                  setTimeout(function() {
                    var horiEl = _findById("M0:46:1:2B269:3::3:23");
                    var _hori = horiEl ? (horiEl.value || "").trim() : "";
                    console.log("[WerkErw] Horizontschlüssel gelesen:", _hori || "(leer)");
                    // Vertrieb VerkOrg 1: Auslieferungswerk lesen
                    _clickTab("Vertrieb: VerkOrg 1", function() {
                      setTimeout(function() {
                        var auslEl = _findById("M0:46:1:2B259:2::6:22");
                        var _auslief = auslEl ? (auslEl.value || "").trim() : "";
                        console.log("[WerkErw] Auslieferungswerk gelesen:", _auslief || "(leer)");
                        // Kalkulation 2: Preiseinheit lesen
                        _clickTab("Kalkulation 2", function() {
                          setTimeout(function() {
                            var peinhEl = _findById("M0:46:1:2B285:4::4:22");
                            var _peinh = peinhEl ? (peinhEl.value || "").trim() : "";
                            console.log("[WerkErw] Preiseinheit gelesen:", _peinh || "(leer)");
                            try { localStorage.setItem(STORAGE_KEY, JSON.stringify({
                              phase: "fill_mm01", matnr: _matnr, kalkLos: _kalkLos, dispo3: _dispo3Vals,
                              hrkft: _hrkft, peinh: _peinh, hori: _hori,
                              dispoMrk: _dispoMrk, lgrVf: _lgrVf, auslief: _auslief, ts: Date.now()
                            })); } catch(e) {}
                            _log("Job → fill_mm01", "#3B8BF5");
                            _navigateToMM01();
                          }, 600);
                        });
                      }, 600);
                    });
                  }, 600);
                });
              }, 600);
            });
          }, 600);
        });
      }, 600);
    });
  }

  function _navigateToMM01() {
    _log("Kalk gelesen – öffne MM01, schliesse MM03-Tab", "#3B8BF5");
    chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM01_PATH });
    setTimeout(function() {
      chrome.runtime.sendMessage({ action: "closeCurrentTab" });
    }, 600);
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 5: MM01 Eingangsmaske
  // ══════════════════════════════════════════════════════════
  function _onMM01EntryPage() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch(e) {}
    if (!job || job.phase !== "fill_mm01") return;
    if (Date.now() - job.ts > 300000) { localStorage.removeItem(STORAGE_KEY); return; }
    // Batch-Konsistenzcheck: verhindert dass ein alter Job eine neue Batch-Matnr überschreibt
    var _batchCheck = null;
    try { _batchCheck = JSON.parse(localStorage.getItem(BATCH_KEY) || "null"); } catch(e) {}
    if (_batchCheck && _batchCheck.current && _batchCheck.current !== job.matnr) {
      console.error("[WerkErw] ABBRUCH: Job-Matnr " + job.matnr + " \u2260 Batch-current " + _batchCheck.current + " \u2013 veralteter Job ignoriert");
      _log("FEHLER: Veralteter Job (" + job.matnr + ") \u2260 Batch (" + _batchCheck.current + ") \u2013 \u00fcberspringe, starte n\u00e4chstes", "#ef4444");
      localStorage.removeItem(STORAGE_KEY);
      setTimeout(_startNextBatchItem, 1000);
      return;
    }
    _matnr      = job.matnr;
    _kalkLos    = job.kalkLos;
    _dispo3Vals = job.dispo3 || {};
    window._sapHrkft   = job.hrkft   || "";
    window._sapPeinh   = job.peinh   || "";
    window._sapHori    = job.hori    || "";
    window._sapDispoMrk = job.dispoMrk || "";
    window._sapLgrVf   = job.lgrVf   || "";
    window._sapAuslief = job.auslief || "";
    _log("MM01 Eingangsmaske – Matnr: " + _matnr + " Kalk: " + _kalkLos, "#3B8BF5");
    var elapsed = 0;
    function _waitFields() {
      var f = _findBySID("wnd[0]/usr/ctxtRMMG1-MATNR") || document.querySelector("input[title='Materialnummer']");
      if (!f) {
        elapsed += 300;
        if (elapsed > 10000) { console.error("[WerkErw] FEHLER: MM01 Matnr-Feld nicht gefunden"); return; }
        setTimeout(_waitFields, 300);
        return;
      }
      _setField(f, _matnr);
      console.log("[WerkErw] MM01 Matnr gesetzt:", _matnr);
      setTimeout(function() {
        var kopieren = _findById("M0:46:::7:17") || _findBySID("wnd[0]/usr/ctxtRMMG1_REF-MATNR");
        if (kopieren) { _setField(kopieren, _matnr); console.log("[WerkErw] Vorlagematerial gesetzt:", _matnr); }
        else { console.warn("[WerkErw] Vorlagematerial-Feld nicht gefunden"); }
        setTimeout(_clickOrgEbenen, 800);
      }, 600);
    }
    _waitFields();
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 6: OrgEbenen
  // ══════════════════════════════════════════════════════════
  function _clickOrgEbenen() {
    console.log("[WerkErw] Suche OrgEbenen-Button…");
    var elapsed = 0;
    function _try() {
      var btn = null;
      function _s(doc) {
        if (btn) return;
        doc.querySelectorAll("div,button,span").forEach(function(el) {
          if (btn) return;
          var t = (el.getAttribute("title") || el.textContent || "").trim();
          if (t === "OrgEbenen" || t.indexOf("OrgEbenen") === 0) btn = el;
        });
      }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (btn) { btn.click(); console.log("[WerkErw] OrgEbenen geklickt"); setTimeout(_fillOrgEbenenDialog, 1200); return; }
      elapsed += 300;
      if (elapsed > 15000) { console.error("[WerkErw] FEHLER: OrgEbenen nicht gefunden"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _fillOrgEbenenDialog() {
    console.log("[WerkErw] OrgEbenen Dialog: Werk → 2000");
    var elapsed = 0;
    function _try() {
      var werkField = _findBySID("wnd[1]/usr/ctxtRMMG1-WERKS");
      if (werkField) {
        _setField(werkField, "2000");
        console.log("[WerkErw] Werk → 2000 gesetzt");
        setTimeout(function() {
          var lgort = _findBySID("wnd[1]/usr/ctxtRMMG1-LGORT");
          if (lgort) { _setField(lgort, "2000"); console.log("[WerkErw] Lagerort → 2000"); }
          else { console.warn("[WerkErw] Lagerort-Feld nicht gefunden"); }
          setTimeout(_clickWeiter, 600);
        }, 600);
        return;
      }
      elapsed += 300;
      if (elapsed > 10000) { console.error("[WerkErw] FEHLER: Werk-Feld nicht gefunden"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _clickWeiter() {
    _log("Weiter – Enter senden", "#3B8BF5");
    var sent = false;
    document.querySelectorAll("iframe").forEach(function(f) {
      if (sent) return;
      try {
        var doc = f.contentDocument;
        var target = doc.getElementById("M1:50::btn[0]") || doc.activeElement || doc.body;
        ["keydown","keypress","keyup"].forEach(function(type) {
          target.dispatchEvent(new KeyboardEvent(type, {
            key: "Enter", code: "Enter", keyCode: 13, which: 13,
            bubbles: true, cancelable: true
          }));
        });
        sent = true;
      } catch(e) {}
    });
    if (!sent) {
      var target = document.activeElement || document.body;
      ["keydown","keypress","keyup"].forEach(function(type) {
        target.dispatchEvent(new KeyboardEvent(type, {
          key: "Enter", code: "Enter", keyCode: 13, which: 13,
          bubbles: true, cancelable: true
        }));
      });
    }
    setTimeout(_waitForForms, 1000);
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 7: Formulare geladen → Felder setzen
  // ══════════════════════════════════════════════════════════
  function _waitForForms() {
    console.log("[WerkErw] Warte auf Formulare…");
    var elapsed = 0;
    function _check() {
      var hasTab = false;
      function _s(doc) { if (hasTab) return; if (doc.querySelector("div[role='tab'],td[role='tab']")) hasTab = true; }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (hasTab) { console.log("[WerkErw] Formulare geladen"); _lastTab = null; _fillAllFields(0); return; }
      elapsed += 300;
      if (elapsed > 15000) { console.error("[WerkErw] FEHLER: Formulare Timeout"); return; }
      setTimeout(_check, 300);
    }
    _check();
  }

  function _fillAllFields(idx) {
    if (idx >= FELDER.length) {
      _status("Felder gesetzt – Enter + Ctrl+S + MM02…", "#f0c040");
      localStorage.removeItem(STORAGE_KEY);
      setTimeout(function() {
        _sendEnterIframe0();
        setTimeout(function() {
          _sendEnterIframe0();
          setTimeout(function() {
            document.querySelectorAll("iframe").forEach(function(f) {
              try { f.contentDocument.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true })); } catch(e) {}
            });
            document.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true }));
            _status("✓ MM01 gesichert – starte MM02 Werk 1000…", "#00d68f");
            setTimeout(function() { _startMM02(_matnr); }, 1500);
          }, 600);
        }, 600);
      }, 1500);
      return;
    }

    var feld = FELDER[idx];
    var val;
    if (feld.val === "KALK_LOS") {
      val = _kalkLos || "";
    } else if (feld.val === "DISPO3") {
      val = (_dispo3Vals && _dispo3Vals[feld.id]) ? _dispo3Vals[feld.id] : "";
    } else if (feld.val === "HRKFT_HAF") {
      val = window._sapHrkft || "";
    } else if (feld.val === "PEINH_HAF") {
      val = window._sapPeinh || "";
    } else if (feld.val === "HORI_HAF") {
      val = window._sapHori || "";
    } else if (feld.val === "DISPO_MRK_HAF") {
      val = window._sapDispoMrk || "";
    } else if (feld.val === "LGR_VF_HAF") {
      val = window._sapLgrVf || "";
    } else if (feld.val === "AUSLIEF_HAF") {
      val = window._sapAuslief || "";
    } else {
      val = feld.val;
    }

    if ((feld.val === "KALK_LOS" || feld.val === "DISPO3" || feld.val === "HRKFT_HAF" || feld.val === "PEINH_HAF" || feld.val === "HORI_HAF" || feld.val === "DISPO_MRK_HAF" || feld.val === "LGR_VF_HAF" || feld.val === "AUSLIEF_HAF") && !val) {
      console.warn("[WerkErw] Wert leer – überspringe:", feld.label);
      _fillAllFields(idx + 1);
      return;
    }

    _status("Schritt " + (idx + 1) + "/" + FELDER.length + ": " + feld.label, "#3B8BF5");

    if (feld.tab !== _lastTab) {
      _lastTab = feld.tab;
      if (feld.tab === "Erweiterte Planung") { _dismissMessages(); }
      _clickTab(feld.tab, function() {
        setTimeout(function() { _setOneField(feld, val, idx); }, 600);
      });
    } else {
      _setOneField(feld, val, idx);
    }
  }

  function _setOneField(feld, val, idx) {
    var elapsed = 0;
    function _try() {
      var el = _findById(feld.id);
      if (!el && (feld.type === "checkbox" || feld.type === "checkbox-enter2")) {
        document.querySelectorAll("iframe").forEach(function(f) {
          try { if (!el) el = f.contentDocument.getElementById(feld.id); } catch(e) {}
        });
      }
      if (el) {
        var ok;
        if (feld.type === "checkbox" || feld.type === "checkbox-enter2") {
          ok = _setCheckbox(el);
          console.log("[WerkErw]", ok ? "✓" : "⚠", feld.label);
          if (feld.type === "checkbox-enter2") {
            setTimeout(function() {
              function _sendEnterAll() {
                document.querySelectorAll("iframe").forEach(function(f) {
                  try {
                    var t = f.contentDocument.activeElement || f.contentDocument.body;
                    ["keydown","keypress","keyup"].forEach(function(tp) {
                      t.dispatchEvent(new KeyboardEvent(tp, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
                    });
                  } catch(e) {}
                });
              }
              _sendEnterAll();
              setTimeout(function() { _sendEnterAll(); setTimeout(function() { _fillAllFields(idx + 1); }, 1000); }, 700);
            }, 1200);
          } else {
            setTimeout(function() { _fillAllFields(idx + 1); }, (el.getAttribute("aria-checked") === "true") ? 200 : 1500);
          }
        } else if (feld.type === "sap-combobox") {
          _setSapComboBox(el, val, function() { _fillAllFields(idx + 1); });
        } else if (feld.type === "dropdown") {
          ok = _setDropdown(el, val);
          console.log("[WerkErw]", ok ? "✓" : "⚠", feld.label, "→", val);
          setTimeout(function() { _fillAllFields(idx + 1); }, 350);
        } else {
          ok = _setField(el, val);
          console.log("[WerkErw]", ok ? "✓" : "⚠", feld.label, "→", val);
          setTimeout(function() { _fillAllFields(idx + 1); }, 350);
        }
        return;
      }
      elapsed += 250;
      if (elapsed > 6000) {
        console.warn("[WerkErw] Feld nicht gefunden (Timeout):", feld.label, feld.id);
        setTimeout(function() { _fillAllFields(idx + 1); }, 350);
        return;
      }
      setTimeout(_try, 250);
    }
    _try();
  }

  // ══════════════════════════════════════════════════════════
  // PHASE 8: MM02 Werk 1000
  // ══════════════════════════════════════════════════════════
  function _startMM02(matnr) {
    _status("MM02 Werk 1000 öffnen…", "#3B8BF5");
    try { localStorage.setItem(STORAGE_KEY_MM02, JSON.stringify({ phase: "mm02_entry", matnr: matnr, ts: Date.now() })); } catch(e) {}
    chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM02_PATH });
  }

  function _onMM02EntryPage() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_MM02) || "null"); } catch(e) {}
    if (!job || job.phase !== "mm02_entry") return;
    if (Date.now() - job.ts > 300000) { localStorage.removeItem(STORAGE_KEY_MM02); return; }
    _matnr = job.matnr;
    var elapsed = 0;
    function _waitInput() {
      var f = _findBySID("wnd[0]/usr/ctxtRMMG1-MATNR") || document.querySelector("input[title='Materialnummer']");
      if (!f) { elapsed += 300; if (elapsed > 10000) return; setTimeout(_waitInput, 300); return; }
      _setField(f, _matnr);
      setTimeout(function() {
        var t = f.ownerDocument.activeElement || f.ownerDocument.body;
        ["keydown","keypress","keyup"].forEach(function(tp) {
          t.dispatchEvent(new KeyboardEvent(tp, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
        });
        try { localStorage.setItem(STORAGE_KEY_MM02, JSON.stringify(Object.assign({}, job, { phase: "mm02_forms", ts: Date.now() }))); } catch(e) {}
        setTimeout(_waitMM02Forms, 2000);
      }, 600);
    }
    _waitInput();
  }

  function _waitMM02Forms() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_MM02) || "null"); } catch(e) {}
    if (!job || job.phase !== "mm02_forms") return;
    _matnr = job.matnr;
    var elapsed = 0;
    function _check() {
      var hasTab = false;
      function _s(doc) { if (hasTab) return; if (doc.querySelector("div[role='tab'],td[role='tab']")) hasTab = true; }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (hasTab) {
        _dismissMessages();
        setTimeout(function() { _dismissMessages(); setTimeout(function() { _dismissMessages(); _log("MM02 Formulare geladen", "#3B8BF5"); _lastTab = null; _fillFields2210(0); }, 800); }, 800);
        return;
      }
      elapsed += 300;
      if (elapsed > 15000) { _log("FEHLER: MM02 Timeout", "#ef4444"); return; }
      setTimeout(_check, 300);
    }
    _check();
  }

  function _fillFields2210(idx) {
    _dismissMessages();
    if (idx >= FELDER_2210.length) {
      _status("MM02 gesetzt – sichern…", "#f0c040");
      localStorage.removeItem(STORAGE_KEY_MM02);
      setTimeout(function() {
        document.querySelectorAll("iframe").forEach(function(f) {
          try { f.contentDocument.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true })); } catch(e) {}
        });
        document.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true }));
        _status("✓ Werkserweiterung komplett!", "#00d68f");
        var doneEl = document.getElementById("we-done");
        if (doneEl) { doneEl.style.display = "block"; doneEl.textContent = "✓ Werk 2000 + MM02 1000 gesichert"; }
        setTimeout(_startNextBatchItem, 2000);
      }, 800);
      return;
    }
    var feld = FELDER_2210[idx];
    _status("MM02 " + (idx+1) + "/" + FELDER_2210.length + ": " + feld.label, "#3B8BF5");
    if (feld.tab !== _lastTab) {
      _lastTab = feld.tab;
      _clickTab(feld.tab, function() {
        _dismissMessages();
        setTimeout(function() { _setOneField2210(feld, idx); }, 600);
      });
    } else { _setOneField2210(feld, idx); }
  }

  function _setOneField2210(feld, idx) {
    var elapsed = 0;
    function _try() {
      var el = _findById(feld.id);
      if (el) {
        if (el.hasAttribute("readonly")) el.removeAttribute("readonly");
        _setField(el, feld.val);
        console.log("[WerkErw MM02]", feld.label, "→", feld.val);
        setTimeout(function() { _dismissMessages(); setTimeout(function() { _fillFields2210(idx + 1); }, 400); }, 300);
        return;
      }
      elapsed += 250;
      if (elapsed > 6000) { setTimeout(function() { _fillFields2210(idx + 1); }, 350); return; }
      setTimeout(_try, 250);
    }
    _try();
  }

  // ══════════════════════════════════════════════════════════
  // ROH FLOW (45xxx/65xxx): MM03 lesen → MM01 → FELDER_ROH → Ctrl+S
  // ══════════════════════════════════════════════════════════
  function _startReadKalkLosRoh(matnr) {
    _matnr = matnr.trim();
    _status("ROH Schritt 1: MM03 öffnen → Dispo3 lesen…", "#f0c040");
    try { localStorage.setItem(STORAGE_KEY_ROH, JSON.stringify({
      phase: "roh_read", matnr: _matnr, ts: Date.now()
    })); } catch(e) {}
    chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM03_PATH });
  }

  function _onMM03EntryPageRoh() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_ROH) || "null"); } catch(e) {}
    if (!job || job.phase !== "roh_read") return;
    if (Date.now() - job.ts > 300000) { localStorage.removeItem(STORAGE_KEY_ROH); return; }
    _matnr = job.matnr;
    _log("ROH MM03 Eingangsmaske – Matnr: " + _matnr, "#f0c040");
    var elapsed = 0;
    function _waitInput() {
      var f = _findBySID("wnd[0]/usr/ctxtRMMG1-MATNR") || document.querySelector("input[title='Materialnummer']");
      if (f) {
        if ((_matnr || "").substring(0, 2) === "15") {
          _setField(f, _matnr);
          setTimeout(function() { _clickRohOrgEbenenForRead(job); }, 600);
        } else {
          _setField(f, _matnr);
          setTimeout(function() {
            var target = f.ownerDocument.activeElement || f;
            ["keydown","keypress","keyup"].forEach(function(type) {
              target.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
            });
            try { localStorage.setItem(STORAGE_KEY_ROH, JSON.stringify(Object.assign({}, job, { phase: "roh_sichten", ts: Date.now() }))); } catch(e) {}
            setTimeout(_waitMM03SichtenRoh, 1200);
          }, 600);
        }
        return;
      }
      elapsed += 300;
      if (elapsed > 10000) { _log("ROH FEHLER: Matnr-Feld nicht gefunden", "#ef4444"); return; }
      setTimeout(_waitInput, 300);
    }
    _waitInput();
  }

  function _clickRohOrgEbenenForRead(job) {
    var elapsed = 0;
    function _try() {
      var btn = null;
      function _s(doc) {
        if (btn) return;
        doc.querySelectorAll("div,button,span").forEach(function(el) {
          if (btn) return;
          var t = (el.getAttribute("title") || el.textContent || "").trim();
          if (t === "OrgEbenen" || t.indexOf("OrgEbenen") === 0) btn = el;
        });
      }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (btn) {
        btn.click();
        _log("ROH 15xxx: OrgEbenen geklickt – lösche VkOrg/Vtweg", "#f0c040");
        setTimeout(function() {
          var vkorg = _findById("M1:46:::4:22");
          var vtweg = _findById("M1:46:::5:22");
          if (vkorg) _setField(vkorg, "");
          if (vtweg) _setField(vtweg, "");
          setTimeout(function() {
            var sent = false;
            document.querySelectorAll("iframe").forEach(function(f) {
              if (sent) return;
              try {
                var doc = f.contentDocument;
                var target = doc.getElementById("M1:50::btn[0]") || doc.activeElement || doc.body;
                ["keydown","keypress","keyup"].forEach(function(type) {
                  target.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
                });
                sent = true;
              } catch(e) {}
            });
            try { localStorage.setItem(STORAGE_KEY_ROH, JSON.stringify(Object.assign({}, job, { phase: "roh_sichten", ts: Date.now() }))); } catch(e) {}
            setTimeout(_waitMM03SichtenRoh, 1500);
          }, 800);
        }, 1200);
        return;
      }
      elapsed += 300;
      if (elapsed > 10000) { _log("ROH FEHLER: OrgEbenen nicht gefunden", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _waitMM03SichtenRoh() {
    var elapsed = 0;
    function _trySichtenBtn() {
      var grunddaten = _findById("M0:46:1:2B256:1::1:11") || _findById("M0:46:1:2B256:2::5:22");
      if (grunddaten) { setTimeout(_waitDispo3TabRoh, 300); return; }
      var sichtenBtn = _findById("M0:48::btn[5]");
      if (sichtenBtn) {
        sichtenBtn.click();
        setTimeout(_tryAlleMarkierenRoh, 600);
        return;
      }
      elapsed += 300;
      if (elapsed > 8000) { _waitDispo3TabRoh(); return; }
      setTimeout(_trySichtenBtn, 300);
    }
    function _tryAlleMarkierenRoh() {
      var alleBtn = _findById("M1:48::btn[20]");
      if (alleBtn) {
        alleBtn.click();
        setTimeout(function() {
          var t = alleBtn.ownerDocument.activeElement || alleBtn.ownerDocument.body;
          ["keydown","keypress","keyup"].forEach(function(type) {
            t.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
          });
          setTimeout(_waitDispo3TabRoh, 2500);
        }, 800);
        return;
      }
      elapsed += 200;
      if (elapsed > 8000) { _waitDispo3TabRoh(); return; }
      setTimeout(_tryAlleMarkierenRoh, 200);
    }
    _trySichtenBtn();
  }

  function _waitDispo3TabRoh() {
    _clickTab("Disposition 3", function() {
      setTimeout(function() {
        _dispo3Vals = {};
        DISPO3_READ.forEach(function(f) {
          var el = _findById(f.id);
          _dispo3Vals[f.id] = el ? (el.value || "").trim() : "";
          console.log("[ROH] Dispo3", f.label, "=", _dispo3Vals[f.id] || "(leer)");
        });
        var _rohVals = {};
        var _tabsToRead = {};
        ROH_READ.forEach(function(f) {
          if (!_tabsToRead[f.tab]) _tabsToRead[f.tab] = [];
          _tabsToRead[f.tab].push(f);
        });
        var _pfxFilter = (_matnr || "").substring(0, 2);
        var _tabList = Object.keys(_tabsToRead).filter(function(tabName) {
          var fields = _tabsToRead[tabName];
          return fields.some(function(f) {
            return !((f.skip15 && _pfxFilter === "15") || (f.skip45 && _pfxFilter === "45") || (f.skip55 && _pfxFilter === "55") || (f.skip60 && _pfxFilter === "60"));
          });
        });
        var _tabIdx = 0;
        function _readNextTab() {
          if (_tabIdx >= _tabList.length) {
            var job = null;
            try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_ROH) || "null"); } catch(e) {}
            try { localStorage.setItem(STORAGE_KEY_ROH, JSON.stringify(
              Object.assign({}, job, { phase: "roh_fill_mm01", dispo3: _dispo3Vals, rohVals: _rohVals, ts: Date.now() })
            )); } catch(e) {}
            _log("ROH: Felder gelesen → öffne MM01", "#f0c040");
            chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM01_PATH });
            setTimeout(function() { chrome.runtime.sendMessage({ action: "closeCurrentTab" }); }, 600);
            return;
          }
          var tabName = _tabList[_tabIdx];
          var fields = _tabsToRead[tabName];
          _clickTab(tabName, function() {
            setTimeout(function() {
              fields.forEach(function(f) {
                var _pfx = (_matnr || "").substring(0, 2);
                if ((f.skip15 && _pfx === "15") || (f.skip45 && _pfx === "45") || (f.skip55 && _pfx === "55") || (f.skip60 && _pfx === "60")) {
                  console.log("[ROH] Skip lesen " + _pfx + "xxx:", f.label);
                  return;
                }
                var el = _findById(f.id);
                _rohVals[f.key] = el ? (el.value || "").trim() : "";
                console.log("[ROH] Read", f.label, "=", _rohVals[f.key] || "(leer)");
              });
              _tabIdx++;
              _readNextTab();
            }, 600);
          });
        }
        _readNextTab();
      }, 600);
    });
  }

  function _onMM01EntryPageRoh() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_ROH) || "null"); } catch(e) {}
    if (!job || job.phase !== "roh_fill_mm01") return;
    if (Date.now() - job.ts > 300000) { localStorage.removeItem(STORAGE_KEY_ROH); return; }
    _matnr      = job.matnr;
    _dispo3Vals = job.dispo3 || {};
    var _rohVals = job.rohVals || {};
    window._sapRohVals = _rohVals;
    _log("ROH MM01 Eingangsmaske – " + _matnr, "#f0c040");
    var elapsed = 0;
    function _waitFields() {
      var f = _findBySID("wnd[0]/usr/ctxtRMMG1-MATNR") || document.querySelector("input[title='Materialnummer']");
      if (!f) { elapsed += 300; if (elapsed > 10000) return; setTimeout(_waitFields, 300); return; }
      _setField(f, _matnr);
      setTimeout(function() {
        var kopieren = _findById("M0:46:::7:17") || _findBySID("wnd[0]/usr/ctxtRMMG1_REF-MATNR");
        if (kopieren) { _setField(kopieren, _matnr); }
        setTimeout(_clickOrgEbenenRoh, 800);
      }, 600);
    }
    _waitFields();
  }

  function _clickOrgEbenenRoh() {
    var elapsed = 0;
    function _try() {
      var btn = null;
      function _s(doc) {
        if (btn) return;
        doc.querySelectorAll("div,button,span").forEach(function(el) {
          if (btn) return;
          var t = (el.getAttribute("title") || el.textContent || "").trim();
          if (t === "OrgEbenen" || t.indexOf("OrgEbenen") === 0) btn = el;
        });
      }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (btn) { btn.click(); setTimeout(_fillOrgEbenenDialogRoh, 1200); return; }
      elapsed += 300;
      if (elapsed > 15000) { console.error("[ROH] OrgEbenen nicht gefunden"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _fillOrgEbenenDialogRoh() {
    var elapsed = 0;
    function _try() {
      var werkField = _findBySID("wnd[1]/usr/ctxtRMMG1-WERKS");
      if (werkField) {
        _setField(werkField, "2000");
        var _lgortVal = ((_matnr || "").substring(0, 2) === "15") ? "2231" : "2000";
        setTimeout(function() {
          var lgort = _findBySID("wnd[1]/usr/ctxtRMMG1-LGORT");
          if (lgort) _setField(lgort, _lgortVal);
          if ((_matnr || "").substring(0, 2) === "15") {
            var vkorg15 = _findById("M1:46:::4:22");
            var vtweg15 = _findById("M1:46:::5:22");
            if (vkorg15) _setField(vkorg15, "");
            if (vtweg15) _setField(vtweg15, "");
            console.log("[ROH] 15xxx: Verkaufsorg + Vertriebsweg gelöscht");
          }
          setTimeout(_clickWeiterRoh, 600);
        }, 600);
        return;
      }
      elapsed += 300;
      if (elapsed > 10000) { console.error("[ROH] Werk-Feld nicht gefunden"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _clickWeiterRoh() {
    var sent = false;
    document.querySelectorAll("iframe").forEach(function(f) {
      if (sent) return;
      try {
        var doc = f.contentDocument;
        var target = doc.getElementById("M1:50::btn[0]") || doc.activeElement || doc.body;
        ["keydown","keypress","keyup"].forEach(function(type) {
          target.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
        });
        sent = true;
      } catch(e) {}
    });
    if (!sent) {
      var target = document.activeElement || document.body;
      ["keydown","keypress","keyup"].forEach(function(type) {
        target.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
      });
    }
    setTimeout(_waitForFormsRoh, 1000);
  }

  function _waitForFormsRoh() {
    var elapsed = 0;
    function _check() {
      var nBildBtn = _findById("M0:48::btn[8]");
      if (nBildBtn) {
        _lastTab = null;
        nBildBtn.click();
        console.log("[ROH] N.Bild geklickt → weiter zu Tabs");
        setTimeout(function() { _waitForTabsRoh(); }, 1500);
        return;
      }
      var hasTab = false;
      function _s(doc) { if (hasTab) return; if (doc.querySelector("div[role='tab'],td[role='tab']")) hasTab = true; }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (hasTab) { _lastTab = null; _fillAllFieldsRoh(0); return; }
      elapsed += 300;
      if (elapsed > 15000) { console.error("[ROH] Formulare Timeout"); return; }
      setTimeout(_check, 300);
    }
    _check();
  }

  function _waitForTabsRoh() {
    var elapsed = 0;
    function _check() {
      var hasTab = false;
      function _s(doc) { if (hasTab) return; if (doc.querySelector("div[role='tab'],td[role='tab']")) hasTab = true; }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (hasTab) { _lastTab = null; _fillAllFieldsRoh(0); return; }
      elapsed += 300;
      if (elapsed > 10000) { console.error("[ROH] Tabs Timeout nach N.Bild"); return; }
      setTimeout(_check, 300);
    }
    _check();
  }

  function _fillAllFieldsRoh(idx) {
    if (idx >= FELDER_ROH.length) {
      _status("ROH Felder gesetzt – sichern…", "#f0c040");
      localStorage.removeItem(STORAGE_KEY_ROH);
      setTimeout(function() {
        _sendEnterIframe0();
        setTimeout(function() {
          _sendEnterIframe0();
          setTimeout(function() {
            document.querySelectorAll("iframe").forEach(function(f) {
              try { f.contentDocument.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true })); } catch(e) {}
            });
            document.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true }));
            _status("✓ ROH gesichert!", "#00d68f");
            var doneEl = document.getElementById("we-done");
            if (doneEl) { doneEl.style.display = "block"; doneEl.textContent = "✓ ROH Werk 2000 gesichert"; }
            setTimeout(_startNextBatchItemRoh, 2000);
          }, 600);
        }, 600);
      }, 1500);
      return;
    }
    var feld = FELDER_ROH[idx];
    var _rohPrefix = (_matnr || "").substring(0, 2);
    var _rv = window._sapRohVals || {};
    var val;
    var _skip = false;

    if (feld.val === "DISPO3") {
      val = (_dispo3Vals && _dispo3Vals[feld.id]) ? _dispo3Vals[feld.id] : "";
      if (!val) _skip = true;
    }
    else if (feld.val === "VFP_ROH") {
      val = _rv.vfp || ""; if (!val) _skip = true;
    }
    else if (feld.val === "LGR_ROH") {
      if (_rohPrefix === "55" || _rohPrefix === "60") { val = _rv.lgr || ""; if (!val) _skip = true; }
      else val = "Z001";
    }
    else if (feld.val === "PC_ROH") { val = "PC100"; }
    else if (feld.val === "DISGR_ROH") { val = _rv.disgr || ""; if (!val) _skip = true; }
    else if (feld.val === "EKG_ROH") {
      if (_rohPrefix === "45" || _rohPrefix === "55") val = "WIC";
      else { val = _rv.ekgrp || ""; if (!val) _skip = true; }
    }
    else if (feld.val === "DISPO_MRK") { val = _rv.dispo_mrk || ""; if (!val) _skip = true; }
    else if (feld.val === "DISPO_ZNT") {
      val = _rv.dispo_znt || ""; if (!val) _skip = true;
    }
    else if (feld.val === "LGR_VF") {
      val = _rv.mabvv || ""; if (!val) _skip = true;
    }
    else if (feld.val === "BSTMI_ROH") {
      if (_rohPrefix === "60") val = _rv.bstmi || "";
      else _skip = true;
      if (!val) _skip = true;
    }
    else if (feld.val === "BSART_ROH") {
      if (_rohPrefix === "45" || _rohPrefix === "65") val = "F";
      else _skip = true;
    }
    else if (feld.val === "SOBSL_ROH") {
      if (_rohPrefix === "45" || _rohPrefix === "65") val = "40";
      else _skip = true;
    }
    else if (feld.val === "PLIFZ_ROH") {
      if (_rohPrefix === "55") val = "0";
      else _skip = true;
    }
    else if (feld.val === "PROD_LGORT") {
      if (_rohPrefix === "65") val = "2000";
      else if (_rohPrefix === "15") val = "2231";
      else _skip = true;
    }
    else if (feld.val === "LGORT_FB") {
      if (_rohPrefix === "45" || _rohPrefix === "65") val = "2000";
      else _skip = true;
    }
    else if (feld.val === "EWP_ROH" || feld.val === "UBS_ROH" ||
             (feld.tab === "Erweiterte Planung" && feld.val !== "Y_WK_01" && feld.val !== "SAP_PP_002" && feld.val !== "2")) {
      if (_rohPrefix !== "45") _skip = true;
      else if (feld.val === "EWP_ROH") val = "";
      else if (feld.val === "UBS_ROH") val = "1";
      else val = feld.val;
    }
    else if (feld.tab === "Erweiterte Planung") {
      if (_rohPrefix !== "45") _skip = true;
      else val = feld.val;
    }
    else if (feld.val === "FERTS_ROH") {
      if (_rohPrefix === "45" || _rohPrefix === "55") _skip = true;
      else val = (_rohPrefix === "65") ? (_rv.ferts || "ZI1") : "ZI1";
    }
    else if (feld.val === "FERTP_ROH") {
      if (_rohPrefix === "45" || _rohPrefix === "55") _skip = true;
      else val = (_rohPrefix === "65") ? (_rv.fertp || "ZIK001") : "ZIK001";
    }
    else if (feld.val === "SERNP_ROH") {
      if (_rohPrefix === "15" || _rohPrefix === "45" || _rohPrefix === "55") _skip = true;
      else { val = _rv.sernp || ""; if (!val) _skip = true; }
    }
    else if (feld.val === "CCFIX_ROH") {
      if (_rohPrefix === "55") val = "REMOVE";
      else _skip = true;
    }
    else if (feld.val === "ABWKZ_ROH") {
      if (typeof _rv.abwkz !== "undefined" && _rv.abwkz !== "") val = _rv.abwkz;
      else _skip = true;
    }
    else if (feld.val === "D2_ROH") {
      if (_rohPrefix !== "45" && _rohPrefix !== "65") { _skip = true; }
      else {
        var _d2KeyMap = {
          "M0:46:1:2B269:2::1:73": "kzech",
          "M0:46:1:2B269:2::3:23": "rgekz",
          "M0:46:1:2B269:2::3:73": "vspvb",
          "M0:46:1:2B269:2::4:23": "fabkz",
          "M0:46:1:2B269:2::5:73": "eprio",
          "M0:46:1:2B269:3::1:23": "dzeit",
          "M0:46:1:2B269:3::2:23": "webaz",
          "M0:46:1:2B269:3::2:73": "mrppp",
          "M0:46:1:2B269:3::3:23": "fhori",
          "M0:46:1:2B269:4::1:23": "eisbe",
          "M0:46:1:2B269:4::1:73": "lgrad",
          "M0:46:1:2B269:4::2:23": "eislo",
          "M0:46:1:2B269:4::2:73": "rwpro",
          "M0:46:1:2B269:4::4:23": "shpro",
        };
        var _d2Key = _d2KeyMap[feld.id];
        val = _d2Key ? (_rv[_d2Key] || "") : "";
        if (!val) _skip = true;
      }
    }
    else if (feld.val === "SHFLG_ROH") { val = _rv.shflg || ""; if (!val) _skip = true; }
    else if (feld.val === "SHZET_ROH") { val = _rv.shzet || ""; if (!val) _skip = true; }
    else if (feld.val === "HRKFT_ROH") { val = _rv.hrkft || ""; if (!val) _skip = true; }
    else if (feld.val === "KALLOS_ROH") { val = _rv.kallos || ""; if (!val) _skip = true; }
    else if (feld.val === "VPRSV_ROH") {
      if (_rohPrefix === "65" || _rohPrefix === "55") val = _rv.vprsv || "";
      else _skip = true;
      if (!val) _skip = true;
    }
    else if (feld.val === "PEINH_ROH") { val = _rv.peinh || "100"; }
    else if (feld.val === "AUSLIEF_ROH") { val = _rv.auslief || ""; if (!val) _skip = true; }
    else { val = feld.val; }

    if (_skip) { _fillAllFieldsRoh(idx + 1); return; }
    if (!val && val !== "0" && val !== "") { _fillAllFieldsRoh(idx + 1); return; }

    if (val === "REMOVE") {
      var _ccEl = _findById(feld.id);
      if (_ccEl && _ccEl.getAttribute("aria-checked") === "true") {
        _ccEl.click();
        console.log("[ROH] ✕ CC-Kennz. fixiert entfernt");
      }
      setTimeout(function() { _fillAllFieldsRoh(idx + 1); }, 350);
      return;
    }

    _status("ROH " + (idx + 1) + "/" + FELDER_ROH.length + ": " + feld.label, "#f0c040");
    if (feld.tab !== _lastTab) {
      _lastTab = feld.tab;
      if (feld.tab === "Erweiterte Planung") { _dismissMessages(); }
      _clickTab(feld.tab, function() {
        setTimeout(function() { _setOneFieldRoh(feld, val, idx); }, 600);
      });
    } else {
      _setOneFieldRoh(feld, val, idx);
    }
  }

  function _setOneFieldRoh(feld, val, idx) {
    var elapsed = 0;
    function _try() {
      var el = _findById(feld.id);
      if (!el && (feld.type === "checkbox-enter2")) {
        document.querySelectorAll("iframe").forEach(function(f) {
          try { if (!el) el = f.contentDocument.getElementById(feld.id); } catch(e) {}
        });
      }
      if (el) {
        var ok;
        if (feld.type === "checkbox-enter2") {
          ok = _setCheckbox(el);
          console.log("[ROH]", ok ? "✓" : "⚠", feld.label);
          setTimeout(function() {
            function _sendEnterAll() {
              document.querySelectorAll("iframe").forEach(function(f) {
                try {
                  var t = f.contentDocument.activeElement || f.contentDocument.body;
                  ["keydown","keypress","keyup"].forEach(function(tp) {
                    t.dispatchEvent(new KeyboardEvent(tp, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
                  });
                } catch(e) {}
              });
            }
            _sendEnterAll();
            setTimeout(function() { _sendEnterAll(); setTimeout(function() { _fillAllFieldsRoh(idx + 1); }, 1000); }, 700);
          }, 1200);
        } else if (feld.type === "sap-combobox" || feld.type === "sap-combobox-noenter") {
          _setSapComboBox(el, val, function() { _fillAllFieldsRoh(idx + 1); }, feld.type === "sap-combobox-noenter");
        } else if (feld.type === "checkbox") {
          ok = _setCheckbox(el);
          console.log("[ROH]", ok ? "✓" : "⚠", feld.label);
          setTimeout(function() { _fillAllFieldsRoh(idx + 1); }, (el.getAttribute("aria-checked") === "true") ? 200 : 1500);
        } else {
          ok = _setField(el, val);
          console.log("[ROH]", ok ? "✓" : "⚠", feld.label, "→", val);
          setTimeout(function() { _dismissMessages(); setTimeout(function() { _fillAllFieldsRoh(idx + 1); }, 300); }, 350);
        }
        return;
      }
      elapsed += 250;
      if (elapsed > 6000) {
        console.warn("[ROH] Feld nicht gefunden:", feld.label, feld.id);
        setTimeout(function() { _fillAllFieldsRoh(idx + 1); }, 350);
        return;
      }
      setTimeout(_try, 250);
    }
    _try();
  }

  function _startNextBatchItemRoh() {
    var batch = null;
    try { batch = JSON.parse(localStorage.getItem(BATCH_KEY) || "null"); } catch(e) {}
    if (!batch || !batch.queue || batch.queue.length === 0) return;
    var next = batch.queue.shift();
    batch.done = (batch.done || 0) + 1;
    try { localStorage.setItem(BATCH_KEY, JSON.stringify(batch)); } catch(e) {}
    _log("ROH Batch: " + batch.done + "/" + (batch.done + batch.queue.length) + " \u2192 " + next, "#f0c040");
    _lastTab = null;
    _startReadKalkLosRoh(next);
  }

  // ══════════════════════════════════════════════════════════
  // QS FLOW: MM02 → Qualitätsmanagement → Prüfeinstellungen
  // ══════════════════════════════════════════════════════════
  function _startQS(matnr) {
    _matnr = matnr.trim();
    _status("QS: MM02 öffnen\u2026", "#a78bfa");
    try { localStorage.setItem(STORAGE_KEY_QS, JSON.stringify({ phase: "qs_entry", matnr: _matnr, ts: Date.now() })); } catch(e) {}
    chrome.runtime.sendMessage({ action: "openNewTab", url: SAP_BASE_URL + MM02_PATH });
  }

  function _onMM02EntryPageQS() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_QS) || "null"); } catch(e) {}
    if (!job || job.phase !== "qs_entry") return;
    if (Date.now() - job.ts > 300000) { localStorage.removeItem(STORAGE_KEY_QS); return; }
    _matnr = job.matnr;
    _log("QS MM02 Eingangsmaske \u2013 " + _matnr, "#a78bfa");
    var elapsed = 0;
    function _waitInput() {
      var f = _findBySID("wnd[0]/usr/ctxtRMMG1-MATNR") || document.querySelector("input[title='Materialnummer']");
      if (!f) { elapsed += 300; if (elapsed > 10000) return; setTimeout(_waitInput, 300); return; }
      _setField(f, _matnr);
      setTimeout(function() {
        try { localStorage.setItem(STORAGE_KEY_QS, JSON.stringify(Object.assign({}, job, { phase: "qs_orgebenen", ts: Date.now() }))); } catch(e) {}
        _clickQSOrgEbenenBtn(job);
      }, 800);
    }
    _waitInput();
  }

  function _clickQSOrgEbenenBtn(job) {
    var elapsed = 0;
    function _try() {
      var btn = null;
      function _s(doc) {
        if (btn) return;
        doc.querySelectorAll("div,button,span").forEach(function(el) {
          if (btn) return;
          var t = (el.getAttribute("title") || el.textContent || "").trim();
          if (t === "OrgEbenen" || t.indexOf("OrgEbenen") === 0) btn = el;
        });
      }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (btn) {
        btn.click();
        _log("QS: OrgEbenen geklickt", "#a78bfa");
        setTimeout(function() { _waitQSOrgEbenen(); }, 1200);
        return;
      }
      elapsed += 300;
      if (elapsed > 15000) { _log("QS FEHLER: OrgEbenen Button nicht gefunden", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _waitQSOrgEbenen() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_QS) || "null"); } catch(e) {}
    if (!job || job.phase !== "qs_orgebenen") return;
    _log("QS: Warte auf OrgEbenen Dialog\u2026", "#a78bfa");
    var elapsed = 0;
    function _try() {
      var werkField = _findBySID("wnd[1]/usr/ctxtRMMG1-WERKS");
      if (werkField) { _fillQSOrgEbenen(job); return; }
      elapsed += 300;
      if (elapsed > 10000) { _log("QS FEHLER: OrgEbenen Dialog nicht erschienen", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _fillQSOrgEbenen(job) {
    var elapsed = 0;
    function _try() {
      var werkField = _findBySID("wnd[1]/usr/ctxtRMMG1-WERKS");
      if (werkField) {
        _setField(werkField, "2000");
        setTimeout(function() {
          var lgort = _findBySID("wnd[1]/usr/ctxtRMMG1-LGORT");
          if (lgort) {
            var _lel = lgort;
            var nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
            _lel.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
            _lel.dispatchEvent(new MouseEvent("mouseup",   { bubbles: true }));
            _lel.click(); _lel.focus();
            if (nativeSetter && nativeSetter.set) nativeSetter.set.call(_lel, "");
            _lel.dispatchEvent(new Event("input",  { bubbles: true }));
            _lel.dispatchEvent(new Event("change", { bubbles: true }));
            _lel.blur();
            ["keydown","keypress","keyup"].forEach(function(type) {
              _lel.dispatchEvent(new KeyboardEvent(type, { key:"Enter", code:"Enter", keyCode:13, which:13, bubbles:true, cancelable:true }));
            });
            _log("QS: Lagerort geleert", "#a78bfa");
          }
          setTimeout(function() {
            var sent = false;
            document.querySelectorAll("iframe").forEach(function(f) {
              if (sent) return;
              try {
                var doc = f.contentDocument;
                var target = doc.getElementById("M1:50::btn[0]") || doc.activeElement || doc.body;
                ["keydown","keypress","keyup"].forEach(function(type) {
                  target.dispatchEvent(new KeyboardEvent(type, { key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true,cancelable:true }));
                });
                sent = true;
              } catch(e) {}
            });
            try { localStorage.setItem(STORAGE_KEY_QS, JSON.stringify(Object.assign({}, job, { phase: "qs_forms", ts: Date.now() }))); } catch(e) {}
            setTimeout(_waitQSForms, 2000);
          }, 600);
        }, 600);
        return;
      }
      elapsed += 300;
      if (elapsed > 10000) { _log("QS FEHLER: Werk-Feld nicht gefunden", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _waitQSForms() {
    var job = null;
    try { job = JSON.parse(localStorage.getItem(STORAGE_KEY_QS) || "null"); } catch(e) {}
    if (!job || job.phase !== "qs_forms") return;
    var elapsed = 0;
    function _check() {
      var hasTab = false;
      function _s(doc) { if (hasTab) return; if (doc.querySelector("div[role='tab'],td[role='tab']")) hasTab = true; }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (hasTab) {
        _log("QS: Formulare geladen \u2192 Qualit\u00e4tsmanagement Tab", "#a78bfa");
        setTimeout(function() { _clickQSTab(job); }, 800);
        return;
      }
      elapsed += 300;
      if (elapsed > 15000) { _log("QS FEHLER: Formulare Timeout", "#ef4444"); return; }
      setTimeout(_check, 300);
    }
    _check();
  }

  function _clickQSTab(job) {
    _clickTab("Qualit\u00e4tsmanagement", function() {
      setTimeout(function() { _clickPruefeinstellung(job); }, 600);
    });
  }

  function _clickPruefeinstellung(job) {
    var elapsed = 0;
    function _try() {
      var btn = _findById("M0:46:1:2B281:2::4:67");
      if (btn) {
        btn.click();
        _log("QS: Pr\u00fcfeinstellung geklickt", "#a78bfa");
        try { localStorage.setItem(STORAGE_KEY_QS, JSON.stringify(Object.assign({}, job, { phase: "qs_pruefarten", ts: Date.now() }))); } catch(e) {}
        setTimeout(_clickPruefarten, 1500);
        return;
      }
      elapsed += 300;
      if (elapsed > 8000) { _log("QS FEHLER: Pr\u00fcfeinstellung nicht gefunden", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _clickPruefarten() {
    var elapsed = 0;
    function _try() {
      var btn = _findById("M1:48::btn[5]");
      if (btn) {
        btn.click();
        _log("QS: Pr\u00fcfarten geklickt", "#a78bfa");
        setTimeout(_fillPruefartFelder, 2000);
        return;
      }
      elapsed += 300;
      if (elapsed > 8000) { _log("QS FEHLER: Pr\u00fcfarten nicht gefunden", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _fillPruefartFelder() {
    var felder = [
      { sid: "M1:46:1::1:2_TALB", id: "tbl3[2,2]_c", val: "03", label: "Pr\u00fcfart Zeile 1" },
      { sid: "M1:46:1::2:2_TALB", id: "tbl3[3,2]_c", val: "04", label: "Pr\u00fcfart Zeile 2" },
      { sid: "M1:46:1::3:2_TALB", id: "tbl3[4,2]_c", val: "10", label: "Pr\u00fcfart Zeile 3" },
    ];
    var idx = 0;
    function _setNext() {
      if (idx >= felder.length) { setTimeout(_clickPruefen, 800); return; }
      var item = felder[idx];
      var elapsed = 0;
      function _trySet() {
        var el = _findBySID(item.sid) || _findById(item.id);
        if (el) {
          el.click(); el.focus();
          setTimeout(function() {
            _setField(el, item.val);
            console.log("[QS] " + item.label + " \u2192 " + item.val);
            el.blur();
            el.dispatchEvent(new Event("change", { bubbles: true }));
            idx++;
            setTimeout(_setNext, 1200);
          }, 400);
          return;
        }
        elapsed += 300;
        if (elapsed > 6000) { console.warn("[QS] Feld nicht gefunden:", item.label); idx++; setTimeout(_setNext, 300); return; }
        setTimeout(_trySet, 300);
      }
      _trySet();
    }
    _setNext();
  }

  function _clickPruefen() {
    var elapsed = 0;
    function _try() {
      var btn = _findById("M1:48::btn[6]");
      if (btn) {
        btn.click();
        _log("QS: Pr\u00fcfen geklickt", "#a78bfa");
        setTimeout(_dismissWarnungAndContinue, 1500);
        return;
      }
      elapsed += 300;
      if (elapsed > 8000) { _log("QS FEHLER: Pr\u00fcfen-Button nicht gefunden", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _dismissWarnungAndContinue() {
    var elapsed = 0;
    function _tryWeiter() {
      var weiterBtn = null;
      function _s(doc) {
        if (weiterBtn) return;
        doc.querySelectorAll("a,button,span,div").forEach(function(el) {
          if (weiterBtn) return;
          var t = (el.textContent || "").trim();
          if (t === "Weiter") weiterBtn = el;
        });
      }
      _s(document);
      document.querySelectorAll("iframe").forEach(function(f) { try { _s(f.contentDocument); } catch(e) {} });
      if (weiterBtn) {
        weiterBtn.click();
        _log("QS: Warnung \u2192 Weiter geklickt", "#a78bfa");
        setTimeout(_clickPruefeinstellungAgain, 1500);
        return;
      }
      elapsed += 300;
      if (elapsed > 5000) {
        _log("QS: Keine Warnung \u2013 direkt Pr\u00fcfeinstellung", "#a78bfa");
        setTimeout(_clickPruefeinstellungAgain, 500);
        return;
      }
      setTimeout(_tryWeiter, 300);
    }
    _tryWeiter();
  }

  function _clickPruefeinstellungAgain() {
    var elapsed = 0;
    function _try() {
      var btn = _findById("M0:46:1:2B281:2::4:67");
      if (btn) {
        btn.click();
        _log("QS: Pr\u00fcfeinstellung (2x) geklickt", "#a78bfa");
        setTimeout(_setQSCheckboxen, 1500);
        return;
      }
      elapsed += 300;
      if (elapsed > 8000) { _log("QS FEHLER: Pr\u00fcfeinstellung (2x) nicht gefunden", "#ef4444"); return; }
      setTimeout(_try, 300);
    }
    _try();
  }

  function _setQSCheckboxen() {
    var REMOVE = [
      { id: "M1:46:::13:1", label: "Pr\u00fcfen mit Plan" },
      { id: "M1:46:::17:1", label: "Merkmale pr\u00fcfen"  },
    ];
    var SET = [
      { id: "M1:46:::11:25", label: "100% Pr\u00fcfung"          },
      { id: "M1:46:::10:52", label: "Serialnummer m\u00f6glich"  },
    ];

    function _processCheckbox(el, shouldBeChecked, label) {
      if (!el) { console.warn("[QS] Checkbox nicht gefunden:", label); return; }
      var isChecked = el.getAttribute("aria-checked") === "true";
      if (shouldBeChecked && !isChecked) { el.click(); console.log("[QS] \u2713 Setzen:", label); }
      else if (!shouldBeChecked && isChecked) { el.click(); console.log("[QS] \u2715 Entfernen:", label); }
      else { console.log("[QS] Skip (bereits korrekt):", label); }
    }

    var elapsed = 0;
    function _waitAndSet() {
      var firstEl = _findById(REMOVE[0].id);
      if (!firstEl) {
        elapsed += 300;
        if (elapsed > 6000) { _log("QS FEHLER: Checkboxen nicht gefunden", "#ef4444"); return; }
        setTimeout(_waitAndSet, 300);
        return;
      }
      REMOVE.forEach(function(item) { _processCheckbox(_findById(item.id), false, item.label); });
      setTimeout(function() {
        SET.forEach(function(item) { _processCheckbox(_findById(item.id), true, item.label); });
        setTimeout(_saveQS, 800);
      }, 400);
    }
    _waitAndSet();
  }

  function _saveQS() {
    localStorage.removeItem(STORAGE_KEY_QS);
    var weiterBtn = null;
    function _sw(doc) {
      if (weiterBtn) return;
      doc.querySelectorAll("a,button,span,div").forEach(function(el) {
        if (weiterBtn) return;
        if ((el.textContent || "").trim() === "Weiter") weiterBtn = el;
      });
    }
    _sw(document);
    document.querySelectorAll("iframe").forEach(function(f) { try { _sw(f.contentDocument); } catch(e) {} });
    if (weiterBtn) { weiterBtn.click(); _log("QS: Weiter geklickt", "#a78bfa"); }
    setTimeout(function() {
      document.querySelectorAll("iframe").forEach(function(f) {
        try { f.contentDocument.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true })); } catch(e) {}
      });
      document.dispatchEvent(new KeyboardEvent("keydown", { key:"s",code:"KeyS",ctrlKey:true,keyCode:83,bubbles:true,cancelable:true }));
      _status("\u2713 QS gesichert!", "#a78bfa");
      var doneEl = document.getElementById("we-done");
      if (doneEl) { doneEl.style.display = "block"; doneEl.textContent = "\u2713 QS Pr\u00fcfeinstellungen gesichert"; }
      setTimeout(_startNextBatchItemQS, 2000);
    }, 800);
  }

  function _startNextBatchItemQS() {
    var batch = null;
    try { batch = JSON.parse(localStorage.getItem(BATCH_KEY) || "null"); } catch(e) {}
    if (!batch || !batch.queue || batch.queue.length === 0) return;
    var next = batch.queue.shift();
    batch.done = (batch.done || 0) + 1;
    try { localStorage.setItem(BATCH_KEY, JSON.stringify(batch)); } catch(e) {}
    _log("QS Batch: " + batch.done + "/" + (batch.done + batch.queue.length) + " \u2192 " + next, "#a78bfa");
    _lastTab = null;
    _startQS(next);
  }

  // ══════════════════════════════════════════════════════════
  // BATCH: Mehrere Materialien nacheinander
  // ══════════════════════════════════════════════════════════
  function _startNextBatchItem() {
    var batch = null;
    try { batch = JSON.parse(localStorage.getItem(BATCH_KEY) || "null"); } catch(e) {}
    if (!batch || !batch.queue || batch.queue.length === 0) return;
    var next = batch.queue.shift();
    batch.current = next;
    batch.done = (batch.done || 0) + 1;
    try { localStorage.setItem(BATCH_KEY, JSON.stringify(batch)); } catch(e) {}
    _log("Batch: " + batch.done + "/" + (batch.done + batch.queue.length) + " \u2192 " + next, "#f0c040");
    _lastTab = null;
    _startReadKalkLos(next);
  }

  // ══════════════════════════════════════════════════════════
  // PANEL UI
  // ══════════════════════════════════════════════════════════

  function _buildPanel() {
    if (_panel) { _panel.style.display = "flex"; return; }
    _panel = document.createElement("div");
    _panel.id = "sapWerkErwPanel";
    _panel.style.cssText = "position:fixed;top:60px;right:380px;width:340px;background:#0d1628;border:1px solid rgba(59,139,245,0.3);border-radius:14px;z-index:2147483640;font-family:'DM Sans',sans-serif;box-shadow:0 8px 40px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;";

    _panel.innerHTML = [
      "<div style='padding:14px 16px;background:#111d35;border-bottom:1px solid rgba(59,139,245,0.15);display:flex;align-items:center;justify-content:space-between;'>",
        "<span style='font-size:13px;font-weight:600;color:#7ec8ff;letter-spacing:0.04em;'>\u2699 WERKSERWEITERUNG 2000</span>",
        "<button id='we-close' style='background:none;border:none;color:#4a5a7a;cursor:pointer;font-size:16px;padding:0 4px;'>\u2715</button>",
      "</div>",
      "<div style='padding:16px;'>",
        "<div style='font-size:11px;color:#4a5a7a;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:8px;'>Materialnummer</div>",
        "<textarea id='we-matnr' placeholder='10000373&#10;10000374&#10;10000375' rows='3' style='width:100%;box-sizing:border-box;background:#080e1a;border:1px solid rgba(59,139,245,0.25);border-radius:8px;padding:8px 12px;font-size:13px;color:#e2eaf8;outline:none;font-family:monospace;resize:vertical;'></textarea>",
        "<div style='display:flex;gap:8px;margin-top:6px;'>",
          "<button id='we-start' style='flex:1;background:#3B8BF5;border:none;border-radius:8px;padding:8px 12px;color:#fff;font-size:12px;font-weight:600;cursor:pointer;'>\u25b6 HALB/FERT</button>",
          "<button id='we-start-roh' style='flex:1;background:#2a5c3f;border:none;border-radius:8px;padding:8px 12px;color:#69f0ae;font-size:12px;font-weight:600;cursor:pointer;'>\u25b6 ROH/WKZ</button>",
        "</div>",
        "<div style='margin-top:6px;display:flex;gap:8px;'>",
          "<button id='we-mm02' style='flex:1;background:#1a2338;border:1px solid rgba(59,139,245,0.2);border-radius:8px;padding:7px 10px;color:#8a9ab8;font-size:11px;font-weight:600;cursor:pointer;' title='MM02 Werk 1000 \u2013 FELDER_2210 setzen'>MM02 1000</button>",
          "<button id='we-qs' style='flex:1;background:#1a1a2e;border:1px solid rgba(167,139,250,0.3);border-radius:8px;padding:7px 10px;color:#a78bfa;font-size:11px;font-weight:600;cursor:pointer;' title='QS Pr\u00fcfeinstellungen Werk 2000'>\u25b6 QS</button>",
        "</div>",
        "<div id='we-kalk-info' style='margin-top:8px;font-size:11px;color:#4a5a7a;'>Kalk.Losgr\u00f6sse wird automatisch aus Werk 1000 gelesen.</div>",
        "<div id='we-status' style='margin-top:12px;font-size:12px;color:#8a9ab8;min-height:18px;'></div>",
        "<div style='margin-top:8px;font-size:11px;color:#4a5a7a;text-transform:uppercase;letter-spacing:0.06em;'>Log</div>",
        "<div id='we-log' style='margin-top:4px;max-height:220px;overflow-y:auto;background:#080e1a;border-radius:8px;padding:8px;border:1px solid rgba(255,255,255,0.05);'></div>",
        "<div id='we-done' style='display:none;margin-top:12px;padding:10px 14px;background:rgba(0,214,143,0.1);border:1px solid rgba(0,214,143,0.3);border-radius:8px;font-size:13px;color:#00d68f;font-weight:600;'></div>",
      "</div>"
    ].join("");

    document.body.appendChild(_panel);

    var _hdr = _panel.children[0];
    if (_hdr) {
      _hdr.style.cursor = "grab";
      var _mDrag = typeof makeDraggable === "function" ? makeDraggable
                 : (window.makeDraggable || (window.parent && window.parent.makeDraggable));
      if (_mDrag) _mDrag(_panel, _hdr);
    }

    document.getElementById("we-close").addEventListener("click", function() { _panel.style.display = "none"; });

    document.getElementById("we-start").addEventListener("click", function() {
      var raw = (document.getElementById("we-matnr").value || "");
      var matnrs = raw.split(/[\n\r,;]+/).map(function(s) { return s.trim(); }).filter(Boolean);
      if (matnrs.length === 0) { _status("Bitte Materialnummer eingeben", "#ff4d6a"); return; }
      var logEl = document.getElementById("we-log");
      if (logEl) logEl.innerHTML = "";
      var doneEl = document.getElementById("we-done");
      if (doneEl) doneEl.style.display = "none";
      _lastTab = null;
      if (matnrs.length === 1) {
        localStorage.removeItem(BATCH_KEY);
        _startReadKalkLos(matnrs[0]);
      } else {
        var first = matnrs.shift();
        try { localStorage.setItem(BATCH_KEY, JSON.stringify({ queue: matnrs, current: first, done: 0 })); } catch(e) {}
        _status("Batch: 1/" + (matnrs.length + 1) + " \u2192 " + first, "#f0c040");
        _startReadKalkLos(first);
      }
    });

    document.getElementById("we-mm02").addEventListener("click", function() {
      var raw = (document.getElementById("we-matnr").value || "");
      var matnr = raw.split(/[\n\r,;]+/).map(function(s) { return s.trim(); }).filter(Boolean)[0] || "";
      if (!matnr) { _status("Bitte Materialnummer eingeben", "#ff4d6a"); return; }
      var logEl = document.getElementById("we-log");
      if (logEl) logEl.innerHTML = "";
      var doneEl = document.getElementById("we-done");
      if (doneEl) doneEl.style.display = "none";
      _startMM02(matnr);
    });

    document.getElementById("we-qs").addEventListener("click", function() {
      var raw = (document.getElementById("we-matnr").value || "");
      var matnrs = raw.split(/[\n\r,;]+/).map(function(s) { return s.trim(); }).filter(Boolean);
      if (matnrs.length === 0) { _status("Bitte Materialnummer eingeben", "#ff4d6a"); return; }
      var logEl = document.getElementById("we-log");
      if (logEl) logEl.innerHTML = "";
      var doneEl = document.getElementById("we-done");
      if (doneEl) doneEl.style.display = "none";
      _lastTab = null;
      if (matnrs.length === 1) {
        localStorage.removeItem(BATCH_KEY);
        _startQS(matnrs[0]);
      } else {
        var first = matnrs.shift();
        try { localStorage.setItem(BATCH_KEY, JSON.stringify({ queue: matnrs, current: first, done: 0, mode: "qs" })); } catch(e) {}
        _status("QS Batch: 1/" + (matnrs.length + 1) + " \u2192 " + first, "#a78bfa");
        _startQS(first);
      }
    });


    document.getElementById("we-start-roh").addEventListener("click", function() {
      var raw = (document.getElementById("we-matnr").value || "");
      var matnrs = raw.split(/[\n\r,;]+/).map(function(s) { return s.trim(); }).filter(Boolean);
      if (matnrs.length === 0) { _status("Bitte Materialnummer eingeben", "#ff4d6a"); return; }
      var logEl = document.getElementById("we-log");
      if (logEl) logEl.innerHTML = "";
      var doneEl = document.getElementById("we-done");
      if (doneEl) doneEl.style.display = "none";
      _lastTab = null;
      if (matnrs.length === 1) {
        localStorage.removeItem(BATCH_KEY);
        _startReadKalkLosRoh(matnrs[0]);
      } else {
        var first = matnrs.shift();
        try { localStorage.setItem(BATCH_KEY, JSON.stringify({ queue: matnrs, current: first, done: 0, mode: "roh" })); } catch(e) {}
        _status("ROH Batch: 1/" + (matnrs.length + 1) + " \u2192 " + first, "#f0c040");
        _startReadKalkLosRoh(first);
      }
    });
  }

  // ══════════════════════════════════════════════════════════
  // AUTO-DETECTION
  // ══════════════════════════════════════════════════════════
  (function _autoDetect() {
    var url = window.location.href;
    setTimeout(function() {
      // MM01 Job
      var job = null;
      try { job = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch(e) {}
      if (job && Date.now() - job.ts < 120000) {
        _log("AutoDetect Phase:" + job.phase, "#8a9ab8");
        if (job.phase === "read_kalk_los" && url.indexOf("Material-display") !== -1) { _onMM03EntryPage(); }
        if (job.phase === "mm03_sichten"  && url.indexOf("Material-display") !== -1) { _matnr = job.matnr; _waitMM03Sichten(); }
        if (job.phase === "fill_mm01"     && url.indexOf("Material-create")  !== -1) { _onMM01EntryPage(); }
      }
      // QS Job
      var jobQS = null;
      try { jobQS = JSON.parse(localStorage.getItem(STORAGE_KEY_QS) || "null"); } catch(e) {}
      if (jobQS && Date.now() - jobQS.ts < 300000 && url.indexOf("Material-change") !== -1) {
        if (jobQS.phase === "qs_entry")     { _onMM02EntryPageQS(); }
        if (jobQS.phase === "qs_orgebenen") { _waitQSOrgEbenen(); }
        if (jobQS.phase === "qs_forms")     { _waitQSForms(); }
        if (jobQS.phase === "qs_pruefarten"){ _waitQSForms(); }
      }
      // ROH Job
      var jobRoh = null;
      try { jobRoh = JSON.parse(localStorage.getItem(STORAGE_KEY_ROH) || "null"); } catch(e) {}
      if (jobRoh && Date.now() - jobRoh.ts < 300000) {
        if (jobRoh.phase === "roh_read"      && url.indexOf("Material-display") !== -1) { _onMM03EntryPageRoh(); }
        if (jobRoh.phase === "roh_sichten"   && url.indexOf("Material-display") !== -1) { _matnr = jobRoh.matnr; _waitMM03SichtenRoh(); }
        if (jobRoh.phase === "roh_fill_mm01" && url.indexOf("Material-create")  !== -1) { _onMM01EntryPageRoh(); }
      }
      // MM02 Job
      var job2 = null;
      try { job2 = JSON.parse(localStorage.getItem(STORAGE_KEY_MM02) || "null"); } catch(e) {}
      if (job2 && Date.now() - job2.ts < 120000) {
        if (job2.phase === "mm02_entry" && url.indexOf("Material-change") !== -1) { _onMM02EntryPage(); }
        if (job2.phase === "mm02_forms" && url.indexOf("Material-change") !== -1) { _waitMM02Forms(); }
      }
    }, 2000);
  })();

  // ── Status-Polling ────────────────────────────────────────
  function _startPanelPolling() {
    window.addEventListener("storage", function(e) {
      if (e.key !== STORAGE_KEY) return;
      var job = null;
      try { job = JSON.parse(e.newValue || "null"); } catch(e2) {}
      if (!job) {
        _status("\u2713 Fertig! Werk 2000 angelegt.", "#00d68f");
        var doneEl = document.getElementById("we-done");
        if (doneEl) { doneEl.style.display = "block"; doneEl.textContent = "\u2713 Werk 2000 angelegt \u2013 Tab kann geschlossen werden."; }
        return;
      }
      var phaseLabels = {
        "read_kalk_los": "Schritt 1: MM03 \u00f6ffnen \u2192 Kalk.Losgr\u00f6sse lesen\u2026",
        "mm03_sichten":  "Schritt 2: Sichtenauswahl\u2026",
        "fill_mm01":     "Schritt 3: MM01 \u00f6ffnen \u2192 Felder setzen\u2026"
      };
      var label = phaseLabels[job.phase] || job.phase;
      _status(label, "#3B8BF5");
      _log(label, "#3B8BF5");
    });
  }

  function openPanel() { _buildPanel(); _startPanelPolling(); }

  return { openPanel: openPanel, FELDER: FELDER };

})();
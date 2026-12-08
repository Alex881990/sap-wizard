// ============================================================
// SAP Wizard – steps.js (v5.0)
// Step-Konfiguration – getrennt von der Engine (Punkt 9)
// TOTAL_STEPS wird automatisch berechnet (Punkt 1)
// progress.label entfernt – wird von der Engine generiert (Punkt 8)
// sapPaths mit dept-data.js abgeglichen (SAPLMGMM:2004 kanonisch)
// ============================================================

if (window.__sapStepsLoaded) { /* already loaded */ } else {
  window.__sapStepsLoaded = true;
  
  var STEPS = [
    {
      step: 1,
      type: "tile",
      tileText: "Material anlegen",
      nextStep: 2
    },
    {
      step: 2,
      type: "input-pair",
      instruction: "Materialart <strong>FERT Fertigerzeugnis</strong> anwählen. Anschliessend im Feld &bdquo;Kopieren aus: Material&ldquo; entweder eine bestehende Vorlage auswählen, wodurch alle Daten identisch übernommen werden, oder die Vorlage <strong>VORLAGE_FERT</strong> verwenden.",
      field1: { id: "M0:46:::2:17" },
      field2: { id: "M0:46:::7:17" },
      triggerFieldId: "M0:46:::7:17",
      nextStep: 3
    },
    {
      step: 3,
      type: "button",
      instruction: "Auf 'Sichtenauswahl' klicken",
      elementId: "M0:48::btn[5]",
      offsetTop: 1, offsetLeft: 0,
      nextStep: 4
    },
    {
      step: 4,
      type: "button",
      instruction: "Auf 'Alle markieren' klicken",
      elementId: "M1:48::btn[20]",
      offsetTop: -3, offsetLeft: -3,
      nextStep: 5
    },
    {
      step: 5,
      type: "button",
      instruction: "Auf 'Weiter' klicken",
      elementId: "M1:50::btn[0]",
      offsetTop: -2, offsetLeft: -2,
      nextStep: 6
    },
    {
      step: 6,
      type: "fields",
      instruction: "Folgende Felder ausfüllen:",
      passClick: true,
      fields: [
        // sapPaths sind mit dept-data.js (SAPLMGMM:2004) abgeglichen – kanonische Version
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1002/txtMAKT-MAKTX",       id: "M0:46:1:2B256:1::1:11",  name: "Materialkurztext" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MEINS",       id: "M0:46:1:2B256:2::1:22",  name: "Basismengeneinheit" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-SPART",       id: "M0:46:1:2B256:2::3:22",  name: "Sparte" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MSTAE",       id: "M0:46:1:2B256:2::5:22",  name: "Werksübergr. Materialstatus" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/txtMARA-BRGEW",        id: "M0:46:1:2B256:4::1:22",  name: "Bruttogewicht" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/txtMARA-NTGEW",        id: "M0:46:1:2B256:4::2:22",  name: "Nettogewicht" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/ctxtMARA-GEWEI",       id: "M0:46:1:2B256:4::1:61",  name: "Gewichtseinheit" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MTPOS_MARA",  id: "M0:46:1:2B256:2::6:57",  name: "Positionstypengruppe" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-LABOR",       id: "M0:46:1:2B256:2::3:57",  name: "Labor/Konstruktionsbüro" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MATKL",       id: "M0:46:1:2B256:2::1:57",  name: "Warengruppe" }
      ],
      nextStep: 7
    },
    {
      step: 7,
      type: "tab",
      instruction: "Auf den Reiter <strong>'Grunddaten 2'</strong> klicken",
      elementId: "M0:46:1::0:1-title",
      nextStep: 8
    },
    {
      step: 8,
      type: "fields-dynamic",
      instruction: "Folgende Felder ausfüllen:",
      search: "lsdata",
      passClick: true,
      fields: [
        { lsdataKey: "MATGROUP-GRPTYPE", name: "Gruppenart" },
        { lsdataKey: "MATGROUP-GROUPVALUE", name: "Gruppenwert" }
      ],
      note: "Felder sind weiter unten, bitte herunterscrollen.",
      nextStep: 9
    },
    {
      step: 9,
      type: "tab",
      instruction: "Auf den Reiter <strong>'Klassifizierung'</strong> klicken",
      elementId: "M0:46:1::0:2-title",
      doubleClick: true,
      nextStep: 10
    },
    {
      step: 10,
      type: "button-dynamic",
      instruction: "Auf <strong>'Klassenart wechseln'</strong> klicken",
      elementId: "M0:46:::3:23",
      nextStep: 11
    },
    {
      step: 11,
      type: "select-and-confirm",
      instruction: "Zeile auswählen und dann <strong>'OK'</strong> klicken",
      selectField: { id: "sh[1,0]#sc", name: "Zeile auswählen" },
      confirmField: { id: "NSH2_copy", name: "OK / Übernehmen" },
      retryMs: 500,
      nextStep: 12
    },
    {
      step: 12,
      type: "mixed-fields",
      instruction: "Klasse und Bezeichnung kontrollieren, falls leer: in Klasse <strong>CLA_FERT</strong> eingeben und mit Enter bestätigen",
      primaryField: {
        search: "pattern",
        pattern: "tbl\\d+\\[1,0\\]",
        selector: "td[subct='SC']",
        name: "Klasse",
        color: "#00ffff"
      },
      dynamicFields: [
        { lsdataKey: "RCTMS-MWERT[1,0]",  name: "Bewertung 1", color: "#ff00ff" },
        { lsdataKey: "RCTMS-MWERT[1,1]",  name: "Bewertung 2", color: "#ff00ff" },
        { lsdataKey: "RCTMS-MWERT[1,8]",  name: "Bewertung 3", color: "#ff00ff" },
        { lsdataKey: "RCTMS-MWERT[1,9]",  name: "Bewertung 4", color: "#ff00ff" },
        { lsdataKey: "RCTMS-MWERT[1,10]", name: "Bewertung 5", color: "#ff00ff" }
      ],
      note: "Allgemeine Felder ausfüllen",
      nextStep: 13
    },
    {
      step: 13,
      type: "button-dynamic",
      instruction: "Auf <strong>'Klassenart wechseln'</strong> klicken (2. Mal)",
      elementId: "M0:46:::3:23",
      nextStep: 14
    },
    {
      step: 14,
      type: "select-and-confirm",
      instruction: "Zeile auswählen und dann <strong>'OK'</strong> klicken",
      selectField: { id: "sh[2,0]#sc", name: "Zeile auswählen" },
      confirmField: { id: "NSH2_copy", name: "OK / Übernehmen" },
      retryMs: 200,
      nextStep: 15
    },
    {
      step: 15,
      type: "kontrolle-und-weiter",
      instruction: "Kontrolle: Falls Klasse <strong>YB_BATCH_FERT_HALB</strong> dann richtig, sonst eintragen.",
      kontrolleField: {
        search: "pattern",
        pattern: "tbl\\d+\\[1,0\\]",
        selector: "td[subct='SC']",
        name: "Klasse kontrollieren",
        color: "#00ff00"
      },
      weiterButton: {
        elementId: "M0:48::btn[8]",
        name: "N.Bild",
        delay: 1000
      },
      nextStep: 16
    },
    {
      step: 16,
      type: "fields-dynamic",
      instruction: "Folgende Steuerfelder ausfüllen:",
      search: "lsdata",
      passClick: true,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/ctxtMG03STEUER-TAXKM[4,0]", name: "Steuerfeld 1" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/ctxtMG03STEUER-TAXKM[4,1]", name: "Steuerfeld 2" }
      ],
      note: "Nach eingabe erscheint unten warninfo. <br><strong> Gültigkeitsdatum liegt in der Vergangenheit </strong><br> 1x enter drücken und weiter auf 'Vertrieb: VerkOrg 2' gehen",
      nextStep: 17
    },
    {
      step: 17,
      type: "tab",
      instruction: "Auf den Reiter <strong>'Vertrieb: VerkOrg 2'</strong> klicken",
      elementId: "M0:46:1::0:4-title",
      nextStep: 18
    },
    {
      step: 18,
      type: "fields",
      instruction: "Folgende Felder ausfüllen:",
      passClick: true,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-KTGRM", id: "M0:46:1:2B260:2::2:64", name: "Kontierungsgruppe für Material" }
      ],
      nextStep: 19
    },
    {
      step: 19,
      type: "tab",
      instruction: "Auf den Reiter <strong>'Vertrieb: allg./Werk'</strong> klicken",
      elementId: "M0:46:1::0:5-title",
      nextStep: 20
    },
    {
      step: 20,
      type: "fields",
      instruction: "Folgende Felder ausfüllen:",
      passClick: true,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/ctxtMARC-MTVFP",  id: "M0:46:1:2B261:2::4:22", name: "Prüfgruppe für Verfügbarkeitsprüfung" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2162/ctxtMARA-TRAGR",  id: "M0:46:1:2B261:4::1:12", name: "Transportgruppe" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2162/ctxtMARC-LADGR",  id: "M0:46:1:2B261:4::1:52", name: "Ladegruppe" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/ctxtMARC-PRCTR",  id: "M0:46:1:2B261:6::1:29", name: "Profitcenter" }
      ],
      nextStep: 21
    },
    {
      step: 21,
      type: "tab-with-arrow",
      instruction: "Auf den Reiter <strong>'Disposition 1'</strong> klicken",
      elementId: "M0:46:1::0:12-title",
      arrowId: "M0:46:1-next",
      nextStep: 23
    },
    {
      step: 23,
      type: "fields",
      instruction: "Folgende Felder ausfüllen:",
      passClick: true,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2482/ctxtMARC-DISMM", id: "M0:46:1:2B268:3::1:22", name: "Dispositionsmerkmal" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/ctxtMARC-DISLS", id: "M0:46:1:2B268:4::1:22", name: "Losgrössenverfahren" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2482/ctxtMARC-DISPO",  id: "M0:46:1:2B268:3::3:64", name: "Disponent" }
      ],
      note: "Evtl. erscheint nach eingabe unten info. <br><strong> Geben Sie bei Bestellpunktdisposition den Meldebestand an </strong><br> Meldebestand eingeben und weiter auf 'Disposition 2' gehen",
      nextStep: 24
    },
    {
      step: 24,
      type: "tab",
      instruction: "Auf den Reiter <strong>'Disposition 2'</strong> klicken",
      elementId: "M0:46:1::0:13-title",
      nextStep: 25
    },
    {
      step: 25,
      type: "fields",
      instruction: "Folgende Felder ausfüllen:",
      passClick: true,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-BESKZ",  id: "M0:46:1:2B269:2::1:23", name: "Beschaffungsart" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-LGPRO",  id: "M0:46:1:2B269:2::2:73", name: "Produktionslagerort" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-RGEKZ",  id: "M0:46:1:2B269:2::3:23", name: "Retrograde Entnahme" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2485/ctxtMARC-FHORI",  id: "M0:46:1:2B269:3::3:23", name: "Horizontschlüssel Pufferzeiten" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/ctxtMARC-SHFLG",  id: "M0:46:1:2B269:4::3:23", name: "Bedarfsvorlaufskennzeichen" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/txtMARC-SHZET",   id: "M0:46:1:2B269:4::3:73", name: "Bedarfsvorlaufzeit" }
      ],
      nextStep: 26
    },
    {
      step: 26,
      type: "tab-with-arrow",
      instruction: "Auf den Reiter <strong>'Erweiterte Planung'</strong> klicken",
      elementId: "M0:46:1::0:16-title",
      arrowId: "M0:46:1-next",
      arrowFirst: true,
      nextStep: 27
    },
    {
      step: 27,
      type: "fields",
      instruction: "Folgende Felder ausfüllen:",
      passClick: true,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/cmb/SAPAPO/MATPLSTA-SCOPE",           id: "M0:46:1:2B272:2::2:23", name: "Umfangsbeschränkung" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/ctxt/SAPAPO/MATPLSTA-SCOPEPRFLID",   id: "M0:46:1:2B272:2::2:72", name: "Umfangsprofil" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/chkMARC-PPSKZ",                       id: "M0:46:1:2B272:2::1:2",  name: "Erweiterte Planung (Checkbox)" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_RRP_TYPE",               id: "M0:46:1:2B272:3::4:24", name: "PP-Planungsverfahren" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_HEUR_ID",                id: "M0:46:1:2B272:3::1:63", name: "PPS-Heuristiken" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/ctxtMARC-SCM_STRA1",                  id: "M0:46:1:2B272:4::1:33", name: "Bedarfsstrategie" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/ctxtMARC_APS_EXT-SAFTYSTOCK_METHOD",  id: "M0:46:1:2B272:5::4:24", name: "Methode Sicherheitsbestand" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/chkMARC_APS_EXT-AUTO_DET_SFTYSTK_METH", id: "M0:46:1:2B272:5::4:38", name: "SicherBestMethoden-Ermittl. (Checkbox)" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLFGSCMPRD_DYN:2005/txtMARC-SCM_GRPRT",                   id: "M0:46:1:2B272:6::1:24", name: "Wareneingangs-Bearbeitungszeit" }
      ],
      nextStep: 28
    },
    {
      step: 28,
      type: "tab-with-arrow",
      instruction: "Auf den Reiter <strong>'Qualitätsmanagement'</strong> klicken",
      elementId: "M0:46:1::0:25-title",
      arrowId: "M0:46:1-next",
      nextStep: 32
    },
    {
      step: 32,
      type: "button",
      instruction: "Auf <strong>'Prüfeinstellung'</strong> klicken",
      elementId: "M0:46:1:2B281:2::4:67",
      sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/btnMARC_QMPD",
      offsetTop: 0, offsetLeft: 0,
      nextStep: 33
    },
    {
      step: 33,
      type: "button-dynamic",
      instruction: "Auf <strong>'Prüfarten'</strong> klicken",
      elementId: "M1:48::btn[5]",
      nextStep: 34,
      nextStepDelay: 2000
    },
    {
      step: 34,
      type: "mixed-fields",
      instruction: "Prüfart-Zeilen ausfüllen:<br><br>&bull; Zeile 1: <strong>03</strong><br>&bull; Zeile 2: <strong>04</strong><br>&bull; Zeile 3: <strong>10</strong>",
      primaryField: {
        search: "lsdata",
        lsdataKey: "M1:46:1::1:2_TALB",
        name: "Prüfart Zeile 1",
        color: "#ff00ff"
      },
      dynamicFields: [
        { lsdataKey: "M1:46:1::2:2_TALB", name: "Prüfart Zeile 2", color: "#ff00ff" },
        { lsdataKey: "M1:46:1::3:2_TALB", name: "Prüfart Zeile 3", color: "#ff00ff" }
      ],
      nextStep: 35
    },
    {
      step: 35,
      type: "button-dynamic",
      instruction: "Auf <strong>'Prüfen'</strong> klicken",
      elementId: "M1:48::btn[6]",
      nextStep: 36
    },
    {
      // Punkt 18: Accessibility – rot/grün Felder haben jetzt icons + dashed patterns
      step: 36,
      type: "fields",
      instruction: "Haken anpassen:<br><br><span style='color:#e74c3c'><strong>✕ Haken entfernen:</strong></span><br>&bull; Prüfen mit Plan<br>&bull; Autom. Vorgabezuordnung<br>&bull; Merkmale prüfen<br>&bull; Autom. Verwendungsentscheid<br><br><span style='color:#27ae60'><strong>✓ Haken setzen:</strong></span><br>&bull; Skips erlaubt<br>&bull; 100 % Prüfung<br>&bull; Serialnummer möglich",
      hideFieldList: true,
      passClick: true,
      fields: [
        { id: "M1:46:::13:1",  name: "✕ Prüfen mit Plan (entfernen)",      color: "#e74c3c", framePattern: "dashed", frameIcon: "✕" },
        { id: "M1:46:::17:1",  name: "✕ Merkmale prüfen (entfernen)",       color: "#e74c3c", framePattern: "dashed", frameIcon: "✕" },
        { id: "M1:46:::16:1",  name: "✕ Autom. Vorgabenzuord. (entfernen)", color: "#e74c3c", framePattern: "dashed", frameIcon: "✕" },
        { id: "M1:46:::17:25", name: "✕ Autom. VerwEntscheid (entfernen)",  color: "#e74c3c", framePattern: "dashed", frameIcon: "✕" },
        { id: "M1:46:::16:25", name: "✓ Skips erlaubt (setzen)",            color: "#27ae60", frameIcon: "✓" },
        { id: "M1:46:::11:25", name: "✓ 100%-Prüfung (setzen)",             color: "#27ae60", frameIcon: "✓" },
        { id: "M1:46:::10:52", name: "✓ Serialnummern mögl. (setzen)",      color: "#27ae60", frameIcon: "✓" }
      ],
      nextStep: 37
    },
    {
      step: 37,
      type: "button-dynamic",
      instruction: "Auf <strong>'Weiter'</strong> klicken um zurück zur Hauptseite zu gelangen",
      elementId: "M1:50::btn[0]",
      nextStep: 38
    },
    {
      step: 38,
      type: "tab",
      instruction: "Auf den Reiter <strong>'Buchhaltung 1'</strong> klicken",
      elementId: "M0:46:1::0:26-title",
      nextStep: 39
    },
    {
      step: 39,
      type: "fields",
      instruction: "Folgendes Feld ausfüllen:",
      passClick: true,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/ctxtCKMMAT_DISPLAY-VPRSV_1", id: "M0:46:1:2B282:2:1:1:2B256:1::9:19", name: "Preissteuerungskennzeichen" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/chkMBEW-HKMAT",                                                                                                                                                                        id: "M0:46:1:2B284:2::4:1",           name: "Herkunft Material (Checkbox)" }
      ],
      nextStep: null
    }
  ];
  
  // TOTAL_STEPS und STEP_MAP werden in content.js deklariert
  } // end __sapStepsLoaded guard
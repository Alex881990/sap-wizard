// ============================================================ (v5.0)
// SAP Wizard – sap-wizard-gp.js
// Geschäftspartner anlegen – Felder im Panel eingeben,
// Extension befüllt alle SAP-Tabs automatisch
// ============================================================

window.SAPGPWizard = (function () {
  if (window.__sapGPWizardLoaded) return window.SAPGPWizard || {};
  window.__sapGPWizardLoaded = true;

  var _panel    = null;
  var _gpType   = "lieferant";
  var _formData = {};
  var _gpBody = null; // äussere Referenz auf body-Element


  // ── CSS ────────────────────────────────────────────────────
  function _ensureStyles() {
    if (document.getElementById("sapGPWizardStyles")) return;
    var s = document.createElement("style");
    s.id = "sapGPWizardStyles";
    s.textContent = `
      #sapGPWizardPanel {
        position: fixed; top: 54px; left: 50%;
        transform: translateX(-50%);
        width: 780px; max-width: 96vw; max-height: 90vh;
        background: #0d1117; border: 1px solid #1e3a5f;
        border-radius: 14px; box-shadow: 0 12px 60px rgba(0,0,0,0.75);
        z-index: 2147483647; font-family: system-ui, sans-serif;
        font-size: 13px; color: #e0e0e0;
        display: flex; flex-direction: column; overflow: hidden;
      }
      #sapGPWizardPanel .gp-hdr {
        display: flex; align-items: center; gap: 10px; padding: 12px 16px;
        background: linear-gradient(135deg,#0f1b2d,#0d1117);
        border-bottom: 1px solid #1e3a5f; flex-shrink: 0; cursor: grab;
      }
      #sapGPWizardPanel .gp-title { font-size: 14px; font-weight: 700; color: #4fc3f7; flex: 1; }
      #sapGPWizardPanel .gp-close { background: none; border: none; color: #555; cursor: pointer; font-size: 18px; padding: 0; }
      #sapGPWizardPanel .gp-close:hover { color: #e0e0e0; }
      #sapGPWizardPanel .gp-type-bar {
        display: flex; padding: 10px 16px 0 16px; flex-shrink: 0;
      }
      #sapGPWizardPanel .gp-type-btn {
        flex: 1; padding: 8px 0; font-size: 12px; font-weight: 700;
        border: 1px solid #1e3a5f; cursor: pointer;
        background: none; color: #4b5563; transition: all 0.15s;
      }
      #sapGPWizardPanel .gp-type-btn:first-child { border-radius: 8px 0 0 8px; }
      #sapGPWizardPanel .gp-type-btn:last-child  { border-radius: 0 8px 8px 0; border-left: none; }
      #sapGPWizardPanel .gp-type-btn.active-lief { background: #0f3460; border-color: #4fc3f7; color: #4fc3f7; }
      #sapGPWizardPanel .gp-type-btn.active-kund { background: #1a0a3d; border-color: #a78bfa; color: #a78bfa; }
      #sapGPWizardPanel .gp-type-btn.active-beide { background: #0a2d1a; border-color: #4ade80; color: #4ade80; }
      #sapGPWizardPanel .gp-body {
        flex: 1; overflow-y: auto; padding: 14px 16px;
        scrollbar-width: thin; scrollbar-color: #1e3a5f transparent;
      }
      #sapGPWizardPanel .gp-section { margin-bottom: 20px; }
      #sapGPWizardPanel .gp-section-title {
        font-size: 10px; font-weight: 700; color: #374151;
        text-transform: uppercase; letter-spacing: 0.08em;
        padding-bottom: 8px; border-bottom: 1px solid #111827;
        margin-bottom: 10px; display: flex; align-items: center; gap: 6px;
      }
      #sapGPWizardPanel .gp-badge {
        font-size: 9px; padding: 1px 6px; border-radius: 99px;
        font-weight: 600; text-transform: none; letter-spacing: 0;
      }
      #sapGPWizardPanel .badge-allg { background: rgba(79,195,247,0.1); color: #4fc3f7; }
      #sapGPWizardPanel .badge-lief { background: rgba(74,222,128,0.1); color: #4ade80; }
      #sapGPWizardPanel .badge-kund { background: rgba(167,139,250,0.1); color: #a78bfa; }
      #sapGPWizardPanel .badge-fibu { background: rgba(251,191,36,0.1); color: #fbbf24; }
      #sapGPWizardPanel .gp-grid {
        display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px;
      }
      #sapGPWizardPanel .gp-grid-full { grid-column: 1 / -1; }
      #sapGPWizardPanel .gp-field { display: flex; flex-direction: column; gap: 3px; }
      #sapGPWizardPanel .gp-label {
        font-size: 10px; color: #6b7280; font-weight: 600;
        display: flex; align-items: center; gap: 4px;
      }
      #sapGPWizardPanel .gp-label .req { color: #f87171; }
      #sapGPWizardPanel .gp-label .hint { color: #374151; font-size: 9px; font-weight: 400; }
      #sapGPWizardPanel .gp-input {
        padding: 7px 10px; background: #050b12;
        border: 1px solid #1e3a5f; border-radius: 7px;
        color: #e0e0e0; font-size: 12px; outline: none;
        transition: border-color 0.15s; font-family: monospace;
        width: 100%; box-sizing: border-box;
      }
      #sapGPWizardPanel .gp-input:focus { border-color: #4fc3f7; }
      #sapGPWizardPanel .gp-input:disabled { opacity: 0.3; cursor: not-allowed; }
      #sapGPWizardPanel .gp-input.err { border-color: #f87171; }
      #sapGPWizardPanel .gp-input-wrap { position: relative; }
      #sapGPWizardPanel .gp-opt-btn {
        position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
        background: none; border: 1px solid #1e3a5f; border-radius: 4px;
        color: #4fc3f7; font-size: 10px; cursor: pointer; padding: 1px 5px;
        line-height: 1.4; z-index: 1;
      }
      #sapGPWizardPanel .gp-opt-btn:hover { background: #0f3460; }
      #sapGPWizardPanel .gp-opt-table {
        margin-top: 4px; border-radius: 6px; overflow: hidden;
        border: 1px solid #1e3a5f; display: none;
      }
      #sapGPWizardPanel .gp-opt-table.open { display: block; }
      #sapGPWizardPanel .gp-opt-table table { width: 100%; border-collapse: collapse; font-size: 11px; }
      #sapGPWizardPanel .gp-opt-table td { padding: 5px 8px; border-bottom: 1px solid #0d1f35; color: #c0c0c0; cursor: pointer; }
      #sapGPWizardPanel .gp-opt-table tr:last-child td { border-bottom: none; }
      #sapGPWizardPanel .gp-opt-table tr:hover td { background: #0f2a45; color: #4fc3f7; }
      #sapGPWizardPanel .gp-opt-table td:first-child { color: #4fc3f7; font-family: monospace; font-weight: 700; width: 80px; white-space: nowrap; }
      #sapGPWizardPanel .gp-footer {
        display: flex; gap: 8px; padding: 12px 16px;
        border-top: 1px solid #111827; flex-shrink: 0; background: #050b12;
      }
      #sapGPWizardPanel .gp-btn {
        flex: 1; padding: 10px 0; border-radius: 8px;
        font-size: 12px; font-weight: 700; cursor: pointer;
        border: 1px solid #1e3a5f; transition: all 0.2s;
      }
      #sapGPWizardPanel .gp-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      #sapGPWizardPanel .gp-btn-start { background: #0f3460; border-color: #4fc3f7; color: #4fc3f7; }
      #sapGPWizardPanel .gp-btn-start:hover:not(:disabled) { background: #1a4a80; }
      #sapGPWizardPanel .gp-btn-clear {
        flex: 0 0 auto; padding: 10px 16px;
        background: none; border-color: #374151; color: #4b5563; font-size: 11px;
      }
      #sapGPWizardPanel .gp-btn-clear:hover { color: #f87171; border-color: #f87171; }
      #sapGPWizardPanel .gp-status {
        font-size: 11px; color: #6b7280;
        padding: 6px 16px 0 16px; flex-shrink: 0; min-height: 20px;
      }
      #sapGPWizardPanel .gp-bar-wrap { height: 3px; background: #1e3a5f; border-radius: 2px; overflow: hidden; margin: 6px 16px 0 16px; }
      #sapGPWizardPanel .gp-bar { height: 100%; background: #4fc3f7; border-radius: 2px; transition: width 0.4s; width: 0%; }
      #sapGPWizardPanel .gp-apikey-bar { display: flex; gap: 6px; align-items: center; padding: 8px 16px; background: #050b12; border-bottom: 1px solid #111827; flex-shrink: 0; }
      #sapGPWizardPanel .gp-apikey-bar input { flex: 1; padding: 5px 8px; background: #0d1117; border: 1px solid #1e3a5f; border-radius: 5px; color: #e0e0e0; font-size: 11px; outline: none; font-family: monospace; }
      #sapGPWizardPanel .gp-apikey-bar input:focus { border-color: #4ade80; }
      #sapGPWizardPanel .gp-apikey-bar button { padding: 4px 10px; background: #0a1e1a; border: 1px solid #4ade80; border-radius: 5px; color: #4ade80; font-size: 11px; cursor: pointer; }
      #sapGPWizardPanel .gp-apikey-bar span { font-size: 10px; color: #4b5563; white-space: nowrap; }
    `;
    document.head.appendChild(s);
  }

  // ── Formular-Definition ────────────────────────────────────
  var _OPT = {
    rechtsform: [
      { code: "01", label: "Gesellschaft" },
      { code: "02", label: "AG – Aktiengesellschaft" },
      { code: "03", label: "KGaA – Kommanditges. auf Aktien" },
      { code: "04", label: "KGaA (Variante)" },
      { code: "05", label: "AG & KG" },
      { code: "06", label: "OHG – Offene Handelsgesellschaft" },
      { code: "07", label: "Privatunternehmen" },
      { code: "08", label: "GmbH – Ges. mit beschränkter Haftung" }
    ],
    transpzone: [
      { code: "TZ00000000", label: "Transitzeit 0 Tage" },
      { code: "TZ00000002", label: "Transitzeit 2 Tage" }
    ],
    zahlbed: [
      { code: "Z000", label: "Vorkasse" },
      { code: "Z001", label: "zahlbar per sofort" },
      { code: "Z010", label: "7 Tage netto" },
      { code: "Z011", label: "7 Tage 2% Skonto, 14 Tage netto" },
      { code: "Z013", label: "7T 3% / 15T 2% Skonto, 30T netto" },
      { code: "Z020", label: "8 Tage 2% Skonto, 30 Tage netto" },
      { code: "Z030", label: "10 Tage netto" },
      { code: "Z031", label: "10 Tage 2% Skonto, 45 Tage netto" },
      { code: "Z032", label: "10 Tage 2% Skonto, 60 Tage netto" },
      { code: "Z033", label: "10 Tage 3% Skonto, 30 Tage netto" },
      { code: "Z034", label: "10 Tage 2% Skonto, 30 Tage netto" },
      { code: "Z035", label: "10 Tage 3% Skonto, 60 Tage netto" },
      { code: "Z040", label: "14 Tage netto" }
    ],

    abstimkonto: [
      { code: "12110000", label: "Anzahlungen auf Umlaufvermögen" },
      { code: "12119000", label: "Anzahlungsanforderungen Kreditoren" },
      { code: "16010000", label: "Anzahlungen auf Sachanlagen" },
      { code: "21100000", label: "Kreditoren Inland" },
      { code: "21200000", label: "Kreditoren Ausland" }
    ],
    findispo: [
      { code: "A1", label: "K-Inlandszahlungen" },
      { code: "A2", label: "K-Auslandszahlungen" },
      { code: "E2", label: "Debitoren Inland" },
      { code: "E3", label: "Debitoren Ausland" }
    ],
    mahnverfahren: [
      { code: "0001", label: "Vierstufige Mahnung, 14-tägig" },
      { code: "0003", label: "Zahlungserinnerung 14-tägig" },
      { code: "0005", label: "Vierstufige Mahnung, 14-tägig, IS-RE" },
      { code: "1001", label: "Vierstufige Mahnung, 7-tägig" },
      { code: "1002", label: "Einstufige Mahnung, alle 30 Tage" },
      { code: "INST", label: "Mahnverfahren Ratendarlehen" },
      { code: "ZMD",  label: "ZMD" }
    ],
    steuertyp: [
      { code: "CH1", label: "Schweiz: MWST-Nummer" },
      { code: "DE0", label: "Deutschland: Umsatzsteuer-IdentNummer" },
      { code: "DE1", label: "Deutschland: Steuernummer" }
    ],
    sprache: [
      { code: "Deutsch",     label: "Deutsch" },
      { code: "Englisch",    label: "Englisch" },
      { code: "Französisch", label: "Französisch" }
    ],
    kdgrp: [
      { code: "Z1", label: "Mail AB-Auftraggeber" },
      { code: "Z2", label: "Mail AB-Ansprechp." },
      { code: "Z3", label: "Kein Druck/Versand" }
    ],
    kd_waers: [
      { code: "CHF", label: "Schweizer Franken" },
      { code: "EUR", label: "Euro" },
      { code: "GBP", label: "Britisches Pfund" },
      { code: "USD", label: "US-Dollar" }
    ],
    kd_abstimkonto: [
      { code: "12100000", label: "Debitoren Inland" },
      { code: "12120000", label: "Debitoren Ausland" },
      { code: "12402000", label: "Delkredere Ausland 10%" },
      { code: "21190000", label: "Vorauszahlungen" },
      { code: "21191000", label: "Anzahlungsanforderungen Debitoren" }
    ],
    vwerk: [
      { code: "1000", label: "Beispiel AG Werk A" },
      { code: "2220", label: "Siemens Schweiz AG" },
      { code: "2000", label: "Beispiel AG Werk B" }
    ],
    vsbed: [
      { code: "CC", label: "Konsi./Ret. Ausgang" },
      { code: "RE", label: "Retouren" },
      { code: "Z1", label: "Standard" },
      { code: "Z2", label: "Standard Spedition" },
      { code: "Z3", label: "Abholung" },
      { code: "Z4", label: "Kurier" },
      { code: "Z5", label: "Post" },
      { code: "Z6", label: "Seefracht" },
      { code: "Z7", label: "Luftfracht" },
      { code: "ZL", label: "Stand. Spedition LOB" }
    ]
  };

  var _SECTIONS_LIEFERANT = [
    {
      title: "Allgemeine Daten", badge: { cls: "badge-allg", label: "000000" },
      fields: [
        { key: "name1",        label: "Name 1",            req: true,  full: true,  ph: "Firmenname",      mapTo: "anschrift",      abap: "BUT000-NAME_ORG1" },
        { key: "suchbegriff",  label: "Suchbegriff 1",     req: false, full: false, ph: "FIRMENNAME",      mapTo: "anschrift",      abap: "BUS000FLDS-BU_SORT1_TXT" },
        { key: "suchbegriff2", label: "Suchbegriff 2",     req: false, full: false, ph: "FIRMENNAME2",     mapTo: "anschrift",      abap: "BUS000FLDS-BU_SORT2_TXT" },
        { key: "strasse",      label: "Straße",             req: false, full: false, ph: "Musterstrasse",   mapTo: "anschrift",      abap: "ADDR1_DATA-STREET" },
        { key: "hausnummer",   label: "Hausnummer",         req: false, full: false, ph: "1",               mapTo: "anschrift",      abap: "ADDR1_DATA-HOUSE_NUM1" },
        { key: "plz",          label: "Postleitzahl",       req: false, full: false, ph: "8000",            mapTo: "anschrift",      abap: "ADDR1_DATA-POST_CODE1" },
        { key: "ort",          label: "Ort",                req: false, full: false, ph: "Zürich",          mapTo: "anschrift",      abap: "ADDR1_DATA-CITY1" },
        { key: "land",         label: "Land",               req: true,  full: false, ph: "CH",              mapTo: "anschrift",      abap: "ADDR1_DATA-COUNTRY",     def: "CH" },
        { key: "sprache",      label: "Sprache",            req: false, full: false, ph: "Deutsch",         mapTo: "anschrift",      abap: "ADDR1_DATA-LANGU",        options: _OPT.sprache },
        { key: "telefon",      label: "Telefon",            req: false, full: false, ph: "0713932020", mapTo: "anschrift",     abap: "SZA1_D0100-TEL_NUMBER" },
        { key: "email",        label: "E-Mail",             req: true, full: true,  ph: "info@firma.ch",   mapTo: "anschrift",      abap: "SZA1_D0100-SMTP_ADDR" },
        { key: "transpzone",   label: "Transportzone",      req: false, full: false, ph: "TZ00000000",      mapTo: "anschrift",      abap: "ADDR1_DATA-TRANSPZONE",  def: "TZ00000000", options: _OPT.transpzone },
        { key: "rechtsform",   label: "Rechtsform",         req: false, full: false, ph: "07",              mapTo: "identifikation", abap: "BUT000-LEGAL_ENTY",      options: _OPT.rechtsform },
        { key: "steuertyp",    label: "Steuertyp",          req: false, full: false, ph: "CH1",             mapTo: "identifikation", abap: "DFKKBPTAXNUM-TAXTYPE",   options: _OPT.steuertyp },
        { key: "steuernummer", label: "Steuernummer",       req: false, full: true,  ph: "CHE123456789", mapTo: "identifikation", abap: "DFKKBPTAXNUM-TAXNUMXL" }
      ]
    },
    {
      title: "Lieferant – Einkauf", badge: { cls: "badge-lief", label: "FLVN01" },
      fields: [
        { key: "bestellwaehr", label: "Bestellwährung",   req: false, full: false, ph: "CHF",           mapTo: "liefEinkauf",    abap: "GS_LFM1-WAERS",  def: "CHF" },
        { key: "zahlbed_ek",   label: "Zahlungsbedingung",req: false, full: false, ph: "Z030",          mapTo: "liefEinkauf",    abap: "GS_LFM1-ZTERM",  options: _OPT.zahlbed },
        { key: "inco_vers",    label: "Incoterms-Version",req: false, full: false, ph: "2020",          mapTo: "liefEinkauf",    abap: "GS_LFM1-INCOV",  def: "2020" },
        { key: "incoterms",    label: "Incoterms",        req: false, full: false, ph: "DAP",           mapTo: "liefEinkauf",    abap: "GS_LFM1-INCO1" },
        { key: "inco_ort",     label: "Incoterms-Ort 1",  req: false, full: true,  ph: "Ort/Hafen",     mapTo: "liefEinkauf",    abap: "GS_LFM1-INCO2_L" }
      ]
    },
    {
      title: "Lieferant – Finanzbuchhaltung", badge: { cls: "badge-fibu", label: "FLVN00" },
      fields: [
        { key: "bukrs",        label: "Buchungskreis",    req: true,  full: false, ph: "1000",          mapTo: "liefBuchungskreis", abap: "BS001-BUKRS",   def: "1000", hint: "fix: 1000" },

        { key: "abstimkonto",  label: "Abstimkonto",      req: true,  full: false, ph: "21100000",      mapTo: "liefFinanzKonto",   abap: "GS_LFB1-AKONT", options: _OPT.abstimkonto },
        { key: "sortkey_fi",   label: "SortierSchlüssel", req: false, full: false, ph: "003",           mapTo: "liefFinanzKonto",   abap: "GS_LFB1-ZUAWA" },
        { key: "findispo",     label: "Finanzdispogruppe",req: true,  full: false, ph: "A1",            mapTo: "liefFinanzKonto",   abap: "GS_LFB1-FDGRV", options: _OPT.findispo },
        { key: "zahlbed_fi",   label: "Zahlungsbedingung",req: false, full: false, ph: "Z030",          mapTo: "liefFinanzZahlung", abap: "GS_LFB1-ZTERM", options: _OPT.zahlbed }
      ]
    }
  ];

  var _SECTIONS_KUNDE = [
    {
      title: "Allgemeine Daten", badge: { cls: "badge-allg", label: "000000" },
      fields: [
        { key: "name1",        label: "Name 1",            req: true,  full: true,  ph: "Firmenname",      mapTo: "anschrift",      abap: "BUT000-NAME_ORG1" },
        { key: "suchbegriff",  label: "Suchbegriff 1",     req: false, full: false, ph: "FIRMENNAME",      mapTo: "anschrift",      abap: "BUS000FLDS-BU_SORT1_TXT" },
        { key: "suchbegriff2", label: "Suchbegriff 2",     req: false, full: false, ph: "FIRMENNAME2",     mapTo: "anschrift",      abap: "BUS000FLDS-BU_SORT2_TXT" },
        { key: "strasse",      label: "Straße",             req: false, full: false, ph: "Musterstrasse",   mapTo: "anschrift",      abap: "ADDR1_DATA-STREET" },
        { key: "hausnummer",   label: "Hausnummer",         req: false, full: false, ph: "1",               mapTo: "anschrift",      abap: "ADDR1_DATA-HOUSE_NUM1" },
        { key: "plz",          label: "Postleitzahl",       req: false, full: false, ph: "8000",            mapTo: "anschrift",      abap: "ADDR1_DATA-POST_CODE1" },
        { key: "ort",          label: "Ort",                req: false, full: false, ph: "Zürich",          mapTo: "anschrift",      abap: "ADDR1_DATA-CITY1" },
        { key: "land",         label: "Land",               req: true,  full: false, ph: "CH",              mapTo: "anschrift",      abap: "ADDR1_DATA-COUNTRY",    def: "CH" },
        { key: "sprache",      label: "Sprache",            req: false, full: false, ph: "Deutsch",         mapTo: "anschrift",      abap: "ADDR1_DATA-LANGU",       options: _OPT.sprache },
        { key: "telefon",      label: "Telefon",            req: false, full: false, ph: "0713932020", mapTo: "anschrift",     abap: "SZA1_D0100-TEL_NUMBER" },
        { key: "email",        label: "E-Mail",             req: true, full: true,  ph: "info@firma.ch",   mapTo: "anschrift",      abap: "SZA1_D0100-SMTP_ADDR" },
        { key: "transpzone",   label: "Transportzone",      req: false, full: false, ph: "TZ00000000",      mapTo: "anschrift",      abap: "ADDR1_DATA-TRANSPZONE",  def: "TZ00000000", options: _OPT.transpzone },
        { key: "rechtsform",   label: "Rechtsform",         req: false, full: false, ph: "07",              mapTo: "identifikation", abap: "BUT000-LEGAL_ENTY",      options: _OPT.rechtsform },
        { key: "steuertyp",    label: "Steuertyp",          req: false, full: false, ph: "CH1",             mapTo: "identifikation", abap: "DFKKBPTAXNUM-TAXTYPE",   options: _OPT.steuertyp },
        { key: "steuernummer", label: "Steuernummer",       req: false, full: true,  ph: "CHE123456789", mapTo: "identifikation", abap: "DFKKBPTAXNUM-TAXNUMXL" }
      ]
    },
    {
      title: "Kunde – Vertrieb", badge: { cls: "badge-kund", label: "FLCU01" },
      fields: [
        { key: "kdgrp",        label: "Kundengruppe",       req: false, full: false, ph: "Z2",              mapTo: null, abap: "GS_KNVV-KDGRP",  options: _OPT.kdgrp },
        { key: "vkbur",        label: "Verkaufsbüro",       req: false, full: false, ph: "220",             mapTo: null, abap: "GS_KNVV-VKBUR",  def: "220", hint: "fix: 220" },
        { key: "kd_waers",     label: "Währung",            req: false, full: false, ph: "CHF",             mapTo: null, abap: "GS_KNVV-WAERS",  options: _OPT.kd_waers },
        { key: "zahlbed_kd",   label: "Zahlungsbedingung",  req: false, full: false, ph: "Z030",            mapTo: null, abap: "GS_KNVV-ZTERM",  options: _OPT.zahlbed },
        { key: "vwerk",        label: "Auslieferungswerk",  req: false, full: false, ph: "1000",            mapTo: null, abap: "GS_KNVV-VWERK",  options: _OPT.vwerk },
        { key: "vsbed",        label: "Versandbedingung",   req: false, full: false, ph: "Z1",              mapTo: null, abap: "GS_KNVV-VSBED",  options: _OPT.vsbed },
        { key: "inco_vers",    label: "Incoterms-Version",  req: false, full: false, ph: "2020",            mapTo: null, abap: "GS_KNVV-INCOV",  def: "2020", hint: "fix: 2020" },
        { key: "incoterms",    label: "Incoterms",          req: false, full: false, ph: "DAP",             mapTo: null, abap: "GS_KNVV-INCO1" },
        { key: "inco_ort",     label: "Incoterms-Ort",      req: false, full: true,  ph: "Ort/Hafen",       mapTo: null, abap: "GS_KNVV-INCO2_L" }
      ]
    },
    {
      title: "Kunde – Finanzbuchhaltung", badge: { cls: "badge-fibu", label: "FLCU00" },
      fields: [
        { key: "kd_abstimkonto",  label: "Abstimkonto",       req: false, full: false, ph: "12100000",  mapTo: null, abap: "GS_KNB1-AKONT",  options: _OPT.kd_abstimkonto },
        { key: "kd_sortkey",      label: "SortierSchlüssel",  req: false, full: false, ph: "003",       mapTo: null, abap: "GS_KNB1-ZUAWA" },
        { key: "kd_findispo",     label: "Finanzdispogruppe", req: true,  full: false, ph: "E2",        mapTo: null, abap: "GS_KNB1-FDGRV",  options: _OPT.findispo },
        { key: "kd_zahlbed_fi",   label: "Zahlungsbedingung", req: false, full: false, ph: "Z030",      mapTo: null, abap: "GS_KNB1-ZTERM",  options: _OPT.zahlbed }
      ]
    }
  ];

  // ── Panel öffnen ───────────────────────────────────────────
  // ── Formular rendern (Modulebene – inkl. Options-Dropdowns) ──
  function _buildFormInner() {
    if (!_gpBody) return;
    _gpBody.innerHTML = "";
    var sections = _gpType === "lieferant" ? _SECTIONS_LIEFERANT :
                   _gpType === "kunde"     ? _SECTIONS_KUNDE :
                   _SECTIONS_LIEFERANT.concat(_SECTIONS_KUNDE.slice(1));
    sections.forEach(function(sec) {
      var secEl = document.createElement("div");
      secEl.className = "gp-section";
      var titleEl = document.createElement("div");
      titleEl.className = "gp-section-title";
      titleEl.innerHTML = sec.title + " <span class='gp-badge " + sec.badge.cls + "'>" + sec.badge.label + "</span>";
      secEl.appendChild(titleEl);

      var grid = document.createElement("div");
      grid.className = "gp-grid";

      sec.fields.forEach(function(f) {
        var fieldEl = document.createElement("div");
        fieldEl.className = "gp-field" + (f.full ? " gp-grid-full" : "");

        var lbl = document.createElement("label");
        lbl.className = "gp-label";
        lbl.innerHTML = (f.req ? "<span class='req'>*</span> " : "") + f.label +
          (f.hint ? " <span class='hint'>[" + f.hint + "]</span>" : "") +
          (f.def && !f.hint ? " <span class='hint'>(Standard: " + f.def + ")</span>" : "");

        var inp = document.createElement("input");
        inp.type = "text";
        inp.className = "gp-input";
        inp.placeholder = f.def || f.ph || "";
        inp.disabled = !!f.disabled;
        inp.dataset.key = f.key;
        inp.spellcheck = false;
        if (_formData[f.key] !== undefined) inp.value = _formData[f.key];

        inp.addEventListener("input", function() {
          _formData[f.key] = inp.value;
          inp.classList.remove("err");

          // ── Buchungskreis → Finanzdispogruppe Regel ──────────
          // 2000: Finanzdispogruppe muss leer sein (wird gelöscht + gesperrt)
          // 1000: Finanzdispogruppe ist Pflicht (wird entsperrt)
          if (f.key === "bukrs") {
            var findispoInp = _gpBody ? _gpBody.querySelector("[data-key='findispo']") : null;
            if (findispoInp) {
              var bukrsVal = inp.value.trim();
              if (bukrsVal === "2000") {
                // Leeren, sperren, visuell kennzeichnen
                findispoInp.value = "";
                _formData["findispo"] = "";
                findispoInp.disabled = true;
                findispoInp.title = "Buchungskreis 2000: Finanzdispogruppe darf nicht ausgefüllt werden";
                findispoInp.style.opacity = "0.35";
                findispoInp.style.cursor = "not-allowed";
                // Label-Stern entfernen (kein Pflichtfeld mehr)
                var fdField = findispoInp.closest(".gp-field");
                var lbl = fdField ? fdField.querySelector(".req") : null;
                if (lbl) lbl.style.visibility = "hidden";
              } else {
                // Entsperren (1000 oder anderer Wert)
                findispoInp.disabled = false;
                findispoInp.title = "";
                findispoInp.style.opacity = "";
                findispoInp.style.cursor = "";
                var fdField2 = findispoInp.closest(".gp-field");
                var lbl2 = fdField2 ? fdField2.querySelector(".req") : null;
                if (lbl2) lbl2.style.visibility = "visible";
              }
            }
          }
          // ─────────────────────────────────────────────────────
        });

        if (f.options && f.options.length) {
          var wrap = document.createElement("div");
          wrap.className = "gp-input-wrap";
          inp.style.paddingRight = "32px";
          wrap.appendChild(inp);

          var optBtn = document.createElement("button");
          optBtn.className = "gp-opt-btn";
          optBtn.textContent = "?";
          optBtn.type = "button";
          wrap.appendChild(optBtn);

          var optTable = document.createElement("div");
          optTable.className = "gp-opt-table";
          var tbl = document.createElement("table");
          f.options.forEach(function(opt) {
            var tr = document.createElement("tr");
            tr.innerHTML = "<td>" + opt.code + "</td><td>" + opt.label + "</td>";
            tr.addEventListener("click", function() {
              inp.value = opt.code;
              _formData[f.key] = opt.code;
              inp.classList.remove("err");
              optTable.classList.remove("open");
            });
            tbl.appendChild(tr);
          });
          optTable.appendChild(tbl);
          wrap.appendChild(optTable);

          optBtn.addEventListener("click", function(e) {
            e.preventDefault();
            optTable.classList.toggle("open");
          });

          fieldEl.appendChild(lbl);
          fieldEl.appendChild(wrap);
        } else {
          fieldEl.appendChild(lbl);
          fieldEl.appendChild(inp);
        }
        grid.appendChild(fieldEl);
      });

      secEl.appendChild(grid);
      _gpBody.appendChild(secEl);
    });
  }

  function openPanel() {
    if (window.self !== window.top) return; // nur im Top-Frame
    _ensureStyles();
    if (_panel) { _panel.remove(); _panel = null; return; }

    _panel = document.createElement("div");
    _panel.id = "sapGPWizardPanel";

    var hdr = document.createElement("div");
    hdr.className = "gp-hdr";
    hdr.innerHTML = "<div class='gp-title'>🏢 Geschäftspartner anlegen</div>";
    var closeBtn = document.createElement("button");
    closeBtn.className = "gp-close"; closeBtn.textContent = "✕";
    closeBtn.onclick = function() { _panel.remove(); _panel = null; };
    hdr.appendChild(closeBtn);

    var typeBar = document.createElement("div");
    typeBar.className = "gp-type-bar";
    var btnLief = document.createElement("button");
    btnLief.className = "gp-type-btn" + (_gpType === "lieferant" ? " active-lief" : "");
    btnLief.textContent = "🏭 Lieferant";
    var btnKund = document.createElement("button");
    btnKund.className = "gp-type-btn" + (_gpType === "kunde" ? " active-kund" : "");
    btnKund.textContent = "🛒 Kunde";
    var btnBeide = document.createElement("button");
    btnBeide.className = "gp-type-btn" + (_gpType === "beide" ? " active-beide" : "");
    btnBeide.textContent = "🏢 Beide";
    typeBar.appendChild(btnLief); typeBar.appendChild(btnKund); typeBar.appendChild(btnBeide);

    var body = document.createElement("div");
    body.className = "gp-body";
    _gpBody = body; // äussere Referenz speichern

    // _buildFormInner ist auf Modulebene definiert und nutzt _gpBody

    btnLief.addEventListener("click", function() {
      _gpType = "lieferant";
      btnLief.className = "gp-type-btn active-lief";
      btnKund.className = "gp-type-btn";
      btnBeide.className = "gp-type-btn";
      _buildFormInner();
    });
    btnKund.addEventListener("click", function() {
      _gpType = "kunde";
      btnKund.className = "gp-type-btn active-kund";
      btnLief.className = "gp-type-btn";
      btnBeide.className = "gp-type-btn";
      _buildFormInner();
    });
    btnBeide.addEventListener("click", function() {
      _gpType = "beide";
      btnBeide.className = "gp-type-btn active-beide";
      btnLief.className = "gp-type-btn";
      btnKund.className = "gp-type-btn";
      _buildFormInner();
    });

    var status = document.createElement("div");
    status.className = "gp-status"; status.id = "sapGPStatus";
    status.textContent = "Felder ausfüllen → SAP befüllen";

    var barWrap = document.createElement("div"); barWrap.className = "gp-bar-wrap";
    var bar = document.createElement("div"); bar.className = "gp-bar"; bar.id = "sapGPBar";
    barWrap.appendChild(bar); barWrap.style.display = "none"; barWrap.id = "sapGPBarWrap";

    var footer = document.createElement("div");
    footer.className = "gp-footer";

    var startBtn = document.createElement("button");
    startBtn.className = "gp-btn gp-btn-start";
    startBtn.textContent = "▶ SAP befüllen";
    startBtn.onclick = function() { _startFill(); };

    var clearBtn = document.createElement("button");
    clearBtn.className = "gp-btn gp-btn-clear";
    clearBtn.textContent = "✕ Leeren";
    clearBtn.onclick = function() {
      _formData = {};
      _buildFormInner();
      document.getElementById("sapGPStatus").textContent = "Formular geleert.";
    };

    footer.appendChild(startBtn); footer.appendChild(clearBtn);

    _panel.appendChild(hdr);

    // ── API-Key Bar ─────────────────────────────────────────────
    var apiBar = document.createElement("div");
    apiBar.className = "gp-apikey-bar";
    apiBar.id = "sapGPApiKeyBar";
    var apiLabel = document.createElement("span"); apiLabel.textContent = "🔑 API-Key:";
    var apiInp = document.createElement("input"); apiInp.type = "password"; apiInp.placeholder = "sk-ant-..."; apiInp.id = "sapGPApiKeyInp";
    var apiSaveBtn = document.createElement("button"); apiSaveBtn.textContent = "Speichern";
    var apiStatus = document.createElement("span"); apiStatus.id = "sapGPApiKeyStatus";
    apiSaveBtn.onclick = function() {
      var key = apiInp.value.trim();
      if (!key) return;
      chrome.storage.local.set({ sapGPApiKey: key }, function() {
        apiStatus.textContent = "✓ gespeichert";
        apiStatus.style.color = "#4ade80";
        apiInp.value = "";
        setTimeout(function() { apiStatus.textContent = ""; }, 2000);
      });
    };
    chrome.storage.local.get("sapGPApiKey", function(d) {
      apiStatus.textContent = d.sapGPApiKey ? "✓ Key hinterlegt" : "Kein Key";
      apiStatus.style.color = d.sapGPApiKey ? "#4ade80" : "#6b7280";
    });
    apiBar.appendChild(apiLabel); apiBar.appendChild(apiInp);
    apiBar.appendChild(apiSaveBtn); apiBar.appendChild(apiStatus);
    _panel.appendChild(apiBar);

    _panel.appendChild(typeBar);
    _panel.appendChild(body);
    _panel.appendChild(status);
    _panel.appendChild(barWrap);
    _panel.appendChild(footer);

    document.body.appendChild(_panel);
    if (typeof makeDraggable === "function") makeDraggable(_panel, hdr);
    else if (window.makeDraggable) window.makeDraggable(_panel, hdr);

    _buildFormInner();
  }

  // Äussere _buildForm – delegiert an _buildFormInner (inkl. Dropdowns)
  function _buildForm() {
    if (typeof _buildFormInner === "function") _buildFormInner();
  }

  // ── SAP befüllen ───────────────────────────────────────────
  function _startFill() {
    var sections = _gpType === "lieferant" ? _SECTIONS_LIEFERANT : _SECTIONS_KUNDE;
    var missing = [];
    sections.forEach(function(sec) {
      sec.fields.forEach(function(f) {
        // Finanzdispogruppe ist bei Buchungskreis 2000 kein Pflichtfeld
        var isExempt = (f.key === "findispo" && (_formData["bukrs"] || "").trim() === "2000");
        if (f.req && !isExempt && !_formData[f.key] && !f.def) {
          missing.push(f.label);
          var inp = document.querySelector("[data-key='" + f.key + "']");
          if (inp) inp.classList.add("err");
        }
      });
    });
    if (missing.length) {
      _setStatus("⚠️ Pflichtfelder fehlen: " + missing.join(", "));
      return;
    }

    var fields = _buildFields(sections);
    if (!fields.length) {
      _setStatus("⚠️ Keine Felder zum Befüllen.");
      return;
    }

    _setStatus("⏳ SAP-Tab wird geöffnet…");
    _setProgress(10);

    // Neuen GP-Tab öffnen
    var sapBase = "https://sap.example.com";
    var gpPath  = "/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html?sap-client=100&sap-language=DE#BusinessPartner-maintain?sap-ui-tech-hint=GUI";
    window.open(sapBase + gpPath, "_blank");

    // Warten bis Tab geladen ist, dann Background-Message schicken
    _setStatus("⏳ Warte auf SAP-Tab…");
    setTimeout(function() {
      chrome.runtime.sendMessage({
        type:     "sapGPFill",
        gpType:   _gpType,
        formData: _formData  // komplettes Formular-Objekt direkt senden
      }, function(response) {
        if (response && response.ok) {
          _setStatus("✅ Fertig — bitte in SAP prüfen und speichern (Ctrl+S).");
          _setProgress(100);
        } else {
          _setStatus("⚠️ Fehler: " + JSON.stringify(response));
        }
      });
    }, 6000); // 6s warten bis SAP geladen
  }

  function _buildFields(sections) {
    var fields = [];
    sections.forEach(function(sec) {
      sec.fields.forEach(function(f) {
        if (f.disabled || !f.mapTo || !f.abap) return;
        // Finanzdispogruppe bei Buchungskreis 2000 nicht senden
        if (f.key === "findispo" && (_formData["bukrs"] || "").trim() === "2000") return;
        // inco_vers-Default (2020) nur setzen wenn incoterms ebenfalls ausgefüllt
        var effectiveDef = (f.key === "inco_vers" && !_formData["incoterms"]) ? "" : (f.def || "");
        var val = _formData[f.key] || effectiveDef;
        if (!val) return;
        var secDef = typeof GP_FIELDS !== "undefined" ? GP_FIELDS[f.mapTo] : null;
        if (!secDef) return;
        var fieldDef = secDef.fields.find(function(fd) { return fd.abap === f.abap; });
        if (!fieldDef) return;
        fields.push({
          id:      fieldDef.id,
          sapPath: fieldDef.sapPath,
          name:    fieldDef.name,
          value:   val,
          role:    secDef.role,
          tabId:   secDef.tabId,
          type:    fieldDef.type || "ctxt"
        });
      });
    });
    return fields;
  }

  // ── Felder in SAP eintippen (läuft im GP-Tab) ──────────────
  function runFill() {
    var raw = null;
    try { raw = localStorage.getItem("sapGPWizardData"); } catch(e) {}
    if (!raw) return;
    var payload;
    try { payload = JSON.parse(raw); } catch(e) { return; }
    if (!payload || !payload.fields || !payload.fields.length) return;

    // Felder nach Rolle gruppieren (Reihenfolge: 000000 → FLVN00-Header → FLVN01 → FLVN00)
    var ROLE_ORDER = ["000000", "FLVN00_HDR", "FLVN01", "FLVN00", "FLCU01", "FLCU00"];
    var byRole = {};
    payload.fields.forEach(function(f) {
      // Buchungskreis-Header bekommt eigene Gruppe
      var rKey = (f.role === "FLVN00" && f.tabId === null) ? "FLVN00_HDR" : f.role;
      if (!byRole[rKey]) byRole[rKey] = [];
      byRole[rKey].push(f);
    });

    var roles = ROLE_ORDER.filter(function(r) { return byRole[r]; });
    var roleIdx = 0;

    // Zuerst: Anlegen-Formular öffnen, dann Felder befüllen
    _clickAnlegen(payload.gpType, function() {
      fillNextRole();
    });

    function fillNextRole() {
      if (roleIdx >= roles.length) {
        try { localStorage.setItem("sapGPWizardDone", "1"); } catch(e) {}
        return;
      }
      var rKey  = roles[roleIdx++];
      var rReal = rKey === "FLVN00_HDR" ? "FLVN00" : rKey;
      var fields = byRole[rKey];

      _setRole(rReal, function() {
        // Buchungskreis-Header: kein Tab nötig
        if (rKey === "FLVN00_HDR") {
          var fi = 0;
          function fillHdr() {
            if (fi >= fields.length) { setTimeout(fillNextRole, 300); return; }
            _fillField(fields[fi++], function() { setTimeout(fillHdr, 200); });
          }
          fillHdr();
          return;
        }

        // Felder nach Tab gruppieren
        var byTab = {};
        fields.forEach(function(f) {
          var t = f.tabId || "_notab";
          if (!byTab[t]) byTab[t] = [];
          byTab[t].push(f);
        });
        var tabs = Object.keys(byTab);
        var tabIdx = 0;

        function fillNextTab() {
          if (tabIdx >= tabs.length) { fillNextRole(); return; }
          var tabId = tabs[tabIdx++];
          var tabFields = byTab[tabId];

          _clickTab(tabId, function() {
            var fi = 0;
            function fillNextField() {
              if (fi >= tabFields.length) { setTimeout(fillNextTab, 300); return; }
              _fillField(tabFields[fi++], function() { setTimeout(fillNextField, 200); });
            }
            fillNextField();
          });
        }
        fillNextTab();
      });
    }
    fillNextRole();
  }

  // ── Geschäftspartner anlegen via Tastenkürzel ──────────────
  // Organisation = Strg+F5, Person = F5
  // Event muss auf dem SAP-iframe-Dokument gefeuert werden
  function _clickAnlegen(gpType, cb) {
    var isOrg    = (gpType !== "person");
    var sapFrame = document.getElementById("application-BusinessPartner-maintain-iframe");
    if (!sapFrame || !sapFrame.contentDocument) { setTimeout(cb, 500); return; }

    sapFrame.contentDocument.dispatchEvent(new KeyboardEvent("keydown", {
      key:        "F5",
      code:       "F5",
      keyCode:    116,
      which:      116,
      ctrlKey:    isOrg,
      bubbles:    true,
      cancelable: true
    }));

    setTimeout(cb, 2500);
  }

  // ── Hilfsfunktion: SAP-DOM holen ───────────────────────────
  // Im iframe-Kontext = document, im Top-Frame = iframe suchen
  function _getSapDoc() {
    if (window.self !== window.top) return document;
    var sapFrame = document.getElementById("application-BusinessPartner-maintain-iframe");
    return sapFrame ? (sapFrame.contentDocument || sapFrame.contentWindow.document) : document;
  }

  function _setRole(roleKey, cb) {
    var sapDoc = _getSapDoc();
    var roleId = typeof GP_ROLE_FIELD !== "undefined" ? GP_ROLE_FIELD.id : "M0:46:1:1:2:1::0:21";
    var el = sapDoc.getElementById(roleId);
    if (!el) { setTimeout(cb, 800); return; }
    var nativeSet = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    if (nativeSet && nativeSet.set) nativeSet.set.call(el, roleKey);
    el.dispatchEvent(new Event("input",  { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    setTimeout(cb, 1000);
  }

  function _clickTab(tabId, cb) {
    if (!tabId || tabId === "_notab") { setTimeout(cb, 100); return; }
    var sapDoc = _getSapDoc();
    var found = null;

    // Exact ID match (neue Tab-IDs wie M0:46:1:1:2:2:1::0:0)
    found = sapDoc.getElementById(tabId);

    // Fallback: per lsdata
    if (!found) {
      sapDoc.querySelectorAll("[lsdata]").forEach(function(el) {
        if (!found && el.getAttribute("lsdata").indexOf(tabId) !== -1) found = el;
      });
    }

    if (found) { found.click(); setTimeout(cb, 1000); }
    else { console.warn("SAPGPWizard: Tab nicht gefunden:", tabId); setTimeout(cb, 200); }
  }

  // ── ACHTUNG: Parallele _fillField-Implementierung ─────────
  // background.js hat eine eigenständige _fillField(tabId, frameId, fieldId, sapPath, value, cb)
  // die über executeScript aus dem Service Worker heraus arbeitet.
  // Diese hier (_fillField(f, cb)) läuft direkt im Content-Script-Kontext (SAP-Tab).
  // Beide tun dasselbe, können aber unabhängig voneinander divergieren.
  // Änderungen an der Fill-Logik (nativeSetter, Events, Fallback-Suche) MÜSSEN
  // in BEIDEN Implementierungen synchron gehalten werden.
  // TODO: Langfristig eine gemeinsame Quelle schaffen (z.B. shared fill-utils.js).
  function _fillField(f, cb) {
    function _allDocs() {
      var docs = [document];
      document.querySelectorAll("iframe").forEach(function(fr) {
        try {
          docs.push(fr.contentDocument);
          fr.contentDocument.querySelectorAll("iframe").forEach(function(fr2) {
            try { docs.push(fr2.contentDocument); } catch(e) {}
          });
        } catch(e) {}
      });
      return docs;
    }

    // Suche per ID (normale Felder)
    function _findById(id) {
      var found = null, foundDoc = null;
      _allDocs().forEach(function(doc) {
        if (found) return;
        var el = doc.getElementById(id);
        if (el) { found = el; foundDoc = doc; }
      });
      return found ? { el: found, doc: foundDoc } : null;
    }

    // Suche per sapPath-Suffix via data-hint (Tabellenfelder - ID ist session-abhängig)
    function _findBySapPath(sapPath) {
      var found = null, foundDoc = null;
      _allDocs().forEach(function(doc) {
        if (found) return;
        try {
          doc.querySelectorAll("[data-hint]").forEach(function(el) {
            if (found) return;
            try {
              var hint = JSON.parse(el.getAttribute("data-hint"));
              var sp = hint && hint.WebAssistant && hint.WebAssistant.id && hint.WebAssistant.id.id;
              if (sp && sp === sapPath) { found = el; foundDoc = doc; }
            } catch(e) {}
          });
        } catch(e) {}
      });
      return found ? { el: found, doc: foundDoc } : null;
    }

    // Tabellenfelder (type: "span") -> per sapPath suchen
    if (f.type === "span") {
      var r = _findBySapPath(f.sapPath);
      if (!r) {
        console.warn("SAPGPWizard: Tabellenfeld nicht gefunden:", f.sapPath);
        cb(); return;
      }
      r.el.click();
      setTimeout(function() {
        var inp = r.doc.activeElement;
        if (!inp || inp.tagName !== "INPUT") {
          console.warn("SAPGPWizard: Kein Input nach Klick:", f.sapPath);
          cb(); return;
        }
        inp.value = f.value;
        inp.dispatchEvent(new Event("input",  { bubbles: true }));
        inp.dispatchEvent(new Event("change", { bubbles: true }));
        inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
        inp.dispatchEvent(new KeyboardEvent("keyup",   { key: "Enter", keyCode: 13, bubbles: true }));
        setTimeout(cb, 400);
      }, 500);
      return;
    }

    // Normale Felder -> per ID suchen
    var r2 = _findById(f.id);
    if (!r2) {
      console.warn("SAPGPWizard: Element nicht gefunden:", f.id);
      cb(); return;
    }
    r2.el.value = f.value;
    r2.el.dispatchEvent(new Event("input",  { bubbles: true }));
    r2.el.dispatchEvent(new Event("change", { bubbles: true }));
    setTimeout(cb, 200);
  }

  function _setStatus(msg) {
    var el = document.getElementById("sapGPStatus");
    if (el) el.textContent = msg;
  }
  function _setProgress(pct) {
    var b = document.getElementById("sapGPBar");
    var w = document.getElementById("sapGPBarWrap");
    if (b) b.style.width = pct + "%";
    if (w) w.style.display = "block";
  }

  // Ctrl+Shift+G – nur im Top-Frame
  if (window.self === window.top) {
    document.addEventListener("keydown", function(e) {
      if (e.ctrlKey && e.shiftKey && e.key === "G") { e.preventDefault(); openPanel(); }
    }, true);
  }

  return { openPanel: openPanel, runFill: runFill };

})();
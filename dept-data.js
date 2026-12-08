// ============================================================
// SAP Wizard - dept-data.js (v5.0)
// 66 doppelte sapPath-Einträge entfernt
// Abteilungsdefinitionen & Feldverantwortung
// ============================================================

if (window.__sapDeptDataLoaded) { /* already loaded */ } else {
  window.__sapDeptDataLoaded = true;
  
  var DEPT_COLORS = {
    MDM:  { label: "MDM",       color: "#4fc3f7" },
    QS:   { label: "QS",        color: "#69f0ae" },
    AVOR: { label: "AVOR",      color: "#ce93d8" },
    VERT: { label: "Vertrieb",  color: "#ffb74d" },
    FI:   { label: "Finanzen",  color: "#ab47bc" },
    BUPA: { label: "Einkauf",   color: "#66bb6a" },
    NA:   { label: "Nicht zugewiesen", color: "#9e9e9e" }
  };
  
  var DEPT_FIELDS = {
  
    grunddaten1: {
      tabLabel: "Grunddaten 1",
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1002/txtMAKT-MAKTX", id: "M0:46:1:2B256:1::1:11", name: "Materialkurztext", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MEINS", id: "M0:46:1:2B256:2::1:22", name: "Basismengeneinheit", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MATKL", id: "M0:46:1:2B256:2::1:57", name: "Warengruppe", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/txtMARA-BISMT", id: "M0:46:1:2B256:2::2:22", name: "Alte Materialnummer", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-SPART", id: "M0:46:1:2B256:2::3:22", name: "Sparte", dept: "QS" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-LABOR", id: "M0:46:1:2B256:2::3:57", name: "Labor/Konstruktionsbuero", dept: "QS" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MSTAE", id: "M0:46:1:2B256:2::5:22", name: "Werksuebergreifender Materialstatus", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MSTDE", id: "M0:46:1:2B256:2::5:57", name: "Datum MatStatus gueltig ab", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MTPOS_MARA", id: "M0:46:1:2B256:2::6:57", name: "Allgemeine Positionstypengruppe", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-EXTWG", id: "M0:46:1:2B256:2::2:57", name: "Externe Warengruppe", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-PRDHA", id: "M0:46:1:2B256:2::4:57", name: "Produkthierarchie", dept: "QS" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/txtMARA-BRGEW", id: "M0:46:1:2B256:4::1:22", name: "Bruttogewicht", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/ctxtMARA-GEWEI", id: "M0:46:1:2B256:4::1:61", name: "Gewichtseinheit", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/txtMARA-NTGEW", id: "M0:46:1:2B256:4::2:22", name: "Nettogewicht", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/txtMARA-VOLUM", id: "M0:46:1:2B256:4::3:22", name: "Volumen", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/ctxtMARA-VOLEH", id: "M0:46:1:2B256:4::3:61", name: "Volumeneinheit", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/txtMARA-GROES", id: "M0:46:1:2B256:4::4:22", name: "Groesse/Abmessung", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/txtMARA-EAN11", id: "M0:46:1:2B256:4::5:22", name: "EAN/UPC-Code", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2007/ctxtMARA-NUMTP", id: "M0:46:1:2B256:4::5:61", name: "EAN-Typ", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2011/ctxtMARA-MAGRV", id: "M0:46:1:2B256:6::1:22", name: "Materialgruppe Packmittel", dept: "QS" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2011/ctxtMARA-RMATP", id: "M0:46:1:2B256:6::2:22", name: "Referenzmaterial Packvorschrift", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-KOSCH", id: "M0:46:1:2B256:2::4:22", name: "Kontingentierungsschema", dept: "QS" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLMGD1:2561/txtMARA-BEGRU", id: "M0:46:1:2B256:3::1:22", name: "Berechtigungsgruppe", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLMGD1:2033/cmbDESC_LANGU_GDTXT", id: "M0:46:1:2B256:7::1:65", name: "Sprache", dept: "QS" }
      ]
    },
  
    grunddaten2: {
      tabLabel: "Grunddaten 2",
      dynamicPattern: "SAPAPO/MATGROUP",
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2002/txtMARA-FERTH", id: "M0:46:1:2B257:2::1:22", name: "Fertigungs-/Pruefhinweis", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2002/txtMARA-NORMT", id: "M0:46:1:2B257:2::1:58", name: "Normbezeichnung (z.B. DIN)", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2002/txtMARA-FORMT", id: "M0:46:1:2B257:2::2:22", name: "DIN-Format des Fertigungshinweises", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2002/chkMARA-CADKZ", id: "M0:46:1:2B257:2::2:42", name: "CAD-Kz.", dept: "QS" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2002/ctxtMARA-WRKST", id: "M0:46:1:2B257:2::3:22", name: "Werkstoff", dept: "QS" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2002/ctxtMARA-MSBOOKPARTNO", id: "M0:46:1:2B257:2::4:22", name: "Variantensammelnummer des Herstellers", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2002/ctxtMARA-MEDIUM", id: "M0:46:1:2B257:2::5:22", name: "Medium", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLMGD1:2010/ctxtMARA-PROFL", id: "M0:46:1:2B257:3::1:22", name: "Profil fuer Gefahrgutkennzeichen", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLMGD1:2010/chkMARA-KZUMW", id: "M0:46:1:2B257:3::1:42", name: "Umweltrelevanz", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLMGD1:2010/chkMARA-ILOOS", id: "M0:46:1:2B257:3::2:42", name: "Lose Schuett./Flss.", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLMGD1:2010/chkMARA-IHIVI", id: "M0:46:1:2B257:3::3:42", name: "Hochviskos", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLLO_SGT_MM:2016/ctxtMARA-SGT_CSGR", id: "M0:46:1:2B257:4::1:27", name: "Segmentierungsstruktur", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLLO_SGT_MM:2016/ctxtMARA-SGT_COVSA", id: "M0:46:1:2B257:4::2:27", name: "Segmentierungsstrategie", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2004/txtMARA-ZEINR", id: "M0:46:1:2B257:6::1:17", name: "Dokumentnummer", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2004/txtMARA-ZEIAR", id: "M0:46:1:2B257:6::1:58", name: "Dokumentart", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2004/txtMARA-ZEIVR", id: "M0:46:1:2B257:6::1:77", name: "Dokumentversion", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLMGD1:2499/ctxtMARA-SATNR", id: "M0:46:1:2B257:7::1:22", name: "Werksuebergr. konfigurierbares Material", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLMGD1:2499/chkMARA-KZKFG", id: "M0:46:1:2B257:7::1:49", name: "Material ist konfigurierbar", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2004/txtMARA-BLATT", id: "M0:46:1:2B257:6::2:17", name: "Blattnummer des Dokuments", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2004/txtMARA-AESZN", id: "M0:46:1:2B257:6::2:33", name: "Aenderungsnummer des Dokuments", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2004/txtMARA-ZEIFO", id: "M0:46:1:2B257:6::2:58", name: "DIN-Format des Dokuments", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:2004/txtMARA-BLANZ", id: "M0:46:1:2B257:6::2:77", name: "Blattanzahl", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP02/ssubTABFRA1:SAPLMGMM:2004/subSUB8:SAPLJ_1BFG_BRAZILTAX_MATERIAL:2002/ctxtMARA-ANP", id: "M0:46:1:2B257:8::1:22", name: "ANP Code", dept: "NA" }
      ]
    },
  
    klassifizierung: {
      tabLabel: "Klassifizierung",
      tabPathSignature: "wnd[0]/usr/subSUBSCR_ZUORD:SAPLCLFM",
      dynamicPattern: "MWERT",
      fields: [
        { sapPath: "wnd[0]/usr/subSUBSCR_ZUORD:SAPLCLFM:1600/tblSAPLCLFMTC_OBJ_CLASS/ctxtRMCLF-CLASS[0,0]", id: "tbl9[1,1]_c", name: "Klassen-Zuordnung", dept: "MDM" }
      ]
    },
  
    vertriebVerkOrg: {
      tabLabel: "Vertrieb: VerkOrg",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/ctxtRMMG1-MATNR",   id: "M0:46:1:2B259:1::0:11",  name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/txtMAKT-MAKTX",     id: "M0:46:1:2B259:1::1:11",  name: "Bezeichnung",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/ctxtRMMG1-VKORG",   id: "M0:46:1:2B259:1::2:11",  name: "Verkaufsorganisation",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/ctxtRMMG1-VTWEG",   id: "M0:46:1:2B259:1::3:11",  name: "Vertriebsweg",            dept: "NA" },
        // Allgemeine Daten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-MEINS",    id: "M0:46:1:2B259:2::1:22",  name: "Basismengeneinheit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-SPART",    id: "M0:46:1:2B259:2::1:66",  name: "Sparte",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMVKE-VRKME",   id: "M0:46:1:2B259:2::2:22",  name: "Verkaufsmengeneinheit",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/chkMVKE-VAVME",    id: "M0:46:1:2B259:2::2:45",  name: "Variable Verkaufsmenge",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMVKE-MEGRU",   id: "M0:46:1:2B259:2::3:22",  name: "Mengeneinheitengruppe",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-MSTAV",   id: "M0:46:1:2B259:2::4:22",  name: "VTL-überg. Status",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-MSTDV",   id: "M0:46:1:2B259:2::4:66",  name: "Gültig ab (überg.)",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMVKE-VMSTA",   id: "M0:46:1:2B259:2::5:22",  name: "VTL-spez. Status",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMVKE-VMSTD",   id: "M0:46:1:2B259:2::5:66",  name: "Gültig ab (spez.)",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMVKE-DWERK",   id: "M0:46:1:2B259:2::6:22",  name: "Auslieferungswerk",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-MATKL",   id: "M0:46:1:2B259:2::7:22",  name: "Warengruppe",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/chkMVKE-SKTOF",    id: "M0:46:1:2B259:2::8:1",   name: "Skontofähig",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/btnMVKE_KOND",     id: "M0:46:1:2B259:2::8:62",  name: "Konditionen",             dept: "NA" },
        // Steuern
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/ctxtMG03STEUER-ALAND[0,0]", id: "tbl17[1,1]_c", name: "Abgangsland Zeile 1",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/txtMG03STEUER-TATYP[2,0]",  id: "tbl17[1,3]_c", name: "Steuerart Zeile 1",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/ctxtMG03STEUER-TAXKM[4,0]", id: "tbl17[1,5]_c", name: "Steuerklassifikation Z.1", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/ctxtMG03STEUER-ALAND[0,1]", id: "tbl17[2,1]_c", name: "Abgangsland Zeile 2",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/txtMG03STEUER-TATYP[2,1]",  id: "tbl17[2,3]_c", name: "Steuerart Zeile 2",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2184/tblSAPLMGD1TC_STEUERN/ctxtMG03STEUER-TAXKM[4,1]", id: "tbl17[2,5]_c", name: "Steuerklassifikation Z.2", dept: "NA" },
        // Mengenvereinbarungen
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2159/txtMVKE-AUMNG",    id: "M0:46:1:2B259:4::1:17",  name: "Mindestauftragsmenge",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2159/txtMVKE-LFMNG",    id: "M0:46:1:2B259:4::1:57",  name: "Mindestliefermenge",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2159/txtMVKE-SCMNG",    id: "M0:46:1:2B259:4::2:57",  name: "Liefereinheit",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2159/ctxtMVKE-SCHME",   id: "M0:46:1:2B259:4::2:75",  name: "Liefereinheit ME",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2159/ctxtMVKE-RDPRF",   id: "M0:46:1:2B259:4::3:17",  name: "Rundungsprofil",          dept: "NA" }
      ]
    },
  
    vertriebVerkOrg2: {
      tabLabel: "Vertrieb: VerkOrg 2",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/ctxtRMMG1-MATNR",  id: "M0:46:1:2B260:1::0:11", name: "Materialnummer",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/txtMAKT-MAKTX",    id: "M0:46:1:2B260:1::1:11", name: "Bezeichnung",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/ctxtRMMG1-VKORG",  id: "M0:46:1:2B260:1::2:11", name: "Verkaufsorganisation",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1004/ctxtRMMG1-VTWEG",  id: "M0:46:1:2B260:1::3:11", name: "Vertriebsweg",             dept: "NA" },
        // Gruppenfelder
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-VERSG",   id: "M0:46:1:2B260:2::1:22", name: "Statistikgruppe Material", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-KONDM",   id: "M0:46:1:2B260:2::1:64", name: "Materialpreisgruppe",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-BONUS",   id: "M0:46:1:2B260:2::2:22", name: "Bonusgruppe",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-KTGRM",   id: "M0:46:1:2B260:2::2:64", name: "Kontierungsgruppe Mat.",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMARA-MTPOS_MARA", id: "M0:46:1:2B260:2::3:22", name: "Allg. Positionstypengruppe", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-MTPOS",   id: "M0:46:1:2B260:2::3:64", name: "Positionstypengruppe",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-PMATN",   id: "M0:46:1:2B260:2::4:22", name: "Preismaterial",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-PRODH",   id: "M0:46:1:2B260:2::5:22", name: "Produkthierarchie",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2157/ctxtMVKE-PROVG",   id: "M0:46:1:2B260:2::6:22", name: "Provisionsgruppe",         dept: "NA" },
        // Warengruppen
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2156/ctxtMVKE-MVGR1",   id: "M0:46:1:2B260:3::1:22", name: "Ursprungstext",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2156/ctxtMVKE-MVGR2",   id: "M0:46:1:2B260:3::1:50", name: "Warengruppe 2",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2156/ctxtMVKE-MVGR3",   id: "M0:46:1:2B260:3::1:77", name: "Warengruppe 3",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2156/ctxtMVKE-MVGR4",   id: "M0:46:1:2B260:3::2:22", name: "Warengruppe 4",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2156/ctxtMVKE-MVGR5",   id: "M0:46:1:2B260:3::2:50", name: "Warengruppe 5",            dept: "NA" },
        // Preisreferenzen (PRAT1–PRATA Checkboxen)
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT1",    id: "M0:46:1:2B260:4::1:1",  name: "Preisreferenz 1",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT2",    id: "M0:46:1:2B260:4::1:29", name: "Preisreferenz 2",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT3",    id: "M0:46:1:2B260:4::1:56", name: "Preisreferenz 3",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT4",    id: "M0:46:1:2B260:4::2:1",  name: "Preisreferenz 4",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT5",    id: "M0:46:1:2B260:4::2:29", name: "Preisreferenz 5",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT6",    id: "M0:46:1:2B260:4::2:56", name: "Preisreferenz 6",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT7",    id: "M0:46:1:2B260:4::3:1",  name: "Preisreferenz 7",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT8",    id: "M0:46:1:2B260:4::3:29", name: "Preisreferenz 8",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRAT9",    id: "M0:46:1:2B260:4::3:56", name: "Preisreferenz 9",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP05/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2155/chkMVKE-PRATA",    id: "M0:46:1:2B260:4::4:1",  name: "Preisreferenz A",          dept: "NA" }
      ]
    },
  
    vertriebAllgemeineWerk: {
      tabLabel: "Vertrieb: allg./Werk",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR",  id: "M0:46:1:2B261:1::0:11", name: "Materialnummer",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",    id: "M0:46:1:2B261:1::1:11", name: "Bezeichnung",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS",  id: "M0:46:1:2B261:1::2:11", name: "Werk",                  dept: "NA" },
        // Allgemeine Daten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/ctxtMARA-MEINS",   id: "M0:46:1:2B261:2::1:22", name: "Basismengeneinheit",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/ctxtMARC-ATPKZ",   id: "M0:46:1:2B261:2::1:73", name: "Austauschteil",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/txtMARA-BRGEW",    id: "M0:46:1:2B261:2::2:22", name: "Bruttogewicht",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/ctxtMARA-GEWEI",   id: "M0:46:1:2B261:2::2:40", name: "Gewichtseinheit",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/ctxtMARA-NRFHG",   id: "M0:46:1:2B261:2::2:73", name: "Naturalrabattfähig",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/txtMARA-NTGEW",    id: "M0:46:1:2B261:2::3:22", name: "Nettogewicht",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/ctxtMARC-MFRGR",   id: "M0:46:1:2B261:2::3:73", name: "Materialfrachtgruppe",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/ctxtMARC-MTVFP",   id: "M0:46:1:2B261:2::4:22", name: "Verfügbarkeitsprüfung", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/chkMARA-XGCHP",    id: "M0:46:1:2B261:2::5:1",  name: "Chargenklassifizierung",dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/chkMARA-XCHPF",    id: "M0:46:1:2B261:2::6:1",  name: "Chargenpflicht (Mat.)", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2161/chkMARC-XCHPF",    id: "M0:46:1:2B261:2::7:1",  name: "Chargenpflicht (Werk)", dept: "NA" },
        // Transport
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2162/ctxtMARA-TRAGR",   id: "M0:46:1:2B261:4::1:12", name: "Transportgruppe",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2162/ctxtMARC-LADGR",   id: "M0:46:1:2B261:4::1:52", name: "Ladegruppe",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2162/txtMARC-VRVEZ",    id: "M0:46:1:2B261:4::2:12", name: "Rüstzeit",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2162/txtMARC-VBEAZ",    id: "M0:46:1:2B261:4::2:33", name: "Bearbeitungszeit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLMGD1:2162/txtMARC-VBAMG",    id: "M0:46:1:2B261:4::2:52", name: "Basismenge",            dept: "NA" },
        // Packmittel
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLMGD1:2164/ctxtMARA-MAGRV",   id: "M0:46:1:2B261:5::1:22", name: "Materialgruppe PM",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLMGD1:2164/ctxtMARA-RMATP",   id: "M0:46:1:2B261:5::2:22", name: "RefMat Packvorschrift", dept: "NA" },
        // Profit Center / Serialisierung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/ctxtMARC-PRCTR",   id: "M0:46:1:2B261:6::1:29", name: "Profit Center",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/ctxtMARC-SERNP",   id: "M0:46:1:2B261:6::1:61", name: "Seriennummernprofil",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/ctxtMARC-FPRFM",   id: "M0:46:1:2B261:6::1:77", name: "Verteilungsprofil",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/chkMARC-XMCNG",    id: "M0:46:1:2B261:6::2:2",  name: "Neg. Bestände erlaubt", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/ctxtMARA-SERLV",   id: "M0:46:1:2B261:6::2:61", name: "Serialisierungsebene",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/chkMARC-IUID_RELEVANT", id: "M0:46:1:2B261:6::3:2", name: "IUID relevant",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/chkMARC-UID_IEA",  id: "M0:46:1:2B261:6::4:2",  name: "UID IEA",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP06/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLMGD1:5802/ctxtMARC-IUID_TYPE", id: "M0:46:1:2B261:6::5:29", name: "IUID-Typ",             dept: "NA" }
      ]
    },
  
    erwSppGrunddaten: {
      tabLabel: "Erw.SPP: Grunddaten",
      fields: [
        // Kopfbereich
        // Allgemeine Daten
        // Transport
        // Packmittel
        // Profit Center / Serialisierung
      ]
    },
  
    erwSppPrognose: {
      tabLabel: "Erw.SPP: Prognose",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1002/ctxtRMMG1-MATNR",             id: "M0:46:1:2B262:1::0:11",  name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1002/txtMAKT-MAKTX",               id: "M0:46:1:2B262:1::1:11",  name: "Bezeichnung",             dept: "NA" },
        // Planungsoptionen
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/chkMARA-SCM_KITCOMP",        id: "M0:46:1:2B262:2::1:1",   name: "Kit-Komponente",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/chkMARA-SCM_PROD_PAOOPT",    id: "M0:46:1:2B262:2::2:1",   name: "PAO-Option",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/chkMARA-SCM_BOD_DEPLVL",     id: "M0:46:1:2B262:2::3:1",   name: "BOD Deployment Level",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/chkMARA-SCM_RESTRICT_INVBAL",id: "M0:46:1:2B262:2::4:1",   name: "Lagerbestand einschr.",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/chkMARA-SCM_DRP_GL_STOCK",   id: "M0:46:1:2B262:2::5:1",   name: "DRP Global Stock",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/chkMARA-SCM_EXCL_EXPEDITE",  id: "M0:46:1:2B262:2::6:1",   name: "Expedite ausschließen",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/chkMARA-NEWPROD_INDI",       id: "M0:46:1:2B262:2::7:1",   name: "Neues Produkt",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/cmbMARA-INV_PLN_MODE",       id: "M0:46:1:2B262:2::8:23",  name: "Bestandsplanungsmodus",   dept: "NA" },
        // Produktionsdaten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/ctxtMARA-PRD_STARTDT",       id: "M0:46:1:2B262:2::11:23", name: "Produktionsstartdatum",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3001/ctxtMARA-PRD_ENDDT",         id: "M0:46:1:2B262:2::11:60", name: "Produktionsenddatum",     dept: "NA" }
      ]
    },
  
    intlTradeExport: {
      tabLabel: "Intl. Handel: Export",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR", id: "M0:46:1:2B263:1::0:11", name: "Materialnummer",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",   id: "M0:46:1:2B263:1::1:11", name: "Bezeichnung",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS", id: "M0:46:1:2B263:1::2:11", name: "Werk",                dept: "NA" },
        // Intrastat / Klassifizierung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2205/ctxtMARC-MTVER",  id: "M0:46:1:2B263:2::1:22", name: "Intrastat-Gruppe",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2205/ctxtMARC-CASNR",  id: "M0:46:1:2B263:2::2:22", name: "CAS-RN (Pharmazie)",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2205/ctxtMARC-GPNUM",  id: "M0:46:1:2B263:2::3:22", name: "PRODCOM/GP-Nummer",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2205/ctxtMARC-STEUC",  id: "M0:46:1:2B263:2::4:22", name: "Steuerungscode",      dept: "NA" },
        // Ursprung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLMGD1:2207/ctxtMARC-HERKL",  id: "M0:46:1:2B263:3::1:22", name: "Ursprungsland/Region",dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLMGD1:2207/ctxtMARC-HERKR",  id: "M0:46:1:2B263:3::1:66", name: "Ursprungsregion",     dept: "NA" }
      ]
    },
  
    disposition1: {
      tabLabel: "Disposition 1",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR", id: "M0:46:1:2B268:1::0:11", name: "Materialnummer",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",   id: "M0:46:1:2B268:1::1:11", name: "Bezeichnung",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS", id: "M0:46:1:2B268:1::2:11", name: "Werk",                   dept: "NA" },
        // Allgemein
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2481/ctxtMARA-MEINS",  id: "M0:46:1:2B268:2::1:22", name: "Basismengeneinheit",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2481/ctxtMARC-DISGR",  id: "M0:46:1:2B268:2::1:64", name: "Dispositionsgruppe",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2481/ctxtMARC-EKGRP",  id: "M0:46:1:2B268:2::2:22", name: "Einkäufergruppe",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2481/ctxtMARC-MAABC",  id: "M0:46:1:2B268:2::2:64", name: "ABC-Kennzeichen",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2481/ctxtMARC-MMSTA",  id: "M0:46:1:2B268:2::3:22", name: "Materialstatus",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2481/ctxtMARC-MMSTD",  id: "M0:46:1:2B268:2::3:64", name: "Gültig von",             dept: "NA" },
        // Dispositionsparameter
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2482/ctxtMARC-DISMM",  id: "M0:46:1:2B268:3::1:22", name: "Dispositionsmerkmal",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2482/txtMARC-MINBE",   id: "M0:46:1:2B268:3::2:22", name: "Meldebestand",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2482/txtMARC-FXHOR",   id: "M0:46:1:2B268:3::2:64", name: "Fixierungshorizont",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2482/ctxtMARC-LFRHY",  id: "M0:46:1:2B268:3::3:22", name: "Dispositionsrhythmus",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2482/ctxtMARC-DISPO",  id: "M0:46:1:2B268:3::3:64", name: "Disponent",              dept: "NA" },
        // Losgrößen
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/ctxtMARC-DISLS",  id: "M0:46:1:2B268:4::1:22", name: "Losgrößenverfahren",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-BSTMI",   id: "M0:46:1:2B268:4::2:22", name: "Minimale Losgröße",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-BSTMA",   id: "M0:46:1:2B268:4::2:64", name: "Maximale Losgröße",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-BSTFE",   id: "M0:46:1:2B268:4::3:22", name: "Feste Losgröße",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-MABST",   id: "M0:46:1:2B268:4::3:64", name: "Höchstbestand",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-LOSFX",   id: "M0:46:1:2B268:4::4:22", name: "Losgrößenfixe Kosten",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/ctxtMARC-LAGPR",  id: "M0:46:1:2B268:4::4:64", name: "Code für Lagerkosten",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-AUSSS",   id: "M0:46:1:2B268:4::5:22", name: "Baugr.-Ausschuss (%)",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-TAKZT",   id: "M0:46:1:2B268:4::5:64", name: "Taktzeit",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/ctxtMARC-RDPRF",  id: "M0:46:1:2B268:4::6:22", name: "Rundungsprofil",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2483/txtMARC-BSTRF",   id: "M0:46:1:2B268:4::6:64", name: "Rundungswert",           dept: "NA" },
        // Disponierbar
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP13/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2480/chkMARC-DIBER",   id: "M0:46:1:2B268:5::1:2",  name: "Disponierbar",           dept: "NA" }
      ]
    },
  
    disposition2: {
      tabLabel: "Disposition 2",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR", id: "M0:46:1:2B269:1::0:11", name: "Materialnummer",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",   id: "M0:46:1:2B269:1::1:11", name: "Bezeichnung",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS", id: "M0:46:1:2B269:1::2:11", name: "Werk",                        dept: "NA" },
        // Beschaffung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-BESKZ",  id: "M0:46:1:2B269:2::1:23", name: "Beschaffungsart",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-KZECH",  id: "M0:46:1:2B269:2::1:73", name: "Chargenerfassung",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-SOBSL",  id: "M0:46:1:2B269:2::2:23", name: "Sonderbeschaffung",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-LGPRO",  id: "M0:46:1:2B269:2::2:73", name: "Produktionslagerort",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-RGEKZ",  id: "M0:46:1:2B269:2::3:23", name: "Retrograde Entnahme",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-VSPVB",  id: "M0:46:1:2B269:2::3:73", name: "Vorgeschlagener PVB",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-FABKZ",  id: "M0:46:1:2B269:2::4:23", name: "Feinabruf",                   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-LGFSB",  id: "M0:46:1:2B269:2::4:73", name: "Lagerort Fremdbeschaffung",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/chkMARC-KZKUP",   id: "M0:46:1:2B269:2::5:1",  name: "Kuppelprodukt",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-EPRIO",  id: "M0:46:1:2B269:2::5:73", name: "Bestandsfindungsgruppe",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/chkMARC-SCHGT",   id: "M0:46:1:2B269:2::6:1",  name: "Schüttgut",                   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/btnMARC_CSPL",    id: "M0:46:1:2B269:2::6:43", name: "Co-Produkte",                 dept: "NA" },
        // Zeiten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2485/txtMARC-DZEIT",   id: "M0:46:1:2B269:3::1:23", name: "Eigenfertigung",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2485/txtMARC-PLIFZ",   id: "M0:46:1:2B269:3::1:73", name: "Gepl. Auslieferungszeit",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2485/txtMARC-WEBAZ",   id: "M0:46:1:2B269:3::2:23", name: "WE-Bearbeitungszeit",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2485/ctxtMARC-MRPPP",  id: "M0:46:1:2B269:3::2:73", name: "Planungskalender",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2485/ctxtMARC-FHORI",  id: "M0:46:1:2B269:3::3:23", name: "Horizontschlüssel",           dept: "NA" },
        // Sicherheitsbestand
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/txtMARC-EISBE",   id: "M0:46:1:2B269:4::1:23", name: "Sicherheitsbestand",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/txtMARC-LGRAD",   id: "M0:46:1:2B269:4::1:73", name: "Lieferbereitschaft (%)",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/txtMARC-EISLO",   id: "M0:46:1:2B269:4::2:23", name: "Min. Sicherheitsbestand",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/ctxtMARC-RWPRO",  id: "M0:46:1:2B269:4::2:73", name: "Reichweitenprofil",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/ctxtMARC-SHFLG",  id: "M0:46:1:2B269:4::3:23", name: "Bedarfsvorlaufzeit (Kz.)",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/txtMARC-SHZET",   id: "M0:46:1:2B269:4::3:73", name: "Bedarfsvorlaufzeit (Tage)",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2486/ctxtMARC-SHPRO",  id: "M0:46:1:2B269:4::4:23", name: "Bedarfsvorlaufprofil",        dept: "NA" }
      ]
    },
  
    disposition3: {
      tabLabel: "Disposition 3",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR", id: "M0:46:1:2B270:1::0:11", name: "Materialnummer",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",   id: "M0:46:1:2B270:1::1:11", name: "Bezeichnung",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS", id: "M0:46:1:2B270:1::2:11", name: "Werk",                         dept: "NA" },
        // Prognose
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2501/ctxtMARC-PERKZ",  id: "M0:46:1:2B270:2::1:23", name: "Periodenkennzeichen",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2501/ctxtMARC-PERIV",  id: "M0:46:1:2B270:2::1:50", name: "GJ-Variante",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2501/ctxtMARC-AUFTL",  id: "M0:46:1:2B270:2::1:79", name: "Aufteilungskennzeichen",       dept: "NA" },
        // Vorplanung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/ctxtMARC-STRGR",  id: "M0:46:1:2B270:3::1:23", name: "Strategiegruppe",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/ctxtMARC-VRMOD",  id: "M0:46:1:2B270:3::2:23", name: "Verrechnungsmodus",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/txtMARC-VINT1",   id: "M0:46:1:2B270:3::2:79", name: "Verrechnungsinterv. rückw.",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/txtMARC-VINT2",   id: "M0:46:1:2B270:3::3:23", name: "Verrechnungsinterv. vorw.",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/ctxtMARC-MISKZ",  id: "M0:46:1:2B270:3::3:79", name: "Mischdisposition",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/ctxtMPGD-PRGRP",  id: "M0:46:1:2B270:3::4:23", name: "Vorplanungsmaterial",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/ctxtMPGD-PRWRK",  id: "M0:46:1:2B270:3::4:79", name: "Planungswerk",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/txtMPGD-UMREF",   id: "M0:46:1:2B270:3::5:23", name: "Planumrechnungsfaktor",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/txtRMMZU-VPBME",  id: "M0:46:1:2B270:3::5:79", name: "Basis-ME des VorplanMat.",     dept: "NA" },
        // Verfügbarkeit
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2493/ctxtMARC-MTVFP",  id: "M0:46:1:2B270:4::1:23", name: "Verfügbarkeitsprüfung",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2493/txtMARC-WZEIT",   id: "M0:46:1:2B270:4::2:23", name: "Ges. Wiederbeschaffungszeit",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2493/ctxtMARC-KZPSP",  id: "M0:46:1:2B270:4::3:23", name: "Projektübergr. Material",      dept: "NA" },
        // Konfiguration
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2494/ctxtMARC-STDPD",  id: "M0:46:1:2B270:5::1:23", name: "Konfig. Material",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2494/chkRMMZU-XLTYP",  id: "M0:46:1:2B270:5::2:1",  name: "Lagertyp-Kz.",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2494/chkRMMZU-XVPLB",  id: "M0:46:1:2B270:5::3:1",  name: "Vorplanungsbeleg",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2494/btnMARC_LGHTY",   id: "M0:46:1:2B270:5::2:54", name: "Lagertypen",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2494/btnMARC_VPLTY",   id: "M0:46:1:2B270:5::3:54", name: "Vorplanungstypen",            dept: "NA" }
      ]
    },
  
    disposition4: {
      tabLabel: "Disposition 4",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-MATNR", id: "M0:46:1:2B271:1::0:11", name: "Materialnummer",                dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/txtMAKT-MAKTX",   id: "M0:46:1:2B271:1::1:11", name: "Bezeichnung",                   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-WERKS", id: "M0:46:1:2B271:1::2:11", name: "Werk",                          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-LGORT", id: "M0:46:1:2B271:1::3:11", name: "Lagerort",                      dept: "NA" },
        // Bedarfsplanung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2495/ctxtMARC-SBDKZ",  id: "M0:46:1:2B271:2::1:23", name: "Einzel-/Sammelbedarf",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2495/txtMARC-KAUSF",   id: "M0:46:1:2B271:2::1:76", name: "Komponentenausschuss (%)",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2495/chkMARC-VERKZ",   id: "M0:46:1:2B271:2::2:1",  name: "Variantenbedarfsplanung",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2495/ctxtMARC-KZBED",  id: "M0:46:1:2B271:2::2:76", name: "Bedarfsgruppe",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2495/btnMARC_MKAL",    id: "M0:46:1:2B271:2::3:1",  name: "Fertigungskalender",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2495/ctxtMARC-AHDIS",  id: "M0:46:1:2B271:2::3:76", name: "Disporelevante Sekundärbedarfe",dept: "NA" },
        // Auslauf
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2504/ctxtMARC-KZAUS",  id: "M0:46:1:2B271:3::1:17", name: "Auslistung",                    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2504/ctxtMARC-AUSDT",  id: "M0:46:1:2B271:3::1:38", name: "Auslaufdatum",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2504/ctxtMARC-NFMAT",  id: "M0:46:1:2B271:3::1:68", name: "Nachfolgematerial",             dept: "NA" },
        // Serienfertigung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2502/chkMARC-SAUFT",   id: "M0:46:1:2B271:4::1:1",  name: "Serienauftrag",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2502/ctxtMARC-SFEPR",  id: "M0:46:1:2B271:4::1:50", name: "Serienfertprofil",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2502/ctxtMARC-MDACH",  id: "M0:46:1:2B271:4::1:80", name: "Aktionssteuerung",              dept: "NA" },
        // Planvorschlag
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2503/btnMARC_PLVB",    id: "M0:46:1:2B271:5::0:1",  name: "Planvorschlag",                dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2503/btnMARC_NOTE",    id: "M0:46:1:2B271:5::0:29", name: "Notiz",                        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP16/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLMGD1:2503/chkNOTE_EXIST",   id: "M0:46:1:2B271:5::0:59", name: "Notiz vorhanden",              dept: "NA" }
      ]
    },
  
    erweitertePlaynung: {
      tabLabel: "Erweiterte Planung",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR",                       id: "M0:46:1:2B272:1::0:11", name: "Materialnummer",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",                         id: "M0:46:1:2B272:1::1:11", name: "Bezeichnung",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS",                       id: "M0:46:1:2B272:1::2:11", name: "Werk",                        dept: "NA" },
        // Allgemein
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/chkMARC-PPSKZ",                 id: "M0:46:1:2B272:2::1:2",  name: "Umfangsbeschränkung",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/btnSTATUS_CHANGE",              id: "M0:46:1:2B272:2::1:32", name: "Statusänderung",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/txtPLSTAT_TEXT",                id: "M0:46:1:2B272:2::1:37", name: "Planungsstatus Text",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/btnWUC",                        id: "M0:46:1:2B272:2::1:78", name: "WUC",                         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/cmb/SAPAPO/MATPLSTA-SCOPE",    id: "M0:46:1:2B272:2::2:23", name: "Umfangsbeschränkung (Wert)",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLFGSCMPRD_DYN:2007/ctxt/SAPAPO/MATPLSTA-SCOPEPRFLID", id: "M0:46:1:2B272:2::2:72", name: "Umfangsprofil",            dept: "NA" },
        // PP/DS Prozess
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARA-MEINS",                id: "M0:46:1:2B272:3::1:24", name: "Basismengeneinheit",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_HEUR_ID",          id: "M0:46:1:2B272:3::1:63", name: "Produktheuristik",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_WHATBOM",          id: "M0:46:1:2B272:3::2:24", name: "Planauflösung",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_PACKAGE_ID",       id: "M0:46:1:2B272:3::2:63", name: "Planungspaket",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/txtMARC-SCM_PRIO",              id: "M0:46:1:2B272:3::3:24", name: "Priorität",                   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_INTSRC_PROF",     id: "M0:46:1:2B272:3::3:63", name: "Profil int. BQ-Findung",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_RRP_TYPE",         id: "M0:46:1:2B272:3::4:24", name: "PP-Planungsverfahren",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_PROFID",           id: "M0:46:1:2B272:3::4:63", name: "Konvertierungsregel",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/ctxtMARC-SCM_RRP_SEL_GROUP",   id: "M0:46:1:2B272:3::5:24", name: "Planungsgruppe",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLFGSCMPRD_DYN:2004/txtMARC_APS_EXT-CONVH",        id: "M0:46:1:2B272:3::5:63", name: "PP/DS-Horizont",              dept: "NA" },
        // Bedarfsplanung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/ctxtMARC-SCM_STRA1",            id: "M0:46:1:2B272:4::1:33", name: "Vorgeschl. Strategie",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/txtMARC-SCM_MIN_PASS_AMOUNT",   id: "M0:46:1:2B272:4::2:33", name: "Mindestübergabemenge",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/ctxtMARC-SCM_FIXPEG_PROD_SET", id: "M0:46:1:2B272:4::2:78", name: "Fixiertes Pegging",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/ctxtMARC-SCM_PEG_STRATEGY",    id: "M0:46:1:2B272:4::3:33", name: "Pegging-Strategie",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/chkMARC-SCM_PEG_WO_ALERT_FST", id: "M0:46:1:2B272:4::3:55", name: "Pegging ohne Alert (früh)",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/txtMARC-SCM_PEG_FUTURE_ALERT",  id: "M0:46:1:2B272:4::4:33", name: "Alert-Schwelle Verfrühung",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/chkMARC-SCM_GES_MNG_USE",      id: "M0:46:1:2B272:4::4:55", name: "Gesamtmenge verwenden",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/txtMARC-SCM_PEG_PAST_ALERT",   id: "M0:46:1:2B272:4::5:33", name: "Alert-Schwelle Verspätung",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/chkMARC-SCM_GES_BST_USE",      id: "M0:46:1:2B272:4::5:55", name: "Gesamtbestand verwenden",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/ctxtMARC-SCM_RES_NET_NAME",    id: "M0:46:1:2B272:4::6:33", name: "Ressourcennetzname",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLFGSCMPRD_DYN:2002/ctxtMARC-SCM_GET_ALERTS",      id: "M0:46:1:2B272:4::7:33", name: "Produkt-Alerts",              dept: "NA" },
        // Losgröße
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/ctxtMARC-SCM_LSUOM",           id: "M0:46:1:2B272:5::1:24", name: "Losgrößeneinheit",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/txtMARC-SCM_RELDT",             id: "M0:46:1:2B272:5::1:67", name: "Wiederbeschaffungszeit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/ctxtMARC-SCM_TSTRID",          id: "M0:46:1:2B272:5::2:24", name: "Planungskalender",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/txtMARC-SCM_REORD_DUR",        id: "M0:46:1:2B272:5::2:67", name: "Wiederbeschaff. Reichweite",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/ctxtMARC_APS_EXT-TARGET_STOCK_LEVEL_METH", id: "M0:46:1:2B272:5::3:24", name: "Zielbestand Verfahren", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/txtMARC-SCM_TARGET_DUR",        id: "M0:46:1:2B272:5::3:67", name: "Zielreichweite",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/ctxtMARC_APS_EXT-SAFTYSTOCK_METHOD", id: "M0:46:1:2B272:5::4:24", name: "SB-Methode",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/chkMARC_APS_EXT-AUTO_DET_SFTYSTK_METH", id: "M0:46:1:2B272:5::4:38", name: "Auto SB-Methode",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/ctxtMARC_APS_EXT-PERIOD_FACTOR_VALUE", id: "M0:46:1:2B272:5::5:24", name: "Periodenfaktor",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/chkMARC_APS_EXT-USE_PERIOD_FACTOR", id: "M0:46:1:2B272:5::5:38", name: "Periodenfaktor verwenden", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/ctxtMARC_APS_EXT-PERIOD_FACTOR_TDS", id: "M0:46:1:2B272:5::6:24", name: "Periodenfaktor ZAB",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB5:SAPLFGSCMPRD_DYN:2003/chkMARC_APS_EXT-MAXDOS_FLG",   id: "M0:46:1:2B272:5::6:38", name: "Max. DOS Flag",               dept: "NA" },
        // WE/WA
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLFGSCMPRD_DYN:2005/txtMARC-SCM_GRPRT",             id: "M0:46:1:2B272:6::1:24", name: "WE-Bearbeitungszeit",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLFGSCMPRD_DYN:2005/txtMARC-SCM_CONHAP",            id: "M0:46:1:2B272:6::1:60", name: "Verbr.HandlKap. WE",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLFGSCMPRD_DYN:2005/ctxtMARC-SCM_HUNIT",            id: "M0:46:1:2B272:6::1:78", name: "Handhabungseinheit WE",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLFGSCMPRD_DYN:2005/txtMARC-SCM_GIPRT",             id: "M0:46:1:2B272:6::2:24", name: "WA-Bearbeitungszeit",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLFGSCMPRD_DYN:2005/txtMARC-SCM_CONHAP_OUT",        id: "M0:46:1:2B272:6::2:60", name: "Verbr.HandlKap. WA",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB6:SAPLFGSCMPRD_DYN:2005/ctxtMARC-SCM_HUNIT_OUT",        id: "M0:46:1:2B272:6::2:78", name: "Handhabungseinheit WA",       dept: "NA" },
        // Haltbarkeit
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLFGSCMPRD_DYN:2006/chkMARC-SCM_SHELF_LIFE_LOC",   id: "M0:46:1:2B272:7::1:2",  name: "Lok. Haltbarkeit",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLFGSCMPRD_DYN:2006/txtMARC-SCM_SHELF_LIFE_DUR",   id: "M0:46:1:2B272:7::2:24", name: "Lok. Haltbarkeitsdauer",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLFGSCMPRD_DYN:2006/txtMARC-SCM_SHLF_LFE_REQ_MIN", id: "M0:46:1:2B272:7::2:61", name: "Lok. Min. Haltbarkeit",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLFGSCMPRD_DYN:2006/txtMARC-SCM_MATURITY_DUR",     id: "M0:46:1:2B272:7::3:24", name: "Lok. Reifezeit",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB7:SAPLFGSCMPRD_DYN:2006/txtMARC-SCM_SHLF_LFE_REQ_MAX", id: "M0:46:1:2B272:7::3:61", name: "Lok. Max. Haltbarkeit",       dept: "NA" },
        // Kosten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB8:SAPLFGSCMPRD_DYN:2008/txtMARC-SCM_PROC_COST",        id: "M0:46:1:2B272:8::1:21", name: "Beschaffungskosten",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB8:SAPLFGSCMPRD_DYN:2008/txtMARC_APS_EXT-MAXDOS_PEN",  id: "M0:46:1:2B272:8::1:65", name: "Max. Reichweite Strafe",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB8:SAPLFGSCMPRD_DYN:2008/txtMARC-SCM_SCOST",            id: "M0:46:1:2B272:8::2:21", name: "Produktlagerkosten",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP17/ssubTABFRA1:SAPLMGMM:2004/subSUB8:SAPLFGSCMPRD_DYN:2008/txtMARC-SCM_SSPEN",            id: "M0:46:1:2B272:8::3:21", name: "Sicherheitsbestandsstrafe",   dept: "NA" }
      ]
    },
  
    erweiterteSpp: {
      tabLabel: "Erweiterte SPP",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR",                                                                                          id: "M0:46:1:2B273:1::0:11",        name: "Materialnummer",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",                                                                                            id: "M0:46:1:2B273:1::1:11",        name: "Bezeichnung",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS",                                                                                          id: "M0:46:1:2B273:1::2:11",        name: "Werk",                 dept: "NA" },
        // ESPP Flag
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/subESPP_FLAG:SAPLFGSCMPRD_DYN:3002/chkMARC-ESPPFLG",                                               id: "M0:46:1:2B273:2:1::1:1",       name: "ESPP-Flag",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/subESPP_FLAG:SAPLFGSCMPRD_DYN:3002/btnSTATUS_CHANGE",                                              id: "M0:46:1:2B273:2:1::1:32",      name: "Statusänderung",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/subESPP_FLAG:SAPLFGSCMPRD_DYN:3002/txtPLSTAT_TEXT",                                                id: "M0:46:1:2B273:2:1::1:37",      name: "Planungsstatus Text",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/subESPP_FLAG:SAPLFGSCMPRD_DYN:3002/btnWUC",                                                        id: "M0:46:1:2B273:2:1::1:78",      name: "WUC",                  dept: "NA" },
        // Allgemein / Alerts
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/cmbMARC-SCM_GET_ALERTS",          id: "M0:46:1:2B273:2:2:3B256::1:22", name: "Produkt-Alerts",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/txtMARC-SCM_GRPRT",               id: "M0:46:1:2B273:2:2:3B256::3:22", name: "WE-Bearbeitungszeit",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/txtMARC-SCM_GIPRT",               id: "M0:46:1:2B273:2:2:3B256::3:62", name: "Warenausgangszeit",    dept: "NA" },
        // Planer
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/ctxt/SAPAPO/MATLSPP-BUY_PLNR",   id: "M0:46:1:2B273:2:2:3B256::6:22", name: "Einkäufer",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/ctxt/SAPAPO/MATLSPP-FCS_PLNR",   id: "M0:46:1:2B273:2:2:3B256::6:48", name: "Prognoseplaner",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/ctxt/SAPAPO/MATLSPP-SCA_PLNR",   id: "M0:46:1:2B273:2:2:3B256::6:74", name: "Supply-Chain-Analyst", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/ctxt/SAPAPO/MATLSPP-DRP_PLNR",   id: "M0:46:1:2B273:2:2:3B256::7:22", name: "DRP-Planer",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/ctxt/SAPAPO/MATLSPP-IPL_PLNR",   id: "M0:46:1:2B273:2:2:3B256::7:48", name: "Bestandsplaner",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP18/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLFGSCMPRD_DYN:3000/tabsESPP_TAB/tabpGENERAL/ssubESPP_TAB_SCA:SAPLFGSCMPRD_DYN:3003/chk/SAPAPO/MATLSPP-SCA_LOCK",    id: "M0:46:1:2B273:2:2:3B256::7:53", name: "SCA gesperrt",         dept: "NA" }
      ]
    },
  
    arbeitsvorbereitung: {
      tabLabel: "Arbeitsvorbereitung",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR", id: "M0:46:1:2B275:1::0:11", name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",   id: "M0:46:1:2B275:1::1:11", name: "Bezeichnung",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS", id: "M0:46:1:2B275:1::2:11", name: "Werk",                    dept: "NA" },
        // Allgemeine Daten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARA-MEINS",  id: "M0:46:1:2B275:2::1:22", name: "Basismengeneinheit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-AUSME",  id: "M0:46:1:2B275:2::1:57", name: "Ausgabemengeneinheit",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-FRTME",  id: "M0:46:1:2B275:2::2:22", name: "Fertigungs-ME",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-MMSTA",  id: "M0:46:1:2B275:2::2:57", name: "Materialstatus",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-MMSTD",  id: "M0:46:1:2B275:2::2:72", name: "Gültig ab",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-FEVOR",  id: "M0:46:1:2B275:2::3:22", name: "Fertigungssteuerer",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-LGPRO",  id: "M0:46:1:2B275:2::3:57", name: "Lagerort",                dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-SFCPF",  id: "M0:46:1:2B275:2::4:22", name: "Fertigungsst. Profil",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/txtMARC-MATGR",   id: "M0:46:1:2B275:2::4:57", name: "Materialgruppe",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-SERNP",  id: "M0:46:1:2B275:2::5:22", name: "Seriennummernprofil",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARA-SERLV",  id: "M0:46:1:2B275:2::5:38", name: "Serialisierungsebene",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-OCMPF",  id: "M0:46:1:2B275:2::5:57", name: "Gesamtprofil",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/chkMARC-VERKZ",   id: "M0:46:1:2B275:2::6:1",  name: "Verbrauchssteuerung",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/chkMARC-KZKRI",   id: "M0:46:1:2B275:2::6:22", name: "Kritische Teile",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/ctxtMARC-KZECH",  id: "M0:46:1:2B275:2::6:57", name: "Chargen erfassen",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/chkMARA-XCHPF",   id: "M0:46:1:2B275:2::6:63", name: "Chargenpflicht (Mat.)",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/btnMARC_MKAL",    id: "M0:46:1:2B275:2::7:1",  name: "Fertigungskalender",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/chkMARC-INSMK",   id: "M0:46:1:2B275:2::7:22", name: "QM-Prüfmerkmal",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/chkMARA-XGCHP",   id: "M0:46:1:2B275:2::7:41", name: "Chargenklassifizierung",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2601/chkMARC-XCHPF",   id: "M0:46:1:2B275:2::7:63", name: "Chargenpflicht (Werk)",   dept: "NA" },
        // Toleranzen
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2604/txtMARC-UNETO",   id: "M0:46:1:2B275:3::1:17", name: "Tol. Unterlieferung",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2604/txtMARC-UEETO",   id: "M0:46:1:2B275:3::1:48", name: "Tol. Überlieferung",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2604/chkMARC-UEETK",   id: "M0:46:1:2B275:3::1:62", name: "Unbegr. Überlieferung",   dept: "NA" },
        // Zeiten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2605/txtMARC-RUEZT",   id: "M0:46:1:2B275:4::2:17", name: "Rüstzeit",                dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2605/txtMARC-TRANZ",   id: "M0:46:1:2B275:4::2:41", name: "Übergangszeit",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2605/txtMARC-DZEIT",   id: "M0:46:1:2B275:4::2:76", name: "Eigenfertigungszeit",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2605/txtMARC-BEARZ",   id: "M0:46:1:2B275:4::3:17", name: "Bearbeitungszeit",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP20/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2605/txtMARC-BASMG",   id: "M0:46:1:2B275:4::3:41", name: "Basismenge",              dept: "NA" }
      ]
    },
  
    werksdatenLagerung1: {
      tabLabel: "Werksdaten/Lagerung 1",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-MATNR", id: "M0:46:1:2B276:1::0:11", name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/txtMAKT-MAKTX",   id: "M0:46:1:2B276:1::1:11", name: "Bezeichnung",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-WERKS", id: "M0:46:1:2B276:1::2:11", name: "Werk",                    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-LGORT", id: "M0:46:1:2B276:1::3:11", name: "Lagerort",                dept: "NA" },
        // Lagerung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARA-MEINS",  id: "M0:46:1:2B276:2::1:22", name: "Basismengeneinheit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARC-AUSME",  id: "M0:46:1:2B276:2::1:62", name: "Ausgabemengeneinheit",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/txtMARD-LGPBE",   id: "M0:46:1:2B276:2::2:22", name: "Lagerplatz",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARD-LWMKB",  id: "M0:46:1:2B276:2::2:62", name: "Kommissionierbereich",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARA-TEMPB",  id: "M0:46:1:2B276:2::3:22", name: "Temperaturbedingung",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARA-RAUBE",  id: "M0:46:1:2B276:2::3:62", name: "Raumbedingungen",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARA-BEHVO",  id: "M0:46:1:2B276:2::4:22", name: "Behältervorschrift",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARA-STOFF",  id: "M0:46:1:2B276:2::4:62", name: "Gefahrstoffnummer",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARC-ABCIN",  id: "M0:46:1:2B276:2::5:22", name: "CC-Inventurkennz.",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/chkMARC-CCFIX",   id: "M0:46:1:2B276:2::5:27", name: "CC-Kennz. fixiert",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/txtMARA-WESCH",   id: "M0:46:1:2B276:2::5:62", name: "Menge WE-Scheine",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARA-ETIAR",  id: "M0:46:1:2B276:2::6:22", name: "Etikettierungsart",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/ctxtMARA-ETIFO",  id: "M0:46:1:2B276:2::6:36", name: "Etikettenform",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/chkMARA-XGCHP",   id: "M0:46:1:2B276:2::6:41", name: "Chargenklassifizierung",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/chkMARA-XCHPF",   id: "M0:46:1:2B276:2::7:1",  name: "Chargenpflicht (Mat.)",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2701/chkMARC-XCHPF",   id: "M0:46:1:2B276:2::8:1",  name: "Chargenpflicht (Werk)",   dept: "NA" },
        // Haltbarkeit
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/txtMARC-MAXLZ",   id: "M0:46:1:2B276:3::1:22", name: "Max. Lagerungszeit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/ctxtMARC-LZEIH",  id: "M0:46:1:2B276:3::1:62", name: "Zeiteinheit",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/txtMARA-MHDRZ",   id: "M0:46:1:2B276:3::2:22", name: "Mindestrestlaufzeit",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/txtMARA-MHDHB",   id: "M0:46:1:2B276:3::2:62", name: "Gesamthaltbarkeit",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/ctxtMARA-IPRKZ",  id: "M0:46:1:2B276:3::3:22", name: "Periodenkennz. MHD",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/ctxtMARA-RDMHD",  id: "M0:46:1:2B276:3::3:62", name: "Rundungsregel MHD",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/txtMARA-MHDLP",   id: "M0:46:1:2B276:3::4:22", name: "Lagerprozentsatz",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2702/ctxtMARA-SLED_BBD", id: "M0:46:1:2B276:3::4:62", name: "MHD/Verfallsdatum",     dept: "NA" },
        // Advanced Planning Haltbarkeit
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLFGSCMPRD_DYN:2001/txtMARA-SCM_MATURITY_DUR",      id: "M0:46:1:2B276:4::1:19", name: "Reifezeit",                   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLFGSCMPRD_DYN:2001/txtMARA-SCM_SHLF_LFE_REQ_MAX", id: "M0:46:1:2B276:4::1:58", name: "Geforderter Max. Haltbarkeit", dept: "NA" },
        // Segmentierung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLLO_SGT_MM:2017/ctxtMARC-SGT_COVS",  id: "M0:46:1:2B276:5::1:23", name: "Segmentierungsstrategie",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLLO_SGT_MM:2017/chkMARC-SGT_MRPSI",  id: "M0:46:1:2B276:5::2:1",  name: "Segm. MRP-relevanter SI",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLLO_SGT_MM:2017/btnMARC_MRP_PUSH",   id: "M0:46:1:2B276:5::3:43", name: "MRP Push",                    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP21/ssubTABFRA1:SAPLMGMM:2000/subSUB5:SAPLLO_SGT_MM:2017/ctxtMARC-SGT_DEFSC", id: "M0:46:1:2B276:5::6:23", name: "Standardbestandssegment",     dept: "NA" }
      ]
    },
  
    werksdatenLagerung2: {
      tabLabel: "Werksdaten/Lagerung 2",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-MATNR", id: "M0:46:1:2B277:1::0:11", name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/txtMAKT-MAKTX",   id: "M0:46:1:2B277:1::1:11", name: "Bezeichnung",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-WERKS", id: "M0:46:1:2B277:1::2:11", name: "Werk",                    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1005/ctxtRMMG1-LGORT", id: "M0:46:1:2B277:1::3:11", name: "Lagerort",                dept: "NA" },
        // Gewicht / Volumen
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2703/txtMARA-BRGEW",   id: "M0:46:1:2B277:2::1:22", name: "Bruttogewicht",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2703/ctxtMARA-GEWEI",  id: "M0:46:1:2B277:2::1:62", name: "Gewichtseinheit",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2703/txtMARA-NTGEW",   id: "M0:46:1:2B277:2::2:22", name: "Nettogewicht",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2703/txtMARA-VOLUM",   id: "M0:46:1:2B277:2::3:22", name: "Volumen",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2703/ctxtMARA-VOLEH",  id: "M0:46:1:2B277:2::3:62", name: "Volumeneinheit",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2703/txtMARA-GROES",   id: "M0:46:1:2B277:2::4:22", name: "Größe/Abmessung",         dept: "NA" },
        // Allgemeine Daten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/chkMARC-XMCNG",   id: "M0:46:1:2B277:3::1:1",  name: "Neg. Bestände erlaubt",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/ctxtMARC-LOGGR",  id: "M0:46:1:2B277:3::1:62", name: "Logist. Aufwandsgruppe", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/ctxtMARC-SERNP",  id: "M0:46:1:2B277:3::2:22", name: "Seriennummernprofil",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/ctxtMARA-SERLV",  id: "M0:46:1:2B277:3::2:38", name: "Serialisierungsebene",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/ctxtMARC-FPRFM",  id: "M0:46:1:2B277:3::2:62", name: "Verteilungsprofil",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/ctxtMARC-PRCTR",  id: "M0:46:1:2B277:3::3:22", name: "Profit Center",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/ctxtMARC-EPRIO",  id: "M0:46:1:2B277:3::3:62", name: "Bestandsfindungsgruppe", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/chkMARC-IUID_RELEVANT", id: "M0:46:1:2B277:3::4:1",  name: "IUID relevant",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/chkMARC-UID_IEA", id: "M0:46:1:2B277:3::4:41", name: "UID IEA",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP22/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:5801/ctxtMARC-IUID_TYPE", id: "M0:46:1:2B277:3::5:22", name: "IUID-Typ",            dept: "NA" }
      ]
    },
  
    qualitaetsmanagement: {
      tabLabel: "Qualitätsmanagement",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-MATNR", id: "M0:46:1:2B281:1::0:11", name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/txtMAKT-MAKTX",   id: "M0:46:1:2B281:1::1:11", name: "Bezeichnung",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1001/ctxtRMMG1-WERKS", id: "M0:46:1:2B281:1::2:11", name: "Werk",                    dept: "NA" },
        // QM Daten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/ctxtMARA-MEINS",  id: "M0:46:1:2B281:2::1:22", name: "Basismengeneinheit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/ctxtMARC-AUSME",  id: "M0:46:1:2B281:2::2:22", name: "Ausgabemengeneinheit",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/ctxtMARC-QMATA",  id: "M0:46:1:2B281:2::3:22", name: "QM-MatBerechtigung",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/chkMARC-QMATV",   id: "M0:46:1:2B281:2::4:22", name: "QM-Merkmal vorhanden",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/btnMARC_QMPD",    id: "M0:46:1:2B281:2::4:67", name: "QM-Prüfplan",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/chkMARC-INSMK",   id: "M0:46:1:2B281:2::5:22", name: "QM-Prüfmerkmal",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/chkMARC-KZDKZ",   id: "M0:46:1:2B281:2::6:22", name: "Dokumentenpflicht",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/txtMARC-WEBAZ",   id: "M0:46:1:2B281:2::7:22", name: "WE-Bearbeitungszeit",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/txtMARC-PRFRQ",   id: "M0:46:1:2B281:2::7:63", name: "Prüfintervall",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/ctxtMARA-RBNRM",  id: "M0:46:1:2B281:2::8:22", name: "Berichtsschema",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/ctxtMARC-MMSTA",  id: "M0:46:1:2B281:2::9:22", name: "Werksspez. Materialstatus",dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2751/ctxtMARC-MMSTD",  id: "M0:46:1:2B281:2::9:63", name: "Gültig ab",               dept: "NA" },
        // QM Beschaffung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2752/chkMARA-QMPUR",   id: "M0:46:1:2B281:3::1:22", name: "QM im Einkauf aktiv",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2752/ctxtMARC-SSQSS",  id: "M0:46:1:2B281:3::2:22", name: "QM-Steuerschlüssel",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2752/ctxtMARC-QZGTP",  id: "M0:46:1:2B281:3::3:22", name: "Zeugnistyp",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2752/ctxtMARC-QSSYS",  id: "M0:46:1:2B281:3::4:22", name: "Soll-QM-System",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP26/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2752/chkRMMG2-KZTLB",  id: "M0:46:1:2B281:3::5:22", name: "Techn. Lieferbed. vorh.", dept: "NA" }
      ]
    },
  
    buchhaltung1: {
      tabLabel: "Buchhaltung 1",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1008/ctxtRMMG1-MATNR", id: "M0:46:1:2B282:1::0:11", name: "Materialnummer",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1008/txtMAKT-MAKTX",   id: "M0:46:1:2B282:1::1:11", name: "Bezeichnung",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1008/ctxtRMMG1-WERKS", id: "M0:46:1:2B282:1::2:11", name: "Werk",              dept: "NA" },
        // Bewertung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/txtCKMLPP-LBKUM",            id: "M0:46:1:2B282:2:1:1:2B256::1:19",  name: "Gesamtbestand",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/ctxtMARA-MEINS",              id: "M0:46:1:2B282:2:1:1:2B256::1:57",  name: "Basis-ME",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/ctxtMARA-SPART",              id: "M0:46:1:2B282:2:1:1:2B256::2:19",  name: "Sparte",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/ctxtMBEW-BWTTY",              id: "M0:46:1:2B282:2:1:1:2B256::2:57",  name: "Bewertungstyp",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/ctxtMBEW-BKLAS",              id: "M0:46:1:2B282:2:1:1:2B256::3:19",  name: "Bewertungsklasse",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/chkMBEW-XBEWM",               id: "M0:46:1:2B282:2:1:1:2B256::3:40",  name: "Bewertungsmandat",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/ctxtMBEW-EKLAS",              id: "M0:46:1:2B282:2:1:1:2B256::4:19",  name: "BKl. KdAuftrag",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/chkMBEW-MLMAA",               id: "M0:46:1:2B282:2:1:1:2B256::4:40",  name: "ML aktiv",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/ctxtMBEW-QKLAS",              id: "M0:46:1:2B282:2:1:1:2B256::5:19",  name: "BKlasse Projekt",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/ctxtCKMLHD-MLAST",            id: "M0:46:1:2B282:2:1:1:2B256::5:57",  name: "Preisermittlung",    dept: "NA" },
        // Preise
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/txtCKMMAT_DISPLAY-STPRS_1",   id: "M0:46:1:2B282:2:1:1:2B256:1::7:19",  name: "Standardpreis",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/txtCKMMAT_DISPLAY-PEINH_1",   id: "M0:46:1:2B282:2:1:1:2B256:1::8:19",  name: "Preiseinheit",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/ctxtCKMMAT_DISPLAY-VPRSV_1",  id: "M0:46:1:2B282:2:1:1:2B256:1::9:19",  name: "Preissteuerung",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/txtCKMMAT_DISPLAY-SALK3_1",   id: "M0:46:1:2B282:2:1:1:2B256:1::10:19", name: "Bestandswert",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/txtCKMMAT_DISPLAY-ZKPRS_1",   id: "M0:46:1:2B282:2:1:1:2B256:1::12:19", name: "Zukünftiger Preis",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/ctxtCKMMAT_DISPLAY-ZPRSDAT_1",id: "M0:46:1:2B282:2:1:1:2B256:1::13:19", name: "Preis gültig ab",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/txtCKMMAT_DISPLAY-STPRV_1",   id: "M0:46:1:2B282:2:1:1:2B256:1::14:19", name: "Vorheriger Preis",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP27/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2800/subSUB1:SAPLCKMMAT:0010/tabsTABS/tabpPPLF/ssubSUBML:SAPLCKMMAT:0100/subSUBCURR:SAPLCKMMAT:0200/ctxtCKMMAT_DISPLAY-LAEPR_1",  id: "M0:46:1:2B282:2:1:1:2B256:1::15:19", name: "Letzte Preisänderung",dept: "NA" }
      ]
    },
  
    buchhaltung2: {
      tabLabel: "Buchhaltung 2",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1008/ctxtRMMG1-MATNR", id: "M0:46:1:2B283:1::0:11", name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1008/txtMAKT-MAKTX",   id: "M0:46:1:2B283:1::1:11", name: "Bezeichnung",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1008/ctxtRMMG1-WERKS", id: "M0:46:1:2B283:1::2:11", name: "Werk",                    dept: "NA" },
        // Bewertungspreise
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-BWPRS",   id: "M0:46:1:2B283:2::1:22", name: "Steuerrecht. Preis 1",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-BWPRH",   id: "M0:46:1:2B283:2::1:61", name: "Handelsrecht. Preis 1",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-BWPS1",   id: "M0:46:1:2B283:2::2:22", name: "Steuerrecht. Preis 2",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-BWPH1",   id: "M0:46:1:2B283:2::2:61", name: "Handelsrecht. Preis 2",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-VJBWS",   id: "M0:46:1:2B283:2::3:22", name: "Steuerrecht. Preis 3",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-VJBWH",   id: "M0:46:1:2B283:2::3:61", name: "Handelsrecht. Preis 3",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-ABWKZ",   id: "M0:46:1:2B283:2::4:22", name: "Abwertungskennziffer",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2803/txtMBEW-BWPEI",   id: "M0:46:1:2B283:2::4:61", name: "Preiseinheit",             dept: "NA" },
        // LIFO
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2805/chkMBEW-XLIFO",   id: "M0:46:1:2B283:3::1:1",  name: "LIFO-relevant",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP28/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2805/ctxtMBEW-MYPOL",  id: "M0:46:1:2B283:3::1:62", name: "LIFO-Pool",               dept: "NA" }
      ]
    },
  
    kalkulation1: {
      tabLabel: "Kalkulation 1",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1009/ctxtRMMG1-MATNR", id: "M0:46:1:2B284:1::0:11", name: "Materialnummer",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1009/txtMAKT-MAKTX",   id: "M0:46:1:2B284:1::1:11", name: "Bezeichnung",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1009/ctxtRMMG1-WERKS", id: "M0:46:1:2B284:1::2:11", name: "Werk",                    dept: "NA" },
        // Bewertung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/ctxtMARA-MEINS",  id: "M0:46:1:2B284:2::1:22", name: "Basismengeneinheit",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/chkMARC-NCOST",   id: "M0:46:1:2B284:2::2:1",  name: "Kein Kostentr. erforderl.",dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/chkMBEW-EKALR",   id: "M0:46:1:2B284:2::3:1",  name: "Mit EK-Preis kalkulieren", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/chkMBEW-HKMAT",   id: "M0:46:1:2B284:2::4:1",  name: "Herkunft Material",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/ctxtMBEW-HRKFT",  id: "M0:46:1:2B284:2::5:22", name: "Herkunftsgruppe",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/ctxtMBEW-KOSGR",  id: "M0:46:1:2B284:2::6:22", name: "Gemeinkostengruppe",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/ctxtMARC-AWSLS",  id: "M0:46:1:2B284:2::6:62", name: "Abweichungsschlüssel",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/ctxtMARC-MMSTA",  id: "M0:46:1:2B284:2::7:22", name: "Werksspez. Materialstatus",dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/ctxtMARC-MMSTD",  id: "M0:46:1:2B284:2::8:22", name: "Gültig ab",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2904/ctxtMARC-PRCTR",  id: "M0:46:1:2B284:2::8:62", name: "Profit Center",           dept: "NA" },
        // Kalkulation
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/txtMARC-STLAL",   id: "M0:46:1:2B284:3::1:22", name: "Stücklistenalternative",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/ctxtMARC-STLAN",  id: "M0:46:1:2B284:3::1:62", name: "Stücklistenverwendung",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/ctxtMARC-PLNNR",  id: "M0:46:1:2B284:3::2:22", name: "Plangruppe",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/txtMARC-APLAL",   id: "M0:46:1:2B284:3::2:62", name: "Plangruppenzähler",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/ctxtMARC-PLNTY",  id: "M0:46:1:2B284:3::3:22", name: "Plantyp",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/ctxtMARC-SOBSK",  id: "M0:46:1:2B284:3::4:22", name: "Sonderbeschaffung Kalk.", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/txtMARC-LOSGR",   id: "M0:46:1:2B284:3::4:62", name: "Kalkulationslosgröße",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/chkMARC-KZKUP",   id: "M0:46:1:2B284:3::5:1",  name: "Kuppelprodukt",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/chkMARC-FXPRU",   id: "M0:46:1:2B284:3::6:1",  name: "Preis fixiert",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/chkMARC-VERKZ",   id: "M0:46:1:2B284:3::7:1",  name: "Verbrauchssteuerung",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP29/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2903/txtMARC-FVIDK",   id: "M0:46:1:2B284:3::8:22", name: "Fertigungsversion",       dept: "NA" }
      ]
    },
  
    kalkulation2: {
      tabLabel: "Kalkulation 2",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1009/ctxtRMMG1-MATNR", id: "M0:46:1:2B285:1::0:11", name: "Materialnummer",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1009/txtMAKT-MAKTX",   id: "M0:46:1:2B285:1::1:11", name: "Bezeichnung",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB1:SAPLMGD1:1009/ctxtRMMG1-WERKS", id: "M0:46:1:2B285:1::2:11", name: "Werk",                     dept: "NA" },
        // Planpreise aktuell
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-PPRDZ",   id: "M0:46:1:2B285:2::2:25", name: "Periode/GJ (zukünt.)",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-PDATZ",   id: "M0:46:1:2B285:2::2:29", name: "Datum (zukünftig)",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-PPRDL",   id: "M0:46:1:2B285:2::2:44", name: "Periode/GJ (laufend)",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-PDATL",   id: "M0:46:1:2B285:2::2:48", name: "Datum (laufend)",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-PPRDV",   id: "M0:46:1:2B285:2::2:63", name: "Periode/GJ (vorig)",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-PDATV",   id: "M0:46:1:2B285:2::2:67", name: "Datum (vorig)",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-ZPLPR",   id: "M0:46:1:2B285:2::3:25", name: "Planpreis (zukünftig)",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-LPLPR",   id: "M0:46:1:2B285:2::3:44", name: "Planpreis (laufend)",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-VPLPR",   id: "M0:46:1:2B285:2::3:63", name: "Planpreis (vorig)",       dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2953/txtMBEW-STPRS",   id: "M0:46:1:2B285:2::4:44", name: "Standardpreis",            dept: "NA" },
        // Planpreise 1-3
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2952/txtMBEW-ZPLP1",   id: "M0:46:1:2B285:3::1:22", name: "Planpreis 1",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2952/ctxtMBEW-ZPLD1",  id: "M0:46:1:2B285:3::1:59", name: "Planpreisdatum 1",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2952/txtMBEW-ZPLP2",   id: "M0:46:1:2B285:3::2:22", name: "Planpreis 2",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2952/ctxtMBEW-ZPLD2",  id: "M0:46:1:2B285:3::2:59", name: "Planpreisdatum 2",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2952/txtMBEW-ZPLP3",   id: "M0:46:1:2B285:3::3:22", name: "Planpreis 3",              dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2952/ctxtMBEW-ZPLD3",  id: "M0:46:1:2B285:3::3:59", name: "Planpreisdatum 3",         dept: "NA" },
        // Bewertung
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2902/ctxtMBEW-BKLAS",  id: "M0:46:1:2B285:4::1:22", name: "Bewertungsklasse",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2902/ctxtMBEW-BWTTY",  id: "M0:46:1:2B285:4::1:62", name: "Bewertungstyp",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2902/ctxtMBEW-EKLAS",  id: "M0:46:1:2B285:4::2:22", name: "BKl. Kundenauftragsbes.", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2902/ctxtMBEW-QKLAS",  id: "M0:46:1:2B285:4::2:62", name: "BKl. Projektbestand",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2902/ctxtMBEW-VPRSV",  id: "M0:46:1:2B285:4::3:22", name: "Preissteuerung",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2902/txtMBEW-PEINH",   id: "M0:46:1:2B285:4::4:22", name: "Preiseinheit",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP30/ssubTABFRA1:SAPLMGMM:2000/subSUB4:SAPLMGD1:2902/txtMBEW-STPRS",   id: "M0:46:1:2B285:4::5:62", name: "Standardpreis",            dept: "NA" }
      ]
    },
  
    wmExecution: {
      tabLabel: "WM Execution",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1002/ctxtRMMG1-MATNR", id: "M0:46:1:2B288:1::0:11", name: "Materialnummer",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1002/txtMAKT-MAKTX",   id: "M0:46:1:2B288:1::1:11", name: "Bezeichnung",               dept: "NA" },
        // Allgemeine Lagerdaten
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/ctxtMARA-HNDLCODE",  id: "M0:46:1:2B288:2::1:27", name: "Handhabungskennzeichen",   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/ctxtMARA-WHMATGR",  id: "M0:46:1:2B288:2::2:27", name: "Lager-Materialgruppe",    dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/ctxtMARA-WHSTC",    id: "M0:46:1:2B288:2::3:27", name: "Lager-Raumbedingung",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/ctxtMARA-HUTYP_DFLT",id: "M0:46:1:2B288:2::4:27", name: "Standard-HU-Typ",         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/ctxtMARA-SERIAL",   id: "M0:46:1:2B288:2::5:27", name: "Seriennummernprofil",     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/ctxtMARA-SCM_PUOM", id: "M0:46:1:2B288:2::6:27", name: "Bevorzugte ME",           dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/chkMARA-PILFERABLE",id: "M0:46:1:2B288:2::7:1",  name: "Diebstahlgefährdet",      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1030/chkMARA-HAZMAT",    id: "M0:46:1:2B288:2::7:41", name: "Gefahrengut",             dept: "NA" },
        // Quarantäne
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLSPL_MGD1:1040/txtMARA-QQTIME",    id: "M0:46:1:2B288:3::1:27", name: "Quarantänezeit",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLSPL_MGD1:1040/ctxtMARA-QQTIMEUOM",id: "M0:46:1:2B288:3::1:31", name: "Zeiteinheit Quarantäne",  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLSPL_MGD1:1040/ctxtMARA-QGRP",     id: "M0:46:1:2B288:3::2:27", name: "Qualitätsprüfgruppe",     dept: "NA" },
        // Catch Weight
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1050/ctxtMARA-LOGUNIT",  id: "M0:46:1:2B288:4::1:27", name: "Logistische Mengeneinheit",dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1050/chkMARA-CWQREL",    id: "M0:46:1:2B288:4::1:41", name: "CW-relevant",             dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1050/ctxtMARA-CWQPROC",  id: "M0:46:1:2B288:4::2:27", name: "CW-Profil Bewertungsmenge",dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP33/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1050/ctxtMARA-CWQTOLGR", id: "M0:46:1:2B288:4::3:27", name: "CW-Toleranzgruppe",       dept: "NA" }
      ]
    },
  
    wmPackaging: {
      tabLabel: "WM Packaging",
      fields: [
        // Kopfbereich
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1002/ctxtRMMG1-MATNR",          id: "M0:46:1:2B289:1::0:11", name: "Materialnummer",                      dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:1002/txtMAKT-MAKTX",            id: "M0:46:1:2B289:1::1:11", name: "Bezeichnung",                         dept: "NA" },
        // HU-Typ
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1000/ctxtMARA-HUTYP",       id: "M0:46:1:2B289:2::1:22", name: "Handling-Unit-Typ",                   dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1000/ctxtMARA-HUTYP_DFLT",  id: "M0:46:1:2B289:2::2:22", name: "Standard-HU-Typ",                     dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1000/txtMARA-MAXC",         id: "M0:46:1:2B289:2::3:22", name: "Maximale Kapazität",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1000/txtMARA-MAXC_TOL",     id: "M0:46:1:2B289:2::3:61", name: "Überkapazitätstoleranz",               dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLSPL_MGD1:1000/chkMARA-TARE_VAR",    id: "M0:46:1:2B289:2::4:1",  name: "Variantes Taragewicht",               dept: "NA" },
        // Packmaße
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLSPL_MGD1:1010/txtMARA-MAXL",         id: "M0:46:1:2B289:3::1:22", name: "Maximale Packlänge",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLSPL_MGD1:1010/ctxtMARA-MAXDIM_UOM",  id: "M0:46:1:2B289:3::1:42", name: "Maßeinheit Packmaße",                  dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLSPL_MGD1:1010/txtMARA-MAXB",         id: "M0:46:1:2B289:3::2:22", name: "Maximale Packbreite",                 dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB3:SAPLSPL_MGD1:1010/txtMARA-MAXH",         id: "M0:46:1:2B289:3::3:22", name: "Maximale Packhöhe",                   dept: "NA" },
        // Packstücke / Produktform
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/ctxtMARA-RMATP_PB",   id: "M0:46:1:2B289:4::1:42", name: "RefProdukt Packstückerzeugung",        dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/ctxtMARA-PROD_SHAPE",  id: "M0:46:1:2B289:4::2:42", name: "Produktform",                         dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/ctxtMARA-MO_PROFILE_ID", id: "M0:46:1:2B289:4::3:42", name: "Produktausrichtungsprofil",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/txtMARA-OVERHANG_TRESH", id: "M0:46:1:2B289:4::4:42", name: "Überhangschwellenwert [%]",          dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/txtMARA-BRIDGE_TRESH", id: "M0:46:1:2B289:4::5:42", name: "Brückenschwellenwert [%]",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/txtMARA-BRIDGE_MAX_SLOPE", id: "M0:46:1:2B289:4::6:42", name: "Maximale Steigung Brücken [Grad]", dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/txtMARA-HEIGHT_NONFLAT", id: "M0:46:1:2B289:4::7:42", name: "Schwellenwert abs. Höhe",            dept: "NA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP34/ssubTABFRA1:SAPLMGMM:2004/subSUB4:SAPLSPL_MGD1:1020/ctxtMARA-HEIGHT_NONFLAT_UOM", id: "M0:46:1:2B289:4::7:60", name: "ME abs. Höhe",               dept: "NA" }
      ]
    },
  
    einkauf: {
      tabLabel: "Einkauf",
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:2170/ctxtMMBE-INFLA", id: "M0:46:1:2B261:1::1:22", name: "Inflatbare Ware", dept: "BUPA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:2170/ctxtMMBE-BKLAS", id: "M0:46:1:2B261:1::2:22", name: "Beschaffungsklasse", dept: "BUPA" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP07/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2171/ctxtMMBE-DISPR", id: "M0:46:1:2B261:2::1:22", name: "Dispositive Merkmale", dept: "BUPA" }
      ]
    },
  
    lagerung: {
      tabLabel: "Lagerung",
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB1:SAPLMGD1:2180/ctxtMMLA-LAGST", id: "M0:46:1:2B262:1::1:22", name: "Lagerstelle", dept: "AVOR" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP08/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2181/ctxtMMLA-LAGER", id: "M0:46:1:2B262:2::1:22", name: "Lager", dept: "AVOR" }
      ]
    }
  
  ,
  
    zusatzdaten: {
      tabLabel: "Zusatzdaten",
      tabpSP: null,
      fields: [
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpZU01/ssubTABFRA1:SAPLMGMM:2110/subSUB2:SAPLMGD1:8000/tblSAPLMGD1TC_KTXT/ctxtSKTEXT-SPRAS[0,0]", id: "zusatz[1,1]_c", name: "Sprache Zeile 1 (DE)", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpZU01/ssubTABFRA1:SAPLMGMM:2110/subSUB2:SAPLMGD1:8000/tblSAPLMGD1TC_KTXT/txtSKTEXT-MAKTX[1,0]",  id: "zusatz[1,2]_c", name: "Kurztext DE", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpZU01/ssubTABFRA1:SAPLMGMM:2110/subSUB2:SAPLMGD1:8000/tblSAPLMGD1TC_KTXT/ctxtSKTEXT-SPRAS[0,1]", id: "zusatz[2,1]_c", name: "Sprache Zeile 2 (EN)", dept: "MDM" },
        { sapPath: "wnd[0]/usr/tabsTABSPR1/tabpZU01/ssubTABFRA1:SAPLMGMM:2110/subSUB2:SAPLMGD1:8000/tblSAPLMGD1TC_KTXT/txtSKTEXT-MAKTX[1,1]",  id: "zusatz[2,2]_c", name: "Kurztext EN", dept: "MDM" }
      ]
    }
  
  };
  } // end __sapDeptDataLoaded guard
// ============================================================
// SAP Wizard – validation-rules.js
// ============================================================

var VALIDATION_RULES = [

  {
    id: "R001",
    description: "Wenn MSTAE=40, muss MSTAV=20 sein",
    type: "if-then",
    severity: "error",
    condition: {
      sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MSTAE",
      id:      "M0:46:1:2B256:2::5:22",
      name:    "Werksübergr. Materialstatus (MSTAE)",
      operator: "eq",
      value:    "40"
    },
    check: {
      sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-MSTAV",
      id:      "M0:46:1:2B259:2::4:22",
      name:    "VTL-überg. Status (MSTAV)",
      operator: "eq",
      value:    "20",
      message:  "MSTAE ist 40 -> MSTAV muss 20 sein, ist aber: {actual}"
    }
  },

  {
    id: "R002",
    description: "Wenn MSTAE=40 und MSTAV=20, muss BESKZ=F sein",
    type: "if-then",
    severity: "error",
    conditions: [
      {
        sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MSTAE",
        id:      "M0:46:1:2B256:2::5:22",
        name:    "Werksübergr. Materialstatus (MSTAE)",
        operator: "eq",
        value:    "40"
      },
      {
        sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-MSTAV",
        id:      "M0:46:1:2B259:2::4:22",
        name:    "VTL-überg. Status (MSTAV)",
        operator: "eq",
        value:    "20"
      }
    ],
    check: {
      sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-BESKZ",
      id:      "M0:46:1:2B269:2::1:23",
      name:    "Beschaffungsart (BESKZ)",
      operator: "eq",
      value:    "F",
      message:  "MSTAE=40 und MSTAV=20 -> BESKZ muss F sein, ist aber: {actual}"
    }
  },

  {
    id: "R003",
    description: "Wenn MSTAE=40 und MSTAV=20 und BESKZ=F, muss VRMOD=2 sein",
    type: "if-then",
    severity: "error",
    conditions: [
      {
        sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP01/ssubTABFRA1:SAPLMGMM:2004/subSUB2:SAPLMGD1:2001/ctxtMARA-MSTAE",
        id:      "M0:46:1:2B256:2::5:22",
        name:    "Werksübergr. Materialstatus (MSTAE)",
        operator: "eq",
        value:    "40"
      },
      {
        sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP04/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2158/ctxtMARA-MSTAV",
        id:      "M0:46:1:2B259:2::4:22",
        name:    "VTL-überg. Status (MSTAV)",
        operator: "eq",
        value:    "20"
      },
      {
        sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP14/ssubTABFRA1:SAPLMGMM:2000/subSUB2:SAPLMGD1:2484/ctxtMARC-BESKZ",
        id:      "M0:46:1:2B269:2::1:23",
        name:    "Beschaffungsart (BESKZ)",
        operator: "eq",
        value:    "F"
      }
    ],
    check: {
      sapPath: "wnd[0]/usr/tabsTABSPR1/tabpSP15/ssubTABFRA1:SAPLMGMM:2000/subSUB3:SAPLMGD1:2492/ctxtMARC-VRMOD",
      id:      "M0:46:1:2B270:3::2:23",
      name:    "Verrechnungsmodus (VRMOD)",
      operator: "eq",
      value:    "2",
      message:  "MSTAE=40, MSTAV=20, BESKZ=F -> VRMOD muss 2 sein, ist aber: {actual}"
    }
  }

];
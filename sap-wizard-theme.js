// ═══════════════════════════════════════════════════════════════ (v5.0)
//  SAP WIZARD — Theme Switcher
//  Datei: sap-wizard-theme.js
//  Lädt nach content.js — wartet bis Overlay existiert, dann
//  fügt Palette-Button in den staticHeader ein.
//  Theme wird in localStorage gespeichert (sapWizardTheme).
// ═══════════════════════════════════════════════════════════════

(function () {
  "use strict";

  // ── Theme-Definitionen ────────────────────────────────────────
  var THEMES = {
    wandalf: {
      name: "Wandalf",
      dot: "#1a2e55",
      accent: "#7ec8ff",
      vars: {
        "--swt-bg":         "#0d1b2a",
        "--swt-header":     "#0e2040",
        "--swt-border":     "rgba(59,139,245,0.35)",
        "--swt-accent":     "#7ec8ff",
        "--swt-text":       "#ddeeff",
        "--swt-sub":        "#6a98bc",
        "--swt-section":    "#7ec8ff",
        "--swt-footer":     "#0e2040",
        "--swt-item-hover": "rgba(59,139,245,0.08)",
        "--swt-item-active":"rgba(26,58,106,0.85)",
        "--swt-icon-bg":    "rgba(59,139,245,0.18)",
        "--swt-icon-color": "#5aaeff",
        "--swt-progress":   "#3B8BF5",
        "--swt-sap-bg":     "",
        "--swt-sap-nav":    "",
        "--swt-sap-sidebar":"",
      }
    },
    matrix: {
      name: "Matrix",
      dot: "#0a1a0a",
      accent: "#00ff41",
      vars: {
        "--swt-bg":         "#0a0a0a",
        "--swt-header":     "#0a1a0a",
        "--swt-border":     "rgba(0,255,65,0.3)",
        "--swt-accent":     "#00ff41",
        "--swt-text":       "#00cc33",
        "--swt-sub":        "#007722",
        "--swt-section":    "#00ff41",
        "--swt-footer":     "#0a1a0a",
        "--swt-item-hover": "rgba(0,255,65,0.08)",
        "--swt-item-active":"rgba(0,60,0,0.85)",
        "--swt-icon-bg":    "rgba(0,255,65,0.15)",
        "--swt-icon-color": "#00ff41",
        "--swt-progress":   "#00aa22",
        "--swt-sap-bg":     "#0d0208",
        "--swt-sap-nav":    "#050105",
        "--swt-sap-sidebar":"#080510",
      }
    },
    cyberpunk: {
      name: "Cyberpunk",
      dot: "#12002a",
      accent: "#00fff9",
      vars: {
        "--swt-bg":         "#0a0014",
        "--swt-header":     "#12002a",
        "--swt-border":     "rgba(0,255,249,0.3)",
        "--swt-accent":     "#00fff9",
        "--swt-text":       "#cc88ff",
        "--swt-sub":        "#6633aa",
        "--swt-section":    "#00fff9",
        "--swt-footer":     "#12002a",
        "--swt-item-hover": "rgba(0,255,249,0.08)",
        "--swt-item-active":"rgba(40,0,80,0.85)",
        "--swt-icon-bg":    "rgba(0,255,249,0.15)",
        "--swt-icon-color": "#00fff9",
        "--swt-progress":   "#ff00c8",
        "--swt-sap-bg":     "#0a0014",
        "--swt-sap-nav":    "#06000d",
        "--swt-sap-sidebar":"#0d0020",
      }
    },
    nordic: {
      name: "Nordic",
      dot: "#3b4252",
      accent: "#88c0d0",
      vars: {
        "--swt-bg":         "#2e3440",
        "--swt-header":     "#3b4252",
        "--swt-border":     "rgba(136,192,208,0.3)",
        "--swt-accent":     "#88c0d0",
        "--swt-text":       "#eceff4",
        "--swt-sub":        "#9099aa",
        "--swt-section":    "#88c0d0",
        "--swt-footer":     "#3b4252",
        "--swt-item-hover": "rgba(136,192,208,0.08)",
        "--swt-item-active":"rgba(59,66,82,0.9)",
        "--swt-icon-bg":    "rgba(136,192,208,0.15)",
        "--swt-icon-color": "#88c0d0",
        "--swt-progress":   "#5e81ac",
        "--swt-sap-bg":     "#2e3440",
        "--swt-sap-nav":    "#272c38",
        "--swt-sap-sidebar":"#2a2f3b",
      }
    },
    sakura: {
      name: "Sakura",
      dot: "#2d1020",
      accent: "#ffb7c5",
      vars: {
        "--swt-bg":         "#1a0a12",
        "--swt-header":     "#2d1020",
        "--swt-border":     "rgba(255,183,197,0.3)",
        "--swt-accent":     "#ffb7c5",
        "--swt-text":       "#ffddea",
        "--swt-sub":        "#994466",
        "--swt-section":    "#ffb7c5",
        "--swt-footer":     "#2d1020",
        "--swt-item-hover": "rgba(255,107,157,0.08)",
        "--swt-item-active":"rgba(45,16,32,0.9)",
        "--swt-icon-bg":    "rgba(255,183,197,0.15)",
        "--swt-icon-color": "#ffb7c5",
        "--swt-progress":   "#ff6b9d",
        "--swt-sap-bg":     "#1a0a12",
        "--swt-sap-nav":    "#120810",
        "--swt-sap-sidebar":"#1a0a14",
      }
    },
    gold: {
      name: "Gold",
      dot: "#1a1400",
      accent: "#ffd700",
      vars: {
        "--swt-bg":         "#0d0a00",
        "--swt-header":     "#1a1400",
        "--swt-border":     "rgba(255,215,0,0.3)",
        "--swt-accent":     "#ffd700",
        "--swt-text":       "#ffd700",
        "--swt-sub":        "#886600",
        "--swt-section":    "#ffd700",
        "--swt-footer":     "#1a1400",
        "--swt-item-hover": "rgba(255,215,0,0.08)",
        "--swt-item-active":"rgba(26,20,0,0.9)",
        "--swt-icon-bg":    "rgba(255,215,0,0.15)",
        "--swt-icon-color": "#ffd700",
        "--swt-progress":   "#b8860b",
        "--swt-sap-bg":     "#0d0a00",
        "--swt-sap-nav":    "#080600",
        "--swt-sap-sidebar":"#100c00",
      }
    },
    hacker: {
      name: "Hacker",
      dot: "#111111",
      accent: "#39ff14",
      vars: {
        "--swt-bg":         "#0a0a0a",
        "--swt-header":     "#111111",
        "--swt-border":     "rgba(57,255,20,0.3)",
        "--swt-accent":     "#39ff14",
        "--swt-text":       "#33dd11",
        "--swt-sub":        "#227700",
        "--swt-section":    "#39ff14",
        "--swt-footer":     "#111111",
        "--swt-item-hover": "rgba(57,255,20,0.08)",
        "--swt-item-active":"rgba(10,20,10,0.9)",
        "--swt-icon-bg":    "rgba(57,255,20,0.12)",
        "--swt-icon-color": "#39ff14",
        "--swt-progress":   "#007700",
        "--swt-sap-bg":     "#0a0a0a",
        "--swt-sap-nav":    "#050505",
        "--swt-sap-sidebar":"#0d0d0d",
      }
    },
    vaporwave: {
      name: "Vaporwave",
      dot: "#2d0a5e",
      accent: "#ff71ce",
      vars: {
        "--swt-bg":         "#1a0533",
        "--swt-header":     "#2d0a5e",
        "--swt-border":     "rgba(255,113,206,0.3)",
        "--swt-accent":     "#ff71ce",
        "--swt-text":       "#ffffff",
        "--swt-sub":        "#9966cc",
        "--swt-section":    "#ff71ce",
        "--swt-footer":     "#2d0a5e",
        "--swt-item-hover": "rgba(255,113,206,0.08)",
        "--swt-item-active":"rgba(45,10,94,0.9)",
        "--swt-icon-bg":    "rgba(255,113,206,0.15)",
        "--swt-icon-color": "#ff71ce",
        "--swt-progress":   "#01cdfe",
        "--swt-sap-bg":     "#1a0533",
        "--swt-sap-nav":    "#120328",
        "--swt-sap-sidebar":"#1f0640",
      }
    },
    solarized: {
      name: "Solarized",
      dot: "#073642",
      accent: "#268bd2",
      vars: {
        "--swt-bg":         "#002b36",
        "--swt-header":     "#073642",
        "--swt-border":     "rgba(38,139,210,0.3)",
        "--swt-accent":     "#268bd2",
        "--swt-text":       "#839496",
        "--swt-sub":        "#586e75",
        "--swt-section":    "#268bd2",
        "--swt-footer":     "#073642",
        "--swt-item-hover": "rgba(38,139,210,0.08)",
        "--swt-item-active":"rgba(7,54,66,0.9)",
        "--swt-icon-bg":    "rgba(38,139,210,0.15)",
        "--swt-icon-color": "#268bd2",
        "--swt-progress":   "#859900",
        "--swt-sap-bg":     "#002b36",
        "--swt-sap-nav":    "#00212b",
        "--swt-sap-sidebar":"#003540",
      }
    },
    iphone: {
      name: "iPhone OG",
      dot: "#1c1c1e",
      accent: "#0a84ff",
      vars: {
        "--swt-bg":         "#1c1c1e",
        "--swt-header":     "#2c2c2e",
        "--swt-border":     "rgba(10,132,255,0.3)",
        "--swt-accent":     "#0a84ff",
        "--swt-text":       "#ffffff",
        "--swt-sub":        "#8e8e93",
        "--swt-section":    "#0a84ff",
        "--swt-footer":     "#2c2c2e",
        "--swt-item-hover": "rgba(10,132,255,0.08)",
        "--swt-item-active":"rgba(44,44,46,0.9)",
        "--swt-icon-bg":    "rgba(10,132,255,0.15)",
        "--swt-icon-color": "#0a84ff",
        "--swt-progress":   "#0a84ff",
        "--swt-sap-bg":     "#1c1c1e",
        "--swt-sap-nav":    "#111113",
        "--swt-sap-sidebar":"#2c2c2e",
      }
    },
    minecraft: {
      name: "Minecraft",
      dot: "#5c4033",
      accent: "#fcfc00",
      vars: {
        "--swt-bg":         "#1a1a2e",
        "--swt-header":     "#5c4033",
        "--swt-border":     "rgba(252,252,0,0.3)",
        "--swt-accent":     "#fcfc00",
        "--swt-text":       "#ffffff",
        "--swt-sub":        "#aaaaaa",
        "--swt-section":    "#fcfc00",
        "--swt-footer":     "#5c4033",
        "--swt-item-hover": "rgba(252,252,0,0.08)",
        "--swt-item-active":"rgba(92,64,51,0.9)",
        "--swt-icon-bg":    "rgba(252,252,0,0.12)",
        "--swt-icon-color": "#fcfc00",
        "--swt-progress":   "#567d46",
        "--swt-sap-bg":     "#1a1a2e",
        "--swt-sap-nav":    "#111120",
        "--swt-sap-sidebar":"#16213e",
      }
    },
    win95: {
      name: "Win 95",
      dot: "#000080",
      accent: "#ffffff",
      vars: {
        "--swt-bg":         "#c0c0c0",
        "--swt-header":     "#000080",
        "--swt-border":     "rgba(0,0,0,0.5)",
        "--swt-accent":     "#ffffff",
        "--swt-text":       "#000000",
        "--swt-sub":        "#444444",
        "--swt-section":    "#000080",
        "--swt-footer":     "#c0c0c0",
        "--swt-item-hover": "rgba(0,0,128,0.08)",
        "--swt-item-active":"rgba(0,0,128,0.15)",
        "--swt-icon-bg":    "rgba(0,0,128,0.12)",
        "--swt-icon-color": "#000080",
        "--swt-progress":   "#000080",
        "--swt-sap-bg":     "#c0c0c0",
        "--swt-sap-nav":    "#c0c0c0",
        "--swt-sap-sidebar":"#c0c0c0",
      }
    }
  };

  var STORAGE_KEY = "sapWizardTheme";
  var currentTheme = "wandalf";
  var popupOpen = false;
  var popupEl = null;

  // ── CSS-Variablen in Overlay-Root setzen ─────────────────────
  function applyThemeToOverlay(themeId) {
    var overlay = document.getElementById("guideOverlay");
    if (!overlay) return;
    var t = THEMES[themeId];
    if (!t) return;

    // Overlay-Farben via CSS-Variablen
    Object.keys(t.vars).forEach(function (k) {
      overlay.style.setProperty(k, t.vars[k]);
    });

    // Direkte Stil-Overrides für Elemente die hardcoded Farben haben
    overlay.style.background = t.vars["--swt-bg"];
    overlay.style.borderColor = t.vars["--swt-border"];

    // Header
    var header = overlay.querySelector(".sapWizardStaticHeader");
    if (header) {
      header.style.background = t.vars["--swt-header"];
      header.style.borderBottomColor = t.vars["--swt-border"];
    }

    // Titel-Text
    var appName = overlay.querySelector(".sapWizardStaticHeader [style*='SAP Wizard'], .sapWizardStaticHeader div div");
    // Suche nach dem appName div direkt
    var titleEls = overlay.querySelectorAll(".sapWizardStaticHeader div");
    titleEls.forEach(function (el) {
      if (el.textContent.trim() === "SAP Wizard") {
        el.style.color = t.vars["--swt-accent"];
      }
      if (el.textContent.trim().indexOf("MDM Automation") === 0) {
        el.style.color = t.vars["--swt-sub"];
      }
    });

    // Footer
    var footer = overlay.querySelector(".sw-footer");
    if (footer) {
      footer.style.background = t.vars["--swt-footer"];
      footer.style.borderTopColor = t.vars["--swt-border"];
    }

    // Section-Labels
    overlay.querySelectorAll(".sw-section").forEach(function (el) {
      el.style.color = t.vars["--swt-section"];
      el.style.borderTopColor = t.vars["--swt-border"];
    });

    // Progress bar
    var progressFill = document.getElementById("wizardProgressBar");
    if (progressFill) progressFill.style.background = t.vars["--swt-progress"];

    // SAP-Hintergrund (iframe Body)
    applySapBackground(themeId);

    // Palette-Button Farbe updaten
    var btn = document.getElementById("swThemePaletteBtn");
    if (btn) btn.style.color = t.vars["--swt-accent"];
  }

  // ── SAP-Seite einfärben ──────────────────────────────────────
  function applySapBackground(themeId) {
    var t = THEMES[themeId];
    if (!t || !t.vars["--swt-sap-bg"]) {
      // Wandalf: kein SAP-Theming, original lassen
      removeSapThemeStyle();
      return;
    }
    var styleId = "sapWizardThemeInjected";
    var existing = document.getElementById(styleId);
    if (existing) existing.remove();

    var style = document.createElement("style");
    style.id = styleId;
    style.textContent = [
      "body, .urStretchable, .urRootPanel { background: " + t.vars["--swt-sap-bg"] + " !important; }",
      ".urShellHolder, .urShell { background: " + t.vars["--swt-sap-nav"] + " !important; }",
      ".urShellHdr, .urMnuBar, .sapUiUfdShellBrand, .sapUiUfdShellBranding { background: " + t.vars["--swt-header"] + " !important; }",
      ".sapUiUfdShellBranding *, .urShellHdr * { color: " + t.vars["--swt-accent"] + " !important; }",
      ".sapUiSidePanel, .sapUiSidePanelContent { background: " + t.vars["--swt-sap-sidebar"] + " !important; }",
      ".urPWWorkspace, .urPWMain { background: " + t.vars["--swt-sap-bg"] + " !important; }",
    ].join("\n");
    document.head.appendChild(style);
  }

  function removeSapThemeStyle() {
    var el = document.getElementById("sapWizardThemeInjected");
    if (el) el.remove();
  }

  // ── Palette-Popup bauen ──────────────────────────────────────
  function buildPopup() {
    if (popupEl) { popupEl.remove(); popupEl = null; }

    popupEl = document.createElement("div");
    popupEl.id = "swThemePopup";
    Object.assign(popupEl.style, {
      position: "absolute",
      top: "44px",
      right: "8px",
      zIndex: "2147483648",
      background: "#0a1628",
      border: "1px solid rgba(59,139,245,0.4)",
      borderRadius: "10px",
      padding: "10px",
      display: "grid",
      gridTemplateColumns: "repeat(6, 1fr)",
      gap: "6px",
      width: "188px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.7)"
    });

    Object.keys(THEMES).forEach(function (id) {
      var t = THEMES[id];
      var col = document.createElement("div");
      col.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;";

      var dot = document.createElement("div");
      dot.style.cssText = "width:22px;height:22px;border-radius:50%;border:2px solid transparent;transition:transform .1s,border-color .1s;";
      dot.style.background = t.dot;
      dot.title = t.name;
      if (id === currentTheme) dot.style.borderColor = t.accent;

      var lbl = document.createElement("div");
      lbl.style.cssText = "font-size:7px;color:#5a8ab0;text-align:center;line-height:1.2;max-width:28px;overflow:hidden;white-space:nowrap;";
      lbl.textContent = t.name;

      dot.addEventListener("mouseenter", function () {
        dot.style.transform = "scale(1.2)";
      });
      dot.addEventListener("mouseleave", function () {
        dot.style.transform = "scale(1)";
      });
      dot.addEventListener("click", function (e) {
        e.stopPropagation();
        selectTheme(id);
        closePopup();
      });

      col.appendChild(dot);
      col.appendChild(lbl);
      popupEl.appendChild(col);
    });

    // In Overlay einhängen (relativ zum Header)
    var overlay = document.getElementById("guideOverlay");
    if (overlay) {
      overlay.style.overflow = "visible";
      var header = overlay.querySelector(".sapWizardStaticHeader");
      if (header) {
        header.style.position = "relative";
        header.appendChild(popupEl);
      }
    }
  }

  function closePopup() {
    if (popupEl) { popupEl.remove(); popupEl = null; }
    popupOpen = false;
  }

  function togglePopup() {
    if (popupOpen) {
      closePopup();
    } else {
      popupOpen = true;
      buildPopup();
    }
  }

  // ── Theme wählen & speichern ─────────────────────────────────
  function selectTheme(id) {
    if (!THEMES[id]) return;
    currentTheme = id;
    localStorage.setItem(STORAGE_KEY, id);
    applyThemeToOverlay(id);
  }

  // ── Palette-Button in Header einbauen ────────────────────────
  function injectPaletteButton() {
    var overlay = document.getElementById("guideOverlay");
    if (!overlay) return;
    if (document.getElementById("swThemePaletteBtn")) return;

    var header = overlay.querySelector(".sapWizardStaticHeader");
    if (!header) return;

    var btn = document.createElement("div");
    btn.id = "swThemePaletteBtn";
    btn.title = "Theme wählen";
    btn.innerHTML = "&#9681;";
    Object.assign(btn.style, {
      width: "28px",
      height: "28px",
      borderRadius: "6px",
      border: "1px solid rgba(126,200,255,0.25)",
      background: "rgba(126,200,255,0.08)",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "16px",
      color: "#7ec8ff",
      flexShrink: "0",
      userSelect: "none",
      transition: "background .15s",
      marginLeft: "auto"
    });

    btn.addEventListener("mouseenter", function () {
      btn.style.background = "rgba(126,200,255,0.2)";
    });
    btn.addEventListener("mouseleave", function () {
      btn.style.background = "rgba(126,200,255,0.08)";
    });
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      togglePopup();
    });

    header.appendChild(btn);

    // Klick ausserhalb → Popup schliessen
    document.addEventListener("click", function (e) {
      if (popupOpen && popupEl && !popupEl.contains(e.target) && e.target !== btn) {
        closePopup();
      }
    });
  }

  // ── Initialisierung ──────────────────────────────────────────
  function init() {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved && THEMES[saved]) currentTheme = saved;

    // Warten bis Overlay existiert
    var tries = 0;
    var interval = setInterval(function () {
      tries++;
      var overlay = document.getElementById("guideOverlay");
      if (overlay) {
        clearInterval(interval);
        injectPaletteButton();
        if (currentTheme !== "wandalf") {
          applyThemeToOverlay(currentTheme);
        }
      }
      if (tries > 100) clearInterval(interval); // max 10s
    }, 100);
  }

  init();

})();

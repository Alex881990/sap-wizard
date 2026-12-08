// ============================================================
// SAP Wizard – sap-wizard-edit.js (v5.0)
// Tab-Navigation + Zusatzdaten-Schreibfunktion
// ============================================================

(function () {
  "use strict";
  if (window.__sapEditLoaded) return;
  window.__sapEditLoaded = true;

  var TAB_MAP = {
    "tabpSP01": "M0:46:1::0:0-title",
    "tabpSP02": "M0:46:1::0:1-title",
    "tabpSP04": "M0:46:1::0:3-title",
    "tabpSP05": "M0:46:1::0:4-title",
    "tabpSP06": "M0:46:1::0:5-title",
    "tabpSP13": "M0:46:1::0:12-title",
    "tabpSP14": "M0:46:1::0:13-title",
    "tabpSP15": "M0:46:1::0:14-title",
    "tabpSP17": "M0:46:1::0:16-title",
    "tabpSP26": "M0:46:1::0:25-title",
    "tabpSP27": "M0:46:1::0:26-title"
  };

  var TAB_LABELS = {
    "tabpSP01": "Grunddaten 1",
    "tabpSP02": "Grunddaten 2",
    "tabpSP04": "Klassifizierung",
    "tabpSP05": "Vertrieb: VerkOrg 1",
    "tabpSP06": "Vertrieb: VerkOrg 2",
    "tabpSP13": "Vertrieb: allg./Werk",
    "tabpSP14": "Erw. SPP: Grunddaten",
    "tabpSP15": "Intl Trade: Export",
    "tabpSP17": "Vertriebstext",
    "tabpSP26": "Disposition 1",
    "tabpSP27": "Disposition 2"
  };

  // ── Hilfsfunktionen ──────────────────────────────────────────

  function findById(id) {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try { var el = iframes[i].contentDocument.getElementById(id); if (el) return el; } catch(e) {}
    }
    return document.getElementById(id);
  }

  function extractTabSP(sapPath) {
    if (!sapPath) return null;
    var m = sapPath.match(/(tabp(?:SP|ZU)\d+)/);
    return m ? m[1] : null;
  }

  function isZusatzdatenField(fieldId) {
    return !!(fieldId && /\[\d+,\d+\]_c$/.test(fieldId));
  }

  function getSapPathForField(fieldId) {
    if (!fieldId) return null;
    if (window.SAPValidation && window.SAPValidation.lastResults) {
      var found = null;
      window.SAPValidation.lastResults.forEach(function(r) {
        [r].concat(r.extraViolations || []).forEach(function(v) {
          if (v.checkField && v.checkField.id === fieldId && v.checkField.sapPath) found = v.checkField.sapPath;
        });
      });
      if (found) return found;
    }
    if (typeof DEPT_FIELDS !== "undefined") {
      var found2 = null;
      Object.keys(DEPT_FIELDS).forEach(function(dept) {
        (DEPT_FIELDS[dept].fields || []).forEach(function(f) {
          if (f.id === fieldId && f.sapPath) found2 = f.sapPath;
        });
      });
      if (found2) return found2;
    }
    return null;
  }

  // ── Zusatzdaten: Hilfsfunktionen ─────────────────────────────

  function isInZusatzdaten() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var all = iframes[i].contentDocument.querySelectorAll("input, span, td");
        for (var j = 0; j < all.length; j++) {
          var id = all[j].id || "";
          if (id.indexOf("[1,2]_c") !== -1 && id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) return true;
        }
      } catch(e) {}
    }
    return false;
  }

  function getZusatzdatenBtn() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try { var el = iframes[i].contentDocument.getElementById("M0:48::btn[30]"); if (el) return el; } catch(e) {}
    }
    return null;
  }

  function getHauptdatenBtn() {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try { var el = iframes[i].contentDocument.getElementById("M0:48::btn[27]"); if (el) return el; } catch(e) {}
    }
    return null;
  }

  // Zeile in Zusatzdaten anklicken damit Input-Feld aktiviert wird
  function clickZusatzdatenCell(rowcol, cb) {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var all = iframes[i].contentDocument.querySelectorAll("input, td, span");
        for (var j = 0; j < all.length; j++) {
          var id = all[j].id || "";
          if (id.indexOf(rowcol) !== -1 && id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) {
            all[j].click();
            setTimeout(cb, 500); return;
          }
        }
      } catch(e) {}
    }
    setTimeout(cb, 200);
  }

  // Zusatzdaten öffnen und warten bis Tabelle geladen
  function enterZusatzdaten(cb) {
    if (isInZusatzdaten()) { cb(); return; }
    var btn = getZusatzdatenBtn();
    if (!btn) { console.warn("SAP Edit: Zusatzdaten-Button nicht gefunden"); cb(); return; }
    btn.click();
    var elapsed = 0;
    function check() {
      if (isInZusatzdaten()) { setTimeout(cb, 300); return; }
      elapsed += 300;
      if (elapsed >= 6000) { console.warn("SAP Edit: Zusatzdaten Timeout"); cb(); return; }
      setTimeout(check, 300);
    }
    setTimeout(check, 600);
  }

  // Zurück zur Hauptansicht
  function leaveZusatzdaten(cb) {
    var btn = getHauptdatenBtn();
    if (btn) btn.click();
    setTimeout(cb, 600);
  }

  // ── Zusatzdaten-Feld schreiben ───────────────────────────────
  // fieldId z.B. "zusatz[2,2]_c" oder direkt "[2,2]_c"
  // Ablauf: enterZusatzdaten → Zeile anklicken → Input warten → schreiben → leaveZusatzdaten
  function writeZusatzdatenField(fieldId, newValue, statusCallback, resolve) {
    var match = fieldId.match(/\[(\d+),(\d+)\]_c$/);
    if (!match) { resolve(false); return; }
    var row = match[1];
    var col = match[2];
    var rowcol = "[" + row + "," + col + "]_c";

    if (typeof statusCallback === "function") statusCallback("⏳ Öffne Zusatzdaten…");

    enterZusatzdaten(function() {
      if (typeof statusCallback === "function") statusCallback("⏳ Aktiviere Zeile " + row + "…");

      clickZusatzdatenCell(rowcol, function() {
        // Pollen bis Input nicht mehr readonly ist (SAP aktiviert das nach Klick)
        var waited = 0;
        function waitForInput() {
          var iframes = document.querySelectorAll("iframe");
          for (var i = 0; i < iframes.length; i++) {
            try {
              var inputs = iframes[i].contentDocument.querySelectorAll("input");
              for (var j = 0; j < inputs.length; j++) {
                var id = inputs[j].id || "";
                if (id.indexOf(rowcol) !== -1 && id.indexOf("-r") === -1 && id.indexOf("-aria") === -1) {
                  var inp = inputs[j];
                  // Noch readonly? Weiter warten
                  if (inp.readOnly || inp.disabled) {
                    waited += 150;
                    if (waited >= 3000) {
                      console.warn("SAP Edit: Input bleibt readonly:", id);
                      leaveZusatzdaten(function() { resolve(false); });
                      return;
                    }
                    setTimeout(waitForInput, 150);
                    return;
                  }
                  // Schreibbar – jetzt schreiben
                  if (typeof statusCallback === "function") statusCallback("⏳ Schreibe Textfeld…");
                  inp.focus();
                  inp.click();

                  // Alles selektieren und löschen
                  inp.select();
                  inp.dispatchEvent(new KeyboardEvent("keydown", { key: "a", ctrlKey: true, bubbles: true }));

                  // Wert direkt setzen + Paste-Event simulieren (SAP-kompatibel)
                  var nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
                  if (nativeSetter && nativeSetter.set) {
                    try { nativeSetter.set.call(inp, newValue); } catch(e) { inp.value = newValue; }
                  } else { inp.value = newValue; }

                  // Paste-Event (triggert SAP's eigenen Change-Handler)
                  try {
                    var pasteEvent = new ClipboardEvent("paste", {
                      bubbles: true, cancelable: true,
                      clipboardData: new DataTransfer()
                    });
                    pasteEvent.clipboardData.setData("text/plain", newValue);
                    inp.dispatchEvent(pasteEvent);
                  } catch(e) {}

                  inp.dispatchEvent(new Event("input",  { bubbles: true }));
                  inp.dispatchEvent(new Event("change", { bubbles: true }));
                  inp.dispatchEvent(new Event("blur",   { bubbles: true }));
                  // Enter senden damit SAP den Wert intern übernimmt
                  inp.dispatchEvent(new KeyboardEvent("keydown",  { key: "Enter", keyCode: 13, bubbles: true, cancelable: true }));
                  inp.dispatchEvent(new KeyboardEvent("keypress", { key: "Enter", keyCode: 13, bubbles: true, cancelable: true }));
                  inp.dispatchEvent(new KeyboardEvent("keyup",    { key: "Enter", keyCode: 13, bubbles: true }));

                            setTimeout(function() {
                    leaveZusatzdaten(function() { resolve(true); });
                  }, 400);
                  return;
                }
              }
            } catch(e) {}
          }
          // Input noch nicht im DOM
          waited += 150;
          if (waited >= 3000) {
            console.warn("SAP Edit: Zusatzdaten-Input nicht gefunden:", rowcol);
            leaveZusatzdaten(function() { resolve(false); });
            return;
          }
          setTimeout(waitForInput, 150);
        }
        setTimeout(waitForInput, 300);
      });
    });
  }

  // ── Normaler Tab navigieren + warten ────────────────────────
  function navigateToTab(tabsp, fieldId, callback) {
    // Feld schon aktiv?
    var iframes = document.querySelectorAll("iframe");
    for (var ii = 0; ii < iframes.length; ii++) {
      try {
        var existing = iframes[ii].contentDocument.getElementById(fieldId);
        if (existing) {
          var inp = (existing.tagName === "INPUT" || existing.tagName === "SELECT") ? existing : existing.querySelector("input");
          if (inp && !inp.readOnly && !inp.disabled) { callback(); return; }
        }
      } catch(e) {}
    }
    var tabId = TAB_MAP[tabsp];
    if (!tabId) { callback(); return; }
    var tabEl = findById(tabId);
    if (!tabEl) { callback(); return; }
    tabEl.click();
    var elapsed = 0;
    function check() {
      var frames = document.querySelectorAll("iframe");
      for (var i = 0; i < frames.length; i++) {
        try {
          if (frames[i].contentDocument.getElementById(fieldId)) { setTimeout(callback, 200); return; }
        } catch(e) {}
      }
      elapsed += 200;
      if (elapsed >= 5000) { callback(); return; }
      setTimeout(check, 200);
    }
    setTimeout(check, 300);
  }

  // ── Feld schreiben (normaler Tab) ────────────────────────────
  function writeFieldValue(fieldId, newValue) {
    var iframes = document.querySelectorAll("iframe");
    for (var i = 0; i < iframes.length; i++) {
      try {
        var doc = iframes[i].contentDocument;
        if (!doc) continue;
        var el = doc.getElementById(fieldId);
        if (!el) continue;
        var input = (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA")
          ? el : el.querySelector("input, select, textarea");
        if (!input) continue;
        if (input.readOnly || input.disabled) return false;
        input.focus();
        var nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
        if (nativeSetter && nativeSetter.set) {
          try { nativeSetter.set.call(input, newValue); } catch(e) { input.value = newValue; }
        } else { input.value = newValue; }
        ["input", "change", "keyup", "blur"].forEach(function(t) {
          input.dispatchEvent(new Event(t, { bubbles: true, cancelable: true }));
        });
        ["keydown", "keypress", "keyup"].forEach(function(t) {
          input.dispatchEvent(new KeyboardEvent(t, { key: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
        });
        return true;
      } catch(e) {}
    }
    return false;
  }

  // ── Haupt-Write-Dispatcher ───────────────────────────────────
  // Erkennt automatisch ob Zusatzdaten oder normaler Tab
  function navigateAndWrite(fieldId, newValue, statusCallback) {
    return new Promise(function(resolve) {
      if (isZusatzdatenField(fieldId)) {
        // Zusatzdaten-Flow
        writeZusatzdatenField(fieldId, newValue, statusCallback, resolve);
      } else {
        // Normaler Tab-Flow
        var sapPath = getSapPathForField(fieldId);
        var tabsp   = extractTabSP(sapPath) || "tabpSP01";
        if (typeof statusCallback === "function") {
          statusCallback("⏳ Navigiere zu " + (TAB_LABELS[tabsp] || tabsp) + "…");
        }
        navigateToTab(tabsp, fieldId, function() {
          if (typeof statusCallback === "function") statusCallback("⏳ Schreibe Feld…");
          setTimeout(function() { resolve(writeFieldValue(fieldId, newValue)); }, 300);
        });
      }
    });
  }

  // ── Sichern ─────────────────────────────────────────────────
  function triggerSave() {
    var saveIds = ["M0:48::btn[11]", "M0:48::btn[0]", "WD0003", "WD0004"];
    var iframes = document.querySelectorAll("iframe");
    for (var s = 0; s < saveIds.length; s++) {
      for (var i = 0; i < iframes.length; i++) {
        try {
          var btn = iframes[i].contentDocument.getElementById(saveIds[s]);
          if (btn) { btn.click(); return true; }
        } catch(e) {}
      }
      var btn2 = document.getElementById(saveIds[s]);
      if (btn2) { btn2.click(); return true; }
    }
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true }));
    return false;
  }

  // ── Overlay ──────────────────────────────────────────────────
  function showEditOverlay(fieldId, fieldName, currentValue, onConfirm) {
    var old = document.getElementById("sapEditOverlay");
    if (old) old.remove();

    var isZusatz = isZusatzdatenField(fieldId);
    var sapPath  = getSapPathForField(fieldId);
    var tabsp    = extractTabSP(sapPath);

    var overlay = document.createElement("div");
    overlay.id = "sapEditOverlay";
    overlay.style.cssText = [
      "position:fixed","top:50%","left:50%",
      "transform:translate(-50%,-50%)",
      "z-index:2147483647",
      "background:linear-gradient(135deg,#0d1b2a,#0b1e38)",
      "border:1px solid rgba(79,195,247,0.4)",
      "border-radius:10px",
      "box-shadow:0 8px 40px rgba(0,0,0,0.7),0 0 20px rgba(79,195,247,0.1)",
      "padding:16px 18px","min-width:280px","max-width:380px",
      "font-family:system-ui,sans-serif","font-size:13px","color:#c8f5ed"
    ].join(";");

    // Header
    var hdr = document.createElement("div");
    hdr.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:10px";
    var title = document.createElement("div");
    title.style.cssText = "font-size:12px;font-weight:700;color:#4fc3f7;letter-spacing:0.04em;display:flex;align-items:center;gap:6px";
    title.appendChild(document.createTextNode("✏ Feld bearbeiten"));

    // Badge: Zusatzdaten oder Tab-Name
    var badgeText = isZusatz ? "Zusatzdaten" : (tabsp && TAB_LABELS[tabsp] ? TAB_LABELS[tabsp] : null);
    if (badgeText) {
      var badge = document.createElement("span");
      badge.style.cssText = "font-size:10px;background:rgba(79,195,247,0.12);border:1px solid rgba(79,195,247,0.25);border-radius:4px;padding:1px 6px;color:#4fc3f7;font-weight:400";
      badge.textContent = badgeText;
      title.appendChild(badge);
    }

    var closeBtn = document.createElement("button");
    closeBtn.textContent = "✕";
    closeBtn.style.cssText = "background:none;border:none;color:#555;cursor:pointer;font-size:15px;line-height:1;padding:0";
    closeBtn.onclick = function() { overlay.remove(); };
    hdr.appendChild(title); hdr.appendChild(closeBtn);

    var label = document.createElement("div");
    label.style.cssText = "font-size:11px;color:#6b7280;margin-bottom:6px";
    label.textContent = fieldName || fieldId;

    var input = document.createElement("input");
    input.type = "text";
    input.value = currentValue || "";
    input.style.cssText = [
      "width:100%","box-sizing:border-box","background:#0a1628",
      "border:1px solid rgba(79,195,247,0.35)","border-radius:6px",
      "color:#e2f8f5","font-size:13px","font-family:monospace",
      "padding:7px 10px","outline:none","margin-bottom:10px"
    ].join(";");
    input.onfocus = function() { this.style.borderColor = "rgba(79,195,247,0.8)"; };
    input.onblur  = function() { this.style.borderColor = "rgba(79,195,247,0.35)"; };

    var btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:8px;margin-top:2px";

    var confirmBtn = document.createElement("button");
    confirmBtn.textContent = "✓ Übernehmen & Sichern";
    confirmBtn.style.cssText = [
      "flex:1","background:linear-gradient(135deg,#0e7490,#0369a1)",
      "border:1px solid rgba(79,195,247,0.4)","border-radius:6px",
      "color:#e0f7fa","font-size:12px","font-weight:600",
      "padding:7px 10px","cursor:pointer"
    ].join(";");
    confirmBtn.onmouseenter = function() { this.style.background = "linear-gradient(135deg,#155e75,#1e40af)"; };
    confirmBtn.onmouseleave = function() { this.style.background = "linear-gradient(135deg,#0e7490,#0369a1)"; };

    var cancelBtn = document.createElement("button");
    cancelBtn.textContent = "Abbrechen";
    cancelBtn.style.cssText = "background:none;border:1px solid #374151;border-radius:6px;color:#6b7280;font-size:12px;padding:7px 10px;cursor:pointer";

    var status = document.createElement("div");
    status.style.cssText = "font-size:11px;color:#6b7280;margin-top:8px;min-height:16px;text-align:center";

    confirmBtn.onclick = function() {
      var newVal = input.value.trim();
      confirmBtn.disabled = true;
      cancelBtn.disabled  = true;
      navigateAndWrite(fieldId, newVal, function(msg) {
        status.textContent = msg;
        status.style.color = "#4fc3f7";
      }).then(function(ok) {
        if (ok) {
          status.textContent = "✓ Geschrieben. Sichere…";
          status.style.color = "#4ade80";
          setTimeout(function() {
            triggerSave();
            if (typeof onConfirm === "function") onConfirm(fieldId, newVal);
            setTimeout(function() { overlay.remove(); }, 1200);
          }, 400);
        } else {
          status.textContent = "✖ Feld nicht schreibbar. Bist du in MM02?";
          status.style.color = "#f87171";
          confirmBtn.disabled = false;
          cancelBtn.disabled  = false;
        }
      });
    };
    cancelBtn.onclick = function() { overlay.remove(); };
    input.addEventListener("keydown", function(e) {
      if (e.key === "Enter")  { e.preventDefault(); confirmBtn.click(); }
      if (e.key === "Escape") { overlay.remove(); }
    });

    btnRow.appendChild(confirmBtn); btnRow.appendChild(cancelBtn);
    overlay.appendChild(hdr);
    overlay.appendChild(label);
    overlay.appendChild(input);
    overlay.appendChild(btnRow);
    overlay.appendChild(status);
    document.body.appendChild(overlay);
    setTimeout(function() { input.focus(); input.select(); }, 50);
  }

  // ── Edit-Button ──────────────────────────────────────────────
  function attachEditButton(container, fieldId, fieldName, currentValue) {
    if (!fieldId || container.querySelector(".sapEditFieldBtn")) return;
    var btn = document.createElement("button");
    btn.className = "sapEditFieldBtn";
    btn.textContent = "✏";
    btn.title = "Feld direkt bearbeiten";
    btn.style.cssText = [
      "margin-left:6px","background:none",
      "border:1px solid rgba(79,195,247,0.3)",
      "border-radius:4px","color:#4fc3f7",
      "cursor:pointer","font-size:11px",
      "padding:1px 5px","vertical-align:middle",
      "opacity:0.7","transition:opacity 0.15s"
    ].join(";");
    btn.onmouseenter = function() { this.style.opacity = "1"; };
    btn.onmouseleave = function() { this.style.opacity = "0.7"; };
    btn.onclick = function(e) {
      e.stopPropagation();
      var liveVal = currentValue;
      if (window.SAPValidation && window.SAPValidation.cache &&
          window.SAPValidation.cache[fieldId] !== undefined) {
        liveVal = window.SAPValidation.cache[fieldId];
      }
      showEditOverlay(fieldId, fieldName, liveVal, function(id, newVal) {
        if (window.SAPValidation && window.SAPValidation.cache) window.SAPValidation.cache[id] = newVal;
        var valSpan = container.querySelector(".sapEditCurrentVal");
        if (valSpan) valSpan.textContent = newVal || "(leer)";
      });
    };
    container.appendChild(btn);
  }

  // ── MutationObserver ─────────────────────────────────────────
  function patchShowResults() {
    if (!window.SAPValidation) { setTimeout(patchShowResults, 200); return; }
    function startObserver() {
      var container = document.getElementById("wizardInstrContent");
      if (!container) { setTimeout(startObserver, 500); return; }
      new MutationObserver(function() { injectEditButtons(); })
        .observe(container, { childList: true, subtree: true });
        }
    startObserver();
  }

  function injectEditButtons() {
    var container = document.getElementById("wizardInstrContent");
    if (!container) return;
    var cache = (window.SAPValidation && window.SAPValidation.cache) || {};

    container.querySelectorAll("div[style*='display:flex']").forEach(function(row) {
      if (row.querySelector(".sapEditFieldBtn")) return;
      var fieldStrong = row.querySelector("strong");
      if (!fieldStrong) return;
      var fieldName = fieldStrong.textContent.trim();
      var fieldId = null, currentValue = "";

      if (window._sapFieldNames) {
        Object.keys(window._sapFieldNames).forEach(function(id) {
          if (window._sapFieldNames[id] === fieldName) fieldId = id;
        });
      }
      if (!fieldId && window.SAPValidation && window.SAPValidation.lastResults) {
        window.SAPValidation.lastResults.forEach(function(r) {
          [r].concat(r.extraViolations || []).forEach(function(v) {
            if (v.checkField) {
              var fn = v.checkField.name || v.checkField.id;
              // Exakter Match
              if (fn === fieldName) { fieldId = v.checkField.id; currentValue = v.actualValue || ""; return; }
              // eqField/neqField: Panel zeigt "Feldname ≠ andereId"
              // → Teil vor ≠ ist der checkField-Name, Teil nach ≠ ist die referenzierte ID
              var parts = fieldName.split(" ≠ ");
              if (parts.length === 2) {
                // checkField-Name matcht Teil vor ≠
                if (fn === parts[0].trim()) { fieldId = v.checkField.id; currentValue = v.actualValue || ""; return; }
                // Die referenzierte ID steht nach ≠ – das ist das value-Feld der Regel
                if (v.checkField.value === parts[1].trim() || parts[1].trim() === v.checkField.id) {
                  fieldId = v.checkField.value; currentValue = "";
                  // Wert aus Cache holen
                  if (window.SAPValidation.cache && window.SAPValidation.cache[fieldId] !== undefined) {
                    currentValue = window.SAPValidation.cache[fieldId] || "";
                  }
                }
              }
            }
          });
        });
      }
      if (!fieldId) return;
      if (cache[fieldId] !== undefined) currentValue = cache[fieldId] || "";
      attachEditButton(row, fieldId, fieldName, currentValue);
    });
  }

  // ── Public API ───────────────────────────────────────────────
  window.SAPEdit = {
    writeField:       writeFieldValue,
    navigateAndWrite: navigateAndWrite,
    triggerSave:      triggerSave,
    openOverlay:      showEditOverlay,
    refresh:          injectEditButtons
  };

  patchShowResults();

})();
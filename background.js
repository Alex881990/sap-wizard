// ============================================================
// SAP Wizard – background.js (v5.0)
// Toggle overlay via extension icon + GP-Wizard Fill
// ============================================================

chrome.action.onClicked.addListener((tab) => {
  if (!tab.id || !tab.url ||
      tab.url.startsWith("chrome://") ||
      tab.url.startsWith("chrome-extension://") ||
      tab.url.startsWith("about:")) {
    return;
  }
  chrome.tabs.sendMessage(tab.id, { toggle: true }, () => {
    void chrome.runtime.lastError;
  });
});

// ── Konfiguration / Konstanten ───────────────────────────────
var SAP_BUKRS           = "1000";   // Buchungskreis
var SAP_WERK_A = "1000";   // Werk Werk A
var SAP_WERK_B     = "2000";   // Werk Werk B
var SAP_WAERS_DEFAULT   = "CHF";    // Standardwährung
var SAP_VKBUR_DEFAULT   = "220";    // Verkaufsbüro
var SAP_BTN_SICHERN     = "M0:50::btn[11]";  // Sichern-Button
var SAP_BTN_F6          = "M0:48::btn[6]";   // F6 (Ändern-Modus)
var SAP_BTN_ORGAN       = "M0:48::btn[26]";  // Org-Ebenen Button

// ── Timing-Konstanten ────────────────────────────────────────
// Alle Wartezeiten an einem Ort – nie Magic Numbers im Code verstreuen.
var DELAY_FILL_FIELD          = 350;   // ms nach executeScript field fill
var DELAY_CLICK_DEFAULT       = 800;   // ms nach Button-Click (SAP reagiert)
var DELAY_F6_AFTER_CLICK      = 1500;  // ms nach F6-Klick bis SAP Ändern-Modus aktiv
var DELAY_PACKSPEC_NEXT       = 400;   // ms zwischen Queue-Einträgen nach Back-Klick
var DELAY_PACKSPEC_POLL       = 500;   // ms zwischen Ergebnis-Poll-Intervallen
var DELAY_PACKSPEC_CLOSE      = 3000;  // ms Tab offen lassen nach leerer Queue
var DELAY_INPUT_BEFORE_SEARCH = 600;   // ms nach Input befüllen vor Search-Click
var DELAY_RESULT_READ         = 2000;  // ms nach Search-Click vor Ergebnis-Lesen
var DELAY_STEUER_TOTAL        = 7000;  // ms für Steuerfeld-Sequenz (nested timeouts)
var DELAY_SICHERN_ROLE_CHANGE = 2500;  // ms nach Sichern-Popup-Klick

// ── Hilfsfunktionen ──────────────────────────────────────────

function _getWebguiFrameId(tabId, cb) {
  chrome.webNavigation.getAllFrames({ tabId: tabId }, function(frames) {
    var sapFrame = (frames || []).find(function(f) {
      return f.url && f.url.includes("/webgui") && f.frameId !== 0;
    });
    cb(sapFrame ? sapFrame.frameId : null);
  });
}

function _getGPTab(cb) {
  chrome.tabs.query({}, function(tabs) {
    var gpTab = tabs
      .filter(function(t) {
        return t.url && t.url.includes("example.com") &&
               t.url.includes("BusinessPartner-maintain");
      })
      .sort(function(a, b) { return b.id - a.id; })[0];
    cb(gpTab || null);
  });
}

// Bewährte executeScript + native setter Methode
function _fillField(tabId, frameId, fieldId, sapPath, value, cb) {
  chrome.scripting.executeScript({
    target: { tabId: tabId, frameIds: [frameId] },
    func: function(fieldId, sapPath, value) {
      var el = document.getElementById(fieldId);
      if (!el) {
        document.querySelectorAll("input[lsdata]").forEach(function(c) {
          if (el) return;
          try {
            var d = JSON.parse(c.getAttribute("lsdata") || "{}");
            var sid = d["21"];
            // d["21"] kann ein Objekt oder ein JSON-String sein
            if (typeof sid === "string") {
              try { sid = JSON.parse(sid).SID; } catch(e) { sid = null; }
            } else if (sid && typeof sid === "object") {
              sid = sid.SID;
            }
            if (sid && sid === sapPath) el = c;
          } catch(e) {}
        });
      }
      if (!el) return "nicht-gefunden: " + fieldId;
      el.focus();
      var nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      if (nativeSetter && nativeSetter.set) nativeSetter.set.call(el, value);
      el.dispatchEvent(new Event("input",  { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
      el.dispatchEvent(new KeyboardEvent("keyup",   { key: "Enter", keyCode: 13, bubbles: true }));
      el.dispatchEvent(new Event("blur",   { bubbles: true }));
      return "ok: " + value;
    },
    args: [fieldId, sapPath, value]
  }, function(r) {
    setTimeout(cb, DELAY_FILL_FIELD);
  });
}

function _clickById(tabId, frameId, btnId, cb, delay) {
  chrome.scripting.executeScript({
    target: { tabId: tabId, frameIds: [frameId] },
    func: function(id) {
      var el = document.getElementById(id);
      if (!el) return "nicht-gefunden:" + id;
      el.click();
      return "geklickt:" + id;
    },
    args: [btnId]
  }, function(r) {
    setTimeout(cb, delay || DELAY_CLICK_DEFAULT);
  });
}

function _clickDropdown(tabId, frameId, btnId, label, cb) {
  _clickById(tabId, frameId, btnId, function() {
    setTimeout(function() {
      chrome.scripting.executeScript({
        target: { tabId: tabId, frameIds: [frameId] },
        func: function(lbl) {
          var items = document.querySelectorAll(
            "td.lsListbox__cell, .lsListbox__item, li[role='option'], div[role='option']"
          );
          var found = null;
          items.forEach(function(item) {
            if (found) return;
            if (item.offsetParent === null) return;
            if ((item.textContent || "").trim() === lbl) found = item;
          });
          if (!found) return "option-nicht-gefunden:" + lbl;
          found.click();
          return "option-geklickt:" + lbl;
        },
        args: [label]
      }, function(r) {
        setTimeout(cb, DELAY_CLICK_DEFAULT);
      });
    }, DELAY_CLICK_DEFAULT);
  }, 200);
}

// ── Unified Message Router ────────────────────────────────────
// Alle Message-Typen in einem einzigen Listener – verhindert Race
// Conditions und "message port closed"-Fehler durch mehrfache Handler.
chrome.runtime.onMessage.addListener(function(msg, sender, sendResponse) {
  if (!msg || (!msg.type && !msg.action)) return false;

  // action-basierte Messages direkt behandeln (kein switch)
  if (msg.action === "openNewTab") {
    chrome.tabs.create({ url: msg.url, active: true }, function(tab) {
      sendResponse({ tabId: tab ? tab.id : null });
    });
    return true;
  }

  if (msg.action === "closeCurrentTab") {
    if (sender.tab && sender.tab.id) chrome.tabs.remove(sender.tab.id);
    return false;
  }

  if (!msg.type) return false;
  switch (msg.type) {

    // ── GP Rolle setzen ──────────────────────────────────────
    case "sapGPSetRole": {
      var roleLabel = msg.roleLabel;

      _getGPTab(function(gpTab) {
        if (!gpTab) { sendResponse({ error: "GP-Tab nicht gefunden" }); return; }

        _getWebguiFrameId(gpTab.id, function(frameId) {
          if (!frameId) { sendResponse({ error: "WebGUI-Frame nicht gefunden" }); return; }

          _clickDropdown(gpTab.id, frameId, "M0:46:1:1:2:1::0:21-btn", roleLabel, function() {
            setTimeout(function() {
              chrome.scripting.executeScript({
                target: { tabId: gpTab.id, frameIds: [frameId] },
                func: function() {
                  var btn = document.getElementById("M1:46:::9:20");
                  if (!btn) {
                    document.querySelectorAll("[role='button'], div[ct='B']").forEach(function(b) {
                      if (!btn && b.title === "Sichern") btn = b;
                    });
                  }
                  if (!btn) return "sichern-popup-nicht-gefunden";
                  btn.click();
                  return "sichern-popup-geklickt";
                }
              }, function(r) {
                if (chrome.runtime.lastError) { sendResponse({ error: chrome.runtime.lastError.message }); return; }
                setTimeout(function() { sendResponse({ ok: true }); }, DELAY_SICHERN_ROLE_CHANGE);
              });
            }, 1000);
          });
        });
      });

      return true;
    }

    // ── GP Wizard: kompletter Fill-Flow ─────────────────────
    case "sapGPFill": {
      var d      = msg.formData;
      var gpType = msg.gpType;

      _getGPTab(function(gpTab) {
        if (!gpTab) { sendResponse({ error: "GP-Tab nicht gefunden" }); return; }
        var tabId = gpTab.id;

        _getWebguiFrameId(tabId, function(frameId) {
          if (!frameId) { sendResponse({ error: "WebGUI-Frame nicht gefunden" }); return; }

          // Strg+F5: Organisation anlegen
          chrome.scripting.executeScript({
            target: { tabId: tabId, frameIds: [frameId] },
            func: function() {
              document.dispatchEvent(new KeyboardEvent("keydown", {
                key: "F5", code: "F5", keyCode: 116, which: 116,
                ctrlKey: true, bubbles: true, cancelable: true
              }));
              return "strg+f5-gesendet";
            }
          }, function() {
            setTimeout(function() {
              _getWebguiFrameId(tabId, function(fId) {
                _runFillSequence(tabId, fId || frameId, d, gpType, sendResponse);
              });
            }, 3500);
          });
        });
      });

      return true;
    }

    // ── Claude Regel-Generator API Proxy ────────────────────
    case "sapRuleGenerate": {
      var systemPrompt = "Du bist ein SAP-Validierungsregel-Generator. Antworte NUR mit einem JSON-Objekt, kein Markdown.\n\n" +
        "Struktur:\n" +
        "{\"name\":\"...\",\"type\":\"if-then\",\"severity\":\"error\",\"conditions\":[{\"field\":\"ID\",\"operator\":\"eq\",\"value\":\"X\"}],\"checks\":[{\"field\":\"ID\",\"operator\":\"kleinerAls\",\"value\":\"10\"},{\"field\":\"ID\",\"operator\":\"groesserAls\",\"value\":\"20\"}],\"description\":\"...\"}\n\n" +
        "KRITISCH: checks ist ein Array. Bei zwei DANN-Bedingungen → zwei Einträge mit UNTERSCHIEDLICHEN Feldern.\n\n" +
        "Operator-Mapping (deutsch → operator), NUR diese Werte verwenden:\n" +
        "gleich/ist/entspricht → eq\n" +
        "ungleich/nicht gleich → neq\n" +
        "leer/fehlt → istLeer\n" +
        "nicht leer/vorhanden/gefüllt → istNichtLeer\n" +
        "grösser als/mehr als/über/höher als → groesserAls\n" +
        "grösser gleich/mindestens → groesserOderGleich\n" +
        "kleiner als/weniger als/unter → kleinerAls\n" +
        "kleiner gleich/höchstens/maximal → kleinerOderGleich\n" +
        "beginnt mit → startsWith\n" +
        "enthält → enthaelt\n" +
        "einer von → istEinerVon\n" +
        "keiner von → istKeinerVon\n\n" +
        "type 'condition-only': nur conditions, kein checks.\n\n" +
        "Felder (Name:ID, getrennt durch |):\n" + msg.fieldList;

      fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": msg.apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1200,
          system: systemPrompt,
          messages: [{ role: "user", content: msg.userInput }]
        })
      })
      .then(function(r) { return r.json(); })
      .then(function(data) { sendResponse({ ok: true, data: data }); })
      .catch(function(err) { sendResponse({ ok: false, error: err.message }); });

      return true;
    }

    // ── Wandalf Chat API Proxy ───────────────────────────────
    case "wandalfChat": {
      fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": msg.apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 400,
          system: msg.system,
          messages: msg.messages
        })
      })
      .then(function(r) { return r.json(); })
      .then(function(data) { sendResponse({ ok: true, data: data }); })
      .catch(function(err) { sendResponse({ ok: false, error: err.message }); });

      return true;
    }

    case "mdmStoreMatnrs": {
      chrome.storage.local.set({ mdmCollectedMatnrs: msg.matnrs }, function() {
        sendResponse({ ok: true });
      });
      return true;
    }

    // ── Packspezifikation – Queue-basierte Suche ────────────────────────
    case "checkPackSpec": {
      if (_packSpecCloseTimer) { clearTimeout(_packSpecCloseTimer); _packSpecCloseTimer = null; }
      _packSpecQueue.push({ material: msg.material, sendResponse: sendResponse });
      _startKeepAlive();
      _processPackQueue();
      return true; // async sendResponse
    }

    // ── Packspezifikation – Tab öffnen + Ergebnis zurückschicken ───────────
    case "openPackSpec": {
      var _opMaterial = msg.material;
      var _opUrl = "https://sap.example.com/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#EWMPackagingSpecification-maintain?sap-ui-tech-hint=GUI";
      // Sender-Tab-ID einmalig sichern, bevor asynchrone Callbacks laufen.
      // sender.tab kann null sein wenn die Message aus dem Popup kommt,
      // daher hier den aktiven SAP-Tab als Fallback suchen.
      var _opSenderTabId = sender.tab ? sender.tab.id : null;

      var _doOpen = function(targetTabId) {
        chrome.tabs.create({ url: _opUrl, active: false }, function(tab) {
          var attempts = 0;
          var interval = setInterval(function() {
            attempts++;
            if (attempts > 40) { clearInterval(interval); return; }

            _getWebguiFrameId(tab.id, function(frameId) {
              if (!frameId) return;
              clearInterval(interval);

              chrome.scripting.executeScript({
                target: { tabId: tab.id, frameIds: [frameId] },
                func: function(mat) {
                  var input = document.querySelector("input[id*='PACKSPEC_SEARCH_VIEW-ARGUMENT']")
                           || document.querySelector("input[title*='Packspezifikation']");
                  if (!input) return "no-input";
                  var nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
                  nativeSetter.call(input, mat);
                  input.dispatchEvent(new Event("input", { bubbles: true }));
                  input.dispatchEvent(new Event("change", { bubbles: true }));
                  return "filled";
                },
                args: [_opMaterial]
              }, function(r) {
                if (!r || !r[0] || r[0].result !== "filled") return;
                setTimeout(function() {
                  _clickById(tab.id, frameId, "M0:46:::0:101", function() {
                    setTimeout(function() {
                      _getWebguiFrameId(tab.id, function(frameId2) {
                        if (!frameId2) return;
                        chrome.scripting.executeScript({
                          target: { tabId: tab.id, frameIds: [frameId2] },
                          func: function() {
                            var statusBar = document.querySelector("[id='wnd[0]/sbar_msg']");
                            var text = statusBar ? statusBar.innerText : document.body.innerText;
                            if (text.indexOf("Keine Packspezifikationen") !== -1) return "not_found";
                            if (text.indexOf("gefunden") !== -1) return "found";
                            return "unknown";
                          }
                        }, function(res) {
                          var result = res && res[0] && res[0].result;
                          if (targetTabId !== null) {
                            chrome.tabs.sendMessage(targetTabId, {
                              type: "packSpecResult",
                              material: _opMaterial,
                              found: result === "found"
                            });
                          }
                        });
                      });
                    }, DELAY_RESULT_READ);
                  }, 0);
                }, 600);
              });
            });
          }, DELAY_PACKSPEC_POLL);
        });
      };

      (function _resolveAndOpen() {
        if (_opSenderTabId !== null) {
          _doOpen(_opSenderTabId);
          return;
        }
        chrome.tabs.query({ url: "https://sap.example.com/*", active: true }, function(tabs) {
          if (tabs && tabs.length > 0) {
            _opSenderTabId = tabs[0].id;
          }
          // Kein aktiver SAP-Tab gefunden – kein sendMessage möglich, trotzdem Tab öffnen
          _doOpen(_opSenderTabId);
        });
      })();

      // Tab-Erstellung wird asynchron verarbeitet; sofortige OK-Antwort ist korrekt
      sendResponse({ ok: true });
      return true;
    }

    // ── MDM Workflow – FERT/HALB Materialnummern laden ─────────────
    case "loadWorkflowMaterials": {
      var _wfUrl = "https://workflows.example.com";

      chrome.tabs.create({ url: _wfUrl, active: false }, function(tab) {
        if (chrome.runtime.lastError) { sendResponse({ ok: false, error: chrome.runtime.lastError.message }); return; }
        var attempts = 0;
        var interval = setInterval(function() {
          attempts++;
          if (attempts > 40) {
            clearInterval(interval);
            try { chrome.tabs.remove(tab.id); } catch(e) {}
            sendResponse({ ok: false, error: "Timeout" });
            return;
          }

          chrome.scripting.executeScript({
            target: { tabId: tab.id },
            args: [SAP_WERK_A, SAP_WERK_B],
            func: function(werkA, werkB) {
              var rows = document.querySelectorAll("table tr");
              if (rows.length < 2) return null;

              var items = [];
              rows.forEach(function(row, i) {
                if (i === 0) return;
                var cells = row.querySelectorAll("td");
                if (cells.length < 5) return;

                var status = cells[4] ? cells[4].innerText.trim() : "";
                if (status.indexOf("\u2705") !== -1) return;

                var stammdaten = cells[1] ? cells[1].innerText.trim() : "";
                var bemerkung  = cells[2] ? cells[2].innerText.trim() : "";
                var combined   = stammdaten + " " + bemerkung;

                var werk = werkA;
                var amberSpans = row.querySelectorAll("span.bg-amber-100");
                amberSpans.forEach(function(span) {
                  if ((span.textContent || "").indexOf("Werk B") !== -1) werk = werkB;
                });

                // Checklisten-Art Text aus span.bg-amber-100 lesen
                var checklistenArt = "";
                amberSpans.forEach(function(span) {
                  checklistenArt += " " + (span.textContent || "").trim();
                });
                var isDirektfertigung = /Direktfertigung/i.test(combined + " " + checklistenArt);

                var nrs = combined.match(/\b\d{7,8}\b/g) || [];
                nrs.forEach(function(nr) {
                  if (!items.some(function(e){ return e.matnr === nr; })) {
                    items.push({ matnr: nr, werk: werk, direktfertigung: isDirektfertigung });
                  }
                });
              });
              return items;
            }
          }, function(results) {
            if (chrome.runtime.lastError) return;
            var materials = results && results[0] && results[0].result;
            if (materials === null || materials === undefined) return;
            clearInterval(interval);
            try { chrome.tabs.remove(tab.id); } catch(e) {}
            chrome.storage.local.set({ mdmCollectedMatnrs: materials || [] });
            sendResponse({ ok: true, materials: materials || [] });
          });
        }, 600);
      });

      return true;
    }

    case "cancelPackSpecQueue": {
      _packSpecCancelled = true;
      // Queue leeren – alle pending Responses mit found:false beantworten
      _packSpecQueue.forEach(function(item) {
        try { item.sendResponse({ found: false, cancelled: true }); } catch(e) {}
      });
      _packSpecQueue = [];
      _packSpecBusy  = false;
      if (_packSpecCloseTimer) { clearTimeout(_packSpecCloseTimer); _packSpecCloseTimer = null; }
      if (_packSpecKeepAlive) { clearInterval(_packSpecKeepAlive); _packSpecKeepAlive = null; }
      // Tab sofort schliessen
      if (_packSpecTabId !== null) {
        try { chrome.tabs.remove(_packSpecTabId); } catch(e) {}
        _packSpecTabId   = null;
        _packSpecFrameId = null;
      }
      sendResponse({ ok: true });
      return true;
    }

    // ── Compare-Tab: öffnen + aktivieren ────────────────────
    case "pressF3InTab": {
      var _f3TabId = msg.tabId || _compareTabId;
      var _f3Matnr = msg.matnr;
      var _f3Werk  = msg.werk;
      if (_f3TabId) {
        chrome.scripting.executeScript({
          target: { tabId: _f3TabId },
          func: function(matnr, werk) {
            if (typeof pressF3AndFillNextMaterial === "function") {
              pressF3AndFillNextMaterial(matnr, werk);
            }
          },
          args: [_f3Matnr, _f3Werk]
        }, function() { void chrome.runtime.lastError; });
      }
      sendResponse({ ok: true });
      return true;
    }

    case "activateTab": {
      if (msg.tabId) {
        chrome.tabs.update(msg.tabId, { active: true }, function() { void chrome.runtime.lastError; });
      }
      sendResponse({ ok: true });
      return true;
    }

    case "getActiveTabId": {
      chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
        sendResponse({ tabId: tabs && tabs[0] ? tabs[0].id : null });
      });
      return true;
    }

    case "openCompareTab": {
      var _ctUrl = msg.url;
      chrome.tabs.create({ url: _ctUrl, active: false }, function(tab) {
        _compareTabId = tab.id;
        sendResponse({ tabId: tab.id });
      });
      return true;
    }

    case "activateCompareTab": {
      if (_compareTabId !== null) {
        chrome.tabs.update(_compareTabId, { active: true }, function() {
          void chrome.runtime.lastError;
          // Kurz warten dann zurück zum ursprünglichen Tab
          if (msg.returnTabId) {
            setTimeout(function() {
              chrome.tabs.update(msg.returnTabId, { active: true }, function() {
                void chrome.runtime.lastError;
              });
            }, msg.activeDuration || 200);
          }
          sendResponse({ ok: true });
        });
      } else {
        sendResponse({ ok: false });
      }
      return true;
    }


    case "closeCompareTab": {
      if (_compareTabId !== null) {
        try { chrome.tabs.remove(_compareTabId); } catch(e) {}
        _compareTabId = null;
      }
      sendResponse({ ok: true });
      return true;
    }

    case "navigateCurrentTab": {
      // Tab-ID vom Sender verwenden
      var _navTabId = sender.tab ? sender.tab.id : null;
      if (_navTabId) {
        chrome.tabs.update(_navTabId, { url: msg.url }, function(tab) {
          sendResponse({ tabId: tab ? tab.id : null });
        });
      } else {
        // Fallback: aktiven Tab suchen
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
          if (tabs && tabs[0]) {
            chrome.tabs.update(tabs[0].id, { url: msg.url }, function(tab) {
              sendResponse({ tabId: tab ? tab.id : null });
            });
          } else {
            sendResponse({ error: "kein Tab gefunden" });
          }
        });
      }
      return true;
    }

    // ── Recorder: Multi-Tab Recording State im Background ────
    // _recorderState lebt außerhalb dieses Handlers (unten definiert).
    case "recorderCapture": {
      try {
        var winId = sender.tab ? sender.tab.windowId : null;
        var opts = { format: "jpeg", quality: 60 };
        if (winId !== null) {
          chrome.tabs.captureVisibleTab(winId, opts, function(dataUrl) {
            if (chrome.runtime.lastError || !dataUrl) {
              sendResponse({ ok: false, error: chrome.runtime.lastError ? chrome.runtime.lastError.message : "empty" });
            } else {
              sendResponse({ ok: true, dataUrl: dataUrl });
            }
          });
        } else {
          chrome.tabs.captureVisibleTab(opts, function(dataUrl) {
            if (chrome.runtime.lastError || !dataUrl) {
              sendResponse({ ok: false, error: chrome.runtime.lastError ? chrome.runtime.lastError.message : "empty" });
            } else {
              sendResponse({ ok: true, dataUrl: dataUrl });
            }
          });
        }
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      }
      return true;
    }

    case "recorderStart": {
      _recorderStart(msg.name || "", sender);
      sendResponse({ ok: true, state: _recorderSnapshot() });
      // Alle anderen Tabs informieren damit sie Listener aktivieren
      _broadcastRecorderState();
      return false;
    }

    case "recorderStop": {
      var finalRec = _recorderStop();
      sendResponse({ ok: true, recording: finalRec });
      _broadcastRecorderState();
      return false;
    }

    case "recorderPush": {
      // msg.events = Array von Event-Objekten aus einem Tab
      _recorderPushEvents(msg.events || [], sender);
      sendResponse({ ok: true });
      return false;
    }

    case "recorderState": {
      sendResponse(_recorderSnapshot());
      return false;
    }

    // ── Playback-Messages ─────────────────────────────────────
    case "playbackStart": {
      _playbackStart(msg.recordingId, function(resp) {
        sendResponse(resp);
      });
      return true;
    }

    case "playbackStop": {
      _playbackStop();
      sendResponse({ ok: true });
      return false;
    }

    case "playbackAdvance": {
      _playbackAdvance(msg.delta || 1);
      sendResponse({ ok: true });
      return false;
    }

    case "playbackState": {
      sendResponse(_playbackSnapshot());
      return false;
    }


    case "openNewTab": {
      chrome.tabs.create({ url: msg.url, active: true }, function(tab) {
        sendResponse({ tabId: tab ? tab.id : null });
      });
      return true;
    }
      return false;
  }
});

// ── Packspezifikation Queue – ein Tab für alle Materialien ──
var _packSpecQueue      = [];
var _packSpecTabId      = null;
var _compareTabId       = null;  // Compare-Scan Tab
var _packSpecBusy       = false;
var _packSpecFrameId    = null;
var _packSpecCloseTimer = null;
var _packSpecKeepAlive  = null; // verhindert Service Worker Sleep während Queue läuft
var _packSpecCancelled  = false; // wird true wenn cancelPackSpecQueue kommt

function _startKeepAlive() {
  if (_packSpecKeepAlive) return;
  _packSpecKeepAlive = setInterval(function() {
    // Leerer Ping damit Service Worker wach bleibt
    if (_packSpecQueue.length === 0 && !_packSpecBusy) {
      clearInterval(_packSpecKeepAlive);
      _packSpecKeepAlive = null;
    }
  }, 20000);
}
var PACK_URL = "https://sap.example.com/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html#EWMPackagingSpecification-maintain?sap-ui-tech-hint=GUI";

function _processPackQueue() {
  if (_packSpecBusy || _packSpecQueue.length === 0) return;
  _packSpecBusy      = true;
  _packSpecCancelled = false; // neuer Lauf – Flag zurücksetzen

  var item        = _packSpecQueue[0];
  var material    = item.material;
  var sendResponse = item.sendResponse;

  function _done(found) {
    _packSpecQueue.shift();
    _packSpecBusy = false;
    sendResponse({ found: found });
    if (_packSpecQueue.length > 0) {
      // Noch Items in Queue – sofort weiter
      if (_packSpecCloseTimer) { clearTimeout(_packSpecCloseTimer); _packSpecCloseTimer = null; }
      setTimeout(_processPackQueue, DELAY_PACKSPEC_NEXT);
    } else {
      // Queue leer – Tab 3s offen lassen, falls gleich neue Messages kommen
      if (_packSpecCloseTimer) clearTimeout(_packSpecCloseTimer);
      _packSpecCloseTimer = setTimeout(function() {
        _packSpecCloseTimer = null;
        if (_packSpecQueue.length === 0 && !_packSpecBusy && _packSpecTabId !== null) {
          try { chrome.tabs.remove(_packSpecTabId); } catch(e) {}
          _packSpecTabId   = null;
          _packSpecFrameId = null;
        }
      }, DELAY_PACKSPEC_CLOSE);
    }
  }

  function _searchInTab(tabId, frameId) {
    // Suchfeld befüllen und Enter drücken
    var inputAttempts = 0;
    var inputInterval = setInterval(function() {
      inputAttempts++;
      if (_packSpecCancelled) { clearInterval(inputInterval); return; }
      if (inputAttempts > 20) { clearInterval(inputInterval); _done(false); return; }

      chrome.scripting.executeScript({
        target: { tabId: tabId, frameIds: [frameId] },
        func: function(mat) {
          var input = document.querySelector("input[id*='PACKSPEC_SEARCH_VIEW-ARGUMENT']")
                   || document.querySelector("input[title*='einfache Suche']");
          if (!input) return "no-input";
          input.focus();
          var nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
          nativeSetter.call(input, mat);
          input.dispatchEvent(new Event("input",  { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
          input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
          input.dispatchEvent(new KeyboardEvent("keyup",   { key: "Enter", keyCode: 13, bubbles: true }));
          input.dispatchEvent(new Event("blur",   { bubbles: true }));
          return input.value === mat ? "filled" : "wrong:" + input.value;
        },
        args: [material]
      }, function(r) {
        var res = r && r[0] && r[0].result;
        if (!res || res === "no-input") return;
        clearInterval(inputInterval);

        setTimeout(function() {
          _clickById(tabId, frameId, "M0:46:::0:101", function() {
            // Warten bis SAP Suche verarbeitet hat, dann erst pollen
            setTimeout(function() {
            var pollCount = 0;
            var pollInterval = setInterval(function() {
              pollCount++;
              if (_packSpecCancelled) { clearInterval(pollInterval); return; }
              if (pollCount > 30) { clearInterval(pollInterval); _done(false); return; }

              // WebGUI Frame + alle Frames durchsuchen
              _getWebguiFrameId(tabId, function(currentFrameId) {
                var fids = currentFrameId ? [currentFrameId] : [frameId];
                chrome.scripting.executeScript({
                  target: { tabId: tabId, frameIds: fids },
                  func: function() {
                    var text = document.body ? (document.body.innerText || "") : "";
                    if (text.indexOf("Keine Packspezifikationen") !== -1) return "not_found";
                    if (text.indexOf("gefunden") !== -1) return "found";
                    return "waiting";
                  }
                }, function(res) {
                  var result = "waiting";
                  var hasFound    = (res || []).some(function(r) { return r && r.result === "found"; });
                  var hasNotFound = (res || []).some(function(r) { return r && r.result === "not_found"; });
                  if (hasFound)         result = "found";
                  else if (hasNotFound) result = "not_found";
                  if (result === "waiting") return;
                  clearInterval(pollInterval);

                  var finalResult = result === "found";
                  // Tab neu laden damit Suchmaske sauber zurückgesetzt wird
                  chrome.tabs.reload(tabId, {}, function() {
                    _packSpecFrameId = null;
                    _done(finalResult);
                    // _processPackQueue wird von _done getriggert, aber Tab lädt noch
                    // → _packSpecTabId bleibt gesetzt, _waitForSearchAndRun wird von _processPackQueue aufgerufen
                  });
                });
              });
            }, DELAY_PACKSPEC_POLL);
            }, DELAY_RESULT_READ); // initiales Warten nach Search-Click
          }, 0);
        }, DELAY_INPUT_BEFORE_SEARCH);
      });
    }, DELAY_PACKSPEC_POLL);
  }

  function _waitForSearchAndRun(tabId) {
    var attempts = 0;
    var interval = setInterval(function() {
      attempts++;
      if (_packSpecCancelled) { clearInterval(interval); return; }
      if (attempts > 40) { clearInterval(interval); _done(false); return; }

      _getWebguiFrameId(tabId, function(frameId) {
        if (!frameId) return;
        clearInterval(interval);
        _packSpecFrameId = frameId;
        _searchInTab(tabId, frameId);
      });
    }, DELAY_PACKSPEC_POLL);
  }

  // Erster Aufruf: Tab neu öffnen. Folgeaufrufe: selber Tab, direkt suchen.
  if (_packSpecTabId !== null) {
    chrome.tabs.get(_packSpecTabId, function(tab) {
      if (chrome.runtime.lastError || !tab) {
        _packSpecTabId = null;
        _packSpecFrameId = null;
        chrome.tabs.create({ url: PACK_URL, active: false }, function(t) {
          _packSpecTabId = t.id;
          _waitForSearchAndRun(t.id);
        });
      } else {
        // Tab noch offen – immer auf Frame warten (Tab könnte gerade neu laden)
        _waitForSearchAndRun(_packSpecTabId);
      }
    });
  } else {
    chrome.tabs.create({ url: PACK_URL, active: false }, function(t) {
      _packSpecTabId = t.id;
      _waitForSearchAndRun(t.id);
    });
  }
}

// ── Fill-Sequenz ─────────────────────────────────────────────
function _runFillSequence(tabId, frameId, d, gpType, sendResponse) {
  var steps = [];

  // Hilfsfunktion: Feld nur hinzufügen wenn Wert vorhanden
  function addField(fieldId, sapPath, value) {
    if (!value) return;
    var fn = function(cb) {
      _getWebguiFrameId(tabId, function(fId) {
        _fillField(tabId, fId || frameId, fieldId, sapPath, value, cb);
      });
    };
    // Letztes Segment des sapPath als lesbarer Name (z.B. "txtBUT000-NAME_ORG1")
    fn.desc = "Feld " + (sapPath ? sapPath.split("/").pop() : fieldId) + " = " + value;
    steps.push(fn);
  }

  // NOTE: addF6IfReadonly ist definiert aber wird derzeit nicht aufgerufen (toter Code).
  // Verwendung: steps.push vor dem ersten Rollenwechsel falls SAP im Read-Only-Modus startet.
  function addF6IfReadonly() {
    var fn = function(cb) {
      _getWebguiFrameId(tabId, function(fId) {
        chrome.scripting.executeScript({
          target: { tabId: tabId, frameIds: [fId || frameId] },
          // SAP_BTN_F6 ist eine Service-Worker-Variable und im Page-Kontext nicht
          // verfügbar – muss via args übergeben werden.
          func: function(f6BtnId) {
            var btn = document.getElementById(f6BtnId);
            if (!btn) return "f6-nicht-gefunden";
            var anyInput = document.querySelector("input[lsdata]:not([readonly])");
            if (anyInput) return "bereits-aenderbar";
            btn.click();
            return "f6-geklickt";
          },
          args: [SAP_BTN_F6]
        }, function(r) {
          setTimeout(cb, DELAY_F6_AFTER_CLICK);
        });
      });
    };
    fn.desc = "F6 (Ändern-Modus)";
    steps.push(fn);
  }

  function addClick(btnId, delay) {
    var fn = function(cb) {
      _getWebguiFrameId(tabId, function(fId) {
        _clickById(tabId, fId || frameId, btnId, cb, delay || DELAY_CLICK_DEFAULT);
      });
    };
    fn.desc = "Click " + btnId;
    steps.push(fn);
  }

  function addDropdown(btnId, label) {
    var fn = function(cb) {
      _getWebguiFrameId(tabId, function(fId) {
        _clickDropdown(tabId, fId || frameId, btnId, label, cb);
      });
    };
    fn.desc = "Dropdown " + label;
    steps.push(fn);
  }

  // Rollenwechsel: Dropdown + 3.5s SAP-Ladezeit (GP-Delay, nicht anfassen)
  function addRoleSwitch(roleLabel, delayAfter) {
    var fn = function(cb) {
      _getWebguiFrameId(tabId, function(fId) {
        _clickDropdown(tabId, fId || frameId, "M0:46:1:1:2:1::0:21-btn", roleLabel, function() {
          setTimeout(cb, delayAfter);
        });
      });
    };
    fn.desc = "Rollenwechsel → " + roleLabel;
    steps.push(fn);
  }

  addField("M0:46:1:1:2:2:1:2B256:1:2::0:21",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA02P02:SAPLBUD0:1200/txtBUT000-NAME_ORG1",
    d.name1);

  addField("M0:46:1:1:2:2:1:2B256:1:11::0:21",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA03P01:SAPLBUD0:1110/txtBUS000FLDS-BU_SORT1_TXT",
    d.suchbegriff);

  addField("M0:46:1:1:2:2:1:2B256:1:11::0:42",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA03P01:SAPLBUD0:1110/txtBUS000FLDS-BU_SORT2_TXT",
    d.suchbegriff2);

  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::1:22",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/txtADDR1_DATA-STREET",
    d.strasse);

  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::1:55",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/txtADDR1_DATA-HOUSE_NUM1",
    d.hausnummer);

  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::2:22",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/txtADDR1_DATA-POST_CODE1",
    d.plz);

  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::2:33",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/txtADDR1_DATA-CITY1",
    d.ort);

  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::3:22",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/ctxtADDR1_DATA-COUNTRY",
    d.land || "CH");

  // Sprachenschlüssel Dropdown → aus Formular
  addDropdown("M0:46:1:1:2:2:1:2B256:1:13:1:1::12:22-btn", d.sprache || "Deutsch");

  // Telefon
  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::14:22",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/txtSZA1_D0100-TEL_NUMBER",
    d.telefon);

  // E-Mail
  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::16:22",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/txtSZA1_D0100-SMTP_ADDR",
    d.email);

  // "Weitere Felder" Button → Transportzone erscheint
  addClick("M0:46:1:1:2:2:1:2B256:1:13:1:1::4:79", 1500);

  // Transportzone füllen
  addField("M0:46:1:1:2:2:1:2B256:1:13:1:1::13:22",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA05P01:SAPLBUA0:0400/subADDRESS:SAPLSZA1:0300/subCOUNTRY_SCREEN:SAPLSZA1:0301/ctxtADDR1_DATA-TRANSPZONE",
    d.transpzone || "TZ00000000");

  // Tab Identifikation → Rechtsform
  addClick("M0:46:1:1:2:2:1::0:2-title", 1000);
  addField("M0:46:1:1:2:2:1:2B258:1:7::0:21",
    "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1101/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7008/subA03P01:SAPLBUD0:1240/ctxtBUT000-LEGAL_ENTY",
    d.rechtsform);

  // Steuertyp + Steuernummer (TD anklicken damit Input erscheint)
  if (d.steuertyp || d.steuernummer) {
    var _steuerFn = function(cb) {
      _getWebguiFrameId(tabId, function(fId) {
        chrome.scripting.executeScript({
          target: { tabId: tabId, frameIds: [fId || frameId] },
          func: function(steuertyp, steuernummer) {
            function clickTd(id) {
              var td = document.getElementById(id);
              if (!td) return false;
              td.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
              td.dispatchEvent(new MouseEvent("mouseup",   { bubbles: true, cancelable: true }));
              td.click();
              return true;
            }
            function fillInput(id, val) {
              var inp = document.querySelector("input[id='" + id + "']");
              if (!inp) return false;
              inp.focus();
              var ns = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
              ns.set.call(inp, val);
              inp.dispatchEvent(new Event("input",  { bubbles: true }));
              inp.dispatchEvent(new Event("change", { bubbles: true }));
              inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
              inp.dispatchEvent(new KeyboardEvent("keyup",   { key: "Enter", keyCode: 13, bubbles: true }));
              inp.dispatchEvent(new Event("blur",   { bubbles: true }));
              return true;
            }

            // sapPath-Suche via data-hint (session-unabhängig)
            function findBySapPathSuffix(suffix) {
              var found = null;
              document.querySelectorAll("[data-hint]").forEach(function(el) {
                if (found) return;
                try {
                  var hint = JSON.parse(el.getAttribute("data-hint"));
                  var sp = hint && hint.WebAssistant && hint.WebAssistant.id && hint.WebAssistant.id.id;
                  if (sp && sp.indexOf(suffix) > -1) found = el;
                } catch(e) {}
              });
              return found;
            }

            var taxTypeEl = findBySapPathSuffix("TAXTYPE[0,0]");
            if (!taxTypeEl) { console.warn("TAXTYPE nicht gefunden"); return "taxtype-nicht-gefunden"; }
            taxTypeEl.click();
            setTimeout(function() {
              var inp = document.activeElement;
              if (inp && inp.tagName === "INPUT") {
                inp.value = steuertyp;
                inp.dispatchEvent(new Event("input",  { bubbles: true }));
                inp.dispatchEvent(new Event("change", { bubbles: true }));
                inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
                inp.dispatchEvent(new KeyboardEvent("keyup",   { key: "Enter", keyCode: 13, bubbles: true }));
              }
              setTimeout(function() {
                var taxNumEl = findBySapPathSuffix("TAXNUMXL[2,0]");
                if (!taxNumEl) { console.warn("TAXNUMXL nicht gefunden"); return; }
                taxNumEl.click();
                setTimeout(function() {
                  var inp2 = document.activeElement;
                  if (inp2 && inp2.tagName === "INPUT") {
                    inp2.value = steuernummer;
                    inp2.dispatchEvent(new Event("input",  { bubbles: true }));
                    inp2.dispatchEvent(new Event("change", { bubbles: true }));
                    inp2.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
                    inp2.dispatchEvent(new KeyboardEvent("keyup",   { key: "Enter", keyCode: 13, bubbles: true }));
                  }
                }, 500);
              }, 600);
            }, 500);

            return "steuer-gestartet";
          },
          args: [d.steuertyp || "", d.steuernummer || ""]
        }, function(r) {
          setTimeout(cb, DELAY_STEUER_TOTAL);
        });
      });
    };
    _steuerFn.desc = "Steuertyp/Steuernummer (" + (d.steuertyp || "") + " / " + (d.steuernummer || "") + ")";
    steps.push(_steuerFn);
  }

  // Sichern → alles gespeichert, kein Popup beim Rollenwechsel
  addClick(SAP_BTN_SICHERN, 4000);

  // F6: zurück in Ändern-Modus (nach Sichern geht SAP in Anzeigemodus)
  addClick(SAP_BTN_F6, 1500);

  if (gpType === "lieferant" || gpType === "beide") {

    // ── ROLLE FLVN01: Lieferant ────────────────────────────
    // Kein Popup da bereits gespeichert — direkt Rollenwechsel
    addRoleSwitch("Lieferant", 3500);

    // Einkauf-Button (Strg+F2)
    addClick(SAP_BTN_ORGAN, 4000);

    // Einkaufsdaten direkt füllen (kein Einkauf-Button nötig)
    addField("M0:46:1:1:2:2:2:3B257:1:1::0:27",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7018/subA02P01:SAPLCVI_FS_UI_VENDOR_PORG:0076/ctxtGS_LFM1-WAERS",
      d.bestellwaehr || SAP_WAERS_DEFAULT);

    addField("M0:46:1:1:2:2:2:3B257:1:2::0:27",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7018/subA02P02:SAPLCVI_FS_UI_VENDOR_PORG:0086/ctxtGS_LFM1-ZTERM",
      d.zahlbed_ek);

    addField("M0:46:1:1:2:2:2:3B257:1:3::0:27",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7018/subA02P03:SAPLCVI_FS_UI_VENDOR_PORG:0085/ctxtGS_LFM1-INCOV",
      d.inco_vers || (d.incoterms ? "2020" : ""));

    addField("M0:46:1:1:2:2:2:3B257:1:3::1:27",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7018/subA02P03:SAPLCVI_FS_UI_VENDOR_PORG:0085/ctxtGS_LFM1-INCO1",
      d.incoterms);

    addField("M0:46:1:1:2:2:2:3B257:1:3::3:27",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7018/subA02P03:SAPLCVI_FS_UI_VENDOR_PORG:0085/ctxtGS_LFM1-INCO2_L",
      d.inco_ort);

    // ── ROLLE FLVN00: Lieferant (Finanzbuchhaltung) ────────
    // Sichern nach Einkauf, dann Rollenwechsel ohne Popup
    addClick(SAP_BTN_SICHERN, 4000);

    addRoleSwitch("Lieferant (Finanzbuchh.)", 3500);

    // Buchungskreis-Button
    addClick(SAP_BTN_ORGAN, 4000);

    // Buchungskreis-Feld mit 1000 füllen → entsperrt alle Felder
    addField("M0:46:1:1:2:2:1::0:22",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/subSCREEN_1100_SUB_HEADER_AREA:SAPLFS_BP_ECC_DIALOGUE:0001/ctxtBS001-BUKRS",
      SAP_BUKRS);

    // Abstimmkonto (Pflichtfeld)
    addField("M0:46:1:1:2:2:2:3B257:1:1::0:24",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA02P01:SAPLCVI_FS_UI_VENDOR_CC:0030/ctxtGS_LFB1-AKONT",
      d.abstimkonto);

    // Tab 1: Kontoführung — SortierSchlüssel + Finanzdispogruppe
    addField("M0:46:1:1:2:2:2:3B257:1:3::0:24",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA02P03:SAPLCVI_FS_UI_VENDOR_CC:0031/ctxtGS_LFB1-ZUAWA",
      d.sortkey_fi);

    addField("M0:46:1:1:2:2:2:3B257:1:6::0:24",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7016/subA02P06:SAPLCVI_FS_UI_VENDOR_CC:0034/ctxtGS_LFB1-FDGRV",
      d.findispo);

    // Tab 2: Zahlungsverkehr
    addClick("M0:46:1:1:2:2:2::0:1-title", 1000);

    addField("M0:46:1:1:2:2:2:3B258:1:1::0:24",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_02/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7006/subA02P01:SAPLCVI_FS_UI_VENDOR_CC:0040/ctxtGS_LFB1-ZTERM",
      d.zahlbed_fi);

    // Checkbox Prf.dopp.Rechnung
    addClick("M0:46:1:1:2:2:2:3B258:1:2::0:0", 600);

    // Tab 3: Korrespondenz
    addClick("M0:46:1:1:2:2:2::0:2-title", 1000);

    addField("M0:46:1:1:2:2:2:3B259:1:1::0:24",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7007/subA02P01:SAPLCVI_FS_UI_VENDOR_CC:0052/ctxtGS_LFB5-MAHNA",
      d.mahnverfahren);

    // Final Sichern
    addClick(SAP_BTN_SICHERN, 2000);
  }

  if (gpType === "kunde" || gpType === "beide") {

    // ── ROLLE FLCU01: Kunde ────────────────────────────────
    addRoleSwitch("Kunde", 3500);

    // Vertrieb-Button
    addClick(SAP_BTN_ORGAN, 2000);

    // Header: Verkaufsorg + Vertriebsweg + Sparte (fix)
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/subSCREEN_1100_SUB_HEADER_AREA:SAPLCVI_FS_UI_CUSTOMER_SALES:0001/ctxtRF02D-VKORG",
      SAP_BUKRS);

    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/subSCREEN_1100_SUB_HEADER_AREA:SAPLCVI_FS_UI_CUSTOMER_SALES:0001/ctxtRF02D-VTWEG",
      "10");

    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/subSCREEN_1100_SUB_HEADER_AREA:SAPLCVI_FS_UI_CUSTOMER_SALES:0001/ctxtRF02D-SPART",
      "00");

    // Kundengruppe
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7051/subA02P01:SAPLCVI_FS_UI_CUSTOMER_SALES:0071/ctxtGS_KNVV-KDGRP",
      d.kdgrp);

    // Verkaufsbüro (fix 220)
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7051/subA02P02:SAPLCVI_FS_UI_CUSTOMER_SALES:0072/ctxtGS_KNVV-VKBUR",
      d.vkbur || SAP_VKBUR_DEFAULT);

    // Währung
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7051/subA02P06:SAPLCVI_FS_UI_CUSTOMER_SALES:0076/ctxtGS_KNVV-WAERS",
      d.kd_waers);

    // Tab Versand
    addClick("M0:46:1:1:2:2:2::0:1-title", 1000);

    // Auslieferungswerk
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_02/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7072/subA02P02:SAPLCVI_FS_UI_CUSTOMER_SALES:0081/ctxtGS_KNVV-VWERK",
      d.vwerk);

    // Versandbedingung
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_02/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7072/subA02P03:SAPLCVI_FS_UI_CUSTOMER_SALES:0082/ctxtGS_KNVV-VSBED",
      d.vsbed);

    // Tab Faktura
    addClick("M0:46:1:1:2:2:2::0:2-title", 1000);

    // Incoterms-Version - nur setzen wenn Incoterms ausgefüllt
    if (d.incoterms) addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7014/subA03P01:SAPLCVI_FS_UI_CUSTOMER_SALES:0085/ctxtGS_KNVV-INCOV",
      d.inco_vers || "2020");

    // Incoterms
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7014/subA03P01:SAPLCVI_FS_UI_CUSTOMER_SALES:0085/ctxtGS_KNVV-INCO1",
      d.incoterms);

    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7014/subA03P01:SAPLCVI_FS_UI_CUSTOMER_SALES:0085/ctxtGS_KNVV-INCO2_L",
      d.inco_ort);

    // Zahlungsbedingung Faktura
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7014/subA03P02:SAPLCVI_FS_UI_CUSTOMER_SALES:0086/ctxtGS_KNVV-ZTERM",
      d.zahlbed_kd);

    // Steuerklassifikation Zeile 1 + 2 → fix "1" (TD-Klick Logik)
    var _steuerklFn = function(cb) {
      _getWebguiFrameId(tabId, function(fId) {
        chrome.scripting.executeScript({
          target: { tabId: tabId, frameIds: [fId || frameId] },
          func: function() {
            function fillTaxField(tdId, inputId, val) {
              var td = document.getElementById(tdId);
              if (td) { td.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); td.dispatchEvent(new MouseEvent("mouseup", { bubbles: true })); td.click(); }
              setTimeout(function() {
                var inp = document.querySelector("[id='" + inputId + "']");
                if (!inp) return;
                inp.focus();
                var ns = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
                ns.set.call(inp, val);
                inp.dispatchEvent(new Event("input",  { bubbles: true }));
                inp.dispatchEvent(new Event("change", { bubbles: true }));
                inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
                inp.dispatchEvent(new KeyboardEvent("keyup",   { key: "Enter", keyCode: 13, bubbles: true }));
              }, 500);
            }
            fillTaxField("M0:46:1:1:2:2:2:3B259:1:6:1[1,5]", "M0:46:1:1:2:2:2:3B259:1:6:1[1,5]_c", "1");
            setTimeout(function() {
              fillTaxField("M0:46:1:1:2:2:2:3B259:1:6:1[2,5]", "M0:46:1:1:2:2:2:3B259:1:6:1[2,5]_c", "1");
            }, 1500);
            return "steuerklassifikation-gestartet";
          }
        }, function(r) {
          setTimeout(cb, 3500);
        });
      });
    };
    _steuerklFn.desc = "Steuerklassifikation Zeile 1+2 = 1";
    steps.push(_steuerklFn);

    // Kontierungsgruppe (fix 01 = Erlöse)
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7014/subA05P01:SAPLCVI_FS_UI_CUSTOMER_SALES:0087/ctxtGS_KNVV-KTGRD",
      "01");

    // Sichern nach Vertrieb
    addClick(SAP_BTN_SICHERN, 2000);

    // ── ROLLE FLCU00: Kunde (Finanzbuchhaltung) ────────────
    addRoleSwitch("Kunde (Finanzbuchhaltung)", 3500);

    // Buchungskreis-Button + 1000
    addClick(SAP_BTN_ORGAN, 2000);
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/subSCREEN_1100_SUB_HEADER_AREA:SAPLFS_BP_ECC_DIALOGUE:0001/ctxtBS001-BUKRS",
      SAP_BUKRS);

    // Tab 1: Kontoführung
    // Abstimmkonto Debitor
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7049/subA02P01:SAPLCVI_FS_UI_CUSTOMER_CC:0030/ctxtGS_KNB1-AKONT",
      d.kd_abstimkonto);

    // SortierSchlüssel
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7049/subA02P03:SAPLCVI_FS_UI_CUSTOMER_CC:0031/ctxtGS_KNB1-ZUAWA",
      d.kd_sortkey);

    // Finanzdispogruppe
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_01/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7049/subA02P06:SAPLCVI_FS_UI_CUSTOMER_CC:0034/ctxtGS_KNB1-FDGRV",
      d.kd_findispo);

    // Tab 2: Zahlungsverkehr
    addClick("M0:46:1:1:2:2:2::0:1-title", 1000);

    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_02/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7008/subA02P01:SAPLCVI_FS_UI_CUSTOMER_CC:0040/ctxtGS_KNB1-ZTERM",
      d.kd_zahlbed_fi);

    // Checkbox "Aufz. Zahlverhalt."
    addClick("M0:46:1:1:2:2:2:3B258:1:1::6:0", 600);

    // Tab 3: Korrespondenz
    addClick("M0:46:1:1:2:2:2::0:2-title", 1000);

    // Mahnverfahren
    addField("_",
      "wnd[0]/usr/subSCREEN_3000_RESIZING_AREA:SAPLBUS_LOCATOR:2000/subSCREEN_1010_RIGHT_AREA:SAPLBUPA_DIALOG_JOEL:1000/ssubSCREEN_1000_WORKAREA_AREA:SAPLBUPA_DIALOG_JOEL:1100/ssubSCREEN_1100_MAIN_AREA:SAPLBUPA_DIALOG_JOEL:1102/tabsGS_SCREEN_1100_TABSTRIP/tabpSCREEN_1100_TAB_03/ssubSCREEN_1100_TABSTRIP_AREA:SAPLBUSS:0028/ssubGENSUB:SAPLBUSS:7050/subA02P01:SAPLCVI_FS_UI_CUSTOMER_CC:0052/ctxtGS_KNB5-MAHNA",
      d.kd_mahnverfahren);

    // Final Sichern
    addClick(SAP_BTN_SICHERN, 2000);
  }

  // ── Steps sequenziell ausführen ───────────────────────────
  // Jeder Step bekommt eine Beschreibung für Fehlerlogging.
  // addField/addClick/addDropdown hängen diese automatisch an.
  var stepIdx = 0;
  var _stepTimeout = null;

  function runNext() {
    clearTimeout(_stepTimeout);

    if (stepIdx >= steps.length) {
      sendResponse({ ok: true });
      return;
    }

    var idx  = stepIdx;
    var desc = steps[idx].desc || ("Schritt " + (idx + 1));
    var total = steps.length;

    // Sicherheitsnetz: wenn ein Schritt seinen Callback nie aufruft
    // (z.B. SAP hängt, Dropdown öffnet sich nicht), nach 120s abbrechen
    _stepTimeout = setTimeout(function() {
      console.error("[GP Fill] Timeout: " + desc + " (" + (idx + 1) + "/" + total + ")");
      sendResponse({ error: "GP Fill Timeout bei \"" + desc + "\" (Schritt " + (idx + 1) + "/" + total + ") – SAP zu langsam?" });
    }, 120000);

    try {
      stepIdx++;
      steps[idx](function() {
        clearTimeout(_stepTimeout);
        runNext();
      });
    } catch (e) {
      clearTimeout(_stepTimeout);
      console.error("[GP Fill] Exception: " + desc + " (" + (idx + 1) + "/" + total + "):", e);
      sendResponse({ error: "GP Fill abgebrochen bei \"" + desc + "\" (Schritt " + (idx + 1) + "/" + total + "): " + e.message });
    }
  }
  runNext();
}

// ═══════════════════════════════════════════════════════════════════
// Recorder State — Multi-Tab aware
// ═══════════════════════════════════════════════════════════════════
// Leben im Service Worker damit Tab-Wechsel unterbrechungsfrei sind.
// Persistenz via chrome.storage damit Service-Worker-Restart nicht
// die Aufnahme verliert.

var _recorderState = null; // { active, name, startTs, events, tabCounter }
var RECORDER_STATE_KEY = "_recorderActiveState";
var RECORDER_STORAGE_KEY = "sapRecordings";
var RECORDER_MAX = 20;
var RECORDER_MAX_EVENTS = 2000;

// chrome.storage.session ist in manchen Chrome-Versionen nicht verfügbar.
// Fallback auf local wenn session fehlt.
function _recorderStorageArea() {
  if (chrome.storage && chrome.storage.session) return chrome.storage.session;
  return chrome.storage.local;
}

// Beim Start Service Worker den State rekonstruieren (SW kann recyceln)
try {
  _recorderStorageArea().get(RECORDER_STATE_KEY, function(res) {
    if (chrome.runtime.lastError) return;
    if (res && res[RECORDER_STATE_KEY]) _recorderState = res[RECORDER_STATE_KEY];
  });
} catch (e) { /* session-storage nicht verfügbar, in-memory ist okay */ }

function _recorderPersist() {
  try {
    var obj = {};
    obj[RECORDER_STATE_KEY] = _recorderState;
    _recorderStorageArea().set(obj, function() { void chrome.runtime.lastError; });
  } catch (e) {}
}

function _recorderSnapshot() {
  if (!_recorderState || !_recorderState.active) {
    return { active: false };
  }
  return {
    active: true,
    name: _recorderState.name,
    startTs: _recorderState.startTs,
    eventCount: (_recorderState.events || []).length
  };
}

function _recorderStart(name, sender) {
  _recorderState = {
    active: true,
    name: (name || "").trim() || "Aufnahme " + new Date().toLocaleString("de-CH"),
    startTs: Date.now(),
    events: [],
    startUrl: sender && sender.tab && sender.tab.url || null
  };
  // Start-Marker Event
  _recorderState.events.push({
    type: "start",
    t: 0,
    url: _recorderState.startUrl,
    tabId: sender && sender.tab ? sender.tab.id : null
  });
  _recorderPersist();
}

function _recorderStop() {
  if (!_recorderState || !_recorderState.active) return null;

  var recording = {
    id: "rec-" + Date.now(),
    name: _recorderState.name,
    createdAt: Date.now(),
    duration: Date.now() - _recorderState.startTs,
    url: _recorderState.startUrl,
    events: _recorderState.events || [],
    eventCount: (_recorderState.events || []).length
  };

  // In chrome.storage.local persistieren
  chrome.storage.local.get(RECORDER_STORAGE_KEY, function(res) {
    var list = (res && res[RECORDER_STORAGE_KEY]) || [];
    list.unshift(recording);
    if (list.length > RECORDER_MAX) list = list.slice(0, RECORDER_MAX);
    var o = {}; o[RECORDER_STORAGE_KEY] = list;
    chrome.storage.local.set(o);
  });

  _recorderState = null;
  _recorderPersist();
  return recording;
}

function _recorderPushEvents(events, sender) {
  if (!_recorderState || !_recorderState.active) return;
  if (!events || events.length === 0) return;

  var tabId = sender && sender.tab ? sender.tab.id : null;
  var windowId = sender && sender.tab ? sender.tab.windowId : null;
  var baseTs = _recorderState.startTs;

  events.forEach(function(ev) {
    // Tab-Info an Event anhängen damit wir beim Rendern wissen woher es kam
    ev.tabId = tabId;
    ev.windowId = windowId;
    // t wird vom Client relativ gesendet, wir trusten das
    _recorderState.events.push(ev);
  });

  // Hard-Cap: verhindert OOM wenn jemand stundenlang aufnimmt
  if (_recorderState.events.length > RECORDER_MAX_EVENTS) {
    _recorderState.events = _recorderState.events.slice(-RECORDER_MAX_EVENTS);
  }

  _recorderPersist();
}

// Alle Tabs über State-Änderung informieren
function _broadcastRecorderState() {
  var snap = _recorderSnapshot();
  chrome.tabs.query({}, function(tabs) {
    tabs.forEach(function(t) {
      try {
        chrome.tabs.sendMessage(t.id, { type: "recorderStateChange", state: snap }, function() {
          void chrome.runtime.lastError;
        });
      } catch (e) {}
    });
  });
}

// ═══════════════════════════════════════════════════════════════════
// Playback State — Multi-Tab aware
// ═══════════════════════════════════════════════════════════════════
// Analog zum Recording-State: Playback lebt im Background, damit das
// Overlay auch nach Tab-Wechsel im neuen Tab erscheint.

var _playbackState = null; // { recordingId, steps, idx, recordingName }

function _playbackSnapshot() {
  if (!_playbackState) return { active: false };
  return {
    active: true,
    recordingId: _playbackState.recordingId,
    recordingName: _playbackState.recordingName,
    idx: _playbackState.idx,
    total: _playbackState.steps.length,
    currentStep: _playbackState.steps[_playbackState.idx] || null
  };
}

function _playbackStart(recordingId, cb) {
  chrome.storage.local.get(RECORDER_STORAGE_KEY, function(res) {
    var list = (res && res[RECORDER_STORAGE_KEY]) || [];
    var rec = list.find(function(x) { return x.id === recordingId; });
    if (!rec) { cb({ ok: false, error: "Recording nicht gefunden" }); return; }

    // Mouse/visibility/tab-snapshot rausfiltern für Playback
    var steps = (rec.events || []).filter(function(e) {
      return e.type !== "mouse" && e.type !== "visibility" && e.type !== "tab-snapshot";
    });

    _playbackState = {
      recordingId: recordingId,
      recordingName: rec.name,
      steps: steps,
      idx: 0
    };
    cb({ ok: true });
    _broadcastPlaybackState();
  });
}

function _playbackStop() {
  _playbackState = null;
  _broadcastPlaybackState();
}

function _playbackAdvance(delta) {
  if (!_playbackState) return;
  _playbackState.idx += delta;
  if (_playbackState.idx < 0) _playbackState.idx = 0;
  if (_playbackState.idx >= _playbackState.steps.length) {
    // Am Ende angekommen — State auf "done" setzen, broadcasten, dann abschliessen
    _playbackState.idx = _playbackState.steps.length;
  }
  _broadcastPlaybackState();
}

function _broadcastPlaybackState() {
  var snap = _playbackSnapshot();
  chrome.tabs.query({}, function(tabs) {
    tabs.forEach(function(t) {
      try {
        chrome.tabs.sendMessage(t.id, { type: "playbackStateChange", state: snap }, function() {
          void chrome.runtime.lastError;
        });
      } catch (e) {}
    });
  });
}


// ── MDM Workflow – FERT/HALB Materialnummern laden ───────────;
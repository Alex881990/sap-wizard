// ============================================================ (v5.0)
// mdm-collector.js
// Läuft nur auf workflows.example.com
// Speichert Materialnummern automatisch in chrome.storage
// ============================================================

(function() {
  if (window.__mdmCollectorLoaded) return;
  window.__mdmCollectorLoaded = true;

  function _collectAndStore() {
    var found = [];
    var cells = document.querySelectorAll("td.whitespace-pre-line");
    if (cells.length === 0) cells = document.querySelectorAll("td.text-gray-700");
    cells.forEach(function(td) {
      var matches = (td.textContent || "").match(/\b\d{7,8}\b/g);
      if (matches) matches.forEach(function(m) {
        if (found.indexOf(m) === -1) found.push(m);
      });
    });
    if (found.length > 0) {
      chrome.storage.local.set({ mdmCollectedMatnrs: found });
    }
  }

  function _init() {
    _collectAndStore();

    // Debounced MutationObserver – aktualisiert Storage wenn sich Tabelle ändert
    var _debounceTimer = null;
    var _observer = new MutationObserver(function() {
      clearTimeout(_debounceTimer);
      _debounceTimer = setTimeout(_collectAndStore, 1000);
    });
    var tbody = document.querySelector("tbody");
    if (tbody) _observer.observe(tbody, { childList: true, subtree: false });
  }

  function _tryInit(attempts) {
    if (document.querySelectorAll("td.whitespace-pre-line").length > 0) {
      _init();
    } else if (attempts > 0) {
      setTimeout(function() { _tryInit(attempts - 1); }, 800);
    } else {
      _init();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() { _tryInit(10); });
  } else {
    _tryInit(10);
  }
})();
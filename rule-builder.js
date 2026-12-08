// ============================================================
// SAP Wizard – rule-builder.js (v5.0)
// Regel-Editor mit Gruppen + Master-Toggle
// ============================================================

(function () {
  if (window.__sapRuleBuilderLoaded) return;
  window.__sapRuleBuilderLoaded = true;

  var ALL_FIELDS = [];
  if (typeof DEPT_FIELDS !== "undefined") {
    var _seenNames = {};
    Object.keys(DEPT_FIELDS).forEach(function(tabKey) {
      var tab = DEPT_FIELDS[tabKey];
      (tab.fields || []).forEach(function(f) {
        if (f.id && !_seenNames[f.name]) {
          _seenNames[f.name] = true;
          ALL_FIELDS.push({ name: f.name, id: f.id, sapPath: f.sapPath, tab: tab.tabLabel });
        }
      });
    });
  }

  var OPERATORS = [
    { value: "eq",                  label: "ist gleich" },
    { value: "neq",                 label: "ist ungleich" },
    { value: "eqField",             label: "ist gleich Feld ↗" },
    { value: "neqField",            label: "ist ungleich Feld ↗" },
    { value: "istNichtLeer",        label: "ist nicht leer" },
    { value: "istLeer",             label: "ist leer (kein Wert)" },
    { value: "groesserAls",         label: "groesser als" },
    { value: "groesserOderGleich",  label: "groesser oder gleich" },
    { value: "kleinerAls",          label: "kleiner als" },
    { value: "kleinerOderGleich",   label: "kleiner oder gleich" },
    { value: "istEinerVon",         label: "ist einer von (Liste)" },
    { value: "istKeinerVon",        label: "ist keiner von (Liste)" },
    { value: "enthaelt",            label: "enthaelt" },
    { value: "enthaeltNicht",       label: "enthaelt nicht" },
    { value: "passtAufMuster",      label: "passt auf Muster (Regex)" },
    { value: "passtNichtAufMuster", label: "passt nicht auf Muster (Regex)" }
  ];

  // ── Storage ─────────────────────────────────────────────────
  // Rules:  [ { ...ruleFields, groupId } ]
  // Groups: [ { id, name, active, collapsed } ]
  var STORAGE_KEY = "sapValidationRules";
  var GROUP_KEY   = "sapRuleGroups";

  function loadRules(cb) {
    chrome.storage.local.get([STORAGE_KEY, GROUP_KEY], function(data) {
      cb(data[STORAGE_KEY] || [], data[GROUP_KEY] || []);
    });
  }

  function saveRules(rules, groups, cb) {
    chrome.storage.local.set({ [STORAGE_KEY]: rules, [GROUP_KEY]: groups }, cb || function(){});
  }

  // ── UI Helpers ───────────────────────────────────────────────

  function fieldSelect(selectedId) {
    if (!document.getElementById("sapFsStyles")) {
      var style = document.createElement("style");
      style.id = "sapFsStyles";
      style.textContent = [
        ".sapFs{position:relative;width:100%;margin-bottom:6px}",
        ".sapFsDisplay{width:100%;padding:5px 28px 5px 8px;background:#0d1b2a;border:1px solid #444;border-radius:4px;color:#e0e0e0;font-size:12px;cursor:pointer;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;user-select:none;position:relative}",
        ".sapFsDisplay:hover{border-color:#4fc3f7}",
        ".sapFsDisplay::after{content:'▾';position:absolute;right:8px;top:50%;transform:translateY(-50%);color:#666;pointer-events:none;font-size:10px}",
        ".sapFsDropdown{position:absolute;top:100%;left:0;right:0;z-index:99999;background:#0d1b2a;border:1px solid #4fc3f7;border-radius:4px;box-shadow:0 8px 24px rgba(0,0,0,0.6);display:none;flex-direction:column;max-height:260px}",
        ".sapFsDropdown.open{display:flex}",
        ".sapFsSearch{padding:6px 8px;background:#050b12;border:none;border-bottom:1px solid #1e3a5f;color:#e0e0e0;font-size:12px;outline:none;width:100%;box-sizing:border-box}",
        ".sapFsList{overflow-y:auto;flex:1;scrollbar-width:thin;scrollbar-color:#1e3a5f transparent}",
        ".sapFsGroup{padding:4px 8px 2px;font-size:10px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:0.05em;background:#050b12;border-top:1px solid #0a0f1a}",
        ".sapFsOpt{padding:5px 12px;font-size:12px;color:#c0c0c0;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
        ".sapFsOpt:hover,.sapFsOpt.active{background:#1e3a5f;color:#fff}",
        ".sapFsOpt.selected{color:#4fc3f7;font-weight:700}",
        ".sapFsEmpty{padding:10px 12px;font-size:12px;color:#374151;text-align:center}"
      ].join("");
      document.head.appendChild(style);
    }

    var currentId = selectedId || "";
    var currentName = "";
    if (currentId) {
      for (var fi = 0; fi < ALL_FIELDS.length; fi++) {
        if (ALL_FIELDS[fi].id === currentId) { currentName = ALL_FIELDS[fi].name; break; }
      }
    }

    var wrap = document.createElement("div");
    wrap.className = "sapFs";
    var display = document.createElement("div");
    display.className = "sapFsDisplay";
    display.textContent = currentName || "-- Feld wählen --";
    var dropdown = document.createElement("div");
    dropdown.className = "sapFsDropdown";
    var searchInp = document.createElement("input");
    searchInp.className = "sapFsSearch";
    searchInp.placeholder = "Feld suchen…";
    searchInp.type = "text";
    searchInp.autocomplete = "off";
    var list = document.createElement("div");
    list.className = "sapFsList";
    dropdown.appendChild(searchInp);
    dropdown.appendChild(list);
    wrap.appendChild(display);
    wrap.appendChild(dropdown);

    function renderList(query) {
      list.innerHTML = "";
      var q = (query || "").toLowerCase().trim();
      var byTab = {};
      ALL_FIELDS.forEach(function(f) {
        if (q && f.name.toLowerCase().indexOf(q) === -1 && f.tab.toLowerCase().indexOf(q) === -1) return;
        if (!byTab[f.tab]) byTab[f.tab] = [];
        byTab[f.tab].push(f);
      });
      var tabs = Object.keys(byTab);
      if (tabs.length === 0) {
        var empty = document.createElement("div"); empty.className = "sapFsEmpty"; empty.textContent = "Keine Felder gefunden"; list.appendChild(empty); return;
      }
      tabs.forEach(function(tab) {
        if (!q) { var grp = document.createElement("div"); grp.className = "sapFsGroup"; grp.textContent = tab; list.appendChild(grp); }
        byTab[tab].forEach(function(f) {
          var opt = document.createElement("div");
          opt.className = "sapFsOpt" + (f.id === currentId ? " selected" : "");
          opt.textContent = q ? (f.name + " — " + f.tab) : f.name;
          opt.addEventListener("mousedown", function(e) {
            e.preventDefault(); currentId = f.id; currentName = f.name; display.textContent = f.name;
            closeDropdown(); wrap.dispatchEvent(new Event("change", { bubbles: true }));
          });
          list.appendChild(opt);
        });
      });
      var sel = list.querySelector(".selected");
      if (sel) setTimeout(function() { sel.scrollIntoView({ block: "nearest" }); }, 50);
    }

    function openDropdown() {
      dropdown.classList.add("open"); searchInp.value = ""; renderList("");
      setTimeout(function() { searchInp.focus(); }, 30);
      setTimeout(function() { document.addEventListener("mousedown", outsideClick); }, 10);
    }
    function closeDropdown() { dropdown.classList.remove("open"); document.removeEventListener("mousedown", outsideClick); }
    function outsideClick(e) { if (!wrap.contains(e.target)) closeDropdown(); }
    display.addEventListener("click", function() { if (dropdown.classList.contains("open")) closeDropdown(); else openDropdown(); });
    searchInp.addEventListener("input", function() { renderList(searchInp.value); });
    searchInp.addEventListener("keydown", function(e) {
      if (e.key === "Escape") closeDropdown();
      if (e.key === "Enter") { var first = list.querySelector(".sapFsOpt"); if (first) first.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); }
    });

    wrap.getValue = function() { return currentId; };
    wrap.setValue = function(id) {
      currentId = id;
      for (var fi = 0; fi < ALL_FIELDS.length; fi++) { if (ALL_FIELDS[fi].id === id) { currentName = ALL_FIELDS[fi].name; break; } }
      display.textContent = currentName || "-- Feld wählen --";
    };
    Object.defineProperty(wrap, "value", { get: function() { return currentId; }, set: function(id) { wrap.setValue(id); } });
    return wrap;
  }

  function operatorSelect(selectedOp) {
    var sel = document.createElement("select");
    sel.style.cssText = "width:100%;padding:5px;background:#0d1b2a;border:1px solid #444;border-radius:4px;color:#e0e0e0;margin-bottom:6px;font-size:12px";
    OPERATORS.forEach(function(op) {
      var opt = document.createElement("option"); opt.value = op.value; opt.textContent = op.label;
      if (op.value === selectedOp) opt.selected = true;
      sel.appendChild(opt);
    });
    return sel;
  }

  function textInput(val, placeholder) {
    var inp = document.createElement("input");
    inp.style.cssText = "width:100%;padding:5px;background:#0d1b2a;border:1px solid #444;border-radius:4px;color:#e0e0e0;margin-bottom:6px;font-size:12px;box-sizing:border-box";
    inp.placeholder = placeholder || ""; inp.value = val || "";
    return inp;
  }

  // ── Condition / Check rows ───────────────────────────────────

  function makeCondRow(cond, container) {
    var row = document.createElement("div");
    row.setAttribute("data-cond-row", "1");
    row.style.cssText = "border:1px solid #1e3a5f;border-radius:6px;padding:8px;margin-bottom:8px;position:relative";
    var lbl = document.createElement("div"); lbl.style.cssText = "font-size:11px;color:#4fc3f7;margin-bottom:4px;font-weight:bold"; lbl.textContent = "WENN";
    var fSel = fieldSelect(cond.field || cond.id);
    var oSel = operatorSelect(cond.operator || "eq");
    var vInp = textInput(cond.value, "Wert (bei Liste: kommagetrennt)");
    var rmBtn = document.createElement("button"); rmBtn.textContent = "✕"; rmBtn.style.cssText = "position:absolute;top:4px;right:4px;background:none;border:none;color:#666;cursor:pointer;font-size:12px";
    rmBtn.onclick = function() { if (container.querySelectorAll("[data-cond-row]").length > 1) row.remove(); };
    row.appendChild(lbl); row.appendChild(fSel); row.appendChild(oSel); row.appendChild(vInp); row.appendChild(rmBtn);
    return row;
  }

  function makeCheckRow(chk, container) {
    var row = document.createElement("div");
    row.setAttribute("data-check-row", "1");
    row.style.cssText = "border:1px solid #1a4a2e;border-radius:6px;padding:8px;margin-bottom:8px;position:relative";
    var lbl = document.createElement("div"); lbl.style.cssText = "font-size:11px;color:#69f0ae;margin-bottom:4px;font-weight:bold"; lbl.textContent = "DANN muss gelten:";
    var fSel = fieldSelect(chk.field || chk.id);
    var oSel = operatorSelect(chk.operator || "eq");
    var isFieldOp = chk.operator === "eqField" || chk.operator === "neqField";
    var vInp = isFieldOp ? fieldSelect(chk.value) : textInput(chk.value, "Wert (bei Liste: kommagetrennt)");
    vInp.setAttribute("data-value-input", "1");
    oSel.addEventListener("change", function() {
      var nowField = oSel.value === "eqField" || oSel.value === "neqField";
      var cur = row.querySelector("[data-value-input]");
      var rep = nowField ? fieldSelect("") : textInput("", "Wert (bei Liste: kommagetrennt)");
      rep.setAttribute("data-value-input", "1"); row.replaceChild(rep, cur);
    });
    var mInp = textInput(chk.message, "Fehlermeldung (optional, {actual} = aktueller Wert)");
    mInp.setAttribute("data-msg-input", "1"); mInp.style.color = "#aaa";
    var rmBtn = document.createElement("button"); rmBtn.textContent = "✕"; rmBtn.style.cssText = "position:absolute;top:4px;right:4px;background:none;border:none;color:#666;cursor:pointer;font-size:12px";
    rmBtn.onclick = function() { if (container.querySelectorAll("[data-check-row]").length > 1) row.remove(); };
    row.appendChild(lbl); row.appendChild(fSel); row.appendChild(oSel); row.appendChild(vInp); row.appendChild(mInp); row.appendChild(rmBtn);
    return row;
  }

  // ── Rule Form ────────────────────────────────────────────────

  function addRuleForm(existingRule, existingIndex, targetGroupId) {
    var list = document.getElementById("sapRuleList");
    if (!list) return;

    var id          = existingRule ? existingRule.id : ("R" + String(Date.now()).slice(-4));
    var conditions  = existingRule ? (existingRule.conditions || (existingRule.condition ? [existingRule.condition] : [{}])) : [{}];
    var checks      = existingRule ? (existingRule.checks || (existingRule.check ? [existingRule.check] : [{}])) : [{}];
    var severity    = existingRule ? (existingRule.severity || "error") : "error";
    var ruleName    = existingRule ? (existingRule.name || existingRule.description || "") : "";
    var ruleType    = existingRule ? (existingRule.type || "if-then") : "if-then";
    var condOnlyMsg = existingRule ? (existingRule.conditionMessage || "") : "";
    var ruleGroupId = existingRule ? (existingRule.groupId || targetGroupId || "") : (targetGroupId || "");

    var form = document.createElement("div");
    form.style.cssText = "background:#0d1b2a;border:1px solid #333;border-radius:8px;padding:12px;margin-bottom:10px";

    var nameLabel = document.createElement("div"); nameLabel.style.cssText = "font-size:11px;color:#aaa;margin-bottom:4px"; nameLabel.textContent = "Regelname:";
    var nameInp = textInput(ruleName, "z.B. MSTAE 40 Pflichtcheck"); nameInp.style.marginBottom = "10px";

    // Gruppe zuweisen
    var grpRow = document.createElement("div"); grpRow.style.cssText = "display:flex;align-items:center;gap:8px;margin-bottom:10px";
    var grpLabel = document.createElement("span"); grpLabel.style.cssText = "font-size:11px;color:#aaa;flex-shrink:0"; grpLabel.textContent = "Gruppe:";
    var grpSel = document.createElement("select"); grpSel.style.cssText = "flex:1;padding:5px;background:#0d1b2a;border:1px solid #444;border-radius:4px;color:#e0e0e0;font-size:11px";
    var optNone = document.createElement("option"); optNone.value = ""; optNone.textContent = "— Keine Gruppe —"; grpSel.appendChild(optNone);
    grpRow.appendChild(grpLabel); grpRow.appendChild(grpSel);
    loadRules(function(_, groups) {
      groups.forEach(function(g) {
        var o = document.createElement("option"); o.value = g.id; o.textContent = g.name;
        if (g.id === ruleGroupId) o.selected = true;
        grpSel.appendChild(o);
      });
    });

    // Regeltyp
    var typeRow = document.createElement("div"); typeRow.style.cssText = "display:flex;gap:0;margin-bottom:12px;border:1px solid #444;border-radius:6px;overflow:hidden";
    function makeTypeBtn(label, val) { var b = document.createElement("button"); b.textContent = label; b.setAttribute("data-typebtn", val); b.style.cssText = "flex:1;padding:5px 8px;border:none;cursor:pointer;font-size:11px;transition:background 0.15s"; return b; }
    var btnIfThen = makeTypeBtn("WENN → DANN", "if-then");
    var btnCondOnly = makeTypeBtn("Nur WENN (Direktprüfung)", "condition-only");
    typeRow.appendChild(btnIfThen); typeRow.appendChild(btnCondOnly);

    var condContainer = document.createElement("div");
    conditions.forEach(function(c) { condContainer.appendChild(makeCondRow(c, condContainer)); });
    var addCondBtn = document.createElement("button"); addCondBtn.textContent = "+ Weitere Bedingung (UND)"; addCondBtn.style.cssText = "background:none;border:1px dashed #4fc3f7;color:#4fc3f7;border-radius:4px;padding:4px 8px;cursor:pointer;font-size:11px;margin-bottom:10px;width:100%";
    addCondBtn.onclick = function() { condContainer.appendChild(makeCondRow({}, condContainer)); };

    var condOnlyMsgBlock = document.createElement("div"); condOnlyMsgBlock.style.cssText = "margin-bottom:10px";
    var condOnlyMsgLabel = document.createElement("div"); condOnlyMsgLabel.style.cssText = "font-size:11px;color:#4fc3f7;margin-bottom:4px;font-weight:bold"; condOnlyMsgLabel.textContent = "Meldung wenn Bedingung zutrifft:";
    var condOnlyMsgInp = textInput(condOnlyMsg, "z.B. Status ist gesetzt – bitte prüfen ({actual})"); condOnlyMsgInp.setAttribute("data-condonlymsg", "1");
    condOnlyMsgBlock.appendChild(condOnlyMsgLabel); condOnlyMsgBlock.appendChild(condOnlyMsgInp);

    var checkContainer = document.createElement("div");
    checks.forEach(function(c) { checkContainer.appendChild(makeCheckRow(c, checkContainer)); });
    var addCheckBtn = document.createElement("button"); addCheckBtn.textContent = "+ Weiteres DANN (UND)"; addCheckBtn.style.cssText = "background:none;border:1px dashed #69f0ae;color:#69f0ae;border-radius:4px;padding:4px 8px;cursor:pointer;font-size:11px;margin-bottom:10px;width:100%";
    addCheckBtn.onclick = function() { checkContainer.appendChild(makeCheckRow({}, checkContainer)); };

    var currentType = ruleType;
    function applyTypeStyle(active) {
      [btnIfThen, btnCondOnly].forEach(function(b) { var on = b.getAttribute("data-typebtn") === active; b.style.background = on ? "#0f3460" : "#16213e"; b.style.color = on ? "#4fc3f7" : "#888"; b.style.fontWeight = on ? "bold" : "normal"; });
      checkContainer.style.display   = active === "if-then" ? "" : "none";
      addCheckBtn.style.display      = active === "if-then" ? "" : "none";
      condOnlyMsgBlock.style.display = active === "condition-only" ? "" : "none";
    }
    btnIfThen.onclick   = function() { currentType = "if-then";        applyTypeStyle(currentType); };
    btnCondOnly.onclick = function() { currentType = "condition-only"; applyTypeStyle(currentType); };

    var sevRow = document.createElement("div"); sevRow.style.cssText = "display:flex;gap:8px;margin-bottom:8px;align-items:center";
    var sevLabel = document.createElement("span"); sevLabel.textContent = "Schweregrad:"; sevLabel.style.fontSize = "11px";
    var sevSel = document.createElement("select"); sevSel.style.cssText = "padding:4px;background:#0d1b2a;border:1px solid #444;border-radius:4px;color:#e0e0e0;font-size:11px";
    [["error","Fehler"],["warning","Warnung"]].forEach(function(p) { var o = document.createElement("option"); o.value = p[0]; o.textContent = p[1]; if (p[0] === severity) o.selected = true; sevSel.appendChild(o); });
    sevRow.appendChild(sevLabel); sevRow.appendChild(sevSel);

    var btnRow = document.createElement("div"); btnRow.style.cssText = "display:flex;gap:8px;margin-top:4px";
    var saveBtn = document.createElement("button"); saveBtn.textContent = "💾 Speichern"; saveBtn.style.cssText = "flex:1;padding:7px;background:#0f3460;border:1px solid #4fc3f7;border-radius:6px;color:#4fc3f7;cursor:pointer;font-size:12px";
    var cancelBtn = document.createElement("button"); cancelBtn.textContent = "Abbrechen"; cancelBtn.style.cssText = "padding:7px 12px;background:none;border:1px solid #555;border-radius:6px;color:#aaa;cursor:pointer;font-size:12px";
    cancelBtn.onclick = function() { form.remove(); };
    btnRow.appendChild(saveBtn); btnRow.appendChild(cancelBtn);

    saveBtn.onclick = function() {
      var conds = [];
      condContainer.querySelectorAll("[data-cond-row]").forEach(function(row) {
        var fieldEl = row.querySelector(".sapFs") || row.querySelector("select");
        var fieldId = fieldEl ? (fieldEl.getValue ? fieldEl.getValue() : fieldEl.value) : "";
        var opSel   = row.querySelector("select");
        var inp     = row.querySelector("input:not(.sapFsSearch)");
        if (fieldId) { var fo = ALL_FIELDS.find(function(f){ return f.id === fieldId; }) || {}; conds.push({ id: fieldId, sapPath: fo.sapPath||"", name: fo.name||fieldId, operator: opSel ? opSel.value : "eq", value: inp ? inp.value : "" }); }
      });
      if (conds.length === 0) { alert("Bitte mindestens eine WENN-Bedingung wählen."); return; }
      var selectedGroup = grpSel.value || "";
      var rule;
      if (currentType === "condition-only") {
        var autoDesc2 = conds.map(function(c){ return c.name||c.id; }).join(" + ");
        rule = { id: id, name: nameInp.value || autoDesc2, description: nameInp.value || autoDesc2, type: "condition-only", severity: sevSel.value, conditionMessage: condOnlyMsgInp.value || "", groupId: selectedGroup };
        if (conds.length === 1) rule.condition = conds[0]; else rule.conditions = conds;
      } else {
        var collectedChecks = [];
        checkContainer.querySelectorAll("[data-check-row]").forEach(function(row) {
          var fieldEl = row.querySelector(".sapFs") || row.querySelector("select");
          var fieldId = fieldEl ? (fieldEl.getValue ? fieldEl.getValue() : fieldEl.value) : "";
          var opSel   = row.querySelector("select");
          if (fieldId) { var fo = ALL_FIELDS.find(function(f){ return f.id === fieldId; }) || {}; collectedChecks.push({ id: fieldId, sapPath: fo.sapPath||"", name: fo.name||fieldId, operator: opSel ? opSel.value : "eq", value: (function(){ var vi = row.querySelector("[data-value-input]"); return vi ? vi.value : ""; })(), message: (function(){ var mi = row.querySelector("[data-msg-input]"); return mi ? mi.value : ""; })() }); }
        });
        if (collectedChecks.length === 0) { alert("Bitte mindestens ein DANN-Feld wählen."); return; }
        var autoDesc = conds.map(function(c){ return (c.name||c.id)+"="+c.value; }).join(" + ") + " -> " + collectedChecks.map(function(c){ return c.name||c.id; }).join(", ");
        rule = { id: id, name: nameInp.value || autoDesc, description: nameInp.value || autoDesc, type: "if-then", severity: sevSel.value, groupId: selectedGroup, check: collectedChecks[0], checks: collectedChecks };
        if (conds.length === 1) rule.condition = conds[0]; else rule.conditions = conds;
      }
      loadRules(function(rules, groups) {
        if (existingIndex !== undefined) rules[existingIndex] = rule; else rules.push(rule);
        saveRules(rules, groups, function() { form.remove(); renderRuleList(); });
      });
    };

    form.appendChild(nameLabel); form.appendChild(nameInp); form.appendChild(grpRow);
    form.appendChild(typeRow); form.appendChild(condContainer); form.appendChild(addCondBtn);
    form.appendChild(condOnlyMsgBlock); form.appendChild(checkContainer); form.appendChild(addCheckBtn);
    form.appendChild(sevRow); form.appendChild(btnRow);
    list.insertBefore(form, list.firstChild);
    applyTypeStyle(currentType);
  }

  // ── Group Dialog ─────────────────────────────────────────────

  function openGroupDialog(existingGroup, cb) {
    var overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:2147483647;display:flex;align-items:center;justify-content:center";
    var box = document.createElement("div");
    box.style.cssText = "background:#0d1b2a;border:1px solid #4fc3f7;border-radius:10px;padding:20px;width:300px;font-family:system-ui,sans-serif";
    var ttl = document.createElement("div"); ttl.style.cssText = "font-size:13px;font-weight:bold;color:#4fc3f7;margin-bottom:12px";
    ttl.textContent = existingGroup ? "Gruppe umbenennen" : "Neue Gruppe erstellen";
    var inp = textInput(existingGroup ? existingGroup.name : "", "Gruppenname, z.B. Einkauf Pflichtfelder");
    inp.style.marginBottom = "12px";
    var bRow = document.createElement("div"); bRow.style.cssText = "display:flex;gap:8px";
    var okBtn = document.createElement("button"); okBtn.textContent = existingGroup ? "Speichern" : "Erstellen"; okBtn.style.cssText = "flex:1;padding:7px;background:#0f3460;border:1px solid #4fc3f7;border-radius:6px;color:#4fc3f7;cursor:pointer;font-size:12px";
    var cancelBtn = document.createElement("button"); cancelBtn.textContent = "Abbrechen"; cancelBtn.style.cssText = "padding:7px 12px;background:none;border:1px solid #555;border-radius:6px;color:#aaa;cursor:pointer;font-size:12px";
    cancelBtn.onclick = function() { overlay.remove(); };
    okBtn.onclick = function() { var name = inp.value.trim(); if (!name) return; overlay.remove(); cb(name); };
    inp.addEventListener("keydown", function(e) { if (e.key === "Enter") okBtn.click(); if (e.key === "Escape") cancelBtn.click(); });
    bRow.appendChild(okBtn); bRow.appendChild(cancelBtn);
    box.appendChild(ttl); box.appendChild(inp); box.appendChild(bRow);
    overlay.appendChild(box); document.body.appendChild(overlay);
    setTimeout(function() { inp.focus(); inp.select(); }, 50);
  }

  // ── Group Block ──────────────────────────────────────────────

  function makeGroupBlock(group, rules, allGroups) {
    var groupRules = rules.filter(function(r) { return r.groupId === group.id; });
    var isActive   = group.active !== false;
    var isCollapsed = group.collapsed === true;

    var wrap = document.createElement("div");
    wrap.setAttribute("data-group-id", group.id);
    wrap.style.cssText = "border:1px solid " + (isActive ? "rgba(0,255,200,0.3)" : "#2a2a3a") + ";border-radius:8px;margin-bottom:10px;overflow:hidden";

    // Header
    var hdr = document.createElement("div");
    hdr.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 10px;background:" + (isActive ? "rgba(0,255,200,0.05)" : "rgba(20,20,30,0.8)") + ";cursor:pointer;user-select:none";

    var arrow = document.createElement("span");
    arrow.style.cssText = "font-size:10px;color:#666;transition:transform 0.15s;display:inline-block;flex-shrink:0;width:10px";
    arrow.textContent = "▶";
    arrow.style.transform = isCollapsed ? "rotate(0deg)" : "rotate(90deg)";

    // Toggle
    var toggleWrap = document.createElement("label");
    toggleWrap.style.cssText = "position:relative;width:28px;height:16px;flex-shrink:0;cursor:pointer";
    toggleWrap.title = isActive ? "Gruppe deaktivieren (alle Regeln drin werden inaktiv)" : "Gruppe aktivieren";
    toggleWrap.onclick = function(e) { e.stopPropagation(); };
    var toggleInput = document.createElement("input");
    toggleInput.type = "checkbox"; toggleInput.checked = isActive;
    toggleInput.style.cssText = "position:absolute;opacity:0;width:100%;height:100%;cursor:pointer;margin:0;z-index:1";
    var toggleTrack = document.createElement("div");
    toggleTrack.style.cssText = "position:absolute;inset:0;border-radius:8px;background:" + (isActive ? "#00c896" : "#333") + ";transition:background 0.2s;pointer-events:none";
    var toggleThumb = document.createElement("div");
    toggleThumb.style.cssText = "position:absolute;top:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:left 0.2s;pointer-events:none;left:" + (isActive ? "14px" : "2px");
    toggleTrack.appendChild(toggleThumb);
    toggleWrap.appendChild(toggleInput);
    toggleWrap.appendChild(toggleTrack);
    toggleInput.addEventListener("change", function() {
      loadRules(function(rs, gs) {
        var g = gs.find(function(x){ return x.id === group.id; });
        if (g) g.active = toggleInput.checked;
        saveRules(rs, gs, renderRuleList);
      });
    });

    var nameLbl = document.createElement("span");
    nameLbl.style.cssText = "flex:1;font-size:12px;font-weight:bold;color:" + (isActive ? "#00ffc8" : "#555");
    nameLbl.textContent = group.name;

    var badge = document.createElement("span");
    badge.style.cssText = "font-size:10px;color:#555;background:#080f1c;border-radius:10px;padding:1px 7px;flex-shrink:0";
    badge.textContent = groupRules.length + " Regel" + (groupRules.length !== 1 ? "n" : "");

    var actWrap = document.createElement("div");
    actWrap.style.cssText = "display:flex;gap:4px;flex-shrink:0";
    actWrap.onclick = function(e) { e.stopPropagation(); };

    var addRuleInGroupBtn = document.createElement("button");
    addRuleInGroupBtn.textContent = "+"; addRuleInGroupBtn.title = "Neue Regel in dieser Gruppe";
    addRuleInGroupBtn.style.cssText = "background:#0f3460;border:none;color:#4fc3f7;cursor:pointer;border-radius:4px;padding:2px 8px;font-size:14px;font-weight:bold;line-height:1.2";
    addRuleInGroupBtn.onclick = function() {
      if (isCollapsed) {
        loadRules(function(rs, gs) { var g = gs.find(function(x){ return x.id === group.id; }); if (g) g.collapsed = false; saveRules(rs, gs, renderRuleList); });
      }
      setTimeout(function() { addRuleForm(null, undefined, group.id); }, isCollapsed ? 150 : 0);
    };

    var renameBtn = document.createElement("button");
    renameBtn.textContent = "✏"; renameBtn.title = "Umbenennen";
    renameBtn.style.cssText = "background:#1e3a5f;border:none;color:#4fc3f7;cursor:pointer;border-radius:4px;padding:2px 7px;font-size:11px";
    renameBtn.onclick = function() {
      openGroupDialog(group, function(newName) {
        loadRules(function(rs, gs) { var g = gs.find(function(x){ return x.id === group.id; }); if (g) g.name = newName; saveRules(rs, gs, renderRuleList); });
      });
    };

    var delGrpBtn = document.createElement("button");
    delGrpBtn.textContent = "🗑"; delGrpBtn.title = "Gruppe löschen (Regeln bleiben)";
    delGrpBtn.style.cssText = "background:#3a1a1a;border:none;color:#ef4444;cursor:pointer;border-radius:4px;padding:2px 7px;font-size:11px";
    delGrpBtn.onclick = function() {
      if (!confirm("Gruppe \"" + group.name + "\" löschen?\nRegeln darin werden zu keiner Gruppe verschoben.")) return;
      loadRules(function(rs, gs) {
        rs.forEach(function(r) { if (r.groupId === group.id) delete r.groupId; });
        saveRules(rs, gs.filter(function(g){ return g.id !== group.id; }), renderRuleList);
      });
    };

    actWrap.appendChild(addRuleInGroupBtn);
    actWrap.appendChild(renameBtn);
    actWrap.appendChild(delGrpBtn);
    hdr.appendChild(arrow); hdr.appendChild(toggleWrap); hdr.appendChild(nameLbl); hdr.appendChild(badge); hdr.appendChild(actWrap);

    // Body
    var body = document.createElement("div");
    body.style.cssText = "padding:" + (isCollapsed ? "0" : "8px 10px 4px") + ";display:" + (isCollapsed ? "none" : "block");

    if (groupRules.length === 0 && !isCollapsed) {
      var empty = document.createElement("div");
      empty.style.cssText = "color:#3a4a5a;font-size:11px;text-align:center;padding:12px 0;font-style:italic";
      empty.textContent = "Noch keine Regeln – klicke + um eine hinzuzufügen";
      body.appendChild(empty);
    }
    groupRules.forEach(function(rule) { body.appendChild(makeRuleRow(rule, rules.indexOf(rule), allGroups)); });

    // Gruppe als Drop-Zone für Regeln von aussen
    body.addEventListener("dragover", function(e) {
      e.preventDefault(); e.stopPropagation();
      body.style.background = "rgba(0,255,200,0.07)";
      body.style.outline = "1px dashed rgba(0,255,200,0.4)";
    });
    body.addEventListener("dragleave", function() {
      body.style.background = ""; body.style.outline = "";
    });
    body.addEventListener("drop", function(e) {
      e.preventDefault(); e.stopPropagation();
      body.style.background = ""; body.style.outline = "";
      var fromIdx = parseInt(e.dataTransfer.getData("text/plain"));
      if (isNaN(fromIdx)) return;
      loadRules(function(rs, gs) {
        if (!rs[fromIdx]) return;
        rs[fromIdx].groupId = group.id;
        saveRules(rs, gs, renderRuleList);
      });
    });
    // Header ebenfalls als Drop-Zone (für collapsed Gruppen)
    hdr.addEventListener("dragover", function(e) {
      e.preventDefault(); e.stopPropagation();
      hdr.style.background = "rgba(0,255,200,0.12)";
    });
    hdr.addEventListener("dragleave", function() {
      hdr.style.background = isActive ? "rgba(0,255,200,0.05)" : "rgba(20,20,30,0.8)";
    });
    hdr.addEventListener("drop", function(e) {
      e.preventDefault(); e.stopPropagation();
      hdr.style.background = isActive ? "rgba(0,255,200,0.05)" : "rgba(20,20,30,0.8)";
      var fromIdx = parseInt(e.dataTransfer.getData("text/plain"));
      if (isNaN(fromIdx)) return;
      loadRules(function(rs, gs) {
        if (!rs[fromIdx]) return;
        rs[fromIdx].groupId = group.id;
        // Gruppe aufklappen damit man den Erfolg sieht
        var g = gs.find(function(x){ return x.id === group.id; });
        if (g) g.collapsed = false;
        saveRules(rs, gs, renderRuleList);
      });
    });

    // Collapse toggle
    hdr.addEventListener("click", function() {
      loadRules(function(rs, gs) {
        var g = gs.find(function(x){ return x.id === group.id; });
        if (g) g.collapsed = !g.collapsed;
        saveRules(rs, gs, renderRuleList);
      });
    });

    wrap.appendChild(hdr); wrap.appendChild(body);
    return wrap;
  }

  // ── Rule Row ─────────────────────────────────────────────────

  function makeRuleRow(rule, i, allGroups) {
    var row = document.createElement("div");
    row.style.cssText = "background:#070e1a;border:1px solid #1a2535;border-radius:6px;padding:7px 10px;margin-bottom:6px;display:flex;align-items:center;gap:8px";
    row.setAttribute("data-rule-index", i);
    row.draggable = true;

    var grip = document.createElement("div");
    grip.title = "Ziehen"; grip.style.cssText = "cursor:grab;flex-shrink:0;display:flex;flex-direction:column;gap:3px;opacity:0.25";
    for (var d = 0; d < 3; d++) { var dl = document.createElement("div"); dl.style.cssText = "width:12px;height:2px;background:#aaa;border-radius:2px"; grip.appendChild(dl); }

    var badgeBtn = document.createElement("button");
    badgeBtn.textContent = rule.active === false ? "⚫" : (rule.severity === "error" ? "🔴" : "🟡");
    badgeBtn.title = rule.active === false ? "Aktivieren" : "Deaktivieren";
    badgeBtn.style.cssText = "background:none;border:none;cursor:pointer;font-size:13px;padding:0;line-height:1;flex-shrink:0";
    badgeBtn.onclick = (function(idx) { return function() {
      loadRules(function(rs, gs) { rs[idx].active = rs[idx].active === false ? true : false; saveRules(rs, gs, renderRuleList); });
    }; })(i);

    var nameSpan = document.createElement("span");
    nameSpan.style.cssText = "flex:1;font-size:12px;color:#bbb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
    nameSpan.textContent = rule.name || rule.description || rule.id;

    var btns = document.createElement("div"); btns.style.cssText = "display:flex;gap:4px;flex-shrink:0";

    var editBtn = document.createElement("button"); editBtn.textContent = "✏"; editBtn.title = "Bearbeiten"; editBtn.style.cssText = "background:#1e3a5f;border:none;color:#4fc3f7;cursor:pointer;border-radius:4px;padding:3px 7px;font-size:12px";
    editBtn.onclick = (function(r, idx) { return function() { addRuleForm(r, idx); }; })(rule, i);

    var copyBtn = document.createElement("button"); copyBtn.textContent = "⧉"; copyBtn.title = "Regel kopieren"; copyBtn.style.cssText = "background:#1a2e1a;border:none;color:#69f0ae;cursor:pointer;border-radius:4px;padding:3px 7px;font-size:12px";
    copyBtn.onclick = (function(r) { return function() {
      loadRules(function(rs, gs) {
        var copy = JSON.parse(JSON.stringify(r));
        copy.id = "R" + String(Date.now()).slice(-6);
        copy.name = (copy.name || copy.description || copy.id) + " (Kopie)";
        copy.description = copy.name;
        rs.push(copy);
        saveRules(rs, gs, renderRuleList);
      });
    }; })(rule);

    var delBtn = document.createElement("button"); delBtn.textContent = "🗑"; delBtn.title = "Löschen"; delBtn.style.cssText = "background:#3a1a1a;border:none;color:#ef4444;cursor:pointer;border-radius:4px;padding:3px 7px;font-size:12px";
    delBtn.onclick = (function(idx) { return function() {
      if (confirm("Regel löschen?")) { loadRules(function(rs, gs) { rs.splice(idx,1); saveRules(rs, gs, renderRuleList); }); }
    }; })(i);

    btns.appendChild(editBtn); btns.appendChild(copyBtn); btns.appendChild(delBtn);
    row.appendChild(grip); row.appendChild(badgeBtn); row.appendChild(nameSpan); row.appendChild(btns);

    row.addEventListener("dragstart", function(e) { e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData("text/plain",String(i)); row.style.opacity="0.4"; });
    row.addEventListener("dragend", function() { row.style.opacity="1"; row.style.borderColor="#1a2535"; });
    row.addEventListener("dragover", function(e) { e.preventDefault(); row.style.borderColor="#4fc3f7"; });
    row.addEventListener("dragleave", function() { row.style.borderColor="#1a2535"; });
    row.addEventListener("drop", function(e) {
      e.preventDefault(); row.style.borderColor="#1a2535";
      var fromIdx = parseInt(e.dataTransfer.getData("text/plain")), toIdx = parseInt(row.getAttribute("data-rule-index"));
      if (fromIdx===toIdx) return;
      loadRules(function(rs,gs){ var moved=rs.splice(fromIdx,1)[0]; rs.splice(toIdx,0,moved); saveRules(rs,gs,renderRuleList); });
    });
    return row;
  }

  // ── Render ───────────────────────────────────────────────────

  function renderRuleList() {
    var list = document.getElementById("sapRuleList");
    if (!list) return;
    loadRules(function(rules, groups) {
      list.innerHTML = "";

      groups.forEach(function(group) {
        list.appendChild(makeGroupBlock(group, rules, groups));
      });

      var ungrouped = rules.filter(function(r) { return !r.groupId; });
      if (ungrouped.length > 0) {
        var sep = document.createElement("div");
        sep.style.cssText = "font-size:10px;color:#3a4a5a;text-transform:uppercase;letter-spacing:0.08em;margin:10px 0 6px 2px";
        sep.textContent = ungrouped.length + " Regel" + (ungrouped.length !== 1 ? "n" : "") + " ohne Gruppe";
        list.appendChild(sep);
        ungrouped.forEach(function(rule) { list.appendChild(makeRuleRow(rule, rules.indexOf(rule), groups)); });
      }

      if (rules.length === 0 && groups.length === 0) {
        list.innerHTML = "<div style='color:#666;text-align:center;padding:24px;font-size:12px'>Noch keine Regeln oder Gruppen.<br><span style=\"color:#3a4a5a;font-size:11px\">Erstelle eine Gruppe mit dem + Gruppe Button oben.</span></div>";
      }
    });
  }

  // ── Panel ────────────────────────────────────────────────────

  function createPanel() {
    var panel = document.createElement("div");
    panel.id = "sapRuleBuilderPanel";
    Object.assign(panel.style, {
      position:"fixed", top:"20px", right:"380px", width:"480px", maxHeight:"82vh", overflowY:"auto",
      background:"linear-gradient(160deg,#0a1628 0%,#0b1e38 55%,#070f1e 100%)",
      border:"1.5px solid rgba(0,255,200,0.35)", borderRadius:"12px",
      boxShadow:"0 0 0 1px rgba(0,255,200,0.08),0 0 20px rgba(0,255,200,0.18),0 8px 40px rgba(0,0,0,0.75)",
      zIndex:"2147483646", fontFamily:"system-ui,sans-serif", fontSize:"13px", color:"#c8f5ed", display:"none"
    });

    var dh = document.createElement("div");
    Object.assign(dh.style, { display:"flex", alignItems:"center", justifyContent:"center", gap:"3px", padding:"7px 12px", cursor:"grab", userSelect:"none", background:"rgba(0,255,200,0.03)", borderBottom:"1px solid rgba(0,255,200,0.08)", borderRadius:"12px 12px 0 0" });
    for (var _g=0;_g<6;_g++) { var gl=document.createElement("div"); Object.assign(gl.style,{width:"3px",height:(_g===2||_g===3)?"16px":"12px",borderRadius:"2px",background:"rgba(0,255,200,0.25)"}); dh.appendChild(gl); }

    var hdr = document.createElement("div");
    hdr.style.cssText = "padding:10px 16px;border-bottom:1px solid rgba(0,255,200,0.12);display:flex;justify-content:space-between;align-items:center;gap:8px;background:linear-gradient(135deg,#0a1628,#0b1e38)";
    var ttl = document.createElement("strong"); ttl.textContent = "⚙ Regel-Editor"; ttl.style.fontSize = "14px";

    var headerRight = document.createElement("div"); headerRight.style.cssText = "display:flex;gap:6px;align-items:center";
    var newGrpBtn = document.createElement("button");
    newGrpBtn.textContent = "+ Gruppe"; newGrpBtn.title = "Neue Regelgruppe erstellen";
    newGrpBtn.style.cssText = "padding:4px 10px;background:#0f3460;border:1px solid rgba(0,255,200,0.4);border-radius:5px;color:#00ffc8;cursor:pointer;font-size:11px;font-weight:bold";
    newGrpBtn.onclick = function() {
      openGroupDialog(null, function(name) {
        loadRules(function(rs, gs) { gs.push({ id:"G"+Date.now(), name:name, active:true, collapsed:false }); saveRules(rs, gs, renderRuleList); });
      });
    };
    var closeBtn = document.createElement("button"); closeBtn.style.cssText = "background:none;border:none;color:#aaa;cursor:pointer;font-size:18px;line-height:1"; closeBtn.textContent = "✕";
    closeBtn.onclick = function() { panel.style.display = "none"; };
    headerRight.appendChild(newGrpBtn); headerRight.appendChild(closeBtn);
    hdr.appendChild(ttl); hdr.appendChild(headerRight);

    var bdy = document.createElement("div"); bdy.style.padding = "14px 16px";
    var ruleListEl = document.createElement("div"); ruleListEl.id = "sapRuleList";
    var addBtn = document.createElement("button"); addBtn.textContent = "+ Neue Regel (ohne Gruppe)"; addBtn.style.cssText = "width:100%;padding:8px;margin-top:8px;background:none;border:1px dashed #2a3a4a;border-radius:6px;color:#3a5a6a;cursor:pointer;font-size:11px";
    addBtn.onclick = function() { addRuleForm(null); };

    var aiBtn = document.createElement("button");
    aiBtn.textContent = "🤖 Regel per KI generieren";
    aiBtn.style.cssText = "width:100%;padding:8px;margin-top:6px;background:#0a1e2a;border:1px dashed #4fc3f7;border-radius:6px;color:#4fc3f7;cursor:pointer;font-size:11px;font-weight:600";
    aiBtn.onclick = function() { _openRuleGenModal(null); };

    bdy.appendChild(ruleListEl); bdy.appendChild(addBtn); bdy.appendChild(aiBtn);

    panel.appendChild(dh); panel.appendChild(hdr); panel.appendChild(bdy);
    document.body.appendChild(panel);

    dh.addEventListener("mousedown", function(e) {
      var sx=e.clientX, sy=e.clientY, r=panel.getBoundingClientRect(), ol=r.left, ot=r.top;
      panel.style.right="auto"; panel.style.bottom="auto"; panel.style.left=ol+"px"; panel.style.top=ot+"px";
      e.preventDefault();
      function mv(e2){ panel.style.left=(ol+e2.clientX-sx)+"px"; panel.style.top=(ot+e2.clientY-sy)+"px"; }
      function up(){ document.removeEventListener("mousemove",mv); document.removeEventListener("mouseup",up); }
      document.addEventListener("mousemove",mv); document.addEventListener("mouseup",up);
    });

    renderRuleList();
    return panel;
  }

  // ── Public API ───────────────────────────────────────────────
  window.SAPRuleBuilder = {
    open: function() {
      var panel = document.getElementById("sapRuleBuilderPanel") || createPanel();
      panel.style.display = panel.style.display === "none" ? "block" : "none";
    },
    // Für validation.js: Regel aktiv wenn rule.active !== false UND Gruppe aktiv
    isRuleActive: function(rule, groups) {
      if (rule.active === false) return false;
      if (!rule.groupId) return true;
      var g = (groups || []).find(function(x){ return x.id === rule.groupId; });
      return !g || g.active !== false;
    }
  };

  // ── KI Regel-Generator Modal ─────────────────────────────────
  function _openRuleGenModal(targetGroupId) {
    var existing = document.getElementById("sapRuleGenModal");
    if (existing) { existing.remove(); return; }

    var overlay = document.createElement("div");
    overlay.id = "sapRuleGenModal";
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:2147483647;display:flex;align-items:center;justify-content:center";

    var box = document.createElement("div");
    box.style.cssText = "background:#0d1117;border:1px solid #4fc3f7;border-radius:12px;padding:20px;width:480px;max-width:94vw;font-family:system-ui,sans-serif;box-shadow:0 16px 60px rgba(0,0,0,0.8)";

    var title = document.createElement("div");
    title.style.cssText = "font-size:14px;font-weight:700;color:#4fc3f7;margin-bottom:12px";
    title.textContent = "🤖 Regel per KI generieren";

    var hint = document.createElement("div");
    hint.style.cssText = "font-size:11px;color:#6b7280;margin-bottom:10px;line-height:1.5";
    hint.textContent = "Beschreibe die Regel auf Deutsch. Beispiel: \"Wenn Land gleich DE, dann muss Steuernummer mit DE beginnen.\"";

    // Feld-Suchfilter
    var fieldFilterWrap = document.createElement("div");
    fieldFilterWrap.style.cssText = "margin-bottom:8px";
    var fieldFilterLabel = document.createElement("div");
    fieldFilterLabel.style.cssText = "font-size:10px;color:#4b5563;margin-bottom:3px";
    fieldFilterLabel.textContent = "🔍 Relevante Felder filtern (spart Kosten) – leer = alle bis 30";
    var fieldFilterInp = document.createElement("input");
    fieldFilterInp.type = "text";
    fieldFilterInp.placeholder = "z.B. gewicht wiederbeschaffung land";
    fieldFilterInp.style.cssText = "width:100%;padding:6px 8px;background:#050b12;border:1px solid #1e3a5f;border-radius:5px;color:#e0e0e0;font-size:11px;outline:none;box-sizing:border-box";
    var fieldCountEl = document.createElement("div");
    fieldCountEl.style.cssText = "font-size:10px;color:#374151;margin-top:2px";
    fieldCountEl.textContent = "Max. 30 Felder werden gesendet";

    fieldFilterInp.addEventListener("input", function() {
      var q = fieldFilterInp.value.trim().toLowerCase();
      var count = q ? ALL_FIELDS.filter(function(f) {
        return q.split(" ").some(function(w) { return w && f.name.toLowerCase().indexOf(w) !== -1; });
      }).length : Math.min(ALL_FIELDS.length, 30);
      fieldCountEl.textContent = count + " Felder werden gesendet";
    });

    fieldFilterWrap.appendChild(fieldFilterLabel);
    fieldFilterWrap.appendChild(fieldFilterInp);
    fieldFilterWrap.appendChild(fieldCountEl);

    var textarea = document.createElement("textarea");
    textarea.style.cssText = "width:100%;height:80px;background:#050b12;border:1px solid #1e3a5f;border-radius:6px;color:#e0e0e0;font-size:12px;padding:8px;outline:none;resize:vertical;box-sizing:border-box;font-family:system-ui,sans-serif";
    textarea.placeholder = "z.B. Wenn Buchungskreis = 1000 und Land ist leer, dann Fehler melden.";

    var preview = document.createElement("pre");
    preview.style.cssText = "background:#050b12;border:1px solid #1e3a5f;border-radius:6px;color:#4ade80;font-size:11px;padding:8px;margin-top:10px;max-height:160px;overflow-y:auto;display:none;white-space:pre-wrap;word-break:break-all";

    var statusEl = document.createElement("div");
    statusEl.style.cssText = "font-size:11px;color:#6b7280;margin-top:8px;min-height:16px";

    var btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:8px;margin-top:12px";

    var genBtn = document.createElement("button");
    genBtn.textContent = "✨ Generieren";
    genBtn.style.cssText = "flex:1;padding:9px;background:#0f3460;border:1px solid #4fc3f7;border-radius:7px;color:#4fc3f7;font-size:12px;font-weight:700;cursor:pointer";

    var addGenBtn = document.createElement("button");
    addGenBtn.textContent = "✓ Übernehmen";
    addGenBtn.style.cssText = "flex:1;padding:9px;background:#0a1e10;border:1px solid #4ade80;border-radius:7px;color:#4ade80;font-size:12px;font-weight:700;cursor:pointer;display:none";

    var cancelBtn = document.createElement("button");
    cancelBtn.textContent = "Abbrechen";
    cancelBtn.style.cssText = "padding:9px 14px;background:none;border:1px solid #374151;border-radius:7px;color:#4b5563;font-size:12px;cursor:pointer";
    cancelBtn.onclick = function() { overlay.remove(); };

    var _generatedRule = null;

    genBtn.onclick = function() {
      var input = textarea.value.trim();
      if (!input) return;

      chrome.storage.local.get("sapGPApiKey", function(d) {
        if (!d.sapGPApiKey) {
          statusEl.textContent = "⚠ Kein API-Key – bitte im GP-Panel oben eintragen.";
          statusEl.style.color = "#f87171";
          return;
        }

        // Feldliste: gefiltert wenn Suchbegriff vorhanden, sonst max 30
        var q = fieldFilterInp.value.trim().toLowerCase();
        var filtered = q
          ? ALL_FIELDS.filter(function(f) {
              return q.split(" ").some(function(w) { return w && f.name.toLowerCase().indexOf(w) !== -1; });
            })
          : ALL_FIELDS.slice(0, 30);
        var fieldList = filtered.map(function(f) { return f.name + ":" + f.id; }).join("|");
        fieldCountEl.textContent = filtered.length + " Felder gesendet";

        genBtn.disabled = true;
        genBtn.textContent = "⏳ Generiere…";
        statusEl.textContent = "";
        preview.style.display = "none";
        addGenBtn.style.display = "none";
        _generatedRule = null;

        chrome.runtime.sendMessage({
          type: "sapRuleGenerate",
          apiKey: d.sapGPApiKey,
          userInput: input,
          fieldList: fieldList
        }, function(response) {
          genBtn.disabled = false;
          genBtn.textContent = "✨ Generieren";

          if (!response || !response.ok) {
            statusEl.textContent = "⚠ Fehler: " + (response && response.error ? response.error : "Keine Antwort");
            statusEl.style.color = "#f87171";
            return;
          }

          var text = (response.data.content && response.data.content[0] && response.data.content[0].text) || "";
          var match = text.trim().match(/\{[\s\S]*\}/);
          if (!match) {
            statusEl.textContent = "⚠ Antwort konnte nicht geparst werden.";
            statusEl.style.color = "#f87171";
            preview.textContent = text;
            preview.style.display = "block";
            return;
          }

          try {
            _generatedRule = JSON.parse(match[0]);
            _generatedRule.id = "R" + String(Date.now()).slice(-4);
            if (targetGroupId) _generatedRule.groupId = targetGroupId;
            preview.textContent = JSON.stringify(_generatedRule, null, 2);
            preview.style.display = "block";
            addGenBtn.style.display = "block";
            var nCond = (_generatedRule.conditions || []).length;
            var nCheck = (_generatedRule.checks || []).length;
            statusEl.textContent = "✓ Generiert: " + nCond + " WENN, " + nCheck + " DANN – bitte prüfen und übernehmen.";
            statusEl.style.color = "#4ade80";
          } catch(e) {
            statusEl.textContent = "⚠ JSON-Parse-Fehler.";
            statusEl.style.color = "#f87171";
            preview.textContent = match[0];
            preview.style.display = "block";
          }
        });
      });
    };

    addGenBtn.onclick = function() {
      if (!_generatedRule) return;
      overlay.remove();
      addRuleForm(_generatedRule, undefined, targetGroupId);
    };

    btnRow.appendChild(genBtn); btnRow.appendChild(addGenBtn); btnRow.appendChild(cancelBtn);
    box.appendChild(title); box.appendChild(hint); box.appendChild(fieldFilterWrap); box.appendChild(textarea);
    box.appendChild(preview); box.appendChild(statusEl); box.appendChild(btnRow);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    overlay.addEventListener("click", function(e) { if (e.target === overlay) overlay.remove(); });
    textarea.focus();
  }


})();
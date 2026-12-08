# SAP Wizard – Unit Tests

141 Tests für die pure Logik-Funktionen der Extension.
Kein Browser, kein SAP, keine Chrome-API nötig.

## Setup (einmalig)

```bash
npm install
```

## Tests ausführen

```bash
npm test
```

Ausgabe:
```
✓ tests/evalOperator.test.js  (69 tests)
✓ tests/matType.test.js       (50 tests)  
✓ tests/naming.test.js        (22 tests)

Tests  141 passed (141)
```

## Watch-Modus (läuft bei jeder Datei-Änderung automatisch)

```bash
npm run test:watch
```

## Was wird getestet

### `tests/evalOperator.test.js` (69 Tests)
Alle Vergleichsoperatoren aus `validation.js`:
- Gleichheit: `eq`, `neq`, `istGleich`, `istUngleich`
- Leer-Prüfung: `istLeer`, `istNichtLeer`  
- Numerisch: `groesserAls`, `kleinerAls`, `groesserOderGleich`, `kleinerOderGleich`
- Listen: `istEinerVon`, `istKeinerVon`
- Text: `enthaelt`, `beginntMit`, `enthaeltNicht`
- Regex: `passtAufMuster`, `passtNichtAufMuster`
- Feld-gegen-Feld: `eqField`, `neqField`
- Null/undefined Handling

### `tests/matType.test.js` (50 Tests)
Nummernkreis-Logik aus `sap-wizard-analytics.js` und `sap-wizard-vollstaendigkeit.js`:
- `matType()`: gibt Materialtyp zurück (FERT, HALB, BM, VERP, ROH, ZUKAUF, WKZG, ROHM, MISCH)
- `mdmFilterId()`: welcher MDM-Filter-Button passt zu einer Materialnummer
- `matnrInRange()`: prüft ob Materialnummer im korrekten Nummernkreis liegt
- `isValidWerk()`: Werk 1000 / 2000 Validierung

### `tests/naming.test.js` (22 Tests)
SAP Naming Conventions als ausführbare Dokumentation:
- Automation-Teile: `"Automation | Bezeichnung | Anl-Nr."`
- PM/HM-Teile: `"PM | ..."` / `"HM | ..."`
- Werkzeug-Kürzel: `|X|`, `|U|`, `|EP|`, `|EW|`
- Greifer: `"Spritzteil | Greifer"`
- Materialnummer-Format-Regex
- Preiseinheit-Validierung

## Struktur

```
sap-wizard-tests/
├── src/
│   └── utils.js          ← extrahierte Pure Functions (kein Chrome-API)
├── tests/
│   ├── evalOperator.test.js
│   ├── matType.test.js
│   └── naming.test.js
├── package.json
└── README.md
```

## Neue Tests hinzufügen

1. In `src/utils.js` die Funktion exportieren (falls noch nicht)
2. In `tests/` eine neue `*.test.js` Datei anlegen
3. `npm test` – läuft automatisch

## Playwright (E2E) – später

Für Tests gegen das echte SAP-Testsystem:
```bash
npm install --save-dev @playwright/test
npx playwright install chromium
```

Konfiguration: `playwright.config.js` mit Extension-Pfad und
`https://sap-test.example.com` als Basis-URL.

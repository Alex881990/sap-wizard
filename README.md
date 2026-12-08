# SAP Wizard

Chrome-Erweiterung (Manifest V3), die das Anlegen, Prüfen und Vergleichen von Materialstämmen in SAP S/4HANA (WebGUI) automatisiert. Entwickelt von Alex Sierra und produktiv im Stammdatenmanagement eingesetzt.

Interaktive Demos mit Beispieldaten: [alexsierra.ch](https://alexsierra.ch)

## Funktionen

- **Geführte Materialanlage** (MM01/MM02) mit Feldverantwortung pro Abteilung
- **Werkserweiterung:** überträgt die relevanten Felder eines Materials in einem Durchlauf auf ein zweites Werk und validiert das Ergebnis
- **Vollständigkeitscheck über OData:** Stücklisten, Arbeitspläne, Fertigungsversionen, Preise und Packvorschriften
- **Regel-Engine** mit Vergleichsoperatoren und Regel-Editor; Prüfregeln in natürlicher Sprache werden per LLM-API in strukturierte Regeln übersetzt
- **Material-Vergleich** und Soll-Ist-Abgleich per Excel-Import
- **Geschäftspartner-Assistent**, Command Palette (Ctrl+K), Klickweg-Recorder, Fehlerprotokoll

## Aufbau

- `manifest.json`, `background.js`: Service Worker, Message Routing, Batch-Abläufe
- `content.js`, `validation.js`, `rule-builder.js`: Oberfläche im SAP WebGUI, Prüflogik, Regel-Editor
- `sap-wizard-*.js`: einzelne Module (Werkserweiterung, Vollständigkeit, Vergleich, Excel-Prüfung, Palette, Recorder …)
- `sap-wizard-tests/`: 141 Unit-Tests mit Vitest für die Kernlogik

## Tests

```bash
cd sap-wizard-tests
npm install
npm test
```

## Hinweis

Alle firmenspezifischen Angaben (Serveradressen, Werke, Organisationsdaten) wurden durch Platzhalter ersetzt, z. B. `sap.example.com`, Werk `1000`/`2000`. Für den Einsatz müssen sie an das eigene SAP-System angepasst werden.

## Entstehung

Entwickelt von Februar bis April 2026 im Stammdatenmanagement und dort produktiv eingesetzt. Für diese Veröffentlichung im Dezember 2026 habe ich die Firmendaten durch Beispielwerte ersetzt, deshalb beginnt der Verlauf hier neu.

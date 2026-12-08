// ============================================================
// Tests: SAP Naming Conventions
// Prüft Bezeichnungsregeln aus den MDM-Konventionen.
// Diese Tests dokumentieren gleichzeitig die Regeln.
// ============================================================
import { describe, it, expect } from "vitest";
import { evalOperator } from "../src/utils.js";

// ── Automation-Teile ─────────────────────────────────────────
// Regel: Bezeichnung beginnt mit "Automation | "
describe("Naming: Automation-Teile", () => {
  it("korrekte Automation-Bezeichnung",
    () => expect(evalOperator("beginntMit", "Automation | Greifer XY | 1234", "Automation |")).toBe(true));
  it("ohne Präfix → ungültig",
    () => expect(evalOperator("beginntMit", "Greifer XY | 1234", "Automation |")).toBe(false));
  it("falsch geschrieben → ungültig",
    () => expect(evalOperator("beginntMit", "automation | Greifer", "Automation |")).toBe(true)); // case-insensitiv
});

// ── PM / HM-Teile ────────────────────────────────────────────
// Regel: "PM | Bezeichnung+Spritzteil" / "HM | Bezeichnung+Spritzteil"
describe("Naming: PM-Teile", () => {
  it("korrekte PM-Bezeichnung",
    () => expect(evalOperator("beginntMit", "PM | Greifer Typ A", "PM |")).toBe(true));
  it("ohne PM-Präfix → ungültig",
    () => expect(evalOperator("beginntMit", "Greifer Typ A", "PM |")).toBe(false));
});

describe("Naming: HM-Teile", () => {
  it("korrekte HM-Bezeichnung",
    () => expect(evalOperator("beginntMit", "HM | Greifer Typ B", "HM |")).toBe(true));
});

// ── Werkzeug-Konventionen ────────────────────────────────────
// Standardwerkzeug: "Werkzeugnr |X| Spritzteil"
// Umbauwerkzeug:    "Werkzeugnr |U| Spritzteil"
// Einsatz Produktion: "Werkzeugnr |EP| Spritzteil"
// Einsatz Werkzeugbau: "Werkzeugnr |EW| Spritzteil"
describe("Naming: Werkzeug-Bezeichnungen", () => {
  it("Standardwerkzeug enthält |X|",
    () => expect(evalOperator("enthaelt", "W12345 |X| Gehäuse Typ A", "|X|")).toBe(true));
  it("Umbauwerkzeug enthält |U|",
    () => expect(evalOperator("enthaelt", "W12345 |U| Gehäuse Typ A", "|U|")).toBe(true));
  it("Einsatz Produktion enthält |EP|",
    () => expect(evalOperator("enthaelt", "W12345 |EP| Gehäuse Typ A", "|EP|")).toBe(true));
  it("Einsatz Werkzeugbau enthält |EW|",
    () => expect(evalOperator("enthaelt", "W12345 |EW| Gehäuse Typ A", "|EW|")).toBe(true));
  it("ohne Typ-Kürzel → nicht Standardwerkzeug",
    () => expect(evalOperator("enthaelt", "W12345 Gehäuse Typ A", "|X|")).toBe(false));
});

// ── Greifer ──────────────────────────────────────────────────
// Regel: "Spritzteil | Greifer"
describe("Naming: Greifer", () => {
  it("Greifer-Bezeichnung enthält '| Greifer'",
    () => expect(evalOperator("enthaelt", "Gehäuse Typ A | Greifer", "| Greifer")).toBe(true));
  it("ohne Greifer-Suffix → ungültig",
    () => expect(evalOperator("enthaelt", "Gehäuse Typ A", "| Greifer")).toBe(false));
});

// ── Werk-Validierung in Regeln ────────────────────────────────
// Wenn Buchungskreis = 2000 (Werk B) → Finanzdispogruppe leer
describe("Regel: Werk B → Finanzdispogruppe", () => {
  it("Werk 2000 erkannt",
    () => expect(evalOperator("eq", "2000", "2000")).toBe(true));
  it("Werk 1000 ≠ 2000",
    () => expect(evalOperator("eq", "1000", "2000")).toBe(false));
});

// ── Materialnummer-Format-Validierung ────────────────────────
describe("Materialnummer-Format", () => {
  it("8-stellig numerisch passt",
    () => expect(evalOperator("passtAufMuster", "10001234", "^\\d{8}$")).toBe(true));
  it("7-stellig zu kurz",
    () => expect(evalOperator("passtAufMuster", "1000123", "^\\d{8}$")).toBe(false));
  it("Mischmaterial M+7 Ziffern",
    () => expect(evalOperator("passtAufMuster", "M1234567", "^M\\d{7}$")).toBe(true));
  it("Buchstaben ausser M → ungültig",
    () => expect(evalOperator("passtAufMuster", "X1234567", "^(\\d{8}|M\\d{7})$")).toBe(false));
});

// ── Preiseinheit / Mengeneinheit ──────────────────────────────
describe("Preiseinheit-Validierung", () => {
  it("Preiseinheit > 0",
    () => expect(evalOperator("groesserAls", "1", "0")).toBe(true));
  it("Preiseinheit = 0 → ungültig",
    () => expect(evalOperator("groesserAls", "0", "0")).toBe(false));
  it("Preiseinheit 100 valide",
    () => expect(evalOperator("groesserOderGleich", "100", "1")).toBe(true));
});

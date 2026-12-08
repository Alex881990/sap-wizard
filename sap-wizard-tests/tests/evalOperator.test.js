// ============================================================
// Tests: evalOperator
// Prüft alle Vergleichsoperatoren aus validation.js
// ============================================================
import { describe, it, expect } from "vitest";
import { evalOperator } from "../src/utils.js";

// ── Gleichheit ────────────────────────────────────────────────
describe("eq / istGleich", () => {
  it("gleiche Strings → true",          () => expect(evalOperator("eq", "ABC", "ABC")).toBe(true));
  it("verschiedene Strings → false",    () => expect(evalOperator("eq", "ABC", "XYZ")).toBe(false));
  it("Gross-/Kleinschreibung zählt",    () => expect(evalOperator("eq", "abc", "ABC")).toBe(false));
  it("Alias istGleich funktioniert",    () => expect(evalOperator("istGleich", "X", "X")).toBe(true));
  it("Leerzeichen werden getrimmt",     () => expect(evalOperator("eq", "  ABC  ", "ABC")).toBe(true));
  it("Zahlen als String verglichen",    () => expect(evalOperator("eq", "100", "100")).toBe(true));
});

describe("neq / istUngleich", () => {
  it("verschiedene Werte → true",       () => expect(evalOperator("neq", "A", "B")).toBe(true));
  it("gleiche Werte → false",           () => expect(evalOperator("neq", "A", "A")).toBe(false));
  it("Alias istUngleich funktioniert",  () => expect(evalOperator("istUngleich", "A", "B")).toBe(true));
});

// ── Leer / nicht leer ─────────────────────────────────────────
describe("istLeer / empty", () => {
  it("leerer String → true",            () => expect(evalOperator("istLeer", "", "")).toBe(true));
  it("nur Leerzeichen → true",          () => expect(evalOperator("istLeer", "   ", "")).toBe(true));
  it("gefüllter String → false",        () => expect(evalOperator("istLeer", "X", "")).toBe(false));
  it("Alias empty funktioniert",        () => expect(evalOperator("empty", "", "")).toBe(true));
});

describe("istNichtLeer / notEmpty", () => {
  it("gefüllter String → true",         () => expect(evalOperator("istNichtLeer", "X", "")).toBe(true));
  it("leerer String → false",           () => expect(evalOperator("istNichtLeer", "", "")).toBe(false));
  it("Alias notEmpty funktioniert",     () => expect(evalOperator("notEmpty", "ABC", "")).toBe(true));
});

// ── Null / undefined ──────────────────────────────────────────
describe("null / undefined Handling", () => {
  it("null → immer false",              () => expect(evalOperator("eq", null, "")).toBe(false));
  it("undefined → immer false",         () => expect(evalOperator("istNichtLeer", undefined, "")).toBe(false));
  it("null bei istLeer → false",        () => expect(evalOperator("istLeer", null, "")).toBe(false));
});

// ── Numerische Vergleiche ─────────────────────────────────────
describe("groesserAls / gt", () => {
  it("10 > 5 → true",                   () => expect(evalOperator("groesserAls", "10", "5")).toBe(true));
  it("5 > 10 → false",                  () => expect(evalOperator("groesserAls", "5", "10")).toBe(false));
  it("5 > 5 → false",                   () => expect(evalOperator("groesserAls", "5", "5")).toBe(false));
  it("Alias gt funktioniert",           () => expect(evalOperator("gt", "10", "5")).toBe(true));
  it("Dezimalzahlen",                   () => expect(evalOperator("groesserAls", "1.5", "1.4")).toBe(true));
});

describe("groesserOderGleich / gte", () => {
  it("10 >= 10 → true",                 () => expect(evalOperator("groesserOderGleich", "10", "10")).toBe(true));
  it("11 >= 10 → true",                 () => expect(evalOperator("groesserOderGleich", "11", "10")).toBe(true));
  it("9 >= 10 → false",                 () => expect(evalOperator("groesserOderGleich", "9", "10")).toBe(false));
});

describe("kleinerAls / lt", () => {
  it("5 < 10 → true",                   () => expect(evalOperator("kleinerAls", "5", "10")).toBe(true));
  it("10 < 5 → false",                  () => expect(evalOperator("kleinerAls", "10", "5")).toBe(false));
  it("5 < 5 → false",                   () => expect(evalOperator("kleinerAls", "5", "5")).toBe(false));
});

describe("kleinerOderGleich / lte", () => {
  it("5 <= 5 → true",                   () => expect(evalOperator("kleinerOderGleich", "5", "5")).toBe(true));
  it("4 <= 5 → true",                   () => expect(evalOperator("kleinerOderGleich", "4", "5")).toBe(true));
  it("6 <= 5 → false",                  () => expect(evalOperator("kleinerOderGleich", "6", "5")).toBe(false));
});

// ── Listen ────────────────────────────────────────────────────
describe("istEinerVon / inList", () => {
  it("Wert in Liste → true",            () => expect(evalOperator("istEinerVon", "B", "A,B,C")).toBe(true));
  it("Wert nicht in Liste → false",     () => expect(evalOperator("istEinerVon", "D", "A,B,C")).toBe(false));
  it("Leerzeichen um Komma toleriert",  () => expect(evalOperator("istEinerVon", "B", "A, B, C")).toBe(true));
  it("Einzelwert in Liste",             () => expect(evalOperator("istEinerVon", "A", "A")).toBe(true));
  it("Alias inList funktioniert",       () => expect(evalOperator("inList", "X", "X,Y,Z")).toBe(true));
  // SAP-spezifisch: Materialtypen
  it("FERT in Materialtyp-Liste",       () => expect(evalOperator("istEinerVon", "FERT", "FERT,HALB,ROH")).toBe(true));
  it("VERP nicht in FERT/HALB-Liste",   () => expect(evalOperator("istEinerVon", "VERP", "FERT,HALB")).toBe(false));
});

describe("istKeinerVon / notInList", () => {
  it("Wert nicht in Liste → true",      () => expect(evalOperator("istKeinerVon", "D", "A,B,C")).toBe(true));
  it("Wert in Liste → false",           () => expect(evalOperator("istKeinerVon", "B", "A,B,C")).toBe(false));
});

// ── Text ──────────────────────────────────────────────────────
describe("enthaelt / contains", () => {
  it("Teilstring gefunden → true",      () => expect(evalOperator("enthaelt", "Hersteller ABC", "ABC")).toBe(true));
  it("Teilstring nicht gefunden",       () => expect(evalOperator("enthaelt", "Hersteller ABC", "XYZ")).toBe(false));
  it("Case-insensitiv",                 () => expect(evalOperator("enthaelt", "Granulat Rot", "granulat")).toBe(true));
  it("Alias contains funktioniert",     () => expect(evalOperator("contains", "Test", "es")).toBe(true));
});

describe("beginntMit / startsWith", () => {
  it("Präfix passt → true",             () => expect(evalOperator("beginntMit", "Automation | X", "Automation")).toBe(true));
  it("Präfix passt nicht → false",      () => expect(evalOperator("beginntMit", "Spritzteil | X", "Automation")).toBe(false));
  it("Case-insensitiv",                 () => expect(evalOperator("beginntMit", "automation | X", "Automation")).toBe(true));
  // SAP Naming Convention: Automation-Teile beginnen mit "Automation |"
  it("Automation-Bezeichnung korrekt",  () => expect(evalOperator("beginntMit", "Automation | Greifer | 1234", "Automation |")).toBe(true));
  it("PM-Teil beginnt mit 'PM |'",      () => expect(evalOperator("beginntMit", "PM | Greifer Typ A", "PM |")).toBe(true));
  it("HM-Teil beginnt mit 'HM |'",      () => expect(evalOperator("beginntMit", "HM | Greifer Typ B", "HM |")).toBe(true));
});

describe("enthaeltNicht / notContains", () => {
  it("String nicht enthalten → true",   () => expect(evalOperator("enthaeltNicht", "Granulat Rot", "Blau")).toBe(true));
  it("String enthalten → false",        () => expect(evalOperator("enthaeltNicht", "Granulat Rot", "Rot")).toBe(false));
});

// ── Regex ─────────────────────────────────────────────────────
describe("passtAufMuster / regex", () => {
  it("gültiger Regex passt → true",     () => expect(evalOperator("passtAufMuster", "10001234", "^1000")).toBe(true));
  it("Regex passt nicht → false",       () => expect(evalOperator("passtAufMuster", "20001234", "^1000")).toBe(false));
  it("ungültiger Regex → false",        () => expect(evalOperator("passtAufMuster", "ABC", "[ungültig")).toBe(false));
  it("Alias regex funktioniert",        () => expect(evalOperator("regex", "10001234", "^\\d{8}$")).toBe(true));
  // SAP Materialnummern-Muster
  it("FERT-Nummernkreis Regex",         () => expect(evalOperator("passtAufMuster", "10001234", "^1000\\d{4}$")).toBe(true));
  it("HALB-Nummernkreis Regex",         () => expect(evalOperator("passtAufMuster", "20001234", "^2000\\d{4}$")).toBe(true));
  it("Mischmaterial M-Präfix",          () => expect(evalOperator("passtAufMuster", "M1234567", "^M\\d{7}$")).toBe(true));
});

describe("passtNichtAufMuster / notRegex", () => {
  it("Regex passt nicht → true",        () => expect(evalOperator("passtNichtAufMuster", "20001234", "^1000")).toBe(true));
  it("Regex passt → false",             () => expect(evalOperator("passtNichtAufMuster", "10001234", "^1000")).toBe(false));
});

// ── eqField / neqField (Feld-gegen-Feld) ─────────────────────
describe("eqField / neqField", () => {
  it("gleiche Felder → true",           () => expect(evalOperator("eqField", "1000", "werk", { werk: "1000" })).toBe(true));
  it("verschiedene Felder → false",     () => expect(evalOperator("eqField", "1000", "werk", { werk: "2000" })).toBe(false));
  it("neqField verschiedene → true",    () => expect(evalOperator("neqField", "1000", "werk", { werk: "2000" })).toBe(true));
  it("neqField gleiche → false",        () => expect(evalOperator("neqField", "1000", "werk", { werk: "1000" })).toBe(false));
  it("ohne Cache: expected als Wert",   () => expect(evalOperator("eqField", "1000", "1000", null)).toBe(true));
});

// ── unbekannter Operator ──────────────────────────────────────
describe("unbekannter Operator", () => {
  it("returns false",                   () => expect(evalOperator("nichtExistent", "A", "A")).toBe(false));
});

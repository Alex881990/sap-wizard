// ============================================================
// Tests: matType + mdmFilterId + matnrInRange + isValidWerk
// Nummernkreis-Logik aus analytics.js und vollstaendigkeit.js
// ============================================================
import { describe, it, expect } from "vitest";
import { matType, mdmFilterId, matnrInRange, isValidWerk, WERKE } from "../src/utils.js";

// ── matType ───────────────────────────────────────────────────
describe("matType – FERT", () => {
  it("10001234 → FERT",   () => expect(matType("10001234")).toBe("FERT"));
  it("10009999 → FERT",   () => expect(matType("10009999")).toBe("FERT"));
  it("10000000 → FERT",   () => expect(matType("10000000")).toBe("FERT"));
});

describe("matType – HALB", () => {
  it("20001234 → HALB",   () => expect(matType("20001234")).toBe("HALB"));
  it("20009999 → HALB",   () => expect(matType("20009999")).toBe("HALB"));
});

describe("matType – BM (Betriebsmittel)", () => {
  it("15001234 → BM",     () => expect(matType("15001234")).toBe("BM"));
  it("15009999 → BM",     () => expect(matType("15009999")).toBe("BM"));
});

describe("matType – VERP (Verpackung)", () => {
  it("35001234 → VERP",   () => expect(matType("35001234")).toBe("VERP"));
  it("55001234 → VERP",   () => expect(matType("55001234")).toBe("VERP"));
});

describe("matType – ROH", () => {
  it("45001234 → ROH",    () => expect(matType("45001234")).toBe("ROH"));
  it("40001234 → ROH",    () => expect(matType("40001234")).toBe("ROH"));
});

describe("matType – ZUKAUF", () => {
  it("60001234 → ZUKAUF", () => expect(matType("60001234")).toBe("ZUKAUF"));
  it("75001234 → ZUKAUF", () => expect(matType("75001234")).toBe("ZUKAUF"));
});

describe("matType – WKZG (Werkzeug)", () => {
  it("65001234 → WKZG",   () => expect(matType("65001234")).toBe("WKZG"));
});

describe("matType – ROHM (Rohmaterial)", () => {
  it("70001234 → ROHM",   () => expect(matType("70001234")).toBe("ROHM"));
});

describe("matType – MISCH (Mischmaterial)", () => {
  it("M1234567 → MISCH",  () => expect(matType("M1234567")).toBe("MISCH"));
  it("m1234567 → MISCH",  () => expect(matType("m1234567")).toBe("MISCH")); // klein m
});

describe("matType – unbekannt", () => {
  it("leer → ?",          () => expect(matType("")).toBe("?"));
  it("null → ?",          () => expect(matType(null)).toBe("?"));
  it("99999999 → ?",      () => expect(matType("99999999")).toBe("?"));
  it("ABC → ?",           () => expect(matType("ABC")).toBe("?"));
});

// ── mdmFilterId ───────────────────────────────────────────────
describe("mdmFilterId", () => {
  it("10001234 → fert",       () => expect(mdmFilterId("10001234")).toBe("fert"));
  it("20001234 → halb",       () => expect(mdmFilterId("20001234")).toBe("halb"));
  it("15001234 → betriebsm",  () => expect(mdmFilterId("15001234")).toBe("betriebsm"));
  it("35001234 → verp",       () => expect(mdmFilterId("35001234")).toBe("verp"));
  it("55001234 → verp",       () => expect(mdmFilterId("55001234")).toBe("verp"));
  it("45001234 → roh",        () => expect(mdmFilterId("45001234")).toBe("roh"));
  it("M1234567 → misch",      () => expect(mdmFilterId("M1234567")).toBe("misch"));
  it("65001234 → werkzeug",   () => expect(mdmFilterId("65001234")).toBe("werkzeug"));
  it("70001234 → rohmat",     () => expect(mdmFilterId("70001234")).toBe("rohmat"));
  it("75001234 → zukauf",     () => expect(mdmFilterId("75001234")).toBe("zukauf"));
  it("60001234 → zukauf",     () => expect(mdmFilterId("60001234")).toBe("zukauf"));
  it("99999999 → null",       () => expect(mdmFilterId("99999999")).toBe(null));
  it("leer → null",           () => expect(mdmFilterId("")).toBe(null));
});

// ── matnrInRange ──────────────────────────────────────────────
describe("matnrInRange – FERT", () => {
  it("10001234 in FERT",      () => expect(matnrInRange("10001234", "FERT")).toBe(true));
  it("20001234 nicht in FERT",() => expect(matnrInRange("20001234", "FERT")).toBe(false));
  it("1000123 zu kurz",       () => expect(matnrInRange("1000123", "FERT")).toBe(false));
  it("100012345 zu lang",     () => expect(matnrInRange("100012345", "FERT")).toBe(false));
});

describe("matnrInRange – HALB", () => {
  it("20001234 in HALB",      () => expect(matnrInRange("20001234", "HALB")).toBe(true));
  it("10001234 nicht in HALB",() => expect(matnrInRange("10001234", "HALB")).toBe(false));
});

describe("matnrInRange – MISCH", () => {
  it("M1234567 in MISCH",     () => expect(matnrInRange("M1234567", "MISCH")).toBe(true));
  it("M123456 zu kurz",       () => expect(matnrInRange("M123456", "MISCH")).toBe(false));
  it("10001234 nicht MISCH",  () => expect(matnrInRange("10001234", "MISCH")).toBe(false));
});

describe("matnrInRange – unbekannter Typ", () => {
  it("unbekannter Typ → false", () => expect(matnrInRange("10001234", "UNBEKANNT")).toBe(false));
});

// ── isValidWerk ───────────────────────────────────────────────
describe("isValidWerk", () => {
  it("1000 (Werk A) → true",  () => expect(isValidWerk("1000")).toBe(true));
  it("2000 (Werk B) → true",      () => expect(isValidWerk("2000")).toBe(true));
  it("0000 → false",              () => expect(isValidWerk("0000")).toBe(false));
  it("leer → false",              () => expect(isValidWerk("")).toBe(false));
  it("WERKE.WERK_A korrekt",  () => expect(WERKE.WERK_A).toBe("1000"));
  it("WERKE.WERK_B korrekt",      () => expect(WERKE.WERK_B).toBe("2000"));
});

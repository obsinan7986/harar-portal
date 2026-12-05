import { describe, expect, it } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("converts names with spaces and punctuation into lowercase slugs", () => {
    expect(slugify("Jugol Gate (Erer Gate)")).toBe("jugol-gate-erer-gate");
    expect(slugify("Arthur Rimbaud's House!")).toBe("arthur-rimbauds-house");
  });

  it("strips diacritics and collapses repeated separators", () => {
    expect(slugify("  Café   Harar — Jugol  ")).toBe("cafe-harar-jugol");
  });

  it("returns an empty string when no alphanumeric characters exist", () => {
    expect(slugify("---!!!---")).toBe("");
  });
});

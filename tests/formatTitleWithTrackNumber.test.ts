import { describe, expect, it } from "vitest";
import { formatTitleWithTrackNumber } from "../src/entities/song/model/title.js";

describe("formatTitleWithTrackNumber", () => {
  it("prefixes the 1-based track number when enabled", () => {
    expect(formatTitleWithTrackNumber("Blue Hour", 1, true)).toBe("1. Blue Hour");
    expect(formatTitleWithTrackNumber("Summer Night", 12, true)).toBe("12. Summer Night");
  });

  it("returns the title untouched when disabled", () => {
    expect(formatTitleWithTrackNumber("Blue Hour", 1, false)).toBe("Blue Hour");
  });
});

import { describe, expect, it } from "vitest";
import { formatTimestamp, withTimestamp } from "../src/utils/paths.js";

const date = new Date(2026, 6, 21, 14, 5);

describe("withTimestamp", () => {
  it("inserts the timestamp before the extension", () => {
    expect(withTimestamp("output/playlist.mp4", date)).toBe("output/playlist-20260721-1405.mp4");
    expect(withTimestamp("output/chapters.txt", date)).toBe("output/chapters-20260721-1405.txt");
  });

  it("pads single digit month, day, hour and minute", () => {
    expect(formatTimestamp(new Date(2026, 0, 2, 3, 4))).toBe("20260102-0304");
  });
});

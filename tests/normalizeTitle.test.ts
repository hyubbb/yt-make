import { describe, expect, it } from "vitest";
import { normalizeTitle } from "../src/utils/normalizeTitle.js";

describe("normalizeTitle", () => {
  it("removes leading track number and formats words when file name is dashed", () => {
    const title = normalizeTitle("01-blue-hour.mp3");

    expect(title).toBe("Blue Hour");
  });

  it("formats underscore separated titles when no track number exists", () => {
    const title = normalizeTitle("summer_night.wav");

    expect(title).toBe("Summer Night");
  });
});

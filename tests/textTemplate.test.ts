import { describe, expect, it } from "vitest";
import { parseTextTemplate } from "../src/entities/subtitle/model/textTemplate.js";

const validTemplate = {
  subtitleStyle: { left: 96, bottom: 96, titleFontSize: 52, artistFontSize: 26, color: "#FFFFFF", align: "left" },
  customSubtitles: [{ id: "a", text: "hi", enabled: true, left: 10, bottom: 20, fontSize: 30, color: "#000000", align: "center" }]
};

describe("parseTextTemplate", () => {
  it("accepts a valid template and fills in defaults (showTrackNumber, fontFamily) for older files", () => {
    expect(parseTextTemplate(JSON.stringify(validTemplate))).toEqual({
      subtitleStyle: {
        ...validTemplate.subtitleStyle,
        showTrackNumber: false,
        fontFamily: "Inter, Arial, sans-serif",
        enabled: true
      },
      customSubtitles: [{ ...validTemplate.customSubtitles[0], fontFamily: "Inter, Arial, sans-serif" }]
    });
  });

  it("rejects malformed JSON and unexpected shapes", () => {
    expect(parseTextTemplate("{not json")).toBeNull();
    expect(parseTextTemplate(JSON.stringify({ subtitleStyle: {}, customSubtitles: [] }))).toBeNull();
    expect(parseTextTemplate(JSON.stringify({ ...validTemplate, customSubtitles: [{ id: "a" }] }))).toBeNull();
  });
});

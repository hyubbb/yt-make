import { describe, expect, it } from "vitest";
import { playlistConfig } from "../playlist.config.js";
import { playlistConfigSchema } from "../src/types.js";
import type { EditorExport } from "../src/types.js";
import { applyEditorExport, orderAudioFiles } from "../src/utils/applyEditorExport.js";

const config = playlistConfigSchema.parse(playlistConfig);

const editorExport: EditorExport = {
  version: 1,
  songs: [
    { fileName: "02-summer-night.mp3", title: "여름밤" },
    { fileName: "01-blue-hour.mp3", title: "푸른 시간" }
  ],
  text: { left: 960, bottom: 120, titleFontSize: 64, color: "#FF0000", align: "center", showTrackNumber: true, enabled: true },
  subtitles: [{ text: "구독하기", left: 960, bottom: 300, fontSize: 30, color: "#FFFFFF", align: "center" }],
  overlays: [{ color: "#000000", opacity: 0.15 }]
};

describe("applyEditorExport", () => {
  it("overrides text settings, subtitles and song titles", () => {
    const merged = applyEditorExport(config, editorExport);

    expect(merged.text.position).toEqual({ left: 960, bottom: 120 });
    expect(merged.text.titleFontSize).toBe(64);
    expect(merged.text.showTrackNumber).toBe(true);
    expect(merged.subtitles).toHaveLength(1);
    expect(merged.songs["01-blue-hour.mp3"]?.title).toBe("푸른 시간");
  });

  it("returns the config untouched when there is no editor export", () => {
    expect(applyEditorExport(config, null)).toEqual(config);
  });

  it("overrides text.fontFamily when provided", () => {
    const withFont: EditorExport = {
      ...editorExport,
      text: { ...editorExport.text, fontFamily: "'DM Serif Text', serif" }
    };
    expect(applyEditorExport(config, withFont).text.fontFamily).toBe("'DM Serif Text', serif");
  });

  it("keeps the config font family when the editor export omits fontFamily", () => {
    expect(applyEditorExport(config, editorExport).text.fontFamily).toBe(config.text.fontFamily);
  });
});

describe("orderAudioFiles", () => {
  it("follows the editor order and excludes files the editor does not list", () => {
    const ordered = orderAudioFiles(["01-blue-hour.mp3", "02-summer-night.mp3", "03-leftover.mp3"], editorExport);

    expect(ordered).toEqual(["02-summer-night.mp3", "01-blue-hour.mp3"]);
  });

  it("drops editor entries whose file is gone", () => {
    expect(orderAudioFiles(["01-blue-hour.mp3"], editorExport)).toEqual(["01-blue-hour.mp3"]);
  });
});

import { describe, expect, it } from "vitest";
import { defaultMetadata } from "../src/defaultMetadata.js";
import type { PlaylistMetadata, PlaylistSong } from "../src/types.js";
import { parseRepeatCount, repeatPlaylist } from "../src/utils/repeatPlaylist.js";

const song = (trackNumber: number, startSeconds: number, durationSeconds: number): PlaylistSong => ({
  fileName: `${trackNumber}.mp3`,
  src: `music/${trackNumber}.mp3`,
  trackNumber,
  title: `곡${trackNumber}`,
  artist: "",
  startSeconds,
  endSeconds: startSeconds + durationSeconds,
  durationSeconds
});

const metadata: PlaylistMetadata = {
  ...defaultMetadata,
  totalDurationSeconds: 60,
  songs: [song(1, 0, 20), song(2, 20, 20), song(3, 40, 20)]
};

describe("repeatPlaylist", () => {
  it("appends the same order after the first pass", () => {
    const repeated = repeatPlaylist(metadata, 2);

    expect(repeated.songs.map((s) => s.trackNumber)).toEqual([1, 2, 3, 1, 2, 3]);
    expect(repeated.songs.map((s) => s.startSeconds)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(repeated.totalDurationSeconds).toBe(120);
  });

  it("returns the original for one pass", () => {
    expect(repeatPlaylist(metadata, 1)).toEqual(metadata);
  });
});

describe("parseRepeatCount", () => {
  it("clamps to 1 through 10", () => {
    expect(parseRepeatCount("2")).toBe(2);
    expect(parseRepeatCount("0")).toBe(1);
    expect(parseRepeatCount("99")).toBe(10);
    expect(parseRepeatCount(undefined)).toBe(1);
    expect(parseRepeatCount("abc")).toBe(1);
  });
});

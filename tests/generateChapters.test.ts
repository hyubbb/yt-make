import { describe, expect, it } from "vitest";
import { generateChapters } from "../src/utils/generateChapters.js";
import type { PlaylistSong } from "../src/types.js";

describe("generateChapters", () => {
  it("formats minute and hour timestamps when songs cross one hour", () => {
    const songs: readonly PlaylistSong[] = [
      {
        fileName: "01-blue-hour.mp3",
        src: "music/01-blue-hour.mp3",
        trackNumber: 1,
        title: "Blue Hour",
        artist: "",
        startSeconds: 0,
        endSeconds: 214.52,
        durationSeconds: 214.52
      },
      {
        fileName: "02-after-rain.mp3",
        src: "music/02-after-rain.mp3",
        trackNumber: 2,
        title: "After Rain",
        artist: "",
        startSeconds: 3804,
        endSeconds: 3996,
        durationSeconds: 192
      }
    ];

    expect(generateChapters(songs)).toBe("00:00 Blue Hour\n01:03:24 After Rain\n");
  });
});

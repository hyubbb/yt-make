import type { PlaylistSong } from "../types.js";

const pad = (value: number): string => value.toString().padStart(2, "0");

export const formatChapterTime = (seconds: number): string => {
  const wholeSeconds = Math.floor(seconds);
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor((wholeSeconds % 3600) / 60);
  const remainingSeconds = wholeSeconds % 60;

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(remainingSeconds)}`;
  }

  return `${pad(minutes)}:${pad(remainingSeconds)}`;
};

export const generateChapters = (songs: readonly PlaylistSong[]): string =>
  `${songs.map((song) => `${formatChapterTime(song.startSeconds)} ${song.title}`).join("\n")}\n`;

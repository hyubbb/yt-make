import type { PlaylistConfig } from "./src/types.js";

export const playlistConfig = {
  video: {
    width: 1920,
    height: 1080,
    fps: 30
  },
  music: {
    directory: "public/music",
    gapBetweenSongsSeconds: 0
  },
  background: {
    directory: "public/background",
    overlayOpacity: 0.15,
    objectFit: "cover"
  },
  text: {
    position: {
      left: 960,
      bottom: 96
    },
    titleFontSize: 52,
    artistFontSize: 26,
    color: "#FFFFFF",
    textAlign: "center",
    showTrackNumber: false
  },
  animation: {
    fadeInFrames: 15,
    fadeOutFrames: 15,
    translateY: 12
  },
  output: {
    videoPath: "output/playlist.mp4",
    chaptersPath: "output/chapters.txt"
  },
  songs: {},
  subtitles: []
} satisfies PlaylistConfig;

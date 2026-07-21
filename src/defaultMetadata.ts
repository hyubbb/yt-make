import type { PlaylistMetadata } from "./types.js";

export const defaultMetadata = {
  totalDurationSeconds: 1,
  songs: [
    {
      fileName: "example.mp3",
      src: "music/example.mp3",
      trackNumber: 1,
      title: "Example Song",
      artist: "",
      startSeconds: 0,
      endSeconds: 1,
      durationSeconds: 1
    }
  ],
  background: {
    kind: "solid"
  },
  config: {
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
  }
} satisfies PlaylistMetadata;

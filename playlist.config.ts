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
    showTrackNumber: false,
    fontFamily: "Inter, Arial, sans-serif",
    enabled: true
  },
  output: {
    videoPath: "output/playlist.mp4",
    chaptersPath: "output/chapters.txt"
  },
  songs: {},
  subtitles: [],
  // 배경 위에 겹치는 오버레이. 기본으로 검정 15% 한 장을 둡니다.
  // 편집 화면에서 색·투명도를 바꾸거나 지울 수 있습니다.
  overlays: [{ color: "#000000", opacity: 0.15 }]
} satisfies PlaylistConfig;

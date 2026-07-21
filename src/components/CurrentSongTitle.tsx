import { interpolate, useCurrentFrame } from "remotion";
import { formatTitleWithTrackNumber } from "../entities/song/model/title.js";
import { anchorTranslateX } from "../shared/lib/dragPosition.js";
import type { PlaylistConfig, PlaylistSong } from "../types.js";

type CurrentSongTitleProps = {
  readonly songs: readonly PlaylistSong[];
  readonly config: PlaylistConfig;
};

const opacityForSong = (frame: number, song: PlaylistSong, config: PlaylistConfig): number => {
  const startFrame = Math.round(song.startSeconds * config.video.fps);
  const endFrame = Math.round(song.endSeconds * config.video.fps);
  const fadeInFrames = config.animation.fadeInFrames;
  const fadeOutFrames = config.animation.fadeOutFrames;
  const fadeInOpacity =
    fadeInFrames === 0 ? 1 : interpolate(frame, [startFrame, startFrame + fadeInFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fadeOutOpacity =
    fadeOutFrames === 0 ? 1 : interpolate(frame, [endFrame - fadeOutFrames, endFrame], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return Math.min(fadeInOpacity, fadeOutOpacity);
};

export const CurrentSongTitle = ({ songs, config }: CurrentSongTitleProps) => {
  const frame = useCurrentFrame();
  const currentSeconds = frame / config.video.fps;
  const songIndex = songs.findIndex((candidate) => currentSeconds >= candidate.startSeconds && currentSeconds < candidate.endSeconds);
  const song = songs[songIndex];

  if (song === undefined) {
    return null;
  }

  const opacity = opacityForSong(frame, song, config);
  const translateY = interpolate(opacity, [0, 1], [config.animation.translateY, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp"
  });

  return (
    <div
      style={{
        position: "absolute",
        left: config.text.position.left,
        bottom: config.text.position.bottom,
        color: config.text.color,
        textAlign: config.text.textAlign,
        opacity,
        transform: `translate(${anchorTranslateX(config.text.textAlign)}, ${translateY}px)`,
        textShadow: "0 3px 18px rgba(0, 0, 0, 0.72)",
        maxWidth: "60%",
        fontFamily: "Inter, Arial, sans-serif"
      }}
    >
      <div style={{ fontSize: config.text.titleFontSize, fontWeight: 700, lineHeight: 1.08 }}>
        {formatTitleWithTrackNumber(song.title, song.trackNumber, config.text.showTrackNumber)}
      </div>
      {song.artist.length > 0 ? (
        <div style={{ fontSize: config.text.artistFontSize, fontWeight: 400, lineHeight: 1.35, marginTop: 12 }}>{song.artist}</div>
      ) : null}
    </div>
  );
};

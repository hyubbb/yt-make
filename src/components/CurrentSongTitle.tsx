import { useCurrentFrame } from "remotion";
import { formatTitleWithTrackNumber } from "../entities/song/model/title.js";
import { anchorTranslateX } from "../shared/lib/dragPosition.js";
import { resolveFontFamily } from "../shared/lib/fonts.js";
import type { PlaylistConfig, PlaylistSong } from "../types.js";

type CurrentSongTitleProps = {
  readonly songs: readonly PlaylistSong[];
  readonly config: PlaylistConfig;
};

export const CurrentSongTitle = ({ songs, config }: CurrentSongTitleProps) => {
  const frame = useCurrentFrame();
  const currentSeconds = frame / config.video.fps;
  const song = songs.find((candidate) => currentSeconds >= candidate.startSeconds && currentSeconds < candidate.endSeconds);

  if (song === undefined || config.text.enabled === false) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        left: config.text.position.left,
        bottom: config.text.position.bottom,
        color: config.text.color,
        textAlign: config.text.textAlign,
        transform: `translateX(${anchorTranslateX(config.text.textAlign)})`,
        textShadow: "0 3px 18px rgba(0, 0, 0, 0.72)",
        maxWidth: "60%",
        fontFamily: resolveFontFamily(config.text.fontFamily)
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

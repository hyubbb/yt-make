import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Background } from "./Background.js";
import { CurrentSongTitle } from "./CurrentSongTitle.js";
import { FontFaces } from "./FontFaces.js";
import { Overlays } from "./Overlays.js";
import { SubtitleLayers } from "./SubtitleLayers.js";
import type { PlaylistMetadata } from "../types.js";

export const PlaylistVideo = (metadata: PlaylistMetadata) => (
  <AbsoluteFill>
    <FontFaces />
    <Background background={metadata.background} config={metadata.config} />
    <Overlays overlays={metadata.config.overlays} />
    {metadata.songs.map((song) => (
      <Sequence
        key={song.fileName}
        from={Math.round(song.startSeconds * metadata.config.video.fps)}
        durationInFrames={Math.max(1, Math.round(song.durationSeconds * metadata.config.video.fps))}
      >
        <Audio src={staticFile(song.src)} />
      </Sequence>
    ))}
    <SubtitleLayers subtitles={metadata.config.subtitles} />
    <CurrentSongTitle songs={metadata.songs} config={metadata.config} />
  </AbsoluteFill>
);

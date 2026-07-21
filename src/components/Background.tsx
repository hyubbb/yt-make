import { AbsoluteFill, Img, Loop, OffthreadVideo, staticFile } from "remotion";
import type { BackgroundFile, PlaylistConfig } from "../types.js";

type BackgroundProps = {
  readonly background: BackgroundFile;
  readonly config: PlaylistConfig;
};

export const Background = ({ background, config }: BackgroundProps) => {
  const mediaStyle = {
    width: "100%",
    height: "100%",
    objectFit: config.background.objectFit
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#111111" }}>
      {background.kind === "video" ? (
        <Loop durationInFrames={Math.max(1, Math.round(background.durationSeconds * config.video.fps))}>
          <OffthreadVideo src={staticFile(background.src)} style={mediaStyle} muted />
        </Loop>
      ) : null}
      {background.kind === "image" ? <Img src={staticFile(background.src)} style={mediaStyle} /> : null}
      <AbsoluteFill
        style={{
          backgroundColor: "black",
          opacity: config.background.overlayOpacity
        }}
      />
    </AbsoluteFill>
  );
};

import { Composition } from "remotion";
import { PlaylistVideo } from "./components/PlaylistVideo.js";
import { defaultMetadata } from "./defaultMetadata.js";
import type { PlaylistMetadata } from "./types.js";

const durationInFrames = (metadata: PlaylistMetadata): number => Math.ceil(metadata.totalDurationSeconds * metadata.config.video.fps);

export const RemotionRoot = () => (
  <Composition
    id="PlaylistVideo"
    component={PlaylistVideo}
    durationInFrames={durationInFrames(defaultMetadata)}
    fps={defaultMetadata.config.video.fps}
    width={defaultMetadata.config.video.width}
    height={defaultMetadata.config.video.height}
    defaultProps={defaultMetadata}
    calculateMetadata={({ props }) => ({
      durationInFrames: durationInFrames(props),
      fps: props.config.video.fps,
      width: props.config.video.width,
      height: props.config.video.height
    })}
  />
);

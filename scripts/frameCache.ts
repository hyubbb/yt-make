import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import type { PlaylistMetadata, PlaylistSong } from "../src/types.js";

const CACHE_DIRECTORY = "generated/frame-cache";

/**
 * 프레임 하나에 영향을 주는 모든 값을 모아 지문을 만듭니다.
 * 다른 곡에서 같은 지문이 나오면 이미 뽑아 둔 이미지를 재사용합니다.
 *
 * 배경 파일은 mtime과 크기까지 넣어, 파일이 바뀌면 자동으로 새로 렌더합니다.
 */
export const buildFrameCache = async (metadata: PlaylistMetadata) => {
  await mkdir(CACHE_DIRECTORY, { recursive: true });

  const backgroundStamp = await (async (): Promise<string> => {
    if (metadata.background.kind === "solid") {
      return "solid";
    }
    const backgroundPath = path.join(metadata.config.background.directory, metadata.background.fileName);
    const info = await stat(backgroundPath).catch(() => null);
    return info === null ? metadata.background.fileName : `${metadata.background.fileName}:${info.mtimeMs}:${info.size}`;
  })();

  const globalKey = JSON.stringify({
    background: backgroundStamp,
    backgroundConfig: metadata.config.background,
    text: metadata.config.text,
    subtitles: metadata.config.subtitles,
    overlays: metadata.config.overlays,
    videoWidth: metadata.config.video.width,
    videoHeight: metadata.config.video.height,
    fps: metadata.config.video.fps
  });

  const songKey = (song: PlaylistSong): string =>
    JSON.stringify({
      global: globalKey,
      trackNumber: song.trackNumber,
      title: song.title,
      artist: song.artist,
      durationSeconds: song.durationSeconds
    });

  /** 곡의 특정 프레임을 가리키는 캐시 경로를 돌려줍니다. */
  const pathFor = (song: PlaylistSong, tag: string): string => {
    const hash = createHash("sha1").update(`${songKey(song)}::${tag}`).digest("hex").slice(0, 20);
    return path.join(CACHE_DIRECTORY, `${hash}.png`);
  };

  const has = (framePath: string): boolean => existsSync(framePath);

  return { pathFor, has };
};

export type FrameCache = Awaited<ReturnType<typeof buildFrameCache>>;

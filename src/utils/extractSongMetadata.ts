import path from "node:path";
import type { PlaylistConfig, PlaylistSong } from "../types.js";
import { getMediaDuration } from "./getAudioDuration.js";
import { normalizeTitle } from "./normalizeTitle.js";
import { publicSrc } from "./paths.js";

type ExtractSongMetadataInput = {
  readonly audioFiles: readonly string[];
  readonly config: PlaylistConfig;
};

export const extractSongMetadata = async ({
  audioFiles,
  config
}: ExtractSongMetadataInput): Promise<readonly PlaylistSong[]> => {
  const songs: PlaylistSong[] = [];
  let cursorSeconds = 0;

  for (const [index, fileName] of audioFiles.entries()) {
    const durationSeconds = await getMediaDuration(path.join(config.music.directory, fileName));
    const override = config.songs[fileName];
    const startSeconds = cursorSeconds;
    const endSeconds = startSeconds + durationSeconds;

    songs.push({
      fileName,
      src: publicSrc(path.join(path.relative("public", config.music.directory), fileName)),
      trackNumber: index + 1,
      title: override?.title ?? normalizeTitle(fileName),
      artist: override?.artist ?? "",
      startSeconds,
      endSeconds,
      durationSeconds
    });

    cursorSeconds = endSeconds + config.music.gapBetweenSongsSeconds;
  }

  return songs;
};

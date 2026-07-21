import type { PlaylistMetadata } from "../types.js";

/**
 * 같은 플레이리스트를 뒤에 이어 붙입니다. 1,2,3 → 1,2,3,1,2,3
 * 곡 순번(trackNumber)은 그대로 유지되므로 반복 구간에서도 1,2,3으로 표시됩니다.
 */
export const repeatPlaylist = (metadata: PlaylistMetadata, times: number): PlaylistMetadata => {
  if (times <= 1) {
    return metadata;
  }

  const onePassSeconds = metadata.totalDurationSeconds;
  const songs = Array.from({ length: times }).flatMap((_pass, passIndex) =>
    metadata.songs.map((song) => ({
      ...song,
      startSeconds: song.startSeconds + onePassSeconds * passIndex,
      endSeconds: song.endSeconds + onePassSeconds * passIndex
    }))
  );

  return { ...metadata, songs, totalDurationSeconds: onePassSeconds * times };
};

/** 환경 변수로 넘어온 반복 횟수를 1~10 사이 정수로 정리합니다. */
export const parseRepeatCount = (raw: string | undefined): number => {
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), 10) : 1;
};

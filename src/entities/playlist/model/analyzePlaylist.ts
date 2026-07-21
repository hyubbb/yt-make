import type { PlaylistAnalysis } from "./playlistTypes.js";
import type { SongDraft } from "../../song/model/songTypes.js";
import { normalizeBrowserTitle } from "../../song/model/title.js";
import { readAudioDuration } from "../../../shared/lib/mediaDuration.js";

// ponytail: 순서만 바뀌어도 분석이 다시 돌기 때문에 파일별 길이를 기억해 둡니다.
// 같은 파일(이름/크기/수정시각)이면 다시 디코딩하지 않습니다.
const durationCache = new Map<string, number>();

const cacheKey = (file: File): string => `${file.name}:${file.size}:${file.lastModified}`;

const durationOf = async (file: File): Promise<number> => {
  const key = cacheKey(file);
  const cached = durationCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  const durationSeconds = await readAudioDuration(file);
  durationCache.set(key, durationSeconds);
  return durationSeconds;
};

export const analyzePlaylist = async (songs: readonly SongDraft[]): Promise<PlaylistAnalysis> => {
  let cursorSeconds = 0;
  const analyzedSongs = [];
  const failedFileNames: string[] = [];

  for (const song of songs) {
    // 한 파일이 깨졌다고 편집 화면 전체가 죽으면 안 됩니다. 실패한 곡만 건너뜁니다.
    const durationSeconds = await durationOf(song.file).catch(() => null);

    if (durationSeconds === null) {
      failedFileNames.push(song.file.name);
      continue;
    }

    const startSeconds = cursorSeconds;
    const endSeconds = startSeconds + durationSeconds;

    analyzedSongs.push({
      id: song.id,
      fileName: song.file.name,
      title: normalizeBrowserTitle(song.file.name),
      durationSeconds,
      startSeconds,
      endSeconds
    });

    cursorSeconds = endSeconds;
  }

  return {
    songs: analyzedSongs,
    totalDurationSeconds: cursorSeconds,
    failedFileNames
  };
};

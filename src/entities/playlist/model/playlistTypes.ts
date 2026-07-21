import type { SongAnalysis } from "../../song/model/songTypes.js";

export type PlaylistAnalysis = {
  readonly songs: readonly SongAnalysis[];
  readonly totalDurationSeconds: number;
  /** 길이를 읽지 못해 목록에서 제외된 파일. 하나가 깨져도 편집은 계속할 수 있어야 합니다. */
  readonly failedFileNames: readonly string[];
};

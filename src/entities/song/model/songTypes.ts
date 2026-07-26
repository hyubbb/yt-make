export type SongDraft = {
  readonly id: string;
  readonly file: File;
};

export type SongAnalysis = {
  readonly id: string;
  readonly fileName: string;
  readonly title: string;
  readonly durationSeconds: number;
  readonly startSeconds: number;
  readonly endSeconds: number;
};

export type SubtitleStyle = {
  readonly left: number;
  readonly bottom: number;
  readonly titleFontSize: number;
  readonly artistFontSize: number;
  readonly color: string;
  readonly align: "left" | "center" | "right";
  /** 곡 제목 앞에 "1. " 처럼 순번을 붙일지 여부. */
  readonly showTrackNumber: boolean;
  /** 곡 제목과 아티스트에 쓰는 CSS `font-family` 값. */
  readonly fontFamily: string;
  /** 곡 제목 레이어를 영상에 그릴지 여부. 서브타이틀처럼 눈 아이콘으로 토글합니다. */
  readonly enabled: boolean;
};

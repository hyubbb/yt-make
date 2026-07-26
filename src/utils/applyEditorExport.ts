import type { EditorExport, PlaylistConfig } from "../types.js";

/** 편집 화면에서 정한 텍스트 설정과 곡 제목을 설정에 덮어씁니다. */
export const applyEditorExport = (config: PlaylistConfig, editorExport: EditorExport | null): PlaylistConfig => {
  if (editorExport === null) {
    return config;
  }

  const titleOverrides = Object.fromEntries(
    editorExport.songs.map((song) => [song.fileName, { ...config.songs[song.fileName], title: song.title }])
  );

  // fontFamily는 optional이라 undefined면 기존 값을 유지합니다. exactOptionalPropertyTypes 대응.
  const nextTextFontFamily = editorExport.text.fontFamily ?? config.text.fontFamily;

  return {
    ...config,
    text: {
      ...config.text,
      position: { left: editorExport.text.left, bottom: editorExport.text.bottom },
      titleFontSize: editorExport.text.titleFontSize,
      color: editorExport.text.color,
      textAlign: editorExport.text.align,
      showTrackNumber: editorExport.text.showTrackNumber,
      enabled: editorExport.text.enabled,
      ...(nextTextFontFamily === undefined ? {} : { fontFamily: nextTextFontFamily })
    },
    subtitles: editorExport.subtitles,
    overlays: editorExport.overlays,
    songs: { ...config.songs, ...titleOverrides }
  };
};

/**
 * 편집 화면이 곡 목록의 기준입니다. 순서를 그대로 따르고, 목록에 없는 파일은 렌더에서 제외합니다.
 * 폴더에 남아 있는 예전 음악이 영상에 섞여 들어가는 것을 막습니다.
 */
export const orderAudioFiles = (audioFiles: readonly string[], editorExport: EditorExport | null): readonly string[] => {
  if (editorExport === null) {
    return audioFiles;
  }

  const available = new Set(audioFiles);
  return editorExport.songs.map((song) => song.fileName).filter((fileName) => available.has(fileName));
};

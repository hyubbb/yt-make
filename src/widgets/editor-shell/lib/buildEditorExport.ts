import type { PlaylistAnalysis } from "../../../entities/playlist/model/playlistTypes.js";
import type { OverlayDraft } from "../../../entities/overlay/model/overlayTypes.js";
import type { SubtitleStyle } from "../../../entities/song/model/songTypes.js";
import type { CustomSubtitle } from "../../../entities/subtitle/model/subtitleTypes.js";
import type { EditorExport } from "../../../types.js";

type BuildEditorExportInput = {
  readonly playlist: PlaylistAnalysis;
  readonly subtitleStyle: SubtitleStyle;
  readonly customSubtitles: readonly CustomSubtitle[];
  readonly overlays: readonly OverlayDraft[];
};

/** 렌더러가 읽는 `generated/editor.json` 내용을 만듭니다. 꺼 둔 서브타이틀은 뺍니다. */
export const buildEditorExport = ({
  playlist,
  subtitleStyle,
  customSubtitles,
  overlays
}: BuildEditorExportInput): EditorExport => ({
  version: 1,
  songs: playlist.songs.map((song) => ({ fileName: song.fileName, title: song.title })),
  text: {
    left: subtitleStyle.left,
    bottom: subtitleStyle.bottom,
    titleFontSize: subtitleStyle.titleFontSize,
    color: subtitleStyle.color,
    align: subtitleStyle.align,
    showTrackNumber: subtitleStyle.showTrackNumber,
    fontFamily: subtitleStyle.fontFamily,
    enabled: subtitleStyle.enabled
  },
  subtitles: customSubtitles
    .filter((subtitle) => subtitle.enabled && subtitle.text.trim().length > 0)
    .map((subtitle) => ({
      text: subtitle.text,
      left: subtitle.left,
      bottom: subtitle.bottom,
      fontSize: subtitle.fontSize,
      color: subtitle.color,
      align: subtitle.align,
      fontFamily: subtitle.fontFamily
    })),
  overlays: overlays.map((overlay) => ({ color: overlay.color, opacity: overlay.opacity }))
});

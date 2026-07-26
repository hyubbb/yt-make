import { z } from "zod";

const objectFitSchema = z.enum(["cover", "contain", "fill", "none", "scale-down"]);
const textAlignSchema = z.enum(["left", "center", "right"]);

export const overlayLayerSchema = z.object({
  color: z.string().min(1),
  opacity: z.number().min(0).max(1)
});

// 폰트는 CSS `font-family` 문자열입니다. 편집 화면 드롭다운의 옵션 중 하나가 실려 옵니다.
// 이전 저장본에는 없을 수 있어 optional로 두고 렌더러가 기본값을 채워 씁니다.
const fontFamilyField = z.string().min(1).optional();

export const subtitleLayerSchema = z.object({
  text: z.string(),
  left: z.number(),
  bottom: z.number(),
  fontSize: z.number().positive(),
  color: z.string().min(1),
  align: textAlignSchema,
  fontFamily: fontFamilyField
});

export const songOverrideSchema = z.object({
  title: z.string().optional(),
  artist: z.string().optional()
});

export const playlistConfigSchema = z.object({
  video: z.object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    fps: z.number().int().positive()
  }),
  music: z.object({
    directory: z.string().min(1),
    gapBetweenSongsSeconds: z.number().min(0)
  }),
  background: z.object({
    directory: z.string().min(1),
    objectFit: objectFitSchema
  }),
  text: z.object({
    position: z.object({
      left: z.number().min(0),
      bottom: z.number().min(0)
    }),
    titleFontSize: z.number().positive(),
    artistFontSize: z.number().positive(),
    color: z.string().min(1),
    textAlign: textAlignSchema,
    // 기존 설정 파일과의 호환을 위해 기본값을 둡니다.
    showTrackNumber: z.boolean().default(false),
    // 곡 제목과 아티스트에 쓰는 폰트. 없으면 렌더러 기본값(Inter)을 씁니다.
    fontFamily: fontFamilyField,
    // 곡 제목 레이어를 그릴지. 기본은 켜짐(true). 편집 화면 눈 아이콘으로 토글합니다.
    enabled: z.boolean().default(true)
  }),
  output: z.object({
    videoPath: z.string().min(1),
    chaptersPath: z.string().min(1)
  }),
  songs: z.record(z.string(), songOverrideSchema),
  // 편집 화면에서 추가한 서브타이틀. 설정 파일에는 없어도 됩니다.
  subtitles: z.array(subtitleLayerSchema).default([]),
  // 배경 위에 겹치는 색 오버레이. 순서대로 겹칩니다. 편집 화면에서 추가/제거·색상·투명도를 정합니다.
  overlays: z.array(overlayLayerSchema).default([])
});

export const backgroundFileSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("video"),
    src: z.string(),
    fileName: z.string(),
    durationSeconds: z.number().positive()
  }),
  z.object({
    kind: z.literal("image"),
    src: z.string(),
    fileName: z.string()
  }),
  z.object({
    kind: z.literal("solid")
  })
]);

export const playlistSongSchema = z.object({
  fileName: z.string(),
  src: z.string(),
  title: z.string(),
  // 반복 렌더링을 하면 같은 곡이 다시 나오므로, 순번은 위치가 아니라 값으로 들고 다닙니다.
  trackNumber: z.number().int().positive().default(1),
  artist: z.string(),
  startSeconds: z.number().min(0),
  endSeconds: z.number().min(0),
  durationSeconds: z.number().positive()
});

export const playlistMetadataSchema = z.object({
  totalDurationSeconds: z.number().positive(),
  songs: z.array(playlistSongSchema).min(1),
  background: backgroundFileSchema,
  config: playlistConfigSchema
});

/**
 * 편집 화면(브라우저)과 렌더러(Node) 사이의 계약.
 * 브라우저가 만들어 `generated/editor.json`에 놓으면 prepare 단계가 읽어 반영합니다.
 * 배경/썸네일 파일은 브라우저가 로컬 경로를 알 수 없어 포함하지 않습니다.
 */
export const editorExportSchema = z.object({
  version: z.literal(1),
  songs: z.array(z.object({ fileName: z.string(), title: z.string() })),
  text: z.object({
    left: z.number(),
    bottom: z.number(),
    titleFontSize: z.number().positive(),
    color: z.string().min(1),
    align: textAlignSchema,
    showTrackNumber: z.boolean(),
    fontFamily: fontFamilyField,
    // 이전 편집 JSON에는 없을 수 있어 기본값 true. 곡 제목 레이어 표시 여부.
    enabled: z.boolean().default(true)
  }),
  subtitles: z.array(subtitleLayerSchema),
  // 이전 편집 JSON에는 이 필드가 없을 수 있으니 기본값을 둡니다.
  overlays: z.array(overlayLayerSchema).default([])
});

export type EditorExport = z.infer<typeof editorExportSchema>;
export type SubtitleLayer = z.infer<typeof subtitleLayerSchema>;
export type OverlayLayer = z.infer<typeof overlayLayerSchema>;
export type PlaylistConfig = z.infer<typeof playlistConfigSchema>;
export type PlaylistMetadata = z.infer<typeof playlistMetadataSchema>;
export type PlaylistSong = z.infer<typeof playlistSongSchema>;
export type BackgroundFile = z.infer<typeof backgroundFileSchema>;

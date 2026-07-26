import { z } from "zod";
import type { SubtitleStyle } from "../../song/model/songTypes.js";
import type { OverlayDraft } from "../../overlay/model/overlayTypes.js";
import { createOverlayDraft } from "../../overlay/model/overlayTypes.js";
import { DEFAULT_FONT_FAMILY } from "../../../shared/lib/fonts.js";
import type { CustomSubtitle } from "./subtitleTypes.js";

const alignSchema = z.enum(["left", "center", "right"]);

const overlaySchema = z.object({
  color: z.string(),
  opacity: z.number().min(0).max(1)
});

const templateSchema = z.object({
  subtitleStyle: z.object({
    left: z.number(),
    bottom: z.number(),
    titleFontSize: z.number().positive(),
    artistFontSize: z.number().positive(),
    color: z.string(),
    align: alignSchema,
    // 이전에 저장한 템플릿에는 없는 필드라 기본값을 둡니다.
    showTrackNumber: z.boolean().default(false),
    fontFamily: z.string().min(1).default(DEFAULT_FONT_FAMILY),
    enabled: z.boolean().default(true)
  }),
  customSubtitles: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      enabled: z.boolean(),
      left: z.number(),
      bottom: z.number(),
      fontSize: z.number().positive(),
      color: z.string(),
      align: alignSchema,
      fontFamily: z.string().min(1).default(DEFAULT_FONT_FAMILY)
    })
  ),
  // 이전 템플릿에는 오버레이 필드가 없을 수 있습니다.
  // `.default([])`로 채우면 훅에서 "저장된 빈 배열"과 "필드 자체가 없음"을 구별할 수 없어
  // 기본 프리셋을 시딩할 기회를 놓칩니다. 그래서 optional로 남겨 그대로 흘려보냅니다.
  overlays: z.array(overlaySchema).optional()
});

export type TextTemplate = {
  readonly subtitleStyle: SubtitleStyle;
  readonly customSubtitles: readonly CustomSubtitle[];
  /** 필드 자체가 없으면 undefined. 훅이 이 값을 보고 기본 프리셋을 시딩합니다. */
  readonly overlays?: readonly OverlayDraft[];
};

export const TEMPLATE_STORAGE_KEY = "yt-make.text-template";

const attachOverlayIds = (raw: z.infer<typeof templateSchema>): TextTemplate => ({
  subtitleStyle: raw.subtitleStyle,
  customSubtitles: raw.customSubtitles,
  ...(raw.overlays === undefined ? {} : { overlays: raw.overlays.map((overlay) => createOverlayDraft(overlay)) })
});

export const parseTextTemplate = (raw: string): TextTemplate | null => {
  try {
    const result = templateSchema.safeParse(JSON.parse(raw));
    return result.success ? attachOverlayIds(result.data) : null;
  } catch {
    return null;
  }
};

export const readStoredTemplate = (): TextTemplate | null => {
  const raw = globalThis.localStorage?.getItem(TEMPLATE_STORAGE_KEY) ?? null;
  return raw === null ? null : parseTextTemplate(raw);
};

export const storeTemplate = (template: TextTemplate): void => {
  globalThis.localStorage?.setItem(
    TEMPLATE_STORAGE_KEY,
    JSON.stringify({
      subtitleStyle: template.subtitleStyle,
      customSubtitles: template.customSubtitles,
      overlays: (template.overlays ?? []).map((overlay) => ({ color: overlay.color, opacity: overlay.opacity }))
    })
  );
};

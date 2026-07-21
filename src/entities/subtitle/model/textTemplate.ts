import { z } from "zod";
import type { SubtitleStyle } from "../../song/model/songTypes.js";
import type { CustomSubtitle } from "./subtitleTypes.js";

const alignSchema = z.enum(["left", "center", "right"]);

const templateSchema = z.object({
  subtitleStyle: z.object({
    left: z.number(),
    bottom: z.number(),
    titleFontSize: z.number().positive(),
    artistFontSize: z.number().positive(),
    color: z.string(),
    align: alignSchema,
    // 이전에 저장한 템플릿에는 없는 필드라 기본값을 둡니다.
    showTrackNumber: z.boolean().default(false)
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
      align: alignSchema
    })
  )
});

export type TextTemplate = {
  readonly subtitleStyle: SubtitleStyle;
  readonly customSubtitles: readonly CustomSubtitle[];
};

export const TEMPLATE_STORAGE_KEY = "yt-make.text-template";

export const parseTextTemplate = (raw: string): TextTemplate | null => {
  try {
    const result = templateSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
};

export const readStoredTemplate = (): TextTemplate | null => {
  const raw = globalThis.localStorage?.getItem(TEMPLATE_STORAGE_KEY) ?? null;
  return raw === null ? null : parseTextTemplate(raw);
};

export const storeTemplate = (template: TextTemplate): void => {
  globalThis.localStorage?.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(template));
};

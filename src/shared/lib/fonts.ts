/**
 * 편집 화면 드롭다운과 렌더러가 공유하는 폰트 목록입니다.
 * `family`는 CSS `font-family` 값으로 그대로 씁니다.
 *
 * 새 폰트를 추가하려면 `public/fonts/`에 파일을 두고 `@font-face`를
 * `src/fonts.css`에 넣은 뒤 이 배열에 항목을 추가합니다.
 */
export type FontOption = {
  readonly id: string;
  readonly label: string;
  readonly family: string;
};

export const AVAILABLE_FONTS: readonly FontOption[] = [
  { id: "inter", label: "Inter (기본)", family: "Inter, Arial, sans-serif" },
  { id: "dm-serif", label: "DM Serif Text", family: "'DM Serif Text', 'Times New Roman', serif" },
  { id: "noto-jp", label: "Noto Sans JP", family: "'Noto Sans JP', 'Noto Sans', sans-serif" }
];

export const DEFAULT_FONT_FAMILY = AVAILABLE_FONTS[0]?.family ?? "Inter, Arial, sans-serif";

/** 저장된 값(예: 예전 JSON)이 목록에 없을 때 기본값으로 되돌립니다. */
export const resolveFontFamily = (family: string | undefined | null): string => {
  if (family === undefined || family === null || family.trim().length === 0) {
    return DEFAULT_FONT_FAMILY;
  }
  return family;
};

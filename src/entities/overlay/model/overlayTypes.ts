/**
 * 편집 화면에서 다루는 오버레이 레이어.
 * 렌더러가 쓰는 `OverlayLayer`와 달리 화면에서 항목을 구별하기 위해 `id`를 갖고 있습니다.
 */
export type OverlayDraft = {
  readonly id: string;
  readonly color: string;
  readonly opacity: number;
};

const overlayId = (): string => `overlay-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const DEFAULT_OVERLAY_DRAFT = {
  color: "#000000",
  opacity: 0.15
} as const;

export const createOverlayDraft = (base: { readonly color: string; readonly opacity: number }): OverlayDraft => ({
  id: overlayId(),
  color: base.color,
  opacity: base.opacity
});

export type DragOrigin = {
  readonly pointerX: number;
  readonly pointerY: number;
  readonly left: number;
  readonly bottom: number;
  readonly scale: number;
};

export type DragPosition = {
  readonly left: number;
  readonly bottom: number;
};

export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

export const nextDragPosition = (origin: DragOrigin, pointerX: number, pointerY: number): DragPosition => ({
  left: clamp(Math.round(origin.left + (pointerX - origin.pointerX) * origin.scale), 0, VIDEO_WIDTH),
  bottom: clamp(Math.round(origin.bottom - (pointerY - origin.pointerY) * origin.scale), 0, VIDEO_HEIGHT)
});

export const nudgePosition = (position: DragPosition, deltaLeft: number, deltaBottom: number): DragPosition => ({
  left: clamp(position.left + deltaLeft, 0, VIDEO_WIDTH),
  bottom: clamp(position.bottom + deltaBottom, 0, VIDEO_HEIGHT)
});

export type LayerSize = {
  readonly width: number;
  readonly height: number;
};

export type CenterAxis = "horizontal" | "vertical" | "both";

export type TextAlign = "left" | "center" | "right";

/**
 * 기준점(left)이 상자의 어느 지점인지는 정렬을 따릅니다.
 * left=왼쪽 모서리, center=가로 중심, right=오른쪽 모서리.
 * 그래야 글자 길이가 바뀌어도 기준점이 그대로 남습니다.
 */
export const anchorTranslateX = (align: TextAlign): string =>
  align === "center" ? "-50%" : align === "right" ? "-100%" : "0";

/** 텍스트 상자를 화면 기준으로 가운데 맞춥니다. bottom은 항상 아래 모서리입니다. */
export const centeredPosition = (position: DragPosition, size: LayerSize, axis: CenterAxis, align: TextAlign): DragPosition => {
  const halfWidth = size.width / 2;
  const centerLeft = align === "center" ? VIDEO_WIDTH / 2 : align === "right" ? VIDEO_WIDTH / 2 + halfWidth : VIDEO_WIDTH / 2 - halfWidth;

  return {
    left: axis === "vertical" ? position.left : Math.round(clamp(centerLeft, 0, VIDEO_WIDTH)),
    bottom: axis === "horizontal" ? position.bottom : Math.round(clamp((VIDEO_HEIGHT - size.height) / 2, 0, VIDEO_HEIGHT))
  };
};

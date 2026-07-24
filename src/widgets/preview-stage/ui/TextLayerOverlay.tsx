import { useEffect, useRef } from "react";
import type { TextLayer } from "../../../entities/subtitle/model/subtitleTypes.js";
import { VIDEO_WIDTH, anchorTranslateX } from "../../../shared/lib/dragPosition.js";
import type { DragPosition, LayerSize } from "../../../shared/lib/dragPosition.js";
import { resolveFontFamily } from "../../../shared/lib/fonts.js";
import { useDragPosition } from "../../../shared/lib/useDragPosition.js";

type TextLayerOverlayProps = {
  readonly layer: TextLayer;
  readonly text: string;
  readonly isSelected: boolean;
  readonly onSelect: () => void;
  readonly onMove: (position: DragPosition) => void;
  readonly onMeasure: (size: LayerSize) => void;
};

export const TextLayerOverlay = ({ layer, text, isSelected, onSelect, onMove, onMeasure }: TextLayerOverlayProps) => {
  const drag = useDragPosition({ left: layer.left, bottom: layer.bottom }, onMove);
  const elementRef = useRef<HTMLDivElement>(null);

  // 가운데 정렬은 텍스트의 실제 크기가 필요합니다. 렌더될 때마다 영상 좌표계로 환산해 보고합니다.
  useEffect(() => {
    const element = elementRef.current;
    const stageWidth = element?.parentElement?.getBoundingClientRect().width ?? 0;
    if (element === null || stageWidth === 0) {
      return;
    }
    const scale = VIDEO_WIDTH / stageWidth;
    const rect = element.getBoundingClientRect();
    onMeasure({ width: rect.width * scale, height: rect.height * scale });
  });

  if (!layer.enabled || text.trim().length === 0) {
    return null;
  }

  const ringClass = drag.isDragging || isSelected ? "ring-1 ring-[var(--accent)]" : "hover:ring-1 hover:ring-white/40";

  return (
    <div
      ref={elementRef}
      role="button"
      tabIndex={0}
      aria-label={`${layer.label} 위치 이동`}
      aria-pressed={isSelected}
      onPointerDown={(event) => {
        onSelect();
        drag.onPointerDown(event);
      }}
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerUp}
      onKeyDown={drag.onKeyDown}
      onFocus={onSelect}
      className={`absolute touch-none select-none rounded outline-none ${drag.isDragging ? "cursor-grabbing" : "cursor-grab"} ${ringClass}`}
      style={{
        left: `${(layer.left / 1920) * 100}%`,
        bottom: `${(layer.bottom / 1080) * 100}%`,
        color: layer.color,
        // 무대 폭 기준(cqw)이라야 렌더러의 `fontSize / 1920` 비율과 정확히 같아집니다.
        // vw(뷰포트 기준)나 clamp 상·하한을 쓰면 프리뷰와 결과물의 크기가 어긋납니다.
        fontSize: `${(layer.fontSize / 1920) * 100}cqw`,
        fontFamily: resolveFontFamily(layer.fontFamily),
        fontWeight: layer.editable ? 510 : 700,
        lineHeight: layer.editable ? 1.25 : 1.08,
        // 렌더러와 같은 값이어야 긴 텍스트의 줄바꿈 지점이 일치합니다.
        maxWidth: layer.editable ? "70%" : "60%",
        textAlign: layer.align,
        transform: `translateX(${anchorTranslateX(layer.align)})`,
        textShadow: "0 3px 18px rgba(0,0,0,0.72)",
        whiteSpace: "pre-wrap"
      }}
    >
      {text}
    </div>
  );
};

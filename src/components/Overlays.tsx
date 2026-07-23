import { AbsoluteFill } from "remotion";
import type { OverlayLayer } from "../types.js";

type OverlaysProps = {
  readonly overlays: readonly OverlayLayer[];
};

/**
 * 배경 위에 색 오버레이를 순서대로 겹칩니다.
 * 배열 뒤쪽 항목이 앞쪽 항목을 덮습니다.
 */
export const Overlays = ({ overlays }: OverlaysProps) => (
  <>
    {overlays.map((overlay, index) => (
      <AbsoluteFill
        key={`${index}-${overlay.color}`}
        style={{ backgroundColor: overlay.color, opacity: overlay.opacity }}
      />
    ))}
  </>
);

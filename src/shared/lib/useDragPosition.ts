import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { VIDEO_WIDTH, nextDragPosition, nudgePosition } from "./dragPosition.js";
import type { DragOrigin, DragPosition } from "./dragPosition.js";

type UseDragPositionResult = {
  readonly isDragging: boolean;
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};

const KEY_DELTAS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1]
};

export const useDragPosition = (position: DragPosition, onChange: (position: DragPosition) => void): UseDragPositionResult => {
  const originRef = useRef<DragOrigin | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const stage = event.currentTarget.parentElement;
      if (stage === null) {
        return;
      }
      const stageWidth = stage.getBoundingClientRect().width;
      if (stageWidth === 0) {
        return;
      }
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      originRef.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        left: position.left,
        bottom: position.bottom,
        scale: VIDEO_WIDTH / stageWidth
      };
      setIsDragging(true);
    },
    [position.left, position.bottom]
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const origin = originRef.current;
      if (origin === null) {
        return;
      }
      onChange(nextDragPosition(origin, event.clientX, event.clientY));
    },
    [onChange]
  );

  const onPointerUp = useCallback((event: PointerEvent<HTMLElement>) => {
    if (originRef.current === null) {
      return;
    }
    originRef.current = null;
    setIsDragging(false);
    event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const delta = KEY_DELTAS[event.key];
      if (delta === undefined) {
        return;
      }
      event.preventDefault();
      const step = event.shiftKey ? 1 : 10;
      onChange(nudgePosition(position, delta[0] * step, delta[1] * step));
    },
    [onChange, position]
  );

  return { isDragging, onPointerDown, onPointerMove, onPointerUp, onKeyDown };
};

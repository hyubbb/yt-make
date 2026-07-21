import { describe, expect, it } from "vitest";
import { centeredPosition, nextDragPosition, nudgePosition } from "../src/shared/lib/dragPosition.js";

const origin = { pointerX: 100, pointerY: 100, left: 200, bottom: 300, scale: 2 };

describe("nextDragPosition", () => {
  it("scales pointer delta into video space and inverts the Y axis", () => {
    expect(nextDragPosition(origin, 150, 50)).toEqual({ left: 300, bottom: 400 });
  });

  it("clamps to the canvas bounds", () => {
    expect(nextDragPosition(origin, -10000, 10000)).toEqual({ left: 0, bottom: 0 });
    expect(nextDragPosition(origin, 10000, -10000)).toEqual({ left: 1920, bottom: 1080 });
  });
});

describe("centeredPosition", () => {
  const position = { left: 96, bottom: 96 };
  const size = { width: 620, height: 80 };

  it("centers each axis and keeps the other one", () => {
    expect(centeredPosition(position, size, "horizontal", "left")).toEqual({ left: 650, bottom: 96 });
    expect(centeredPosition(position, size, "vertical", "left")).toEqual({ left: 96, bottom: 500 });
    expect(centeredPosition(position, size, "both", "left")).toEqual({ left: 650, bottom: 500 });
  });

  it("puts the anchor where the alignment expects it", () => {
    // 가운데 정렬은 기준점이 상자 중심이므로 화면 중심값 그대로.
    expect(centeredPosition(position, size, "horizontal", "center").left).toBe(960);
    // 오른쪽 정렬은 기준점이 오른쪽 모서리.
    expect(centeredPosition(position, size, "horizontal", "right").left).toBe(1270);
  });

  it("keeps oversized text inside the canvas", () => {
    expect(centeredPosition(position, { width: 4000, height: 4000 }, "both", "left")).toEqual({ left: 0, bottom: 0 });
  });
});

describe("nudgePosition", () => {
  it("moves by the delta and clamps", () => {
    expect(nudgePosition({ left: 10, bottom: 10 }, -20, 10)).toEqual({ left: 0, bottom: 20 });
  });
});

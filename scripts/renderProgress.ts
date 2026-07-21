/**
 * 렌더 진행 상황을 표준 출력으로 흘려보냅니다.
 * dev API가 이 줄을 읽어 편집 화면에 진행률로 보여 줍니다.
 */
export const reportProgress = (ratio: number, label: string): void => {
  const clamped = Math.min(Math.max(ratio, 0), 1);
  console.log(`PROGRESS:${clamped.toFixed(4)}:${label}`);
};

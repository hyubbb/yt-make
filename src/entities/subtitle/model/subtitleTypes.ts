export const TITLE_LAYER_ID = "title";

export type CustomSubtitle = {
  readonly id: string;
  readonly text: string;
  readonly enabled: boolean;
  readonly left: number;
  readonly bottom: number;
  readonly fontSize: number;
  readonly color: string;
  readonly align: "left" | "center" | "right";
  readonly fontFamily: string;
};

/** 곡 제목과 서브타이틀을 하나의 목록으로 다루기 위한 뷰 모델. */
export type TextLayer = {
  readonly id: string;
  readonly label: string;
  readonly text: string;
  /** 곡 제목 레이어는 텍스트 편집, 삭제, 켜고 끄기가 불가능합니다. */
  readonly editable: boolean;
  readonly enabled: boolean;
  readonly left: number;
  readonly bottom: number;
  readonly fontSize: number;
  readonly color: string;
  readonly align: "left" | "center" | "right";
  readonly fontFamily: string;
};

export type TextLayerPatch = Partial<Omit<TextLayer, "id" | "label" | "editable">>;

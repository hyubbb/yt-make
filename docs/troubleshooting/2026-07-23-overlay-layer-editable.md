# 배경 오버레이가 자동으로 씌워지던 문제 (편집 가능한 레이어로 재구성)

날짜: 2026-07-23

## 증상

배경 이미지/영상을 넣으면 결과 영상과 프리뷰 위에 항상 어두운 반투명 레이어가 씌워졌다. 사용자가 이 레이어의 존재/색/투명도를 조정할 수 없었다.

## 원인

두 곳에서 하드코딩으로 오버레이가 붙고 있었다.

**렌더러 (`src/components/Background.tsx`)**

```tsx
<AbsoluteFill
  style={{ backgroundColor: "black", opacity: config.background.overlayOpacity }}
/>
```

- 색은 `"black"` 하드코딩.
- 투명도만 `background.overlayOpacity` (기본 0.15)로 노출됐지만 그것도 편집 화면에서 못 만졌다.

**프리뷰 (`src/widgets/preview-stage/ui/PreviewStage.tsx`)**

```tsx
<div className="absolute inset-0 bg-black/15" />
```

- Tailwind 클래스로 검정 15% 완전 고정.

## 처리

자동 오버레이를 제거하고, 텍스트 레이어와 유사한 편집 가능한 오버레이 레이어 시스템으로 대체했다.

### 데이터 모델

**`src/types.ts`**

- `overlayLayerSchema`(색, 투명도) 신설.
- `playlistConfigSchema`: `background.overlayOpacity` 제거, 최상위 `overlays: z.array(overlayLayerSchema).default([])` 추가.
- `editorExportSchema`: `overlays` 필드 추가 (구 편집 JSON 호환을 위해 `.default([])`).

**`src/entities/overlay/model/overlayTypes.ts`(신규)**

편집 화면에서 다루는 `OverlayDraft`(`id`, `color`, `opacity`)와 기본값(`DEFAULT_OVERLAY_DRAFT = { color: "#000000", opacity: 0.15 }`), 팩토리 함수 정의.

### 렌더러

- `Background.tsx`: 하드코딩된 오버레이 `<AbsoluteFill>` 제거.
- `src/components/Overlays.tsx`(신규): `overlays` 배열을 순회하며 각 항목을 `<AbsoluteFill>`로 렌더. 뒤 항목이 앞 항목을 덮음.
- `PlaylistVideo.tsx`: `<Background>` 다음, 오디오/자막/제목 이전에 `<Overlays overlays={metadata.config.overlays} />` 배치.

### 편집 UI

- `src/features/overlays/ui/OverlaysPanel.tsx`(신규): 오버레이 목록, 추가/삭제, 위·아래 순서 이동, 색상 picker + 헥스 입력, 투명도 슬라이더 + 숫자 입력.
- `usePlaylistEditor`에 `overlays` 상태와 `addOverlay` / `updateOverlay` / `removeOverlay` / `moveOverlay` 액션 추가.
- `PreviewStage`가 `overlays` prop을 받아 배경 위에 겹쳐 그림. 하드코딩된 `bg-black/15` 제거.
- `EditorWorkspace`가 `OverlaysPanel`을 우측 사이드바(`TextLayersPanel`과 `ExportPanel` 사이)에 배치.

### 저장/불러오기

- `TextTemplate` 타입에 `overlays: OverlayDraft[]` 필드 추가.
- `templateSchema.overlays`는 `.default([])`로 두어 구 템플릿을 그대로 읽음.
- 저장 시 `id`를 제거해 `{color, opacity}`만 직렬화. 불러올 때 새 `id`를 붙임.
- 편집 화면 첫 진입 시 저장된 템플릿의 오버레이를 쓰고, 없으면 기본 프리셋(검정 15%) 한 개를 자동 생성.

### 프레임 캐시

- `scripts/frameCache.ts` 전역 지문에 `overlays: metadata.config.overlays` 추가. 오버레이 색/투명도를 바꾸면 그 곡의 프레임 캐시가 무효화되어 새로 그려진다.

### 편집 → 렌더 전달

- `buildEditorExport`가 `overlays` 필드를 `editor.json`에 씀.
- `applyEditorExport`가 config에 `overlays`를 덮어씀.

## 검증

`/tmp/render-verify/yt-make-copy` 격리 폴더에서 배경을 teal(RGB `(0, 128, 128)`) 정지 이미지로 두고 두 시나리오를 렌더했다.

**시나리오 A — 기본 오버레이 (검정 15%)**

```text
overlays: [{ color: "#000000", opacity: 0.15 }]
결과 픽셀: 00 6d 6d → RGB(0, 109, 109) = 128 × 0.85 ≈ 109. 정확히 15% 어두워짐.
```

**시나리오 B — 오버레이 없음**

```text
overlays: []
결과 픽셀: 00 80 80 → RGB(0, 128, 128) = teal 원본 그대로. 자동 오버레이가 완전히 사라짐.
```

**정적 검사**

`typecheck` / `lint` / `test`(22) / `build` 모두 통과.

## 향후 확장 여지

- 블렌드 모드(multiply, overlay, screen 등)를 항목별로 지정하도록 옵션 추가.
- 곡별로 오버레이를 다르게 걸고 싶다면 `Sequence`로 감싼 오버레이 배열을 별도 필드로 두는 방법. 현재는 전 영상에 걸쳐 동일 오버레이.

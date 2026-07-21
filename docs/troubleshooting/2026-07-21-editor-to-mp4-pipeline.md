# 편집 화면에서 바로 mp4를 만들 수 없던 문제

날짜: 2026-07-21

## 증상

편집 화면에서 텍스트 위치와 곡 순서를 다 잡아도, `npm run render`는 그 값을 전혀 모른다. 편집 결과를 영상에 반영하려면 `playlist.config.ts`를 손으로 다시 고쳐야 했다.

## 원인

두 경로가 분리되어 있었다.

- 편집 화면(브라우저): 상태가 React state에만 존재. 내보내기는 JSON 다운로드뿐
- 렌더러(Node): `playlist.config.ts` + `public/music`만 읽음

둘 사이에 공유하는 데이터 계약이 없었다.

## 처리

`generated/editor.json`을 계약 파일로 정했다. 스키마는 `src/types.ts`의 `editorExportSchema`(zod)이며 브라우저와 Node가 같은 스키마를 쓴다.

```text
편집 화면 → editor.json → prepare(설정 병합) → Remotion 렌더 → output/playlist.mp4
```

- `src/utils/applyEditorExport.ts` — 텍스트 설정·서브타이틀·곡 제목을 config에 병합하고, 곡 순서를 편집 화면 순서로 재정렬 (순수 함수, 테스트 있음)
- `scripts/preparePlaylist.ts` — `generated/editor.json`이 있으면 읽어서 반영, 없으면 기존대로 설정 파일만 사용
- `src/components/SubtitleLayers.tsx` — 렌더러가 서브타이틀 레이어를 그리도록 추가 (기존에는 곡 제목만 그렸다)
- `scripts/renderApiPlugin.ts` — **dev 서버 전용** `POST /api/render`. 편집 상태를 editor.json에 쓰고 `npm run render`를 실행
- `ExportPanel` — `mp4 렌더링` 버튼은 `import.meta.env.DEV`일 때만 노출. 정적 배포본에서는 대신 "editor.json을 generated/에 두고 npm run render" 안내를 보여준다

## 왜 Vercel에서는 렌더가 안 되는가

Remotion 렌더링은 헤드리스 Chromium + FFmpeg을 실행한다. 서버리스 함수에서는 세 가지가 모두 막힌다.

- 실행 시간: 플레이리스트 영상은 보통 수십 분 분량이라 함수 타임아웃 안에 못 끝난다
- 번들 크기/메모리: Chromium과 FFmpeg 바이너리가 함수 용량 제한을 넘는다
- 파일: 음악 파일이 사용자 로컬에 있어 매번 전부 업로드해야 한다

그래서 편집기는 어디에 배포해도 되지만, 렌더는 로컬(dev 서버) 또는 컨테이너/Remotion Lambda 같은 실제 머신에서 돌려야 한다. 클라우드 렌더가 필요해지면 editor.json 계약은 그대로 재사용할 수 있다.

## 검증

dev 서버에 실제로 요청을 보내 mp4를 만들었다.

```bash
curl -X POST http://localhost:5173/api/render -H 'content-type: application/json' \
  -d '{"version":1,"songs":[{"fileName":"02-summer-night.mp3","title":"여름밤"}, ...]}'
# {"message":"output/playlist.mp4"}
```

렌더된 프레임을 뽑아 확인한 결과:

- 곡 순서가 편집 화면 순서(여름밤 먼저)를 따름 — `chapters.txt`도 동일
- 제목 오버라이드 반영 ("여름밤")
- 곡 번호 접두사 반영 ("1. 여름밤")
- 서브타이틀 "구독과 좋아요"가 지정한 색·위치에 렌더됨
- 가운데 정렬 기준점이 프리뷰와 동일

## 걸린 오류

- `playlist.config.ts` / `defaultMetadata.ts`에 새 필드 `subtitles`를 안 넣어 `satisfies` 타입 검사가 실패했다. zod `.default([])`는 파싱 시 채워주지만 타입 수준에서는 필수라 리터럴에도 명시해야 한다.
- `import.meta.env`가 tsc에서 없다고 나왔다. `src/vite-env.d.ts`에 `/// <reference types="vite/client" />`를 추가해 해결했다.

## 아직 안 되는 것

배경 영상/이미지와 곡별 썸네일은 브라우저가 로컬 절대 경로를 알 수 없어 계약에 포함하지 못했다. 배경은 기존대로 `public/background` 폴더 규칙을 따른다.

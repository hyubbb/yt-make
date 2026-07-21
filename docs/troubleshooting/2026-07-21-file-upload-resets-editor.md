# 파일 업로드 시 편집 화면이 초기화되는 문제

날짜: 2026-07-21

## 증상

음악 폴더를 업로드하면 편집 화면 전체가 한 번 사라졌다가 다시 그려진다. 재생이 끊기고 화면이 초기화되는 것처럼 보인다.

## 원인

`usePlaylistAnalysis`는 `useSuspenseQuery`를 쓰고, queryKey에 곡 목록 시그니처가 들어간다.

```ts
// src/features/playlist-order/model/usePlaylistAnalysis.ts
queryKey: ["playlist-analysis", songs.map(songSignature)]
```

곡 목록이 바뀌면 새 키로 쿼리가 다시 돌면서 `EditorWorkspace`가 suspend 한다. 그러면 `EditorShell`의 `<Suspense>`가 워크스페이스 **전체**를 `AnalysisFallback` 스피너로 교체했다가 분석이 끝난 뒤 다시 그린다.

DOM이 통째로 교체되므로 재생 중이던 `<audio>`가 언마운트되어 재생이 멈추고, 포커스와 스크롤 위치가 사라진다.

Playwright로 재현한 결과:

```text
suspense fallback 노출: true
```

다만 React state 자체는 살아 있었다. 업로드 후에도 곡 제목 X=777, 추가한 서브타이틀 1개가 그대로였다. 즉 "값이 지워지는" 초기화가 아니라 **화면이 통째로 교체되는** 문제였다.

실제로 값이 지워지는 부분은 따로 있고, 이건 의도된 동작이다. `importDirectory`가 새 폴더를 읽을 때 썸네일 URL을 revoke 하고 선택 곡을 되돌린다. 새 곡 목록에는 이전 썸네일 매핑이 의미가 없기 때문이다.

## 처리

`setSongs` 계열 업데이트를 `startTransition`으로 감쌌다. transition 안에서 suspend 하면 React가 폴백 대신 이전 화면을 유지한다.

```ts
// src/features/playlist-order/model/usePlaylistEditor.ts
startTransition(() => {
  setSongs(nextSongs);
  setSelectedSongId(nextSongs[0]?.id ?? null);
  setSongThumbnailUrls((current) => {
    Object.values(current).forEach(URL.revokeObjectURL);
    return {};
  });
});
```

## 검증

Playwright로 dev 서버를 띄우고 `input[type=file]`에 `public/music`을 넣어 확인했다.

```text
suspense fallback 노출: false
after | 곡 수 패널: 곡 수 2
after | 서브타이틀: 1
after | 곡 제목 X: 777
```

## 삽질 기록

재현 스크립트를 프로젝트 루트에 두고 실행했더니 Vite 파일 감시자가 새 파일을 감지해 **페이지를 full reload** 했다. 그 리로드가 업로드 시점과 겹쳐서 "고쳤는데도 상태가 초기화된다"는 잘못된 결과가 나왔다.

재현 스크립트는 프로젝트 밖(스크래치패드)에 두고, playwright는 절대 경로로 import 해서 실행해야 한다.

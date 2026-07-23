# 곡이 바뀔 때 00:00과 다음 곡을 무한 왕복하던 버그

날짜: 2026-07-22

## 증상

플레이리스트 재생 중 한 곡이 끝나고 다음 곡으로 넘어가는 순간, 재생 위치가 00:00과 다음 곡 사이를 무한히 왔다 갔다 했다.

## 원인

프리뷰 플레이어(`usePlaylistPlayer`)는 곡들을 하나의 타임라인으로 재생하고, `<audio>`는 하나인데 현재 곡에 맞춰 `src`만 바뀐다. 문제는 **어느 곡이 활성인지를 판단하는 방식**이었다.

- `activeSong`을 `currentSeconds`에서 파생: `songs.find(s => currentSeconds >= s.start && currentSeconds < s.end)`
- `currentSeconds`를 timeupdate에서 역산: `activeSong.startSeconds + audio.currentTime`

곡이 바뀌면 `<audio src>`가 교체되고, 그 순간 `audio.currentTime`이 0으로 리셋된다. 이때 튀는 `timeupdate` 이벤트가 (아직 갱신 안 된 옛 `activeSong` 클로저와 함께) `currentSeconds = 옛곡.start + 0`을 만들면 값이 확 뒤로 간다. 그러면 `activeSong`이 첫 곡으로 되돌아가고 → `src`가 다시 바뀌고 → 또 리셋되는 왕복이 생긴다. 파생과 역산이 서로를 먹이는 피드백 루프였다.

## 처리

**활성 곡을 파생값이 아니라 명시 상태로 만들었다.**

- `activeSongId`(어느 곡) + `songLocalSeconds`(곡 안의 위치)를 상태로 둔다
- `currentSeconds`는 표시용 파생값: `activeSong.startSeconds + songLocalSeconds`
- `timeupdate`는 **곡 안의 위치만** 갱신한다(`setSongLocalSeconds`). 절대 곡을 바꾸지 않는다
- 곡 전환은 오직 세 곳에서만 일어난다 — `ended`(다음 곡으로), `seek`(슬라이더), `playSong`(목록 클릭)
- 곡을 전환할 때 맞출 위치는 `pendingLocalRef`에 담아, 새 src가 로드된 뒤(`loadedmetadata`) 적용한다. 이 전환 효과는 `activeSongUrl`에만 반응하고 `songLocalSeconds`에는 반응하지 않아 재생 중 피드백이 없다

이제 stray timeupdate가 위치를 잠깐 흔들어도 곡 자체는 바뀌지 않으므로 왕복이 사라진다.

## 검증

곡 3개(각 2초)를 넣고 1번 곡 끝 근처(1.6초)에서 재생해 경계를 두 번 넘겼다. 0.15초마다 활성 곡과 곡 내 시각을 샘플링했다.

```text
A@1.8 A@1.94 → B@0.02 B@0.17 … B@1.86 → C@0 C@0.1 … C@1.94 C@2(끝)
```

역행이나 곡 되돌림 없이 A→B→C로 단조 증가만 한다. 수정 전에는 경계에서 00:00과 다음 곡을 오갔다.

`typecheck` / `lint` / `test`(22) / `build` 통과. 격리 복사본에서 검증했다.

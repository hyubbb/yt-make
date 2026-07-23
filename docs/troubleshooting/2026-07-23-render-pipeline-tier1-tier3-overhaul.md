# 렌더 파이프라인 전면 개선 (페이드 복원 · 번들 캐시 · 프레임 캐시 · 하드웨어 인코더)

날짜: 2026-07-23

## 문제로 잡은 것

지난 하이브리드 파이프라인은 정지 배경일 때 화면이 곡마다 한 번만 바뀐다는 사실을 이용해 프레임을 곡 수만큼만 그렸다. 빠르긴 했지만 다음을 잃었다.

1. **페이드 애니메이션이 통째로 사라졌다.** `CurrentSongTitle`이 만드는 `fadeIn`, `fadeOut`, `translateY`는 정지 프레임 한 장으로는 표현할 수 없다. 사용자 설정이 무시되고 있었다.
2. **`bundle()`을 매 렌더마다 새로 만들었다.** 코드가 안 바뀌어도 webpack 번들 준비에 매번 시간을 썼다.
3. **`tsc`가 매 렌더마다 돌아 `dist/`에 파일을 쏟았다.** `dist`는 Vite 감시 제외라 새로고침은 이제 안 나지만 여전히 낭비였다.
4. **오디오를 무조건 AAC 192k로 재인코딩했다.** 곡이 이미 MP3/AAC면 재인코딩은 시간·품질 낭비다.
5. **Apple Silicon 하드웨어 인코더를 안 썼다.** VideoToolbox 인코더는 정지 화면에서 x264 대비 몇 배 빠르다.
6. **프레임 캐시가 한 렌더 안에서만 살았다.** 편집 화면에서 옵션 하나 바꾸고 다시 렌더할 때 이미 그린 프레임을 다시 그리고 있었다.

## 처리

### 페이드 애니메이션을 살리는 하이브리드 파이프라인 (`scripts/renderStillPipeline.ts`)

각 곡을 세 구간으로 나눴다.

- **fade-in**: `fadeInFrames` 개의 프레임을 각각 `renderStill`로 뽑아 이미지 시퀀스로 저장한다. FFmpeg에 `-framerate <fps> -i song-i-in-%04d.png`로 넣어 실제 애니메이션이 재생된다.
- **정지 middle**: 곡 안쪽 안정 구간(제목이 완전히 보이는 시점) 프레임 한 장. `-loop 1 -t <stillDuration>`으로 넣는다.
- **fade-out**: `fadeOutFrames` 개의 프레임 이미지 시퀀스. fade-in과 같은 방식.

세 구간을 concat 필터로 이어붙인다. 곡 duration이 `(fadeIn + fadeOut) / fps`보다 짧으면 두 구간이 겹치지 않도록 자동으로 축소하고, 정지 구간은 스킵한다.

프레임 수는 늘어났지만 여전히 대부분이 정지 구간이라 총 렌더 시간에 큰 영향은 없다. 예: `fadeInFrames=15`, `fadeOutFrames=15`, 30fps 기준 곡당 페이드 60프레임 × 곡 수. 실측한 3곡(15초) 케이스에서 총 93프레임이 나왔다.

### 번들 캐시 (`scripts/bundleCache.ts`)

`src`, `public`, `playlist.config.ts`의 파일 mtime·크기를 모아 SHA-1 지문을 만든다. 지문이 그대로면 지난 번 `bundle()` 산출물(`generated/remotion-bundle`)을 그대로 `serveUrl`로 넘긴다. Remotion은 `http://`/`https://`가 아닌 문자열을 로컬 폴더로 취급하므로 `pathToFileURL`을 감싸지 않고 절대 경로를 그대로 넘긴다.

지문이 다르면 새로 번들해 `outDir`에 덮어쓰고 지문을 갱신한다. `node_modules`, `.git`, `dist`, `dist-ui`, `.omc`, `.gjc`는 감시에서 제외한다.

### `tsc` 스킵 (`tsx` 도입)

`npm run render`를 `npm run prepare && tsx scripts/renderPlaylist.ts`로 바꿨다. `prepare`도 내부에서 `tsx scripts/preparePlaylist.ts`를 실행하도록 `scripts/prepareCommand.cjs`를 고쳤다. `tsc`는 여전히 `typecheck`·`build`에서 쓰인다.

### 오디오 스트림 복사 (`scripts/audioProbe.ts`)

모든 곡을 `ffprobe`로 조회해 codec, sample rate, channels가 모두 같고 codec이 `aac`/`mp3`면 `-c:a copy`로 붙인다. 하나라도 다르거나 정보를 못 읽으면 안전하게 AAC 192k로 재인코딩한다. FFmpeg concat demuxer는 동일 형식일 때만 스트림 복사가 안정적이라 이 조건이 필요하다.

### 인코더 옵션 (`scripts/videoEncoder.ts`)

`PLAYLIST_VIDEO_ENCODER` 환경 변수로 고른다.

- `x264` (기본): `-c:v libx264 -tune stillimage -preset veryfast -crf 23`.
- `videotoolbox`(`vt`, `hw`도 허용): `-c:v h264_videotoolbox -b:v <PLAYLIST_VIDEO_BITRATE or 6M> -tag:v avc1`. 정지 화면이 대부분이라 6M도 충분히 여유롭다.

동영상 배경(`renderMedia`) 경로에는 Remotion의 `hardwareAcceleration: "if-possible"`을 넘긴다.

### 프레임 캐시 지속화 (`scripts/frameCache.ts`)

프레임 하나에 영향을 주는 값들을 모두 모아 지문을 만들었다. 곡 정보(`trackNumber`, `title`, `artist`, `durationSeconds`) + 렌더 전역(배경 파일 mtime·크기, `text`, `animation`, `subtitles`, `video.width/height/fps`) + 프레임 위치(`still` / `in:<idx>` / `out:<idx>`). 지문 결과는 `generated/frame-cache/<hash20>.png`에 남는다. 같은 곡의 같은 프레임을 다시 그려야 할 때 이미지 파일이 있으면 재사용한다. 실제 사용할 이미지 시퀀스 폴더에는 심볼릭 링크로 노출하고 실패하면 복사한다.

파라미터가 하나라도 바뀌면 지문이 달라져 새로 그린다. 배경 파일을 바꿔치기해도 mtime이 바뀌므로 자동으로 무효화된다.

### 진행률 세분화

준비 `0.02 ~ 0.10`, 프레임 렌더 `0.10 ~ 0.55`, FFmpeg 인코딩 `0.55 ~ 1.00`으로 재분배했다. 프레임 진행률은 전체 렌더할 프레임 수(fade+still)를 미리 계산해 정확히 나눈다.

## 검증

`scratchpad/render-verify`에 원본을 격리 복사하고 사용자 데이터가 아닌 3곡(4·6·5초, sine 톤 MP3)과 teal 정지 이미지 배경으로 돌렸다.

**첫 렌더 (bundle · 프레임 캐시 모두 비어 있음)**

```text
PROGRESS 흐름: 0.02 → 0.08 → 0.10~0.55 (93프레임) → 0.55~1.00 (FFmpeg)
Encoder: x264, Audio: copy
실측: real 28.15s
결과 mp4: 영상 15.0s / 오디오 15.02s (mp3 스트림 복사)
```

**같은 파라미터로 재렌더 (bundle·프레임 모두 캐시)**

```text
Encoder: x264, Audio: copy
실측: real 2.70s
```

번들 재사용과 프레임 재사용이 함께 작동해 10배 이상 빨라졌다.

**페이드 애니메이션 실제 프레임 검증**

렌더된 mp4에서 시각별로 프레임을 뽑아 하단 제목 영역(600×120)의 평균 휘도(YAVG)를 측정했다. 배경만 있으면 YAVG≈82, 흰 제목이 완전히 보이면 83.5까지 오른다.

```text
0.01s YAVG=82.09   ← 곡A fade-in 첫 프레임 (opacity ≈ 0)
0.25s YAVG=82.64   ← fade-in 진행 중
0.45s YAVG=83.13   ← fade-in 완료
2.00s YAVG=83.18   ← 정지 구간 유지
3.85s YAVG=82.34   ← 곡A fade-out 진행
3.99s YAVG=82.00   ← fade-out 마지막 (opacity ≈ 0)
4.02s YAVG=82.10   ← 곡B fade-in 시작
4.55s YAVG=83.52   ← 곡B 정지 구간
9.83s YAVG=82.53   ← 곡B fade-out 진행
9.99s YAVG=82.00   ← 곡B fade-out 마지막
10.5s YAVG=83.06   ← 곡C
14.75s YAVG=82.50  ← 곡C fade-out 진행
14.95s YAVG=82.05  ← 곡C fade-out 마지막
```

곡 안에서 opacity 0 → 1 → 0으로 이어지고 곡 경계에서 다음 곡의 fade-in이 이어받는다. 정지 파이프라인에서 페이드가 완전히 살아났다.

**VideoToolbox 옵션 검증**

```text
PLAYLIST_VIDEO_ENCODER=videotoolbox npm run render
Encoder: videotoolbox, Audio: copy
결과: h264/avc1, 15.0s, 464KB (기본 6Mbit 비트레이트)
```

**동영상 배경 경로 확인**

배경을 `bg.mp4`로 바꿔 `renderMedia` 경로를 태워봤다. 정상적으로 15초 h264/aac mp4가 나왔다.

**정적 검사**

`typecheck` / `lint` / `test`(22) 원본 프로젝트에서 모두 통과.

## 캐시 무효화 지점을 정리해 두는 이유

각 캐시가 어떤 조건에서 죽는지 명확히 해 두지 않으면 "왜 안 반영되지" 헤매게 된다.

- **번들 캐시**: `src`, `public`, `playlist.config.ts`의 파일 목록·mtime·크기가 바뀌면 무효화.
- **프레임 캐시**: 배경 파일 mtime·크기, `text`/`subtitles` 설정, `video.width/height/fps`, 각 곡의 `trackNumber`/`title`/`artist`/`durationSeconds` 중 하나라도 바뀌면 그 곡의 프레임이 다시 그려짐. 다른 곡의 캐시는 살아 있음.

## 다시 반복하지 말 것

원본 프로젝트가 아니라 `scratchpad`에 격리 복사본을 만들어 검증했다. 격리 폴더에서 스크립트 파일을 수정하면 원본과 분기되므로, 원본에서만 편집하고 격리 폴더로 `cp`해 다시 실행하는 흐름을 지켰다. (검증 중 한 번 놓쳐서 이전 상태로 실행됐다. 편집 후에는 반드시 원본 파일을 격리 폴더로 다시 복사할 것.)

## 사후 회수 (같은 날)

두 가지를 되돌렸다.

**페이드 애니메이션 기능을 완전히 제거했다.** 사용자가 페이드가 필요 없다고 결정. `playlistConfigSchema`의 `animation` 필드, `CurrentSongTitle`의 opacity/translateY 계산, 정지 파이프라인의 fade 시퀀스 로직을 전부 지웠다. 정지 파이프라인은 다시 곡당 프레임 1장을 뽑는 원래 구조로 돌아갔다. 3곡 15초 격리 렌더는 첫 렌더 3.8초로 줄었다.

**오디오 스트림 복사를 제거하고 항상 AAC 재인코딩으로 되돌렸다.** 사용자 렌더 결과에서 소리가 나지 않는다는 신고. 원인은 mp4 컨테이너에 mp3 오디오 스트림을 그대로 넣은 것. `ffprobe`는 `codec_tag_string=mp4a`로 표시하지만 실제 코덱은 mp3라, QuickTime·macOS Preview·iOS Safari 같은 재생기가 처리에 실패한다. FFmpeg는 경고 없이 그 조합을 만든다.

`-c:a copy`가 안전한 시나리오는 원본이 이미 AAC인 경우로 매우 좁고, 그것도 sample rate/channels가 정확히 일치해야 한다. 이런 조건부 최적화는 재생 실패의 대가에 비하면 몇 초의 이득이 아깝지 않다. `scripts/audioProbe.ts`도 삭제했다.

검증: 격리 렌더 결과에서 오디오 코덱 `aac`/`mp4a`, 채널 2, 44.1kHz, mean -24.4dB / max -21.1dB(sine 톤 신호 정상). `typecheck`/`lint`/`test`(22) 모두 통과.

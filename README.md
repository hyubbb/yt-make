# 플레이리스트 영상 자동 생성기

음악 파일과 배경 영상 또는 이미지를 폴더에 넣으면 각 곡 길이를 분석하고, 현재 재생 중인 곡 제목을 표시한 플레이리스트 영상을 Remotion으로 생성합니다.

## 요구 사항

- Node.js 22 이상 권장
- npm
- FFmpeg 설치 필요: `ffprobe`와 Remotion 렌더링에 사용됩니다.

## 설치

```bash
npm install
```

## 파일 넣는 위치

음악 파일은 `public/music`에 넣습니다.

지원 확장자:

```text
.mp3 .wav .m4a .aac
```

배경 파일은 `public/background`에 넣습니다. `background.mp4`가 있으면 우선 사용하고, 없으면 첫 번째 영상 파일, 첫 번째 이미지 파일 순서로 사용합니다. 배경 파일이 없어도 단색 배경으로 렌더링됩니다.

지원 확장자:

```text
.mp4 .mov .webm .jpg .jpeg .png .webp
```

## 설정 변경

루트의 `playlist.config.ts`에서 설정합니다. 파일명별 제목과 아티스트를 직접 지정하려면 `songs`에 추가합니다.

```ts
export const playlistConfig = {
  songs: {
    "01-blue-hour.mp3": {
      title: "Blue Hour",
      artist: "Unknown Artist"
    }
  }
};
```

실제 파일에는 기본 비디오, 음악, 배경, 텍스트, 출력 설정이 모두 포함되어 있습니다.

## 제목 위치 수정

`playlist.config.ts`의 `text.position`을 바꿉니다.

```ts
text: {
  position: {
    left: 96,
    bottom: 96
  }
}
```

## 폰트 크기 수정

`playlist.config.ts`의 `text.titleFontSize`와 `text.artistFontSize`를 바꿉니다.

```ts
text: {
  titleFontSize: 52,
  artistFontSize: 26
}
```

## 실행

편집 화면:

```bash
npm run dev
```

브라우저에서 표시되는 Vite 주소를 열면 음악 파일 선택, DnD 순서 변경, 썸네일 지정, 자막 위치/스타일 프리뷰를 사용할 수 있습니다.

Remotion Studio:

```bash
npm run dev:remotion
```

음악 분석과 챕터/메타데이터 생성:

```bash
npm run prepare
```

최종 영상 렌더링:

```bash
npm run render
```

전체 실행:

```bash
npm run generate
```

## 렌더 성능 옵션

렌더 파이프라인은 다음 환경 변수를 이해합니다.

```bash
# 정지 화면 배경일 때 하드웨어 인코더(VideoToolbox)로 인코딩. Apple Silicon에서 유효.
PLAYLIST_VIDEO_ENCODER=videotoolbox npm run render

# 하드웨어 인코더 비트레이트 (기본 6M).
PLAYLIST_VIDEO_BITRATE=8M PLAYLIST_VIDEO_ENCODER=videotoolbox npm run render
```

캐시는 다음과 같이 동작합니다.

- **번들 캐시** — `src`, `public`, `playlist.config.ts`가 안 바뀌면 지난 번 Remotion 번들(`generated/remotion-bundle`)을 그대로 다시 씁니다.
- **프레임 캐시** — 곡·텍스트·배경 설정을 해시로 묶어 `generated/frame-cache`에 프레임을 남겨 둡니다. 파라미터가 바뀐 곡의 프레임만 다시 그립니다.
- **오디오** — mp4 컨테이너 호환을 위해 항상 AAC 192k로 재인코딩합니다.


`npm run render`와 `npm run generate`는 먼저 `prepare`를 실행한 뒤 영상을 만듭니다.

## 편집 화면 결과를 영상에 반영하기

편집 화면과 렌더러는 `generated/editor.json`으로 연결됩니다. 이 파일이 있으면 `prepare` 단계가 곡 순서, 곡 제목, 곡 제목 텍스트 설정(위치/크기/색/정렬/곡 번호), 서브타이틀 레이어를 설정 파일보다 우선해서 반영합니다. 없으면 `playlist.config.ts`만 사용합니다.

방법 A — 로컬에서 버튼 하나로 (권장):

`npm run dev`로 편집 화면을 띄우고 `내보내기 > mp4 렌더링`을 누릅니다. 편집 상태가 `generated/editor.json`에 저장되고 렌더링이 실행되어 `output/playlist-20260721-1405.mp4`처럼 시각이 붙은 파일이 만들어집니다.

방법 B — 편집기를 배포해서 쓰는 경우:

배포된 편집 화면에서 `편집 JSON 다운로드`를 눌러 받은 `editor.json`을 프로젝트의 `generated/editor.json`에 두고 `npm run render`를 실행합니다.

렌더링에는 헤드리스 Chromium과 FFmpeg이 필요해서 Vercel 같은 서버리스 환경에서는 동작하지 않습니다. 편집 화면은 어디에 배포해도 되지만 렌더링은 로컬이나 별도 서버에서 실행해야 합니다. 자세한 이유는 `docs/troubleshooting/2026-07-21-editor-to-mp4-pipeline.md`에 있습니다.

### 아무 폴더나 골라도 되는 이유 (로컬 전용)

브라우저는 보안상 선택한 파일의 절대 경로를 알려주지 않습니다. 그래서 `npm run dev`로 띄운 편집 화면은 선택한 음악과 배경 파일을 로컬 서버로 올려 `public/music`, `public/background`에 저장합니다. 덕분에 어느 폴더에서 고르든 렌더에 그대로 반영됩니다. 업로드는 **파일을 고른 시점**에 일어납니다. 렌더 버튼은 편집 상태를 저장하고 렌더를 실행할 뿐입니다.

저장 폴더도 같은 이유로 브라우저가 경로를 알 수 없어, `찾기` 버튼을 누르면 로컬 서버가 macOS 폴더 선택 대화상자를 띄워 경로를 받아 옵니다. 프로젝트 밖 절대 경로도 됩니다.

배경은 한 번에 하나만 쓰이므로, 새 배경을 고르면 `public/background`의 기존 배경 파일을 지우고 교체합니다. 음악 파일은 지우지 않습니다. 대신 `generated/editor.json`에 있는 곡만 렌더되므로, 편집 화면에서 뺀 곡은 폴더에 남아 있어도 영상에 들어가지 않습니다.

배포된 편집 화면에는 업로드 기능이 없습니다. 이 경우 파일을 직접 `public/music`에 두고 `npm run render`를 실행하세요.

곡별 썸네일은 아직 영상에 반영되지 않습니다.

## 출력 파일

렌더할 때마다 파일명 뒤에 만든 시각(`YYYYMMDD-HHMM`)이 붙습니다. 이전 결과물을 덮어쓰지 않고 쌓입니다. 반복 렌더링은 `-x2`가 더 붙습니다. 저장 폴더는 편집 화면에서 지정할 수 있고, 비워 두면 `output`을 씁니다.

```text
output/playlist-20260721-1405.mp4
output/playlist-20260721-1412-x2.mp4   (2배 렌더링)
output/chapters-20260721-1405.txt
output/chapters.txt          (prepare가 만드는 최신 챕터)
generated/playlist.json
```

영상과 챕터에는 같은 시각이 붙어 짝을 이룹니다. `chapters` 파일은 유튜브 설명란에 붙여 넣으면 챕터로 사용할 수 있습니다.

## 편집 화면 사용 방법

1. `npm run dev`를 실행합니다.
2. `음악 파일 선택` 버튼으로 음악 파일을 고릅니다. 여러 개를 한 번에 고를 수 있고, 다시 고르면 목록 뒤에 더해집니다. 이미 있는 파일은 건너뜁니다.
3. 왼쪽 플레이리스트에서 드래그 앤 드롭으로 순서를 바꿉니다. 키보드 사용자는 각 행의 위/아래 버튼으로 이동할 수 있습니다.
4. `배경 이미지/영상`으로 전체 프리뷰 배경을 지정합니다.
5. 곡을 선택한 뒤 오른쪽 `썸네일`에서 곡별 이미지를 지정합니다.
6. 프리뷰 위의 곡 제목과 서브타이틀을 마우스로 끌어서 원하는 위치에 놓습니다. 키보드 사용자는 Tab으로 선택한 뒤 방향키(10px 단위, Shift+방향키는 1px 단위)로 이동합니다.
7. `텍스트` 패널에서 곡 제목과 서브타이틀을 한 목록으로 관리합니다. 프리뷰에서 텍스트를 누르거나 목록에서 고르면 선택한 텍스트의 위치, 크기, 색상, 정렬만 표시됩니다. `텍스트 추가`로 서브타이틀을 늘리고, 각 레이어는 눈 아이콘으로 켜고 끕니다. `화면 가운데 맞춤`의 가로/세로/정가운데 버튼으로 선택한 텍스트를 화면 중앙에 정확히 맞출 수 있습니다. 기준점은 정렬을 따라갑니다(가운데 정렬이면 상자의 가로 중심이 기준점이라, 글자 길이가 바뀌어도 중앙을 유지합니다). 곡 제목 레이어에서는 `곡 번호 표시`를 켜면 제목 앞에 `1. `, `2. ` 순번이 붙습니다.
8. `템플릿 저장`을 누르면 현재 텍스트 배치가 브라우저에 저장되어 다음 실행 시 기본값으로 적용되고, `text-template.json` 파일로도 내려받습니다. `템플릿 불러오기`로 그 파일을 다시 적용할 수 있습니다.
9. 프리뷰 아래 재생 버튼으로 음악을 들어보고, 진행 슬라이더로 원하는 지점으로 이동합니다.
10. `내보내기`에서 저장 폴더를 지정하고 `원본 렌더링` 또는 `2배 렌더링`을 누릅니다. `2배 렌더링`은 같은 순서를 뒤에 한 번 더 붙입니다(1,2,3 → 1,2,3,1,2,3). 렌더 중에는 진행률 막대가 표시됩니다. 이 버튼들은 `npm run dev`로 띄운 로컬 서버에서만 보입니다.
11. `챕터 다운로드` 또는 `편집 JSON 다운로드`로 현재 화면 상태를 저장합니다.

브라우저 보안 정책 때문에 임의의 절대 경로 문자열을 직접 읽을 수는 없습니다. 편집 화면은 네이티브 파일 선택 UI를 통해 사용자가 허용한 파일만 분석합니다.

## 자주 발생하는 오류

`No audio files were found in public/music.`

`public/music`에 지원 확장자의 음악 파일을 하나 이상 넣고 다시 실행하세요.

`Failed to read audio duration: ...`

FFmpeg가 설치되어 있는지 확인하고, 해당 오디오 파일이 손상되지 않았는지 확인하세요.

렌더링이 브라우저 또는 코덱 오류로 실패하는 경우:

Remotion이 내부적으로 Chromium과 FFmpeg를 사용합니다. `npm install`이 끝까지 완료되었는지 확인하고 다시 실행하세요.

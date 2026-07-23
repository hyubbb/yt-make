/**
 * 정지 화면 파이프라인에서 쓰는 FFmpeg 비디오 인코더 옵션을 고릅니다.
 * `PLAYLIST_VIDEO_ENCODER` 환경 변수로 골라 씁니다.
 *
 * - `x264` (기본): 소프트웨어 x264. 품질/크기 균형이 가장 잘 잡히고 어디서나 동작합니다.
 * - `videotoolbox`: Apple Silicon 하드웨어 인코더. 정지 화면이면 x264 대비 몇 배 빠릅니다.
 *   품질 제어가 CRF 대신 비트레이트라 큰 화면에서는 값을 넉넉히 줍니다(기본 6M).
 */

export type VideoEncoderKind = "x264" | "videotoolbox";

export type VideoEncoderConfig = {
  readonly kind: VideoEncoderKind;
  /** `-c:v`, `-preset`, `-crf` 같은 인코딩 관련 플래그 모음. */
  readonly ffmpegArgs: readonly string[];
  /** Remotion `renderMedia`에 넘길 hardwareAcceleration 옵션. */
  readonly remotionHardwareAcceleration: "disable" | "if-possible";
};

const parseKind = (raw: string | undefined): VideoEncoderKind => {
  const normalized = raw?.trim().toLowerCase();
  if (normalized === "videotoolbox" || normalized === "vt" || normalized === "hw") {
    return "videotoolbox";
  }
  return "x264";
};

export const chooseVideoEncoder = (): VideoEncoderConfig => {
  const kind = parseKind(process.env["PLAYLIST_VIDEO_ENCODER"]);

  if (kind === "videotoolbox") {
    // 정지 화면이 대부분이라 비트레이트를 크게 잡아도 결과 파일이 크지 않습니다.
    const bitrate = process.env["PLAYLIST_VIDEO_BITRATE"]?.trim() || "6M";
    return {
      kind,
      ffmpegArgs: [
        "-c:v",
        "h264_videotoolbox",
        "-b:v",
        bitrate,
        "-tag:v",
        "avc1",
        "-pix_fmt",
        "yuv420p"
      ],
      remotionHardwareAcceleration: "if-possible"
    };
  }

  return {
    kind,
    ffmpegArgs: [
      "-c:v",
      "libx264",
      "-tune",
      "stillimage",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p"
    ],
    remotionHardwareAcceleration: "disable"
  };
};

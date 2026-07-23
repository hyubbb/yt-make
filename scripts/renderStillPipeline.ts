import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { renderStill } from "@remotion/renderer";
import type { VideoConfig } from "remotion";
import type { PlaylistMetadata, PlaylistSong } from "../src/types.js";
import { buildFrameCache } from "./frameCache.js";
import type { FrameCache } from "./frameCache.js";
import { reportProgress } from "./renderProgress.js";
import { chooseVideoEncoder } from "./videoEncoder.js";

const FRAMES_DIRECTORY = "generated/frames";
// 진행률 구간: 준비(bundle) 0~10 → 프레임 10~55 → FFmpeg 55~100
const FRAMES_PROGRESS_START = 0.1;
const FRAMES_PROGRESS_END = 0.55;
const ENCODE_PROGRESS_START = 0.55;
const ENCODE_PROGRESS_END = 1.0;

type RenderStillPipelineInput = {
  readonly serveUrl: string;
  readonly composition: VideoConfig;
  readonly metadata: PlaylistMetadata;
};

/** `-progress pipe:1`이 내보내는 `out_time_ms`를 읽어 인코딩 진행률을 계산합니다. */
const runFfmpeg = async (args: readonly string[], totalSeconds: number): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-progress", "pipe:1", "-nostats", ...args], {
      stdio: ["inherit", "pipe", "inherit"]
    });

    child.stdout.on("data", (chunk: Buffer) => {
      const match = /out_time_ms=(\d+)/.exec(chunk.toString("utf8"));
      if (match?.[1] !== undefined && totalSeconds > 0) {
        const encodedSeconds = Number(match[1]) / 1_000_000;
        const ratio = Math.min(encodedSeconds / totalSeconds, 1);
        reportProgress(ENCODE_PROGRESS_START + ratio * (ENCODE_PROGRESS_END - ENCODE_PROGRESS_START), "영상 인코딩 중");
      }
    });

    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg 실패 (exit ${code})`))));
  });

/** concat demuxer용 목록. 경로의 작은따옴표는 이스케이프해야 합니다. */
const concatLine = (filePath: string): string => `file '${path.resolve(filePath).replace(/'/g, "'\\''")}'`;

/** 곡의 중간 시점 프레임을 캐시 경로에서 확인하고, 없으면 Chromium으로 그립니다. */
const renderStillFrame = async ({
  serveUrl,
  composition,
  metadata,
  song,
  cache
}: {
  readonly serveUrl: string;
  readonly composition: VideoConfig;
  readonly metadata: PlaylistMetadata;
  readonly song: PlaylistSong;
  readonly cache: FrameCache;
}): Promise<string> => {
  const cachedPath = cache.pathFor(song, "still");
  if (cache.has(cachedPath)) {
    return cachedPath;
  }
  // 곡 중간 시점: 배경/제목이 모두 보이는 안정 구간.
  const middleSeconds = (song.startSeconds + song.endSeconds) / 2;
  await renderStill({
    serveUrl,
    composition,
    output: cachedPath,
    frame: Math.round(middleSeconds * metadata.config.video.fps),
    inputProps: metadata
  });
  return cachedPath;
};

/**
 * 배경이 정지 화면일 때 쓰는 빠른 경로.
 * 화면이 곡마다 한 번만 바뀌므로 프레임도 곡 수만큼만 렌더하고, 나머지는 FFmpeg이 길이를 늘려 줍니다.
 */
export const renderWithStillFrames = async ({ serveUrl, composition, metadata }: RenderStillPipelineInput): Promise<void> => {
  await rm(FRAMES_DIRECTORY, { recursive: true, force: true });
  await mkdir(FRAMES_DIRECTORY, { recursive: true });

  const cache = await buildFrameCache(metadata);
  const encoder = chooseVideoEncoder();

  const framePaths: string[] = [];
  let renderedCount = 0;
  for (const [index, song] of metadata.songs.entries()) {
    const framePath = await renderStillFrame({ serveUrl, composition, metadata, song, cache });
    framePaths.push(framePath);
    renderedCount += 1;
    reportProgress(
      FRAMES_PROGRESS_START + (renderedCount / metadata.songs.length) * (FRAMES_PROGRESS_END - FRAMES_PROGRESS_START),
      `화면 만드는 중 ${renderedCount}/${metadata.songs.length}`
    );
    console.log(`Frame ${index + 1}/${metadata.songs.length}: ${song.title}`);
  }

  // ── 오디오 ─────────────────────────────────────────────
  // AAC로 재인코딩합니다. mp4 컨테이너에 mp3 스트림을 그대로 넣으면 QuickTime 등 일부 재생기에서
  // 소리가 나지 않습니다(codec_tag_string=mp4a로 감싸도 실제 코덱은 mp3라 처리 실패). 안전한 기본값 유지.
  const audioListPath = path.join(FRAMES_DIRECTORY, "audio.txt");
  const audioFilePaths = metadata.songs.map((song) => path.join(metadata.config.music.directory, song.fileName));
  await writeFile(audioListPath, `${audioFilePaths.map(concatLine).join("\n")}\n`);

  // 프레임은 concat demuxer 대신 `-loop 1 -t`로 넣습니다.
  // demuxer의 duration 지시자는 마지막 항목에서 무시돼 마지막 곡 화면이 일찍 끝납니다.
  const frameInputs = metadata.songs.flatMap((_song, index) => [
    "-loop",
    "1",
    "-t",
    String(metadata.songs[index]?.durationSeconds ?? 0),
    "-i",
    framePaths[index] ?? ""
  ]);
  const concatFilter = `${metadata.songs.map((_song, index) => `[${index}:v]`).join("")}concat=n=${metadata.songs.length}:v=1:a=0[v]`;
  const audioInputIndex = metadata.songs.length;

  await runFfmpeg(
    [
      "-y",
      ...frameInputs,
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      audioListPath,
      "-filter_complex",
      concatFilter,
      "-map",
      "[v]",
      "-map",
      `${audioInputIndex}:a`,
      "-r",
      String(metadata.config.video.fps),
      ...encoder.ffmpegArgs,
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      // 오디오 길이와 정확히 맞춥니다.
      "-t",
      String(metadata.totalDurationSeconds),
      metadata.config.output.videoPath
    ],
    metadata.totalDurationSeconds
  );

  console.log(`Encoder: ${encoder.kind}, Audio: aac 192k`);
};

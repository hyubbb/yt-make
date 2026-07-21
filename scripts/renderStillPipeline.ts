import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { renderStill } from "@remotion/renderer";
import type { VideoConfig } from "remotion";
import type { PlaylistMetadata } from "../src/types.js";
import { reportProgress } from "./renderProgress.js";

const FRAMES_DIRECTORY = "generated/frames";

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
        reportProgress(0.5 + Math.min(encodedSeconds / totalSeconds, 1) * 0.5, "영상 인코딩 중");
      }
    });

    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg 실패 (exit ${code})`))));
  });

/** concat demuxer용 목록. 경로의 작은따옴표는 이스케이프해야 합니다. */
const concatLine = (filePath: string): string => `file '${path.resolve(filePath).replace(/'/g, "'\\''")}'`;

/**
 * 배경이 정지 화면일 때 쓰는 빠른 경로.
 * 화면이 곡마다 한 번만 바뀌므로 프레임도 곡 수만큼만 렌더하고, 나머지는 FFmpeg이 길이를 늘려 줍니다.
 * 30fps 영상 전체를 Chromium으로 그리는 것보다 수십 배 빠릅니다.
 */
export const renderWithStillFrames = async ({ serveUrl, composition, metadata }: RenderStillPipelineInput): Promise<void> => {
  await rm(FRAMES_DIRECTORY, { recursive: true, force: true });
  await mkdir(FRAMES_DIRECTORY, { recursive: true });

  const framePaths: string[] = [];
  // 반복 렌더링이면 같은 곡이 다시 나오므로 이미 그린 화면을 재사용합니다.
  const renderedFrames = new Map<string, string>();

  for (const [index, song] of metadata.songs.entries()) {
    const frameKey = `${song.trackNumber}:${song.title}`;
    const cached = renderedFrames.get(frameKey);

    if (cached !== undefined) {
      framePaths.push(cached);
      continue;
    }

    // 곡 중간 시점을 뽑으면 제목 페이드 구간을 자연히 피해 완전히 보이는 화면이 나옵니다.
    const middleSeconds = (song.startSeconds + song.endSeconds) / 2;
    const framePath = path.join(FRAMES_DIRECTORY, `${index.toString().padStart(4, "0")}.png`);

    await renderStill({
      serveUrl,
      composition,
      output: framePath,
      frame: Math.round(middleSeconds * metadata.config.video.fps),
      inputProps: metadata
    });

    renderedFrames.set(frameKey, framePath);
    framePaths.push(framePath);
    reportProgress(0.1 + ((index + 1) / metadata.songs.length) * 0.4, `화면 만드는 중 ${index + 1}/${metadata.songs.length}`);
    console.log(`Frame ${index + 1}/${metadata.songs.length}: ${song.title}`);
  }

  const audioListPath = path.join(FRAMES_DIRECTORY, "audio.txt");
  await writeFile(
    audioListPath,
    `${metadata.songs.map((song) => concatLine(path.join(metadata.config.music.directory, song.fileName))).join("\n")}\n`
  );

  // 프레임은 concat demuxer 대신 `-loop 1 -t`로 넣습니다.
  // demuxer의 duration 지시자는 마지막 항목에서 무시돼 마지막 곡 화면이 일찍 끝납니다.
  const frameInputs = metadata.songs.flatMap((song, index) => [
    "-loop",
    "1",
    "-t",
    String(song.durationSeconds),
    "-i",
    framePaths[index] ?? ""
  ]);
  const concatFilter = `${metadata.songs.map((_song, index) => `[${index}:v]`).join("")}concat=n=${metadata.songs.length}:v=1:a=0[v]`;
  const audioInputIndex = metadata.songs.length;

  await runFfmpeg([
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
    "-c:v",
    "libx264",
    "-tune",
    "stillimage",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    // 오디오 길이와 정확히 맞춥니다.
    "-t",
    String(metadata.totalDurationSeconds),
    metadata.config.output.videoPath
  ], metadata.totalDurationSeconds);
};

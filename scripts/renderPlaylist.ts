import { mkdir, writeFile } from "node:fs/promises";
import { cpus } from "node:os";
import path from "node:path";
import type { WebpackConfiguration } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { playlistMetadataSchema } from "../src/types.js";
import { generateChapters } from "../src/utils/generateChapters.js";
import { withTimestamp } from "../src/utils/paths.js";
import { readJsonFile } from "../src/utils/readJsonFile.js";
import { parseRepeatCount, repeatPlaylist } from "../src/utils/repeatPlaylist.js";
import { bundleWithCache } from "./bundleCache.js";
import { reportProgress } from "./renderProgress.js";
import { renderWithStillFrames } from "./renderStillPipeline.js";
import { chooseVideoEncoder } from "./videoEncoder.js";

const COMPOSITION_ID = "PlaylistVideo";
const GENERATED_METADATA_PATH = "generated/playlist.json";

const withTypeScriptImportAliases = (configuration: WebpackConfiguration): WebpackConfiguration => ({
  ...configuration,
  resolve: {
    ...configuration.resolve,
    extensionAlias: {
      ...configuration.resolve?.extensionAlias,
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"]
    }
  }
});

export const renderPlaylist = async (): Promise<void> => {
  const rawMetadata = await readJsonFile(GENERATED_METADATA_PATH, playlistMetadataSchema);

  // 렌더할 때마다 새 파일로 남깁니다. 챕터도 같은 시각을 붙여 짝을 맞춥니다.
  const renderedAt = new Date();
  const repeatCount = parseRepeatCount(process.env["PLAYLIST_REPEAT"]);
  const suffix = repeatCount > 1 ? `-x${repeatCount}` : "";
  // 저장 폴더는 편집 화면에서 지정할 수 있습니다. 없으면 설정 파일의 경로를 씁니다.
  const outputDirectory = process.env["PLAYLIST_OUTPUT_DIR"]?.trim();
  const inDirectory = (filePath: string): string =>
    outputDirectory === undefined || outputDirectory.length === 0 ? filePath : path.join(outputDirectory, path.basename(filePath));
  const videoPath = withTimestamp(inDirectory(rawMetadata.config.output.videoPath), renderedAt, suffix);
  const chaptersPath = withTimestamp(inDirectory(rawMetadata.config.output.chaptersPath), renderedAt, suffix);

  const repeated = repeatPlaylist(rawMetadata, repeatCount);
  const metadata = { ...repeated, config: { ...repeated.config, output: { videoPath, chaptersPath } } };

  await mkdir(path.dirname(videoPath), { recursive: true });
  await writeFile(chaptersPath, generateChapters(metadata.songs));

  if (repeatCount > 1) {
    console.log(`Repeating the playlist ${repeatCount} times.`);
  }

  reportProgress(0.02, "준비 중");

  const serveUrl = await bundleWithCache({
    entryPoint: "src/index.ts",
    webpackOverride: withTypeScriptImportAliases
  });

  reportProgress(0.08, "준비 중");

  const composition = await selectComposition({
    serveUrl,
    id: COMPOSITION_ID,
    inputProps: metadata
  });

  // 배경이 정지 화면이면 곡 수만큼만 그리면 됩니다. 동영상 배경은 매 프레임이 달라 기존 경로를 씁니다.
  if (metadata.background.kind === "video") {
    const encoder = chooseVideoEncoder();
    await renderMedia({
      serveUrl,
      composition,
      codec: "h264",
      outputLocation: videoPath,
      inputProps: metadata,
      concurrency: Math.max(1, cpus().length - 3),
      x264Preset: "veryfast",
      jpegQuality: 80,
      crf: 23,
      hardwareAcceleration: encoder.remotionHardwareAcceleration,
      onProgress: ({ progress }) => reportProgress(0.1 + progress * 0.9, "영상 렌더링")
    });
  } else {
    await renderWithStillFrames({ serveUrl, composition, metadata });
  }

  reportProgress(1, "완료");
  console.log(`Rendered video: ${videoPath}`);
  console.log(`Chapters: ${chaptersPath}`);
  // dev API가 결과 경로를 읽어 편집 화면에 보여 줍니다.
  console.log(`RENDERED:${path.resolve(videoPath)}`);
};

await renderPlaylist();

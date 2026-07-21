import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { playlistConfig } from "../playlist.config.js";
import { editorExportSchema, playlistConfigSchema, playlistMetadataSchema } from "../src/types.js";
import type { EditorExport } from "../src/types.js";
import { applyEditorExport, orderAudioFiles } from "../src/utils/applyEditorExport.js";
import { readJsonFile } from "../src/utils/readJsonFile.js";
import { discoverAudioFiles } from "../src/utils/discoverAudioFiles.js";
import { discoverBackgroundFile } from "../src/utils/discoverBackgroundFile.js";
import { extractSongMetadata } from "../src/utils/extractSongMetadata.js";
import { generateChapters } from "../src/utils/generateChapters.js";
import { DurationProbeError } from "../src/utils/getAudioDuration.js";

const GENERATED_METADATA_PATH = "generated/playlist.json";

const EDITOR_EXPORT_PATH = "generated/editor.json";

/** 편집 화면에서 내보낸 파일이 있으면 읽습니다. 없으면 설정 파일만 씁니다. */
const readEditorExport = async (): Promise<EditorExport | null> => {
  if (!existsSync(EDITOR_EXPORT_PATH)) {
    return null;
  }
  return readJsonFile(EDITOR_EXPORT_PATH, editorExportSchema);
};

export const preparePlaylist = async (): Promise<void> => {
  const editorExport = await readEditorExport();
  const config = applyEditorExport(playlistConfigSchema.parse(playlistConfig), editorExport);
  const audioFiles = orderAudioFiles(await discoverAudioFiles(config.music.directory), editorExport);

  if (audioFiles.length === 0) {
    console.error(`No audio files were found in ${config.music.directory}.`);
    console.error("Add at least one supported audio file and run the command again.");
    process.exitCode = 1;
    return;
  }

  const songs = await extractSongMetadata({ audioFiles, config });
  const lastSong = songs.at(-1);

  if (lastSong === undefined) {
    console.error(`No audio files were found in ${config.music.directory}.`);
    console.error("Add at least one supported audio file and run the command again.");
    process.exitCode = 1;
    return;
  }

  const metadata = playlistMetadataSchema.parse({
    totalDurationSeconds: lastSong.endSeconds,
    songs,
    background: await discoverBackgroundFile(config.background.directory),
    config
  });

  await mkdir(path.dirname(GENERATED_METADATA_PATH), { recursive: true });
  await mkdir(path.dirname(config.output.chaptersPath), { recursive: true });
  await writeFile(GENERATED_METADATA_PATH, `${JSON.stringify(metadata, null, 2)}\n`);
  await writeFile(config.output.chaptersPath, generateChapters(metadata.songs));

  console.log(`Prepared ${metadata.songs.length} song(s).`);
  console.log(`Metadata: ${GENERATED_METADATA_PATH}`);
  console.log(`Chapters: ${config.output.chaptersPath}`);
};

const main = async (): Promise<void> => {
  try {
    await preparePlaylist();
  } catch (error) {
    if (error instanceof DurationProbeError) {
      console.error(error.message);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
};

await main();

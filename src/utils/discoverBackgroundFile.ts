import { readdir } from "node:fs/promises";
import path from "node:path";
import type { BackgroundFile } from "../types.js";
import { getMediaDuration } from "./getAudioDuration.js";
import { publicSrc } from "./paths.js";

const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".webm"]);
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const toBackgroundSrc = (directory: string, fileName: string): string => {
  const publicRelativePath = path.relative("public", path.join(directory, fileName));
  return publicSrc(publicRelativePath);
};

export const discoverBackgroundFile = async (directory: string): Promise<BackgroundFile> => {
  const entries = await readdir(directory, { withFileTypes: true }).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  });

  const fileNames = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right, "en"));

  const preferredVideo = fileNames.includes("background.mp4") ? "background.mp4" : undefined;
  const firstVideo = preferredVideo ?? fileNames.find((fileName) => VIDEO_EXTENSIONS.has(path.extname(fileName).toLowerCase()));

  if (firstVideo !== undefined) {
    return {
      kind: "video",
      fileName: firstVideo,
      src: toBackgroundSrc(directory, firstVideo),
      durationSeconds: await getMediaDuration(path.join(directory, firstVideo))
    };
  }

  const firstImage = fileNames.find((fileName) => IMAGE_EXTENSIONS.has(path.extname(fileName).toLowerCase()));
  if (firstImage !== undefined) {
    return {
      kind: "image",
      fileName: firstImage,
      src: toBackgroundSrc(directory, firstImage)
    };
  }

  return { kind: "solid" };
};

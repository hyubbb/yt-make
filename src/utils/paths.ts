import path from "node:path";

export const toPosixPath = (value: string): string => value.split(path.sep).join("/");

export const publicSrc = (publicRelativePath: string): string => toPosixPath(publicRelativePath);

const twoDigits = (value: number): string => value.toString().padStart(2, "0");

/** 로컬 시간 기준 `20260721-1405` 형태. 파일명에 쓰므로 구분자는 하이픈만 씁니다. */
export const formatTimestamp = (date: Date): string =>
  `${date.getFullYear()}${twoDigits(date.getMonth() + 1)}${twoDigits(date.getDate())}-${twoDigits(date.getHours())}${twoDigits(date.getMinutes())}`;

/** `output/playlist.mp4` → `output/playlist-20260721-1405.mp4` (suffix를 주면 `...-1405-x2.mp4`) */
export const withTimestamp = (filePath: string, date: Date, suffix = ""): string => {
  const extension = path.extname(filePath);
  const directory = path.dirname(filePath);
  const baseName = path.basename(filePath, extension);

  return path.join(directory, `${baseName}-${formatTimestamp(date)}${suffix}${extension}`);
};

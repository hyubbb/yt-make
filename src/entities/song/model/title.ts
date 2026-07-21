/** trackNumber는 1부터 시작합니다. showTrackNumber가 false면 제목만 반환합니다. */
export const formatTitleWithTrackNumber = (title: string, trackNumber: number, showTrackNumber: boolean): string =>
  showTrackNumber ? `${trackNumber}. ${title}` : title;

export const normalizeBrowserTitle = (fileName: string): string => {
  const withoutExtension = fileName.replace(/\.[^/.]+$/, "");
  const withoutTrack = withoutExtension.replace(/^\d+[\s._-]*/, "");
  const words = withoutTrack
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);

  if (words.length === 0) {
    return withoutExtension;
  }

  return words
    .map((word) => {
      const first = word.at(0);
      return first === undefined ? word : `${first.toUpperCase()}${word.slice(1).toLowerCase()}`;
    })
    .join(" ");
};

import path from "node:path";

export const normalizeTitle = (fileName: string): string => {
  const parsed = path.parse(fileName);
  const withoutTrackNumber = parsed.name.replace(/^\d+[\s._-]*/, "");
  const words = withoutTrackNumber
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);

  if (words.length === 0) {
    return parsed.name;
  }

  return words
    .map((word) => {
      const first = word.at(0);
      const rest = word.slice(1);
      return first === undefined ? word : `${first.toUpperCase()}${rest.toLowerCase()}`;
    })
    .join(" ");
};

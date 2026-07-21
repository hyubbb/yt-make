import { readFile } from "node:fs/promises";
import type { z } from "zod";

export const readJsonFile = async <Schema extends z.ZodType>(
  filePath: string,
  schema: Schema
): Promise<z.infer<Schema>> => {
  const raw = await readFile(filePath, "utf8");
  const parsed: unknown = JSON.parse(raw);
  return schema.parse(parsed);
};

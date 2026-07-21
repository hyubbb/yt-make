import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export class DurationProbeError extends Error {
  public constructor(public readonly filePath: string) {
    super(`Failed to read audio duration: ${filePath}`);
    this.name = "DurationProbeError";
  }
}

export const getMediaDuration = async (filePath: string): Promise<number> => {
  try {
    const result = await execFileAsync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath
    ]);
    const duration = Number.parseFloat(result.stdout.trim());

    if (!Number.isFinite(duration) || duration <= 0) {
      throw new DurationProbeError(filePath);
    }

    return duration;
  } catch (error) {
    if (error instanceof DurationProbeError) {
      throw error;
    }
    throw new DurationProbeError(filePath);
  }
};

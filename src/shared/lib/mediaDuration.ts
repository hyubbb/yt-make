export class BrowserMediaDurationError extends Error {
  public constructor(public readonly fileName: string) {
    super(`Failed to read media duration: ${fileName}`);
    this.name = "BrowserMediaDurationError";
  }
}

export const readAudioDuration = async (file: File): Promise<number> => {
  const objectUrl = URL.createObjectURL(file);

  try {
    return await new Promise<number>((resolve, reject) => {
      const audio = new Audio();
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          resolve(audio.duration);
          return;
        }
        reject(new BrowserMediaDurationError(file.name));
      };
      audio.onerror = () => reject(new BrowserMediaDurationError(file.name));
      audio.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

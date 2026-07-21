const AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".aac"] as const;
const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;
const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm"] as const;

const hasExtension = (file: File, extensions: readonly string[]): boolean => {
  const name = file.name.toLowerCase();
  return extensions.some((extension) => name.endsWith(extension));
};

export const isAudioFile = (file: File): boolean => hasExtension(file, AUDIO_EXTENSIONS);

export const isImageFile = (file: File): boolean => hasExtension(file, IMAGE_EXTENSIONS);

export const isVideoFile = (file: File): boolean => hasExtension(file, VIDEO_EXTENSIONS);

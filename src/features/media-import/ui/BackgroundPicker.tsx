import { ImagePlus } from "lucide-react";

type BackgroundPickerProps = {
  readonly onFileSelected: (file: File | null) => void;
};

export const BackgroundPicker = ({ onFileSelected }: BackgroundPickerProps) => (
  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[13px] font-[510] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)]">
    <ImagePlus size={16} strokeWidth={1.8} />
    배경 이미지/영상
    <input
      className="sr-only"
      type="file"
      accept=".mp4,.mov,.webm,.jpg,.jpeg,.png,.webp,video/*,image/*"
      onChange={(event) => {
        onFileSelected(event.currentTarget.files?.[0] ?? null);
      }}
    />
  </label>
);

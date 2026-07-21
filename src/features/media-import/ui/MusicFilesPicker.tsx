import { Music } from "lucide-react";

type MusicFilesPickerProps = {
  readonly onFilesSelected: (files: FileList | null) => void;
};

export const MusicFilesPicker = ({ onFilesSelected }: MusicFilesPickerProps) => (
  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[13px] font-[510] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)]">
    <Music size={16} strokeWidth={1.8} />
    음악 파일 선택
    <input
      className="sr-only"
      type="file"
      multiple
      accept=".mp3,.wav,.m4a,.aac,audio/*"
      onChange={(event) => {
        onFilesSelected(event.currentTarget.files);
        // 같은 파일을 다시 고를 수 있도록 비웁니다.
        event.currentTarget.value = "";
      }}
    />
  </label>
);

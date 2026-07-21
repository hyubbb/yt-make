import { ImagePlus } from "lucide-react";
import { Panel } from "../../../shared/ui/Panel.js";

type ThumbnailPickerPanelProps = {
  readonly selectedSongTitle: string | null;
  readonly onThumbnailSelected: (file: File | null) => void;
};

export const ThumbnailPickerPanel = ({ selectedSongTitle, onThumbnailSelected }: ThumbnailPickerPanelProps) => (
  <Panel title="썸네일" description="선택된 곡에만 적용되는 이미지입니다.">
    <label
      className={`flex items-center justify-center gap-2 rounded-md border border-[var(--border-default)] px-3 py-2 text-[13px] font-[510] transition ${
        selectedSongTitle === null
          ? "cursor-not-allowed bg-[rgba(255,255,255,0.015)] text-[var(--text-faint)]"
          : "cursor-pointer bg-[rgba(255,255,255,0.03)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
      }`}
    >
      <ImagePlus size={16} strokeWidth={1.8} />
      {selectedSongTitle === null ? "곡을 먼저 선택" : `${selectedSongTitle} 이미지 선택`}
      <input
        className="sr-only"
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/*"
        disabled={selectedSongTitle === null}
        onChange={(event) => onThumbnailSelected(event.currentTarget.files?.[0] ?? null)}
      />
    </label>
  </Panel>
);

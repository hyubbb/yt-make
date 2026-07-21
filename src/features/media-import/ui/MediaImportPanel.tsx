import { BackgroundPicker } from "./BackgroundPicker.js";
import { MusicFilesPicker } from "./MusicFilesPicker.js";
import { Panel } from "../../../shared/ui/Panel.js";

type MediaImportPanelProps = {
  readonly songCount: number;
  readonly totalDurationLabel: string;
  readonly uploadStatus: string | null;
  readonly onMusicFilesSelected: (files: FileList | null) => void;
  readonly onBackgroundSelected: (file: File | null) => void;
};

export const MediaImportPanel = ({ songCount, totalDurationLabel, uploadStatus, onMusicFilesSelected, onBackgroundSelected }: MediaImportPanelProps) => (
  <Panel title="미디어" description="음악 파일을 골라 목록에 더합니다. 여러 개를 한 번에 고를 수 있습니다.">
    <div className="grid gap-3">
      <MusicFilesPicker onFilesSelected={onMusicFilesSelected} />
      <BackgroundPicker onFileSelected={onBackgroundSelected} />
      <div className="grid grid-cols-2 gap-2 rounded-md border border-[var(--border-subtle)] bg-[rgba(255,255,255,0.02)] p-3 text-[12px]">
        <div>
          <div className="text-[var(--text-faint)]">곡 수</div>
          <div className="mt-1 font-[590] text-[var(--text-primary)]">{songCount}</div>
        </div>
        <div>
          <div className="text-[var(--text-faint)]">전체 길이</div>
          <div className="mt-1 font-[590] text-[var(--text-primary)]">{totalDurationLabel}</div>
        </div>
      </div>
      {uploadStatus === null ? null : <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">{uploadStatus}</p>}
    </div>
  </Panel>
);

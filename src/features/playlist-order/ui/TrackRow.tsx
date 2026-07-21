import { GripVertical, Image, MoveDown, MoveUp, X } from "lucide-react";
import type { SongAnalysis } from "../../../entities/song/model/songTypes.js";
import { formatDuration, formatSeconds } from "../../../shared/lib/time.js";

type TrackRowProps = {
  readonly song: SongAnalysis;
  readonly index: number;
  readonly isSelected: boolean;
  readonly thumbnailUrl: string | null;
  readonly canMoveUp: boolean;
  readonly canMoveDown: boolean;
  readonly onSelect: () => void;
  readonly onMoveUp: () => void;
  readonly onMoveDown: () => void;
  readonly onRemove: () => void;
  readonly onDragStart: () => void;
  readonly onDragEnter: () => void;
  readonly onDrop: () => void;
};

export const TrackRow = ({
  song,
  index,
  isSelected,
  thumbnailUrl,
  canMoveUp,
  canMoveDown,
  onSelect,
  onMoveUp,
  onMoveDown,
  onRemove,
  onDragStart,
  onDragEnter,
  onDrop
}: TrackRowProps) => (
  <div
    draggable
    onDragStart={onDragStart}
    onDragEnter={onDragEnter}
    onDragOver={(event) => event.preventDefault()}
    onDrop={onDrop}
    className={`grid cursor-pointer grid-cols-[auto_44px_minmax(0,1fr)_auto] items-center gap-3 rounded-md border px-3 py-2 transition ${
      isSelected
        ? "border-[rgba(113,112,255,0.65)] bg-[rgba(113,112,255,0.12)]"
        : "border-[var(--border-subtle)] bg-[rgba(255,255,255,0.02)] hover:bg-[rgba(255,255,255,0.045)]"
    }`}
  >
    <GripVertical size={16} className="text-[var(--text-faint)]" strokeWidth={1.8} />
    <div className="grid h-11 w-11 place-items-center overflow-hidden rounded border border-[var(--border-default)] bg-[var(--surface-elevated)]">
      {thumbnailUrl === null ? (
        <Image size={16} className="text-[var(--text-faint)]" strokeWidth={1.8} />
      ) : (
        <img src={thumbnailUrl} alt="" className="h-full w-full object-cover" />
      )}
    </div>
    {/* 곡 선택은 이 버튼이 담당합니다. 행 전체를 role="button"으로 두면 안쪽 버튼들의 이름까지 흡수합니다. */}
    <button type="button" onClick={onSelect} className="min-w-0 cursor-pointer text-left" aria-label={`${song.title} 선택`}>
      <div className="truncate text-[13px] font-[590] text-[var(--text-primary)]">
        {String(index + 1).padStart(2, "0")} {song.title}
      </div>
      <div className="mt-1 flex gap-2 font-mono text-[11px] text-[var(--text-muted)]">
        <span>{formatSeconds(song.startSeconds)}</span>
        <span>{formatDuration(song.durationSeconds)}</span>
      </div>
    </button>
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={!canMoveUp}
        onClick={(event) => {
          event.stopPropagation();
          onMoveUp();
        }}
        className="rounded border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] disabled:opacity-30"
        aria-label={`${song.title} 위로 이동`}
      >
        <MoveUp size={14} strokeWidth={1.8} />
      </button>
      <button
        type="button"
        disabled={!canMoveDown}
        onClick={(event) => {
          event.stopPropagation();
          onMoveDown();
        }}
        className="rounded border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] disabled:opacity-30"
        aria-label={`${song.title} 아래로 이동`}
      >
        <MoveDown size={14} strokeWidth={1.8} />
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onRemove();
        }}
        className="rounded border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] transition hover:bg-[rgba(239,68,68,0.16)] hover:text-[var(--error)]"
        aria-label={`${song.title} 목록에서 제거`}
      >
        <X size={14} strokeWidth={1.8} />
      </button>
    </div>
  </div>
);

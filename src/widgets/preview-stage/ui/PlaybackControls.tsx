import { Pause, Play } from "lucide-react";
import { formatDuration } from "../../../shared/lib/time.js";

type PlaybackControlsProps = {
  readonly isPlaying: boolean;
  readonly currentSeconds: number;
  readonly totalDurationSeconds: number;
  readonly songBoundaries: readonly number[];
  readonly disabled: boolean;
  readonly onTogglePlayback: () => void;
  readonly onSeek: (seconds: number) => void;
};

export const PlaybackControls = ({
  isPlaying,
  currentSeconds,
  totalDurationSeconds,
  songBoundaries,
  disabled,
  onTogglePlayback,
  onSeek
}: PlaybackControlsProps) => (
  <div className="grid gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={disabled}
        onClick={onTogglePlayback}
        className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border-default)] bg-[var(--accent)] text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--surface-hover)] disabled:text-[var(--text-faint)]"
        aria-label={isPlaying ? "일시정지" : "재생"}
      >
        {isPlaying ? <Pause size={18} fill="currentColor" strokeWidth={1.8} /> : <Play size={18} fill="currentColor" strokeWidth={1.8} />}
      </button>
      <div className="relative min-w-0 flex-1">
        <input
          type="range"
          min={0}
          max={Math.max(totalDurationSeconds, 0)}
          step={0.01}
          value={Math.min(currentSeconds, Math.max(totalDurationSeconds, 0))}
          disabled={disabled}
          onChange={(event) => onSeek(Number(event.currentTarget.value))}
          className="block w-full accent-[var(--accent)]"
          aria-label="재생 위치"
        />
        {/* 곡 사이 경계 눈금. 슬라이더 뒤에 깔리지 않도록 input 다음에 두고, 클릭은 통과시킵니다. */}
        {totalDurationSeconds > 0
          ? songBoundaries
              .filter((boundary) => boundary > 0 && boundary < totalDurationSeconds)
              .map((boundary) => (
                <span
                  key={boundary}
                  className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-black/55"
                  style={{ left: `${(boundary / totalDurationSeconds) * 100}%` }}
                />
              ))
          : null}
      </div>
      <div className="w-[96px] text-right font-mono text-[12px] text-[var(--text-secondary)]">
        {formatDuration(currentSeconds)} / {formatDuration(totalDurationSeconds)}
      </div>
    </div>
  </div>
);

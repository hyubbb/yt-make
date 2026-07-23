import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { OverlayDraft } from "../../../entities/overlay/model/overlayTypes.js";
import type { OverlayPatch } from "../../playlist-order/model/usePlaylistEditor.js";
import { Panel } from "../../../shared/ui/Panel.js";

type OverlaysPanelProps = {
  readonly overlays: readonly OverlayDraft[];
  readonly onAdd: () => void;
  readonly onChange: (overlayId: string, patch: OverlayPatch) => void;
  readonly onRemove: (overlayId: string) => void;
  readonly onMove: (fromIndex: number, toIndex: number) => void;
};

const iconButtonClass =
  "flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40";

const numberInputClass =
  "w-16 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-1 text-right text-[12px] text-[var(--text-primary)]";

/** 0~1 사이 실수 opacity를 0~100 슬라이더로 다룹니다. */
const percentFromOpacity = (opacity: number): number => Math.round(opacity * 100);
const opacityFromPercent = (percent: number): number => Math.min(1, Math.max(0, percent / 100));

export const OverlaysPanel = ({ overlays, onAdd, onChange, onRemove, onMove }: OverlaysPanelProps) => (
  <Panel title="오버레이" description="배경 위에 겹치는 색 레이어. 위에서 아래 순서로 쌓입니다.">
    <div className="grid gap-2">
      {overlays.length === 0 ? (
        <p className="rounded-md border border-dashed border-[var(--border-subtle)] px-3 py-4 text-center text-[12px] text-[var(--text-muted)]">
          오버레이가 없습니다. 아래 <span className="text-[var(--text-secondary)]">추가</span> 버튼을 누르세요.
        </p>
      ) : (
        overlays.map((overlay, index) => (
          <div
            key={overlay.id}
            className="grid gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.02)] px-3 py-2"
          >
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="색상"
                value={overlay.color}
                onChange={(event) => onChange(overlay.id, { color: event.currentTarget.value })}
                className="h-7 w-8 cursor-pointer rounded-md border border-[var(--border-default)] bg-transparent p-0"
              />
              <input
                type="text"
                value={overlay.color}
                onChange={(event) => onChange(overlay.id, { color: event.currentTarget.value })}
                spellCheck={false}
                aria-label="색상 코드"
                className="w-20 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-1 font-mono text-[12px] text-[var(--text-primary)]"
              />
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onMove(index, index - 1)}
                  disabled={index === 0}
                  aria-label="위로"
                  className={iconButtonClass}
                >
                  <ArrowUp size={14} strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  onClick={() => onMove(index, index + 1)}
                  disabled={index === overlays.length - 1}
                  aria-label="아래로"
                  className={iconButtonClass}
                >
                  <ArrowDown size={14} strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(overlay.id)}
                  aria-label="삭제"
                  className={iconButtonClass}
                >
                  <Trash2 size={14} strokeWidth={1.8} />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
              <span>투명도</span>
              <input
                type="range"
                min={0}
                max={100}
                value={percentFromOpacity(overlay.opacity)}
                onChange={(event) => onChange(overlay.id, { opacity: opacityFromPercent(Number(event.currentTarget.value)) })}
                aria-label="투명도"
                className="flex-1"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={percentFromOpacity(overlay.opacity)}
                onChange={(event) => onChange(overlay.id, { opacity: opacityFromPercent(Number(event.currentTarget.value)) })}
                aria-label="투명도 값"
                className={numberInputClass}
              />
              <span>%</span>
            </div>
          </div>
        ))
      )}
      <button
        type="button"
        onClick={onAdd}
        className="flex items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[13px] font-[510] transition hover:bg-[var(--surface-hover)]"
      >
        <Plus size={16} strokeWidth={1.8} />
        오버레이 추가
      </button>
    </div>
  </Panel>
);

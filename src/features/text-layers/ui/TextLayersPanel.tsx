import {
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  Crosshair,
  Eye,
  EyeOff,
  FolderOpen,
  Plus,
  Save,
  Trash2
} from "lucide-react";
import { useRef, useState } from "react";
import type { TextLayer, TextLayerPatch } from "../../../entities/subtitle/model/subtitleTypes.js";
import type { TextTemplate } from "../../../entities/subtitle/model/textTemplate.js";
import type { CenterAxis } from "../../../shared/lib/dragPosition.js";
import { AVAILABLE_FONTS } from "../../../shared/lib/fonts.js";
import { Field } from "../../../shared/ui/Field.js";
import { NumberControl } from "../../../shared/ui/NumberControl.js";
import { Panel } from "../../../shared/ui/Panel.js";

type TextLayersPanelProps = {
  readonly layers: readonly TextLayer[];
  readonly selectedLayerId: string;
  readonly onSelect: (layerId: string) => void;
  readonly onChange: (layerId: string, patch: TextLayerPatch) => void;
  readonly onAdd: () => void;
  readonly onRemove: (layerId: string) => void;
  readonly onCenter: (layerId: string, axis: CenterAxis) => void;
  readonly showTrackNumber: boolean;
  readonly onShowTrackNumberChange: (showTrackNumber: boolean) => void;
  readonly onSaveTemplate: () => TextTemplate;
  readonly onLoadTemplate: (file: File) => Promise<boolean>;
};

const downloadTemplate = (template: TextTemplate): void => {
  const blob = new Blob([`${JSON.stringify(template, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "text-template.json";
  anchor.click();
  URL.revokeObjectURL(url);
};

const positionInputClass =
  "rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-1.5 text-[12px] text-[var(--text-primary)]";

export const TextLayersPanel = ({
  layers,
  selectedLayerId,
  onSelect,
  onChange,
  onAdd,
  onRemove,
  onCenter,
  showTrackNumber,
  onShowTrackNumberChange,
  onSaveTemplate,
  onLoadTemplate
}: TextLayersPanelProps) => {
  const selected = layers.find((layer) => layer.id === selectedLayerId) ?? layers[0] ?? null;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [templateMessage, setTemplateMessage] = useState<string | null>(null);

  return (
    <Panel title="텍스트" description="프리뷰에서 텍스트를 끌어 옮기고, 선택한 텍스트의 스타일을 조정합니다.">
      <div className="grid gap-4">
        <div className="grid gap-1">
          {layers.map((layer) => (
            <div
              key={layer.id}
              className={`flex items-center gap-1 rounded-md border px-2 py-1.5 transition ${
                layer.id === selected?.id
                  ? "border-[var(--accent)] bg-[rgba(255,255,255,0.05)]"
                  : "border-transparent hover:bg-[var(--surface-hover)]"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(layer.id)}
                className="min-w-0 flex-1 truncate text-left text-[13px] text-[var(--text-primary)]"
              >
                <span className="text-[var(--text-muted)]">{layer.label}</span>
                <span className="ml-2 truncate">{layer.text}</span>
              </button>
              {!layer.editable ? null : (
                <>
                  <button
                    type="button"
                    onClick={() => onChange(layer.id, { enabled: !layer.enabled })}
                    className="rounded border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)]"
                    aria-label={layer.enabled ? `${layer.label} 끄기` : `${layer.label} 켜기`}
                  >
                    {layer.enabled ? <Eye size={14} strokeWidth={1.8} /> : <EyeOff size={14} strokeWidth={1.8} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(layer.id)}
                    className="rounded border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] transition hover:bg-[rgba(239,68,68,0.16)] hover:text-[var(--error)]"
                    aria-label={`${layer.label} 삭제`}
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="flex items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[13px] font-[510] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)]"
        >
          <Plus size={16} strokeWidth={1.8} />
          텍스트 추가
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              downloadTemplate(onSaveTemplate());
              setTemplateMessage("템플릿을 저장했습니다. 다음 실행부터 기본값으로 사용됩니다.");
            }}
            className="flex items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[12px] font-[510] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <Save size={14} strokeWidth={1.8} />
            템플릿 저장
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[12px] font-[510] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <FolderOpen size={14} strokeWidth={1.8} />
            템플릿 불러오기
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0] ?? null;
            event.currentTarget.value = "";
            if (file === null) {
              return;
            }
            void onLoadTemplate(file).then((loaded) => {
              setTemplateMessage(loaded ? "템플릿을 적용했습니다." : "템플릿 파일 형식이 올바르지 않습니다.");
            });
          }}
        />
        {templateMessage === null ? null : <p className="text-[12px] text-[var(--text-muted)]">{templateMessage}</p>}
        {selected === null ? null : (
          <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-4">
            {!selected.editable ? null : (
              <Field label="텍스트">
                <textarea
                  value={selected.text}
                  onChange={(event) => onChange(selected.id, { text: event.currentTarget.value })}
                  rows={2}
                  className="min-h-16 resize-y rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[13px] leading-relaxed text-[var(--text-primary)]"
                />
              </Field>
            )}
            {selected.editable ? null : (
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[12px] font-[510] text-[var(--text-secondary)]">
                <span>곡 번호 표시 (1. 2. …)</span>
                <input
                  type="checkbox"
                  checked={showTrackNumber}
                  onChange={(event) => onShowTrackNumberChange(event.currentTarget.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            )}
            {/* 버튼 묶음은 <label>(Field)로 감싸면 첫 버튼이 그룹 전체 텍스트를 이름으로 갖게 되므로 group으로 둡니다. */}
            <div role="group" aria-label="화면 가운데 맞춤" className="grid gap-2 text-[12px] font-[510] text-[var(--text-secondary)]">
              <span>화면 가운데 맞춤</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { axis: "horizontal", label: "가로", icon: <AlignHorizontalJustifyCenter size={14} strokeWidth={1.8} /> },
                    { axis: "vertical", label: "세로", icon: <AlignVerticalJustifyCenter size={14} strokeWidth={1.8} /> },
                    { axis: "both", label: "정가운데", icon: <Crosshair size={14} strokeWidth={1.8} /> }
                  ] as const
                ).map((option) => (
                  <button
                    key={option.axis}
                    type="button"
                    onClick={() => onCenter(selected.id, option.axis)}
                    className="flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-1.5 text-[12px] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)]"
                  >
                    {option.icon}
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div role="group" aria-label="위치" className="grid gap-2 text-[12px] font-[510] text-[var(--text-secondary)]">
              <span>위치 (X / Y)</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={selected.left}
                  min={0}
                  max={1920}
                  onChange={(event) => onChange(selected.id, { left: Number(event.currentTarget.value) })}
                  className={positionInputClass}
                  aria-label="왼쪽 위치"
                />
                <input
                  type="number"
                  value={selected.bottom}
                  min={0}
                  max={1080}
                  onChange={(event) => onChange(selected.id, { bottom: Number(event.currentTarget.value) })}
                  className={positionInputClass}
                  aria-label="아래 위치"
                />
              </div>
            </div>
            <NumberControl
              label="크기"
              value={selected.fontSize}
              min={12}
              max={160}
              onChange={(fontSize) => onChange(selected.id, { fontSize })}
            />
            <Field label="색상">
              <input
                type="color"
                value={selected.color}
                onChange={(event) => onChange(selected.id, { color: event.currentTarget.value })}
                className="h-9 w-full rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] p-1"
              />
            </Field>
            <Field label="정렬">
              <select
                value={selected.align}
                onChange={(event) => {
                  const nextAlign = event.currentTarget.value;
                  if (nextAlign === "left" || nextAlign === "center" || nextAlign === "right") {
                    onChange(selected.id, { align: nextAlign });
                  }
                }}
                className="rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-2 text-[13px] text-[var(--text-primary)]"
              >
                <option value="left">왼쪽</option>
                <option value="center">가운데</option>
                <option value="right">오른쪽</option>
              </select>
            </Field>
            <Field label="폰트">
              <select
                value={selected.fontFamily}
                onChange={(event) => onChange(selected.id, { fontFamily: event.currentTarget.value })}
                className="rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-2 text-[13px] text-[var(--text-primary)]"
                style={{ fontFamily: selected.fontFamily }}
              >
                {AVAILABLE_FONTS.map((font) => (
                  <option key={font.id} value={font.family} style={{ fontFamily: font.family }}>
                    {font.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
      </div>
    </Panel>
  );
};

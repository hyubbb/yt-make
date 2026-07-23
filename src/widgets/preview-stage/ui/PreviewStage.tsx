import type { OverlayDraft } from "../../../entities/overlay/model/overlayTypes.js";
import type { TextLayer } from "../../../entities/subtitle/model/subtitleTypes.js";
import type {
  DragPosition,
  LayerSize,
} from "../../../shared/lib/dragPosition.js";
import { formatDuration } from "../../../shared/lib/time.js";
import { PreviewMedia } from "./PreviewMedia.js";
import { PlaybackControls } from "./PlaybackControls.js";
import { TextLayerOverlay } from "./TextLayerOverlay.js";

type PreviewStageProps = {
  readonly activeSongTitle: string;
  readonly totalDurationSeconds: number;
  readonly songBoundaries: readonly number[];
  readonly backgroundPreview: {
    readonly url: string;
    readonly kind: "image" | "video";
  } | null;
  readonly thumbnailUrl: string | null;
  readonly overlays: readonly OverlayDraft[];
  readonly textLayers: readonly TextLayer[];
  readonly selectedLayerId: string;
  readonly isPlaying: boolean;
  readonly currentSeconds: number;
  readonly activeSongUrl: string | null;
  readonly onTogglePlayback: () => void;
  readonly onSeek: (seconds: number) => void;
  readonly onAudioElement: (audio: HTMLAudioElement | null) => void;
  readonly onSelectLayer: (layerId: string) => void;
  readonly onMoveLayer: (layerId: string, position: DragPosition) => void;
  readonly onMeasureLayer: (layerId: string, size: LayerSize) => void;
};

export const PreviewStage = ({
  activeSongTitle,
  totalDurationSeconds,
  songBoundaries,
  backgroundPreview,
  thumbnailUrl,
  overlays,
  textLayers,
  selectedLayerId,
  isPlaying,
  currentSeconds,
  activeSongUrl,
  onTogglePlayback,
  onSeek,
  onAudioElement,
  onSelectLayer,
  onMoveLayer,
  onMeasureLayer,
}: PreviewStageProps) => {
  const mediaSrc = thumbnailUrl ?? backgroundPreview?.url ?? null;
  const mediaKind =
    thumbnailUrl !== null ? "image" : (backgroundPreview?.kind ?? "solid");

  return (
    <section className="grid min-h-0 gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-[590] tracking-[-0.02em] text-[var(--text-primary)]">
            Playlist Video Editor
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            정렬, 썸네일, 자막 위치를 확인한 뒤 렌더링 설정으로 옮길 수
            있습니다.
          </p>
        </div>
        <div className="rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 font-mono text-[12px] text-[var(--text-secondary)]">
          {formatDuration(totalDurationSeconds)}
        </div>
      </div>
      {/* 텍스트 크기를 무대 폭 기준(cqw)으로 계산하려면 컨테이너로 선언해야 합니다. */}
      <div
        style={{ containerType: "inline-size" }}
        className="relative aspect-video overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)]"
      >
        <PreviewMedia src={mediaSrc} kind={mediaKind} />
        {overlays.map((overlay, index) => (
          <div
            key={`${index}-${overlay.color}`}
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: overlay.color, opacity: overlay.opacity }}
          />
        ))}
        {textLayers.map((layer) => (
          <TextLayerOverlay
            key={layer.id}
            layer={layer}
            text={layer.editable ? layer.text : activeSongTitle}
            isSelected={layer.id === selectedLayerId}
            onSelect={() => onSelectLayer(layer.id)}
            onMove={(position) => onMoveLayer(layer.id, position)}
            onMeasure={(size) => onMeasureLayer(layer.id, size)}
          />
        ))}
        {activeSongUrl === null ? null : (
          <audio ref={onAudioElement} src={activeSongUrl} preload="metadata" />
        )}
      </div>
      <PlaybackControls
        isPlaying={isPlaying}
        currentSeconds={currentSeconds}
        totalDurationSeconds={totalDurationSeconds}
        songBoundaries={songBoundaries}
        disabled={activeSongUrl === null}
        onTogglePlayback={onTogglePlayback}
        onSeek={onSeek}
      />
    </section>
  );
};

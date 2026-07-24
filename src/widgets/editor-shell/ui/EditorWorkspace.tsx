import { Download, Image as ImageIcon, Layers, PanelLeftClose, PanelLeftOpen, Type } from "lucide-react";
import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import { formatTitleWithTrackNumber } from "../../../entities/song/model/title.js";
import { MediaImportPanel } from "../../../features/media-import/ui/MediaImportPanel.js";
import { usePlaylistPlayer } from "../../../features/playlist-player/model/usePlaylistPlayer.js";
import { usePlaylistAnalysis } from "../../../features/playlist-order/model/usePlaylistAnalysis.js";
import { usePlaylistEditor } from "../../../features/playlist-order/model/usePlaylistEditor.js";
import { TrackList } from "../../../features/playlist-order/ui/TrackList.js";
import { OverlaysPanel } from "../../../features/overlays/ui/OverlaysPanel.js";
import { TextLayersPanel } from "../../../features/text-layers/ui/TextLayersPanel.js";
import { ThumbnailPickerPanel } from "../../../features/thumbnail-picker/ui/ThumbnailPickerPanel.js";
import { formatDuration } from "../../../shared/lib/time.js";
import { PreviewStage } from "../../preview-stage/ui/PreviewStage.js";
import { ExportPanel } from "./ExportPanel.js";
import { InspectorTabs } from "./InspectorTabs.js";
import type { InspectorTab } from "./InspectorTabs.js";

const SIDEBAR_STORAGE_KEY = "yt-make.sidebar-collapsed";
const INSPECTOR_TAB_STORAGE_KEY = "yt-make.inspector-tab";

const readSidebarCollapsed = (): boolean =>
  globalThis.localStorage?.getItem(SIDEBAR_STORAGE_KEY) === "true";

const toggleButtonClass =
  "flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)]";

export const EditorWorkspace = () => {
  const editor = usePlaylistEditor();
  const playlist = usePlaylistAnalysis(editor.songs);
  const player = usePlaylistPlayer(playlist, editor.songs);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readSidebarCollapsed);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      globalThis.localStorage?.setItem(SIDEBAR_STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const activeSong =
    playlist.songs.find((song) => song.id === player.activeSongId) ??
    playlist.songs.find((song) => song.id === editor.selectedSongId) ??
    playlist.songs[0] ??
    null;
  const activeThumbnailUrl = activeSong === null ? null : editor.songThumbnailUrls[activeSong.id] ?? null;
  const activeSongTitle =
    activeSong === null
      ? ""
      : formatTitleWithTrackNumber(
          activeSong.title,
          playlist.songs.findIndex((song) => song.id === activeSong.id) + 1,
          editor.showTrackNumber
        );

  const tabs: readonly InspectorTab[] = [
    {
      key: "text",
      label: "텍스트",
      icon: <Type size={14} strokeWidth={1.8} />,
      content: (
        <TextLayersPanel
          layers={editor.textLayers}
          selectedLayerId={editor.selectedLayerId}
          onSelect={editor.selectLayer}
          onChange={editor.updateTextLayer}
          onAdd={editor.addTextLayer}
          onRemove={editor.removeTextLayer}
          onCenter={editor.centerTextLayer}
          showTrackNumber={editor.showTrackNumber}
          onShowTrackNumberChange={editor.setShowTrackNumber}
          onSaveTemplate={editor.saveTemplate}
          onLoadTemplate={editor.loadTemplate}
        />
      )
    },
    {
      key: "overlay",
      label: "오버레이",
      icon: <Layers size={14} strokeWidth={1.8} />,
      content: (
        <OverlaysPanel
          overlays={editor.overlays}
          onAdd={editor.addOverlay}
          onChange={editor.updateOverlay}
          onRemove={editor.removeOverlay}
          onMove={editor.moveOverlay}
        />
      )
    },
    {
      key: "thumbnail",
      label: "썸네일",
      icon: <ImageIcon size={14} strokeWidth={1.8} />,
      content: (
        <ThumbnailPickerPanel
          selectedSongTitle={activeSong?.title ?? null}
          onThumbnailSelected={(file) => {
            if (activeSong !== null) {
              editor.setSongThumbnail(activeSong.id, file);
            }
          }}
        />
      )
    },
    {
      key: "export",
      label: "내보내기",
      icon: <Download size={14} strokeWidth={1.8} />,
      content: (
        <ExportPanel
          playlist={playlist}
          subtitleStyle={editor.subtitleStyle}
          customSubtitles={editor.customSubtitles}
          overlays={editor.overlays}
        />
      )
    }
  ];

  return (
    <div
      className="workspace-grid"
      style={{ "--sidebar-w": sidebarCollapsed ? "40px" : "320px" } as CSSProperties}
    >
      {sidebarCollapsed ? (
        <aside className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="곡 목록 펴기"
            title="곡 목록 펴기"
            className={toggleButtonClass}
          >
            <PanelLeftOpen size={16} strokeWidth={1.8} />
          </button>
          {playlist.songs.length > 0 ? (
            <span
              aria-label={`곡 ${playlist.songs.length}개`}
              title={`곡 ${playlist.songs.length}개`}
              className="rounded-full border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-1.5 py-0.5 text-[10px] font-[510] text-[var(--text-secondary)]"
            >
              {playlist.songs.length}
            </span>
          ) : null}
        </aside>
      ) : (
        <aside className="grid min-h-0 content-start gap-3 overflow-auto">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-[510] text-[var(--text-muted)]">플레이리스트</span>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="곡 목록 접기"
              title="곡 목록 접기"
              className={toggleButtonClass}
            >
              <PanelLeftClose size={16} strokeWidth={1.8} />
            </button>
          </div>
          <MediaImportPanel
            songCount={playlist.songs.length}
            totalDurationLabel={formatDuration(playlist.totalDurationSeconds)}
            uploadStatus={
              playlist.failedFileNames.length === 0
                ? editor.uploadStatus
                : `길이를 읽지 못해 제외한 파일: ${playlist.failedFileNames.join(", ")}`
            }
            onMusicFilesSelected={editor.addSongs}
            onBackgroundSelected={editor.setBackgroundFile}
          />
          <TrackList
            songs={playlist.songs}
            selectedSongId={editor.selectedSongId}
            thumbnailUrls={editor.songThumbnailUrls}
            onSelectSong={(songId) => {
              editor.selectSong(songId);
              const song = playlist.songs.find((candidate) => candidate.id === songId);
              if (song !== undefined) {
                player.playSong(song.startSeconds);
              }
            }}
            onMoveSong={editor.moveSong}
            onRemoveSong={editor.removeSong}
          />
        </aside>
      )}
      <main className="grid min-w-0 min-h-0 content-start gap-4">
        <PreviewStage
          activeSongTitle={activeSongTitle}
          totalDurationSeconds={playlist.totalDurationSeconds}
          songBoundaries={playlist.songs.map((song) => song.endSeconds)}
          backgroundPreview={editor.backgroundPreview}
          thumbnailUrl={activeThumbnailUrl}
          overlays={editor.overlays}
          textLayers={editor.textLayers}
          selectedLayerId={editor.selectedLayerId}
          isPlaying={player.isPlaying}
          currentSeconds={player.currentSeconds}
          activeSongUrl={player.activeSongUrl}
          onTogglePlayback={player.togglePlayback}
          onSeek={player.seek}
          onAudioElement={player.syncAudioElement}
          onSelectLayer={editor.selectLayer}
          onMoveLayer={editor.updateTextLayer}
          onMeasureLayer={editor.measureTextLayer}
        />
        <InspectorTabs tabs={tabs} storageKey={INSPECTOR_TAB_STORAGE_KEY} />
      </main>
    </div>
  );
};

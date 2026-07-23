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

export const EditorWorkspace = () => {
  const editor = usePlaylistEditor();
  const playlist = usePlaylistAnalysis(editor.songs);
  const player = usePlaylistPlayer(playlist, editor.songs);
  const activeSong = playlist.songs.find((song) => song.id === player.activeSongId) ?? playlist.songs.find((song) => song.id === editor.selectedSongId) ?? playlist.songs[0] ?? null;
  const activeThumbnailUrl = activeSong === null ? null : editor.songThumbnailUrls[activeSong.id] ?? null;
  const activeSongTitle =
    activeSong === null
      ? ""
      : formatTitleWithTrackNumber(
          activeSong.title,
          playlist.songs.findIndex((song) => song.id === activeSong.id) + 1,
          editor.showTrackNumber
        );

  return (
    <div className="grid min-h-0 gap-4 lg:grid-cols-[320px_minmax(0,1fr)_320px]">
      <aside className="grid min-h-0 content-start gap-4 overflow-auto">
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
      <main className="min-w-0 overflow-auto">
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
      </main>
      <aside className="grid min-h-0 content-start gap-4 overflow-auto">
        <ThumbnailPickerPanel
          selectedSongTitle={activeSong?.title ?? null}
          onThumbnailSelected={(file) => {
            if (activeSong !== null) {
              editor.setSongThumbnail(activeSong.id, file);
            }
          }}
        />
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
        <OverlaysPanel
          overlays={editor.overlays}
          onAdd={editor.addOverlay}
          onChange={editor.updateOverlay}
          onRemove={editor.removeOverlay}
          onMove={editor.moveOverlay}
        />
        <ExportPanel
          playlist={playlist}
          subtitleStyle={editor.subtitleStyle}
          customSubtitles={editor.customSubtitles}
          overlays={editor.overlays}
        />
      </aside>
    </div>
  );
};

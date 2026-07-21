import { useState } from "react";
import type { SongAnalysis } from "../../../entities/song/model/songTypes.js";
import { Panel } from "../../../shared/ui/Panel.js";
import { TrackRow } from "./TrackRow.js";

type TrackListProps = {
  readonly songs: readonly SongAnalysis[];
  readonly selectedSongId: string | null;
  readonly thumbnailUrls: Readonly<Record<string, string>>;
  readonly onSelectSong: (songId: string) => void;
  readonly onMoveSong: (fromIndex: number, toIndex: number) => void;
  readonly onRemoveSong: (songId: string) => void;
};

export const TrackList = ({ songs, selectedSongId, thumbnailUrls, onSelectSong, onMoveSong, onRemoveSong }: TrackListProps) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);

  return (
    <Panel title="플레이리스트" description="드래그 앤 드롭 또는 화살표 버튼으로 순서를 바꿉니다.">
      {songs.length === 0 ? (
        <div className="rounded-md border border-dashed border-[var(--border-default)] p-5 text-center text-[13px] text-[var(--text-muted)]">
          음악 파일을 선택하면 곡 목록이 표시됩니다.
        </div>
      ) : (
        <div className="grid gap-2">
          {songs.map((song, index) => (
            <TrackRow
              key={song.id}
              song={song}
              index={index}
              isSelected={song.id === selectedSongId || index === targetIndex}
              thumbnailUrl={thumbnailUrls[song.id] ?? null}
              canMoveUp={index > 0}
              canMoveDown={index < songs.length - 1}
              onSelect={() => onSelectSong(song.id)}
              onMoveUp={() => onMoveSong(index, index - 1)}
              onMoveDown={() => onMoveSong(index, index + 1)}
              onRemove={() => onRemoveSong(song.id)}
              onDragStart={() => setDraggedIndex(index)}
              onDragEnter={() => setTargetIndex(index)}
              onDrop={() => {
                if (draggedIndex !== null) {
                  onMoveSong(draggedIndex, index);
                }
                setDraggedIndex(null);
                setTargetIndex(null);
              }}
            />
          ))}
        </div>
      )}
    </Panel>
  );
};

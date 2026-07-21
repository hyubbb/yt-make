import { useSuspenseQuery } from "@tanstack/react-query";
import { analyzePlaylist } from "../../../entities/playlist/model/analyzePlaylist.js";
import type { PlaylistAnalysis } from "../../../entities/playlist/model/playlistTypes.js";
import type { SongDraft } from "../../../entities/song/model/songTypes.js";

const songSignature = (song: SongDraft): string => `${song.id}:${song.file.name}:${song.file.size}:${song.file.lastModified}`;

export const usePlaylistAnalysis = (songs: readonly SongDraft[]): PlaylistAnalysis =>
  useSuspenseQuery({
    queryKey: ["playlist-analysis", songs.map(songSignature)],
    queryFn: () => analyzePlaylist(songs)
  }).data;

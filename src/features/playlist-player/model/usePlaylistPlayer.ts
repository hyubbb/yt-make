import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PlaylistAnalysis } from "../../../entities/playlist/model/playlistTypes.js";
import type { SongDraft } from "../../../entities/song/model/songTypes.js";

type SongUrlMap = Readonly<Record<string, string>>;

type UsePlaylistPlayerResult = {
  readonly currentSeconds: number;
  readonly isPlaying: boolean;
  readonly activeSongId: string | null;
  readonly activeSongUrl: string | null;
  readonly play: () => void;
  readonly pause: () => void;
  readonly togglePlayback: () => void;
  readonly seek: (seconds: number) => void;
  readonly syncAudioElement: (audio: HTMLAudioElement | null) => void;
};

const clampSeconds = (seconds: number, totalDurationSeconds: number): number => Math.min(Math.max(seconds, 0), Math.max(totalDurationSeconds, 0));

export const usePlaylistPlayer = (playlist: PlaylistAnalysis, songDrafts: readonly SongDraft[]): UsePlaylistPlayerResult => {
  const [currentSeconds, setCurrentSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const songUrls = useMemo<SongUrlMap>(() => {
    const entries = songDrafts.map((song) => [song.id, URL.createObjectURL(song.file)] as const);
    return Object.fromEntries(entries);
  }, [songDrafts]);

  useEffect(
    () => () => {
      Object.values(songUrls).forEach(URL.revokeObjectURL);
    },
    [songUrls]
  );

  const activeSong = playlist.songs.find((song) => currentSeconds >= song.startSeconds && currentSeconds < song.endSeconds) ?? playlist.songs[0] ?? null;
  const activeSongUrl = activeSong === null ? null : songUrls[activeSong.id] ?? null;

  useEffect(() => {
    setCurrentSeconds((current) => clampSeconds(current, playlist.totalDurationSeconds));
    if (playlist.songs.length === 0) {
      setIsPlaying(false);
    }
  }, [playlist.songs.length, playlist.totalDurationSeconds]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null || activeSong === null) {
      return;
    }

    const syncLocalTime = () => {
      const songLocalSeconds = Math.max(0, currentSeconds - activeSong.startSeconds);
      if (Math.abs(audio.currentTime - songLocalSeconds) > 0.05) {
        audio.currentTime = songLocalSeconds;
      }
    };

    syncLocalTime();
    audio.addEventListener("loadedmetadata", syncLocalTime);

    return () => {
      audio.removeEventListener("loadedmetadata", syncLocalTime);
    };
  }, [activeSong, activeSongUrl, currentSeconds]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null || activeSong === null) {
      return;
    }

    const songLocalSeconds = Math.max(0, currentSeconds - activeSong.startSeconds);
    if (Math.abs(audio.currentTime - songLocalSeconds) > 0.05) {
      audio.currentTime = songLocalSeconds;
    }
  }, [activeSong, currentSeconds]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null) {
      return;
    }

    if (isPlaying) {
      void audio.play();
      return;
    }

    audio.pause();
  }, [activeSongUrl, isPlaying]);

  const seek = useCallback(
    (seconds: number) => {
      setCurrentSeconds(clampSeconds(seconds, playlist.totalDurationSeconds));
    },
    [playlist.totalDurationSeconds]
  );

  const play = useCallback(() => {
    if (playlist.songs.length > 0) {
      setIsPlaying(true);
    }
  }, [playlist.songs.length]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const togglePlayback = useCallback(() => {
    setIsPlaying((current) => (playlist.songs.length > 0 ? !current : false));
  }, [playlist.songs.length]);

  const syncAudioElement = useCallback((audio: HTMLAudioElement | null) => {
    audioRef.current = audio;
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null || activeSong === null) {
      return;
    }

    const handleTimeUpdate = () => {
      const nextSeconds = clampSeconds(activeSong.startSeconds + audio.currentTime, playlist.totalDurationSeconds);
      setCurrentSeconds(nextSeconds);
    };

    const handleEnded = () => {
      const nextSeconds = activeSong.endSeconds;
      const isLastSong = nextSeconds >= playlist.totalDurationSeconds - 0.05;
      setCurrentSeconds(clampSeconds(nextSeconds, playlist.totalDurationSeconds));
      setIsPlaying(!isLastSong);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [activeSong, playlist.totalDurationSeconds]);

  return {
    currentSeconds,
    isPlaying,
    activeSongId: activeSong?.id ?? null,
    activeSongUrl,
    play,
    pause,
    togglePlayback,
    seek,
    syncAudioElement
  };
};

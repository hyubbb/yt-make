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
  readonly playSong: (startSeconds: number) => void;
  readonly pause: () => void;
  readonly togglePlayback: () => void;
  readonly seek: (seconds: number) => void;
  readonly syncAudioElement: (audio: HTMLAudioElement | null) => void;
};

const clampSeconds = (seconds: number, totalDurationSeconds: number): number => Math.min(Math.max(seconds, 0), Math.max(totalDurationSeconds, 0));

/**
 * 곡들을 하나의 타임라인으로 재생합니다. `<audio>`는 하나이고 현재 곡에 맞춰 src만 바뀝니다.
 *
 * 핵심: **어느 곡을 재생 중인지는 activeSongId(명시 상태)가 정합니다.**
 * 예전에는 activeSong을 currentSeconds에서 파생하고, currentSeconds를 timeupdate에서 역산했습니다.
 * 그래서 곡 전환 순간 src가 바뀌며 audio.currentTime이 0으로 리셋되면, 그때 튄 timeupdate가
 * currentSeconds를 0으로 만들어 activeSong이 첫 곡으로 되돌아가는 무한 왕복이 있었습니다.
 * 이제 곡 전환은 ended/seek/playSong에서만 일어나고, timeupdate는 곡 안의 위치만 갱신합니다.
 */
export const usePlaylistPlayer = (playlist: PlaylistAnalysis, songDrafts: readonly SongDraft[]): UsePlaylistPlayerResult => {
  const [activeSongId, setActiveSongId] = useState<string | null>(null);
  const [songLocalSeconds, setSongLocalSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // 곡을 전환할 때 새 src가 로드된 뒤 맞출 목표 위치. timeupdate 피드백과 섞이지 않게 ref로 둡니다.
  const pendingLocalRef = useRef(0);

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

  const songs = playlist.songs;
  const activeIndex = songs.findIndex((song) => song.id === activeSongId);
  const activeSong = activeIndex >= 0 ? songs[activeIndex] ?? null : songs[0] ?? null;
  const activeSongUrl = activeSong === null ? null : songUrls[activeSong.id] ?? null;
  const currentSeconds = activeSong === null ? 0 : activeSong.startSeconds + songLocalSeconds;

  // 곡 목록이 바뀌면 활성 곡을 유효하게 유지합니다.
  useEffect(() => {
    if (songs.length === 0) {
      setActiveSongId(null);
      setSongLocalSeconds(0);
      setIsPlaying(false);
      return;
    }
    if (!songs.some((song) => song.id === activeSongId)) {
      pendingLocalRef.current = 0;
      setActiveSongId(songs[0]?.id ?? null);
      setSongLocalSeconds(0);
    }
  }, [songs, activeSongId]);

  // 곡(src)이 바뀌면 새 오디오가 로드된 뒤 목표 위치로 맞춥니다. songLocalSeconds에는 반응하지 않아 재생 중 피드백이 없습니다.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null) {
      return;
    }

    const applyPosition = () => {
      if (Math.abs(audio.currentTime - pendingLocalRef.current) > 0.05) {
        audio.currentTime = pendingLocalRef.current;
      }
    };

    applyPosition();
    audio.addEventListener("loadedmetadata", applyPosition);
    return () => {
      audio.removeEventListener("loadedmetadata", applyPosition);
    };
  }, [activeSongUrl]);

  // 재생/일시정지. 곡이 바뀌어도 재생 중이면 이어서 재생합니다.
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

  // 곡 안의 진행 위치와 곡 끝 처리. activeSongId는 여기서 바꾸지 않습니다(왕복 방지).
  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null || activeSong === null) {
      return;
    }

    const handleTimeUpdate = () => {
      setSongLocalSeconds(audio.currentTime);
    };

    const handleEnded = () => {
      const nextSong = songs[activeIndex + 1];
      if (nextSong === undefined) {
        setSongLocalSeconds(activeSong.durationSeconds);
        setIsPlaying(false);
        return;
      }
      pendingLocalRef.current = 0;
      setSongLocalSeconds(0);
      setActiveSongId(nextSong.id);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [activeSong, activeIndex, songs]);

  // 전역 시각을 담고 있는 곡으로 이동합니다. 같은 곡이면 오디오 위치만 바로 옮깁니다.
  const moveTo = useCallback(
    (globalSeconds: number, forcePlay: boolean) => {
      if (songs.length === 0) {
        return;
      }
      const clamped = clampSeconds(globalSeconds, playlist.totalDurationSeconds);
      const target = songs.find((song) => clamped >= song.startSeconds && clamped < song.endSeconds) ?? songs[songs.length - 1];
      if (target === undefined) {
        return;
      }

      const local = Math.max(0, clamped - target.startSeconds);
      pendingLocalRef.current = local;
      setSongLocalSeconds(local);
      setActiveSongId(target.id);

      const audio = audioRef.current;
      if (audio !== null && target.id === activeSong?.id) {
        audio.currentTime = local;
      }
      if (forcePlay) {
        setIsPlaying(true);
      }
    },
    [songs, playlist.totalDurationSeconds, activeSong?.id]
  );

  const seek = useCallback((seconds: number) => moveTo(seconds, false), [moveTo]);

  const playSong = useCallback((startSeconds: number) => moveTo(startSeconds, true), [moveTo]);

  const play = useCallback(() => {
    if (songs.length > 0) {
      setIsPlaying(true);
    }
  }, [songs.length]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const togglePlayback = useCallback(() => {
    setIsPlaying((current) => (songs.length > 0 ? !current : false));
  }, [songs.length]);

  const syncAudioElement = useCallback((audio: HTMLAudioElement | null) => {
    audioRef.current = audio;
  }, []);

  return {
    currentSeconds,
    isPlaying,
    activeSongId: activeSong?.id ?? null,
    activeSongUrl,
    play,
    playSong,
    pause,
    togglePlayback,
    seek,
    syncAudioElement
  };
};

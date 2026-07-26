import { startTransition, useCallback, useMemo, useRef, useState } from "react";
import type { SubtitleStyle, SongDraft } from "../../../entities/song/model/songTypes.js";
import type { OverlayDraft } from "../../../entities/overlay/model/overlayTypes.js";
import { createOverlayDraft, DEFAULT_OVERLAY_DRAFT } from "../../../entities/overlay/model/overlayTypes.js";
import { TITLE_LAYER_ID } from "../../../entities/subtitle/model/subtitleTypes.js";
import type { CustomSubtitle, TextLayer, TextLayerPatch } from "../../../entities/subtitle/model/subtitleTypes.js";
import { parseTextTemplate, readStoredTemplate, storeTemplate } from "../../../entities/subtitle/model/textTemplate.js";
import type { TextTemplate } from "../../../entities/subtitle/model/textTemplate.js";
import { centeredPosition } from "../../../shared/lib/dragPosition.js";
import type { CenterAxis, LayerSize } from "../../../shared/lib/dragPosition.js";
import { canUploadMedia, uploadMedia } from "../../media-import/api/uploadMedia.js";
import type { UploadTarget } from "../../media-import/api/uploadMedia.js";
import { isAudioFile, isImageFile, isVideoFile } from "../../../shared/lib/fileGuards.js";
import { DEFAULT_FONT_FAMILY } from "../../../shared/lib/fonts.js";
import { reorder } from "../../../shared/lib/reorder.js";

type ObjectUrlMap = Readonly<Record<string, string>>;
type BackgroundPreview = {
  readonly url: string;
  readonly kind: "image" | "video";
};

export type OverlayPatch = Partial<Pick<OverlayDraft, "color" | "opacity">>;

type UsePlaylistEditorResult = {
  readonly songs: readonly SongDraft[];
  readonly selectedSongId: string | null;
  readonly backgroundPreview: BackgroundPreview | null;
  readonly songThumbnailUrls: ObjectUrlMap;
  readonly uploadStatus: string | null;
  readonly subtitleStyle: SubtitleStyle;
  readonly customSubtitles: readonly CustomSubtitle[];
  readonly overlays: readonly OverlayDraft[];
  readonly addSongs: (files: FileList | null) => void;
  readonly setBackgroundFile: (file: File | null) => void;
  readonly setSongThumbnail: (songId: string, file: File | null) => void;
  readonly selectSong: (songId: string) => void;
  readonly moveSong: (fromIndex: number, toIndex: number) => void;
  readonly removeSong: (songId: string) => void;
  readonly textLayers: readonly TextLayer[];
  readonly selectedLayerId: string;
  readonly selectLayer: (layerId: string) => void;
  readonly updateTextLayer: (layerId: string, patch: TextLayerPatch) => void;
  readonly addTextLayer: () => void;
  readonly removeTextLayer: (layerId: string) => void;
  readonly showTrackNumber: boolean;
  readonly setShowTrackNumber: (showTrackNumber: boolean) => void;
  readonly measureTextLayer: (layerId: string, size: LayerSize) => void;
  readonly centerTextLayer: (layerId: string, axis: CenterAxis) => void;
  readonly addOverlay: () => void;
  readonly updateOverlay: (overlayId: string, patch: OverlayPatch) => void;
  readonly removeOverlay: (overlayId: string) => void;
  readonly moveOverlay: (fromIndex: number, toIndex: number) => void;
  readonly saveTemplate: () => TextTemplate;
  readonly loadTemplate: (file: File) => Promise<boolean>;
};

const initialSubtitleStyle: SubtitleStyle = {
  left: 960,
  bottom: 96,
  titleFontSize: 52,
  artistFontSize: 26,
  color: "#FFFFFF",
  align: "center",
  showTrackNumber: false,
  fontFamily: DEFAULT_FONT_FAMILY,
  enabled: true
};

const fileKey = (file: File): string => `${file.name}-${file.size}-${file.lastModified}`;

const fileId = (file: File, index: number): string => `${fileKey(file)}-${index}`;

const subtitleId = (): string => `subtitle-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const createSubtitle = (): CustomSubtitle => ({
  id: subtitleId(),
  text: "새 텍스트",
  enabled: true,
  left: 960,
  bottom: 180,
  fontSize: 30,
  color: "#FFFFFF",
  align: "center",
  fontFamily: DEFAULT_FONT_FAMILY
});

const revokeObjectUrl = (url: string | null): void => {
  if (url !== null) {
    URL.revokeObjectURL(url);
  }
};

export const usePlaylistEditor = (): UsePlaylistEditorResult => {
  const [songs, setSongs] = useState<readonly SongDraft[]>([]);
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [backgroundPreview, setBackgroundPreview] = useState<BackgroundPreview | null>(null);
  const [songThumbnailUrls, setSongThumbnailUrls] = useState<ObjectUrlMap>({});
  // ponytail: 저장된 템플릿을 기본값으로 사용합니다. 없으면 내장 기본값.
  const storedTemplate = useMemo(readStoredTemplate, []);
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>(storedTemplate?.subtitleStyle ?? initialSubtitleStyle);
  const [customSubtitles, setCustomSubtitles] = useState<readonly CustomSubtitle[]>(storedTemplate?.customSubtitles ?? []);
  const [overlays, setOverlays] = useState<readonly OverlayDraft[]>(
    storedTemplate?.overlays ?? [createOverlayDraft(DEFAULT_OVERLAY_DRAFT)]
  );
  const [selectedLayerId, setSelectedLayerId] = useState<string>(TITLE_LAYER_ID);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const selectLayer = useCallback((layerId: string) => {
    setSelectedLayerId(layerId);
  }, []);

  // 렌더러가 같은 파일을 찾을 수 있도록 dev 서버에 올립니다. 실패해도 편집은 계속할 수 있습니다.
  const uploadAll = useCallback(async (target: UploadTarget, files: readonly File[]): Promise<void> => {
    if (!canUploadMedia() || files.length === 0) {
      return;
    }

    setUploadStatus(`${files.length}개 파일을 준비하는 중입니다.`);
    try {
      for (const file of files) {
        await uploadMedia(target, file);
      }
      setUploadStatus(`${files.length}개 파일을 렌더링에 사용할 수 있습니다.`);
    } catch (error) {
      setUploadStatus(`파일 준비 실패: ${error instanceof Error ? error.message : "알 수 없는 오류"}`);
    }
  }, []);

  /** 고른 파일을 목록 뒤에 더합니다. 이미 있는 파일은 건너뜁니다. */
  const addSongs = useCallback(
    (files: FileList | null) => {
      const existingKeys = new Set(songs.map((song) => fileKey(song.file)));
      const additions = Array.from(files ?? [])
        .filter(isAudioFile)
        .filter((file) => !existingKeys.has(fileKey(file)))
        .sort((left, right) => left.name.localeCompare(right.name, "en"))
        .map((file, index) => ({ id: fileId(file, songs.length + index), file }));

      if (additions.length === 0) {
        return;
      }

      void uploadAll(
        "music",
        additions.map((song) => song.file)
      );

      // 곡 목록이 바뀌면 usePlaylistAnalysis(useSuspenseQuery)가 suspend 합니다.
      // transition으로 감싸야 Suspense 폴백 대신 이전 화면이 유지됩니다.
      startTransition(() => {
        setSongs((current) => [...current, ...additions]);
        setSelectedSongId((current) => current ?? additions[0]?.id ?? null);
      });
    },
    [songs, uploadAll]
  );

  const setBackgroundFile = useCallback(
    (file: File | null) => {
      if (file !== null && (isImageFile(file) || isVideoFile(file))) {
        void uploadAll("background", [file]);
      }

      setBackgroundPreview((current) => {
        revokeObjectUrl(current?.url ?? null);
        if (file === null) {
          return null;
        }
        if (isImageFile(file)) {
          return { url: URL.createObjectURL(file), kind: "image" };
        }
        if (isVideoFile(file)) {
          return { url: URL.createObjectURL(file), kind: "video" };
        }
        return null;
      });
    },
    [uploadAll]
  );

  const setSongThumbnail = useCallback((songId: string, file: File | null) => {
    setSongThumbnailUrls((current) => {
      const currentUrl = current[songId] ?? null;
      revokeObjectUrl(currentUrl);
      const nextEntries = Object.entries(current).filter(([id]) => id !== songId);

      if (file === null || !isImageFile(file)) {
        return Object.fromEntries(nextEntries);
      }

      return {
        ...Object.fromEntries(nextEntries),
        [songId]: URL.createObjectURL(file)
      };
    });
  }, []);

  const selectSong = useCallback((songId: string) => {
    setSelectedSongId(songId);
  }, []);

  // 곡 목록을 건드리면 분석 쿼리가 suspend 하므로 transition으로 감싸 화면 교체를 막습니다.
  const moveSong = useCallback((fromIndex: number, toIndex: number) => {
      startTransition(() => {
      setSongs((current) => reorder(current, fromIndex, toIndex));
    });
  }, []);

  const removeSong = useCallback((songId: string) => {
    startTransition(() => {
      setSongs((current) => current.filter((song) => song.id !== songId));
      setSelectedSongId((current) => (current === songId ? null : current));
      setSongThumbnailUrls((current) => {
        revokeObjectUrl(current[songId] ?? null);
        return Object.fromEntries(Object.entries(current).filter(([id]) => id !== songId));
      });
    });
  }, []);

  const updateTextLayer = useCallback((layerId: string, patch: TextLayerPatch) => {
    if (layerId === TITLE_LAYER_ID) {
      // 곡 제목 레이어는 텍스트만 편집할 수 없습니다. 표시 여부(enabled)는 토글 가능합니다.
      setSubtitleStyle((current) => ({
        ...current,
        left: patch.left ?? current.left,
        bottom: patch.bottom ?? current.bottom,
        titleFontSize: patch.fontSize ?? current.titleFontSize,
        color: patch.color ?? current.color,
        align: patch.align ?? current.align,
        fontFamily: patch.fontFamily ?? current.fontFamily,
        enabled: patch.enabled ?? current.enabled
      }));
      return;
    }

    setCustomSubtitles((current) => current.map((subtitle) => (subtitle.id === layerId ? { ...subtitle, ...patch } : subtitle)));
  }, []);

  const addTextLayer = useCallback(() => {
    const subtitle = createSubtitle();
    setCustomSubtitles((current) => [...current, { ...subtitle, bottom: 180 + current.length * 52 }]);
    setSelectedLayerId(subtitle.id);
  }, []);

  const removeTextLayer = useCallback((layerId: string) => {
    if (layerId === TITLE_LAYER_ID) {
      return;
    }
    setCustomSubtitles((current) => current.filter((subtitle) => subtitle.id !== layerId));
    setSelectedLayerId((current) => (current === layerId ? TITLE_LAYER_ID : current));
  }, []);

  const setShowTrackNumber = useCallback((showTrackNumber: boolean) => {
    setSubtitleStyle((current) => ({ ...current, showTrackNumber }));
  }, []);

  // ── 오버레이 ──────────────────────────────────────────────

  const addOverlay = useCallback(() => {
    setOverlays((current) => [...current, createOverlayDraft(DEFAULT_OVERLAY_DRAFT)]);
  }, []);

  const updateOverlay = useCallback((overlayId: string, patch: OverlayPatch) => {
    setOverlays((current) => current.map((overlay) => (overlay.id === overlayId ? { ...overlay, ...patch } : overlay)));
  }, []);

  const removeOverlay = useCallback((overlayId: string) => {
    setOverlays((current) => current.filter((overlay) => overlay.id !== overlayId));
  }, []);

  const moveOverlay = useCallback((fromIndex: number, toIndex: number) => {
    setOverlays((current) => reorder(current, fromIndex, toIndex));
  }, []);

  // ponytail: 크기는 렌더마다 바뀌므로 state 대신 ref에 담아 리렌더를 만들지 않습니다.
  const layerSizesRef = useRef<Record<string, LayerSize>>({});

  const measureTextLayer = useCallback((layerId: string, size: LayerSize) => {
    layerSizesRef.current[layerId] = size;
  }, []);

  const centerTextLayer = useCallback(
    (layerId: string, axis: CenterAxis) => {
      const size = layerSizesRef.current[layerId];
      if (size === undefined) {
        return;
      }
      const current =
        layerId === TITLE_LAYER_ID ? subtitleStyle : customSubtitles.find((subtitle) => subtitle.id === layerId) ?? null;
      if (current === null) {
        return;
      }
      updateTextLayer(layerId, centeredPosition({ left: current.left, bottom: current.bottom }, size, axis, current.align));
    },
    [subtitleStyle, customSubtitles, updateTextLayer]
  );

  const saveTemplate = useCallback((): TextTemplate => {
    const template: TextTemplate = { subtitleStyle, customSubtitles, overlays };
    storeTemplate(template);
    return template;
  }, [subtitleStyle, customSubtitles, overlays]);

  const loadTemplate = useCallback(async (file: File): Promise<boolean> => {
    const template = parseTextTemplate(await file.text());
    if (template === null) {
      return false;
    }
    setSubtitleStyle(template.subtitleStyle);
    setCustomSubtitles(template.customSubtitles);
    setOverlays(template.overlays ?? [createOverlayDraft(DEFAULT_OVERLAY_DRAFT)]);
    setSelectedLayerId(TITLE_LAYER_ID);
    storeTemplate(template);
    return true;
  }, []);

  const textLayers = useMemo<readonly TextLayer[]>(
    () => [
      {
        id: TITLE_LAYER_ID,
        label: "곡 제목",
        text: "현재 재생 중인 곡 제목",
        editable: false,
        enabled: subtitleStyle.enabled,
        left: subtitleStyle.left,
        bottom: subtitleStyle.bottom,
        fontSize: subtitleStyle.titleFontSize,
        color: subtitleStyle.color,
        align: subtitleStyle.align,
        fontFamily: subtitleStyle.fontFamily
      },
      ...customSubtitles.map((subtitle, index) => ({
        id: subtitle.id,
        label: `서브타이틀 ${index + 1}`,
        text: subtitle.text,
        editable: true,
        enabled: subtitle.enabled,
        left: subtitle.left,
        bottom: subtitle.bottom,
        fontSize: subtitle.fontSize,
        color: subtitle.color,
        align: subtitle.align,
        fontFamily: subtitle.fontFamily
      }))
    ],
    [subtitleStyle, customSubtitles]
  );

  return useMemo(
    () => ({
      songs,
      selectedSongId,
      backgroundPreview,
      songThumbnailUrls,
      uploadStatus,
      subtitleStyle,
      customSubtitles,
      overlays,
      addSongs,
      setBackgroundFile,
      setSongThumbnail,
      selectSong,
      moveSong,
      removeSong,
      textLayers,
      selectedLayerId,
      selectLayer,
      updateTextLayer,
      addTextLayer,
      removeTextLayer,
      showTrackNumber: subtitleStyle.showTrackNumber,
      setShowTrackNumber,
      measureTextLayer,
      centerTextLayer,
      addOverlay,
      updateOverlay,
      removeOverlay,
      moveOverlay,
      saveTemplate,
      loadTemplate
    }),
    [
      songs,
      selectedSongId,
      backgroundPreview,
      songThumbnailUrls,
      uploadStatus,
      subtitleStyle,
      customSubtitles,
      overlays,
      addSongs,
      setBackgroundFile,
      setSongThumbnail,
      selectSong,
      moveSong,
      removeSong,
      textLayers,
      selectedLayerId,
      selectLayer,
      updateTextLayer,
      addTextLayer,
      removeTextLayer,
      setShowTrackNumber,
      measureTextLayer,
      centerTextLayer,
      addOverlay,
      updateOverlay,
      removeOverlay,
      moveOverlay,
      saveTemplate,
      loadTemplate
    ]
  );
};

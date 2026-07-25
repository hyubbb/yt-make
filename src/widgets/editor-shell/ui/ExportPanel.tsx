import { Download, Film, FolderOpen, Repeat2, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PlaylistAnalysis } from "../../../entities/playlist/model/playlistTypes.js";
import type { OverlayDraft } from "../../../entities/overlay/model/overlayTypes.js";
import type { SubtitleStyle } from "../../../entities/song/model/songTypes.js";
import type { CustomSubtitle } from "../../../entities/subtitle/model/subtitleTypes.js";
import { formatDuration } from "../../../shared/lib/time.js";
import { Field } from "../../../shared/ui/Field.js";
import { Panel } from "../../../shared/ui/Panel.js";
import { buildEditorExport } from "../lib/buildEditorExport.js";

type ExportPanelProps = {
  readonly playlist: PlaylistAnalysis;
  readonly subtitleStyle: SubtitleStyle;
  readonly customSubtitles: readonly CustomSubtitle[];
  readonly overlays: readonly OverlayDraft[];
};

type RenderProgress = {
  readonly running: boolean;
  readonly ratio: number;
  readonly label: string;
  readonly lastRenderedPath: string | null;
  readonly lastCompletedAt: string | null;
  readonly lastError: string | null;
};

const INITIAL_PROGRESS: RenderProgress = {
  running: false,
  ratio: 0,
  label: "",
  lastRenderedPath: null,
  lastCompletedAt: null,
  lastError: null
};

const OUTPUT_DIRECTORY_KEY = "yt-make.output-directory";

const downloadText = (fileName: string, text: string): void => {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
};

const generateBrowserChapters = (playlist: PlaylistAnalysis): string =>
  `${playlist.songs.map((song) => `${formatDuration(song.startSeconds)} ${song.title}`).join("\n")}\n`;

const formatCompletedAt = (iso: string | null): string => {
  if (iso === null) {
    return "";
  }
  try {
    const date = new Date(iso);
    return date.toLocaleString();
  } catch {
    return iso;
  }
};

const buttonClass =
  "flex items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-[13px] font-[510] transition hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50";

const renderButtonClass =
  "flex items-center justify-center gap-1.5 rounded-md border border-transparent bg-[var(--accent)] px-2 py-2 text-[12px] font-[510] text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50";

const cancelButtonClass =
  "flex items-center justify-center gap-1.5 rounded-md border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-[12px] font-[510] text-[var(--error)] transition hover:bg-[rgba(239,68,68,0.16)] disabled:cursor-not-allowed disabled:opacity-50";

export const ExportPanel = ({ playlist, subtitleStyle, customSubtitles, overlays }: ExportPanelProps) => {
  const [renderMessage, setRenderMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<RenderProgress>(INITIAL_PROGRESS);
  const [isCancelling, setIsCancelling] = useState(false);
  const [outputDirectory, setOutputDirectory] = useState(() => globalThis.localStorage?.getItem(OUTPUT_DIRECTORY_KEY) ?? "");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const editorExport = buildEditorExport({ playlist, subtitleStyle, customSubtitles, overlays });

  // 렌더링은 Chromium과 FFmpeg이 필요해 dev 서버에서만 동작합니다. 정적 배포본에서는 숨깁니다.
  const canRender = import.meta.env.DEV;

  // 마운트 시 서버의 최신 상태를 한 번 읽습니다.
  // 다른 탭에서 시작한 렌더가 진행 중이거나, 이전 세션의 최근 결과가 남아 있으면 그대로 복원합니다.
  useEffect(() => {
    if (!canRender) {
      return;
    }
    void fetch("/api/render/progress")
      .then((response) => response.json())
      .then((next: RenderProgress) => setProgress(next))
      .catch(() => undefined);
  }, [canRender]);

  // 렌더 중이면 1초마다 진행 상황을 물어봅니다. 서버가 상태의 원본이므로 폴링만 유지합니다.
  useEffect(() => {
    if (!progress.running) {
      return;
    }
    pollRef.current = globalThis.setInterval(() => {
      void fetch("/api/render/progress")
        .then((response) => response.json())
        .then((next: RenderProgress) => setProgress(next))
        .catch(() => undefined);
    }, 1000);
    return () => {
      if (pollRef.current !== null) {
        globalThis.clearInterval(pollRef.current);
      }
    };
  }, [progress.running]);

  // 브라우저는 폴더 경로를 알려주지 않으므로 서버가 네이티브 대화상자를 띄웁니다.
  const pickFolder = async (): Promise<void> => {
    try {
      const response = await fetch("/api/pick-folder", { method: "POST" });
      const result: unknown = await response.json();
      const message = typeof result === "object" && result !== null && "message" in result ? String(result.message) : "";

      if (response.ok) {
        setOutputDirectory(message);
        globalThis.localStorage?.setItem(OUTPUT_DIRECTORY_KEY, message);
        return;
      }

      setRenderMessage(message);
    } catch (error) {
      setRenderMessage(`폴더 선택 실패: ${error instanceof Error ? error.message : "알 수 없는 오류"}`);
    }
  };

  const startRender = async (repeat: number): Promise<void> => {
    setRenderMessage(null);
    setProgress((current) => ({ ...current, running: true, ratio: 0, label: "시작하는 중" }));
    globalThis.localStorage?.setItem(OUTPUT_DIRECTORY_KEY, outputDirectory);

    try {
      const query = new URLSearchParams({ repeat: String(repeat), outputDir: outputDirectory.trim() });
      const response = await fetch(`/api/render?${query.toString()}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(editorExport)
      });
      const result: unknown = await response.json();
      const message = typeof result === "object" && result !== null && "message" in result ? String(result.message) : "";
      if (response.status === 499) {
        setRenderMessage("렌더를 취소했습니다.");
      } else {
        setRenderMessage(response.ok ? `완료: ${message}` : `실패: ${message}`);
      }
    } catch (error) {
      // 브라우저가 닫혀도 서버는 계속 진행하므로, fetch 실패가 곧 렌더 실패는 아닙니다.
      setRenderMessage(`요청이 끊겼습니다: ${error instanceof Error ? error.message : "알 수 없는 오류"} (서버는 계속 렌더 중일 수 있음)`);
    } finally {
      // 실제 running 상태는 다음 폴링에서 서버가 알려 줍니다.
      void fetch("/api/render/progress")
        .then((response) => response.json())
        .then((next: RenderProgress) => setProgress(next))
        .catch(() => undefined);
    }
  };

  const cancelRender = async (): Promise<void> => {
    setIsCancelling(true);
    try {
      const response = await fetch("/api/render/cancel", { method: "POST" });
      const result: unknown = await response.json();
      const message = typeof result === "object" && result !== null && "message" in result ? String(result.message) : "";
      if (!response.ok) {
        setRenderMessage(`취소 실패: ${message}`);
      }
    } catch (error) {
      setRenderMessage(`취소 요청 실패: ${error instanceof Error ? error.message : "알 수 없는 오류"}`);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <Panel title="내보내기" description="현재 화면 설정을 파일로 저장하거나 영상으로 렌더링합니다.">
      <div className="grid gap-2">
        <button type="button" onClick={() => downloadText("chapters.txt", generateBrowserChapters(playlist))} className={buttonClass}>
          <Download size={16} strokeWidth={1.8} />
          챕터 다운로드
        </button>
        <button
          type="button"
          onClick={() => downloadText("editor.json", `${JSON.stringify(editorExport, null, 2)}\n`)}
          className={buttonClass}
        >
          <Download size={16} strokeWidth={1.8} />
          편집 JSON 다운로드
        </button>
        {!canRender ? null : (
          <div className="mt-2 grid gap-2 border-t border-[var(--border-subtle)] pt-3">
            <Field label="저장 폴더">
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input
                  type="text"
                  value={outputDirectory}
                  onChange={(event) => setOutputDirectory(event.currentTarget.value)}
                  placeholder="비우면 프로젝트의 output 폴더"
                  spellCheck={false}
                  className="min-w-0 truncate rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-1.5 text-[12px] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => void pickFolder()}
                  className="flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-1.5 text-[12px] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)]"
                >
                  <FolderOpen size={14} strokeWidth={1.8} />
                  찾기
                </button>
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void startRender(1)}
                disabled={progress.running || playlist.songs.length === 0}
                className={renderButtonClass}
              >
                <Film size={14} strokeWidth={1.8} />
                원본 렌더링
              </button>
              <button
                type="button"
                onClick={() => void startRender(2)}
                disabled={progress.running || playlist.songs.length === 0}
                className={renderButtonClass}
              >
                <Repeat2 size={14} strokeWidth={1.8} />
                2배 렌더링
              </button>
            </div>
            {!progress.running ? null : (
              <div className="grid gap-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-[rgba(255,255,255,0.08)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500"
                    style={{ width: `${Math.round(progress.ratio * 100)}%` }}
                  />
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {progress.label} {Math.round(progress.ratio * 100)}%
                </p>
                <button
                  type="button"
                  onClick={() => void cancelRender()}
                  disabled={isCancelling}
                  className={cancelButtonClass}
                >
                  <XCircle size={14} strokeWidth={1.8} />
                  {isCancelling ? "취소 중…" : "렌더 취소"}
                </button>
              </div>
            )}
            {progress.lastRenderedPath === null ? null : (
              <div className="grid gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[rgba(255,255,255,0.02)] px-3 py-2">
                <span className="text-[11px] font-[510] text-[var(--text-muted)]">마지막 결과</span>
                <span className="truncate text-[12px] text-[var(--text-primary)]" title={progress.lastRenderedPath}>
                  {progress.lastRenderedPath}
                </span>
                {progress.lastCompletedAt === null ? null : (
                  <span className="text-[11px] text-[var(--text-muted)]">{formatCompletedAt(progress.lastCompletedAt)}</span>
                )}
              </div>
            )}
            {progress.lastError === null ? null : (
              <p className="text-[12px] leading-relaxed text-[var(--error)]">최근 렌더 오류: {progress.lastError}</p>
            )}
            <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
              `2배 렌더링`은 같은 순서를 뒤에 한 번 더 붙입니다(1,2,3 → 1,2,3,1,2,3). 배경과 곡별 썸네일 중 썸네일은 아직 영상에 반영되지 않습니다. 브라우저를 닫아도 서버는 계속 렌더하고, 다시 접속하면 여기로 상태가 돌아옵니다.
            </p>
          </div>
        )}
        {!canRender ? (
          <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
            내려받은 editor.json을 프로젝트의 generated/editor.json에 두고 npm run render를 실행하세요.
          </p>
        ) : null}
        {renderMessage === null ? null : <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">{renderMessage}</p>}
      </div>
    </Panel>
  );
};

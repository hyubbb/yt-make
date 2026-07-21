import { Suspense } from "react";
import { AnalysisFallback } from "./AnalysisFallback.js";
import { EditorWorkspace } from "./EditorWorkspace.js";

export const EditorShell = () => (
  <div className="grid h-[100dvh] grid-rows-[auto_minmax(0,1fr)] bg-[radial-gradient(circle_at_50%_0%,rgba(113,112,255,0.12),transparent_34%),var(--surface-base)]">
    <header className="border-b border-[var(--border-subtle)] px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-[13px] font-[590] text-[var(--text-primary)]">Playlist Video Generator</div>
          <div className="text-[12px] text-[var(--text-muted)]">React editor + Remotion renderer</div>
        </div>
        <div className="hidden rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)] sm:block">
          폴더 선택 / 정렬 / 자막·썸네일 확인
        </div>
      </div>
    </header>
    <div className="min-h-0 overflow-auto p-4">
      <Suspense fallback={<AnalysisFallback />}>
        <EditorWorkspace />
      </Suspense>
    </div>
  </div>
);

export const AnalysisFallback = () => (
  <div className="grid min-h-[420px] place-items-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)]">
    <div className="text-center">
      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--border-default)] border-t-[var(--accent)]" />
      <p className="mt-4 text-[13px] text-[var(--text-secondary)]">음악 길이를 분석하는 중입니다.</p>
    </div>
  </div>
);

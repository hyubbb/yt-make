import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

export type InspectorTab = {
  readonly key: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly content: ReactNode;
};

type InspectorTabsProps = {
  readonly tabs: readonly InspectorTab[];
  /** 선택 상태를 지속시킬 때 쓰는 localStorage 키. */
  readonly storageKey?: string;
};

const readStored = (storageKey: string | undefined): string | null =>
  storageKey === undefined ? null : globalThis.localStorage?.getItem(storageKey) ?? null;

/**
 * 프리뷰 아래 두는 도구 탭. 텍스트/오버레이/썸네일/내보내기를 한 자리에 모아
 * 사이드바 세로 스크롤 없이 접근할 수 있게 합니다.
 *
 * 사용자가 탭을 바꿀 때는 부드럽게 탭 자체로 스크롤을 옮겨 컨텐츠가 항상 보이게 합니다.
 * 최초 마운트 때는 스크롤을 건드리지 않아 사용자의 초기 프리뷰 화면을 방해하지 않습니다.
 */
export const InspectorTabs = ({ tabs, storageKey }: InspectorTabsProps) => {
  const [activeKey, setActiveKey] = useState<string>(() => {
    const stored = readStored(storageKey);
    if (stored !== null && tabs.some((tab) => tab.key === stored)) {
      return stored;
    }
    return tabs[0]?.key ?? "";
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const initialKeyRef = useRef<string>(activeKey);

  useEffect(() => {
    if (activeKey === initialKeyRef.current) {
      // 마운트 직후 첫 값에는 반응하지 않습니다.
      return;
    }
    containerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeKey]);

  const select = useCallback(
    (key: string) => {
      setActiveKey(key);
      if (storageKey !== undefined) {
        globalThis.localStorage?.setItem(storageKey, key);
      }
    },
    [storageKey]
  );

  const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0] ?? null;

  return (
    <div ref={containerRef} className="grid gap-3">
      <div
        role="tablist"
        className="flex gap-1 rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.02)] p-1"
      >
        {tabs.map((tab) => {
          const selected = active?.key === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => select(tab.key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-sm px-3 py-2 text-[12px] font-[510] transition ${
                selected
                  ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel">{active?.content ?? null}</div>
    </div>
  );
};

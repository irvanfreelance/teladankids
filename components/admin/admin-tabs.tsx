"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { adminTabHref } from "@/lib/admin-tabs";

export type AdminTabItem = {
  id: string;
  label: string;
  count?: number;
  content: ReactNode;
};

export function AdminTabs({
  tabs,
  activeId,
  defaultTabId,
  preserve,
  ariaLabel = "Bagian halaman",
}: {
  tabs: AdminTabItem[];
  activeId: string;
  defaultTabId?: string;
  preserve?: Record<string, string | undefined>;
  ariaLabel?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const fallback = defaultTabId ?? tabs[0]?.id ?? "";
  const active = tabs.some((tab) => tab.id === activeId) ? activeId : fallback;
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];

  function hrefFor(tabId: string) {
    return adminTabHref(pathname, tabId, fallback, preserve);
  }

  function focusTab(index: number) {
    const tab = tabs[index];
    if (!tab) return;
    tabRefs.current[index]?.focus();
    router.replace(hrefFor(tab.id), { scroll: false });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.id === active);
    if (index < 0) return;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      focusTab((index + 1) % tabs.length);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      focusTab((index - 1 + tabs.length) % tabs.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusTab(tabs.length - 1);
    }
  }

  if (!current) return null;

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
        className="no-scrollbar flex gap-1 overflow-x-auto rounded-theme border border-gray-100 bg-white p-1 shadow-xs"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <Link
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              href={hrefFor(tab.id)}
              replace
              scroll={false}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={`inline-flex shrink-0 items-center gap-2 rounded-theme-sm px-3 py-2 text-sm font-semibold whitespace-nowrap transition ${
                selected ? "bg-primary text-on-primary shadow-xs" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    selected ? "bg-white/20 text-on-primary" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {tab.count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
      <div role="tabpanel" id={`panel-${current.id}`} aria-labelledby={`tab-${current.id}`}>
        {current.content}
      </div>
    </div>
  );
}

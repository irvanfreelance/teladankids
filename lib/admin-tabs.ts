export function firstSearchParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function resolveAdminTab(
  raw: string | string[] | undefined,
  ids: readonly string[],
  fallback = ids[0] ?? "",
): string {
  const value = firstSearchParam(raw);
  return value && ids.includes(value) ? value : fallback;
}

export function adminTabHref(
  pathname: string,
  tabId: string,
  defaultTabId: string,
  preserve?: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  if (preserve) {
    for (const [key, value] of Object.entries(preserve)) {
      if (value) params.set(key, value);
    }
  }
  if (tabId !== defaultTabId) params.set("tab", tabId);
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

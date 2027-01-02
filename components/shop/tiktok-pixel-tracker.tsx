"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { matchMetaPath, parseCustomDataJson } from "@/lib/meta-tracking";
import {
  buildTikTokEventId,
  type PublicTikTokTrackingConfig,
} from "@/lib/tiktok-tracking";

interface TikTokQueue {
  page: () => void;
  track: (event: string, params?: Record<string, unknown>, options?: { event_id?: string }) => void;
}

declare global {
  interface Window {
    ttq?: TikTokQueue;
  }
}

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return undefined;
}

function readTtclid(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const fromQuery = new URLSearchParams(window.location.search).get("ttclid");
  return fromQuery || readCookie("ttclid");
}

function shouldSkipDuplicate(key: string, ttlMs: number): boolean {
  if (typeof window === "undefined") return false;
  try {
    const storageKey = `tk_tt_dedup:${key}`;
    const prev = window.sessionStorage.getItem(storageKey);
    const now = Date.now();
    if (prev && now - Number(prev) < ttlMs) {
      return true;
    }
    window.sessionStorage.setItem(storageKey, String(now));
    return false;
  } catch {
    return false;
  }
}

function callTtqWhenReady(fn: (ttq: TikTokQueue) => void) {
  if (typeof window === "undefined") return;
  if (typeof window.ttq?.track === "function") {
    fn(window.ttq);
    return;
  }
  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    if (typeof window.ttq?.track === "function") {
      window.clearInterval(timer);
      fn(window.ttq);
    } else if (attempts >= 50) {
      window.clearInterval(timer);
    }
  }, 100);
}

function sendTikTokBeacon(payload: {
  eventName: string;
  eventId: string;
  eventSourceUrl: string;
  properties?: Record<string, unknown>;
}) {
  const body = JSON.stringify({
    ...payload,
    ttp: readCookie("_ttp"),
    ttclid: readTtclid(),
  });

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon("/api/tracking/tiktok", blob)) return;
  }

  void fetch("/api/tracking/tiktok", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function TikTokPixelTracker({ config }: { config: PublicTikTokTrackingConfig }) {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);

  const active = Boolean(config.enabled && config.pixelId);

  useEffect(() => {
    if (!active || !config.pixelId) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    if (config.autoPageView && !shouldSkipDuplicate(`pv:${pathname}`, 5000)) {
      callTtqWhenReady((ttq) => ttq.page());
    }

    for (const rule of config.rules) {
      if (!rule.enabled) continue;
      if (!matchMetaPath(pathname, rule.pathPattern, rule.matchType)) continue;

      const isConversion =
        rule.eventName === "CompletePayment" ||
        rule.eventName === "PlaceAnOrder" ||
        pathname.startsWith("/bayar/");
      const ttl = isConversion ? 30 * 60 * 1000 : 5000;
      if (shouldSkipDuplicate(`r${rule.id}:${pathname}`, ttl)) continue;

      const eventId = buildTikTokEventId(rule.eventName, rule.id);
      const properties = parseCustomDataJson(rule.customDataJson);

      if (rule.sendPixel) {
        callTtqWhenReady((ttq) => {
          ttq.track(rule.eventName, properties, { event_id: eventId });
        });
      }

      if (rule.sendEventsApi && config.enableEventsApi) {
        sendTikTokBeacon({
          eventName: rule.eventName,
          eventId,
          eventSourceUrl: window.location.href,
          properties,
        });
      }
    }
  }, [active, config, pathname]);

  if (!active || !config.pixelId) return null;

  return (
    <Script
      id="tiktok-pixel-base"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
          !function (w, d, t) {
            w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];
            ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];
            ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
            for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
            ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};
            ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;
            ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=r;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};
            var a=d.createElement("script");a.type="text/javascript";a.async=!0;a.src=r+"?sdkid="+e+"&lib="+t;
            var s=d.getElementsByTagName("script")[0];s.parentNode.insertBefore(a,s)};
            ttq.load(${JSON.stringify(config.pixelId)});
          }(window, document, 'ttq');
        `,
      }}
    />
  );
}

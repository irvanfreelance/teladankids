"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import {
  buildMetaEventId,
  matchMetaPath,
  parseCustomDataJson,
  type PublicMetaTrackingConfig,
} from "@/lib/meta-tracking";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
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

/**
 * Guard anti-duplikasi di sisi browser memakai sessionStorage:
 * - Event konversi (Purchase / InitiateCheckout / halaman /bayar/*) dicegah ulang selama 30 menit
 * - Event halaman biasa dicegah ulang dalam 5 detik (mencegah React StrictMode / double mount / refresh cepat)
 */
function shouldSkipDuplicate(key: string, ttlMs: number): boolean {
  if (typeof window === "undefined") return false;
  try {
    const storageKey = `tk_meta_dedup:${key}`;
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

function callFbqWhenReady(fn: (fbq: (...args: unknown[]) => void) => void) {
  if (typeof window === "undefined") return;
  if (typeof window.fbq === "function") {
    fn(window.fbq);
    return;
  }
  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    if (typeof window.fbq === "function") {
      window.clearInterval(timer);
      fn(window.fbq);
    } else if (attempts >= 50) {
      window.clearInterval(timer);
    }
  }, 100);
}

function sendCapiBeacon(payload: {
  eventName: string;
  eventId: string;
  eventSourceUrl: string;
  customData?: Record<string, unknown>;
}) {
  const body = JSON.stringify({
    ...payload,
    fbp: readCookie("_fbp"),
    fbc: readCookie("_fbc"),
  });

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon("/api/tracking/meta", blob)) return;
  }

  void fetch("/api/tracking/meta", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

function dispatchMetaEvent(
  eventName: string,
  options: {
    eventId: string;
    isCustomEvent?: boolean;
    sendPixel: boolean;
    sendCapi: boolean;
    customData?: Record<string, unknown>;
  },
) {
  const customData = options.customData ?? {};

  if (options.sendPixel) {
    callFbqWhenReady((fbq) => {
      fbq(
        options.isCustomEvent ? "trackCustom" : "track",
        eventName,
        customData,
        { eventID: options.eventId },
      );
    });
  }

  if (options.sendCapi && typeof window !== "undefined") {
    sendCapiBeacon({
      eventName,
      eventId: options.eventId,
      eventSourceUrl: window.location.href,
      customData,
    });
  }
}

export function MetaPixelTracker({ config }: { config: PublicMetaTrackingConfig }) {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);

  const active = Boolean(config.enabled && config.pixelId);

  useEffect(() => {
    if (!active || !config.pixelId) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    // 1. Auto PageView (dedup 5 detik)
    if (config.autoPageView && !shouldSkipDuplicate(`pv:${pathname}`, 5000)) {
      dispatchMetaEvent("PageView", {
        eventId: buildMetaEventId("PageView"),
        sendPixel: true,
        sendCapi: config.enableCapi,
      });
    }

    // 2. Dynamic page-to-event rules
    for (const rule of config.rules) {
      if (!rule.enabled) continue;
      if (!matchMetaPath(pathname, rule.pathPattern, rule.matchType)) continue;

      const isConversion =
        rule.eventName === "Purchase" ||
        rule.eventName === "InitiateCheckout" ||
        pathname.startsWith("/bayar/");
      const ttl = isConversion ? 30 * 60 * 1000 : 5000;
      if (shouldSkipDuplicate(`r${rule.id}:${pathname}`, ttl)) continue;

      const customData = parseCustomDataJson(rule.customDataJson);
      dispatchMetaEvent(rule.eventName, {
        eventId: buildMetaEventId(rule.eventName, rule.id),
        isCustomEvent: rule.isCustomEvent,
        sendPixel: rule.sendPixel,
        sendCapi: rule.sendCapi && config.enableCapi,
        customData,
      });
    }
  }, [active, config, pathname]);

  if (!active || !config.pixelId) return null;

  return (
    <Script
      id="meta-pixel-base"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', ${JSON.stringify(config.pixelId)});
        `,
      }}
    />
  );
}

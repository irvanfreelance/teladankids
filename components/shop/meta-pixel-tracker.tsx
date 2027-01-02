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
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return undefined;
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
    navigator.sendBeacon("/api/tracking/meta", blob);
    return;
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

  if (options.sendPixel && typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq(
      options.isCustomEvent ? "trackCustom" : "track",
      eventName,
      customData,
      { eventID: options.eventId },
    );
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
  const initializedPixelRef = useRef<string | null>(null);
  const lastTrackedPathRef = useRef<string | null>(null);

  const active = Boolean(config.enabled && config.pixelId);

  useEffect(() => {
    if (!active || !config.pixelId) return;

    if (typeof window.fbq === "function" && initializedPixelRef.current !== config.pixelId) {
      window.fbq("init", config.pixelId);
      initializedPixelRef.current = config.pixelId;
    }

    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    // 1. Auto PageView
    if (config.autoPageView) {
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

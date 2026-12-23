"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { observeAd } from "@/lib/ad-analytics";

export type BookbeatSidebarPlacement =
  | "blog-sidebar"
  | "blog-left-sidebar"
  | "occupation-sidebar"
  | "occupation-left-sidebar";

type BookbeatAdDetails = {
  page_path: string;
  ad_placement: BookbeatSidebarPlacement | `profession-design-gap-${number}`;
};

export function observeBookbeatAd(element: HTMLAnchorElement, details: BookbeatAdDetails) {
  return observeAd(element, (event) => {
    sendGAEvent("event", `bookbeat_ad_${event}`, {
      ...details,
      ad_format: element.dataset.adFormat ?? "160x600",
      ad_variant: "60-dager-gratis-v1",
      ad_campaign: "bookbeat-60-dager-gratis",
    });
  });
}

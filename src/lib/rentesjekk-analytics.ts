"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { observeAd } from "@/lib/ad-analytics";
import { getRentesjekkCampaign, RENTESJEKK_VARIANT, type RentesjekkAdFormat, type RentesjekkPlacement } from "@/lib/rentesjekk";

type RentesjekkAdDetails = {
  page_path: string;
  ad_placement: RentesjekkPlacement;
  ad_format: RentesjekkAdFormat;
};

export function observeRentesjekkAd(element: HTMLAnchorElement, details: RentesjekkAdDetails) {
  return observeAd(element, (event) => {
    sendGAEvent("event", `rentesjekk_ad_${event}`, {
      ...details,
      ad_variant: RENTESJEKK_VARIANT,
      ad_campaign: getRentesjekkCampaign(Date.now()).id,
    });
  });
}

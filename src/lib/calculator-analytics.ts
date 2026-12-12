"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { calculators, otherTools } from "@/lib/tool-catalog";

export const trackedCalculators = [
  ...[...calculators, ...otherTools].map(({ href, label }) => ({
    id: href.slice(1),
    name: label,
    pagePath: href,
  })),
  { id: "forklarer-reallonn", name: "Reallønn i forklaringsartikkel", pagePath: "/forklarer/reallonn" },
  { id: "forklarer-overtid", name: "Overtidsbetaling i forklaringsartikkel", pagePath: "/forklarer/overtid" },
  { id: "minstelonn-elektriker", name: "Minstelønn for elektrikere", pagePath: "/minstelonn/minstelonn-elektriker" },
  { id: "minstelonn-renholder", name: "Minstelønn for renholdere", pagePath: "/minstelonn/minstelonn-renholder" },
  { id: "minstelonn-restaurant", name: "Minstelønn i servering", pagePath: "/minstelonn/minstelonn-restaurant" },
  { id: "minstelonn-jordbruk", name: "Minstelønn i jordbruk og gartneri", pagePath: "/minstelonn/minstelonn-jordbruk-gartneri" },
  { id: "butikk-lonnstrinn", name: "Finn lønnstrinn i butikk", pagePath: "/minstelonn/minstelonn-butikkmedarbeider" },
  { id: "butikk-vakt", name: "Lønn og tillegg for butikkvakt", pagePath: "/minstelonn/minstelonn-butikkmedarbeider" },
  { id: "butikk-tariffhistorikk", name: "Tariffhistorikk i butikk", pagePath: "/minstelonn/minstelonn-butikkmedarbeider" },
] as const;

const calculatorsById = new Map(trackedCalculators.map((calculator) => [calculator.id, calculator]));
const ROOT_SELECTOR = "[data-calculator-id]";
const CONTROL_SELECTOR = 'button, a, input, select, textarea, summary, [role="button"], [role="tab"], [role="option"], [role="radio"], [role="checkbox"], [role="slider"], [data-calculator-action]';
const EXCLUDED_SELECTOR = '[data-ad-placement], [data-calculator-track="off"]';

export type CalculatorInteraction = {
  calculator_id: string;
  calculator_name: string;
  interaction_target: string;
  interaction_type: string;
};

function controlType(element: Element) {
  const tag = element.tagName.toLowerCase();
  if (tag === "input") return `input_${(element as HTMLInputElement).type}`;
  if (tag === "a") return "link";
  return element.getAttribute("role") ?? tag;
}

export function getCalculatorInteraction(element: Element): CalculatorInteraction | null {
  if (element.closest(EXCLUDED_SELECTOR)) return null;
  const root = element.closest<HTMLElement>(ROOT_SELECTOR);
  const calculator = calculatorsById.get(root?.dataset.calculatorId ?? "");
  if (!root || !calculator) return null;

  const candidate = element.closest(CONTROL_SELECTOR);
  const control = candidate && root.contains(candidate) ? candidate : null;
  const label = element.closest("label") as HTMLLabelElement | null;

  // Nettleseren sender et eget klikk til feltet når etiketten aktiveres.
  if (!control && label?.control && !label.control.matches(":disabled") && root.contains(label.control)) return null;
  if (control?.matches(":disabled")) return null;

  const type = control ? controlType(control) : "surface";
  const action = control?.getAttribute("data-calculator-action");
  const controls = control ? Array.from(root.querySelectorAll(CONTROL_SELECTOR)).filter(
    (item) => item.closest(ROOT_SELECTOR) === root && controlType(item) === type,
  ) : [];

  return {
    calculator_id: calculator.id,
    calculator_name: calculator.name,
    interaction_type: type,
    // Les aldri feltverdier, knappetekst, resultattekst eller lenkeparametere.
    interaction_target: action && /^[a-z][a-z0-9_-]{0,79}$/.test(action)
      ? action : control ? `${type}_${controls.indexOf(control) + 1}` : "surface",
  };
}

export function observeCalculatorInteractions(pagePath: string) {
  if (!process.env.NEXT_PUBLIC_GA_ID || pagePath.startsWith("/dev/")) return () => {};

  function track(event: Event) {
    const element = event.target instanceof Element ? event.target : null;
    if (!element) return;
    if (event.type === "auxclick" && (event as MouseEvent).button !== 1) return;
    if (event.type === "change" && !element.matches("input, select, textarea")) return;

    const interaction = getCalculatorInteraction(element);
    if (!interaction) return;

    sendGAEvent("event", event.type === "change" ? "calculator_change" : "calculator_click", {
      ...interaction,
      page_path: pagePath,
    });
  }

  // Capture fanger også kontroller som stopper bubbling eller endrer skjermbildet.
  document.addEventListener("click", track, true);
  document.addEventListener("auxclick", track, true);
  document.addEventListener("change", track, true);

  return () => {
    document.removeEventListener("click", track, true);
    document.removeEventListener("auxclick", track, true);
    document.removeEventListener("change", track, true);
  };
}

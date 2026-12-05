"use client";

// Tell en visning etter at minst 50 % er synlig i ett sammenhengende sekund.
export function observeAd(element: HTMLAnchorElement, track: (event: "view" | "click") => void) {
  if (!process.env.NEXT_PUBLIC_GA_ID) return () => {};

  function onClick(event: MouseEvent) {
    if (event.type === "click" || event.button === 1) track("click");
  }

  element.addEventListener("click", onClick);
  element.addEventListener("auxclick", onClick);

  let timer: ReturnType<typeof setTimeout> | undefined;
  let viewed = false;

  function clearTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  const observer = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(
    ([entry]) => {
      clearTimer();
      if (viewed || !entry?.isIntersecting || entry.intersectionRatio < 0.5 || document.visibilityState !== "visible") return;

      timer = setTimeout(() => {
        if (document.visibilityState !== "visible") return;
        viewed = true;
        track("view");
        observer?.disconnect();
      }, 1000);
    },
    { threshold: [0, 0.5] },
  );

  function onVisibilityChange() {
    clearTimer();
    observer?.disconnect();
    if (!viewed && document.visibilityState === "visible") observer?.observe(element);
  }

  observer?.observe(element);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    clearTimer();
    observer?.disconnect();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    element.removeEventListener("click", onClick);
    element.removeEventListener("auxclick", onClick);
  };
}

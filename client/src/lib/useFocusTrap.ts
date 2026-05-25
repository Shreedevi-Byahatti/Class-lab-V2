import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Confine keyboard focus inside a dialog while it's open (WCAG 2.4.3 / ARIA
 * dialog pattern). On open: focuses the first focusable element inside `ref`.
 * While open: Tab / Shift+Tab wrap within the dialog and can't escape into the
 * background. On close: restores focus to whatever was focused before.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    if (!active) return;
    const node = ref.current;
    if (!node) return;

    const prevFocused = document.activeElement as HTMLElement | null;
    const list = () =>
      Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement,
      );

    // Focus the first focusable element shortly after mount (after layout).
    const id = window.setTimeout(() => list()[0]?.focus(), 0);

    function onKey(e: KeyboardEvent) {
      if (e.key !== "Tab") return;
      const els = list();
      if (els.length === 0) return;
      const first = els[0];
      const last = els[els.length - 1];
      const activeEl = document.activeElement;
      if (!node || !node.contains(activeEl)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && activeEl === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && activeEl === last) {
        e.preventDefault();
        first.focus();
      }
    }

    node.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      node.removeEventListener("keydown", onKey);
      prevFocused?.focus?.();
    };
  }, [ref, active]);
}

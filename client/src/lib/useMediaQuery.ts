import { useCallback, useSyncExternalStore } from "react";

/** True while `query` matches (window.matchMedia). Correct on the first
 *  render, so a component never paints its wide layout for one frame on a
 *  phone. False where matchMedia does not exist (tests, old browsers). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === "undefined" || !window.matchMedia) return () => {};
      const mql = window.matchMedia(query);
      // Safari < 14 has only addListener.
      if (mql.addEventListener) mql.addEventListener("change", onChange);
      else mql.addListener(onChange);
      return () => {
        if (mql.removeEventListener) mql.removeEventListener("change", onChange);
        else mql.removeListener(onChange);
      };
    },
    [query],
  );
  const get = () => (typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(query).matches);
  return useSyncExternalStore(subscribe, get, () => false);
}

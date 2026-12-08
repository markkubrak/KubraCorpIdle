import { useEffect, useRef } from "react";
import { saveGame } from "../state/saveGame";
import { SAVE_INTERVAL_MS } from "../data/balance";

// Saves the game every few seconds, and again whenever the page is hidden or
// closing. (The state changes on every tick, so saving on each change would
// write to storage several times a second.)
export function useAutosave(state) {
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  }, [state]);

  useEffect(() => {
    const save = () => saveGame(latest.current);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") save();
    };

    const intervalId = setInterval(save, SAVE_INTERVAL_MS);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", save);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", save);
    };
  }, []);
}

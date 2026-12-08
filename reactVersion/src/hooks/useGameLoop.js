import { useEffect } from "react";
import { TICK_MS } from "../data/balance";

// Keeps the game moving while the page is open by dispatching a "tick" with
// the current time a few times a second. The reducer works out how much real
// time has passed, so a throttled background tab simply catches up later.
export function useGameLoop(dispatch) {
  useEffect(() => {
    const tick = () => dispatch({ type: "tick", now: Date.now() });

    const intervalId = setInterval(tick, TICK_MS);
    // Catch up straight away when the player returns to the tab.
    document.addEventListener("visibilitychange", tick);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [dispatch]);
}

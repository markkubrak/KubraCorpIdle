import { useEffect, useState } from "react";
import { listSaves } from "../services/savesApi";

// The logged-in player's cloud save list: { saves, loading, error, reload }.
//
// Same idea as useFetch: each finished request is stored with the request
// number it answered, and `loading` is derived by comparing that number with
// the current one. reload() asks again (after saving, deleting, or Try again).
// `saves` keeps the last list while a reload runs, so the list doesn't flicker.
export function useCloudSaves() {
  const [request, setRequest] = useState(0);
  const [result, setResult] = useState({ request: -1, saves: null, error: null });

  useEffect(() => {
    // If a newer request starts (or the panel goes away) before this one
    // answers, its answer is ignored.
    let ignore = false;

    listSaves()
      .then((saves) => {
        if (!ignore) setResult({ request, saves, error: null });
      })
      .catch((error) => {
        if (!ignore) setResult((old) => ({ request, saves: old.saves, error: error.message }));
      });

    return () => {
      ignore = true;
    };
  }, [request]);

  const isCurrent = result.request === request;

  return {
    saves: result.saves,
    loading: !isCurrent,
    error: isCurrent ? result.error : null,
    reload: () => setRequest((count) => count + 1),
  };
}

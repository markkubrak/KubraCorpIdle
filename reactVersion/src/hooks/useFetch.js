import { useEffect, useState } from "react";

// Fetches JSON from `url` and reports { data, loading, error, retry }.
// Pass null as the url to fetch nothing (for example, before a monster is picked).
//
// The finished result is stored together with the url and attempt number it
// belongs to. Loading is then *derived*: if the stored result is not for the
// current url and attempt, we must still be waiting for it. This avoids
// calling setState synchronously inside the effect, and it means an old
// response can never be shown for a new url.
export function useFetch(url) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ url: null, attempt: 0, data: null, error: null });

  useEffect(() => {
    if (!url) return;

    // Lets the cleanup below cancel this request if the url changes (or the
    // component unmounts) before the response arrives.
    const controller = new AbortController();

    fetch(url, { signal: controller.signal })
      .then((response) => {
        // fetch only rejects on network failure; a 404 or 500 still "succeeds",
        // so the status has to be checked by hand.
        if (!response.ok) {
          throw new Error(`The server answered with error ${response.status}.`);
        }
        return response.json();
      })
      .then((data) => setResult({ url, attempt, data, error: null }))
      .catch((error) => {
        if (error.name === "AbortError") return; // cancelled on purpose, not a failure
        setResult({ url, attempt, data: null, error: describeError(error) });
      });

    return () => controller.abort();
  }, [url, attempt]); // runs again only when the url changes or retry is pressed

  const isCurrent = url !== null && result.url === url && result.attempt === attempt;

  return {
    data: isCurrent ? result.data : null,
    error: isCurrent ? result.error : null,
    loading: url !== null && !isCurrent,
    retry: () => setAttempt((count) => count + 1),
  };
}

// Turns low-level errors into a sentence a player can understand.
function describeError(error) {
  if (error instanceof TypeError) {
    // What fetch throws when the server can't be reached at all.
    return "Couldn't reach the server. Check your internet connection and try again.";
  }
  if (error instanceof SyntaxError) {
    return "The server sent back something that wasn't valid data.";
  }
  return error.message;
}

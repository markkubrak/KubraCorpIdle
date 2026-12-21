import { API_URL } from "../data/kubraApi";
import { useFetch } from "../hooks/useFetch";

// A small line in the footer that asks our API's health route whether it is up.
// It is the first, simplest request from the site to our own API, so it proves
// the address (VITE_API_URL) and the CORS allow list before anything else.
function ApiStatus() {
  const { data, loading, error, retry } = useFetch(API_URL ? `${API_URL}/` : null);

  if (!API_URL) {
    return <p className="apiStatus apiStatusDown">API: address not set (VITE_API_URL is missing).</p>;
  }
  if (loading) {
    return <p className="apiStatus" role="status">API: checking…</p>;
  }
  if (error || !data?.ok) {
    return (
      <p className="apiStatus apiStatusDown" role="alert">
        API: offline. {error ?? "Unexpected answer from the server."}{" "}
        <button type="button" onClick={retry}>Try again</button>
      </p>
    );
  }
  return <p className="apiStatus apiStatusUp">API: online</p>;
}

export default ApiStatus;

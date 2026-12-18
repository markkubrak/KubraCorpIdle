// The D&D 5th Edition API: free, no key, and it allows browser requests (CORS).
// Docs: https://5e-bits.github.io/docs/
export const DND_API_ORIGIN = "https://www.dnd5eapi.co";

export const MONSTERS_URL = `${DND_API_ORIGIN}/api/2014/monsters`;

// A path that does not exist, used by the "Simulate network failure" setting
// so the error state can be shown on demand. It returns a real 404.
export const BROKEN_MONSTERS_URL = `${DND_API_ORIGIN}/api/2014/monsters-broken-on-purpose`;

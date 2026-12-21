import { API_URL } from "../data/kubraApi";
import { supabase } from "./supabase";

// Calls to our own API's /saves routes (cloud saves, one list per player).
//
// Every request carries the player's login token: `Authorization: Bearer <token>`.
// The API checks that token, and the database only ever shows this player's
// own saves. Each function returns the parsed JSON or throws an Error whose
// message can be shown to the player.

async function apiFetch(path, { method = "GET", body } = {}) {
  if (!API_URL) {
    throw new Error("The API address is not set (VITE_API_URL is missing).");
  }

  // Ask supabase-js for the current session each time instead of keeping a
  // copy: it refreshes the token before it expires, so this one is fresh.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error("You're not logged in. Log in to use cloud saves.");
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch only throws when the server can't be reached at all.
    throw new Error("Couldn't reach the server. Check your internet connection and try again.");
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    // Our API answers errors as { error: "readable message" }.
    throw new Error(json?.error ?? `The server answered with error ${response.status}.`);
  }
  return json;
}

// [{ id, name, created_at, updated_at }, ...], newest first.
export const listSaves = () => apiFetch("/saves");

// One save with its game state: { id, name, state, ... }.
export const getSave = (id) => apiFetch(`/saves/${id}`);

export const createSave = (name, state) => apiFetch("/saves", { method: "POST", body: { name, state } });

// changes: { name } and/or { state }.
export const updateSave = (id, changes) => apiFetch(`/saves/${id}`, { method: "PATCH", body: changes });

export const deleteSave = (id) => apiFetch(`/saves/${id}`, { method: "DELETE" });

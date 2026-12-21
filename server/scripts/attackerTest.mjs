// The "attacker test": tries to get at cloud saves without permission, both
// through our API and through Supabase's own data API (the "side door"),
// and checks that every attempt fails. Run it against the live deployment:
//
//   cd server
//   npm run attack-test                      (only the checks that need no login)
//
// For the full test, put two DIFFERENT accounts' login tokens in T1 and T2 first
// (PowerShell: $env:T1 = Get-Clipboard, after copying the token in the browser).
//
// Reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY from server/.env.
// API_URL defaults to the live Project 5 API. Exits with code 1 if anything fails.
// It makes one throwaway save as account 1 and deletes it at the end.

const API = (process.env.API_URL ?? "https://kubracorp-api-p5.vercel.app").replace(/\/+$/, "");
const SUPABASE_URL = process.env.SUPABASE_URL;
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
const { T1, T2 } = process.env;

if (!SUPABASE_URL || !PUBLISHABLE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY (server/.env).");
  process.exit(1);
}

// Supabase's data API for the table: anyone who knows the publishable key can
// call it directly, skipping our server. Only RLS protects the rows there.
const SIDE_DOOR = `${SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/user_saves`;
const FAKE_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJoYWNrZXIifQ.bm90LWEtcmVhbC1zaWduYXR1cmU";

let failures = 0;

// Sends one request and checks its status (and optionally its body).
async function expect(label, url, { method = "GET", headers = {}, body } = {}, status, bodyCheck) {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    failures++;
    console.log(`FAIL  ${label}: request failed (${error.message})`);
    return null;
  }
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // not JSON (an empty body, for example)
  }

  const bodyProblem = response.status === status && bodyCheck ? bodyCheck(json) : null;
  const ok = response.status === status && !bodyProblem;
  if (!ok) failures++;
  const detail = ok ? "" : `  ${bodyProblem ?? text.slice(0, 200)}`;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${response.status} (expected ${status})${detail}`);
  return json;
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });
// The side door always needs the publishable key as `apikey`; the
// Authorization header says who is asking (no header = a visitor).
const sideDoor = (token) => ({ apikey: PUBLISHABLE_KEY, ...(token && bearer(token)) });
const isEmptyList = (json) => (Array.isArray(json) && json.length === 0 ? null : `expected [], got ${JSON.stringify(json)}`);

console.log(`API:       ${API}`);
console.log(`Side door: ${SIDE_DOOR}\n`);

// ---- 1. No login at all ---------------------------------------------------
console.log("Our API, no login:");
for (const [method, path] of [["GET", "/saves"], ["GET", "/saves/1"], ["POST", "/saves"], ["PATCH", "/saves/1"], ["DELETE", "/saves/1"]]) {
  const body = method === "POST" || method === "PATCH" ? { name: "x", state: {} } : undefined;
  await expect(`${method} ${path}, no token`, API + path, { method, body }, 401);
}
await expect("GET /saves, made-up token", `${API}/saves`, { headers: bearer(FAKE_TOKEN) }, 401);
await expect("GET /saves, publishable key as the token", `${API}/saves`, { headers: bearer(PUBLISHABLE_KEY) }, 401);
await expect("DELETE /saves/1, made-up token", `${API}/saves/1`, { method: "DELETE", headers: bearer(FAKE_TOKEN) }, 401);

// Forged tokens that look more real: they name Supabase's actual signing key
// (its public "kid"), claim to be a logged-in user, and carry a fake signature.
const jwks = await (await fetch(`${SUPABASE_URL.replace(/\/+$/, "")}/auth/v1/.well-known/jwks.json`)).json();
const kid = jwks.keys?.[0]?.kid;
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const forge = (header) =>
  `${b64({ typ: "JWT", kid, ...header })}.${b64({ sub: "00000000-0000-0000-0000-000000000000", role: "authenticated", exp: 4102444800 })}.${Buffer.from("forged").toString("base64url")}`;
for (const alg of ["ES256", "RS256", "PS256", "none"]) {
  await expect(`GET /saves, forged ${alg} token with the real key id`, `${API}/saves`, { headers: bearer(forge({ alg })) }, 401);
}

console.log("\nSide door, no login:");
await expect("visitor reads user_saves", `${SIDE_DOOR}?select=*`, { headers: sideDoor() }, 401);
await expect("visitor adds a save", SIDE_DOOR, { method: "POST", headers: sideDoor(), body: { name: "x", state: {} } }, 401);
await expect("visitor deletes every save", `${SIDE_DOOR}?id=gt.0`, { method: "DELETE", headers: sideDoor() }, 401);
await expect("made-up token reads user_saves", `${SIDE_DOOR}?select=*`, { headers: sideDoor(FAKE_TOKEN) }, 401);

// ---- 2. Another player's token --------------------------------------------
if (!T1 || !T2) {
  console.log("\nSkipped the two-account checks: set T1 and T2 to two accounts' tokens to run them.");
} else {
  const me1 = await expect("account 1 /me", `${API}/me`, { headers: bearer(T1) }, 200);
  const me2 = await expect("account 2 /me", `${API}/me`, { headers: bearer(T2) }, 200);
  if (!me1?.user || !me2?.user || me1.user.id === me2.user.id) {
    console.error("\nT1 and T2 must be valid tokens of two DIFFERENT accounts.");
    process.exit(1);
  }

  console.log("\nAccount 1 makes a throwaway save:");
  const save = await expect("account 1 creates a save", `${API}/saves`,
    { method: "POST", headers: bearer(T1), body: { name: "Attacker test target", state: {} } }, 201,
    (json) => (json?.user_id === me1.user.id ? null : "user_id is not account 1"));
  if (!save) {
    console.error("\nCould not create the target save; stopping.");
    process.exit(1);
  }
  const id = save.id;

  console.log(`\nOur API, account 2 attacks save ${id}:`);
  await expect("account 2 reads it", `${API}/saves/${id}`, { headers: bearer(T2) }, 404);
  await expect("account 2 renames it", `${API}/saves/${id}`, { method: "PATCH", headers: bearer(T2), body: { name: "hacked" } }, 404);
  await expect("account 2 deletes it", `${API}/saves/${id}`, { method: "DELETE", headers: bearer(T2) }, 404);
  await expect("account 2's list leaves it out", `${API}/saves`, { headers: bearer(T2) }, 200,
    (json) => (Array.isArray(json) && !json.some((s) => s.id === id) ? null : "account 1's save is in account 2's list"));
  await expect("account 2 sends user_id in the body", `${API}/saves`,
    { method: "POST", headers: bearer(T2), body: { name: "x", state: {}, user_id: me1.user.id } }, 400);

  console.log(`\nSide door, account 2 attacks save ${id}:`);
  const represent = { Prefer: "return=representation" }; // answer with the rows touched
  await expect("account 2 reads it", `${SIDE_DOOR}?id=eq.${id}`, { headers: sideDoor(T2) }, 200, isEmptyList);
  await expect("account 2 renames it", `${SIDE_DOOR}?id=eq.${id}`,
    { method: "PATCH", headers: { ...sideDoor(T2), ...represent }, body: { name: "hacked" } }, 200, isEmptyList);
  await expect("account 2 deletes it", `${SIDE_DOOR}?id=eq.${id}`,
    { method: "DELETE", headers: { ...sideDoor(T2), ...represent } }, 200, isEmptyList);
  await expect("account 2 adds a save owned by account 1", SIDE_DOOR,
    { method: "POST", headers: sideDoor(T2), body: { name: "planted", state: {}, user_id: me1.user.id } }, 403);

  console.log("\nAfter the attacks:");
  await expect("account 1's save is unchanged", `${API}/saves/${id}`, { headers: bearer(T1) }, 200,
    (json) => (json?.name === "Attacker test target" ? null : `name is now ${JSON.stringify(json?.name)}`));
  await expect("account 1 deletes it (clean up)", `${API}/saves/${id}`, { method: "DELETE", headers: bearer(T1) }, 200);
}

console.log(failures === 0 ? "\nALL PASSED" : `\n${failures} FAILED`);
process.exitCode = failures === 0 ? 0 : 1;

import { useState } from "react";
import { supabase } from "../services/supabase";

// Sign up and log in with email and password (Supabase Auth).
// Only shown while nobody is logged in; the header shows who is logged in
// and has the Log out button.
//
// The password goes straight from this form to Supabase, never to our API.
// Supabase answers with a session; supabase-js saves it, and useAuth (in App)
// hears about it through onAuthStateChange, which hides this panel.
function AuthPanel() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { text, isError }

  // Runs one Supabase Auth call with the busy flag, and returns its result
  // (or null after showing a readable error).
  async function run(authCall) {
    setBusy(true);
    setMessage(null);
    const result = await authCall();
    setBusy(false);

    if (result.error) {
      setMessage({ text: describeAuthError(result.error), isError: true });
      return null;
    }
    return result;
  }

  function handleLogIn(event) {
    event.preventDefault(); // stay on the page instead of submitting the form
    run(() => supabase.auth.signInWithPassword({ email, password }));
  }

  async function handleSignUp() {
    const result = await run(() => supabase.auth.signUp({ email, password }));
    // With "Confirm email" turned on, sign up returns a user but no session yet.
    if (result && !result.data.session) {
      setMessage({ text: "Account created. Check your email to confirm it, then log in.", isError: false });
    }
  }

  return (
    <section id="account">
      <h2>Account</h2>
      <p>Log in to keep your saves in the cloud.</p>

      <form className="authForm" onSubmit={handleLogIn}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        <div className="authButtons">
          <button type="submit" disabled={busy}>Log in</button>
          <button
            type="button"
            disabled={busy || !email || password.length < 6}
            onClick={handleSignUp}
          >
            Sign up
          </button>
        </div>
      </form>

      {message && <p role={message.isError ? "alert" : "status"}>{message.text}</p>}
    </section>
  );
}

// Supabase's own messages are readable ("Invalid login credentials"), except
// when it can't be reached at all.
function describeAuthError(error) {
  if (error.name === "AuthRetryableFetchError" || error.message === "Failed to fetch") {
    return "Couldn't reach the login server. Check your internet connection and try again.";
  }
  return error.message;
}

export default AuthPanel;

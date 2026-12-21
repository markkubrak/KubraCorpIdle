import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";

// Who is logged in, kept up to date.
// Returns { session, user, checking }:
//   session  - Supabase's session (holds access_token, the token our API checks), or null
//   user     - session.user (id, email), or null
//   checking - true until the saved session has been looked up on page load
export function useAuth() {
  // undefined = not looked up yet; null = looked up, nobody logged in.
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    // 1. On load, restore the session supabase-js saved in localStorage.
    //    This is what keeps a player logged in after a refresh.
    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    // 2. Then stay in sync: log in, log out, and the automatic token refresh
    //    (about every hour) all arrive here, in this tab or another one.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    // Stop listening when the component using this hook goes away.
    return () => data.subscription.unsubscribe();
  }, []); // run once: the listener itself handles every later change

  return {
    session: session ?? null,
    user: session?.user ?? null,
    checking: session === undefined,
  };
}

import { useState } from "react";
import { supabase } from "../services/supabase";

// The page title, who is logged in (with Log out), and the section links.
// Logging in happens in the Account section (AuthPanel), which only shows
// while nobody is logged in.
function Header({ user, checking }) {
  const [logOutError, setLogOutError] = useState(null);

  async function handleLogOut() {
    setLogOutError(null);
    // supabase-js forgets the saved session, and useAuth hears about it through
    // onAuthStateChange, so the page switches back to "Not logged in" by itself.
    const { error } = await supabase.auth.signOut();
    if (error) setLogOutError("Couldn't log out. Please try again.");
  }

  return (
    <header>
      <h1>Kubra Corp Idle!</h1>
      <p>It's resource gathering time, baby</p>

      <div className="whoIsLoggedIn">
        {checking ? (
          <p role="status">Checking login…</p>
        ) : user ? (
          <>
            <p>
              Logged in as <strong>{user.email}</strong>
            </p>
            <button type="button" className="smallButton" onClick={handleLogOut}>
              Log out
            </button>
          </>
        ) : (
          <p>Not logged in</p>
        )}
        {logOutError && <p role="alert">{logOutError}</p>}
      </div>

      <nav aria-label="Main navigation">
        <ul>
          {!checking && !user && <li><a href="#account">Log in</a></li>}
          <li><a href="#mainCharacter">Main</a></li>
          <li><a href="#inventory">Inventory</a></li>
          <li><a href="#shop">Shop</a></li>
          <li><a href="#skills">Skills</a></li>
          <li><a href="#bestiary">Bestiary</a></li>
          {user && <li><a href="#cloudSaves">Cloud saves</a></li>}
          <li><a href="#settings">Settings</a></li>
        </ul>
      </nav>
    </header>
  );
}

export default Header;

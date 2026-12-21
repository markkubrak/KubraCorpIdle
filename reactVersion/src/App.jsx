import { useReducer, useState } from "react";
import { gameReducer } from "./state/gameReducer";
import { loadGame } from "./state/saveGame";
import { useGameLoop } from "./hooks/useGameLoop";
import { useAutosave } from "./hooks/useAutosave";
import { useAuth } from "./hooks/useAuth";
import Header from "./components/Header";
import AuthPanel from "./components/AuthPanel";
import AwayReport from "./components/AwayReport";
import StatusPanel from "./components/StatusPanel";
import Inventory from "./components/Inventory";
import Shop from "./components/Shop";
import SkillList from "./components/SkillList";
import Bestiary from "./components/Bestiary";
import CloudSaves from "./components/CloudSaves";
import SettingsPanel from "./components/SettingsPanel";
import Footer from "./components/Footer";
import "./App.css";

function App() {
  // loadGame runs once, on first render, to build the starting state.
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame);

  // A developer switch that breaks the Bestiary's API address on purpose, so
  // the error state can be demonstrated. It is not part of the saved game.
  const [simulateFailure, setSimulateFailure] = useState(false);

  useGameLoop(dispatch);
  useAutosave(state);

  // Who is logged in (Supabase Auth). Restored on load, kept in sync after.
  const { user, checking } = useAuth();

  return (
    <>
      <Header user={user} checking={checking} />

      <main>
        {/* The login form, only while nobody is logged in. */}
        {!checking && !user && <AuthPanel />}
        <AwayReport
          report={state.report}
          onDismiss={() => dispatch({ type: "dismissReport" })}
        />
        <StatusPanel
          state={state}
          onStart={(actionId) => dispatch({ type: "start", actionId, now: Date.now() })}
          onStop={() => dispatch({ type: "stop", now: Date.now() })}
        />
        <Inventory inventory={state.inventory} />
        <Shop
          inventory={state.inventory}
          onSell={(itemId, quantity) => dispatch({ type: "sell", itemId, quantity })}
        />
        <SkillList xp={state.xp} />
        <Bestiary simulateFailure={simulateFailure} />
        {/* Logged-in players only. key: a different player gets a fresh panel. */}
        {user && (
          <CloudSaves
            key={user.id}
            state={state}
            onLoad={(loaded) => dispatch({ type: "load", state: loaded, now: Date.now() })}
          />
        )}
        <SettingsPanel
          state={state}
          simulateFailure={simulateFailure}
          onSimulateFailureChange={setSimulateFailure}
          onReset={() => dispatch({ type: "reset" })}
          onImport={(imported) => dispatch({ type: "load", state: imported, now: Date.now() })}
        />
      </main>

      <Footer />
    </>
  );
}

export default App;

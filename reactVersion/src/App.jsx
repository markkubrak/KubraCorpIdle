import { useReducer } from "react";
import { gameReducer } from "./state/gameReducer";
import { loadGame } from "./state/saveGame";
import { useGameLoop } from "./hooks/useGameLoop";
import { useAutosave } from "./hooks/useAutosave";
import Header from "./components/Header";
import AwayReport from "./components/AwayReport";
import StatusPanel from "./components/StatusPanel";
import Inventory from "./components/Inventory";
import Shop from "./components/Shop";
import SkillList from "./components/SkillList";
import SettingsPanel from "./components/SettingsPanel";
import Footer from "./components/Footer";
import "./App.css";

function App() {
  // loadGame runs once, on first render, to build the starting state.
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame);

  useGameLoop(dispatch);
  useAutosave(state);

  return (
    <>
      <Header />

      <main>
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
        <SettingsPanel
          state={state}
          onReset={() => dispatch({ type: "reset" })}
          onImport={(imported) => dispatch({ type: "load", state: imported, now: Date.now() })}
        />
      </main>

      <Footer />
    </>
  );
}

export default App;

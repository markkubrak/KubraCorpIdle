import { useState } from "react";
import { actions, skills } from "../data/gameData";
import { canPerform } from "../engine/actions";

function StatusPanel({ state, onStart, onStop }) {
  // Which action the dropdown is set to. Separate from `state.activeAction`,
  // which is the action that is actually running.
  const [selected, setSelected] = useState(Object.keys(actions)[0]);

  const active = state.activeAction ? actions[state.activeAction] : null;
  const running = state.activeAction === selected;
  const percent = active
    ? Math.min(100, Math.floor((state.progressMs / active.durationMs) * 100))
    : 0;

  let buttonLabel = "Start";
  if (running) buttonLabel = "Stop";
  else if (active) buttonLabel = "Switch";

  return (
    <section id="mainCharacter">
      <h2>Current Status</h2>
      <p>Gold: <span>{state.gold.toLocaleString()}</span></p>
      <p>Doing: <span>{active ? active.label : "Nothing"}</span></p>

      <label htmlFor="actionSelect">Choose an action:</label>

      <select
        id="actionSelect"
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
      >
        {Object.entries(actions).map(([id, action]) => (
          <option key={id} value={id} disabled={!canPerform(state, id)}>
            {action.label} ({skills[action.skill].label} {action.levelReq})
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={!running && !canPerform(state, selected)}
        onClick={() => (running ? onStop() : onStart(selected))}
      >
        {buttonLabel}
      </button>

      {active && (
        <div
          className="progressBar"
          role="progressbar"
          aria-label={active.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className="progressFill" style={{ width: `${percent}%` }} />
        </div>
      )}
    </section>
  );
}

export default StatusPanel;

import { useState } from "react";
import { actions, skills } from "../data/gameData";
import { canPerform } from "../engine/actions";

function StatusPanel({ state, onPerform }) {
  // Which action the dropdown is set to. Separate from `state.gathering`,
  // which is the last action actually performed.
  const [selected, setSelected] = useState(Object.keys(actions)[0]);

  const current = state.gathering ? actions[state.gathering].label : "Nothing";

  return (
    <section id="mainCharacter">
      <h2>Current Status</h2>
      <p>Gold: <span>{state.gold.toLocaleString()}</span></p>
      <p>Doing: <span>{current}</span></p>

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
        disabled={!canPerform(state, selected)}
        onClick={() => onPerform(selected)}
      >
        Generate
      </button>
    </section>
  );
}

export default StatusPanel;

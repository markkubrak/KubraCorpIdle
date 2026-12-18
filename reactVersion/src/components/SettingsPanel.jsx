import { useRef, useState } from "react";
import { parseSave, serializeSave } from "../state/saveGame";

const MAX_IMPORT_BYTES = 1_000_000;

function SettingsPanel({ state, onReset, onImport, simulateFailure, onSimulateFailureChange }) {
  const fileInput = useRef(null);

  // A destructive action waiting for the player to confirm:
  // { message, confirmLabel, run } or null.
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState("");

  function handleExport() {
    const json = serializeSave(state, Date.now(), 2);
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));

    const link = document.createElement("a");
    link.href = url;
    link.download = `kubraCorpIdle-save-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);

    setPending(null);
    setNotice("Save exported.");
  }

  async function handleFileChosen(event) {
    const file = event.target.files[0];
    event.target.value = ""; // lets the player pick the same file again later
    if (!file) return;

    setPending(null);

    let imported = null;
    if (file.size <= MAX_IMPORT_BYTES) {
      try {
        imported = parseSave(await file.text());
      } catch {
        imported = null;
      }
    }

    if (!imported) {
      setNotice("That file isn't a valid save, so nothing was changed.");
      return;
    }

    setNotice("");
    setPending({
      message: "Replace your current progress with this save?",
      confirmLabel: "Yes, import",
      run: () => {
        onImport(imported);
        setNotice("Save imported.");
      },
    });
  }

  function handleResetClick() {
    setNotice("");
    setPending({
      message: "Reset all progress? This can't be undone.",
      confirmLabel: "Yes, reset",
      run: () => {
        onReset();
        setNotice("Progress reset.");
      },
    });
  }

  function handleConfirm() {
    pending.run();
    setPending(null);
  }

  return (
    <section id="settings">
      <h2>Settings</h2>

      <div className="settingsActions">
        <button type="button" onClick={handleExport}>Export save</button>
        <button type="button" onClick={() => fileInput.current.click()}>Import save</button>
        <button type="button" className="dangerButton" onClick={handleResetClick}>
          Reset progress
        </button>

        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChosen}
          hidden
        />
      </div>

      {pending && (
        <div className="confirmBar" role="group" aria-label="Confirm action">
          <p>{pending.message}</p>
          <button type="button" className="dangerButton" onClick={handleConfirm}>
            {pending.confirmLabel}
          </button>
          <button type="button" onClick={() => setPending(null)}>Cancel</button>
        </div>
      )}

      {notice && <p role="status">{notice}</p>}

      <h3>Developer</h3>
      <label className="devToggle">
        <input
          type="checkbox"
          checked={simulateFailure}
          onChange={(event) => onSimulateFailureChange(event.target.checked)}
        />
        Simulate network failure (the Bestiary requests a broken address)
      </label>
    </section>
  );
}

export default SettingsPanel;

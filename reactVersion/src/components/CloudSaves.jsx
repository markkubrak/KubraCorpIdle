import { useState } from "react";
import { useCloudSaves } from "../hooks/useCloudSaves";
import { createSave, deleteSave, getSave, updateSave } from "../services/savesApi";
import { parseCloudState, savedState } from "../state/saveGame";
import Loading from "./Loading";
import FetchError from "./FetchError";

const NAME_MAX = 50; // the API and the database allow 1 to 50 characters

// Cloud saves: only shown to logged-in players (App renders it only when
// someone is logged in). Saves go to our API, which stores them per player,
// so they follow you to another browser or computer.
function CloudSaves({ state, onLoad }) {
  const { saves, loading, error, reload } = useCloudSaves();

  const [name, setName] = useState("My save");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { text, isError }

  // An action waiting for the player to confirm: { kind, save } or null.
  const [pending, setPending] = useState(null);

  // Runs one API call with the busy flag, then shows success or the error.
  async function run(task, successText) {
    setBusy(true);
    setNotice(null);
    try {
      await task();
      setNotice({ text: successText, isError: false });
    } catch (taskError) {
      setNotice({ text: taskError.message, isError: true });
    } finally {
      setBusy(false);
    }
  }

  function handleSaveNew(event) {
    event.preventDefault(); // stay on the page instead of submitting the form
    const trimmed = name.trim();
    run(async () => {
      await createSave(trimmed, savedState(state));
      reload();
    }, `Saved "${trimmed}" to the cloud.`);
  }

  // Confirmed actions run here, in the latest render, so "Overwrite" saves
  // the progress as it is now, not as it was when the button was clicked.
  function handleConfirm() {
    const { kind, save } = pending;
    setPending(null);

    if (kind === "load") {
      run(async () => {
        const full = await getSave(save.id);
        const loaded = parseCloudState(full.state);
        if (!loaded) throw new Error("That cloud save isn't a valid save, so nothing was changed.");
        onLoad(loaded);
      }, `Loaded "${save.name}".`);
    } else if (kind === "overwrite") {
      run(async () => {
        await updateSave(save.id, { state: savedState(state) });
        reload();
      }, `Overwrote "${save.name}" with your current progress.`);
    } else if (kind === "delete") {
      run(async () => {
        await deleteSave(save.id);
        reload();
      }, `Deleted "${save.name}".`);
    }
  }

  const confirmText = pending && {
    load: { message: `Replace your current progress with "${pending.save.name}"?`, label: "Yes, load" },
    overwrite: { message: `Overwrite "${pending.save.name}" with your current progress?`, label: "Yes, overwrite" },
    delete: { message: `Delete "${pending.save.name}"? This can't be undone.`, label: "Yes, delete" },
  }[pending.kind];

  return (
    <section id="cloudSaves">
      <h2>Cloud saves</h2>
      <p>Only you can see these. They are stored on our server, so they follow you to any browser.</p>

      <form className="cloudSaveForm" onSubmit={handleSaveNew}>
        <label>
          Save name
          <input
            type="text"
            required
            maxLength={NAME_MAX}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button type="submit" disabled={busy || !name.trim()}>Save to cloud</button>
      </form>

      {pending && (
        <div className="confirmBar" role="group" aria-label="Confirm action">
          <p>{confirmText.message}</p>
          <button type="button" className="dangerButton" onClick={handleConfirm}>
            {confirmText.label}
          </button>
          <button type="button" onClick={() => setPending(null)}>Cancel</button>
        </div>
      )}

      {notice && <p role={notice.isError ? "alert" : "status"}>{notice.text}</p>}

      {error && <FetchError what="your cloud saves" message={error} onRetry={reload} />}

      {saves === null ? (
        loading && <Loading message="Loading your cloud saves…" />
      ) : saves.length === 0 ? (
        <p>No cloud saves yet.</p>
      ) : (
        <ul className="cloudList" aria-busy={loading}>
          {saves.map((save) => (
            <li key={save.id}>
              <div>
                <strong>{save.name}</strong>
                <span className="cloudDate">Saved {new Date(save.updated_at).toLocaleString()}</span>
              </div>
              <div className="cloudButtons">
                <button type="button" disabled={busy} onClick={() => setPending({ kind: "load", save })}>
                  Load
                </button>
                <button type="button" disabled={busy} onClick={() => setPending({ kind: "overwrite", save })}>
                  Overwrite
                </button>
                <button
                  type="button"
                  className="dangerButton"
                  disabled={busy}
                  onClick={() => setPending({ kind: "delete", save })}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default CloudSaves;

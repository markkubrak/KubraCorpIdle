import { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { BROKEN_MONSTERS_URL, MONSTERS_URL } from "../data/dndApi";
import FetchError from "./FetchError";
import Loading from "./Loading";
import MonsterDetail from "./MonsterDetail";

function Bestiary({ simulateFailure }) {
  // The setting swaps in a broken address; changing the url makes useFetch run again.
  const baseUrl = simulateFailure ? BROKEN_MONSTERS_URL : MONSTERS_URL;

  // One request for the whole list of names (about 330 monsters).
  const list = useFetch(baseUrl);

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null); // a monster index such as "goblin"

  // Filtering happens on the list already in memory, so typing never sends a
  // request and no debounce is needed.
  const query = search.trim().toLowerCase();
  const monsters = list.data
    ? list.data.results.filter((monster) => monster.name.toLowerCase().includes(query))
    : [];

  return (
    <section id="bestiary">
      <h2>Bestiary</h2>
      <p>Look up the monsters that roam beyond the woods. Data from the D&amp;D 5e API.</p>

      <div className="bestiaryLayout">
        <div className="bestiaryList">
          <label htmlFor="monsterSearch">Search by name</label>
          <input
            id="monsterSearch"
            type="search"
            placeholder="e.g. goblin"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {list.loading && <Loading message="Loading monsters…" />}

          {list.error && (
            <FetchError what="the monster list" message={list.error} onRetry={list.retry} />
          )}

          {list.data && (
            <>
              <p className="bestiaryCount" role="status">
                Showing {monsters.length} of {list.data.count} monsters
              </p>

              {monsters.length === 0 ? (
                <p>No monsters match "{search}".</p>
              ) : (
                <ul>
                  {monsters.map((monster) => (
                    <li key={monster.index}>
                      <button
                        type="button"
                        aria-pressed={monster.index === selected}
                        onClick={() => setSelected(monster.index)}
                      >
                        {monster.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <MonsterDetail url={selected ? `${baseUrl}/${selected}` : null} />
      </div>
    </section>
  );
}

export default Bestiary;

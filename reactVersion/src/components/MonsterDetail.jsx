import { useFetch } from "../hooks/useFetch";
import { DND_API_ORIGIN } from "../data/dndApi";
import FetchError from "./FetchError";
import Loading from "./Loading";

const ABILITIES = [
  ["STR", "strength"],
  ["DEX", "dexterity"],
  ["CON", "constitution"],
  ["INT", "intelligence"],
  ["WIS", "wisdom"],
  ["CHA", "charisma"],
];

// Challenge ratings below 1 are written as fractions in D&D.
const FRACTIONS = { 0.125: "1/8", 0.25: "1/4", 0.5: "1/2" };

// Shows one monster. A second, separate fetch runs each time `url` changes.
function MonsterDetail({ url }) {
  const { data: monster, loading, error, retry } = useFetch(url);

  return (
    <div className="monsterDetail">
      {!url && <p>Pick a monster from the list to see its stats.</p>}

      {loading && <Loading message="Loading monster…" />}

      {error && <FetchError what="this monster" message={error} onRetry={retry} />}

      {monster && (
        <article>
          <h3>{monster.name}</h3>
          <p className="monsterType">
            {monster.size} {monster.type}, {monster.alignment}
          </p>

          {monster.image && (
            <img src={`${DND_API_ORIGIN}${monster.image}`} alt={monster.name} width="240" />
          )}

          <dl className="monsterStats">
            <dt>Armor Class</dt>
            <dd>{monster.armor_class[0]?.value ?? "?"}</dd>
            <dt>Hit Points</dt>
            <dd>{monster.hit_points} ({monster.hit_dice})</dd>
            <dt>Speed</dt>
            <dd>{Object.entries(monster.speed).map(([kind, value]) => `${kind} ${value}`).join(", ")}</dd>
            <dt>Challenge</dt>
            <dd>
              {FRACTIONS[monster.challenge_rating] ?? monster.challenge_rating} ({monster.xp} XP)
            </dd>
          </dl>

          <ul className="abilityScores">
            {ABILITIES.map(([label, key]) => (
              <li key={key}>
                <span>{label}</span>
                {monster[key]}
              </li>
            ))}
          </ul>

          {monster.actions?.length > 0 && (
            <>
              <h4>Actions</h4>
              {monster.actions.map((action) => (
                <p key={action.name}>
                  <strong>{action.name}.</strong> {action.desc}
                </p>
              ))}
            </>
          )}
        </article>
      )}
    </div>
  );
}

export default MonsterDetail;

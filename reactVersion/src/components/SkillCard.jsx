import { levelFromXp, xpToNextLevel } from "../engine/levels";

function SkillCard({ label, flavor, xp }) {
  const toNext = xpToNextLevel(xp);

  return (
    <article className="skillCard">
      <h3>{label}: <span>{levelFromXp(xp)}</span></h3>
      <p>XP: <span>{xp.toLocaleString()}</span></p>
      <p>{toNext === 0 ? "Max level" : `Next level in ${toNext.toLocaleString()} XP`}</p>
      <p>{flavor}</p>
    </article>
  );
}

export default SkillCard;

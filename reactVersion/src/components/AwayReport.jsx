import { items, skills } from "../data/gameData";
import { OFFLINE_CAP_MS } from "../data/balance";

function formatDuration(ms) {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

// "While you were away" card. Shows nothing when there is no report.
function AwayReport({ report, onDismiss }) {
  if (!report) return null;

  return (
    <section id="awayReport" role="status">
      <h2>While you were away ({formatDuration(report.elapsedMs)})</h2>
      {report.capped && <p>Progress is capped at {OFFLINE_CAP_MS / 3600000} hours.</p>}

      <ul>
        {Object.entries(report.items).map(([id, amount]) => (
          <li key={id}>+{amount.toLocaleString()} {items[id].label}</li>
        ))}
        {Object.entries(report.xp).map(([id, amount]) => (
          <li key={id}>+{amount.toLocaleString()} {skills[id].label} XP</li>
        ))}
        {Object.entries(report.levelUps).map(([id, { from, to }]) => (
          <li key={id}>{skills[id].label} level {from} → {to}</li>
        ))}
      </ul>

      <button type="button" onClick={onDismiss}>Nice</button>
    </section>
  );
}

export default AwayReport;

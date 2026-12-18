import { items } from "../data/gameData";
import ItemCard from "./ItemCard";

function Inventory({ inventory }) {
  // Only show items the player actually owns.
  const owned = Object.entries(items).filter(([id]) => inventory[id] > 0);

  return (
    <section id="inventory">
      <h2>Inventory</h2>

      {owned.length === 0 ? (
        <p>Nothing yet. Pick an action above and press the start button to begin grinding.</p>
      ) : (
        <div className="inventoryGrid">
          {owned.map(([id, item]) => (
            <ItemCard key={id} label={item.label} amount={inventory[id]} />
          ))}
        </div>
      )}
    </section>
  );
}

export default Inventory;

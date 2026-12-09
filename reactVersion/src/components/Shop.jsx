import { items } from "../data/gameData";
import ShopRow from "./ShopRow";

function Shop({ inventory, onSell }) {
  // Only items the player owns can be sold.
  const owned = Object.entries(items).filter(([id]) => inventory[id] > 0);

  return (
    <section id="shop">
      <h2>Shop</h2>

      {owned.length === 0 ? (
        <p>Nothing to sell yet. Gather some items first.</p>
      ) : (
        <ul className="shopList">
          {owned.map(([id, item]) => (
            <ShopRow
              key={id}
              label={item.label}
              owned={inventory[id]}
              price={item.sellPrice}
              onSell={(quantity) => onSell(id, quantity)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export default Shop;

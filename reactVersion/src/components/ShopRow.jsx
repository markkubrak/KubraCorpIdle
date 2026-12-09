import { useState } from "react";

// One item the player can sell. Each row keeps its own quantity in state, so
// typing in one row never affects another.
function ShopRow({ label, owned, price, onSell }) {
  // Kept as text so the field can be empty or half-typed while editing.
  const [quantity, setQuantity] = useState("1");

  const amount = Number(quantity);
  const valid = Number.isInteger(amount) && amount >= 1 && amount <= owned;

  return (
    <li className="shopRow">
      <span className="shopName">{label}</span>
      <span>Owned: {owned.toLocaleString()}</span>
      <span>{price} gold each</span>

      <input
        type="number"
        min="1"
        max={owned}
        value={quantity}
        onChange={(event) => setQuantity(event.target.value)}
        aria-label={`Quantity of ${label} to sell`}
      />

      <button type="button" disabled={!valid} onClick={() => onSell(amount)}>
        {valid ? `Sell (${(amount * price).toLocaleString()} gold)` : "Sell"}
      </button>
      <button type="button" onClick={() => onSell(owned)}>
        Sell all ({(owned * price).toLocaleString()} gold)
      </button>
    </li>
  );
}

export default ShopRow;

function ItemCard({ label, amount }) {
  return (
    <article className="itemCard">
      <h3>{label}</h3>
      <p>Amount: <span>{amount.toLocaleString()}</span></p>
    </article>
  );
}

export default ItemCard;

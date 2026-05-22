type SummaryCardsProps = {
  totals: {
    products: number;
    warehouses: number;
    families: number;
    labels: number;
    stock: number;
  };
};

export function SummaryCards({ totals }: SummaryCardsProps) {
  const cards = [
    { label: "Productos", value: totals.products },
    { label: "Bodegas", value: totals.warehouses },
    { label: "Familias", value: totals.families },
    { label: "Etiquetas", value: totals.labels },
    { label: "Stock total", value: totals.stock }
  ];

  return (
    <section className="summary-grid">
      {cards.map((card) => (
        <article key={card.label} className="summary-card">
          <span>{card.label}</span>
          <strong>{card.value}</strong>
        </article>
      ))}
    </section>
  );
}

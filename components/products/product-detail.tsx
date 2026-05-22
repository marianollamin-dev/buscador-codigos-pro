import { formatDate } from "@/lib/utils";
import type { ProductRow } from "@/types";

type ProductDetailProps = {
  product: ProductRow | null;
};

export function ProductDetail({ product }: ProductDetailProps) {
  return (
    <aside className="detail-card">
      <h2>Detalle de producto</h2>

      {!product ? (
        <p className="muted">Selecciona un producto para ver el detalle completo.</p>
      ) : (
        <div className="detail-list">
          <div>
            <span>Codigo</span>
            <strong>{product.code}</strong>
          </div>
          <div>
            <span>Descripcion</span>
            <strong>{product.description}</strong>
          </div>
          <div>
            <span>Familia</span>
            <strong>{product.family?.name ?? "-"}</strong>
          </div>
          <div>
            <span>EAN13</span>
            <strong>{product.ean13 ?? "-"}</strong>
          </div>
          <div>
            <span>DUN14</span>
            <strong>{product.dun14 ?? "-"}</strong>
          </div>
          <div>
            <span>Creado</span>
            <strong>{formatDate(product.createdAt)}</strong>
          </div>
          <div>
            <span>Actualizado</span>
            <strong>{formatDate(product.updatedAt)}</strong>
          </div>

          <div className="detail-list__inventory">
            <span>Inventario</span>
            {product.inventory.length ? (
              product.inventory.map((item) => (
                <article key={item.id} className="inventory-chip">
                  <strong>{item.warehouse.name}</strong>
                  <span>{item.location?.code ?? "Sin localizador"}</span>
                  <span>Stock: {item.stock}</span>
                </article>
              ))
            ) : (
              <strong>Sin inventario registrado</strong>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

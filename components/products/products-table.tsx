import { formatDate } from "@/lib/utils";
import type { ProductRow } from "@/types";

type ProductsTableProps = {
  products: ProductRow[];
  loading: boolean;
  onSelect: (product: ProductRow) => void;
  onEdit: (product: ProductRow) => void;
  onDelete: (product: ProductRow) => void;
  onGenerateLabel: (product: ProductRow) => void;
};

export function ProductsTable({
  products,
  loading,
  onSelect,
  onEdit,
  onDelete,
  onGenerateLabel
}: ProductsTableProps) {
  return (
    <div className="table-card">
      <div className="table-card__header">
        <div>
          <h2>Catalogo de productos</h2>
          <p>Busqueda en tiempo real, filtros y acciones directas.</p>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Codigo</th>
              <th>Descripcion</th>
              <th>Familia</th>
              <th>Bodega</th>
              <th>Localizador</th>
              <th>Stock</th>
              <th>EAN13</th>
              <th>DUN14</th>
              <th>Actualizado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} className="table__empty">
                  Cargando productos...
                </td>
              </tr>
            ) : null}

            {!loading && !products.length ? (
              <tr>
                <td colSpan={10} className="table__empty">
                  No hay productos que coincidan con la busqueda actual.
                </td>
              </tr>
            ) : null}

            {!loading
              ? products.map((product) => {
                  const mainInventory = product.inventory[0];
                  return (
                    <tr key={product.id}>
                      <td>{product.code}</td>
                      <td>
                        <button className="link-btn" onClick={() => onSelect(product)} type="button">
                          {product.description}
                        </button>
                      </td>
                      <td>{product.family?.name ?? "-"}</td>
                      <td>{mainInventory?.warehouse.name ?? "-"}</td>
                      <td>{mainInventory?.location?.code ?? "-"}</td>
                      <td>{mainInventory?.stock ?? 0}</td>
                      <td>{product.ean13 ?? "-"}</td>
                      <td>{product.dun14 ?? "-"}</td>
                      <td>{formatDate(product.updatedAt)}</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn--small" onClick={() => onEdit(product)} type="button">
                            Editar
                          </button>
                          <button className="btn btn--small" onClick={() => onGenerateLabel(product)} type="button">
                            Etiqueta
                          </button>
                          <button
                            className="btn btn--small btn--danger"
                            onClick={() => onDelete(product)}
                            type="button"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

import type { OptionItem, ProductRow } from "@/types";

type ProductFormValues = {
  code: string;
  description: string;
  unitsPerPackage: number;
  familyId: string;
  familyName: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  locationId: string;
  locationCode: string;
  locationName: string;
  stock: number;
  ean13: string;
  dun14: string;
};

type ProductFormModalProps = {
  open: boolean;
  product: ProductRow | null;
  families: OptionItem[];
  warehouses: OptionItem[];
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => Promise<void>;
};

const emptyValues: ProductFormValues = {
  code: "",
  description: "",
  unitsPerPackage: 0,
  familyId: "",
  familyName: "",
  warehouseId: "",
  warehouseCode: "",
  warehouseName: "",
  locationId: "",
  locationCode: "",
  locationName: "",
  stock: 0,
  ean13: "",
  dun14: ""
};

export function ProductFormModal({
  open,
  product,
  families,
  warehouses,
  onClose,
  onSubmit
}: ProductFormModalProps) {
  const [values, setValues] = useState<ProductFormValues>(emptyValues);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const inventory = product?.inventory[0];
    setValues(
      product
        ? {
            code: product.code,
            description: product.description,
            unitsPerPackage: product.unitsPerPackage ?? 0,
            familyId: product.family?.id ?? "",
            familyName: product.family?.name ?? "",
            warehouseId: inventory?.warehouse.id ?? "",
            warehouseCode: inventory?.warehouse.code ?? "",
            warehouseName: inventory?.warehouse.name ?? "",
            locationId: inventory?.location?.id ?? "",
            locationCode: inventory?.location?.code ?? "",
            locationName: inventory?.location?.name ?? "",
            stock: inventory?.stock ?? 0,
            ean13: product.ean13 ?? "",
            dun14: product.dun14 ?? ""
          }
        : emptyValues
    );
  }, [open, product]);

  if (!open) return null;

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await onSubmit(values);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal">
        <div className="modal__header">
          <div>
            <h2>{product ? "Editar producto" : "Nuevo producto"}</h2>
            <p>Completa codigo, familia, inventario y etiquetas de barras.</p>
          </div>
          <button className="btn btn--ghost" onClick={onClose} type="button">
            Cerrar
          </button>
        </div>

        <div className="form-grid">
          <label>
            Codigo
            <input
              className="input"
              value={values.code}
              onChange={(e) => setValues((current) => ({ ...current, code: e.target.value }))}
            />
          </label>
          <label>
            Descripcion
            <input
              className="input"
              value={values.description}
              onChange={(e) => setValues((current) => ({ ...current, description: e.target.value }))}
            />
          </label>
          <label>
            Unidades empaque
            <input
              className="input"
              type="number"
              value={values.unitsPerPackage}
              onChange={(e) =>
                setValues((current) => ({ ...current, unitsPerPackage: Number(e.target.value) }))
              }
            />
          </label>
          <label>
            Familia
            <select
              className="input"
              value={values.familyId}
              onChange={(e) => {
                const family = families.find((item) => item.id === e.target.value);
                setValues((current) => ({
                  ...current,
                  familyId: e.target.value,
                  familyName: family?.name ?? current.familyName
                }));
              }}
            >
              <option value="">Seleccionar familia</option>
              {families.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nueva familia opcional
            <input
              className="input"
              value={values.familyName}
              onChange={(e) => setValues((current) => ({ ...current, familyName: e.target.value }))}
            />
          </label>
          <label>
            Bodega
            <select
              className="input"
              value={values.warehouseId}
              onChange={(e) => {
                const warehouse = warehouses.find((item) => item.id === e.target.value);
                setValues((current) => ({
                  ...current,
                  warehouseId: e.target.value,
                  warehouseCode: warehouse?.code ?? current.warehouseCode,
                  warehouseName: warehouse?.name ?? current.warehouseName
                }));
              }}
            >
              <option value="">Seleccionar bodega</option>
              {warehouses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code ? `${item.code} · ${item.name}` : item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nueva bodega opcional
            <input
              className="input"
              value={values.warehouseName}
              onChange={(e) => setValues((current) => ({ ...current, warehouseName: e.target.value }))}
            />
          </label>
          <label>
            Localizador
            <input
              className="input"
              value={values.locationCode}
              onChange={(e) => setValues((current) => ({ ...current, locationCode: e.target.value }))}
            />
          </label>
          <label>
            Nombre localizador
            <input
              className="input"
              value={values.locationName}
              onChange={(e) => setValues((current) => ({ ...current, locationName: e.target.value }))}
            />
          </label>
          <label>
            Stock
            <input
              className="input"
              type="number"
              value={values.stock}
              onChange={(e) => setValues((current) => ({ ...current, stock: Number(e.target.value) }))}
            />
          </label>
          <label>
            EAN13
            <input
              className="input"
              value={values.ean13}
              onChange={(e) => setValues((current) => ({ ...current, ean13: e.target.value }))}
            />
          </label>
          <label>
            DUN14
            <input
              className="input"
              value={values.dun14}
              onChange={(e) => setValues((current) => ({ ...current, dun14: e.target.value }))}
            />
          </label>
        </div>

        <div className="modal__footer">
          <button className="btn btn--ghost" onClick={onClose} type="button">
            Cancelar
          </button>
          <button className="btn btn--primary" disabled={submitting} onClick={handleSubmit} type="button">
            {submitting ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

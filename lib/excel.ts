import * as XLSX from "xlsx";

import { safeString, toInt } from "@/lib/utils";

export type ImportedProductRow = {
  code: string;
  description: string;
  unitsPerPackage: number;
  familyName: string;
  warehouseCode: string;
  warehouseName: string;
  locationCode: string;
  locationName: string;
  stock: number;
  ean13: string;
  dun14: string;
};

function normalizeHeader(label: string) {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function pick(row: Record<string, unknown>, aliases: string[]) {
  for (const alias of aliases) {
    const value = row[alias];
    if (value !== undefined && value !== null && String(value).trim()) return String(value).trim();
  }
  return "";
}

export function parseProductsWorkbook(buffer: ArrayBuffer) {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) throw new Error("El archivo no contiene hojas.");

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], {
    defval: ""
  });

  return rawRows
    .map((row) => {
      const normalized = Object.fromEntries(
        Object.entries(row).map(([key, value]) => [normalizeHeader(key), value])
      );

      return {
        code: pick(normalized, ["codigo", "code", "articulo"]),
        description: pick(normalized, ["descripcion", "description", "detalle", "descripciondearticulo"]),
        unitsPerPackage: toInt(
          normalized.unidadesempaque ?? normalized.unidades ?? normalized.empaque ?? normalized.unidadespaquete,
          0
        ),
        familyName: pick(normalized, ["familia", "family"]),
        warehouseCode: pick(normalized, ["bodega", "warehouse", "warehousecode"]),
        warehouseName: pick(normalized, ["bodeganombre", "warehousename"]),
        locationCode: pick(normalized, ["localizador", "location", "locationcode", "localizadorprimer"]),
        locationName: pick(normalized, ["localizadornombre", "locationname"]),
        stock: toInt(normalized.stock ?? normalized.existencias ?? normalized.cantidad ?? normalized.unidadesempaque, 0),
        ean13: pick(normalized, ["ean13", "ean", "codigobarraunidad", "codigobarraea"]),
        dun14: pick(normalized, ["dun14", "dun", "codigobarracaja", "columnaboxcaja"])
      } satisfies ImportedProductRow;
    })
    .filter((row) => row.code && row.description);
}

export function buildProductsWorkbook(rows: Array<Record<string, unknown>>) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Productos");
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
}

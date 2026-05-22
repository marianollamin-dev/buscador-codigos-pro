import { NextResponse } from "next/server";

import { parseProductsWorkbook } from "@/lib/excel";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Debes enviar un archivo Excel." }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const rows = parseProductsWorkbook(buffer);

    for (const row of rows) {
      const family = row.familyName
        ? await prisma.family.upsert({
            where: { name: row.familyName },
            update: {},
            create: { name: row.familyName }
          })
        : null;

      const resolvedWarehouseCode =
        row.warehouseCode ||
        (row.locationCode ? "PRIMER" : "") ||
        (row.warehouseName ? row.warehouseName.toUpperCase().replace(/\s+/g, "_") : "");
      const resolvedWarehouseName = row.warehouseName || (row.locationCode ? "PRIMER" : row.warehouseCode);

      const warehouse =
        resolvedWarehouseCode || resolvedWarehouseName
          ? await prisma.warehouse.upsert({
              where: { code: resolvedWarehouseCode || resolvedWarehouseName.toUpperCase().replace(/\s+/g, "_") },
              update: { name: resolvedWarehouseName || resolvedWarehouseCode },
              create: {
                code: resolvedWarehouseCode || resolvedWarehouseName.toUpperCase().replace(/\s+/g, "_"),
                name: resolvedWarehouseName || resolvedWarehouseCode
              }
            })
          : null;

      const location =
        warehouse && row.locationCode
          ? await prisma.location.upsert({
              where: {
                warehouseId_code: {
                  warehouseId: warehouse.id,
                  code: row.locationCode
                }
              },
              update: { name: row.locationName || row.locationCode },
              create: {
                warehouseId: warehouse.id,
                code: row.locationCode,
                name: row.locationName || row.locationCode
              }
            })
          : null;

      const product = await prisma.product.upsert({
        where: { code: row.code },
        update: {
          description: row.description,
          unitsPerPackage: row.unitsPerPackage || null,
          ean13: row.ean13 || null,
          dun14: row.dun14 || null,
          familyId: family?.id ?? null
        },
        create: {
          code: row.code,
          description: row.description,
          unitsPerPackage: row.unitsPerPackage || null,
          ean13: row.ean13 || null,
          dun14: row.dun14 || null,
          familyId: family?.id ?? null
        }
      });

      if (warehouse) {
        const existingInventory = await prisma.inventory.findFirst({
          where: {
            productId: product.id,
            warehouseId: warehouse.id,
            locationId: location?.id ?? null
          }
        });

        const previousQty = existingInventory?.stock ?? 0;
        const inventory = existingInventory
          ? await prisma.inventory.update({
              where: { id: existingInventory.id },
              data: { stock: row.stock }
            })
          : await prisma.inventory.create({
              data: {
                productId: product.id,
                warehouseId: warehouse.id,
                locationId: location?.id ?? null,
                stock: row.stock
              }
            });

        await prisma.inventoryMovement.create({
          data: {
            inventoryId: inventory.id,
            type: "import",
            quantity: row.stock - previousQty,
            previousQty,
            nextQty: row.stock,
            note: `Importado desde ${file.name}`
          }
        });
      }
    }

    return NextResponse.json({ imported: rows.length });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo importar el Excel." },
      { status: 400 }
    );
  }
}

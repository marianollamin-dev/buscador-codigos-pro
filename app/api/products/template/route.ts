import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { productTemplateBulkSchema } from "@/lib/validators";

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { code: "asc" },
    include: {
      inventory: {
        include: {
          warehouse: true,
          location: true
        },
        orderBy: { updatedAt: "desc" },
        take: 1
      }
    }
  });

  const rows = products.map((product) => ({
    id: product.id,
    code: product.code,
    description: product.description,
    unitsPerPackage: product.unitsPerPackage ?? 0,
    ean13: product.ean13 ?? "",
    dun14: product.dun14 ?? "",
    warehouseCode: product.inventory[0]?.warehouse.code ?? "PRIMER",
    warehouseName: product.inventory[0]?.warehouse.name ?? "PRIMER",
    locationCode: product.inventory[0]?.location?.code ?? ""
  }));

  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  try {
    const payload = productTemplateBulkSchema.parse(await request.json());

    const primerWarehouse = await prisma.warehouse.upsert({
      where: { code: "PRIMER" },
      update: { name: "PRIMER" },
      create: { code: "PRIMER", name: "PRIMER" }
    });

    const savedRows = await prisma.$transaction(async (tx) => {
      const results = [];

      for (const row of payload.rows) {
        const warehouseCode = row.warehouseCode?.trim() || "PRIMER";
        const warehouseName = row.warehouseName?.trim() || warehouseCode;

        const warehouse = warehouseCode === "PRIMER" && warehouseName === "PRIMER"
          ? primerWarehouse
          : await tx.warehouse.upsert({
              where: { code: warehouseCode },
              update: { name: warehouseName },
              create: { code: warehouseCode, name: warehouseName }
            });

        const location = row.locationCode?.trim()
          ? await tx.location.upsert({
              where: {
                warehouseId_code: {
                  warehouseId: warehouse.id,
                  code: row.locationCode.trim()
                }
              },
              update: {
                name: row.locationCode.trim()
              },
              create: {
                warehouseId: warehouse.id,
                code: row.locationCode.trim(),
                name: row.locationCode.trim()
              }
            })
          : null;

        const product = await tx.product.upsert({
          where: { code: row.code.trim() },
          update: {
            description: row.description.trim(),
            unitsPerPackage: row.unitsPerPackage || 0,
            ean13: row.ean13?.trim() || null,
            dun14: row.dun14?.trim() || null
          },
          create: {
            code: row.code.trim(),
            description: row.description.trim(),
            unitsPerPackage: row.unitsPerPackage || 0,
            ean13: row.ean13?.trim() || null,
            dun14: row.dun14?.trim() || null
          }
        });

        const existingInventory = await tx.inventory.findFirst({
          where: {
            productId: product.id,
            warehouseId: warehouse.id,
            locationId: location?.id ?? null
          }
        });

        if (!existingInventory) {
          await tx.inventory.create({
            data: {
              productId: product.id,
              warehouseId: warehouse.id,
              locationId: location?.id ?? null,
              stock: row.unitsPerPackage || 0
            }
          });
        } else if ((row.unitsPerPackage || 0) !== existingInventory.stock) {
          await tx.inventory.update({
            where: { id: existingInventory.id },
            data: { stock: row.unitsPerPackage || 0 }
          });
        }

        results.push(product);
      }

      return results;
    });

    return NextResponse.json({ saved: savedRows.length });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo guardar la plantilla." },
      { status: 400 }
    );
  }
}

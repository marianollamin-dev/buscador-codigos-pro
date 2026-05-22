import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { safeString } from "@/lib/utils";
import { productInputSchema } from "@/lib/validators";

async function upsertReferenceData(payload: {
  familyId?: string | null;
  familyName?: string | null;
  warehouseId?: string | null;
  warehouseCode?: string | null;
  warehouseName?: string | null;
  locationId?: string | null;
  locationCode?: string | null;
  locationName?: string | null;
}) {
  let familyId = payload.familyId ?? null;
  if (!familyId && safeString(payload.familyName)) {
    const family = await prisma.family.upsert({
      where: { name: safeString(payload.familyName) },
      update: {},
      create: { name: safeString(payload.familyName) }
    });
    familyId = family.id;
  }

  let warehouseId = payload.warehouseId ?? null;
  if (!warehouseId && safeString(payload.warehouseCode) && safeString(payload.warehouseName)) {
    const warehouse = await prisma.warehouse.upsert({
      where: { code: safeString(payload.warehouseCode) },
      update: { name: safeString(payload.warehouseName) },
      create: {
        code: safeString(payload.warehouseCode),
        name: safeString(payload.warehouseName)
      }
    });
    warehouseId = warehouse.id;
  }

  let locationId = payload.locationId ?? null;
  if (!locationId && warehouseId && safeString(payload.locationCode)) {
    const location = await prisma.location.upsert({
      where: {
        warehouseId_code: {
          warehouseId,
          code: safeString(payload.locationCode)
        }
      },
      update: {
        name: safeString(payload.locationName) || safeString(payload.locationCode)
      },
      create: {
        warehouseId,
        code: safeString(payload.locationCode),
        name: safeString(payload.locationName) || safeString(payload.locationCode)
      }
    });
    locationId = location.id;
  }

  return { familyId, warehouseId, locationId };
}

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      family: true,
      inventory: {
        include: {
          warehouse: true,
          location: true,
          movements: { orderBy: { createdAt: "desc" }, take: 20 }
        }
      },
      labels: {
        orderBy: { createdAt: "desc" },
        take: 20
      }
    }
  });

  if (!product) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }

  return NextResponse.json(product);
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const payload = productInputSchema.parse(await request.json());
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { inventory: true }
    });

    if (!existing) {
      return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
    }

    const refs = await upsertReferenceData(payload);

    const product = await prisma.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id },
        data: {
          code: payload.code,
          description: payload.description,
          unitsPerPackage: payload.unitsPerPackage || null,
          ean13: payload.ean13 || null,
          dun14: payload.dun14 || null,
          familyId: refs.familyId
        }
      });

      if (refs.warehouseId) {
        const currentInventory = existing.inventory[0];
        let inventoryId = currentInventory?.id;
        let previousQty = currentInventory?.stock ?? 0;

        if (!currentInventory) {
          const createdInventory = await tx.inventory.create({
            data: {
              productId: id,
              warehouseId: refs.warehouseId,
              locationId: refs.locationId,
              stock: payload.stock
            }
          });
          inventoryId = createdInventory.id;
        } else {
          await tx.inventory.update({
            where: { id: currentInventory.id },
            data: {
              warehouseId: refs.warehouseId,
              locationId: refs.locationId,
              stock: payload.stock
            }
          });
        }

        if (inventoryId && previousQty !== payload.stock) {
          await tx.inventoryMovement.create({
            data: {
              inventoryId,
              type: "adjustment",
              quantity: payload.stock - previousQty,
              previousQty,
              nextQty: payload.stock,
              note: "Actualizacion manual desde formulario"
            }
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id: updatedProduct.id },
        include: {
          family: true,
          inventory: {
            include: {
              warehouse: true,
              location: true
            }
          }
        }
      });
    });

    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo actualizar el producto." },
      { status: 400 }
    );
  }
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }

  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

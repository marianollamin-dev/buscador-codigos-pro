import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { normalizeText, safeString } from "@/lib/utils";
import { productInputSchema } from "@/lib/validators";

async function resolveFamily(input: { familyId?: string | null; familyName?: string | null }) {
  if (input.familyId) return input.familyId;
  if (!safeString(input.familyName)) return null;

  const family = await prisma.family.upsert({
    where: { name: safeString(input.familyName) },
    update: {},
    create: { name: safeString(input.familyName) }
  });

  return family.id;
}

async function resolveWarehouse(input: {
  warehouseId?: string | null;
  warehouseCode?: string | null;
  warehouseName?: string | null;
}) {
  if (input.warehouseId) return input.warehouseId;
  const code =
    safeString(input.warehouseCode) || normalizeText(safeString(input.warehouseName || "PRIMER")).toUpperCase();
  const name = safeString(input.warehouseName) || safeString(input.warehouseCode) || "PRIMER";
  if (!code || !name) return null;

  const warehouse = await prisma.warehouse.upsert({
    where: { code },
    update: { name },
    create: { code, name }
  });

  return warehouse.id;
}

async function resolveLocation(input: {
  locationId?: string | null;
  locationCode?: string | null;
  locationName?: string | null;
  warehouseId?: string | null;
}) {
  if (input.locationId) return input.locationId;
  if (!input.warehouseId || !safeString(input.locationCode)) return null;

  const location = await prisma.location.upsert({
    where: {
      warehouseId_code: {
        warehouseId: input.warehouseId,
        code: safeString(input.locationCode)
      }
    },
    update: {
      name: safeString(input.locationName) || safeString(input.locationCode)
    },
    create: {
      warehouseId: input.warehouseId,
      code: safeString(input.locationCode),
      name: safeString(input.locationName) || safeString(input.locationCode)
    }
  });

  return location.id;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim();
  const warehouseId = searchParams.get("warehouseId");
  const familyId = searchParams.get("familyId");

  const where: Prisma.ProductWhereInput = {
    ...(familyId ? { familyId } : {}),
    ...(search
      ? {
          OR: [
            { code: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { ean13: { contains: search, mode: "insensitive" } },
            { dun14: { contains: search, mode: "insensitive" } },
            {
              inventory: {
                some: {
                  location: {
                    code: { contains: search, mode: "insensitive" }
                  }
                }
              }
            }
          ]
        }
      : {}),
    ...(warehouseId
      ? {
          inventory: {
            some: {
              warehouseId
            }
          }
        }
      : {})
  };

  const products = await prisma.product.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }, { code: "asc" }],
    include: {
      family: true,
      inventory: {
        include: {
          warehouse: true,
          location: true
        },
        orderBy: { updatedAt: "desc" }
      }
    }
  });

  return NextResponse.json(products);
}

export async function POST(request: Request) {
  try {
    const payload = productInputSchema.parse(await request.json());
    const familyId = await resolveFamily(payload);
    const warehouseId = await resolveWarehouse(payload);
    const locationId = await resolveLocation({ ...payload, warehouseId });

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          code: payload.code,
          description: payload.description,
          unitsPerPackage: payload.unitsPerPackage || null,
          ean13: payload.ean13 || null,
          dun14: payload.dun14 || null,
          familyId
        }
      });

      if (warehouseId) {
        const inventory = await tx.inventory.create({
          data: {
            productId: product.id,
            warehouseId,
            locationId,
            stock: payload.stock
          }
        });

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inventory.id,
            type: "create",
            quantity: payload.stock,
            previousQty: 0,
            nextQty: payload.stock,
            note: "Creacion de producto"
          }
        });
      }

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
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

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo crear el producto." },
      { status: 400 }
    );
  }
}

import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { buildProductsWorkbook } from "@/lib/excel";
import { prisma } from "@/lib/prisma";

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
            { dun14: { contains: search, mode: "insensitive" } }
          ]
        }
      : {}),
    ...(warehouseId
      ? {
          inventory: {
            some: { warehouseId }
          }
        }
      : {})
  };

  const products = await prisma.product.findMany({
    where,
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

  const rows = products.map((product) => {
    const inventory = product.inventory[0];
    return {
      Artículo: product.code,
      "Descripción de Artículo": product.description,
      "Unidades Empaque": product.unitsPerPackage ?? 0,
      Codigo_Barra_EA: product.ean13 ?? "",
      "Columna_BOX CAJA": product.dun14 ?? "",
      Localizador_PRIMER: inventory?.location?.code ?? "",
      Bodega: inventory?.warehouse.code ?? "",
      "Nombre Bodega": inventory?.warehouse.name ?? "",
      Stock: inventory?.stock ?? 0,
      fecha_creacion: product.createdAt,
      fecha_actualizacion: product.updatedAt
    };
  });

  const file = buildProductsWorkbook(rows);

  return new NextResponse(file, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="productos.xlsx"'
    }
  });
}

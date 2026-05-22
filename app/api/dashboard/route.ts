import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET() {
  const [products, warehouses, families, labels, stockAggregate, lowStock, latestMovements] =
    await Promise.all([
      prisma.product.count(),
      prisma.warehouse.count(),
      prisma.family.count(),
      prisma.label.count(),
      prisma.inventory.aggregate({ _sum: { stock: true } }),
      prisma.inventory.findMany({
        where: { stock: { lte: 5 } },
        orderBy: { stock: "asc" },
        take: 5,
        include: {
          product: { select: { code: true, description: true } },
          warehouse: { select: { name: true } }
        }
      }),
      prisma.inventoryMovement.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          inventory: {
            include: {
              product: { select: { code: true, description: true } },
              warehouse: { select: { name: true } }
            }
          }
        }
      })
    ]);

  return NextResponse.json({
    totals: {
      products,
      warehouses,
      families,
      labels,
      stock: stockAggregate._sum.stock ?? 0
    },
    lowStock,
    latestMovements
  });
}

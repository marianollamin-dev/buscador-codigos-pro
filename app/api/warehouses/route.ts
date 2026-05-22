import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { warehouseInputSchema } from "@/lib/validators";

export async function GET() {
  const warehouses = await prisma.warehouse.findMany({
    orderBy: { name: "asc" }
  });

  return NextResponse.json(warehouses);
}

export async function POST(request: Request) {
  try {
    const payload = warehouseInputSchema.parse(await request.json());
    const warehouse = await prisma.warehouse.upsert({
      where: { code: payload.code },
      update: {
        name: payload.name,
        description: payload.description ?? null
      },
      create: {
        code: payload.code,
        name: payload.name,
        description: payload.description ?? null
      }
    });

    return NextResponse.json(warehouse, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo crear la bodega." },
      { status: 400 }
    );
  }
}

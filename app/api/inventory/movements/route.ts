import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { movementInputSchema } from "@/lib/validators";

export async function GET() {
  const movements = await prisma.inventoryMovement.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      inventory: {
        include: {
          product: true,
          warehouse: true,
          location: true
        }
      },
      user: true
    }
  });

  return NextResponse.json(movements);
}

export async function POST(request: Request) {
  try {
    const payload = movementInputSchema.parse(await request.json());

    const inventory = await prisma.inventory.findUnique({
      where: { id: payload.inventoryId }
    });

    if (!inventory) {
      return NextResponse.json({ error: "Inventario no encontrado." }, { status: 404 });
    }

    const nextQty = inventory.stock + payload.quantity;
    if (nextQty < 0) {
      return NextResponse.json({ error: "El stock no puede quedar negativo." }, { status: 400 });
    }

    const [updatedInventory, movement] = await prisma.$transaction([
      prisma.inventory.update({
        where: { id: inventory.id },
        data: { stock: nextQty }
      }),
      prisma.inventoryMovement.create({
        data: {
          inventoryId: inventory.id,
          userId: payload.userId ?? null,
          type: payload.type,
          quantity: payload.quantity,
          previousQty: inventory.stock,
          nextQty,
          note: payload.note ?? null
        }
      })
    ]);

    return NextResponse.json({ inventory: updatedInventory, movement }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo registrar el movimiento." },
      { status: 400 }
    );
  }
}

import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET() {
  const inventory = await prisma.inventory.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      product: true,
      warehouse: true,
      location: true
    }
  });

  return NextResponse.json(inventory);
}

import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const label = await prisma.label.findUnique({
    where: { id },
    include: {
      product: true,
      user: true
    }
  });

  if (!label) {
    return NextResponse.json({ error: "Etiqueta no encontrada." }, { status: 404 });
  }

  return NextResponse.json(label);
}

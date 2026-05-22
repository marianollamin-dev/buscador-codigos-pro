import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { familyInputSchema } from "@/lib/validators";

export async function GET() {
  const families = await prisma.family.findMany({
    orderBy: { name: "asc" }
  });

  return NextResponse.json(families);
}

export async function POST(request: Request) {
  try {
    const payload = familyInputSchema.parse(await request.json());
    const family = await prisma.family.upsert({
      where: { name: payload.name },
      update: { description: payload.description ?? null },
      create: {
        name: payload.name,
        description: payload.description ?? null
      }
    });

    return NextResponse.json(family, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo crear la familia." },
      { status: 400 }
    );
  }
}

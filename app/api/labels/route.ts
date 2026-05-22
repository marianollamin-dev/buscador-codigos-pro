import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

function buildPrintHtml({
  code,
  description,
  ean13,
  dun14,
  family,
  warehouse,
  location
}: {
  code: string;
  description: string;
  ean13?: string | null;
  dun14?: string | null;
  family?: string | null;
  warehouse?: string | null;
  location?: string | null;
}) {
  return `
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Etiqueta ${code}</title>
        <style>
          body{font-family:Segoe UI,Tahoma,sans-serif;background:#081424;color:#eef5ff;padding:24px}
          .label{max-width:420px;border:1px solid rgba(181,210,255,.2);border-radius:18px;padding:24px;background:linear-gradient(180deg,#0a1f39,#122949);box-shadow:0 20px 40px rgba(0,0,0,.3)}
          .eyebrow{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#8fb7ff}
          h1{margin:8px 0 12px;font-size:22px}
          p{margin:6px 0}
          .bar{margin-top:18px;padding:16px;border-radius:14px;background:#071427;border:1px dashed rgba(181,210,255,.24)}
          .code{font-size:18px;font-weight:700;letter-spacing:.14em}
        </style>
      </head>
      <body onload="window.print()">
        <section class="label">
          <div class="eyebrow">Etiqueta generada</div>
          <h1>${description}</h1>
          <p><strong>Codigo:</strong> ${code}</p>
          <p><strong>Familia:</strong> ${family ?? "-"}</p>
          <p><strong>Bodega:</strong> ${warehouse ?? "-"}</p>
          <p><strong>Localizador:</strong> ${location ?? "-"}</p>
          <div class="bar">
            <p><strong>EAN13:</strong> ${ean13 ?? "-"}</p>
            <div class="code">${ean13 ?? "-"}</div>
          </div>
          <div class="bar">
            <p><strong>DUN14:</strong> ${dun14 ?? "-"}</p>
            <div class="code">${dun14 ?? "-"}</div>
          </div>
        </section>
      </body>
    </html>
  `;
}

export async function GET() {
  const labels = await prisma.label.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      product: true
    }
  });

  return NextResponse.json(labels);
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { productId?: string; quantity?: number; userId?: string };
    if (!payload.productId) {
      return NextResponse.json({ error: "productId es obligatorio." }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: payload.productId },
      include: {
        family: true,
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

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
    }

    const mainInventory = product.inventory[0];
    const label = await prisma.label.create({
      data: {
        productId: product.id,
        userId: payload.userId ?? null,
        quantity: payload.quantity ?? 1,
        warehouseId: mainInventory?.warehouseId ?? null,
        locationId: mainInventory?.locationId ?? null,
        printedAt: new Date()
      }
    });

    return NextResponse.json({
      label,
      printHtml: buildPrintHtml({
        code: product.code,
        description: product.description,
        ean13: product.ean13,
        dun14: product.dun14,
        family: product.family?.name,
        warehouse: mainInventory?.warehouse.name,
        location: mainInventory?.location?.code
      })
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo generar la etiqueta." },
      { status: 400 }
    );
  }
}

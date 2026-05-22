import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const family = await prisma.family.upsert({
    where: { name: "Pinturas" },
    update: {},
    create: { name: "Pinturas", description: "Familia inicial de ejemplo." }
  });

  const warehouse = await prisma.warehouse.upsert({
    where: { code: "CENTRAL" },
    update: {},
    create: { code: "CENTRAL", name: "Bodega Central", description: "Bodega principal." }
  });

  const location = await prisma.location.upsert({
    where: { warehouseId_code: { warehouseId: warehouse.id, code: "A-01-01" } },
    update: {},
    create: {
      warehouseId: warehouse.id,
      code: "A-01-01",
      name: "Pasillo A / Nivel 1 / Posicion 1"
    }
  });

  const product = await prisma.product.upsert({
    where: { code: "Y11001C000140" },
    update: {},
    create: {
      code: "Y11001C000140",
      description: "BAC AMARILLO REY G25",
      ean13: "1003577720844",
      dun14: "10035777208448",
      familyId: family.id
    }
  });

  const existingInventory = await prisma.inventory.findFirst({
    where: {
      productId: product.id,
      warehouseId: warehouse.id,
      locationId: location.id
    }
  });

  const inventory = existingInventory
    ? await prisma.inventory.update({
        where: { id: existingInventory.id },
        data: { stock: 24 }
      })
    : await prisma.inventory.create({
        data: {
          productId: product.id,
          warehouseId: warehouse.id,
          locationId: location.id,
          stock: 24
        }
      });

  await prisma.inventoryMovement.create({
    data: {
      inventoryId: inventory.id,
      type: "seed",
      quantity: 24,
      previousQty: 0,
      nextQty: 24,
      note: "Carga inicial de demostracion"
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

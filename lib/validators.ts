import { z } from "zod";

export const productInputSchema = z.object({
  code: z.string().min(1, "El codigo es obligatorio."),
  description: z.string().min(1, "La descripcion es obligatoria."),
  unitsPerPackage: z.coerce.number().int().min(0).default(0),
  familyId: z.string().optional().nullable(),
  familyName: z.string().optional().nullable(),
  warehouseId: z.string().optional().nullable(),
  warehouseCode: z.string().optional().nullable(),
  warehouseName: z.string().optional().nullable(),
  locationId: z.string().optional().nullable(),
  locationCode: z.string().optional().nullable(),
  locationName: z.string().optional().nullable(),
  stock: z.coerce.number().int().min(0).default(0),
  ean13: z.string().optional().nullable(),
  dun14: z.string().optional().nullable()
});

export const productTemplateRowSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(1),
  description: z.string().min(1),
  unitsPerPackage: z.coerce.number().int().min(0).default(0),
  ean13: z.string().optional().nullable(),
  dun14: z.string().optional().nullable(),
  locationCode: z.string().optional().nullable(),
  warehouseCode: z.string().optional().nullable(),
  warehouseName: z.string().optional().nullable()
});

export const productTemplateBulkSchema = z.object({
  rows: z.array(productTemplateRowSchema).min(1)
});

export const movementInputSchema = z.object({
  inventoryId: z.string().min(1),
  type: z.string().min(1),
  quantity: z.coerce.number().int(),
  note: z.string().optional().nullable(),
  userId: z.string().optional().nullable()
});

export const familyInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().nullable()
});

export const warehouseInputSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional().nullable()
});

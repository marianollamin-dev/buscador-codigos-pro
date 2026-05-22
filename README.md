# Buscador de Codigos Pro HTSDB

Proyecto completo para evolucionar el HTML original a una arquitectura moderna con `Next.js`, `App Router`, `Prisma` y `PostgreSQL`.

## Que incluye

- `users`, `products`, `warehouses`, `families`, `locations`, `inventory`, `labels`
- Historial de movimientos con tabla `InventoryMovement`
- CRUD de productos
- Busqueda en tiempo real
- Filtros por bodega y familia
- Detalle de producto
- Generacion e impresion de etiquetas
- Importacion desde Excel
- Exportacion a Excel
- API routes separadas para productos, bodegas, familias, inventario, etiquetas y dashboard
- Tema oscuro inspirado en el HTML original
- Diseño responsive con sidebar, topbar, cards y tabla profesional

## Stack

- `Next.js 15`
- `React 19`
- `TypeScript`
- `Prisma`
- `PostgreSQL`
- `xlsx`
- `zod`

## Instalacion

1. Instala dependencias:

```bash
npm install
```

2. Copia variables de entorno:

```bash
cp .env.example .env
```

3. Ajusta `DATABASE_URL` a tu servidor PostgreSQL.

4. Genera Prisma Client:

```bash
npm run prisma:generate
```

5. Crea la base de datos y migra:

```bash
npm run prisma:migrate -- --name init
```

6. Carga datos de ejemplo:

```bash
npm run prisma:seed
```

7. Levanta el proyecto:

```bash
npm run dev
```

## Publicacion en internet con Vercel

Esta app puede publicarse de forma fija en Vercel.

### Requisitos

- Cuenta en `Vercel`
- Base de datos `PostgreSQL` remota
- Variable `DATABASE_URL` configurada en Vercel

### Recomendado para produccion

1. Sube este proyecto a un repositorio GitHub.
2. Importa el repositorio en Vercel.
3. En Vercel, agrega `DATABASE_URL` en `Settings > Environment Variables`.
4. Despliega el proyecto.

### Notas tecnicas

- El script `postinstall` ejecuta `prisma generate`.
- El archivo `vercel.json` usa `npm run vercel-build`.
- `vercel-build` ejecuta:

```bash
prisma generate && prisma migrate deploy && next build
```

Esto deja Prisma listo y aplica migraciones pendientes antes de construir la app.

## Estructura

```text
app/
  api/
    dashboard/
    families/
    inventory/
    labels/
    products/
    warehouses/
  layout.tsx
  page.tsx
components/
  dashboard/
  layout/
  products/
lib/
prisma/
types/
```

## Formato esperado para importar Excel

La primera hoja puede tener columnas como estas:

- `codigo`
- `descripcion`
- `familia`
- `bodega`
- `bodega_nombre`
- `localizador`
- `localizador_nombre`
- `stock`
- `ean13`
- `dun14`

El importador tolera algunos alias comunes como `articulo`, `detalle`, `warehouse`, `location`, `ean` o `dun`.

## Rutas API principales

- `GET/POST /api/products`
- `GET/PUT/DELETE /api/products/:id`
- `POST /api/products/import`
- `GET /api/products/export`
- `GET/POST /api/warehouses`
- `GET/POST /api/families`
- `GET /api/inventory`
- `GET/POST /api/inventory/movements`
- `GET/POST /api/labels`
- `GET /api/dashboard`

## Nota sobre el HTML original

El archivo legado `buscador_codigos_pro HTML.html` se conserva en la carpeta como referencia funcional y visual. Esta nueva version lo reemplaza con backend real, persistencia en PostgreSQL y una estructura mantenible.

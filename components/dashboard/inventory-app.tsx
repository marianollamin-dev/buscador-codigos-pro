"use client";

import { useEffect, useMemo, useState } from "react";

import { formatDate, normalizeText } from "@/lib/utils";
import type { ProductRow } from "@/types";

type TemplateRow = {
  rowKey: string;
  id?: string;
  code: string;
  description: string;
  unitsPerPackage: number;
  ean13: string;
  dun14: string;
  warehouseCode: string;
  warehouseName: string;
  locationCode: string;
};

const STORAGE_KEY = "buscador-codigos-pro-recent-searches";

function createRowKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `row-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createEmptyTemplateRow(): TemplateRow {
  return {
    rowKey: createRowKey(),
    code: "",
    description: "",
    unitsPerPackage: 0,
    ean13: "",
    dun14: "",
    warehouseCode: "PRIMER",
    warehouseName: "PRIMER",
    locationCode: ""
  };
}

function warehouseName(product: ProductRow) {
  return product.inventory[0]?.warehouse.name ?? "Sin bodega";
}

function locationCode(product: ProductRow) {
  return product.inventory[0]?.location?.code ?? "Sin localizador";
}

function totalStock(product: ProductRow) {
  return product.inventory.reduce((total, item) => total + item.stock, 0);
}

function rankProduct(product: ProductRow, query: string) {
  if (!query) return 0;

  const code = normalizeText(product.code);
  const description = normalizeText(product.description);
  const ean = normalizeText(product.ean13 ?? "");
  const dun = normalizeText(product.dun14 ?? "");
  const location = normalizeText(locationCode(product));

  if (code === query || ean === query || dun === query) return 100;
  if (code.startsWith(query)) return 84;
  if (ean.startsWith(query) || dun.startsWith(query)) return 80;
  if (description.startsWith(query)) return 74;
  if (location.startsWith(query)) return 70;

  const values = [code, description, ean, dun, location];
  let score = 0;
  for (const value of values) {
    if (value.includes(query)) {
      score = Math.max(score, 48 - Math.max(0, value.indexOf(query)));
    }
  }
  return score;
}

export function InventoryApp() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [templateRows, setTemplateRows] = useState<TemplateRow[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [templateFilter, setTemplateFilter] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [excelVisible, setExcelVisible] = useState(false);
  const [excelKey, setExcelKey] = useState("");
  const [excelKeyError, setExcelKeyError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setRecentSearches(JSON.parse(saved) as string[]);
      }
    } catch {
      setRecentSearches([]);
    }
  }, []);

  useEffect(() => {
    void Promise.all([loadProducts(), loadTemplateRows()]);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [message]);

  const rankedProducts = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    if (!normalizedQuery) {
      return [];
    }

    return products
      .map((product) => ({ product, score: rankProduct(product, normalizedQuery) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.product.code.localeCompare(b.product.code))
      .slice(0, 18)
      .map((item) => item.product);
  }, [products, query]);

  const highlightedProduct = useMemo(() => {
    if (!query.trim()) {
      return null;
    }

    if (selectedId) {
      return rankedProducts.find((product) => product.id === selectedId)
        ?? rankedProducts[0]
        ?? null;
    }
    return rankedProducts[0] ?? null;
  }, [query, rankedProducts, selectedId]);

  useEffect(() => {
    if (highlightedProduct) {
      setSelectedId(highlightedProduct.id);
    }
  }, [highlightedProduct?.id]);

  const filteredTemplateRows = useMemo(() => {
    const filter = normalizeText(templateFilter);
    if (!filter) return templateRows;
    return templateRows.filter((row) =>
      [row.code, row.description, row.ean13, row.dun14, row.locationCode].some((value) =>
        normalizeText(value).includes(filter)
      )
    );
  }, [templateRows, templateFilter]);

  async function loadProducts() {
    setLoading(true);
    try {
      const response = await fetch("/api/products");
      const data = (await response.json()) as ProductRow[];
      setProducts(data);
    } finally {
      setLoading(false);
    }
  }

  async function loadTemplateRows() {
    const response = await fetch("/api/products/template");
    const data = (await response.json()) as Omit<TemplateRow, "rowKey">[];
    setTemplateRows(data.map((row) => ({ ...row, rowKey: row.id ?? createRowKey() })));
  }

  function saveRecentSearch(value: string) {
    const clean = value.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((item) => normalizeText(item) !== normalizeText(clean))].slice(0, 8);
    setRecentSearches(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function clearSearch() {
    setQuery("");
    setSelectedId(null);
  }

  async function copyMainResult() {
    if (!highlightedProduct) return;
    const text = [
      `Codigo: ${highlightedProduct.code}`,
      `Descripcion: ${highlightedProduct.description}`,
      `EAN: ${highlightedProduct.ean13 ?? "-"}`,
      `DUN: ${highlightedProduct.dun14 ?? "-"}`,
      `Localizador: ${locationCode(highlightedProduct)}`,
      `Bodega: ${warehouseName(highlightedProduct)}`,
      `Stock: ${totalStock(highlightedProduct)}`,
      `Unidades Empaque: ${highlightedProduct.unitsPerPackage ?? 0}`
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setMessage("Resultado copiado.");
    } catch {
      setMessage("No se pudo copiar automaticamente.");
    }
  }

  function updateTemplateRow(rowKey: string, patch: Partial<TemplateRow>) {
    setTemplateRows((current) => current.map((row) => (row.rowKey === rowKey ? { ...row, ...patch } : row)));
  }

  function addTemplateRow() {
    const newRow = createEmptyTemplateRow();
    setTemplateFilter("");
    setTemplateRows((current) => [newRow, ...current]);
    setMessage("Fila nueva lista para editar.");

    window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>(`[data-row-key="${newRow.rowKey}"] input`);
      input?.focus();
    }, 60);
  }

  async function saveTemplateRows() {
    setSavingTemplate(true);
    try {
      const rows = templateRows
        .filter((row) => row.code.trim() && row.description.trim())
        .map(({ rowKey, ...row }) => row);

      if (!rows.length) {
        setMessage("Agrega al menos una fila valida antes de guardar.");
        return;
      }

      const response = await fetch("/api/products/template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows })
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setMessage(data.error || "No se pudieron guardar los cambios.");
        return;
      }

      setMessage("Excel guardado correctamente.");
      await Promise.all([loadProducts(), loadTemplateRows()]);
    } finally {
      setSavingTemplate(false);
    }
  }

  function unlockExcel() {
    if (excelKey === "5020") {
      setExcelVisible(true);
      setExcelKey("");
      setExcelKeyError("");
      return;
    }
    setExcelKeyError("Clave incorrecta.");
  }

  return (
    <div className="search-app">
      <div className="search-app__mesh" />

      <main className="lookup-shell">
        <section className="lookup-hero">
          <div className="lookup-brand">
            <div className="lookup-brand__mark">SHERWIN WILLIAMS.</div>
            <div className="lookup-brand__sub">PRODUCT LOOKUP SYSTEM</div>
          </div>

          <div className="lookup-hero__content">
            <span className="lookup-pill">BUSCADOR PRO</span>
            <h1>Consulta codigos, EAN, DUN, localizador o descripcion</h1>
            <p>Busqueda automatica sin errores de mayusculas o minusculas, con una presentacion profesional y enfocada en el uso real del trabajo.</p>
            <strong>CREADO PARA GESTION INTERNA</strong>
          </div>
        </section>

        <div className="lookup-ribbon">
          <span className="lookup-ribbon__gold" />
          <span className="lookup-ribbon__magenta" />
          <span className="lookup-ribbon__green" />
          <span className="lookup-ribbon__gold" />
          <span className="lookup-ribbon__magenta" />
          <span className="lookup-ribbon__green" />
        </div>

        <section className="lookup-search-panel">
          <div className="lookup-search-row">
            <div className="lookup-search-box">
              <input
                className="lookup-search-box__input"
                placeholder="Codigo, EAN, DUN o descripcion"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedId(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") saveRecentSearch(query);
                }}
              />
            </div>

            <button className="lookup-button lookup-button--primary" onClick={() => saveRecentSearch(query)} type="button">
              Buscar
            </button>
            <button className="lookup-button" onClick={clearSearch} type="button">
              Limpiar
            </button>
          </div>

          <div className="lookup-chip-row">
            <span className="lookup-chip">Registros activos: {products.length}</span>
            <span className="lookup-chip">Busqueda automatica</span>
            <span className="lookup-chip">Coincidencias visibles: {rankedProducts.length}</span>
          </div>

          {message ? <div className="lookup-notice">{message}</div> : null}
        </section>

        <section className="lookup-main-grid">
          <article className="lookup-panel lookup-panel--large">
            <div className="lookup-panel__head">
              <div>
                <h2>Resultado principal</h2>
                <p>Se prioriza coincidencia exacta. Si no existe, se muestra la mejor coincidencia relacionada.</p>
              </div>
              <span className="lookup-pill lookup-pill--small">CONSULTA</span>
            </div>

            {highlightedProduct ? (
              <div className="lookup-result">
                <div className="lookup-result__code">{highlightedProduct.code}</div>
                <div className="lookup-result__description">{highlightedProduct.description}</div>

                <div className="lookup-result__grid">
                  <div className="lookup-result__metric">
                    <span>EAN</span>
                    <strong>{highlightedProduct.ean13 ?? "-"}</strong>
                  </div>
                  <div className="lookup-result__metric">
                    <span>DUN</span>
                    <strong>{highlightedProduct.dun14 ?? "-"}</strong>
                  </div>
                  <div className="lookup-result__metric">
                    <span>Localizador</span>
                    <strong>{locationCode(highlightedProduct)}</strong>
                  </div>
                  <div className="lookup-result__metric">
                    <span>Unidades Empaque</span>
                    <strong>{highlightedProduct.unitsPerPackage ?? 0}</strong>
                  </div>
                </div>

                <div className="lookup-result__footer">
                  <span>Actualizado: {formatDate(highlightedProduct.updatedAt)}</span>
                  <button className="lookup-button" onClick={() => void copyMainResult()} type="button">
                    Copiar resultado
                  </button>
                </div>
              </div>
            ) : (
              <div className="lookup-empty">Todavia no hay resultado principal.</div>
            )}
          </article>

          <article className="lookup-panel">
            <div className="lookup-panel__head">
              <div>
                <h2>Sugerencias e historial</h2>
                <p>Al escribir, se listan codigos relacionados para consulta rapida.</p>
              </div>
              <span className="lookup-pill lookup-pill--small">APOYO RAPIDO</span>
            </div>

            <div className="lookup-suggestions">
              {rankedProducts.length ? (
                rankedProducts.map((product) => (
                  <button
                    key={product.id}
                    className={highlightedProduct?.id === product.id ? "lookup-suggestion lookup-suggestion--active" : "lookup-suggestion"}
                    onClick={() => {
                      setQuery(product.code);
                      setSelectedId(product.id);
                      saveRecentSearch(product.code);
                    }}
                    type="button"
                  >
                    <div className="lookup-suggestion__top">
                      <strong>{product.code}</strong>
                    </div>
                    <p>{product.description}</p>
                    <small>
                      {warehouseName(product)} · {locationCode(product)}
                    </small>
                  </button>
                ))
              ) : (
                <div className="lookup-empty">Todavia no hay sugerencias.</div>
              )}
            </div>

            <div className="lookup-history">
              <div className="lookup-history__head">
                <span className="lookup-pill lookup-pill--small">RECIENTES</span>
                <button
                  className="lookup-button lookup-button--small"
                  onClick={() => {
                    setRecentSearches([]);
                    window.localStorage.removeItem(STORAGE_KEY);
                  }}
                  type="button"
                >
                  Borrar recientes
                </button>
              </div>

              {recentSearches.length ? (
                recentSearches.map((item) => (
                  <button
                    key={item}
                    className="lookup-history__item"
                    onClick={() => {
                      setQuery(item);
                      setSelectedId(null);
                    }}
                    type="button"
                  >
                    <strong>{item}</strong>
                    <span>Haz clic para ejecutar esta busqueda.</span>
                  </button>
                ))
              ) : (
                <div className="lookup-empty lookup-empty--small">No hay busquedas recientes.</div>
              )}
            </div>
          </article>
        </section>

        <section className="lookup-editor">
          <div className="lookup-panel__head">
            <div>
              <h2>Editor de Excel</h2>
              <p>Edita la base dentro del mismo programa, agrega filas nuevas y guarda cambios en la base activa.</p>
            </div>
            <span className="lookup-pill lookup-pill--small">EDITOR</span>
          </div>

          {!excelVisible ? (
            <div className="lookup-lock">
              <div>
                <strong>Excel protegido</strong>
                <p>Ingresa la clave para abrir la plantilla interna.</p>
              </div>
              <div className="lookup-lock__form">
                <input
                  className="lookup-input"
                  type="password"
                  placeholder="Clave de acceso"
                  value={excelKey}
                  onChange={(event) => setExcelKey(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") unlockExcel();
                  }}
                />
                <button className="lookup-button lookup-button--primary" onClick={unlockExcel} type="button">
                  Mostrar Excel
                </button>
              </div>
              {excelKeyError ? <div className="lookup-notice lookup-notice--error">{excelKeyError}</div> : null}
            </div>
          ) : (
            <>
              <div className="lookup-editor__toolbar">
                <button className="lookup-button lookup-button--primary" onClick={() => setExcelVisible(false)} type="button">
                  Ocultar editor
                </button>
                <button className="lookup-button" disabled={savingTemplate} onClick={() => void saveTemplateRows()} type="button">
                  {savingTemplate ? "Guardando..." : "Guardar cambios"}
                </button>
                <button className="lookup-button" onClick={addTemplateRow} type="button">
                  Agregar fila
                </button>
                <input
                  className="lookup-input"
                  placeholder="Buscar codigo para editar o agregar mas codigos a la plantilla"
                  value={templateFilter}
                  onChange={(event) => setTemplateFilter(event.target.value)}
                />
              </div>

              <div className="lookup-table-wrap">
                <table className="lookup-table">
                  <thead>
                    <tr>
                      <th>Articulo</th>
                      <th>Descripcion de Articulo</th>
                      <th>Unidades Empaque</th>
                      <th>Codigo_Barra_EA</th>
                      <th>Columna_BOX CAJA</th>
                      <th>Localizador_PRIMER</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTemplateRows.length ? (
                      filteredTemplateRows.map((row) => (
                        <tr key={row.rowKey} data-row-key={row.rowKey}>
                          <td>
                            <input className="lookup-table__input" value={row.code} onChange={(event) => updateTemplateRow(row.rowKey, { code: event.target.value })} />
                          </td>
                          <td>
                            <input className="lookup-table__input" value={row.description} onChange={(event) => updateTemplateRow(row.rowKey, { description: event.target.value })} />
                          </td>
                          <td>
                            <input className="lookup-table__input" type="number" value={row.unitsPerPackage} onChange={(event) => updateTemplateRow(row.rowKey, { unitsPerPackage: Number(event.target.value) })} />
                          </td>
                          <td>
                            <input className="lookup-table__input" value={row.ean13} onChange={(event) => updateTemplateRow(row.rowKey, { ean13: event.target.value })} />
                          </td>
                          <td>
                            <input className="lookup-table__input" value={row.dun14} onChange={(event) => updateTemplateRow(row.rowKey, { dun14: event.target.value })} />
                          </td>
                          <td>
                            <input className="lookup-table__input" value={row.locationCode} onChange={(event) => updateTemplateRow(row.rowKey, { locationCode: event.target.value })} />
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="lookup-table__empty" colSpan={6}>
                          No hay filas visibles. Limpia el filtro o agrega una fila nueva.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

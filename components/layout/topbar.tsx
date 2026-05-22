"use client";

type TopbarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onCreate: () => void;
  onImport: () => void;
  onExport: () => void;
};

export function Topbar({ search, onSearchChange, onCreate, onImport, onExport }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar__search">
        <input
          aria-label="Buscar productos"
          className="input"
          placeholder="Buscar por codigo, descripcion, EAN13 o DUN14..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <div className="topbar__actions">
        <button className="btn btn--ghost" onClick={onImport} type="button">
          Importar Excel
        </button>
        <button className="btn btn--ghost" onClick={onExport} type="button">
          Exportar Excel
        </button>
        <button className="btn btn--primary" onClick={onCreate} type="button">
          Nuevo producto
        </button>
      </div>
    </header>
  );
}

"use client";

type SidebarProps = {
  activeSection: string;
  onChange: (section: string) => void;
};

const sections = [
  { id: "dashboard", label: "Dashboard" },
  { id: "products", label: "Productos" },
  { id: "inventory", label: "Inventario" },
  { id: "labels", label: "Etiquetas" }
];

export function Sidebar({ activeSection, onChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__eyebrow">HTSDB</span>
        <h1>Buscador Pro</h1>
        <p>Inventario oscuro, rapido y preparado para crecer.</p>
      </div>

      <nav className="sidebar__nav">
        {sections.map((section) => (
          <button
            key={section.id}
            className={activeSection === section.id ? "nav-btn nav-btn--active" : "nav-btn"}
            onClick={() => onChange(section.id)}
            type="button"
          >
            {section.label}
          </button>
        ))}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__card">
          <strong>Base nueva</strong>
          <span>Next.js + Prisma + PostgreSQL</span>
        </div>
      </div>
    </aside>
  );
}

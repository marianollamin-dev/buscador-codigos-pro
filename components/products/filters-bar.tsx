import type { OptionItem } from "@/types";

type FiltersBarProps = {
  warehouseId: string;
  familyId: string;
  warehouses: OptionItem[];
  families: OptionItem[];
  onWarehouseChange: (value: string) => void;
  onFamilyChange: (value: string) => void;
};

export function FiltersBar({
  warehouseId,
  familyId,
  warehouses,
  families,
  onWarehouseChange,
  onFamilyChange
}: FiltersBarProps) {
  return (
    <div className="filters-bar">
      <select className="input" value={warehouseId} onChange={(e) => onWarehouseChange(e.target.value)}>
        <option value="">Todas las bodegas</option>
        {warehouses.map((item) => (
          <option key={item.id} value={item.id}>
            {item.code ? `${item.code} · ${item.name}` : item.name}
          </option>
        ))}
      </select>

      <select className="input" value={familyId} onChange={(e) => onFamilyChange(e.target.value)}>
        <option value="">Todas las familias</option>
        {families.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </div>
  );
}

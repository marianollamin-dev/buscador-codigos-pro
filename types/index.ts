export type OptionItem = {
  id: string;
  name: string;
  code?: string;
};

export type ProductRow = {
  id: string;
  code: string;
  description: string;
  unitsPerPackage: number | null;
  ean13: string | null;
  dun14: string | null;
  createdAt: string;
  updatedAt: string;
  family: { id: string; name: string } | null;
  inventory: Array<{
    id: string;
    stock: number;
    warehouse: { id: string; code: string; name: string };
    location: { id: string; code: string; name: string } | null;
  }>;
};

export type DashboardSummary = {
  totals: {
    products: number;
    warehouses: number;
    families: number;
    labels: number;
    stock: number;
  };
  lowStock: Array<{
    id: string;
    product: { code: string; description: string };
    warehouse: { name: string };
    stock: number;
  }>;
  latestMovements: Array<{
    id: string;
    type: string;
    quantity: number;
    createdAt: string;
    inventory: {
      product: { code: string; description: string };
      warehouse: { name: string };
    };
  }>;
};

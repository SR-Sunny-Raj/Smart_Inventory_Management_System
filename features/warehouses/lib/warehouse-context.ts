export const SELECTED_WAREHOUSE_COOKIE = 'smart-inventory-selected-warehouse';

export type WarehouseOption = {
  id: string;
  name: string;
  code: string;
};

export type WarehouseContext = {
  warehouses: WarehouseOption[];
  selectedWarehouse: WarehouseOption | null;
};

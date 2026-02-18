// ─── stores/ItemStore.ts ─────────────────────────────────────

interface Item {
  id: string;
  name: string;
  type: 'goods' | 'service';
  sku?: string;
  barcode?: string;
  category: string;
  brand?: string;
  unit: string;
  salePrice: number;
  purchasePrice: number;
  mrpPrice: number;
  minSalePrice: number;
  selfValuedPrice: number;
  salesDiscount: number;
  purchaseDiscount: number;
  stock: number;
  lowStockAlert: number;
  gstRate: number;
  hsn?: string;
  sac?: string;
  taxInclusive: boolean;
  description?: string;
  location?: string;
  isActive: boolean;
  isFavorite: boolean;
  tags?: string[];
  stockMovements?: any[];
  createdAt: string;
  updatedAt: string;
}

class ItemStoreClass {
  private items: Item[] = [];

  // Get all items
  getAll(): Item[] {
    return [...this.items];
  }

  // Get item by ID
  getById(id: string): Item | undefined {
    return this.items.find((item) => item.id === id);
  }

  // Add new item
  add(item: Item): void {
    this.items.push(item);
  }

  // ✅ Update existing item
  update(id: string, updatedItem: Partial<Item>): void {
    const index = this.items.findIndex((item) => item.id === id);
    if (index !== -1) {
      this.items[index] = {
        ...this.items[index],
        ...updatedItem,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  // Delete item
  delete(id: string): void {
    this.items = this.items.filter((item) => item.id !== id);
  }

  // Clear all items
  clear(): void {
    this.items = [];
  }
}

export const ItemStore = new ItemStoreClass();
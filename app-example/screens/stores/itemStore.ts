// ─── stores/itemStore.ts ────────────────────────────────────────────

export interface StockMovement {
  id: string;
  type: 'in' | 'out';
  quantity: number;
  reason: string;
  reference?: string;
  date: string;
  remarks?: string;
  user?: string;
}

export interface ItemData {
  id: string;
  name: string;
  sku?: string;
  hsn?: string;
  barcode?: string;
  category: string;
  unit: string;
  salePrice: number;
  purchasePrice: number;
  gstRate: number;
  stock: number;
  lowStockAlert?: number;
  createdAt: string;
  updatedAt?: string;
  type: 'goods' | 'service';
  mrpPrice?: number;
  minSalePrice?: number;
  selfValuedPrice?: number;
  discount?: number;
  discountType?: 'amount' | 'percentage';
  description?: string;
  brand?: string;
  weight?: number;
  weightUnit?: string;
  dimensions?: string;
  warranty?: string;
  batchNo?: string;
  expiryDate?: string;
  location?: string;
  isActive: boolean;
  isFavorite?: boolean;
  tags?: string[];
  taxInclusive?: boolean;
  cessRate?: number;
  sac?: string;
  stockMovements: StockMovement[];
}

// ── Initial Data ────────────────────────────────────────────────────
const INITIAL: ItemData[] = [
  {
    id: '1',
    name: 'Premium Widget Pro',
    sku: 'WGT-001',
    hsn: '8471',
    barcode: '8901234567890',
    category: 'Electronics',
    unit: 'Pcs',
    salePrice: 2500,
    purchasePrice: 2000,
    gstRate: 18,
    stock: 45,
    lowStockAlert: 10,
    createdAt: '2024-01-01',
    type: 'goods',
    mrpPrice: 2999,
    minSalePrice: 2200,
    selfValuedPrice: 2400,
    discount: 100,
    isActive: true,
    isFavorite: true,
    brand: 'TechPro',
    weight: 250,
    weightUnit: 'g',
    warranty: '1 Year',
    location: 'Rack A-1',
    tags: ['electronics', 'bestseller'],
    taxInclusive: false,
    description: 'High quality premium widget with advanced features and durable build quality for industrial use.',
    stockMovements: [
      { id: 'm1', type: 'out', quantity: 5, reason: 'Sale', reference: 'INV-2024-001', date: '2024-01-15', user: 'Admin' },
      { id: 'm2', type: 'in', quantity: 10, reason: 'Purchase', reference: 'PO-2024-001', date: '2024-01-10', user: 'Admin' },
      { id: 'm3', type: 'out', quantity: 3, reason: 'Sale', reference: 'INV-2024-003', date: '2024-01-08', user: 'Staff' },
      { id: 'm4', type: 'in', quantity: 20, reason: 'Purchase', reference: 'PO-2024-002', date: '2024-01-05', user: 'Admin' },
      { id: 'm5', type: 'out', quantity: 2, reason: 'Damaged', date: '2024-01-03', remarks: 'Water damage during transit', user: 'Admin' },
    ],
  },
  {
    id: '2',
    name: 'Standard Gadget X',
    sku: 'GDG-002',
    hsn: '8472',
    category: 'Electronics',
    unit: 'Pcs',
    salePrice: 1500,
    purchasePrice: 1200,
    gstRate: 18,
    stock: 8,
    lowStockAlert: 15,
    createdAt: '2024-01-02',
    type: 'goods',
    mrpPrice: 1800,
    minSalePrice: 1300,
    selfValuedPrice: 1400,
    discount: 50,
    isActive: true,
    isFavorite: false,
    brand: 'GadgetCo',
    location: 'Rack B-3',
    tags: ['electronics'],
    taxInclusive: false,
    description: 'Standard gadget for everyday professional use with reliable performance.',
    stockMovements: [
      { id: 'm1', type: 'out', quantity: 7, reason: 'Sale', reference: 'INV-2024-002', date: '2024-01-14', user: 'Admin' },
      { id: 'm2', type: 'in', quantity: 15, reason: 'Opening Stock', date: '2024-01-02', user: 'Admin' },
    ],
  },
  {
    id: '3',
    name: 'Organic Green Tea',
    sku: 'TEA-003',
    hsn: '0902',
    category: 'Beverages',
    unit: 'Kg',
    salePrice: 450,
    purchasePrice: 350,
    gstRate: 5,
    stock: 120,
    lowStockAlert: 20,
    createdAt: '2024-01-03',
    type: 'goods',
    mrpPrice: 550,
    minSalePrice: 400,
    selfValuedPrice: 425,
    discount: 0,
    isActive: true,
    brand: 'NatureTea',
    weight: 500,
    weightUnit: 'g',
    batchNo: 'BT-2024-001',
    expiryDate: '2025-06-15',
    location: 'Shelf C-2',
    taxInclusive: true,
    tags: ['organic', 'beverages'],
    description: 'Premium organic green tea leaves sourced from Darjeeling hill farms.',
    stockMovements: [
      { id: 'm1', type: 'in', quantity: 50, reason: 'Purchase', reference: 'PO-2024-002', date: '2024-01-10', user: 'Admin' },
      { id: 'm2', type: 'out', quantity: 30, reason: 'Sale', reference: 'INV-2024-003', date: '2024-01-13', user: 'Staff' },
      { id: 'm3', type: 'in', quantity: 100, reason: 'Opening Stock', date: '2024-01-03', user: 'Admin' },
    ],
  },
  {
    id: '4',
    name: 'Full-Stack Development',
    sku: 'SRV-001',
    hsn: '998314',
    sac: '998314',
    category: 'IT Services',
    unit: 'Hour',
    salePrice: 2000,
    purchasePrice: 0,
    gstRate: 18,
    stock: 0,
    createdAt: '2024-01-04',
    type: 'service',
    mrpPrice: 2000,
    minSalePrice: 1800,
    selfValuedPrice: 1900,
    discount: 0,
    isActive: true,
    taxInclusive: false,
    tags: ['it', 'development'],
    description: 'Professional full-stack web and mobile development services including React, Node.js and cloud deployment.',
    stockMovements: [],
  },
  {
    id: '5',
    name: 'Wireless Mouse Elite',
    sku: 'MSE-005',
    hsn: '8471',
    category: 'Electronics',
    unit: 'Pcs',
    salePrice: 800,
    purchasePrice: 500,
    gstRate: 18,
    stock: 0,
    lowStockAlert: 5,
    createdAt: '2024-02-01',
    type: 'goods',
    mrpPrice: 999,
    minSalePrice: 700,
    selfValuedPrice: 750,
    discount: 0,
    isActive: true,
    brand: 'LogiPro',
    location: 'Rack A-4',
    tags: ['electronics', 'accessories'],
    taxInclusive: false,
    description: 'Ergonomic wireless mouse with 2.4GHz connectivity and precision optical tracking.',
    stockMovements: [
      { id: 'm1', type: 'in', quantity: 10, reason: 'Opening Stock', date: '2024-02-01', user: 'Admin' },
      { id: 'm2', type: 'out', quantity: 10, reason: 'Sale', reference: 'INV-2024-010', date: '2024-02-15', user: 'Admin' },
    ],
  },
  {
    id: '6',
    name: 'Cloud Hosting Pro',
    sku: 'SRV-002',
    hsn: '998315',
    sac: '998315',
    category: 'IT Services',
    unit: 'Month',
    salePrice: 5000,
    purchasePrice: 2000,
    gstRate: 18,
    stock: 0,
    createdAt: '2024-02-10',
    type: 'service',
    mrpPrice: 5000,
    minSalePrice: 4000,
    selfValuedPrice: 4500,
    discount: 0,
    isActive: true,
    isFavorite: true,
    taxInclusive: false,
    tags: ['it', 'cloud', 'hosting'],
    description: 'Managed cloud hosting with 99.9% uptime SLA, daily backups and 24/7 support.',
    stockMovements: [],
  },
];

// ── Store ───────────────────────────────────────────────────────────
let _items: ItemData[] = [...INITIAL];
let _listeners: (() => void)[] = [];
const notify = () => _listeners.forEach((fn) => fn());

export const ItemStore = {
  getAll: (): ItemData[] => [..._items],

  getById: (id: string): ItemData | undefined =>
    _items.find((i) => i.id === id),

  add: (item: Partial<ItemData>) => {
    const newItem: ItemData = {
      id: item.id || Date.now().toString(),
      name: item.name || '',
      category: item.category || 'General',
      unit: item.unit || 'Pcs',
      salePrice: item.salePrice || 0,
      purchasePrice: item.purchasePrice || 0,
      gstRate: item.gstRate || 0,
      stock: item.stock || 0,
      createdAt: item.createdAt || new Date().toISOString(),
      type: item.type || 'goods',
      isActive: item.isActive ?? true,
      stockMovements: item.stockMovements || [],
      ...item,
    } as ItemData;
    _items = [newItem, ..._items];
    notify();
  },

  update: (id: string, updates: Partial<ItemData>) => {
    _items = _items.map((i) =>
      i.id === id ? { ...i, ...updates, updatedAt: new Date().toISOString() } : i
    );
    notify();
  },

  remove: (id: string) => {
    _items = _items.filter((i) => i.id !== id);
    notify();
  },

  removeMany: (ids: Set<string>) => {
    _items = _items.filter((i) => !ids.has(i.id));
    notify();
  },

  toggleFavorite: (id: string) => {
    _items = _items.map((i) =>
      i.id === id ? { ...i, isFavorite: !i.isFavorite } : i
    );
    notify();
  },

  subscribe: (fn: () => void) => {
    _listeners.push(fn);
    return () => { _listeners = _listeners.filter((l) => l !== fn); };
  },
};
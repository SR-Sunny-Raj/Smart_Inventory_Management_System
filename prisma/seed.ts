import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  StockMovementType,
  UserRole,
} from '../app/generated/prisma/enums';

config({ path: '.env.local' });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required to seed the database.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString,
  }),
});

const ids = {
  users: {
    admin: '10000000-0000-4000-8000-000000000001',
    manager: '10000000-0000-4000-8000-000000000002',
    viewer: '10000000-0000-4000-8000-000000000003',
  },
  warehouses: {
    bengaluru: '20000000-0000-4000-8000-000000000001',
    mumbai: '20000000-0000-4000-8000-000000000002',
    delhi: '20000000-0000-4000-8000-000000000003',
    demoOne: '20000000-0000-4000-8000-000000000004',
    demoTwo: '20000000-0000-4000-8000-000000000005',
  },
  categories: {
    computing: '30000000-0000-4000-8000-000000000001',
    networking: '30000000-0000-4000-8000-000000000002',
    office: '30000000-0000-4000-8000-000000000003',
    supplies: '30000000-0000-4000-8000-000000000004',
  },
  products: {
    laptop: '40000000-0000-4000-8000-000000000001',
    monitor: '40000000-0000-4000-8000-000000000002',
    keyboard: '40000000-0000-4000-8000-000000000003',
    mouse: '40000000-0000-4000-8000-000000000004',
    router: '40000000-0000-4000-8000-000000000005',
    scanner: '40000000-0000-4000-8000-000000000006',
    chair: '40000000-0000-4000-8000-000000000007',
    desk: '40000000-0000-4000-8000-000000000008',
    paper: '40000000-0000-4000-8000-000000000009',
    powerBank: '40000000-0000-4000-8000-000000000010',
    legacyHub: '40000000-0000-4000-8000-000000000011',
  },
  suppliers: {
    techSource: '60000000-0000-4000-8000-000000000001',
    officeWorks: '60000000-0000-4000-8000-000000000002',
    networkPro: '60000000-0000-4000-8000-000000000003',
    paperMart: '60000000-0000-4000-8000-000000000004',
    legacy: '60000000-0000-4000-8000-000000000005',
  },
  purchaseOrders: {
    draft: '70000000-0000-4000-8000-000000000001',
    ordered: '70000000-0000-4000-8000-000000000002',
    partial: '70000000-0000-4000-8000-000000000003',
    received: '70000000-0000-4000-8000-000000000004',
    cancelled: '70000000-0000-4000-8000-000000000005',
    mumbaiOrdered: '70000000-0000-4000-8000-000000000006',
    mumbaiReceived: '70000000-0000-4000-8000-000000000007',
    demoOnePartial: '70000000-0000-4000-8000-000000000008',
    demoTwoReceived: '70000000-0000-4000-8000-000000000009',
  },
  purchaseOrderItems: {
    draftLaptop: '80000000-0000-4000-8000-000000000001',
    draftMonitor: '80000000-0000-4000-8000-000000000002',
    orderedKeyboard: '80000000-0000-4000-8000-000000000003',
    orderedPaper: '80000000-0000-4000-8000-000000000004',
    partialMouse: '80000000-0000-4000-8000-000000000005',
    partialRouter: '80000000-0000-4000-8000-000000000006',
    receivedLaptop: '80000000-0000-4000-8000-000000000007',
    receivedScanner: '80000000-0000-4000-8000-000000000008',
    cancelledChair: '80000000-0000-4000-8000-000000000009',
    mumbaiOrderedRouter: '80000000-0000-4000-8000-000000000010',
    mumbaiOrderedPowerBank: '80000000-0000-4000-8000-000000000011',
    mumbaiReceivedChair: '80000000-0000-4000-8000-000000000012',
    mumbaiReceivedPaper: '80000000-0000-4000-8000-000000000013',
    demoOnePartialLaptop: '80000000-0000-4000-8000-000000000014',
    demoOnePartialMonitor: '80000000-0000-4000-8000-000000000015',
    demoTwoReceivedScanner: '80000000-0000-4000-8000-000000000016',
    demoTwoReceivedPaper: '80000000-0000-4000-8000-000000000017',
  },
} as const;

type SeedWarehouseIds = {
  bengaluru: string;
  mumbai: string;
  delhi: string;
  demoOne: string;
  demoTwo: string;
};

type StockSeed = {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  reorderLevel: number;
};

type MovementSeed = {
  id: string;
  inventoryStockId: string;
  userId: string;
  purchaseOrderItemId?: string;
  type: StockMovementType;
  quantity: number;
  transferGroupId?: string;
  reference: string;
  note: string;
  createdAt: Date;
};

function daysFromNow(days: number, hour = 9): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

function monthsAgo(months: number, day: number): Date {
  const date = new Date();
  date.setUTCMonth(date.getUTCMonth() - months, day);
  date.setUTCHours(8, 30, 0, 0);
  return date;
}

async function seedUsers(passwordHash: string) {
  const verifiedAt = daysFromNow(-90);

  const users = [
    {
      id: ids.users.admin,
      name: 'Demo Administrator',
      email: 'admin@demo.test',
      role: UserRole.ADMIN,
    },
    {
      id: ids.users.manager,
      name: 'Demo Manager',
      email: 'manager@demo.test',
      role: UserRole.MANAGER,
    },
    {
      id: ids.users.viewer,
      name: 'Demo Viewer',
      email: 'viewer@demo.test',
      role: UserRole.VIEWER,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: {
        email: user.email,
      },
      create: {
        ...user,
        passwordHash,
        isActive: true,
        isDemoAccount: true,
        emailVerifiedAt: verifiedAt,
      },
      update: {
        name: user.name,
        passwordHash,
        role: user.role,
        isActive: true,
        isDemoAccount: true,
        emailVerifiedAt: verifiedAt,
      },
    });
  }
}

async function seedWarehouses(): Promise<SeedWarehouseIds> {
  const warehouses = [
    {
      id: ids.warehouses.bengaluru,
      name: 'Bengaluru Central Warehouse',
      code: 'BLR-01',
      address: '42 Industrial Layout, Whitefield',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      isActive: true,
    },
    {
      id: ids.warehouses.mumbai,
      name: 'Mumbai Distribution Centre',
      code: 'MUM-01',
      address: '18 Logistics Park, Andheri East',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      isActive: true,
    },
    {
      id: ids.warehouses.delhi,
      name: 'Delhi Archive Warehouse',
      code: 'DEL-01',
      address: '7 Freight Corridor, Okhla',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      isActive: false,
    },
    {
      id: ids.warehouses.demoOne,
      name: 'Demo Warehouse 1',
      code: 'WAR-CODE-1',
      address: '12 Demo Industrial Estate',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      isActive: true,
    },
    {
      id: ids.warehouses.demoTwo,
      name: 'Demo Warehouse 2',
      code: 'WAR-CODE-2',
      address: '28 Demo Logistics Park',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      isActive: true,
    },
  ];

  const warehouseIdsByCode = new Map<string, string>();

  for (const warehouse of warehouses) {
    const seededWarehouse = await prisma.warehouse.upsert({
      where: {
        code: warehouse.code,
      },
      create: warehouse,
      update: {
        name: warehouse.name,
        address: warehouse.address,
        city: warehouse.city,
        state: warehouse.state,
        country: warehouse.country,
        isActive: warehouse.isActive,
      },
    });

    warehouseIdsByCode.set(warehouse.code, seededWarehouse.id);
  }

  function getWarehouseId(code: string): string {
    const warehouseId = warehouseIdsByCode.get(code);

    if (!warehouseId) {
      throw new Error(`Seeded warehouse ${code} could not be resolved.`);
    }

    return warehouseId;
  }

  return {
    bengaluru: getWarehouseId('BLR-01'),
    mumbai: getWarehouseId('MUM-01'),
    delhi: getWarehouseId('DEL-01'),
    demoOne: getWarehouseId('WAR-CODE-1'),
    demoTwo: getWarehouseId('WAR-CODE-2'),
  };
}

async function seedCategoriesAndProducts() {
  const categories = [
    {
      id: ids.categories.computing,
      name: 'Computing',
      description: 'Computers, displays, and everyday peripherals.',
    },
    {
      id: ids.categories.networking,
      name: 'Networking',
      description: 'Connectivity and network infrastructure.',
    },
    {
      id: ids.categories.office,
      name: 'Office Furniture',
      description: 'Workspace furniture and office equipment.',
    },
    {
      id: ids.categories.supplies,
      name: 'Office Supplies',
      description: 'Consumables used in daily operations.',
    },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: {
        name: category.name,
      },
      create: category,
      update: {
        description: category.description,
      },
    });
  }

  const products = [
    {
      id: ids.products.laptop,
      name: 'ApexBook Pro 14',
      sku: 'CMP-LAP-001',
      description: '14-inch business laptop with 16 GB memory.',
      unitCost: '68500.00',
      sellingPrice: '79900.00',
      categoryId: ids.categories.computing,
      isActive: true,
    },
    {
      id: ids.products.monitor,
      name: 'VisionView 27 Monitor',
      sku: 'CMP-MON-001',
      description: '27-inch QHD productivity monitor.',
      unitCost: '18200.00',
      sellingPrice: '22900.00',
      categoryId: ids.categories.computing,
      isActive: true,
    },
    {
      id: ids.products.keyboard,
      name: 'KeyPro Wireless Keyboard',
      sku: 'CMP-KEY-001',
      description: 'Rechargeable wireless keyboard.',
      unitCost: '1850.00',
      sellingPrice: '2799.00',
      categoryId: ids.categories.computing,
      isActive: true,
    },
    {
      id: ids.products.mouse,
      name: 'ErgoClick Mouse',
      sku: 'CMP-MOU-001',
      description: 'Ergonomic wireless mouse.',
      unitCost: '950.00',
      sellingPrice: '1499.00',
      categoryId: ids.categories.computing,
      isActive: true,
    },
    {
      id: ids.products.router,
      name: 'NetLink AX3000 Router',
      sku: 'NET-RTR-001',
      description: 'Dual-band Wi-Fi 6 business router.',
      unitCost: '6200.00',
      sellingPrice: '8499.00',
      categoryId: ids.categories.networking,
      isActive: true,
    },
    {
      id: ids.products.scanner,
      name: 'ScanFast Document Scanner',
      sku: 'CMP-SCN-001',
      description: 'Duplex document scanner with sheet feeder.',
      unitCost: '14900.00',
      sellingPrice: '18900.00',
      categoryId: ids.categories.computing,
      isActive: true,
    },
    {
      id: ids.products.chair,
      name: 'ErgoMesh Office Chair',
      sku: 'OFF-CHR-001',
      description: 'Adjustable mesh office chair.',
      unitCost: '7800.00',
      sellingPrice: '10900.00',
      categoryId: ids.categories.office,
      isActive: true,
    },
    {
      id: ids.products.desk,
      name: 'FlexWork Standing Desk',
      sku: 'OFF-DSK-001',
      description: 'Electric height-adjustable desk.',
      unitCost: '21400.00',
      sellingPrice: '28900.00',
      categoryId: ids.categories.office,
      isActive: true,
    },
    {
      id: ids.products.paper,
      name: 'A4 Premium Copier Paper',
      sku: 'SUP-PAP-001',
      description: '500-sheet ream of 80 GSM copier paper.',
      unitCost: '285.00',
      sellingPrice: '399.00',
      categoryId: ids.categories.supplies,
      isActive: true,
    },
    {
      id: ids.products.powerBank,
      name: 'PowerGo 20000 Power Bank',
      sku: 'CMP-PWR-001',
      description: 'High-capacity USB-C power bank.',
      unitCost: '2100.00',
      sellingPrice: '3199.00',
      categoryId: ids.categories.computing,
      isActive: true,
    },
    {
      id: ids.products.legacyHub,
      name: 'Legacy USB-C Hub',
      sku: 'CMP-HUB-LEGACY',
      description: 'Discontinued multi-port USB-C hub retained for history.',
      unitCost: '1750.00',
      sellingPrice: null,
      categoryId: ids.categories.computing,
      isActive: false,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: {
        sku: product.sku,
      },
      create: product,
      update: {
        name: product.name,
        description: product.description,
        unitCost: product.unitCost,
        sellingPrice: product.sellingPrice,
        categoryId: product.categoryId,
        isActive: product.isActive,
      },
    });
  }
}

async function seedSuppliers() {
  const suppliers = [
    {
      id: ids.suppliers.techSource,
      name: 'TechSource India',
      email: 'orders@techsource.example',
      phone: '+91 80 5550 0101',
      address: '11 Electronics City Phase 1',
      city: 'Bengaluru',
      isActive: true,
    },
    {
      id: ids.suppliers.officeWorks,
      name: 'OfficeWorks Supply Co.',
      email: 'sales@officeworks.example',
      phone: '+91 22 5550 0202',
      address: '25 Trade Centre Road',
      city: 'Mumbai',
      isActive: true,
    },
    {
      id: ids.suppliers.networkPro,
      name: 'NetworkPro Distribution',
      email: 'purchasing@networkpro.example',
      phone: '+91 11 5550 0303',
      address: '8 Technology Market',
      city: 'New Delhi',
      isActive: true,
    },
    {
      id: ids.suppliers.paperMart,
      name: 'PaperMart Wholesale',
      email: 'bulk@papermart.example',
      phone: '+91 44 5550 0404',
      address: '31 Stationery Hub',
      city: 'Chennai',
      isActive: true,
    },
    {
      id: ids.suppliers.legacy,
      name: 'Legacy Components Ltd.',
      email: 'archive@legacy-components.example',
      phone: null,
      address: null,
      city: 'Pune',
      isActive: false,
    },
  ];

  for (const supplier of suppliers) {
    await prisma.supplier.upsert({
      where: {
        id: supplier.id,
      },
      create: supplier,
      update: {
        name: supplier.name,
        email: supplier.email,
        phone: supplier.phone,
        address: supplier.address,
        city: supplier.city,
        isActive: supplier.isActive,
      },
    });
  }
}

function getStockSeeds(warehouseIds: SeedWarehouseIds): StockSeed[] {
  const { bengaluru, mumbai, demoOne, demoTwo } = warehouseIds;

  return [
    {
      id: '50000000-0000-4000-8000-000000000001',
      productId: ids.products.laptop,
      warehouseId: bengaluru,
      quantity: 7,
      reorderLevel: 10,
    },
    {
      id: '50000000-0000-4000-8000-000000000002',
      productId: ids.products.monitor,
      warehouseId: bengaluru,
      quantity: 0,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000003',
      productId: ids.products.keyboard,
      warehouseId: bengaluru,
      quantity: 68,
      reorderLevel: 20,
    },
    {
      id: '50000000-0000-4000-8000-000000000004',
      productId: ids.products.mouse,
      warehouseId: bengaluru,
      quantity: 12,
      reorderLevel: 15,
    },
    {
      id: '50000000-0000-4000-8000-000000000005',
      productId: ids.products.router,
      warehouseId: bengaluru,
      quantity: 40,
      reorderLevel: 10,
    },
    {
      id: '50000000-0000-4000-8000-000000000006',
      productId: ids.products.scanner,
      warehouseId: bengaluru,
      quantity: 6,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000007',
      productId: ids.products.chair,
      warehouseId: bengaluru,
      quantity: 24,
      reorderLevel: 6,
    },
    {
      id: '50000000-0000-4000-8000-000000000008',
      productId: ids.products.desk,
      warehouseId: bengaluru,
      quantity: 10,
      reorderLevel: 4,
    },
    {
      id: '50000000-0000-4000-8000-000000000009',
      productId: ids.products.paper,
      warehouseId: bengaluru,
      quantity: 120,
      reorderLevel: 50,
    },
    {
      id: '50000000-0000-4000-8000-000000000010',
      productId: ids.products.legacyHub,
      warehouseId: bengaluru,
      quantity: 3,
      reorderLevel: 0,
    },
    {
      id: '50000000-0000-4000-8000-000000000011',
      productId: ids.products.laptop,
      warehouseId: mumbai,
      quantity: 18,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000012',
      productId: ids.products.monitor,
      warehouseId: mumbai,
      quantity: 21,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000013',
      productId: ids.products.keyboard,
      warehouseId: mumbai,
      quantity: 34,
      reorderLevel: 15,
    },
    {
      id: '50000000-0000-4000-8000-000000000014',
      productId: ids.products.mouse,
      warehouseId: mumbai,
      quantity: 44,
      reorderLevel: 15,
    },
    {
      id: '50000000-0000-4000-8000-000000000015',
      productId: ids.products.router,
      warehouseId: mumbai,
      quantity: 9,
      reorderLevel: 10,
    },
    {
      id: '50000000-0000-4000-8000-000000000016',
      productId: ids.products.powerBank,
      warehouseId: mumbai,
      quantity: 32,
      reorderLevel: 12,
    },
    {
      id: '50000000-0000-4000-8000-000000000017',
      productId: ids.products.scanner,
      warehouseId: mumbai,
      quantity: 0,
      reorderLevel: 6,
    },
    {
      id: '50000000-0000-4000-8000-000000000018',
      productId: ids.products.chair,
      warehouseId: mumbai,
      quantity: 30,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000019',
      productId: ids.products.desk,
      warehouseId: mumbai,
      quantity: 5,
      reorderLevel: 5,
    },
    {
      id: '50000000-0000-4000-8000-000000000020',
      productId: ids.products.paper,
      warehouseId: mumbai,
      quantity: 200,
      reorderLevel: 60,
    },
    {
      id: '50000000-0000-4000-8000-000000000021',
      productId: ids.products.legacyHub,
      warehouseId: mumbai,
      quantity: 1,
      reorderLevel: 0,
    },
    {
      id: '50000000-0000-4000-8000-000000000022',
      productId: ids.products.laptop,
      warehouseId: demoOne,
      quantity: 14,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000023',
      productId: ids.products.monitor,
      warehouseId: demoOne,
      quantity: 5,
      reorderLevel: 7,
    },
    {
      id: '50000000-0000-4000-8000-000000000024',
      productId: ids.products.keyboard,
      warehouseId: demoOne,
      quantity: 25,
      reorderLevel: 12,
    },
    {
      id: '50000000-0000-4000-8000-000000000025',
      productId: ids.products.mouse,
      warehouseId: demoOne,
      quantity: 0,
      reorderLevel: 10,
    },
    {
      id: '50000000-0000-4000-8000-000000000026',
      productId: ids.products.router,
      warehouseId: demoOne,
      quantity: 13,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000027',
      productId: ids.products.chair,
      warehouseId: demoOne,
      quantity: 3,
      reorderLevel: 5,
    },
    {
      id: '50000000-0000-4000-8000-000000000028',
      productId: ids.products.paper,
      warehouseId: demoOne,
      quantity: 80,
      reorderLevel: 30,
    },
    {
      id: '50000000-0000-4000-8000-000000000029',
      productId: ids.products.powerBank,
      warehouseId: demoOne,
      quantity: 20,
      reorderLevel: 10,
    },
    {
      id: '50000000-0000-4000-8000-000000000030',
      productId: ids.products.laptop,
      warehouseId: demoTwo,
      quantity: 4,
      reorderLevel: 8,
    },
    {
      id: '50000000-0000-4000-8000-000000000031',
      productId: ids.products.monitor,
      warehouseId: demoTwo,
      quantity: 16,
      reorderLevel: 6,
    },
    {
      id: '50000000-0000-4000-8000-000000000032',
      productId: ids.products.keyboard,
      warehouseId: demoTwo,
      quantity: 0,
      reorderLevel: 10,
    },
    {
      id: '50000000-0000-4000-8000-000000000033',
      productId: ids.products.mouse,
      warehouseId: demoTwo,
      quantity: 25,
      reorderLevel: 10,
    },
    {
      id: '50000000-0000-4000-8000-000000000034',
      productId: ids.products.scanner,
      warehouseId: demoTwo,
      quantity: 10,
      reorderLevel: 5,
    },
    {
      id: '50000000-0000-4000-8000-000000000035',
      productId: ids.products.desk,
      warehouseId: demoTwo,
      quantity: 2,
      reorderLevel: 4,
    },
    {
      id: '50000000-0000-4000-8000-000000000036',
      productId: ids.products.paper,
      warehouseId: demoTwo,
      quantity: 45,
      reorderLevel: 50,
    },
    {
      id: '50000000-0000-4000-8000-000000000037',
      productId: ids.products.powerBank,
      warehouseId: demoTwo,
      quantity: 15,
      reorderLevel: 8,
    },
  ];
}

async function seedInventoryStocks(
  stockSeeds: StockSeed[],
): Promise<StockSeed[]> {
  const resolvedStocks: StockSeed[] = [];

  for (const stock of stockSeeds) {
    const seededStock = await prisma.inventoryStock.upsert({
      where: {
        productId_warehouseId: {
          productId: stock.productId,
          warehouseId: stock.warehouseId,
        },
      },
      create: stock,
      update: {
        quantity: stock.quantity,
        reorderLevel: stock.reorderLevel,
      },
    });

    resolvedStocks.push({
      ...stock,
      id: seededStock.id,
    });
  }

  return resolvedStocks;
}

async function seedPurchaseOrders(warehouseIds: SeedWarehouseIds) {
  const orders = [
    {
      id: ids.purchaseOrders.draft,
      orderNumber: 'PO-DEMO-000001',
      supplierId: ids.suppliers.techSource,
      warehouseId: warehouseIds.bengaluru,
      createdById: ids.users.manager,
      status: PurchaseOrderStatus.DRAFT,
      orderDate: daysFromNow(-2),
      expectedDate: daysFromNow(7),
      receivedAt: null,
      notes: 'Draft order prepared for the next computing equipment cycle.',
    },
    {
      id: ids.purchaseOrders.ordered,
      orderNumber: 'PO-DEMO-000002',
      supplierId: ids.suppliers.paperMart,
      warehouseId: warehouseIds.bengaluru,
      createdById: ids.users.manager,
      status: PurchaseOrderStatus.ORDERED,
      orderDate: daysFromNow(-5),
      expectedDate: daysFromNow(3),
      receivedAt: null,
      notes: 'Priority replenishment for keyboards and copier paper.',
    },
    {
      id: ids.purchaseOrders.partial,
      orderNumber: 'PO-DEMO-000003',
      supplierId: ids.suppliers.networkPro,
      warehouseId: warehouseIds.bengaluru,
      createdById: ids.users.admin,
      status: PurchaseOrderStatus.PARTIALLY_RECEIVED,
      orderDate: daysFromNow(-12),
      expectedDate: daysFromNow(1),
      receivedAt: null,
      notes: 'First shipment received; remaining units are in transit.',
    },
    {
      id: ids.purchaseOrders.received,
      orderNumber: 'PO-DEMO-000004',
      supplierId: ids.suppliers.techSource,
      warehouseId: warehouseIds.bengaluru,
      createdById: ids.users.admin,
      status: PurchaseOrderStatus.RECEIVED,
      orderDate: daysFromNow(-28),
      expectedDate: daysFromNow(-20),
      receivedAt: daysFromNow(-19, 11),
      notes: 'Completed shipment received and inspected.',
    },
    {
      id: ids.purchaseOrders.cancelled,
      orderNumber: 'PO-DEMO-000005',
      supplierId: ids.suppliers.officeWorks,
      warehouseId: warehouseIds.mumbai,
      createdById: ids.users.manager,
      status: PurchaseOrderStatus.CANCELLED,
      orderDate: daysFromNow(-15),
      expectedDate: daysFromNow(-8),
      receivedAt: null,
      notes: 'Cancelled after the supplier revised the delivery schedule.',
    },
    {
      id: ids.purchaseOrders.mumbaiOrdered,
      orderNumber: 'PO-DEMO-000006',
      supplierId: ids.suppliers.networkPro,
      warehouseId: warehouseIds.mumbai,
      createdById: ids.users.manager,
      status: PurchaseOrderStatus.ORDERED,
      orderDate: daysFromNow(-4),
      expectedDate: daysFromNow(2),
      receivedAt: null,
      notes: 'Mumbai network equipment replenishment awaiting delivery.',
    },
    {
      id: ids.purchaseOrders.mumbaiReceived,
      orderNumber: 'PO-DEMO-000007',
      supplierId: ids.suppliers.officeWorks,
      warehouseId: warehouseIds.mumbai,
      createdById: ids.users.admin,
      status: PurchaseOrderStatus.RECEIVED,
      orderDate: daysFromNow(-24),
      expectedDate: daysFromNow(-17),
      receivedAt: daysFromNow(-16, 10),
      notes: 'Mumbai furniture and stationery shipment received in full.',
    },
    {
      id: ids.purchaseOrders.demoOnePartial,
      orderNumber: 'PO-DEMO-000008',
      supplierId: ids.suppliers.techSource,
      warehouseId: warehouseIds.demoOne,
      createdById: ids.users.manager,
      status: PurchaseOrderStatus.PARTIALLY_RECEIVED,
      orderDate: daysFromNow(-9),
      expectedDate: daysFromNow(2),
      receivedAt: null,
      notes: 'Demo Warehouse 1 received the first equipment shipment.',
    },
    {
      id: ids.purchaseOrders.demoTwoReceived,
      orderNumber: 'PO-DEMO-000009',
      supplierId: ids.suppliers.paperMart,
      warehouseId: warehouseIds.demoTwo,
      createdById: ids.users.admin,
      status: PurchaseOrderStatus.RECEIVED,
      orderDate: daysFromNow(-20),
      expectedDate: daysFromNow(-13),
      receivedAt: daysFromNow(-12, 9),
      notes: 'Demo Warehouse 2 shipment received and reconciled.',
    },
  ];

  for (const order of orders) {
    await prisma.purchaseOrder.upsert({
      where: {
        orderNumber: order.orderNumber,
      },
      create: order,
      update: {
        supplierId: order.supplierId,
        warehouseId: order.warehouseId,
        createdById: order.createdById,
        status: order.status,
        orderDate: order.orderDate,
        expectedDate: order.expectedDate,
        receivedAt: order.receivedAt,
        notes: order.notes,
        createdAt: order.orderDate,
      },
    });
  }

  const items = [
    {
      id: ids.purchaseOrderItems.draftLaptop,
      purchaseOrderId: ids.purchaseOrders.draft,
      productId: ids.products.laptop,
      quantity: 6,
      quantityReceived: 0,
      unitCost: '67500.00',
    },
    {
      id: ids.purchaseOrderItems.draftMonitor,
      purchaseOrderId: ids.purchaseOrders.draft,
      productId: ids.products.monitor,
      quantity: 10,
      quantityReceived: 0,
      unitCost: '17800.00',
    },
    {
      id: ids.purchaseOrderItems.orderedKeyboard,
      purchaseOrderId: ids.purchaseOrders.ordered,
      productId: ids.products.keyboard,
      quantity: 40,
      quantityReceived: 0,
      unitCost: '1780.00',
    },
    {
      id: ids.purchaseOrderItems.orderedPaper,
      purchaseOrderId: ids.purchaseOrders.ordered,
      productId: ids.products.paper,
      quantity: 100,
      quantityReceived: 0,
      unitCost: '270.00',
    },
    {
      id: ids.purchaseOrderItems.partialMouse,
      purchaseOrderId: ids.purchaseOrders.partial,
      productId: ids.products.mouse,
      quantity: 50,
      quantityReceived: 20,
      unitCost: '910.00',
    },
    {
      id: ids.purchaseOrderItems.partialRouter,
      purchaseOrderId: ids.purchaseOrders.partial,
      productId: ids.products.router,
      quantity: 20,
      quantityReceived: 5,
      unitCost: '6000.00',
    },
    {
      id: ids.purchaseOrderItems.receivedLaptop,
      purchaseOrderId: ids.purchaseOrders.received,
      productId: ids.products.laptop,
      quantity: 5,
      quantityReceived: 5,
      unitCost: '66000.00',
    },
    {
      id: ids.purchaseOrderItems.receivedScanner,
      purchaseOrderId: ids.purchaseOrders.received,
      productId: ids.products.scanner,
      quantity: 4,
      quantityReceived: 4,
      unitCost: '14200.00',
    },
    {
      id: ids.purchaseOrderItems.cancelledChair,
      purchaseOrderId: ids.purchaseOrders.cancelled,
      productId: ids.products.chair,
      quantity: 12,
      quantityReceived: 0,
      unitCost: '7500.00',
    },
    {
      id: ids.purchaseOrderItems.mumbaiOrderedRouter,
      purchaseOrderId: ids.purchaseOrders.mumbaiOrdered,
      productId: ids.products.router,
      quantity: 18,
      quantityReceived: 0,
      unitCost: '5980.00',
    },
    {
      id: ids.purchaseOrderItems.mumbaiOrderedPowerBank,
      purchaseOrderId: ids.purchaseOrders.mumbaiOrdered,
      productId: ids.products.powerBank,
      quantity: 30,
      quantityReceived: 0,
      unitCost: '2025.00',
    },
    {
      id: ids.purchaseOrderItems.mumbaiReceivedChair,
      purchaseOrderId: ids.purchaseOrders.mumbaiReceived,
      productId: ids.products.chair,
      quantity: 10,
      quantityReceived: 10,
      unitCost: '7600.00',
    },
    {
      id: ids.purchaseOrderItems.mumbaiReceivedPaper,
      purchaseOrderId: ids.purchaseOrders.mumbaiReceived,
      productId: ids.products.paper,
      quantity: 50,
      quantityReceived: 50,
      unitCost: '275.00',
    },
    {
      id: ids.purchaseOrderItems.demoOnePartialLaptop,
      purchaseOrderId: ids.purchaseOrders.demoOnePartial,
      productId: ids.products.laptop,
      quantity: 8,
      quantityReceived: 4,
      unitCost: '67000.00',
    },
    {
      id: ids.purchaseOrderItems.demoOnePartialMonitor,
      purchaseOrderId: ids.purchaseOrders.demoOnePartial,
      productId: ids.products.monitor,
      quantity: 12,
      quantityReceived: 5,
      unitCost: '17600.00',
    },
    {
      id: ids.purchaseOrderItems.demoTwoReceivedScanner,
      purchaseOrderId: ids.purchaseOrders.demoTwoReceived,
      productId: ids.products.scanner,
      quantity: 6,
      quantityReceived: 6,
      unitCost: '14300.00',
    },
    {
      id: ids.purchaseOrderItems.demoTwoReceivedPaper,
      purchaseOrderId: ids.purchaseOrders.demoTwoReceived,
      productId: ids.products.paper,
      quantity: 40,
      quantityReceived: 40,
      unitCost: '278.00',
    },
  ];

  for (const item of items) {
    await prisma.purchaseOrderItem.upsert({
      where: {
        id: item.id,
      },
      create: item,
      update: {
        purchaseOrderId: item.purchaseOrderId,
        productId: item.productId,
        quantity: item.quantity,
        quantityReceived: item.quantityReceived,
        unitCost: item.unitCost,
      },
    });
  }
}

function getMovementSeeds(
  stockSeeds: StockSeed[],
  warehouseIds: SeedWarehouseIds,
): MovementSeed[] {
  const stockIdByLocation = new Map(
    stockSeeds.map((stock) => [
      `${stock.productId}:${stock.warehouseId}`,
      stock.id,
    ]),
  );

  function getStockId(productId: string, warehouseId: string): string {
    const stockId = stockIdByLocation.get(`${productId}:${warehouseId}`);

    if (!stockId) {
      throw new Error('A stock movement is missing its inventory stock.');
    }

    return stockId;
  }

  const { bengaluru, mumbai, demoOne, demoTwo } = warehouseIds;
  const transferGroupId = 'a0000000-0000-4000-8000-000000000001';

  return [
    {
      id: '90000000-0000-4000-8000-000000000001',
      inventoryStockId: getStockId(ids.products.mouse, bengaluru),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.partialMouse,
      type: StockMovementType.IN,
      quantity: 20,
      reference: 'PO-DEMO-000003',
      note: 'First partial shipment received.',
      createdAt: daysFromNow(0, 5),
    },
    {
      id: '90000000-0000-4000-8000-000000000002',
      inventoryStockId: getStockId(ids.products.router, bengaluru),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.partialRouter,
      type: StockMovementType.IN,
      quantity: 5,
      reference: 'PO-DEMO-000003',
      note: 'First partial shipment received.',
      createdAt: daysFromNow(0, 5),
    },
    {
      id: '90000000-0000-4000-8000-000000000003',
      inventoryStockId: getStockId(ids.products.keyboard, bengaluru),
      userId: ids.users.manager,
      type: StockMovementType.TRANSFER_OUT,
      quantity: 8,
      transferGroupId,
      reference: 'TR-DEMO-0001',
      note: 'Rebalanced keyboard inventory between active warehouses.',
      createdAt: daysFromNow(-1, 10),
    },
    {
      id: '90000000-0000-4000-8000-000000000004',
      inventoryStockId: getStockId(ids.products.keyboard, mumbai),
      userId: ids.users.manager,
      type: StockMovementType.TRANSFER_IN,
      quantity: 8,
      transferGroupId,
      reference: 'TR-DEMO-0001',
      note: 'Rebalanced keyboard inventory between active warehouses.',
      createdAt: daysFromNow(-1, 10),
    },
    {
      id: '90000000-0000-4000-8000-000000000005',
      inventoryStockId: getStockId(ids.products.paper, bengaluru),
      userId: ids.users.manager,
      type: StockMovementType.ADJUSTMENT_OUT,
      quantity: 5,
      reference: 'ADJ-DEMO-0001',
      note: 'Damaged paper removed during cycle count.',
      createdAt: daysFromNow(-3, 7),
    },
    {
      id: '90000000-0000-4000-8000-000000000006',
      inventoryStockId: getStockId(ids.products.laptop, bengaluru),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.receivedLaptop,
      type: StockMovementType.IN,
      quantity: 5,
      reference: 'PO-DEMO-000004',
      note: 'Final shipment received.',
      createdAt: daysFromNow(-19, 11),
    },
    {
      id: '90000000-0000-4000-8000-000000000007',
      inventoryStockId: getStockId(ids.products.scanner, bengaluru),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.receivedScanner,
      type: StockMovementType.IN,
      quantity: 4,
      reference: 'PO-DEMO-000004',
      note: 'Final shipment received.',
      createdAt: daysFromNow(-19, 11),
    },
    {
      id: '90000000-0000-4000-8000-000000000008',
      inventoryStockId: getStockId(ids.products.monitor, bengaluru),
      userId: ids.users.manager,
      type: StockMovementType.OUT,
      quantity: 6,
      reference: 'ISSUE-DEMO-001',
      note: 'Issued to the design team.',
      createdAt: monthsAgo(1, 18),
    },
    {
      id: '90000000-0000-4000-8000-000000000009',
      inventoryStockId: getStockId(ids.products.keyboard, bengaluru),
      userId: ids.users.manager,
      type: StockMovementType.IN,
      quantity: 24,
      reference: 'RECEIPT-DEMO-002',
      note: 'Routine supplier delivery.',
      createdAt: monthsAgo(2, 12),
    },
    {
      id: '90000000-0000-4000-8000-000000000010',
      inventoryStockId: getStockId(ids.products.chair, bengaluru),
      userId: ids.users.admin,
      type: StockMovementType.OUT,
      quantity: 4,
      reference: 'ISSUE-DEMO-003',
      note: 'Issued for workspace expansion.',
      createdAt: monthsAgo(3, 20),
    },
    {
      id: '90000000-0000-4000-8000-000000000011',
      inventoryStockId: getStockId(ids.products.paper, bengaluru),
      userId: ids.users.manager,
      type: StockMovementType.IN,
      quantity: 80,
      reference: 'RECEIPT-DEMO-004',
      note: 'Quarterly stationery replenishment.',
      createdAt: monthsAgo(4, 8),
    },
    {
      id: '90000000-0000-4000-8000-000000000012',
      inventoryStockId: getStockId(ids.products.router, bengaluru),
      userId: ids.users.admin,
      type: StockMovementType.ADJUSTMENT_IN,
      quantity: 3,
      reference: 'ADJ-DEMO-0005',
      note: 'Cycle count correction.',
      createdAt: monthsAgo(5, 15),
    },
    {
      id: '90000000-0000-4000-8000-000000000013',
      inventoryStockId: getStockId(ids.products.chair, mumbai),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.mumbaiReceivedChair,
      type: StockMovementType.IN,
      quantity: 10,
      reference: 'PO-DEMO-000007',
      note: 'Mumbai furniture shipment received.',
      createdAt: daysFromNow(-16, 10),
    },
    {
      id: '90000000-0000-4000-8000-000000000014',
      inventoryStockId: getStockId(ids.products.paper, mumbai),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.mumbaiReceivedPaper,
      type: StockMovementType.IN,
      quantity: 50,
      reference: 'PO-DEMO-000007',
      note: 'Mumbai stationery shipment received.',
      createdAt: daysFromNow(-16, 10),
    },
    {
      id: '90000000-0000-4000-8000-000000000015',
      inventoryStockId: getStockId(ids.products.monitor, mumbai),
      userId: ids.users.manager,
      type: StockMovementType.OUT,
      quantity: 3,
      reference: 'ISSUE-MUM-001',
      note: 'Issued to the Mumbai operations team.',
      createdAt: daysFromNow(-2, 9),
    },
    {
      id: '90000000-0000-4000-8000-000000000016',
      inventoryStockId: getStockId(ids.products.powerBank, mumbai),
      userId: ids.users.manager,
      type: StockMovementType.IN,
      quantity: 18,
      reference: 'RECEIPT-MUM-002',
      note: 'Mumbai accessory replenishment.',
      createdAt: monthsAgo(1, 11),
    },
    {
      id: '90000000-0000-4000-8000-000000000017',
      inventoryStockId: getStockId(ids.products.mouse, mumbai),
      userId: ids.users.admin,
      type: StockMovementType.OUT,
      quantity: 7,
      reference: 'ISSUE-MUM-003',
      note: 'Issued for new employee workstations.',
      createdAt: monthsAgo(2, 17),
    },
    {
      id: '90000000-0000-4000-8000-000000000018',
      inventoryStockId: getStockId(ids.products.laptop, mumbai),
      userId: ids.users.admin,
      type: StockMovementType.IN,
      quantity: 12,
      reference: 'RECEIPT-MUM-004',
      note: 'Mumbai laptop replenishment.',
      createdAt: monthsAgo(3, 9),
    },
    {
      id: '90000000-0000-4000-8000-000000000019',
      inventoryStockId: getStockId(ids.products.paper, mumbai),
      userId: ids.users.manager,
      type: StockMovementType.OUT,
      quantity: 35,
      reference: 'ISSUE-MUM-005',
      note: 'Monthly office supply issue.',
      createdAt: monthsAgo(4, 21),
    },
    {
      id: '90000000-0000-4000-8000-000000000020',
      inventoryStockId: getStockId(ids.products.router, mumbai),
      userId: ids.users.admin,
      type: StockMovementType.ADJUSTMENT_IN,
      quantity: 2,
      reference: 'ADJ-MUM-006',
      note: 'Mumbai cycle count correction.',
      createdAt: monthsAgo(5, 6),
    },
    {
      id: '90000000-0000-4000-8000-000000000021',
      inventoryStockId: getStockId(ids.products.laptop, demoOne),
      userId: ids.users.manager,
      purchaseOrderItemId: ids.purchaseOrderItems.demoOnePartialLaptop,
      type: StockMovementType.IN,
      quantity: 4,
      reference: 'PO-DEMO-000008',
      note: 'Demo Warehouse 1 partial laptop receipt.',
      createdAt: daysFromNow(-1, 6),
    },
    {
      id: '90000000-0000-4000-8000-000000000022',
      inventoryStockId: getStockId(ids.products.monitor, demoOne),
      userId: ids.users.manager,
      purchaseOrderItemId: ids.purchaseOrderItems.demoOnePartialMonitor,
      type: StockMovementType.IN,
      quantity: 5,
      reference: 'PO-DEMO-000008',
      note: 'Demo Warehouse 1 partial monitor receipt.',
      createdAt: daysFromNow(-1, 6),
    },
    {
      id: '90000000-0000-4000-8000-000000000023',
      inventoryStockId: getStockId(ids.products.paper, demoOne),
      userId: ids.users.manager,
      type: StockMovementType.OUT,
      quantity: 10,
      reference: 'ISSUE-DW1-001',
      note: 'Office supplies issued from Demo Warehouse 1.',
      createdAt: monthsAgo(1, 14),
    },
    {
      id: '90000000-0000-4000-8000-000000000024',
      inventoryStockId: getStockId(ids.products.keyboard, demoOne),
      userId: ids.users.admin,
      type: StockMovementType.IN,
      quantity: 15,
      reference: 'RECEIPT-DW1-002',
      note: 'Demo Warehouse 1 keyboard replenishment.',
      createdAt: monthsAgo(2, 10),
    },
    {
      id: '90000000-0000-4000-8000-000000000025',
      inventoryStockId: getStockId(ids.products.chair, demoOne),
      userId: ids.users.manager,
      type: StockMovementType.OUT,
      quantity: 2,
      reference: 'ISSUE-DW1-003',
      note: 'Furniture issued from Demo Warehouse 1.',
      createdAt: monthsAgo(3, 19),
    },
    {
      id: '90000000-0000-4000-8000-000000000026',
      inventoryStockId: getStockId(ids.products.router, demoOne),
      userId: ids.users.admin,
      type: StockMovementType.ADJUSTMENT_IN,
      quantity: 2,
      reference: 'ADJ-DW1-004',
      note: 'Demo Warehouse 1 cycle count correction.',
      createdAt: monthsAgo(4, 7),
    },
    {
      id: '90000000-0000-4000-8000-000000000027',
      inventoryStockId: getStockId(ids.products.powerBank, demoOne),
      userId: ids.users.manager,
      type: StockMovementType.IN,
      quantity: 12,
      reference: 'RECEIPT-DW1-005',
      note: 'Demo Warehouse 1 accessory replenishment.',
      createdAt: monthsAgo(5, 16),
    },
    {
      id: '90000000-0000-4000-8000-000000000028',
      inventoryStockId: getStockId(ids.products.scanner, demoTwo),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.demoTwoReceivedScanner,
      type: StockMovementType.IN,
      quantity: 6,
      reference: 'PO-DEMO-000009',
      note: 'Demo Warehouse 2 scanner shipment received.',
      createdAt: daysFromNow(-12, 9),
    },
    {
      id: '90000000-0000-4000-8000-000000000029',
      inventoryStockId: getStockId(ids.products.paper, demoTwo),
      userId: ids.users.admin,
      purchaseOrderItemId: ids.purchaseOrderItems.demoTwoReceivedPaper,
      type: StockMovementType.IN,
      quantity: 40,
      reference: 'PO-DEMO-000009',
      note: 'Demo Warehouse 2 stationery shipment received.',
      createdAt: daysFromNow(-12, 9),
    },
    {
      id: '90000000-0000-4000-8000-000000000030',
      inventoryStockId: getStockId(ids.products.laptop, demoTwo),
      userId: ids.users.manager,
      type: StockMovementType.OUT,
      quantity: 2,
      reference: 'ISSUE-DW2-001',
      note: 'Laptop issued from Demo Warehouse 2.',
      createdAt: monthsAgo(1, 13),
    },
    {
      id: '90000000-0000-4000-8000-000000000031',
      inventoryStockId: getStockId(ids.products.mouse, demoTwo),
      userId: ids.users.manager,
      type: StockMovementType.IN,
      quantity: 18,
      reference: 'RECEIPT-DW2-002',
      note: 'Demo Warehouse 2 mouse replenishment.',
      createdAt: monthsAgo(2, 8),
    },
    {
      id: '90000000-0000-4000-8000-000000000032',
      inventoryStockId: getStockId(ids.products.desk, demoTwo),
      userId: ids.users.admin,
      type: StockMovementType.ADJUSTMENT_OUT,
      quantity: 1,
      reference: 'ADJ-DW2-003',
      note: 'Damaged desk removed during inspection.',
      createdAt: monthsAgo(3, 22),
    },
    {
      id: '90000000-0000-4000-8000-000000000033',
      inventoryStockId: getStockId(ids.products.monitor, demoTwo),
      userId: ids.users.manager,
      type: StockMovementType.IN,
      quantity: 10,
      reference: 'RECEIPT-DW2-004',
      note: 'Demo Warehouse 2 monitor replenishment.',
      createdAt: monthsAgo(4, 12),
    },
    {
      id: '90000000-0000-4000-8000-000000000034',
      inventoryStockId: getStockId(ids.products.paper, demoTwo),
      userId: ids.users.manager,
      type: StockMovementType.OUT,
      quantity: 20,
      reference: 'ISSUE-DW2-005',
      note: 'Office supplies issued from Demo Warehouse 2.',
      createdAt: monthsAgo(5, 18),
    },
  ];
}

async function seedStockMovements(movements: MovementSeed[]) {
  for (const movement of movements) {
    await prisma.stockMovement.upsert({
      where: {
        id: movement.id,
      },
      create: movement,
      update: {
        inventoryStockId: movement.inventoryStockId,
        userId: movement.userId,
        purchaseOrderItemId: movement.purchaseOrderItemId ?? null,
        type: movement.type,
        quantity: movement.quantity,
        transferGroupId: movement.transferGroupId ?? null,
        reference: movement.reference,
        note: movement.note,
        createdAt: movement.createdAt,
      },
    });
  }
}

async function main() {
  console.log('Seeding Smart Inventory demo data...');

  const passwordHash = await bcrypt.hash('Demo@12345', 12);

  await seedUsers(passwordHash);
  const warehouseIds = await seedWarehouses();
  await seedCategoriesAndProducts();
  await seedSuppliers();

  const stockSeeds = getStockSeeds(warehouseIds);

  const resolvedStockSeeds = await seedInventoryStocks(stockSeeds);

  await seedPurchaseOrders(warehouseIds);
  await seedStockMovements(
    getMovementSeeds(resolvedStockSeeds, warehouseIds),
  );

  console.log('Demo seed completed.');
  console.log('Admin:   admin@demo.test / Demo@12345');
  console.log('Manager: manager@demo.test / Demo@12345');
  console.log('Viewer:  viewer@demo.test / Demo@12345');
}

main()
  .catch((error: unknown) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

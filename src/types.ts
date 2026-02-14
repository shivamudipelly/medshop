export interface Medicine {
    id: number;
    name: string;
    generic_name: string;
    manufacturer: string;
    category: string;
    total_stock?: number;
}

export interface Batch {
    id: number;
    medicine_id: number;
    batch_number: string;
    expiry_date: string;
    quantity: number;
    mrp: number;
    purchase_price: number;
    selling_price: number;
    rack_location: string;
}

export interface ElectronAPI {
    getMedicines: () => Promise<Medicine[]>;
    getBatches: (medicineId: number) => Promise<Batch[]>;
    addMedicine: (data: Omit<Medicine, 'id'>) => Promise<any>;
    updateMedicine: (id: number, data: Partial<Medicine>) => Promise<any>;
    deleteMedicine: (id: number) => Promise<any>;
    addBatch: (data: any) => Promise<any>;
    createSale: (saleData: { customerName: string; customerPhone: string; items: SaleItem[]; discount?: number; tax?: number; paymentMode?: string }) => Promise<{ success: boolean; saleId: number }>;
    getDashboardStats: () => Promise<{ totalMedicines: number; lowStock: number; outOfStock: number; todaySales: number; todaySalesCount: number }>;
    getRecentSales: () => Promise<any[]>;
    getSalesByDateRange: (startDate: string, endDate: string) => Promise<any[]>;
    getSettings: () => Promise<any[]>;
    saveSetting: (key: string, value: string) => Promise<any>;
    getSalesTrend: () => Promise<{ date: string; total: number }[]>;
    getTopProducts: () => Promise<{ name: string; total_sold: number }[]>;
    getMonthlyRevenue: () => Promise<{ total: number }[]>;
    getPendingBillsCount: () => Promise<number>;
    getInventoryReport: () => Promise<any>;
    getProfitReport: (startDate: string, endDate: string) => Promise<any>;
}

export interface CartItem {
    batchId: number;
    medicineName: string;
    batchNumber: string;
    expiryDate: string;
    quantity: number;
    price: number;
    maxQuantity: number; // Available stock
}

export interface SaleItem {
    batchId: number;
    quantity: number;
    price: number;
}

declare global {
    interface Window {
        electronAPI: ElectronAPI;
    }
}

declare global {
    interface Window {
        electronAPI: {
            ping: () => Promise<any>;
            getMedicines: () => Promise<any>;
            getBatches: (id: number) => Promise<any>;
            addMedicine: (data: any) => Promise<any>;
            updateMedicine: (id: number, data: any) => Promise<any>;
            deleteMedicine: (id: number) => Promise<any>;
            addBatch: (data: any) => Promise<any>;
            createSale: (saleData: any) => Promise<any>;
            getDashboardStats: () => Promise<any>;
            getRecentSales: () => Promise<any>;
            getSalesTrend: () => Promise<any>;
            getSalesByDateRange: (startDate: string, endDate: string) => Promise<any>;
            getSettings: () => Promise<any>;
            saveSetting: (key: string, value: string) => Promise<any>;
            getTopProducts: () => Promise<any>;
            getMonthlyRevenue: () => Promise<any>;
            getPendingBillsCount: () => Promise<any>;
            getInventoryReport: () => Promise<any>;
            getProfitReport: (startDate: string, endDate: string) => Promise<any>;
            createBackup: () => Promise<any>;
            restoreBackup: () => Promise<any>;
            onDataUpdate: (callback: (type: string) => void) => () => void;
        };
    }
}

export { };

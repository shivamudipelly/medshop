import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
    ping: () => ipcRenderer.invoke('ping'),
    getMedicines: () => ipcRenderer.invoke('get-medicines'),
    getBatches: (id: number) => ipcRenderer.invoke('get-batches', id),
    addMedicine: (data: any) => ipcRenderer.invoke('add-medicine', data),
    updateMedicine: (id: number, data: any) => ipcRenderer.invoke('update-medicine', id, data),
    deleteMedicine: (id: number) => ipcRenderer.invoke('delete-medicine', id),
    addBatch: (data: any) => ipcRenderer.invoke('add-batch', data),
    createSale: (saleData: any) => ipcRenderer.invoke('create-sale', saleData),
    getDashboardStats: () => ipcRenderer.invoke('get-dashboard-stats'),
    getRecentSales: () => ipcRenderer.invoke('get-recent-sales'),
    getAllSales: () => ipcRenderer.invoke('get-all-sales'),
    getSalesTrend: () => ipcRenderer.invoke('get-sales-trend'),
    getSalesByDateRange: (startDate: string, endDate: string) => ipcRenderer.invoke('get-sales-by-date', startDate, endDate),
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSetting: (key: string, value: string) => ipcRenderer.invoke('save-setting', key, value),
    getTopProducts: () => ipcRenderer.invoke('get-top-products'),
    getMonthlyRevenue: () => ipcRenderer.invoke('get-monthly-revenue'),
    getPendingBillsCount: () => ipcRenderer.invoke('get-pending-bills-count'),
    getInventoryReport: () => ipcRenderer.invoke('get-inventory-report'),
    getProfitReport: (startDate: string, endDate: string) => ipcRenderer.invoke('get-profit-report', startDate, endDate),
    getSaleDetails: (id: number) => ipcRenderer.invoke('get-sale-details', id),
    updateSaleCustomer: (saleId: number, name: string, phone: string) => ipcRenderer.invoke('update-sale-customer', saleId, name, phone),
    createBackup: () => ipcRenderer.invoke('create-backup'),
    restoreBackup: () => ipcRenderer.invoke('restore-backup'),

    // Event Listeners
    onDataUpdate: (callback: (type: string) => void) => {
        const subscription = (_event: any, type: string) => callback(type);
        ipcRenderer.on('data-update', subscription);
        return () => ipcRenderer.removeListener('data-update', subscription);
    },
});

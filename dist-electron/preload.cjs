"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('electronAPI', {
    ping: () => electron_1.ipcRenderer.invoke('ping'),
    getMedicines: () => electron_1.ipcRenderer.invoke('get-medicines'),
    getBatches: (id) => electron_1.ipcRenderer.invoke('get-batches', id),
    addMedicine: (data) => electron_1.ipcRenderer.invoke('add-medicine', data),
    updateMedicine: (id, data) => electron_1.ipcRenderer.invoke('update-medicine', id, data),
    deleteMedicine: (id) => electron_1.ipcRenderer.invoke('delete-medicine', id),
    addBatch: (data) => electron_1.ipcRenderer.invoke('add-batch', data),
    createSale: (saleData) => electron_1.ipcRenderer.invoke('create-sale', saleData),
    getDashboardStats: () => electron_1.ipcRenderer.invoke('get-dashboard-stats'),
    getRecentSales: () => electron_1.ipcRenderer.invoke('get-recent-sales'),
    getSalesTrend: () => electron_1.ipcRenderer.invoke('get-sales-trend'),
    getSalesByDateRange: (startDate, endDate) => electron_1.ipcRenderer.invoke('get-sales-by-date', startDate, endDate),
    getSettings: () => electron_1.ipcRenderer.invoke('get-settings'),
    saveSetting: (key, value) => electron_1.ipcRenderer.invoke('save-setting', key, value),
    getTopProducts: () => electron_1.ipcRenderer.invoke('get-top-products'),
    getMonthlyRevenue: () => electron_1.ipcRenderer.invoke('get-monthly-revenue'),
    getPendingBillsCount: () => electron_1.ipcRenderer.invoke('get-pending-bills-count'),
    getInventoryReport: () => electron_1.ipcRenderer.invoke('get-inventory-report'),
    getProfitReport: (startDate, endDate) => electron_1.ipcRenderer.invoke('get-profit-report', startDate, endDate),
});

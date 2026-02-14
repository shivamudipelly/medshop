import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { initDatabase, getMedicines, getBatches, addMedicine, updateMedicine, deleteMedicine, addBatch, createSale, getDashboardStats, getRecentSales, getSalesTrend, getSettings, saveSetting, getTopProducts, getMonthlyRevenue, getPendingBillsCount, getSalesByDateRange, getInventoryReport, getProfitReport, loadDbConfig } from './database.js';

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    const isDev = process.env.NODE_ENV === 'development';
    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }
}

app.whenReady().then(async () => {
    // Load Database Configuration
    const isDev = !app.isPackaged;
    const envPath = isDev
        ? path.join(__dirname, '../.env')
        : path.join(process.resourcesPath, '.env');

    console.log('Loading .env from:', envPath);
    loadDbConfig(envPath);

    const result = await initDatabase();
    if (!result.success) {
        const { dialog } = await import('electron');
        dialog.showErrorBox(
            'Database Error',
            `Failed to connect to the database.\n\nError: ${result.error}\n\nPlease ensure MySQL is running and credentials are correct.`
        );
    }

    createWindow();

    // IPC Handlers
    ipcMain.handle('get-medicines', async () => await getMedicines());
    ipcMain.handle('get-batches', async (_, id) => await getBatches(id));
    ipcMain.handle('add-medicine', async (_, data) => await addMedicine(data));
    ipcMain.handle('update-medicine', async (_, id, data) => await updateMedicine(id, data));
    ipcMain.handle('delete-medicine', async (_, id) => await deleteMedicine(id));
    ipcMain.handle('add-batch', async (_, data) => await addBatch(data));
    ipcMain.handle('create-sale', async (_, data) => await createSale(data));

    // Dashboard Stats
    ipcMain.handle('get-dashboard-stats', async () => await getDashboardStats());
    ipcMain.handle('get-recent-sales', async () => await getRecentSales());
    ipcMain.handle('get-sales-trend', async () => await getSalesTrend());
    ipcMain.handle('get-top-products', async () => await getTopProducts());
    ipcMain.handle('get-monthly-revenue', async () => await getMonthlyRevenue());
    ipcMain.handle('get-pending-bills-count', async () => await getPendingBillsCount());

    // Reports & Settings
    ipcMain.handle('get-sales-by-date', async (_, start, end) => await getSalesByDateRange(start, end));
    ipcMain.handle('get-settings', async () => await getSettings());
    ipcMain.handle('save-setting', async (_, key, value) => await saveSetting(key, value));

    // Advanced Reports
    ipcMain.handle('get-inventory-report', async () => await getInventoryReport());
    ipcMain.handle('get-profit-report', async (_, start, end) => await getProfitReport(start, end));

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { initDatabase, getMedicines, getBatches, addMedicine, updateMedicine, deleteMedicine, addBatch, createSale, getDashboardStats, getRecentSales, getSalesTrend, getSettings, saveSetting, getTopProducts, getMonthlyRevenue, getPendingBillsCount, getSalesByDateRange, getInventoryReport, getProfitReport, loadDbConfig, getSaleDetails, updateSaleCustomer, createBackup, restoreBackup } from './database.js';

// ... (existing code) ...

// ... (existing code) ...

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 1200,
        // autoHideMenuBar: true, // Not needed with hidden titleBarStyle
        titleBarStyle: 'hidden',
        titleBarOverlay: {
            color: '#ffffff',
            symbolColor: '#000000',
            height: 40
        },
        icon: path.join(__dirname, '../public/icon.png'), // Use PNG icon
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    const isDev = process.env.NODE_ENV === 'development';
    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        // mainWindow.webContents.openDevTools();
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

    function broadcastChange(type: string) {
        if (mainWindow) {
            mainWindow.webContents.send('data-update', type);
        }
    }

    // IPC Handlers
    ipcMain.handle('get-medicines', async () => await getMedicines());
    ipcMain.handle('get-batches', async (_, id) => await getBatches(id));

    ipcMain.handle('add-medicine', async (_, data) => {
        const result = await addMedicine(data);
        broadcastChange('inventory');
        return result;
    });

    ipcMain.handle('update-medicine', async (_, id, data) => {
        const result = await updateMedicine(id, data);
        broadcastChange('inventory');
        return result;
    });

    ipcMain.handle('delete-medicine', async (_, id) => {
        const result = await deleteMedicine(id);
        broadcastChange('inventory');
        return result;
    });

    ipcMain.handle('add-batch', async (_, data) => {
        const result = await addBatch(data);
        broadcastChange('inventory');
        return result;
    });

    ipcMain.handle('create-sale', async (_, data) => {
        const result = await createSale(data);
        broadcastChange('sales');
        broadcastChange('inventory'); // Stock changes
        return result;
    });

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

    ipcMain.handle('save-setting', async (_, key, value) => {
        const result = await saveSetting(key, value);
        broadcastChange('settings');
        return result;
    });

    // Advanced Reports
    ipcMain.handle('get-inventory-report', async () => await getInventoryReport());
    ipcMain.handle('get-profit-report', async (_, start, end) => await getProfitReport(start, end));
    ipcMain.handle('get-sale-details', async (_, id) => await getSaleDetails(id));
    ipcMain.handle('update-sale-customer', async (_, saleId, name, phone) => await updateSaleCustomer(saleId, name, phone));

    // Backup & Restore IPC
    ipcMain.handle('create-backup', async () => {
        const { dialog } = await import('electron');
        const { filePath } = await dialog.showSaveDialog({
            title: 'Save Backup',
            defaultPath: `medshop_backup_${new Date().toISOString().split('T')[0]}.json`,
            filters: [{ name: 'JSON Files', extensions: ['json'] }]
        });

        if (filePath) {
            try {
                const fs = await import('fs/promises');
                const backupData = await createBackup();
                await fs.writeFile(filePath, JSON.stringify(backupData, null, 2));
                return { success: true, filePath };
            } catch (error: any) {
                console.error('Backup failed:', error);
                return { success: false, error: error.message };
            }
        }
        return { canceled: true };
    });

    ipcMain.handle('restore-backup', async () => {
        const { dialog } = await import('electron');
        const { filePaths } = await dialog.showOpenDialog({
            title: 'Select Backup File',
            filters: [{ name: 'JSON Files', extensions: ['json'] }],
            properties: ['openFile']
        });

        if (filePaths.length > 0) {
            try {
                const fs = await import('fs/promises');
                const fileContent = await fs.readFile(filePaths[0], 'utf-8');
                const backupData = JSON.parse(fileContent);
                await restoreBackup(backupData);
                return { success: true };
            } catch (error: any) {
                console.error('Restore failed:', error);
                return { success: false, error: error.message };
            }
        }
        return { canceled: true };
    });

    // Auto-Backup Logic
    const performAutoBackup = async () => {
        try {
            const settings = await getSettings() as any[];
            const lastBackup = settings.find((s: any) => s.key_name === 'last_auto_backup')?.value;
            const today = new Date().toISOString().split('T')[0];

            if (lastBackup !== today) {
                console.log('Performing daily auto-backup...');
                const fs = await import('fs/promises');
                const path = await import('path');
                const os = await import('os');

                const backupDir = path.join(os.homedir(), 'Documents', 'MedShop_Backups');
                await fs.mkdir(backupDir, { recursive: true });

                const backupData = await createBackup();
                const filePath = path.join(backupDir, `backup_${today}.json`);
                await fs.writeFile(filePath, JSON.stringify(backupData, null, 2));

                await saveSetting('last_auto_backup', today);
                console.log('Auto-backup completed:', filePath);

                // Cleanup old backups (Keep last 7)
                const files = await fs.readdir(backupDir);
                const backups = files.filter(f => f.startsWith('backup_') && f.endsWith('.json')).sort();
                if (backups.length > 7) {
                    const toDelete = backups.slice(0, backups.length - 7);
                    for (const file of toDelete) {
                        await fs.unlink(path.join(backupDir, file));
                        console.log('Deleted old backup:', file);
                    }
                }
            } else {
                console.log('Auto-backup already performed today.');
            }
        } catch (error) {
            console.error('Auto-backup failed:', error);
        }
    };

    // Run auto-backup after window creation
    setTimeout(performAutoBackup, 5000);

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

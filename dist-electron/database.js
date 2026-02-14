import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
let pool = null;
export let dbConfig = {
    host: '127.0.0.1',
    user: 'root',
    password: '',
    database: 'medshop_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};
export function loadDbConfig(envPath) {
    if (envPath) {
        dotenv.config({ path: envPath });
    }
    else {
        dotenv.config();
    }
    dbConfig = {
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'medshop_db',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    };
    console.log('Database Config Loaded:', { ...dbConfig, password: '*****' });
}
export async function initDatabase() {
    try {
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
        });
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
        await connection.end();
        pool = mysql.createPool(dbConfig);
        console.log('Database initialized successfully');
        await createTables();
        return { success: true };
    }
    catch (error) {
        console.error('Database initialization failed:', error);
        return { success: false, error: error.message };
    }
}
export function getDb() {
    if (!pool)
        throw new Error('Database not initialized');
    return pool;
}
async function createTables() {
    if (!pool)
        return;
    const connection = await pool.getConnection();
    try {
        await connection.query(`CREATE TABLE IF NOT EXISTS medicines (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, generic_name VARCHAR(255), manufacturer VARCHAR(100), category VARCHAR(50), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY unique_medicine (name, manufacturer))`);
        await connection.query(`CREATE TABLE IF NOT EXISTS batches (id INT AUTO_INCREMENT PRIMARY KEY, medicine_id INT NOT NULL, batch_number VARCHAR(50) NOT NULL, barcode VARCHAR(255), expiry_date DATE NOT NULL, quantity INT DEFAULT 0, mrp DECIMAL(10, 2), purchase_price DECIMAL(10, 2), selling_price DECIMAL(10, 2), rack_location VARCHAR(50), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE)`);
        await connection.query(`CREATE TABLE IF NOT EXISTS customers (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, phone VARCHAR(20), email VARCHAR(100), address TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
        await connection.query(`CREATE TABLE IF NOT EXISTS sales (id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT, total_amount DECIMAL(10, 2) NOT NULL, discount DECIMAL(10, 2) DEFAULT 0, tax DECIMAL(10, 2) DEFAULT 0, payment_mode VARCHAR(20) DEFAULT 'CASH', status VARCHAR(20) DEFAULT 'COMPLETED', sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (customer_id) REFERENCES customers(id))`);
        await connection.query(`CREATE TABLE IF NOT EXISTS sale_items (id INT AUTO_INCREMENT PRIMARY KEY, sale_id INT NOT NULL, batch_id INT NOT NULL, quantity INT NOT NULL, price_per_unit DECIMAL(10, 2) NOT NULL, total_price DECIMAL(10, 2) NOT NULL, FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE, FOREIGN KEY (batch_id) REFERENCES batches(id))`);
        await connection.query(`CREATE TABLE IF NOT EXISTS settings (id INT AUTO_INCREMENT PRIMARY KEY, key_name VARCHAR(255) UNIQUE NOT NULL, value TEXT, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`);
        await connection.query(`CREATE TABLE IF NOT EXISTS users (id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL, password_hash VARCHAR(255) NOT NULL, full_name VARCHAR(100), role VARCHAR(20) DEFAULT 'admin', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
        // Migrations
        try {
            const [bCols] = await connection.query("SHOW COLUMNS FROM batches LIKE 'barcode'");
            if (bCols.length === 0)
                await connection.query("ALTER TABLE batches ADD COLUMN barcode VARCHAR(255) AFTER batch_number");
            const [sCols] = await connection.query("SHOW COLUMNS FROM sales LIKE 'status'");
            if (sCols.length === 0)
                await connection.query("ALTER TABLE sales ADD COLUMN status VARCHAR(20) DEFAULT 'COMPLETED' AFTER payment_mode");
            // Add UNIQUE constraint to medicines table to prevent duplicates
            const [indexes] = await connection.query("SHOW INDEXES FROM medicines WHERE Key_name = 'unique_medicine'");
            if (indexes.length === 0) {
                console.log('Adding UNIQUE constraint to medicines table...');
                await connection.query("ALTER TABLE medicines ADD UNIQUE KEY unique_medicine (name, manufacturer)");
                console.log('UNIQUE constraint added successfully');
            }
            // Drop brand column if it exists
            const [brandCol] = await connection.query("SHOW COLUMNS FROM medicines LIKE 'brand'");
            if (brandCol.length > 0) {
                console.log('Dropping unused brand column from medicines table...');
                await connection.query("ALTER TABLE medicines DROP COLUMN brand");
                console.log('Brand column dropped successfully');
            }
        }
        catch (e) {
            console.warn("Migration warning:", e);
        }
        // Initialize default settings if table is empty
        try {
            const [settingsRows] = await connection.query('SELECT COUNT(*) as count FROM settings');
            if (settingsRows[0].count === 0) {
                console.log('Initializing default settings...');
                const defaultSettings = [
                    { key: 'shop_name', value: 'MedShop Pro' },
                    { key: 'shop_address', value: '' },
                    { key: 'shop_phone', value: '' },
                    { key: 'shop_email', value: '' },
                    { key: 'gst_number', value: '' },
                    { key: 'tax_rate', value: '5' },
                    { key: 'currency', value: 'INR' },
                    { key: 'print_header', value: 'Thank you for your purchase!' },
                    { key: 'print_footer', value: 'Visit again!' }
                ];
                for (const setting of defaultSettings) {
                    await connection.query('INSERT INTO settings (key_name, value) VALUES (?, ?)', [setting.key, setting.value]);
                }
                console.log('Default settings initialized successfully');
            }
        }
        catch (e) {
            console.warn("Settings initialization warning:", e);
        }
    }
    catch (error) {
        console.error('Error creating tables:', error);
        throw error;
    }
    finally {
        connection.release();
    }
}
// --- API Helpers ---
export async function getMedicines() {
    if (!pool)
        throw new Error('DB not initialized');
    // UPDATED QUERY: Returns aggregated stock, price, expiry
    const [rows] = await pool.query(`
    SELECT m.*, 
    COALESCE(SUM(b.quantity), 0) as total_stock,
    MIN(b.selling_price) as min_price,
    MAX(b.selling_price) as max_price,
    MIN(b.expiry_date) as nearest_expiry,
    GROUP_CONCAT(DISTINCT b.rack_location) as locations
    FROM medicines m
    LEFT JOIN batches b ON m.id = b.medicine_id
    GROUP BY m.id
    ORDER BY m.name ASC
  `);
    return rows;
}
export async function getBatches(medicineId) {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query('SELECT * FROM batches WHERE medicine_id = ? ORDER BY expiry_date ASC', [medicineId]);
    return rows;
}
export async function addMedicine(data) {
    if (!pool)
        throw new Error('DB not initialized');
    const [result] = await pool.query('INSERT INTO medicines (name, generic_name, manufacturer, category) VALUES (?, ?, ?, ?)', [data.name, data.generic_name, data.manufacturer, data.category]);
    return result;
}
export async function updateMedicine(id, data) {
    if (!pool)
        throw new Error('DB not initialized');
    const [result] = await pool.query('UPDATE medicines SET name=?, generic_name=?, manufacturer=?, category=? WHERE id=?', [data.name, data.generic_name, data.manufacturer, data.category, id]);
    return result;
}
export async function deleteMedicine(id) {
    if (!pool)
        throw new Error('DB not initialized');
    // Note: Batches will be automatically deleted due to ON DELETE CASCADE in the foreign key
    const [result] = await pool.query('DELETE FROM medicines WHERE id=?', [id]);
    return result;
}
export async function addBatch(data) {
    if (!pool)
        throw new Error('DB not initialized');
    const [result] = await pool.query('INSERT INTO batches (medicine_id, batch_number, expiry_date, quantity, mrp, purchase_price, selling_price, rack_location) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [data.medicine_id, data.batch_number, data.expiry_date, data.quantity, data.mrp, data.purchase_price, data.selling_price, data.rack_location]);
    return result;
}
export async function createSale(saleData) {
    if (!pool)
        throw new Error('DB not initialized');
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        let customerId = null;
        if (saleData.customerName) {
            const [custRows] = await connection.query('SELECT id FROM customers WHERE phone = ?', [saleData.customerPhone]);
            if (custRows.length > 0)
                customerId = custRows[0].id;
            else {
                const [newCust] = await connection.query('INSERT INTO customers (name, phone) VALUES (?, ?)', [saleData.customerName, saleData.customerPhone]);
                customerId = newCust.insertId;
            }
        }
        const subTotal = saleData.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
        const finalTotal = subTotal - (saleData.discount || 0) + (saleData.tax || 0);
        const [saleResult] = await connection.query('INSERT INTO sales (customer_id, total_amount, discount, tax, payment_mode, status, sale_date) VALUES (?, ?, ?, ?, ?, ?, NOW())', [customerId, Math.max(0, finalTotal), saleData.discount || 0, saleData.tax || 0, saleData.paymentMode || 'CASH', 'COMPLETED']);
        const saleId = saleResult.insertId;
        for (const item of saleData.items) {
            const [batchRows] = await connection.query('SELECT quantity FROM batches WHERE id = ? FOR UPDATE', [item.batchId]);
            if (batchRows.length === 0)
                throw new Error(`Batch ${item.batchId} not found`);
            if (batchRows[0].quantity < item.quantity)
                throw new Error(`Insufficient stock for batch ${item.batchId}`);
            await connection.query('UPDATE batches SET quantity = quantity - ? WHERE id = ?', [item.quantity, item.batchId]);
            await connection.query('INSERT INTO sale_items (sale_id, batch_id, quantity, price_per_unit, total_price) VALUES (?, ?, ?, ?, ?)', [saleId, item.batchId, item.quantity, item.price, item.quantity * item.price]);
        }
        await connection.commit();
        return { success: true, saleId };
    }
    catch (error) {
        await connection.rollback();
        throw error;
    }
    finally {
        connection.release();
    }
}
export async function getDashboardStats() {
    if (!pool)
        throw new Error('DB not initialized');
    const [medRows] = await pool.query('SELECT COUNT(*) as count FROM medicines');
    const [lowStockRows] = await pool.query('SELECT COUNT(*) as count FROM batches WHERE quantity < 10 AND quantity > 0');
    const [outStockRows] = await pool.query('SELECT COUNT(*) as count FROM batches WHERE quantity = 0');
    const [salesRows] = await pool.query('SELECT SUM(total_amount) as total, COUNT(*) as count FROM sales WHERE DATE(sale_date) = CURDATE()');
    return {
        totalMedicines: medRows[0].count,
        lowStock: lowStockRows[0].count,
        outOfStock: outStockRows[0].count,
        todaySales: parseFloat(salesRows[0].total || '0'),
        todaySalesCount: salesRows[0].count || 0
    };
}
export async function getRecentSales() {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query(`SELECT s.id, s.total_amount, s.sale_date, s.status, c.name as customer_name, COUNT(si.id) as item_count FROM sales s LEFT JOIN sale_items si ON s.id = si.sale_id LEFT JOIN customers c ON s.customer_id = c.id GROUP BY s.id ORDER BY s.sale_date DESC LIMIT 50`);
    return rows;
}
export async function getSalesByDateRange(startDate, endDate) {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query(`SELECT s.id, s.total_amount, s.sale_date, c.name as customer_name, COUNT(si.id) as item_count FROM sales s LEFT JOIN sale_items si ON s.id = si.sale_id LEFT JOIN customers c ON s.customer_id = c.id WHERE DATE(s.sale_date) BETWEEN ? AND ? GROUP BY s.id ORDER BY s.sale_date DESC`, [startDate, endDate]);
    return rows;
}
export async function getSalesTrend() {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query(`SELECT DATE_FORMAT(sale_date, '%Y-%m-%d') as sale_day, SUM(total_amount) as total FROM sales WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY sale_day ORDER BY sale_day ASC`);
    return rows.map((row) => ({ date: row.sale_day, total: parseFloat(row.total || '0') }));
}
export async function getSettings() {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query('SELECT * FROM settings');
    return rows;
}
export async function saveSetting(key, value) {
    if (!pool)
        throw new Error('DB not initialized');
    const [result] = await pool.query('INSERT INTO settings (key_name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?', [key, value, value]);
    return result;
}
export async function getTopProducts() {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query(`SELECT m.name, SUM(si.quantity) as total_sold FROM sale_items si JOIN batches b ON si.batch_id = b.id JOIN medicines m ON b.medicine_id = m.id GROUP BY m.id ORDER BY total_sold DESC LIMIT 5`);
    return rows;
}
export async function getMonthlyRevenue() {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query(`SELECT SUM(total_amount) as total FROM sales WHERE MONTH(sale_date) = MONTH(CURRENT_DATE()) AND YEAR(sale_date) = YEAR(CURRENT_DATE())`);
    return rows;
}
export async function getPendingBillsCount() {
    if (!pool)
        throw new Error('DB not initialized');
    const [rows] = await pool.query("SELECT COUNT(*) as count FROM sales WHERE status = 'PENDING'");
    return rows[0].count;
}
export async function getInventoryReport() {
    if (!pool)
        throw new Error('DB not initialized');
    // Total Value
    const [valRows] = await pool.query(`
        SELECT 
            COALESCE(SUM(quantity * purchase_price), 0) as total_purchase_value,
            COALESCE(SUM(quantity * selling_price), 0) as total_sales_value,
            COUNT(*) as total_batches,
            COALESCE(SUM(quantity), 0) as total_items
        FROM batches
    `);
    // Low Stock Items (< 10 units)
    const [lowStockRows] = await pool.query(`
        SELECT m.name, b.batch_number, b.quantity, b.rack_location 
        FROM batches b 
        JOIN medicines m ON b.medicine_id = m.id 
        WHERE b.quantity < 10 AND b.quantity > 0
        ORDER BY b.quantity ASC
    `);
    // Expiring Soon (< 60 days)
    const [expiryRows] = await pool.query(`
        SELECT m.name, b.batch_number, b.expiry_date, b.quantity, DATEDIFF(b.expiry_date, CURDATE()) as days_remaining 
        FROM batches b 
        JOIN medicines m ON b.medicine_id = m.id 
        WHERE b.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY)
        ORDER BY b.expiry_date ASC
    `);
    return {
        summary: valRows[0],
        lowStock: lowStockRows,
        expiring: expiryRows
    };
}
export async function getProfitReport(startDate, endDate) {
    if (!pool)
        throw new Error('DB not initialized');
    // Total Profit (Revenue - Cost of Goods Sold)
    const [profitRows] = await pool.query(`
        SELECT 
            COALESCE(SUM(si.total_price), 0) as total_revenue,
            COALESCE(SUM(si.quantity * b.purchase_price), 0) as total_cogs,
            COALESCE(SUM(si.total_price - (si.quantity * b.purchase_price)), 0) as gross_profit,
            COUNT(DISTINCT s.id) as total_sales
        FROM sales s
        JOIN sale_items si ON s.id = si.sale_id
        JOIN batches b ON si.batch_id = b.id
        WHERE DATE(s.sale_date) BETWEEN ? AND ?
    `, [startDate, endDate]);
    // Daily Profit Trend
    const [trendRows] = await pool.query(`
        SELECT 
            DATE(s.sale_date) as date,
            COALESCE(SUM(si.total_price - (si.quantity * b.purchase_price)), 0) as profit
        FROM sales s
        JOIN sale_items si ON s.id = si.sale_id
        JOIN batches b ON si.batch_id = b.id
        WHERE DATE(s.sale_date) BETWEEN ? AND ?
        GROUP BY DATE(s.sale_date)
        ORDER BY DATE(s.sale_date) ASC
    `, [startDate, endDate]);
    return {
        summary: profitRows[0],
        trend: trendRows
    };
}

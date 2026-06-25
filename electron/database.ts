import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

let pool: mysql.Pool | null = null;

export let dbConfig = {
  host: '127.0.0.1',
  user: 'root',
  password: '',
  database: 'medshop_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

export function loadDbConfig(envPath?: string) {
  if (envPath) {
    dotenv.config({ path: envPath });
  } else {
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
  } catch (error: any) {
    console.error('Database initialization failed:', error);
    return { success: false, error: error.message };
  }
}

export function getDb() {
  if (!pool) throw new Error('Database not initialized');
  return pool;
}

async function createTables() {
  if (!pool) return;
  const connection = await pool.getConnection();
  try {
    await connection.query(`CREATE TABLE IF NOT EXISTS medicines (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, generic_name VARCHAR(255), manufacturer VARCHAR(100), category VARCHAR(50), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY unique_medicine (name, manufacturer))`);
    await connection.query(`CREATE TABLE IF NOT EXISTS batches (id INT AUTO_INCREMENT PRIMARY KEY, medicine_id INT NOT NULL, batch_number VARCHAR(50) NOT NULL, expiry_date DATE NOT NULL, quantity INT DEFAULT 0, mrp DECIMAL(10, 2), purchase_price DECIMAL(10, 2), selling_price DECIMAL(10, 2), rack_location VARCHAR(50), supplier VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS customers (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, phone VARCHAR(20), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS sales (id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT, total_amount DECIMAL(10, 2) NOT NULL, discount DECIMAL(10, 2) DEFAULT 0, tax DECIMAL(10, 2) DEFAULT 0, payment_mode VARCHAR(20) DEFAULT 'CASH', status VARCHAR(20) DEFAULT 'COMPLETED', sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (customer_id) REFERENCES customers(id))`);
    await connection.query(`CREATE TABLE IF NOT EXISTS sale_items (id INT AUTO_INCREMENT PRIMARY KEY, sale_id INT NOT NULL, batch_id INT NOT NULL, quantity INT NOT NULL, price_per_unit DECIMAL(10, 2) NOT NULL, total_price DECIMAL(10, 2) NOT NULL, FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE, FOREIGN KEY (batch_id) REFERENCES batches(id))`);
    await connection.query(`CREATE TABLE IF NOT EXISTS settings (id INT AUTO_INCREMENT PRIMARY KEY, key_name VARCHAR(255) UNIQUE NOT NULL, value TEXT, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`);
    await connection.query(`CREATE TABLE IF NOT EXISTS users (id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL, password_hash VARCHAR(255) NOT NULL, full_name VARCHAR(100), role VARCHAR(20) DEFAULT 'admin', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);

    // Migrations
    try {
      // ... (existing migrations)

      // Add supplier column to batches if missing
      const [batchCols]: any = await connection.query("SHOW COLUMNS FROM batches LIKE 'supplier'");
      if (batchCols.length === 0) {
        console.log('Adding supplier column to batches table...');
        await connection.query("ALTER TABLE batches ADD COLUMN supplier VARCHAR(100) AFTER rack_location");
        console.log('Supplier column added successfully');
      }

      // Drop email and address from customers if they exist
      const [custCols]: any = await connection.query("SHOW COLUMNS FROM customers");
      const custColNames = custCols.map((c: any) => c.Field);

      if (custColNames.includes('email')) {
        console.log('Dropping unused email column from customers table...');
        await connection.query("ALTER TABLE customers DROP COLUMN email");
      }
      if (custColNames.includes('address')) {
        console.log('Dropping unused address column from customers table...');
        await connection.query("ALTER TABLE customers DROP COLUMN address");
      }

    } catch (e) {
      console.warn("Migration warning:", e);
    }

    // CLEANUP: Remove generic keys in favor of prefixed ones
    const obsoleteKeys = ['address', 'phone', 'email', 'currency'];
    if (obsoleteKeys.length > 0) {
      const placeholders = obsoleteKeys.map(() => '?').join(',');
      await connection.query(
        `DELETE FROM settings WHERE key_name IN (${placeholders})`,
        obsoleteKeys
      );
      console.log('Database cleanup: Removed obsolete generic settings keys.');
    }

    // Initialize default settings if table is empty
    try {
      const [settingsRows]: any = await connection.query('SELECT COUNT(*) as count FROM settings');
      if (settingsRows[0].count === 0) {
        console.log('Initializing default settings...');
        const defaultSettings = [
          { key: 'shop_name', value: 'MedShop Pro' },
          { key: 'shop_address', value: '' },
          { key: 'shop_phone', value: '' },
          { key: 'gst', value: '' },
          { key: 'tax_rate', value: '5' },
          // currency removed
          { key: 'print_header', value: 'Thank you for your purchase!' },
          { key: 'print_footer', value: 'Visit again!' }
        ];

        // Clean insert
        for (const setting of defaultSettings) {
          await connection.query('INSERT IGNORE INTO settings (key_name, value) VALUES (?, ?)', [setting.key, setting.value]);
        }
        console.log('Default settings initialized successfully');
      }
    } catch (e) { console.warn("Settings initialization warning:", e); }

  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  } finally {
    connection.release();
  }
}

// --- API Helpers ---

export async function getMedicines() {
  if (!pool) throw new Error('DB not initialized');
  // UPDATED QUERY: Returns aggregated stock, price, expiry
  const [rows] = await pool.query(`
    SELECT m.*, 
    COALESCE(SUM(b.quantity), 0) as total_stock,
    MIN(b.selling_price) as min_price,
    MAX(b.selling_price) as max_price,
    MAX(b.mrp) as mrp,
    MIN(b.expiry_date) as nearest_expiry,
    GROUP_CONCAT(DISTINCT b.rack_location) as locations
    FROM medicines m
    LEFT JOIN batches b ON m.id = b.medicine_id
    GROUP BY m.id
    ORDER BY m.name ASC
  `);
  return rows;
}

export async function getBatches(medicineId: number) {
  if (!pool) throw new Error('DB not initialized');
  const [rows] = await pool.query('SELECT * FROM batches WHERE medicine_id = ? ORDER BY expiry_date ASC', [medicineId]);
  return rows;
}

export async function addMedicine(data: any) {
  if (!pool) throw new Error('DB not initialized');
  const [result] = await pool.query('INSERT INTO medicines (name, generic_name, manufacturer, category) VALUES (?, ?, ?, ?)', [data.name, data.generic_name, data.manufacturer, data.category]);
  return result;
}

export async function updateMedicine(id: number, data: any) {
  if (!pool) throw new Error('DB not initialized');
  const [result] = await pool.query('UPDATE medicines SET name=?, generic_name=?, manufacturer=?, category=? WHERE id=?', [data.name, data.generic_name, data.manufacturer, data.category, id]);
  return result;
}

export async function deleteMedicine(id: number) {
  if (!pool) throw new Error('DB not initialized');
  // Note: Batches will be automatically deleted due to ON DELETE CASCADE in the foreign key
  const [result] = await pool.query('DELETE FROM medicines WHERE id=?', [id]);
  return result;
}

export async function addBatch(data: any) {
  if (!pool) throw new Error('DB not initialized');
  const [result] = await pool.query(
    'INSERT INTO batches (medicine_id, batch_number, expiry_date, quantity, mrp, purchase_price, selling_price, rack_location, supplier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      data.medicine_id,
      data.batch_number,
      data.expiry_date,
      data.quantity,
      data.mrp,
      data.purchase_price,
      data.selling_price,
      data.rack_location || null,
      data.supplier || null
    ]
  );
  return result;
}

export async function createSale(saleData: { customerName: string, customerPhone: string, items: { batchId: number, quantity: number, price: number }[], discount?: number, tax?: number, paymentMode?: string }) {
  if (!pool) throw new Error('DB not initialized');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    let customerId = null;
    if (saleData.customerName) {
      const [custRows]: any = await connection.query('SELECT id FROM customers WHERE phone = ?', [saleData.customerPhone]);
      if (custRows.length > 0) customerId = custRows[0].id;
      else {
        const [newCust]: any = await connection.query('INSERT INTO customers (name, phone) VALUES (?, ?)', [saleData.customerName, saleData.customerPhone]);
        customerId = newCust.insertId;
      }
    }

    const subTotal = saleData.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const finalTotal = subTotal - (saleData.discount || 0) + (saleData.tax || 0);

    const [saleResult]: any = await connection.query(
      'INSERT INTO sales (customer_id, total_amount, discount, tax, payment_mode, status, sale_date) VALUES (?, ?, ?, ?, ?, ?, NOW())',
      [customerId, Math.max(0, finalTotal), saleData.discount || 0, saleData.tax || 0, saleData.paymentMode || 'CASH', 'COMPLETED']
    );
    const saleId = saleResult.insertId;

    for (const item of saleData.items) {
      const [batchRows]: any = await connection.query('SELECT quantity FROM batches WHERE id = ? FOR UPDATE', [item.batchId]);
      if (batchRows.length === 0) throw new Error(`Batch ${item.batchId} not found`);
      if (batchRows[0].quantity < item.quantity) throw new Error(`Insufficient stock for batch ${item.batchId}`);

      await connection.query('UPDATE batches SET quantity = quantity - ? WHERE id = ?', [item.quantity, item.batchId]);
      await connection.query('INSERT INTO sale_items (sale_id, batch_id, quantity, price_per_unit, total_price) VALUES (?, ?, ?, ?, ?)', [saleId, item.batchId, item.quantity, item.price, item.quantity * item.price]);
    }
    await connection.commit();
    return { success: true, saleId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getDashboardStats() {
  if (!pool) throw new Error('DB not initialized');
  const [medRows]: any = await pool.query('SELECT COUNT(*) as count FROM medicines');
  const [lowStockRows]: any = await pool.query('SELECT COUNT(*) as count FROM batches WHERE quantity < 10 AND quantity > 0');
  const [outStockRows]: any = await pool.query('SELECT COUNT(*) as count FROM batches WHERE quantity = 0');
  const [salesRows]: any = await pool.query('SELECT SUM(total_amount) as total, COUNT(*) as count FROM sales WHERE DATE(sale_date) = CURDATE()');

  return {
    totalMedicines: medRows[0].count,
    lowStock: lowStockRows[0].count,
    outOfStock: outStockRows[0].count,
    todaySales: parseFloat(salesRows[0].total || '0'),
    todaySalesCount: salesRows[0].count || 0
  };
}

export async function getRecentSales() {
  if (!pool) throw new Error('DB not initialized');
  const [rows] = await pool.query(`SELECT s.id, s.total_amount, s.sale_date, s.status, s.payment_mode, c.name as customer_name, COUNT(si.id) as item_count FROM sales s LEFT JOIN sale_items si ON s.id = si.sale_id LEFT JOIN customers c ON s.customer_id = c.id GROUP BY s.id ORDER BY s.sale_date DESC LIMIT 50`);
  return rows;
}

export async function getAllSales() {
  if (!pool) throw new Error('DB not initialized');
  const [rows] = await pool.query(`SELECT s.id, s.total_amount, s.sale_date, s.status, s.payment_mode, c.name as customer_name, COUNT(si.id) as item_count FROM sales s LEFT JOIN sale_items si ON s.id = si.sale_id LEFT JOIN customers c ON s.customer_id = c.id GROUP BY s.id ORDER BY s.sale_date DESC`);
  return rows;
}

export async function getSalesByDateRange(startDate: string, endDate: string) {
  if (!pool) throw new Error('DB not initialized');
  const [rows] = await pool.query(`SELECT s.id, s.total_amount, s.sale_date, c.name as customer_name, COUNT(si.id) as item_count FROM sales s LEFT JOIN sale_items si ON s.id = si.sale_id LEFT JOIN customers c ON s.customer_id = c.id WHERE DATE(s.sale_date) BETWEEN ? AND ? GROUP BY s.id ORDER BY s.sale_date DESC`, [startDate, endDate]);
  return rows;
}

export async function getSalesTrend() {
  if (!pool) throw new Error('DB not initialized');
  const [rows]: any = await pool.query(`SELECT DATE_FORMAT(sale_date, '%Y-%m-%d') as sale_day, SUM(total_amount) as total FROM sales WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY sale_day ORDER BY sale_day ASC`);
  return rows.map((row: any) => ({ date: row.sale_day, total: parseFloat(row.total || '0') }));
}

export async function getSettings() {
  if (!pool) throw new Error('DB not initialized');
  const [rows] = await pool.query('SELECT * FROM settings');
  return rows;
}

export async function saveSetting(key: string, value: string) {
  if (!pool) throw new Error('DB not initialized');
  const [result] = await pool.query('INSERT INTO settings (key_name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?', [key, value, value]);
  return result;
}

export async function getTopProducts() {
  if (!pool) throw new Error('DB not initialized');
  const [rows] = await pool.query(`SELECT m.name, SUM(si.quantity) as total_sold FROM sale_items si JOIN batches b ON si.batch_id = b.id JOIN medicines m ON b.medicine_id = m.id GROUP BY m.id ORDER BY total_sold DESC LIMIT 5`);
  return rows;
}

export async function getMonthlyRevenue() {
  if (!pool) throw new Error('DB not initialized');
  const [rows]: any = await pool.query(`SELECT SUM(total_amount) as total FROM sales WHERE MONTH(sale_date) = MONTH(CURRENT_DATE()) AND YEAR(sale_date) = YEAR(CURRENT_DATE())`);
  return rows;
}


export async function getPendingBillsCount() {
  if (!pool) throw new Error('DB not initialized');
  const [rows]: any = await pool.query("SELECT COUNT(*) as count FROM sales WHERE status = 'PENDING'");
  return rows[0].count;
}

export async function getInventoryReport() {
  if (!pool) throw new Error('DB not initialized');

  // Total Value
  const [valRows]: any = await pool.query(`
        SELECT 
            COALESCE(SUM(quantity * purchase_price), 0) as total_purchase_value,
            COALESCE(SUM(quantity * selling_price), 0) as total_sales_value,
            COUNT(*) as total_batches,
            COALESCE(SUM(quantity), 0) as total_items
        FROM batches
    `);

  // Low Stock Items (< 10 units)
  const [lowStockRows]: any = await pool.query(`
        SELECT m.name, b.batch_number, b.quantity, b.rack_location 
        FROM batches b 
        JOIN medicines m ON b.medicine_id = m.id 
        WHERE b.quantity < 10 AND b.quantity > 0
        ORDER BY b.quantity ASC
    `);

  // Expiring Soon (< 60 days)
  const [expiryRows]: any = await pool.query(`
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

export async function getProfitReport(startDate: string, endDate: string) {
  if (!pool) throw new Error('DB not initialized');

  // Total Profit (Revenue - Cost of Goods Sold)
  const [profitRows]: any = await pool.query(`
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
  const [trendRows]: any = await pool.query(`
        SELECT 
            DATE(s.sale_date) as date,
            COALESCE(SUM(si.total_price - (si.quantity * b.purchase_price)), 0) as total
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

export async function getSaleDetails(saleId: number) {
  if (!pool) throw new Error('DB not initialized');

  console.log(`[DB] Fetching details for sale ${saleId}`);

  // get sale and customer info
  const [saleRows]: any = await pool.query(`
    SELECT s.id, s.total_amount, s.discount, s.tax, s.payment_mode, s.status, s.sale_date,
           c.name as customer_name, c.phone as customer_phone
    FROM sales s
    LEFT JOIN customers c ON s.customer_id = c.id
    WHERE s.id = ?
  `, [saleId]);

  if (saleRows.length === 0) {
    console.log(`[DB] No sale found for id ${saleId}`);
    return null;
  }

  // get items
  const [itemRows]: any = await pool.query(`
    SELECT si.id, si.quantity, si.price_per_unit, si.total_price,
           m.name as medicine_name, b.batch_number, b.expiry_date
    FROM sale_items si
    JOIN batches b ON si.batch_id = b.id
    JOIN medicines m ON b.medicine_id = m.id
    WHERE si.sale_id = ?
  `, [saleId]);

  console.log(`[DB] Found ${itemRows.length} items for sale ${saleId}`);

  return {
    ...saleRows[0],
    items: itemRows
  };
}
// Update sale customer details
export async function updateSaleCustomer(saleId: number, name: string, phone: string) {
  if (!pool) throw new Error('DB not initialized');

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    let targetCustomerId = null;

    // Logic: Find EXACT match for Name + Phone, or Create New.
    console.log(`[DB] updateSaleCustomer v2: Searching for exact match '${name}' / '${phone}'`);

    // Treat empty phone and null phone as same for comparison if needed, but strict string matching is safer for now.
    const searchPhone = phone || '';

    const [existingRows]: any = await connection.query(
      'SELECT id FROM customers WHERE name = ? AND (phone = ? OR (phone IS NULL AND ? = \'\'))',
      [name, searchPhone, searchPhone]
    );

    if (existingRows.length > 0) {
      targetCustomerId = existingRows[0].id;
      console.log(`[DB] Found exact existing customer ${targetCustomerId}. Linking sale.`);
    } else {
      console.log(`[DB] No exact match. Creating new customer record for "${name}" / "${searchPhone}"`);
      const [res]: any = await connection.query('INSERT INTO customers (name, phone) VALUES (?, ?)', [name, searchPhone]);
      targetCustomerId = res.insertId;
    }

    // Link the sale to this customer
    await connection.query('UPDATE sales SET customer_id = ? WHERE id = ?', [targetCustomerId, saleId]);

    await connection.commit();
    return { success: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// --- Backup & Restore ---

export async function createBackup() {
  if (!pool) throw new Error('DB not initialized');
  console.log('[Backup] Starting full database backup...');

  try {
    const [medicines]: any = await pool.query('SELECT * FROM medicines');
    const [batches]: any = await pool.query('SELECT * FROM batches');
    const [customers]: any = await pool.query('SELECT * FROM customers');
    const [sales]: any = await pool.query('SELECT * FROM sales');
    const [saleItems]: any = await pool.query('SELECT * FROM sale_items');
    const [settings]: any = await pool.query('SELECT * FROM settings');
    const [users]: any = await pool.query('SELECT * FROM users');

    const backupData = {
      version: 1,
      timestamp: new Date().toISOString(),
      data: {
        medicines,
        batches,
        customers,
        sales,
        sale_items: saleItems,
        settings,
        users
      }
    };

    console.log('[Backup] Backup data prepared successfully.');
    return backupData;
  } catch (error) {
    console.error('[Backup] Failed to create backup:', error);
    throw error;
  }
}

export async function restoreBackup(backupData: any) {
  if (!pool) throw new Error('DB not initialized');
  console.log('[Restore] Starting database restore...');

  if (!backupData || !backupData.data) {
    throw new Error('Invalid backup file format');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');

    // Truncate all tables
    const tables = ['sale_items', 'sales', 'batches', 'medicines', 'customers', 'settings', 'users'];
    for (const table of tables) {
      await connection.query(`TRUNCATE TABLE ${table}`);
    }

    // Insert Data
    const { medicines, batches, customers, sales, sale_items, settings, users } = backupData.data;

    const insertChunk = async (table: string, rows: any[]) => {
      if (!rows || rows.length === 0) return;
      const keys = Object.keys(rows[0]);
      const placeholders = keys.map(() => '?').join(',');
      const sql = `INSERT INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`;

      for (const row of rows) {
        // Convert date strings back to Date objects if necessary or let MySQL handle it
        await connection.query(sql, Object.values(row));
      }
    };

    await insertChunk('users', users);
    await insertChunk('settings', settings);
    await insertChunk('customers', customers);
    await insertChunk('medicines', medicines);
    await insertChunk('batches', batches);
    await insertChunk('sales', sales);
    await insertChunk('sale_items', sale_items);

    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    await connection.commit();
    console.log('[Restore] Database restored successfully.');
    return { success: true };
  } catch (error) {
    await connection.rollback();
    console.error('[Restore] Failed to restore database:', error);
    throw error;
  } finally {
    connection.release();
  }
}

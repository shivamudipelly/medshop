
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

console.log('--- Database Diagnostic Tool ---');
console.log(`Host: ${process.env.DB_HOST}`);
console.log(`User: ${process.env.DB_USER}`);
console.log(`Database: ${process.env.DB_NAME}`);
console.log('--------------------------------');

async function checkConnection() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || '127.0.0.1',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || 'Shiva@701',
        });

        console.log('✅ Connection to MySQL Server: SUCCESS');

        try {
            await connection.query(`USE \`${process.env.DB_NAME || 'medshop_db'}\``);
            console.log(`✅ Database '${process.env.DB_NAME}' selected: SUCCESS`);

            // Check for tables
            const [tables] = await connection.query('SHOW TABLES');
            console.log(`📊 Tables found: ${tables.length}`);
            tables.forEach(row => {
                console.log(` - ${Object.values(row)[0]}`);
            });

            if (tables.length > 0) {
                // Check medicines count
                const [rows] = await connection.query('SELECT COUNT(*) as count FROM medicines');
                console.log(`💊 Medicines count: ${rows[0].count}`);
            } else {
                console.log('⚠️ No tables found. Run the app to initialize tables.');
            }

        } catch (dbErr) {
            console.error(`❌ Database selection failed: ${dbErr.message}`);
        }

        await connection.end();
    } catch (err) {
        console.error('❌ Connection Failed:', err.message);
        console.log('Suggestion: Check if MySQL service is running and credentials are correct.');
    }
}

checkConnection();

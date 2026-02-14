import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'medshop_db',
};

console.log('Testing connection with:');
console.log('Host:', dbConfig.host);
console.log('User:', dbConfig.user);
console.log('Database:', dbConfig.database);
console.log('Password Length:', dbConfig.password.length);

async function testConnection() {
    try {
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
        });
        console.log('✅ Connection Successful!');
        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Connection Failed:', (error as any).message);
        process.exit(1);
    }
}

testConnection();

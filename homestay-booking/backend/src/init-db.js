import '../config/load-env.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { assertDatabaseConfig, pool } from './db/pool.js';
import { initializeDatabase } from './db/initialize.js';

export async function initializeSchema() {
    assertDatabaseConfig();
    await initializeDatabase(pool);
    console.log('Đã khởi tạo schema PostgreSQL.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    try {
        await initializeSchema();
    } catch (error) {
        console.error('Không khởi tạo được schema:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

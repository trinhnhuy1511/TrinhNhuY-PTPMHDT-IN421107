import '../config/load-env.js';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertDatabaseConfig, pool, runInTransaction } from './db/pool.js';
import { initializeDatabase } from './db/initialize.js';

export async function migrateSqliteUsers(sourcePath = resolve(
    process.env.SQLITE_SOURCE || fileURLToPath(new URL('../data/navystay.db', import.meta.url))
)) {
    assertDatabaseConfig();
    const sqlite = new DatabaseSync(sourcePath, { readOnly: true });
    try {
        const users = sqlite.prepare(`
            SELECT id, name, email, password_hash, role, phone, is_active, created_at
            FROM users
            ORDER BY id
        `).all();

        await initializeDatabase(pool);
        const imported = await runInTransaction(pool, async (client) => {
            let count = 0;
            for (const user of users) {
                const result = await client.query(`
                    INSERT INTO users (id, name, email, password_hash, role, phone, is_active, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    ON CONFLICT DO NOTHING
                `, [
                    user.id,
                    user.name,
                    user.email,
                    user.password_hash,
                    user.role,
                    user.phone || '',
                    user.is_active ? 1 : 0,
                    user.created_at,
                ]);
                count += result.rowCount;
            }

            await client.query(`
                SELECT setval(
                    pg_get_serial_sequence('users', 'id'),
                    COALESCE((SELECT MAX(id) FROM users), 1),
                    EXISTS (SELECT 1 FROM users)
                )
            `);
            return count;
        });

        console.log(`Đã nhập ${imported} tài khoản từ ${sourcePath}.`);
        console.log('Reset token cũ không được nhập.');
        return imported;
    } finally {
        sqlite.close();
    }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    try {
        await migrateSqliteUsers();
    } catch (error) {
        console.error('Không nhập được tài khoản SQLite:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

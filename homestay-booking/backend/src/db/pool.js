import '../../config/load-env.js';
import pg from 'pg';

const { Pool, types } = pg;

types.setTypeParser(20, (value) => Number(value));

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.PG_POOL_MAX || 10),
});

export function assertDatabaseConfig() {
    if (!process.env.DATABASE_URL) {
        throw new Error('Thiếu cấu hình DATABASE_URL cho PostgreSQL.');
    }
}

export async function queryOne(db, sql, params = []) {
    const result = await db.query(sql, params);
    return result.rows[0] || null;
}

export async function queryMany(db, sql, params = []) {
    const result = await db.query(sql, params);
    return result.rows;
}

export async function runInTransaction(db, callback) {
    const client = await db.connect();
    let started = false;
    try {
        await client.query('BEGIN');
        started = true;
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        if (started) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                throw new AggregateError([error, rollbackError], 'PostgreSQL transaction and rollback failed.');
            }
        }
        throw error;
    } finally {
        client.release();
    }
}

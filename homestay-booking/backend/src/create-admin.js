import '../config/load-env.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { pool, assertDatabaseConfig } from './db/pool.js';
import { hashPassword } from './auth/auth.utils.js';
import { initializeDatabase } from './db/initialize.js';

export async function createAdminAccount() {
    assertDatabaseConfig();
    const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('ADMIN_EMAIL chưa được cấu hình hợp lệ.');
    }
    if (password.length < 12) {
        throw new Error('ADMIN_PASSWORD phải có ít nhất 12 ký tự.');
    }

    await initializeDatabase(pool);
    const existing = await pool.query('SELECT id, role FROM users WHERE email = $1', [email]);
    if (existing.rows[0]) {
        if (existing.rows[0].role !== 'admin') {
            throw new Error('Email đã tồn tại và không phải tài khoản admin; không tự ý đổi vai trò.');
        }
        console.log('Tài khoản admin đã tồn tại; không thay đổi mật khẩu.');
    } else {
        await pool.query(`
            INSERT INTO users (name, email, password_hash, role)
            VALUES ('Quản trị viên NavyStay', $1, $2, 'admin')
        `, [email, hashPassword(password)]);
        console.log('Đã tạo tài khoản admin.');
    }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    try {
        await createAdminAccount();
    } catch (error) {
        console.error('Không tạo được tài khoản admin:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

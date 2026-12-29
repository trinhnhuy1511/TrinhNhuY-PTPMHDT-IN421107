import crypto from 'node:crypto';
import { authenticate } from '../middleware/auth.js';
import { runInTransaction } from '../db/pool.js';
import { hashPassword, hashResetToken, signToken, verifyPassword } from '../auth/auth.utils.js';
import { createAuthAuditObserver, createAuthObserverPublisher } from '../auth/auth-events.js';
import { createPasswordResetDeliveryStrategy } from '../auth/password-reset-delivery.js';
import { createAsyncRouter } from '../utils/async-router.js';

const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

function validatePassword(password) {
    if (typeof password !== 'string' || password.length < 6) {
        return 'Mật khẩu phải có ít nhất 6 ký tự.';
    }
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password)) {
        return 'Mật khẩu cần có chữ hoa, chữ số và ký tự đặc biệt.';
    }
    return null;
}

function publicUser(row) {
    const { password_hash: _passwordHash, ...user } = row;
    return user;
}

export function createAuthRouter(db, { observers = [createAuthAuditObserver()] } = {}) {
    const router = createAsyncRouter();
    const authEvents = createAuthObserverPublisher(observers);

    router.post('/register', async (req, res) => {
        const { name, email, password, role = 'guest', phone = '' } = req.body || {};
        if (typeof name !== 'string' || name.trim().length < 2) {
            return res.status(400).json({ error: 'Họ tên phải có ít nhất 2 ký tự.' });
        }
        if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({ error: 'Email không hợp lệ.' });
        }
        const passwordError = validatePassword(password);
        if (passwordError) return res.status(400).json({ error: passwordError });
        if (!['guest', 'host'].includes(role)) {
            return res.status(400).json({ error: 'Vai trò phải là guest hoặc host.' });
        }

        try {
            const result = await db.query(`
                INSERT INTO users (name, email, password_hash, role, phone)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING id, name, email, role, phone, is_active, created_at
            `, [
                name.trim(),
                email.trim().toLowerCase(),
                hashPassword(password),
                role,
                String(phone || '').trim(),
            ]);
            const user = result.rows[0];
            const token = signToken({ sub: user.id, role: user.role });
            await authEvents.publish({ action: 'register', outcome: 'success', userId: user.id });
            return res.status(201).json({ user, token });
        } catch (error) {
            if (error.code === '23505') {
                return res.status(409).json({ error: 'Email này đã được đăng ký.' });
            }
            throw error;
        }
    });

    router.post('/login', async (req, res) => {
        const { email, password } = req.body || {};
        if (!email || !password) {
            return res.status(400).json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
        }
        const result = await db.query(`
            SELECT id, name, email, password_hash, role, phone, is_active, created_at
            FROM users WHERE email = $1
        `, [String(email).trim().toLowerCase()]);
        const row = result.rows[0];
        if (!row || !verifyPassword(String(password), row.password_hash)) {
            await authEvents.publish({ action: 'login', outcome: 'failure' });
            return res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
        }
        if (!Number(row.is_active)) {
            await authEvents.publish({ action: 'login', outcome: 'blocked', userId: row.id });
            return res.status(403).json({ error: 'Tài khoản của bạn đã bị khóa.' });
        }
        const user = publicUser(row);
        const token = signToken({ sub: user.id, role: user.role });
        await authEvents.publish({ action: 'login', outcome: 'success', userId: user.id });
        return res.json({ user, token });
    });

    router.post('/forgot-password', async (req, res) => {
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ error: 'Vui lòng nhập email hợp lệ.' });
        }
        const deliveryStrategy = createPasswordResetDeliveryStrategy({
            smtpHost: process.env.SMTP_HOST,
            smtpUser: process.env.SMTP_USER,
            smtpPass: process.env.SMTP_PASS,
            smtpPort: process.env.SMTP_PORT,
            smtpSecure: process.env.SMTP_SECURE,
            emailFrom: process.env.EMAIL_FROM,
            nodeEnv: process.env.NODE_ENV,
        });
        if (deliveryStrategy.mode === 'unavailable') {
            await authEvents.publish({ action: 'password_reset_email', outcome: 'unavailable' });
            return res.status(503).json({
                error: 'Chức năng quên mật khẩu chưa được cấu hình dịch vụ gửi email.',
            });
        }

        const result = await db.query(
            'SELECT id FROM users WHERE email = $1 AND is_active = 1',
            [email]
        );
        if (!result.rows[0]) {
            await authEvents.publish({ action: 'password_reset_requested', outcome: 'accepted' });
            return res.json({ message: 'Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.' });
        }

        const rawToken = crypto.randomBytes(32).toString('hex');
        await runInTransaction(db, async (client) => {
            await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [result.rows[0].id]);
            await client.query(`
                INSERT INTO password_reset_tokens (token_hash, user_id, expires_at)
                VALUES ($1, $2, $3)
            `, [hashResetToken(rawToken), result.rows[0].id, Date.now() + PASSWORD_RESET_TTL_MS]);
        });

        const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
        const resetUrl = `${frontendUrl}/?reset_token=${encodeURIComponent(rawToken)}`;
        if (deliveryStrategy.mode === 'development') {
            await authEvents.publish({ action: 'password_reset_requested', outcome: 'accepted' });
            return res.json({
                message: 'Đã tạo liên kết đặt lại mật khẩu.',
                ...await deliveryStrategy.deliver({ email, resetUrl }),
            });
        }
        const transporter = deliveryStrategy.createTransport();
        try {
            await deliveryStrategy.deliver({ transporter, email, resetUrl });
        } catch (error) {
            await runInTransaction(db, async (client) => {
                await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [result.rows[0].id]);
            });
            await authEvents.publish({ action: 'password_reset_email', outcome: 'failure' });
            return res.status(503).json({
                error: 'Không thể gửi email đặt lại mật khẩu. Vui lòng kiểm tra cấu hình SMTP.',
            });
        }
        await authEvents.publish({ action: 'password_reset_requested', outcome: 'accepted' });
        return res.json({
            message: 'Liên kết đặt lại mật khẩu đã được gửi đến email của bạn.',
        });
    });

    router.post('/reset-password', async (req, res) => {
        const { token, password, confirmPassword } = req.body || {};
        if (typeof token !== 'string' || !token) {
            return res.status(400).json({ error: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' });
        }
        const passwordError = validatePassword(password);
        if (passwordError) return res.status(400).json({ error: passwordError });
        if (password !== confirmPassword) {
            return res.status(400).json({ error: 'Xác nhận mật khẩu mới không khớp.' });
        }

        const tokenHash = hashResetToken(token);
        const userId = await runInTransaction(db, async (client) => {
            const reset = await client.query(`
                DELETE FROM password_reset_tokens
                WHERE token_hash = $1 AND expires_at > $2
                RETURNING user_id
            `, [tokenHash, Date.now()]);
            if (!reset.rows[0]) {
                await client.query('DELETE FROM password_reset_tokens WHERE token_hash = $1', [tokenHash]);
                return null;
            }
            await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
                hashPassword(password),
                reset.rows[0].user_id,
            ]);
            await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [
                reset.rows[0].user_id,
            ]);
            return reset.rows[0].user_id;
        });
        if (!userId) {
            return res.status(400).json({ error: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' });
        }
        await authEvents.publish({
            action: 'password_reset_completed',
            outcome: 'success',
            userId,
        });
        return res.json({ message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.' });
    });

    router.get('/me', authenticate(db), (req, res) => res.json({ user: req.user }));

    router.put('/profile', authenticate(db), async (req, res) => {
        const { name, phone = '' } = req.body || {};
        if (typeof name !== 'string' || name.trim().length < 2) {
            return res.status(400).json({ error: 'Họ tên phải có ít nhất 2 ký tự.' });
        }
        const result = await db.query(`
            UPDATE users SET name = $1, phone = $2
            WHERE id = $3
            RETURNING id, name, email, role, phone, is_active, created_at
        `, [name.trim(), String(phone || '').trim(), req.user.id]);
        await authEvents.publish({
            action: 'profile_updated',
            outcome: 'success',
            userId: req.user.id,
        });
        return res.json({
            user: result.rows[0],
            message: 'Cập nhật thông tin tài khoản thành công!',
        });
    });

    router.post('/change-password', authenticate(db), async (req, res) => {
        const { current_password, new_password, confirm_password } = req.body || {};
        if (!current_password || !new_password || !confirm_password) {
            return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu.' });
        }
        const passwordError = validatePassword(new_password);
        if (passwordError) return res.status(400).json({ error: passwordError });
        if (new_password !== confirm_password) {
            return res.status(400).json({ error: 'Xác nhận mật khẩu mới không khớp.' });
        }

        const result = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
        if (!result.rows[0]) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
        if (!verifyPassword(current_password, result.rows[0].password_hash)) {
            return res.status(400).json({ error: 'Mật khẩu hiện tại không chính xác.' });
        }
        if (verifyPassword(new_password, result.rows[0].password_hash)) {
            return res.status(400).json({ error: 'Mật khẩu mới phải khác mật khẩu hiện tại.' });
        }

        await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
            hashPassword(new_password),
            req.user.id,
        ]);
        await authEvents.publish({
            action: 'password_changed',
            outcome: 'success',
            userId: req.user.id,
        });
        return res.json({ message: 'Đổi mật khẩu thành công!' });
    });

    return router;
}

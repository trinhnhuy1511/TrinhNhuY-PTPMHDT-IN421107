import { authenticate, requireRole } from '../middleware/auth.js';
import { createAsyncRouter } from '../utils/async-router.js';
import { queryMany, queryOne } from '../db/pool.js';

export function createAdminRouter(db) {
    const router = createAsyncRouter();
    router.use(authenticate(db), requireRole('admin'));

    router.get('/stats', async (_req, res) => {
        const [users, homestays, bookings] = await Promise.all([
            queryOne(db, "SELECT COUNT(*) AS count FROM users WHERE role <> 'admin'"),
            queryOne(db, 'SELECT COUNT(*) AS count FROM rooms'),
            queryOne(db, 'SELECT COUNT(*) AS count FROM bookings'),
        ]);

        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);
            const nextKey = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}-01`;
            const monthStart = `${key}-01`;
            const revenue = await queryOne(db, `
                SELECT COALESCE(SUM(
                    CASE
                        WHEN no_show_at IS NOT NULL AND deposit_status = 'forfeited' THEN deposit_amount
                        WHEN status = 'cancelled' THEN 0
                        ELSE COALESCE(final_price, total_price, 0)
                    END
                ), 0) AS total
                FROM bookings
                WHERE created_at >= $1 AND created_at < $2
            `, [monthStart, nextKey]);
            months.push({ month: key, revenue: Number(revenue.total || 0) });
        }

        return res.json({
            stats: {
                users: Number(users.count),
                homestays: Number(homestays.count),
                bookings: Number(bookings.count),
            },
            revenue_by_month: months,
        });
    });

    router.get('/users', async (_req, res) => {
        const users = await queryMany(db, `
            SELECT id, name, email, role, phone, is_active, created_at
            FROM users
            ORDER BY (role = 'admin') DESC, created_at DESC, id DESC
        `);
        return res.json({ users });
    });

    router.patch('/users/:id/toggle', async (req, res) => {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'ID tài khoản không hợp lệ.' });
        }
        const user = await queryOne(db, 'SELECT id, role, is_active FROM users WHERE id = $1', [id]);
        if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
        if (user.role === 'admin') {
            return res.status(403).json({ error: 'Không thể khóa tài khoản quản trị.' });
        }
        const isActive = Number(user.is_active) ? 0 : 1;
        await db.query('UPDATE users SET is_active = $1 WHERE id = $2', [isActive, id]);
        return res.json({ id, is_active: Boolean(isActive) });
    });

    router.get('/rooms', async (_req, res) => {
        const rooms = await queryMany(db, `
            SELECT r.*, u.name AS host_name, u.email AS host_email,
                   (SELECT COUNT(*) FROM room_units ru WHERE ru.room_id = r.id) AS unit_count
            FROM rooms r
            JOIN users u ON u.id = r.host_id
            ORDER BY CASE r.approval_status WHEN 'pending' THEN 0 ELSE 1 END,
                     r.created_at DESC, r.id DESC
        `);
        return res.json({ rooms });
    });

    router.patch('/rooms/:id/approval', async (req, res) => {
        const id = Number(req.params.id);
        const status = String(req.body?.status || '');
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'ID homestay không hợp lệ.' });
        }
        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Trạng thái duyệt không hợp lệ.' });
        }
        const room = await queryOne(db, 'SELECT id FROM rooms WHERE id = $1', [id]);
        if (!room) return res.status(404).json({ error: 'Không tìm thấy homestay.' });
        await db.query(`
            UPDATE rooms
            SET approval_status = $1,
                approved_at = CASE WHEN $1 = 'approved' THEN CURRENT_TIMESTAMP ELSE NULL END,
                is_active = CASE WHEN $1 = 'approved' THEN 1 ELSE 0 END
            WHERE id = $2
        `, [status, id]);
        return res.json({ id, approval_status: status });
    });

    router.get('/reviews', async (_req, res) => {
        const reviews = await queryMany(db, `
            SELECT rv.*, u.name AS guest_name, u.email AS guest_email, r.title AS room_title
            FROM reviews rv
            JOIN users u ON u.id = rv.guest_id
            JOIN rooms r ON r.id = rv.room_id
            ORDER BY rv.created_at DESC, rv.id DESC
        `);
        return res.json({ reviews });
    });

    router.patch('/reviews/:id/visibility', async (req, res) => {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'ID đánh giá không hợp lệ.' });
        }
        const hidden = req.body?.hidden === true ? 1 : 0;
        const review = await queryOne(db, 'SELECT id FROM reviews WHERE id = $1', [id]);
        if (!review) return res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
        await db.query('UPDATE reviews SET is_hidden = $1 WHERE id = $2', [hidden, id]);
        return res.json({ id, is_hidden: Boolean(hidden) });
    });

    router.delete('/reviews/:id', async (req, res) => {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'ID đánh giá không hợp lệ.' });
        }
        const result = await db.query('DELETE FROM reviews WHERE id = $1', [id]);
        if (!result.rowCount) return res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
        return res.json({ deleted: true, id });
    });

    return router;
}

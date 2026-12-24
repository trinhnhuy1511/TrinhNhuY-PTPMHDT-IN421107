import { authenticate, requireRole } from '../middleware/auth.js';
import { createAsyncRouter } from '../utils/async-router.js';
import { queryMany, queryOne } from '../db/pool.js';
import { formatRoomRow } from '../utils/rooms.js';

export function createFavoritesRouter(db) {
    const router = createAsyncRouter();

    router.get('/', authenticate(db), requireRole('guest'), async (req, res) => {
        const rows = await queryMany(db, `
            SELECT r.*,
                h.name AS host_name,
                COALESCE(AVG(rv.rating), 0) AS avg_rating,
                COUNT(DISTINCT rv.id) AS review_count,
                (SELECT COUNT(*) FROM room_units un WHERE un.room_id = r.id AND un.is_active = 1) AS units_total,
                (SELECT MIN(un.price_per_night) FROM room_units un WHERE un.room_id = r.id AND un.is_active = 1) AS min_price,
                (SELECT MAX(un.max_guests) FROM room_units un WHERE un.room_id = r.id AND un.is_active = 1) AS max_capacity,
                f.created_at AS favorited_at
            FROM user_favorites f
            JOIN rooms r ON r.id = f.room_id
            JOIN users h ON h.id = r.host_id
            LEFT JOIN reviews rv ON rv.room_id = r.id AND rv.is_hidden = 0
            WHERE f.user_id = $1 AND r.is_active = 1 AND r.approval_status = 'approved'
            GROUP BY r.id, h.id, f.created_at
            ORDER BY f.created_at DESC
        `, [req.user.id]);
        return res.json({ favorites: rows.map(formatRoomRow) });
    });

    router.post('/:roomId', authenticate(db), requireRole('guest'), async (req, res) => {
        const roomId = Number(req.params.roomId);
        if (!Number.isInteger(roomId) || roomId <= 0) {
            return res.status(400).json({ error: 'ID homestay không hợp lệ.' });
        }
        const room = await queryOne(db, `
            SELECT id FROM rooms
            WHERE id = $1 AND is_active = 1 AND approval_status = 'approved'
        `, [roomId]);
        if (!room) {
            return res.status(404).json({ error: 'Không tìm thấy homestay đang hoạt động.' });
        }
        await db.query(`
            INSERT INTO user_favorites (user_id, room_id)
            VALUES ($1, $2)
            ON CONFLICT (user_id, room_id) DO NOTHING
        `, [req.user.id, roomId]);
        return res.status(201).json({ room_id: roomId, is_favorite: true });
    });

    router.delete('/:roomId', authenticate(db), requireRole('guest'), async (req, res) => {
        const roomId = Number(req.params.roomId);
        if (!Number.isInteger(roomId) || roomId <= 0) {
            return res.status(400).json({ error: 'ID homestay không hợp lệ.' });
        }
        await db.query('DELETE FROM user_favorites WHERE user_id = $1 AND room_id = $2', [
            req.user.id,
            roomId,
        ]);
        return res.json({ room_id: roomId, is_favorite: false });
    });

    return router;
}

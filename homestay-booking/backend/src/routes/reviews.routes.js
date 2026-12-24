import { authenticate, requireRole } from '../middleware/auth.js';
import { createAsyncRouter } from '../utils/async-router.js';
import { queryMany, queryOne } from '../db/pool.js';

export function createReviewsRouter(db) {
    const router = createAsyncRouter();

    router.post('/', authenticate(db), requireRole('guest'), async (req, res) => {
        const { booking_id, rating, comment = '' } = req.body || {};
        const bookingId = Number(booking_id);
        const ratingNum = Number(rating);
        const trimmedComment = String(comment || '').trim();
        if (!Number.isInteger(bookingId) || bookingId <= 0) {
            return res.status(400).json({ error: 'Mã đơn đặt phòng không hợp lệ.' });
        }
        if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            return res.status(400).json({ error: 'Số sao đánh giá phải từ 1 đến 5.' });
        }
        if (trimmedComment.length < 5) {
            return res.status(400).json({ error: 'Nội dung đánh giá phải có ít nhất 5 ký tự.' });
        }

        const booking = await queryOne(db, 'SELECT * FROM bookings WHERE id = $1', [bookingId]);
        if (!booking) return res.status(404).json({ error: 'Không tìm thấy đơn đặt phòng.' });
        if (booking.guest_id !== req.user.id) {
            return res.status(403).json({ error: 'Bạn không thể đánh giá đơn đặt phòng của người khác.' });
        }
        if (booking.status !== 'checked_out') {
            return res.status(403).json({ error: 'Chỉ khách đã trả phòng mới được phép đánh giá homestay.' });
        }

        try {
            const result = await db.query(`
                INSERT INTO reviews (booking_id, room_id, guest_id, rating, comment)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING *
            `, [bookingId, booking.room_id, req.user.id, ratingNum, trimmedComment]);
            const review = result.rows[0];
            const guest = await queryOne(db, 'SELECT name FROM users WHERE id = $1', [req.user.id]);
            return res.status(201).json({ review: { ...review, guest_name: guest.name } });
        } catch (error) {
            if (error.code === '23505') {
                return res.status(409).json({ error: 'Bạn đã đánh giá cho chuyến đi này rồi.' });
            }
            throw error;
        }
    });

    router.get('/room/:roomId', async (req, res) => {
        const roomId = Number(req.params.roomId);
        if (!Number.isInteger(roomId) || roomId <= 0) {
            return res.status(400).json({ error: 'ID phòng không hợp lệ.' });
        }
        const [reviews, summary] = await Promise.all([
            queryMany(db, `
                SELECT rv.*, u.name AS guest_name, b.check_in, b.check_out
                FROM reviews rv
                JOIN users u ON u.id = rv.guest_id
                JOIN bookings b ON b.id = rv.booking_id
                WHERE rv.room_id = $1 AND rv.is_hidden = 0
                ORDER BY rv.created_at DESC, rv.id DESC
            `, [roomId]),
            queryOne(db, `
                SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(*) AS review_count
                FROM reviews
                WHERE room_id = $1 AND is_hidden = 0
            `, [roomId]),
        ]);
        return res.json({
            reviews,
            avg_rating: Number(Number(summary.avg_rating || 0).toFixed(1)),
            review_count: Number(summary.review_count || 0),
        });
    });

    return router;
}

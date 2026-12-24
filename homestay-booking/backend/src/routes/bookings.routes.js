import { authenticate, requireRole } from '../middleware/auth.js';
import { runInTransaction, queryMany, queryOne } from '../db/pool.js';
import { createAsyncRouter } from '../utils/async-router.js';
import { diffNights, getTodayDateStr, isValidDateStr } from '../utils/dates.js';

function enrichBooking(row, today) {
    if (!row) return null;
    let roomImages = [];
    try {
        roomImages = JSON.parse(row.room_images || '[]');
    } catch {
        roomImages = [];
    }

    const checkinDateReached = today >= row.check_in;
    const checkinExpired = today > row.check_out;
    const checkinValidToday = row.status === 'confirmed'
        && !row.no_show_at
        && checkinDateReached
        && !checkinExpired;
    const hasReview = Boolean(row.review_id);
    const originalCheckOut = row.original_check_out || row.check_out;
    const earlyCheckout = row.status === 'checked_out'
        && Boolean(row.original_check_out && row.check_out < row.original_check_out);

    let earlyCheckoutPreview = null;
    if (row.status === 'checked_in' && today < row.check_out && row.price_per_night) {
        const effectiveOut = today < row.check_in ? row.check_in : today;
        const actualNights = Math.max(0, diffNights(row.check_in, effectiveOut));
        const unusedNights = Math.max(0, row.nights - actualNights);
        const refundAmount = unusedNights * Number(row.price_per_night);
        earlyCheckoutPreview = {
            is_early: unusedNights > 0,
            effective_check_out: effectiveOut,
            actual_nights: actualNights,
            unused_nights: unusedNights,
            refund_amount: refundAmount,
            final_price: Math.max(0, Number(row.total_price) - refundAmount),
        };
    }

    return {
        ...row,
        room_images: roomImages,
        has_review: hasReview,
        can_review: row.status === 'checked_out' && !hasReview,
        checkin_valid_today: checkinValidToday,
        checkin_date_reached: checkinDateReached,
        checkin_expired: checkinExpired,
        checkout_requested: row.status === 'checked_in' && Boolean(row.checkout_requested_at),
        original_check_out: originalCheckOut,
        is_early_checkout: earlyCheckout,
        early_checkout_preview: earlyCheckoutPreview,
    };
}

export function validateCheckinEligibility(booking, today = getTodayDateStr()) {
    if (!booking) return { ok: false, status: 404, error: 'Không tìm thấy đơn đặt phòng.' };
    if (booking.status === 'cancelled') {
        return { ok: false, status: 400, error: 'Đơn đặt phòng này đã bị hủy, không thể nhận phòng.' };
    }
    if (booking.no_show_at) {
        return { ok: false, status: 400, error: 'Đơn đặt phòng đã được xác nhận khách không đến.' };
    }
    if (booking.status === 'checked_in') {
        return { ok: false, status: 400, error: 'Khách đã hoàn tất nhận phòng trước đó.' };
    }
    if (booking.status === 'checked_out') {
        return { ok: false, status: 400, error: 'Đơn đặt phòng này đã trả phòng.' };
    }
    if (today < booking.check_in) {
        return {
            ok: false,
            status: 400,
            error: `Chưa đến ngày nhận phòng. Chỉ được nhận phòng từ ngày đến (${booking.check_in}). Hôm nay là ${today}.`,
        };
    }
    if (today > booking.check_out) {
        return {
            ok: false,
            status: 400,
            error: `Đơn đặt phòng đã quá hạn trả phòng (${booking.check_out}), không thể nhận phòng.`,
        };
    }
    return { ok: true };
}

function bookingDetailsSql(whereClause) {
    return `
        SELECT b.*, r.title AS room_title, r.location AS room_location,
               r.address AS room_address, r.images AS room_images,
               (b.total_price / b.nights) AS price_per_night,
               un.name AS unit_name, h.name AS host_name, h.phone AS host_phone,
               g.name AS guest_name, g.phone AS guest_phone,
               rv.id AS review_id, rv.rating AS review_rating, rv.comment AS review_comment
        FROM bookings b
        JOIN rooms r ON r.id = b.room_id
        LEFT JOIN room_units un ON un.id = b.unit_id
        JOIN users h ON h.id = r.host_id
        JOIN users g ON g.id = b.guest_id
        LEFT JOIN reviews rv ON rv.booking_id = b.id
        WHERE ${whereClause}
    `;
}

export function createBookingsRouter(db, options = {}) {
    const router = createAsyncRouter();
    const getToday = options.getToday || getTodayDateStr;

    router.post('/', authenticate(db), requireRole('guest'), async (req, res) => {
        const {
            room_id,
            unit_id,
            check_in,
            check_out,
            guests_count = 1,
            guest_note = '',
            payment_method = 'arrival',
        } = req.body || {};
        let roomId = Number(room_id);
        const unitIdInput = unit_id === undefined || unit_id === null || unit_id === ''
            ? null
            : Number(unit_id);
        const guestsCount = Number(guests_count);

        if (unitIdInput === null && (!Number.isInteger(roomId) || roomId <= 0)) {
            return res.status(400).json({ error: 'Vui lòng chọn homestay và phòng muốn đặt.' });
        }
        if (unitIdInput !== null && (!Number.isInteger(unitIdInput) || unitIdInput <= 0)) {
            return res.status(400).json({ error: 'Phòng không hợp lệ.' });
        }
        if (!isValidDateStr(check_in) || !isValidDateStr(check_out)) {
            return res.status(400).json({ error: 'Ngày nhận phòng hoặc trả phòng không hợp lệ (YYYY-MM-DD).' });
        }
        const today = getToday();
        if (check_in < today) {
            return res.status(400).json({ error: `Ngày nhận phòng không được nhỏ hơn hôm nay (${today}).` });
        }
        if (check_in >= check_out) {
            return res.status(400).json({ error: 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.' });
        }
        if (!Number.isInteger(guestsCount) || guestsCount < 1) {
            return res.status(400).json({ error: 'Số lượng khách phải lớn hơn hoặc bằng 1.' });
        }
        if (!['arrival', 'deposit_30'].includes(payment_method)) {
            return res.status(400).json({ error: 'Phương thức thanh toán không hợp lệ.' });
        }

        const nights = diffNights(check_in, check_out);
        const result = await runInTransaction(db, async (client) => {
            let unit;
            if (unitIdInput !== null) {
                unit = await queryOne(client, 'SELECT * FROM room_units WHERE id = $1 FOR UPDATE', [unitIdInput]);
                if (!unit) return { status: 404, error: 'Phòng này không tồn tại.' };
                if (Number.isInteger(roomId) && roomId > 0 && roomId !== unit.room_id) {
                    return { status: 400, error: 'Phòng được chọn không thuộc homestay này.' };
                }
                roomId = unit.room_id;
            } else {
                const candidates = await queryMany(client, `
                    SELECT * FROM room_units
                    WHERE room_id = $1 AND is_active = 1
                    FOR UPDATE
                `, [roomId]);
                if (candidates.length !== 1) {
                    return { status: 400, error: 'Vui lòng chọn một phòng cụ thể trong homestay.' };
                }
                [unit] = candidates;
            }

            const room = await queryOne(client, 'SELECT * FROM rooms WHERE id = $1 FOR UPDATE', [roomId]);
            if (!room) return { status: 404, error: 'Homestay không tồn tại.' };
            if (!Number(room.is_active) || !Number(unit.is_active)) {
                return { status: 400, error: 'Phòng này hiện đang tạm ngưng nhận khách.' };
            }
            if (room.approval_status !== 'approved') {
                return { status: 400, error: 'Homestay này chưa được quản trị viên duyệt.' };
            }
            if (guestsCount > unit.max_guests) {
                return { status: 400, error: `Phòng chỉ tiếp nhận tối đa ${unit.max_guests} khách.` };
            }

            const conflict = await queryOne(client, `
                SELECT id, check_in, check_out FROM bookings
                WHERE unit_id = $1
                  AND status IN ('confirmed', 'checked_in')
                  AND no_show_at IS NULL
                  AND check_in < $2
                  AND check_out > $3
                LIMIT 1
            `, [unit.id, check_out, check_in]);
            if (conflict) {
                return {
                    status: 409,
                    error: `Phòng đã có người đặt trùng ngày (${conflict.check_in} → ${conflict.check_out}). Một phòng không thể có hai lượt đặt trùng ngày.`,
                };
            }

            const totalPrice = nights * unit.price_per_night;
            const depositAmount = payment_method === 'deposit_30' ? Math.round(totalPrice * 0.3) : 0;
            const depositStatus = payment_method === 'deposit_30' ? 'demo_paid' : 'not_required';
            const inserted = await client.query(`
                INSERT INTO bookings (
                    room_id, unit_id, guest_id, check_in, check_out, guests_count,
                    nights, total_price, original_check_out, actual_nights, refund_amount, final_price,
                    payment_method, deposit_amount, deposit_status, status, guest_note
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, $8, $11, $12, $13, 'confirmed', $14)
                RETURNING id
            `, [
                roomId, unit.id, req.user.id, check_in, check_out, guestsCount, nights, totalPrice,
                check_out, nights, payment_method, depositAmount, depositStatus,
                String(guest_note || '').trim(),
            ]);
            const created = await queryOne(client, bookingDetailsSql('b.id = $1'), [inserted.rows[0].id]);
            return { booking: enrichBooking(created, today) };
        });

        if (result.error) return res.status(result.status).json({ error: result.error });
        return res.status(201).json({ booking: result.booking });
    });

    router.get('/mine', authenticate(db), requireRole('guest'), async (req, res) => {
        const today = getToday();
        const rows = await queryMany(db, `
            ${bookingDetailsSql('b.guest_id = $1')}
            ORDER BY b.created_at DESC, b.id DESC
        `, [req.user.id]);
        return res.json({ today, bookings: rows.map((row) => enrichBooking(row, today)) });
    });

    router.get('/host', authenticate(db), requireRole('host'), async (req, res) => {
        const today = getToday();
        const rows = await queryMany(db, `
            SELECT b.*, r.title AS room_title, r.location AS room_location,
                   r.address AS room_address, r.images AS room_images,
                   (b.total_price / b.nights) AS price_per_night,
                   un.name AS unit_name, g.name AS guest_name, g.email AS guest_email,
                   g.phone AS guest_phone, rv.id AS review_id,
                   rv.rating AS review_rating, rv.comment AS review_comment
            FROM bookings b
            JOIN rooms r ON r.id = b.room_id
            LEFT JOIN room_units un ON un.id = b.unit_id
            JOIN users g ON g.id = b.guest_id
            LEFT JOIN reviews rv ON rv.booking_id = b.id
            WHERE r.host_id = $1
            ORDER BY CASE b.status
                WHEN 'confirmed' THEN 1 WHEN 'checked_in' THEN 2
                WHEN 'checked_out' THEN 3 ELSE 4 END,
                b.check_in ASC, b.id DESC
        `, [req.user.id]);
        return res.json({ today, bookings: rows.map((row) => enrichBooking(row, today)) });
    });

    router.post('/:id/checkin', authenticate(db), requireRole('host'), async (req, res) => {
        const bookingId = Number(req.params.id);
        const booking = await queryOne(db, `
            SELECT b.*, r.host_id
            FROM bookings b JOIN rooms r ON r.id = b.room_id
            WHERE b.id = $1
        `, [bookingId]);
        if (!booking) return res.status(404).json({ error: 'Không tìm thấy đơn đặt phòng.' });
        if (booking.host_id !== req.user.id) {
            return res.status(403).json({ error: 'Bạn không có quyền thao tác đơn đặt phòng này.' });
        }
        const today = getToday();
        const eligibility = validateCheckinEligibility(booking, today);
        if (!eligibility.ok) return res.status(eligibility.status).json({ error: eligibility.error });

        await db.query(`
            UPDATE bookings
            SET status = 'checked_in', checked_in_at = CURRENT_TIMESTAMP
            WHERE id = $1
        `, [bookingId]);
        const updated = await queryOne(db, `
            SELECT b.*, r.title AS room_title, un.name AS unit_name,
                   g.name AS guest_name, g.phone AS guest_phone
            FROM bookings b
            JOIN rooms r ON r.id = b.room_id
            LEFT JOIN room_units un ON un.id = b.unit_id
            JOIN users g ON g.id = b.guest_id
            WHERE b.id = $1
        `, [bookingId]);
        return res.json({
            message: 'Xác nhận nhận phòng thành công!',
            booking: enrichBooking(updated, today),
        });
    });

    router.post('/:id/checkout', authenticate(db), async (req, res) => {
        const bookingId = Number(req.params.id);
        const booking = await queryOne(db, `
            SELECT b.*, r.host_id, (b.total_price / b.nights) AS price_per_night
            FROM bookings b JOIN rooms r ON r.id = b.room_id
            WHERE b.id = $1
        `, [bookingId]);
        if (!booking) return res.status(404).json({ error: 'Không tìm thấy đơn đặt phòng.' });

        const isGuestOwner = booking.guest_id === req.user.id;
        const isRoomHost = booking.host_id === req.user.id;
        if (!isGuestOwner && !isRoomHost) {
            return res.status(403).json({ error: 'Bạn không có quyền trả phòng cho đơn đặt phòng này.' });
        }
        if (booking.status !== 'checked_in') {
            return res.status(400).json({ error: 'Chỉ có thể trả phòng cho đơn đang ở trạng thái Đã nhận phòng.' });
        }

        const today = getToday();
        const originalCheckOut = booking.original_check_out || booking.check_out;
        const isEarly = today < originalCheckOut;
        if (isGuestOwner && !isRoomHost && isEarly) {
            if (booking.checkout_requested_at) {
                return res.status(400).json({ error: 'Bạn đã gửi yêu cầu trả phòng sớm, vui lòng chờ chủ nhà xác nhận.' });
            }
            await db.query(`
                UPDATE bookings SET checkout_requested_at = CURRENT_TIMESTAMP
                WHERE id = $1
            `, [bookingId]);
            const pending = await queryOne(db, bookingDetailsSql('b.id = $1'), [bookingId]);
            return res.json({
                pending: true,
                booking: enrichBooking(pending, today),
                message: 'Đã gửi yêu cầu trả phòng sớm. Chủ nhà sẽ xác nhận và hoàn tiền các đêm chưa ở.',
            });
        }

        let effectiveCheckOut = booking.check_out;
        let actualNights = booking.nights;
        let unusedNights = 0;
        let refundAmount = 0;
        let finalPrice = booking.total_price;
        if (isEarly) {
            effectiveCheckOut = today < booking.check_in ? booking.check_in : today;
            actualNights = Math.max(0, diffNights(booking.check_in, effectiveCheckOut));
            unusedNights = Math.max(0, booking.nights - actualNights);
            refundAmount = unusedNights * Number(booking.price_per_night);
            finalPrice = Math.max(0, Number(booking.total_price) - refundAmount);
        }

        await db.query(`
            UPDATE bookings SET
                status = 'checked_out', check_out = $1, original_check_out = $2,
                actual_nights = $3, refund_amount = $4, final_price = $5,
                checked_out_at = CURRENT_TIMESTAMP
            WHERE id = $6
        `, [effectiveCheckOut, originalCheckOut, actualNights, refundAmount, finalPrice, bookingId]);
        const updated = await queryOne(db, bookingDetailsSql('b.id = $1'), [bookingId]);
        return res.json({
            booking: enrichBooking(updated, today),
            early_checkout: isEarly && unusedNights > 0,
            unused_nights: unusedNights,
            refund_amount: refundAmount,
            final_price: finalPrice,
            message: isEarly && unusedNights > 0
                ? `Trả phòng sớm thành công! Đã hoàn tiền ${unusedNights} đêm chưa ở và mở lại phòng trống.`
                : 'Trả phòng thành công! Bạn đã có thể đánh giá homestay.',
        });
    });

    router.post('/:id/cancel', authenticate(db), async (req, res) => {
        const bookingId = Number(req.params.id);
        const booking = await queryOne(db, `
            SELECT b.*, r.host_id FROM bookings b
            JOIN rooms r ON r.id = b.room_id WHERE b.id = $1
        `, [bookingId]);
        if (!booking) return res.status(404).json({ error: 'Không tìm thấy đơn đặt phòng.' });
        if (booking.guest_id !== req.user.id && booking.host_id !== req.user.id) {
            return res.status(403).json({ error: 'Bạn không có quyền hủy đơn đặt phòng này.' });
        }
        if (booking.status !== 'confirmed') {
            return res.status(400).json({ error: 'Chỉ có thể hủy đơn đặt phòng đang chờ nhận phòng.' });
        }
        if (booking.no_show_at) {
            return res.status(400).json({ error: 'Đơn đã được xác nhận khách không đến nên không thể hủy.' });
        }

        await db.query(`
            UPDATE bookings
            SET status = 'cancelled',
                deposit_status = CASE WHEN deposit_status = 'demo_paid' THEN 'demo_refunded' ELSE deposit_status END
            WHERE id = $1
        `, [bookingId]);
        const updated = await queryOne(db, 'SELECT * FROM bookings WHERE id = $1', [bookingId]);
        return res.json({ booking: enrichBooking(updated, getToday()) });
    });

    router.post('/:id/no-show', authenticate(db), requireRole('host'), async (req, res) => {
        const bookingId = Number(req.params.id);
        const booking = await queryOne(db, `
            SELECT b.*, r.host_id FROM bookings b
            JOIN rooms r ON r.id = b.room_id WHERE b.id = $1
        `, [bookingId]);
        if (!booking) return res.status(404).json({ error: 'Không tìm thấy đơn đặt phòng.' });
        if (booking.host_id !== req.user.id) {
            return res.status(403).json({ error: 'Bạn không có quyền cập nhật đơn đặt phòng này.' });
        }
        if (booking.status !== 'confirmed' || booking.no_show_at) {
            return res.status(400).json({ error: 'Đơn này không còn ở trạng thái chờ nhận phòng.' });
        }
        const today = getToday();
        if (today < booking.check_in) {
            return res.status(400).json({ error: `Chỉ xác nhận khách không đến từ ngày nhận phòng (${booking.check_in}) trở đi.` });
        }

        await db.query(`
            UPDATE bookings
            SET no_show_at = CURRENT_TIMESTAMP,
                deposit_status = CASE WHEN deposit_status = 'demo_paid' THEN 'forfeited' ELSE deposit_status END
            WHERE id = $1
        `, [bookingId]);
        const updated = await queryOne(db, 'SELECT * FROM bookings WHERE id = $1', [bookingId]);
        return res.json({
            booking: enrichBooking(updated, today),
            message: booking.deposit_status === 'demo_paid'
                ? `Đã xác nhận khách không đến. Tiền cọc demo ${Number(booking.deposit_amount).toLocaleString('vi-VN')} ₫ được ghi nhận là không hoàn lại.`
                : 'Đã xác nhận khách không đến. Phòng đã được mở lại.',
        });
    });

    return router;
}

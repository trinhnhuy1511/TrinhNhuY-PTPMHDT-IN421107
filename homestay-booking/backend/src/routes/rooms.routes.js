import { authenticate, requireRole } from '../middleware/auth.js';
import { queryMany, queryOne } from '../db/pool.js';
import { createAsyncRouter } from '../utils/async-router.js';
import { getTodayDateStr, isValidDateStr } from '../utils/dates.js';
import { formatRoomRow } from '../utils/rooms.js';
import { formatUnitRow, getUnitsWithAvailability, syncHomestaySummary } from '../utils/units.js';

function addValue(values, value) {
    values.push(value);
    return `$${values.length}`;
}

function validateUnitPayload(body = {}) {
    const name = String(body.name || '').trim();
    const description = String(body.description || '').trim();
    const price_per_night = Number(body.price_per_night);
    const max_guests = Number(body.max_guests);
    const bedrooms = Math.max(1, Math.round(Number(body.bedrooms || 1)));
    const beds = Math.max(1, Math.round(Number(body.beds || 1)));
    const bathrooms = Math.max(1, Math.round(Number(body.bathrooms || 1)));
    if (name.length < 2) {
        return { error: 'Tên phòng phải có ít nhất 2 ký tự (ví dụ: Phòng 101, Phòng Deluxe).' };
    }
    if (!Number.isFinite(price_per_night) || price_per_night < 50000) {
        return { error: 'Giá mỗi đêm phải từ 50.000đ trở lên.' };
    }
    if (!Number.isInteger(max_guests) || max_guests < 1 || max_guests > 30) {
        return { error: 'Số khách tối đa phải từ 1 đến 30.' };
    }
    return {
        data: {
            name,
            description,
            price_per_night: Math.round(price_per_night),
            max_guests,
            bedrooms,
            beds,
            bathrooms,
            amenities: Array.isArray(body.amenities)
                ? body.amenities.map((item) => String(item).trim()).filter(Boolean)
                : [],
            images: Array.isArray(body.images)
                ? body.images.map((item) => String(item).trim()).filter(Boolean)
                : [],
        },
    };
}

function validateRoomPayload(body = {}) {
    const title = String(body.title || '').trim();
    const location = String(body.location || '').trim();
    const address = String(body.address || '').trim();
    const description = String(body.description || '').trim();
    if (title.length < 4) return { error: 'Tên homestay phải có ít nhất 4 ký tự.' };
    if (!location) return { error: 'Vui lòng nhập khu vực / tỉnh thành.' };
    if (!address) return { error: 'Vui lòng nhập địa chỉ chi tiết.' };
    if (description.length < 15) return { error: 'Mô tả homestay phải có ít nhất 15 ký tự.' };
    const images = Array.isArray(body.images)
        ? body.images.map((item) => String(item).trim()).filter(Boolean)
        : [];
    if (!images.length) {
        images.push('https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=60');
    }
    return {
        data: {
            title,
            location,
            address,
            description,
            amenities: Array.isArray(body.amenities)
                ? body.amenities.map((item) => String(item).trim()).filter(Boolean)
                : [],
            images,
        },
    };
}

export function createRoomsRouter(db) {
    const router = createAsyncRouter();

    router.get('/', async (req, res) => {
        const filters = {
            q: req.query.q || '',
            location: req.query.location || '',
            check_in: req.query.check_in || '',
            check_out: req.query.check_out || '',
            guests: req.query.guests || '',
            bedrooms: req.query.bedrooms || '',
            min_price: req.query.min_price || '',
            max_price: req.query.max_price || '',
            amenity: req.query.amenity || '',
        };
        const hasDates = Boolean(filters.check_in || filters.check_out);
        if (hasDates && (!isValidDateStr(filters.check_in) || !isValidDateStr(filters.check_out))) {
            return res.status(400).json({ error: 'Định dạng ngày nhận/trả phòng không hợp lệ (YYYY-MM-DD).' });
        }
        if (hasDates && filters.check_in >= filters.check_out) {
            return res.status(400).json({ error: 'Ngày trả phòng phải sau ngày nhận phòng.' });
        }

        const today = getTodayDateStr();
        const values = [];
        const conditions = ['r.is_active = 1', "r.approval_status = 'approved'"];
        if (String(filters.q).trim()) {
            const term = `%${String(filters.q).trim()}%`;
            conditions.push(`(
                r.title ILIKE ${addValue(values, term)}
                OR r.location ILIKE ${addValue(values, term)}
                OR r.address ILIKE ${addValue(values, term)}
                OR r.description ILIKE ${addValue(values, term)}
            )`);
        }
        if (String(filters.location).trim()) {
            conditions.push(`r.location ILIKE ${addValue(values, `%${String(filters.location).trim()}%`)}`);
        }
        let orderBy = 'r.created_at DESC, r.id DESC';
        if (req.query.sort === 'price_asc') orderBy = 'r.price_per_night ASC';
        if (req.query.sort === 'price_desc') orderBy = 'r.price_per_night DESC';
        const rows = await queryMany(db, `
            SELECT r.*, h.name AS host_name
            FROM rooms r
            JOIN users h ON h.id = r.host_id
            WHERE ${conditions.join(' AND ')}
            ORDER BY ${orderBy}
        `, values);

        const rooms = await Promise.all(rows.map(async (row) => {
            const [total, availableUnits, rating] = await Promise.all([
                queryOne(db, `
                    SELECT COUNT(*) AS n
                    FROM room_units
                    WHERE room_id = $1 AND is_active = 1
                `, [row.id]),
                getUnitsWithAvailability(db, row.id, {
                    checkIn: hasDates ? filters.check_in : null,
                    checkOut: hasDates ? filters.check_out : null,
                    guests: Number(filters.guests) > 0 ? Number(filters.guests) : null,
                    today,
                }),
                queryOne(db, `
                    SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(*) AS review_count
                    FROM reviews WHERE room_id = $1 AND is_hidden = 0
                `, [row.id]),
            ]);
            const room = formatRoomRow({ ...row, ...rating });
            const amenity = String(filters.amenity).trim().toLowerCase();
            const matched = availableUnits.filter((unit) => {
                if (filters.bedrooms && Number(filters.bedrooms) > 0 && unit.bedrooms < Number(filters.bedrooms)) return false;
                if (filters.min_price && Number(filters.min_price) > 0 && unit.price_per_night < Number(filters.min_price)) return false;
                if (filters.max_price && Number(filters.max_price) > 0 && unit.price_per_night > Number(filters.max_price)) return false;
                if (!amenity) return true;
                return [...room.amenities, ...unit.amenities]
                    .some((item) => String(item).toLowerCase().includes(amenity));
            });
            if (!matched.length) return null;
            const unitsAvailable = matched.filter((unit) => unit.available).length;
            return {
                ...room,
                units_total: Number(total.n),
                units_available: unitsAvailable,
                min_price: Math.min(...matched.map((unit) => unit.price_per_night)),
                max_capacity: Math.max(...matched.map((unit) => unit.max_guests)),
            };
        }));
        const availableRooms = rooms.filter(Boolean);
        if (req.query.sort === 'rating') {
            availableRooms.sort((a, b) =>
                b.avg_rating - a.avg_rating || b.review_count - a.review_count
            );
        }
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));
        const page = Math.max(1, Number(req.query.page) || 1);
        const total = availableRooms.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const safePage = Math.min(page, totalPages);
        const start = (safePage - 1) * limit;
        return res.json({
            rooms: availableRooms.slice(start, start + limit),
            pagination: {
                page: safePage,
                limit,
                total,
                total_pages: totalPages,
            },
        });
    });

    router.get('/host/mine', authenticate(db), requireRole('host'), async (req, res) => {
        const rows = await queryMany(db, `
            SELECT r.*, h.name AS host_name
            FROM rooms r
            JOIN users h ON h.id = r.host_id
            WHERE r.host_id = $1
            ORDER BY r.created_at DESC, r.id DESC
        `, [req.user.id]);
        const today = getTodayDateStr();
        const rooms = await Promise.all(rows.map(async (row) => {
            const [rating, bookings, units] = await Promise.all([
                queryOne(db, `
                    SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(DISTINCT id) AS review_count
                    FROM reviews WHERE room_id = $1 AND is_hidden = 0
                `, [row.id]),
                queryOne(db, `
                    SELECT COUNT(*) AS active_bookings_count FROM bookings
                    WHERE room_id = $1 AND status IN ('confirmed', 'checked_in') AND no_show_at IS NULL
                `, [row.id]),
                getUnitsWithAvailability(db, row.id, { today, includeInactive: true }),
            ]);
            return {
                ...formatRoomRow({ ...row, ...rating, ...bookings }),
                units: units,
            };
        }));
        return res.json({ rooms });
    });

    router.get('/:id', async (req, res) => {
        const roomId = Number(req.params.id);
        if (!Number.isInteger(roomId) || roomId <= 0) {
            return res.status(400).json({ error: 'ID phòng không hợp lệ.' });
        }
        const row = await queryOne(db, `
            SELECT r.*, h.name AS host_name, h.phone AS host_phone
            FROM rooms r JOIN users h ON h.id = r.host_id
            WHERE r.id = $1 AND r.approval_status = 'approved'
        `, [roomId]);
        if (!row) return res.status(404).json({ error: 'Không tìm thấy homestay này.' });

        const { check_in = '', check_out = '', guests = '' } = req.query;
        const hasDates = Boolean(check_in || check_out);
        if (hasDates && (!isValidDateStr(check_in) || !isValidDateStr(check_out))) {
            return res.status(400).json({ error: 'Định dạng ngày nhận/trả phòng không hợp lệ (YYYY-MM-DD).' });
        }
        if (hasDates && check_in >= check_out) {
            return res.status(400).json({ error: 'Ngày trả phòng phải sau ngày nhận phòng.' });
        }
        const today = getTodayDateStr();
        const [units, reviews, rating] = await Promise.all([
            getUnitsWithAvailability(db, roomId, {
                checkIn: hasDates ? check_in : null,
                checkOut: hasDates ? check_out : null,
                guests: Number(guests) > 0 ? Number(guests) : null,
                today,
            }),
            queryMany(db, `
                SELECT rv.id, rv.rating, rv.comment, rv.created_at,
                       u.name AS guest_name, b.check_in, b.check_out, un.name AS unit_name
                FROM reviews rv
                JOIN users u ON u.id = rv.guest_id
                JOIN bookings b ON b.id = rv.booking_id
                LEFT JOIN room_units un ON un.id = b.unit_id
                WHERE rv.room_id = $1 AND rv.is_hidden = 0
                ORDER BY rv.created_at DESC, rv.id DESC
            `, [roomId]),
            queryOne(db, `
                SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(*) AS review_count
                FROM reviews WHERE room_id = $1 AND is_hidden = 0
            `, [roomId]),
        ]);
        return res.json({ room: formatRoomRow({ ...row, ...rating }), units, reviews });
    });

    router.post('/', authenticate(db), requireRole('host'), async (req, res) => {
        const validation = validateRoomPayload(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });
        const room = validation.data;
        const result = await db.query(`
            INSERT INTO rooms (
                host_id, title, location, address, description,
                price_per_night, max_guests, bedrooms, beds, bathrooms,
                amenities, images, is_active, approval_status
            )
            VALUES ($1, $2, $3, $4, $5, 1, 1, 1, 1, 1, $6, $7, 1, 'pending')
            RETURNING id
        `, [
            req.user.id, room.title, room.location, room.address, room.description,
            JSON.stringify(room.amenities), JSON.stringify(room.images),
        ]);
        const created = await queryOne(db, `
            SELECT r.*, h.name AS host_name, 0 AS avg_rating, 0 AS review_count
            FROM rooms r JOIN users h ON h.id = r.host_id
            WHERE r.id = $1
        `, [result.rows[0].id]);
        return res.status(201).json({ room: { ...formatRoomRow(created), units: [] } });
    });

    router.put('/:id', authenticate(db), requireRole('host'), async (req, res) => {
        const roomId = Number(req.params.id);
        const existing = await queryOne(db, 'SELECT * FROM rooms WHERE id = $1', [roomId]);
        if (!existing) return res.status(404).json({ error: 'Không tìm thấy phòng.' });
        if (existing.host_id !== req.user.id) {
            return res.status(403).json({ error: 'Bạn không có quyền chỉnh sửa phòng này.' });
        }
        const validation = validateRoomPayload(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });
        const room = validation.data;
        await db.query(`
            UPDATE rooms
            SET title = $1, location = $2, address = $3, description = $4,
                amenities = $5, images = $6
            WHERE id = $7
        `, [
            room.title, room.location, room.address, room.description,
            JSON.stringify(room.amenities), JSON.stringify(room.images), roomId,
        ]);
        const [updated, rating] = await Promise.all([
            queryOne(db, `
                SELECT r.*, h.name AS host_name
                FROM rooms r JOIN users h ON h.id = r.host_id
                WHERE r.id = $1
            `, [roomId]),
            queryOne(db, `
                SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(*) AS review_count
                FROM reviews WHERE room_id = $1 AND is_hidden = 0
            `, [roomId]),
        ]);
        return res.json({ room: formatRoomRow({ ...updated, ...rating }) });
    });

    router.patch('/:id/toggle', authenticate(db), requireRole('host'), async (req, res) => {
        const roomId = Number(req.params.id);
        const room = await queryOne(db, 'SELECT id, host_id, is_active FROM rooms WHERE id = $1', [roomId]);
        if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng.' });
        if (room.host_id !== req.user.id) {
            return res.status(403).json({ error: 'Bạn không có quyền thay đổi trạng thái phòng này.' });
        }
        const isActive = Number(room.is_active) ? 0 : 1;
        await db.query('UPDATE rooms SET is_active = $1 WHERE id = $2', [isActive, roomId]);
        return res.json({ id: roomId, is_active: Boolean(isActive) });
    });

    router.delete('/:id', authenticate(db), requireRole('host'), async (req, res) => {
        const roomId = Number(req.params.id);
        const room = await queryOne(db, 'SELECT id, host_id FROM rooms WHERE id = $1', [roomId]);
        if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng.' });
        if (room.host_id !== req.user.id) {
            return res.status(403).json({ error: 'Bạn không có quyền xóa phòng này.' });
        }
        const activeBooking = await queryOne(db, `
            SELECT id FROM bookings
            WHERE room_id = $1 AND status IN ('confirmed', 'checked_in') AND no_show_at IS NULL
            LIMIT 1
        `, [roomId]);
        if (activeBooking) {
            return res.status(409).json({
                error: 'Không thể xóa phòng đang có lượt đặt sắp tới hoặc khách đang lưu trú. Hãy ẩn phòng thay thế.',
            });
        }
        await db.query('DELETE FROM rooms WHERE id = $1', [roomId]);
        return res.json({ deleted: true, id: roomId });
    });

    async function loadOwnedHomestay(req, res) {
        const homestay = await queryOne(db, 'SELECT * FROM rooms WHERE id = $1', [Number(req.params.id)]);
        if (!homestay) {
            res.status(404).json({ error: 'Không tìm thấy homestay.' });
            return null;
        }
        if (homestay.host_id !== req.user.id) {
            res.status(403).json({ error: 'Bạn không có quyền quản lý phòng của homestay này.' });
            return null;
        }
        return homestay;
    }

    async function loadUnit(req, res, homestay) {
        const unit = await queryOne(db, 'SELECT * FROM room_units WHERE id = $1 AND room_id = $2', [
            Number(req.params.unitId), homestay.id,
        ]);
        if (!unit) {
            res.status(404).json({ error: 'Không tìm thấy phòng này trong homestay.' });
            return null;
        }
        return unit;
    }

    router.post('/:id/units', authenticate(db), requireRole('host'), async (req, res) => {
        const homestay = await loadOwnedHomestay(req, res);
        if (!homestay) return;
        const validation = validateUnitPayload(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });
        const unit = validation.data;
        const result = await db.query(`
            INSERT INTO room_units (
                room_id, name, description, price_per_night, max_guests,
                bedrooms, beds, bathrooms, amenities, images
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING id
        `, [
            homestay.id, unit.name, unit.description, unit.price_per_night, unit.max_guests,
            unit.bedrooms, unit.beds, unit.bathrooms, JSON.stringify(unit.amenities), JSON.stringify(unit.images),
        ]);
        await syncHomestaySummary(db, homestay.id);
        const created = await queryOne(db, 'SELECT * FROM room_units WHERE id = $1', [result.rows[0].id]);
        return res.status(201).json({ unit: formatUnitRow(created) });
    });

    router.put('/:id/units/:unitId', authenticate(db), requireRole('host'), async (req, res) => {
        const homestay = await loadOwnedHomestay(req, res);
        if (!homestay) return;
        const existing = await loadUnit(req, res, homestay);
        if (!existing) return;
        const validation = validateUnitPayload(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });
        const unit = validation.data;
        await db.query(`
            UPDATE room_units
            SET name = $1, description = $2, price_per_night = $3, max_guests = $4,
                bedrooms = $5, beds = $6, bathrooms = $7, amenities = $8, images = $9
            WHERE id = $10
        `, [
            unit.name, unit.description, unit.price_per_night, unit.max_guests,
            unit.bedrooms, unit.beds, unit.bathrooms, JSON.stringify(unit.amenities),
            JSON.stringify(unit.images), existing.id,
        ]);
        await syncHomestaySummary(db, homestay.id);
        const updated = await queryOne(db, 'SELECT * FROM room_units WHERE id = $1', [existing.id]);
        return res.json({ unit: formatUnitRow(updated) });
    });

    router.patch('/:id/units/:unitId/toggle', authenticate(db), requireRole('host'), async (req, res) => {
        const homestay = await loadOwnedHomestay(req, res);
        if (!homestay) return;
        const unit = await loadUnit(req, res, homestay);
        if (!unit) return;
        const isActive = Number(unit.is_active) ? 0 : 1;
        await db.query('UPDATE room_units SET is_active = $1 WHERE id = $2', [isActive, unit.id]);
        await syncHomestaySummary(db, homestay.id);
        return res.json({ id: unit.id, is_active: Boolean(isActive) });
    });

    router.delete('/:id/units/:unitId', authenticate(db), requireRole('host'), async (req, res) => {
        const homestay = await loadOwnedHomestay(req, res);
        if (!homestay) return;
        const unit = await loadUnit(req, res, homestay);
        if (!unit) return;
        const used = await queryOne(db, 'SELECT COUNT(*) AS n FROM bookings WHERE unit_id = $1', [unit.id]);
        if (Number(used.n) > 0) {
            return res.status(409).json({
                error: 'Phòng này đã có lịch sử đặt phòng nên không thể xóa. Hãy ẩn phòng để ngừng nhận khách mới.',
            });
        }
        await db.query('DELETE FROM room_units WHERE id = $1', [unit.id]);
        await syncHomestaySummary(db, homestay.id);
        return res.json({ deleted: true, id: unit.id });
    });

    return router;
}

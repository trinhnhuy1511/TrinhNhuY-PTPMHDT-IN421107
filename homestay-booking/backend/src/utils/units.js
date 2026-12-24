import { queryMany, queryOne } from '../db/pool.js';

export function parseJsonArray(value) {
    try {
        const parsed = JSON.parse(value || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function formatUnitRow(row) {
    if (!row) return null;
    return {
        ...row,
        is_active: Boolean(row.is_active),
        amenities: parseJsonArray(row.amenities),
        images: parseJsonArray(row.images),
    };
}

export async function syncHomestaySummary(db, roomId) {
    const aggregate = await queryOne(db, `
        SELECT MIN(price_per_night) AS min_price, MAX(max_guests) AS max_guests,
               MAX(bedrooms) AS bedrooms, MAX(beds) AS beds, MAX(bathrooms) AS bathrooms
        FROM room_units
        WHERE room_id = $1 AND is_active = 1
    `, [roomId]);
    if (aggregate?.min_price == null) return;
    await db.query(`
        UPDATE rooms
        SET price_per_night = $1, max_guests = $2, bedrooms = $3, beds = $4, bathrooms = $5
        WHERE id = $6
    `, [
        aggregate.min_price,
        aggregate.max_guests,
        aggregate.bedrooms,
        aggregate.beds,
        aggregate.bathrooms,
        roomId,
    ]);
}

export async function getUnitsWithAvailability(
    db,
    roomId,
    { checkIn, checkOut, guests, today, includeInactive = false } = {}
) {
    const activeFilter = includeInactive ? '' : 'AND is_active = 1';
    const [units, bookings] = await Promise.all([
        queryMany(db, `
            SELECT * FROM room_units
            WHERE room_id = $1 ${activeFilter}
            ORDER BY price_per_night ASC, id ASC
        `, [roomId]),
        queryMany(db, `
            SELECT unit_id, check_in, check_out, status
            FROM bookings
            WHERE room_id = $1
              AND status IN ('confirmed', 'checked_in')
              AND no_show_at IS NULL
              AND check_out > $2
        `, [roomId, today || '0000-00-00']),
    ]);

    return units.map((row) => {
        const unit = formatUnitRow(row);
        const unitBookings = bookings.filter((booking) => booking.unit_id === unit.id);
        const occupiedNow = unitBookings.some((booking) =>
            booking.status === 'checked_in'
            && booking.check_in <= (today || '0000-00-00')
            && booking.check_out > (today || '0000-00-00')
        );

        let available = Boolean(unit.is_active);
        let reason = unit.is_active ? null : 'inactive';
        if (available && occupiedNow) {
            available = false;
            reason = 'occupied';
        }
        if (available && guests && Number(guests) > unit.max_guests) {
            available = false;
            reason = 'capacity';
        }

        if (available && checkIn && checkOut && unitBookings.some((booking) =>
            booking.check_in < checkOut && booking.check_out > checkIn
        )) {
            available = false;
            reason = 'booked';
        }

        return {
            ...unit,
            available,
            reason,
            occupied_now: occupiedNow,
            booked_ranges: unitBookings,
        };
    });
}

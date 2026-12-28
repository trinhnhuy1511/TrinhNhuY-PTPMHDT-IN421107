import '../config/load-env.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { hashPassword } from './auth/auth.utils.js';
import { initializeDatabase } from './db/initialize.js';
import { assertDatabaseConfig, pool, queryOne, runInTransaction } from './db/pool.js';

const DEMO_PASSWORD = '123456';
const { accounts, rooms: roomSamples } = JSON.parse(
    readFileSync(new URL('../data/sample-data.json', import.meta.url), 'utf8')
);

function dateOffset(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

async function ensureBooking(client, { roomId, unitId, guestId, checkIn, checkOut, status, note, price }) {
    const existing = await queryOne(client, `
        SELECT id FROM bookings
        WHERE guest_id = $1 AND unit_id = $2 AND guest_note = $3
        LIMIT 1
    `, [guestId, unitId, note]);
    if (existing) return existing.id;

    const nights = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
    const result = await client.query(`
        INSERT INTO bookings (
            room_id, unit_id, guest_id, check_in, check_out, guests_count, nights,
            total_price, original_check_out, actual_nights, final_price, payment_method,
            deposit_status, status, guest_note, checked_in_at, checked_out_at
        )
        VALUES (
            $1, $2, $3, $4, $5, 2, $6, $7, $5, $6, $7,
            'arrival', 'not_required', $8, $9,
            CASE WHEN $8 = 'checked_out' THEN $10::timestamp END,
            CASE WHEN $8 = 'checked_out' THEN $11::timestamp END
        )
        RETURNING id
    `, [
        roomId, unitId, guestId, checkIn, checkOut, nights, price * nights, status, note,
        `${checkIn}T00:00:00`, `${checkOut}T00:00:00`,
    ]);
    return result.rows[0].id;
}

export async function seedSampleData(db) {
    return runInTransaction(db, async (client) => {
        const userIds = {};
        for (const account of accounts) {
            const inserted = await client.query(`
                INSERT INTO users (name, email, password_hash, role, phone)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (email) DO NOTHING
                RETURNING id
            `, [account.name, account.email, hashPassword(DEMO_PASSWORD), account.role, account.phone]);
            const user = inserted.rows[0] || await queryOne(client, 'SELECT id FROM users WHERE email = $1', [account.email]);
            userIds[account.email] = user.id;
        }

        const rooms = [];
        for (const sample of roomSamples) {
            const hostId = userIds[sample.hostEmail];
            let room = await queryOne(client, `
                SELECT id FROM rooms WHERE host_id = $1 AND title = $2 ORDER BY id LIMIT 1
            `, [hostId, sample.title]);
            if (!room) {
                const inserted = await client.query(`
                    INSERT INTO rooms (
                        host_id, title, location, address, description, price_per_night,
                        max_guests, bedrooms, beds, bathrooms, amenities, images,
                        is_active, approval_status, approved_at
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 1, 'approved', CURRENT_TIMESTAMP)
                    RETURNING id
                `, [
                    hostId, sample.title, sample.location, sample.address, sample.description,
                    sample.price, sample.guests, sample.bedrooms, sample.beds, sample.bathrooms,
                    JSON.stringify(sample.amenities), JSON.stringify(sample.images),
                ]);
                room = inserted.rows[0];
            }

            const units = [];
            for (const unitSample of sample.units) {
                let unit = await queryOne(client, `
                    SELECT id, price_per_night FROM room_units
                    WHERE room_id = $1 AND name = $2 ORDER BY id LIMIT 1
                `, [room.id, unitSample.name]);
                if (!unit) {
                    const inserted = await client.query(`
                        INSERT INTO room_units (
                            room_id, name, description, price_per_night, max_guests,
                            bedrooms, beds, bathrooms, amenities, images, is_active
                        )
                        VALUES ($1, $2, 'Phòng mẫu được tạo sẵn để trải nghiệm ứng dụng.', $3, $4, $5, $6, $7, '[]', '[]', 1)
                        RETURNING id, price_per_night
                    `, [
                        room.id, unitSample.name, unitSample.price, unitSample.guests,
                        unitSample.bedrooms, unitSample.beds, unitSample.bathrooms,
                    ]);
                    unit = inserted.rows[0];
                }
                units.push({ ...unit, roomId: room.id });
            }
            rooms.push({ ...room, units });
        }

        const completedUnit = rooms[0].units[0];
        const completedBookingId = await ensureBooking(client, {
            roomId: completedUnit.roomId,
            unitId: completedUnit.id,
            guestId: userIds['guest@navystay.vn'],
            checkIn: dateOffset(-10),
            checkOut: dateOffset(-8),
            status: 'checked_out',
            note: 'NavyStay demo booking: completed stay',
            price: completedUnit.price_per_night,
        });
        await client.query(`
            INSERT INTO reviews (booking_id, room_id, guest_id, rating, comment)
            VALUES ($1, $2, $3, 5, 'Kỳ nghỉ rất dễ chịu, chủ nhà thân thiện và phòng sạch sẽ.')
            ON CONFLICT (booking_id) DO NOTHING
        `, [completedBookingId, completedUnit.roomId, userIds['guest@navystay.vn']]);

        const futureUnit = rooms[2].units[0];
        await ensureBooking(client, {
            roomId: futureUnit.roomId,
            unitId: futureUnit.id,
            guestId: userIds['bao.guest@navystay.vn'],
            checkIn: dateOffset(14),
            checkOut: dateOffset(16),
            status: 'confirmed',
            note: 'NavyStay demo booking: upcoming stay',
            price: futureUnit.price_per_night,
        });

        await client.query(`
            INSERT INTO user_favorites (user_id, room_id)
            VALUES ($1, $2), ($3, $4)
            ON CONFLICT (user_id, room_id) DO NOTHING
        `, [
            userIds['guest@navystay.vn'], rooms[1].id,
            userIds['bao.guest@navystay.vn'], rooms[0].id,
        ]);

        return { users: Object.keys(userIds).length, rooms: rooms.length, units: rooms.reduce((sum, room) => sum + room.units.length, 0) };
    });
}

export async function runSeed() {
    assertDatabaseConfig();
    await initializeDatabase(pool);
    return seedSampleData(pool);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    try {
        const result = await runSeed();
        console.log(`Đã tạo dữ liệu mẫu: ${result.users} tài khoản, ${result.rooms} homestay, ${result.units} phòng.`);
        console.log('Mật khẩu demo cho các tài khoản mới: 123456 (chỉ dùng local/demo).');
    } catch (error) {
        console.error('Không tạo được dữ liệu mẫu:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { newDb } from 'pg-mem';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-bytes';

const [{ createApp }, { initializeDatabase }, { hashPassword }] = await Promise.all([
    import('../src/server.js'),
    import('../src/db/initialize.js'),
    import('../src/auth/auth.utils.js'),
]);

let memoryDb;
let db;
let app;

before(async () => {
    memoryDb = newDb();
    const adapter = memoryDb.adapters.createPg();
    db = new adapter.Pool();
    await initializeDatabase(db);
    app = createApp(db);
});

after(async () => {
    await db.end();
});

test('all frontend API groups share PostgreSQL users and JWT authentication', async () => {
    const guestResponse = await request(app)
        .post('/api/auth/register')
        .send({
            name: 'Guest Tester',
            email: 'guest@test.local',
            password: 'Strong-Pass9!',
            role: 'guest',
        })
        .expect(201);
    const guestToken = guestResponse.body.token;
    assert.equal(guestResponse.body.user.role, 'guest');
    assert.ok(guestToken);

    await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(200);
    await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ name: 'Guest Updated', phone: '0900000000' })
        .expect(200);
    const resetRequest = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'guest@test.local' })
        .expect(200);
    const resetToken = new URL(resetRequest.body.reset_url).searchParams.get('reset_token');
    assert.ok(resetToken);
    await request(app)
        .post('/api/auth/reset-password')
        .send({
            token: resetToken,
            password: 'New-Strong9!',
            confirmPassword: 'New-Strong9!',
        })
        .expect(200);
    await request(app)
        .post('/api/auth/login')
        .send({ email: 'guest@test.local', password: 'Strong-Pass9!' })
        .expect(401);
    await request(app)
        .post('/api/auth/login')
        .send({ email: 'guest@test.local', password: 'New-Strong9!' })
        .expect(200);
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
        await request(app)
            .post('/api/auth/forgot-password')
            .send({ email: 'guest@test.local' })
            .expect(503);
    } finally {
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
    }

    const hostResponse = await request(app)
        .post('/api/auth/register')
        .send({
            name: 'Host Tester',
            email: 'host@test.local',
            password: 'Strong-Pass9!',
            role: 'host',
        })
        .expect(201);
    const hostToken = hostResponse.body.token;

    const roomResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
            title: 'Postgres Homestay',
            location: 'Hà Nội',
            address: '1 Test Street',
            description: 'Homestay used for PostgreSQL route integration tests.',
            amenities: ['Wi-Fi'],
            images: [],
        })
        .expect(201);
    const roomId = roomResponse.body.room.id;

    const unitResponse = await request(app)
        .post(`/api/rooms/${roomId}/units`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
            name: 'Test Room',
            description: 'Room for integration tests.',
            price_per_night: 500000,
            max_guests: 2,
            bedrooms: 1,
            beds: 1,
            bathrooms: 1,
        })
        .expect(201);
    const unitId = unitResponse.body.unit.id;

    const adminHash = hashPassword('Strong-Admin9!');
    await db.query(`
        INSERT INTO users (name, email, password_hash, role)
        VALUES ('Admin Tester', 'admin@test.local', $1, 'admin')
    `, [adminHash]);
    const adminLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@test.local', password: 'Strong-Admin9!' })
        .expect(200);
    const adminToken = adminLogin.body.token;

    await request(app)
        .patch(`/api/admin/rooms/${roomId}/approval`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'approved' })
        .expect(200);
    const roomList = await request(app).get('/api/rooms').expect(200);
    assert.equal(roomList.body.rooms.length, 1);
    assert.equal(roomList.body.rooms[0].id, roomId);

    const today = new Date();
    today.setDate(today.getDate() + 5);
    const checkIn = today.toISOString().slice(0, 10);
    today.setDate(today.getDate() + 2);
    const checkOut = today.toISOString().slice(0, 10);
    const bookingPayload = {
        room_id: roomId,
        unit_id: unitId,
        check_in: checkIn,
        check_out: checkOut,
        guests_count: 2,
    };

    await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${guestToken}`)
        .send(bookingPayload)
        .expect(201);

    const secondGuest = await request(app)
        .post('/api/auth/register')
        .send({
            name: 'Second Guest',
            email: 'second@test.local',
            password: 'Strong-Pass9!',
            role: 'guest',
        })
        .expect(201);
    await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${secondGuest.body.token}`)
        .send(bookingPayload)
        .expect(409);

    await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(403);
});

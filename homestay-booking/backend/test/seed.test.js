import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { newDb } from 'pg-mem';

const [{ initializeDatabase }, { seedSampleData }, { verifyPassword }] = await Promise.all([
    import('../src/db/initialize.js'),
    import('../src/seed-sample-data.js'),
    import('../src/auth/auth.utils.js'),
]);

let db;

before(async () => {
    const memoryDb = newDb();
    const adapter = memoryDb.adapters.createPg();
    db = new adapter.Pool();
    await initializeDatabase(db);
});

after(async () => {
    await db.end();
});

test('sample data restores five demo accounts and seeds related data idempotently', async () => {
    const firstSeed = await seedSampleData(db);
    const secondSeed = await seedSampleData(db);

    assert.deepEqual(firstSeed, { users: 5, rooms: 12, units: 19 });
    assert.deepEqual(secondSeed, firstSeed);

    const users = await db.query('SELECT email, role, password_hash FROM users ORDER BY email');
    assert.equal(users.rows.length, 5);
    assert.equal(users.rows.find((user) => user.email === 'admin@navystay.vn').role, 'admin');
    assert.ok(users.rows.every((user) => verifyPassword('123456', user.password_hash)));

    const tableNames = ['rooms', 'room_units', 'bookings', 'reviews', 'user_favorites'];
    const counts = await Promise.all(tableNames.map(async (table) => {
        const result = await db.query(`SELECT COUNT(*) AS count FROM ${table}`);
        return Number(result.rows[0].count);
    }));
    assert.deepEqual(counts, [12, 19, 2, 1, 2]);
});

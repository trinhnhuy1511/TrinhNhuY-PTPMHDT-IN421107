import '../config/load-env.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import express from 'express';
import cors from 'cors';
import { assertDatabaseConfig, pool } from './db/pool.js';
import { initializeDatabase } from './db/initialize.js';
import { getJwtSecret } from './auth/auth.utils.js';
import { createAsyncRouter } from './utils/async-router.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createBookingsRouter } from './routes/bookings.routes.js';
import { createFavoritesRouter } from './routes/favorites.routes.js';
import { createReviewsRouter } from './routes/reviews.routes.js';
import { createRoomsRouter } from './routes/rooms.routes.js';

const PORT = process.env.PORT || 3001;

export function createApp(db = pool, { authObservers } = {}) {
    const app = express();
    const health = createAsyncRouter();
    health.get('/', async (_req, res) => {
        await db.query('SELECT 1');
        return res.json({ status: 'ok', database: 'postgresql' });
    });
    app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
    app.use(express.json());
    app.use('/api/health', health);
    app.use('/api/auth', createAuthRouter(db, { observers: authObservers }));
    app.use('/api/rooms', createRoomsRouter(db));
    app.use('/api/bookings', createBookingsRouter(db));
    app.use('/api/reviews', createReviewsRouter(db));
    app.use('/api/favorites', createFavoritesRouter(db));
    app.use('/api/admin', createAdminRouter(db));
    app.use((error, _req, res, _next) => {
        console.error('Lỗi API:', error);
        res.status(error.status || 500).json({
            error: error.status ? error.message : 'Đã xảy ra lỗi máy chủ.',
        });
    });
    return app;
}

export async function startServer() {
    assertDatabaseConfig();
    getJwtSecret();
    await initializeDatabase(pool);
    await pool.query('SELECT 1');
    const app = createApp(pool);
    const server = app.listen(PORT, () => {
        console.log(`NavyStay API running at http://localhost:${PORT}`);
    });

    for (const signal of ['SIGINT', 'SIGTERM']) {
        process.once(signal, () => {
            server.close(async () => {
                await pool.end();
            });
        });
    }
    return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    startServer().catch(async (error) => {
        console.error('Không khởi động được backend:', error.message);
        await pool.end();
        process.exitCode = 1;
    });
}

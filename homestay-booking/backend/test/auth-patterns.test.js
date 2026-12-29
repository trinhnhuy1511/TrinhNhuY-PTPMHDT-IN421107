import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { createAuthRouter } from '../src/routes/auth.routes.js';
import { createAuthAuditObserver, createAuthObserverPublisher } from '../src/auth/auth-events.js';
import { createPasswordResetDeliveryStrategy } from '../src/auth/password-reset-delivery.js';

process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-bytes';

test('password reset strategy returns a development link without SMTP', async () => {
    const strategy = createPasswordResetDeliveryStrategy({ nodeEnv: 'test' });
    const resetUrl = 'http://localhost:5173/?reset_token=test-token';

    assert.equal(strategy.mode, 'development');
    assert.deepEqual(await strategy.deliver({ resetUrl }), { reset_url: resetUrl });
});

test('password reset strategy refuses unconfigured production delivery', async () => {
    const strategy = createPasswordResetDeliveryStrategy({ nodeEnv: 'production' });

    assert.equal(strategy.mode, 'unavailable');
    await assert.rejects(strategy.deliver({}), /not configured/);
});

test('SMTP password reset strategy sends the reset message through its transport', async () => {
    let transportOptions;
    let message;
    const strategy = createPasswordResetDeliveryStrategy({
        smtpHost: 'smtp.test',
        smtpUser: 'sender@test.local',
        smtpPass: 'test-password',
        smtpPort: '2525',
        smtpSecure: 'true',
        emailFrom: 'NavyStay <sender@test.local>',
    }, (options) => {
        transportOptions = options;
        return {
            async sendMail(mail) {
                message = mail;
            },
        };
    });

    const transporter = strategy.createTransport();
    await strategy.deliver({
        transporter,
        email: 'guest@test.local',
        resetUrl: 'https://test.local/reset',
    });

    assert.equal(strategy.mode, 'smtp');
    assert.equal(transportOptions.host, 'smtp.test');
    assert.equal(transportOptions.port, 2525);
    assert.equal(transportOptions.secure, true);
    assert.equal(message.to, 'guest@test.local');
    assert.match(message.text, /https:\/\/test\.local\/reset/);
});

test('auth observers receive events and can unsubscribe', async () => {
    const received = [];
    const publisher = createAuthObserverPublisher();
    const unsubscribe = publisher.subscribe((event) => received.push(event));

    await publisher.publish({ action: 'login', outcome: 'success', userId: 7 });
    unsubscribe();
    await publisher.publish({ action: 'logout', outcome: 'success', userId: 7 });

    assert.deepEqual(received, [{ action: 'login', outcome: 'success', userId: 7 }]);
});

test('auth router factory publishes successful registration without credentials', async () => {
    const events = [];
    const db = {
        async query() {
            return {
                rows: [{
                    id: 7,
                    name: 'Guest Tester',
                    email: 'guest@test.local',
                    role: 'guest',
                    phone: '',
                    is_active: 1,
                    created_at: '2026-01-01',
                }],
            };
        },
    };
    const app = express();
    app.use(express.json());
    app.use('/auth', createAuthRouter(db, {
        observers: [(event) => events.push(event)],
    }));

    await request(app)
        .post('/auth/register')
        .send({
            name: 'Guest Tester',
            email: 'guest@test.local',
            password: 'Strong-Pass9!',
            role: 'guest',
        })
        .expect(201);

    assert.deepEqual(events, [{ action: 'register', outcome: 'success', userId: 7 }]);
});

test('auth audit observer logs only allowlisted event fields', () => {
    const logs = [];
    const observer = createAuthAuditObserver((line) => logs.push(JSON.parse(line)));

    observer({
        action: 'login',
        outcome: 'success',
        userId: 7,
        email: 'guest@test.local',
        password: 'never-log',
        token: 'never-log',
    });

    assert.deepEqual(Object.keys(logs[0]).sort(), [
        'action',
        'outcome',
        'timestamp',
        'type',
        'user_id',
    ]);
    assert.equal(logs[0].type, 'auth.audit');
    assert.equal(logs[0].user_id, 7);
});

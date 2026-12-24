import crypto from 'node:crypto';

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

export function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
        throw new Error('JWT_SECRET phải được cấu hình và có ít nhất 32 byte.');
    }
    return secret;
}

export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(String(password), salt, 10000, 32, 'sha256').toString('hex');
    return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
    const [salt, expectedHex] = String(storedHash || '').split(':');
    if (!salt || !expectedHex || !/^[a-f\d]{64}$/i.test(expectedHex)) return false;

    const actual = crypto.pbkdf2Sync(String(password), salt, 10000, 32, 'sha256');
    const expected = Buffer.from(expectedHex, 'hex');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function hashResetToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

export function signToken(payload) {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({
        ...payload,
        iat: now,
        exp: now + TOKEN_TTL_SECONDS,
    })).toString('base64url');
    const signature = crypto.createHmac('sha256', getJwtSecret())
        .update(`${header}.${body}`)
        .digest('base64url');
    return `${header}.${body}.${signature}`;
}

export function verifyToken(token) {
    if (typeof token !== 'string') return null;

    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;

    let supplied;
    let payload;
    try {
        supplied = Buffer.from(signature, 'base64url');
        payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    } catch {
        return null;
    }

    let expected;
    try {
        expected = crypto.createHmac('sha256', getJwtSecret())
            .update(`${header}.${body}`)
            .digest();
    } catch {
        return null;
    }
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return null;
    if (!Number.isInteger(payload.exp) || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
}

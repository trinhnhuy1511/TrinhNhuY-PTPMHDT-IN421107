const TOKEN_KEY = 'navystay_token';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export function getStoredToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_KEY);
    }
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
    const authToken = token !== undefined ? token : getStoredToken();
    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = response.status === 204 ? {} : await response.json();

    if (!response.ok) {
        const error = new Error(data.error || `Lỗi (${response.status})`);
        error.status = response.status;
        error.data = data;
        throw error;
    }
    return data;
}

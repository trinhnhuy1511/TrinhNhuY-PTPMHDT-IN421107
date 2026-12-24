export function formatVND(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));
}

export function formatDateVN(dateStr) {
    if (!dateStr) return '';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/** Lowercase + strip Vietnamese accents so "Thảo Vy" matches "thao vy". */
export function normalizeText(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'd')
        .toLowerCase()
        .trim();
}

/** Keep digits only and turn +84 / 84 prefix into 0 so "+84 987 654 321" == "0987654321". */
export function normalizePhone(value) {
    const raw = String(value || '').trim();
    let digits = raw.replace(/\D/g, '');
    // "+84 987 654" (even a partial number) or a full "84987654321" -> "0987654"
    if (digits.startsWith('84') && (raw.startsWith('+') || digits.length >= 11)) {
        digits = `0${digits.slice(2)}`;
    }
    return digits;
}

/** Does a booking match a front-desk search (guest name or phone, any part)? */
export function bookingMatchesSearch(booking, query) {
    const q = String(query || '').trim();
    if (!q) return true;
    const nameHit = normalizeText(booking.guest_name).includes(normalizeText(q));
    const phoneQuery = normalizePhone(q);
    const phoneHit = phoneQuery.length >= 3 && normalizePhone(booking.guest_phone).includes(phoneQuery);
    return nameHit || phoneHit;
}

export function getTodayLocal() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function addDaysLocal(dateStr, days) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
        dt.getUTCDate()
    ).padStart(2, '0')}`;
}

export function calcNights(checkIn, checkOut) {
    if (!checkIn || !checkOut) return 0;
    const [y1, m1, d1] = checkIn.split('-').map(Number);
    const [y2, m2, d2] = checkOut.split('-').map(Number);
    const ms = Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1);
    return Math.max(0, Math.round(ms / 86400000));
}

export const BOOKING_STATUS_META = {
    confirmed: {
        label: 'Chờ nhận phòng',
        className: 'badge-info',
    },
    checked_in: {
        label: 'Đã nhận phòng',
        className: 'badge-navy',
    },
    checked_out: {
        label: 'Đã trả phòng',
        className: 'badge-success',
    },
    cancelled: {
        label: 'Đã hủy',
        className: 'badge-danger',
    },
};

export const AMENITY_OPTIONS = [
    'Wi-Fi tốc độ cao',
    'Điều hòa',
    'Bếp riêng',
    'Hồ bơi',
    'Khu BBQ',
    'Ban công view đồi',
    'Sân thượng view biển',
    'Chỗ đậu xe miễn phí',
    'Lò sưởi',
    'Bồn tắm gỗ',
    'Bàn làm việc',
    'Máy giặt',
    'Gần biển',
    'Ăn sáng miễn phí',
    'Smart TV',
];

export const PRESET_GALLERY_IMAGES = [
    {
        label: 'Villa Rừng Thông',
        url: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=60',
    },
    {
        label: 'Phòng Ngủ Ấm Cúng',
        url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=60',
    },
    {
        label: 'Homestay Gần Biển',
        url: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=600&q=60',
    },
    {
        label: 'Loft Hiện Đại',
        url: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=600&q=60',
    },
    {
        label: 'Bungalow Hồ Bơi',
        url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=60',
    },
    {
        label: 'Nhà Kính View Núi',
        url: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=60',
    },
];

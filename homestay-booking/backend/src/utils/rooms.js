export function formatRoomRow(row) {
    if (!row) return null;
    let amenities = [];
    let images = [];
    try {
        amenities = JSON.parse(row.amenities || '[]');
    } catch {
        amenities = [];
    }
    try {
        images = JSON.parse(row.images || '[]');
    } catch {
        images = [];
    }
    return {
        ...row,
        is_active: Boolean(row.is_active),
        amenities,
        images,
        avg_rating: row.avg_rating ? Number(Number(row.avg_rating).toFixed(1)) : 0,
        review_count: Number(row.review_count || 0),
    };
}

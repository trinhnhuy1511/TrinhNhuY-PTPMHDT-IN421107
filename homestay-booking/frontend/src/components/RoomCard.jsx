import { MapPin, Star, Users, DoorOpen, Heart } from 'lucide-react';
import { formatVND } from '../utils/format.js';

export default function RoomCard({ room, onSelect, searchingDates = false, isFavorite = false, onToggleFavorite }) {
    const coverImage =
        room.images?.[0] ||
        'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1000&q=80';

    const isSoldOut = Number(room.units_available) === 0;

    return (
        <article className="room-card" onClick={() => onSelect(room.id)}>
            <div className="room-img-wrap">
                <img src={coverImage} alt={room.title} className="room-img" loading="lazy" />
                {isSoldOut && <span className="room-sold-out">Hết phòng</span>}
                <span className="room-loc-badge">
                    <MapPin size={13} />
                    {room.location}
                </span>
                <span className="room-rating-badge">
                    <Star size={13} fill="#f59e0b" color="#f59e0b" />
                    {room.review_count > 0 ? `${room.avg_rating} (${room.review_count})` : 'Mới'}
                </span>
                <button
                    type="button"
                    className={`room-favorite-btn ${isFavorite ? 'active' : ''}`}
                    aria-label={isFavorite ? 'Bỏ lưu homestay yêu thích' : 'Lưu homestay yêu thích'}
                    aria-pressed={isFavorite}
                    onClick={(event) => {
                        event.stopPropagation();
                        onToggleFavorite?.(room.id);
                    }}
                >
                    <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
                </button>
            </div>

            <div className="room-body">
                <h3 className="room-title">{room.title}</h3>

                <div className="room-meta">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <DoorOpen size={14} />{' '}
                        {searchingDates
                            ? `Còn ${room.units_available}/${room.units_total} phòng trống`
                            : `${room.units_total} phòng`}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Users size={14} /> Đến {room.max_capacity || room.max_guests} khách
                    </span>
                </div>

                <div className="room-amenities-mini">
                    {(room.amenities || []).slice(0, 3).map((item) => (
                        <span key={item} className="tag-mini">
                            {item}
                        </span>
                    ))}
                    {(room.amenities || []).length > 3 && (
                        <span className="tag-mini">+{room.amenities.length - 3}</span>
                    )}
                </div>

                <div className="room-footer">
                    <div>
                        <span className="price-unit">Từ </span>
                        <span className="price-text">{formatVND(room.min_price || room.price_per_night)}</span>
                        <span className="price-unit"> / đêm</span>
                    </div>
                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={isSoldOut}
                        onClick={(e) => {
                            e.stopPropagation();
                            onSelect(room.id);
                        }}
                    >
                        Xem & Đặt phòng
                    </button>
                </div>
            </div>
        </article>
    );
}

import { Heart } from 'lucide-react';
import RoomCard from '../../../components/RoomCard.jsx';
import useFavoriteRooms from '../hooks/useFavoriteRooms.js';

export default function FavoriteHomestaysPage({ favoriteIds, onSelectRoom, onToggleFavorite, notify }) {
    const { rooms, loading } = useFavoriteRooms({ favoriteIds, notify });

    return (
        <div className="container" style={{ padding: '32px 0 48px' }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Heart size={27} color="var(--danger-text)" />
                        Homestay yêu thích
                    </h1>
                    <p className="page-subtitle">Danh sách những nơi nghỉ bạn đã lưu để xem lại sau.</p>
                </div>
            </div>

            {loading ? (
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>Đang tải homestay yêu thích...</div>
            ) : rooms.length === 0 ? (
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                    <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Bạn chưa lưu homestay nào</h3>
                    <p style={{ color: 'var(--text-muted)' }}>Chạm vào biểu tượng trái tim trên homestay để lưu vào danh sách này.</p>
                </div>
            ) : (
                <div className="rooms-grid">
                    {rooms.map((room) => (
                        <RoomCard
                            key={room.id}
                            room={room}
                            isFavorite={true}
                            onToggleFavorite={onToggleFavorite}
                            onSelect={onSelectRoom}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

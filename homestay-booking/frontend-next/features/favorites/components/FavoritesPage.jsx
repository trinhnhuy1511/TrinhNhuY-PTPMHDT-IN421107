import { Heart } from "lucide-react";
import RoomCard from "../../home/components/RoomCard.jsx";
import { ListPagination, ListPageFilters } from "../../shared/components/ListPageControls.jsx";

export default function FavoritesPage({ rooms, locations, query, pagination }) {
  const path = "/yeu-thich";
  const params = { ...query };
  return (
    <div className="container" style={{ padding: "32px 0 48px" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Heart size={27} color="var(--danger-text)" /> Homestay yêu thích
          </h1>
          <p className="page-subtitle">Danh sách những nơi nghỉ bạn đã lưu để xem lại sau.</p>
        </div>
      </div>
      <ListPageFilters
        path={path}
        query={query}
        filterName="location"
        filterLabel="khu vực"
        options={locations.map((location) => ({ value: location, label: location }))}
      />
      {rooms.length === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}>
          <h2 style={{ marginTop: 0, color: "var(--navy-900)" }}>
            {query.location || query.date_from || query.date_to
              ? "Không tìm thấy homestay phù hợp"
              : "Bạn chưa lưu homestay nào"}
          </h2>
          <p style={{ color: "var(--text-muted)" }}>Chạm vào biểu tượng trái tim trên homestay để lưu vào danh sách này.</p>
        </div>
      ) : (
        <div className="rooms-grid">
          {rooms.map((room) => <RoomCard key={room.id} room={room} isFavorite />)}
        </div>
      )}
      <ListPagination path={path} params={params} pagination={pagination} label="homestay yêu thích" />
    </div>
  );
}

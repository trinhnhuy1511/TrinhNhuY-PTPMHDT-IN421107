import Link from "next/link";
import { DoorOpen, MapPin, Star, Users } from "lucide-react";
import { formatVND } from "../../shared/model/format.js";
import FavoriteToggleClient from "../../favorites/components/FavoriteToggleClient.jsx";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1000&q=80";

export default function RoomCard({ room, searchingDates, checkIn, checkOut, guests, isFavorite = false }) {
  const coverImage = room.images[0] || FALLBACK_IMAGE;
  const params = new URLSearchParams();
  if (checkIn && checkOut) {
    params.set("check_in", checkIn);
    params.set("check_out", checkOut);
  }
  if (guests) params.set("guests", guests);
  const query = params.toString();
  const href = `/homestay/${room.id}${query ? `?${query}` : ""}`;
  const soldOut = Number(room.units_available) === 0;

  return (
    <article className="room-card">
      <div className="room-img-wrap">
        <Link href={href} aria-label={`Xem ${room.title}`} style={{ display: "block", height: "100%" }}>
          <img src={coverImage} alt={room.title} className="room-img" loading="lazy" />
        </Link>
        {soldOut && <span className="room-sold-out">Hết phòng</span>}
        <span className="room-loc-badge"><MapPin size={13} />{room.location}</span>
        <span className="room-rating-badge">
          <Star size={13} fill="#f59e0b" color="#f59e0b" />
          {room.review_count > 0 ? `${room.avg_rating} (${room.review_count})` : "Mới"}
        </span>
        <FavoriteToggleClient roomId={room.id} initialFavorite={isFavorite} />
      </div>

      <div className="room-body">
        <Link href={href} className="room-title">{room.title}</Link>
        <div className="room-meta">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <DoorOpen size={14} />{" "}
            {searchingDates
              ? `Còn ${room.units_available}/${room.units_total} phòng trống`
              : `${room.units_total} phòng`}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Users size={14} /> Đến {room.max_capacity || room.max_guests} khách
          </span>
        </div>

        <div className="room-amenities-mini">
          {room.amenities.slice(0, 3).map((amenity) => (
            <span key={amenity} className="tag-mini">{amenity}</span>
          ))}
          {room.amenities.length > 3 && (
            <span className="tag-mini">+{room.amenities.length - 3}</span>
          )}
        </div>

        <div className="room-footer">
          <div>
            <span className="price-unit">Từ </span>
            <span className="price-text">{formatVND(room.min_price || room.price_per_night)}</span>
            <span className="price-unit"> / đêm</span>
          </div>
          <Link className="btn btn-primary btn-sm" href={href}>Xem &amp; Đặt phòng</Link>
        </div>
      </div>
    </article>
  );
}

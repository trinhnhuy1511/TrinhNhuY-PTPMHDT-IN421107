import Link from "next/link";
import { ArrowLeft, Check, MapPin, Phone, Star } from "lucide-react";
import { formatVND, formatDateVN } from "../../shared/model/format.js";
import RoomAvailabilityClient from "./RoomAvailabilityClient.jsx";
import FavoriteToggleClient from "../../favorites/components/FavoriteToggleClient.jsx";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=60";

export default function RoomDetailPage({ detail, initialDates, isFavorite = false }) {
  const { room, units, reviews } = detail;
  const images = room.images.length ? room.images : [FALLBACK_IMAGE];
  const minPrice = units.length
    ? Math.min(...units.map((unit) => unit.price_per_night))
    : room.price_per_night;

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <Link className="btn btn-ghost" href="/" style={{ marginBottom: 14, paddingLeft: 6 }}>
        <ArrowLeft size={18} /> Quay lại danh sách phòng
      </Link>

      <div style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <h1 className="page-title" style={{ marginBottom: 6 }}>{room.title}</h1>
          <FavoriteToggleClient roomId={room.id} initialFavorite={isFavorite} variant="button" />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, color: "var(--text-muted)", fontSize: "0.92rem" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Star size={16} fill="#f59e0b" color="#f59e0b" />
            <strong>{room.review_count > 0 ? room.avg_rating : "Mới"}</strong> ({room.review_count} đánh giá)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <MapPin size={16} color="var(--navy-700)" />
            {room.address} ({room.location})
          </span>
        </div>
      </div>

      <div className="gallery-grid">
        <img src={images[0]} alt={room.title} className="gallery-main" />
        <div className="gallery-side">
          <img src={images[1] || images[0]} alt={`${room.title} - ảnh 2`} className="gallery-thumb" />
          <img src={images[2] || images[0]} alt={`${room.title} - ảnh 3`} className="gallery-thumb" />
          {images[3] && <img src={images[3]} alt={`${room.title} - ảnh 4`} className="gallery-thumb" />}
          {images[4] && <img src={images[4]} alt={`${room.title} - ảnh 5`} className="gallery-thumb" />}
        </div>
      </div>

      <div className="detail-layout">
        <div style={{ display: "grid", gap: 22 }}>
          <section className="panel">
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              paddingBottom: 16,
              borderBottom: "1px solid var(--border)",
            }}>
              <div>
                <h3 style={{ margin: "0 0 4px", color: "var(--navy-950)" }}>
                  Chủ homestay: {room.host_name}
                </h3>
                <div style={{ display: "flex", gap: 14, color: "var(--text-muted)", fontSize: "0.88rem" }}>
                  <span>{units.length} phòng để lựa chọn</span>
                  <span>Từ {formatVND(minPrice)} / đêm</span>
                </div>
              </div>
              {room.host_phone && <span className="badge badge-navy"><Phone size={13} /> {room.host_phone}</span>}
            </div>
            <p style={{ margin: "16px 0 0", color: "var(--text-main)", lineHeight: 1.7 }}>
              {room.description}
            </p>
          </section>

          <section className="panel">
            <h3 style={{ margin: "0 0 14px", color: "var(--navy-950)" }}>
              Tiện nghi chung của homestay
            </h3>
            {room.amenities.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10 }}>
                {room.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "9px 12px",
                      borderRadius: 10,
                      background: "var(--navy-50)",
                      color: "var(--navy-900)",
                      fontSize: "0.88rem",
                      fontWeight: 600,
                    }}
                  >
                    <Check size={16} color="var(--navy-700)" />
                    {amenity}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, color: "var(--text-muted)" }}>Homestay chưa cập nhật tiện nghi.</p>
            )}
          </section>

          <RoomAvailabilityClient
            key={`${room.id}-${initialDates.checkIn}-${initialDates.checkOut}-${initialDates.guestsCount}`}
            roomId={room.id}
            initialDetail={detail}
            initialDates={initialDates}
            roomImages={images}
          />

          <section className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, color: "var(--navy-950)" }}>
                Đánh giá từ khách đã trả phòng ({reviews.length})
              </h3>
              {room.review_count > 0 && (
                <span className="badge badge-warn">
                  <Star size={13} fill="#f59e0b" color="#f59e0b" /> {room.avg_rating} / 5.0
                </span>
              )}
            </div>
            {reviews.length === 0 ? (
              <p style={{ color: "var(--text-muted)", margin: 0 }}>
                Chưa có đánh giá nào. Chỉ khách đã trả phòng mới có thể viết đánh giá.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--bg-page)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <strong style={{ color: "var(--navy-900)" }}>{review.guest_name}</strong>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 700 }}>
                        <Star size={14} fill="#f59e0b" color="#f59e0b" /> {review.rating}/5
                      </span>
                    </div>
                    <p style={{ margin: "0 0 6px", fontSize: "0.92rem" }}>{review.comment}</p>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-light)" }}>
                      {review.unit_name ? `${review.unit_name} · ` : ""}Lưu trú: {formatDateVN(review.check_in)} → {formatDateVN(review.check_out)}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="panel booking-panel-aside">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
            <div>
              <span className="price-unit">Từ </span>
              <span style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--navy-900)" }}>
                {formatVND(minPrice)}
              </span>
              <span className="price-unit"> / đêm</span>
            </div>
            <span className="badge badge-navy">{units.length} phòng</span>
          </div>
          <h3 style={{ margin: "0 0 8px", color: "var(--navy-950)" }}>Thông tin homestay</h3>
          <p style={{ margin: "0 0 16px", color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Chọn phòng và ngày lưu trú để xem giá cùng tình trạng còn trống.
          </p>
          {room.host_phone && (
            <div className="selected-room-box">
              <div style={{ fontWeight: 700, color: "var(--navy-900)" }}>Liên hệ chủ homestay</div>
              <div style={{ marginTop: 4 }}>{room.host_phone}</div>
            </div>
          )}
          <a className="btn btn-primary" href="#room-list" style={{ width: "100%", marginTop: 16 }}>
            Chọn phòng
          </a>
        </aside>
      </div>
    </div>
  );
}

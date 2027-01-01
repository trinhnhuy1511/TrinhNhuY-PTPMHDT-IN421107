"use client";

import { useEffect } from "react";
import { BedDouble, Bath, Check, Search, Users } from "lucide-react";
import { calcNights, formatDateVN, formatVND, getTodayLocal } from "../../shared/model/format.js";
import useRoomDetailData from "../hooks/useRoomDetailData.js";
import DateRangePicker from "./DateRangePicker.jsx";
import BookingFormClient from "../../booking/components/BookingFormClient.jsx";

export default function RoomAvailabilityClient({
  roomId,
  initialDetail,
  initialDates,
  roomImages,
}) {
  const {
    units,
    checkIn,
    checkOut,
    guestsCount,
    setCheckIn,
    setCheckOut,
    setGuestsCount,
    selectedUnit,
    selectedUnitId,
    setSelectedUnitId,
    loading,
    error,
    setError,
  } = useRoomDetailData({ roomId, initialDetail, initialDates });
  const today = getTodayLocal();
  const validRange = Boolean(checkIn && checkOut && checkIn < checkOut);
  const nights = calcNights(checkIn, checkOut);
  const availableCount = units.filter((unit) => unit.available).length;
  const fallbackImage =
    roomImages[0] ||
    "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=60";

  useEffect(() => {
    if (selectedUnitId && !units.some((unit) => unit.id === selectedUnitId && unit.available)) {
      setSelectedUnitId(null);
    }
  }, [units, selectedUnitId, setSelectedUnitId]);

  function setDates(nextCheckIn, nextCheckOut) {
    setCheckIn(nextCheckIn);
    setCheckOut(nextCheckOut);
    setError("");
    updateDetailUrl(nextCheckIn, nextCheckOut, guestsCount);
  }

  function updateDetailUrl(nextCheckIn, nextCheckOut, nextGuests) {
    const params = new URLSearchParams(window.location.search);
    if (nextCheckIn) params.set("check_in", nextCheckIn);
    else params.delete("check_in");
    if (nextCheckOut) params.set("check_out", nextCheckOut);
    else params.delete("check_out");
    if (Number(nextGuests) > 0) params.set("guests", String(nextGuests));
    else params.delete("guests");
    const query = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }

  return (
    <>
      <div className="panel" id="room-list">
        <h3 style={{ margin: "0 0 6px", color: "var(--navy-950)" }}>Chọn phòng</h3>
        <p style={{ margin: "0 0 14px", color: "var(--text-muted)", fontSize: "0.88rem" }}>
          Nhập ngày ở và số khách để xem phòng nào còn trống, rồi bấm chọn phòng bạn muốn đặt.
        </p>

        <div className="unit-filter">
          <div className="field-group">
            <label htmlFor="detail-check-in" className="field-label">Ngày đến</label>
            <input
              id="detail-check-in"
              type="date"
              className="input"
              min={today}
              value={checkIn}
              onChange={(event) => setDates(event.target.value, checkOut)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="detail-check-out" className="field-label">Ngày đi</label>
            <input
              id="detail-check-out"
              type="date"
              className="input"
              min={checkIn || today}
              value={checkOut}
              onChange={(event) => setDates(checkIn, event.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="detail-guests" className="field-label">Số khách</label>
            <input
              id="detail-guests"
              type="number"
              min={1}
              className="input"
              value={guestsCount}
              onChange={(event) => {
                setGuestsCount(event.target.value);
                updateDetailUrl(checkIn, checkOut, event.target.value);
              }}
            />
          </div>
        </div>

        <div className="unit-summary">
          <Search size={15} />
          {validRange ? (
            <span>
              Từ <strong>{formatDateVN(checkIn)}</strong> đến <strong>{formatDateVN(checkOut)}</strong> ({nights} đêm):
              còn <strong>{availableCount}</strong> / {units.length} phòng trống
              {Number(guestsCount) > 0 ? ` cho ${guestsCount} khách` : ""}.
            </span>
          ) : (
            <span>
              Chưa chọn ngày: đang hiện tất cả {units.length} phòng. Chọn ngày đến / ngày đi để lọc phòng trống.
            </span>
          )}
        </div>

        {error && <div className="alert alert-danger" role="alert" style={{ marginTop: 12 }}>{error}</div>}
        {loading && (
          <div className="panel" style={{ marginTop: 14, textAlign: "center", color: "var(--text-muted)" }}>
            Đang cập nhật phòng trống...
          </div>
        )}

        <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
          {units.length === 0 && (
            <p style={{ color: "var(--text-muted)", margin: 0 }}>Homestay này hiện chưa mở phòng nào.</p>
          )}
          {units.map((unit) => {
            const cover = unit.images[0] || fallbackImage;
            const selected = unit.id === selectedUnitId;
            const reasonText =
              unit.reason === "occupied"
                ? "Đang có khách"
                : unit.reason === "booked"
                  ? "Đã có khách ở ngày này"
                  : unit.reason === "capacity"
                    ? `Chỉ chứa tối đa ${unit.max_guests} khách`
                    : "Tạm ngưng nhận khách";
            return (
              <div
                key={unit.id}
                className={`unit-card${selected ? " selected" : ""}${unit.available ? "" : " unavailable"}`}
              >
                <img src={cover} alt={unit.name} className="unit-cover" />
                <div className="unit-body">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h4 style={{ margin: 0, color: "var(--navy-950)", fontSize: "1.02rem" }}>{unit.name}</h4>
                    {unit.available ? (
                      <span className="badge badge-success">
                        <Check size={12} /> {validRange ? "Còn trống" : "Đang nhận khách"}
                      </span>
                    ) : (
                      <span className="badge badge-danger">{reasonText}</span>
                    )}
                  </div>
                  {unit.description && (
                    <p style={{ margin: "6px 0 8px", fontSize: "0.88rem", color: "var(--text-muted)" }}>
                      {unit.description}
                    </p>
                  )}
                  <div className="unit-facts">
                    <span><Users size={14} /> Tối đa {unit.max_guests} khách</span>
                    <span><BedDouble size={14} /> {unit.bedrooms} phòng ngủ · {unit.beds} giường</span>
                    <span><Bath size={14} /> {unit.bathrooms} phòng tắm</span>
                  </div>
                  {unit.amenities.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                      {unit.amenities.map((amenity) => (
                        <span key={amenity} className="badge badge-navy">{amenity}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="unit-action">
                  <div>
                    <span style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--navy-900)" }}>
                      {formatVND(unit.price_per_night)}
                    </span>
                    <span className="price-unit"> / đêm</span>
                  </div>
                  {validRange && unit.available && (
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {nights} đêm: {formatVND(nights * unit.price_per_night)}
                    </div>
                  )}
                  <button
                    type="button"
                    className={selected ? "btn btn-success btn-sm" : "btn btn-primary btn-sm"}
                    disabled={!unit.available}
                    onClick={() => {
                      setSelectedUnitId(unit.id);
                      setError("");
                    }}
                  >
                    {selected ? "Đã chọn" : "Chọn phòng này"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <h3 style={{ margin: "0 0 6px", color: "var(--navy-950)" }}>
          {selectedUnit ? `Lịch của ${selectedUnit.name}` : "Lịch phòng"}
        </h3>
        {selectedUnit ? (
          <>
            <p style={{ margin: "0 0 14px", color: "var(--text-muted)", fontSize: "0.88rem" }}>
              Các ngày màu đỏ là ngày phòng này đã có khách đặt. Mỗi phòng có lịch riêng và không bao giờ bị đặt trùng ngày.
            </p>
            <DateRangePicker
              key={selectedUnit.id}
              bookedRanges={selectedUnit.booked_ranges}
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={setDates}
              onConflictWarning={setError}
            />
          </>
        ) : (
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Hãy chọn một phòng ở trên để xem lịch trống chi tiết của phòng đó.
          </p>
        )}
      </div>
      {selectedUnit && validRange && selectedUnit.available && Number(guestsCount) >= 1 && Number(guestsCount) <= selectedUnit.max_guests && (
        <BookingFormClient
          room={initialDetail.room}
          unit={selectedUnit}
          checkIn={checkIn}
          checkOut={checkOut}
          guestsCount={guestsCount}
          nights={nights}
        />
      )}
    </>
  );
}

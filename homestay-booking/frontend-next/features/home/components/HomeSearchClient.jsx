"use client";

import { useState } from "react";
import {
  Calendar,
  KeyRound,
  MapPin,
  MessageSquareHeart,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import useHomeSearch from "../hooks/useHomeSearch.js";
import RoomCard from "./RoomCard.jsx";
import { getTodayLocal } from "../../shared/model/format.js";

const POPULAR_AMENITIES = [
  "Wi-Fi tốc độ cao",
  "Bếp riêng",
  "Hồ bơi",
  "Khu BBQ",
  "Gần biển",
  "Điều hòa",
  "Lò sưởi",
  "Bồn tắm gỗ",
];

const POPULAR_LOCATIONS = ["Đà Lạt", "Hội An", "Sa Pa", "Hà Nội", "Phú Quốc", "Vũng Tàu"];

const TICKER_MESSAGES = [
  "Đặt phòng trực tiếp với chủ nhà, không qua trung gian",
  "Đến nơi chỉ cần báo tên hoặc số điện thoại để nhận phòng",
  "Trả phòng sớm được hoàn tiền các đêm chưa lưu trú",
  "Đánh giá chỉ từ những vị khách đã thực sự lưu trú",
  "Lịch trống cập nhật theo thời gian thực",
];

const DEFAULT_FILTERS = {
  query: "",
  locationFilter: "",
  checkIn: "",
  checkOut: "",
  guests: "",
  bedrooms: "",
  priceRange: "",
  selectedAmenity: "",
  sort: "newest",
};

export default function HomeSearchClient({ initialData, initialError, initialFilters, favoriteIds = [] }) {
  const { rooms, loading, pagination, error, searchRooms } = useHomeSearch({
    initialData,
    initialError,
  });
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, ...initialFilters });
  const [validationError, setValidationError] = useState("");
  const today = getTodayLocal();
  const hasFilters = Boolean(
    filters.query ||
      filters.locationFilter ||
      filters.checkIn ||
      filters.checkOut ||
      filters.guests ||
      filters.bedrooms ||
      filters.priceRange ||
      filters.selectedAmenity,
  );

  async function fetchRooms(overrides = {}) {
    const nextFilters = { ...filters, ...overrides };
    if (overrides.page === undefined) nextFilters.page = 1;
    if ((nextFilters.checkIn && !nextFilters.checkOut) || (!nextFilters.checkIn && nextFilters.checkOut)) {
      setValidationError("Vui lòng chọn cả ngày đến và ngày đi để lọc phòng trống.");
      return;
    }
    if (nextFilters.checkIn && nextFilters.checkOut && nextFilters.checkIn >= nextFilters.checkOut) {
      setValidationError("Ngày trả phòng phải sau ngày nhận phòng.");
      return;
    }

    setFilters(nextFilters);
    setValidationError("");
    updateSearchUrl(nextFilters);
    await searchRooms(nextFilters);
  }

  function updateSearchUrl(nextFilters) {
    const params = new URLSearchParams();
    const keys = ["query", "locationFilter", "checkIn", "checkOut", "guests", "bedrooms", "priceRange", "selectedAmenity"];
    for (const key of keys) {
      if (nextFilters[key]) params.set(key, String(nextFilters[key]));
    }
    if (nextFilters.sort && nextFilters.sort !== "newest") params.set("sort", nextFilters.sort);
    if (Number(nextFilters.page) > 1) params.set("page", String(nextFilters.page));
    const query = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    fetchRooms();
  }

  function handleReset() {
    const resetFilters = { ...DEFAULT_FILTERS };
    setFilters(resetFilters);
    setValidationError("");
    updateSearchUrl(resetFilters);
    searchRooms(resetFilters);
  }

  return (
    <>
      <div className="ticker" aria-label="Thông tin nổi bật">
        <div className="ticker-track">
          {[0, 1].map((group) => (
            <div className="ticker-group" key={group} aria-hidden={group === 1}>
              {TICKER_MESSAGES.map((message) => (
                <span className="ticker-item" key={message}>{message}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="hero">
        <div className="container hero-content">
          <div className="hero-badge">
            <ShieldCheck size={15} />
            Đặt trực tiếp với chủ nhà · Hoàn tiền minh bạch · Đánh giá từ khách thực
          </div>
          <h1 className="hero-title">Tìm nơi nghỉ dưỡng đáng nhớ cho hành trình tiếp theo</h1>
          <p className="hero-subtitle">
            Những căn homestay được chọn lọc với lịch trống cập nhật theo thời gian thực. Đặt trực tiếp
            với chủ nhà, đến nơi chỉ cần một cái tên là nhận phòng.
          </p>

          <form className="search-box" onSubmit={handleSearchSubmit}>
            <div className="field-group">
              <label htmlFor="home-query" className="field-label">
                <MapPin size={13} /> Điểm đến / Tên phòng
              </label>
              <input
                id="home-query"
                name="query"
                className="input"
                placeholder="Đà Lạt, Hội An, Sa Pa, Phú Quốc..."
                value={filters.query}
                onChange={(event) => setFilters({ ...filters, query: event.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="home-check-in" className="field-label">
                <Calendar size={13} /> Ngày đến
              </label>
              <input
                id="home-check-in"
                name="checkIn"
                type="date"
                className="input"
                min={today}
                value={filters.checkIn}
                onChange={(event) => setFilters({ ...filters, checkIn: event.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="home-check-out" className="field-label">
                <Calendar size={13} /> Ngày đi
              </label>
              <input
                id="home-check-out"
                name="checkOut"
                type="date"
                className="input"
                min={filters.checkIn || today}
                value={filters.checkOut}
                onChange={(event) => setFilters({ ...filters, checkOut: event.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="home-guests" className="field-label">
                <Users size={13} /> Số khách
              </label>
              <input
                id="home-guests"
                name="guests"
                type="number"
                min={1}
                max={20}
                className="input"
                placeholder="2"
                value={filters.guests}
                onChange={(event) => setFilters({ ...filters, guests: event.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              <Search size={18} />
              Tìm phòng
            </button>
          </form>
        </div>
      </section>

      <div className="container">
        <div className="rules-strip">
          <div className="rule-pill">
            <div className="rule-icon"><Calendar size={18} /></div>
            <div>
              <div className="rule-title">Lịch trống chính xác</div>
              <div className="rule-desc">
                Mỗi đêm chỉ thuộc về một vị khách. Lịch được khóa ngay khi bạn đặt và mở lại khi chủ nhà xác nhận trả phòng sớm.
              </div>
            </div>
          </div>
          <div className="rule-pill">
            <div className="rule-icon"><KeyRound size={18} /></div>
            <div>
              <div className="rule-title">Nhận phòng thong thả, hoàn tiền rõ ràng</div>
              <div className="rule-desc">
                Đến nơi chỉ cần báo tên hoặc số điện thoại đặt phòng. Trả phòng sớm, các đêm chưa ở được hoàn lại sau khi chủ nhà xác nhận.
              </div>
            </div>
          </div>
          <div className="rule-pill">
            <div className="rule-icon"><MessageSquareHeart size={18} /></div>
            <div>
              <div className="rule-title">Đánh giá từ khách thực</div>
              <div className="rule-desc">
                Chỉ khách đã lưu trú và trả phòng mới được gửi nhận xét, để mỗi đánh giá đều đáng tin cậy.
              </div>
            </div>
          </div>
        </div>

        <div className="filters-bar">
          <div className="amenity-chips">
            <button
              type="button"
              className={`chip ${filters.selectedAmenity === "" ? "active" : ""}`}
              onClick={() => fetchRooms({ selectedAmenity: "" })}
            >
              Tất cả tiện nghi
            </button>
            {POPULAR_AMENITIES.map((amenity) => (
              <button
                type="button"
                key={amenity}
                className={`chip ${filters.selectedAmenity === amenity ? "active" : ""}`}
                onClick={() => fetchRooms({
                  selectedAmenity: filters.selectedAmenity === amenity ? "" : amenity,
                })}
              >
                {amenity}
              </button>
            ))}
          </div>

          <div className="filter-selects-row">
            <SlidersHorizontal size={16} color="var(--navy-700)" className="desktop-only" />
            <select
              className="select"
              value={filters.locationFilter}
              onChange={(event) => fetchRooms({ locationFilter: event.target.value })}
            >
              <option value="">Tất cả khu vực</option>
              {POPULAR_LOCATIONS.map((location) => (
                <option key={location} value={location}>{location}</option>
              ))}
            </select>
            <select
              className="select"
              value={filters.priceRange}
              onChange={(event) => fetchRooms({ priceRange: event.target.value })}
            >
              <option value="">Mọi mức giá</option>
              <option value="under_1m">Dưới 1.000.000 đ</option>
              <option value="1m_1_5m">1.000.000 – 1.500.000 đ</option>
              <option value="over_1_5m">Trên 1.500.000 đ</option>
            </select>
            <select
              className="select"
              value={filters.bedrooms}
              onChange={(event) => fetchRooms({ bedrooms: event.target.value })}
            >
              <option value="">Số phòng ngủ</option>
              <option value="1">Từ 1 phòng ngủ</option>
              <option value="2">Từ 2 phòng ngủ</option>
              <option value="3">Từ 3 phòng ngủ</option>
            </select>
            <select
              className="select"
              value={filters.sort}
              onChange={(event) => fetchRooms({ sort: event.target.value })}
            >
              <option value="newest">Mới nhất</option>
              <option value="rating">Đánh giá cao nhất</option>
              <option value="price_asc">Giá thấp đến cao</option>
              <option value="price_desc">Giá cao đến thấp</option>
            </select>
            {hasFilters && (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
                <RotateCcw size={14} /> Đặt lại
              </button>
            )}
          </div>
        </div>

        {validationError && <div className="alert alert-danger" role="alert">{validationError}</div>}
        {!validationError && error && <div className="alert alert-danger" role="alert">{error}</div>}

        {filters.checkIn && filters.checkOut && (
          <div className="alert alert-info" style={{ marginBottom: 20 }}>
            Đang hiển thị các homestay <strong>còn trống</strong> từ{" "}
            <strong>{filters.checkIn}</strong> đến <strong>{filters.checkOut}</strong> ({pagination.total} homestay phù hợp).
          </div>
        )}

        {loading ? (
          <div className="panel" style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>
            Đang tải danh sách homestay...
          </div>
        ) : rooms.length === 0 ? (
          <div className="panel" style={{ textAlign: "center", padding: 48 }}>
            <h3 style={{ marginTop: 0, color: "var(--navy-900)" }}>
              {error || validationError ? "Không thể tải danh sách homestay" : "Không tìm thấy homestay phù hợp"}
            </h3>
            <p style={{ color: "var(--text-muted)" }}>
              {error || validationError
                ? "Vui lòng thử lại sau khi kiểm tra kết nối API."
                : "Thử đổi khoảng ngày hoặc xóa bớt bộ lọc để xem thêm phòng trống."}
            </p>
            {!error && !validationError && (
              <button type="button" className="btn btn-primary" onClick={handleReset}>
                Xem tất cả homestay
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="rooms-grid">
              {rooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  isFavorite={favoriteIds.includes(Number(room.id))}
                  searchingDates={Boolean(filters.checkIn && filters.checkOut)}
                  checkIn={filters.checkIn}
                  checkOut={filters.checkOut}
                  guests={filters.guests}
                />
              ))}
            </div>
            {pagination.total_pages > 1 && (
              <nav className="pagination" aria-label="Phân trang homestay">
                <button
                  type="button"
                  className="pagination-btn"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => fetchRooms({ page: pagination.page - 1 })}
                >
                  Trước
                </button>
                {Array.from({ length: pagination.total_pages }, (_, index) => index + 1).map((page) => (
                  <button
                    type="button"
                    key={page}
                    className={`pagination-btn ${pagination.page === page ? "active" : ""}`}
                    aria-current={pagination.page === page ? "page" : undefined}
                    disabled={loading}
                    onClick={() => fetchRooms({ page })}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  className="pagination-btn"
                  disabled={pagination.page >= pagination.total_pages || loading}
                  onClick={() => fetchRooms({ page: pagination.page + 1 })}
                >
                  Sau
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}

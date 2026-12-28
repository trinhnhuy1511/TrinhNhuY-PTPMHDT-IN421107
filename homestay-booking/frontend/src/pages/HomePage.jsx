import { useEffect, useState } from 'react';
import {
    Search,
    MapPin,
    Calendar,
    Users,
    ShieldCheck,
    KeyRound,
    MessageSquareHeart,
    SlidersHorizontal,
    RotateCcw,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { getTodayLocal } from '../utils/format.js';
import RoomCard from '../components/RoomCard.jsx';

const POPULAR_AMENITIES = [
    'Wi-Fi tốc độ cao',
    'Bếp riêng',
    'Hồ bơi',
    'Khu BBQ',
    'Gần biển',
    'Điều hòa',
    'Lò sưởi',
    'Bồn tắm gỗ',
];

const POPULAR_LOCATIONS = [
    'Đà Lạt',
    'Hội An',
    'Sa Pa',
    'Hà Nội',
    'Phú Quốc',
    'Vũng Tàu',
];

const TICKER_MESSAGES = [
    'Đặt phòng trực tiếp với chủ nhà, không qua trung gian',
    'Đến nơi chỉ cần báo tên hoặc số điện thoại để nhận phòng',
    'Trả phòng sớm được hoàn tiền các đêm chưa lưu trú',
    'Đánh giá chỉ từ những vị khách đã thực sự lưu trú',
    'Lịch trống cập nhật theo thời gian thực',
];

export default function HomePage({ onSelectRoom, notify, favoriteIds = [], onToggleFavorite }) {
    const today = getTodayLocal();
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, total_pages: 1 });

    const [query, setQuery] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [checkIn, setCheckIn] = useState('');
    const [checkOut, setCheckOut] = useState('');
    const [guests, setGuests] = useState('');
    const [bedrooms, setBedrooms] = useState('');
    const [priceRange, setPriceRange] = useState('');
    const [selectedAmenity, setSelectedAmenity] = useState('');
    const [sort, setSort] = useState('newest');

    async function fetchRooms(overrides = {}) {
        const qVal = overrides.query !== undefined ? overrides.query : query;
        const locVal = overrides.locationFilter !== undefined ? overrides.locationFilter : locationFilter;
        const inVal = overrides.checkIn !== undefined ? overrides.checkIn : checkIn;
        const outVal = overrides.checkOut !== undefined ? overrides.checkOut : checkOut;
        const gVal = overrides.guests !== undefined ? overrides.guests : guests;
        const brVal = overrides.bedrooms !== undefined ? overrides.bedrooms : bedrooms;
        const prVal = overrides.priceRange !== undefined ? overrides.priceRange : priceRange;
        const amVal = overrides.selectedAmenity !== undefined ? overrides.selectedAmenity : selectedAmenity;
        const sortVal = overrides.sort !== undefined ? overrides.sort : sort;

        if ((inVal && !outVal) || (!inVal && outVal)) {
            notify('Vui lòng chọn cả ngày đến và ngày đi để lọc phòng trống.', 'error');
            return;
        }
        if (inVal && outVal && inVal >= outVal) {
            notify('Ngày trả phòng phải sau ngày nhận phòng.', 'error');
            return;
        }

        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (qVal.trim()) params.set('q', qVal.trim());
            if (locVal) params.set('location', locVal);
            if (inVal && outVal) {
                params.set('check_in', inVal);
                params.set('check_out', outVal);
            }
            if (gVal) params.set('guests', gVal);
            if (brVal) params.set('bedrooms', brVal);
            if (prVal === 'under_1m') {
                params.set('max_price', '1000000');
            } else if (prVal === '1m_1_5m') {
                params.set('min_price', '1000000');
                params.set('max_price', '1500000');
            } else if (prVal === 'over_1_5m') {
                params.set('min_price', '1500000');
            }
            if (amVal) params.set('amenity', amVal);
            if (sortVal) params.set('sort', sortVal);
            params.set('page', String(overrides.page || 1));
            params.set('limit', '9');

            const data = await apiRequest(`/api/rooms?${params.toString()}`);
            setRooms(data.rooms || []);
            setPagination(data.pagination || { page: 1, limit: 9, total: data.rooms?.length || 0, total_pages: 1 });
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchRooms();
    }, []);

    function handleSearchSubmit(e) {
        e.preventDefault();
        fetchRooms({ page: 1 });
    }

    function handleReset() {
        setQuery('');
        setLocationFilter('');
        setCheckIn('');
        setCheckOut('');
        setGuests('');
        setBedrooms('');
        setPriceRange('');
        setSelectedAmenity('');
        setSort('newest');
        fetchRooms({
            query: '',
            locationFilter: '',
            checkIn: '',
            checkOut: '',
            guests: '',
            bedrooms: '',
            priceRange: '',
            selectedAmenity: '',
            sort: 'newest',
        });
    }

    const hasFilters = Boolean(
        query || locationFilter || checkIn || checkOut || guests || bedrooms || priceRange || selectedAmenity
    );

    return (
        <>
            <div className="ticker" aria-label="Thông tin nổi bật">
                <div className="ticker-track">
                    {[0, 1].map((n) => (
                        <div className="ticker-group" key={n} aria-hidden={n === 1}>
                            {TICKER_MESSAGES.map((msg) => (
                                <span className="ticker-item" key={msg}>
                                    {msg}
                                </span>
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
                        Những căn homestay được chọn lọc với lịch trống cập nhật theo thời gian thực. Đặt trực
                        tiếp với chủ nhà, đến nơi chỉ cần một cái tên là nhận phòng.
                    </p>

                    <form className="search-box" onSubmit={handleSearchSubmit}>
                        <div className="field-group">
                            <label className="field-label">
                                <MapPin size={13} /> Điểm đến / Tên phòng
                            </label>
                            <input
                                className="input"
                                placeholder="Đà Lạt, Hội An, Sa Pa, Phú Quốc..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                        </div>

                        <div className="field-group">
                            <label htmlFor="home-check-in"className="field-label">
                                <Calendar size={13} /> Ngày đến
                            </label>
                            <input
                                id="home-check-in"
                                type="date"
                                className="input"
                                min={today}
                                value={checkIn}
                                onChange={(e) => setCheckIn(e.target.value)}
                            />
                        </div>

                        <div className="field-group">
                            <label htmlFor="home-check-out" className="field-label">
                                <Calendar size={13} /> Ngày đi
                            </label>
                            <input
                                id="home-check-out"
                                type="date"
                                className="input"
                                min={checkIn || today}
                                value={checkOut}
                                onChange={(e) => setCheckOut(e.target.value)}
                            />
                        </div>

                        <div className="field-group">
                            <label className="field-label">
                                <Users size={13} /> Số khách
                            </label>
                            <input
                                type="number"
                                min={1}
                                max={20}
                                className="input"
                                placeholder="2"
                                value={guests}
                                onChange={(e) => setGuests(e.target.value)}
                            />
                        </div>

                        <button type="submit" className="btn btn-primary btn-lg">
                            <Search size={18} />
                            Tìm phòng
                        </button>
                    </form>
                </div>
            </section>

            <div className="container">
                <div className="rules-strip">
                    <div className="rule-pill">
                        <div className="rule-icon">
                            <Calendar size={18} />
                        </div>
                        <div>
                            <div className="rule-title">Lịch trống chính xác</div>
                            <div className="rule-desc">
                                Mỗi đêm chỉ thuộc về một vị khách. Lịch được khóa ngay khi bạn đặt và mở lại khi chủ nhà xác nhận trả phòng sớm.
                            </div>
                        </div>
                    </div>

                    <div className="rule-pill">
                        <div className="rule-icon">
                            <KeyRound size={18} />
                        </div>
                        <div>
                            <div className="rule-title">Nhận phòng thong thả, hoàn tiền rõ ràng</div>
                            <div className="rule-desc">
                                Đến nơi chỉ cần báo tên hoặc số điện thoại đặt phòng. Trả phòng sớm, các đêm chưa ở được hoàn lại sau khi chủ nhà xác nhận.
                            </div>
                        </div>
                    </div>

                    <div className="rule-pill">
                        <div className="rule-icon">
                            <MessageSquareHeart size={18} />
                        </div>
                        <div>
                            <div className="rule-title">Đánh giá từ khách thực</div>
                            <div className="rule-desc">
                                Chỉ khách đã lưu trú và trả phòng mới được gửi nhận xét, để mỗi đánh giá đều đáng tin cậy.
                            </div>
                        </div>
                    </div>
                </div>

                {/* Extra filtering options */}
                <div className="filters-bar">
                    <div className="amenity-chips">
                        <button
                            type="button"
                            className={`chip ${selectedAmenity === '' ? 'active' : ''}`}
                            onClick={() => {
                                setSelectedAmenity('');
                                fetchRooms({ selectedAmenity: '' });
                            }}
                        >
                            Tất cả tiện nghi
                        </button>
                        {POPULAR_AMENITIES.map((am) => (
                            <button
                                key={am}
                                type="button"
                                className={`chip ${selectedAmenity === am ? 'active' : ''}`}
                                onClick={() => {
                                    const next = selectedAmenity === am ? '' : am;
                                    setSelectedAmenity(next);
                                    fetchRooms({ selectedAmenity: next });
                                }}
                            >
                                {am}
                            </button>
                        ))}
                    </div>

                    <div className="filter-selects-row">
                        <SlidersHorizontal size={16} color="var(--navy-700)" className="desktop-only" />

                        <select
                            className="select"
                            value={locationFilter}
                            onChange={(e) => {
                                setLocationFilter(e.target.value);
                                fetchRooms({ locationFilter: e.target.value });
                            }}
                        >
                            <option value="">Tất cả khu vực</option>
                            {POPULAR_LOCATIONS.map((loc) => (
                                <option key={loc} value={loc}>
                                    {loc}
                                </option>
                            ))}
                        </select>

                        <select
                            className="select"
                            value={priceRange}
                            onChange={(e) => {
                                setPriceRange(e.target.value);
                                fetchRooms({ priceRange: e.target.value });
                            }}
                        >
                            <option value="">Mọi mức giá</option>
                            <option value="under_1m">Dưới 1.000.000 đ</option>
                            <option value="1m_1_5m">1.000.000 – 1.500.000 đ</option>
                            <option value="over_1_5m">Trên 1.500.000 đ</option>
                        </select>

                        <select
                            className="select"
                            value={bedrooms}
                            onChange={(e) => {
                                setBedrooms(e.target.value);
                                fetchRooms({ bedrooms: e.target.value });
                            }}
                        >
                            <option value="">Số phòng ngủ</option>
                            <option value="1">Từ 1 phòng ngủ</option>
                            <option value="2">Từ 2 phòng ngủ</option>
                            <option value="3">Từ 3 phòng ngủ</option>
                        </select>

                        <select
                            className="select"
                            value={sort}
                            onChange={(e) => {
                                setSort(e.target.value);
                                fetchRooms({ sort: e.target.value });
                            }}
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

                {checkIn && checkOut && (
                    <div className="alert alert-info" style={{ marginBottom: 20 }}>
                        Đang hiển thị các homestay <strong>còn trống</strong> từ{' '}
                        <strong>{checkIn}</strong> đến <strong>{checkOut}</strong> ({pagination.total} homestay phù hợp).
                    </div>
                )}

                {loading ? (
                    <div className="panel" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                        Đang tải danh sách homestay...
                    </div>
                ) : rooms.length === 0 ? (
                    <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                        <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
                            Không tìm thấy homestay phù hợp
                        </h3>
                        <p style={{ color: 'var(--text-muted)' }}>
                            Thử đổi khoảng ngày hoặc xóa bớt bộ lọc để xem thêm phòng trống.
                        </p>
                        <button type="button" className="btn btn-primary" onClick={handleReset}>
                            Xem tất cả homestay
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="rooms-grid">
                            {rooms.map((room) => (
                                <RoomCard
                                    key={room.id}
                                    room={room}
                                    searchingDates={Boolean(checkIn && checkOut)}
                                    isFavorite={favoriteIds.includes(Number(room.id))}
                                    onToggleFavorite={onToggleFavorite}
                                    onSelect={(id) => onSelectRoom(id, { checkIn, checkOut, guests })}
                                />
                            ))}
                        </div>
                        {pagination.total_pages > 1 && (
                            <nav className="pagination" aria-label="Phân trang homestay">
                                <button
                                    type="button"
                                    className="pagination-btn"
                                    disabled={pagination.page <= 1}
                                    onClick={() => fetchRooms({ page: pagination.page - 1 })}
                                >
                                    Trước
                                </button>
                                {Array.from({ length: pagination.total_pages }, (_, index) => index + 1).map((page) => (
                                    <button
                                        type="button"
                                        key={page}
                                        className={`pagination-btn ${pagination.page === page ? 'active' : ''}`}
                                        aria-current={pagination.page === page ? 'page' : undefined}
                                        onClick={() => fetchRooms({ page })}
                                    >
                                        {page}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    className="pagination-btn"
                                    disabled={pagination.page >= pagination.total_pages}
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

import { useState } from 'react';
import { X, Plus, Trash2, Image as ImageIcon } from 'lucide-react';
import { AMENITY_OPTIONS, PRESET_GALLERY_IMAGES } from '../utils/format.js';
import { apiRequest } from '../api/client.js';

/**
 * Add / edit one bookable room (e.g. "Phòng 101", "Phòng Deluxe") inside a homestay.
 * Each room has its own price, capacity, extra amenities and calendar.
 */
export default function UnitFormModal({ homestay, unit, onClose, onSaved }) {
    const isEditing = Boolean(unit);
    const [name, setName] = useState(unit?.name || '');
    const [description, setDescription] = useState(unit?.description || '');
    const [pricePerNight, setPricePerNight] = useState(unit?.price_per_night || 1000000);
    const [maxGuests, setMaxGuests] = useState(unit?.max_guests || 2);
    const [bedrooms, setBedrooms] = useState(unit?.bedrooms || 1);
    const [beds, setBeds] = useState(unit?.beds || 1);
    const [bathrooms, setBathrooms] = useState(unit?.bathrooms || 1);
    const [amenities, setAmenities] = useState(unit?.amenities || []);
    const [customAmenity, setCustomAmenity] = useState('');
    const [images, setImages] = useState(unit?.images || []);
    const [customImageUrl, setCustomImageUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // chips: common amenities + anything custom already on this room
    const amenityChoices = [...AMENITY_OPTIONS, ...amenities.filter((a) => !AMENITY_OPTIONS.includes(a))];

    function toggleAmenity(item) {
        setAmenities((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
    }

    function addCustomAmenity() {
        const v = customAmenity.trim();
        if (v && !amenities.includes(v)) setAmenities((prev) => [...prev, v]);
        setCustomAmenity('');
    }

    function addCustomImage() {
        const url = customImageUrl.trim();
        if (url && !images.includes(url)) setImages((prev) => [...prev, url]);
        setCustomImageUrl('');
    }

    function togglePresetImage(url) {
        setImages((prev) => (prev.includes(url) ? prev.filter((x) => x !== url) : [...prev, url]));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const body = {
                name,
                description,
                price_per_night: Number(pricePerNight),
                max_guests: Number(maxGuests),
                bedrooms: Number(bedrooms),
                beds: Number(beds),
                bathrooms: Number(bathrooms),
                amenities,
                images,
            };
            const data = isEditing
                ? await apiRequest(`/api/rooms/${homestay.id}/units/${unit.id}`, { method: 'PUT', body })
                : await apiRequest(`/api/rooms/${homestay.id}/units`, { method: 'POST', body });
            onSaved(data.unit, isEditing);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h3 className="modal-title">{isEditing ? 'Chỉnh sửa phòng' : 'Thêm phòng mới'}</h3>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>trong {homestay.title}</div>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" style={{ marginBottom: 14 }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
                    <div className="form-row-2">
                        <div className="field-group">
                            <label className="field-label">Tên phòng</label>
                            <input
                                className="input"
                                required
                                placeholder="VD: Phòng 101, Phòng Deluxe View Biển"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className="field-group">
                            <label className="field-label">Giá mỗi đêm (VNĐ)</label>
                            <input
                                type="number"
                                min={50000}
                                step={10000}
                                className="input"
                                required
                                value={pricePerNight}
                                onChange={(e) => setPricePerNight(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="form-row-stats">
                        <div className="field-group form-span-2">
                            <label className="field-label">Số khách tối đa</label>
                            <input
                                type="number"
                                min={1}
                                max={30}
                                className="input"
                                required
                                value={maxGuests}
                                onChange={(e) => setMaxGuests(e.target.value)}
                            />
                        </div>
                        <div className="field-group">
                            <label className="field-label">Phòng ngủ</label>
                            <input
                                type="number"
                                min={1}
                                className="input"
                                value={bedrooms}
                                onChange={(e) => setBedrooms(e.target.value)}
                            />
                        </div>
                        <div className="field-group">
                            <label className="field-label">Giường / WC</label>
                            <div style={{ display: 'flex', gap: 6 }}>
                                <input
                                    type="number"
                                    min={1}
                                    className="input"
                                    title="Số giường"
                                    value={beds}
                                    onChange={(e) => setBeds(e.target.value)}
                                />
                                <input
                                    type="number"
                                    min={1}
                                    className="input"
                                    title="Phòng tắm"
                                    value={bathrooms}
                                    onChange={(e) => setBathrooms(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="field-group">
                        <label className="field-label">Mô tả phòng (không bắt buộc)</label>
                        <textarea
                            className="textarea"
                            rows={2}
                            placeholder="Hướng nhìn, loại giường, điểm khác biệt của phòng này..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="field-group">
                        <label className="field-label">Tiện nghi riêng của phòng này</label>
                        <div className="amenity-chips">
                            {amenityChoices.map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    className={`chip ${amenities.includes(item) ? 'active' : ''}`}
                                    onClick={() => toggleAmenity(item)}
                                >
                                    {item}
                                </button>
                            ))}
                        </div>
                        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                            <input
                                className="input"
                                placeholder="Thêm tiện nghi khác (VD: Bồn tắm, Máy chiếu)"
                                value={customAmenity}
                                onChange={(e) => setCustomAmenity(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addCustomAmenity();
                                    }
                                }}
                            />
                            <button type="button" className="btn btn-outline" onClick={addCustomAmenity}>
                                <Plus size={16} /> Thêm
                            </button>
                        </div>
                    </div>

                    <div className="field-group">
                        <label className="field-label">
                            <ImageIcon size={14} /> Ảnh phòng ({images.length} ảnh, để trống sẽ dùng ảnh của homestay)
                        </label>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <input
                                className="input"
                                placeholder="Dán đường dẫn ảnh (https://...) nếu có"
                                value={customImageUrl}
                                onChange={(e) => setCustomImageUrl(e.target.value)}
                            />
                            <button type="button" className="btn btn-outline" onClick={addCustomImage}>
                                <Plus size={16} /> Thêm ảnh
                            </button>
                        </div>
                        <div className="preset-gallery-grid">
                            {PRESET_GALLERY_IMAGES.map((preset) => {
                                const selected = images.includes(preset.url);
                                return (
                                    <button
                                        key={preset.url}
                                        type="button"
                                        onClick={() => togglePresetImage(preset.url)}
                                        style={{
                                            padding: 0,
                                            border: selected ? '3px solid var(--navy-700)' : '1px solid var(--border)',
                                            borderRadius: 10,
                                            overflow: 'hidden',
                                            cursor: 'pointer',
                                            height: 64,
                                            background: '#0f172a',
                                        }}
                                    >
                                        <img
                                            src={preset.url}
                                            alt={preset.label}
                                            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: selected ? 1 : 0.72 }}
                                        />
                                    </button>
                                );
                            })}
                        </div>
                        {images.length > 0 && (
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                                {images.map((url, idx) => (
                                    <div
                                        key={`${url}-${idx}`}
                                        style={{ position: 'relative', width: 68, height: 50, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}
                                    >
                                        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <button
                                            type="button"
                                            onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                                            style={{
                                                position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.65)', color: '#fff',
                                                border: 'none', borderRadius: 99, width: 20, height: 20, display: 'grid', placeItems: 'center', cursor: 'pointer',
                                            }}
                                        >
                                            <Trash2 size={11} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn btn-outline" onClick={onClose}>
                            Hủy
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Thêm phòng'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

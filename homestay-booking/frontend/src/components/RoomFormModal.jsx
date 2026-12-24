import { useState } from 'react';
import { X, Plus, Trash2, Image as ImageIcon } from 'lucide-react';
import { AMENITY_OPTIONS, PRESET_GALLERY_IMAGES } from '../utils/format.js';
import { apiRequest } from '../api/client.js';

export default function RoomFormModal({ room, onClose, onSaved }) {
    const isEditing = Boolean(room);
    const [title, setTitle] = useState(room?.title || '');
    const [location, setLocation] = useState(room?.location || '');
    const [address, setAddress] = useState(room?.address || '');
    const [description, setDescription] = useState(room?.description || '');
    const [amenities, setAmenities] = useState(room?.amenities || ['Wi-Fi tốc độ cao', 'Điều hòa']);
    const [images, setImages] = useState(
        room?.images?.length ? room.images : [PRESET_GALLERY_IMAGES[0].url, PRESET_GALLERY_IMAGES[1].url]
    );
    const [customImageUrl, setCustomImageUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    function toggleAmenity(item) {
        setAmenities((prev) =>
            prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
        );
    }

    function addCustomImage() {
        const url = customImageUrl.trim();
        if (!url) return;
        if (!images.includes(url)) {
            setImages((prev) => [...prev, url]);
        }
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
            const payload = {
                title,
                location,
                address,
                description,
                amenities,
                images,
            };
            const data = isEditing
                ? await apiRequest(`/api/rooms/${room.id}`, { method: 'PUT', body: payload })
                : await apiRequest('/api/rooms', { method: 'POST', body: payload });
            onSaved(data.room, isEditing);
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
                    <h3 className="modal-title">
                        {isEditing ? 'Chỉnh sửa thông tin homestay' : 'Đăng homestay mới'}
                    </h3>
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
                            <label className="field-label">Tên homestay</label>
                            <input
                                className="input"
                                required
                                placeholder="VD: Villa Đồi Thông Đà Lạt"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                        </div>
                        <div className="field-group">
                            <label className="field-label">Khu vực / Tỉnh thành</label>
                            <input
                                className="input"
                                required
                                placeholder="VD: Đà Lạt, Lâm Đồng"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="field-group">
                        <label className="field-label">Địa chỉ chi tiết</label>
                        <input
                            className="input"
                            required
                            placeholder="Số nhà, tên đường, phường/xã..."
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                        />
                    </div>

                    <div className="alert alert-info">
                        Giá, số khách và số giường được nhập riêng cho từng <strong>phòng</strong>. Sau khi lưu homestay,
                        bạn bấm <strong>Thêm phòng</strong> để tạo các phòng khách có thể đặt.
                    </div>

                    <div className="field-group">
                        <label className="field-label">Mô tả không gian & trải nghiệm</label>
                        <textarea
                            className="textarea"
                            rows={3}
                            required
                            placeholder="Mô tả nổi bật về tầm nhìn, thiết kế, khoảng cách tới điểm du lịch..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="field-group">
                        <label className="field-label">Tiện nghi chung của homestay</label>
                        <div className="amenity-chips">
                            {AMENITY_OPTIONS.map((item) => (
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
                    </div>

                    <div className="field-group">
                        <label className="field-label">
                            <ImageIcon size={14} /> Hình ảnh homestay ({images.length} ảnh đã chọn)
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

                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            Hoặc chọn nhanh từ thư viện mẫu:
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
                                            position: 'relative',
                                            padding: 0,
                                            border: selected ? '3px solid var(--navy-700)' : '1px solid var(--border)',
                                            borderRadius: 10,
                                            overflow: 'hidden',
                                            cursor: 'pointer',
                                            height: 76,
                                            background: '#0f172a',
                                        }}
                                    >
                                        <img
                                            src={preset.url}
                                            alt={preset.label}
                                            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: selected ? 1 : 0.72 }}
                                        />
                                        <span
                                            style={{
                                                position: 'absolute',
                                                left: 6,
                                                bottom: 5,
                                                background: 'rgba(6, 18, 36, 0.78)',
                                                color: '#fff',
                                                fontSize: '0.7rem',
                                                padding: '2px 7px',
                                                borderRadius: 99,
                                            }}
                                        >
                                            {selected ? '✓ ' : ''}
                                            {preset.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {images.length > 0 && (
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                                {images.map((url, idx) => (
                                    <div
                                        key={`${url}-${idx}`}
                                        style={{
                                            position: 'relative',
                                            width: 68,
                                            height: 50,
                                            borderRadius: 8,
                                            overflow: 'hidden',
                                            border: '1px solid var(--border)',
                                        }}
                                    >
                                        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <button
                                            type="button"
                                            onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                                            style={{
                                                position: 'absolute',
                                                top: 2,
                                                right: 2,
                                                background: 'rgba(0,0,0,0.65)',
                                                color: '#fff',
                                                border: 'none',
                                                borderRadius: 99,
                                                width: 20,
                                                height: 20,
                                                display: 'grid',
                                                placeItems: 'center',
                                                cursor: 'pointer',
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
                            {loading ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo homestay'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

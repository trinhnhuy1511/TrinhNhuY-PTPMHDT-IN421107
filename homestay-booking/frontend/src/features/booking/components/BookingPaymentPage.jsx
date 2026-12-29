import { useState } from 'react';
import { ArrowLeft, Banknote, CalendarDays, CreditCard, ShieldCheck } from 'lucide-react';
import { formatDateVN, formatVND } from '../../../utils/format.js';

const RECEIVER = {
  bankCode: 'PVcombank',
  bankName: 'Pvcombank',
  accountNumber: '1020 0275 7003',
  accountName: 'TRINH NHU Y'
}

function removeAccents(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export default function BookingPaymentPage({
  room,
  unit,
  checkIn,
  checkOut,
  guestsCount,
  nights,
  totalPrice,
  error,
  submitting,
  onBack,
  onConfirm,
}) {
  const [paymentMethod, setPaymentMethod] = useState('arrival');
  const deposit = Math.round(totalPrice * 0.3);
  const transferNote = removeAccents(`COC ${room.title}`).replace(/[^A-Za-z0-9 ]/g, '').slice(0, 40).trim();

  function handleSubmit(e) {
    e.preventDefault();
    onConfirm(paymentMethod);
  }

  return (
    <div className="container payment-page">
      <button type="button" className="btn btn-ghost" onClick={onBack}>
        <ArrowLeft size={18} /> Quay lại thông tin đặt phòng
      </button>

      <div className="payment-heading">
        <div>
          <h1 className="page-title">Xác nhận & thanh toán</h1>
          <p className="page-subtitle">Chọn cách thanh toán phù hợp cho kỳ nghỉ của bạn.</p>
        </div>
      </div>

      <form className="payment-layout" onSubmit={handleSubmit}>
        <section className="panel payment-method-panel">
          <h2 className="payment-section-title">Chọn phương thức thanh toán</h2>
          <div className="payment-options">
            <label className={`payment-option ${paymentMethod === 'arrival' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="payment-method"
                value="arrival"
                checked={paymentMethod === 'arrival'}
                onChange={() => setPaymentMethod('arrival')}
              />
              <span className="payment-option-icon"><Banknote size={22} /></span>
              <span className="payment-option-content">
                <strong>Thanh toán khi nhận phòng</strong>
                <span>Chưa cần thanh toán trước. Trả toàn bộ tại homestay khi nhận phòng.</span>
              </span>
              <strong className="payment-option-amount">{formatVND(totalPrice)}</strong>
            </label>

            <label className={`payment-option ${paymentMethod === 'deposit_30' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="payment-method"
                value="deposit_30"
                checked={paymentMethod === 'deposit_30'}
                onChange={() => setPaymentMethod('deposit_30')}
              />
              <span className="payment-option-icon"><CreditCard size={22} /></span>
              <span className="payment-option-content">
                <strong>Đặt cọc 30% để giữ phòng</strong>
                <span>Phần còn lại thanh toán tại homestay khi nhận phòng.</span>
              </span>
              <strong className="payment-option-amount">{formatVND(deposit)}</strong>
            </label>
          </div>

          {paymentMethod === 'deposit_30' && (
            <div className="payment-breakdown">
              <div><span>Cọc 30% (demo)</span><strong>{formatVND(deposit)}</strong></div>
              <div><span>Còn lại khi nhận phòng</span><strong>{formatVND(totalPrice - deposit)}</strong></div>
            </div>
          )}

          {paymentMethod === 'deposit_30' && (
            <div className="payment-qr">
              <div className="payment-qr-code">
                <strong>Quét mã QR để đặt cọc</strong>
                <img
                  className="payment-qr-image"
                  src="/qr.png"
                  alt="Mã QR chuyển khoản đặt cọc"
                  width="300"
                  height="400"
                />
              </div>
              <div className="payment-qr-info">
                <strong className="payment-qr-title">Thông tin chuyển khoản</strong>
                <div className="payment-qr-row"><span>Ngân hàng</span><b>{RECEIVER.bankName}</b></div>
                <div className="payment-qr-row"><span>Số tài khoản</span><b>{RECEIVER.accountNumber}</b></div>
                <div className="payment-qr-row"><span>Chủ tài khoản</span><b>{RECEIVER.accountName}</b></div>
                <div className="payment-qr-row"><span>Số tiền đặt cọc</span><b>{formatVND(deposit)}</b></div>
                <div className="payment-transfer-note">
                  <span>Nội dung chuyển khoản</span>
                  <b>{transferNote}</b>
                </div>
              </div>
            </div>
          )}

          {error && <div className="alert alert-danger">{error}</div>}

          <button type="submit" className="btn btn-primary btn-lg payment-confirm-btn" disabled={submitting}>
            {submitting
              ? 'Đang xác nhận...'
              : paymentMethod === 'deposit_30'
                ? `Xác nhận cọc ${formatVND(deposit)}`
                : 'Xác nhận đặt phòng'}
          </button>
        </section>

        <aside className="panel payment-summary">
          <h2 className="payment-section-title">Tóm tắt đặt phòng</h2>
          {unit.images?.[0] && <img className="payment-room-image" src={unit.images[0]} alt={room.title} />}
          <h3 className="payment-room-title">{room.title}</h3>
          <div className="payment-room-unit">{unit.name}</div>
          <div className="payment-summary-row">
            <CalendarDays size={17} />
            <span>{formatDateVN(checkIn)} → {formatDateVN(checkOut)} · {nights} đêm</span>
          </div>
          <div className="payment-summary-row">
            <span>{guestsCount} khách</span>
          </div>
          <div className="payment-total-row">
            <span>Tổng tiền phòng</span>
            <strong>{formatVND(totalPrice)}</strong>
          </div>
          <p className="payment-summary-footnote">
            {paymentMethod === 'arrival'
              ? 'Bạn sẽ thanh toán toàn bộ tại homestay.'
              : `Tiền cọc demo ${formatVND(deposit)}; còn lại ${formatVND(totalPrice - deposit)} khi nhận phòng.`}
          </p>
        </aside>
      </form>
    </div>
  );
}

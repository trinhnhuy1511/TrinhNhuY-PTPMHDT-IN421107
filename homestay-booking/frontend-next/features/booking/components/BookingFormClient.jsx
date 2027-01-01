"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Banknote, CalendarDays, CreditCard } from "lucide-react";
import { createBookingAction } from "../actions/booking.actions.js";
import { formatDateVN, formatVND } from "../../shared/model/format.js";

const RECEIVER = {
  bankName: "Pvcombank",
  accountNumber: "1020 0275 7003",
  accountName: "TRINH NHU Y",
};

function transferNote(title) {
  return String(`COC ${title}`)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .slice(0, 40)
    .trim();
}

export default function BookingFormClient({ room, unit, checkIn, checkOut, guestsCount, nights }) {
  const [paymentMethod, setPaymentMethod] = useState("arrival");
  const [guestNote, setGuestNote] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const pathname = usePathname();
  const router = useRouter();
  const total = unit.price_per_night * nights;
  const deposit = Math.round(total * 0.3);

  function submit(event) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      const response = await createBookingAction({
        roomId: room.id,
        unitId: unit.id,
        checkIn,
        checkOut,
        guestsCount: Number(guestsCount),
        guestNote,
        paymentMethod,
      });
      if (response.error) {
        setError(response.loginRequired
          ? <span>{response.error} <Link href={`/?auth=required&next=${encodeURIComponent(pathname)}`}>Đăng nhập</Link></span>
          : response.error);
        return;
      }
      setResult(response.booking);
      router.refresh();
    });
  }

  if (result) {
    return (
      <div className="alert alert-success" role="status" style={{ marginTop: 16 }}>
        <strong>Đã xác nhận đặt phòng #{result.id} — {result.room_title}.</strong>
        {result.payment_method === "deposit_30"
          ? ` Khoản cọc demo ${formatVND(result.deposit_amount)} được ghi nhận; đây không phải giao dịch tiền thật.`
          : " Bạn thanh toán tại homestay khi nhận phòng."}
        {" "}<Link href="/chuyen-di">Xem chuyến đi</Link>
      </div>
    );
  }

  return (
    <form className="panel" onSubmit={submit} style={{ marginTop: 16 }}>
      <h3 style={{ margin: "0 0 12px", color: "var(--navy-950)" }}>Xác nhận đặt phòng</h3>
      <div className="alert alert-info" style={{ marginBottom: 14 }}>
        <CalendarDays size={16} /> {formatDateVN(checkIn)} → {formatDateVN(checkOut)} · {nights} đêm · {guestsCount} khách
      </div>
      <div className="field-group">
        <label className="field-label" htmlFor="booking-note">Ghi chú cho chủ homestay</label>
        <textarea
          id="booking-note"
          className="textarea"
          maxLength={1000}
          rows={3}
          value={guestNote}
          onChange={(event) => setGuestNote(event.target.value)}
        />
      </div>
      <div className="payment-options" style={{ marginTop: 14 }}>
        <label className={`payment-option ${paymentMethod === "arrival" ? "selected" : ""}`}>
          <input type="radio" name="payment-method" checked={paymentMethod === "arrival"} onChange={() => setPaymentMethod("arrival")} />
          <span className="payment-option-icon"><Banknote size={22} /></span>
          <span className="payment-option-content">
            <strong>Thanh toán khi nhận phòng</strong>
            <span>Thanh toán tại homestay khi đến.</span>
          </span>
          <strong className="payment-option-amount">{formatVND(total)}</strong>
        </label>
        <label className={`payment-option ${paymentMethod === "deposit_30" ? "selected" : ""}`}>
          <input type="radio" name="payment-method" checked={paymentMethod === "deposit_30"} onChange={() => setPaymentMethod("deposit_30")} />
          <span className="payment-option-icon"><CreditCard size={22} /></span>
          <span className="payment-option-content">
            <strong>Đặt cọc demo 30%</strong>
            <span>Cọc {formatVND(deposit)}; phần còn lại thanh toán tại homestay.</span>
          </span>
          <strong className="payment-option-amount">{formatVND(deposit)}</strong>
        </label>
      </div>
      {paymentMethod === "deposit_30" && (
        <>
          <div className="alert alert-info" style={{ marginTop: 12 }}>
            Đây là luồng demo, chưa kết nối ngân hàng/cổng thanh toán và không thu tiền thật.
          </div>
          <div className="payment-qr">
            <div className="payment-qr-code">
              <strong>Thông tin QR đặt cọc demo</strong>
              <img className="payment-qr-image" src="/qr.png" alt="Mã QR đặt cọc demo" width="300" height="400" />
            </div>
            <div className="payment-qr-info">
              <strong className="payment-qr-title">Thông tin chuyển khoản</strong>
              <div className="payment-qr-row"><span>Ngân hàng</span><b>{RECEIVER.bankName}</b></div>
              <div className="payment-qr-row"><span>Số tài khoản</span><b>{RECEIVER.accountNumber}</b></div>
              <div className="payment-qr-row"><span>Chủ tài khoản</span><b>{RECEIVER.accountName}</b></div>
              <div className="payment-qr-row"><span>Số tiền cọc demo</span><b>{formatVND(deposit)}</b></div>
              <div className="payment-transfer-note"><span>Nội dung</span><b>{transferNote(room.title)}</b></div>
            </div>
          </div>
        </>
      )}
      {error && <div className="alert alert-danger" role="alert" style={{ marginTop: 12 }}>{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={pending} style={{ marginTop: 14 }}>
        {pending ? "Đang xác nhận..." : "Xác nhận đặt phòng"}
      </button>
    </form>
  );
}

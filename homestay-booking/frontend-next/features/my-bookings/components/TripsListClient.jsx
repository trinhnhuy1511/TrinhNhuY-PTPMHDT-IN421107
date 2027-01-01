"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Coins,
  LogOut,
  MapPin,
  MessageSquarePlus,
  Star,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { cancelBookingAction, checkoutBookingAction, createReviewAction } from "../actions/my-bookings.actions.js";
import { formatDateVN, formatVND } from "../../shared/model/format.js";

const BOOKING_STATUS_META = {
  confirmed: { label: "Chờ nhận phòng", className: "badge-info" },
  checked_in: { label: "Đã nhận phòng", className: "badge-navy" },
  checked_out: { label: "Đã trả phòng", className: "badge-success" },
  cancelled: { label: "Đã hủy", className: "badge-danger" },
};

const smallImage = (url) => url?.includes("images.unsplash.com")
  ? url.replace("w=1200", "w=500").replace("q=80", "q=50")
  : url;

export default function TripsListClient({ bookings }) {
  const router = useRouter();
  const [reviewBooking, setReviewBooking] = useState(null);
  const [checkoutTarget, setCheckoutTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function cancelBooking(bookingId) {
    if (!window.confirm("Bạn có chắc muốn hủy đơn đặt phòng này?")) return;
    setMessage("");
    setError("");
    startTransition(async () => {
      const result = await cancelBookingAction(bookingId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Đã hủy đơn đặt phòng thành công.");
      router.refresh();
    });
  }

  function confirmCheckout() {
    if (!checkoutTarget) return;
    setError("");
    startTransition(async () => {
      const response = await checkoutBookingAction(checkoutTarget.id);
      if (response.error) {
        setError(response.error);
        return;
      }
      const data = response.result;
      setCheckoutTarget(null);
      if (data.pending) {
        setMessage(data.message);
        router.refresh();
        return;
      }
      setMessage(data.early_checkout
        ? `Trả phòng sớm thành công! Đã hoàn ${formatVND(data.refund_amount)} cho ${data.unused_nights} đêm chưa ở.`
        : "Trả phòng thành công! Bạn đã có thể đánh giá homestay.");
      router.refresh();
      setReviewBooking({ ...checkoutTarget, ...data.booking, can_review: true });
    });
  }

  function submitReview(event) {
    event.preventDefault();
    if (!reviewBooking) return;
    setError("");
    startTransition(async () => {
      const result = await createReviewAction({
        booking_id: reviewBooking.id,
        rating,
        comment,
        roomId: reviewBooking.room_id,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setReviewBooking(null);
      setMessage("Cảm ơn bạn đã gửi đánh giá homestay!");
      router.refresh();
    });
  }

  return (
    <>
      {message && <div className="alert alert-success" role="status" style={{ marginBottom: 14 }}>{message}</div>}
      {error && !checkoutTarget && !reviewBooking && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: 14 }}>{error}</div>
      )}
      <div style={{ display: "grid", gap: 16 }}>
        {bookings.map((booking, index) => {
          const statusMeta = booking.no_show_at
            ? { label: "Khách không đến", className: "badge-danger" }
            : BOOKING_STATUS_META[booking.status] || { label: booking.status, className: "badge-info" };
          const thumb = booking.room_images?.[0]
            || "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=80";
          const displayPrice = booking.final_price ?? booking.total_price;
          const nights = booking.actual_nights !== null
            && booking.actual_nights !== undefined
            && booking.status === "checked_out"
            ? `${booking.actual_nights} đêm thực tế`
            : `${booking.nights} đêm`;

          return (
            <article key={booking.id} className="booking-card">
              <Link href={`/homestay/${booking.room_id}`} aria-label={`Xem ${booking.room_title}`}>
                <img
                  src={smallImage(thumb)}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  alt={booking.room_title}
                  className="booking-thumb"
                />
              </Link>

              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0, color: "var(--navy-950)" }}>
                    <Link href={`/homestay/${booking.room_id}`} style={{ color: "inherit", textDecoration: "none" }}>
                      {booking.room_title}{booking.unit_name ? ` · ${booking.unit_name}` : ""}
                    </Link>
                  </h3>
                  <span className={`badge ${statusMeta.className}`}>{statusMeta.label}</span>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: ".88rem", color: "var(--text-muted)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={14} /> {booking.room_location}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Calendar size={14} /> {formatDateVN(booking.check_in)} → {formatDateVN(booking.check_out)} ({nights})
                  </span>
                  <span>
                    Thanh toán: <strong style={{ color: "var(--navy-900)" }}>{formatVND(displayPrice)}</strong>
                  </span>
                </div>

                <div className="alert alert-info" style={{ padding: "8px 12px", fontSize: ".84rem" }}>
                  {booking.payment_method === "deposit_30"
                    ? `Đặt cọc demo ${formatVND(booking.deposit_amount)} · Còn lại ${formatVND(booking.total_price - booking.deposit_amount)} khi nhận phòng.`
                    : `Thanh toán ${formatVND(booking.total_price)} tại homestay khi nhận phòng.`}
                </div>

                {booking.deposit_status === "demo_refunded" && (
                  <div className="alert alert-success" style={{ padding: "8px 12px", fontSize: ".84rem" }}>
                    Đơn đã hủy; khoản cọc demo được ghi nhận là đã hoàn.
                  </div>
                )}
                {booking.no_show_at && (
                  <div className="alert alert-danger" style={{ padding: "8px 12px", fontSize: ".84rem" }}>
                    Chủ homestay đã xác nhận bạn không đến.
                    {booking.deposit_status === "forfeited" && ` Khoản cọc demo ${formatVND(booking.deposit_amount)} không được hoàn lại.`}
                  </div>
                )}
                {booking.refund_amount > 0 && (
                  <div className="alert alert-success" style={{ padding: "8px 12px", fontSize: ".84rem" }}>
                    <Coins size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Trả phòng sớm:</strong> Đã hoàn lại{" "}
                      <strong>{formatVND(booking.refund_amount)}</strong> cho các ngày chưa ở (lịch dự kiến cũ đến{" "}
                      {formatDateVN(booking.original_check_out)}). Phòng đã mở lại trạng thái trống.
                    </div>
                  </div>
                )}

                {booking.status === "confirmed" && !booking.no_show_at && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 2 }}>
                    {booking.checkin_valid_today ? (
                      <div className="alert alert-success" style={{ padding: "8px 12px", fontSize: ".86rem" }}>
                        <UserCheck size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                        <div>
                          <strong>Hôm nay bạn có thể nhận phòng.</strong> Báo với chủ nhà tên{" "}
                          <strong>{booking.guest_name}</strong>
                          {booking.guest_phone ? <> hoặc số điện thoại <strong>{booking.guest_phone}</strong></> : null}
                          {" "}và mang theo CCCD / hộ chiếu.
                        </div>
                      </div>
                    ) : !booking.checkin_date_reached ? (
                      <span className="badge badge-warn">
                        <Clock size={13} /> Chưa đến ngày nhận phòng ({formatDateVN(booking.check_in)})
                      </span>
                    ) : (
                      <span className="badge badge-danger">
                        <XCircle size={13} /> Đã quá hạn trả phòng
                      </span>
                    )}
                  </div>
                )}

                {booking.status === "checked_in" && booking.checkout_requested && (
                  <div className="alert alert-info" style={{ padding: "8px 12px", fontSize: ".86rem" }}>
                    <Clock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Đã gửi yêu cầu trả phòng sớm.</strong> Đang chờ chủ nhà xác nhận. Sau khi chủ nhà
                      xác nhận, hệ thống sẽ hoàn tiền các đêm chưa ở và bạn có thể viết đánh giá.
                    </div>
                  </div>
                )}

                {booking.has_review ? (
                  <div style={{
                    background: "var(--gold-50)",
                    border: "1px solid #fde68a",
                    borderRadius: 10,
                    padding: "8px 12px",
                    fontSize: ".86rem",
                  }}>
                    <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Star size={14} fill="#f59e0b" color="#f59e0b" /> Đánh giá của bạn ({booking.review_rating}/5):
                    </strong>{" "}
                    {booking.review_comment}
                  </div>
                ) : booking.status !== "checked_out" && booking.status !== "cancelled" && !booking.no_show_at ? (
                  <div style={{ fontSize: ".8rem", color: "var(--text-light)" }}>
                    * Sau khi bấm Trả phòng, bạn có thể viết đánh giá ngay.
                  </div>
                ) : null}
              </div>

              <div className="booking-actions">
                {booking.status === "checked_in" && !booking.checkout_requested && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={pending}
                    onClick={() => {
                      setError("");
                      setCheckoutTarget(booking);
                    }}
                  >
                    <LogOut size={15} />{" "}
                    {booking.early_checkout_preview?.is_early ? "Yêu cầu trả phòng sớm" : "Trả phòng"}
                  </button>
                )}
                {booking.can_review && (
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    disabled={pending}
                    onClick={() => {
                      setError("");
                      setRating(5);
                      setComment("");
                      setReviewBooking(booking);
                    }}
                  >
                    <MessageSquarePlus size={15} /> Viết đánh giá
                  </button>
                )}
                {booking.status === "confirmed" && !booking.no_show_at && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={pending}
                    onClick={() => cancelBooking(booking.id)}
                  >
                    Hủy đặt phòng
                  </button>
                )}
                <Link className="btn btn-outline btn-sm" href={`/homestay/${booking.room_id}`}>Xem phòng</Link>
              </div>
            </article>
          );
        })}
      </div>

      {checkoutTarget && (
        <div className="modal-backdrop" onClick={() => !pending && setCheckoutTarget(null)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {checkoutTarget.early_checkout_preview?.is_early ? "Yêu cầu trả phòng sớm" : "Xác nhận trả phòng"}
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => setCheckoutTarget(null)}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: "grid", gap: 12, marginBottom: 18 }}>
              <div style={{ fontWeight: 700, color: "var(--navy-950)", fontSize: "1.05rem" }}>{checkoutTarget.room_title}</div>
              <div style={{ fontSize: ".9rem", color: "var(--text-muted)" }}>
                Lịch đã đặt: {formatDateVN(checkoutTarget.check_in)} → {formatDateVN(checkoutTarget.check_out)} ({checkoutTarget.nights} đêm · {formatVND(checkoutTarget.total_price)})
              </div>
              {checkoutTarget.early_checkout_preview?.is_early ? (
                <div className="alert alert-success">
                  <Coins size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Bạn đang trả phòng sớm hơn dự kiến!</strong>
                    <div style={{ fontSize: ".86rem", marginTop: 4 }}>
                      • Số đêm thực tế: <strong>{checkoutTarget.early_checkout_preview.actual_nights} đêm</strong>
                      <br />• Số đêm chưa ở được hoàn lại: <strong>{checkoutTarget.early_checkout_preview.unused_nights} đêm</strong>
                      <br />• Số tiền hoàn lại: <strong>{formatVND(checkoutTarget.early_checkout_preview.refund_amount)}</strong>
                      <br />• Tiền phòng thực trả: <strong>{formatVND(checkoutTarget.early_checkout_preview.final_price)}</strong>
                      <br />• Yêu cầu sẽ được gửi tới chủ nhà. Khi chủ nhà <strong>xác nhận</strong>, tiền được hoàn và phòng mới mở lại cho khách khác.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="alert alert-info">
                  Xác nhận hoàn tất trả phòng. Sau khi trả phòng, bạn có thể gửi đánh giá cho homestay.
                </div>
              )}
              {error && <div className="alert alert-danger" role="alert">{error}</div>}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" disabled={pending} onClick={() => setCheckoutTarget(null)}>Quay lại</button>
              <button type="button" className="btn btn-success" disabled={pending} onClick={confirmCheckout}>
                <LogOut size={16} />{" "}
                {pending ? "Đang xử lý..." : checkoutTarget.early_checkout_preview?.is_early
                  ? "Gửi yêu cầu trả phòng sớm"
                  : "Xác nhận trả phòng"}
              </button>
            </div>
          </div>
        </div>
      )}

      {reviewBooking && (
        <div className="modal-backdrop" onClick={() => !pending && setReviewBooking(null)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Đánh giá trải nghiệm lưu trú</h3>
              <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => setReviewBooking(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              <div>
                <strong>{reviewBooking.room_title}</strong>
                <div style={{ fontSize: ".82rem", marginTop: 2 }}>
                  Thời gian ở: {formatDateVN(reviewBooking.check_in)} → {formatDateVN(reviewBooking.check_out)} (Đã trả phòng)
                </div>
              </div>
            </div>
            {error && <div className="alert alert-danger" style={{ marginBottom: 14 }} role="alert">{error}</div>}
            <form onSubmit={submitReview} style={{ display: "grid", gap: 16 }}>
              <div className="field-group">
                <label className="field-label">Mức độ hài lòng ({rating}/5 sao)</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`${star} sao`}
                      aria-pressed={rating === star}
                      onClick={() => setRating(star)}
                      style={{
                        background: star <= rating ? "var(--gold-50)" : "#fff",
                        border: star <= rating ? "1.5px solid var(--gold-500)" : "1px solid var(--border)",
                        borderRadius: 10,
                        padding: "8px 12px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Star size={20} fill={star <= rating ? "#f59e0b" : "none"} color={star <= rating ? "#f59e0b" : "#94a3b8"} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor={`review-${reviewBooking.id}`}>Nhận xét của bạn</label>
                <textarea
                  id={`review-${reviewBooking.id}`}
                  className="textarea"
                  rows={4}
                  required
                  minLength={5}
                  maxLength={2000}
                  placeholder="Chia sẻ cảm nhận về độ sạch sẽ, vị trí, tiện nghi và sự hỗ trợ của chủ nhà..."
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" disabled={pending} onClick={() => setReviewBooking(null)}>Đóng</button>
                <button type="submit" className="btn btn-primary" disabled={pending}>
                  {pending ? "Đang gửi..." : "Gửi đánh giá"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

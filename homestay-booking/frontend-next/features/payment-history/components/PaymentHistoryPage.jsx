import { CalendarDays, Coins, ReceiptText } from "lucide-react";
import { formatDateVN, formatVND } from "../../shared/model/format.js";
import { ListPagination, ListPageFilters } from "../../shared/components/ListPageControls.jsx";

function paymentStatus(booking) {
  if (booking.deposit_status === "forfeited") return ["Cọc demo đã giữ lại", "badge-danger"];
  if (booking.deposit_status === "demo_refunded") return ["Cọc demo đã hoàn", "badge-success"];
  if (booking.deposit_status === "demo_paid") return ["Đã ghi nhận cọc demo", "badge-success"];
  if (booking.status === "cancelled") return ["Đã hủy - không phát sinh thanh toán", "badge-danger"];
  return ["Thanh toán khi nhận phòng", "badge-info"];
}

export default function PaymentHistoryPage({ bookings, query, pagination }) {
  const path = "/lich-su-thanh-toan";
  const params = { ...query };
  return (
    <div className="container" style={{ padding: "32px 0 48px" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ReceiptText size={27} color="var(--navy-700)" /> Lịch sử chuyển khoản &amp; đặt cọc
          </h1>
          <p className="page-subtitle">Xem lại phương thức thanh toán và trạng thái cọc theo từng đơn đặt phòng.</p>
        </div>
      </div>
      <div className="alert alert-info" style={{ marginBottom: 20 }}>
        Đây là lịch sử demo. Hệ thống hiện chưa kết nối ngân hàng/cổng thanh toán và không thu tiền thật.
      </div>
      <ListPageFilters
        path={path}
        query={query}
        filterName="method"
        filterLabel="phương thức thanh toán"
        options={[
          { value: "arrival", label: "Thanh toán khi nhận phòng" },
          { value: "deposit_30", label: "Đặt cọc demo 30%" },
        ]}
      />
      {bookings.length === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}>
          <h2 style={{ marginTop: 0, color: "var(--navy-900)" }}>
            {query.method || query.date_from || query.date_to
              ? "Không có lịch sử thanh toán phù hợp"
              : "Chưa có lịch sử thanh toán"}
          </h2>
          <p style={{ color: "var(--text-muted)" }}>Thông tin sẽ xuất hiện sau khi bạn đặt phòng.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {bookings.map((booking) => {
            const [label, statusClass] = paymentStatus(booking);
            const isDeposit = booking.payment_method === "deposit_30";
            const depositAmount = Number(booking.deposit_amount || 0);
            return (
              <article className="panel" key={booking.id} style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <h2 style={{ margin: "0 0 6px", color: "var(--navy-900)", fontSize: "1.1rem" }}>{booking.room_title}</h2>
                    <div style={{ color: "var(--text-muted)", fontSize: ".9rem" }}>
                      {booking.unit_name ? `${booking.unit_name} · ` : ""}{booking.room_location}
                    </div>
                  </div>
                  <span className={`badge ${statusClass}`}>{label}</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 16, color: "var(--text-muted)", fontSize: ".9rem" }}>
                  <span><CalendarDays size={16} /> {formatDateVN(booking.check_in)} – {formatDateVN(booking.check_out)}</span>
                  <span><Coins size={16} /> {isDeposit ? `Cọc demo: ${formatVND(depositAmount)}` : `Thanh toán tại homestay: ${formatVND(booking.total_price)}`}</span>
                </div>
                <div style={{ borderTop: "1px solid var(--border)", marginTop: 14, paddingTop: 12, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span>Tổng đơn: <strong>{formatVND(booking.total_price)}</strong></span>
                  {isDeposit && booking.deposit_status !== "forfeited" && (
                    <span>Còn lại khi nhận phòng: <strong>{formatVND(Math.max(0, booking.total_price - depositAmount))}</strong></span>
                  )}
                  <span style={{ color: "var(--text-muted)", fontSize: ".84rem" }}>Mã đặt phòng #{booking.id}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <ListPagination path={path} params={params} pagination={pagination} label="lịch sử thanh toán" />
    </div>
  );
}

"use client";

export default function HomeError({ error, reset }) {
  return (
    <div className="container" style={{ padding: "48px 20px" }}>
      <div className="panel" role="alert" style={{ textAlign: "center" }}>
        <h1 className="page-title">Không tải được dữ liệu</h1>
        <p>{error.message || "Đã xảy ra lỗi khi tải trang."}</p>
        <button type="button" className="btn btn-primary" onClick={reset}>Thử lại</button>
      </div>
    </div>
  );
}

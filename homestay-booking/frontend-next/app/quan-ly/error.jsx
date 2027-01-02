"use client";

export default function HostError({ error, reset }) {
  return <div className="container" style={{ padding: "48px 0" }}><div className="alert alert-danger" role="alert">{error.message || "Không thể tải trang chủ nhà."} <button type="button" className="btn btn-outline btn-sm" onClick={reset}>Thử lại</button></div></div>;
}

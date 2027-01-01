export function formatVND(amount) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDateVN(dateStr) {
  if (!dateStr) return "";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getTodayLocal() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function calcNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const [yearIn, monthIn, dayIn] = checkIn.split("-").map(Number);
  const [yearOut, monthOut, dayOut] = checkOut.split("-").map(Number);
  const milliseconds =
    Date.UTC(yearOut, monthOut - 1, dayOut) - Date.UTC(yearIn, monthIn - 1, dayIn);
  return Math.max(0, Math.round(milliseconds / 86400000));
}

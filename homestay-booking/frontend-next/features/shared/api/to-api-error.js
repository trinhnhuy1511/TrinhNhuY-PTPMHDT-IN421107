export function toApiError(error) {
  if (error?.name === "ApiError") {
    return error;
  }

  const message =
    error?.body?.error ||
    error?.data?.error ||
    (error?.name === "ZodError" ? "Dữ liệu nhận được từ API không đúng định dạng." : error?.message) ||
    "Không thể kết nối tới API Express.";
  const apiError = new Error(message);
  apiError.name = "ApiError";
  if (Number.isInteger(error?.status)) apiError.status = error.status;
  if (error) apiError.cause = error;
  return apiError;
}

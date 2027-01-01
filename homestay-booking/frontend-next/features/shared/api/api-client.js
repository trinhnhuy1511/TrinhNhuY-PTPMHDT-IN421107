import { toApiError } from "./to-api-error.js";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/$/, "");

export async function apiRequest(path, { method = "GET", body, token } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch (error) {
    const connectionError = new Error(`Không thể kết nối API Express tại ${API_BASE_URL}.`);
    connectionError.cause = error;
    throw toApiError(connectionError);
  }

  let responseBody = {};
  const responseText = await response.text();
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText);
    } catch (error) {
      throw toApiError(new Error("API Express trả về dữ liệu không phải JSON."));
    }
  }

  if (!response.ok) {
    throw toApiError({ status: response.status, body: responseBody });
  }

  return responseBody;
}

import { cookies } from "next/headers";
import { Plus_Jakarta_Sans } from "next/font/google";
import NavbarClient from "../features/auth/components/NavbarClient.jsx";
import { getCurrentUser } from "../features/auth/api/auth.api.js";
import { AUTH_COOKIE_NAME } from "../features/auth/model/auth-session.js";
import { toApiError } from "../features/shared/api/to-api-error.js";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata = {
  title: "NavyStay — Hệ Thống Đặt Phòng Homestay",
  description:
    "NavyStay: đặt phòng homestay trực tiếp với chủ nhà, hoàn tiền minh bạch, đánh giá từ khách thực.",
  icons: {
    icon: ["/logo.svg", "/favicon-32.png", "/favicon.ico"],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport = {
  themeColor: "#0b1b3f",
};

async function loadSessionUser() {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token) return { user: null, sessionError: "" };

  try {
    return { user: await getCurrentUser(token), sessionError: "" };
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status === 401 || apiError.status === 403) {
      return { user: null, sessionError: "" };
    }
    return { user: null, sessionError: "Không thể kiểm tra phiên đăng nhập. Vui lòng thử lại." };
  }
}

export default async function RootLayout({ children }) {
  const { user, sessionError } = await loadSessionUser();

  return (
    <html lang="vi">
      <body className={plusJakartaSans.className}>
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
          <NavbarClient user={user} sessionError={sessionError} />

          <main style={{ flex: 1 }}>{children}</main>

          <footer className="footer">
            <div className="container footer-inner">
              <div>
                <strong style={{ color: "#ffffff" }}>NavyStay Homestay</strong> — Nền tảng đặt phòng homestay theo ngày minh bạch
              </div>
              <div>Đặt phòng trực tiếp · Trả phòng sớm hoàn tiền · Đánh giá xác thực</div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}

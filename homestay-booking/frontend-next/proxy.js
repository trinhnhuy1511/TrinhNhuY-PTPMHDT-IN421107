import { NextResponse } from "next/server";
import { getCurrentUser } from "./features/auth/api/auth.api.js";
import { AUTH_COOKIE_NAME } from "./features/auth/model/auth-session.js";
import { toApiError } from "./features/shared/api/to-api-error.js";

const ACCESS_RULES = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/quan-ly", roles: ["host"] },
  { prefix: "/chuyen-di", roles: ["guest"] },
  { prefix: "/yeu-thich", roles: ["guest"] },
  { prefix: "/lich-su-thanh-toan", roles: ["guest"] },
];

function getAccessRule(pathname) {
  return ACCESS_RULES.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function redirectToHome(request, searchParams) {
  const url = new URL("/", request.url);
  for (const [key, value] of Object.entries(searchParams)) {
    if (value) url.searchParams.set(key, value);
  }
  return NextResponse.redirect(url);
}

export async function proxy(request) {
  const rule = getAccessRule(request.nextUrl.pathname);
  if (!rule) return NextResponse.next();

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return redirectToHome(request, {
      auth: "required",
      next: `${request.nextUrl.pathname}${request.nextUrl.search}`,
    });
  }

  let user;
  try {
    user = await getCurrentUser(token);
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status === 401 || apiError.status === 403) {
      const response = redirectToHome(request, {
        auth: "required",
        next: `${request.nextUrl.pathname}${request.nextUrl.search}`,
      });
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }
    return new Response("Không thể xác minh phiên đăng nhập với API Express.", { status: 503 });
  }

  if (!rule.roles.includes(user.role)) {
    return redirectToHome(request, { access: "denied" });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/quan-ly/:path*",
    "/chuyen-di/:path*",
    "/yeu-thich/:path*",
    "/lich-su-thanh-toan/:path*",
  ],
};

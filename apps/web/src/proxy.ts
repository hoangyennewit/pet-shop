import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED = ["/account", "/checkout", "/admin", "/staff"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has("has_session");

  const needsLogin = PROTECTED.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
  if (needsLogin && !hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("redirect", pathname + search); // đăng nhập xong quay lại đúng trang
    return NextResponse.redirect(url);
  }

  // Đã đăng nhập thì không cần vào trang đăng nhập, đăng ký nữa
  if ((pathname === "/login" || pathname === "/register") && hasSession) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

// Chỉ chạy cho các đường dẫn này, không chạy cho ảnh, CSS, trang chủ...
export const config = {
  matcher: ["/account/:path*", "/checkout/:path*", "/admin/:path*", "/staff/:path*", "/login", "/register"],
};
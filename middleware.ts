import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";

// Default-deny no grupo (admin): sem cookie de sessão → /login (SEC-SBD-07).
// A verificação autoritativa (seal da sessão) acontece em app/(admin)/layout.tsx.
export function middleware(req: NextRequest) {
  if (!req.cookies.has(SESSION_COOKIE)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("from", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/products/:path*",
    "/sync/:path*",
    "/customers/:path*",
    "/subscriptions/:path*",
    "/licenses/:path*",
    "/commissions/:path*",
    "/events/:path*",
    "/settings/:path*",
  ],
};

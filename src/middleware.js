import { NextResponse } from "next/server";

export function middleware(req) {
  if (req.nextUrl.pathname === "/login") return NextResponse.next();

  if (!req.cookies.get("session")) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next|favicon.ico|api/login).*)"] };

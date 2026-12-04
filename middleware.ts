import { auth } from "./auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  const isAdminRoute = req.nextUrl.pathname.startsWith("/admin")
  const userRole = req.auth?.user?.role

  // اگر مسیر ادمین بود و کاربر نقش ادمین نداشت
  if (isAdminRoute && userRole !== "ADMIN") {
    // هدایت به صفحه اصلی
    return NextResponse.redirect(new URL("/", req.nextUrl))
  }
})

export const config = {
  matcher: ["/admin/:path*", "/admin"],
}

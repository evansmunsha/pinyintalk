import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Clears a sign in cookie that no longer works (deleted or suspended account, or a changed password).
// Without this, the person would be sent back and forth between the sign in page and the home page.
export async function GET(request: NextRequest) {
  // A good sign in is left alone, so a link from another site cannot sign people out.
  if (await auth()) return NextResponse.redirect(new URL("/dashboard", request.url));
  const response = NextResponse.redirect(new URL("/signin", request.url));
  for (const { name } of request.cookies.getAll()) {
    if (name.includes("authjs.session-token")) {
      response.cookies.set(name, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax", secure: name.startsWith("__Secure-") });
    }
  }
  return response;
}

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { returnPath } from "@/lib/return-path";
import { applySecurityHeaders } from "@/lib/security-headers";

// Pages anyone may open without signing in. People must be able to read the rules before they join,
// and other sites must be able to fetch the share image. The two .html files are the page for times without internet and the word game:
// the service worker (public/sw.js) must be able to save them before anybody signs in. They hold nothing private.
const PUBLIC_PAGES = new Set(["/", "/about", "/tone-guide", "/opengraph-image", "/verify-email", "/email-off", "/offline.html", "/word-game.html"]);

// Runs before every page: sends visitors to sign in when needed and adds security headers.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const publicProfileMatch = /^\/people\/([^/]+)$/.exec(pathname);

  // Get the session token from cookies
  const sessionToken = request.cookies.get("authjs.session-token")?.value ||
                      request.cookies.get("__Secure-authjs.session-token")?.value;

  const isLoggedIn = !!sessionToken;
  // Someone already signed in may still open a password link from their email.
  const isPasswordPage = pathname.startsWith("/forgot-password") || pathname.startsWith("/reset-password");
  const isAuthPage =
    pathname.startsWith("/signin") ||
    pathname.startsWith("/signup");
  const isPublicPage = PUBLIC_PAGES.has(pathname) || pathname.startsWith("/legal/");

  let response: NextResponse;

  if (isAuthPage && isLoggedIn) {
    response = NextResponse.redirect(new URL(returnPath(request.nextUrl.searchParams.get("next")) ?? "/dashboard", request.url));
  } else if (!pathname.startsWith("/api/") && !isLoggedIn && !isPublicPage && !isAuthPage && !isPasswordPage) {
    // A shared group, post or profile opens right after the sign in.
    const signIn = new URL("/signin", request.url);
    const wanted = returnPath(pathname);
    if (wanted) signIn.searchParams.set("next", wanted);
    response = NextResponse.redirect(signIn);
  } else if (publicProfileMatch) {
    const destination = request.nextUrl.clone();
    destination.pathname = `/people-rebuilt/${publicProfileMatch[1]}`;
    response = NextResponse.rewrite(destination);
  } else {
    response = NextResponse.next();
  }

  return applySecurityHeaders(request, response);
}

export const config = {
  // "_vercel/" is the visit counter. It must also work for visitors who are not signed in.
  matcher: [
    "/((?!_vercel/|_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|pdf|txt|xml|json|css|js|map)$).*)",
  ],
};

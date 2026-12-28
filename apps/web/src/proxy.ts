import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/** Nur ein schneller Blick auf das Cookie. Ob die Sitzung gilt, prüft die Schnittstelle (401 führt zur Anmeldung). */
export function proxy(anfrage: NextRequest) {
  if (getSessionCookie(anfrage)) return NextResponse.next();
  const ziel = new URL("/anmelden", anfrage.url);
  ziel.searchParams.set("weiter", anfrage.nextUrl.pathname + anfrage.nextUrl.search);
  return NextResponse.redirect(ziel);
}

export const config = {
  matcher: ["/start/:path*", "/garage/:path*", "/termine/:path*", "/kosten/:path*", "/konto/:path*"],
};

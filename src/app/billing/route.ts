// Old subscription-management URL. Send people to the contact page.
// Temporary redirect: do not cache a permanent hop the way /pro was cached.

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return NextResponse.redirect(new URL("/contact", req.url), 307);
}

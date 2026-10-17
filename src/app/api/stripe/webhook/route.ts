// Subscriptions are no longer issued. This route stays so a Stripe endpoint
// that is still registered gets a 200 and stops retrying. It does not read
// the body, verify a signature, or mint a key. Disable the endpoint in the
// Stripe dashboard, then this file can go.

import { NextResponse } from "next/server";

export const runtime = "nodejs";

export function POST() {
  return NextResponse.json({ received: true, issued: false });
}

// Copyright (c) 2026 Cerid AI. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

// Stripe webhook receiver. Verifies the signature, then records subscription
// lifecycle events for the operator log.
//
// What this handler does NOT do, and why: license keys are offline, signed
// artifacts. There is no revocation list, no customer database and no email
// sender here, so a webhook cannot take a key back or deliver a new one. The
// lifecycle is enforced elsewhere — every key is minted against the LIVE
// subscription and expires at the end of the paid period plus a short grace
// (src/lib/entitlement.ts), and the /success page re-mints on each visit. These
// handlers make the lifecycle visible: an operator reading the log sees the
// cancellation, the failed renewal, the plan change. Idempotent by
// construction (nothing is written), so Stripe's at-least-once retries are safe.
//
// The endpoint must be subscribed to these events in the Stripe Dashboard
// (Developers → Webhooks → Events to send) or they never arrive.

import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { generateLicenseKeyExpiringOnDay } from "@/lib/license";
import { entitlementForSession, getStripe, WEBHOOK_EVENTS } from "@/lib/stripe";

export const runtime = "nodejs";

function subscriptionIdOf(invoice: Stripe.Invoice): string | null {
  const s = invoice.parent?.subscription_details?.subscription;
  return typeof s === "string" ? s : (s?.id ?? null);
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret not configured." }, { status: 503 });
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(raw, signature, secret);
  } catch (e) {
    // Bad signature or malformed payload — 400 so Stripe stops retrying.
    console.warn("Stripe webhook verification failed:", e);
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  if (!(WEBHOOK_EVENTS as readonly string[]).includes(event.type)) {
    // Subscribed in the dashboard but not something this site acts on.
    return NextResponse.json({ received: true });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      // Re-verify against the live subscription before minting — never from
      // the event payload's shape alone.
      const ent = await entitlementForSession(session.id);
      if (ent?.decision.ok) {
        const key = generateLicenseKeyExpiringOnDay(ent.email, ent.decision.tier, ent.decision.expiryDay);
        console.info(
          "Issued %s license key for %s (%s…), valid until %s, subscription %s",
          ent.decision.tier,
          ent.email,
          key.slice(0, 14),
          new Date(ent.decision.expiresAt * 1000).toISOString().slice(0, 10),
          ent.subscriptionId,
        );
      } else {
        console.warn(
          "checkout.session.completed %s is not an entitled subscription checkout (%s); no key issued",
          session.id,
          ent ? ent.decision.ok || ent.decision.reason : "unverified",
        );
      }
      break;
    }
    case "customer.subscription.updated": {
      const sub = event.data.object;
      const prev = event.data.previous_attributes as Partial<Stripe.Subscription> | undefined;
      if (prev && "cancel_at_period_end" in prev) {
        console.info(
          "Subscription %s %s at period end (status %s)",
          sub.id,
          sub.cancel_at_period_end ? "will cancel" : "no longer cancels",
          sub.status,
        );
      }
      if (prev && "items" in prev) {
        console.info("Subscription %s changed plan to %s", sub.id, sub.items.data[0]?.price.id);
      }
      if (prev && "status" in prev) {
        console.info("Subscription %s status %s -> %s", sub.id, prev.status, sub.status);
      }
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      console.info(
        "Subscription %s cancelled; its last key expires within %d days of %s",
        sub.id,
        7,
        new Date((sub.items.data[0]?.current_period_end ?? sub.canceled_at ?? 0) * 1000)
          .toISOString()
          .slice(0, 10),
      );
      break;
    }
    case "invoice.payment_succeeded": {
      const inv = event.data.object;
      if (inv.billing_reason === "subscription_cycle") {
        console.info(
          "Subscription %s renewed; a key for the new period is available on the customer's success page",
          subscriptionIdOf(inv),
        );
      }
      break;
    }
    case "invoice.payment_failed": {
      const inv = event.data.object;
      console.warn(
        "Renewal payment failed for subscription %s (attempt %d); no key will mint until it clears",
        subscriptionIdOf(inv),
        inv.attempt_count,
      );
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}

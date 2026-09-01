// Copyright (c) 2026 Cerid AI. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

// Server-only Stripe client singleton. STRIPE_SECRET_KEY (sk_live_… in prod) is
// read from the environment and never exposed to the browser.

import Stripe from "stripe";

import { decideEntitlement, type Decision, type SubscriptionFacts } from "./entitlement";
import type { Tier } from "./license";

/** The webhook events /api/stripe/webhook acts on — the list the Stripe
 *  Dashboard endpoint must be subscribed to. One source for code and README. */
export const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.payment_succeeded",
  "invoice.payment_failed",
] as const;

let client: Stripe | null = null;

export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    client = new Stripe(key);
  }
  return client;
}

/** Server-configured canonical site URL — never derived from a request header
 *  (an attacker-controlled Origin must not steer Stripe redirect targets). */
export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "https://cerid.ai";
}

/**
 * Every price this site sells, mapped to the tier it entitles. Pro is the
 * purchasable plan; the Enterprise ids are optional and only exist so a plan
 * change to one is minted correctly the day it is offered (today Enterprise is
 * "Contact Sales"). Empty until configured.
 */
export function priceTiers(): Record<string, Tier> {
  const out: Record<string, Tier> = {};
  const add = (id: string | undefined, tier: Tier) => {
    if (id) out[id] = tier;
  };
  add(process.env.STRIPE_PRICE_ID_PRO_MONTHLY, "pro");
  add(process.env.STRIPE_PRICE_ID_PRO_ANNUAL, "pro");
  add(process.env.STRIPE_PRICE_ID_ENTERPRISE_MONTHLY, "enterprise");
  add(process.env.STRIPE_PRICE_ID_ENTERPRISE_ANNUAL, "enterprise");
  return out;
}

export interface SessionEntitlement {
  email: string;
  subscriptionId: string;
  decision: Decision;
}

/**
 * What a checkout session entitles its buyer to RIGHT NOW.
 *
 * The session id is the customer's durable retrieval credential (it is in
 * their success URL). Rather than trusting the checkout that happened once,
 * this reads the subscription the checkout created and decides from its live
 * status, current price and current period — so a cancelled subscription
 * stops minting, a renewed one mints to the new period end, and a plan change
 * mints the new tier. Returns null when the session is not a completed
 * subscription checkout at all.
 */
export async function entitlementForSession(sessionId: string): Promise<SessionEntitlement | null> {
  const tiers = priceTiers();
  if (Object.keys(tiers).length === 0) return null;

  const session = await getStripe().checkout.sessions.retrieve(sessionId, {
    expand: ["subscription"],
  });
  if (session.status !== "complete" || session.mode !== "subscription") return null;
  const sub = session.subscription;
  if (!sub || typeof sub === "string") return null;
  const email = session.customer_details?.email;
  if (!email) return null;

  const item = sub.items.data[0];
  if (!item) return null;
  const facts: SubscriptionFacts = {
    status: sub.status,
    currentPeriodEnd: item.current_period_end,
    priceId: item.price.id,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
  };
  return { email, subscriptionId: sub.id, decision: decideEntitlement(facts, tiers) };
}

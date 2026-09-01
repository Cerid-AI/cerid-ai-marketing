// Copyright (c) 2026 Cerid AI. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

// Pure entitlement decision: given what Stripe says about a subscription right
// now, should a license key be minted, for which tier, and until when.
//
// Why validity is bound to the billing period. A license key is an offline,
// signed artifact — once issued it cannot be recalled, and this site keeps no
// state and sends no email. So the ONLY lever that makes cancellation mean
// anything is how far into the future a key is valid. A key that outlives the
// paid period by a short grace, re-minted from the live subscription on every
// visit to the success page, gives:
//   - cancellation ends access at period end + grace, not eleven months later;
//   - a missed or unsubscribed webhook costs at most one period;
//   - renewal re-issues by construction — the same page mints to the new
//     period end.
// No Stripe client here so the logic is unit-testable without a network.

import type { Tier } from "./license";

/** Days past `current_period_end` a key stays valid — covers Stripe's own
 *  retry window on a renewal and a customer who re-opens the page late. */
export const GRACE_DAYS = 7;

const SECONDS_PER_DAY = 86400;

export type SubscriptionStatus =
  | "active"
  | "canceled"
  | "incomplete"
  | "incomplete_expired"
  | "past_due"
  | "paused"
  | "trialing"
  | "unpaid";

export interface SubscriptionFacts {
  status: SubscriptionStatus;
  /** Unix seconds; end of the period the customer has paid (or is trialing) for. */
  currentPeriodEnd: number;
  priceId: string;
  cancelAtPeriodEnd: boolean;
}

export type Decision =
  | {
      ok: true;
      tier: Tier;
      /** Day number (unix seconds / 86400) the minted key expires on. */
      expiryDay: number;
      /** Unix seconds the key expires — `expiryDay * 86400`, for display. */
      expiresAt: number;
      /** True when the customer has already cancelled and this is the last period. */
      endsAfterPeriod: boolean;
    }
  | { ok: false; reason: "ended" | "unpaid" | "incomplete" | "not_a_known_price" };

/** Map a Stripe price id to the tier it sells. Unknown prices never mint. */
export function tierForPrice(priceId: string, priceTiers: Record<string, Tier>): Tier | null {
  return priceTiers[priceId] ?? null;
}

export function decideEntitlement(
  facts: SubscriptionFacts,
  priceTiers: Record<string, Tier>,
): Decision {
  const tier = tierForPrice(facts.priceId, priceTiers);
  if (!tier) return { ok: false, reason: "not_a_known_price" };

  switch (facts.status) {
    case "active":
    case "trialing": {
      // Round the period end UP to a whole day so the key never expires
      // before the period does, then add the grace.
      const expiryDay = Math.ceil(facts.currentPeriodEnd / SECONDS_PER_DAY) + GRACE_DAYS;
      return {
        ok: true,
        tier,
        expiryDay,
        expiresAt: expiryDay * SECONDS_PER_DAY,
        endsAfterPeriod: facts.cancelAtPeriodEnd,
      };
    }
    // A renewal was attempted and failed. Stripe has already advanced the
    // period, so minting here would grant an unpaid period; the previous
    // key's grace covers the retry window instead.
    case "past_due":
    case "unpaid":
      return { ok: false, reason: "unpaid" };
    case "incomplete":
      return { ok: false, reason: "incomplete" };
    case "canceled":
    case "incomplete_expired":
    case "paused":
      return { ok: false, reason: "ended" };
  }
}

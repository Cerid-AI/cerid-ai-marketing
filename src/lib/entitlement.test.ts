// Copyright (c) 2026 Cerid AI. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { decideEntitlement, GRACE_DAYS, type SubscriptionFacts } from "./entitlement.ts";

const TIERS = { price_pro_m: "pro", price_pro_y: "pro", price_ent_y: "enterprise" } as const;
const DAY = 86400;
// 2026-09-01T12:00:00Z — deliberately not on a day boundary.
const PERIOD_END = 1788264000;

function facts(over: Partial<SubscriptionFacts> = {}): SubscriptionFacts {
  return {
    status: "active",
    currentPeriodEnd: PERIOD_END,
    priceId: "price_pro_m",
    cancelAtPeriodEnd: false,
    ...over,
  };
}

describe("decideEntitlement", () => {
  it("mints to the end of the paid period plus grace, rounded up to a whole day", () => {
    const d = decideEntitlement(facts(), TIERS);
    assert.equal(d.ok, true);
    if (!d.ok) return;
    assert.equal(d.tier, "pro");
    assert.equal(d.expiryDay, Math.ceil(PERIOD_END / DAY) + GRACE_DAYS);
    assert.ok(d.expiresAt > PERIOD_END, "key must outlive the period");
    assert.ok(d.expiresAt - PERIOD_END <= (GRACE_DAYS + 1) * DAY, "but not by more than grace + rounding");
    assert.equal(d.endsAfterPeriod, false);
  });

  it("treats a trial like an active period", () => {
    const d = decideEntitlement(facts({ status: "trialing" }), TIERS);
    assert.equal(d.ok, true);
  });

  it("reports a pending cancellation without refusing the final period", () => {
    const d = decideEntitlement(facts({ cancelAtPeriodEnd: true }), TIERS);
    assert.equal(d.ok, true);
    if (d.ok) assert.equal(d.endsAfterPeriod, true);
  });

  it("takes the tier from the price the subscription is on now, not the checkout", () => {
    const d = decideEntitlement(facts({ priceId: "price_ent_y" }), TIERS);
    assert.equal(d.ok, true);
    if (d.ok) assert.equal(d.tier, "enterprise");
  });

  it("refuses a price it does not sell", () => {
    assert.deepEqual(decideEntitlement(facts({ priceId: "price_other" }), TIERS), {
      ok: false,
      reason: "not_a_known_price",
    });
  });

  it("refuses a failed renewal instead of minting the unpaid period", () => {
    for (const status of ["past_due", "unpaid"] as const) {
      assert.deepEqual(decideEntitlement(facts({ status }), TIERS), { ok: false, reason: "unpaid" });
    }
  });

  it("refuses an ended subscription", () => {
    for (const status of ["canceled", "incomplete_expired", "paused"] as const) {
      assert.deepEqual(decideEntitlement(facts({ status }), TIERS), { ok: false, reason: "ended" });
    }
  });

  it("refuses a checkout that never completed payment", () => {
    assert.deepEqual(decideEntitlement(facts({ status: "incomplete" }), TIERS), {
      ok: false,
      reason: "incomplete",
    });
  });
});

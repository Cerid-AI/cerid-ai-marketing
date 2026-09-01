// Copyright (c) 2026 Cerid AI. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

// Post-checkout page — and the page the customer comes back to. It reads the
// LIVE subscription behind the checkout session and mints a key valid to the
// end of the paid period plus a short grace. Re-opening it after a renewal
// yields a fresh key; after a cancellation it stops minting. The session id in
// the URL is the customer's retrieval credential, so the page tells them to
// keep it.

import Link from "next/link";

import { GRACE_DAYS } from "@/lib/entitlement";
import { generateLicenseKeyExpiringOnDay } from "@/lib/license";
import { entitlementForSession, siteUrl } from "@/lib/stripe";

import { LicenseKeyDisplay } from "./license-key-display";

export const dynamic = "force-dynamic";

const TIER_NAME = { pro: "Cerid Pro", enterprise: "Cerid Vault" } as const;

function fmtDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

const REFUSALS: Record<string, string> = {
  ended:
    "This subscription has ended, so no new key can be issued for it. " +
    "Your last key remains valid until its expiry date. To come back, start a new plan from the pricing page.",
  unpaid:
    "The latest renewal payment did not go through, so a key for the new period can't be issued yet. " +
    "Update your payment method at cerid.ai/billing, then re-open this page.",
  incomplete:
    "This checkout hasn't completed payment yet. If you just paid, refresh in a moment.",
  not_a_known_price:
    "This subscription isn't on a plan that issues a license key. Contact support@cerid.ai.",
};

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;

  let licenseKey = "";
  let email = "";
  let tierName = "";
  let expiresOn = "";
  let endsAfterPeriod = false;
  let error = "";

  if (!sessionId) {
    error = "Missing checkout session.";
  } else {
    try {
      const ent = await entitlementForSession(sessionId);
      if (!ent) {
        error =
          "We couldn't verify a completed checkout for this session. " +
          "If you just paid, refresh in a moment, or contact support@cerid.ai.";
      } else if (!ent.decision.ok) {
        error = REFUSALS[ent.decision.reason];
      } else {
        email = ent.email;
        tierName = TIER_NAME[ent.decision.tier];
        licenseKey = generateLicenseKeyExpiringOnDay(ent.email, ent.decision.tier, ent.decision.expiryDay);
        expiresOn = fmtDate(ent.decision.expiresAt);
        endsAfterPeriod = ent.decision.endsAfterPeriod;
      }
    } catch (e) {
      console.error("Success page verification failed:", e);
      error = "We couldn't verify your checkout. Contact support@cerid.ai.";
    }
  }

  const thisPage = sessionId ? `${siteUrl()}/success?session_id=${sessionId}` : "";

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-20">
      {licenseKey ? (
        <>
          <h1 className="text-3xl font-semibold">You&apos;re on {tierName} 🎉</h1>
          <p className="text-muted-foreground">
            Here&apos;s your license key{email ? ` for ${email}` : ""}. In your Cerid app, open{" "}
            <span className="font-medium">Settings → Plan &amp; Billing</span>, paste it into the
            license field, and choose Activate.
          </p>
          <LicenseKeyDisplay licenseKey={licenseKey} />
          <p className="text-sm text-muted-foreground">
            This key is valid through <span className="font-medium">{expiresOn}</span> — the end of
            your current billing period plus {GRACE_DAYS} days.{" "}
            {endsAfterPeriod
              ? "Your subscription is set to cancel at the end of this period, so this is your last key."
              : "Each time your subscription renews, re-open this page for a fresh key."}
          </p>
          <p className="text-sm text-muted-foreground">
            Keep this link — it is how you fetch renewed keys:{" "}
            <code className="break-all rounded bg-muted px-1 py-0.5 text-xs">{thisPage}</code>
          </p>
          <p className="text-sm text-muted-foreground">
            Manage or cancel your subscription anytime at{" "}
            <Link href="/billing" className="font-medium underline">
              cerid.ai/billing
            </Link>
            .
          </p>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-semibold">Almost there</h1>
          <p className="text-muted-foreground">{error}</p>
          <div className="flex gap-4 text-sm">
            <Link href="/pricing" className="underline">
              Pricing
            </Link>
            <Link href="/billing" className="underline">
              Manage subscription
            </Link>
          </div>
        </>
      )}
    </main>
  );
}

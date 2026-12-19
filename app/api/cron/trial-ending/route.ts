// app/api/cron/trial-ending/route.ts
//
// Daily job: finds trialing customers whose trial ends within the next 2
// days and haven't been emailed yet, generates a one-click Stripe billing
// portal link for each (no login required), and sends the trial-ending
// email. The trial_ending_email_sent flag keeps this idempotent even
// though the window re-checks every customer each run.

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { stripe } from "@/lib/stripe";
import { sendTrialEndingEmail } from "@/lib/emails";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const windowEnd = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

  const { data: customers, error } = await supabaseAdmin
    .from("customers")
    .select("email, stripe_customer_id, trial_ends_at")
    .eq("subscription_status", "trialing")
    .eq("trial_ending_email_sent", false)
    .lte("trial_ends_at", windowEnd);

  if (error) {
    console.error("Trial-ending query failed:", error);
    return NextResponse.json({ error: "Query failed." }, { status: 500 });
  }

  let sent = 0;
  let failed = 0;

  for (const customer of customers ?? []) {
    try {
      let addCardUrl: string | null = null;
      if (customer.stripe_customer_id) {
        const portalSession = await stripe.billingPortal.sessions.create({
          customer: customer.stripe_customer_id,
          return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
        });
        addCardUrl = portalSession.url;
      }

      await sendTrialEndingEmail(customer.email, addCardUrl);

      const { error: updateError } = await supabaseAdmin
        .from("customers")
        .update({ trial_ending_email_sent: true })
        .eq("email", customer.email);
      if (updateError) throw updateError;

      sent++;
    } catch (err) {
      console.error(`Trial-ending email failed for ${customer.email}:`, err);
      failed++;
    }
  }

  return NextResponse.json({ ok: true, sent, failed });
}

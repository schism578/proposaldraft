// app/api/billing-portal/route.ts
//
// Lets a logged-in customer open Stripe's hosted billing portal to add or
// update a payment method, since cardless trials otherwise have no
// self-service way to do that before the trial ends.

import { NextResponse } from "next/server";
import { verifySession } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { stripe } from "@/lib/stripe";

export async function POST() {
  const session = await verifySession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data: customer, error } = await supabaseAdmin
    .from("customers")
    .select("stripe_customer_id")
    .eq("email", session.email)
    .single();

  if (error || !customer?.stripe_customer_id) {
    console.error("Billing portal lookup failed:", error);
    return NextResponse.json({ error: "No billing account found." }, { status: 404 });
  }

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customer.stripe_customer_id,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
    });
    return NextResponse.json({ url: portalSession.url });
  } catch (err) {
    console.error("Billing portal session creation failed:", err);
    return NextResponse.json({ error: "Failed to open billing portal." }, { status: 500 });
  }
}

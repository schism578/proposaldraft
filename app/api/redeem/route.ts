// app/api/redeem/route.ts

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  try {
    const { email, code } = await req.json();

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email and code are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const normalizedCode = String(code).trim().toUpperCase();

    // Atomic claim: only succeeds if the code exists and hasn't been redeemed yet.
    // The .eq("redeemed", false) makes this safe against two simultaneous
    // requests racing to redeem the same code.
    const { data: claimed, error: claimError } = await supabaseAdmin
      .from("appsumo_codes")
      .update({
        redeemed: true,
        redeemed_by_email: normalizedEmail,
        redeemed_at: new Date().toISOString(),
      })
      .eq("code", normalizedCode)
      .eq("redeemed", false)
      .select()
      .maybeSingle();

    if (claimError) throw claimError;
    if (!claimed) {
      return NextResponse.json(
        { error: "That code is invalid or has already been used." },
        { status: 400 }
      );
    }

    // Don't blindly upsert over an existing row — that would overwrite a real
    // Stripe customer's billing fields. Update status if the row exists,
    // otherwise create a fresh AppSumo-sourced row.
    const { data: existing, error: lookupError } = await supabaseAdmin
      .from("customers")
      .select("email")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (existing) {
      const { error } = await supabaseAdmin
        .from("customers")
        .update({ subscription_status: "lifetime", trial_ends_at: null })
        .eq("email", normalizedEmail);
      if (error) throw error;
    } else {
      const { error } = await supabaseAdmin.from("customers").insert({
        email: normalizedEmail,
        subscription_status: "lifetime",
        stripe_customer_id: `appsumo_${normalizedCode}`,
        stripe_subscription_id: "appsumo_lifetime",
        trial_ends_at: null,
      });
      if (error) throw error;
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Redeem error:", error);
    return NextResponse.json(
      { error: "Failed to redeem code." },
      { status: 500 }
    );
  }
}

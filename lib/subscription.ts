// lib/subscription.ts
//
// Shared subscription-status helpers so "what counts as active" is defined
// in exactly one place across the login route, the dashboard gate, and the
// proposal-generating API routes.

import "server-only";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const ACTIVE_STATUSES = ["active", "trialing", "lifetime"];
export const LAPSED_STATUSES = ["past_due", "unpaid", "canceled"];

export async function getCustomer(email: string) {
  const { data } = await supabaseAdmin
    .from("customers")
    .select("subscription_status, stripe_customer_id")
    .eq("email", email)
    .single();
  return data;
}

export function isActiveStatus(status: string | null | undefined): boolean {
  return !!status && ACTIVE_STATUSES.includes(status);
}

export function isLapsedStatus(status: string | null | undefined): boolean {
  return !!status && LAPSED_STATUSES.includes(status);
}

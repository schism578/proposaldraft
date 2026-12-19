// app/dashboard/page.tsx
//
// Server component gate: proxy.ts only checks that the session cookie is
// valid, not whether the subscription behind it is still active. A customer
// whose card fails keeps a valid 7-day session, so this check closes that
// gap by redirecting lapsed accounts to /billing-required instead of
// rendering the dashboard.

import { redirect } from "next/navigation";
import { verifySession } from "@/lib/session";
import { getCustomer, isActiveStatus } from "@/lib/subscription";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const session = await verifySession();
  if (!session) {
    redirect("/login");
  }

  const customer = await getCustomer(session.email);
  if (!isActiveStatus(customer?.subscription_status)) {
    redirect("/billing-required");
  }

  return <DashboardClient />;
}

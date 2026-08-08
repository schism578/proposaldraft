// scripts/verify-rls.mjs
//
// Confirms the anon key cannot read/write/delete rows in `proposals` or
// `customers` once RLS is locked down. Uses the service-role key only to
// create/clean up disposable test rows — it never touches real data.
//
// Run with: node scripts/verify-rls.mjs

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const MARKER = "__RLS_VERIFY_TEST__";
let pass = true;

function report(label, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? " — " + detail : ""}`);
  if (!ok) pass = false;
}

async function testProposals() {
  const { data: created, error: createErr } = await admin
    .from("proposals")
    .insert({
      business_name: MARKER,
      contractor_name: MARKER,
      contractor_email: "rls-test@example.invalid",
      client_name: MARKER,
      client_address: MARKER,
      proposal_data: { note: MARKER },
      status: "pending",
    })
    .select("id")
    .single();

  if (createErr) {
    console.error("Could not create test row via admin client:", createErr.message);
    pass = false;
    return;
  }
  const id = created.id;

  try {
    // Anon SELECT should not see it
    const { data: selectData } = await anon
      .from("proposals")
      .select("id")
      .eq("id", id);
    report("proposals: anon SELECT blocked", !selectData || selectData.length === 0);

    // Anon UPDATE should not be able to change it
    await anon.from("proposals").update({ status: "accepted" }).eq("id", id);
    const { data: afterUpdate } = await admin
      .from("proposals")
      .select("status")
      .eq("id", id)
      .single();
    report("proposals: anon UPDATE blocked", afterUpdate?.status === "pending");

    // Anon DELETE should not be able to remove it
    await anon.from("proposals").delete().eq("id", id);
    const { data: afterDelete } = await admin
      .from("proposals")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    report("proposals: anon DELETE blocked", !!afterDelete);

    // Anon INSERT should be rejected
    const { data: anonInsert, error: anonInsertErr } = await anon
      .from("proposals")
      .insert({
        business_name: MARKER,
        contractor_name: MARKER,
        contractor_email: "rls-test@example.invalid",
        client_name: MARKER,
        client_address: MARKER,
        proposal_data: { note: MARKER },
        status: "pending",
      })
      .select("id")
      .single();
    report("proposals: anon INSERT blocked", !!anonInsertErr && !anonInsert);
    if (anonInsert?.id) {
      await admin.from("proposals").delete().eq("id", anonInsert.id);
    }
  } finally {
    await admin.from("proposals").delete().eq("id", id);
  }
}

async function testCustomers() {
  const testEmail = "rls-verify-test@example.invalid";
  const { data: created, error: createErr } = await admin
    .from("customers")
    .upsert(
      {
        email: testEmail,
        stripe_customer_id: MARKER,
        stripe_subscription_id: MARKER,
        subscription_status: "trialing",
      },
      { onConflict: "email" }
    )
    .select("email")
    .single();

  if (createErr) {
    console.error("Could not create test row via admin client:", createErr.message);
    pass = false;
    return;
  }

  try {
    const { data: selectData } = await anon
      .from("customers")
      .select("email")
      .eq("email", testEmail);
    report("customers: anon SELECT blocked", !selectData || selectData.length === 0);

    await anon
      .from("customers")
      .update({ subscription_status: "active" })
      .eq("email", testEmail);
    const { data: afterUpdate } = await admin
      .from("customers")
      .select("subscription_status")
      .eq("email", testEmail)
      .single();
    report("customers: anon UPDATE blocked", afterUpdate?.subscription_status === "trialing");

    await anon.from("customers").delete().eq("email", testEmail);
    const { data: afterDelete } = await admin
      .from("customers")
      .select("email")
      .eq("email", testEmail)
      .maybeSingle();
    report("customers: anon DELETE blocked", !!afterDelete);
  } finally {
    await admin.from("customers").delete().eq("email", testEmail);
  }
}

await testProposals();
await testCustomers();

console.log("\n" + (pass ? "All checks passed — anon key has no access." : "Some checks FAILED — anon key still has access. Review your RLS policies."));
process.exit(pass ? 0 : 1);

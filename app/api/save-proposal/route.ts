// app/api/save-proposal/route.ts

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { verifySession } from "@/lib/session";
import { getCustomer, isActiveStatus } from "@/lib/subscription";

export async function POST(req: NextRequest) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const customer = await getCustomer(session.email);
    if (!isActiveStatus(customer?.subscription_status)) {
      return NextResponse.json(
        { error: "Your subscription needs attention. Please add a payment method to continue." },
        { status: 402 }
      );
    }

    const body = await req.json();

    const {
      businessName,
      contractorName,
      contractorEmail,
      clientName,
      clientAddress,
      proposalData,
    } = body;

    const { data, error } = await supabaseAdmin
      .from("proposals")
      .insert({
        business_name: businessName,
        contractor_name: contractorName,
        contractor_email: contractorEmail,
        client_name: clientName,
        client_address: clientAddress,
        proposal_data: proposalData,
        status: "pending",
      })
      .select("id")
      .single();

    if (error) throw error;

    return NextResponse.json({ id: data.id }, { status: 200 });
  } catch (error) {
    console.error("Save proposal error:", error);
    return NextResponse.json(
      { error: "Failed to save proposal." },
      { status: 500 }
    );
  }
}
// app/api/generate-proposal/route.ts

import { NextRequest, NextResponse } from "next/server";
import { generateProposal } from "@/lib/generateProposal";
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
      clientName,
      clientAddress,
      jobDescription,
      lineItems,
      paymentTerms,
      validDays,
    } = body;

    // Basic validation
    if (!businessName || !clientName || !jobDescription || !lineItems?.length) {
      return NextResponse.json(
        { error: "Missing required fields: businessName, clientName, jobDescription, lineItems" },
        { status: 400 }
      );
    }

    const proposal = await generateProposal({
      businessName,
      contractorName,
      clientName,
      clientAddress,
      jobDescription,
      lineItems,
      paymentTerms,
      validDays,
    });

    return NextResponse.json({ proposal }, { status: 200 });

  } catch (error) {
    console.error("Proposal generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate proposal. Please try again." },
      { status: 500 }
    );
  }
}
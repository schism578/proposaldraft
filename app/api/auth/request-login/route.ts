// app/api/auth/request-login/route.ts

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { signToken } from "@/lib/session";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const ACTIVE_STATUSES = ["active", "trialing", "lifetime"];

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    const { data: customer } = await supabaseAdmin
      .from("customers")
      .select("subscription_status")
      .eq("email", normalizedEmail)
      .single();

    if (customer && ACTIVE_STATUSES.includes(customer.subscription_status)) {
      const token = await signToken({ email: normalizedEmail, purpose: "magic-login" }, "15m");
      const link = `${req.nextUrl.origin}/api/auth/verify?token=${token}`;

      const { error: sendError } = await resend.emails.send({
        from: "ProposalDraft <owner@proposaldraft.pro>",
        to: normalizedEmail,
        subject: "Your ProposalDraft login link",
        html: `
          <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #1f2937;">
            <p style="font-size: 15px; line-height: 1.6;">Click below to log in to ProposalDraft. This link expires in 15 minutes.</p>
            <p style="margin: 24px 0;">
              <a href="${link}" style="background: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Log In</a>
            </p>
            <p style="font-size: 12px; color: #9ca3af;">If you didn't request this, you can ignore this email.</p>
          </div>
        `,
      });

      if (sendError) {
        console.error("Login email failed to send:", sendError);
        return NextResponse.json(
          { error: "Failed to send login link. Please try again." },
          { status: 500 }
        );
      }
    }

    // Always return the same response whether or not the email matched an
    // active subscription, so this endpoint can't be used to enumerate customers.
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Request login error:", error);
    return NextResponse.json({ error: "Failed to send login link." }, { status: 500 });
  }
}

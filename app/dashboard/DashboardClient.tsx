"use client";

import { useState } from "react";
import ProposalForm from "../components/ProposalForm";
import ProposalPreview from "../components/ProposalPreview";

export default function DashboardClient() {
  const [proposal, setProposal] = useState<any>(null);
  const [formSnapshot, setFormSnapshot] = useState<any>(null);
  const [billingError, setBillingError] = useState<string | null>(null);

  const handleProposalGenerated = (proposal: any, formData: any) => {
    setProposal(proposal);
    setFormSnapshot(formData);
  };

  const handleManageBilling = async () => {
    setBillingError(null);
    try {
      const res = await fetch("/api/billing-portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to open billing portal.");
      }
      window.location.href = data.url;
    } catch (err) {
      console.error("Manage billing failed:", err);
      setBillingError(err instanceof Error ? err.message : "Failed to open billing portal.");
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 flex flex-col items-end gap-1 mb-2">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleManageBilling}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            Manage Billing
          </button>
          <form action="/api/auth/logout" method="POST">
            <button type="submit" className="text-xs text-gray-400 hover:text-gray-600">
              Log out
            </button>
          </form>
        </div>
        {billingError && <p className="text-xs text-red-600">{billingError}</p>}
      </div>
      {!proposal ? (
        <ProposalForm onProposalGenerated={handleProposalGenerated} />
      ) : (
        <ProposalPreview
          proposal={proposal}
          businessName={formSnapshot.businessName}
          contractorName={formSnapshot.contractorName}
          contractorEmail={formSnapshot.contractorEmail}
          clientName={formSnapshot.clientName}
          clientAddress={formSnapshot.clientAddress}
          onBack={() => setProposal(null)}
        />
      )}
    </main>
  );
}

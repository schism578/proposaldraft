"use client";

import { useState } from "react";
import ProposalForm from "../components/ProposalForm";
import ProposalPreview from "../components/ProposalPreview";

export default function Dashboard() {
  const [proposal, setProposal] = useState<any>(null);
  const [formSnapshot, setFormSnapshot] = useState<any>(null);

  const handleProposalGenerated = (proposal: any, formData: any) => {
    setProposal(proposal);
    setFormSnapshot(formData);
  };

  return (
    <main className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 flex justify-end mb-2">
        <form action="/api/auth/logout" method="POST">
          <button type="submit" className="text-xs text-gray-400 hover:text-gray-600">
            Log out
          </button>
        </form>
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
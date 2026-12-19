"use client";

import { useState } from "react";

export default function BillingRequiredPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddPaymentMethod = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing-portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to open billing portal.");
      }
      window.location.href = data.url;
    } catch (err) {
      console.error("Manage billing failed:", err);
      setError(err instanceof Error ? err.message : "Failed to open billing portal.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-10 text-center">
        <h1 className="text-xl font-bold text-gray-900 mb-3">Your access is on hold</h1>
        <p className="text-gray-500 text-sm leading-relaxed mb-6">
          We couldn't bill your account, so ProposalDraft is paused. Add a payment
          method and you'll be right back where you left off.
        </p>
        <button
          type="button"
          onClick={handleAddPaymentMethod}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-lg transition-colors"
        >
          {loading ? "Opening..." : "Add a Payment Method"}
        </button>
        {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
        <form action="/api/auth/logout" method="POST" className="mt-6">
          <button type="submit" className="text-xs text-gray-400 hover:text-gray-600">
            Log out
          </button>
        </form>
      </div>
    </main>
  );
}

// app/redeem/page.tsx

"use client";

import { useState } from "react";
import Link from "next/link";

export default function RedeemPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [redeemed, setRedeemed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to redeem code.");

      setRedeemed(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-10 text-center">
        {redeemed ? (
          <>
            <h1 className="text-xl font-bold text-gray-900 mb-3">You're all set!</h1>
            <p className="text-gray-500 text-sm leading-relaxed mb-8">
              Your ProposalDraft lifetime access is active for {email}. Log in with that email to start generating proposals.
            </p>
            <Link
              href="/login"
              className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Log In →
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-gray-900 mb-2">Redeem your AppSumo code</h1>
            <p className="text-gray-500 text-sm mb-6">
              Enter your email and the code from your AppSumo purchase to activate lifetime access.
            </p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="border border-gray-300 rounded-lg px-4 py-3 text-sm"
              />
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Redemption code"
                className="border border-gray-300 rounded-lg px-4 py-3 text-sm uppercase"
              />
              {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-lg transition-colors"
              >
                {loading ? "Redeeming..." : "Redeem"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

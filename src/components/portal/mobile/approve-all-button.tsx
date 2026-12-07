"use client";

import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";

export function ApproveAllButton({
  references,
  token,
  outfitId,
  action,
}: {
  references: any[];
  token: string;
  outfitId: string;
  action: "approved" | "rejected";
}) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleAll() {
    setLoading(true);
    setError("");
    const pending = references.filter((r: any) => !r.customerFeedback);
    let succeeded = true;
    for (const ref of pending) {
      try {
        const res = await fetch(`/api/portal/${token}/feedback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ referenceId: ref.id, outfitId, feedback: action }),
        });
        if (!res.ok) succeeded = false;
      } catch {
        succeeded = false;
      }
    }
    if (succeeded) setDone(true);
    else setError("Some references could not be updated. Please try again.");
    setLoading(false);
  }

  if (done) return null;

  return (
    <div className="space-y-1.5">
      <button
        onClick={handleAll}
        disabled={loading}
        className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${action === "approved"
          ? "bg-green-600 hover:bg-green-700 text-white"
          : "border border-danger text-danger hover:bg-danger/5"
          }`}
      >
        {action === "approved" ? (
          <ThumbsUp className="h-4 w-4" />
        ) : (
          <ThumbsDown className="h-4 w-4" />
        )}
        {loading ? "..." : action === "approved" ? "Approve" : "Request Changes"}
      </button>
      {error && <p role="alert" className="text-[10px] text-danger">{error}</p>}
    </div>
  );
}

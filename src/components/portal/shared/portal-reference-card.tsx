"use client";

import { useEffect, useState } from "react";
import { ThumbsUp, ThumbsDown, Trash2 } from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { Card } from "@/components/ui/card";

/* ══════════════════════════════════════════════════════════
   PORTAL REFERENCE CARD
══════════════════════════════════════════════════════════ */
export function PortalReferenceCard({
  reference,
  token,
  outfitId,
  canApprove,
  canDelete,
  onImageClick,
  onDelete,
}: {
  reference: any;
  token: string;
  outfitId: string;
  canApprove: boolean;
  canDelete: boolean;
  onImageClick: () => void;
  onDelete: (id: string) => void;
}) {
  const [feedback, setFeedback] = useState<"approved" | "rejected" | null>(
    reference.customerFeedback || null
  );
  const [loading, setLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Sync when parent re-fetches (live polling updates customerFeedback)
  useEffect(() => {
    setFeedback(reference.customerFeedback || null);
  }, [reference.customerFeedback]);

  async function handleFeedback(action: "approved" | "rejected") {
    setLoading(true);
    setFeedbackError(null);
    try {
      const res = await fetch(`/api/portal/${token}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referenceId: reference.id, outfitId, feedback: action }),
      });
      if (!res.ok) {
        const result = await res.json().catch(() => null);
        setFeedbackError(result?.error || "Could not save your response. Please try again.");
        return;
      }
      setFeedback(action);
    } catch {
      setFeedbackError("Could not save your response. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this image?")) return;
    try {
      const res = await fetch(`/api/portal/${token}/upload?referenceId=${reference.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onDelete(reference.id);
      } else {
        const e = await res.json().catch(() => ({}));
        alert(e?.error || "Failed to delete image");
      }
    } catch {
      alert("Failed to delete image. Please try again.");
    }
  }

  return (
    <Card className="group relative flex flex-col overflow-hidden rounded-xl p-0 gap-0 shadow-sm transition-shadow hover:shadow-md">
      <div
        className="relative aspect-[4/5] cursor-pointer overflow-hidden bg-surface-secondary"
        onClick={onImageClick}
      >
        <img
          src={reference.url}
          alt="Outfit Reference"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {reference.isCustomerUpload && canDelete && feedback !== "approved" && (
          <button
            type="button"
            aria-label="Delete uploaded image"
            title="Delete uploaded image"
            onClick={(event) => {
              event.stopPropagation();
              void handleDelete();
            }}
            className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
        {reference.type !== "COMPLETION" && (
          <span
            className={`absolute top-1.5 left-1.5 text-[9px] font-semibold px-1.5 py-0.5 rounded shadow-sm ${
              reference.type === "FABRIC"
                ? "bg-indigo-600 text-white"
                : reference.type === "MAGGAM"
                ? "bg-amber-600 text-white"
                : "bg-slate-700 text-white"
            }`}
          >
            {reference.type === "FABRIC"
              ? "Your Fabric"
              : reference.type === "MAGGAM"
              ? "Maggam"
              : "Pattern"}
          </span>
        )}
        {feedback && canApprove && (
          <div
            className={`absolute top-1.5 right-1.5 rounded-full p-1 shadow-md ${
              feedback === "approved" ? "bg-green-600" : "bg-danger"
            }`}
          >
            {feedback === "approved" ? (
              <ThumbsUp className="h-3 w-3 text-white" />
            ) : (
              <ThumbsDown className="h-3 w-3 text-white" />
            )}
          </div>
        )}
      </div>

      {reference.type !== "FABRIC" && canApprove && !feedback && (
        <>
          <div className="grid grid-cols-2 gap-px bg-border text-[11px]">
            <button
              className="bg-surface hover:bg-green-50 text-green-700 py-1.5 font-medium flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
              onClick={() => handleFeedback("approved")}
              disabled={loading}
            >
              Approve
            </button>
            <button
              className="bg-surface hover:bg-red-50 text-danger py-1.5 font-medium flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
              onClick={() => handleFeedback("rejected")}
              disabled={loading}
            >
              Reject
            </button>
          </div>
          {feedbackError && (
            <p role="alert" className="px-2 py-1 text-center text-[10px] text-danger">
              {feedbackError}
            </p>
          )}
        </>
      )}
      {reference.type === "FABRIC" && (
        <div className="py-1 text-center text-[10px] font-semibold text-indigo-700 bg-indigo-50">
          Read only
        </div>
      )}
      {feedback && canApprove && reference.type !== "FABRIC" && (
        <div
          className={`py-1 text-center text-[10px] font-semibold text-white ${
            feedback === "approved" ? "bg-green-600" : "bg-danger"
          }`}
        >
          {feedback === "approved" ? "Approved" : "Rejected"}
        </div>
      )}
    </Card>
  );
}
/* ══════════════════════════════════════════════════════════
   PORTAL REFERENCES — full grid for each reference type
══════════════════════════════════════════════════════════ */
export function PortalReferences({
  references,
  token,
  outfitId,
  canApprove,
  canDelete = canApprove,
  onReferenceDeleted,
}: {
  references: any[];
  token: string;
  outfitId: string;
  canApprove: boolean;
  canDelete?: boolean;
  onReferenceDeleted?: (id: string) => void;
}) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [localRefs, setLocalRefs] = useState(references);

  useEffect(() => {
    setLocalRefs(references);
  }, [references]);

  const handleDelete = (id: string) => {
    setLocalRefs((prev: any[]) => prev.filter((r) => r.id !== id));
    onReferenceDeleted?.(id);
  };

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {localRefs.map((ref: any, i: number) => (
          <PortalReferenceCard
            key={ref.id}
            reference={ref}
            token={token}
            outfitId={outfitId}
            canApprove={canApprove}
            canDelete={canDelete}
            onImageClick={() => {
              setViewerIndex(i);
              setViewerOpen(true);
            }}
            onDelete={handleDelete}
          />
        ))}
      </div>
      <ImageViewer
        images={localRefs.map((r: any) => ({ id: r.id, url: r.url, filename: r.filename }))}
        initialIndex={viewerIndex}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />
    </>
  );
}

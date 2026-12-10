"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, Camera, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compressImage } from "@/lib/compress-image";
import { MAX_OUTFIT_PHOTOS } from "@/lib/outfit-photo-limit";

type UploadType = "PATTERN" | "MAGGAM" | "FABRIC";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_COMPRESSED_SIZE = 5 * 1024 * 1024;

/* ══════════════════════════════════════════════════════════
   CAMERA CAPTURE MODAL
══════════════════════════════════════════════════════════ */
export function CameraCaptureModal({
  open,
  onClose,
  onCapture,
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!open) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setError(null);
      return;
    }

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("This browser does not support camera capture.");
        return;
      }
      let mediaStream: MediaStream | null = null;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (cancelled) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await videoRef.current.play();
        }
      } catch {
        mediaStream?.getTracks().forEach((track) => track.stop());
        if (streamRef.current === mediaStream) streamRef.current = null;
        if (!cancelled) {
          setError("Camera access was blocked or unavailable. Please use Upload instead.");
        }
      }
    }

    void startCamera();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [open]);

  function handleCapture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" });
        onCapture(file);
        onClose();
      },
      "image/jpeg",
      0.9
    );
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg space-y-1 rounded-2xl bg-background p-4 shadow-2xl sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="text-sm font-semibold">Take Photo</h4>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border px-2 py-1 text-[10px] font-medium text-muted hover:bg-surface-secondary"
          >
            Close
          </button>
        </div>
        {error ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            {error}
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="aspect-video w-full rounded-lg bg-black object-cover"
          />
        )}
        <div className="mt-3 flex gap-2">
          <Button className="flex-1" onClick={handleCapture} disabled={!!error}>
            Capture
          </Button>
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   PORTAL UPLOAD — upload and camera actions in one drop zone.
══════════════════════════════════════════════════════════ */
export function PortalUpload({
  outfitId,
  token,
  uploadType,
  imageCount,
  onUploaded,
}: {
  outfitId: string;
  token: string;
  uploadType: UploadType;
  imageCount: number;
  onUploaded?: (reference: any) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoUploadDisabled = imageCount > MAX_OUTFIT_PHOTOS;

  async function handleUpload(files: FileList | File | null) {
    if (!files || photoUploadDisabled) return;
    setUploading(true);
    setUploadError(null);
    const arr = files instanceof File ? [files] : Array.from(files);
    for (const file of arr) {
      if (file.size > MAX_FILE_SIZE) {
        setUploadError(`"${file.name}" is over 20MB.`);
        continue;
      }
      try {
        const compressed = await compressImage(file);
        if (compressed.size > MAX_COMPRESSED_SIZE) {
          setUploadError(`"${file.name}" is still over 5MB after compression.`);
          continue;
        }
        const fd = new FormData();
        fd.append("file", compressed);
        fd.append("outfitId", outfitId);
        fd.append("type", uploadType);
        const res = await fetch(`/api/portal/${token}/upload`, { method: "POST", body: fd });
        if (res.ok) {
          onUploaded?.(await res.json());
        } else {
          const e = await res.json().catch(() => ({}));
          setUploadError(e?.error ?? `Could not upload "${file.name}".`);
        }
      } catch {
        setUploadError("Upload failed. Please check your connection.");
      }
    }
    setUploading(false);
  }

  return (
    <div className="space-y-3">
      {uploadError && (
        <div className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      <div
        className={`@container rounded-xl border-2 border-dashed p-3 transition-colors ${
          dragging ? "border-accent bg-accent/5" : "hover:border-accent/40 hover:bg-surface-secondary/30"
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!photoUploadDisabled) {
            void handleUpload(e.dataTransfer.files);
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          multiple
          onChange={(e) => {
            void handleUpload(e.currentTarget.files);
            e.currentTarget.value = "";
          }}
          disabled={uploading || photoUploadDisabled}
        />
        <div className="flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Upload className="h-5 w-5 shrink-0 text-muted" />
            <div>
              <p className="text-xs font-medium">
                {uploading
                  ? "Uploading..."
                  : photoUploadDisabled
                    ? "Photo uploads disabled"
                    : "Add reference photos"}
              </p>
              <p className="mt-0.5 text-[10px] text-muted">
                {photoUploadDisabled
                  ? `This section has more than ${MAX_OUTFIT_PHOTOS} images.`
                  : "Drag and drop here · Images up to 20MB"}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              className="w-full min-w-0 px-2 text-xs"
              disabled={uploading || photoUploadDisabled}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" /> Upload
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="w-full min-w-0 px-2 text-xs"
              disabled={uploading || photoUploadDisabled}
              onClick={() => setCameraOpen(true)}
            >
              <Camera className="mr-1.5 h-3.5 w-3.5" /> Take Photo
            </Button>
          </div>
        </div>
      </div>

      <CameraCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(f) => handleUpload(f)}
      />
    </div>
  );
}

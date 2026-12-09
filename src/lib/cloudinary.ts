import { getTenantContext } from "@/lib/tenant-registry/context";

export type CloudinaryResourceType = "image" | "video";

export function getCloudinaryResourceType(url: string): CloudinaryResourceType | null {
  if (!url.includes("cloudinary.com")) return null;

  try {
    const pathname = new URL(url).pathname;
    if (pathname.includes("/video/upload/")) return "video";
    if (pathname.includes("/image/upload/")) return "image";
  } catch {
    return null;
  }

  return null;
}

export function getCloudinaryPublicId(url: string): string | null {
  try {
    const pathname = new URL(url).pathname;
    const uploadMarker = "/upload/";
    const uploadIndex = pathname.indexOf(uploadMarker);
    if (uploadIndex === -1) return null;

    const pathAfterUpload = decodeURIComponent(pathname.slice(uploadIndex + uploadMarker.length));
    const withoutVersion = pathAfterUpload.replace(/^v\d+\//, "");
    const publicId = withoutVersion.replace(/\.[^.]+$/, "");
    return publicId || null;
  } catch {
    return null;
  }
}

export async function deleteCloudinaryAsset(url: string): Promise<boolean> {
  const resourceType = getCloudinaryResourceType(url);
  const publicId = getCloudinaryPublicId(url);
  if (!resourceType || !publicId) return false;

  try {
    const { cloudName, apiKey, apiSecret } = getTenantContext().cloudinary;
    const timestamp = Math.round(Date.now() / 1000);
    const crypto = await import("node:crypto");
    const signature = crypto
      .createHash("sha1")
      .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
      .digest("hex");

    const formData = new FormData();
    formData.append("public_id", publicId);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
      { method: "POST", body: formData },
    );

    if (!response.ok) {
      console.error("Cloudinary delete error:", await response.text());
      return false;
    }

    const result = await response.json();
    return result.result === "ok" || result.result === "not found";
  } catch (error) {
    console.error("Cloudinary delete error:", error);
    return false;
  }
}

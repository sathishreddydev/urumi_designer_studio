import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { outfits } from "@/lib/db/schema";

export async function getOutfitMutationBlock(outfitId: string) {
  const [outfit] = await db
    .select({ status: outfits.status })
    .from(outfits)
    .where(eq(outfits.id, outfitId))
    .limit(1);

  if (!outfit) {
    return NextResponse.json({ error: "Outfit not found" }, { status: 404 });
  }
  if (outfit.status === "DELIVERED") {
    return NextResponse.json(
      { error: "Delivered outfits cannot be modified." },
      { status: 409 }
    );
  }

  return null;
}

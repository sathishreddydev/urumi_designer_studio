import React from "react";
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { ProductBrochurePDFDocument } from "@/components/product-brochure-pdf";

export const runtime = "nodejs";

export async function GET() {
  try {
    const pdf = await renderToBuffer(
      React.createElement(ProductBrochurePDFDocument)
    );

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="designer-studio-brochure.pdf"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Could not generate the product brochure PDF:", error);
    return NextResponse.json(
      { error: "Could not generate the brochure PDF." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Serves an uploaded image or audio file from the database. A file id never
// changes its bytes, so it can be cached for a long time.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: "bad id" }, { status: 400 });
  }
  const file = await prisma.storedFile.findUnique({
    where: { id },
    select: { data: true, mime: true, name: true },
  });
  if (!file) return NextResponse.json({ error: "not found" }, { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime || "application/octet-stream",
      "Content-Length": String(file.data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
    },
  });
}

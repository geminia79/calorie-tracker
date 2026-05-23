import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/db";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  db.prepare("DELETE FROM log_entries WHERE id = ?").run(Number(id));
  return NextResponse.json({ success: true });
}

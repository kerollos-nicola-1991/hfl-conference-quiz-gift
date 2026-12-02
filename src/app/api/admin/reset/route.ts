import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 400 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    conference_name?: string;
  };

  const supabase = getSupabaseAdmin();
  let query = supabase.from("quiz_submissions").delete();

  if (body.conference_name && body.conference_name.trim()) {
    query = query.eq("conference_name", body.conference_name.trim());
  } else {
    // Delete all rows (neq id to empty uuid)
    query = query.neq("id", "00000000-0000-0000-0000-000000000000");
  }

  const { error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reset: true });
}

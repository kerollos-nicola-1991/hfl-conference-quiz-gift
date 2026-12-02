import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { getAppSettings } from "@/lib/settings-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const settings = await getAppSettings();
  return NextResponse.json(settings);
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 400 }
    );
  }

  const body = (await req.json()) as {
    conference_name?: string;
    conference_topic?: string;
    conference_logo?: string;
  };

  const conference_name = (body.conference_name || "").trim();
  const conference_topic = (body.conference_topic || "").trim();
  const conference_logo = (body.conference_logo || "").trim();

  if (!conference_name) {
    return NextResponse.json(
      { error: "Conference name cannot be empty." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("app_settings")
    .upsert(
      {
        id: "default",
        conference_name,
        conference_topic,
        conference_logo,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select("conference_name, conference_topic, conference_logo")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

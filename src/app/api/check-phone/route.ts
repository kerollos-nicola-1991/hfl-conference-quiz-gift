import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const { phone } = (await req.json()) as { phone?: string };
    const normalized = (phone || "").replace(/\s+/g, "").trim();

    if (!normalized) {
      return NextResponse.json(
        { error: "Phone number is required." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ exists: false, mode: "demo" });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("quiz_submissions")
      .select("id, doctor_name, raffle_code")
      .eq("phone", normalized)
      .maybeSingle();

    if (error) {
      console.error("check-phone error:", error.message);
      return NextResponse.json({ exists: false });
    }

    if (data) {
      return NextResponse.json({
        exists: true,
        doctor_name: data.doctor_name,
        raffle_code: data.raffle_code,
      });
    }

    return NextResponse.json({ exists: false });
  } catch {
    return NextResponse.json({ exists: false });
  }
}

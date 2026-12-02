import { NextRequest, NextResponse } from "next/server";
import { appendSubmissionToGoogleSheet } from "@/lib/google-sheets";
import { getQuestions } from "@/lib/questions-store";
import { getAppSettings } from "@/lib/settings-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

interface SubmitBody {
  doctor_name: string;
  phone: string;
  clinic_address?: string;
  hospital_address?: string;
  answers: Array<{
    question_id: string;
    selected_index: number;
  }>;
}

function generateRaffleCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "HFL-";
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SubmitBody;

    const doctor_name = (body.doctor_name || "").trim();
    const phone = (body.phone || "").replace(/\s+/g, "").trim();
    const clinic_address = (body.clinic_address || "").trim();
    const hospital_address = (body.hospital_address || "").trim();
    const submittedAnswers = Array.isArray(body.answers) ? body.answers : [];

    if (!doctor_name || !phone) {
      return NextResponse.json(
        { error: "Doctor name and phone number are required." },
        { status: 400 }
      );
    }

    const [{ questions }, settings] = await Promise.all([
      getQuestions(false),
      getAppSettings(),
    ]);

    const questionMap = new Map(questions.map((q) => [q.id, q]));

    let score = 0;
    const gradedAnswers = submittedAnswers.map((ans) => {
      const q = questionMap.get(ans.question_id);
      const correct_index = q ? q.correct_index : -1;
      const is_correct = q ? ans.selected_index === q.correct_index : false;
      if (is_correct) score += 1;
      return {
        question_id: ans.question_id,
        selected_index: ans.selected_index,
        correct_index,
        is_correct,
      };
    });

    const total_questions = questions.length;
    const raffle_code = generateRaffleCode();
    const created_at = new Date().toISOString();
    const conference_name = settings.conference_name;

    let supabaseSaved = false;

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseAdmin();

      const { data: existing } = await supabase
        .from("quiz_submissions")
        .select("id, raffle_code")
        .eq("phone", phone)
        .maybeSingle();

      if (existing) {
        return NextResponse.json(
          {
            error: "This phone number has already participated in the raffle.",
            raffle_code: existing.raffle_code,
          },
          { status: 409 }
        );
      }

      const { error: insertError } = await supabase
        .from("quiz_submissions")
        .insert({
          conference_name,
          doctor_name,
          phone,
          clinic_address,
          hospital_address,
          score,
          total_questions,
          answers: gradedAnswers,
          raffle_code,
          is_winner: false,
          created_at,
        });

      if (insertError) {
        if (insertError.code === "23505") {
          return NextResponse.json(
            {
              error: "This phone number has already participated in the raffle.",
            },
            { status: 409 }
          );
        }
        console.error("Supabase insert error:", insertError);
        return NextResponse.json(
          { error: "Failed to save submission. Please try again." },
          { status: 500 }
        );
      }
      supabaseSaved = true;
    }

    const sheetResult = await appendSubmissionToGoogleSheet({
      created_at: new Date(created_at).toLocaleString("en-GB", {
        timeZone: "Africa/Cairo",
      }),
      conference_name,
      raffle_code,
      doctor_name,
      phone,
      clinic_address,
      hospital_address,
      score,
      total_questions,
    });

    return NextResponse.json({
      success: true,
      raffle_code,
      score,
      total_questions,
      supabase_saved: supabaseSaved,
      sheets_synced: sheetResult.synced,
      sheets_error: sheetResult.error,
      demo_mode: !isSupabaseConfigured(),
    });
  } catch (err) {
    console.error("Submit error:", err);
    return NextResponse.json(
      { error: "Unexpected error submitting quiz." },
      { status: 500 }
    );
  }
}

import { DEFAULT_QUESTIONS } from "./default-questions";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import type { QuizQuestion } from "./types";

/**
 * Fetches active questions from Supabase, seeding DEFAULT_QUESTIONS if the table is empty.
 * Falls back to DEFAULT_QUESTIONS if Supabase is not configured yet (useful for local preview).
 */
export async function getQuestions(includeInactive = false): Promise<{
  questions: QuizQuestion[];
  source: "supabase" | "default";
}> {
  if (!isSupabaseConfigured()) {
    const list = includeInactive
      ? DEFAULT_QUESTIONS
      : DEFAULT_QUESTIONS.filter((q) => q.is_active);
    return { questions: list, source: "default" };
  }

  try {
    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("quiz_questions")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (!includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Supabase quiz_questions fetch error:", error.message);
      return { questions: DEFAULT_QUESTIONS, source: "default" };
    }

    // If the table exists but has 0 rows at all, seed it once with DEFAULT_QUESTIONS
    if (!data || data.length === 0) {
      const { count } = await supabase
        .from("quiz_questions")
        .select("*", { count: "exact", head: true });

      if (count === 0) {
        const seedRows = DEFAULT_QUESTIONS.map((q) => ({
          product_name: q.product_name,
          question: q.question,
          options: q.options,
          correct_index: q.correct_index,
          explanation: q.explanation ?? "",
          sort_order: q.sort_order,
          is_active: q.is_active,
        }));

        const { data: inserted, error: seedError } = await supabase
          .from("quiz_questions")
          .insert(seedRows)
          .select("*")
          .order("sort_order", { ascending: true });

        if (!seedError && inserted) {
          return {
            questions: inserted as QuizQuestion[],
            source: "supabase",
          };
        }
      }
      return { questions: DEFAULT_QUESTIONS, source: "default" };
    }

    return { questions: data as QuizQuestion[], source: "supabase" };
  } catch (err) {
    console.error("Error loading questions:", err);
    return { questions: DEFAULT_QUESTIONS, source: "default" };
  }
}

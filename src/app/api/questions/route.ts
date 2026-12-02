import { NextResponse } from "next/server";
import { getQuestions } from "@/lib/questions-store";

export const dynamic = "force-dynamic";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function GET() {
  const { questions, source } = await getQuestions(false);
  const randomized = shuffleArray(questions);
  return NextResponse.json(
    {
      questions: randomized,
      source,
      total: randomized.length,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

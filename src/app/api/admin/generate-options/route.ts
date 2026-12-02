import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";

interface GenerateBody {
  product_name?: string;
  question?: string;
  correct_answer?: string;
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured in environment variables (.env.local / Vercel).",
      },
      { status: 400 }
    );
  }

  const body = (await req.json()) as GenerateBody;
  const product_name = (body.product_name || "").trim();
  const question = (body.question || "").trim();
  const correct_answer = (body.correct_answer || "").trim();

  if (!question || !correct_answer) {
    return NextResponse.json(
      { error: "Please enter both the Question and the Correct Answer first." },
      { status: 400 }
    );
  }

  const prompt = `You are a medical & pharmaceutical quiz assistant for a pediatrics conference.
Product: ${product_name || "Pharmaceutical Product"}
Question: ${question}
Correct Answer: ${correct_answer}

Generate exactly 3 plausible but clearly incorrect distractor options in the same language and similar length/format as the Correct Answer, plus a brief 1-sentence medical explanation.
Return ONLY valid JSON matching this exact structure:
{
  "distractors": ["wrong option 1", "wrong option 2", "wrong option 3"],
  "explanation": "1-sentence medical note explaining the correct answer"
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Gemini API error (${res.status}): ${errText}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "Empty response from Gemini API." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as {
      distractors?: string[];
      explanation?: string;
    };

    const distractors = Array.isArray(parsed.distractors)
      ? parsed.distractors.slice(0, 3)
      : [];

    if (distractors.length < 3) {
      return NextResponse.json(
        { error: "Gemini did not return 3 distractors. Please try again." },
        { status: 502 }
      );
    }

    // Place the exact correct_answer at a random position among the 4 options
    const correct_index = Math.floor(Math.random() * 4);
    const options = [...distractors];
    options.splice(correct_index, 0, correct_answer);

    return NextResponse.json({
      options,
      correct_index,
      explanation: parsed.explanation || "",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate options with Gemini.",
      },
      { status: 500 }
    );
  }
}

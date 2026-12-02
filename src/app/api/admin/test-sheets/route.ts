import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { testGoogleSheetsConnection } from "@/lib/google-sheets";

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await testGoogleSheetsConnection();
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}

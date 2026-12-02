import { NextResponse } from "next/server";
import { getAppSettings } from "@/lib/settings-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getAppSettings();
  return NextResponse.json(settings);
}

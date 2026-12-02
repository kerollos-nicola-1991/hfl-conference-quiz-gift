import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import type { AppSettings } from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
  conference_name: "Qena Pediatrics Conference",
  conference_topic: "",
  conference_logo: "",
};

export async function getAppSettings(): Promise<AppSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_SETTINGS;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("app_settings")
      .select("conference_name, conference_topic, conference_logo")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_SETTINGS;
    }

    return {
      conference_name: data.conference_name || DEFAULT_SETTINGS.conference_name,
      conference_topic: data.conference_topic || "",
      conference_logo: data.conference_logo || "",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

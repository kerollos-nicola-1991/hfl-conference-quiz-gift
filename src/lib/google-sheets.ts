import crypto from "crypto";

export function isGoogleSheetsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SHEETS_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY
  );
}

export interface SheetRowPayload {
  created_at: string;
  conference_name: string;
  raffle_code: string;
  doctor_name: string;
  phone: string;
  clinic_address: string;
  hospital_address: string;
  score: number;
  total_questions: number;
}

function normalizePrivateKey(raw: string): string {
  let key = raw.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n");
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getGoogleAccessToken(): Promise<string> {
  const email = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "").trim();
  const privateKey = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY || "");
  const now = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );

  const sign = crypto.createSign("RSA-SHA256");
  sign.update(`${header}.${claim}`);
  const signature = base64UrlEncode(sign.sign(privateKey));
  const jwt = `${header}.${claim}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth error: ${await tokenRes.text()}`);
  }

  const tokenData = (await tokenRes.json()) as { access_token: string };
  return tokenData.access_token;
}

/**
 * Tests Google Sheets OAuth and spreadsheet read access, returning exact diagnostics.
 */
export async function testGoogleSheetsConnection(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isGoogleSheetsConfigured()) {
    return {
      ok: false,
      message:
        "Missing env vars: ensure GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_PRIVATE_KEY are set in Vercel.",
    };
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = process.env.GOOGLE_SHEETS_ID!.trim();
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=properties.title`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        message: `Google Sheets API error (${res.status}): ${errText}`,
      };
    }

    const data = (await res.json()) as { properties?: { title?: string } };
    return {
      ok: true,
      message: `Connected to sheet "${data.properties?.title || spreadsheetId}"!`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Appends a doctor submission row to Google Sheets using the Sheets v4 REST API.
 * Automatically ensures a header row exists on the first sheet if row 1 is empty.
 */
export async function appendSubmissionToGoogleSheet(
  payload: SheetRowPayload
): Promise<{ synced: boolean; error?: string }> {
  if (!isGoogleSheetsConfigured()) {
    return { synced: false, error: "Google Sheets env vars not configured" };
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = process.env.GOOGLE_SHEETS_ID!.trim();
    const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values`;

    const headerRes = await fetch(`${baseUrl}/A1:I1`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!headerRes.ok) {
      throw new Error(
        `Sheets read error (${headerRes.status}): ${await headerRes.text()}`
      );
    }

    const headerData = (await headerRes.json()) as { values?: string[][] };
    const hasHeader = headerData.values && headerData.values.length > 0;

    if (!hasHeader) {
      await fetch(`${baseUrl}/A1:I1?valueInputOption=USER_ENTERED`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [
            [
              "Timestamp",
              "Conference Name",
              "Raffle Code",
              "Doctor Name",
              "Phone Number",
              "Clinic Address",
              "Hospital Address",
              "Score",
              "Total Questions",
            ],
          ],
        }),
      });
    }

    const appendRes = await fetch(
      `${baseUrl}/A:I:append?valueInputOption=USER_ENTERED`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [
            [
              payload.created_at,
              payload.conference_name || "-",
              payload.raffle_code,
              payload.doctor_name,
              payload.phone,
              payload.clinic_address || "-",
              payload.hospital_address || "-",
              payload.score,
              payload.total_questions,
            ],
          ],
        }),
      }
    );

    if (!appendRes.ok) {
      throw new Error(
        `Sheets append failed (${appendRes.status}): ${await appendRes.text()}`
      );
    }

    return { synced: true };
  } catch (err) {
    console.error("Google Sheets sync error:", err);
    return {
      synced: false,
      error: err instanceof Error ? err.message : "Unknown Google Sheets error",
    };
  }
}

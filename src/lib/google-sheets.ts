import { createSign } from "node:crypto";

function base64Url(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}

function googleSheetsConfigured() {
  return Boolean(
    process.env.GOOGLE_SHEET_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
  );
}

async function getGoogleAccessToken() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signingInput = `${header}.${claims}`;
  const signature = createSign("RSA-SHA256").update(signingInput).sign(privateKey);
  const assertion = `${signingInput}.${base64Url(signature)}`;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google service account token request failed.");
  const payload = (await response.json()) as { access_token?: string };
  if (!payload.access_token) throw new Error("Google service account did not return an access token.");
  return payload.access_token;
}

export type SheetRsvpRow = {
  confirmationId: string;
  invitedName: string;
  guestName: string;
  phone: string;
  status: string;
  guestCount: number;
  events: string;
  notes: string;
  savedAt: string;
};

export async function appendRsvpToGoogleSheet(row: SheetRsvpRow) {
  if (!googleSheetsConfigured()) return { configured: false, synced: false };

  const accessToken = await getGoogleAccessToken();
  const tab = process.env.GOOGLE_SHEET_TAB?.trim() || "RSVPs";
  const range = encodeURIComponent(`${tab}!A:I`);
  const sheetId = encodeURIComponent(process.env.GOOGLE_SHEET_ID!);
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        majorDimension: "ROWS",
        values: [[
          row.savedAt,
          row.confirmationId,
          row.invitedName,
          row.guestName,
          row.phone,
          row.status,
          row.guestCount,
          row.events,
          row.notes,
        ]],
      }),
      cache: "no-store",
    },
  );

  if (!response.ok) throw new Error("Google Sheets append request failed.");
  return { configured: true, synced: true };
}

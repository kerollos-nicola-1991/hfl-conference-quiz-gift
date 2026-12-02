import { NextRequest } from "next/server";

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "hfl-qena-2026";
}

export function isAdminAuthorized(req: NextRequest): boolean {
  const headerPassword = req.headers.get("x-admin-password");
  return headerPassword === getAdminPassword();
}

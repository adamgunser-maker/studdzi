import { NextResponse } from "next/server";
import { AuthorizationError } from "@/lib/auth/types";

export function handleApiError(err: unknown) {
  if (err instanceof AuthorizationError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.statusCode }
    );
  }
  console.error("[Studdzi API Error]", err instanceof Error ? err.message : "Unknown error");
  return NextResponse.json(
    { error: "An unexpected server error occurred.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}

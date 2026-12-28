import { NextResponse } from "next/server";

import {
  getSupabaseAnonKey,
  getSupabaseProjectUrl,
} from "@/lib/supabase/env";
import { checkSupabaseHealth } from "@/lib/supabase/health";

export async function GET() {
  const result = await checkSupabaseHealth(
    getSupabaseProjectUrl(),
    getSupabaseAnonKey(),
  );
  return NextResponse.json(result, {
    status: result.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const { email, password, accessCode, displayName } = await request.json();
    if (!email || !password || password.length < 8 || !accessCode || !displayName) {
      return NextResponse.json({ error: "Enter your name, email, password (at least 8 characters) and family access code." }, { status: 400 });
    }
    if (!process.env.FAMILY_ACCESS_CODE || accessCode !== process.env.FAMILY_ACCESS_CODE) {
      return NextResponse.json({ error: "That family access code is not correct." }, { status: 403 });
    }
    const familyId = process.env.FAMILY_ID || "11111111-1111-4111-8111-111111111111";
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const { data, error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { display_name: displayName }
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const { error: profileError } = await admin.from("profiles").insert({
      id: data.user.id, family_id: familyId, display_name: displayName
    });
    if (profileError) {
      await admin.auth.admin.deleteUser(data.user.id);
      return NextResponse.json({ error: "Account setup failed: " + profileError.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unexpected signup error. Please try again." }, { status: 500 });
  }
}

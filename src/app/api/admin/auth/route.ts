import { NextRequest, NextResponse } from "next/server";

const ADMIN_COOKIE = "mingle_admin_session";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@mingle.ng";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "MingleAdmin@2026";
const SESSION_TOKEN = "mingle_oaustech_admin_verified";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const authenticated = token === SESSION_TOKEN;
  return NextResponse.json({
    authenticated,
    email: authenticated ? ADMIN_EMAIL : null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");

    if (email !== ADMIN_EMAIL.toLowerCase() || password !== ADMIN_PASSWORD) {
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ authenticated: true, email: ADMIN_EMAIL });
    res.cookies.set(ADMIN_COOKIE, SESSION_TOKEN, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12, // 12 hours
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

import { PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { getR2Client, getR2Config, isR2Configured } from "@/lib/r2";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_FOLDERS = new Set(["profiles", "verifications"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

async function verifyFirebaseIdToken(idToken: string): Promise<string | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey) return null;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    }
  );

  if (!res.ok) return null;
  const data = (await res.json()) as {
    users?: Array<{ localId?: string }>;
  };
  return data.users?.[0]?.localId ?? null;
}

function sanitizeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

export async function POST(request: Request) {
  try {
    if (!isR2Configured) {
      return NextResponse.json(
        {
          error:
            "Cloudflare R2 storage is not configured. Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME to .env.local.",
        },
        { status: 503 }
      );
    }

    const authHeader = request.headers.get("authorization") || "";
    const idToken = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!idToken) {
      return NextResponse.json(
        { error: "Missing authorization token." },
        { status: 401 }
      );
    }

    const uid = await verifyFirebaseIdToken(idToken);
    if (!uid) {
      return NextResponse.json(
        { error: "Invalid or expired authentication token." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "").trim();
    const rawFileId = String(formData.get("fileId") || "").trim();

    if (!ALLOWED_FOLDERS.has(folder)) {
      return NextResponse.json(
        { error: "Invalid storage folder." },
        { status: 400 }
      );
    }

    if (!(file instanceof Blob)) {
      return NextResponse.json(
        { error: "Missing file upload." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const contentType = file.type || "image/jpeg";
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are supported." },
        { status: 400 }
      );
    }

    const safeFileId = sanitizeSegment(rawFileId) || `${Date.now()}`;
    const ext =
      contentType === "image/png"
        ? "png"
        : contentType === "image/webp"
          ? "webp"
          : "jpg";
    const key = `${folder}/${uid}/${safeFileId}.${ext}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const { bucketName, publicUrl } = getR2Config();
    const r2 = getR2Client();

    await r2.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl:
          folder === "profiles"
            ? "public, max-age=31536000, immutable"
            : "private, max-age=3600",
      })
    );

    const url =
      publicUrl && folder === "profiles"
        ? `${publicUrl}/${key}`
        : `/api/storage/file?key=${encodeURIComponent(key)}`;

    return NextResponse.json({ key, url });
  } catch (error) {
    console.error("R2 upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload file to Cloudflare R2." },
      { status: 500 }
    );
  }
}

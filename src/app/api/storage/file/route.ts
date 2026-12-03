import { GetObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { getR2Client, getR2Config, isR2Configured } from "@/lib/r2";

export async function GET(request: Request) {
  try {
    if (!isR2Configured) {
      return NextResponse.json(
        { error: "Cloudflare R2 storage is not configured." },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key")?.trim() || "";

    if (
      !key ||
      key.includes("..") ||
      (!key.startsWith("profiles/") && !key.startsWith("verifications/"))
    ) {
      return NextResponse.json({ error: "Invalid file key." }, { status: 400 });
    }

    const { bucketName } = getR2Config();
    const r2 = getR2Client();

    const object = await r2.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    );

    if (!object.Body) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const bytes = await object.Body.transformToByteArray();

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": object.ContentType || "image/jpeg",
        "Cache-Control": key.startsWith("profiles/")
          ? "public, max-age=31536000, immutable"
          : "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("R2 read error:", error);
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
}

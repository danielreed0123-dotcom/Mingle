import crypto from "node:crypto";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  return (
    value.startsWith("your_") ||
    value === "replace_me" ||
    value.includes("placeholder")
  );
}

export const isCloudinaryConfigured = Boolean(
  !isPlaceholder(cloudName) &&
    !isPlaceholder(apiKey) &&
    !isPlaceholder(apiSecret)
);

export async function uploadImageToCloudinary(params: {
  buffer: Buffer;
  contentType: string;
  folder: string;
  publicId: string;
}): Promise<{ secureUrl: string; publicId: string }> {
  if (!isCloudinaryConfigured || !cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local."
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = [
    `folder=${params.folder}`,
    "overwrite=true",
    `public_id=${params.publicId}`,
    `timestamp=${timestamp}`,
  ].join("&");

  const signature = crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("hex");

  const formData = new FormData();
  formData.append(
    "file",
    new Blob([new Uint8Array(params.buffer)], { type: params.contentType }),
    `${params.publicId}.jpg`
  );
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);
  formData.append("folder", params.folder);
  formData.append("public_id", params.publicId);
  formData.append("overwrite", "true");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.secure_url) {
    throw new Error(
      data.error?.message || "Cloudinary upload failed."
    );
  }

  return {
    secureUrl: data.secure_url,
    publicId: data.public_id || `${params.folder}/${params.publicId}`,
  };
}

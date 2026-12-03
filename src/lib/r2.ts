import { S3Client } from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID?.trim();
const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
const bucketName = process.env.R2_BUCKET_NAME?.trim();

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  return (
    value.startsWith("your_") ||
    value === "replace_me" ||
    value.includes("placeholder")
  );
}

export const isR2Configured = Boolean(
  !isPlaceholder(accountId) &&
    !isPlaceholder(accessKeyId) &&
    !isPlaceholder(secretAccessKey) &&
    !isPlaceholder(bucketName)
);

export function getR2Config() {
  if (!isR2Configured || !accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    throw new Error(
      "Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in .env.local."
    );
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl: process.env.R2_PUBLIC_URL?.trim().replace(/\/$/, "") || null,
  };
}

let cachedClient: S3Client | null = null;

export function getR2Client(): S3Client {
  if (cachedClient) return cachedClient;

  const { accountId: acct, accessKeyId: keyId, secretAccessKey: secret } =
    getR2Config();

  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${acct}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: keyId,
      secretAccessKey: secret,
    },
  });

  return cachedClient;
}

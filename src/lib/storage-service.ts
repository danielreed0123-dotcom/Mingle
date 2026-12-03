import { auth } from "@/lib/firebase";

export type StorageFolder = "profiles" | "verifications";

export async function uploadFileToR2(
  file: Blob,
  options: { folder: StorageFolder; fileId: string }
): Promise<string> {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error("You must be signed in to upload files.");
  }

  const idToken = await user.getIdToken();
  const formData = new FormData();
  formData.append("file", file, `${options.fileId}.jpg`);
  formData.append("folder", options.folder);
  formData.append("fileId", options.fileId);

  const response = await fetch("/api/storage/upload", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    body: formData,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };

  if (!response.ok || !payload.url) {
    throw new Error(
      payload.error || "Failed to upload file to Cloudflare R2."
    );
  }

  return payload.url;
}

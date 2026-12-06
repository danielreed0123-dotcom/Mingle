import { auth } from "@/lib/firebase";

export type StorageFolder = "profiles" | "verifications";

export async function uploadImageFile(
  file: Blob,
  options: { folder: StorageFolder; fileId: string }
): Promise<string> {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error("You must be signed in to upload files.");
  }

  // Materialize into an in-memory Blob so stale mobile file handles never trigger ERR_UPLOAD_FILE_CHANGED
  const rawBuffer = await file.arrayBuffer();
  const safeBlob = new Blob([rawBuffer], {
    type: file.type || "image/jpeg",
  });

  const idToken = await user.getIdToken();
  const maxAttempts = 3;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const formData = new FormData();
    formData.append("file", safeBlob, `${options.fileId}.jpg`);
    formData.append("folder", options.folder);
    formData.append("fileId", options.fileId);

    try {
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

      if (response.ok && payload.url) {
        return payload.url;
      }

      // Retry transient gateway/server errors
      if (response.status >= 500 && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
        continue;
      }

      throw new Error(payload.error || "Failed to upload image.");
    } catch (err) {
      lastError = err;
      const isNetworkError =
        err instanceof TypeError ||
        (err instanceof Error &&
          err.message.toLowerCase().includes("failed to fetch"));
      if (isNetworkError && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
        continue;
      }
      if (isNetworkError) {
        throw new Error(
          "Network error while uploading photo. Check your connection and try again."
        );
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to upload image.");
}

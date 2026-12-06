import type { Campus } from "@/types/mingle";

export const MIN_AGE = 18;
export const MAX_AGE = 35;

/**
 * Computes exact age in years from a YYYY-MM-DD date string.
 */
export function calculateAge(dobString: string, today = new Date()): number | null {
  if (!dobString) return null;
  const parts = dobString.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const [year, month, day] = parts;
  const dob = new Date(year, month - 1, day);
  if (
    dob.getFullYear() !== year ||
    dob.getMonth() !== month - 1 ||
    dob.getDate() !== day
  ) {
    return null;
  }

  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age;
}

export function validateDob(dobString: string): {
  valid: boolean;
  age: number | null;
  error?: string;
} {
  if (!dobString) {
    return { valid: false, age: null, error: "Please enter your date of birth." };
  }

  const age = calculateAge(dobString);
  if (age === null || age < 0 || age > 100) {
    return { valid: false, age: null, error: "Please enter a valid date of birth." };
  }

  if (age < MIN_AGE) {
    return {
      valid: false,
      age,
      error:
        "Mingle is strictly for verified university students aged 18 and older.",
    };
  }

  return { valid: true, age };
}

export function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Checks if an email matches one of the selected campus's official domains.
 */
export function isCampusEmail(email: string, campus: Campus): boolean {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf("@");
  if (atIndex === -1) return false;
  const domain = normalized.slice(atIndex + 1);
  return campus.domains.some(
    (allowed) => domain === allowed || domain.endsWith(`.${allowed}`)
  );
}

export function validatePassword(password: string): {
  valid: boolean;
  error?: string;
} {
  if (password.length < 8) {
    return {
      valid: false,
      error: "Password must be at least 8 characters long.",
    };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return {
      valid: false,
      error: "Include at least one letter and one number.",
    };
  }
  return { valid: true };
}

/**
 * Compresses an uploaded image client-side before sending to storage
 * to keep data usage low on campus networks (PRD Section 8).
 * Uses createImageBitmap when available, falls back to HTMLImageElement,
 * and returns the original file if under 5 MB when browser decoding fails
 * (e.g. HEIC/HEIF on desktop browsers or memory-constrained mobile devices).
 */
export async function compressImageFile(
  file: Blob,
  maxDimension = 1280,
  quality = 0.78
): Promise<Blob> {
  if (typeof window === "undefined") return file;

  const MAX_RAW_FALLBACK_BYTES = 4 * 1024 * 1024; // Keep under Vercel's 4.5 MB body limit

  const encodeCanvas = (
    source: CanvasImageSource,
    srcWidth: number,
    srcHeight: number
  ): Promise<Blob | null> => {
    let width = srcWidth || maxDimension;
    let height = srcHeight || maxDimension;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return Promise.resolve(null);

    ctx.drawImage(source, 0, 0, width, height);
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
    });
  };

  // 1. Try createImageBitmap first (handles EXIF orientation and avoids blob URL issues)
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const blob = await encodeCanvas(bitmap, bitmap.width, bitmap.height);
        if (blob) return blob;
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall through to HTMLImageElement
    }
  }

  // 2. Fallback to HTMLImageElement + ObjectURL
  try {
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = async () => {
        URL.revokeObjectURL(objectUrl);
        try {
          const encoded = await encodeCanvas(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height
          );
          resolve(encoded);
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Image decode failed"));
      };

      img.src = objectUrl;
    });

    if (blob) return blob;
  } catch {
    // Fall through to raw file fallback
  }

  // 3. If browser couldn't decode (e.g. HEIC or large camera photo), materialize in-memory Blob if <= 4 MB
  if (file.size > 0 && file.size <= MAX_RAW_FALLBACK_BYTES) {
    try {
      const buffer = await file.arrayBuffer();
      return new Blob([buffer], { type: file.type || "image/jpeg" });
    } catch {
      return file;
    }
  }

  throw new Error(
    "This photo couldn't be compressed and is over 4 MB. Please choose a smaller JPG, PNG, or WebP image."
  );
}

export const PHONE_RESTRICTION_MESSAGE =
  "Phone numbers aren't allowed in chat for your safety.";

/**
 * Detects phone numbers in chat messages (local, international, spaced, hyphenated,
 * or with common 'o'/'O' zero-substitution inside digit sequences).
 */
export function containsPhoneNumber(text: string): boolean {
  if (!text) return false;
  const normalized = text.replace(/(?<=\d)[oO]|[oO](?=\d)/g, "0");
  return /(?:\+?\d[\s\-._()]*){7,}/.test(normalized);
}

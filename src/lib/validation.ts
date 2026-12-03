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
 * Compresses an uploaded image client-side before sending to Firebase Storage
 * to keep data usage low on campus networks (PRD Section 8).
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.78
): Promise<Blob> {
  if (typeof window === "undefined") return file;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const ratio = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else resolve(file);
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not process the selected image."));
    };

    img.src = objectUrl;
  });
}

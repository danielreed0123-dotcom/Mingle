"use client";

interface MingleIconProps {
  className?: string;
}

export function MingleIcon({ className = "h-9 w-9" }: MingleIconProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      {/* Organic rounded blob silhouette */}
      <path
        d="M52 14C78 13 103 33 107 62C111 87 95 104 75 102C68 101 62 98 56 97C51 96 48 93 47 89L43 96C30 92 17 77 15 56C13 33 30 15 52 14Z"
        fill="#D93361"
      />
      {/* Left cheek / ear curve */}
      <path
        d="M36 53C27 55 26 70 36 73"
        stroke="#F5D9E1"
        strokeWidth="4.8"
        strokeLinecap="round"
      />
      {/* Winking left eye (^) */}
      <path
        d="M54 61C57 54 61 52 63 59"
        stroke="#F5D9E1"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right eye (|) */}
      <path
        d="M75 51L74 61"
        stroke="#F5D9E1"
        strokeWidth="5.4"
        strokeLinecap="round"
      />
      {/* Wide curved smile */}
      <path
        d="M51 81C67 86 88 79 90 61C90.5 54 88 49 85 45"
        stroke="#F5D9E1"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      {/* Small bottom chin tick */}
      <path
        d="M58 82.5V89.5"
        stroke="#F5D9E1"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface MingleLogoProps {
  size?: "sm" | "md" | "lg";
  textColorClass?: string;
  className?: string;
}

/**
 * Brand mark: custom winking Mingle face icon paired with italic Instrument Serif wordmark.
 */
export function MingleLogo({
  size = "md",
  textColorClass = "text-[#1C1520]",
  className = "",
}: MingleLogoProps) {
  const iconDimensions =
    size === "lg"
      ? "h-10 w-10"
      : size === "sm"
        ? "h-8 w-8"
        : "h-9 w-9";

  const textDimensions =
    size === "lg"
      ? "text-[1.75rem]"
      : size === "sm"
        ? "text-[1.35rem]"
        : "text-[1.55rem]";

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <MingleIcon
        className={`${iconDimensions} transition-transform duration-300 hover:scale-105`}
      />

      <span
        className={`font-serif ${textDimensions} leading-none font-normal italic tracking-tight ${textColorClass}`}
      >
        Mingle
      </span>
    </span>
  );
}

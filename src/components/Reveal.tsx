"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Card grid index for consistent 140ms stagger rhythm */
  staggerIndex?: number;
  /** Optional explicit delay in ms (overrides staggerIndex) */
  delayMs?: number;
}

/**
 * Reusable scroll-reveal wrapper using Mingle's standard fade-in timing:
 * 700ms cubic-bezier(0.22, 1, 0.36, 1), translateY(40px) -> 0, blur(4px) -> 0.
 */
export function Reveal({
  children,
  className = "",
  staggerIndex,
  delayMs,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const computedDelay =
    delayMs !== undefined
      ? delayMs
      : staggerIndex !== undefined
        ? staggerIndex * 140
        : 0;

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${computedDelay}ms` }}
      className={`fade-in ${visible ? "visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

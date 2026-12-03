import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getNullableText(text?: string | null) {
  const trimmedText = text?.trim();
  return trimmedText ? trimmedText : null;
}

/** Accepts `#rgb`, `rgb`, `#rrggbb` or `rrggbb` and returns `#rrggbb`, or null when invalid. */
export function getNormalizedHexColor(color: string) {
  const hexDigits = color.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(hexDigits)) {
    return `#${hexDigits}`;
  }
  if (/^[0-9a-f]{3}$/.test(hexDigits)) {
    return `#${[...hexDigits].map((digit) => digit + digit).join("")}`;
  }
  return null;
}

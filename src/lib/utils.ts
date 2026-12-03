import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getNullableText(text?: string | null) {
  const trimmedText = text?.trim();
  return trimmedText ? trimmedText : null;
}

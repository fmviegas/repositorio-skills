import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Junta classes do Tailwind. Quando duas se contradizem, vale a última. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

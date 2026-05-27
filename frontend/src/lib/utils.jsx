import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as Indian Rupee currency.
 * Produces: ₹1,00,000  ₹50,000  ₹10,00,00,000
 * Uses en-IN locale which gives the Indian lakh/crore grouping.
 */
export function formatINR(amount) {
  const n = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Compact Indian format: ₹1.5L, ₹2.3Cr, ₹50K
 * Used in charts/KPI cards where space is limited.
 */
export function formatINRCompact(amount) {
  const n = Number(amount) || 0;
  if (n >= 1_00_00_000) return `₹${(n / 1_00_00_000).toFixed(1)}Cr`;
  if (n >= 1_00_000)    return `₹${(n / 1_00_000).toFixed(1)}L`;
  if (n >= 1_000)       return `₹${(n / 1_000).toFixed(0)}K`;
  return `₹${n}`;
}

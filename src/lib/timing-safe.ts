// HatBodol — constant-time string comparison for secrets.
import { timingSafeEqual } from "node:crypto";

export function safeEqual(a: string, b: string): boolean {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

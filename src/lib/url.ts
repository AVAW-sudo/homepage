// Prefix internal paths with the configured base (works for user and project Pages sites).
export function u(path = ""): string {
  if (/^(https?:|mailto:|#)/.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${base}/${path.replace(/^\//, "")}`;
}

// Reading time for mixed Chinese / English text (≈400 CJK chars or 220 words per minute).
export function readingStats(raw: string) {
  const text = raw
    .replace(/^---[\s\S]*?---/, "")
    .replace(/^import .*$/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " ");
  const cjk = (text.match(/[㐀-鿿]/g) || []).length;
  const words = (text.replace(/[㐀-鿿]/g, " ").match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
  const minutes = Math.max(1, Math.round(cjk / 400 + words / 220));
  return { cjk, words, minutes };
}

export function fmtDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

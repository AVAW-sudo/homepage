// Bilingual text for the language toggle. A plain string reads the same in both languages.
export type Bi = { en: string; zh: string };
export type Text = string | Bi;

export const both = (t: Text): Bi => (typeof t === "string" ? { en: t, zh: t } : t);

// Spread onto an element whose aria-label should follow the toggle (Base.astro swaps it).
export const ariaLabel = (t: Bi) => ({ "aria-label": t.en, "data-aria-en": t.en, "data-aria-zh": t.zh });

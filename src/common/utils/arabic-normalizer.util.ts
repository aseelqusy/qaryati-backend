export function normalizeArabicText(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u0652]/g, '') // Remove Tashkeel (diacritics)
    .replace(/[أإآ]/g, 'ا')          // Unify Alef forms
    .replace(/ة/g, 'ه')              // Convert Ta' Marbuta to Ha'
    .replace(/ى/g, 'ي')              // Unify Alef Maksura
    .trim()
    .toLowerCase();
}
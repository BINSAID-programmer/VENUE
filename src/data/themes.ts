/**
 * VENUE themes — 13 swappable palettes (6 light + 7 dark).
 * Colors for the UI live in src/index.css as --venue-* tokens (one block per
 * theme id). This file holds the metadata and the preview swatches.
 * To replace a theme: edit its entry here and its token block in index.css.
 */

export type ThemeMode = 'light' | 'dark';

export type LightThemeId = 'ivory' | 'slate' | 'blue' | 'green' | 'purple' | 'beige';
export type DarkThemeId = 'obsidian' | 'graphite' | 'midnight' | 'dark-blue' | 'dark-teal' | 'dark-purple' | 'dark-gold';
export type ThemeId = LightThemeId | DarkThemeId;

export interface ThemeSwatches {
  page: string;
  card: string;
  accent: string;
  text: string;
  border: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  mode: ThemeMode;
  shortDesc: string;
  fullDesc: string;
  swatches: ThemeSwatches;
  pairedThemeId: ThemeId;
}

const def = (
  id: ThemeId, name: string, mode: ThemeMode, shortDesc: string, fullDesc: string,
  pairedThemeId: ThemeId, swatches: ThemeSwatches
): ThemeDefinition => ({ id, name, mode, shortDesc, fullDesc, swatches, pairedThemeId });

export const LIGHT_THEMES: ThemeDefinition[] = [
  def('ivory', 'Ivory', 'light', 'Quiet luxury', 'Warm ivory with bronze-gold accents and serif headings — calm, refined and premium.', 'obsidian', { page: '#f8f5ee', card: '#fffdf8', accent: '#8a5a12', text: '#1b1710', border: '#dcd2bd' }),
  def('slate', 'Slate', 'light', 'Clean & professional', 'Neutral cool grey with an indigo accent — the clean, professional default.', 'graphite', { page: '#f4f6fa', card: '#ffffff', accent: '#4f46e5', text: '#0f172a', border: '#d5dbe6' }),
  def('blue', 'Blue', 'light', 'Clean & fresh', 'Clean, bright blue — fresh and easy to read.', 'dark-blue', { page: '#e4f0fc', card: '#f7fbff', accent: '#2563eb', text: '#0c2147', border: '#b9d4f1' }),
  def('green', 'Green', 'light', 'Calm & focused', 'Calm natural green — relaxed and focused for long study sessions.', 'dark-teal', { page: '#e0f5ec', card: '#f6fcf9', accent: '#0f7f6d', text: '#08271f', border: '#b0dac9' }),
  def('purple', 'Purple', 'light', 'Modern & creative', 'Modern violet — creative and stylish.', 'dark-purple', { page: '#ede6fc', card: '#faf7ff', accent: '#6a48dc', text: '#1b1240', border: '#cbbdf1' }),
  def('beige', 'Beige & Orange', 'light', 'Warm & friendly', 'Warm beige with orange accents — friendly and welcoming.', 'dark-gold', { page: '#faeedb', card: '#fffaf2', accent: '#b45f06', text: '#2c1a08', border: '#e8cfa3' }),
];

export const DARK_THEMES: ThemeDefinition[] = [
  def('obsidian', 'Obsidian', 'dark', 'Quiet luxury', 'Near-black with warm ivory text, bronze-gold accents and serif headings — refined and premium.', 'ivory', { page: '#0c0d10', card: '#15171c', accent: '#9a6a14', text: '#f6f1e6', border: '#4a4128' }),
  def('graphite', 'Graphite', 'dark', 'Neutral & professional', 'Neutral charcoal with an indigo accent — modern and easy on the eyes.', 'slate', { page: '#0e1116', card: '#161a21', accent: '#4f46e5', text: '#f3f5f8', border: '#2b323d' }),
  def('midnight', 'Midnight', 'dark', 'True black', 'Pure black for OLED screens — sharp contrast and saves battery.', 'slate', { page: '#000000', card: '#0b0d10', accent: '#0369a1', text: '#f5f7fa', border: '#262a31' }),
  def('dark-blue', 'Dark Blue', 'dark', 'Professional', 'Deep navy blue — professional and easy on the eyes.', 'blue', { page: '#031a45', card: '#08244f', accent: '#0b66d6', text: '#f1f6ff', border: '#1b4a8a' }),
  def('dark-teal', 'Dark Teal', 'dark', 'Calm & modern', 'Deep teal — calm, modern and relaxing at night.', 'green', { page: '#03191d', card: '#07272c', accent: '#0f766e', text: '#ecfdfb', border: '#14565c' }),
  def('dark-purple', 'Dark Purple', 'dark', 'Sleek & creative', 'Deep purple — sleek and creative.', 'purple', { page: '#12153a', card: '#1a2050', accent: '#6a48dc', text: '#f3f1ff', border: '#3c4388' }),
  def('dark-gold', 'Dark Gold', 'dark', 'Elegant & premium', 'Dark charcoal with amber-gold accents — elegant and premium.', 'beige', { page: '#121b24', card: '#1d2328', accent: '#b45309', text: '#fbf6ea', border: '#6b5a3d' }),
];

export const ALL_THEMES: ThemeDefinition[] = [...LIGHT_THEMES, ...DARK_THEMES];

export const THEME_MAP: Record<string, ThemeDefinition> = ALL_THEMES.reduce(
  (acc, t) => { acc[t.id] = t; return acc; },
  {} as Record<string, ThemeDefinition>
);

export const DEFAULT_LIGHT_THEME: LightThemeId = 'ivory';
export const DEFAULT_DARK_THEME: DarkThemeId = 'obsidian';

/** Old theme ids → new ids, so saved preferences (localStorage / Firestore) keep working. */
export const LEGACY_THEME_ALIASES: Record<string, ThemeId> = {
  'soft-blue': 'blue',
  'sage': 'green',
  'lavender': 'purple',
  'rose': 'beige',
  'midnight-blue': 'dark-blue',
  'deep-sage': 'dark-teal',
  'deep-violet': 'dark-purple',
  'deep-rose': 'dark-gold',
  'light': 'slate',
  'dark': 'graphite',
};

export function getThemeDefinition(id: string): ThemeDefinition {
  if (THEME_MAP[id]) return THEME_MAP[id];
  const alias = LEGACY_THEME_ALIASES[id];
  if (alias) return THEME_MAP[alias];
  return THEME_MAP[DEFAULT_DARK_THEME];
}

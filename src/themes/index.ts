import { botanicalTheme } from './botanical';
import type { CardTheme, PlantNameLanguage } from './types';

export type { CardTheme, PlantNameLanguage, ThemeSymbol } from './types';

/**
 * Modular theme registry.
 * Future themes live in their own sibling folder (e.g. src/themes/ocean/ + public/themes/ocean/)
 * and are added to this array.
 */
export const THEMES: CardTheme[] = [botanicalTheme];

export function getThemeById(id: string): CardTheme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

/**
 * Returns a view of the theme whose symbol `name` uses either English ('en') or Romanian ('ro')
 * while keeping Latin binomials, artwork paths, and indices intact across all views and PDFs.
 */
export function localizeThemePlantNames(
  theme: CardTheme,
  language: PlantNameLanguage,
): CardTheme {
  if (language === 'en') return theme;
  return {
    ...theme,
    symbols: theme.symbols.map((sym) => ({
      ...sym,
      name: sym.nameRo,
    })),
  };
}

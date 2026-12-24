import { botanicalTheme } from './botanical';
import type { CardTheme } from './types';

export type { CardTheme, ThemeSymbol } from './types';

/**
 * Modular theme registry.
 * Future themes live in their own sibling folder (e.g. src/themes/ocean/ + public/themes/ocean/)
 * and are added to this array.
 */
export const THEMES: CardTheme[] = [botanicalTheme];

export function getThemeById(id: string): CardTheme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

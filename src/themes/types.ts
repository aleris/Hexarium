export type PlantNameLanguage = 'en' | 'ro';

export interface ThemeSymbol {
  /** Zero-based projective plane symbol index (0..30). */
  id: number;
  /** Human-readable English common name (localized when displayed in another language). */
  name: string;
  /** Human-readable Romanian common name. */
  nameRo: string;
  /** Scientific Latin binomial name. */
  latinName: string;
  /** Leaf silhouette botanical grouping. */
  category: string;
  /** Concise visual cue useful for players and print checks. */
  colorGroup: string;
  /** Path to the sliced flower head PNG inside public/themes/<themeId>/symbols/. */
  imageUrl: string;
  /** Path to the sliced foliage/leaf PNG inside public/themes/<themeId>/symbols/. */
  leafImageUrl: string;
  /** Sheet plate index (0..5) and column index (0..5) in the generated botanical plates. */
  sheetCell: { row: number; col: number };
}

export interface CardTheme {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  folderPath: string;
  masterSheetUrl: string;
  masterSheetUrls: string[];
  cardBackImageUrl: string;
  cardBackBackground: string;
  cardBackBorderColor: string;
  cardBackInnerStrokeColor: string;
  cardBackWedgeDividerColor: string;
  cardBackground: string;
  cardBorderColor: string;
  wedgeDividerColor: string;
  accentColor: string;
  symbols: ThemeSymbol[];
}

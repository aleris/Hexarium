export interface ThemeSymbol {
  /** Zero-based projective plane symbol index (0..30). */
  id: number;
  /** Human-readable plant or flower name. */
  name: string;
  /** Concise silhouette/color note useful for players and print checks. */
  colorGroup: string;
  /** Path to the sliced individual PNG inside public/themes/<themeId>/symbols/. */
  imageUrl: string;
  /** Row & column on the original 6x6 master sprite sheet. */
  sheetCell: { row: number; col: number };
}

export interface CardTheme {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  folderPath: string;
  masterSheetUrl: string;
  cardBackImageUrl: string;
  cardBackBorderColor: string;
  cardBackInnerStrokeColor: string;
  cardBackground: string;
  cardBorderColor: string;
  wedgeDividerColor: string;
  accentColor: string;
  symbols: ThemeSymbol[];
}

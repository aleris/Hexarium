import type { CardTheme, ThemeSymbol } from '../types';

const BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

function publicAsset(relativePath: string): string {
  const base = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  return `${base}${relativePath.replace(/^\/+/, '')}`;
}

const BOTANICAL_SYMBOLS: ThemeSymbol[] = [
  { id: 0, name: 'Sunflower', colorGroup: 'Golden Yellow', imageUrl: publicAsset('themes/botanical/symbols/01_sunflower.png'), sheetCell: { row: 0, col: 0 } },
  { id: 1, name: 'Lavender', colorGroup: 'Violet Spike', imageUrl: publicAsset('themes/botanical/symbols/02_lavender.png'), sheetCell: { row: 0, col: 2 } },
  { id: 2, name: 'Monstera Leaf', colorGroup: 'Emerald Green', imageUrl: publicAsset('themes/botanical/symbols/03_monstera.png'), sheetCell: { row: 0, col: 3 } },
  { id: 3, name: 'Bird of Paradise', colorGroup: 'Tangerine & Cobalt', imageUrl: publicAsset('themes/botanical/symbols/04_bird_of_paradise.png'), sheetCell: { row: 0, col: 4 } },
  { id: 4, name: 'Pink Lotus', colorGroup: 'Blossom Pink', imageUrl: publicAsset('themes/botanical/symbols/05_pink_lotus.png'), sheetCell: { row: 0, col: 5 } },
  { id: 5, name: 'Saguaro Cactus', colorGroup: 'Desert Green', imageUrl: publicAsset('themes/botanical/symbols/06_saguaro_cactus.png'), sheetCell: { row: 1, col: 0 } },
  { id: 6, name: 'Bluebells', colorGroup: 'Periwinkle Blue', imageUrl: publicAsset('themes/botanical/symbols/07_bluebells.png'), sheetCell: { row: 1, col: 1 } },
  { id: 7, name: 'Toadstool', colorGroup: 'Spotted Scarlet', imageUrl: publicAsset('themes/botanical/symbols/08_toadstool.png'), sheetCell: { row: 1, col: 2 } },
  { id: 8, name: 'Crimson Hibiscus', colorGroup: 'Deep Crimson', imageUrl: publicAsset('themes/botanical/symbols/09_crimson_hibiscus.png'), sheetCell: { row: 1, col: 4 } },
  { id: 9, name: 'Blue Iris', colorGroup: 'Royal Indigo', imageUrl: publicAsset('themes/botanical/symbols/10_blue_iris.png'), sheetCell: { row: 2, col: 0 } },
  { id: 10, name: 'Four-Leaf Clover', colorGroup: 'Meadow Green', imageUrl: publicAsset('themes/botanical/symbols/11_four_leaf_clover.png'), sheetCell: { row: 2, col: 1 } },
  { id: 11, name: 'Orange Marigold', colorGroup: 'Fiery Orange', imageUrl: publicAsset('themes/botanical/symbols/12_orange_marigold.png'), sheetCell: { row: 2, col: 2 } },
  { id: 12, name: 'Calla Lily', colorGroup: 'Ivory White', imageUrl: publicAsset('themes/botanical/symbols/13_white_calla_lily.png'), sheetCell: { row: 2, col: 3 } },
  { id: 13, name: 'Ruby Rose', colorGroup: 'Velvet Red', imageUrl: publicAsset('themes/botanical/symbols/14_red_rose.png'), sheetCell: { row: 2, col: 4 } },
  { id: 14, name: 'Yellow Daffodil', colorGroup: 'Lemon Trumpet', imageUrl: publicAsset('themes/botanical/symbols/15_yellow_daffodil.png'), sheetCell: { row: 2, col: 5 } },
  { id: 15, name: 'Fern Fiddlehead', colorGroup: 'Spiral Green', imageUrl: publicAsset('themes/botanical/symbols/16_fern_fiddlehead.png'), sheetCell: { row: 3, col: 0 } },
  { id: 16, name: 'Purple Thistle', colorGroup: 'Orchid Spikes', imageUrl: publicAsset('themes/botanical/symbols/17_purple_thistle.png'), sheetCell: { row: 3, col: 1 } },
  { id: 17, name: 'Coral Orchid', colorGroup: 'Salmon Coral', imageUrl: publicAsset('themes/botanical/symbols/18_coral_orchid.png'), sheetCell: { row: 3, col: 2 } },
  { id: 18, name: 'Teal Succulent', colorGroup: 'Turquoise Rosette', imageUrl: publicAsset('themes/botanical/symbols/19_teal_succulent.png'), sheetCell: { row: 3, col: 3 } },
  { id: 19, name: 'Chili Pepper', colorGroup: 'Glossy Red', imageUrl: publicAsset('themes/botanical/symbols/20_red_chili_pepper.png'), sheetCell: { row: 3, col: 4 } },
  { id: 20, name: 'Blue Cornflower', colorGroup: 'Electric Blue', imageUrl: publicAsset('themes/botanical/symbols/21_blue_cornflower.png'), sheetCell: { row: 3, col: 5 } },
  { id: 21, name: 'Venus Flytrap', colorGroup: 'Lime & Red Trap', imageUrl: publicAsset('themes/botanical/symbols/22_venus_flytrap.png'), sheetCell: { row: 4, col: 0 } },
  { id: 22, name: 'Golden Pinecone', colorGroup: 'Amber Wood', imageUrl: publicAsset('themes/botanical/symbols/23_golden_pinecone.png'), sheetCell: { row: 4, col: 1 } },
  { id: 23, name: 'Tiger Lily', colorGroup: 'Spotted Orange', imageUrl: publicAsset('themes/botanical/symbols/24_tiger_lily.png'), sheetCell: { row: 4, col: 2 } },
  { id: 24, name: 'Burgundy Pansy', colorGroup: 'Plum & Gold', imageUrl: publicAsset('themes/botanical/symbols/25_burgundy_pansy.png'), sheetCell: { row: 4, col: 3 } },
  { id: 25, name: 'White Daisy', colorGroup: 'Crisp White', imageUrl: publicAsset('themes/botanical/symbols/26_white_daisy.png'), sheetCell: { row: 4, col: 4 } },
  { id: 26, name: 'Purple Wisteria', colorGroup: 'Lilac Cascade', imageUrl: publicAsset('themes/botanical/symbols/27_purple_wisteria.png'), sheetCell: { row: 4, col: 5 } },
  { id: 27, name: 'King Protea', colorGroup: 'Rose Crown', imageUrl: publicAsset('themes/botanical/symbols/28_king_protea.png'), sheetCell: { row: 5, col: 1 } },
  { id: 28, name: 'Bleeding Heart', colorGroup: 'Pink Lockets', imageUrl: publicAsset('themes/botanical/symbols/29_bleeding_heart.png'), sheetCell: { row: 5, col: 2 } },
  { id: 29, name: 'Bonsai Tree', colorGroup: 'Sculpted Pine', imageUrl: publicAsset('themes/botanical/symbols/30_bonsai_tree.png'), sheetCell: { row: 5, col: 3 } },
  { id: 30, name: 'Golden Wheat', colorGroup: 'Harvest Gold', imageUrl: publicAsset('themes/botanical/symbols/31_golden_wheat.png'), sheetCell: { row: 5, col: 4 } },
];

export const botanicalTheme: CardTheme = {
  id: 'botanical',
  name: 'Botanical Flora',
  subtitle: '31 Hand-Drawn Plants & Flowers',
  description:
    'Vibrant hand-drawn ink and gouache botanical illustrations sliced from a single 6x6 master sheet, chosen for distinct silhouettes and instant edge recognition.',
  folderPath: 'public/themes/botanical/',
  masterSheetUrl: publicAsset('themes/botanical/master_sheet.jpg'),
  cardBackImageUrl: publicAsset('themes/botanical/card_back.jpg'),
  cardBackBorderColor: '#6E6962',
  cardBackInnerStrokeColor: '#ADA69C',
  cardBackground: '#F5F1E7',
  cardBorderColor: '#1E2923',
  wedgeDividerColor: '#CCC5B6',
  accentColor: '#173B2B',
  symbols: BOTANICAL_SYMBOLS,
};

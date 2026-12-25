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
  { id: 0, name: 'Water Lily', nameRo: 'Nufăr', latinName: 'Nymphaea odorata', category: 'Unmistakable Silhouettes', colorGroup: 'Floating Lily Pad', imageUrl: publicAsset('themes/botanical/symbols/01_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/01_leaf.png'), sheetCell: { row: 0, col: 0 } },
  { id: 1, name: 'Clover', nameRo: 'Trifoi', latinName: 'Trifolium pratense', category: 'Unmistakable Silhouettes', colorGroup: 'Three-Leaf Shamrock', imageUrl: publicAsset('themes/botanical/symbols/02_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/02_leaf.png'), sheetCell: { row: 0, col: 1 } },
  { id: 2, name: 'Dandelion', nameRo: 'Păpădie', latinName: 'Taraxacum officinale', category: 'Unmistakable Silhouettes', colorGroup: 'Jagged Lion-Tooth', imageUrl: publicAsset('themes/botanical/symbols/03_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/03_leaf.png'), sheetCell: { row: 0, col: 2 } },
  { id: 3, name: 'Nasturtium', nameRo: 'Condurași', latinName: 'Tropaeolum majus', category: 'Unmistakable Silhouettes', colorGroup: 'Round Shield Leaves', imageUrl: publicAsset('themes/botanical/symbols/04_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/04_leaf.png'), sheetCell: { row: 0, col: 3 } },
  { id: 4, name: 'Passionflower', nameRo: 'Floarea pasiunii', latinName: 'Passiflora incarnata', category: 'Unmistakable Silhouettes', colorGroup: '3-Lobed & Tendrils', imageUrl: publicAsset('themes/botanical/symbols/05_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/05_leaf.png'), sheetCell: { row: 0, col: 4 } },
  { id: 5, name: 'Venus Flytrap', nameRo: 'Capcana lui Venus', latinName: 'Dionaea muscipula', category: 'Unmistakable Silhouettes', colorGroup: 'Crimson Snap-Traps', imageUrl: publicAsset('themes/botanical/symbols/06_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/06_leaf.png'), sheetCell: { row: 1, col: 0 } },
  { id: 6, name: 'Prickly Pear', nameRo: 'Smochin indian', latinName: 'Opuntia ficus-indica', category: 'Unmistakable Silhouettes', colorGroup: 'Spined Cactus Pads', imageUrl: publicAsset('themes/botanical/symbols/07_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/07_leaf.png'), sheetCell: { row: 1, col: 1 } },
  { id: 7, name: 'Aloe Vera', nameRo: 'Aloe vera', latinName: 'Aloe vera', category: 'Unmistakable Silhouettes', colorGroup: 'Speckled Succulent', imageUrl: publicAsset('themes/botanical/symbols/08_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/08_leaf.png'), sheetCell: { row: 1, col: 2 } },
  { id: 8, name: 'Poppy', nameRo: 'Mac', latinName: 'Papaver rhoeas', category: 'Lobed & Jagged Leaves', colorGroup: 'Bristly Feathered', imageUrl: publicAsset('themes/botanical/symbols/09_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/09_leaf.png'), sheetCell: { row: 1, col: 3 } },
  { id: 9, name: 'Thistle', nameRo: 'Ciulin', latinName: 'Cirsium vulgare', category: 'Lobed & Jagged Leaves', colorGroup: 'Yellow-Spined Lobes', imageUrl: publicAsset('themes/botanical/symbols/10_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/10_leaf.png'), sheetCell: { row: 1, col: 4 } },
  { id: 10, name: 'Geranium', nameRo: 'Mușcată', latinName: 'Pelargonium × hortorum', category: 'Lobed & Jagged Leaves', colorGroup: 'Bronze Ring Leaves', imageUrl: publicAsset('themes/botanical/symbols/11_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/11_leaf.png'), sheetCell: { row: 2, col: 0 } },
  { id: 11, name: 'Buttercup', nameRo: 'Piciorul cocoșului', latinName: 'Ranunculus acris', category: 'Lobed & Jagged Leaves', colorGroup: 'Crow-Foot Lobes', imageUrl: publicAsset('themes/botanical/symbols/12_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/12_leaf.png'), sheetCell: { row: 2, col: 1 } },
  { id: 12, name: 'Chrysanthemum', nameRo: 'Crizantemă', latinName: 'Chrysanthemum × morifolium', category: 'Lobed & Jagged Leaves', colorGroup: 'Oak-Lobed Foliage', imageUrl: publicAsset('themes/botanical/symbols/13_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/13_leaf.png'), sheetCell: { row: 2, col: 2 } },
  { id: 13, name: 'Hibiscus', nameRo: 'Trandafir chinezesc', latinName: 'Hibiscus rosa-sinensis', category: 'Lobed & Jagged Leaves', colorGroup: 'Toothed Emerald Pair', imageUrl: publicAsset('themes/botanical/symbols/14_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/14_leaf.png'), sheetCell: { row: 2, col: 3 } },
  { id: 14, name: 'Rose', nameRo: 'Trandafir', latinName: 'Rosa × hybrida', category: 'Compound & Feathery Leaves', colorGroup: '5-Leaflet Thorny Stem', imageUrl: publicAsset('themes/botanical/symbols/15_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/15_leaf.png'), sheetCell: { row: 2, col: 4 } },
  { id: 15, name: 'Strawberry', nameRo: 'Căpșun', latinName: 'Fragaria × ananassa', category: 'Compound & Feathery Leaves', colorGroup: '3 Serrated Leaflets', imageUrl: publicAsset('themes/botanical/symbols/16_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/16_leaf.png'), sheetCell: { row: 3, col: 0 } },
  { id: 16, name: 'Mimosa', nameRo: 'Mimoză', latinName: 'Mimosa pudica', category: 'Compound & Feathery Leaves', colorGroup: 'Bipinnate Fern Fan', imageUrl: publicAsset('themes/botanical/symbols/17_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/17_leaf.png'), sheetCell: { row: 3, col: 1 } },
  { id: 17, name: 'Bleeding Heart', nameRo: 'Inima Mariei', latinName: 'Lamprocapnos spectabilis', category: 'Compound & Feathery Leaves', colorGroup: 'Blue-Green Scalloped', imageUrl: publicAsset('themes/botanical/symbols/18_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/18_leaf.png'), sheetCell: { row: 3, col: 2 } },
  { id: 18, name: 'Wisteria', nameRo: 'Glicină', latinName: 'Wisteria sinensis', category: 'Compound & Feathery Leaves', colorGroup: '9-Leaflet Vine Stem', imageUrl: publicAsset('themes/botanical/symbols/19_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/19_leaf.png'), sheetCell: { row: 3, col: 3 } },
  { id: 19, name: 'Marigold', nameRo: 'Crăiță', latinName: 'Tagetes erecta', category: 'Compound & Feathery Leaves', colorGroup: 'Serrated Dark Fronds', imageUrl: publicAsset('themes/botanical/symbols/20_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/20_leaf.png'), sheetCell: { row: 3, col: 4 } },
  { id: 20, name: 'Sunflower', nameRo: 'Floarea-soarelui', latinName: 'Helianthus annuus', category: 'Heart, Arrow & Broad Leaves', colorGroup: 'Rough Heart Leaf', imageUrl: publicAsset('themes/botanical/symbols/21_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/21_leaf.png'), sheetCell: { row: 4, col: 0 } },
  { id: 21, name: 'Morning Glory', nameRo: 'Zorele', latinName: 'Ipomoea purpurea', category: 'Heart, Arrow & Broad Leaves', colorGroup: 'Twining Heart Vine', imageUrl: publicAsset('themes/botanical/symbols/22_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/22_leaf.png'), sheetCell: { row: 4, col: 1 } },
  { id: 22, name: 'Calla Lily', nameRo: 'Cală', latinName: 'Zantedeschia aethiopica', category: 'Heart, Arrow & Broad Leaves', colorGroup: 'Speckled Arrowhead', imageUrl: publicAsset('themes/botanical/symbols/23_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/23_leaf.png'), sheetCell: { row: 4, col: 2 } },
  { id: 23, name: 'Violet', nameRo: 'Violetă', latinName: 'Viola tricolor', category: 'Heart, Arrow & Broad Leaves', colorGroup: 'Plump Scalloped Hearts', imageUrl: publicAsset('themes/botanical/symbols/24_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/24_leaf.png'), sheetCell: { row: 4, col: 3 } },
  { id: 24, name: 'Hydrangea', nameRo: 'Hortensie', latinName: 'Hydrangea macrophylla', category: 'Heart, Arrow & Broad Leaves', colorGroup: 'Veined Oval Pair', imageUrl: publicAsset('themes/botanical/symbols/25_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/25_leaf.png'), sheetCell: { row: 4, col: 4 } },
  { id: 25, name: 'Bird of Paradise', nameRo: 'Pasărea paradisului', latinName: 'Strelitzia reginae', category: 'Heart, Arrow & Broad Leaves', colorGroup: 'Split Banana Paddles', imageUrl: publicAsset('themes/botanical/symbols/26_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/26_leaf.png'), sheetCell: { row: 5, col: 0 } },
  { id: 26, name: 'Tulip', nameRo: 'Lalea', latinName: 'Tulipa gesneriana', category: 'Straps, Swords & Needles', colorGroup: 'Waxy Curved Straps', imageUrl: publicAsset('themes/botanical/symbols/27_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/27_leaf.png'), sheetCell: { row: 5, col: 1 } },
  { id: 27, name: 'Iris', nameRo: 'Stânjenel', latinName: 'Iris germanica', category: 'Straps, Swords & Needles', colorGroup: 'Sword-Blade Fan', imageUrl: publicAsset('themes/botanical/symbols/28_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/28_leaf.png'), sheetCell: { row: 5, col: 2 } },
  { id: 28, name: 'Lily of the Valley', nameRo: 'Lăcrămioară', latinName: 'Convallaria majalis', category: 'Straps, Swords & Needles', colorGroup: 'Parallel-Veined Ovals', imageUrl: publicAsset('themes/botanical/symbols/29_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/29_leaf.png'), sheetCell: { row: 5, col: 3 } },
  { id: 29, name: 'Lavender', nameRo: 'Lavandă', latinName: 'Lavandula angustifolia', category: 'Straps, Swords & Needles', colorGroup: 'Silvery Needle Tuft', imageUrl: publicAsset('themes/botanical/symbols/30_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/30_leaf.png'), sheetCell: { row: 5, col: 4 } },
  { id: 30, name: 'Moth Orchid', nameRo: 'Orhidee', latinName: 'Phalaenopsis amabilis', category: 'Straps, Swords & Needles', colorGroup: 'Glossy Paddle Rosette', imageUrl: publicAsset('themes/botanical/symbols/31_flower.png'), leafImageUrl: publicAsset('themes/botanical/symbols/31_leaf.png'), sheetCell: { row: 5, col: 5 } },
];

export const BOTANICAL_THEME: CardTheme = {
  id: 'botanical',
  name: 'Botanical Flora',
  subtitle: '31 Double-Sided Hand-Drawn Flowers & Foliage',
  description:
    'Thirty-one botanical species illustrated in vintage gouache and ink, pairing unmistakable bloom heads on the card front with matching diagnostic leaves and Latin binomials on the herbarium parchment back.',
  folderPath: 'public/themes/botanical/',
  masterSheetUrl: publicAsset('themes/botanical/sheets/sheet_1.jpg'),
  masterSheetUrls: [
    publicAsset('themes/botanical/sheets/sheet_1.jpg'),
    publicAsset('themes/botanical/sheets/sheet_2.jpg'),
    publicAsset('themes/botanical/sheets/sheet_3.jpg'),
    publicAsset('themes/botanical/sheets/sheet_4.jpg'),
    publicAsset('themes/botanical/sheets/sheet_5.jpg'),
    publicAsset('themes/botanical/sheets/sheet_6.jpg'),
  ],
  cardBackImageUrl: publicAsset('themes/botanical/card_back.jpg'),
  cardBackBackground: '#EDE5D4',
  cardBackBorderColor: '#7A6E5B',
  cardBackInnerStrokeColor: '#B8AA93',
  cardBackWedgeDividerColor: '#CBBFA8',
  cardBackground: '#FDFCF9',
  cardBorderColor: '#2C2A27',
  wedgeDividerColor: '#DCD6CA',
  accentColor: '#173B2B',
  symbols: BOTANICAL_SYMBOLS,
};

export const botanicalTheme = BOTANICAL_THEME;


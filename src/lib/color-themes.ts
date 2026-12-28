export const GRAYSCALE_THEME = 'grayscale';
export const RMPP_NAVY_THEME = 'rmpp-navy';
export const RMPP_FOREST_THEME = 'rmpp-forest';
export const RMPP_TERRACOTTA_THEME = 'rmpp-terracotta';
export const RMPP_PLUM_THEME = 'rmpp-plum';

export const COLOR_THEME_IDS = [
  GRAYSCALE_THEME,
  RMPP_NAVY_THEME,
  RMPP_FOREST_THEME,
  RMPP_TERRACOTTA_THEME,
  RMPP_PLUM_THEME,
] as const;

export type ColorThemeId = (typeof COLOR_THEME_IDS)[number];

export const DEFAULT_COLOR_THEME: ColorThemeId = RMPP_NAVY_THEME;

export interface ColorTheme {
  id: ColorThemeId;
  label: string;
  description: string;
  swatch: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  border: string;
  borderSubtle: string;
  ruleTint: string;
}

export const COLOR_THEMES: Record<ColorThemeId, ColorTheme> = {
  [GRAYSCALE_THEME]: {
    id: GRAYSCALE_THEME,
    label: 'Classic Grayscale',
    description: 'High-contrast monochrome ink suitable for all e-ink tablets.',
    swatch: '#333333',
    text: '#000000',
    textMuted: '#666666',
    accent: '#000000',
    accentText: '#FFFFFF',
    accentSoft: '#EEEEEE',
    border: '#000000',
    borderSubtle: '#AAAAAA',
    ruleTint: '#000000',
  },
  [RMPP_NAVY_THEME]: {
    id: RMPP_NAVY_THEME,
    label: 'Slate Navy',
    description: 'Muted indigo-slate ink tuned for Gallery 3 color e-ink.',
    swatch: '#1F3A5F',
    text: '#141B24',
    textMuted: '#5A6778',
    accent: '#1F3A5F',
    accentText: '#FFFFFF',
    accentSoft: '#E8EEF5',
    border: '#2B4263',
    borderSubtle: '#B3C0D1',
    ruleTint: '#3A5373',
  },
  [RMPP_FOREST_THEME]: {
    id: RMPP_FOREST_THEME,
    label: 'Botanical Forest',
    description: 'Calm deep green ink for focused reading and writing.',
    swatch: '#2B4C3F',
    text: '#15201B',
    textMuted: '#596B63',
    accent: '#2B4C3F',
    accentText: '#FFFFFF',
    accentSoft: '#E7F0EC',
    border: '#355749',
    borderSubtle: '#B0C4BB',
    ruleTint: '#436355',
  },
  [RMPP_TERRACOTTA_THEME]: {
    id: RMPP_TERRACOTTA_THEME,
    label: 'Warm Terracotta',
    description: 'Earthy rust-clay accent that renders cleanly on Gallery 3.',
    swatch: '#8C3B2B',
    text: '#231714',
    textMuted: '#735B54',
    accent: '#8C3B2B',
    accentText: '#FFFFFF',
    accentSoft: '#F5EAE6',
    border: '#7A3E32',
    borderSubtle: '#CEB4AC',
    ruleTint: '#804E42',
  },
  [RMPP_PLUM_THEME]: {
    id: RMPP_PLUM_THEME,
    label: 'Deep Plum',
    description: 'Rich muted burgundy-plum ink for editorial contrast.',
    swatch: '#5C2434',
    text: '#211419',
    textMuted: '#6E5760',
    accent: '#5C2434',
    accentText: '#FFFFFF',
    accentSoft: '#F2E8EB',
    border: '#633240',
    borderSubtle: '#C9B1B8',
    ruleTint: '#704552',
  },
};

export function isColorThemeId(value: unknown): value is ColorThemeId {
  return typeof value === 'string' && Object.hasOwn(COLOR_THEMES, value);
}

export function normalizeColorTheme(value: unknown): ColorThemeId {
  return isColorThemeId(value) ? value : DEFAULT_COLOR_THEME;
}

export function getColorTheme(id?: string): ColorTheme {
  return COLOR_THEMES[isColorThemeId(id) ? id : DEFAULT_COLOR_THEME];
}
